import type { Lesson } from '../../engine/types'
import type { Visits } from '../../engine/visits'
import { task } from '../task'

export const state: Lesson = {
  id: 'state',
  version: 1,
  minutes: 9,
  afterFeedback: {
    id: 'reset',
    reason: 'Watch two visitors as one starts a fresh session. Which settings should survive?',
  },
  steps: [
    task<Visits>({
      id: 'forecast',
      role: 'explore',
      title: 'Will it still be raining?',
      prompt:
        'Two versions of a weather page start at Sun. One keeps a choice only while answering a request. The other keeps it for that browser’s session. Make their replies disagree in two requests.',
      activity: {
        kind: 'visits',
        mode: 'probe',
        fields: [{ name: 'Sky', initial: 'Sun' }],
        commands: ['Mira sets Snow', 'Jo sets Rain', 'Mira reads', 'Jo reads'],
        compare: ['local', 'session'],
        limit: 2,
        sample: ['Mira sets Snow', 'Mira reads'],
      },
      action: 'Compare replies',
      hint: 'First make a change. A reply to the same request cannot tell you yet whether it lasted.',
      guide: 'Return using the browser that made the change. Each browser has its own session here.',
      worked: 'Let Mira set Snow, then let Mira read. One server replies Sun, the other Snow.',
      insight: 'A return visit makes the difference visible',
      explain:
        'A local variable belongs to one call of the view. The next request starts again. A session keeps a value available across requests from the same browser here. Jo can perform the same test.',
    }),
    task<Visits>({
      id: 'tunes',
      role: 'guide',
      title: 'Give each browser a tune',
      prompt:
        'Mira picks Jazz. The next visit should keep it for Mira and leave Jo in Quiet. Compare all three storage choices. Inspect a request number to look at what survived.',
      activity: {
        kind: 'visits',
        mode: 'place',
        fields: [{ name: 'Tune', initial: 'Quiet' }],
        trips: [
          [0, 0, 'Jazz'],
          [0, 0],
          [1, 0],
        ],
        starter: 'shared',
        sample: 'session',
        expect: ['Jazz', 'Quiet'],
      },
      action: 'Check storage',
      hint: 'The page has one shared database row per field. A change there reaches both visitors.',
      guide:
        'This request forgets too soon. Shared row lets Jo hear Jazz too. Try the choice tied to each browser.',
      worked:
        'Use Browser session. Mira sends the same session information again. Jo begins separately.',
      insight: 'Each session remembers its own value',
      explain:
        'A server can use session data with a request to recognise a previous choice. Here each browser has a different session. Two tabs in one browser can share a session. A session alone cannot establish who is using the browser.',
    }),
    task<Visits>({
      id: 'counter',
      role: 'guide',
      title: 'Is the kiosk open?',
      prompt:
        'Both browsers read a single shared row called Door. Follow the requests from the top. What comes back on each GET, including the one from a fresh session?',
      activity: {
        kind: 'visits',
        mode: 'predict',
        fields: [{ name: 'Door', initial: 'Open' }],
        plan: 'shared',
        trips: [
          [0, 0, 'Shut'],
          [1, 0],
          [1, 0, 'Open'],
          [0, 0],
          [1, 0, undefined, true],
        ],
      },
      action: 'Trace visits',
      hint: 'On each POST, cross out the old value and keep the new one. GET only reads.',
      guide:
        'Jo reads after Mira closes the kiosk. Jo then reopens it. A fresh session leaves the shared row alone.',
      worked: 'Enter Shut Open Open.',
      insight: 'The last write is visible to both',
      explain:
        'The shared row belongs to the kiosk, so it survives a fresh browser session. A database can also store separate records if the application uses different keys. This example deliberately uses one.',
    }),
    task<Visits>({
      id: 'theatre',
      role: 'challenge',
      title: 'One show, two visitors',
      prompt:
        'Design storage for a theatre. Each browser keeps its own captions setting. Both see the current show. A greeting lasts only for the request that supplied it. Make all the replies work together.',
      activity: {
        kind: 'visits',
        mode: 'place',
        fields: [
          { name: 'Captions', initial: 'Off' },
          { name: 'Show', initial: 'Dusk' },
          { name: 'Greeting', initial: 'Hello' },
        ],
        trips: [
          [0, 0, 'On'],
          [1, 1, 'Dawn'],
          [0, 2, 'Hey'],
          [0, 2],
          [1, 0],
          [0, 0],
          [0, 1],
          [1, 1],
        ],
        starter: 'shared local session',
        sample: 'session shared local',
        expect: ['Hello', 'Off', 'On', 'Dawn', 'Dawn'],
      },
      action: 'Check storage',
      hint: 'For each field ask two questions. Does it last until a later request? Can a different browser read it?',
      guide:
        'Only one field should disappear on the next GET. Of the other two, only Show should travel between browsers.',
      worked: 'Use Browser session for Captions, Shared row for Show and This request for Greeting.',
      insight: 'Each value has a reason to live where it does',
      explain:
        'The page can use several kinds of state at once. Captions return for the same browser. The show is a shared fact. The greeting is local to one response. Testing both browsers catches mistakes a single visit would miss.',
    }),
  ],
  reviews: [
    task<Visits>({
      id: 'split',
      title: 'Prove the pages disagree',
      prompt:
        'Compare a session-backed colour with a shared colour. Produce a different read on the two servers. Either browser can go first.',
      activity: {
        kind: 'visits',
        mode: 'probe',
        fields: [{ name: 'Colour', initial: 'Blue' }],
        commands: ['Mira sets Red', 'Mira reads', 'Jo sets Green', 'Jo reads'],
        compare: ['session', 'shared'],
        limit: 3,
        sample: ['Jo sets Green', 'Mira reads'],
      },
      action: 'Compare replies',
      hint: 'A browser that writes and then reads its own choice might see no difference.',
      guide: 'After a change, ask the other browser to read without making its own change.',
      worked:
        'Let Jo set Green and Mira read. The session replies Blue and the shared row replies Green.',
      insight: 'A second browser exposes the difference',
      explain:
        'The same input history can reveal different designs. A test that observes both designs giving the same answer has not yet separated them.',
    }),
    task<Visits>({
      id: 'reset',
      title: 'A new session for just one',
      prompt:
        'Mira starts a fresh session at the marked request. Jo continues in the original session. Predict each GET result for their saved maps.',
      activity: {
        kind: 'visits',
        mode: 'predict',
        fields: [{ name: 'Map', initial: 'Park' }],
        plan: 'session',
        trips: [
          [0, 0, 'Lake'],
          [1, 0, 'Hill'],
          [0, 0],
          [0, 0, undefined, true],
          [1, 0],
          [0, 0],
        ],
      },
      action: 'Trace visits',
      hint: 'Keep one note per browser. Clear only the marked one.',
      guide: 'Mira first gets Lake. The fresh visit starts at the default. Jo has not changed sessions.',
      worked: 'Enter Lake Park Hill Park.',
      insight: 'The other session still has its map',
      explain:
        'A fresh session here carries no choices from the previous one. Separate browsers can have different state even when visiting the same URL.',
    }),
    task<Visits>({
      id: 'scoreboard',
      title: 'An edit everyone should see',
      prompt:
        'A workshop page shows the same studio room to every visitor, including someone starting fresh. A temporary preview must disappear on the next request. Choose a home for each value.',
      activity: {
        kind: 'visits',
        mode: 'place',
        fields: [
          { name: 'Room', initial: 'Barn' },
          { name: 'Preview', initial: 'None' },
        ],
        trips: [
          [1, 0, 'Pier'],
          [0, 1, 'Draft'],
          [0, 0],
          [0, 1],
          [1, 0, undefined, true],
        ],
        starter: 'session shared',
        sample: 'shared local',
        expect: ['Pier', 'None', 'Pier'],
      },
      action: 'Check storage',
      hint: 'Think about who has to see the updated room and when.',
      guide:
        'The room survives both a visitor switch and a fresh session. The preview must not even last for Mira.',
      worked: 'Use Shared row for Room and This request for Preview.',
      insight: 'A temporary view leaves the record alone',
      explain:
        'One shared row lets everyone read the same update. A local preview can be computed from the form data and left out of storage.',
    }),
    task<Visits>({
      id: 'cross',
      title: 'Two changes at a time',
      prompt:
        'A library remembers a font for each browser and shares one notice. Read the two fields separately and predict every GET.',
      activity: {
        kind: 'visits',
        mode: 'predict',
        fields: [
          { name: 'Font', initial: 'Small' },
          { name: 'Notice', initial: 'Open' },
        ],
        plan: 'session shared',
        trips: [
          [1, 0, 'Large'],
          [0, 1, 'Quiet'],
          [0, 0],
          [1, 1],
          [1, 0],
          [0, 1, undefined, true],
        ],
      },
      action: 'Trace visits',
      hint: 'Draw two Font boxes and a single Notice box.',
      guide: 'Only Jo changed the font. Both can see the notice, even after a fresh visit.',
      worked: 'Enter Small Quiet Large Quiet.',
      insight: 'A request can combine different lifetimes',
      explain:
        'A shared update can reach a new visitor. A session value is tied to a specific continuing session. Each GET in this example reads one field.',
    }),
  ],
  takeaway:
    'You can decide which changes should disappear, follow one browser or be shared across visits.',
  bridge: 'If the right value is stored, how could the page still show an old one?',
  deeper:
    'Flask normally keeps session data in a signed cookie sent by the browser. A session can end or be replaced, and different people can share one browser. These examples use isolated test visitors. The shared record models one database row per setting, while a local variable lasts through a single call here.',
}
