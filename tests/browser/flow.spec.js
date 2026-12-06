import { execSync } from 'node:child_process'
import { expect, test } from '@playwright/test'

test.beforeAll(() => {
  execSync('node scripts/seed.js', { stdio: 'ignore' })
})

async function loginAs(page, name) {
  await page.goto('/login')
  await page.getByRole('button', { name: new RegExp(`^${name}`) }).click()
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
  await expect(page.locator('.who')).toContainText(name)
}

test('a visitor sees posts but cannot write', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('article')).toHaveCount(5)
  await expect(page.getByText('Log in to write, edit and delete your own posts.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Publish' })).toHaveCount(0)
})

test('a wrong password shows an error', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Email').fill('alice@example.com')
  await page.getByLabel('Password').fill('not-the-password')
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
  await expect(page.locator('.error')).toHaveText('Wrong email or password')
})

test('Alice logs in, writes a post, edits it and deletes it', async ({ page }) => {
  await loginAs(page, 'Alice')

  await page.getByLabel('Title').fill('Written by a robot')
  await page.getByLabel('Body').fill('This post was typed by an end-to-end test.')
  await page.getByRole('button', { name: 'Publish' }).click()

  const post = page.locator('article', { hasText: 'Written by a robot' })
  await expect(post).toBeVisible()

  await post.getByRole('button', { name: 'Edit' }).click()
  await page.getByLabel('Title').fill('Edited by a robot')
  await page.getByRole('button', { name: 'Save changes' }).click()

  const edited = page.locator('article', { hasText: 'Edited by a robot' })
  await expect(edited).toBeVisible()

  await edited.getByRole('button', { name: 'Delete' }).click()
  await expect(edited).toHaveCount(0)
})

test('Alice gets no buttons on Bob\'s posts and no admin page', async ({ page }) => {
  await loginAs(page, 'Alice')

  const bobPost = page.locator('article', { hasText: 'Hackathon team needed' })
  await expect(bobPost.getByRole('button')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Admin' })).toHaveCount(0)

  await page.goto('/admin')
  await expect(page.getByText('This page is for admins only.')).toBeVisible()
})

test('the admin sees every user and can log out', async ({ page }) => {
  await loginAs(page, 'Admin')

  await page.getByRole('link', { name: 'Admin' }).click()
  await expect(page.locator('.users li')).toHaveCount(3)

  await page.getByRole('button', { name: 'Log out' }).click()
  await expect(page.getByRole('link', { name: 'Log in' }).first()).toBeVisible()
})

test('the API mode switch changes between Vulnerable and Fixed', async ({ page }) => {
  await page.goto('/')
  const pill = page.getByRole('button', { name: /API mode/ })
  await expect(pill).toHaveText('API mode: Vulnerable')
  await pill.click()
  await expect(pill).toHaveText('API mode: Fixed')
  await pill.click()
  await expect(pill).toHaveText('API mode: Vulnerable')
})
