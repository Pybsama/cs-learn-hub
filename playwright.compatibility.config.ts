import { defineConfig } from '@playwright/test'
import base from './playwright.config'

const baseURL = 'http://127.0.0.1:4180'
const narrow = { width: 320, height: 740 }
const wide = { width: 1440, height: 960 }
// These temporary browser contexts talk only to the local production preview.
const localFirefox = { firefoxUserPrefs: { 'network.proxy.no_proxies_on': 'localhost,127.0.0.1' } }
export default defineConfig({
  ...base,
  testDir: '.',
  testMatch: ['journeys/*.spec.ts', 'e2e/*.spec.ts'],
  testIgnore: ['**/.tmp/**', '**/node_modules/**'],
  outputDir: 'test-results/compatibility',
  use: { baseURL, trace: 'off', actionTimeout: 9000 },
  webServer: {
    command: 'npm run preview -- --port 4180 --strictPort',
    url: baseURL,
    reuseExistingServer: false,
  },
  projects: [
    { name: 'webkit', use: { browserName: 'webkit', viewport: wide } },
    {
      name: 'webkit-phone',
      use: {
        browserName: 'webkit',
        viewport: narrow,
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      },
    },
    { name: 'firefox', use: { browserName: 'firefox', launchOptions: localFirefox, viewport: wide } },
    {
      name: 'firefox-narrow',
      use: {
        browserName: 'firefox',
        launchOptions: localFirefox,
        viewport: narrow,
        hasTouch: true,
        reducedMotion: 'reduce',
      },
    },
  ],
})
