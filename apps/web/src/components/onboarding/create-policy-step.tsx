'use client'

import { createPolicyAction } from '@/actions/policy'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export function CreatePolicyStep() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Add your first policy</CardTitle>
        <CardDescription>Define a compliance baseline to monitor against.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={createPolicyAction} className="space-y-4">
          <input type="hidden" name="from" value="onboarding" />
          <div className="space-y-2">
            <Label htmlFor="title">Policy title</Label>
            <Input id="title" name="title" placeholder="e.g., SOC 2 Access Control Policy" required />
          </div>
          <div className="space-y-2">
            <Label>Source type</Label>
            <Select name="source_type" defaultValue="text">
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="text">Text</SelectItem>
                <SelectItem value="url">URL</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="source_value">Source</Label>
            <Input
              id="source_value"
              name="source_value"
              placeholder="Paste policy text or URL"
              required
            />
          </div>
          <Button type="submit">Create Policy</Button>
        </form>
      </CardContent>
    </Card>
  )
}
