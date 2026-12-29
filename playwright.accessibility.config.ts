import { defineConfig } from '@playwright/test'
import journeys from './playwright.journeys.config'
export default defineConfig({
  ...journeys,
  testMatch: '**/*.audit.ts',
  outputDir: 'test-results/accessibility',
  timeout: 90_000,
})
