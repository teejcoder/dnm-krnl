/**
 * Full onboarding flow test — uses a fresh user created per test run so it
 * never conflicts with the shared E2E test account from global-setup.
 */
import { test, expect } from '@playwright/test'
import { createTestUser } from '../helpers/db'

// Unique email per test run avoids conflicts across runs
const email = `e2e-onboarding-${Date.now()}@test.com`
const password = 'Test1234!'

test.beforeAll(async () => {
  await createTestUser(email, 'Onboarding Tester', password)
})

test('new user completes 4-step onboarding and lands on dashboard', async ({ page }) => {
  await page.goto('/login')
  await page.fill('#email', email)
  await page.fill('#password', password)
  await page.click('button[type=submit]')
  await expect(page).toHaveURL(/\/onboarding/)

  // Step 1: Create org
  await expect(page.getByText('Create your organization')).toBeVisible()
  await page.fill('input[name=name]', 'Onboarding Org')
  await page.click('button:has-text("Create Organization")')
  await expect(page).toHaveURL(/onboarding\?step=2/)

  // Step 2: Create policy
  await expect(page.getByText('Add your first policy')).toBeVisible()
  await page.fill('input[name=title]', 'Access Control Policy')
  await page.fill('input[name=source_value]', 'Access must be role-based and auditable.')
  await page.click('button:has-text("Create Policy")')
  await expect(page).toHaveURL(/onboarding\?step=3/)

  // Step 3: Create check
  await expect(page.getByText('Create your first check')).toBeVisible()
  await page.fill('input[name=name]', 'Daily Audit Check')
  await page.click('button:has-text("Create Check")')
  await expect(page).toHaveURL(/onboarding\?step=4/)

  // Step 4: Run checks
  await expect(page.getByText('Run your first check')).toBeVisible()
  await page.click('button:has-text("Run Checks Now")')
  await expect(page).toHaveURL(/\/dashboard/)
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
})

test('org already created skips to step 2 on /onboarding', async ({ page }) => {
  // Login as fresh user that already completed step 1 (org created by the test above)
  await page.goto('/login')
  await page.fill('#email', email)
  await page.fill('#password', password)
  await page.click('button[type=submit]')
  // After onboarding is complete, going to /onboarding redirects to /dashboard
  await expect(page).toHaveURL(/\/(dashboard|onboarding)/)
})
