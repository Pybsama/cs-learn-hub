import type { Lesson } from '../../engine/types'
import type { Pipeline } from '../../engine/pipeline'
import { task } from '../task'

const boats = { unit: 'Seats', stock: [4, 1, 3, 0], labels: ['Quay', 'Island', 'Pier', 'Fort'] }
const racks = { unit: 'Bikes', stock: [2, 0, 4, 5], labels: ['Park', 'Hall', 'Pool', 'Café'], limit: 5 }
export const systems: Lesson = {
  id: 'systems',
  version: 1,
  minutes: 10,
  afterFeedback: {
    id: 'batch',
    reason: 'A depot accepts several returns at once. Does a fix for one item still work?',
  },
  steps: [
    task<Pipeline>({
      id: 'book',
      role: 'explore',
      title: 'Take the last ferry seats',
      prompt:
        'Use a two-bit code to pick the Pier boat. Book all its remaining seats. Trace the request from index to page. Each trial starts again with the original records.',
      activity: {
        kind: 'pipeline',
        ...boats,
        mode: 'reach',
        fault: 'none',
        initial: '00 1',
        goal: { slot: 2, after: 0 },
        sample: '10 3',
      },
      action: 'Send booking',
      hint: 'Match the boat’s row index with the values of the switches you turn on.',
      guide:
        'Pier has index 2 and three available seats. A request for three is allowed. Four would be refused.',
      worked:
        'Turn on 2 and leave 1 off. Choose 3 seats. Code 10 becomes index 2 and the count goes from 3 to 0.',
      insight: 'A small change travelled through six stages',
      explain:
        'The browser sends the code and amount. The server decodes the index, reads the row, checks the request and calculates a balance. The database keeps the new count and the page shows it.',
    }),
    task<Pipeline>({
      id: 'flip',
      role: 'guide',
      title: 'Why is the wrong boat full?',
      prompt:
        'A traveller sent code 10 for Pier and requested one seat. The page says zero. Select the first wrong stage in the trace and enter the value that stage should have produced.',
      activity: {
        kind: 'pipeline',
        ...boats,
        mode: 'diagnose',
        fault: 'reverse',
        initial: '10 1',
        sample: '10 1 index 2',
      },
      action: 'Check diagnosis',
      hint: 'Start at the request. Before trusting a seat count, confirm which row the system chose.',
      guide:
        'Read 10 as one two and zero ones. Compare that with Decode index. The system appears to have read the bits backwards.',
      worked: 'Select Decode index and enter 2. One seat from Pier would leave two there.',
      insight: 'You found the source of the wrong receipt',
      explain:
        'The decoder selected Island at index 1. Every later step made sense for that wrong input. Changing the text on the page would leave a booking against the wrong boat.',
    }),
    task<Pipeline>({
      id: 'edge',
      role: 'guide',
      title: 'Find a booking that fails',
      prompt:
        'A new version works for many travellers. The operator says someone could not book the last seats. Make that fault appear, select the first wrong stage and enter its expected value.',
      activity: {
        kind: 'pipeline',
        ...boats,
        mode: 'expose',
        fault: 'strict',
        initial: '00 1',
        sample: '10 3 allow Yes',
      },
      action: 'Check experiment',
      hint: 'Try amounts below, equal to and above a boat’s available count.',
      guide:
        'Try three seats at Pier. Check whether the server accepts equality. Enter Yes or No for a decision.',
      worked: 'With 10 and 3, select Accept? and enter Yes. The same test works with 01 and 1.',
      insight: 'You found a boundary the usual test missed',
      explain:
        'The faulty rule uses a strict comparison. A booking is possible when the amount is less than or equal to the available count. One counterexample is enough to disprove a claim that every valid request succeeds.',
    }),
    task<Pipeline>({
      id: 'bike',
      role: 'challenge',
      title: 'Did the bikes make it back?',
      prompt:
        'A bike rack takes at most five bikes. A rider returns bikes and sees the old count. Find an input that proves the problem. Identify the first incorrect stage and enter its correct value.',
      activity: {
        kind: 'pipeline',
        ...racks,
        mode: 'expose',
        fault: 'lost',
        initial: '11 1',
        sample: '00 2 stored 4',
      },
      action: 'Check experiment',
      hint: 'A full rack should refuse a return. Try a rack with room. Compare the calculated, stored and displayed counts.',
      guide:
        'Send two bikes to Park. Starting from 2, the calculation should give 4. Check whether the database kept that result.',
      worked: 'Use 00 and 2. Select Stored count and enter 4. Any accepted return exposes this fault.',
      insight: 'You separated the write from the display',
      explain:
        'The server calculates the correct number, but the new count never reaches storage. The page faithfully repeats an old record. Test a fresh read after fixing the write.',
    }),
  ],
  reviews: [
    task<Pipeline>({
      id: 'receipt',
      title: 'Same symptom, different fault',
      prompt:
        'The bike page again shows an old value. This time the request is fixed. Check each stage before deciding which is first to fail. Give its expected value.',
      activity: {
        kind: 'pipeline',
        ...racks,
        mode: 'diagnose',
        fault: 'stale',
        initial: '01 3',
        sample: '01 3 shown 3',
      },
      action: 'Check diagnosis',
      hint: 'Read the result of storage before assuming the write failed.',
      guide: 'Hall starts empty. It can accept three bikes. Does the stored count reflect that?',
      worked: 'Select Page count and enter 3.',
      insight: 'The record was correct this time',
      explain:
        'The page displays the value from before the write. Fetching the current row for the response would show three. Repeating the write could count a return twice.',
    }),
    task<Pipeline>({
      id: 'few',
      title: 'Follow a refusal',
      prompt:
        'A working locker system receives a request to take four brushes from Studio. Enter all six values from index to page, including the decision.',
      activity: {
        kind: 'pipeline',
        unit: 'Brushes',
        labels: ['Barn', 'Yard', 'Dock', 'Studio'],
        stock: [7, 1, 4, 3],
        mode: 'forecast',
        fault: 'none',
        initial: '11 4',
      },
      action: 'Run request',
      hint: 'A refusal keeps the original count through calculation, storage and display.',
      guide: 'The two switches select index 3. That row has only three brushes. Use No at step 3.',
      worked: 'Enter 3 3 No 3 3 3.',
      insight: 'Refusing a request can be correct',
      explain:
        'A negative inventory would break the rule. The decision protects the count. The remaining stages pass the original value forward.',
    }),
    task<Pipeline>({
      id: 'batch',
      title: 'One return or a batch?',
      prompt:
        'A tool depot allows up to seven drills per shelf. Staff tested returning a single drill. Find a case that exposes an arithmetic mistake and report the first incorrect value.',
      activity: {
        kind: 'pipeline',
        unit: 'Drills',
        labels: ['Oak', 'Pine', 'Maple', 'Ash'],
        stock: [1, 4, 6, 2],
        limit: 7,
        mode: 'expose',
        fault: 'single',
        initial: '01 1',
        sample: '01 3 balance 7',
      },
      action: 'Check experiment',
      hint: 'Try a return of more than one, with enough room for the whole amount.',
      guide:
        'Use Pine at index 1 with three drills to add. The decision should allow it. How many should there be before the write?',
      worked: 'Use 01 and 3. Select Calculate and enter 7.',
      insight: 'The handler ignored the size of the batch',
      explain:
        'It adds one per request regardless of the selected quantity. A test with a single drill cannot distinguish the two calculations.',
    }),
    task<Pipeline>({
      id: 'lookup',
      title: 'Which row did it read?',
      prompt:
        'A snack counter decodes the order and checks the shelf. The first customer asks for one pear pack. Locate the earliest wrong stage. Enter its expected value.',
      activity: {
        kind: 'pipeline',
        unit: 'Packs',
        labels: ['Plum', 'Peach', 'Pear', 'Apple'],
        stock: [1, 5, 2, 0],
        mode: 'diagnose',
        fault: 'next',
        initial: '10 1',
        sample: '10 1 read 2',
      },
      action: 'Check diagnosis',
      hint: 'Check the numeric index first. Then read the corresponding row yourself.',
      guide:
        'The index is 2. Counting rows from zero, that selects Pear. Its count differs from the neighbour’s.',
      worked: 'Select Read count and enter 2.',
      insight: 'Correct decoding can still lead to a wrong read',
      explain:
        'The lookup used the next row. A test with identical neighbouring counts could hide this error. Distinct values made the source visible.',
    }),
  ],
  takeaway:
    'You can build a revealing test, trace a request through several layers and locate the first incorrect result.',
  bridge: 'Once a system works, what evidence would help you choose between two designs?',
  deeper:
    'This lab sends one request at a time and starts each test from known rows. Real applications can receive overlapping requests. Two handlers could both read the last seat before either writes. A useful next test would try two simultaneous requests and check that at most one succeeds.',
}
