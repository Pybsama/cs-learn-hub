import { expect, test } from '@playwright/test'
import { key } from '../src/progress/book'
import { readFile } from 'node:fs/promises'

test('draw with C, trace a broken pixel, pin and restore, then make an X a different way', async ({
  page,
}) => {
  await page.goto('/#/explore')
  await page.getByRole('link', { name: 'Draw with code' }).click()
  const rule = page.getByRole('textbox', { name: 'Light a pixel when' })
  const pick = (name: string) => page.getByRole('button', { name, exact: true })
  const explanation = page.locator('.pixel-calculation')
  await expect(rule).toHaveValue('x == y')
  await expect(page.locator('.rule-grid button')).toHaveCount(25)
  await pick('Keep this version').click()
  await rule.fill('y / x')
  await expect(page.getByText(/5 pixels stopped/)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Save picture' })).toHaveCount(0)
  await pick('? · Inspect x 0, y 1, stopped').click()
  await expect(explanation).toContainText(/divisor is zero/)
  await expect(explanation).toContainText('1 / 0 → stopped')
  await expect(page.getByText(/skip a division/)).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(pick('1 · Inspect x 1, y 1, on')).toBeFocused()
  await expect(explanation).toContainText('1 / 1 → 1')
  await rule.fill('x == 0 || 1 / x')
  await pick('1 · Inspect x 0, y 0, on').click()
  await expect(explanation).toContainText('right side skipped')
  await rule.fill('x +')
  await page.reload()
  await expect(rule).toHaveValue('x +')
  await pick('Restore kept rule').click()
  await expect(rule).toHaveValue('x == y')
  await page.getByLabel('Compare with').selectOption('cross')
  await expect(page.locator('.rule-compare')).toContainText('4 pixels differ')
  await pick('Inspect first difference').click()
  await expect(explanation).toContainText('x = 4')
  await expect(explanation).toContainText('should be on')
  await pick('Hint').click()
  await expect(page.getByText(/sums along the other/)).toBeVisible()
  await rule.fill('4 - y == x || y == x')
  await expect(page.locator('.rule-compare')).toContainText('All 25 pixels match')
  await page.reload()
  await expect(page.locator('.rule-compare')).toContainText('All 25 pixels match')
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Save picture' }).click(),
  ])
  const picture = await readFile(await file.path(), 'utf8')
  expect(picture.match(/<rect /g)).toHaveLength(10)
  expect(picture).not.toMatch(/script|<foreignObject|4 - y/)
  const book = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), key)
  expect(book.attempts).toEqual([])
  expect(book.pattern.rule).toBe('4 - y == x || y == x')
  expect(book.postcard).toBeUndefined()
})

test('try several examples without losing a draft and see both equals signs as typed', async ({
  page,
}) => {
  await page.goto('/#/patterns')
  const rule = page.getByRole('textbox', { name: 'Light a pixel when' })
  await rule.fill('x + 1 == y')
  await page.getByRole('button', { name: 'Steps', exact: true }).click()
  await page.getByRole('button', { name: 'Stripes', exact: true }).click()
  await expect(rule).toHaveValue('x % 2 == 0')
  await page.getByRole('button', { name: 'Undo rule change' }).click()
  await expect(rule).toHaveValue('x + 1 == y')
  await expect(rule).toHaveCSS('font-variant-ligatures', 'none')
  await expect(page.locator('.pixel-calculation code')).toHaveCSS('font-variant-ligatures', 'none')
  await page.reload()
  await expect(rule).toHaveValue('x + 1 == y')
})

test('the saved postcard can inspire a rule without being overwritten and transfers require a choice', async ({
  page,
}) => {
  await page.goto('/#/lab')
  await page.getByRole('button', { name: 'Clear grid' }).click()
  await page.getByRole('button', { name: 'Row 1, column 1', exact: true }).click()
  await page.getByRole('link', { name: 'Draw with code' }).click()
  await page.getByLabel('Compare with').selectOption('postcard')
  await page.getByRole('textbox', { name: 'Light a pixel when' }).fill('x + y == 0')
  await expect(page.locator('.pixel-comparison')).toContainText('All 25 pixels match')
  await page.getByRole('button', { name: 'Stripes' }).click()
  await page.reload()
  const original = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}').postcard,
    key,
  )
  expect(original).toBe(`1${'0'.repeat(24)}`)
  await page.getByRole('button', { name: 'Use on postcard' }).click()
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').postcard, key)).toBe(
    original,
  )
  await page.getByRole('button', { name: 'Use on postcard' }).click()
  await page.getByRole('button', { name: 'Replace postcard' }).click()
  await expect(page.locator('h1')).toHaveText('Pixel postcard')
  await expect(page.getByLabel('Five characters')).toHaveValue('VVVVV')
  await page.reload()
  await expect(page.getByLabel('Five characters')).toHaveValue('VVVVV')
})

test('a backup describes the artwork before replacing anything and restores both versions', async ({
  page,
}) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const rule = page.getByRole('textbox', { name: 'Light a pixel when' })
  await page.goto('/#/patterns')
  await button('Keep this version').click()
  await button('Use on postcard').click()
  await page.getByRole('link', { name: 'Draw with code' }).click()
  await rule.fill('x /')
  await page.getByLabel('Compare with').selectOption('postcard')
  await page.goto('/#/data')
  const [file] = await Promise.all([page.waitForEvent('download'), button('Download backup').click()])
  await button('Clear saved work').click()
  await button('Clear this browser').click()
  await page.getByLabel('Choose a backup').setInputFiles(await file.path())
  const summary = page.locator('.notice').filter({ has: button('Restore this backup') })
  await expect(summary).toContainText('pixel postcard')
  await expect(summary).toContainText('drawing rule')
  await button('Restore this backup').click()
  await page.goto('/#/patterns')
  await expect(rule).toHaveValue('x /')
  await expect(page.getByLabel('Compare with')).toHaveValue('postcard')
  await button('Restore kept rule').click()
  await expect(page.locator('.rule-compare')).toContainText('All 25 pixels match')
  await button('Undo rule change').click()
  await expect(rule).toHaveValue('x /')
})
