import { c } from './lesson'
import type { Lesson } from '../../engine/types'
export const functions: Lesson = {
  id: 'functions',
  version: 1,
  minutes: 8,
  afterFeedback: { id: 'twice', reason: 'What changes when both calls start with the same argument?' },
  steps: [
    c({
      id: 'ticket',
      role: 'explore',
      title: 'Follow a call',
      prompt:
        'A function names a reusable calculation. Start below its definition at ticket. Calling next(4) gives the local name n a copy of 4. Follow return back to the caller. What prints?',
      source: 'int next(int n) {\n  return n + 1;\n}\n\nint ticket = next(4);\nprintf("%d", ticket);',
      output: '5',
      hint: 'Defining a function does not run it. The call jumps into it.',
      guide:
        'At the call, n receives 4. The caller uses the number returned by n + 1 as the new ticket.',
      insight: 'You followed a return value',
      explain:
        'The parameter n receives an argument, 4. return sends 5 back to the call site, so ticket receives 5. The first int specifies the type returned by next.',
    }),
    c({
      id: 'counter',
      role: 'guide',
      title: 'Two names, two places',
      prompt:
        'The helper changes its parameter. Does the original count change as well? Watch the name above the variables switch between main and add. Enter both prints.',
      source:
        'int add(int count) {\n  count = count + 2;\n  return count;\n}\n\nint count = 3;\nint after = add(count);\nprintf("%d ", count);\nprintf("%d", after);',
      output: '3 5',
      trap: [
        '5 5',
        'The name count appears in two scopes. When add returns, check the caller’s original count.',
      ],
      hint: 'The parameter is a new local copy. The caller saves the result under after.',
      guide:
        'main has count = 3. Inside add, a separate count becomes 5. Only after receives the returned number.',
      explain:
        'C passes an integer by value. Changing the local count leaves the caller’s count at 3. The two names can match while the two storage locations differ.',
    }),
    c({
      id: 'change',
      version: 2,
      role: 'guide',
      title: 'Which input goes first?',
      prompt:
        'The change helper takes money paid first, then cost. Pass the cash and price into the right positions to find the customer’s change. Use the helper once.',
      source:
        'int change(int paid, int cost) {\n  return paid - cost;\n}\n\nint price = $price;\nint cash = $cash;\nint back = ?;\nprintf("%d", back);',
      edit: ['change(price, cash)', 'change(cash, price)'],
      calls: { name: 'change', inputs: ['cash', 'price'], count: 1 },
      cases: [
        [{ price: 6, cash: 10 }, '4'],
        [{ price: 3, cash: 3 }, '0'],
        [{ price: 1, cash: 20 }, '19'],
      ],
      hint: 'Arguments match parameters by position. Their names can differ.',
      guide: 'Put cash in the first slot for paid and price in the second slot for cost.',
      explain:
        'change(cash, price) assigns copies of the two argument values in order. Swapping inputs can go unnoticed when the two values happen to be equal.',
    }),
    c({
      id: 'relay',
      version: 2,
      role: 'challenge',
      title: 'Grow for two seasons',
      prompt:
        'Each season the seed count doubles and gains one. Call grow twice in one expression. The second season must start with the result of the first.',
      source:
        'int grow(int n) {\n  return n * 2 + 1;\n}\n\nint seeds = $seeds;\nint harvest = ?;\nprintf("%d", harvest);',
      edit: ['grow(seeds)', 'grow(grow(seeds))'],
      calls: { name: 'grow', inputs: ['seeds'], count: 2 },
      cases: [
        [{ seeds: 2 }, '11'],
        [{ seeds: 0 }, '3'],
        [{ seeds: 1 }, '7'],
        [{ seeds: 7 }, '31'],
      ],
      hint: 'A call produces a value. Anywhere a number can go, another call can go too.',
      guide: 'Start with grow(seeds). Put that whole expression inside a second grow(…).',
      explain:
        'For 2 seeds, grow(2) returns 5 and grow(5) returns 11. This is composition. If the rule changes, both seasons still use the same function.',
    }),
  ],
  reviews: [
    c({
      id: 'order',
      title: 'A pair of tolls',
      prompt:
        'Predict the exit price. Trace the call inside the parentheses before following the outer call.',
      source: 'int cut(int n) {\n  return n - 2;\n}\n\nint fare = cut(3 * cut(6));\nprintf("%d", fare);',
      output: '10',
      hint: 'Find the innermost call first.',
      guide: 'cut(6) returns 4. Multiply by 3 before the outer cut runs.',
      explain:
        'The outer call receives 12 and returns 10. The multiplication occurs between the two function calls.',
    }),
    c({
      id: 'local',
      title: 'Keep a local total',
      prompt:
        'Complete the return expression for the total cost of a batch. Use the parameter names available inside the function.',
      source:
        'int bill(int count, int each) {\n  return ?;\n}\n\nint qty = $qty;\nint price = $price;\nint total = bill(qty, price);\nprintf("%d", total);',
      edit: ['qty * price', 'count * each'],
      cases: [
        [{ qty: 4, price: 2 }, '8'],
        [{ qty: 0, price: 3 }, '0'],
        [{ qty: 3, price: 5 }, '15'],
      ],
      hint: 'Inside bill, the arguments have new local names.',
      guide: 'Multiply the two parameter names declared on line 1.',
      explain:
        'qty and price belong to main. Inside bill, count and each hold the copies used by the calculation.',
    }),
    c({
      id: 'early',
      title: 'Stop at the first return',
      prompt:
        'A function returns as soon as it reaches a return. Predict both calls, separated by a space.',
      source:
        'int floorAtZero(int x) {\n  if (x < 0) {\n    return 0;\n  }\n  return x;\n}\n\nprintf("%d ", floorAtZero(-2));\nprintf("%d", floorAtZero(3));',
      output: '0 3',
      hint: 'Follow the negative and positive inputs on separate trips.',
      guide: '-2 takes the early exit with 0. The second input skips that block.',
      explain:
        'The first call never reaches return x. The second call starts with a new x of 3 and reaches the last return.',
    }),
    c({
      id: 'twice',
      title: 'Fresh starts',
      prompt: 'What does each print show if both calls receive the same argument?',
      source:
        'int blink(int lights) {\n  lights++;\n  return lights;\n}\n\nint n = 2;\nprintf("%d ", blink(n));\nprintf("%d", blink(n));',
      output: '3 3',
      trap: ['3 4', 'Look at what n stores between calls. No assignment saves the first return into n.'],
      hint: 'The caller never writes to n after setting it to 2.',
      guide: 'Each call receives a new copy of 2 and increases that copy once.',
      explain:
        'The two calls each return 3. To make the change carry forward, the caller could save the first result in n.',
    }),
  ],
  takeaway:
    'You can match arguments to parameters, follow local copies and pass a return value to another call.',
  bridge: 'One name can store one reading. How could you store a whole row and ask for just one?',
  deeper:
    'Each active call has its own local state. When a function calls itself, a new call starts with new parameters. This is recursion. A stopping case is essential. With a starting value of 2, a countdown that calls itself with one less until zero needs three calls. This simulator caps nested calls at eight.',
}
