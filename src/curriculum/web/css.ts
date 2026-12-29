import type { Lesson } from '../../engine/types'
import type { Cascade } from '../../engine/cascade'
import { task } from '../task'

const music: Cascade['rows'] = [
  { tag: 'h1', cls: 'live', text: 'Night waves' },
  { tag: 'p', cls: 'live', text: 'Playing now' },
  { tag: 'p', text: 'Up next' },
]
const stalls: Cascade['rows'] = [
  { tag: 'h1', text: 'Stalls' },
  { tag: 'p', id: 'open', cls: 'hot', text: 'Noodles' },
  { tag: 'p', cls: 'hot', text: 'Cocoa' },
]
export const css: Lesson = {
  id: 'css',
  version: 1,
  minutes: 9,
  afterFeedback: {
    id: 'scope',
    reason: 'Try the selector on labels inside and outside a box. Which ones does it reach?',
  },
  steps: [
    task<Cascade>({
      id: 'two',
      role: 'explore',
      title: 'Spot the live track',
      prompt:
        'Give Night waves and Playing now teal text. Leave Up next in the original ink. Try changing only the selector, the part before the braces.',
      activity: {
        kind: 'cascade',
        mode: 'edit',
        group: 'stage',
        rows: music,
        rules: [],
        starter: 'p { color: teal; }',
        sample: '.live { color: teal; }',
        goal: ['teal', 'teal', 'ink'],
        suggestions: ['p', 'h1', '.live', 'section'],
      },
      action: 'Check colours',
      hint: 'What appears in the opening tags of both lines you want to change?',
      guide:
        'Both have class="live". Use a dot before a class name to select every member of that group.',
      worked: 'Try .live { color: teal; }.',
      insight: 'One rule can style different tags',
      explain:
        'CSS selects parts of an HTML tree and sets properties on them. The .live selector matches both the heading and the first paragraph. Their roles stay the same.',
    }),
    task<Cascade>({
      id: 'specific',
      role: 'guide',
      title: 'Can the last rule lose?',
      prompt:
        'Try a later rule for every paragraph. Noodles stays maroon. Find a way to turn just Noodles teal while Cocoa stays indigo and Stalls stays in ink. Inspect Noodles to compare the rules.',
      activity: {
        kind: 'cascade',
        mode: 'edit',
        group: 'menu',
        rows: stalls,
        rules: ['.hot { color: indigo; }', '#open { color: maroon; }'],
        starter: 'p { color: teal; }',
        sample: '#open { color: teal; }',
        goal: ['ink', 'teal', 'indigo'],
        suggestions: ['p', '.hot', 'p.hot', '#open'],
      },
      action: 'Check colours',
      hint: 'An ID names one element here. Find the one attached to Noodles.',
      guide:
        'The #open rule already wins against the class and the tag. Match its weight by using the same selector later.',
      worked: 'Add #open { color: teal; }.',
      insight: 'The later rule wins the tie',
      explain:
        'With normal rules in this one sheet, specificity compares counts of IDs, then classes, then tag names. A single ID beats a class plus a tag. Source order breaks a tie.',
    }),
    task<Cascade>({
      id: 'inherit',
      role: 'guide',
      title: 'Does the colour travel?',
      prompt:
        'A section can pass its text colour to children that have no colour of their own. Predict each line. Compare the two paragraphs. Ink means the original colour.',
      activity: {
        kind: 'cascade',
        mode: 'predict',
        group: 'stage',
        rows: music,
        rules: ['p { color: navy; }', '#stage { color: teal; }'],
      },
      action: 'Test prediction',
      hint: 'Which rule directly selects each child? #stage targets the parent.',
      guide: 'Neither rule selects the heading itself. The p rule directly targets both paragraphs.',
      worked: 'Choose teal, navy, navy in reading order.',
      insight: 'Inheritance fills a gap',
      explain:
        'The heading inherits teal from the section. Both paragraphs have their own navy declaration. The parent’s ID never competes with a rule directly on a child.',
    }),
    task<Cascade>({
      id: 'gallery',
      role: 'challenge',
      title: 'Keep the guest print',
      prompt:
        'Edit the last rule to turn just Moss teal. Keep the heading, Ink and the guest print as they are. A space in a selector means “inside”. For example, section p selects paragraphs inside a section.',
      activity: {
        kind: 'cascade',
        mode: 'edit',
        group: 'room',
        inside: 3,
        rows: [
          { tag: 'h1', cls: 'new', text: 'Prints' },
          { tag: 'p', cls: 'new', text: 'Moss' },
          { tag: 'p', text: 'Ink' },
          { tag: 'p', cls: 'new', text: 'Guest' },
        ],
        rules: ['.new { color: navy; }', 'p.new { color: maroon; }'],
        starter: '.new { color: teal; }',
        sample: 'section p.new { color: teal; }',
        goal: ['navy', 'teal', 'ink', 'maroon'],
      },
      action: 'Check colours',
      hint: 'The target is a paragraph with a class. A second paragraph outside the section shares that class.',
      guide: 'Join p to .new with no space. Put section or #room and a space before that pair.',
      worked: 'Try section p.new { color: teal; } or #room p.new { color: teal; }.',
      insight: 'The selector describes a place and a role',
      explain:
        'A space joins an ancestor to a descendant. The p.new part requires both properties on one element. Scoping that rule to the section adds enough weight to beat p.new while leaving the guest print alone.',
    }),
  ],
  reviews: [
    task<Cascade>({
      id: 'both',
      title: 'One element or two?',
      prompt: 'Predict the lines matched directly by p.hot. Select every match.',
      activity: {
        kind: 'cascade',
        mode: 'match',
        group: 'cafe',
        rows: [
          { tag: 'h1', cls: 'hot', text: 'Lunch' },
          ...stalls.slice(1),
          { tag: 'p', text: 'Juice' },
        ],
        rules: ['p.hot { color: navy; }'],
      },
      action: 'Show matches',
      hint: 'Look for a tag and a class on the same element.',
      guide: 'The heading shares the class. Juice has the right tag. Which lines have both?',
      worked: 'Select Noodles and Cocoa.',
      insight: 'Both tests have to pass',
      explain:
        'There is no space between p and .hot. The matched element must be a paragraph and a member of that class.',
    }),
    task<Cascade>({
      id: 'equal',
      title: 'A tie in the kitchen',
      prompt: 'Trace the rules from top to bottom. Predict each colour after the final declaration.',
      activity: {
        kind: 'cascade',
        mode: 'predict',
        group: 'menu',
        rows: stalls,
        rules: [
          '.hot { color: teal; }',
          '#open { color: navy; }',
          '.hot { color: maroon; }',
          'section { color: indigo; }',
        ],
      },
      action: 'Test prediction',
      hint: 'There are two rules with identical selectors. Which line also has a matching ID?',
      guide:
        'The heading inherits the section colour. An ID sets Noodles. Compare the two class rules for Cocoa.',
      worked: 'Choose indigo, navy, maroon.',
      insight: 'A tie and a stronger rule coexist',
      explain:
        'The second .hot rule wins the class tie. The earlier ID still has greater specificity on Noodles. Stalls takes the section’s colour by inheritance.',
    }),
    task<Cascade>({
      id: 'scope',
      title: 'A note outside the box',
      prompt:
        'Which labels does the selector #box .tip match directly? Some appear outside the section.',
      activity: {
        kind: 'cascade',
        mode: 'match',
        group: 'box',
        inside: 2,
        rows: [
          { tag: 'h2', cls: 'tip', text: 'Measure' },
          { tag: 'p', text: 'Cut' },
          { tag: 'p', cls: 'tip', text: 'Fold' },
        ],
        rules: ['#box .tip { color: indigo; }'],
      },
      action: 'Show matches',
      hint: 'Read the closing tag before you decide which lines are in the box.',
      guide:
        'Find class="tip" first. Then check whether each match is inside the element whose ID is box.',
      worked: 'Select Measure alone.',
      insight: 'A space tests ancestry',
      explain:
        'Both Measure and Fold have the class. Only Measure is a descendant of #box. A heading can match this selector just as readily as a paragraph.',
    }),
    task<Cascade>({
      id: 'shared',
      title: 'Colour the container',
      prompt:
        'Use a single rule to turn the title and date indigo. Leave the price teal and the footnote in ink. You can let two lines inherit.',
      activity: {
        kind: 'cascade',
        mode: 'edit',
        group: 'ticket',
        inside: 3,
        rows: [
          { tag: 'h1', text: 'Balloon fair' },
          { tag: 'p', text: 'Friday' },
          { tag: 'p', cls: 'price', text: 'Free' },
          { tag: 'p', text: 'Footnote' },
        ],
        rules: ['.price { color: teal; }'],
        starter: 'p { color: indigo; }',
        sample: '#ticket { color: indigo; }',
        goal: ['indigo', 'indigo', 'teal', 'ink'],
      },
      action: 'Check colours',
      hint: 'What contains the title and date but leaves out the footnote?',
      guide: 'Target the section as a whole. The price has a direct rule already.',
      worked: 'Try #ticket { color: indigo; } or section { color: indigo; }.',
      insight: 'The group can carry a shared default',
      explain:
        'A parent provides a colour its children can inherit. The price has an explicit colour and the footnote has a different parent.',
    }),
  ],
  takeaway:
    'You can target elements, compare competing rules and tell when a colour comes from a parent.',
  bridge: 'How can a button change words on the page after a reader clicks it?',
  deeper:
    'This preview uses real CSS with one inherited property, color. Each lab rule has the same origin, importance and layer. In larger sheets those factors can matter before specificity. Browser developer tools show the rules that match a selected element and which declarations lost.',
}
