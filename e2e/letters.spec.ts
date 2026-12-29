import { expect, test } from '@playwright/test'
import { key } from '../src/progress/book'

test('split one accent, inspect the first change and make room for the stop', async ({ page }) => {
  await page.goto('/#/explore')
  await page.getByRole('link', { name: 'Inside a letter' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Inside a letter')
  await expect(page.getByRole('link', { name: 'Explore', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )
  const result = page.locator('.sign-result')
  const strip = page.locator('.sign-tape')
  const selected = page.locator('.sign-focus')
  await expect(result).toContainText('Fits exactly')
  await expect(selected).toContainText('U+00E9')
  await expect(strip.locator('strong')).toHaveText(['43', '61', '66', 'C3', 'A9', '00'])
  const split = page.getByRole('button', { name: 'Split the accent' })
  await split.focus()
  await page.keyboard.press('Space')
  await expect(page.getByRole('textbox', { name: 'Ferry name' })).toHaveValue('Cafe\u0301')
  await expect(result).toContainText('1 byte short')
  await expect(page.locator('#sign-count')).toContainText('7 of 6 bytes including the stop')
  await expect(page.locator('.sign-stats')).toContainText('4 symbols')
  await expect(page.locator('.sign-stats')).toContainText('5 code points')
  await expect(strip.locator('strong')).toHaveText(['43', '61', '66', '65', 'CC', '81', '00'])
  await expect(strip.locator('[data-over=true]')).toContainText('Stop')
  await expect(selected).toContainText('U+0065')
  await expect(selected).toContainText('U+0301')
  await page.getByLabel('Sign size').selectOption('8')
  await expect(result).toContainText('1 byte free')
  await page.getByRole('button', { name: 'Stop byte' }).click()
  await expect(selected).toContainText('strlen')
  await page.getByRole('button', { name: 'Join the accent' }).click()
  await expect(result).toContainText('2 bytes free')
  await expect(selected).toContainText('U+00E9')
  await page.getByRole('button', { name: /Undo change/ }).click()
  await expect(result).toContainText('1 byte free')
})

test('write an original two-symbol name, change the view and leave no personal text on disk', async ({
  page,
}) => {
  await page.goto('/#/letters')
  const field = page.getByRole('textbox', { name: 'Ferry name' })
  const bytes = page.getByLabel('Show bytes as')
  await field.fill('A0')
  await bytes.selectOption('10')
  await expect(page.locator('.sign-tape strong')).toHaveText(['65', '48', '0'])
  await page.getByRole('button', { name: 'Symbol 1, A', exact: true }).click()
  await bytes.selectOption('2')
  await expect(page.locator('.sign-tape [data-active=true] strong')).toHaveText('01000001')
  await field.fill('')
  await expect(page.locator('.sign-tape strong')).toHaveText(['00000000'])
  await expect(page.locator('.sign-focus')).toContainText('strlen')
  await field.fill('🌊'.repeat(25))
  await expect(page.getByText(/up to 24 code points/)).toBeVisible()
  await expect(field).toHaveValue('🌊'.repeat(25))
  await field.fill('👩🏽‍🔧')
  await expect(page.locator('.sign-stats')).toContainText('1 symbol')
  await expect(page.locator('.sign-tape strong')).toHaveCount(16)
  await field.fill('🌊Z')
  await expect(page.locator('.sign-goal')).toContainText('Two symbols fill the six-byte sign')
  await field.fill('波é')
  await expect(page.locator('.sign-goal')).toContainText('Two symbols fill the six-byte sign')
  await field.fill('Cabin 23')
  await page.getByRole('button', { name: /Try Café/ }).click()
  await page.getByRole('button', { name: /Undo change/ }).click()
  await expect(field).toHaveValue('Cabin 23')
  await expect
    .poll(() => page.evaluate(() => JSON.stringify([localStorage, sessionStorage])))
    .not.toContain('Cabin 23')
  await page.getByRole('link', { name: 'Where strings end' }).click()
  await expect(page).toHaveURL(/learn\/strings/)
  await page.goBack()
  await expect(field).toHaveValue('Café')
  await page.reload()
  await expect(field).toHaveValue('Café')
})

test('a browser without grapheme boundaries reports only code points', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(Intl, 'Segmenter', { value: undefined, configurable: true }),
  )
  await page.goto('/#/letters')
  await page.getByRole('button', { name: 'Split the accent' }).click()
  await expect(page.locator('.sign-stats')).toContainText('5 code points')
  await expect(page.locator('.sign-stats')).not.toContainText('symbol')
  await expect(page.locator('.sign-tape strong')).toHaveCount(7)
  await expect(page.locator('.sign-goal')).toHaveCount(0)
})

test('choosing the experiment at a stopping point preserves lesson and review evidence', async ({
  page,
}) => {
  const { actions, byId } = await import('../src/curriculum')
  const { emptyBook } = await import('../src/progress/book')
  const { example } = await import('../src/engine/author')
  for (const id of ['codes', 'strings']) {
    const lesson = byId.get(id)
    if (!lesson) throw Error(id)
    let book = emptyBook()
    for (const task of lesson.steps) {
      book = actions.apply(book, lesson, { type: 'edit', answer: example(task) }, Date.now())
      book = actions.apply(book, lesson, { type: 'check' }, Date.now())
      book = actions.apply(book, lesson, { type: 'next' }, Date.now())
    }
    await page.goto('/#/about')
    await page.evaluate(({ key, book }) => localStorage.setItem(key, JSON.stringify(book)), {
      key,
      book,
    })
    await page.goto(`/#/learn/${id}`)
    await page.reload()
    await page.getByRole('link', { name: 'Inside a letter' }).click()
    await page.getByRole('button', { name: 'Split the accent' }).click()
    const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), key)
    expect(stored.stops.at(-1).choice).toBe('letters')
    expect(stored.attempts).toEqual(book.attempts)
    expect(stored.runs).toEqual(book.runs)
    expect(stored.reviews).toEqual(book.reviews)
  }
})

test('rapid navigation away and back clears the sign and its undo history even if painting is batched', async ({
  page,
}) => {
  await page.goto('/#/letters')
  const field = page.getByRole('textbox', { name: 'Ferry name' })
  await field.fill('Harbour')
  await field.fill('Red boat')
  const undo = page.getByRole('button', { name: 'Undo change' })
  await expect(undo).toBeEnabled()
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        function back(event: HashChangeEvent) {
          if (event.newURL.endsWith('#/letters')) {
            removeEventListener('hashchange', back)
            resolve()
          }
        }
        addEventListener('hashchange', back)
        location.hash = '#/learn/strings'
        location.hash = '#/letters'
      }),
  )
  await expect(field).toHaveValue('Café', { timeout: 1000 })
  await expect(undo).toBeDisabled()
  await expect(page.getByText('Red boat')).toHaveCount(0)
})

test('restoring a cached page does not bring a ferry name back', async ({ page }) => {
  await page.goto('/#/letters')
  const field = page.getByRole('textbox', { name: 'Ferry name' })
  await field.fill('Old ferry')
  await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))
  await expect(field).toHaveValue('Café', { timeout: 1000 })
  await expect(page.getByRole('button', { name: 'Undo change' })).toBeDisabled()
})
