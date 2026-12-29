import { c } from './lesson'
import type { Lesson } from '../../engine/types'
export const math: Lesson = {
  id: 'c-math',
  version: 1,
  minutes: 7,
  afterFeedback: {
    id: 'late',
    reason: 'Compare two divisions. When does converting a number change the result?',
  },
  steps: [
    c({
      id: 'crates',
      role: 'explore',
      title: 'Pack eleven crates',
      prompt:
        'Each boat holds four crates. With whole numbers, / counts full boats and % counts leftover crates. Predict both prints, then step through.',
      source:
        'int crates = 11;\nint size = 4;\nprintf("%d ", crates / size);\nprintf("%d", crates % size);',
      output: '2 3',
      trap: ['2.75 3', 'Both inputs are integers. How many complete groups of four fit?'],
      hint: 'Put four crates in a boat at a time. Stop before you run out.',
      guide: 'Two full boats take 8 crates. How many of the 11 still need a place?',
      explain:
        'The quotient is 2 and the remainder is 3. Check by rebuilding the starting amount. Two groups of four plus three makes eleven.',
    }),
    c({
      id: 'bottle',
      role: 'guide',
      title: 'Find the missing half',
      prompt:
        'A double can hold fractions. Here %.2f prints two decimal places. What appears if both numbers on the right are integers?',
      source:
        'int litres = 7;\nint bottles = 2;\ndouble share = litres / bottles;\nprintf("%.2f", share);',
      output: '3.00',
      trap: ['3.50', 'The division runs before the assignment. Check the types of both inputs to /.'],
      hint: 'The type of the destination only matters once the right side is complete.',
      guide:
        '7 / 2 uses integer division. Print the whole result with two digits after the decimal point.',
      explain:
        '7 / 2 loses the fraction before share receives 3. Converting the result to double just gives 3.00. Converting an input first would give 3.50.',
    }),
    c({
      id: 'halve',
      role: 'guide',
      title: 'Keep the half',
      prompt:
        'Divide the litres equally between two bottles. Try changing 2 to 2.0 to make the division use floating point.',
      source: 'int litres = $litres;\ndouble share = ?;\nprintf("%.2f", share);',
      edit: ['litres / 2', 'litres / 2.0'],
      cases: [
        [{ litres: 8 }, '4.00'],
        [{ litres: 7 }, '3.50'],
        [{ litres: 1 }, '0.50'],
      ],
      hint: 'An even number of litres can hide the mistake. Try 7.',
      guide:
        'One double input is enough. Either write a decimal or convert litres with (double) litres.',
      explain:
        '2.0 makes the other operand convert to double before dividing. An explicit conversion such as (double) litres is called a cast.',
    }),
    c({
      id: 'ratio',
      role: 'challenge',
      title: 'How bright is the sign?',
      prompt:
        'A sign reports the fraction of its pixels that are lit. Write one expression that works for different widths. The total is always positive.',
      source: 'int lit = $lit;\nint total = $total;\ndouble fraction = ?;\nprintf("%.2f", fraction);',
      edit: ['lit / total', '(double) lit / total'],
      cases: [
        [{ lit: 3, total: 4 }, '0.75'],
        [{ lit: 0, total: 5 }, '0.00'],
        [{ lit: 4, total: 4 }, '1.00'],
        [{ lit: 1, total: 5 }, '0.20'],
        [{ lit: 2, total: 3 }, '0.67'],
      ],
      hint: 'Casting the result after division cannot bring back a fraction.',
      guide: 'Put (double) before just one of the names, leaving the other on the opposite side of /.',
      explain:
        '(double) lit / total divides a converted value by the total. The fraction is between 0 and 1. A double may store a close approximation. Here %.2f rounds the value for display without changing what is stored.',
    }),
  ],
  reviews: [
    c({
      id: 'minutes',
      title: 'The last train',
      prompt: 'A journey takes 137 minutes. Enter the hours and the remaining minutes in print order.',
      source: 'int time = 137;\nprintf("%d ", time / 60);\nprintf("%d", time % 60);',
      output: '2 17',
      hint: 'Each complete hour uses 60 minutes.',
      guide: 'Two hours use 120. Subtract these from 137.',
      explain:
        'Integer division counts full groups. The remainder measures the unused part, so the pair means 2 hours and 17 minutes.',
    }),
    c({
      id: 'negative',
      title: 'A backwards drift',
      prompt:
        'Integer division in C drops the fraction toward zero. The remainder must rebuild the original number with the divisor and quotient. Predict both prints.',
      source: 'int drift = -7;\nprintf("%d ", drift / 3);\nprintf("%d", drift % 3);',
      output: '-2 -1',
      trap: [
        '-3 2',
        'Rounding down is different from dropping the fractional part of a negative number. Start with -2.333…',
      ],
      hint: 'What is left if you drop the fraction in -2.333…?',
      guide: '-2 times 3 is -6. What must be added to get -7?',
      explain:
        '-7 = (-2 × 3) + (-1). In C a nonzero integer remainder has the same sign as the dividend.',
    }),
    c({
      id: 'dial',
      title: 'Wrap the dial',
      prompt:
        'A dial shows 0, 1, 2, 3 and then repeats. Map any nonnegative step count to the visible number.',
      source: 'int steps = $steps;\nint shown = ?;\nprintf("%d", shown);',
      edit: ['steps / 4', 'steps % 4'],
      cases: [
        [{ steps: 4 }, '0'],
        [{ steps: 7 }, '3'],
        [{ steps: 10 }, '2'],
        [{ steps: 1 }, '1'],
      ],
      hint: 'Ignore every complete turn of four steps.',
      guide: 'For 7 steps, discard one group of four. You want the leftover part.',
      explain: 'steps % 4 gives the remainder after complete turns. For 4 steps the dial is back at 0.',
    }),
    c({
      id: 'late',
      title: 'Too late to convert?',
      prompt: 'Which fraction survives? Write both numbers exactly as printed.',
      source:
        'int a = 5;\ndouble x = (double) (a / 2);\ndouble y = (double) a / 2;\nprintf("%.1f ", x);\nprintf("%.1f", y);',
      output: '2.0 2.5',
      hint: 'Do the innermost parentheses first.',
      guide: 'x converts after division. y converts only a, before division.',
      explain:
        'For x, 5 / 2 produces 2. For y, the division sees a double and keeps the half. The format asks for one digit after the point.',
    }),
  ],
  takeaway:
    'You can choose whole groups, leftovers or a fractional share and prevent a cast from happening too late.',
  bridge: 'How would you make a program take a different path when a share falls below a limit?',
  deeper:
    'A floating-point number has finite precision. Many decimal fractions, including 0.1, have no finite binary expansion. The display rounds to the requested places. This model uses 32-bit signed integers and small finite double values. It reports an error before dividing by zero or overflowing an integer.',
}
