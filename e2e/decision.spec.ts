import { test, expect } from '@playwright/test'
test('the first matching branch stops a route, and either slider can be changed with the keyboard', async ({
  page,
}) => {
  await page.goto('/#/learn/decisions')
  const rain = page.getByRole('slider', { name: 'Rain', exact: true })
  const wind = page.getByRole('slider', { name: 'Wind', exact: true })
  await rain.press('End', { timeout: 3000 })
  await wind.press('End')
  await expect(page.locator('.decision-path')).toContainText('Yes → Tunnel')
  await expect(page.locator('.decision-path')).not.toContainText('Wind')
  await page.getByRole('button', { name: 'Check route' }).click()
  await page.reload()
  await expect(wind).toHaveValue('6')
  await rain.press('Home')
  await expect(page.locator('.decision-path')).toContainText('Wind')
  await expect(page.locator('.decision-path')).toContainText('Yes → Kite')
  await page.getByRole('button', { name: 'Check route' }).click()
  await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible()
})
test('the band is silent until requested and keeps the route available without audio', async ({
  page,
}) => {
  await page.addInitScript(() => Object.defineProperty(window, 'AudioContext', { value: undefined }))
  await page.goto('/#/author/decisions/duet')
  const play = page.getByRole('button', { name: 'Hear March' })
  await expect(play).toBeVisible({ timeout: 2500 })
  await play.click()
  await expect(page.getByText(/Sound is unavailable/)).toBeVisible()
  await expect(page.locator('.decision-path')).toContainText('Yes → March')
})
test('the optional preview produces sound only on demand and ends on its own', async ({ page }) => {
  await page.addInitScript(() => {
    const Current = window.AudioContext
    class Observed extends Current {
      constructor() {
        super()
        document.documentElement.dataset.sound = 'requested'
      }
      override createOscillator() {
        const oscillator = super.createOscillator()
        oscillator.addEventListener('ended', () => {
          document.documentElement.dataset.sound = 'ended'
        })
        return oscillator
      }
    }
    Object.defineProperty(window, 'AudioContext', { value: Observed })
  })
  await page.goto('/#/author/decisions/duet')
  const play = page.getByRole('button', { name: 'Hear March' })
  await expect(play).toBeVisible()
  expect(await page.locator('html').getAttribute('data-sound')).toBeNull()
  await play.click()
  await expect(page.locator('html')).toHaveAttribute('data-sound', 'ended')
  await expect(play).toBeEnabled()
  await page.getByRole('slider', { name: 'Drums', exact: true }).press('Home')
  await expect(page.getByRole('button', { name: 'Hear Hum' })).toBeVisible()
})
