import { expect, test } from '@playwright/test'

test('serves desktop workspace or Clerk auth gate and worker health endpoint', async ({
  page,
  request,
}) => {
  const health = await request.get('/api/health')
  expect(health.status()).toBe(200)
  expect(await health.json()).toEqual({ ok: true, service: 'khataa-api' })

  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))

  await page.goto('/')
  const gateOrWorkspace = page
    .locator('.auth-shell, .laptop-shell')
    .first()
  await expect(gateOrWorkspace).toBeVisible()
  expect(errors).toEqual([])
})
