import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { key } from '../src/progress/book'
import { fits } from '../journeys/interact'

const draft = (page: Page) => page.getByRole('textbox', { name: 'project.py', exact: true })
const output = (page: Page) => page.getByRole('region', { name: 'Python output' })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const board = '/#/cs50p/workshop'
const changeProgram = (page: Page, key: string) =>
  page.getByRole('combobox', { name: 'Program' }).selectOption(key)
const saved = (page: Page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), key)

test('the optional interpreter runs locally on demand, checks assertions and preserves both files', async ({
  page,
  baseURL,
  context,
}) => {
  const requests: string[] = []
  context.on('request', (request) => requests.push(request.url()))
  await page.goto(board)
  await expect(draft(page)).toHaveValue(/def label/)
  await expect(output(page)).toContainText('Run your program')
  expect(await saved(page)).toBeNull()
  const input = page.getByRole('textbox', { name: 'Program input' })
  await input.fill('Sea Otter 2031')
  await fits(page)
  expect(requests.filter((url) => /(\.wasm$|\/worker-)/.test(url))).toEqual([])
  await button(page, 'Run').press('Enter')
  await expect(output(page)).toHaveText('Next ferry: Sea Otter 2031', { timeout: 15000 })
  await button(page, 'Run tests').click()
  await expect(output(page)).toContainText('2 of 2 tests passed')
  await button(page, 'test_project.py').click()
  const tests = page.getByRole('textbox', { name: 'test_project.py' })
  await tests.fill(
    'from project import label\n\ndef test_name():\n    assert label("Orca") == "Next ferry: Fish"\n',
  )
  await button(page, 'Run tests').click()
  await expect(output(page)).toContainText('Failed test_name')
  await expect(output(page)).toContainText('AssertionError')
  await fits(page)
  const download = page.waitForEvent('download')
  await button(page, 'Download test_project.py').click()
  const file = await download
  expect(file.suggestedFilename()).toBe('test_project.py')
  expect(await readFile(await file.path(), 'utf8')).toBe(await tests.inputValue())
  await page.reload()
  await expect(output(page)).toContainText('Run your program')
  await expect(input).toHaveValue('Sea Otter 2031')
  await button(page, 'test_project.py').click()
  await expect(tests).toHaveValue(/Next ferry: Fish/)
  expect(
    requests.filter(
      (url) =>
        url.startsWith('http') &&
        (!url.startsWith(baseURL ?? '') || url.includes('Otter') || url.includes('Fish')),
    ),
  ).toEqual([])
  expect((await saved(page)).attempts).toEqual([])
})

test('a solved lesson opens an independent copy and restored programs never execute automatically', async ({
  page,
}) => {
  await page.goto(`${board}/p-variables/boat`)
  await expect(page.getByText(/Solve this exercise first/)).toBeVisible()
  await page.getByRole('link', { name: 'Return to lesson' }).click()
  await button(page, 'boat').click()
  await button(page, 'Check the board').click()
  await page.getByRole('link', { name: 'Edit in Python workshop' }).click()
  await expect(draft(page)).toHaveValue('boat = "Orca"\nprint(boat)\n')
  await button(page, 'Run tests').click()
  await expect(output(page)).toContainText('1 of 1 tests passed', { timeout: 15000 })
  const before = await saved(page)
  await draft(page).fill('print("Dolphin")')
  await button(page, 'Run').click()
  await expect(output(page)).toHaveText('Dolphin')
  await button(page, 'Run tests').click()
  await expect(output(page)).toContainText('0 of 1 tests passed')
  await changeProgram(page, 'blank')
  await expect(draft(page)).toHaveValue('')
  await draft(page).fill('print(1 / 0)')
  await button(page, 'Run').click()
  await expect(output(page)).toContainText('ZeroDivisionError', { timeout: 15000 })
  await changeProgram(page, 'p-variables/boat')
  await expect(draft(page)).toHaveValue('print("Dolphin")')
  const archive = await saved(page)
  expect(archive.attempts).toEqual(before.attempts)
  expect(archive.runs).toEqual(before.runs)
  expect(Object.keys(archive.python).sort()).toEqual(['blank', 'p-variables/boat'])
  await page.goto('/#/cs50p/data')
  await page.getByLabel('Choose a backup').setInputFiles({
    name: 'two-programs.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(archive)),
  })
  await expect(page.locator('#data-confirmation')).toContainText('2 Python drafts')
  await button(page, 'Restore this backup').click()
  await page.goto(`${board}/p-variables/boat`)
  await expect(output(page)).toContainText('Run your program')
  await expect(draft(page)).toHaveValue('print("Dolphin")')
  await button(page, 'Reset this program').click()
  await button(page, 'Cancel').click()
  await expect(draft(page)).toHaveValue('print("Dolphin")')
  await button(page, 'Reset this program').click()
  await button(page, 'Replace my edits').click()
  await expect(draft(page)).toHaveValue(/"Orca"/)
  await page.getByRole('link', { name: 'Back to lesson' }).click()
  await expect(button(page, 'Continue')).toBeVisible()
  expect((await saved(page)).attempts).toEqual(before.attempts)
})

