import { expect, test } from '@playwright/test'

test('discover → activities → activity details by URL', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Find your next cast' })).toBeVisible()
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Activities' }).click()
  await page.getByRole('heading', { name: 'Sunrise snapper session' }).click()
  await expect(page).toHaveURL(/\/activities\/[0-9a-f-]{36}$/)
  await expect(page.getByRole('heading', { name: 'Sunrise snapper session' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Sunrise snapper session' })).toBeVisible()
})

test('spot list view links to spot details', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'List' }).click()
  await page.getByRole('link', { name: /Westhaven breakwater/ }).click()
  await expect(page.getByRole('heading', { name: 'Sample: Westhaven breakwater' })).toBeVisible()
})
