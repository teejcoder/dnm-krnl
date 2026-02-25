import { test, expect } from '@playwright/test'
import { AUTH_STATE_REL } from '../constants'

test.use({ storageState: AUTH_STATE_REL })

test('checks page lists existing check from onboarding', async ({ page }) => {
  await page.goto('/checks')
  await expect(page.getByRole('heading', { name: 'Checks' })).toBeVisible()
  await expect(page.getByText('Daily Access Check')).toBeVisible()
})

test('New Check button navigates to creation form', async ({ page }) => {
  await page.goto('/checks')
  await page.getByRole('link', { name: /new check/i }).click()
  await expect(page).toHaveURL(/\/checks\/new/)
  await expect(page.getByText('New Check')).toBeVisible()
})

test('creates a new daily check and shows it in the list', async ({ page }) => {
  await page.goto('/checks/new')
  await page.fill('#name', 'Weekly Perimeter Review')

  // Change frequency from "Daily" to "Weekly"
  await page.getByRole('combobox').filter({ hasText: 'Daily' }).click()
  await page.getByRole('option', { name: 'Weekly' }).click()

  await page.click('button:has-text("Create Check")')
  await expect(page).toHaveURL(/\/checks$/)
  await expect(page.getByText('Weekly Perimeter Review')).toBeVisible()
  await expect(page.getByText('weekly')).toBeVisible()
})

test('Run Checks button is visible on checks page', async ({ page }) => {
  await page.goto('/checks')
  await expect(page.getByRole('button', { name: /run checks/i })).toBeVisible()
})
