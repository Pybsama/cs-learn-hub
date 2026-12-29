import { expect, test, type Locator, type Page } from '@playwright/test'

import { nextFocus } from './navigation'

async function tabTo(page: Page, control: Locator, back = false) {
  await expect(control).toBeVisible()
  for (let i = 0; i < 35; i++) {
    await nextFocus(page, back)
    if (await control.evaluate((el) => document.activeElement === el)) {
      await expect(control).toBeInViewport()
      expect(await control.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none')
      return
    }
  }
  await expect(control).toBeFocused({ timeout: 500 })
}
test('use only the keyboard to start, make a mistake, recover, finish and choose to rest', async ({
  page,
}) => {
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const key = (name: string) => page.keyboard.press(name)
  const tap = async (name: string, back = false) => {
    await tabTo(page, button(name), back)
    await key('Space')
  }
  await tap('Skip to main content')
  await expect(page.locator('main')).toBeFocused()
  await tap('Switch 8')
  await tap('Switch 4')
  await tap('Send signal')
  await expect(page.locator('.response')).toBeFocused()
  await expect(page.getByText(/1 more/)).toBeVisible()
  await tap('Hint')
  await tap('Switch 1', true)
  await tap('Send signal')
  await expect(page.locator('.response')).toBeFocused()
  await tap('Continue')
  await expect(page.locator('#task')).toBeFocused()
  for (const n of [8, 4, 2, 1]) await tap(`Switch ${n}`)
  await tap('Check counter')
  await expect(page.locator('.response')).toBeFocused()
  await tap('Continue')
  await expect(page.locator('#task')).toBeFocused()
  await tabTo(page, page.getByRole('textbox', { name: 'Your reading' }))
  await page.keyboard.type('22')
  await key('Enter')
  await expect(page.locator('.response')).toBeFocused()
  await tap('Finish lesson')
  await expect(page.locator('.summary h1')).toBeFocused()
  await tabTo(page, page.getByRole('link', { name: 'Stop here' }))
  await key('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A good place to pause')
})

test('a pixel grid has a single entry, stays within its edges and leaves focus on the last edited cell', async ({
  page,
}) => {
  await page.goto('/#/lab')
  const grid = page.locator('.pixel-board')
  const cell = (row: number, col: number) =>
    page.getByRole('button', { name: `Row ${row}, column ${col}`, exact: true })
  await expect(grid.locator('button[tabindex="0"]')).toHaveCount(1, { timeout: 2000 })
  await tabTo(page, cell(1, 1))
  for (const k of ['ArrowUp', 'ArrowLeft']) await page.keyboard.press(k)
  await expect(cell(1, 1)).toBeFocused()
  for (const k of ['End', 'ArrowRight', 'ArrowDown']) await page.keyboard.press(k)
  await expect(cell(2, 5)).toBeFocused()
  await page.keyboard.press('Space')
  await expect(cell(2, 5)).toHaveAttribute('aria-pressed', 'false')
  await nextFocus(page)
  await expect(page.getByRole('button', { name: 'Clear grid' })).toBeFocused()
  await nextFocus(page, true)
  await expect(cell(2, 5)).toBeFocused()
  await page.keyboard.press('Home')
  await expect(cell(2, 1)).toBeFocused()
  await page.reload()
  await expect(cell(2, 5)).toHaveAttribute('aria-pressed', 'false')
})

test('the dock describes its starting square, supports arrow selection and lets Tab leave', async ({
  page,
}) => {
  await page.goto('/#/author/events/follow')
  const grid = page.locator('.dock-grid')
  await expect(grid.locator('button[tabindex="0"]')).toHaveCount(1, { timeout: 2000 })
  const robot = grid.locator('button:has(img)')
  await expect(robot).toHaveCount(1)
  await expect(robot).toHaveAccessibleDescription('Robot')
  await tabTo(page, robot)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Space')
  await expect(grid.locator('[aria-pressed=true]')).toBeFocused()
  await nextFocus(page)
  await expect(grid.locator('button:focus')).toHaveCount(0)
})

test('reduced motion and a tap work together without hiding the signal', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const toggle = page.getByRole('button', { name: 'Switch 8' })
  if (test.info().project.use.hasTouch) await toggle.tap()
  else await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Your signal is 8.', { exact: true })).toBeVisible()
  const running = await page.evaluate(
    () => document.getAnimations().filter((a) => a.playState === 'running').length,
  )
  expect(running).toBe(0)
})

test('the missing row can be read without colour, including in a forced palette', async ({
  page,
  browserName,
}) => {
  await page.goto('/#/author/pixels/patch')
  const dots = page.locator('.read-row .marked .dots i')
  await expect(dots).toHaveCount(5)
  const outline = () => dots.evaluateAll((nodes) => nodes.map((el) => getComputedStyle(el).borderStyle))
  expect(await outline()).toEqual(['solid', 'solid', 'none', 'none', 'none'])
  await expect(page.locator('.read-row .marked')).toContainText('dark, dark, lit, lit, lit')
  if (browserName === 'chromium') {
    await page.emulateMedia({ forcedColors: 'active' })
    const styles = await dots.evaluateAll((nodes) =>
      nodes.map((el) => ({
        fill: getComputedStyle(el).backgroundColor,
        border: getComputedStyle(el).borderStyle,
      })),
    )
    expect(styles[0].fill).not.toBe(styles[2].fill)
    expect(styles[0].border).not.toBe(styles[2].border)
  }
})
