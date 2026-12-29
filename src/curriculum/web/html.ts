import type { Lesson } from '../../engine/types'
import type { Markup } from '../../engine/markup'
import { task, type Exercise } from '../task'

function page({
  starter,
  sample,
  swap,
  alternatives,
  ...e
}: Omit<Exercise<Markup>, 'activity' | 'action' | 'worked'> & Omit<Markup, 'kind'>) {
  return task({
    ...e,
    action: 'Check page',
    worked: `One way is ${sample}`,
    activity: { kind: 'markup', starter, sample, swap, alternatives },
  })
}
export const html: Lesson = {
  id: 'html',
  version: 1,
  minutes: 8,
  afterFeedback: {
    id: 'recipe',
    reason: 'Give a recipe a meaningful structure. What makes the steps an ordered list?',
  },
  steps: [
    page({
      id: 'heading',
      role: 'explore',
      title: 'Which line is the title?',
      prompt:
        'Give Moon market a top-level heading. Try the tag buttons and watch both the page and the HTML change. Keep the second line as a paragraph.',
      starter: '<p>Moon market</p>\n<p>Open after sunset.</p>',
      sample: '<h1>Moon market</h1>\n<p>Open after sunset.</p>',
      swap: ['p', 'strong', 'h1', 'h2'],
      hint: 'Try each option on the first line. Check the name of its role under the preview.',
      guide: 'The h stands for heading. The number is its level. The p stands for paragraph.',
      insight: 'The title has a role',
      explain:
        'HTML marks what the words mean. A pair of tags like <h1> and </h1> makes a heading that readers can navigate to. Making words bold alone would miss that structure.',
    }),
    page({
      id: 'inside',
      role: 'guide',
      title: 'Put the stalls inside',
      prompt:
        'Move the closing </main> tag so the main content includes the entire notice. Turn Stalls into a level-two heading below the title. Edit the HTML directly.',
      starter: '<main>\n  <h1>Moon market</h1>\n</main>\n<p>Stalls</p>\n<p>Tea and prints.</p>',
      sample: '<main>\n  <h1>Moon market</h1>\n  <h2>Stalls</h2>\n  <p>Tea and prints.</p>\n</main>',
      hint: 'Indenting a line can help you see a group. Only the tags change which elements are inside it.',
      guide: 'Cut </main> and put it after the final </p>. Change both p tags around Stalls to h2 tags.',
      insight: 'One region contains the whole notice',
      explain:
        'The main element is the parent of all three elements. The browser reads that nesting even when you remove the line breaks. A heading level describes its place in the outline.',
    }),
    page({
      id: 'clue',
      role: 'guide',
      title: 'Hide a little clue',
      prompt:
        'Make a clue you can open. Wrap the last two lines in <details> and turn Show clue into its <summary> label. Open it in the preview. Try the separate button too.',
      starter: '<button>Ring bell</button>\n<p>Show clue</p>\n<p>Find the yellow kite.</p>',
      sample:
        '<button>Ring bell</button>\n<details>\n  <summary>Show clue</summary>\n  <p>Find the yellow kite.</p>\n</details>',
      hint: 'The button sends an action to this preview. A different control can hide and reveal content all by itself.',
      guide:
        'Start <details> before Show clue. Replace its p pair with summary. Close details after the clue paragraph.',
      insight: 'The browser can handle this interaction',
      explain:
        'Details groups a summary with content to reveal. Try focusing the label and pressing Space. An ordinary button also supports keyboard activation, but needs an action like the preview’s message to do something here.',
    }),
    page({
      id: 'audio',
      role: 'challenge',
      title: 'Can a listener start it?',
      prompt:
        'Repair a music player. Keep one main region. Use its top-level heading for Night waves and make Play a real button with the whole label inside. Try it with Enter or a tap.',
      starter: '<main>\n  <strong>Night waves</strong>\n  <span>Play</span>\n</main>',
      sample: '<main>\n  <h1>Night waves</h1>\n  <button>Play</button>\n</main>',
      hint: 'The player needs a control you can reach by pressing Tab. Test the current page.',
      guide:
        'Replace the pair marking importance with a heading. Replace both span tags with the tag used for Ring bell.',
      insight: 'A keyboard can reach the control',
      explain:
        'A span groups text. A button has focus and activation built in, and its text supplies an accessible name. The preview reports the action. A player would connect it to audio.',
    }),
  ],
  reviews: [
    page({
      id: 'sign',
      title: 'Untangle the sign',
      prompt:
        'The words High tide belong in a level-one heading. Keep the warning inside the same main region as a separate paragraph. Repair the tangled tags.',
      starter: '<main>\n<h1>High tide</main>\n<p>Use the bridge.</p>\n</h1>',
      sample: '<main><h1>High tide</h1><p>Use the bridge.</p></main>',
      hint: 'Follow the opening tags until the first closing tag. Which element opened last?',
      guide: 'The title needs </h1>. Move </main> to the end, outside the paragraph.',
      insight: 'Every tag closes its own group',
      explain:
        'The browser can try to repair malformed HTML. This lab asks you to spell out the nesting so the result is predictable.',
    }),
    page({
      id: 'recipe',
      title: 'A recipe with an order',
      prompt:
        'Make a numbered list using <ol> as its container and <li> for each step. Keep the heading outside the list.',
      starter: '<h1>Orange ice</h1>\n<div>Squeeze</div>\n<div>Freeze</div>',
      sample: '<h1>Orange ice</h1><ol><li>Squeeze</li><li>Freeze</li></ol>',
      hint: 'The order matters for this recipe. Let the browser provide the numbers.',
      guide:
        'Use an opening ol after the heading and a closing ol after the last step. Replace each div pair with li.',
      insight: 'Two items share an ordered list',
      explain:
        'The list tells a reader that the steps belong together and their sequence matters. Moving an item also updates its number.',
    }),
    page({
      id: 'shelf',
      title: 'What belongs together?',
      prompt:
        'Group both supplies in one unordered list. Use one list item per supply. Keep the heading and button separate from the list.',
      starter: '<h1>Print kit</h1>\n<p>Paper</p>\n<p>Ink</p>\n<button>Pack</button>',
      sample: '<h1>Print kit</h1><ul><li>Paper</li><li>Ink</li></ul><button>Pack</button>',
      hint: 'A paragraph per supply looks like a series. Give the series its own structure.',
      guide: 'Nest two li elements inside ul. Close the list before the control.',
      insight: 'The pack button stays outside the supplies',
      explain:
        'An unordered list makes the group and its items explicit without giving them a required sequence. A separate button can act on the whole kit.',
    }),
    page({
      id: 'trail',
      title: 'Keep the answer hidden',
      prompt:
        'Keep the existing heading. Label the disclosure with Guess the bird. Hide the paragraph and its button together until the reader opens it.',
      starter:
        '<h1>Forest quiz</h1>\n<details>\n  <summary>Guess the bird</summary>\n</details>\n<p>Owl</p>\n<span>Hear it</span>',
      sample:
        '<h1>Forest quiz</h1><details><summary>Guess the bird</summary><p>Owl</p><button>Hear it</button></details>',
      hint: 'Try opening and closing the disclosure. Which elements stay visible all the time?',
      guide: 'Move the closing details tag to the end. Make Hear it a native control.',
      insight: 'Opening one group reveals both parts',
      explain:
        'The summary controls the other contents of its parent details. Closing the group also takes the hidden button out of the normal tab order.',
    }),
  ],
  takeaway: 'You can give words a role, nest elements and make an action reachable with a keyboard.',
  bridge: 'Can two headings have the same role and different colours?',
  deeper:
    'HTML describes structure. Browsers parse it into a tree called the Document Object Model, or DOM. This lab edits the inside of a page and requires closing tags for every supported element. Full HTML has more elements, attributes, optional end tags and recovery rules. Inspect a favourite site’s headings and buttons with your browser tools.',
}
