'use client'

import { useTransition } from 'react'
import { switchOrgAction } from '@/actions/org'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface OrgSwitcherProps {
  memberships: { orgId: string; orgName: string; role: string }[]
  activeOrgId: string | null
}

export function OrgSwitcher({ memberships, activeOrgId }: OrgSwitcherProps) {
  const [isPending, startTransition] = useTransition()

  function handleChange(orgId: string) {
    startTransition(() => {
      switchOrgAction(orgId)
    })
  }

  if (memberships.length === 0) {
    return <p className="text-xs text-muted-foreground">No organizations</p>
  }

  return (
    <Select
      value={activeOrgId ?? undefined}
      onValueChange={handleChange}
      disabled={isPending}
    >
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Select org" />
      </SelectTrigger>
      <SelectContent>
        {memberships.map((m) => (
          <SelectItem key={m.orgId} value={m.orgId}>
            {m.orgName}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
