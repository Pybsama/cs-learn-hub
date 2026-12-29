// Render the project's own canvas and fonts. Run after changing the harbour or brand.
import { chromium } from '@playwright/test'
import { existsSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', port: 4192, strictPort: true } })
await server.listen()
const browser = await chromium.launch({
  channel: existsSync(chromium.executablePath()) ? 'chromium' : 'chrome',
})
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  await page.goto('http://127.0.0.1:4192/')
  await page.getByRole('button', { name: 'Switch 8', exact: true }).click()
  const scene = await page
    .locator('canvas.harbour')
    .evaluate((node) => (node as HTMLCanvasElement).toDataURL())
  writeFileSync('public/harbour.png', Buffer.from(scene.split(',')[1], 'base64'))
  await page.evaluate(async (scene) => {
    const card = document.createElement('div')
    card.style.cssText =
      'position:fixed;inset:0;z-index:999;display:grid;grid-template-columns:1fr 1fr;height:630px;background:white'
    card.innerHTML = `<div style="padding:70px 56px;display:flex;flex-direction:column;justify-content:space-between">
      <div style="display:flex;align-items:center;gap:18px;font-weight:800;font-size:39px;letter-spacing:-1.7px"><img width="62" height="62" alt="" src="/mark.svg">CS Learn Hub</div>
      <div style="font-weight:800;font-size:72px;letter-spacing:-3.6px;line-height:1.05">Learn computer science by doing.</div>
      <div style="color:#5744d8;font-size:32px;font-weight:700">Free to play. No sign-up.</div></div>
      <img id="coast" alt="" style="width:600px;height:630px;object-fit:cover;image-rendering:pixelated">`
    document.body.append(card)
    const coast = document.querySelector<HTMLImageElement>('#coast')
    if (coast) coast.src = scene
    await Promise.all([...document.images].map((img) => img.decode()))
    await document.fonts.ready
  }, scene)
  await page.screenshot({ path: 'public/share.png' })
} finally {
  await browser.close()
  await server.close()
}
