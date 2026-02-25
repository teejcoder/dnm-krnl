'use client'

import { useState } from 'react'
import { createOrgAction } from '@/actions/org'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

export function CreateOrgStep() {
  const [name, setName] = useState('')
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '')

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create your organization</CardTitle>
        <CardDescription>This is the workspace for your team.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={createOrgAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Organization name</Label>
            <Input
              id="name"
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Acme Corp"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="slug">Slug</Label>
            <Input id="slug" name="slug" value={slug} readOnly className="bg-muted" />
          </div>
          <Button type="submit">Create Organization</Button>
        </form>
      </CardContent>
    </Card>
  )
}
