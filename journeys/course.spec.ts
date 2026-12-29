import { expect, test } from '@playwright/test'
import { lessons } from '../src/curriculum'
import { fits, solve } from './interact'

for (const lesson of lessons) {
  test(`${lesson.id} · experiment, correction, reload, transfer and all reviews`, async ({ page }) => {
    test.setTimeout(90_000)
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(`/#/learn/${lesson.id}`)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    for (const [i, task] of lesson.steps.entries()) {
      await test.step(task.title, async () => {
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(task.title)
        await fits(page)
        if (i === 0) {
          await button(task.action).click()
          await expect(page.getByText('Try a change')).toBeVisible()
          await button('Hint').click()
          await page.reload()
          await expect(page.getByText(task.hints[0], { exact: true })).toBeVisible()
          await fits(page)
        }
        await solve(page, task)
        await fits(page)
        await button(i === lesson.steps.length - 1 ? 'Finish lesson' : 'Continue').click()
      })
    }
    await expect(page.getByText(lesson.takeaway, { exact: true })).toBeVisible()
    for (const task of lesson.reviews) {
      await test.step(task.title, async () => {
        await page.getByRole('link', { name: 'Try a fresh challenge' }).click()
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(task.title)
        await fits(page)
        await solve(page, task)
        await fits(page)
        await button('Finish review').click()
      })
    }
    await expect(page.getByRole('link', { name: 'Replay a challenge' })).toBeVisible()
    expect(errors).toEqual([])
  })
}
