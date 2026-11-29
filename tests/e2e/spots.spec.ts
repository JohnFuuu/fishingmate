import { expect, test, type Page } from '@playwright/test'
import { signUpNewUser } from './helpers'

async function waitForMap(page: Page, name: string) {
  const region = page.getByRole('region', { name })
  await expect(region.locator('canvas.maplibregl-canvas')).toBeVisible({ timeout: 20000 })
  // Attribution appears only once the style has loaded, i.e. the map actually rendered.
  await expect(region.getByText(/OpenStreetMap/)).toBeAttached({ timeout: 20000 })
  await expect(page.getByText(/Map unavailable/)).toHaveCount(0)
  return region
}

async function listShows(page: Page, spotName: string) {
  await page.goto('/')
  await page.getByRole('button', { name: 'List' }).click()
  await page.getByLabel('Search spots or areas').fill(spotName)
  return page.getByRole('link', { name: new RegExp(spotName) })
}

test('flag a private spot, then share it publicly', async ({ browser }) => {
  const owner = await (await browser.newContext()).newPage()
  await signUpNewUser(owner, 'owner')
  const spotName = `E2E ledge ${Math.random().toString(36).slice(2, 7)}`

  await owner.goto('/spots/new')
  const map = await waitForMap(owner, 'Map for placing your spot')
  await map.click() // centre of the map = Auckland
  await expect(owner.getByText(/Pin placed · -36\.\d{4}, 174\.\d{4}/)).toBeVisible()
  await owner.getByLabel('Spot name').fill(spotName)
  await owner.getByRole('button', { name: 'Snapper' }).click()
  await owner.getByRole('button', { name: 'Save spot' }).click()

  await expect(owner.getByRole('heading', { name: spotName })).toBeVisible()
  await expect(owner.getByText('Private', { exact: true })).toBeVisible()
  await waitForMap(owner, `Map of ${spotName}`)
  await expect(await listShows(owner, spotName)).toBeVisible()

  const other = await (await browser.newContext()).newPage()
  await signUpNewUser(other, 'other')
  await expect(await listShows(other, spotName)).toHaveCount(0)
  await expect(other.getByText('Be the first to add a spot')).toBeVisible()

  await (await listShows(owner, spotName)).click()
  await owner.getByRole('link', { name: 'Edit' }).click()
  await owner.getByRole('button', { name: /Public/ }).click()
  await owner.getByRole('button', { name: 'Save spot' }).click()
  await expect(owner.getByText('Public', { exact: true })).toBeVisible()

  await expect(await listShows(other, spotName)).toBeVisible()
})

test('signed-out visitors see the real map on Discover', async ({ page }) => {
  await page.goto('/')
  await waitForMap(page, 'Map of fishing spots')
})
