import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
import { chromium } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4178'
const channel = existsSync(chromium.executablePath()) ? undefined : 'chrome'
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 3,
  reporter: 'list',
  use: { baseURL, trace: 'retain-on-failure', actionTimeout: 6000 },
  webServer: {
    command: 'npm run preview -- --port 4178 --strictPort',
    url: baseURL,
    reuseExistingServer: false,
  },
  projects: [
    {
      name: 'desktop',
      use: { browserName: 'chromium', channel, viewport: { width: 1440, height: 960 } },
    },
    {
      name: 'phone',
      use: {
        browserName: 'chromium',
        channel,
        viewport: { width: 375, height: 812 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      },
    },
  ],
})
