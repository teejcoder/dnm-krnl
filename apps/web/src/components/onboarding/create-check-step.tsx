'use client'

import { createCheckAction } from '@/actions/check'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface Props {
  policies: { id: string; title: string }[]
}

export function CreateCheckStep({ policies }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Create your first check</CardTitle>
        <CardDescription>Schedule how often to check for drift.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={createCheckAction} className="space-y-4">
          <input type="hidden" name="from" value="onboarding" />
          <div className="space-y-2">
            <Label>Policy</Label>
            <Select name="policy_id" defaultValue={policies[0]?.id}>
              <SelectTrigger>
                <SelectValue placeholder="Select policy" />
              </SelectTrigger>
              <SelectContent>
                {policies.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="name">Check name</Label>
            <Input id="name" name="name" placeholder="e.g., Daily access control check" required />
          </div>
          <div className="space-y-2">
            <Label>Frequency</Label>
            <Select name="frequency" defaultValue="daily">
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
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
  )
}
