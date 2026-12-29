import { task } from '../task'
import type { Lesson } from '../../engine/types'

export const pyLoop: Lesson = {
  id: 'py-loop',
  version: 1,
  minutes: 7,
  afterFeedback: {
    id: 'frames',
    reason: 'Revisit the start, stop and step with a row of animation frames.',
  },
  steps: [
    task({
      id: 'doors',
      role: 'explore',
      title: 'Number the cabin doors',
      prompt:
        'Four cabins need numbers 1 through 4. Edit the numbers inside range and watch the printout. Try a single number, then a pair like 2, 6. What happens at the second number?',
      activity: {
        kind: 'pyLoop',
        mode: 'edit',
        body: 'print',
        starter: 'out 4',
        sample: 'out 1, 5',
        output: '1 2 3 4',
      },
      action: 'Check printout',
      hint: 'The loop takes each value in turn and calls it i. Which i arrives first?',
      guide:
        'range(4) starts at 0 and stops just before 4. Use two numbers to start at 1. Put the stop just beyond the last cabin.',
      worked: 'Type 1, 5 between the parentheses.',
      insight: 'Every cabin has a number',
      explain:
        'Python gives i the values 1, 2, 3 and 4. The stop belongs to the next stretch. You can put range(1, 5) and range(5, 8) side by side without repeating a number.',
    }),
    task({
      id: 'signal',
      role: 'guide',
      title: 'Give one starting signal',
      prompt:
        'Print 1, 2 and 3, then “go” just once. Move the last line in and out. In Python, indentation shows which instructions belong to a loop.',
      activity: {
        kind: 'pyLoop',
        mode: 'edit',
        body: 'end',
        starter: 'in 1, 4',
        sample: 'out 1, 4',
        output: '1 2 3 go',
      },
      action: 'Test signal',
      hint: 'Look at the left edges of the two print lines.',
      guide:
        'Each indented print runs for every i. Which line needs to line up with for so it waits for the loop to finish?',
      worked: 'Keep 1, 4. Put the last print after the loop.',
      insight: 'The last line waits its turn',
      explain:
        'The colon starts a block. Indented lines form its body, like statements between braces in C. Returning to the earlier indentation ends the block, so “go” prints once.',
    }),
    task({
      id: 'rungs',
      role: 'guide',
      title: 'Take two steps at a time',
      prompt:
        'A diver climbs down from rung 7, landing on 5 and so on, while above 0. A third number sets the change each turn. What gets printed? Step through to check your prediction.',
      activity: {
        kind: 'pyLoop',
        mode: 'predict',
        body: 'print',
        starter: 'out 7, 0, -2',
        sample: '7 5 3 1',
        output: '7 5 3 1',
      },
      action: 'Check descent',
      hint: 'Print before you subtract.',
      guide:
        'The first two values are 7 and 5. Subtract 2 again. Stop before a value reaches or passes 0 going down.',
      worked: 'Enter 7 5 3 1.',
      insight: 'You followed a negative step',
      explain:
        'A step of −2 makes the test i > 0. After 1 the next value would be −1. The range ends even though it never lands exactly on zero.',
    }),
    task({
      id: 'translate',
      role: 'challenge',
      title: 'Move a countdown to Python',
      prompt:
        'A relay robot already works in C. Recreate its exact printout in Python, including the final signal. Each print appears on a new line, shown here with spaces.',
      activity: {
        kind: 'pyLoop',
        mode: 'edit',
        body: 'end',
        starter: 'in 3, 10',
        sample: 'out 10, 1, -3',
        output: '10 7 4 go',
        fromC: 'for (int i = 10; i > 1; i -= 3) {\n    printf("%i\\n", i);\n}\nprintf("go\\n");',
      },
      action: 'Compare runs',
      hint: 'Identify the first value, the test that keeps the loop running and the change after each turn.',
      guide:
        'Start at 10. The condition i > 1 excludes 1. Use a negative step. Check which print sits outside the braces.',
      worked: 'Enter 10, 1, -3. Move the final print after the loop.',
      insight: 'Two languages, the same signal',
      explain:
        'The robot prints 10, 7 and 4 before the next value fails the test. A stop of 2 or 3 also works here. Python handles the counter updates, and indentation determines when “go” prints.',
    }),
  ],
  reviews: [
    task({
      id: 'receipt',
      title: 'Only the grand total',
      prompt:
        'A market receipt should print only the total of 2, 4 and 6. Keep the loop adding each price. Show the amount just once.',
      activity: {
        kind: 'pyLoop',
        mode: 'edit',
        body: 'sum',
        starter: 'in 2, 8, 2',
        sample: 'out 2, 8, 2',
        output: '12',
        items: [2, 4, 6],
      },
      action: 'Print receipt',
      hint: 'total += i means add i to the current total.',
      guide:
        'Watch total change from 2 to 6 to 12. Keep the addition inside and move the print if you see intermediate amounts.',
      worked: 'Keep 2, 8, 2 and put print after the loop.',
      insight: 'You separated adding from reporting',
      explain:
        'Two actions can use different timing. The accumulator keeps a value across turns, so a single print can read it after every price has been included.',
    }),
    task({
      id: 'silent',
      title: 'No visitors today',
      prompt: 'No visit numbers are available. What will this program still print?',
      activity: {
        kind: 'pyLoop',
        mode: 'predict',
        body: 'end',
        starter: 'out 4, 4',
        sample: 'go',
        output: 'go',
      },
      action: 'Check prediction',
      hint: 'The stop value is excluded even when it equals the start.',
      guide: 'The body runs zero times. Check which print is aligned with for.',
      worked: 'Enter go.',
      insight: 'The outside line still runs',
      explain:
        'An empty range skips the entire indented block. A later instruction can still run. That matters for cleanup even on a quiet day.',
    }),
    task({
      id: 'frames',
      title: 'Keep alternating frames',
      prompt:
        'A six-frame animation has positions 0 to 5. Print every other position, starting at the second frame.',
      activity: {
        kind: 'pyLoop',
        mode: 'edit',
        body: 'print',
        starter: 'out 0, 6, 2',
        sample: 'out 1, 6, 2',
        output: '1 3 5',
      },
      action: 'Check frames',
      hint: 'The second frame is at index 1.',
      guide: 'Begin with 1 and add 2 each time. Use the length as the stop so index 5 can appear.',
      worked: 'Use 1, 6, 2.',
      insight: 'You used indices as loop values',
      explain:
        'A length of 6 gives positions 0 through 5. Starting at 1 picks the other half without a condition inside the loop.',
    }),
    task({
      id: 'steps',
      title: 'Follow a growing distance',
      prompt: 'Each jump adds its length to total. What appears on the display in order?',
      activity: {
        kind: 'pyLoop',
        mode: 'predict',
        body: 'sum',
        starter: 'in 1, 5',
        sample: '1 3 6 10',
        output: '1 3 6 10',
      },
      action: 'Check display',
      hint: 'Write a separate column for i and for total.',
      guide:
        'The first two jumps add 1 and 2. After each addition the indented print reports the new total.',
      worked: 'Enter 1 3 6 10.',
      insight: 'You tracked two changing values',
      explain:
        'i takes the next number directly from the range. total still holds the result of the last addition. The indented print reveals every intermediate sum.',
    }),
  ],
  takeaway:
    'You can translate a counting loop into Python, choose which values it visits and control what happens inside or after it.',
  bridge: 'What if the next item is a name instead of a number?',
  deeper:
    'range describes an arithmetic sequence with a start, stop and step. Even a very long range can be represented without building a list of every value. A for loop asks for one item at a time. This simulator keeps the numbers small so you can inspect each turn.',
}
