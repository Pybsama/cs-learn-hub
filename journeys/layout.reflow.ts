import { examineCourse, examineExperiment, examineWorkshop, extraCourses } from './experiments'
import { test, expect, type Page } from '@playwright/test'
import { lessons } from '../src/curriculum'
import {
  guestPages,
  layoutIssues,
  openOfflineConfirmation,
  openOfflineFoundations,
  openRecoveryOffer,
  openRestoreConfirmation,
  openUnavailablePreview,
  showPostcardError,
} from './interact'
import { openPracticeCopy, openReviewSample } from './reviewSample'

// Probe immediately above breakpoints and enlarge just the text, independently of browser zoom.
const layouts = [
  [320, 125],
  [375, 125],
  [386, 125],
  [521, 100],
  [801, 100],
  [940, 100],
  [1041, 100],
  [1280, 200],
]
async function inspect(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready)
  for (const [width, size] of layouts) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate((zoom) => {
      document.documentElement.style.fontSize = `${zoom}%`
    }, size)
    const issues = await layoutIssues(page)
    if (issues.overflow || issues.overlap.length || issues.clipped.length) {
      const label = `${name}@${width}/${size}`
      console.log('Reflow', label, JSON.stringify(issues))
      expect.soft(issues, label).toEqual({ overflow: 0, overlap: [], clipped: [] })
    }
  }
}
test('Python workshop failure and reset controls reflow', async ({ page }) => {
  await examineWorkshop(page, inspect)
})
test('guest confirmation with the full path unavailable', async ({ page }) => {
  await openOfflineFoundations(page)
  await inspect(page, 'guest/foundation-links')
  await openOfflineConfirmation(page)
  await inspect(page, 'guest/offline-clear')
})
test('guest can leave an interrupted author preview', async ({ page }) => {
  await openUnavailablePreview(page)
  await inspect(page, 'guest/no-preview')
})
test('guest pages reflow', async ({ page }) => {
  for (const [route, title] of Object.entries(guestPages)) {
    await page.goto(`/#/${route}`)
    await expect(page.locator('h1')).toHaveText(title)
    await inspect(page, route || 'opening')
    if (route === 'data') {
      await page.locator('.local-report summary').click()
      await inspect(page, 'data/report')
      await openRecoveryOffer(page)
      await inspect(page, 'data/recovery')
      await openRestoreConfirmation(page)
      await inspect(page, 'data/confirm')
    }
    if (route === 'lab') {
      await showPostcardError(page)
      await inspect(page, 'lab/error')
    }
    if (route === 'letters') {
      await page.getByRole('button', { name: 'Split the accent' }).click()
      await page.getByLabel('Show bytes as').selectOption('2')
      await page.getByText('Give me a hint', { exact: true }).click()
      await page.getByText('Show a starting point', { exact: true }).click()
      await page.getByText('See one name', { exact: true }).click()
      await inspect(page, 'letters/split')
      const name = page.getByRole('textbox', { name: 'Ferry name' })
      await name.fill('👩🏽‍🔧波 0دبي')
      await inspect(page, 'letters/multilingual')
      await name.fill('a'.repeat(25))
      await inspect(page, 'letters/error')
    }
    if (route === 'patterns') {
      const rule = page.getByRole('textbox', { name: 'Light a pixel when' })
      await rule.fill('x+y==4||y==x')
      await page.getByRole('button', { name: 'Keep this version' }).click()
      await page.getByLabel('Compare with').selectOption('checks')
      await page.getByRole('button', { name: 'Hint', exact: true }).click()
      await rule.fill('x'.repeat(100))
      await inspect(page, 'patterns/unfinished')
    }
  }
})
test('feedback history and an empty search reflow', async ({ page }) => {
  await openReviewSample(page)
  await page.locator('.choose-review summary').first().click()
  await page.getByText('Compare your correction').click()
  await inspect(page, 'history/comparison')
  await page.getByRole('searchbox').fill('nothing here')
  await inspect(page, 'history/empty')
  await openPracticeCopy(page)
  await inspect(page, 'history/practice-copy')
})
for (const { id } of extraCourses) {
  test(`${id} · course pages and independent workshops reflow`, async ({ page }) => {
    await examineCourse(page, id, inspect)
  })
}
for (const lesson of lessons) {
  test(`${lesson.id} · reflow`, async ({ page }) => {
    await page.goto(`/#/learn/${lesson.id}`)
    await expect(page.locator('h1')).toHaveText(lesson.steps[0].title)
    await inspect(page, lesson.id)
    for (const task of [...lesson.steps.slice(1), ...lesson.reviews]) {
      await page.goto(`/#/author/${lesson.id}/${task.id}`)
      await expect(page.locator('h1')).toHaveText(task.title)
      await inspect(page, `${lesson.id}/${task.id}`)
      await examineExperiment(page, task, inspect, true)
    }
  })
}
