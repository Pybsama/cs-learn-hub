import type { Lesson } from '../../engine/types'
import type { Related } from '../../engine/join'
import { task } from '../task'

const clubs: Related = {
  parent: 'clubs',
  child: 'events',
  link: 'club',
  left: [
    [3, 'Art'],
    [1, 'Film'],
    [2, 'Ski'],
  ],
  right: [
    [2, 'talk', 1],
    [4, null, 3],
    [6, 'talk', 1],
    [5, 'tour', 3],
  ],
}
const gardens: Related = {
  parent: 'plots',
  child: 'plants',
  link: 'plot',
  left: [
    [4, 'Rock'],
    [1, 'Pond'],
    [2, 'Hill'],
    [3, 'Pond'],
  ],
  right: [
    [2, 'iris', 1],
    [3, 'iris', 3],
    [5, 'fern', 3],
    [4, null, 1],
    [9, 'iris', 1],
  ],
}
export const counts: Lesson = {
  id: 'sql-group',
  version: 1,
  minutes: 9,
  afterFeedback: {
    id: 'cleared',
    reason: 'Try counting bookings. What distinguishes an unused room from an omitted room?',
  },
  steps: [
    task({
      id: 'empty',
      role: 'explore',
      title: 'Did Ski hold an event?',
      prompt:
        'Count real events for each club. Inspect Ski, then change COUNT and watch the Adds column. A real event has a c.id even if its tag is missing. Keep every club.',
      activity: {
        kind: 'aggregate',
        mode: 'edit',
        ...clubs,
        starter: 'left id star any',
        sample: 'left id match any',
        goal: [
          [1, 'Film', 2],
          [2, 'Ski', 0],
          [3, 'Art', 2],
        ],
        fields: [2],
      },
      action: 'Check counts',
      hint: 'A placeholder has no event id. A real event can still have a missing tag.',
      guide:
        'COUNT(*) counts every joined row. COUNT(column) skips NULL in that column. Compare Ski’s missing id with the real but unlabelled event for Art.',
      worked: 'Choose COUNT(c.id).',
      insight: 'An empty club gets a real zero',
      explain:
        'GROUP BY collects rows with the same club id and name. COUNT(c.id) counts non-missing event IDs in each group. Ski stays visible with zero because its sole row came from the left join.',
    }),
    task({
      id: 'names',
      role: 'guide',
      title: 'Two gardens called Pond',
      prompt:
        'Group these plants by individual plot. Two plots share a name. Keep one line for every plot, showing its id, name and number of plants.',
      activity: {
        kind: 'aggregate',
        mode: 'edit',
        ...gardens,
        starter: 'left name match any',
        sample: 'left id match any',
        goal: [
          [1, 'Pond', 3],
          [2, 'Hill', 0],
          [3, 'Pond', 2],
          [4, 'Rock', 0],
        ],
        fields: [1],
      },
      action: 'Separate plots',
      hint: 'Inspect the Pond group. Do all its rows have the same parent id?',
      guide: 'Grouping by name alone combines the plants at plots 1 and 3. A unique id separates them.',
      worked: 'Choose p.id, p.name for the grouping.',
      insight: 'A name can belong to more than one record',
      explain:
        'A group is defined by the values of all its grouping columns together. Matching names alone gave one count of five. Adding the IDs restores two counts, three and two.',
    }),
    task({
      id: 'species',
      role: 'guide',
      title: 'How many kinds grow here?',
      prompt:
        'Predict each count. DISTINCT inside COUNT uses each different non-NULL tag once per group. Inspect plots 1 and 3 separately. Each has an iris.',
      activity: {
        kind: 'aggregate',
        mode: 'predict',
        ...gardens,
        starter: 'left id unique any',
        sample: '1 0 2 0',
        goal: [
          [1, 'Pond', 1],
          [2, 'Hill', 0],
          [3, 'Pond', 2],
          [4, 'Rock', 0],
        ],
      },
      action: 'Check variety',
      hint: 'Cross out all the missing tags and circle one copy of each remaining tag per group.',
      guide:
        'Plot 1 has iris, a missing tag and iris again. Only one kind is named. Plot 3 has two different tags. No HAVING clause removes a group.',
      worked: 'Choose 1, 0, 2 and 0 in id order.',
      insight: 'Repeated tags count once per group',
      explain:
        'DISTINCT applies inside each group. The iris at plot 3 still counts even though plot 1 also has irises. This reports the number of known kinds, which could understate the real variety.',
    }),
    task({
      id: 'tracking',
      version: 2,
      role: 'challenge',
      title: 'Audit the delivery lockers',
      prompt:
        'How many different package tags has each locker seen? Report every locker’s id, name and count. A missing tag tells us nothing about the kind of package. Keep unused lockers in the report.',
      activity: {
        kind: 'aggregate',
        mode: 'edit',
        parent: 'lockers',
        child: 'drops',
        link: 'locker',
        left: [
          [5, 'West'],
          [4, 'East'],
          [7, 'Loft'],
        ],
        right: [
          [6, null, 4],
          [5, 'bag', 5],
          [2, 'bag', 5],
          [9, 'box', 4],
          [8, 'box', 5],
        ],
        starter: 'inner all tag any',
        sample: 'left id unique any',
        goal: [
          [4, 'East', 1],
          [5, 'West', 2],
          [7, 'Loft', 0],
        ],
        fields: [0, 1, 2],
      },
      action: 'Audit lockers',
      hint: 'Consider Loft, the unlabelled East drop and the repeated West tag as three separate tests.',
      guide:
        'Keep the locker side and make a group for each id and name. At West two bags and a box mean two kinds. Count each named tag once per locker.',
      worked: 'Use LEFT JOIN, group by p.id, p.name and choose COUNT(DISTINCT c.tag).',
      insight: 'Your report keeps missing and repeated tags straight',
      explain:
        'The left join keeps Loft with no tag to count. East has one known tag, box. West also counts box and uses bag only once. DISTINCT works inside each locker, so both lockers can count the same tag.',
    }),
  ],
  reviews: [
    task({
      id: 'busy',
      title: 'Find the busy clubs',
      prompt:
        'Keep only clubs with at least two actual events. HAVING tests the count for a group after it is built. Try a threshold and inspect which groups disappear.',
      activity: {
        kind: 'aggregate',
        mode: 'edit',
        ...clubs,
        starter: 'left id match one',
        sample: 'left id match many',
        goal: [
          [1, 'Film', 2],
          [3, 'Art', 2],
        ],
        fields: [3],
      },
      action: 'Filter groups',
      hint: 'Read the count for the whole club before applying the comparison.',
      guide: 'Film and Art each have two events. Both must survive a test that includes exactly two.',
      worked: 'Set HAVING to >= 2.',
      insight: 'You filtered entire groups',
      explain:
        'WHERE limits rows before grouping. HAVING decides which completed groups appear. It can use a count computed from several rows.',
    }),
    task({
      id: 'all',
      title: 'One number for the whole garden',
      prompt:
        'Give one grand total of all plants with a known tag. Count repeated tags separately. Leave out plants without a tag.',
      activity: {
        kind: 'aggregate',
        mode: 'edit',
        ...gardens,
        starter: 'left name unique any',
        sample: 'left all tag any',
        goal: [[4]],
        fields: [1, 2],
      },
      action: 'Get total',
      hint: 'A grand total combines groups. The word “known” tells you which column to count.',
      guide:
        'Use one group for the entire result and count each non-missing tag. A repeated iris still represents a plant.',
      worked: 'Choose One total and COUNT(c.tag).',
      insight: 'One result across many plots',
      explain:
        'An aggregate query without GROUP BY can summarise the whole input. Four real plants have tags. The fifth has NULL and makes no contribution to COUNT(c.tag).',
    }),
    task({
      id: 'cleared',
      title: 'Schedule unused rooms',
      prompt:
        'List only rooms without a booking. Keep room id, name and a count of zero. Each booking has an id. Some have no tag.',
      activity: {
        kind: 'aggregate',
        mode: 'edit',
        parent: 'rooms',
        child: 'visits',
        link: 'room',
        left: [
          [1, 'Sky'],
          [2, 'Sea'],
          [3, 'Sun'],
          [4, 'Moon'],
        ],
        right: [
          [3, null, 2],
          [1, 'class', 4],
        ],
        starter: 'inner id star many',
        sample: 'left id match empty',
        goal: [
          [1, 'Sky', 0],
          [3, 'Sun', 0],
        ],
        fields: [0, 2, 3],
      },
      action: 'Find rooms',
      hint: 'First make sure the empty rooms exist in the joined input.',
      guide:
        'Use a left join and count actual visit IDs. Inspect Sky before keeping only groups whose count equals zero.',
      worked: 'Use LEFT JOIN, COUNT(c.id) and HAVING = 0.',
      insight: 'You turned absence into a useful list',
      explain:
        'The placeholder marks an unmatched room. A count of real IDs turns it into zero. The final group test then keeps just those rooms. Sea has an unlabelled visit. Counting tags would wrongly mark Sea as free.',
    }),
    task({
      id: 'omit',
      title: 'Is a missing row a zero?',
      prompt:
        'Predict the printed groups. COUNT(c.tag) skips missing tags. HAVING keeps counts of at least two. Choose Omitted for a group that never reaches the final result.',
      activity: {
        kind: 'aggregate',
        mode: 'predict',
        ...clubs,
        starter: 'left id tag many',
        sample: '2 - -',
        goal: [[1, 'Film', 2]],
      },
      action: 'Check groups',
      hint: 'Make two passes. Count first, then test each count.',
      guide:
        'Film has two named events. Ski has no tags. Art has only one known tag. Which count passes >= 2?',
      worked: 'Choose 2 for Film and Omitted for Ski and Art.',
      insight: 'A filtered group is absent from the report',
      explain:
        'Before HAVING, Ski has zero and Art has one. Neither passes the threshold. A missing row in the final result can hide several different counts.',
    }),
  ],
  takeaway:
    'You can group joined records, choose what counts and filter a report without confusing missing data with a zero.',
  bridge: 'If a rule uses a count to make a decision, where might it go wrong?',
  deeper:
    'A row with a NULL value in one field is still a row. COUNT(*) includes it. COUNT(expression) ignores missing results of that expression. A report is easier to check when you state the unit first, such as deliveries per locker or distinct tags per plot.',
}
