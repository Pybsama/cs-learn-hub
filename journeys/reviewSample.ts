import { actions, byId } from '../src/curriculum'
import { emptyBook, key } from '../src/progress/book'
import { example } from '../src/engine/author'
import type { Page } from '@playwright/test'

export async function openPracticeCopy(page: Page) {
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await page.getByRole('link', { name: 'Try a copy of this attempt' }).click()
  await page.getByText('Open another attempt').click()
  await page.getByText('Compare with the saved attempt').click()
}

// Fixed learning histories for testing the populated review page at several sizes.
export async function openReviewSample(page: Page) {
  let book = emptyBook()
  const today = Date.UTC(2026, 11, 19, 12)
  let now = today - 2 * 86400000
  const lesson = (id: string) => {
    const item = byId.get(id)
    if (!item) throw Error(`Unknown lesson ${id}`)
    return item
  }
  function solve(id: string, allReviews = false) {
    const l = lesson(id)
    for (const task of [...l.steps, ...(allReviews ? l.reviews : [])]) {
      const mode = task.role === 'review' ? 'review' : 'learn'
      if (mode === 'review') book = actions.apply(book, l, { type: 'start' }, now++, mode)
      book = actions.apply(book, l, { type: 'edit', answer: example(task) }, now++, mode)
      book = actions.apply(book, l, { type: 'check' }, now++, mode)
      book = actions.apply(book, l, { type: 'next' }, now++, mode)
    }
  }
  for (const answer of ['1100', '1000']) {
    book = actions.apply(book, lesson('bits'), { type: 'edit', answer }, now++)
    book = actions.apply(book, lesson('bits'), { type: 'check' }, now++)
  }
  solve('bits')
  solve('loops', true)
  now = today - 30000
  solve('events')
  book = actions.apply(book, lesson('codes'), { type: 'start' }, now++)
  book = actions.apply(book, lesson('pixels'), { type: 'start' }, now++, 'review')
  await page.clock.setFixedTime(new Date(today))
  await page.goto('/')
  await page.evaluate(({ key, book }) => localStorage.setItem(key, JSON.stringify(book)), { key, book })
  await page.reload()
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Review', exact: true })
    .click()
  await page.waitForSelector('.review-list')
}
