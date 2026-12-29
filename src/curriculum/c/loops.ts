import { c } from './lesson'
import type { Lesson } from '../../engine/types'
export const cLoop: Lesson = {
  id: 'c-loop',
  version: 1,
  minutes: 7,
  afterFeedback: {
    id: 'reverse',
    reason: 'Try counting backwards through numbered tags. What happens with no tags?',
  },
  steps: [
    c({
      id: 'beeps',
      role: 'explore',
      title: 'Hear the last beep',
      prompt:
        'A timer prints a number at each beep. In the for line, start i at 0, check i < 3 before each beep, then add 1 with i++. Which numbers print?',
      source: 'for (int i = 0; i < 3; i++) {\n  printf("%d ", i);\n}',
      output: '0 1 2',
      trap: [
        '0 1 2 3',
        '3 is the value that makes i < 3 fail. Step to the last check. Does the print run again?',
      ],
      hint: 'The three parts of for are the start, the test and the change. Only the first happens once.',
      guide:
        'The first print sees 0, the next sees 1. Check 2 and 3 in turn. Stop as soon as a check fails.',
      explain:
        '0, 1 and 2 all pass. i increases to 3 and the next test fails. The value that ends the loop never reaches the print.',
    }),
    c({
      id: 'tags',
      role: 'guide',
      title: 'Print exactly enough tags',
      prompt:
        'The crew wants n tags, numbered from 0. Fix just the middle test. With zero tags the printer should stay quiet.',
      source: 'int n = $n;\nfor (int i = 0; ?; i++) {\n  printf("%d ", i);\n}',
      edit: ['i <= n', 'i < n'],
      cases: [
        [{ n: 3 }, '0 1 2'],
        [{ n: 1 }, '0'],
        [{ n: 0 }, ''],
        [{ n: 5 }, '0 1 2 3 4'],
      ],
      trap: ['i <= n', 'You printed one extra tag. Starting from zero already uses one of the n slots.'],
      hint: 'Which test lets 2 pass but stops at 3 when n is 3?',
      guide:
        'Check i against n with a strict comparison. When n is 0, check that i = 0 fails immediately.',
      explain:
        'i < n runs once per number from 0 through n − 1. For n = 0 the first test fails. A loop can run zero times.',
    }),
    c({
      id: 'savings',
      role: 'guide',
      title: 'Save a little more',
      prompt:
        'Each day adds the day number to a running total. Trace the loop and notice which variable keeps its value between days. What prints at the end?',
      source:
        'int saved = 0;\nfor (int day = 1; day <= 3; day++) {\n  saved = saved + day;\n}\nprintf("%d", saved);',
      output: '6',
      trap: ['3', 'Day 3 runs too. Does saved start over on each day or carry the previous total?'],
      hint: 'The print is outside the braces. Only the final saved value appears.',
      guide: 'After day 1 the total is 1. After day 2 it is 3. Now add the last day.',
      explain:
        'The loop adds 1, 2 and 3. Starting saved before the loop keeps its accumulated value between iterations. The single print comes after all three.',
    }),
    c({
      id: 'launch',
      role: 'challenge',
      title: 'Launch on silence',
      prompt:
        'A launch countdown starts at a nonnegative number. i-- subtracts one each time. Print down to 1, then stop. A start of zero should print nothing.',
      source: 'int start = $start;\nfor (int i = start; ?; i--) {\n  printf("%d ", i);\n}',
      edit: ['i >= 0', 'i > 0'],
      cases: [
        [{ start: 3 }, '3 2 1'],
        [{ start: 0 }, ''],
        [{ start: 1 }, '1'],
        [{ start: 6 }, '6 5 4 3 2 1'],
      ],
      hint: 'The condition describes when to keep counting. Only i changes.',
      guide:
        'When i is 1 the test must pass, but when it is 0 the test must fail. Compare it with zero.',
      explain:
        'i > 0 admits positive values and stops before zero prints. For these nonnegative starts, i != 0 works too. A test of start alone would never change.',
    }),
  ],
  reviews: [
    c({
      id: 'stride',
      title: 'Skip every other pier',
      prompt:
        'The ferry serves piers 1, 3, 5 and so on, up to and including the last pier if it is odd. Repair the stop test.',
      source: 'int last = $last;\nfor (int i = 1; ?; i = i + 2) {\n  printf("%d ", i);\n}',
      edit: ['i != last', 'i <= last'],
      cases: [
        [{ last: 5 }, '1 3 5'],
        [{ last: 4 }, '1 3'],
        [{ last: 1 }, '1'],
        [{ last: 0 }, ''],
      ],
      hint: 'A step of two can jump right over a number. Waiting for equality can run forever.',
      guide:
        'Include last when reached, and stop as soon as i goes past it. Use a comparison that also handles even last values.',
      explain:
        'i <= last includes an odd final pier and stops after crossing an even boundary. Checking for an exact hit would miss every even bound.',
    }),
    c({
      id: 'zero',
      title: 'The empty bag',
      prompt: 'A bag already holds one item. How many are there after this loop?',
      source:
        'int items = 1;\nfor (int i = 5; i < 5; i++) {\n  items = items + 2;\n}\nprintf("%d", items);',
      output: '1',
      hint: 'A for loop checks before the first trip through its body.',
      guide: 'Replace i with its starting value in 5 < 5. Is that true?',
      explain: 'The first test fails. There is no addition or increment, and the original 1 survives.',
    }),
    c({
      id: 'last',
      title: 'A final total',
      prompt:
        'Predict both printouts. Pay attention to whether the print happens before or after each change.',
      source:
        'int total = 2;\nfor (int i = 0; i < 2; i++) {\n  printf("%d ", total);\n  total = total * 2;\n}',
      output: '2 4',
      hint: 'The loop runs twice. Each time the print comes first.',
      guide: 'The first print sees 2 and the next sees its double. The final value is never printed.',
      explain:
        'The total ends at 8, but the prints saw 2 and 4. The order of statements inside the loop matters.',
    }),
    c({
      id: 'reverse',
      title: 'Reverse the tags',
      prompt:
        'There are n tags numbered 0 through n − 1. Print them backwards, including tag 0. Handle an empty roll.',
      source: 'int n = $n;\nfor (int i = n - 1; ?; i--) {\n  printf("%d ", i);\n}',
      edit: ['i > 0', 'i >= 0'],
      cases: [
        [{ n: 3 }, '2 1 0'],
        [{ n: 1 }, '0'],
        [{ n: 0 }, ''],
        [{ n: 5 }, '4 3 2 1 0'],
      ],
      hint: 'The first tag is the last one to print. Keep it.',
      guide: '0 must pass but -1 must fail, even on the first check when n is 0.',
      explain:
        'i >= 0 includes the first tag. Starting at n − 1 gives −1 for an empty roll, so the loop never enters its body.',
    }),
  ],
  takeaway:
    'You can trace a for loop, include the intended endpoints and catch a loop that never stops.',
  bridge: 'How could you reuse the calculation in a loop without copying every line?',
  deeper:
    'A loop invariant is a fact that stays true at a chosen point in every iteration. At the top of the savings loop, saved equals the sum of all earlier days. Check the start, show one iteration preserves that fact, then use it when the test fails. This workbench stops after 120 steps.',
}
