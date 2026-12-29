import { c } from './lesson'
import type { Lesson } from '../../engine/types'
export const cValues: Lesson = {
  id: 'c-values',
  version: 1,
  minutes: 6,
  afterFeedback: {
    id: 'overwrite',
    reason: 'Follow a value through two print statements. Which one sees the edit?',
  },
  steps: [
    c({
      id: 'lamps',
      role: 'explore',
      title: 'Count the lanterns',
      prompt:
        'In C, int gives a whole number a name. Each = stores a value. Step through the lines. What will printf show for lanterns?',
      source: 'int lanterns = 2;\nlanterns = lanterns + 3;\nprintf("%d", lanterns);',
      output: '5',
      trap: ['2', 'That is the starting value. The second line changes lanterns before the print.'],
      hint: 'The right side of = is worked out first. The left side names what changes.',
      guide: 'Replace lanterns on the right with its old value, 2. What is 2 + 3?',
      insight: 'You read your first C update',
      explain:
        'Line 2 reads the old 2, adds 3 and stores 5 back into lanterns. In printf, %d marks where the integer goes. A semicolon ends the statement.',
    }),
    c({
      id: 'seats',
      role: 'guide',
      title: 'Make room for two',
      prompt:
        'Two passengers board. Fix the expression so seats falls by two for any starting count of at least two. The line already contains the assignment.',
      source: 'int seats = $seats;\nseats = ?;\nprintf("%d", seats);',
      edit: ['seats + 2', 'seats - 2'],
      cases: [
        [{ seats: 8 }, '6'],
        [{ seats: 3 }, '1'],
        [{ seats: 2 }, '0'],
        [{ seats: 17 }, '15'],
      ],
      trap: ['seats + 2', 'That adds seats instead of using them. Change the operator.'],
      hint: 'The number of seats left must be smaller. Use the current value in the expression.',
      guide: 'For 8 free seats you want 6. For 3 free seats you want 1. What operation works for both?',
      explain:
        'seats - 2 reads the current count and removes two. A fixed 6 would only work on the first boat.',
    }),
    c({
      id: 'weather',
      role: 'challenge',
      title: 'A weather snapshot',
      prompt:
        'A station saves a reading, then the temperature changes. Enter the two printed numbers in order, separated by a space.',
      source:
        'int temp = 4;\nint saved = temp;\ntemp = temp + 3;\nprintf("%d ", saved);\nprintf("%d", temp);',
      output: '4 7',
      trap: [
        '7 7',
        'The saved reading is a copy of the number at that moment. Which line, if any, changes saved later?',
      ],
      hint: 'Track temp and saved separately. Only a name on the left of = gets written to.',
      guide: 'When the second line runs, temp is still 4. Mark which name changes on line 3.',
      explain:
        'saved receives a copy of 4. Changing temp to 7 leaves that earlier reading intact. The space inside the first print separates the numbers.',
    }),
  ],
  reviews: [
    c({
      id: 'print-first',
      title: 'Before and after',
      prompt: 'What do the two prints show? Give the numbers in order.',
      source: 'int seats = 9;\nprintf("%d ", seats);\nseats = seats - 4;\nprintf("%d", seats);',
      output: '9 5',
      hint: 'A printed result stays printed.',
      guide: 'The first print runs before the four seats are taken.',
      explain: 'The first print sees 9. The assignment then stores 5, so only the second print sees 5.',
    }),
    c({
      id: 'double',
      title: 'Twin lights',
      prompt:
        'Each lamp needs two batteries. Write an expression that works for any of the lamp counts.',
      source: 'int lamps = $lamps;\nint cells = ?;\nprintf("%d", cells);',
      edit: ['lamps + 2', 'lamps * 2'],
      cases: [
        [{ lamps: 2 }, '4'],
        [{ lamps: 0 }, '0'],
        [{ lamps: 7 }, '14'],
      ],
      hint: 'Two per lamp means two groups of the lamp count.',
      guide: 'Adding 2 happens to work for two lamps. Try zero lamps too.',
      explain:
        'lamps * 2 and lamps + lamps both double the current count. The zero case exposes the difference between adding two and doubling.',
    }),
    c({
      id: 'overwrite',
      title: 'One label, two values',
      prompt: 'Read both prints after one variable gets a new value.',
      source:
        'int east = 3;\nint west = 8;\neast = west;\nwest = east;\nprintf("%d ", east);\nprintf("%d", west);',
      output: '8 8',
      hint: 'Write down the two values after each assignment.',
      guide: 'After east = west, both are 8. Is the original 3 stored anywhere?',
      explain:
        'The first assignment overwrites 3. Swapping the numbers would require keeping the old east value somewhere before that write.',
    }),
    c({
      id: 'subtract',
      title: 'Stock on hand',
      prompt:
        'A shop starts with stock and sells sold items. Fill the gap so the result is the remaining stock.',
      source: 'int stock = $stock;\nint sold = $sold;\nint left = ?;\nprintf("%d", left);',
      edit: ['sold - stock', 'stock - sold'],
      cases: [
        [{ stock: 7, sold: 2 }, '5'],
        [{ stock: 9, sold: 9 }, '0'],
        [{ stock: 20, sold: 0 }, '20'],
      ],
      hint: 'Subtraction is sensitive to the order of its inputs.',
      guide: 'With 7 in stock and 2 sold, the shop still has 5. Put the starting count first.',
      explain:
        'stock - sold uses each current value. With no sales the result equals stock, and selling every item leaves zero.',
    }),
  ],
  takeaway: 'You can read an assignment, track a changed value and distinguish it from a saved copy.',
  bridge: 'What happens if an expression needs a fraction but the inputs are whole numbers?',
  deeper:
    'These are the statements inside a small C program. A complete program usually begins with a main function. The stdio.h header declares printf. A compiler checks and translates source code, and a linker connects calls to library functions. This workbench models a small subset one line at a time.',
}
