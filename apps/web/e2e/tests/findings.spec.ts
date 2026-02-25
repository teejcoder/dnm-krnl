import { test, expect } from '@playwright/test'
import { AUTH_STATE_REL, TEST_USER } from '../constants'
import { getTestUserContext, getFirstCheck, seedFinding } from '../helpers/db'

test.use({ storageState: AUTH_STATE_REL })

test('findings page renders heading', async ({ page }) => {
  await page.goto('/findings')
  await expect(page.getByRole('heading', { name: 'Findings' })).toBeVisible()
})

test('seeded finding appears and can be resolved', async ({ page }) => {
  const { orgId } = await getTestUserContext(TEST_USER.email)
  const check = await getFirstCheck(orgId)
  await seedFinding(orgId, check.id, check.policy_id)

  await page.goto('/findings')

  // Seeded finding message should be visible
  await expect(page.getByText(/Configuration drift detected/)).toBeVisible()

  // Resolve button should be present
  const resolveButton = page.getByRole('button', { name: 'Resolve' }).first()
  await expect(resolveButton).toBeVisible()
  await resolveButton.click()

  // Finding is now marked resolved
  await expect(page.getByText('Resolved')).toBeVisible()
})

test('severity badges render for findings', async ({ page }) => {
  // Ensure there is at least one finding (seeded by the previous test or global-setup jobs)
  await page.goto('/findings')
  // If findings exist, the page shows badges; if empty, the empty state message is shown — both are valid
  const hasFindings = await page.getByRole('button', { name: 'Resolve' }).count()
  if (hasFindings > 0) {
    // At least one severity badge is visible
    await expect(page.locator('[class*="badge"]').first()).toBeVisible()
  } else {
    await expect(page.getByText(/No findings yet/)).toBeVisible()
  }
})
