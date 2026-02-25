import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { getActiveOrgOrThrow } from '@dnm/kernel/server'
import { checkService } from '@dnm/module-compliance/server'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { RunChecksButton } from '@/components/run-checks-button'
import { Plus } from 'lucide-react'

export default async function ChecksPage() {
  const supabase = await createClient()
  let ctx
  try {
    ctx = await getActiveOrgOrThrow(supabase)
  } catch {
    redirect('/onboarding')
  }

  const checks = await checkService.list(supabase, ctx.orgId)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Checks</h1>
        <div className="flex gap-2">
          <RunChecksButton />
          <Link href="/checks/new">
            <Button variant="outline"><Plus className="mr-2 h-4 w-4" /> New Check</Button>
          </Link>
        </div>
      </div>

      {checks.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No checks yet. Create a check to start monitoring.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {checks.map((c) => (
            <Card key={c.id}>
              <CardHeader className="flex flex-row items-center justify-between py-4">
                <div>
                  <CardTitle className="text-base">{c.name}</CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Policy: {c.policy?.title ?? 'Unknown'}
                  </p>
                </div>
                <Badge variant="secondary">{c.frequency}</Badge>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
