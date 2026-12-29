import { test, expect } from '@playwright/test'
test('the header is not a pixel and the file may be shorter than the request', async ({ page }) => {
  await page.goto('/#/learn/files')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.getByLabel('Bytes requested').selectOption('4')
  await button('Check picture').click()
  await expect(page.getByText(/Skip the header/)).toBeVisible()
  await button('Offset 1, byte 6').click()
  await page.getByLabel('Bytes requested').selectOption('6')
  await expect(page.getByText(/2 bytes missing/)).toBeVisible()
  await page.getByLabel('Bytes requested').selectOption('4')
  await page.reload()
  await expect(page.getByLabel('Bytes requested')).toHaveValue('4')
  await expect(page.getByRole('img', { name: 'Rows 0110 1001 1001 0110' })).toBeVisible()
  await button('Check picture').click()
  await button('Continue').click()
  await expect(page.getByRole('img', { name: /Rows/ })).toHaveCount(0)
})

test('change the length byte without changing the four letters, keep a draft and check unfamiliar lengths', async ({
  page,
}) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/#/practice/files')
  const condition = page.getByRole('textbox', { name: 'Print when' })
  const slider = page.getByRole('slider', { name: 'Letters received' })
  const display = page.locator('.guard-result')
  await expect(condition).toHaveValue('have > 0')
  await expect(display).toContainText('Prints “LAND”')
  await button('Test reader').click()
  await expect(page.locator('.response')).toContainText('4 of 7')
  await condition.fill('have == need')
  await expect(display).toContainText('Holds the name')
  await button('LAND').click()
  await expect(display).toContainText('Prints “LAND”')
  await expect(slider).toHaveValue('4')
  await slider.press('ArrowLeft')
  await expect(display).toContainText('Holds the name')
  await condition.fill('have ==')
  await expect(display).toContainText('ends too early')
  await page.reload()
  await expect(slider).toHaveValue('3')
  await expect(button('LAND')).toHaveAttribute('aria-pressed', 'true')
  await expect(condition).toHaveValue('have ==')
  await button('LANDING').click()
  await slider.press('End')
  await condition.fill('have == 7')
  await expect(display).toContainText('Prints “LANDING”')
  await button('Test reader').click()
  await expect(page.locator('.response')).toContainText('holds back')
  await condition.fill('need <= have')
  await slider.press('Home')
  await expect(display).toContainText('Holds the name')
  await button('Test reader').click()
  await expect(page.locator('.response')).toContainText('Only complete names')
  await button('Finish review').click()
  await page.getByRole('link', { name: 'Review', exact: true }).click()
  await expect(page.locator('.review-mistake')).toContainText('if (have == 7)')
  await page.getByText('Compare your correction').click()
  await expect(page.locator('.review-mistake')).toContainText('if (need <= have)')
})

test('feedback cannot steal keyboard input when a learner returns to the editor before the next paint', async ({
  page,
}) => {
  await page.goto('/#/practice/files')
  const condition = page.getByRole('textbox', { name: 'Print when' })
  await expect(condition).toHaveValue('have > 0')
  // Submit and refocus in the same frame. A pending feedback callback used to
  // redirect subsequent keystrokes away from this new selection.
  await condition.evaluate(
    (element: HTMLInputElement) =>
      new Promise<void>((resolve) => {
        element.form?.requestSubmit()
        queueMicrotask(() => {
          element.focus()
          element.select()
          requestAnimationFrame(() => resolve())
        })
      }),
  )
  await expect(page.locator('.response')).toContainText('4 of 7')
  await expect(condition).toBeFocused({ timeout: 500 })
  await page.keyboard.type('have == need')
  await expect(page.locator('.guard-result')).toContainText('Holds the name')
  await page.reload()
  await expect(condition).toHaveValue('have == need')
})
