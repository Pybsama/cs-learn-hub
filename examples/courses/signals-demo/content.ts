import type { CourseContent } from '../../curriculum/courseTypes'
import { topic } from '../../curriculum/opening'
import { task } from '../../curriculum/task'
import type { Task } from '../../engine/types'

const id = 'signals-demo-weights'
function light(target: number, role: Task['role']) {
  const weights = [4, 2, 1].filter((weight) => (target & weight) !== 0)
  return task({
    id: `light-${target}`,
    role,
    title: `Send the number ${target}`,
    prompt: `Switch on lights whose values add up to ${target}.`,
    activity: { kind: 'switches', target, start: '000', showTotal: role === 'explore' },
    action: 'Send signal',
    hint: 'Each light adds its own value.',
    guide: 'Start with the largest value that fits.',
    worked: `Use ${weights.join(' and ')}.`,
    explain: `The lights add up to ${target}.`,
    insight: 'Signal received.',
  })
}
export default {
  areas: [{ id: 'lamps', title: 'Light signals' }],
  units: [
    {
      concept: topic(
        'lamps',
        id,
        'Lamp weights',
        [],
        'Add binary place values',
        'Every lamp adds one',
        'Switch lights on and off',
        'Send a signal without a running total',
        'Try four new signals',
      ),
      question: 'How many numbers can three lights send?',
      keywords: 'binary lights signals',
      lesson: {
        id,
        version: 1,
        minutes: 4,
        steps: [light(1, 'explore'), light(4, 'guide'), light(5, 'challenge')],
        reviews: [2, 3, 6, 7].map((target) => light(target, 'review')),
        afterFeedback: { id: 'light-3', reason: 'Try adding two smaller lights.' },
        takeaway: 'Each lamp has a different weight.',
        bridge: 'Try sending another number.',
        deeper: 'Which value would a fourth lamp add?',
      },
    },
  ],
} satisfies CourseContent
