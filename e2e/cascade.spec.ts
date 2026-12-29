import { expect, test } from '@playwright/test'
import { css } from '../src/curriculum/web/css'
import { styleSheet } from '../src/engine/cascade'

const actual = {
  teal: 'rgb(0, 128, 128)',
  navy: 'rgb(0, 0, 128)',
  indigo: 'rgb(75, 0, 130)',
  maroon: 'rgb(128, 0, 0)',
  ink: 'rgb(36, 48, 77)',
}
test('selector edits update the native page and the named result, including partial text after refresh', async ({
  page,
}) => {
  await page.goto('/#/learn/css')
  const first = page.frameLocator('iframe').getByText('Night waves')
  await expect(first).toHaveCSS('color', actual.ink, { timeout: 3000 })
  await page.getByRole('button', { name: '.live', exact: true }).click()
  await expect(first).toHaveCSS('color', actual.teal)
  await expect(page.getByText('Night waves · teal', { exact: true })).toBeVisible()
  const editor = page.getByRole('textbox', { name: 'Your CSS rule' })
  await editor.fill('.live {color:')
  await page.reload()
  await expect(editor).toHaveValue('.live {color:')
  await expect(first).toHaveCSS('color', actual.ink)
  await editor.fill('.live { color: indigo }')
  await page.getByRole('button', { name: 'Check colours' }).click()
  await expect(page.getByText(/Night waves is indigo/)).toBeVisible()
  await page.getByRole('button', { name: 'teal', exact: true }).click()
  await page.getByRole('button', { name: 'Check colours' }).click()
  await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible()
})

test('authored and experimental rules agree with computed styles in the browser', async ({ page }) => {
  for (const task of [...css.steps, ...css.reviews]) {
    const a = task.activity
    if (a.kind !== 'cascade') throw Error('Wrong task')
    await page.goto(`/#/author/css/${task.id}`)
    await expect(page.getByRole('heading', { name: task.title })).toBeVisible()
    const live = page.frameLocator('iframe')
    if (a.mode !== 'edit') {
      await expect(page.locator('iframe')).toHaveCount(0)
      await page.getByRole('button', { name: 'Load example' }).click()
      await page.getByRole('button', { name: task.action }).click()
    }
    const variants =
      a.mode === 'edit'
        ? [
            a.starter,
            a.sample,
            'section {color:maroon}',
            `#${a.group} p {color:indigo}`,
            'h1 {color:navy}',
            'section p {color:teal}',
            ...a.rows.flatMap((r) =>
              [
                r.id ? `#${r.id} {color:teal}` : '',
                r.cls ? `${r.tag}.${r.cls} {color:maroon}` : '',
              ].filter(Boolean),
            ),
          ]
        : [undefined]
    for (const value of variants) {
      if (value) await page.getByRole('textbox').fill(value)
      const colors = styleSheet(a, value).rows.map((r) => actual[r.color])
      await expect
        .poll(
          () =>
            live.locator('p,h1,h2').evaluateAll((nodes) => nodes.map((n) => getComputedStyle(n).color)),
          { message: `${task.id} ${value}`, timeout: 2000 },
        )
        .toEqual(colors)
    }
  }
})
