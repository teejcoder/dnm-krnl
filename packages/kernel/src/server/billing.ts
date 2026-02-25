import type { SupabaseClient } from '@supabase/supabase-js'
import Stripe from 'stripe'
import type { BillingSubscription } from '../types'

function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error('Missing STRIPE_SECRET_KEY')
  return new Stripe(key, { apiVersion: '2024-06-20' as Stripe.LatestApiVersion })
}

export const billingService = {
  async getOrgPlan(
    supabase: SupabaseClient,
    orgId: string
  ): Promise<string> {
    const { data } = await supabase
      .from('billing_subscriptions')
      .select('plan_key, status')
      .eq('org_id', orgId)
      .in('status', ['active', 'trialing'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    return data?.plan_key ?? 'free'
  },

  async getSubscription(
    supabase: SupabaseClient,
    orgId: string
  ): Promise<BillingSubscription | null> {
    const { data } = await supabase
      .from('billing_subscriptions')
      .select('*')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    return data as BillingSubscription | null
  },

  async createCheckoutSession(
    supabase: SupabaseClient,
    orgId: string,
    priceId: string,
    userId: string
  ): Promise<string> {
    const stripe = getStripe()
    const appUrl = process.env.APP_URL || 'http://localhost:3000'

    // Get or create Stripe customer
    let stripeCustomerId: string

    const { data: existing } = await supabase
      .from('billing_customers')
      .select('stripe_customer_id')
      .eq('org_id', orgId)
      .maybeSingle()

    if (existing?.stripe_customer_id) {
      stripeCustomerId = existing.stripe_customer_id
    } else {
      const { data: org } = await supabase
        .from('orgs')
        .select('name')
        .eq('id', orgId)
        .single()

      const customer = await stripe.customers.create({
        metadata: { org_id: orgId, user_id: userId },
        name: org?.name ?? undefined,
      })
      stripeCustomerId = customer.id

      // Use service-level insert (this runs with the user's RLS context,
      // but billing_customers doesn't have an insert policy for users.
      // We'll use the service client for this.)
    }

    const session = await stripe.checkout.sessions.create({
      customer: stripeCustomerId,
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${appUrl}/billing?success=true`,
      cancel_url: `${appUrl}/billing?canceled=true`,
      metadata: { org_id: orgId },
      subscription_data: { metadata: { org_id: orgId } },
    })

    if (!session.url) throw new Error('Failed to create checkout session')
    return session.url
  },

  async handleWebhookEvent(
    serviceClient: SupabaseClient,
    event: Stripe.Event
  ): Promise<void> {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        const orgId = session.metadata?.org_id
        if (!orgId) break

        // Upsert billing customer
        if (session.customer) {
          await serviceClient
            .from('billing_customers')
            .upsert(
              {
                org_id: orgId,
                stripe_customer_id:
                  typeof session.customer === 'string'
                    ? session.customer
                    : session.customer.id,
              },
              { onConflict: 'org_id' }
            )
        }

        // Subscription will be handled by subscription events
        break
      }

      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const sub = event.data.object as Stripe.Subscription
        const orgId = sub.metadata?.org_id
        if (!orgId) break

        const priceId = sub.items.data[0]?.price?.id ?? null
        const planKey = priceId ? 'pro' : 'free' // Any paid price = pro

        await serviceClient.from('billing_subscriptions').upsert(
          {
            org_id: orgId,
            stripe_subscription_id: sub.id,
            stripe_price_id: priceId,
            plan_key: planKey,
            status: sub.status,
            current_period_start: new Date(
              sub.current_period_start * 1000
            ).toISOString(),
            current_period_end: new Date(
              sub.current_period_end * 1000
            ).toISOString(),
            cancel_at_period_end: sub.cancel_at_period_end,
          },
          { onConflict: 'stripe_subscription_id' }
        )

        // Audit log
        await serviceClient.rpc('insert_audit_log', {
          _org_id: orgId,
          _user_id: null,
          _action: 'billing.subscription.updated',
          _entity_type: 'billing_subscription',
          _metadata: JSON.stringify({ plan_key: planKey, status: sub.status }),
        })

        break
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription
        const orgId = sub.metadata?.org_id
        if (!orgId) break

        await serviceClient
          .from('billing_subscriptions')
          .update({ status: 'canceled', plan_key: 'free' })
          .eq('stripe_subscription_id', sub.id)

        await serviceClient.rpc('insert_audit_log', {
          _org_id: orgId,
          _user_id: null,
          _action: 'billing.subscription.canceled',
          _entity_type: 'billing_subscription',
        })

        break
      }
    }
  },
}
