import { expect, test } from '@playwright/test'
import {
  type Listener,
  eventsRun,
  listenerCode,
  listenChoices,
  eventLabels,
  type Gesture,
} from '../src/engine/listener'
import { javascript } from '../src/curriculum/web/javascript'

test('real clicks, edits and commits update the event log without storing trial text', async ({
  page,
}) => {
  await page.goto('/#/learn/javascript')
  const live = page.frameLocator('iframe')
  const bell = live.getByRole('button', { name: 'Bell' })
  const count = live.locator('output')
  await bell.click({ timeout: 3000 })
  await expect(count).toHaveText('0')
  await page.getByRole('button', { name: 'Test wiring' }).click()
  await expect(page.getByText(/Step 1.*click.*0.*1/)).toBeVisible()
  await page.getByRole('combobox', { name: 'Event', exact: true }).selectOption('click')
  await bell.click()
  await bell.press('Enter')
  await expect(count).toHaveText('2')
  const note = live.getByRole('textbox', { name: 'Note' })
  await note.fill('dummy-trial-value')
  await note.press('Tab')
  await expect(page.locator('.event-log')).toContainText('#note · change')
  await expect(count).toHaveText('2')
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('dummy-trial-value')
  await page.reload()
  await expect(page.getByRole('combobox', { name: 'Event', exact: true })).toHaveValue('click')
  await expect(note).toHaveValue('')
  await expect(count).toHaveText('0')
  await page.getByRole('button', { name: 'Test wiring' }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(count).toHaveText('1')
  await bell.click()
  await expect(count).toHaveText('1')
  await page.getByRole('combobox', { name: 'Give the listener' }).selectOption('pass')
  await expect(count).toHaveText('0')
  await bell.click()
  await expect(count).toHaveText('1')
})
test('native DOM registrations match the bounded simulator for every plan and authored timeline', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  // Test-only fixtures. The application never executes this code.
  const cases: { a: Listener; plan: string }[] = []
  const plans = listenChoices.reduce(
    (sofar, c) => sofar.flatMap((p) => c.codes.map((code) => `${p} ${code}`.trim())),
    [''],
  )
  for (const plan of plans)
    cases.push({
      a: { kind: 'listener', mode: 'predict', starter: plan, start: 3, events: 'BBFTTCB' },
      plan,
    })
  for (const task of [...javascript.steps, ...javascript.reviews]) {
    const a = task.activity
    if (a.kind !== 'listener') throw Error('Wrong task')
    cases.push({ a, plan: a.starter })
    if (a.mode === 'wire') cases.push({ a, plan: a.sample })
  }
  for (const { a, plan } of cases) {
    await page.setContent(
      `<output></output><button id="bell">Bell</button><input id="note"><script>{${listenerCode(a, plan)}}</script>`,
    )
    const received = await page.evaluate(
      (steps) => {
        const display = () => Number(document.querySelector('output')?.textContent)
        return [
          display(),
          ...steps.map(([id, kind]) => {
            document.getElementById(id)?.dispatchEvent(new Event(kind))
            return display()
          }),
        ]
      },
      [...a.events].map((c) => eventLabels[c as Gesture]),
    )
    expect(received, plan).toEqual(eventsRun(a, plan).map((r) => r.value))
  }
  expect(errors).toEqual([])
})
test('a learner discovers the event name through the live page, then applies it independently', async ({
  page,
}) => {
  await page.goto('/#/author/javascript/save')
  const preview = page.frameLocator('iframe')
  const note = preview.getByRole('textbox', { name: 'Note' })
  const goal = page.locator('.color-report')
  await expect(goal).toContainText('Commit the edit')
  await expect(goal).not.toContainText('#note · change')
  await note.fill('leaf')
  await note.press('Tab')
  await expect(page.locator('.event-log')).toContainText('#note · change')
  await page.getByRole('combobox', { name: 'Listen on' }).selectOption('note')
  await page.getByRole('combobox', { name: 'Event', exact: true }).selectOption('change')
  await page.getByRole('combobox', { name: 'Update inside count' }).selectOption('one')
  await note.pressSequentially('oak')
  await expect(preview.locator('output')).toHaveText('0')
  await note.press('Tab')
  await expect(preview.locator('output')).toHaveText('1')
  await page.getByRole('button', { name: 'Test wiring' }).click()
  await expect(page.getByText('The display counts completed edits')).toBeVisible()
})
test('erasing the only edit before leaving generates two input events and no committed change', async ({
  page,
}) => {
  await page.goto('/#/author/javascript/save')
  await page.getByRole('button', { name: 'Load example' }).click()
  const live = page.frameLocator('iframe')
  const note = live.getByRole('textbox', { name: 'Note' })
  const output = live.locator('output')
  const log = page.locator('.event-log')
  await note.focus()
  await note.press('m')
  await note.press('Backspace')
  await note.press('Tab')
  await expect(note).toHaveValue('')
  await expect(output).toHaveText('0')
  await expect(log.getByText('#note · input', { exact: true })).toHaveCount(2)
  await expect(log).not.toContainText('#note · change')
  await note.focus()
  await note.press('m')
  await note.press('Tab')
  await expect(output).toHaveText('1')
  await expect(log).toContainText('#note · change')
  await page.getByRole('button', { name: 'Test wiring' }).click()
  await expect(page.locator('.success')).toContainText(/delete.*Tab/)
})
