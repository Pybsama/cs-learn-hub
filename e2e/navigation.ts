import { test, type Page } from '@playwright/test'

// Apple WebKit uses Option-Tab for full keyboard navigation on a default Mac.
export function nextFocus(page: Page, back = false) {
  const option = process.platform === 'darwin' && test.info().project.use.browserName === 'webkit'
  return page.keyboard.press(`${(back ? 'Shift+' : '') + (option ? 'Alt+' : '')}Tab`)
}
