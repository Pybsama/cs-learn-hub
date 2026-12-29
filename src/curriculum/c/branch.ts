import { c, interval } from './lesson'
import type { Lesson } from '../../engine/types'

function flag(name: string) {
  return `int ${name} = $${name};\nif (?) {\n  printf("%d", 1);\n} else {\n  printf("%d", 0);\n}`
}
export const branch: Lesson = {
  id: 'c-branch',
  version: 1,
  minutes: 7,
  afterFeedback: {
    id: 'overlap',
    reason: 'Try a fare table. Do the boundary ages get exactly one price each?',
  },
  steps: [
    c({
      id: 'gate',
      role: 'explore',
      title: 'Right at the limit',
      prompt:
        'At the dock, 1 means open and 0 means shut. An if checks a condition. If it fails, else runs. The water is exactly 3. Which number prints?',
      source: 'int water = 3;\nif (water > 3) {\n  printf("%d", 1);\n} else {\n  printf("%d", 0);\n}',
      output: '0',
      trap: ['1', 'The test says greater than 3. Is a number greater than itself?'],
      hint: 'The braces { } group statements into blocks. Only one of these blocks runs.',
      guide: 'Compare 3 > 3. They are equal, so the first test fails. Look under else.',
      explain:
        '3 > 3 is false. The program skips the first print and follows else. The operator >= would let the exact boundary in.',
    }),
    c({
      id: 'edge',
      version: 2,
      role: 'guide',
      title: 'Open on the hour',
      prompt:
        'A market opens at 8. For hours 0 through 23, print 1 from 8 onward. Slide from 7 to 9. Where does your rule change?',
      source: flag('hour'),
      edit: ['hour > 8', 'hour >= 8'],
      ...interval('hour', 0, 23, 8, (h) => (h >= 8 ? 1 : 0)),
      trap: [
        'hour == 8',
        '== means equal. It handles the opening hour alone. Later hours must work too.',
      ],
      hint: 'A strict comparison excludes equality. Try changing the comparison sign.',
      guide: '>= means greater than or equal to. Put it between hour and the opening time.',
      explain:
        'hour >= 8 includes the moment the market opens. Testing both sides of the boundary helps catch an error that checking noon would miss.',
    }),
    c({
      id: 'pair',
      role: 'guide',
      title: 'Two safety lights',
      prompt:
        'Each light uses 1 for ready. == tests equality. && requires both tests, while || allows either. Change the condition so both lights must be ready to print 1.',
      source: 'int east = $east;\nint west = $west;\nint ready = ?;\nprintf("%d", ready);',
      edit: ['east == 1 || west == 1', 'east == 1 && west == 1'],
      cases: [
        [{ east: 1, west: 0 }, '0'],
        [{ east: 0, west: 1 }, '0'],
        [{ east: 1, west: 1 }, '1'],
        [{ east: 0, west: 0 }, '0'],
      ],
      hint: 'The existing rule passes when only one light is ready. Keep each comparison.',
      guide: 'Join east == 1 and west == 1 with the operator that requires both sides.',
      explain:
        '&& needs both sides. The comparison produces the integer 1 for true and 0 for false. C treats any nonzero value as true in a condition.',
    }),
    c({
      id: 'depth',
      version: 2,
      role: 'challenge',
      title: 'A narrow passage',
      prompt:
        'The ferry can cross at depths from 2 through 6, including both ends. Print 1 only for that interval. The gauge reports whole numbers from 0 to 20.',
      source: flag('depth'),
      edit: ['depth >= 2 || depth <= 6', 'depth >= 2 && depth <= 6'],
      ...interval('depth', 0, 20, 1, (v) => (v >= 2 && v <= 6 ? 1 : 0)),
      trap: [
        'depth >= 2 || depth <= 6',
        'One side is always true. At depth 1, the upper bound lets it through.',
      ],
      hint: 'Make sure a value passes both the lower and upper tests at once.',
      guide: 'Check depth >= 2 and depth <= 6 separately. Use && to require both.',
      explain:
        'Every permitted depth satisfies both comparisons. Writing 2 <= depth <= 6 would compare a 0 or 1 with 6, accepting every depth.',
    }),
  ],
  reviews: [
    c({
      id: 'tie',
      version: 2,
      title: 'Match a ticket',
      prompt:
        'There are 30 tickets numbered 1 to 30. Print 1 only when a ticket matches 12. The current test means “different from”.',
      source: flag('ticket'),
      edit: ['ticket != 12', 'ticket == 12'],
      ...interval('ticket', 1, 30, 11, (v) => (v === 12 ? 1 : 0)),
      hint: 'A single = writes to a variable. These tests need a comparison.',
      guide: '!= tests for different values. Its opposite uses two equal signs.',
      explain:
        'ticket == 12 produces 1 only for a match. A single = inside if would assign a value and test that result, a common C mistake.',
    }),
    c({
      id: 'overlap',
      version: 2,
      title: 'One fare per child',
      prompt:
        'On a trip for ages 0 to 18, children up to 5 ride free. Ages 6 through 12 pay 2. Everyone older pays 4. Repair the second if so the first decision stands.',
      source:
        'int age = $age;\nint fare = 4;\nif (age <= 5) {\n  fare = 0;\n}\nif (?) {\n  fare = 2;\n}\nprintf("%d", fare);',
      edit: ['age <= 12', 'age > 5 && age <= 12'],
      ...interval('age', 0, 18, 5, (v) => (v <= 5 ? 0 : v <= 12 ? 2 : 4)),
      hint: 'These are two separate if statements. Both can run.',
      guide: 'The second test must exclude ages 5 and below, and include 12.',
      explain:
        'The first if sets the fare to 0. A second true if would overwrite that decision. The range keeps the two groups separate.',
    }),
    c({
      id: 'alarm',
      version: 2,
      title: 'Either extreme',
      prompt:
        'A sensor reads whole numbers from −5 to 35. Trigger an alarm with 1 below 0 or above 30. Both limits themselves are safe.',
      source: flag('temp'),
      edit: ['temp < 0 && temp > 30', 'temp < 0 || temp > 30'],
      ...interval('temp', -5, 35, -2, (v) => (v < 0 || v > 30 ? 1 : 0)),
      hint: 'No temperature can be below 0 and above 30 at the same time.',
      guide: 'Use || to let either strict comparison trigger the alarm.',
      explain:
        'The two danger zones are separate. The OR operator accepts either zone and excludes both exact limits.',
    }),
    c({
      id: 'safe',
      version: 2,
      title: 'Two slices each',
      prompt:
        'Share 8 slices among 0 to 8 guests. Print 1 only if someone comes and each guest can have at least 2 slices. Repair the test so it never divides by zero. Compare 0, 4 and 5 guests.',
      source:
        'int guests = $guests;\nint slices = 8;\nif (?) {\n  printf("%d", 1);\n} else {\n  printf("%d", 0);\n}',
      edit: ['slices / guests >= 2 && guests != 0', 'guests != 0 && slices / guests >= 2'],
      ...interval('guests', 0, 8, 0, (n) => (n > 0 && 2 * n <= 8 ? 1 : 0)),
      trap: ['0', 'That prints 0 even with one guest. Write a test that changes with the guest count.'],
      hint: 'Set guests to 0. Which calculation happens before the program checks whether anyone came?',
      guide:
        '&& starts on the left. If that side is false it skips the right side. Which test could protect the division?',
      insight: 'Your rule handles an empty table',
      explain:
        'When nobody comes, guests != 0 is false. Putting it first lets && skip the division. This is short-circuit evaluation. Four guests get two slices each. Five get only one whole slice each.',
    }),
  ],
  takeaway:
    'You can choose the right comparisons, test equality and combine conditions to handle boundaries.',
  bridge: 'What changes when the same condition is tested again and again?',
  deeper:
    'Comparisons in C produce 0 or 1. ! means logical NOT. For example, !(x < 2 || x > 6) is another way to express the closed range 2 to 6. Operators have different priorities. Parentheses make the intended grouping explicit.',
}
