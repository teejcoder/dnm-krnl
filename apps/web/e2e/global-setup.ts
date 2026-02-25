import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import fs from 'fs'
import dotenv from 'dotenv'
import path from 'path'

dotenv.config({ path: path.resolve(__dirname, '../../../.env') })

import { TEST_USER, AUTH_STATE_PATH } from './constants'

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. ' +
      'Ensure Supabase is running (pnpm supabase:start) and .env is populated.'
    )
  }
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}

export default async function globalSetup() {
  const admin = getAdminClient()

  // Remove existing test user and their orgs for a clean slate
  const { data: { users } } = await admin.auth.admin.listUsers()
  const existing = users.find((u) => u.email === TEST_USER.email)
  if (existing) {
    const { data: memberships } = await admin
      .from('org_members')
      .select('org_id')
      .eq('user_id', existing.id)
    for (const m of memberships ?? []) {
      await admin.from('orgs').delete().eq('id', m.org_id)
    }
    await admin.auth.admin.deleteUser(existing.id)
  }

  // Create test user — email_confirm: true skips email verification
  const { error } = await admin.auth.admin.createUser({
    email: TEST_USER.email,
    password: TEST_USER.password,
    email_confirm: true,
    user_metadata: { display_name: TEST_USER.name },
  })
  if (error) throw new Error(`Failed to create E2E test user: ${error.message}`)

  fs.mkdirSync(path.dirname(AUTH_STATE_PATH), { recursive: true })

  // Drive the full onboarding flow via browser and save the resulting session
  const browser = await chromium.launch()
  const context = await browser.newContext()
  const page = await context.newPage()

  // Login
  await page.goto('http://localhost:3000/login')
  await page.fill('#email', TEST_USER.email)
  await page.fill('#password', TEST_USER.password)
  await page.click('button[type=submit]')
  await page.waitForURL(/\/onboarding/)

  // Step 1: Create org
  await page.fill('input[name=name]', 'Test Organization')
  await page.click('button:has-text("Create Organization")')
  await page.waitForURL(/onboarding\?step=2/)

  // Step 2: Create policy (source_type defaults to "text")
  await page.fill('input[name=title]', 'SOC 2 Access Control')
  await page.fill('input[name=source_value]', 'All access to production must be logged and reviewed.')
  await page.click('button:has-text("Create Policy")')
  await page.waitForURL(/onboarding\?step=3/)

  // Step 3: Create check (frequency defaults to "daily", policy auto-selected)
  await page.fill('input[name=name]', 'Daily Access Check')
  await page.click('button:has-text("Create Check")')
  await page.waitForURL(/onboarding\?step=4/)

  // Step 4: Enqueue jobs
  await page.click('button:has-text("Run Checks Now")')
  await page.waitForURL(/\/dashboard/)

  await context.storageState({ path: AUTH_STATE_PATH })
  await browser.close()
}
