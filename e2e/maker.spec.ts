import { test, expect } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { deck, showState, step } from '../src/engine/studio/device'
test('play, undo and reload preserve the programmed sequence and its explanation', async ({ page }) => {
  await page.goto('/#/learn/studio')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const display = page.locator('.pocket-screen')
  await button('A Water').click({ timeout: 3000 })
  await button('A Water').click()
  await button('Check run').click()
  await expect(page.getByText(/You ended at 2/)).toBeVisible()
  await page.reload()
  await expect(display).toContainText('A tiny seed')
  await button('A Water').click()
  await expect(display).toContainText('In bloom')
  await button('B Rest').click()
  await button('Undo press').click()
  await expect(display).toContainText('In bloom')
  await button('B Rest').click()
  await button('Check run').click()
  await expect(button('Continue')).toBeVisible()
})
test('a downloaded creation needs no script or network and plays every transition', async ({
  page,
  context,
}, info) => {
  await page.goto('/#/author/studio/own')
  const input = page.getByRole('textbox', { name: 'Project name' })
  await input.fill('Rain & <sun> "Hello"')
  await page.getByRole('textbox', { name: 'My goal' }).fill('Private reflection text')
  const event = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download playable page' }).click()
  const out = info.outputPath('my-app.html')
  await (await event).saveAs(out)
  const offline = await context.newPage()
  await context.setOffline(true)
  const requests: string[] = []
  offline.on('request', (req) => {
    if (!req.url().startsWith('file:')) requests.push(req.url())
  })
  const url = pathToFileURL(out).href
  await offline.goto(url)
  const device = offline.locator('section.pocket:visible')
  await expect(device).toHaveCount(1)
  await expect(offline.locator('script,sun')).toHaveCount(0)
  expect(await offline.content()).not.toContain('Private reflection text')
  await expect(device.locator('.pocket-name')).toHaveText('Rain & <sun> "Hello"')
  const m = deck[0]
  await expect(device.locator('.pocket-text strong')).toHaveText(String(m.start))
  for (let n = 0; n < 10; n++)
    for (const key of ['A', 'B'] as const) {
      await offline.goto(`${url}#s${n}`)
      await device.getByRole('link', { name: new RegExp(`^${key}`) }).click()
      const value = step(m, n, key)
      await expect(device.locator('.pocket-text strong')).toHaveText(String(value))
      await expect(device).toContainText(showState(m, value).message)
    }
  await device.getByRole('link', { name: 'Restart' }).click()
  await expect(device.locator('.pocket-text strong')).toHaveText(String(m.start))
  expect(requests).toEqual([])
  expect(
    await offline.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBe(0)
})

test('an original revision survives a failed test, a reload and a change of mind', async ({ page }) => {
  const { studio } = await import('../src/curriculum/synthesis/studio')
  const { solve } = await import('../journeys/interact')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const edit = (name: string) => page.getByRole('textbox', { name, exact: true })
  const option = (name: string) => page.getByRole('combobox', { name, exact: true })
  await page.goto('/#/learn/studio')
  for (const step of studio.steps.slice(0, 3)) {
    await solve(page, step)
    await button('Continue').click()
  }
  const title = edit('Project name')
  await title.fill('Firefly')
  await title.press('Enter')
  await expect(page.locator('.notice')).toHaveCount(0)
  await edit('My goal').fill('Make the firefly glow when a child presses the light twice.')
  await edit('Name A').fill('Light')
  await edit('Name B').fill('Dim')
  await edit('Screen 1 message').fill('Dark')
  await edit('Screen 2 message').fill('Glowing')
  await button('Draw').click()
  const cell = button('Row 1, column 1, background')
  await cell.focus()
  await cell.press('ArrowRight')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Space')
  const pixel = button('Row 2, column 2, ink 1')
  await expect(pixel).toBeFocused()
  await button('Clear').click()
  await button('Undo pixel edit').click()
  await expect(pixel).toBeVisible()
  await button('Idea').click()
  await page.getByText('Choose a brief or invent one').click()
  await button('Day and night').click()
  await button('Keep my design').click()
  await expect(title).toHaveValue('Firefly')
  await button('Tests').click()
  await button('Add A to test 1').click()
  await button('Add A to test 1').click()
  await edit('Press sequence 2').fill('Aab')
  for (const i of ['1', '2']) {
    await option(`Final n · ${i}`).selectOption(i === '1' ? '2' : '1')
    await option(`Screen · ${i}`).selectOption(i === '1' ? '2' : '1')
  }
  await button('Run both tests').click()
  await expect(page.locator('.trial-results')).toContainText('Different result')
  await button('Keep first version').click()
  await button('Check project').click()
  await expect(page.locator('.notice')).toContainText('Change a rule')
  await page.reload()
  await expect(title).toHaveValue('Firefly')
  await button('Draw').click()
  await expect(pixel).toBeVisible()
  await button('Rules').click()
  await option('Compare with').selectOption('0')
  await expect(page.getByText(/Only screen 2 can appear/)).toBeVisible()
  await option('Compare with').selectOption('2')
  if (page.viewportSize()?.width === 375) {
    await button('Try my machine').click()
    await expect(button('A Light')).toBeInViewport()
  }
  await button('A Light').click()
  await button('A Light').click()
  await expect(page.locator('.pocket-text')).toContainText('Glowing')
  await button('Play first version').click()
  await expect(page.locator('.pocket-text')).toContainText('Dark')
  await button('Back to current version').click()
  if (page.viewportSize()?.width === 375) {
    await button('Back to editor').click()
    await expect(button('Rules')).toBeFocused()
  }
  await button('Tests').click()
  await button('Run both tests').click()
  await expect(page.locator('.trial-results [data-ok="true"]')).toHaveCount(2)
  await button('Reflect').click()
  await edit('What did you change and why?').fill(
    'The light came on too late. Moving the threshold to 2 let AA glow and AAB dim.',
  )
  await button('Check project').click()
  await expect(button('Finish lesson')).toBeVisible()
  await button('Finish lesson').click()
  await expect(page.locator('.summary')).toContainText('built, tested and revised')
})
