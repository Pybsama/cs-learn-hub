import { expect, test, type Page } from '@playwright/test'

test('rewind and step through a route, then predict with arrow keys without seeing the answer', async ({
  page,
}) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/#/learn/events')
  for (const block of ['When bell rings', 'Right', 'Up']) await button(`Add ${block}`).click()
  await expect(page.getByText(/Robot at B2/)).toBeVisible()
  await button('Rewind route').click()
  await expect(page.getByText(/Robot at A3/)).toBeVisible()
  await button('Step').click()
  await expect(page.getByText(/Robot at B3/)).toBeVisible()
  await button('Step').click()
  await expect(page.getByText(/Robot at B2/)).toBeVisible()
  await button('Run program').click()
  await button('Continue').click()
  await expect(button('Step')).toHaveCount(0)
  await button('Choose C3').focus()
  await page.keyboard.press('ArrowUp')
  await expect(button('Choose C2')).toBeFocused()
  await page.keyboard.press('Space')
  await expect(button('Choose C2')).toHaveAttribute('aria-pressed', 'true')
  await expect(button('Step')).toHaveCount(0)
  await button('Check position').click()
  await expect(page.getByText('You traced the program')).toBeVisible()
})

async function startTrace(page: Page, id: 'shuttle' | 'cancel' | 'tail') {
  const { events, loops } = await import('../src/curriculum/blocks')
  const { actions } = await import('../src/curriculum')
  const { emptyBook, key } = await import('../src/progress/book')
  const lesson = id === 'cancel' ? events : loops
  const book = actions.apply(emptyBook(), lesson, { type: 'start', reviewId: id }, Date.now(), 'review')
  await page.goto('/#/about')
  await page.evaluate(({ key, book }) => localStorage.setItem(key, JSON.stringify(book)), { key, book })
  await page.goto(`/#/practice/${lesson.id}`)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Check route' })).toBeVisible()
  return (name: string) => page.getByRole('button', { name, exact: true })
}

test('shuttle keeps a repeated square and rewinds to the first wrong round', async ({ page }) => {
  const button = await startTrace(page, 'shuttle')
  const status = page.locator('.dock-steps [role=status]')
  await expect(button('Step')).toHaveCount(0)
  await expect(button('Choose C2')).toHaveAttribute('tabindex', '0', { timeout: 2000 })
  await button('Choose C2').focus()
  for (const key of [
    'ArrowRight',
    'Space',
    'ArrowLeft',
    'Space',
    'ArrowDown',
    'Space',
    'ArrowLeft',
    'Space',
  ])
    await page.keyboard.press(key)
  await expect(page.locator('.picked')).toContainText('C2 → D2 → C2 → C3 → B3')
  await expect(button('Step')).toHaveCount(0)
  await page.reload()
  await expect(button('Choose B3')).toHaveAttribute('tabindex', '0')
  await button('Check route').click()
  await expect(page.locator('.response')).toContainText('Move 3 starts at C2. You chose C3.')
  await expect(status).toContainText('Robot at D2 · 3 of 7')
  await expect(status).toContainText('Block 2 · Right · round 2 of 3')
  await button('Rewind route').click()
  await expect(status).toContainText('Robot at C2 · 0 of 7')
  await button('Step').click()
  await expect(status).toContainText('Block 2 · Right · round 1 of 3')
  await button('Undo from move 3').click()
  await expect(button('Choose C2')).toBeFocused()
  await expect(button('Step')).toHaveCount(0)
  await expect(page.locator('.picked')).toContainText('C2 → D2 → C2')
  await expect(page.locator('.picked')).not.toContainText('C3')
  for (const cell of ['D2', 'C2', 'D2', 'C2', 'C3']) await button(`Choose ${cell}`).click()
  await button('Check route').click()
  await expect(status).toContainText('Block 5 · Down · after the repeat')
  await button('Finish review').click()
  await expect(page.locator('.evidence')).toContainText('corrected')
  await page.getByRole('link', { name: 'Review history' }).click()
  const old = page.locator('.review-mistake')
  await old.getByText('Compare your correction').click()
  await expect(old.locator('code')).toHaveText([
    'C2 → D2 → C2 → C3 → B3',
    'C2 → D2 → C2 → D2 → C2 → D2 → C2 → C3',
  ])
})

test('a round trip can return to the start without being idle', async ({ page }, info) => {
  const button = await startTrace(page, 'cancel')
  await button('Check route').click()
  await expect(button('Step')).toHaveCount(0)
  await expect(button('Choose B2')).toBeVisible({ timeout: 2000 })
  const choose = async (cell: string) => {
    const square = button(`Choose ${cell}`)
    if (info.project.use.hasTouch) await square.tap()
    else await square.click()
  }
  await choose('B2')
  await button('Check route').click()
  await expect(page.locator('.response')).toContainText('Move 1 starts at B2. You chose B2.')
  await button('Undo last move').click()
  await button('Hint').click()
  await expect(button('Step')).toHaveCount(0)
  await button('Guide me').click()
  await expect(button('Step')).toBeVisible()
  await button('Show solution').click()
  await expect(page.locator('.response')).toContainText('C2 → C3 → B3 → B2')
  await button('Step').click()
  await expect(page.locator('.dock-steps')).toContainText('Robot at C2 · 1 of 4')
  await choose('C2')
  await expect(page.locator('.dock-steps')).toContainText('Your move 1 · C2', { timeout: 1600 })
  for (const cell of ['C3', 'B3', 'B2', 'B2']) await choose(cell)
  await button('Check route').click()
  await expect(page.locator('.response')).toContainText('ended at B2 after 4 moves')
  await button('Undo last move').click()
  await button('Check route').click()
  await expect(page.locator('.dock-steps')).toContainText('Robot at B2 · 4 of 4')
  await button('Finish review').click()
  await expect(page.locator('.evidence')).toContainText('used help')
})
