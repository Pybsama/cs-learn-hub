import { task } from '../task'
import type { Lesson } from '../../engine/types'
export const files: Lesson = {
  id: 'files',
  version: 1,
  minutes: 7,
  afterFeedback: {
    id: 'second',
    reason: 'The next record starts after a variable-length label. Where should the reader begin?',
  },
  steps: [
    task({
      id: 'picture',
      role: 'explore',
      title: 'Recover the tiny picture',
      prompt:
        'In our icon file, byte 0 says how many rows follow. Each later byte holds one four-pixel row in its last four bits. Tap a starting offset and change the count to show just the picture.',
      activity: { kind: 'file', format: 'icon', bytes: [4, 6, 9, 9, 6], offset: 1, size: 4 },
      action: 'Check picture',
      hint: 'The first byte is a header. It tells the reader how to interpret the rest.',
      guide:
        'Skip the 4 at offset 0. Start at 6, then request the number of rows declared in the header.',
      worked: 'Use offset 1 and count 4.',
      insight: 'You separated the header from its picture',
      explain:
        '6 gives 0110 and 9 gives 1001. Four data rows form a ring. Interpreting the header as pixels would add a stray row at the top.',
    }),
    task({
      id: 'rows',
      role: 'guide',
      title: 'Read the pixels by hand',
      prompt:
        'The highlighted bytes are two icon rows. Convert each to four bits, left to right. A 1 lights a pixel. Enter both rows, with a space between them.',
      activity: {
        kind: 'file',
        format: 'icon',
        bytes: [2, 12, 3],
        offset: 1,
        size: 2,
        question: 'bits',
      },
      action: 'Check bits',
      hint: 'The four pixel places have weights 8, 4, 2 and 1. Keep the zeros.',
      guide: '12 uses 8 and 4. The next byte, 3, uses 2 and 1. Mark the corresponding places with 1.',
      worked: 'Enter 1100 0011.',
      insight: 'You decoded two image rows',
      explain:
        'The same byte values could mean something different in another file. This format reserves four low bits per byte for the row and ignores the upper four.',
    }),
    task({
      id: 'label',
      role: 'guide',
      title: 'A label with no stop byte',
      prompt:
        'This record starts with the length of a label, followed by ASCII bytes and then a rating. Read just the label. Here the length tells you when to stop.',
      activity: { kind: 'file', format: 'record', bytes: [3, 66, 65, 89, 5], offset: 1, size: 3 },
      action: 'Check label',
      hint: 'The leading 3 is a count. The rating should stay out of the label.',
      guide: 'Set the offset to the first letter, 66. Read three bytes and leave the final 5.',
      worked: 'Use offset 1 and count 3.',
      insight: 'The length marked the boundary',
      explain:
        '66, 65 and 89 spell BAY. A file can store a length before a field. If you want a C string in memory afterwards, reserve another byte and add the null terminator.',
    }),
    task({
      id: 'patched',
      role: 'challenge',
      title: 'A new camera format',
      prompt:
        'A new camera writes a format identifier first, then the number of rows, then one byte per row and finally a status byte. Repair the image read. Leave both header bytes and the status out.',
      activity: { kind: 'file', format: 'icon', bytes: [71, 4, 9, 6, 6, 9, 255], offset: 2, size: 4 },
      action: 'Test reader',
      hint: 'The header now has two fields. Start counting offsets at zero.',
      guide: 'Skip the identifier 71 and the row count 4. The first row is 9. Stop before 255.',
      worked: 'Use offset 2 and count 4.',
      insight: 'You adapted to a changed file format',
      explain:
        'The image occupies offsets 2 through 5. Offset 6 holds a status byte. Reading to the end would incorrectly display its low bits as another row.',
    }),
  ],
  reviews: [
    task({
      id: 'short',
      version: 2,
      title: 'LAND or LANDING?',
      prompt:
        'LAND and LANDING are different docks. A cut-off file sends boats to the wrong one. Fix the C condition so the reader prints a name only when all its letters arrive. Names can have 1 to 7 letters.',
      activity: {
        kind: 'file',
        format: 'record',
        bytes: [7, 76, 65, 78, 68, 73, 78, 71],
        offset: 1,
        size: 7,
        question: 'guard',
        shorter: 4,
      },
      action: 'Test reader',
      hint: 'Try receiving four letters from each file. What changes even though the letters look the same?',
      guide:
        'For LAND, have is 4 and need is 4. For the longer name, have can still be 4 while need is 7. Compare those counts.',
      worked: 'Use have == need. It is true for 4 of 4 and false for 4 of 7.',
      insight: 'Only complete names get printed',
      explain:
        'The first byte tells us how many letters to request. With one byte per item, fread returns how many bytes it read. A smaller count means a short read. It can signal the end of a file or an error. Either way a partial name must wait.',
    }),
    task({
      id: 'second',
      title: 'Next stop',
      prompt:
        'Each record starts with its own one-byte length and then that many letters. Read the second label only. There is no file header.',
      activity: {
        kind: 'file',
        format: 'record',
        bytes: [2, 72, 73, 3, 83, 69, 65],
        offset: 4,
        size: 3,
      },
      action: 'Check second label',
      hint: 'Skip the first length and its two letters, then find the second length.',
      guide: 'Offset 3 holds 3. The next three positions belong to the second label.',
      worked: 'Start at offset 4 and request 3 bytes.',
      insight: 'You stepped over a whole record',
      explain:
        'The first record uses three bytes including its length. The second begins at offset 3, and its letters SEA start one byte later.',
    }),
    task({
      id: 'returned',
      title: 'How much arrived?',
      prompt:
        'Ask for five sensor bytes starting at offset 2. How many bytes can this file actually return?',
      activity: {
        kind: 'file',
        format: 'numbers',
        bytes: [91, 5, 10, 0, 14],
        offset: 2,
        size: 5,
        question: 'count',
      },
      action: 'Check count',
      hint: 'A binary read treats a zero byte as data too.',
      guide: 'Include the bytes at offsets 2, 3 and 4. The file then ends.',
      worked: 'Enter 3.',
      insight: 'A zero byte still counts',
      explain:
        'The three values are 10, 0 and 14. Reading bytes from a file does not use the C string stop rule. The returned byte count is smaller than the request.',
    }),
    task({
      id: 'ascii',
      title: 'Decode a route',
      prompt:
        'This file starts with a version, then a length. Read the highlighted ASCII label. Use 65 = A, 66 = B, 67 = C and 68 = D.',
      activity: {
        kind: 'file',
        format: 'record',
        bytes: [1, 3, 67, 65, 66, 68],
        offset: 2,
        size: 3,
        question: 'text',
      },
      action: 'Check text',
      hint: 'Read only the three selected bytes in order.',
      guide: '67 is C, 65 is A. Translate 66 and stop before the final D.',
      worked: 'Enter CAB.',
      insight: 'You applied the format before translating',
      explain:
        'The version and count describe the data. The later D is outside the declared label, even though it would also be a printable letter.',
    }),
  ],
  takeaway:
    'You can split a small file into fields, interpret the data bytes and notice when a read returns too little.',
  bridge:
    'Files use offsets to find data. How can we keep a sequence in memory when its parts are scattered?',
  deeper:
    'These are invented miniature formats. An offset counts bytes from the start. In C, fread(buffer, 1, count, file) reads up to count single-byte items from the current position and reports how many were read. Other item sizes change the units of the return value. Short reads require checking for end of file or an error.',
}
