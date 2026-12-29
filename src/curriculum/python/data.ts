import { task } from '../task'
import type { Lesson } from '../../engine/types'

export const pyData: Lesson = {
  id: 'py-data',
  version: 1,
  minutes: 9,
  afterFeedback: {
    id: 'trips',
    reason: 'Try a different tally. What should a repeated key add this time?',
  },
  steps: [
    task({
      id: 'watch',
      role: 'explore',
      title: 'Did the gull come back?',
      prompt:
        'Count sightings by bird, one per row. The gull should have two. Pause at row 3. Try changing “Previous amount” to see how the dictionary d can remember a total for each name.',
      activity: {
        kind: 'pyData',
        mode: 'ledger',
        columns: ['bay', 'bird', 'n'],
        rows: [
          ['E', 'gull', 3],
          ['W', 'tern', 1],
          ['W', 'gull', 2],
        ],
        starter: '1 zero 1',
        goal: { gull: 2, tern: 1 },
        sample: '1 get 1',
      },
      action: 'Check tally',
      hint: 'A key is the name of an entry. If the bird name returns, its earlier entry should still count.',
      guide:
        'The first gull has no entry. d.get(key, 0) reads an existing total and gives you 0 if the name is new. Add 1 per sighting. The n column counts individual birds.',
      worked: 'Choose bird, d.get(key, 0) and 1.',
      insight: 'The second gull builds on the first',
      explain:
        'The loop takes one row from the list log and gives each column a name. d starts empty. Python uses the key “gull” to find the same entry on rows 1 and 3, even though the bay changed.',
    }),
    task({
      id: 'excerpt',
      role: 'guide',
      title: 'Save the middle of a trip',
      prompt:
        'A list keeps stops in travel order. Make a slice, a new list containing only Bay, Oak and Elm in that order. In items[start:stop] the first position is 0.',
      activity: {
        kind: 'pyData',
        mode: 'slice',
        values: ['Inn', 'Bay', 'Oak', 'Elm', 'End'],
        starter: '0:3',
        sample: '1:4',
        goal: 'Bay Oak Elm',
      },
      action: 'Read the slice',
      hint: 'Watch which position gets left out when you change the second number.',
      guide:
        'Bay is at position 1 and Elm is at 3. Just like range, the slice stops before the second number.',
      worked: 'Use 1:4. Another answer is 1:-1 because −1 points to the final stop.',
      insight: 'Three stops, in the same order',
      explain:
        'Slicing a list produces a new list. It leaves the original order intact. A stop of 4 leaves out position 4. Negative positions count back from the end, beginning at −1.',
    }),
    task({
      id: 'fares',
      role: 'guide',
      title: 'Turn tickets into fares',
      prompt:
        'items lists ticket types in order. d stores the price for each type. Skip the first ticket, then follow the remaining keys. What prices print?',
      activity: {
        kind: 'pyData',
        mode: 'lookup',
        values: ['A', 'B', 'B', 'A'],
        prices: { A: 5, B: 2 },
        starter: '1:',
        sample: '2 2 5',
      },
      action: 'Check fares',
      hint: 'An empty stop in this forward slice means go to the end.',
      guide:
        'items[1:] gives B, B, A. For each key, print d[key]. Look up B twice because it appears twice.',
      worked: 'Enter 2 2 5.',
      insight: 'You followed positions to keys',
      explain:
        'The list can repeat a ticket type. The dictionary holds one price per key. Changing just d["B"] would change the printed price for both B tickets.',
    }),
    task({
      id: 'festival',
      role: 'challenge',
      title: 'Plan a festival sound check',
      prompt:
        'Each row is one performance. A band can move between stages. Build a dictionary of total minutes per stage so the sound crew can plan its shifts.',
      activity: {
        kind: 'pyData',
        mode: 'ledger',
        columns: ['act', 'stage', 'mins'],
        rows: [
          ['Sun', 'Sea', 8],
          ['Map', 'Hill', 6],
          ['Sun', 'Hill', 4],
          ['Ink', 'Sea', 7],
        ],
        starter: '0 zero 1',
        goal: { Sea: 15, Hill: 10 },
        sample: '1 get n',
      },
      action: 'Test schedule',
      hint: 'Which name stays the same for two shows that need the same crew?',
      guide:
        'Sea needs 8 minutes from Sun and 7 from Ink. Read the accumulated minutes for Sea before adding the next duration.',
      worked: 'Choose stage, d.get(key, 0) and mins.',
      insight: 'The schedule follows the crews',
      explain:
        'The list preserves performance order. The dictionary combines distant entries under a stage name. Adding minutes gives Sea 15 and Hill 10, even though both stages host two shows.',
    }),
  ],
  reviews: [
    task({
      id: 'missing',
      title: 'Repair the first delivery',
      prompt:
        'The dictionary begins empty. Repair this program so it totals all boxes for each shop, even on a shop’s first order.',
      activity: {
        kind: 'pyData',
        mode: 'ledger',
        columns: ['shop', 'item', 'boxes'],
        rows: [
          ['Lin', 'tea', 1],
          ['Kai', 'tea', 3],
          ['Lin', 'oil', 4],
        ],
        starter: '0 read n',
        goal: { Lin: 5, Kai: 3 },
        sample: '0 get n',
      },
      action: 'Check orders',
      hint: 'The program tries to read a value before writing it for the first time.',
      guide:
        'An absent key makes d[key] raise KeyError. Arrange a default that applies only when the key is absent.',
      worked: 'Choose shop, d.get(key, 0) and boxes.',
      insight: 'The first and later orders both work',
      explain:
        'The default is a value returned by get. The later assignment creates or updates the dictionary entry. Returning a default by itself never inserts a key.',
    }),
    task({
      id: 'reverse',
      title: 'Replay just the ending',
      prompt:
        'Show the last three clips in reverse order. A third part in a slice sets the step, so start:stop:-1 goes backwards.',
      activity: {
        kind: 'pyData',
        mode: 'slice',
        values: ['A', 'B', 'C', 'D', 'E'],
        starter: '2:',
        sample: '4:1:-1',
        goal: 'E D C',
      },
      action: 'Test replay',
      hint: 'Check the position just before the earliest clip you want.',
      guide: 'Start at index 4 and move by −1. Include index 2 but stop before index 1.',
      worked: 'Use 4:1:-1. You could also use -1:1:-1.',
      insight: 'The stop works in either direction',
      explain:
        'Positions 4, 3 and 2 are visited. The step sets the direction. A positive step starting at 4 with a stop of 1 would leave the slice empty.',
    }),
    task({
      id: 'batches',
      title: 'Price alternate batches',
      prompt:
        'A quality tester buys one item from every other batch, starting at the first. Read the slice and predict each price.',
      activity: {
        kind: 'pyData',
        mode: 'lookup',
        values: ['X', 'Y', 'Z', 'Y', 'X'],
        prices: { Z: 8, Y: 4, X: 3 },
        starter: '::2',
        sample: '3 8 3',
      },
      action: 'Check prices',
      hint: 'A step of 2 visits alternate list positions.',
      guide:
        'The tester reads positions 0, 2 and 4. Use each letter as a key even when the dictionary displays its entries in a different order.',
      worked: 'Enter 3 8 3.',
      insight: 'The list controls visit order',
      explain:
        'The loop visits X, Z and X. The first key shown in the dictionary happens to be Z, but that gives Z no special role in a lookup.',
    }),
    task({
      id: 'trips',
      title: 'Count trips, regardless of load',
      prompt:
        'A ferry log records a route, a captain and a passenger count. How many trips did each route make? Build a tally that counts even the quiet trips.',
      activity: {
        kind: 'pyData',
        mode: 'ledger',
        columns: ['route', 'pilot', 'people'],
        rows: [
          ['A', 'Kim', 6],
          ['A', 'Lee', 2],
          ['B', 'Kim', 8],
          ['B', 'Kim', 1],
          ['A', 'Lee', 2],
        ],
        starter: '1 get n',
        goal: { A: 3, B: 2 },
        sample: '0 get 1',
      },
      action: 'Count trips',
      hint: 'What does a single row represent?',
      guide: 'Group by route. Each row is one trip regardless of how many people travelled.',
      worked: 'Choose route, d.get(key, 0) and 1.',
      insight: 'A tally depends on its unit',
      explain:
        'The same row can contribute one trip or several passengers. The key decides which group to update. The increment decides what you are measuring.',
    }),
  ],
  takeaway:
    'You can slice a list by position, use its items as keys and maintain separate totals in a dictionary.',
  bridge: 'What happens when a person types a quantity as text?',
  deeper:
    'A list supports order and repeated items. A dictionary maps each distinct key to one current value. Python dictionaries keep insertion order and use hashing to locate keys. Updating a key replaces its value without moving it to the end.',
}
