import type { Page } from '@playwright/test'
import type { PluginActivity } from '../src/engine/plugin'

/** Enter an answer through the learner's controls. The shared journey checks it. */
export type PluginJourney = (page: Page, activity: PluginActivity, answer: string) => Promise<void>