test('the final project checks a boundary and explains the practice brief', async ({ page }) => {
  await page.goto(`${board}/project`)
  await page.getByText('Plan your final project').click()
  await expect(page.getByRole('link', { name: /official project requirements/ })).toHaveAttribute(
    'href',
    'https://cs50.harvard.edu/python/project/',
  )
  await button(page, 'Run tests').click()
  await expect(output(page)).toContainText('Failed test_can_board', { timeout: 15000 })
  await button(page, 'Show line 10 in test_project.py').click()
  const tests = page.getByRole('textbox', { name: 'test_project.py' })
  await expect(tests).toBeFocused()
  expect(
    await tests.evaluate((node) => {
      const box = node as HTMLTextAreaElement
      return box.value.slice(box.selectionStart, box.selectionEnd)
    }),
  ).toEqual('assert can_board(20, 20)')
  await button(page, 'project.py').click()
  await draft(page).fill(
    (await draft(page).inputValue()).replace('count < capacity', 'count <= capacity'),
  )
  await button(page, 'Run tests').click()
  await expect(output(page)).toContainText('3 of 3 tests passed')
  await button(page, 'Run').click()
  await expect(output(page)).toContainText('Free seats: 0')
  await fits(page)
  await page.getByRole('textbox', { name: 'Project notes' }).fill('Test one more ferry.')
  await page.locator('.py-return').click()
  await page.getByRole('link', { name: 'Resume project' }).click()
  await expect(draft(page)).toHaveValue(/count <= capacity/)
  await expect(page.getByRole('textbox', { name: 'Project notes' })).toHaveValue('Test one more ferry.')
  await expect(output(page)).toContainText('Run your program')
})

test('the workshop recovers after a failed load, Stop and the execution timeout', async ({
  page,
  context,
}) => {
  test.setTimeout(55000)
  await page.goto(`${board}/blank`)
  const loop = 'print("Ready to board")\nwhile True:\n    pass'
  await draft(page).fill(loop)
  await context.setOffline(true)
  try {
    await button(page, 'Run').click()
    await expect(page.getByRole('alert')).toContainText('Python couldn’t load', { timeout: 12000 })
  } finally {
    await context.setOffline(false)
  }
  await expect(draft(page)).toHaveValue(loop)
  await button(page, 'Run').click()
  await expect(page.getByText('Running…', { exact: true })).toBeVisible({ timeout: 15000 })
  await expect(output(page)).toContainText('Ready to board')
  await button(page, 'Stop').click()
  await expect(page.getByRole('alert')).toContainText('Stopped by you')
  await expect(output(page)).toContainText('Ready to board')
  await button(page, 'Run').click()
  await expect(page.getByRole('alert')).toContainText('Stopped after 4 seconds', { timeout: 15000 })
  await expect(output(page)).toContainText('Ready to board')
  await draft(page).fill('print(6 * 7)')
  await button(page, 'Run').click()
  await expect(output(page)).toHaveText('42', { timeout: 15000 })
})

