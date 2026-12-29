import type { Lesson } from '../../engine/types'
import { task } from '../task'

export const search: Lesson = {
  id: 'search',
  version: 1,
  minutes: 7,
  afterFeedback: {
    id: 'duplicate',
    reason: 'Finding a match is one question. How can you prove you found the first one?',
  },
  steps: [
    task({
      id: 'scan',
      role: 'explore',
      title: 'Track down parcel 9',
      prompt:
        'These lockers have no order. Start at locker 0 and open them from left to right until you find parcel 9. Each look is one probe. Report what you can prove.',
      activity: {
        kind: 'search',
        values: [7, 3, 14, 2, 9, 5],
        order: 'mixed',
        method: 'scan',
        target: 9,
        budget: 6,
      },
      action: 'Check search',
      hint: 'The number below a locker identifies its position. Its contents stay hidden until you open it.',
      guide: 'Probe 0, then 1, then 2, continuing one at a time. Stop when the inside number equals 9.',
      worked: 'Open lockers 0 through 4 in order, then choose Found.',
      insight: 'You followed a linear search',
      explain:
        'The fifth probe finds 9. In an unordered row, a miss only rules out one locker. A scan may need to visit every locker to prove a parcel is missing.',
    }),
    task({
      id: 'middle',
      role: 'guide',
      title: 'Eliminate half at once',
      prompt:
        'Now the numbers go from small to large. Find 24 with binary search. Open the middle of the remaining range each time. With two middles, use the left one.',
      activity: {
        kind: 'search',
        values: [2, 6, 9, 14, 19, 24, 26],
        order: 'sorted',
        method: 'middle',
        target: 24,
        budget: 3,
      },
      action: 'Check search',
      hint: 'Seven positions run from 0 through 6. Which has three neighbours on each side?',
      guide:
        'Locker 3 holds 14. Because 24 is larger, only 4 through 6 can still contain it. Try their middle.',
      worked: 'Open 3 and 5, then choose Found.',
      insight: 'Two probes reached the parcel',
      explain:
        'A scan from the left would use six probes. The first middle comparison rules out four lockers because the row is ordered. Halving the remaining interval is binary search.',
    }),
    task({
      id: 'mixed',
      role: 'guide',
      title: 'One miss proves less',
      prompt:
        'Look for 12 in a shuffled row. Try the middle first. Can that comparison tell you which side to ignore? Gather enough evidence before making a claim.',
      activity: {
        kind: 'search',
        values: [3, 9, 16, 7, 5],
        order: 'mixed',
        method: 'free',
        target: 12,
        budget: 5,
      },
      action: 'Check evidence',
      hint: 'Imagine one unopened locker contained 12. Would anything you have seen contradict that?',
      guide:
        'The middle holds 16, but either side could still hold 12. Inspect every remaining locker before reporting a miss.',
      worked: 'Open all five lockers in any order, then choose Absent.',
      insight: 'You proved a negative',
      explain:
        'All five values differ from 12. Without an ordering promise, a smaller number can be on either side of 16. Binary search here could silently miss a real parcel.',
    }),
    task({
      id: 'gap',
      role: 'challenge',
      title: 'A missing train?',
      prompt:
        'Seven departures are in ascending order. Find departure 12 or prove it is missing in at most three probes. You choose the positions. Use the open numbers as evidence.',
      activity: {
        kind: 'search',
        values: [2, 5, 8, 11, 13, 17, 23],
        order: 'sorted',
        method: 'free',
        target: 12,
        budget: 3,
      },
      action: 'Check evidence',
      hint: 'Try to leave as few positions as possible whichever way a comparison goes.',
      guide:
        'Probe 3. Its value 11 rules out the entire left side. Probe 5 next, then check the remaining gap.',
      worked: 'One route is 3, 5, 4, then Absent.',
      insight: 'Your comparisons closed the gap',
      explain:
        'Adjacent positions 3 and 4 hold 11 and 13. With the row ordered, there is no slot left for 12. Any route establishing that within the budget works.',
    }),
  ],
  reviews: [
    task({
      id: 'first',
      title: 'Before sunrise',
      prompt:
        'Look for 2 with binary search. This row is sorted. Choose the lower middle whenever two positions are in the middle.',
      activity: {
        kind: 'search',
        values: [2, 5, 7, 11, 15, 18, 26, 38],
        order: 'sorted',
        method: 'middle',
        target: 2,
        budget: 4,
      },
      action: 'Check route',
      hint: 'For positions 0 to 7, the lower middle is 3.',
      guide: 'After 3, the smaller side is 0 through 2. Its middle is 1. Check which side survives.',
      worked: 'Open 3, 1, 0, then choose Found.',
      insight: 'You checked the left endpoint',
      explain:
        'A one-element range is still worth checking. Stopping when the two bounds meet would miss the first locker.',
    }),
    task({
      id: 'duplicate',
      version: 2,
      title: 'The first matching locker',
      prompt:
        'The labels are sorted and can repeat. Find the first 8 or prove it is absent in three probes or fewer. Choose Found only when you can rule out an earlier 8.',
      activity: {
        kind: 'search',
        values: [1, 4, 8, 8, 9, 10],
        order: 'sorted',
        method: 'free',
        target: 8,
        budget: 3,
        occurrence: 'first',
      },
      action: 'Check evidence',
      hint: 'A match gives you a candidate. Which side might have an earlier one?',
      guide:
        'Look at locker 2. If its left neighbour is smaller than 8, every locker before that neighbour must be smaller too.',
      worked:
        'Open 2, then 1, then choose Found. If you opened 3 first, you still have room for both probes.',
      insight: 'You located the first match',
      explain:
        'Locker 2 holds 8. Locker 1 holds 4, so every earlier label is at most 4. Stopping at the 8 in locker 3 would tell us that an 8 exists, but would miss the first one.',
    }),
    task({
      id: 'unsorted',
      version: 2,
      title: 'A shuffled tool rack',
      prompt:
        'The tools have been put back in no particular order. Find tool 31 or prove that the rack needs a replacement.',
      activity: {
        kind: 'search',
        values: [38, 6, 1, 12, 8, 5],
        order: 'mixed',
        method: 'free',
        target: 31,
        budget: 6,
      },
      action: 'Check evidence',
      hint: 'Unsorted rows do not support a safe half-discard.',
      guide:
        'A label larger than 31 says nothing about its neighbours on this rack. Which unopened locker could still hold 31?',
      worked:
        'Open 0, 1, 2, 3, 4 and 5. None is 31, so choose Absent. Any order that checks them all works.',
      insight: 'The order promise matters',
      explain:
        'All six labels are different from 31. In a mixed rack, even the last unchecked locker could hold the missing tool. The only way to prove absence here was to check them all.',
    }),
    task({
      id: 'end',
      title: 'One past the schedule',
      prompt:
        'Look for 40 in the sorted timetable. Can you prove your conclusion in at most three probes?',
      activity: {
        kind: 'search',
        values: [7, 12, 19, 23, 28, 31, 36],
        order: 'sorted',
        method: 'free',
        target: 40,
        budget: 3,
      },
      action: 'Check evidence',
      hint: 'A comparison with the largest departure can rule out the entire row.',
      guide: 'Try the middle, then the middle of the right portion. Check the last surviving position.',
      worked: 'Probe 3, 5 and 6 and choose Absent. Probing 6 alone works too.',
      insight: 'You closed the upper boundary',
      explain:
        'The final value is 36. Every earlier value is at most 36, so none can equal 40. A helpful guess can beat halving on one case.',
    }),
  ],
  takeaway: 'You can find a match or justify its absence, and tell when order makes halving safe.',
  bridge: 'A sorted row helps you search. How much work does putting it in order take?',
  deeper:
    'Binary search keeps the target, if present, in a shrinking interval. A comparison below the target moves the lower bound past the probe. A larger value moves the upper bound before it. The search ends with a hit or with the lower bound above the upper. Direct access to a middle cell makes each probe cheap.',
}
