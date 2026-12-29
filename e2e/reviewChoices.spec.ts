import { expect, test, type Page } from '@playwright/test'
import { actions } from '../src/curriculum'
import { pixels } from '../src/curriculum/pixels'
import { binary } from '../src/curriculum/signals'
import { example } from '../src/engine/author'
import { type Book, emptyBook, key } from '../src/progress/book'

const saved = (page: Page) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}') as Book, key)
const reason = 'The scanner starts on the other side. Which square does the first bit control?'
const review = (page: Page) =>
  page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Review' }).click()
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true })

async function guidedSail(page: Page) {
  let at = Date.now() - 60_000
  let b = actions.apply(emptyBook(), binary, { type: 'start' }, at++)
  for (const step of pixels.steps.slice(0, -1)) {
    b = actions.apply(b, pixels, { type: 'edit', answer: example(step) }, at++)
    b = actions.apply(b, pixels, { type: 'check' }, at++)
    b = actions.apply(b, pixels, { type: 'next' }, at++)
  }
  await page.goto('/#/about')
  await page.evaluate(({ key, b }) => localStorage.setItem(key, JSON.stringify(b)), { key, b })
  await page.goto('/#/learn/pixels')
  await page.reload()
  await page.getByRole('button', { name: 'Hint', exact: true }).click()
  await page.getByRole('textbox', { name: 'Bits for row 3' }).fill('00111')
  await page.getByRole('button', { name: 'Send row' }).click()
  await page.getByRole('button', { name: 'Finish lesson' }).click()
  await expect(page.locator('.evidence')).toContainText(reason)
}

test('a guided sail leads to a reversed window at the stopping point and at home', async ({ page }) => {
  await guidedSail(page)
  await link(page, 'CS Learn Hub').click()
  await expect(page.locator('.suggestion')).toContainText(reason)
  await link(page, 'Start review').click()
  await expect(page.locator('h1')).toHaveText('Fill a window')
  const b = await saved(page)
  expect(b.reviews?.pixels.taskId).toBe('frame')
  expect(b.stops?.at(-1)?.choice).toBeUndefined()
})

test('starting the suggested variation at the ending records the voluntary choice once', async ({
  page,
}) => {
  await guidedSail(page)
  await link(page, 'Try a fresh challenge').click()
  await expect(page.locator('h1')).toHaveText('Fill a window')
  await page.reload()
  await expect(page.locator('h1')).toHaveText('Fill a window')
  const b = await saved(page)
  expect(b.reviews?.pixels.taskId).toBe('frame')
  expect(b.stops?.map((s) => s.choice)).toEqual(['review'])
  expect(b.attempts.some((a) => a.role === 'review')).toBe(false)
})

test('browsing leaves no attempt, choosing a different challenge protects the draft, and replay keeps fresh work available', async ({
  page,
}) => {
  await guidedSail(page)
  await review(page)
  const next = page.locator('.next-problem')
  const choose = page.locator('.choose-review summary')
  await expect(next).toContainText('Fill a window')
  await expect(next).toContainText(reason)
  const original = await saved(page)
  await choose.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.choose-review li')).toHaveCount(4)
  const first = page.getByRole('button', { name: 'Follow the printer New' })
  await expect(first).toBeVisible()
  expect(await saved(page)).toEqual(original)
  await first.press('Enter')
  await expect(page.locator('h1')).toHaveText('Follow the printer')
  const bits = page.getByRole('textbox', { name: 'Bits for rows 2 and 3' })
  await bits.fill('1100')
  await page.reload()
  await expect(bits).toHaveValue('1100')
  await review(page)
  await expect(next).toHaveText(/In progress · Follow the printer/)
  await expect(choose).toHaveCount(0)
  await link(page, 'Resume review').click()
  await expect(bits).toHaveValue('1100')
  const finish = async () => {
    await bits.fill('11001110')
    await page.getByRole('button', { name: 'Send rows' }).click()
    await page.getByRole('button', { name: 'Finish review' }).click()
  }
  await finish()
  await expect(page.locator('.evidence')).toContainText('first try without help')
  await review(page)
  await expect(next).toHaveText(/Next problem · Relay an arrow/)
  await expect(next).not.toContainText(reason)
  const filter = page.getByRole('combobox', { name: 'Review focus' })
  await filter.selectOption('familiar')
  await expect(next).toHaveText(/Replay · Follow the printer/)
  await expect(link(page, 'Replay a challenge')).toBeVisible()
  await filter.selectOption('fresh')
  await expect(next).toHaveText(/Next problem · Relay an arrow/)
  await choose.click()
  await page.getByRole('button', { name: 'Follow the printer Replay' }).click()
  await expect(bits).toHaveValue('')
  await finish()
  await expect(page.locator('.evidence')).toContainText('familiar')
  expect((await saved(page)).attempts.at(-1)).toMatchObject({
    ok: true,
    independent: false,
    fresh: false,
  })
  await review(page)
  await expect(next).toHaveText(/Next problem · Relay an arrow/)
  await filter.selectOption('familiar')
  await link(page, 'Replay a challenge').click()
  await expect(page.locator('h1')).toHaveText('Follow the printer')
  await expect(bits).toHaveValue('')
})
