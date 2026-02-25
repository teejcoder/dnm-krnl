'use client'

import { useTransition } from 'react'
import { toast } from 'sonner'
import { resolveFindingAction } from '@/actions/finding'
import { Button } from '@/components/ui/button'
import { CheckCircle } from 'lucide-react'

export function ResolveFindingButton({ findingId }: { findingId: string }) {
  const [isPending, startTransition] = useTransition()

  function handleResolve() {
    startTransition(async () => {
      try {
        await resolveFindingAction(findingId)
        toast.success('Finding resolved')
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to resolve')
      }
    })
  }

  return (
    <Button variant="outline" size="sm" onClick={handleResolve} disabled={isPending}>
      <CheckCircle className="mr-1 h-3 w-3" />
      {isPending ? 'Resolving...' : 'Resolve'}
    </Button>
  )
}
