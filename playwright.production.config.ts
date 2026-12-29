import { defineConfig } from '@playwright/test'
import local from './playwright.config'
import { origin } from './scripts/discovery/site'

// Only the read-only discovery journeys. No local preview or analytics events.
export default defineConfig({
  ...local,
  webServer: undefined,
  testMatch: 'discovery.spec.ts',
  outputDir: '.tmp/public-journeys',
  timeout: 240000,
  expect: { timeout: 30000 },
  workers: 1,
  use: { ...local.use, baseURL: origin, actionTimeout: 30000, navigationTimeout: 40000 },
})
