import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveOrgOrThrow, billingService } from '@dnm/kernel/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { UpgradeButton } from '@/components/upgrade-button'

export default async function BillingPage() {
  const supabase = await createClient()
  let ctx
  try {
    ctx = await getActiveOrgOrThrow(supabase)
  } catch {
    redirect('/onboarding')
  }

  const [plan, subscription] = await Promise.all([
    billingService.getOrgPlan(supabase, ctx.orgId),
    billingService.getSubscription(supabase, ctx.orgId),
  ])

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Billing</h1>

      <Card>
        <CardHeader>
          <CardTitle>Current Plan</CardTitle>
          <CardDescription>Manage your subscription and billing.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3">
            <Badge variant={plan === 'pro' ? 'default' : 'secondary'} className="text-lg px-3 py-1">
              {plan.toUpperCase()}
            </Badge>
            {subscription && (
              <span className="text-sm text-muted-foreground">
                Status: {subscription.status}
                {subscription.cancel_at_period_end && ' (canceling at period end)'}
              </span>
            )}
          </div>

          {plan === 'free' && (
            <div className="rounded-lg border p-4">
              <h3 className="font-semibold">Upgrade to Pro</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Get 100 policies, 500 checks, and 10,000 runs per month.
              </p>
              <div className="mt-4">
                <UpgradeButton />
              </div>
            </div>
          )}

          {plan === 'pro' && subscription && (
            <div className="text-sm text-muted-foreground">
              {subscription.current_period_end && (
                <p>
                  Current period ends:{' '}
                  {new Date(subscription.current_period_end).toLocaleDateString()}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Plan Limits</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { label: 'Policies', free: 3, pro: 100 },
              { label: 'Checks', free: 5, pro: 500 },
              { label: 'Runs / month', free: 20, pro: '10,000' },
            ].map((item) => (
              <div key={item.label} className="rounded-md border p-3">
                <p className="text-sm font-medium">{item.label}</p>
                <p className="text-2xl font-bold">
                  {plan === 'pro' ? item.pro : item.free}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
