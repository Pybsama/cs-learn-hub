import { test, expect } from '@playwright/test'
test('the editor changes real roles, preserves an unfinished tag and explains a mismatch', async ({
  page,
}) => {
  await page.goto('/#/learn/html')
  const live = page.frameLocator('iframe[title="Live page"]')
  const field = page.getByRole('textbox', { name: 'Page HTML' })
  await expect(live.getByText('Moon market')).toBeVisible({ timeout: 3000 })
  await expect(live.getByRole('heading')).toHaveCount(0)
  await page.getByRole('button', { name: '<h1>', exact: true }).click()
  await expect(live.getByRole('heading', { level: 1 })).toHaveText('Moon market')
  await field.fill('<h1>Moon market</p>')
  await expect(page.getByText(/Line 1.*Close/)).toBeVisible()
  await page.reload()
  await expect(field).toHaveValue('<h1>Moon market</p>')
  await field.fill('<img>')
  await expect(page.getByText(/outside this lab/)).toBeVisible()
  await expect(live.locator('img')).toHaveCount(0)
  await page.getByRole('button', { name: 'Restore' }).click()
  await page.getByRole('button', { name: '<h1>', exact: true }).click()
  await page.getByRole('button', { name: 'Check page' }).click()
  await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible()
})
test('a button has a keyboard action and native details reveal their content', async ({ page }) => {
  await page.goto('/#/learn/html')
  const live = page.frameLocator('iframe[title="Live page"]')
  const field = page.getByRole('textbox', { name: 'Page HTML' })
  await field.fill(
    '<main><button>Chime</button><details><summary>Time</summary><p>Dusk</p></details></main>',
  )
  const key = live.getByRole('button', { name: 'Chime' })
  await key.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('status').filter({ hasText: 'Activated' })).toContainText('Chime')
  await expect(live.getByText('Dusk')).toBeHidden()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Space')
  await expect(live.getByText('Dusk')).toBeVisible()
  await expect
    .poll(() =>
      live
        .locator('body')
        .evaluate((body) => body.scrollHeight <= body.ownerDocument.documentElement.clientHeight + 1),
    )
    .toBe(true)
  await field.fill('<span>Chime</span>')
  await expect(key).toHaveCount(0)
  await expect(page.getByText('Activated Chime')).toHaveCount(0)
})

test('a long second element is readable, editable and recoverable along with the first', async ({
  page,
}) => {
  await page.goto('/#/learn/html')
  const second = page.getByRole('radio', { name: /Open after sunset/ })
  await second.check()
  const tag = page.getByRole('button', { name: '<h1>', exact: true })
  await tag.click()
  const live = page.frameLocator('iframe[title="Live page"]')
  await expect(live.getByRole('heading')).toHaveText('Open after sunset.')
  const field = page.getByRole('textbox', { name: 'Page HTML' })
  await expect(field).toHaveValue('<p>Moon market</p>\n<h1>Open after sunset.</h1>')
  await page.getByRole('button', { name: 'Check page' }).click()
  await expect(page.getByText('Try a change')).toBeVisible()
  await page.reload()
  await expect(live.getByRole('heading')).toHaveText('Open after sunset.')
  await second.check()
  await page.getByRole('button', { name: '<p>', exact: true }).click()
  await page.getByRole('radio', { name: /Moon market/ }).check()
  await tag.click()
  await page.getByRole('button', { name: 'Check page' }).click()
  await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible()
})
