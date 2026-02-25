'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { runChecksAction } from '@/actions/check'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Play } from 'lucide-react'

export function RunCheckStep() {
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  function handleRun() {
    startTransition(async () => {
      try {
        await runChecksAction()
        toast.success('Checks enqueued! Run `pnpm worker` to process them, then check Findings.')
        setTimeout(() => router.push('/dashboard'), 2000)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to run checks')
      }
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Run your first check</CardTitle>
        <CardDescription>
          This enqueues a job. Run <code className="rounded bg-muted px-1 text-sm">pnpm worker</code> in
          another terminal to process it and generate findings.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button onClick={handleRun} disabled={isPending} size="lg">
          <Play className="mr-2 h-4 w-4" />
          {isPending ? 'Enqueuing...' : 'Run Checks Now'}
        </Button>
      </CardContent>
    </Card>
  )
}
