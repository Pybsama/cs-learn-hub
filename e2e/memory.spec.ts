import { expect, test } from '@playwright/test'
test('an unsafe release stops at the read and can be repaired without starting again', async ({
  page,
}) => {
  await page.goto('/#/learn/lifetime')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const add = (name: string) => button(`Add ${name}`).click()
  await add('p = malloc(2)')
  await add('put(p, "HI")')
  await expect(page.locator('.memory-note')).toContainText('3 bytes')
  await page.reload()
  await button('Undo step').click()
  await button('Undo step').click()
  for (const move of ['p = malloc(3)', 'put(p, "HI")', 'print(p)', 'free(p)']) await add(move)
  await button('Check program').click()
  await button('Continue').click()
  await expect(page.locator('.memory-note')).toContainText('Step 5')
  await button('Undo step').click()
  await button('Undo step').click()
  await add('print(q)')
  await add('free(q)')
  await button('Check program').click()
  await expect(button('Continue')).toBeVisible()
})
