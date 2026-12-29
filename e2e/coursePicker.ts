import { expect, type Page } from '@playwright/test'
import { courses, listedCourses } from '../src/curriculum/courses'

const picker = (page: Page) => page.getByRole('navigation', { name: 'Choose a course' })
const choice = (page: Page, course: string) =>
  picker(page).getByRole('link', { name: courses[course].name, exact: true })
const menu = (page: Page) => picker(page).getByRole('combobox', { name: 'Course', exact: true })
const brand = (page: Page) => page.getByRole('link', { name: 'CS Learn Hub', exact: true })

async function expectUnlisted(page: Page, course: string) {
  await expect(picker(page)).toBeVisible()
  await expect(choice(page, course)).toHaveCount(0)
  await expect(menu(page).locator(`option[value="${course}"]:not([hidden])`)).toHaveCount(0)
}

export async function expectCourse(page: Page, course: string) {
  const unlisted = courses[course].status === 'unlisted'
  if (unlisted) {
    await expect(brand(page)).toHaveAttribute('href', courses[course].home)
    await expectUnlisted(page, course)
  }
  if (listedCourses.length > 2) {
    await expect(menu(page)).toHaveValue(course)
    await expect(menu(page).locator('option:checked')).toHaveText(courses[course].name)
    if (unlisted) await expect(menu(page).locator('option:checked')).toBeDisabled()
  } else if (!unlisted) await expect(choice(page, course)).toHaveAttribute('aria-current', 'true')
}

export async function chooseCourse(page: Page, course: string, keyboard = false) {
  if (courses[course].status === 'unlisted') {
    await expectUnlisted(page, course)
    // Follow a direct link to the same section without discarding this tab's filters.
    const section = new URL(page.url()).hash.match(/\/(explore|review)$/)?.[0]
    const { prefix, home } = courses[course]
    await page.goto(`/${section ? prefix + section : home}`)
  } else if (listedCourses.length > 2) {
    const select = menu(page)
    if ((await select.inputValue()) === course) {
      // Native menus do not reselect the active option. The brand opens its home.
      await brand(page).click()
    } else if (keyboard) {
      // Native menu arrow keys differ by platform. Typing the full label
      // exercises keyboard selection, including courses with a shared prefix.
      await select.pressSequentially(courses[course].name)
    } else await select.selectOption(course)
  } else if (keyboard) await choice(page, course).press('Enter')
  else await choice(page, course).click()
  await expectCourse(page, course)
}
