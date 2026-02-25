import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { getActiveOrgOrThrow, billingService } from '@dnm/kernel/server'
import { policyService, findingService, checkService } from '@dnm/module-compliance/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { RunChecksButton } from '@/components/run-checks-button'

export default async function DashboardPage() {
  const supabase = await createClient()
  let ctx
  try {
    ctx = await getActiveOrgOrThrow(supabase)
  } catch {
    redirect('/onboarding')
  }
  const { orgId } = ctx

  const [policyCount, checkCount, unresolvedCount, severityCounts, plan, recentFindings] =
    await Promise.all([
      policyService.count(supabase, orgId),
      checkService.count(supabase, orgId),
      findingService.countUnresolved(supabase, orgId),
      findingService.countBySeverity(supabase, orgId),
      billingService.getOrgPlan(supabase, orgId),
      findingService.list(supabase, orgId, { unresolvedOnly: true, limit: 5 }),
    ])

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <div className="flex items-center gap-3">
          <Badge variant={plan === 'pro' ? 'default' : 'secondary'}>
            {plan.toUpperCase()} plan
          </Badge>
          <RunChecksButton />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Policies</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{policyCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Checks</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{checkCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Open Findings</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{unresolvedCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">High Severity</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-destructive">{severityCounts.high ?? 0}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Findings</CardTitle>
          <Link href="/findings">
            <Button variant="ghost" size="sm">View all</Button>
          </Link>
        </CardHeader>
        <CardContent>
          {recentFindings.length === 0 ? (
            <p className="text-sm text-muted-foreground">No open findings. Run checks to scan for drift.</p>
          ) : (
            <div className="space-y-3">
              {recentFindings.map((f) => (
                <div key={f.id} className="flex items-start justify-between rounded-md border p-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={f.severity === 'high' ? 'destructive' : f.severity === 'med' ? 'default' : 'secondary'}
                      >
                        {f.severity}
                      </Badge>
                      <span className="text-sm font-medium">{f.policy?.title ?? 'Unknown policy'}</span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{f.message}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
