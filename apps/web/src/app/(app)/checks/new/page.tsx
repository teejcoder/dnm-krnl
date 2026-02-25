import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveOrgOrThrow } from '@dnm/kernel/server'
import { policyService } from '@dnm/module-compliance/server'
import { createCheckAction } from '@/actions/check'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export default async function NewCheckPage() {
  const supabase = await createClient()
  let ctx
  try {
    ctx = await getActiveOrgOrThrow(supabase)
  } catch {
    redirect('/onboarding')
  }

  const policies = await policyService.list(supabase, ctx.orgId)

  if (policies.length === 0) {
    redirect('/policies/new')
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>New Check</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createCheckAction} className="space-y-4">
            <div className="space-y-2">
              <Label>Policy</Label>
              <Select name="policy_id" defaultValue={policies[0]?.id}>
                <SelectTrigger><SelectValue placeholder="Select policy" /></SelectTrigger>
                <SelectContent>
                  {policies.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">Check name</Label>
              <Input id="name" name="name" placeholder="Check name" required />
            </div>
            <div className="space-y-2">
              <Label>Frequency</Label>
              <Select name="frequency" defaultValue="daily">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit">Create Check</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
