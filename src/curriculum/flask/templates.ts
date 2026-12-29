import type { Lesson } from '../../engine/types'
import type { Render } from '../../engine/render'
import { task } from '../task'

const shows: Render['rows'] = [
  ['Drift', 'Dome'],
  ['Tea & sky', 'Pier'],
]
const winter: Render['rows'] = [
  ['Winter', 'Park'],
  ['Spring', 'Garden'],
]
export const templates: Lesson = {
  id: 'templates',
  version: 1,
  minutes: 9,
  afterFeedback: { id: 'preview', reason: 'Try a private preview. What should a later visitor see?' },
  steps: [
    task<Render>({
      id: 'bind',
      role: 'explore',
      title: 'A poster that fills itself',
      prompt:
        'The heading says the word title. Try {{ room }} inside the heading instead. Then make the template use the title from row 2. It should work even if the words in that row change.',
      activity: {
        kind: 'render',
        mode: 'slot',
        rows: shows,
        id: 2,
        submitted: 'Tea',
        tag: 'h1',
        plan: 'skip current',
        starter: 'title',
        use: 'title',
      },
      action: 'Check template',
      hint: 'In the template, double braces mean “look up this name”. The view passes two names to render_template.',
      guide:
        'Use the name on the left of title=read_title(2). Surround it with two opening and two closing braces.',
      worked: 'Write {{ title }}. The template uses Tea & sky for this request.',
      insight: 'The heading now comes from data',
      explain:
        'The Flask view reads a row and passes named values to Jinja. Jinja turns the template into HTML before the browser sees it. Look at the ampersand in the response and in the page.',
    }),
    task<Render>({
      id: 'amp',
      role: 'guide',
      title: 'One symbol, two forms',
      prompt:
        'This view previews a new title with no database update. In HTML text Jinja escapes & as &amp; and < as &lt; here. What will the reader see after the browser interprets the response?',
      activity: {
        kind: 'render',
        mode: 'inspect',
        rows: shows,
        id: 1,
        submitted: 'Art <3 & tea',
        tag: 'p',
        plan: 'skip draft',
        question: 'visible',
      },
      action: 'Show response',
      hint: 'Follow title=draft. The question asks about the reader’s page.',
      guide:
        'The browser reads a character reference such as &lt; as one less-than sign. Both original symbols will appear.',
      worked: 'Enter Art <3 & tea.',
      insight: 'The symbols reach the reader',
      explain:
        'The response contains Art &lt;3 &amp; tea between the tags. The browser treats the characters as text. Row 1 still holds Drift. Rendering alone did not write the draft.',
    }),
    task<Render>({
      id: 'stale',
      version: 2,
      role: 'guide',
      title: 'A receipt for the old sign',
      prompt:
        'The new poster title Tide has been saved. The crew needs a receipt showing the old title, Drift, so they can find the sign to remove. Choose the value to put on that receipt.',
      activity: {
        kind: 'render',
        mode: 'wire',
        rows: shows,
        id: 1,
        submitted: 'Tide',
        tag: 'h1',
        starter: 'save current',
        sample: 'save before',
        fields: [1],
        goal: { saved: 'Tide', shown: 'Drift' },
      },
      action: 'Test view',
      hint: 'Read the view from the top. Which lookup took place before save_title?',
      guide:
        'The draft and the updated row both hold Tide. Look at the value captured on the first line, before the update.',
      worked: 'Choose Earlier lookup. This passes the value named before into the template.',
      insight: 'You kept a snapshot of the old sign',
      explain:
        'The earlier lookup produced a string, Drift. Saving Tide changes the database. It leaves that earlier string intact, so the receipt can still show Drift. A fresh lookup would get Tide.',
    }),
    task<Render>({
      id: 'update',
      role: 'challenge',
      title: 'Publish the winter edit',
      prompt:
        'A gallery needs Snow < Sun in two places. Visitors opening row 1 later must see it, and this response must already show it as text. Keep the second poster unchanged.',
      activity: {
        kind: 'render',
        mode: 'wire',
        rows: winter,
        id: 1,
        submitted: 'Snow < Sun',
        tag: 'h1',
        starter: 'skip before',
        sample: 'save current',
        goal: { saved: 'Snow < Sun', shown: 'Snow < Sun' },
      },
      action: 'Test view',
      hint: 'Test the two goals separately. A preview can change one while leaving the other alone.',
      guide:
        'Store the new title. For the response use the result of a fresh read or the cleaned form value.',
      worked: 'Choose Update this title and Current lookup. Trimmed draft also works in this view.',
      insight: 'Both the immediate and later visits work',
      explain:
        'A committed update changes row 1. The template receives the new title and produces &lt; where the text contains <. The browser shows a literal sign. Row 2 was outside this update.',
    }),
  ],
  reviews: [
    task<Render>({
      id: 'preview',
      title: 'Show it without publishing',
      prompt:
        'Let the editor preview Clouds over the garden. A new visitor must still find Spring in the saved record.',
      activity: {
        kind: 'render',
        mode: 'wire',
        rows: winter,
        id: 2,
        submitted: 'Clouds',
        tag: 'h1',
        starter: 'save current',
        sample: 'skip draft',
        goal: { saved: 'Spring', shown: 'Clouds' },
      },
      action: 'Test view',
      hint: 'The two goals deliberately use different values.',
      guide: 'Skip the write and send the form’s title to the template.',
      worked: 'Choose Read only and Trimmed draft.',
      insight: 'You kept the preview separate',
      explain:
        'A view can combine stored values with unsaved form data. The HTML response lasts in the browser, but reading the row again still returns Spring.',
    }),
    task<Render>({
      id: 'location',
      title: 'Print the room',
      prompt:
        'Visitors need directions. Change the paragraph to use the room from the selected row. Keep the template reusable if another exhibition moves in.',
      activity: {
        kind: 'render',
        mode: 'slot',
        rows: shows,
        id: 1,
        submitted: 'Sunrise',
        tag: 'p',
        plan: 'save before',
        starter: '{{ title }}',
        use: 'room',
      },
      action: 'Check template',
      hint: 'Look at the two named values passed to render_template.',
      guide: 'Use the name attached to read_room. You can leave the view alone.',
      worked: 'Put {{ room }} inside the paragraph.',
      insight: 'The template picked the right field',
      explain:
        'For this request the room name is Dome. Changing a placeholder changes which value appears in the response. It does not change the stored room.',
    }),
    task<Render>({
      id: 'source',
      title: 'Read the response source',
      prompt:
        'A title contains an ampersand and a greater-than sign. Type the exact HTML source between the tags. In this view & becomes &amp; and > becomes &gt;.',
      activity: {
        kind: 'render',
        mode: 'inspect',
        rows: shows,
        id: 1,
        submitted: 'A & B > C',
        tag: 'h1',
        plan: 'save current',
        question: 'html',
      },
      action: 'Inspect source',
      hint: 'Use the new record. Keep the spaces between the letters and symbols.',
      guide:
        'Replace each special character once with its HTML character reference. Leave out the h1 tags.',
      worked: 'Enter A &amp; B &gt; C.',
      insight: 'You predicted the HTML on the wire',
      explain:
        'The database contains the original symbols. The template encodes them for the HTML text context. The browser displays the symbols again.',
    }),
    task<Render>({
      id: 'record',
      title: 'After the screen closes',
      prompt:
        'The editor sees a preview. What exact title will a later database lookup return for the submitted row after this request?',
      activity: {
        kind: 'render',
        mode: 'inspect',
        rows: [
          ['River', 'Dock'],
          ['Rain & mist', 'Hall'],
        ],
        id: 2,
        submitted: 'Sun & fog',
        tag: 'p',
        plan: 'skip draft',
        question: 'saved',
      },
      action: 'Trace storage',
      hint: 'Search the view for the instruction that would change a row.',
      guide:
        'Passing draft to render_template changes the response. Without save_title, row 2 still holds its original title.',
      worked: 'Enter Rain & mist.',
      insight: 'The page and the record can differ',
      explain:
        'The response displays Sun & fog. The row contains Rain & mist. Neither string is stored as its HTML character references in this example.',
    }),
  ],
  takeaway:
    'You can trace data from a record through a view and template to the source and visible page, and repair a stale display.',
  bridge: 'When a result looks wrong, how far back through the system should you look?',
  deeper:
    'Flask normally enables Jinja autoescaping for .html templates. This lab shows plain strings inserted in HTML text. Other contexts such as URLs and scripts have different rules. The helper functions here stand for selecting one database column and committing a parameterised update by ID.',
}
