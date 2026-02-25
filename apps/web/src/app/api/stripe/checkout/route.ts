import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  getActiveOrgOrThrow,
  billingService,
  createServiceClient,
} from '@dnm/kernel/server'

export async function POST(request: Request) {
  // Demo mode: return a mock response instead of hitting Stripe
  if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
    return NextResponse.json({
      error: 'Stripe checkout is disabled in demo mode. In production, this would redirect to Stripe.',
    }, { status: 400 })
  }

  try {
    const supabase = await createClient()
    const { user, orgId } = await getActiveOrgOrThrow(supabase)

    // Check user is owner or admin
    const { data: membership } = await supabase
      .from('org_memberships')
      .select('role')
      .eq('org_id', orgId)
      .eq('user_id', user.id)
      .single()

    if (!membership || membership.role === 'member') {
      return NextResponse.json(
        { error: 'Only org owners and admins can manage billing' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const priceId = body.priceId
    if (!priceId) {
      return NextResponse.json({ error: 'Missing priceId' }, { status: 400 })
    }

    // Use service client to upsert billing_customers (bypasses RLS)
    const serviceClient = createServiceClient()

    // Ensure billing customer exists
    const { data: existingCustomer } = await serviceClient
      .from('billing_customers')
      .select('stripe_customer_id')
      .eq('org_id', orgId)
      .maybeSingle()

    if (!existingCustomer) {
      const Stripe = (await import('stripe')).default
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

      const { data: org } = await supabase
        .from('orgs')
        .select('name')
        .eq('id', orgId)
        .single()

      const customer = await stripe.customers.create({
        metadata: { org_id: orgId, user_id: user.id },
        name: org?.name ?? undefined,
      })

      await serviceClient.from('billing_customers').insert({
        org_id: orgId,
        stripe_customer_id: customer.id,
      })
    }

    const url = await billingService.createCheckoutSession(
      serviceClient,
      orgId,
      priceId,
      user.id
    )

    return NextResponse.json({ url })
  } catch (err) {
    console.error('Checkout error:', err)
    const message = err instanceof Error ? err.message : 'Checkout failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
