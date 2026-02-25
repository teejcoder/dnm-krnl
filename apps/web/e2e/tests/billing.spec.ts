import { test, expect } from '@playwright/test'
import { AUTH_STATE_REL } from '../constants'

test.use({ storageState: AUTH_STATE_REL })

test('billing page shows FREE plan badge', async ({ page }) => {
  await page.goto('/billing')
  await expect(page.getByRole('heading', { name: 'Billing' })).toBeVisible()
  await expect(page.getByText('FREE')).toBeVisible()
})

test('billing page shows upgrade prompt for free plan', async ({ page }) => {
  await page.goto('/billing')
  await expect(page.getByText('Upgrade to Pro')).toBeVisible()
  await expect(page.getByRole('button', { name: /upgrade/i })).toBeVisible()
})

test('billing page shows correct free plan limits', async ({ page }) => {
  await page.goto('/billing')
  await expect(page.getByText('Plan Limits')).toBeVisible()

  // Free plan: 3 policies, 5 checks, 20 runs/month
  const limitsSection = page.getByText('Plan Limits').locator('..')
  await expect(limitsSection.getByText('3')).toBeVisible()
  await expect(limitsSection.getByText('5')).toBeVisible()
  await expect(limitsSection.getByText('20')).toBeVisible()
})

test('dashboard shows FREE plan badge', async ({ page }) => {
  await page.goto('/dashboard')
  await expect(page.getByText('FREE PLAN')).toBeVisible()
})
