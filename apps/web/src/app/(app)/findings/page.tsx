import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveOrgOrThrow } from '@dnm/kernel/server'
import { findingService } from '@dnm/module-compliance/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ResolveFindingButton } from '@/components/resolve-finding-button'

export default async function FindingsPage() {
  const supabase = await createClient()
  let ctx
  try {
    ctx = await getActiveOrgOrThrow(supabase)
  } catch {
    redirect('/onboarding')
  }

  const findings = await findingService.list(supabase, ctx.orgId)

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Findings</h1>

      {findings.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">
              No findings yet. Run checks and process jobs with <code className="rounded bg-muted px-1 text-sm">pnpm worker</code>.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {findings.map((f) => (
            <Card key={f.id}>
              <CardHeader className="flex flex-row items-start justify-between py-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        f.severity === 'high'
                          ? 'destructive'
                          : f.severity === 'med'
                            ? 'default'
                            : 'secondary'
                      }
                    >
                      {f.severity}
                    </Badge>
                    <CardTitle className="text-base">
                      {f.policy?.title ?? 'Unknown policy'}
                    </CardTitle>
                    {f.resolved_at && (
                      <Badge variant="outline">Resolved</Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{f.message}</p>
                  <p className="text-xs text-muted-foreground">
                    Check: {f.check?.name ?? 'Unknown'} &middot;{' '}
                    {new Date(f.detected_at).toLocaleString()}
                  </p>
                </div>
                {!f.resolved_at && <ResolveFindingButton findingId={f.id} />}
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
