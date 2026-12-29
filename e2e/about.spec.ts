import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { areas as allAreas } from '../src/curriculum/catalogue'
const areas = allAreas.filter((a) => a.course === 'cs50x')

test('browse credits and simulation limits without leaking a guest experiment', async ({
  page,
  baseURL,
}) => {
  const outside: string[] = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.protocol.startsWith('http') && url.origin !== new URL(baseURL ?? '').origin)
      outside.push(url.origin)
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Switch 8', exact: true }).click()
  await page.getByRole('link', { name: 'About & credits' }).click()
  await expect(page).toHaveTitle(/About/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('About CS Learn Hub')
  await expect(page.getByRole('main')).toContainText('independent')
  for (const path of ['syllabus', 'license', 'honesty'])
    await expect(page.locator(`a[href="https://cs50.harvard.edu/x/2026/${path}/"]`)).toHaveCount(1)
  await page.getByText('How the experiments work', { exact: true }).click()
  await expect(page.getByText(/bounded|limits/).first()).toBeVisible()
  await expect(page.locator('main')).toContainText('Flask')
  const anchor = page.getByRole('link', { name: 'Third-party notices' })
  const response = await page.request.get((await anchor.getAttribute('href')) ?? '')
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toContain('text/plain')
  const text = await response.text()
  for (const name of [
    'react',
    'react-dom',
    'scheduler',
    'lucide-react',
    '@fontsource-variable/dm-sans',
    '@fontsource-variable/jetbrains-mono',
  ]) {
    const licence = await readFile(`node_modules/${name}/LICENSE`, 'utf8')
    expect(text).toContain(licence.trim())
    expect(text).toContain(name)
  }
  expect(text).toContain('Vite contributors')
  expect(text).toContain('@antonz/python-wasi')
  expect(text).toContain('@bjorn3/browser_wasi_shim')
  expect(text).toContain('Python Software Foundation')
  await page.getByRole('link', { name: 'Explore', exact: true }).click()
  await expect(page.getByRole('link', { name: /CS50x source/ })).toHaveCount(areas.length)
  for (const area of areas) await expect(page.locator(`a[href="${area.url}"]`)).toHaveCount(1)
  await page.getByRole('link', { name: 'Learn', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Switch 8', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  expect(outside).toEqual([])
})

test('CS50P has its own credits, Python limits and one reference per week', async ({ page }) => {
  await page.goto('/#/cs50p/about')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('About CS Learn Hub')
  for (const path of ['syllabus', 'license', 'honesty'])
    await expect(page.locator(`a[href="https://cs50.harvard.edu/python/${path}/"]`)).toHaveCount(1)
  await page.getByText('How the experiments work', { exact: true }).click()
  await expect(page.getByText(/CPython 3.12/)).toBeVisible()
  await page.getByRole('link', { name: 'Find a question' }).click()
  const python = allAreas.filter((a) => a.course === 'cs50p')
  await expect(page.getByRole('link', { name: /CS50P source/ })).toHaveCount(python.length)
  for (const area of python) await expect(page.locator(`a[href="${area.url}"]`)).toHaveCount(1)
})

test('opening navigation and activity marks remain visible in an interrupted visit', async ({
  page,
}) => {
  await page.goto('/')
  await page.route('**/assets/*.js', (r) => r.abort())
  const stops = {
    '#/learn/bits': 'Light the lighthouse',
    '#/learn/events': 'Wake the courier',
    '#/lab': 'Pixel postcard',
    '#/data': 'My data',
  }
  for (const [target, title] of Object.entries(stops)) {
    await page.goto(`/${target}`)
    await expect(page.locator('main h1')).toHaveText(title)
    const visible = page
      .locator('header svg:visible,main svg:visible')
      .filter({ has: page.locator('use') })
    await expect(visible.first()).toBeVisible()
    const shapes = await visible.evaluateAll((nodes) =>
      nodes.map((svg) => {
        const shape = svg.querySelector('use')
        const box = shape?.getBBox()
        return !!box && box.width > 0 && box.height > 0 && svg.getAttribute('aria-hidden') === 'true'
      }),
    )
    expect(shapes.length).toBeGreaterThan(3)
    expect(shapes.every(Boolean)).toBe(true)
  }
})
