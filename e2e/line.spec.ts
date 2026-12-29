import { test, expect } from '@playwright/test'
test('switching FIFO and LIFO replays the same arrivals and departures', async ({ page }) => {
  await page.goto('/#/learn/queues')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Stack').click()
  for (const item of ['Mina', 'Jun', 'Sol']) await button(`Add ${item}`).click()
  await button('Remove').click()
  await page.reload()
  await expect(page.locator('.line-result')).toContainText('Sol')
  await button('Queue').click()
  await expect(page.locator('.line-result')).toContainText('Mina')
  await button('Remove').click()
  await button('Remove').click()
  await button('Check boarding').click()
  await expect(button('Continue')).toBeVisible()
})

test('a stopped removal survives reload and both starting loads can finish the print queue', async ({
  page,
}) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/#/practice/queues')
  const state = page.locator('.line-result')
  await expect(page.locator('h1')).toHaveText('A pause at the printer')
  for (const action of ['Queue', 'Add Blue', 'Add Gold', 'Remove', 'Add Pink'])
    await button(action).click()
  await expect(state).toContainText('Service is paused. Add Mint')
  await button('Remove').click()
  await button('Check jobs').click()
  await expect(page.locator('.response')).toContainText('Move 5. Service is paused.')
  await page.reload()
  await expect(state).toContainText('Move 5')
  await expect(button('Add Mint')).toBeDisabled()
  await button('Undo move').click()
  await button('Add Mint').click()
  await expect(state).not.toContainText('paused')
  await expect(page.locator('.line-slots span')).toHaveCount(3)
  for (let i = 0; i < 3; i++) await button('Remove').click()
  await button('Check jobs').click()
  await expect(page.locator('.response')).toContainText('Three jobs fit')
  await button('Finish review').click()
  await expect(page.locator('.evidence')).toContainText('corrected')
  await page.goto('/#/author/queues/printer')
  for (const action of [
    'Stack',
    'Add Blue',
    'Add Gold',
    'Add Pink',
    'Remove',
    'Add Mint',
    'Remove',
    'Remove',
    'Remove',
  ])
    await button(action).click()
  const rewind = button('Undo from removal 1')
  await expect(rewind).toHaveCount(0)
  await button('Check jobs').click()
  await expect(page.locator('.response')).toContainText('Removal 1 gave Pink. You need Blue.')
  await expect(page.locator('.response')).toContainText('Gold sits above Blue')
  await rewind.click()
  await expect(page.locator('.line-result')).toContainText('—')
  await expect(page.locator('.line-slots span')).toHaveText(['Blue', 'Gold', /Pink/])
  await button('Queue').click()
  for (const action of ['Remove', 'Add Mint', 'Remove', 'Remove', 'Remove']) await button(action).click()
  await button('Check jobs').click()
  await expect(page.locator('.response')).toContainText('Three jobs fit')
})
