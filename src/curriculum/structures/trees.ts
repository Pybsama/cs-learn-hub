import { task } from '../task'
import type { Lesson } from '../../engine/types'

export const trees: Lesson = {
  id: 'trees',
  version: 1,
  minutes: 8,
  afterFeedback: {
    id: 'between',
    reason: 'Check a new key against every ancestor on its path. Where can it fit?',
  },
  steps: [
    task({
      id: 'find',
      role: 'explore',
      title: 'Follow the branches',
      prompt:
        'Look for 6. Begin at the top node, called the root. Every smaller key is in its left branch and every larger key is in its right branch. Compare at each stop. Report a match or a missing link.',
      activity: { kind: 'tree', mode: 'search', keys: [8, 4, 12, 2, 6, 10, 14], target: 6 },
      action: 'Check search',
      hint: 'Compare 6 with the root before deciding left or right.',
      guide:
        '6 is below 8, so take the left branch to 4. Now compare 6 with 4, starting a new decision.',
      worked: 'Go left, right, then report Found.',
      insight: 'You narrowed the tree at each branch',
      explain:
        '8 ruled out the entire right subtree. At 4 you turned right to find 6. Each comparison can exclude a whole branch if the tree respects the ordering rule.',
    }),
    task({
      id: 'empty',
      role: 'guide',
      title: 'Where should 11 go?',
      prompt:
        'Insert 11 without moving any existing key. Take the same route as a search. An empty link is where the new node belongs. The model attaches it when you arrive.',
      activity: { kind: 'tree', mode: 'insert', keys: [8, 4, 12, 14], target: 11 },
      action: 'Check placement',
      hint: 'Every node on the right of 8 must be greater than 8. That still leaves a choice at 12.',
      guide: 'First turn right at 8. At 12 the smaller child link is free.',
      worked: 'Choose right, then left.',
      insight: 'An unsuccessful search found the insertion point',
      explain:
        '11 is greater than 8 but less than 12. Attaching a new leaf there preserves both comparisons. You never need to move the other nodes.',
    }),
    task({
      id: 'shape',
      role: 'guide',
      title: 'Build a shallow tree',
      prompt:
        'Insert all five keys. The first becomes the root. Try increasing order, then reset and try a middle key first. Build a tree with at most three levels, counting the root as level one.',
      activity: { kind: 'tree', mode: 'build', keys: [1, 2, 3, 4, 5], levels: 3, sample: '3 2 4 1 5' },
      action: 'Check levels',
      hint: 'If every new key is larger than the previous ones, each lands farther to the right.',
      guide: 'Start with 3. Two smaller numbers can grow left and two larger numbers can grow right.',
      worked: 'One order is 3, 2, 4, 1, 5.',
      insight: 'The same keys can make different shapes',
      explain:
        'Your tree needs at most three key comparisons to find any stored item. Inserting 1 through 5 in order here would make a five-level chain.',
    }),
    task({
      id: 'ancestor',
      role: 'challenge',
      title: 'A tempting empty spot',
      prompt:
        'Insert 40. It looks small enough for the left of 70, but a key must fit every earlier comparison too. Keep the full search order valid.',
      activity: { kind: 'tree', mode: 'insert', keys: [50, 20, 70, 35], target: 40 },
      action: 'Check all bounds',
      hint: 'Before considering an empty spot, compare 40 with the root.',
      guide:
        'Turn left at 50. Look for a spot greater than 20 and greater than 35, while remaining below 50.',
      worked: 'Go left, right, right.',
      insight: 'All ancestor bounds hold',
      explain:
        'The right subtree of 50 can contain only larger keys. Under 35, the open right link gives an interval from 35 to 50, excluding both ends. That is where 40 belongs.',
    }),
  ],
  reviews: [
    task({
      id: 'missing',
      title: 'Prove a key is missing',
      prompt:
        'Find 9 or prove its absence. On a mismatch follow a branch, even if the branch looks empty, before reporting your conclusion.',
      activity: { kind: 'tree', mode: 'search', keys: [8, 3, 12, 10, 14], target: 9 },
      action: 'Check search',
      hint: 'A different key at the current node is not enough to conclude absence.',
      guide: 'Turn right at 8 and left at 12. Compare 9 with 10 and follow the smaller link.',
      worked: 'Go right, left, left, then choose Absent.',
      insight: 'The empty child closes the search',
      explain:
        'Only the left subtree of 10 could contain 9 within the bounds already established. Its link is empty, so no other branch can help.',
    }),
    task({
      id: 'early',
      title: 'A very short search',
      prompt: 'Look for key 12. Stop as soon as the item is found, even if a branch still exists.',
      activity: { kind: 'tree', mode: 'search', keys: [12, 5, 14, 8, 16], target: 12 },
      action: 'Check route',
      hint: 'Always compare the current node before moving.',
      guide: 'The root itself is 12. The target is 12 too.',
      worked: 'Choose Found immediately.',
      insight: 'One comparison was enough',
      explain:
        'A search can finish at the root. The height limits the hardest successful lookup, but many keys may take fewer comparisons.',
    }),
    task({
      id: 'between',
      title: 'A narrow gap',
      prompt:
        'Insert 14 while keeping every node in the right subtree of 10 greater than 10. Use only empty links for a new key.',
      activity: { kind: 'tree', mode: 'insert', keys: [10, 6, 20, 13, 22], target: 14 },
      action: 'Check insertion',
      hint: 'The target is between 10 and 20.',
      guide: 'Turn right at 10 and left at 20. Decide which side of 13 is still possible.',
      worked: 'Choose right, left, right.',
      insight: 'You found a legal interval',
      explain:
        '14 belongs to the right of 13 within the left subtree of 20. The earlier lower bound 10 is satisfied as well.',
    }),
    task({
      id: 'seven',
      title: 'Seven keys, three levels',
      prompt:
        'Build a tree that can find every stored key in at most three comparisons. Insert all seven keys in a useful order.',
      activity: {
        kind: 'tree',
        mode: 'build',
        keys: [8, 4, 14, 2, 6, 12, 10],
        levels: 3,
        sample: '8 4 12 2 6 10 14',
      },
      action: 'Check height',
      hint: 'Three levels leave room for one root, two children and four grandchildren.',
      guide: 'Choose 8 as the root. The two branches each need a middle key before their leaves.',
      worked: 'One order is 8, 4, 12, 2, 6, 10, 14.',
      insight: 'Each level is full',
      explain:
        'When all three levels are full, no search for a stored item uses more than three comparisons. Insertion order matters for a tree that never rebalances itself.',
    }),
  ],
  takeaway:
    'You can search and insert in an ordered tree, enforce bounds from every ancestor and see how height affects the cost.',
  bridge: 'Instead of following comparisons, could a key suggest a storage location directly?',
  deeper:
    'For distinct keys a binary search tree puts every smaller key in the left subtree and every larger key in the right. Searching takes time proportional to the number of levels visited. A well-balanced tree can keep that logarithmic, but ordinary insertions can make a chain with linear height. This model uses distinct keys and no automatic balancing.',
}
