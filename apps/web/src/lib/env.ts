import { z } from 'zod'

const clientEnv = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string().min(1),
})

const serverEnv = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  STRIPE_SECRET_KEY: z.string().min(1),
  STRIPE_WEBHOOK_SECRET: z.string().min(1),
  APP_URL: z.string().url().default('http://localhost:3000'),
})

export function getClientEnv() {
  const result = clientEnv.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
  })
  if (!result.success) {
    throw new Error(
      `Missing client env vars:\n${result.error.issues.map((i) => `  ${i.path}: ${i.message}`).join('\n')}`
    )
  }
  return result.data
}

export function getServerEnv() {
  const result = serverEnv.safeParse(process.env)
  if (!result.success) {
    throw new Error(
      `Missing server env vars:\n${result.error.issues.map((i) => `  ${i.path}: ${i.message}`).join('\n')}`
    )
  }
  return result.data
}
