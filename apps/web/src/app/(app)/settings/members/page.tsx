import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActiveOrgOrThrow, orgService } from '@dnm/kernel/server'
import { inviteMemberAction } from '@/actions/org'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export default async function MembersPage() {
  const supabase = await createClient()
  let ctx
  try {
    ctx = await getActiveOrgOrThrow(supabase)
  } catch {
    redirect('/onboarding')
  }

  const [members, invites] = await Promise.all([
    orgService.getMembers(supabase, ctx.orgId),
    orgService.getPendingInvites(supabase, ctx.orgId),
  ])

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Members</h1>

      <Card>
        <CardHeader>
          <CardTitle>Current Members</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {members.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-md border p-3">
                <div>
                  <p className="text-sm font-medium">
                    {m.profile?.display_name ?? 'Unknown'}
                  </p>
                </div>
                <Badge variant="secondary">{m.role}</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {invites.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Pending Invites</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {invites.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between rounded-md border p-3">
                  <span className="text-sm">{inv.email}</span>
                  <Badge variant="outline">{inv.role}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Invite Member</CardTitle>
          <CardDescription>Send an invite to join this organization.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={inviteMemberAction} className="flex items-end gap-3">
            <input type="hidden" name="orgId" value={ctx.orgId} />
            <div className="flex-1 space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" placeholder="member@company.com" required />
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <Select name="role" defaultValue="member">
                <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">Member</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit">Invite</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
