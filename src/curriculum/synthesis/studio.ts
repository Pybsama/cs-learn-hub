import type { Lesson } from '../../engine/types'
import type { Maker } from '../../engine/maker'
import { deck, type Machine } from '../../engine/studio/device'
import { createProject, tryTests, freezeFirst } from '../../engine/studio/project'
import { task } from '../task'

const [garden, clock, ship] = deck
const rocket: Machine = {
  ...garden,
  title: 'Can we launch?',
  buttons: ['Fuel', 'Use'],
  messages: ['Fill the tank', 'Ready'],
  target: 4,
}
const first = freezeFirst(
  tryTests({
    ...createProject(rocket),
    goal: 'Help a pilot see when four units of fuel are ready.',
    tests: [
      { keys: 'AA', expect: 4, screen: 2 },
      { keys: 'AAB', expect: 3, screen: 1 },
    ],
  }),
)
const sample = tryTests({
  ...first,
  device: { ...rocket, ops: ['plus2', 'minus'] },
  reason: 'One unit per press was too slow. Adding two lets AA reach four and AAB drop below it again.',
})
export const studio: Lesson = {
  id: 'studio',
  version: 1,
  minutes: 15,
  afterFeedback: {
    id: 'switch',
    reason: 'Try designing for a ferry crew. What should two presses in a row do?',
  },
  steps: [
    task<Maker>({
      id: 'bloom',
      role: 'explore',
      title: 'Grow a pocket garden',
      prompt:
        'Press A or B to change the water level. Visit screen 2 so the garden blooms, then come back to finish at 2. Try undoing a press.',
      activity: {
        kind: 'maker',
        mode: 'play',
        device: garden,
        end: 2,
        visit: 2,
        sample: 'AAAB',
        limit: 5,
      },
      action: 'Check run',
      hint: 'Look at the condition below the device. n is the number on the screen.',
      guide: 'Water adds one. A level of at least 3 makes the flower appear. Rest takes one away.',
      worked: 'Press A, A, A, then B. The garden reaches level 3 and comes back to 2.',
      insight: 'A number can tell a tiny story',
      explain:
        'This machine has state, a number from 0 to 9. A button press changes it. A condition chooses a screen after every change. You can use that pattern to build your own interaction.',
    }),
    task<Maker>({
      id: 'lights',
      role: 'guide',
      title: 'A light at exactly two',
      prompt:
        'A boat should show the flag only when the signal is exactly 2. Make the three tests agree. Each test starts from zero. Try the controls on the boat to check your reasoning.',
      activity: {
        kind: 'maker',
        mode: 'fix',
        device: { ...ship, gate: 'atLeast', target: 3 },
        fields: [3, 4],
        cases: [
          ['A', 1, 1],
          ['AA', 2, 2],
          ['AAA', 3, 1],
        ],
        sample: '0 plus reset equal 2 stop',
      },
      action: 'Test signal',
      hint: 'Read each row as a short list of presses and a goal. A means one press. AAA means three.',
      guide:
        'Set the comparison number to 2. At least 2 would leave the flag up for 3. Which condition lets only one number through?',
      worked: 'Choose Exactly and 2. Try A, then AA, then AAA from the start.',
      insight: 'A test on either side catches the error',
      explain:
        'A test at 2 alone could not distinguish equality from a wider range. A test at 3 showed which condition we needed.',
    }),
    task<Maker>({
      id: 'cycle',
      role: 'guide',
      title: 'At the end of the dial',
      prompt:
        'Start at 8. A should move a clock forward by two, passing from 9 to 0. B should always return to 8. Change the rules, then try different orders. All three tests must work.',
      activity: {
        kind: 'maker',
        mode: 'fix',
        device: { ...clock, start: 8, edge: 'stop', ops: ['plus', 'zero'] },
        fields: [1, 2, 5],
        cases: [
          ['A', 0, 2],
          ['AA', 2, 2],
          ['AAB', 8, 1],
        ],
        sample: '8 plus2 reset below 5 wrap',
      },
      action: 'Test clock',
      hint: 'Does the dial need to stop at the end or wrap around? Notice the difference between 0 and the starting number.',
      guide:
        'A adds two. Set the edge to wrap around. B returns to the starting value, even after several presses.',
      worked: 'Choose Add 2, Return to start and Wrap around.',
      insight: 'The edge is part of the design',
      explain:
        'The same addition can stop at 9 or cycle to 0. Each machine makes that decision explicitly. For your project, predict an ordinary case and one where the result might surprise you.',
    }),
    task<Maker>({
      id: 'own',
      role: 'challenge',
      title: 'Make something of your own',
      prompt:
        'Build a pocket machine for someone you have in mind. Give it a purpose. Run and keep two tests, revise a rule, then test both screens and explain your change. You can pause at any point.',
      activity: { kind: 'maker', mode: 'build', device: garden, sample },
      action: 'Check project',
      hint: 'A tiny idea is enough. What should each button do? Give both screens meaningful words. In Tests, try crossing your rule’s boundary, then coming back.',
      guide:
        'In Idea name a device and write its goal. Set your Rules and optionally Draw. In Tests make two predictions, run them and keep that first version. Change a rule. Run both tests again, covering A, B and both screens. Finish in Reflect.',
      worked:
        'One example is Can we launch? Start at 0 with Fuel adding 1 and Use subtracting 1. Aim for screen 2 at 4 or more. Predict AA gives 4 on screen 2 and AAB gives 3 on screen 1. Keep the failed run. Make Fuel add 2, retest and explain why the boundary now works.',
      insight: 'You made a project that someone can try',
      explain:
        'The two runs demonstrate your selected behaviours and a revision. The goal, originality and explanation are yours to judge. Download the playable page or revisit the project in your studio. Try asking a friend what they think the buttons do.',
    }),
  ],
  reviews: [
    task<Maker>({
      id: 'quiet',
      title: 'A light that comes back',
      prompt:
        'Remix the harbour signal into a toggle. A single press should change the picture. The next press should change it back. Match all four sequences, keeping B as a reset.',
      activity: {
        kind: 'maker',
        mode: 'fix',
        device: { ...ship, ops: ['plus2', 'reset'] },
        fields: [1, 3],
        cases: [
          ['A', 1, 2],
          ['AA', 2, 1],
          ['AAA', 3, 2],
          ['AB', 0, 1],
        ],
        sample: '0 plus reset odd 2 stop',
      },
      action: 'Test toggle',
      hint: 'The screen changes each time the number changes between even and odd for these inputs.',
      guide: 'Try adding one. Screen 2 needs to appear for 1 and 3 but disappear for 2 and 0.',
      worked: 'Choose Add 1 and Odd.',
      insight: 'One condition recognises many numbers',
      explain:
        'The parity test uses the remainder after division by two. This design would stop toggling at 9 with the current edge rule. A wrapping dial would keep alternating.',
    }),
    task<Maker>({
      id: 'back',
      title: 'Walk backwards past zero',
      prompt:
        'A weather dial starts at zero. B moves back one with wraparound. A adds two. Visit screen 2 and finish at 1 in at most four presses.',
      activity: {
        kind: 'maker',
        mode: 'play',
        device: {
          ...clock,
          start: 0,
          buttons: ['Forward', 'Back'],
          ops: ['plus2', 'minus'],
          gate: 'atLeast',
          target: 8,
        },
        limit: 4,
        end: 1,
        visit: 2,
        sample: 'BA',
      },
      action: 'Check dial',
      hint: 'Which press can take you to a large number in just one move?',
      guide: 'With wrapping, one press backwards from 0 gives 9. What does adding two do now?',
      worked: 'Press B then A. The values are 0, 9, 1.',
      insight: 'You crossed both ends of the range',
      explain:
        'An edge can be a shortcut. Thinking about the transition at 0 suggested a shorter sequence than counting up to 8.',
    }),
    task<Maker>({
      id: 'prediction',
      title: 'Read another maker’s rules',
      prompt:
        'A friend doubled the current value with B and left A adding one. Predict the final screen for each test. Start from 1 each time and stop at 9 when a result would be larger.',
      activity: {
        kind: 'maker',
        mode: 'forecast',
        device: { ...garden, start: 1, ops: ['plus', 'twice'], gate: 'equal', target: 4 },
        inputs: ['AB', 'BA', 'BB', 'BBBB'],
      },
      action: 'Play tests',
      hint: 'Reversing two different operations can change their result.',
      guide: 'AB adds first, then doubles. BA doubles first, then adds. Screen 2 appears only for 4.',
      worked: 'Enter 2 1 2 1. The numbers are 4, 3, 4 and 9.',
      insight: 'The order of events matters',
      explain:
        'Each handler sees what the previous one left behind. The last test crosses the limit. The display depends on the final state, even if it visited screen 2 earlier.',
    }),
    task<Maker>({
      id: 'switch',
      title: 'A signal seen from shore',
      prompt:
        'Remix the controls for a ferry crew. A should take 2 to 7 and back in two presses. B must clear to 0 even after a signal. Match every test.',
      activity: {
        kind: 'maker',
        mode: 'fix',
        device: { ...ship, start: 2, gate: 'atLeast', target: 6 },
        fields: [1, 2],
        cases: [
          ['A', 7, 2],
          ['AA', 2, 1],
          ['AB', 0, 1],
          ['BA', 9, 2],
        ],
        sample: '2 flip zero atLeast 6 stop',
      },
      action: 'Test controls',
      hint: 'Look for a rule that pairs numbers adding to 9.',
      guide: 'Replacing n with 9 − n twice restores n. A clear to 0 is different from a return to 2.',
      worked: 'Use Swap n for 9 − n on A and Set to 0 on B.',
      insight: 'One operation can reverse itself',
      explain:
        'The first press subtracts 2 from 9. The second subtracts 7. Testing B before A also checks what happens when the original starting value is gone.',
    }),
  ],
  takeaway:
    'You built, tested and revised an interactive project. Your rules connect input, stored state and a visible result.',
  bridge: 'What would someone try on your machine that you haven’t tested yet?',
  deeper:
    'This device is a finite-state machine. With ten possible numbers and two buttons, there are only twenty one-press transitions. You can inspect all of them. The playable download uses ordinary page links for those transitions, works offline and leaves out your private notes and course history.',
}
