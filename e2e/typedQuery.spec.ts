import { test, expect, type Page } from '@playwright/test'
import { key } from '../src/progress/book'

const editor = (page: Page) => page.getByRole('textbox', { name: 'Your SQL' })
const write = (page: Page) => page.getByRole('button', { name: 'Write SQL' })
const menus = (page: Page) => page.getByRole('button', { name: 'Use menus' })

test('turn a filter into text, leave in the middle of a comparison and recover without losing the mistake', async ({
  page,
}) => {
  await page.goto('/#/learn/sql-filter')
  const sql = editor(page)
  const check = page.getByRole('button', { name: 'Check rows' })
  await page.getByLabel('WHERE · seats').selectOption('>')
  await write(page).focus()
  await page.keyboard.press('Enter')
  await expect(sql).toBeFocused()
  await expect(sql).toHaveValue('SELECT *\nFROM boats\nWHERE seats > 4;')
  const unfinished = 'select *\nFROM boats\nwhere seats >'
  await sql.fill(unfinished)
  await expect(page.locator('.query-problem')).toContainText('whole number')
  await expect(page.locator('.query-inspect')).toHaveCount(0)
  await expect(page.getByText('Query result', { exact: true })).toHaveCount(0)
  await check.click()
  await expect(page.locator('.response')).toContainText('whole number')
  await page.reload()
  await expect(sql).toHaveValue(unfinished)
  await expect(page.locator('.response')).toContainText('whole number')
  await sql.fill(`${unfinished} 4`)
  await page.getByRole('button', { name: 'Row 1', exact: true }).click()
  await expect(page.locator('.query-inspect')).toContainText('4 > 4 is false')
  await check.click()
  await expect(page.locator('.response')).toContainText('Jet has 4 seats')
  await sql.fill('select * FROM boats WHERE 3 < seats;')
  await expect(page.locator('.query-inspect')).toContainText('4 > 3 is true')
  await menus(page).click()
  await expect(page.getByLabel('WHERE · seats')).toHaveValue('>')
  await expect(page.getByLabel('Compare with')).toHaveValue('3')
  await write(page).click()
  await expect(sql).toHaveValue('select * FROM boats WHERE 3 < seats;')
  await check.click()
  await page.reload()
  await expect(sql).toBeDisabled()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(write(page)).toBeVisible()
  await page.getByLabel('SELECT · columns').selectOption('name')
  await page.getByLabel('ORDER BY · sort').selectOption('az')
  await write(page).click()
  await expect(sql).toHaveValue('SELECT boat\nFROM boats\nWHERE seats >= 4\nORDER BY boat ASC;')
  await sql.fill('SELECT boat FROM boats ORDER BY boat')
  await expect(page.locator('.query-problem')).toContainText('Keep WHERE')
  await page.getByRole('button', { name: 'Use starter menus' }).click()
  await expect(page.getByLabel('SELECT · columns')).toHaveValue('all')
  await page.getByRole('button', { name: 'Restore SQL draft' }).click()
  await expect(sql).toHaveValue('SELECT boat FROM boats ORDER BY boat')
  const book = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), key)
  expect(book.attempts.map((a: { ok: boolean }) => a.ok)).toEqual([false, false, true])
  expect(book.attempts[0].answer).toContain(unfinished)
})

test('a typed transfer query has the same boundaries, tie rules and evidence as a built one', async ({
  page,
}) => {
  const { filter } = await import('../src/curriculum/sql/filter')
  const { actions } = await import('../src/curriculum')
  const { emptyBook } = await import('../src/progress/book')
  const { example } = await import('../src/engine/author')
  let book = emptyBook()
  for (const step of filter.steps.slice(0, -1)) {
    book = actions.apply(book, filter, { type: 'edit', answer: example(step) }, 1)
    book = actions.apply(book, filter, { type: 'check' }, 2)
    book = actions.apply(book, filter, { type: 'next' }, 3)
  }
  await page.addInitScript(({ key, book }) => localStorage.setItem(key, JSON.stringify(book)), {
    key,
    book,
  })
  await page.goto('/#/learn/sql-filter')
  await write(page).click()
  const sql = editor(page)
  await sql.fill('SELECT book, hours FROM books WHERE 7 > hours ORDER BY hours,book')
  await expect(page.locator('.sql-status')).toContainText('Map 2 · Rain 3 · Dune 6 · Reed 6')
  await page.getByRole('button', { name: 'Test reading list' }).click()
  await page.getByRole('button', { name: 'Finish lesson' }).click()
  await expect(page.locator('.evidence')).toContainText('first try without help')
  const last = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}').attempts.at(-1),
    key,
  )
  expect(last.independent).toBe(true)
  expect(last.answer).toContain('WHERE 7 > hours')
})

test('preview distinguishes incomplete SQL, a valid empty answer and a query that leaves ties', async ({
  page,
}) => {
  await page.goto('/#/author/sql-filter/library')
  await write(page).click()
  await editor(page).fill('select book hours FROM books')
  await expect(page.locator('.query-problem')).toContainText('comma')
  await page.getByText('What can I type?', { exact: true }).click()
  await expect(page.locator('.sql-writing details')).toContainText('ORDER BY')
  await editor(page).fill('select book, hours from books where hours < 1')
  await expect(page.locator('.sql-status')).toContainText('No rows')
  await editor(page).fill('select book, hours from books where hours <= 6 order by hours')
  await page.getByRole('button', { name: 'Test reading list' }).click()
  await expect(page.locator('.response')).toContainText('tie')
  await page.goto(
    `/#/author/sql-filter/${(await import('../src/curriculum/sql/filter')).filter.steps[2].id}`,
  )
  await expect(page.getByRole('heading', { name: 'Which film goes first?' })).toBeVisible()
  await expect(write(page)).toHaveCount(0)
})
