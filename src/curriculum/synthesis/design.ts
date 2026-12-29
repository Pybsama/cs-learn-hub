import type { Lesson } from '../../engine/types'
import type { Trade } from '../../engine/trade'
import { task } from '../task'

const rehearsal = [1, 2, 1, -1, 2, 2]

export const design: Lesson = {
  id: 'design',
  version: 1,
  minutes: 10,
  afterFeedback: {
    id: 'whole',
    reason: 'Keep the whole rehearsal. Which storage plan can afford all six undos?',
  },
  steps: [
    task<Trade>({
      id: 'ambiguity',
      role: 'explore',
      title: 'Would one number be enough?',
      prompt:
        'A counter saves only the final total. Make your own edits from zero that end at the same number as the reference but give a different result after one undo.',
      activity: {
        kind: 'trade',
        mode: 'pair',
        edits: [2, 1],
        commands: ['+1', '+2', '-1'],
        limit: 4,
        sample: ['+1', '+2'],
      },
      action: 'Compare histories',
      hint: 'Look at the last edit. Undo takes away that edit, whichever number it was.',
      guide: 'The reference adds 2, then 1. Try making the same two changes in another order.',
      worked:
        'Make +1 and then +2. Both totals are 3. An undo leaves 1 in your version and 2 in the reference.',
      insight: 'The total lost part of the story',
      explain:
        'If the file contains only 3, reopening cannot tell those two histories apart. Asking what someone wants to do later can change what you need to store now.',
    }),
    task<Trade>({
      id: 'reopen',
      role: 'guide',
      title: 'Read the edits backwards',
      prompt:
        'An event log saves every edit from zero, oldest first. Work out the total when the file opens, then the totals after one undo and two undos. The newest edit comes off first, like a stack.',
      activity: { kind: 'trade', mode: 'recover', edits: [2, 3, 1, -2], plan: 'log', keep: 1, test: 2 },
      action: 'Reopen file',
      hint: 'Reopening adds every signed number once. Undo reverses the last operation.',
      guide: 'The file ends with −2. Reverse that change by adding 2. The next undo removes +1.',
      worked: 'Enter 4 6 5. The first undo puts the missing two back.',
      insight: 'The log supports more than one undo',
      explain:
        'The edit history preserves the order of operations. The cost here is that every saved number must be read to reconstruct the total.',
    }),
    task<Trade>({
      id: 'drum',
      role: 'guide',
      title: 'A pocket drum machine',
      prompt:
        'A beat counter should reopen with one read and still undo its last edit. Compare your design with Total only. Choose a requirement it fixes and a cost you accept. Predict the counter after reopening and undoing once.',
      activity: {
        kind: 'trade',
        mode: 'argue',
        edits: [2, 1, 2, -1],
        limits: { slots: 2, reads: 1, undo: 1 },
        opponent: 'total',
        test: 1,
        sample: { plan: 'recent', keep: 1, benefit: 'undo', cost: 'slots', proof: '5' },
      },
      action: 'Defend design',
      hint: 'Total only cannot undo. A full log takes four reads. What could you save alongside a running total?',
      guide: 'Keep the total and one recent edit. Compare Undos kept and File slots. Undoing −1 adds 1.',
      worked:
        'Choose Total + recent with 1 edit. Cite Undos kept as the benefit and File slots as a cost. Enter 5.',
      insight: 'You linked a design to a requirement',
      explain:
        'The extra slot preserves one edit. Reopening reads just the saved total. Writing both numbers also increases edit writes. These counts describe our small file model.',
    }),
    task<Trade>({
      id: 'sound',
      role: 'challenge',
      title: 'A sound desk for rehearsals',
      prompt:
        'Replace the sound desk’s event log. The level must reopen in one read, allow at least two undos and fit in four slots. Make a case with a measurable benefit and a cost. Test the level after two undos.',
      activity: {
        kind: 'trade',
        mode: 'argue',
        edits: rehearsal,
        limits: { slots: 4, reads: 1, undo: 2 },
        opponent: 'log',
        test: 2,
        sample: { plan: 'recent', keep: 2, benefit: 'reads', cost: 'undo', proof: '3' },
      },
      action: 'Defend design',
      hint: 'Look at the limits beside the measurements. Which requirement is the log missing? Which feature of the log might you sacrifice?',
      guide:
        'The running total uses one slot. Use two or three remaining slots for recent edits. Compare reads or file slots with the log. The last two edits both add 2.',
      worked:
        'Keep 2 edits with Total + recent. Choose Reopen reads as the benefit and Undos kept as a cost. Enter 3.',
      insight: 'Two designs can meet the same brief',
      explain:
        'Keeping three edits instead of two also fits and gives an extra undo. Keeping only two leaves a slot free. Both versions make two writes per edit. Move the replay slider to test the result.',
    }),
  ],
  reviews: [
    task<Trade>({
      id: 'whole',
      title: 'Now preserve the whole rehearsal',
      prompt:
        'The sound desk now needs all six undos and permits at most six writes. Compare with Total only and justify a change. Reopen and reverse the last three edits.',
      activity: {
        kind: 'trade',
        mode: 'argue',
        edits: rehearsal,
        limits: { writes: 6, undo: 6 },
        opponent: 'total',
        test: 3,
        sample: { plan: 'log', keep: 1, benefit: 'undo', cost: 'reads', proof: '4' },
      },
      action: 'Defend design',
      hint: 'One write per edit leaves no room for a second write to a running total.',
      guide:
        'An event log can store all six changes. What does that cost at reopening? Undo +2, +2 and then −1.',
      worked: 'Choose Event log. Cite Undos kept and accept Reopen reads. Enter 4.',
      insight: 'New constraints changed the answer',
      explain:
        'Saving six edits in a log preserves every undo with six writes. A historical record is now worth the extra reads. The old fast-open design misses the write limit.',
    }),
    task<Trade>({
      id: 'cached',
      title: 'Do the saved edits count twice?',
      prompt:
        'This file holds both a total and recent edits. Give the number at reopening and the next two totals as you undo. The edits are shown from oldest to newest.',
      activity: {
        kind: 'trade',
        mode: 'recover',
        plan: 'recent',
        keep: 3,
        edits: [3, -2, 4, 1, -3],
        test: 2,
      },
      action: 'Reopen file',
      hint: 'A saved running total includes the edits already.',
      guide: 'Begin at the stored total. Reverse −3 first, then reverse +1.',
      worked: 'Enter 3 6 5.',
      insight: 'You used the total just once',
      explain:
        'The recent edits support undo. Applying them again at startup would count them twice. The earlier edits are unavailable even though their effect remains in the total.',
    }),
    task<Trade>({
      id: 'tiny',
      title: 'A counter with no Undo button',
      prompt:
        'A visitor counter needs its final value and nothing else. Use one file slot and reopen in one read. Compare against the event log. Give the test result immediately after reopening.',
      activity: {
        kind: 'trade',
        mode: 'argue',
        edits: [2, 2, -1, 3, 2],
        limits: { slots: 1, reads: 1 },
        opponent: 'log',
        test: 0,
        sample: { plan: 'total', keep: 1, benefit: 'slots', cost: 'undo', proof: '8' },
      },
      action: 'Defend design',
      hint: 'Reopening without undoing anything needs just the final total.',
      guide: 'Try Total only. Which measurement improves, and what capability disappears?',
      worked: 'Choose Total only, File slots and Undos kept. Enter 8.',
      insight: 'You removed work the brief no longer needs',
      explain:
        'One number meets the requirements. This loses the ability to reconstruct previous states. If the owner later wants an audit trail, those past edits are already gone.',
    }),
    task<Trade>({
      id: 'heat',
      title: 'Two ways to warm a room',
      prompt:
        'A dial starts at zero. Invent a sequence ending at the reference temperature but leaving a different value after one undo. Try using a cooling step.',
      activity: {
        kind: 'trade',
        mode: 'pair',
        edits: [3, -2, 1],
        commands: ['+3', '+1', '-2'],
        limit: 4,
        sample: ['+1', '+3', '-2'],
      },
      action: 'Compare histories',
      hint: 'Aim for a final total of 2. Think about the temperature just before the last edit.',
      guide: 'Try a final −2. What total must you reach before it?',
      worked: 'Use +1, +3, −2. Undo restores 4 instead of 1.',
      insight: 'You constructed a counterexample',
      explain:
        'An output can hide very different paths. Testing an operation such as undo can distinguish two histories that a final-value check treats as identical.',
    }),
  ],
  takeaway:
    'You can choose what to save, support a design with measurements and test the consequence of a trade-off.',
  bridge: 'What would you like to make, and what would count as a convincing test?',
  deeper:
    'The model counts numbers and operations. It ignores metadata, timing and failures. A real program keeping both a total and recent edits must also consider what happens if only one write succeeds. One useful test would interrupt a save and check the recovered state.',
}
