import { expect, test } from '@playwright/test'

test('preview an alternative solution and replay without touching the guest’s work', async ({
  page,
}) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/')
  await button('Switch 4').click()
  await page.goto('/#/author/bits/battery')
  await expect(page.getByRole('heading', { name: 'A low battery' })).toBeVisible()
  await expect(button('Switch 4')).toHaveAttribute('aria-pressed', 'false')
  await button('Switch 8').click()
  await button('Test signal').click()
  await expect(page.getByText(/The battery needs/)).toBeVisible()
  await button('Switch 2').click()
  await button('Test signal').click()
  await expect(page.getByText(/You sent 10/)).toBeVisible()
  await button('Reset preview').click()
  await expect(button('Switch 8')).toHaveAttribute('aria-pressed', 'false')
  await button('Load example').click()
  await button('Test signal').click()
  await expect(page.getByText(/You sent 9/)).toBeVisible()
  await page.getByLabel('Preview lesson').selectOption('pixels')
  await expect(page.getByRole('heading', { name: 'Draw with light' })).toBeVisible()
  await page.getByRole('combobox', { name: 'Activity', exact: true }).selectOption('patch')
  await page.locator('.author summary').click()
  await expect(page.locator('.author details')).toContainText('The scanner starts on the other side')
  await page.getByRole('link', { name: 'Fill a window' }).click()
  await expect(page.locator('h1')).toHaveText('Fill a window')
  await expect(page.locator('.author')).toBeVisible()
  await page.goto('/')
  await expect(button('Switch 4')).toHaveAttribute('aria-pressed', 'true')
  await expect(button('Switch 8')).toHaveAttribute('aria-pressed', 'false')
})

test('a missing author download leaves in-memory lesson work available', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('unavailable')
      },
    }),
  )
  await page.goto('/')
  await page.getByRole('button', { name: 'Switch 4', exact: true }).click()
  await page.getByRole('link', { name: 'Explore', exact: true }).click()
  await expect(page.getByRole('link', { name: /Search trees/ })).toBeVisible()
  await page.route(/\/(?:assets\/Author-[^/]+\.js|src\/app\/Author\.tsx)/, (r) => r.abort())
  await page.getByRole('link', { name: 'Author preview' }).click()
  await expect(page.locator('h1')).toHaveText('Author preview is unavailable')
  await expect(page.getByRole('button', { name: /Reload/ })).toHaveCount(0)
  await page.getByRole('link', { name: 'Return to learning' }).click()
  await expect(page.getByText('Your signal is 4.', { exact: true })).toBeVisible()
  expect(errors).toEqual([])
})
