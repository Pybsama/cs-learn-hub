import type { PluginJourney } from '../../../journeys/plugin'

const enter: PluginJourney = async (page, activity, answer) => {
  if (activity.exercise === 'seats')
    await page.getByRole('button', { name: `${answer} seats`, exact: true }).click()
  else await page.locator('[data-plugin-answer]').fill(answer)
}

export default enter
