import { defineConfig } from '@playwright/test'
import journeys from './playwright.journeys.config'
export default defineConfig({
  ...journeys,
  testMatch: '**/*.reflow.ts',
  outputDir: 'test-results/reflow',
  timeout: 90_000,
  projects: journeys.projects?.filter((p) => p.name === 'desktop'),
})
