import { examineCourse, examineExperiment, examineWorkshop, extraCourses } from './experiments'
import { expect, test, type Page } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import { lessons } from '../src/curriculum'
import { openPracticeCopy, openReviewSample } from './reviewSample'
import {
  guestPages,
  openOfflineConfirmation,
  openOfflineFoundations,
  openRecoveryOffer,
  openRestoreConfirmation,
  openUnavailablePreview,
  showPostcardError,
} from './interact'

async function scan(page: Page, where: string) {
  await page.evaluate(() => document.fonts.ready)
  const report = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze()
  const issues = report.violations.map(({ id, nodes }) => ({
    id,
    count: nodes.length,
    target: nodes[0].target,
    element: nodes[0].html.slice(0, 160),
    reason: nodes[0].failureSummary,
  }))
  if (issues.length) console.log(`Finding ${where} ${JSON.stringify(issues)}`)
  expect.soft(issues, where).toEqual([])
}

test('Python workshop failure and reset controls', async ({ page }) => {
  await examineWorkshop(page, scan)
})
for (const { id } of extraCourses) {
  test(`${id} · scan course pages and independent workshops`, async ({ page }) => {
    await examineCourse(page, id, scan)
  })
}
for (const lesson of lessons) {
  test(`${lesson.id} · scan all activities and a worked explanation`, async ({ page }) => {
    for (const task of [...lesson.steps, ...lesson.reviews]) {
      const slug = `${lesson.id}/${task.id}`
      await page.goto(`/#/author/${slug}`)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(task.title)
      await scan(page, slug)
      await examineExperiment(page, task, scan)
      if (task.role === 'challenge') {
        await page.getByRole('button', { name: 'Load example' }).click()
        await page.getByRole('button', { name: task.action, exact: true }).click()
        await expect(page.getByText(task.insight, { exact: true })).toBeVisible()
        await scan(page, `${slug}/solved`)
      }
    }
  })
}

test('filter a populated feedback history and compare a correction', async ({ page }) => {
  await openReviewSample(page)
  await scan(page, 'history')
  await page.getByRole('combobox', { name: 'Review focus' }).selectOption('feedback')
  await page.locator('.choose-review summary').click()
  await page.getByRole('button', { name: 'Earlier try' }).click()
  await page.getByText('Compare your correction').click()
  await scan(page, 'history/comparison')
  await page.getByRole('searchbox').fill('no answers')
  await scan(page, 'history/empty')
  await openPracticeCopy(page)
  await scan(page, 'history/practice-copy')
})

test('guest confirmation with the full path unavailable', async ({ page }) => {
  await openOfflineFoundations(page)
  await scan(page, 'guest/foundation-links')
  await openOfflineConfirmation(page)
  await scan(page, 'guest/offline-clear')
})
test('guest can leave an interrupted author preview', async ({ page }) => {
  await openUnavailablePreview(page)
  await scan(page, 'guest/no-preview')
})
test('check the guest pages, feedback and optional project tools', async ({ page }) => {
  for (const [route, title] of Object.entries(guestPages)) {
    await page.goto(`/#/${route}`)
    await expect(page.locator('h1')).toHaveText(title)
    await scan(page, route || 'opening')
    if (route === '') {
      await page.getByRole('button', { name: 'Send signal' }).click()
      await page.getByRole('button', { name: 'Hint', exact: true }).click()
      await scan(page, 'hint')
    }
    if (route === 'explore') {
      await page.getByRole('combobox', { name: 'Subject' }).selectOption('ai')
      await page.getByRole('button', { name: 'Pick a question' }).click()
      await scan(page, 'suggestion')
      await page.getByRole('searchbox').fill('shipwreck')
      await scan(page, 'no matches')
    }
    if (route === 'about') {
      await page.getByText('How the experiments work', { exact: true }).click()
      await scan(page, 'limits')
    }
    if (route === 'data') {
      await page.locator('.local-report summary').click()
      await scan(page, 'report')
      await openRecoveryOffer(page)
      await scan(page, 'data/recovery')
      await openRestoreConfirmation(page)
      await scan(page, 'data/confirm')
    }
    if (route === 'lab') {
      await showPostcardError(page)
      await scan(page, 'lab/error')
    }
    if (route === 'letters') {
      await page.getByRole('button', { name: 'Split the accent' }).click()
      await page.getByText('Give me a hint', { exact: true }).click()
      await page.getByText('Why can two names look the same?').click()
      await scan(page, 'letters/split')
      await page.getByRole('textbox', { name: 'Ferry name' }).fill('🌊'.repeat(25))
      await scan(page, 'letters/error')
    }
    if (route === 'patterns') {
      await page.getByRole('button', { name: 'Keep this version' }).click()
      await page.getByLabel('Compare with').selectOption('cross')
      await page.getByRole('button', { name: 'Hint', exact: true }).click()
      await scan(page, 'patterns/challenge')
      await page.getByRole('textbox', { name: 'Light a pixel when' }).fill('x/y')
      await scan(page, 'patterns/errors')
    }
    if (route === 'studio') {
      await page.getByRole('button', { name: /Pocket garden/ }).click()
      for (const name of ['Idea', 'Draw', 'Rules', 'Tests', 'Reflect']) {
        await page.getByRole('button', { name, exact: true }).click()
        await scan(page, `project/${name}`)
      }
    }
  }
})
