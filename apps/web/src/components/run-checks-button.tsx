'use client'

import { useTransition } from 'react'
import { toast } from 'sonner'
import { runChecksAction } from '@/actions/check'
import { Button } from '@/components/ui/button'
import { Play } from 'lucide-react'

export function RunChecksButton() {
  const [isPending, startTransition] = useTransition()

  function handleClick() {
    startTransition(async () => {
      try {
        await runChecksAction()
        toast.success('Checks enqueued. Run the worker to process them.')
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to run checks')
      }
    })
  }

  return (
    <Button onClick={handleClick} disabled={isPending}>
      <Play className="mr-2 h-4 w-4" />
      {isPending ? 'Enqueuing...' : 'Run Checks'}
    </Button>
  )
}
