import type { Lesson } from '../../engine/types'
import { task } from '../task'
export const hash: Lesson = {
  id: 'hash',
  version: 1,
  minutes: 7,
  afterFeedback: {
    id: 'stride',
    reason: 'Can changing the number of buckets make a once-easy lookup harder?',
  },
  steps: [
    task({
      id: 'shelf',
      role: 'explore',
      title: 'A shelf for every parcel',
      prompt:
        'Place each parcel by the remainder when its key is divided by 3. For example, 7 = 2 × 3 + 1, so 7 goes in bucket 1. Tap a bucket for each arrival. Watch what happens when two keys share one.',
      activity: { kind: 'buckets', mode: 'place', slots: 3, keys: [7, 6, 4, 2] },
      action: 'Check shelves',
      hint: 'The possible remainders are 0, 1 and 2. A bucket can hold more than one item.',
      guide:
        '7 leaves 1, and 6 divides exactly. For 4, remove one group of 3. Do you recognise that bucket?',
      worked: 'Use buckets 1, 0, 1, 2.',
      insight: 'Two keys shared a bucket',
      explain:
        'A hash table uses a rule to choose an array slot. Here 7 and 4 both map to 1. That is a collision. Keeping a list at the slot lets us store both keys. This technique is called chaining.',
    }),
    task({
      id: 'compare',
      role: 'guide',
      title: 'One shelf, two keys',
      prompt:
        'Find key 4 using the same table. First open its bucket. Compare the current key with 4. Follow Next link on a miss. Report Found only when the full key matches.',
      activity: { kind: 'buckets', mode: 'lookup', slots: 3, keys: [7, 6, 4, 2], target: 4 },
      action: 'Check lookup',
      hint: 'The bucket number narrows the search. The full key identifies the parcel.',
      guide:
        '4 divided by 3 leaves 1. The first key in bucket 1 is 7. Follow the next link before deciding.',
      worked: 'Open bucket 1, follow one link and report Found.',
      insight: 'You looked beyond the collision',
      explain:
        'The bucket stored 7 before 4. It took two key comparisons to find the requested one. An index can suggest the right list without uniquely identifying an item.',
    }),
    task({
      id: 'absence',
      role: 'guide',
      title: 'Follow the last link',
      prompt:
        'Look for 9 using four buckets. Continue through the correct chain until the key matches or an empty link proves it is absent.',
      activity: { kind: 'buckets', mode: 'lookup', slots: 4, keys: [1, 5, 7, 8], target: 9 },
      action: 'Check evidence',
      hint: 'Use 9 % 4 to choose the only relevant bucket.',
      guide: 'Open bucket 1. Compare 1 and 5, then follow the final link to end.',
      worked: 'Open 1, take Next link twice and report Absent.',
      insight: 'A chain can prove absence',
      explain:
        'No other bucket can contain 9 under this rule. A missing key needs a check through the whole relevant chain, even if the rest of the table is mostly empty.',
    }),
    task({
      id: 'pickup',
      version: 2,
      role: 'challenge',
      title: 'Recover the right ticket',
      prompt:
        'The ticket desk can afford three to five buckets. Use the fewest that keep every chain at two keys or fewer. Then find ticket 14. Each new table starts with the same tickets in the same order.',
      activity: {
        kind: 'buckets',
        mode: 'resize',
        slots: 3,
        limit: 2,
        keys: [2, 8, 9, 14, 7],
        target: 14,
      },
      action: 'Check ticket',
      hint: 'A short route to ticket 14 alone is not enough. Look for the longest chain at each size.',
      guide:
        'Three buckets put 2, 8 and 14 together. Try four. Which bucket should 14 enter now? Compare every key along its chain.',
      worked: 'Choose 4 buckets. Open bucket 2, follow one link and choose Found.',
      insight: 'A shorter chain within budget',
      explain:
        'With four buckets, 8 moves to bucket 0. Only 2 and 14 stay in bucket 2. The other chains also fit. A fifth bucket takes more space without being needed for this limit.',
    }),
  ],
  reviews: [
    task({
      id: 'resize',
      title: 'A fourth shelf',
      prompt:
        'Rebuild the table for 2, 8, 9 and 14 using four buckets. Recalculate each position from the original key.',
      activity: { kind: 'buckets', mode: 'place', slots: 4, keys: [2, 8, 9, 14] },
      action: 'Check new table',
      hint: 'Changing the bucket count changes the divisor. Old bucket numbers are not enough.',
      guide: '2 still leaves 2. 8 now divides evenly by 4, while 9 leaves 1.',
      worked: 'Choose 2, 0, 1, 2.',
      insight: 'You rebuilt the index',
      explain:
        '8 moves from bucket 2 to bucket 0. The table needs a new placement pass because later lookups use the new divisor too.',
    }),
    task({
      id: 'empty',
      title: 'No queue here',
      prompt:
        'Search for key 10 in three buckets. Check whether any key comparison is needed after opening its bucket.',
      activity: { kind: 'buckets', mode: 'lookup', slots: 3, keys: [9, 6, 11, 2], target: 10 },
      action: 'Check result',
      hint: '10 = 3 × 3 + 1.',
      guide: 'Bucket 1 has no first node. There is no reason to follow any other list.',
      worked: 'Open 1 and choose Absent.',
      insight: 'An empty bucket settles the lookup',
      explain:
        'The calculation cost one bucket lookup, then zero stored-key comparisons. Only bucket 1 could contain 10.',
    }),
    task({
      id: 'cluster',
      title: 'A crowded corner',
      prompt: 'Store the incoming labels using key % 4. Check how much of this table gets used.',
      activity: { kind: 'buckets', mode: 'place', slots: 4, keys: [3, 7, 11, 15, 19] },
      action: 'Check placement',
      hint: 'Successive keys differ by exactly the bucket count.',
      guide: '3 and 7 both leave 3. Adding another 4 does not change the remainder.',
      worked: 'Choose bucket 3 five times.',
      insight: 'One chain received the whole input',
      explain:
        'The other buckets stay empty. With this combination of inputs and rule, looking for the last key requires a linear scan of the chain.',
    }),
    task({
      id: 'zero',
      title: 'The zero ticket',
      prompt:
        'Find ticket 0. There are five buckets. Zero is an ordinary key. Only an empty link ends a chain.',
      activity: { kind: 'buckets', mode: 'lookup', slots: 5, keys: [5, 1, 0, 4], target: 0 },
      action: 'Check ticket',
      hint: 'Zero divided by five has a remainder of zero.',
      guide: 'Open 0, compare 5 and move to the next key. A stored 0 is a valid ticket.',
      worked: 'Open 0, take one link, then choose Found.',
      insight: 'An empty link differs from a zero key',
      explain:
        'Both 5 and 0 map to bucket 0. A stored numeric value of zero is distinct from the lack of a node.',
    }),
    task({
      id: 'stride',
      title: 'Can a bigger table make things worse?',
      prompt:
        'Each badge lookup must compare at most one stored key. Try three, four and five buckets. Choose the smallest size that works for every badge, then prove whether badge 21 is present.',
      activity: {
        kind: 'buckets',
        mode: 'resize',
        slots: 3,
        limit: 1,
        keys: [1, 6, 11, 16],
        target: 21,
      },
      action: 'Check badge',
      hint: 'Consecutive badge numbers here differ by five. What happens to the remainder when you divide each one by five?',
      guide:
        'Four buckets leave one badge in each. Find the remainder of 21 divided by 4, then follow the link until you have evidence.',
      worked: 'Use 4 buckets. Open bucket 1, follow the link after 1 and report Absent.',
      insight: 'A larger table can have longer chains',
      explain:
        'With five buckets, 1, 6, 11 and 16 all land together. With four they spread out. Key 21 would share bucket 1 with badge 1. Reaching the end of that chain proves it is absent.',
    }),
  ],
  takeaway:
    'You can place and retrieve keys through collisions and rebuild the table when the bucket count changes.',
  bridge:
    'What would it feel like to use a collection without writing all these links and loops yourself?',
  deeper:
    'This numeric indexing rule is chosen for easy arithmetic. With a suitable distribution and bounded average chain length, expected lookup work can stay close to constant. If every key lands in one chain, lookup can take linear time. More buckets take more space. Libraries often resize a table as it grows.',
}
