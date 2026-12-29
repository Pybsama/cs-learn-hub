import type { CourseContent } from '../../curriculum/courseTypes'
import { topic } from '../../curriculum/opening'
import { task } from '../../curriculum/task'
import type { Task } from '../../engine/types'

const id = 'boundary-capacity'

function exercise(key: string, role: Task['role'], title: string, prompt: string, solution: string) {
  return task({
    id: key,
    role,
    title,
    prompt,
    activity: { kind: 'plugin', course: 'boundaries', tool: 'capacity', exercise: key },
    action: 'Check answer',
    hint: 'Find the exact value where the rule changes.',
    guide: 'Check one value below the limit, the limit itself and the next value.',
    worked: solution,
    explain: 'At the limit there are no spare seats, but everyone still fits.',
    insight: 'You found the boundary.',
  })
}

export default {
  areas: [{ id: 'logic', title: 'Conditions' }],
  units: [
    {
      concept: topic(
        'logic',
        id,
        'Ferry capacity',
        [],
        'Check an inclusive upper limit',
        'A full ferry must be overloaded',
        'Count available seats',
        'Correct a comparison',
        'Try new capacities',
      ),
      question: 'Can the last passenger board?',
      keywords: 'capacity inequality limit seats',
      lesson: {
        id,
        version: 1,
        minutes: 5,
        steps: [
          exercise(
            'seats',
            'explore',
            'Count the spare seats',
            'A ferry seats 8 people. There are 5 on board. How many seats are free?',
            'Subtract 5 from 8 to get 3.',
          ),
          exercise(
            'full',
            'guide',
            'Find the last seat',
            'The ferry has 8 seats. How many people can it carry when full?',
            'All 8 seats can be filled.',
          ),
          exercise(
            'fits',
            'challenge',
            'Fix the boarding rule',
            'Edit fits so it accepts a full ferry but rejects an overloaded one.',
            'Return people <= capacity.',
          ),
        ],
        reviews: [4, 6, 10, 12].map((limit) =>
          exercise(
            `limit-${limit}`,
            'review',
            `Test a ferry with ${limit} seats`,
            `What is the first passenger count that exceeds ${limit} seats?`,
            `Add one to get ${limit + 1}.`,
          ),
        ),
        afterFeedback: { id: 'limit-4', reason: 'Try a different boundary before returning to code.' },
        takeaway: 'Test the last value that fits and the first value that fails.',
        bridge: 'Try a boundary of your own.',
        deeper: 'What happens when capacity is zero?',
      },
    },
  ],
} satisfies CourseContent
