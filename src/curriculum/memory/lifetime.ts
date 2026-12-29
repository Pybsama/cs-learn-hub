import { programTask as build } from '../programTask'
import type { Lesson } from '../../engine/types'
export const lifetime: Lesson = {
  id: 'lifetime',
  version: 1,
  minutes: 9,
  afterFeedback: {
    id: 'edit',
    reason: 'This time two names should see one edit. How many blocks do you need?',
  },
  steps: [
    build({
      id: 'allocate',
      role: 'explore',
      title: 'Borrow enough space',
      prompt:
        'Print HI, then release its storage. malloc reserves a number of bytes. put writes a label and its stop byte. Try both sizes. Undo to change a step. Use free after the last read.',
      activity: {
        kind: 'memory',
        mode: 'heap',
        expect: ['HI'],
        commands: ['p = malloc(2)', 'p = malloc(3)', 'put(p, "HI")', 'print(p)', 'free(p)'],
        sample: ['p = malloc(3)', 'put(p, "HI")', 'print(p)', 'free(p)'],
        limit: 5,
      },
      hint: 'Two letters and one stop byte need three slots. Allocating space alone does not fill it.',
      guide:
        'Start with p = malloc(3). Use put to initialise the bytes, read through p, then return the storage with free.',
      insight: 'The whole label fits',
      explain:
        'The third byte stores the null terminator. Releasing after the final read lets the allocator reuse the block. The panel uses simplified string commands and assumes allocation succeeds.',
    }),
    build({
      id: 'dangling',
      role: 'guide',
      title: 'Two names, one lifetime',
      prompt:
        'p and q refer to the same live block. The starter frees it too early. Inspect the stopped read. Undo back to the two live arrows, print OK through q, then release the shared block once.',
      activity: {
        kind: 'memory',
        mode: 'heap',
        expect: ['OK'],
        commands: ['p = malloc(3)', 'put(p, "OK")', 'q = p', 'print(q)', 'free(p)', 'free(q)'],
        starter: ['p = malloc(3)', 'put(p, "OK")', 'q = p', 'free(p)', 'print(q)'],
        sample: ['p = malloc(3)', 'put(p, "OK")', 'q = p', 'print(q)', 'free(p)'],
        limit: 6,
      },
      hint: 'free ends a block’s lifetime for every alias. An alias cannot keep the old bytes live.',
      guide:
        'Undo the print and the free. Print through q while the block is live, then free through either pointer.',
      insight: 'One release ends both routes',
      explain:
        'q = p duplicated an address. Either pointer can be used for the one valid release. A later read through the other pointer would have undefined behaviour in C.',
    }),
    build({
      id: 'clone',
      role: 'guide',
      title: 'Keep two live copies',
      prompt:
        'Keep GO in separate blocks for p and q. copy(q, p) copies a label from p into q’s storage. Print through q and release both blocks. Start with the prepared p.',
      activity: {
        kind: 'memory',
        mode: 'heap',
        expect: ['GO'],
        together: ['GO', 'GO'],
        commands: [
          'p = malloc(3)',
          'put(p, "GO")',
          'q = p',
          'q = malloc(3)',
          'copy(q, p)',
          'print(q)',
          'free(p)',
          'free(q)',
        ],
        starter: ['p = malloc(3)', 'put(p, "GO")'],
        sample: [
          'p = malloc(3)',
          'put(p, "GO")',
          'q = malloc(3)',
          'copy(q, p)',
          'print(q)',
          'free(p)',
          'free(q)',
        ],
        limit: 8,
      },
      hint: 'An alias would still show a single block. Reserve q’s own three bytes before copying.',
      guide:
        'Use q = malloc(3) then copy(q, p). Check the two blocks, print q, then free each allocation exactly once.',
      insight: 'The labels have separate lifetimes',
      explain:
        'Copying bytes into new storage preserves the original label. Freeing either copy leaves the other intact. Each allocation needs its own release.',
    }),
    build({
      id: 'signs',
      role: 'challenge',
      title: 'A second sign for the fair',
      prompt:
        'Keep CAT in p and a separate BAT in q at the same time. q[0] changes its first byte. Print BAT followed by CAT, then release both blocks. Build your own sequence.',
      activity: {
        kind: 'memory',
        mode: 'heap',
        expect: ['BAT', 'CAT'],
        together: ['CAT', 'BAT'],
        commands: [
          'p = malloc(4)',
          'put(p, "CAT")',
          'q = p',
          'q = malloc(3)',
          'q = malloc(4)',
          'copy(q, p)',
          "q[0] = 'B'",
          'print(p)',
          'print(q)',
          'free(p)',
          'free(q)',
        ],
        sample: [
          'p = malloc(4)',
          'put(p, "CAT")',
          'q = malloc(4)',
          'copy(q, p)',
          "q[0] = 'B'",
          'print(q)',
          'print(p)',
          'free(p)',
          'free(q)',
        ],
        limit: 10,
      },
      hint: 'The labels share most letters but cannot share a single storage block. Include space for each terminator.',
      guide:
        'Reserve four bytes for each pointer. Write CAT to p and copy it into q. Change only q, print q before p, and free each block.',
      insight: 'The original survived your edit',
      explain:
        'Two live blocks let you change one sign without changing the other. Printing in the requested order checks the result. The final releases leave no allocated block behind.',
    }),
  ],
  reviews: [
    build({
      id: 'initialise',
      title: 'Fresh space has no label',
      prompt:
        'The starter tries to print before writing. Repair it to show SUN once and release the block.',
      activity: {
        kind: 'memory',
        mode: 'heap',
        expect: ['SUN'],
        commands: ['p = malloc(4)', 'put(p, "SUN")', 'print(p)', 'free(p)'],
        starter: ['p = malloc(4)', 'print(p)'],
        sample: ['p = malloc(4)', 'put(p, "SUN")', 'print(p)', 'free(p)'],
        limit: 4,
      },
      hint: 'malloc alone does not promise a string or even a zero byte.',
      guide: 'Undo the failed print. Write SUN first, then print and free.',
      insight: 'The read has a defined input',
      explain:
        'Reading uninitialised storage as a C string is unsafe. A complete write first supplies the letters and a valid end.',
    }),
    build({
      id: 'twice',
      title: 'One release too many',
      prompt:
        'Show IN twice through the two aliases. The starter attempts two releases. Remove the first invalid instruction and leave no live block.',
      activity: {
        kind: 'memory',
        mode: 'heap',
        expect: ['IN', 'IN'],
        commands: [
          'p = malloc(3)',
          'put(p, "IN")',
          'q = p',
          'print(p)',
          'print(q)',
          'free(p)',
          'free(q)',
        ],
        starter: [
          'p = malloc(3)',
          'put(p, "IN")',
          'q = p',
          'print(p)',
          'print(q)',
          'free(q)',
          'free(p)',
        ],
        sample: ['p = malloc(3)', 'put(p, "IN")', 'q = p', 'print(p)', 'print(q)', 'free(q)'],
        limit: 7,
      },
      hint: 'Count allocations rather than variable names.',
      guide: 'free(q) already released the only allocation. Undo the last instruction.',
      insight: 'Each block was released once',
      explain:
        'Two valid reads can happen before the release. A second free through an old alias has undefined behaviour.',
    }),
    build({
      id: 'leak',
      title: 'Do not lose the address',
      prompt:
        'Print A and then SEA. Keep the first successful read. Release storage for A before assigning fresh space to p. Release the second block too.',
      activity: {
        kind: 'memory',
        mode: 'heap',
        expect: ['A', 'SEA'],
        commands: [
          'p = malloc(2)',
          'p = malloc(4)',
          'put(p, "A")',
          'put(p, "SEA")',
          'print(p)',
          'free(p)',
        ],
        starter: ['p = malloc(2)', 'put(p, "A")', 'print(p)', 'p = malloc(4)'],
        sample: [
          'p = malloc(2)',
          'put(p, "A")',
          'print(p)',
          'free(p)',
          'p = malloc(4)',
          'put(p, "SEA")',
          'print(p)',
          'free(p)',
        ],
        limit: 8,
      },
      hint: 'Assigning a new address over the only reference to the old block would leak it.',
      guide:
        'Undo the allocation that would lose the first address. Free p, then allocate four bytes for SEA.',
      insight: 'No allocation became unreachable',
      explain:
        'Losing the last reference to a live allocation makes it impossible to release that storage through the program’s remaining pointers. This model blocks that step.',
    }),
    build({
      id: 'edit',
      title: 'One shared edit',
      prompt:
        'Use just one block. Make the edit through q, print SO through p, and release the block. Start with GO in p.',
      activity: {
        kind: 'memory',
        mode: 'heap',
        expect: ['SO'],
        commands: [
          'p = malloc(3)',
          'put(p, "GO")',
          'q = p',
          "q[0] = 'S'",
          'print(p)',
          'free(p)',
          'free(q)',
        ],
        starter: ['p = malloc(3)', 'put(p, "GO")'],
        sample: ['p = malloc(3)', 'put(p, "GO")', 'q = p', "q[0] = 'S'", 'print(p)', 'free(q)'],
        limit: 6,
      },
      hint: 'To see a change through both pointers, make them share an address.',
      guide:
        'Copy the address from p into q. Change the first byte through q, then print through p before freeing.',
      insight: 'The change is visible through either pointer',
      explain:
        'Aliasing is intentional here. The two names refer to the same bytes, so the write reaches the label p reads.',
    }),
  ],
  takeaway:
    'You can size and initialise a small string buffer, choose between aliasing and copying, and release live storage once.',
  bridge: 'When those bytes leave memory and go into a file, how will another program interpret them?',
  deeper:
    'This two-allocation model assumes successful malloc calls and labels blocks by allocation order. Real C programs check for NULL before using returned storage. malloc does not initialise a block. free(NULL) is harmless. A non-null pointer passed to free must be the original address of a live allocation from a compatible allocator. put, copy and print are teaching operations, not C library signatures.',
}
