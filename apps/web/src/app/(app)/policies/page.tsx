import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { getActiveOrgOrThrow } from '@dnm/kernel/server'
import { policyService } from '@dnm/module-compliance/server'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Plus } from 'lucide-react'

export default async function PoliciesPage() {
  const supabase = await createClient()
  let ctx
  try {
    ctx = await getActiveOrgOrThrow(supabase)
  } catch {
    redirect('/onboarding')
  }

  const policies = await policyService.list(supabase, ctx.orgId)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Policies</h1>
        <Link href="/policies/new">
          <Button><Plus className="mr-2 h-4 w-4" /> New Policy</Button>
        </Link>
      </div>

      {policies.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No policies yet. Create your first compliance policy.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {policies.map((p) => (
            <Card key={p.id}>
              <CardHeader className="flex flex-row items-center justify-between py-4">
                <div>
                  <CardTitle className="text-base">{p.title}</CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {p.source_type === 'url' ? p.source_value : `${p.source_value.slice(0, 80)}...`}
                  </p>
                </div>
                <Badge variant="secondary">{p.source_type}</Badge>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
