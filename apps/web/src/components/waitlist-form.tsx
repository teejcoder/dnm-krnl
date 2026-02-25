'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function WaitlistForm() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatus('loading')

    // Capture UTM params from URL
    const params = new URLSearchParams(window.location.search)

    const res = await fetch('/api/waitlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        ref_code: params.get('ref') ?? undefined,
        utm_source: params.get('utm_source') ?? undefined,
        utm_medium: params.get('utm_medium') ?? undefined,
        utm_campaign: params.get('utm_campaign') ?? undefined,
      }),
    })

    if (res.ok) {
      setStatus('success')
      setMessage('You\'re on the list!')
      setEmail('')
    } else {
      const data = await res.json().catch(() => ({}))
      setStatus('error')
      setMessage(data.error ?? 'Something went wrong')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <Input
        type="email"
        placeholder="you@company.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        disabled={status === 'loading' || status === 'success'}
      />
      <Button type="submit" disabled={status === 'loading' || status === 'success'}>
        {status === 'loading' ? 'Joining...' : status === 'success' ? 'Joined!' : 'Join'}
      </Button>
      {message && (
        <p className={`ml-2 self-center text-sm ${status === 'error' ? 'text-destructive' : 'text-muted-foreground'}`}>
          {message}
        </p>
      )}
    </form>
  )
}
