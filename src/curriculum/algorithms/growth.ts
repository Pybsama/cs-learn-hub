import { task } from '../task'
import type { Lesson } from '../../engine/types'
export const growth: Lesson = {
  id: 'growth',
  version: 1,
  minutes: 9,
  afterFeedback: {
    id: 'switch',
    reason: 'Try a busy archive where the records stay put. Is the upfront work worthwhile?',
  },
  steps: [
    task({
      id: 'last',
      role: 'explore',
      title: 'Make the scan work',
      prompt:
        'Build a row that forces a search for 4 to check all five numbers from the left. Tap the tiles in the order you want. Try undoing a choice to see how the counts change.',
      activity: { kind: 'growth', mode: 'arrange', values: [4, 7, 1, 8, 3], target: 4, goal: 'scan' },
      action: 'Check workload',
      hint: 'A linear search stops as soon as it finds the target.',
      guide: 'Start the row with four numbers other than 4. Where can the 4 still go?',
      worked: 'One row is 7, 1, 8, 3, 4.',
      insight: 'You constructed a worst case',
      explain:
        'With 4 at the end, every slot must be checked. Double the length and the worst-case scan doubles its work. This is linear growth. A different row could still give a hit on the first probe.',
    }),
    task({
      id: 'limit',
      role: 'guide',
      title: 'Stay under four probes',
      prompt:
        'Assume the row is sorted. Increase its length to the largest size where binary search can always finish in at most four probes. Count one comparison with a parcel as one probe.',
      activity: { kind: 'growth', mode: 'limit', budget: 4, metric: 'binary', start: 5 },
      action: 'Check largest size',
      hint: 'The worst case counts the longest possible search. Watch where the binary bar first jumps from 4 to 5.',
      guide: 'Try 7, 8, 15 and 16. Choose the last size before five probes are needed.',
      worked: 'Set the length to 15.',
      insight: 'You found a logarithmic boundary',
      explain:
        'Fifteen items can shrink to seven, three, one and then none. Sixteen may need five probes. Roughly doubling the row adds about one binary probe. This is logarithmic growth.',
    }),
    task({
      id: 'prepare',
      role: 'guide',
      title: 'Pay to put it in order?',
      prompt:
        'Eight unsorted records need two searches. Compare repeated scans with merge sorting once and then using binary search. Choose the cheaper plan and enter how many comparisons it saves. Use the worst-case counts shown.',
      activity: { kind: 'growth', mode: 'plan', n: 8, queries: 2 },
      action: 'Test plan',
      hint: 'The scan plan has no setup. The other plan pays for exactly one sort.',
      guide:
        'Two scans cost 2 × 8. Sorting and searching costs 17 + 2 × 4. Compare the totals and subtract.',
      worked: 'Choose Scan and enter 9.',
      insight: 'The setup cost matters',
      explain:
        'Two scans cost 16 comparisons. Sorting and two binary searches cost 25. Paying to prepare the data would cost 9 more comparisons on this short workload.',
    }),
    task({
      id: 'index',
      version: 2,
      role: 'challenge',
      title: 'A busy archive',
      prompt:
        'Search 16 unsorted files eight times. At lunch all the files are replaced by 16 new unsorted files. Search those three times. Pick the cheaper plan for each batch. How many comparisons do you save in total over scanning every time?',
      activity: { kind: 'growth', mode: 'batches', n: 16, queries: 8, after: 3 },
      action: 'Check decision',
      hint: 'Could the morning’s sort still help after the records are replaced?',
      guide:
        'Compare 8 × 16 with 49 + 8 × 5. Start again after lunch. Compare 3 × 16 with 49 + 3 × 5. Measure both savings against scans.',
      worked: 'Sort once for the first batch, scan the second and enter 39.',
      insight: 'The best plan changed at lunch',
      explain:
        'Sorting first costs 89 instead of 128. After lunch, three scans cost 48 instead of 64 with another sort. Your total is 137 instead of 176, saving 39 comparisons. These counts measure work. Elapsed time also depends on memory and hardware.',
    }),
  ],
  reviews: [
    task({
      id: 'reverse',
      title: 'Make every pair cross',
      prompt:
        'Arrange these tiles to force the most swaps in bubble sort. Compare its swap count with the fixed number of selection comparisons.',
      activity: { kind: 'growth', mode: 'arrange', values: [2, 5, 3, 1, 4], target: 3, goal: 'swaps' },
      action: 'Check worst case',
      hint: 'An adjacent swap fixes one out-of-order pair. Begin with as many such pairs as possible.',
      guide:
        'Put the largest first. For the remaining slots, keep placing the largest unused value next.',
      worked: 'Place 5, 4, 3, 2, 1.',
      insight: 'Every pair began in the wrong order',
      explain:
        'Five tiles have 4 + 3 + 2 + 1 = 10 distinct pairs. In reverse order all ten need to cross. This worst-case swap count grows quadratically, roughly fourfold when length doubles.',
    }),
    task({
      id: 'quiet',
      title: 'Quiet conveyor',
      prompt:
        'Arrange the tiles so bubble sort can stop after a single pass without any swaps. Watch what happens to selection comparisons.',
      activity: { kind: 'growth', mode: 'arrange', values: [6, 1, 3, 2], target: 6, goal: 'early' },
      action: 'Check best case',
      hint: 'A pass with no swaps means every neighbour is already in order.',
      guide: 'Use increasing order from the start.',
      worked: 'Use 1, 2, 3, 6.',
      insight: 'You found an early exit',
      explain:
        'This version of bubble sort sees three ordered pairs and quits. Selection sort still scans all six pairs through its shrinking minimum searches.',
    }),
    task({
      id: 'pair-cost',
      title: 'A limit on selection',
      prompt:
        'How many items can selection sort handle with at most 28 key comparisons? Find the largest length that fits.',
      activity: { kind: 'growth', mode: 'limit', budget: 28, metric: 'selection', start: 4 },
      action: 'Check largest size',
      hint: 'The first search for a minimum costs n − 1 comparisons, then n − 2, down to 1.',
      guide: 'Compare the totals at 8 and 9 items. The formula is n × (n − 1) / 2.',
      worked: 'Set the length to 8.',
      insight: 'You read a quadratic cost',
      explain:
        'Eight items take 7 + 6 + 5 + 4 + 3 + 2 + 1 = 28 comparisons. Adding just one item raises the total to 36.',
    }),
    task({
      id: 'switch',
      title: 'More readers arrive',
      prompt:
        'Eight unsorted records now serve five searches. The records never change. Pick the lower worst-case total and enter the number of comparisons saved.',
      activity: { kind: 'growth', mode: 'plan', n: 8, queries: 5 },
      action: 'Check decision',
      hint: 'The cost of preparing all eight records does not grow with the number of searches.',
      guide: 'Compare 5 × 8 against 17 + 5 × 4.',
      worked: 'Choose Sort once and enter 3.',
      insight: 'The better choice switched',
      explain:
        'Five scans cost 40 comparisons. A single sort plus five searches costs 37. With only two searches on the same data the scan plan would have won.',
    }),
    task({
      id: 'equal',
      title: 'Two match days',
      prompt:
        'Five unsorted results need four searches. Tomorrow brings five entirely new unsorted results and seven searches. Pick the cheapest plan each day. Either plan is fine in a tie. What is the total saving over scanning every time?',
      activity: { kind: 'growth', mode: 'batches', n: 5, queries: 4, after: 7 },
      action: 'Check decision',
      hint: 'A tie means the extra work of sorting just balances the savings from each search.',
      guide:
        'Each scan costs 5. Sorting costs 8 each day you use it, then each binary search costs 3. Compare 20 with 8 + 12, then 35 with 8 + 21.',
      worked: 'Choose Scan or Sort once for the first batch, then Sort once for the second. Enter 6.',
      insight: 'A tie leaves room for choice',
      explain:
        'Both plans cost 20 on the first day. Sorting tomorrow costs 29 instead of 35. All six comparisons saved come from that second batch. If a tie matters in practice, consider memory or how soon the first result is needed.',
    }),
  ],
  takeaway:
    'You can build a difficult input, compare growth rates and account for preparation before choosing a strategy.',
  bridge: 'What if even reaching the middle of a row takes work? Where do the values actually live?',
  deeper:
    'For large inputs, O gives an asymptotic upper bound, Ω a lower bound and Θ a matching growth rate in both directions, ignoring constant factors. Worst-case binary search is Θ(log n), a scan Θ(n), merge sort Θ(n log n) and selection sort Θ(n²) in key comparisons. Here a single key comparison tells whether one value is smaller, equal or larger. The charts count work in a model, not elapsed time.',
}
