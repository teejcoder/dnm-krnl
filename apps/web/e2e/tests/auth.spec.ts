import { test, expect } from '@playwright/test'
import { TEST_USER, AUTH_STATE_REL } from '../constants'

test('unauthenticated /dashboard redirects to /login', async ({ page }) => {
  await page.goto('/dashboard')
  await expect(page).toHaveURL(/\/login/)
})

test('unauthenticated /policies redirects to /login', async ({ page }) => {
  await page.goto('/policies')
  await expect(page).toHaveURL(/\/login/)
})

test('login with valid credentials navigates to dashboard', async ({ page }) => {
  await page.goto('/login')
  await page.fill('#email', TEST_USER.email)
  await page.fill('#password', TEST_USER.password)
  await page.click('button[type=submit]')
  await expect(page).toHaveURL(/\/dashboard/)
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
})

test('login with wrong password shows error', async ({ page }) => {
  await page.goto('/login')
  await page.fill('#email', TEST_USER.email)
  await page.fill('#password', 'wrongpassword')
  await page.click('button[type=submit]')
  await expect(page.locator('.text-destructive')).toBeVisible()
  await expect(page).toHaveURL(/\/login/)
})

test('logout returns to login page', async ({ page, browser }) => {
  // Start authenticated
  const context = await browser.newContext({ storageState: AUTH_STATE_REL })
  const authedPage = await context.newPage()
  await authedPage.goto('/dashboard')
  await expect(authedPage).toHaveURL(/\/dashboard/)

  await authedPage.click('button[title="Sign out"]')
  await expect(authedPage).toHaveURL(/\/login/)
  await context.close()
})
