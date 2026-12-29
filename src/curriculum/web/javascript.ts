import type { Lesson } from '../../engine/types'
import type { Listener } from '../../engine/listener'
import { task } from '../task'

export const javascript: Lesson = {
  id: 'javascript',
  version: 1,
  minutes: 9,
  afterFeedback: {
    id: 'undo',
    reason: 'Connect two events to one balance. Which change belongs to each action?',
  },
  steps: [
    task<Listener>({
      id: 'wire',
      role: 'explore',
      title: 'Wake up the bell',
      prompt:
        'Press Bell. The number stays put. Look at the recent event and tell the button to listen for it. Make each press add one to the display.',
      activity: {
        kind: 'listener',
        mode: 'wire',
        start: 0,
        starter: 'bell input pass one',
        sample: 'bell click pass one',
        events: 'BB',
        fields: [1],
      },
      action: 'Test wiring',
      hint: 'The page reports two things when you press Bell. Which element was it? What event happened?',
      guide:
        'The code already selects #bell. Pick the event that appears beside #bell in the event log.',
      worked: 'Choose click, then press Bell twice. The display goes from 0 to 1 to 2.',
      insight: 'The event now reaches the function',
      explain:
        'querySelector finds the element. addEventListener connects an event on that element to a function called a handler. Here count increases n and writes its new value to the page. A keyboard can activate the button too.',
    }),
    task<Listener>({
      id: 'when',
      role: 'guide',
      title: 'One press too early',
      prompt:
        'The page has just opened. Why does the display already show 1? Change how the listener gets its function so it waits for a click.',
      activity: {
        kind: 'listener',
        mode: 'wire',
        start: 0,
        starter: 'bell click call one',
        sample: 'bell click pass one',
        events: 'BB',
        fields: [2],
      },
      action: 'Test wiring',
      hint: 'Compare the page load line in the event log with a click. When did count run?',
      guide:
        'The parentheses in count() mean “call it now”. To give another function the handler itself, use its name alone.',
      worked: 'Pass count. A reload starts at 0. Each click then runs count once.',
      insight: 'The function can wait',
      explain:
        'With count(), JavaScript calls count during setup and gets undefined back, so there is no handler to run on a click. Passing count stores the function for later.',
    }),
    task<Listener>({
      id: 'edits',
      role: 'guide',
      title: 'One word, two edits',
      prompt:
        'The input event fires for each text edit here. A click only places the cursor. After two edits we leave the field, committing the change. Predict the display at every line, including load.',
      activity: {
        kind: 'listener',
        mode: 'predict',
        start: 1,
        starter: 'note input pass two',
        events: 'FTTC',
      },
      action: 'Run timeline',
      hint: 'Read the listener’s element and event together. Check how much the function adds each time.',
      guide:
        'Start at 1. Clicking in the field leaves it alone. Add 2 for each input. Committing sends change.',
      worked: 'Enter 1 1 3 5 5.',
      insight: 'An edit and a commit are separate events',
      explain:
        'This listener responds twice. Typing two characters separately can produce two input events, while pasting both together can produce one. A change listener on this text box can wait for the edited field to lose focus.',
    }),
    task<Listener>({
      id: 'save',
      role: 'challenge',
      title: 'Count finished notes',
      prompt:
        'Set up a draft counter. Count one update when someone leaves a field with a new value. Typing, clicking inside the field and ringing the bell must leave the count alone. Try typing and pressing Tab.',
      activity: {
        kind: 'listener',
        mode: 'wire',
        start: 0,
        starter: 'bell click pass two',
        sample: 'note change pass one',
        events: 'BFTTCBTC',
      },
      action: 'Test wiring',
      hint: 'What element reports the event after you edit a note and leave the field?',
      guide:
        'Use #note. Wait for change. Pass the function so it runs after setup. Each call should add one.',
      worked: 'Choose #note, change, count and n += 1.',
      insight: 'The display counts completed edits',
      explain:
        'A click can come from a mouse, a tap or keyboard activation of a button. Try this in an empty note. Type a letter, delete it and press Tab. You get two input events and no change because the text is back where it started. Leave a letter in and the counter records a change.',
    }),
  ],
  reviews: [
    task<Listener>({
      id: 'both',
      title: 'Two handlers on one button',
      prompt:
        'The button has two different functions listening for the same click. Here they run in registration order. Predict the display after both finish each time. Include page load.',
      activity: {
        kind: 'listener',
        mode: 'predict',
        start: 5,
        starter: 'bell click pass clear',
        extra: 'bell click pass two',
        events: 'BB',
      },
      action: 'Run timeline',
      hint: 'Treat a click like a tiny program with two instructions.',
      guide: 'First count sets n to 0. Then also adds 2. Repeat both steps on the second click.',
      worked: 'Enter 5 2 2.',
      insight: 'Each click leaves the same value',
      explain:
        'Order matters when handlers share a variable. Reversing these two registrations would leave 0 after each click.',
    }),
    task<Listener>({
      id: 'clear',
      title: 'A reset for the editor',
      prompt:
        'The fixed function also adds one per edit. Make the bell clear the display without changing how typing works. The page must still start at 2.',
      activity: {
        kind: 'listener',
        mode: 'wire',
        start: 2,
        starter: 'note click call minus',
        extra: 'note input pass one',
        sample: 'bell click pass clear',
        events: 'TTBTB',
      },
      action: 'Test wiring',
      hint: 'Subtracting one is different from resetting a counter. What happens after several edits?',
      guide:
        'Listen on the button, wait for a click and assign zero in the count function. Leave the second handler alone.',
      worked: 'Choose #bell, click, count and n = 0.',
      insight: 'Two controls now share the same state',
      explain:
        'The number lives outside both functions. Each one reads or changes the same value, so a later edit starts from the reset value.',
    }),
    task<Listener>({
      id: 'setup',
      title: 'Which number survives?',
      prompt:
        'Trace setup carefully. The field and the bell register differently. Predict what the reader sees after load and after each action.',
      activity: {
        kind: 'listener',
        mode: 'predict',
        start: 4,
        starter: 'note input call minus',
        extra: 'bell click pass two',
        events: 'TBTC',
      },
      action: 'Run timeline',
      hint: 'Look for a call where you might expect a function name.',
      guide:
        'count() runs during setup and subtracts 1. No function remains for input. The bell still has also.',
      worked: 'Enter 3 3 5 5 5.',
      insight: 'Setup changed the starting display',
      explain:
        'The field listener received the result of calling count. Only the button kept a function to call later. The last change event matches neither registration.',
    }),
    task<Listener>({
      id: 'undo',
      title: 'Give the bell a new job',
      prompt:
        'A commit adds two to a running balance. Make each bell press take away exactly one, even when the balance is already zero. Keep the field working.',
      activity: {
        kind: 'listener',
        mode: 'wire',
        start: 1,
        starter: 'bell click pass clear',
        sample: 'bell click pass minus',
        extra: 'note change pass two',
        events: 'BBTCTCB',
        fields: [0, 1, 3],
      },
      action: 'Test wiring',
      hint: 'Test the first two clicks. Setting zero and subtracting one agree only on the first.',
      guide: 'Keep listening for a button click. Use the previous n in your update.',
      worked: 'Choose #bell, click and n -= 1.',
      insight: 'A second click exposes a different rule',
      explain:
        'One successful run can hide a mistaken operation. An extra click crosses zero and tells reset apart from subtraction. The field still adds two on a commit.',
    }),
  ],
  takeaway:
    'You can connect a page event to a function and trace what changes on load, during an edit and after a click.',
  bridge: 'How does the page ask a server to keep something after you close it?',
  deeper:
    'The DOM represents the page as objects. An event listener can receive an event object with information about the source. This lab uses direct listeners on two elements and a small fixed set of operations. Real browser events may travel through ancestors. The paths and timing matter when a control lives inside another element.',
}
