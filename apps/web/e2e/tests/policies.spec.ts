import { test, expect } from '@playwright/test'
import { AUTH_STATE_REL } from '../constants'

test.use({ storageState: AUTH_STATE_REL })

test('policies page lists existing policy from onboarding', async ({ page }) => {
  await page.goto('/policies')
  await expect(page.getByRole('heading', { name: 'Policies' })).toBeVisible()
  await expect(page.getByText('SOC 2 Access Control')).toBeVisible()
})

test('New Policy button navigates to creation form', async ({ page }) => {
  await page.goto('/policies')
  await page.getByRole('link', { name: /new policy/i }).click()
  await expect(page).toHaveURL(/\/policies\/new/)
  await expect(page.getByText('New Policy')).toBeVisible()
})

test('creates a new policy and shows it in the list', async ({ page }) => {
  await page.goto('/policies/new')
  await page.fill('#title', 'GDPR Data Retention Policy')
  await page.fill('#source_value', 'Personal data must not be retained beyond the purpose of collection.')
  await page.click('button:has-text("Create Policy")')

  await expect(page).toHaveURL(/\/policies$/)
  await expect(page.getByText('GDPR Data Retention Policy')).toBeVisible()
})

test('policy source type can be changed to URL', async ({ page }) => {
  await page.goto('/policies/new')
  await page.fill('#title', 'PCI-DSS URL Policy')

  // Open the source type combobox and select URL
  await page.getByRole('combobox').click()
  await page.getByRole('option', { name: 'URL' }).click()

  await page.fill('#source_value', 'https://example.com/pci-dss-policy')
  await page.click('button:has-text("Create Policy")')

  await expect(page).toHaveURL(/\/policies$/)
  await expect(page.getByText('PCI-DSS URL Policy')).toBeVisible()
})
