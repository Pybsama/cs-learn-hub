import type { Lesson } from '../../engine/types'
import { task } from '../task'
export const sorting: Lesson = {
  id: 'sorting',
  version: 1,
  minutes: 8,
  afterFeedback: {
    id: 'twins',
    reason: 'Equal items are back. Can you protect their order during swaps?',
  },
  steps: [
    task({
      id: 'bubble',
      role: 'explore',
      title: 'Float a crate to the end',
      prompt:
        'Slide the heaviest crate to the right. For each highlighted pair, swap if the left is heavier. Otherwise keep the pair. Make one pass from left to right.',
      activity: { kind: 'sort', method: 'bubble', values: [4, 1, 3, 2] },
      action: 'Check pass',
      hint: 'Look at two neighbours at a time. The larger value should leave the pair on the right.',
      guide: '4 and 1 need a swap. That same 4 now meets 3. Keep following it to the right.',
      worked: 'Swap all three pairs in turn.',
      insight: 'One bubble pass placed the largest',
      explain:
        'You get 1, 3, 2, 4. The 4 is home, but 3 still comes before 2. Bubble sort repeats passes over the remaining part and can stop after a pass with no swaps.',
    }),
    task({
      id: 'selection',
      role: 'guide',
      title: 'Same crates, another plan',
      prompt:
        'Try selection sort on the original row. Remember the smallest value seen. Choose New minimum only when the next crate is smaller. At the end the smallest swaps into the first slot.',
      activity: { kind: 'sort', method: 'selection', values: [4, 1, 3, 2] },
      action: 'Check pass',
      hint: 'Selection compares against the current minimum. Nothing moves until the scan ends.',
      guide: '1 replaces 4 as the minimum. Compare the remaining 3 and 2 against 1.',
      worked: 'Choose New minimum, Keep, Keep.',
      insight: 'One selection pass placed the smallest',
      explain:
        'The single swap leaves 1, 4, 3, 2. Both methods used three comparisons. Selection fixed the first position with one swap. Bubble fixed the last with three swaps.',
    }),
    task({
      id: 'runs',
      role: 'guide',
      title: 'Join two sorted lines',
      prompt:
        'Both lines are already in order. Build one sorted row by taking the smaller front value. When a line empties, take what remains from the other.',
      activity: { kind: 'sort', method: 'merge', left: [1, 5], right: [2, 3], stable: false },
      action: 'Check merge',
      hint: 'The first remaining value in each line is its head. Compare only those two heads.',
      guide: 'Take 1 from the left. The next heads are 5 and 2, so take 2. Compare 5 and 3 next.',
      worked: 'Take left, right, right, left.',
      insight: 'You merged two sorted runs',
      explain:
        'The output is 1, 2, 3, 5. Each run is already ordered, so nothing behind its head can be smaller than the head. The last 5 can move without another comparison.',
    }),
    task({
      id: 'stable',
      role: 'challenge',
      title: 'Keep a queue fair',
      prompt:
        'Merge two ticket queues from low to high. All left-line tickets arrived earlier. When two numbers tie, preserve arrival order. Look for the small L and R labels.',
      activity: { kind: 'sort', method: 'merge', left: [2, 4, 9], right: [2, 3, 8], stable: true },
      action: 'Check order',
      hint: 'Equal numbers can still stand for different people. Which line arrived earlier?',
      guide: 'Choose the left 2 before the right 2. Then compare 4 with the new head of the right line.',
      worked: 'Take left, right, right, left, right, left.',
      insight: 'Your merge is stable',
      explain:
        'Equal keys kept their earlier order. This is stability. A merge that takes the right 2 first would still look sorted by number but would reverse those two tickets.',
    }),
  ],
  reviews: [
    task({
      id: 'twins',
      title: 'A tie on the belt',
      prompt:
        'Make one bubble pass. Preserve the order of equal crates by swapping only when strictly necessary.',
      activity: { kind: 'sort', method: 'bubble', values: [3, 1, 3, 2, 4] },
      action: 'Check pass',
      hint: 'After the first swap, the two crates marked 3 become neighbours.',
      guide:
        'Swap the 3 and 1, then keep the two 3s in their original order. Compare the second 3 with 2 next.',
      worked: 'Use Swap, Keep, Swap, Keep.',
      insight: 'Equal crates kept their order',
      explain:
        'The row becomes 1, 3, 2, 3, 4. Swapping equals could change their original order while hiding the change in the printed numbers.',
    }),
    task({
      id: 'no-swap',
      title: 'Is another pass needed?',
      prompt: 'Run one bubble pass on this already sorted line. Treat equal neighbours as in order.',
      activity: { kind: 'sort', method: 'bubble', values: [1, 3, 3, 7] },
      action: 'Check pass',
      hint: 'Read every neighbouring pair before deciding the pass is finished.',
      guide: 'Check 1 and 3, 3 and 3, then 3 and 7. None has a larger left member.',
      worked: 'Choose Keep three times.',
      insight: 'No swaps were necessary',
      explain:
        'Every pair is in order. A bubble sort with an early stopping check can finish after this one pass. It still used three comparisons.',
    }),
    task({
      id: 'late',
      title: 'A late arrival',
      prompt:
        'Run one selection pass. Keep the earliest minimum on a tie and move the chosen minimum to the first slot at the end.',
      activity: { kind: 'sort', method: 'selection', values: [5, 2, 4, 1, 1] },
      action: 'Check pass',
      hint: 'The minimum can change more than once as you scan.',
      guide:
        '2 takes over from 5. Keep 2 against 4. Then 1 takes over. Does the second 1 improve on it?',
      worked: 'Choose New minimum, Keep, New minimum, Keep.',
      insight: 'You remembered an index through a tie',
      explain:
        'The first 1 trades places with 5. The result is 1, 2, 4, 5, 1. One pass gives a correct first slot even when the rest still needs work.',
    }),
    task({
      id: 'short',
      title: 'A line of one',
      prompt:
        'Merge these sorted runs by value. Equal numbers may come from either side. Include all the entries.',
      activity: { kind: 'sort', method: 'merge', left: [3], right: [0, 3, 5, 7], stable: false },
      action: 'Check merge',
      hint: 'Every take removes just one head, even on a tie.',
      guide: 'Begin with the right 0. Now both heads are 3. Take both before moving 5.',
      worked: 'One route is right, left, right, right, right.',
      insight: 'Nothing was dropped',
      explain:
        'The output 0, 3, 3, 5, 7 includes both 3s. With no stability rule either order of those two is acceptable.',
    }),
  ],
  takeaway:
    'You can perform a bubble pass, a selection pass and a merge, and explain which part is already in order.',
  bridge:
    'Merging works on sorted pieces. How can a program make smaller pieces until each is trivial to sort?',
  deeper:
    'Merge sort splits a row into smaller rows until each has at most one item. It then merges its way back up. A usual array implementation needs temporary space, whereas neighbouring swaps can happen in the original row. The extra memory can buy fewer comparisons on large, disorderly data.',
}
