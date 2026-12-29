import { task } from '../task'
import type { Lesson } from '../../engine/types'

export const queues: Lesson = {
  id: 'queues',
  version: 1,
  minutes: 7,
  afterFeedback: {
    id: 'nested',
    reason: 'Apply the idea of undoing an action to calls that finish inside other calls.',
  },
  steps: [
    task({
      id: 'pier',
      role: 'explore',
      title: 'Who boards first?',
      prompt:
        'Three travellers arrive in order. Add everyone before boarding anyone. Choose a queue or a stack and remove one at a time. Can they board in arrival order?',
      activity: {
        kind: 'line',
        arrivals: ['Mina', 'Jun', 'Sol'],
        goal: ['Mina', 'Jun', 'Sol'],
        load: 3,
        space: 3,
        sample: 'queue + + + - - -',
      },
      action: 'Check boarding',
      hint: 'A queue removes from the front. A stack removes the item most recently added. Switch the rule to compare the same operations.',
      guide: 'Try a queue. Add Mina, Jun and Sol. Remove once and check whether Mina leaves first.',
      worked: 'Choose Queue, add all three, then remove three times.',
      insight: 'First in, first out',
      explain:
        'A queue serves the earliest waiting arrival first. FIFO is short for first in, first out. Switching to a stack replays the same actions in a different order of service.',
    }),
    task({
      id: 'paint',
      role: 'guide',
      title: 'Peel back the layers',
      prompt:
        'Paint Sky, Hill and Boat over each other. Add all three layers first. Remove them in reverse order, starting with the most recent layer.',
      activity: {
        kind: 'line',
        arrivals: ['Sky', 'Hill', 'Boat'],
        goal: ['Boat', 'Hill', 'Sky'],
        load: 3,
        space: 3,
        sample: 'stack + + + - - -',
      },
      action: 'Check layers',
      hint: 'The most recent layer sits on top.',
      guide: 'Choose Stack. Add all three layers, then watch Boat leave before Hill.',
      worked: 'Use Stack, add three times and remove three times.',
      insight: 'Last in, first out',
      explain:
        'A stack adds and removes at the same end. The operations are called push and pop. LIFO means last in, first out. The most recent change is easy to undo.',
    }),
    task({
      id: 'capacity',
      role: 'guide',
      title: 'Only two benches',
      prompt:
        'Four parcels arrive, but only two can wait at once. Load the first pair together. Keep the arrival order as you move all four through.',
      activity: {
        kind: 'line',
        arrivals: ['Tea', 'Ink', 'Map', 'Pen'],
        goal: ['Tea', 'Ink', 'Map', 'Pen'],
        load: 2,
        space: 2,
        sample: 'queue + + - + - + - -',
      },
      action: 'Check delivery',
      hint: 'A full line needs a departure before another arrival.',
      guide: 'Use a queue. Add Tea and Ink, then remove Tea. The free space can now take Map.',
      worked: 'Queue works with add, add, remove, add, remove, add, remove, remove.',
      insight: 'You respected the capacity',
      explain:
        'First-in order is preserved whether you empty the queue in batches or refill one space at a time. Capacity limits what can wait at once.',
    }),
    task({
      id: 'history',
      role: 'challenge',
      title: 'Build an undo history',
      prompt:
        'Edits arrive as Sun, Kite, Cloud. Apply the first two before undoing anything. Undo Kite, apply Cloud, then undo Cloud and finally Sun. Build this history with one structure.',
      activity: {
        kind: 'line',
        arrivals: ['Sun', 'Kite', 'Cloud'],
        goal: ['Kite', 'Cloud', 'Sun'],
        load: 2,
        space: 3,
        sample: 'stack + + - + - -',
      },
      action: 'Check history',
      hint: 'Kite must be reachable while Sun is still waiting. Look at the end where removals occur.',
      guide: 'Push two edits onto a stack. Pop before adding Cloud. The next pop should undo Cloud.',
      worked: 'Choose Stack and use add, add, remove, add, remove, remove.',
      insight: 'Your history supports undo',
      explain:
        'The most recent unfinished edit is always on top. Interleaving actions makes the departure order different from a simple reversal of all three arrivals.',
    }),
  ],
  reviews: [
    task({
      id: 'printer',
      version: 2,
      title: 'A pause at the printer',
      prompt:
        'Print four jobs in order. The buffer holds three. Load at least two before the first print. Then the printer pauses until you add every remaining job. Can you finish without running out of space?',
      activity: {
        kind: 'line',
        arrivals: ['Blue', 'Gold', 'Pink', 'Mint'],
        goal: ['Blue', 'Gold', 'Pink', 'Mint'],
        load: 2,
        space: 3,
        pauseAfter: 1,
        sample: 'queue + + + - + - - -',
      },
      action: 'Check jobs',
      hint: 'Which job should leave first? Count how many will need a place while the printer pauses.',
      guide: 'A queue can print Blue first. If only Gold is left waiting, which two jobs fit beside it?',
      worked: 'Queue, add three, remove one, add one, remove the remaining three.',
      insight: 'Three jobs fit during the pause',
      explain:
        'You can load two or three before printing Blue. Either way, Gold, Pink and Mint must fit together after it leaves. With two places the printer would stay paused. FIFO keeps the print order the same for both schedules.',
    }),
    task({
      id: 'nested',
      title: 'Calls within calls',
      prompt:
        'Start Main, then Read. Finish Read before starting Draw, then start Dot inside Draw. Finish Dot, Draw and Main. Add means call and remove means return.',
      activity: {
        kind: 'line',
        arrivals: ['Main', 'Read', 'Draw', 'Dot'],
        goal: ['Read', 'Dot', 'Draw', 'Main'],
        load: 2,
        space: 3,
        sample: 'stack + + - + + - - -',
      },
      action: 'Check returns',
      hint: 'The last active call must finish first.',
      guide: 'Leave Main on a stack. After Read returns, add Draw and Dot before the next return.',
      worked: 'Use Stack, add twice, remove once, add twice and remove three times.',
      insight: 'You rebuilt a call stack',
      explain:
        'Main waits at the bottom. Each nested call returns to the unfinished call below it. At most three calls are active at the same time.',
    }),
    task({
      id: 'pairs',
      title: 'Flip each pair only',
      prompt:
        'Reverse each pair of arrivals before moving on. Hold at most two cards. Both of the first cards must enter before the first departure.',
      activity: {
        kind: 'line',
        arrivals: ['A', 'B', 'C', 'D'],
        goal: ['B', 'A', 'D', 'C'],
        load: 2,
        space: 2,
        sample: 'stack + + - - + + - -',
      },
      action: 'Check pairs',
      hint: 'Reversing one pair at a time calls for removing the newer card first.',
      guide: 'Fill a stack with A and B. Pop both before filling it again with C and D.',
      worked: 'Stack, add twice, remove twice, then repeat that group.',
      insight: 'A stack can reverse small groups',
      explain:
        'The stack is empty between pairs. This is why the second pair does not jump ahead of the first.',
    }),
    task({
      id: 'hold',
      title: 'Keep the base',
      prompt:
        'Bring in Rock and Leaf together. Keep Rock until the end. Remove Leaf, Rain and Sun in that order, with room for only two at a time.',
      activity: {
        kind: 'line',
        arrivals: ['Rock', 'Leaf', 'Rain', 'Sun'],
        goal: ['Leaf', 'Rain', 'Sun', 'Rock'],
        load: 2,
        space: 2,
        sample: 'stack + + - + - + - -',
      },
      action: 'Check the sequence',
      hint: 'One slot must keep Rock even as newer items come and go.',
      guide: 'Put Rock at the bottom of a stack. Pop each new arrival before adding the next.',
      worked: 'Use Stack, add twice, remove, add, remove, add, remove, remove.',
      insight: 'One entry waited through three changes',
      explain:
        'A stack fits this order, but its oldest item can wait indefinitely if more items keep arriving. A queue avoids that particular problem.',
    }),
  ],
  takeaway:
    'You can choose FIFO or LIFO, operate a bounded collection and predict removals when arrivals and departures alternate.',
  bridge:
    'Both structures focus on an end. How could you use comparisons to find a particular item in the middle?',
  deeper:
    'Stack and queue describe behaviour. You can implement either with different storage. A queue can use a circular array with two indices or a linked list with front and back pointers. A stack can use an array with a top index. Which operations are cheap depends on the representation.',
}
