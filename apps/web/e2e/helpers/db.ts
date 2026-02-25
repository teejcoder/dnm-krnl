/**
 * DB helpers for E2E tests — use the service role client to set up and tear
 * down test data without going through the UI.
 */
import { createClient } from '@supabase/supabase-js'

function getAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

export async function getTestUserContext(email: string) {
  const admin = getAdminClient()
  const { data: { users } } = await admin.auth.admin.listUsers()
  const user = users.find((u) => u.email === email)
  if (!user) throw new Error(`Test user not found: ${email}`)

  const { data: profile } = await admin
    .from('user_profiles')
    .select('active_org_id')
    .eq('id', user.id)
    .single()

  if (!profile?.active_org_id) throw new Error('Test user has no active org')
  return { userId: user.id, orgId: profile.active_org_id as string }
}

export async function getFirstCheck(orgId: string) {
  const admin = getAdminClient()
  const { data, error } = await admin
    .from('compliance_checks')
    .select('id, policy_id')
    .eq('org_id', orgId)
    .limit(1)
    .single()
  if (error) throw new Error(`getFirstCheck: ${error.message}`)
  return data as { id: string; policy_id: string }
}

export async function seedFinding(orgId: string, checkId: string, policyId: string) {
  const admin = getAdminClient()
  const { data, error } = await admin
    .from('compliance_findings')
    .insert({
      org_id: orgId,
      check_id: checkId,
      policy_id: policyId,
      message: 'E2E: Configuration drift detected in access control policy.',
      severity: 'high',
      detected_at: new Date().toISOString(),
    })
    .select('id')
    .single()
  if (error) throw new Error(`seedFinding: ${error.message}`)
  return data.id as string
}

export async function createTestUser(email: string, name: string, password = 'Test1234!') {
  const admin = getAdminClient()
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: name },
  })
  if (error) throw new Error(`createTestUser: ${error.message}`)
  return data.user
}
