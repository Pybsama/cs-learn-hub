import type { Lesson } from '../../engine/types'
import { task } from '../task'

export const pyInput: Lesson = {
  id: 'py-input',
  version: 1,
  minutes: 8,
  afterFeedback: {
    id: 'levels',
    reason: 'Try a lift where zero is allowed. Which entries are numbers and which are valid floors?',
  },
  steps: [
    task({
      id: 'pairs',
      role: 'explore',
      title: 'Why did 3 turn into 33?',
      prompt:
        'A costume maker needs two wings per bird. Type a flock size in the simulator, then change how the program reads it. Make 3 give 6 and 02 give 4. Use up to 12 ordinary keyboard characters.',
      activity: {
        kind: 'pyInput',
        mode: 'edit',
        action: 'double',
        starter: 'raw none any',
        sample: 'int none any',
        fields: [0],
        cases: [
          ['3', '6'],
          ['02', '4'],
          ['0', '0'],
          ['12', '24'],
        ],
      },
      action: 'Test numbers',
      hint: 'Look at the quotation marks around raw in the trace. Python uses them to display text.',
      guide:
        'input() gives you a string. Multiplying a string by 2 repeats it. Try int(raw) to turn text containing digits into an integer.',
      worked: 'Choose int(raw). Compare “02” as text with the number 2.',
      insight: 'You changed the kind of value',
      explain:
        'A type determines which operation takes place. Text “02” repeated twice is “0202”. Conversion reads a decimal number, so the calculation becomes 2 × 2. Try a word to find the next problem.',
    }),
    task({
      id: 'prompt',
      role: 'guide',
      title: 'Handle a typo',
      prompt:
        'The next queue number is one more than the last. A visitor typed “ten”. Choose an exception handler so invalid text prints “retry” while a valid number still advances.',
      activity: {
        kind: 'pyInput',
        mode: 'edit',
        action: 'next',
        starter: 'int none any',
        sample: 'int ValueError any',
        fields: [1],
        cases: [
          ['ten', 'retry'],
          ['10', '11'],
          ['', 'retry'],
          [' 7', '8'],
        ],
      },
      action: 'Test handler',
      hint: 'Run to the end. Find the name of the error raised by int.',
      guide:
        'try marks the instructions that may fail. A matching except block runs if conversion raises ValueError. In that case the program skips the addition.',
      worked: 'Choose ValueError. Run “ten” and “10” to compare the paths.',
      insight: 'The typo takes a different path',
      explain:
        'int accepts a string as input, but “ten” is an invalid value for this conversion. A matching handler prints a message. Asking again would need another input call or a loop.',
    }),
    task({
      id: 'size',
      role: 'guide',
      title: 'A number that makes no sense',
      prompt:
        'A parcel must hold at least one book. Print the number for a valid shipment, “range” for zero or a negative amount, and “retry” for text that cannot convert.',
      activity: {
        kind: 'pyInput',
        mode: 'edit',
        action: 'echo',
        starter: 'int ValueError any',
        sample: 'int ValueError positive',
        fields: [2],
        cases: [
          ['0', 'range'],
          ['-2', 'range'],
          ['1', '1'],
          ['12', '12'],
          ['many', 'retry'],
        ],
      },
      action: 'Test parcels',
      hint: 'Try −2 and a word. Only one input triggers the handler.',
      guide:
        'Zero is a valid integer, so int cannot enforce the shipping rule. Put a test after conversion that accepts 1 and excludes 0.',
      worked: 'Choose n > 0.',
      insight: 'You checked the rule after conversion',
      explain:
        'Converting answers “Is this an integer?” The condition answers “Can we ship this many?” The program needs both questions.',
    }),
    task({
      id: 'boat',
      role: 'challenge',
      title: 'Book the pedal boats',
      prompt:
        'One booking takes 1 to 4 boats, with two people per boat. Print the number of people. Show “range” for an integer outside those limits and “retry” for anything that fails integer conversion.',
      activity: {
        kind: 'pyInput',
        mode: 'edit',
        action: 'double',
        starter: 'raw none any',
        sample: 'int ValueError small',
        cases: [
          ['04', '8'],
          ['', 'retry'],
          ['3.5', 'retry'],
          ['-2', 'range'],
          ['0', 'range'],
          ['1', '2'],
          ['5', 'range'],
        ],
      },
      action: 'Check bookings',
      hint: 'Choose a valid booking, a typo and a quantity just above the maximum as your three tests.',
      guide:
        'Convert before comparing. Guard both ends with 1 <= n <= 4. When conversion fails, skip the comparisons and handle the exception.',
      worked: 'Choose int(raw), ValueError and 1 <= n <= 4.',
      insight: 'A response for each kind of input',
      explain:
        'The text “04” becomes 4 and gives 8 seats. The integer 5 converts but exceeds capacity. “3.5” fails before the range test. Each case reaches the right message for a different reason.',
    }),
  ],
  reviews: [
    task({
      id: 'tag',
      title: 'Keep the parcel code',
      prompt:
        'Print each label exactly as entered. A code like 007 must keep both zeros, and letters are allowed. Choose how to read it.',
      activity: {
        kind: 'pyInput',
        mode: 'edit',
        action: 'echo',
        starter: 'int none any',
        sample: 'raw none any',
        fields: [0],
        cases: [
          ['007', '007'],
          ['A2', 'A2'],
          ['0', '0'],
        ],
      },
      action: 'Check labels',
      hint: 'Would you ever add two parcel codes together?',
      guide:
        'An integer stores a numeric value. Once “007” becomes 7, its original number of digits is gone.',
      worked: 'Keep raw so the program prints the original string.',
      insight: 'The spelling is part of the data',
      explain:
        'Identifiers can contain digits without representing quantities. A string preserves the characters that distinguish “07” from “7”.',
    }),
    task({
      id: 'decimal',
      title: 'Does it get rounded?',
      prompt:
        'Predict the printout for this decimal-looking text. The program catches failed integer conversions.',
      activity: {
        kind: 'pyInput',
        mode: 'predict',
        action: 'double',
        starter: 'int ValueError any',
        sample: 'retry',
        cases: [['3.0', 'retry']],
      },
      action: 'Check prediction',
      hint: 'Here int receives a string, including its punctuation.',
      guide:
        'The decimal point is part of “3.0”. int cannot read that string as an integer. Follow the matching except block.',
      worked: 'Enter retry.',
      insight: 'You followed the exceptional path',
      explain:
        'Converting the text “3.0” raises ValueError. Converting an actual floating-point number such as 3.0 is a different operation. input() returns text.',
    }),
    task({
      id: 'wrong-type',
      title: 'Find the uncaught error',
      prompt:
        'Will this display a value or stop? Enter the printout or the error name. TypeError is raised when an operation cannot use these types together.',
      activity: {
        kind: 'pyInput',
        mode: 'predict',
        action: 'next',
        starter: 'raw ValueError any',
        sample: 'TypeError',
        cases: [['8', 'TypeError']],
      },
      action: 'Check the trace',
      hint: 'Which line, if any, converts raw to an integer?',
      guide:
        'Python can add integers and join two strings with +. Here the operands are a string and an integer. Check whether except names the resulting error.',
      worked: 'Enter TypeError.',
      insight: 'The handler must match the error',
      explain:
        'The string “8” plus the integer 1 raises TypeError. The ValueError handler cannot catch it. Converting at the boundary would let the addition run.',
    }),
    task({
      id: 'levels',
      title: 'Climb from the ground floor',
      prompt:
        'A lift goes up one floor. Ground level is 0. Print the new level, “range” for a negative starting level or “retry” for unreadable input. There is no upper limit in this model.',
      activity: {
        kind: 'pyInput',
        mode: 'edit',
        action: 'next',
        starter: 'int TypeError positive',
        sample: 'int ValueError nonnegative',
        cases: [
          ['0', '1'],
          ['-1', 'range'],
          ['  +09', '10'],
          ['5.5', 'retry'],
          ['', 'retry'],
        ],
      },
      action: 'Test lift',
      hint: 'Ground level should pass. Check what the test does when n is exactly zero.',
      guide:
        'Accept n equal to 0 as well as positive values. Test a blank string to identify the exception raised during conversion.',
      worked: 'Use int(raw), ValueError and n >= 0.',
      insight: 'You adjusted both boundaries',
      explain:
        'The numeric boundary includes zero. The text boundary allows outer spaces, a sign and digits, but an empty string gives ValueError before any comparison.',
    }),
  ],
  takeaway:
    'You can tell text from a number, catch a conversion failure and test a valid integer against a rule.',
  bridge: 'How would you find all the valid bookings in a table of hundreds?',
  deeper:
    'Python takes care of storing objects and tracking their types. Your program still decides what counts as suitable data. This simulation accepts short printable ASCII text, including spaces, signs and single underscores between digits. Python also supports some digits outside ASCII.',
}
