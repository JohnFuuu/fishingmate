import { expect, test, type Page } from '@playwright/test'
import { localStackEnv } from './local-stack'

const { mailpitUrl } = localStackEnv()

/** Polls the local Mailpit inbox for the newest magic link sent to `email`. */
async function magicLinkFor(email: string): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const search = await fetch(`${mailpitUrl}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`).then(r => r.json())
    const id = search.messages?.[0]?.ID
    if (id) {
      const msg = await fetch(`${mailpitUrl}/api/v1/message/${id}`).then(r => r.json())
      const link = /href="([^"]+\/auth\/v1\/verify[^"]+)"/.exec(msg.HTML)?.[1]
      if (link) return link.replace(/&amp;/g, '&')
    }
    await new Promise(r => setTimeout(r, 250))
  }
  throw new Error(`No magic link email for ${email}`)
}

async function requestLink(page: Page, email: string) {
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Email me a sign-in link' }).click()
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()
}

test('magic link → onboarding → profile → sign out', async ({ page }) => {
  const tag = Math.random().toString(36).slice(2, 8)
  const email = `e2e-${tag}@test.local`

  await page.goto('/profile')
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fprofile$/)
  await requestLink(page, email)

  await page.goto(await magicLinkFor(email))
  await expect(page.getByRole('heading', { name: 'Welcome to FishingMate' })).toBeVisible()
  await page.getByLabel('Username').fill(`e2e_${tag}`)
  await page.getByLabel('Display name').fill('Ella Test')
  await page.getByRole('button', { name: 'Create profile' }).click()

  await expect(page).toHaveURL(/\/profile$/)
  await expect(page.getByRole('heading', { name: 'Ella Test' })).toBeVisible()
  await expect(page.getByText(`@e2e_${tag}`)).toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Ella Test' })).toBeVisible()

  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('status').filter({ hasText: 'Signed out' })).toBeVisible()
  await page.goto('/profile')
  await expect(page).toHaveURL(/\/sign-in/)
})

test('a used magic link shows a friendly error', async ({ page }) => {
  const email = `e2e-reuse-${Math.random().toString(36).slice(2, 8)}@test.local`
  await page.goto('/sign-in')
  await requestLink(page, email)
  const link = await magicLinkFor(email)
  await page.goto(link)
  await expect(page.getByRole('heading', { name: 'Welcome to FishingMate' })).toBeVisible()
  await page.context().clearCookies()
  await page.evaluate(() => localStorage.clear())
  await page.goto(link)
  await expect(page.getByRole('heading', { name: 'This sign-in link didn’t work' })).toBeVisible()
})
