import type { Lesson } from '../../engine/types'
import { task } from '../task'

export const lists: Lesson = {
  id: 'lists',
  version: 1,
  minutes: 7,
  afterFeedback: {
    id: 'two',
    reason: 'Try inserting two stops. Can you keep the original destination reachable throughout?',
  },
  steps: [
    task({
      id: 'mail',
      role: 'explore',
      title: 'Follow the mail route',
      prompt:
        'Each card is a node with a next link. Start at head and tap each node in route order. Follow the links until you reach end. Storage order can be misleading.',
      activity: {
        kind: 'chain',
        mode: 'trace',
        slots: 'CAB',
        start: 'ABC',
        goal: 'ABC',
        sample: 'A B C',
        limit: 3,
      },
      action: 'Check visits',
      hint: 'Head tells you where the list begins. The first storage slot may contain the last node.',
      guide: 'Head points to A. Find A wherever it sits, read its next link and visit that node next.',
      worked: 'Visit A, B, C.',
      insight: 'Links define the order',
      explain:
        'A links to B and B links to C. C ends the list. Following addresses lets a sequence span scattered locations, with no need to move a single card.',
    }),
    task({
      id: 'first',
      role: 'guide',
      title: 'Add a new first stop',
      prompt:
        'Put X before A in the list A → B. Choose which link to change and where it should point. A and B must stay reachable from head after every change.',
      activity: {
        kind: 'chain',
        mode: 'link',
        slots: 'BXA',
        start: 'AB',
        goal: 'XAB',
        sample: 'X:A head:X',
        limit: 3,
      },
      action: 'Check links',
      hint: 'If you move head to X immediately, X still points to end. What would keep the old list in reach?',
      guide: 'Make X.next point to the current first node, A. Then let head point to X.',
      worked: 'Set X.next → A, then head → X.',
      insight: 'The old route stays connected',
      explain:
        'Preparing the new node first preserves the old route. Changing head last adds a first node in a constant number of link writes.',
    }),
    task({
      id: 'last',
      role: 'guide',
      title: 'Extend the tail',
      prompt:
        'Add C to the end of B → A. Keep every existing stop reachable. You have one link change and C already points to end.',
      activity: {
        kind: 'chain',
        mode: 'link',
        slots: 'ABC',
        start: 'BA',
        goal: 'BAC',
        sample: 'A:C',
        limit: 1,
      },
      action: 'Check tail',
      hint: 'Find the last node by following head, not by reading the physical positions.',
      guide: 'B.next points to A. The next link of A currently says end. Redirect that link.',
      worked: 'Set A.next → C.',
      insight: 'You attached a new tail',
      explain:
        'Once you know the tail, appending costs one link change here. If you only have head, finding that tail can require walking the whole list.',
    }),
    task({
      id: 'insert',
      role: 'challenge',
      title: 'Between two stops',
      prompt:
        'Insert X between B and C in A → B → C. Keep all three original nodes reachable at every step and never create a cycle. You have two link changes.',
      activity: {
        kind: 'chain',
        mode: 'link',
        slots: 'CXAB',
        start: 'ABC',
        goal: 'ABXC',
        limit: 2,
        sample: 'X:C B:X',
      },
      action: 'Check insertion',
      hint: 'Think about the next link that will be overwritten. Which node does it currently preserve?',
      guide: 'Make X point to B’s old successor first. Then redirect B to X.',
      worked: 'Set X.next → C, then B.next → X.',
      insight: 'The whole tail survived insertion',
      explain:
        'X needs to lead onward before B switches to it. From head the new route is A, B, X, C. No other node moved.',
    }),
  ],
  reviews: [
    task({
      id: 'bypass',
      version: 2,
      title: 'Two closed stops',
      prompt:
        'A and E are closed. Skip both on the route C → A → B → E → D. Keep C, B and D reachable throughout. You can change two links. What stays in storage?',
      activity: {
        kind: 'chain',
        mode: 'link',
        slots: 'AEDCB',
        start: 'CABED',
        goal: 'CBD',
        limit: 2,
        sample: 'C:B B:D',
      },
      action: 'Check removal',
      hint: 'Find the arrow pointing into each closed stop. Where should that arrow lead instead?',
      guide: 'C leads into A, so give C the next stop after A. Then trace the route from head again.',
      worked: 'Set C.next → B and B.next → D. Either order works.',
      insight: 'Off the route, still in storage',
      explain:
        'A still points to B and E still points to D. Following head now skips both closed stops. Changing a link does not free the old node. A real program has to account for its lifetime and any other references to it.',
    }),
    task({
      id: 'loose',
      title: 'An unused card',
      prompt:
        'Visit only the nodes reachable from head, in order. One stored card is outside the route.',
      activity: {
        kind: 'chain',
        mode: 'trace',
        slots: 'BACD',
        start: 'DBA',
        goal: 'DBA',
        limit: 4,
        sample: 'D B A',
      },
      action: 'Check visits',
      hint: 'Storage can hold nodes that head cannot reach.',
      guide: 'Start with D, then B. Look at what A points to before adding the remaining card.',
      worked: 'Visit D, B, A.',
      insight: 'Presence and reachability differ',
      explain:
        'Nobody on the route points to C. Seeing a card in memory tells you nothing about whether a traversal starting at head will visit it.',
    }),
    task({
      id: 'head',
      title: 'Retire the first node',
      prompt: 'Remove C from the front of C → A → B. Keep A and B linked. Only one pointer can change.',
      activity: {
        kind: 'chain',
        mode: 'link',
        slots: 'ABC',
        start: 'CAB',
        goal: 'AB',
        sample: 'head:A',
        limit: 1,
      },
      action: 'Check head',
      hint: 'The first node has no predecessor inside the list.',
      guide: 'Head is the link that points to C. Make it skip directly to C’s successor.',
      worked: 'Set head → A.',
      insight: 'The entry point moved',
      explain:
        'Head now reaches A and B. Changing C.next alone could never keep C out of a traversal that starts there.',
    }),
    task({
      id: 'two',
      title: 'Two new stops',
      prompt:
        'Change A → D into A → B → C → D. Use three links. A and D must stay reachable throughout. You can prepare the unused nodes in either order.',
      activity: {
        kind: 'chain',
        mode: 'link',
        slots: 'CABD',
        start: 'AD',
        goal: 'ABCD',
        sample: 'B:C C:D A:B',
        limit: 3,
      },
      action: 'Check both stops',
      hint: 'You can connect the unused cards without affecting the existing route.',
      guide: 'Before changing A.next, make sure B leads to C and C leads to D.',
      worked: 'Set B.next → C, C.next → D, then A.next → B.',
      insight: 'A whole segment can be prepared first',
      explain:
        'The two internal writes can occur in either order. Redirecting A only after the segment reaches D preserves the original tail.',
    }),
  ],
  takeaway:
    'You can trace a list, insert or bypass a node, and keep the intended tail reachable while editing links.',
  bridge: 'Who should leave a line first, the earliest arrival or the most recent one?',
  deeper:
    'In a singly linked list each node has a next pointer. A null pointer marks the end. Reaching position k by walking from the head costs up to k links. Inserting after a known node can use a constant number of pointer changes. Here the continuity rule forbids temporarily detaching a needed tail. Other implementations can save a separate pointer to it.',
}
