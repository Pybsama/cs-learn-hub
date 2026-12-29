import type { Lesson } from '../../engine/types'
import { task } from '../task'
export const arrayCalls: Lesson = {
  id: 'array-calls',
  version: 1,
  minutes: 8,
  afterFeedback: {
    id: 'trailer',
    reason: 'An editor needs half a recording. What happens to the middle of an odd row?',
  },
  steps: [
    task({
      id: 'ink',
      role: 'explore',
      title: 'Whose row changed?',
      prompt:
        'Start at the call below update. In C, a[] here points to the caller’s row. score supplies a separate copy. Step through, then enter the row followed by score, with spaces.',
      activity: {
        kind: 'shared',
        mode: 'predict',
        values: [2, 5, 4],
        score: 7,
        writes: [
          ['copy', 'copy + 1'],
          [1, 'copy'],
        ],
        sample: '2 8 4 7',
      },
      action: 'Check caller',
      hint: 'Watch the row and the integer separately. void means this helper sends no return value.',
      guide:
        'Inside update, copy becomes 8. a[1] writes into the second cell. score itself never appears on the left of an assignment.',
      worked: 'Enter 2 8 4 7.',
      insight: 'One write reached the caller',
      explain:
        'The parameter a gets a copy of the address of the first element. Both sides can use that address to reach the same cells. copy is just a number, so score stays 7.',
    }),
    task({
      id: 'trail',
      role: 'guide',
      title: 'Follow the new value',
      prompt:
        'The function writes one cell and then reads it back into another. Predict the row when the call finishes, followed by score.',
      activity: {
        kind: 'shared',
        mode: 'predict',
        values: [9, 3, 6],
        score: 4,
        writes: [
          [0, 'copy'],
          [2, 'a[0] + 1'],
          ['copy', '0'],
        ],
        sample: '4 3 5 4',
      },
      action: 'Check caller',
      hint: 'The right side sees the latest value in each cell.',
      guide: 'a[0] is 4 by the time a[2] is assigned. The last line clears only copy.',
      worked: 'Enter 4 3 5 4.',
      insight: 'You traced a write followed by a read',
      explain:
        'The updated first cell supplies 4 to the next calculation. The new last cell holds 5. Nothing writes to the middle cell or to score.',
    }),
    task({
      id: 'skip',
      version: 2,
      role: 'guide',
      title: 'Spare the header',
      prompt:
        'The first cell is a header. The helper starts at 1 and should add two to every cell after it. Fix the loop test using i and the supplied length n.',
      activity: {
        kind: 'shared',
        mode: 'fix',
        start: '1',
        delta: 2,
        starter: 'i < n - 1',
        sample: 'i < n',
        cases: [
          { values: [7, 1, 0, 2], goal: [7, 3, 2, 4] },
          { values: [4], goal: [4] },
          { values: [2, 3], goal: [2, 5] },
          { values: [3, 2, 1], goal: [3, 4, 3] },
          { values: [8, 2, 1, 3, 0], goal: [8, 4, 3, 5, 2] },
        ],
      },
      action: 'Test all rows',
      hint: 'The start already protects index 0. The condition only decides how far to go.',
      guide:
        'When n is 4, include index 3 and stop at 4. Check what happens when the only cell is a header.',
      worked: 'Use i < n.',
      insight: 'The header survives in every row',
      explain:
        'The indices 1 through n − 1 are exactly the data after the header. For a single-element row the first test is false, so nothing changes.',
    }),
    task({
      id: 'repair',
      version: 2,
      role: 'challenge',
      title: 'A stop without a partner',
      prompt:
        'Each pair holds a visit count, then a stop number. The loop jumps two cells at a time. Add one to each count that has a partner. Leave an unpaired count at the end untouched.',
      activity: {
        kind: 'shared',
        mode: 'fix',
        start: '0',
        paired: true,
        delta: 1,
        starter: 'i < n',
        sample: 'i + 1 < n',
        cases: [
          { values: [2, 4, 5], goal: [3, 4, 5] },
          { values: [9], goal: [9] },
          { values: [3, 9], goal: [4, 9] },
          { values: [6, 4, 1, 2], goal: [7, 4, 2, 2] },
          { values: [0, 1, 2, 3, 4], goal: [1, 1, 3, 3, 4] },
        ],
      },
      action: 'Test all rows',
      hint: 'With three cells, the first two form a pair. Where would the partner of the third cell go?',
      guide:
        'The count is at i and the stop number is at i + 1. The stop number must also be inside the row.',
      worked: 'Use i + 1 < n. Another way to express the same boundary here is i < n - 1.',
      insight: 'You found the last complete pair',
      explain:
        'For three cells, index 0 has a partner at 1. The next count at 2 would need index 3. That index is outside the row. With four cells it exists, so the caller sees both counts change.',
    }),
  ],
  reviews: [
    task({
      id: 'scalar',
      title: 'A number borrowed from a row',
      prompt:
        'Read the first element into the local copy, then change that element. Give the row and score after the call.',
      activity: {
        kind: 'shared',
        mode: 'predict',
        values: [7, 9],
        score: 2,
        writes: [
          ['copy', 'a[0]'],
          [0, '0'],
          [1, 'copy'],
        ],
        sample: '0 7 2',
      },
      action: 'Check caller',
      hint: 'Once a number has been copied, clearing the source cell does not erase the copy.',
      guide:
        'The temporary copy holds 7. Write 0 at the first cell and then write the copy at the second.',
      worked: 'Enter 0 7 2.',
      insight: 'The earlier value survived',
      explain:
        'The local number keeps a snapshot of 7. The array writes reach the caller, but reassigning copy cannot change score.',
    }),
    task({
      id: 'reverse',
      version: 2,
      title: 'Walk back to zero',
      prompt:
        'Update every cell by three, this time starting from the final index and stepping backwards. Include the very first cell.',
      activity: {
        kind: 'shared',
        mode: 'fix',
        start: 'n - 1',
        delta: 3,
        starter: 'i > 0',
        sample: 'i >= 0',
        cases: [
          { values: [1, 2], goal: [4, 5] },
          { values: [0], goal: [3] },
          { values: [4, 1, 6, 3], goal: [7, 4, 9, 6] },
          { values: [3, 0, 5], goal: [6, 3, 8] },
          { values: [1, 0, 4, 1, 2], goal: [4, 3, 7, 4, 5] },
        ],
      },
      action: 'Check reverse pass',
      hint: 'The test must allow zero. After that iteration, i becomes −1.',
      guide: 'Use the greater-than-or-equal comparison to keep the lower bound.',
      worked: 'Use i >= 0.',
      insight: 'The first cell is included',
      explain:
        'The decreasing counter begins at n − 1. With a signed int, i becomes −1 after the write at zero and the next check stops it.',
    }),
    task({
      id: 'double',
      title: 'An accidental overwrite',
      prompt:
        'A helper tries to swap two readings. Predict what the row and score actually contain on return.',
      activity: {
        kind: 'shared',
        mode: 'predict',
        values: [6, 3],
        score: 8,
        writes: [
          [0, 'a[1]'],
          [1, 'a[0]'],
        ],
        sample: '3 3 8',
      },
      action: 'Check caller',
      hint: 'Does any line save the original first cell?',
      guide: 'The first write puts 3 at both positions. The next write reads that new value.',
      worked: 'Enter 3 3 8.',
      insight: 'You found the lost reading',
      explain:
        'The original 6 is overwritten. A correct swap can save it in a temporary integer before either cell changes.',
    }),
    task({
      id: 'trailer',
      version: 2,
      title: 'Split the recording',
      prompt:
        'A sound editor divides a row into two equal halves. Add one to each value in the first half only. If the length is odd, leave the middle value alone too.',
      activity: {
        kind: 'shared',
        mode: 'fix',
        start: '0',
        delta: 1,
        starter: 'i < n',
        sample: 'i < n / 2',
        cases: [
          { values: [5, 9, 3], goal: [6, 9, 3] },
          { values: [1], goal: [1] },
          { values: [7, 2], goal: [8, 2] },
          { values: [0, 2, 7, 1], goal: [1, 3, 7, 1] },
          { values: [3, 5, 1, 8, 2], goal: [4, 6, 1, 8, 2] },
        ],
      },
      action: 'Test the edit',
      hint: 'Compare lengths four and five. How many values in each row should change?',
      guide:
        'Both lengths give two edits. Dividing the positive integer n by the integer 2 discards any fraction in C.',
      worked: 'Use i < n / 2.',
      insight: 'The middle stays intact',
      explain:
        'With five cells, 5 / 2 is 2, so the loop changes positions 0 and 1. The middle position is 2. Even the single-cell recording works because 1 / 2 gives zero.',
    }),
  ],
  takeaway:
    'You can predict which changes survive a C function call and limit array writes to valid cells.',
  bridge: 'If a row has thousands of entries, can you find one without looking at every cell?',
  deeper:
    'C passes arguments by value. An array parameter such as int a[] is adjusted to a pointer parameter, int *a. The called function receives a copy of a pointer value. Reassigning that pointer would be local, but writing through it reaches the original elements. The pointer by itself does not carry a length.',
}
