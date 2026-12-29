import { c } from '../c/lesson'
import type { Lesson } from '../../engine/types'
export const recursion: Lesson = {
  id: 'recursion',
  version: 1,
  minutes: 8,
  afterFeedback: {
    id: 'halves',
    reason: 'Trace a call that halves the input. How does that change the stopping point?',
  },
  steps: [
    c({
      id: 'steps',
      title: 'Stack the steps',
      role: 'explore',
      prompt:
        'stairs calls itself with a smaller n. The earlier calls wait. Step until n reaches zero, then watch what each return adds. What number prints?',
      source:
        'int stairs(int n) {\n  if (n == 0) {\n    return 0;\n  }\n  return n + stairs(n - 1);\n}\n\nint total = stairs(3);\nprintf("%d", total);',
      output: '6',
      hint: 'Each call has its own n. The call with 3 still has a 3 to add once the smaller answer returns.',
      guide: 'stairs(0) gives 0. stairs(1) gives 1 + 0. stairs(2) gives 2 + 1. Now finish stairs(3).',
      explain:
        'Calling the same function again is recursion. The base case returns 0 without another call. The waiting calls then return 1, 3 and 6. The last call started is the first to finish.',
    }),
    c({
      id: 'echo',
      title: 'Listen on the way back',
      role: 'guide',
      prompt:
        'This time the print comes after the smaller call. Follow the list of active calls and predict the order of the three printed numbers.',
      source:
        'int echo(int n) {\n  if (n == 0) {\n    return 0;\n  }\n  int smaller = echo(n - 1);\n  printf("%d ", n);\n  return smaller;\n}\n\nint end = echo(3);',
      output: '1 2 3',
      trap: ['3 2 1', 'That is the arrival order. The print waits until the smaller call has finished.'],
      hint: 'The call with n equal to 0 returns without printing.',
      guide:
        'The first waiting print to resume belongs to echo(1). It returns to echo(2), which prints next.',
      explain:
        'The calls arrive as 3, 2, 1, 0. Zero stops. On the way back the saved local values reappear in reverse order, printing 1, 2 and 3.',
    }),
    c({
      id: 'power',
      title: 'Remember the empty chain',
      role: 'guide',
      prompt:
        'Each new link doubles the number of patterns. A chain of zero links has one pattern, the empty one. Replace the stopping test for nonnegative n.',
      source:
        'int patterns(int n) {\n  if (?) {\n    return 1;\n  }\n  return 2 * patterns(n - 1);\n}\n\nint count = patterns($n);\nprintf("%d", count);',
      edit: ['n == 1', 'n == 0'],
      cases: [
        [{ n: 0 }, '1'],
        [{ n: 1 }, '2'],
        [{ n: 3 }, '8'],
        [{ n: 5 }, '32'],
      ],
      hint: 'If the function starts at zero, subtracting 1 will never bring it to a positive stopping point.',
      guide: 'The first return is the answer for an empty chain. Test whether n equals its length.',
      explain:
        'At n = 0 the base answer is 1. Each positive call reduces n by one, so it must reach zero. For three links the waiting multiplications give 2, 4 and 8.',
    }),
    c({
      id: 'pairs',
      title: 'One spare sock',
      role: 'challenge',
      prompt:
        'Each call removes two socks and counts one pair. With fewer than two socks there are no more pairs. Repair the stopping test for any nonnegative n. Try both odd and even starts.',
      source:
        'int pairs(int n) {\n  if (?) {\n    return 0;\n  }\n  return 1 + pairs(n - 2);\n}\n\nint count = pairs($n);\nprintf("%d", count);',
      edit: ['n == 0', 'n < 2'],
      cases: [
        [{ n: 5 }, '2'],
        [{ n: 4 }, '2'],
        [{ n: 2 }, '1'],
        [{ n: 0 }, '0'],
        [{ n: 1 }, '0'],
        [{ n: 9 }, '4'],
      ],
      hint: 'Repeatedly subtract 2 from 5. Does the sequence ever hit 0?',
      guide:
        'The even sequence ends at 0, and the odd one should end at 1. Write one comparison that accepts both and excludes 2.',
      explain:
        'n < 2 covers both stopping inputs. Each larger call reduces the number by 2, and each waiting call contributes one complete pair.',
    }),
  ],
  reviews: [
    c({
      id: 'arrivals',
      title: 'Print before leaving',
      prompt: 'This print is before the recursive call. What order do you see?',
      source:
        'int visit(int n) {\n  if (n == 0) {\n    return 0;\n  }\n  printf("%d ", n);\n  return visit(n - 1);\n}\n\nint end = visit(3);',
      output: '3 2 1',
      hint: 'A statement before the call runs on arrival.',
      guide: 'The first visit prints 3 and then visits 2. The base case does not print.',
      explain:
        'Every nonzero call prints before starting a smaller call. There is no print left to perform on the way back.',
    }),
    c({
      id: 'fall',
      title: 'Make progress',
      prompt:
        'A path has n stones. Each call should remove one stone and return the number of stones visited. Fix the value sent to the next call.',
      source:
        'int visit(int n) {\n  if (n == 0) {\n    return 0;\n  }\n  int next = ?;\n  return 1 + visit(next);\n}\n\nint steps = visit($n);\nprintf("%d", steps);',
      edit: ['n', 'n - 1'],
      cases: [
        [{ n: 3 }, '3'],
        [{ n: 0 }, '0'],
        [{ n: 1 }, '1'],
        [{ n: 6 }, '6'],
      ],
      hint: 'A stopping test cannot help if the input stays the same.',
      guide: 'Send a number exactly one closer to 0 on every call.',
      explain:
        'n − 1 eventually reaches zero. Sending n again would repeat the same problem without making progress.',
    }),
    c({
      id: 'halves',
      title: 'Count each split',
      prompt:
        'Using C integer division, halve a positive number until one remains. What count prints for 13?',
      source:
        'int splits(int n) {\n  if (n <= 1) {\n    return 0;\n  }\n  return 1 + splits(n / 2);\n}\n\nprintf("%d", splits(13));',
      output: '3',
      hint: 'The integer halves discard fractional parts.',
      guide: 'Follow 13, 6, 3, 1. The last call adds nothing.',
      explain:
        'There are four calls but three halvings. Reducing the problem by a factor of two needs fewer steps than removing one at a time.',
    }),
    c({
      id: 'both',
      title: 'Before and after',
      prompt:
        'Each positive call prints its value twice, surrounding a smaller call. Predict the full sequence.',
      source:
        'int walk(int n) {\n  if (n == 0) {\n    return 0;\n  }\n  printf("%d ", n);\n  int done = walk(n - 1);\n  printf("%d ", n);\n  return done;\n}\n\nint done = walk(2);',
      output: '2 1 1 2',
      hint: 'The zero call is silent. Each positive call still has a print waiting.',
      guide:
        '2 prints, then 1 prints and visits 0. When 0 returns, 1 finishes its second print before 2.',
      explain:
        'The stack keeps two different local values of n. The return path prints them in the opposite order from arrival.',
    }),
  ],
  takeaway:
    'You can trace the return order of nested calls and repair a base case that some inputs skip.',
  bridge: 'How much does it matter whether each call removes one item or half of them?',
  deeper:
    'A call stack keeps unfinished work. Even when every call makes progress, very deep recursion can exhaust available stack space. In merge sort, the depth grows by about one level per doubling of the row. Each level still has many items to merge. Our short model limits the stack to eight active calls.',
}
