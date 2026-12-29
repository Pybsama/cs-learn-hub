import { programTask as build } from '../programTask'
import type { Lesson } from '../../engine/types'
export const addresses: Lesson = {
  id: 'addresses',
  version: 1,
  minutes: 7,
  afterFeedback: {
    id: 'flip',
    reason: 'Which value survives when you copy a cell and then redirect a pointer?',
  },
  steps: [
    build({
      id: 'point',
      role: 'explore',
      title: 'Move the arrow',
      prompt:
        'The boxes x and y hold numbers. A pointer holds an address, drawn as an arrow. &y means “the address of y”. Make p point to y without changing either number. Undo to try another route.',
      activity: {
        kind: 'memory',
        mode: 'cells',
        start: { x: 3, y: 8, p: 'x', q: 'y' },
        goal: { p: 'y', x: 3, y: 8 },
        limit: 2,
        commands: ['p = &x', 'p = &y', 'p = q', '*p = 8'],
        sample: ['p = &y'],
      },
      hint: 'Watch the arrow labelled p. Assigning to p itself changes where it points.',
      guide:
        'The address of y can be obtained directly with &y. It is also the address q already holds.',
      insight: 'Two pointers can share an address',
      explain:
        'p = &y and p = q both give p the address of y here. The names p and q are aliases for reaching the same box. Neither assignment moves the stored 8.',
    }),
    build({
      id: 'write',
      role: 'guide',
      title: 'Write through a pointer',
      prompt:
        'Keep p pointing to x. Use it to replace the number inside x with 6. A star before a pointer follows its arrow. Leave y alone.',
      activity: {
        kind: 'memory',
        mode: 'cells',
        start: { x: 2, y: 4, p: 'x', q: 'y' },
        goal: { p: 'x', x: 6, y: 4 },
        commands: ['p = &y', '*p = 6', '*q = 6', '*p = *q'],
        sample: ['*p = 6'],
        limit: 2,
      },
      hint: 'p already points to the right place. Change the value at the end of the arrow.',
      guide: 'Use *p on the left to write into x and place 6 on the right.',
      insight: 'You dereferenced p',
      explain:
        '*p follows the pointer. On the left of an assignment it names the destination cell. After *p = 6, x contains 6 and p still holds its address.',
    }),
    build({
      id: 'snapshot',
      role: 'guide',
      title: 'Copy the reading',
      prompt:
        'Save x’s current number in y, then make x equal 4. Keep the two pointers where they started. The final pair should be x = 4 and y = 7.',
      activity: {
        kind: 'memory',
        mode: 'cells',
        start: { x: 7, y: 1, p: 'x', q: 'y' },
        goal: { x: 4, y: 7, p: 'x', q: 'y' },
        commands: ['q = p', '*q = *p', '*p = 4', '*p = *q'],
        sample: ['*q = *p', '*p = 4'],
        limit: 3,
      },
      hint: 'You want a snapshot of the number, so read through one pointer and write through the other.',
      guide: 'Before x changes, *p reads 7. Use *q as its destination. Now overwrite only x.',
      insight: 'A copied value survives',
      explain:
        '*q = *p copies a number into y. The later change to x leaves the saved 7 intact. q = p would copy the address instead.',
    }),
    build({
      id: 'alias',
      role: 'challenge',
      title: 'Untangle two controls',
      prompt:
        'Both controls currently point to x. A faulty program wrote 9 to the wrong cell. Undo the bad write, leave x at 5, and set y to 9. Finish with p pointing to x and q to y.',
      activity: {
        kind: 'memory',
        mode: 'cells',
        start: { x: 5, y: 1, p: 'x', q: 'x' },
        goal: { x: 5, y: 9, p: 'x', q: 'y' },
        starter: ['*q = 9'],
        commands: ['q = &y', 'p = &y', 'q = p', '*q = 9', '*p = 9'],
        sample: ['q = &y', '*q = 9'],
        limit: 3,
      },
      hint: 'Trace the arrow from q before writing. If two arrows end at x, either write reaches x.',
      guide: 'Undo until x is 5. Redirect q with the address of y. Only then follow q to write.',
      insight: 'Your write reached the intended cell',
      explain:
        'Changing the pointer first breaks the alias. The next write follows q to y. Setting q to a different address after the write would leave the original mistake in x.',
    }),
  ],
  reviews: [
    build({
      id: 'park',
      title: 'Park one pointer',
      prompt:
        'Make q remember where p starts. Then move p to y and write 3 there. End with x = 8, y = 3, p pointing to y and q to x.',
      activity: {
        kind: 'memory',
        mode: 'cells',
        start: { x: 8, y: 6, p: 'x', q: 'y' },
        goal: { x: 8, y: 3, p: 'y', q: 'x' },
        commands: ['q = p', 'p = &y', '*q = 3', '*p = 3'],
        sample: ['q = p', 'p = &y', '*p = 3'],
        limit: 3,
      },
      hint: 'Copy the address while p still points to x.',
      guide: 'Use q = p before moving p. After that, a write through p reaches y.',
      insight: 'One pointer moved independently',
      explain: 'q kept the address it received. Moving p to another cell did not move q as well.',
    }),
    build({
      id: 'same',
      title: 'Same number, same place?',
      prompt: 'Both cells hold 6. Make both arrows end at x. Leave the two stored numbers unchanged.',
      activity: {
        kind: 'memory',
        mode: 'cells',
        start: { x: 6, y: 6, p: 'y', q: 'x' },
        goal: { x: 6, y: 6, p: 'x', q: 'x' },
        commands: ['*p = *q', 'p = q', 'q = p', 'p = &x'],
        sample: ['p = q'],
        limit: 1,
      },
      hint: 'Two equal numbers can live at different addresses.',
      guide: 'Copy q’s address into p or assign the address of x directly.',
      insight: 'Equal contents can occupy different cells',
      explain:
        'Comparing the contents alone cannot tell you whether two pointers alias. Look at the address each holds.',
    }),
    build({
      id: 'both',
      title: 'A deliberate alias',
      prompt:
        'Connect both controls to y and set its value to 2. x should remain 4. Choose which control writes the value.',
      activity: {
        kind: 'memory',
        mode: 'cells',
        start: { x: 4, y: 9, p: 'x', q: 'y' },
        goal: { x: 4, y: 2, p: 'y', q: 'y' },
        commands: ['p = q', 'q = p', '*p = 2', '*q = 2'],
        sample: ['p = q', '*q = 2'],
        limit: 2,
      },
      hint: 'The address q holds is already right.',
      guide: 'Copy q into p. Now either dereference writes to the same place.',
      insight: 'An alias can be useful',
      explain:
        'When both arrows end at y, a write through either pointer is visible through the other. You could also write through q before copying the address.',
    }),
    build({
      id: 'flip',
      title: 'Reverse the arrows',
      prompt:
        'Pointers start on opposite cells. Copy the current value of y into x before changing y to 8. Keep both arrows where they are.',
      activity: {
        kind: 'memory',
        mode: 'cells',
        start: { x: 3, y: 5, p: 'y', q: 'x' },
        goal: { x: 5, y: 8, p: 'y', q: 'x' },
        commands: ['*p = *q', '*q = *p', '*p = 8', 'q = p'],
        sample: ['*q = *p', '*p = 8'],
        limit: 2,
      },
      hint: 'p leads to y in this diagram.',
      guide: 'Save *p into *q before changing *p.',
      insight: 'You traced the actual arrows',
      explain:
        'Pointer names do not fix destinations. This time *q names x. It receives 5 before y changes to 8.',
    }),
  ],
  takeaway:
    'You can distinguish moving a pointer, copying a value and changing shared storage through an alias.',
  bridge: 'If a block of memory is released, can a second pointer keep using it?',
  deeper:
    'The diagram uses symbolic addresses. In C an int * can point to an int object. & takes an address and * follows a pointer to the object. Before dereferencing, the pointer must refer to a live object of the right type. These commands model assignment statements with their final semicolons omitted.',
}
