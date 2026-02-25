import { createPolicyAction } from '@/actions/policy'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export default function NewPolicyPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>New Policy</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createPolicyAction} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" name="title" placeholder="Policy title" required />
            </div>
            <div className="space-y-2">
              <Label>Source type</Label>
              <Select name="source_type" defaultValue="text">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="text">Text</SelectItem>
                  <SelectItem value="url">URL</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="source_value">Source value</Label>
              <Input id="source_value" name="source_value" placeholder="Policy text or URL" required />
            </div>
            <Button type="submit">Create Policy</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
