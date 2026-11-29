import { expect, type Page } from '@playwright/test'
import { localStackEnv } from './local-stack'

const { mailpitUrl } = localStackEnv()

/** Polls the local Mailpit inbox for the newest magic link sent to `email`. */
export async function magicLinkFor(email: string): Promise<string> {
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

export async function requestLink(page: Page, email: string) {
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Email me a sign-in link' }).click()
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()
}

/** Signs up a brand-new user through the real magic-link flow and finishes onboarding. Returns their display name. */
export async function signUpNewUser(page: Page, label: string): Promise<string> {
  const tag = Math.random().toString(36).slice(2, 8)
  const email = `e2e-${label}-${tag}@test.local`
  await page.goto('/sign-in')
  await requestLink(page, email)
  await page.goto(await magicLinkFor(email))
  await expect(page.getByRole('heading', { name: 'Welcome to FishingMate' })).toBeVisible()
  const name = `${label} ${tag}`
  await page.getByLabel('Username').fill(`${label}_${tag}`.slice(0, 20))
  await page.getByLabel('Display name').fill(name)
  await page.getByRole('button', { name: 'Create profile' }).click()
  await expect(page.getByRole('heading', { name: 'Welcome to FishingMate' })).toBeHidden()
  return name
}
