import { defineConfig } from '@playwright/test'
import base from './playwright.config'
export default defineConfig({
  ...base,
  testDir: './journeys',
  use: { ...base.use, trace: 'off' },
  outputDir: 'test-results/journeys',
  projects: base.projects?.map((p) =>
    p.name === 'phone' ? { ...p, use: { ...p.use, viewport: { width: 320, height: 740 } } } : p,
  ),
})
