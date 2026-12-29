import { chooseCourse } from '../e2e/coursePicker'
import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { actions, lessons as allLessons, paths } from '../src/curriculum'
import type { CourseId } from '../src/curriculum/courses'
import { key } from '../src/progress/book'
import { summary } from '../src/progress/evidence'
import { solve, fits } from './interact'

test('one guest can follow the entire suggested path, stop, return and keep every outcome', async ({
  page,
}, info) => {
  await followCourse(page, info, 'cs50x')
})

test('one guest can follow CS50P to the Python workshop without losing their CS50x draft', async ({
  page,
}, info) => {
  await followCourse(page, info, 'cs50p')
})

async function followCourse(page: Page, info: TestInfo, course: CourseId) {
  test.setTimeout(360000)
  const { lessons, knownConcepts } = paths[course]
  const python = course === 'cs50p'
  const errors: string[] = []
  const requests = new Set<string>()
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.protocol === 'http:' || url.protocol === 'https:') requests.add(url.origin)
  })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const visit = (name: string) => page.getByRole('link', { name, exact: true }).click()
  const book = async () =>
    actions.parseBook(await page.evaluate((k) => localStorage.getItem(k) ?? '{}', key), allLessons)
  await page.goto('/')
  const heading = page.getByRole('heading', { level: 1 })
  if (python) {
    await button('Switch 8').click()
    await chooseCourse(page, 'cs50p')
    await expect(heading).toHaveText('Introduction to programming with Python')
    await expect(page.locator('.course-outline .path-part')).toHaveCount(lessons.length)
    await visit('Start lesson')
  }
  for (const [i, lesson] of lessons.entries()) {
    await test.step(knownConcepts[i].title, async () => {
      for (const [j, task] of lesson.steps.entries()) {
        await expect(heading).toHaveText(task.title)
        if (i === 0 && j === 0) {
          const mistakenChoice = button(python ? '"ferry"' : 'Switch 2')
          await mistakenChoice.click()
          await button(task.action).click()
          await button('Hint').click()
          await button('Guide me').click()
          await button('Show solution').click()
          await page.reload()
          await expect(page.getByText(task.hints[2], { exact: true })).toBeVisible()
          if (python) {
            await chooseCourse(page, 'cs50x')
            await visit('Resume lesson')
            await expect(button('Switch 8')).toHaveAttribute('aria-pressed', 'true')
            await button('Switch 4').click()
            await chooseCourse(page, 'cs50p')
            await visit('Resume lesson')
            await expect(mistakenChoice).toHaveAttribute('aria-pressed', 'true')
            await expect(page.getByText(task.hints[2], { exact: true })).toBeVisible()
          }
        }
        const transfer = j === lesson.steps.length - 1
        if (transfer && i % 5 === 2) {
          await page.reload()
          await expect(heading).toHaveText(task.title)
        }
        await solve(page, task)
        await button(transfer ? 'Finish lesson' : 'Continue').click()
      }
      await expect(heading).toHaveText(knownConcepts[i].title)
      await expect(page.getByText(lesson.takeaway, { exact: true })).toBeVisible()
      await fits(page)
      const next = knownConcepts[i + 1]
      if (!next) return
      if (i === 0) {
        await visit('Try a fresh challenge')
        await expect(heading).toHaveText(lesson.reviews[0].title)
        await solve(page, lesson.reviews[0])
        await button('Finish review').click()
      } else if (next.area !== knownConcepts[i].area) {
        await visit('Stop here')
        await expect(heading).toHaveText('A good place to pause')
        await page.reload()
        await visit('Learn')
        await expect(heading).toHaveText(knownConcepts[i].title)
      }
      await page.locator('.summary').getByRole('link', { name: next.title, exact: true }).click()
    })
  }
  if (python) {
    await visit('Open Python workshop')
    await expect(page).toHaveURL(/#\/cs50p\/workshop\/project$/)
    await expect(heading).toHaveText('Python workshop')
    await expect(page.getByRole('combobox', { name: 'Program', exact: true })).toHaveValue('project')
    const notes = page.getByRole('textbox', { name: 'Project notes' })
    await notes.fill('Check a group that exactly fills the last ferry.')
    await page.reload()
    await expect(notes).toHaveValue('Check a group that exactly fills the last ferry.')
  } else {
    await visit('Open my projects')
    await expect(page.getByRole('link', { name: /Can we launch\?/ })).toBeVisible()
    await page.reload()
  }
  await page.getByRole('link', { name: 'CS Learn Hub' }).click()
  await expect(heading).toHaveText(python ? 'Python workshop' : 'Pocket studio')
  if (python)
    await expect(page.getByRole('link', { name: 'Open workshop', exact: true })).toHaveAttribute(
      'href',
      '#/cs50p/workshop/project',
    )
  await visit('Review')
  await page.reload()
  await expect(page.locator('.review-card')).toHaveCount(lessons.length)
  await fits(page)
  if (python) {
    await expect(heading).toHaveText('Review CS50P')
    await chooseCourse(page, 'cs50x')
    await expect(page.locator('.review-card')).toHaveCount(1)
    await expect(page.locator('.review-card h2')).toHaveText('Binary numbers')
    await visit('Learn')
    await expect(button('Switch 8')).toHaveAttribute('aria-pressed', 'true')
    await expect(button('Switch 4')).toHaveAttribute('aria-pressed', 'true')
  }
  const saved = await book()
  const evidence = summary(saved, lessons, Date.now())
  expect(evidence.reached).toBe(lessons.length)
  expect(evidence.attempted).toBe(lessons.length)
  expect(evidence.transferSuccess).toBe(lessons.length)
  expect(evidence.stops).toBe(lessons.length + 1)
  expect(evidence.continued).toBe(
    evidence.stops - (saved.stops ?? []).filter((s) => s.choice === 'stop').length,
  )
  expect(saved.attempts[0].ok).toBe(false)
  expect(saved.attempts[1].help).toBe(3)
  expect(saved.attempts[1].independent).toBe(false)
  expect(lessons.every((l) => saved.runs[l.id].complete)).toBe(true)
  expect(saved.reviews?.[lessons[0].id].complete).toBe(true)
  expect([...requests]).toEqual([new URL(page.url()).origin])
  expect(errors).toEqual([])
  await info.attach('guest journey counts', {
    body: JSON.stringify({
      attempts: saved.attempts.length,
      bytes: new Blob([JSON.stringify(saved)]).size,
      completed: Object.values(saved.runs).filter((run) => run.complete).length,
    }),
    contentType: 'application/json',
  })
}
