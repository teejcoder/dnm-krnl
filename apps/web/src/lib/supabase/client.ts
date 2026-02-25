'use client'

import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
    // Return a mock client for demo mode
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return {
      auth: {
        signInWithPassword: async () => ({
          data: {
            user: { id: '00000000-0000-0000-0000-000000000001', email: 'demo@driftmon.dev' },
            session: { access_token: 'demo-token' },
          },
          error: null,
        }),
        signUp: async () => ({
          data: {
            user: { id: '00000000-0000-0000-0000-000000000001', email: 'demo@driftmon.dev' },
            session: { access_token: 'demo-token' },
          },
          error: null,
        }),
        signOut: async () => ({ error: null }),
        getUser: async () => ({
          data: {
            user: { id: '00000000-0000-0000-0000-000000000001', email: 'demo@driftmon.dev' },
          },
          error: null,
        }),
      },
    } as unknown as ReturnType<typeof createBrowserClient>
  }

  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
