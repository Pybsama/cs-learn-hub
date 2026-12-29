import { expect, test, type Download, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { studio } from '../src/curriculum/synthesis/studio'
import { solve } from '../journeys/interact'
import { key } from '../src/progress/book'
import { starterProject, encodeProject } from '../src/engine/studio/project'

function controls(page: Page) {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const visit = (name: string) => page.getByRole('link', { name, exact: true }).click()
  const edit = (name: string) => page.getByRole('textbox', { name, exact: true })
  async function save(label: string) {
    const waiting: Promise<Download> = page.waitForEvent('download')
    await button(label).click()
    return readFile(await (await waiting).path())
  }
  return { button, visit, edit, save }
}
test('free workshop projects can be edited, reopened, exported, copied, deleted and restored', async ({
  page,
}) => {
  const { button, visit, edit, save } = controls(page)
  const log: string[] = []
  page.on('pageerror', (e) => log.push(e.message))
  await page.goto('/#/explore')
  await page.getByRole('link', { name: /Pocket studio/ }).click()
  await page.getByRole('button', { name: /Day and night/ }).click()
  await edit('Project name').fill('Chasing shadows')
  await edit('My goal').fill('A game for two friends')
  await button('Rules').click()
  await page.getByRole('combobox', { name: 'Button A' }).selectOption('flip')
  await button('A Advance').click()
  await expect(page.locator('.pocket-text strong')).toHaveText('8')
  await page.reload()
  await expect(edit('Project name')).toHaveValue('Chasing shadows')
  const file = await save('Download editable project')
  expect(JSON.parse(file.toString()).goal).toBe('A game for two friends')
  await button('Make a copy').click()
  await edit('Project name').fill('Another sunset')
  await visit('All projects')
  await expect(page.getByRole('link', { name: /Chasing shadows/ })).toHaveCount(1)
  await page.getByRole('link', { name: /Another sunset/ }).click()
  await button('Delete project').click()
  await button('Cancel').click()
  await expect(edit('Project name')).toHaveValue('Another sunset')
  await button('Delete project').click()
  await button('Delete this project').click()
  await expect(page.getByRole('link', { name: /Another sunset/ })).toHaveCount(0)
  const upload = page.getByLabel('Open an editable project')
  for (const value of [
    '{}',
    'bad',
    JSON.stringify({ ...starterProject(), version: 10 }),
    'a'.repeat(66000),
  ]) {
    await upload.setInputFiles({
      name: 'bad.json',
      mimeType: 'application/json',
      buffer: Buffer.from(value),
    })
    await expect(page.getByRole('alert')).toContainText('editable')
    await expect(page.getByRole('link', { name: /Chasing shadows/ })).toHaveCount(1)
  }
  await upload.setInputFiles({ name: 'art.json', mimeType: 'application/json', buffer: file })
  await expect(edit('My goal')).toHaveValue('A game for two friends')
  await edit('Project name').fill('From a file')
  await page.getByRole('link', { name: 'My data' }).first().click()
  const backup = await save('Download backup')
  const data = JSON.parse(backup.toString())
  expect(data.projects).toHaveLength(2)
  expect(data.attempts).toHaveLength(0)
  await button('Clear saved work').click()
  await button('Clear this browser').click()
  await page
    .getByLabel('Choose a backup')
    .setInputFiles({ name: 'hub.json', mimeType: 'application/json', buffer: backup })
  await button('Restore this backup').click()
  await page.goto('/#/studio')
  await expect(page.getByRole('link', { name: /Chasing shadows/ })).toHaveCount(1)
  await expect(page.getByRole('link', { name: /From a file/ })).toHaveCount(1)
  if ((page.viewportSize()?.width ?? 0) < 800) await page.setViewportSize({ width: 320, height: 720 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
  expect(log).toEqual([])
})
test('a lesson creation can be played and remixed without changing the recorded answer', async ({
  page,
}) => {
  const { button, visit, edit } = controls(page)
  await page.goto('/#/learn/studio')
  for (const step of studio.steps) {
    await solve(page, step)
    await button(step.role === 'challenge' ? 'Finish lesson' : 'Continue').click()
  }
  await visit('Open my projects')
  const original = page.getByRole('link', { name: /Can we launch\?/ })
  await original.click()
  await expect(edit('Project name')).toHaveCount(0)
  await expect(button('Delete project')).toHaveCount(0)
  await expect(page.getByText(/One unit per press/)).toBeVisible()
  const before = await page.evaluate((k) => localStorage.getItem(k), key)
  await page.getByText('What did my tests miss?').click()
  await button('It stays').click()
  await expect(page.locator('.extra-press [role=status]')).toContainText('Fill the tank')
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(before)
  await button('Make a copy').click()
  await edit('Project name').fill('Go')
  await visit('All projects')
  await page.reload()
  await original.click()
  await expect(page.locator('.pocket-name')).toHaveText('Can we launch?')
  const book = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), key)
  expect(book.stops.at(-1).choice).toBe('workshop')
  expect(JSON.parse(book.attempts.at(-1).answer).device.title).toBe('Can we launch?')
})
test('an unavailable project page gives a route back and an import cannot break the shelf', async ({
  page,
}) => {
  await page.goto('/#/studio/p-doesnotexist')
  await page.getByRole('link', { name: 'All projects' }).click()
  const project = starterProject()
  project.device.title = 'Longletters'.repeat(2)
  project.device.messages[0] = 'm'.repeat(42)
  project.device.buttons[0] = 'w'.repeat(16)
  await page.getByLabel('Open an editable project').setInputFiles({
    name: 'words.json',
    mimeType: 'application/json',
    buffer: Buffer.from(encodeProject(project)),
  })
  await expect(page.locator('.pocket-name')).toHaveText(project.device.title)
  await expect(page.locator('.pocket-text')).toContainText(project.device.messages[0])
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
})

test('find a press neither test tried and compare a surprising wrap without changing saved work', async ({
  page,
}) => {
  const { button, edit } = controls(page)
  const option = (name: string) => page.getByRole('combobox', { name, exact: true })
  const saved = () => page.evaluate((k) => localStorage.getItem(k), key)
  const more = page.getByText('What did my tests miss?', { exact: true })
  const result = page.locator('.extra-press [role="status"]')
  await page.goto('/#/studio')
  await page.getByRole('button', { name: /Pocket garden/ }).click()
  await button('Tests').click()
  await edit('Press sequence 1').fill('AAA')
  await edit('Press sequence 2').fill('AAAB')
  for (const i of ['1', '2']) {
    await option(`Final n · ${i}`).selectOption(i === '1' ? '3' : '2')
    await option(`Screen · ${i}`).selectOption(i === '1' ? '2' : '1')
  }
  await button('Run both tests').click()
  await button('Keep first version').click()
  await button('Rules').click()
  await option('At the limits').selectOption('wrap')
  await button('Tests').click()
  await expect(more).toHaveCount(0)
  await button('Run both tests').click()
  await expect(page.locator('.trial-results [data-ok=true]')).toHaveCount(2)
  const before = await saved()
  await expect(more).toBeVisible()
  const comparison = page.getByText(/After B, the first version gives/)
  await expect(comparison).toBeHidden()
  await more.focus()
  await page.keyboard.press('Enter')
  const choices = option('Untested press')
  await expect(choices.locator('option:checked')).toHaveText('B from 0')
  await expect(choices.locator('option', { hasText: 'B from 3' })).toHaveCount(0)
  await expect(result).toBeEmpty()
  await button('It stays').press('Space')
  await expect(result).toContainText('It changes.')
  await expect(result).toContainText('wraps to 9')
  await expect(result).toContainText('screen 2')
  await expect(result).toContainText('In bloom')
  await expect(result).toContainText('first version')
  await expect(result).toContainText('0 on screen 1')
  await page.getByText('Find a difference between versions').click()
  await expect(comparison).toBeVisible()
  await choices.selectOption({ label: 'B from 2' })
  await expect(page.locator('.extra-press')).toContainText('Press AA to reach 2 on screen 1')
  await expect(result).toBeEmpty()
  await button('It stays').click()
  await expect(result).toContainText('It stays.')
  expect(await saved()).toBe(before)
  await page.reload()
  await button('Tests').click()
  await expect(edit('Press sequence 2')).toHaveValue('AAAB')
  await more.click()
  await expect(result).toBeEmpty()
  await choices.selectOption({ label: 'A from 9' })
  await button('It changes').click()
  await expect(result).toContainText('wraps to 0')
  for (const [width, percent] of [
    [320, 125],
    [375, 100],
    [971, 100],
    [1280, 200],
  ]) {
    await page.setViewportSize({ width, height: 800 })
    await page.evaluate((size) => {
      document.documentElement.style.fontSize = `${size}%`
    }, percent)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
  }
  expect(await saved()).toBe(before)
})
