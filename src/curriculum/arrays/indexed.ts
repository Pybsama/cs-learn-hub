import type { Lesson } from '../../engine/types'
import { task } from '../task'
export const indexed: Lesson = {
  id: 'arrays',
  version: 1,
  minutes: 6,
  afterFeedback: { id: 'mirror', reason: 'Can you find the same distance from the other end of a row?' },
  steps: [
    task({
      id: 'tide',
      role: 'explore',
      title: 'Find the third reading',
      prompt:
        'An array keeps several values under one name. Tap the third tide reading. Watch how the number inside the brackets changes as you move.',
      activity: { kind: 'row', name: 'tide', mode: 'pick', values: [8, 3, 7, 4, 9], target: 2 },
      action: 'Check position',
      hint: 'The small number above a reading is its index. The large number is the reading itself.',
      guide: 'The first cell is tide[0]. Move two places to the right to reach the third.',
      worked: 'Select the 7 at index 2.',
      insight: 'You found a value by its index',
      explain:
        'An index counts how many cells to move from the beginning. The third value is two moves from the start, so tide[2] gives 7.',
    }),
    task({
      id: 'outside',
      role: 'guide',
      title: 'Catch the first bad read',
      prompt:
        'A loop tries wave[0], wave[1] and so on. Choose the first index it must never read. The dashed edge marks where storage ends.',
      activity: { kind: 'row', name: 'wave', mode: 'pick', values: [2, 8, 9, 3], target: 4 },
      action: 'Check boundary',
      hint: 'Find the last box that actually holds a value. Go one index further.',
      guide: 'Four readings use 0, 1, 2 and 3. Which index comes next?',
      worked: 'Choose the dashed boundary at index 4.',
      insight: 'You caught the read before it happened',
      explain:
        'wave[4] is outside a four-element array. Reading there in C has undefined behaviour. You cannot depend on a zero, a warning or a crash.',
    }),
    task({
      id: 'second-last',
      role: 'guide',
      title: 'Yesterday’s reading',
      prompt:
        'The last reading is today’s. Find yesterday’s index for any row of at least two days. n is the length. Edit the index and preview different lengths.',
      activity: {
        kind: 'row',
        name: 'days',
        mode: 'index',
        starter: 'n - 1',
        sample: 'n - 2',
        cases: [
          { values: [7, 4, 5, 6, 8], target: 3 },
          { values: [2, 9], target: 0 },
          { values: [9, 6, 4], target: 1 },
        ],
      },
      action: 'Check all rows',
      hint: 'The index of the final value is one less than the length.',
      guide: 'Start at n − 1 and take a single step toward the left. Try it with n = 2.',
      worked: 'Write n - 2.',
      insight: 'One offset works across lengths',
      explain:
        'First subtract one to reach today, then one more to reach yesterday. When n is 2, yesterday is the first element at index 0.',
    }),
    task({
      id: 'edge',
      role: 'challenge',
      title: 'Play the final note',
      prompt:
        'A music box has at least one note. Its last note sometimes goes missing. Repair the index so it always finds the final note, even for a one-note tune.',
      activity: {
        kind: 'row',
        name: 'notes',
        mode: 'index',
        starter: 'n',
        sample: 'n - 1',
        cases: [
          { values: [6, 1, 4, 8], target: 3 },
          { values: [2], target: 0 },
          { values: [1, 5, 7, 2, 9, 3], target: 5 },
        ],
      },
      action: 'Test the player',
      hint: 'Try the shortest tune. It has a length of 1. Which single index is available?',
      guide: 'Count from index 0. For four notes the final index is 3. Relate that index to n.',
      worked: 'Use n - 1.',
      insight: 'Every tune reaches its last note',
      explain:
        'There are n valid positions, starting at 0. The last is n − 1. The same expression would give −1 for an empty tune, so checking the length first matters.',
    }),
  ],
  reviews: [
    task({
      id: 'mirror',
      title: 'Read a mirror image',
      prompt:
        'The leftmost pixel is i = 0. Find the pixel the same distance from the right. Write one index that works in each strip.',
      activity: {
        kind: 'row',
        mode: 'index',
        name: 'strip',
        starter: 'n - i',
        sample: 'n - 1 - i',
        cases: [
          { values: [2, 8, 4, 7, 3], i: 0, target: 4 },
          { values: [2, 8, 4, 7, 3], i: 3, target: 1 },
          { values: [4, 1], i: 1, target: 0 },
          { values: [3, 4, 2, 9], i: 1, target: 2 },
        ],
      },
      action: 'Check reflection',
      hint: 'Find the last valid index first.',
      guide: 'Begin at n − 1 and move i places to the left.',
      worked: 'Use n - 1 - i.',
      insight: 'The reflection stays inside the strip',
      explain:
        'Subtracting the offset from the last valid index reverses the row. For n = 5 the pairs 0 and 4, 1 and 3 swap places while 2 stays in the middle.',
    }),
    task({
      id: 'not-value',
      title: 'A number used twice',
      prompt:
        'A display reads tile[3]. Select the exact cell it reads, even if another cell holds the number 3.',
      activity: { kind: 'row', mode: 'pick', name: 'tile', values: [3, 9, 3, 5, 2], target: 3 },
      action: 'Check position',
      hint: 'The brackets hold a location.',
      guide: 'Count three steps right from the start.',
      worked: 'Choose the cell holding 5.',
      insight: 'You separated a location from its contents',
      explain:
        '3 names the index. The array can hold repeated values. Only tile[3] names this particular location.',
    }),
    task({
      id: 'middle',
      title: 'A centre light',
      prompt:
        'Find the middle of an odd-length light strip. Use n and C integer division, which drops a fractional part.',
      activity: {
        kind: 'row',
        mode: 'index',
        name: 'lights',
        starter: 'n / 2 + 1',
        sample: 'n / 2',
        cases: [
          { values: [7, 3, 6, 9, 2], target: 2 },
          { values: [1], target: 0 },
          { values: [2, 4, 9], target: 1 },
        ],
      },
      action: 'Test the middle',
      hint: 'Count how many cells lie to the left of the middle.',
      guide: 'For n = 5, the centre is at index 2. Integer division gives 5 / 2 = 2.',
      worked: 'Use n / 2.',
      insight: 'The centre follows the length',
      explain:
        'For odd n, n / 2 drops the half and leaves exactly the number of cells before the middle. An even strip would need a choice of left or right centre.',
    }),
    task({
      id: 'stride',
      version: 2,
      title: 'Every other flag',
      prompt:
        'Which flags will the loop print? Choose each cell it reads, in order. Stop when the loop would stop.',
      activity: {
        kind: 'row',
        mode: 'stride',
        name: 'flag',
        values: [3, 8, 2, 4, 7, 1],
        start: 0,
        step: 2,
      },
      action: 'Check reads',
      hint: 'Follow i in the brackets. The small numbers are indices. The large ones are the values printed.',
      guide: 'Start at i = 0. After reading that cell, add 2 to i. Check i < 6 before reading again.',
      worked: 'Choose indices 0, 2 and 4. The printed values are 3, 2 and 7.',
      insight: 'You followed the stride',
      explain:
        'The stride is the distance between reads. Starting at 0 and adding 2 skips indices 1, 3 and 5. At i = 6 the test fails before the loop can read past the end.',
    }),
  ],
  takeaway:
    'You can use a zero-based index, find the edge of a row and write a lookup that adapts to its length.',
  bridge: 'If a row holds a short message, how does the program know when to stop reading letters?',
  deeper:
    'An array keeps elements of one type in consecutive storage. For an element occupying four bytes, index 2 begins eight bytes after the start. C permits forming a pointer one past the end, but reading an element there is invalid. This model only previews valid reads.',
}
