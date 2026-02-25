import { createClient } from './supabase/server'
import {
  requireUser as _requireUser,
  getActiveOrgOrThrow as _getActiveOrg,
} from '@dnm/kernel/server'

export async function requireUser() {
  const supabase = await createClient()
  return { user: await _requireUser(supabase), supabase }
}

export async function getActiveOrgOrThrow() {
  const supabase = await createClient()
  const result = await _getActiveOrg(supabase)
  return { ...result, supabase }
}
