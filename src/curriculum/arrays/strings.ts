import type { Lesson } from '../../engine/types'
import { task } from '../task'
export const strings: Lesson = {
  id: 'strings',
  version: 1,
  minutes: 7,
  afterFeedback: {
    id: 'extra',
    reason: 'Which spaces are available for new letters on a fixed-size label?',
  },
  steps: [
    task({
      id: 'cut',
      role: 'explore',
      title: 'Shorten the sign',
      prompt:
        'A C string reader stops at the first zero byte, written \\0. Select a cell, then write a byte. Change SEAL to SEA without shrinking the strip.',
      activity: { kind: 'tape', mode: 'repair', bytes: 'SEAL_', target: 'SEA', keepTail: false },
      action: 'Check the sign',
      hint: 'A terminator is a stop marker. It goes just after the last letter you want.',
      guide:
        'Keep S, E and A where they are. Replace the next letter with the byte whose numeric value is zero.',
      worked: 'Select index 3 and write \\0.',
      insight: 'One byte changed the whole read',
      explain:
        'The reader stops at index 3 and shows SEA. The strip still holds five bytes. A second zero later in storage is harmless.',
    }),
    task({
      id: 'count',
      role: 'guide',
      title: 'What does length count?',
      prompt:
        'In C, strlen counts the bytes before the first null byte. The sign stores ASCII here. What length will strlen report?',
      activity: { kind: 'tape', mode: 'read', bytes: 'PIER_T', question: 'length' },
      action: 'Check length',
      hint: 'The total number of byte slots is called capacity. The stored string can be shorter.',
      guide: 'Trace P, I, E, R. Stop before counting \\0. The T is outside the visible string.',
      worked: 'Enter 4.',
      insight: 'You separated length from capacity',
      explain:
        'The four characters have length 4. The stop byte needs a fifth position. The unused T still occupies the sixth slot.',
    }),
    task({
      id: 'zero',
      role: 'guide',
      title: 'A zero you can read',
      prompt:
        'Print the cabin number A0. The digit 0 has ASCII value 48. The stop byte has value 0. Place both in the right order.',
      activity: { kind: 'tape', mode: 'repair', bytes: 'A_X_', target: 'A0', keepTail: false },
      action: 'Check cabin',
      hint: 'The digit must be part of the visible string. The stop marker must follow it.',
      guide: 'Write the visible 0 at index 1, then replace X with the byte that ends the read.',
      worked: 'Write 0 at index 1 and \\0 at index 2.',
      insight: 'Two zeros can have different jobs',
      explain:
        'A, the digit 0 and the terminator occupy three bytes. Their decimal values are 65, 48 and 0. The label length is two.',
    }),
    task({
      id: 'badge',
      role: 'challenge',
      title: 'Repair a torn badge',
      prompt:
        'The first record should display FOX. The next two bytes, A and B, belong to another record and must stay intact. Repair the cut-off label and its ending.',
      activity: { kind: 'tape', mode: 'repair', bytes: 'F_X0AB', target: 'FOX', keepTail: true },
      action: 'Check both records',
      hint: 'There are two problems. The reader stops too soon, and the printed digit after X will not stop it.',
      guide: 'The letter O belongs between F and X. Check which byte must follow X before A and B.',
      worked: 'Write O at index 1 and \\0 at index 3. Leave A and B in place.',
      insight: 'Both records are intact',
      explain:
        'The first label uses three characters and a null byte. Replacing only the early terminator would leave no valid ending in this array. Every string read needs a valid end.',
    }),
  ],
  reviews: [
    task({
      id: 'missing',
      title: 'A missing stop',
      prompt:
        'The four-byte strip holds PIER with no terminator. Shorten the label to PIE so a C string reader can stop inside the available space.',
      activity: { kind: 'tape', mode: 'repair', bytes: 'PIER', target: 'PIE', keepTail: true },
      action: 'Check the repair',
      hint: 'Four bytes cannot hold four single-byte letters and a terminator.',
      guide: 'Keep the first three positions. Change the fourth position to a null byte.',
      worked: 'Write \\0 at index 3.',
      insight: 'The reader can stop safely',
      explain:
        'There is no automatic stop at the array boundary. A four-byte C string buffer can hold at most three one-byte letters and a terminator.',
    }),
    task({
      id: 'extra',
      title: 'Space for one more?',
      prompt:
        'How many more single-byte letters fit after HI if the label must remain a C string? You may move the terminator.',
      activity: { kind: 'tape', mode: 'read', bytes: 'HI___', question: 'room' },
      action: 'Check capacity',
      hint: 'The terminator must fit too.',
      guide: 'Start with five positions. Two hold letters. Set aside one more for the stop byte.',
      worked: 'Enter 2.',
      insight: 'You budgeted for the ending',
      explain:
        'Five slots minus two letters and one null byte leaves two more letters. The stop byte can move as the string grows.',
    }),
    task({
      id: 'digit',
      title: 'Read the licence tag',
      prompt: 'Which characters will this ASCII string display? Enter just the printed characters.',
      activity: { kind: 'tape', mode: 'read', bytes: 'B0_BX_', question: 'word' },
      action: 'Check the tag',
      hint: 'Read the small decimal numbers below the letters. Only the first byte with value 0 ends the string.',
      guide: 'The second cell holds the printable digit 0. The next cell is the stop byte.',
      worked: 'Enter B0.',
      insight: 'You followed the actual bytes',
      explain:
        '48 represents a visible digit. The byte after it has value zero. B and X later in storage are outside this string.',
    }),
    task({
      id: 'empty',
      title: 'Keep a blank space',
      prompt: 'Make the visible label empty while keeping T, O and P in their existing positions.',
      activity: { kind: 'tape', mode: 'repair', bytes: 'STOP', target: '', keepTail: true },
      action: 'Check blank label',
      hint: 'An empty string has length zero. It still needs a stop byte.',
      guide: 'The reader should stop before it sees its first character.',
      worked: 'Write \\0 at index 0 and leave the rest alone.',
      insight: 'Even an empty string needs storage',
      explain:
        'The first position is already the terminator. The next three bytes are still present, yet the string has length zero.',
    }),
  ],
  takeaway:
    'You can find a C string’s true ending, keep the terminator inside its capacity and distinguish a zero byte from a digit.',
  bridge: 'If a function receives a label and edits its first byte, will the caller see that edit?',
  deeper:
    'In this ASCII strip each visible symbol uses one byte. In UTF-8, one visible character can take several bytes. strlen counts bytes before the first zero byte. Calling strlen without a terminator in the array has undefined behaviour. A program might read beyond the available storage.',
}
