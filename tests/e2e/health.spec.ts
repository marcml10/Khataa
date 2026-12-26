import { expect, test } from '@playwright/test'

test('serves desktop workspace without page errors', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))

  await page.goto('/')
  await expect(page.locator('.laptop-shell')).toBeVisible({ timeout: 15_000 })
  expect(errors).toEqual([])
})