test('a long traceback points to a visible source line and a successful run starts at the top', async ({
  page,
}) => {
  await page.goto(`${board}/blank`)
  const editor = draft(page)
  const beginning = `for i in range(100): print(i)\n${'# ferry\n'.repeat(80)}`
  await editor.fill(`${beginning}print(9/0)\n${'# dock\n'.repeat(70)}`)
  await editor.evaluate((field) => {
    const source = field as HTMLTextAreaElement
    source.setSelectionRange(0, 0)
    field.scrollTop = 0
  })
  await button(page, 'Run').click()
  await expect(output(page)).toContainText('ZeroDivisionError', { timeout: 15000 })
  await expect
    .poll(() => output(page).evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight))
    .toBeLessThan(2)
  await button(page, 'test_project.py').click()
  await button(page, 'Show line 82 in project.py').click()
  await expect(editor).toBeFocused()
  await expect
    .poll(() =>
      editor.evaluate((field) => {
        const source = field as HTMLTextAreaElement
        const text = source.value.slice(source.selectionStart, source.selectionEnd)
        const rect = source.getBoundingClientRect()
        const style = getComputedStyle(source)
        const y =
          rect.top +
          parseFloat(style.paddingTop) +
          81.5 * parseFloat(style.lineHeight) -
          source.scrollTop
        return (
          text === 'print(9/0)' && y > Math.max(rect.top, 0) && y < Math.min(rect.bottom, innerHeight)
        )
      }),
    )
    .toBe(true)
  await editor.fill(beginning)
  await button(page, 'Run').click()
  await expect(page.getByText('Finished', { exact: true })).toBeVisible()
  await expect(output(page)).toContainText('99')
  expect(await output(page).evaluate((el) => el.scrollTop)).toBe(0)
})

test('reset clears editor length notices along with the old program', async ({ page }) => {
  await page.goto(board)
  const source = draft(page)
  const max = await source.evaluate((el) => (el as HTMLTextAreaElement).maxLength)
  await source.fill('x'.repeat(max))
  await expect(page.getByRole('alert')).toContainText('reached the limit')
  await button(page, 'Reset this program').click()
  await button(page, 'Replace my edits').click()
  await expect(source).toHaveValue(/def label/)
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('reset expires when a different tab saves newer work', async ({ page, context }) => {
  await page.goto(board)
  await draft(page).fill('print("earlier")')
  const other = await context.newPage()
  await other.goto(board)
  await expect(draft(other)).toHaveValue('print("earlier")')
  await button(page, 'Reset this program').click()
  await expect(button(page, 'Cancel')).toBeFocused()
  await draft(other).fill('print("later")')
  await expect(draft(page)).toHaveValue('print("later")')
  await expect(button(page, 'Replace my edits')).toHaveCount(0)
  await expect(button(page, 'Reset this program')).toBeVisible()
  await other.close()
})

test('file switches preserve the caret and keyboard commands run the active file', async ({ page }) => {
  await page.goto(board)
  const editor = draft(page)
  await editor.evaluate((box) => (box as HTMLTextAreaElement).setSelectionRange(4, 9))
  await button(page, 'test_project.py').click()
  await page.getByRole('textbox', { name: 'test_project.py' }).press('Control+Enter')
  await expect(output(page)).toContainText('2 of 2 tests passed', { timeout: 15000 })
  await button(page, 'project.py').click()
  expect(
    await editor.evaluate((box) => [
      (box as HTMLTextAreaElement).selectionStart,
      (box as HTMLTextAreaElement).selectionEnd,
    ]),
  ).toEqual([4, 9])
  await editor.press('Control+Enter')
  await expect(output(page)).toHaveText('Next ferry: Tern')
  await page.getByRole('textbox', { name: 'Program input' }).clear()
  await button(page, 'Run').click()
  await expect(page.getByText(/Add one line to Program input/)).toBeVisible()
  await button(page, 'Show line 6 in project.py').click()
  await expect(editor).toBeFocused()
  expect(
    await editor.evaluate((node) => {
      const box = node as HTMLTextAreaElement
      return box.value.slice(box.selectionStart, box.selectionEnd)
    }),
  ).toBe('name = input()')
})
