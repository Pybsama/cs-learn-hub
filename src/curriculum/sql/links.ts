import type { Lesson } from '../../engine/types'
import type { Related } from '../../engine/join'
import { task } from '../task'
const dock: Related = {
  parent: 'bays',
  child: 'loads',
  link: 'bay',
  left: [
    [2, 'Sea'],
    [4, 'Pine'],
    [6, 'Oak'],
  ],
  right: [
    [2, 'ice', 4],
    [1, 'oil', 2],
    [3, 'tea', 4],
  ],
}
const groups: Related = {
  parent: 'clubs',
  child: 'events',
  link: 'club',
  left: [
    [3, 'Film'],
    [1, 'Art'],
    [2, 'Ski'],
  ],
  right: [
    [2, 'talk', 3],
    [4, 'tour', 1],
    [1, 'play', 3],
    [3, 'walk', 1],
  ],
}
export const links: Lesson = {
  id: 'sql-join',
  version: 1,
  minutes: 8,
  afterFeedback: {
    id: 'ice',
    reason: 'Try a cargo report. Which bays should survive when no delivery matches?',
  },
  steps: [
    task({
      id: 'unload',
      role: 'explore',
      title: 'Where should the cargo go?',
      prompt:
        'Match each load to a bay. A load has its own id, but its bay column points to an id in bays. Can two loads point to the same place?',
      activity: { kind: 'join', mode: 'pairs', ...dock, sample: '4 2 4' },
      action: 'Check links',
      hint: 'The first load has two numbers. Only one names the bay.',
      guide:
        'Ice has load id 2, but its bay value is 4. Look for 4 in the left table. Repeat with the other loads.',
      worked: 'Link ice to Pine, oil to Sea and tea to Pine.',
      insight: 'Two loads found the same bay',
      explain:
        'A primary key uniquely identifies a row. Here each table uses its own id. A foreign key points to the other table. The bay value 4 can appear on many loads, even though Pine has just one row.',
    }),
    task({
      id: 'manifest',
      role: 'guide',
      title: 'Make the delivery list',
      prompt:
        'Ask SQL to make those same pairs. The names p and c stand for the parent and child tables. INNER JOIN returns a row for every pair that passes ON. Follow Pine and check both deliveries.',
      activity: {
        kind: 'join',
        mode: 'build',
        ...dock,
        fields: [1],
        starter: 'inner id all',
        sample: 'inner link all',
        target: [
          [2, 1],
          [4, 2],
          [4, 3],
        ],
      },
      action: 'Check deliveries',
      hint: 'An id identifies a record only inside its own table.',
      guide: 'Read p.id as the id of a bay. Which column on the load side points to it?',
      worked: 'Match p.id = c.bay.',
      insight: 'One test found all the pairs',
      explain:
        'ON compares keys. The same Pine row matches twice. An inner join leaves out Oak because no load points there. AS supplies the short table names used in the query.',
    }),
    task({
      id: 'empty',
      role: 'guide',
      title: 'An empty bay still needs a sign',
      prompt:
        'The query now uses LEFT JOIN. It keeps every parent, including one with no loads. Decide what the query returns for Oak. NULL means a missing value.',
      activity: {
        kind: 'join',
        mode: 'trace',
        ...dock,
        starter: 'left link all',
        focus: 6,
        sample: '0',
      },
      action: 'Check sign',
      hint: 'Look down the bay column for 6.',
      guide:
        'There is no match for id 6. Oak is on the left, which this join promises to keep. What could stand in for the missing tag?',
      worked: 'Choose One NULL row.',
      insight: 'Oak stays in the result',
      explain:
        'LEFT JOIN creates one result row for Oak with a missing tag. It does not add a load to the source table. A warehouse can now tell the difference between an empty bay and an omitted bay.',
    }),
    task({
      id: 'programme',
      role: 'challenge',
      title: 'Publish the club programme',
      prompt:
        'Produce one row per event, including the right club name. Give each club with no events one row with a missing tag. The id of an event can coincide with an unrelated club id.',
      activity: {
        kind: 'join',
        mode: 'build',
        ...groups,
        starter: 'inner id all',
        sample: 'left link all',
        target: [
          [1, 3],
          [1, 4],
          [2, null],
          [3, 1],
          [3, 2],
        ],
      },
      action: 'Check programme',
      hint: 'Follow Art first. Find the column that identifies the host, then check Ski.',
      guide:
        'Art has club id 1. Its events have club 1. Ski has no events, so a query that keeps only matched pairs cannot print the whole programme.',
      worked: 'Choose LEFT JOIN and p.id = c.club.',
      insight: 'No club disappears',
      explain:
        'Both Art and Film have two events, so each name appears twice. Ski has a single placeholder. One row per club would require combining rows after the join.',
    }),
  ],
  reviews: [
    task({
      id: 'unknown',
      title: 'A parcel with no owner',
      prompt:
        'Link the parcels to the right owners. A NULL under owner means it has not been assigned. Leave that parcel unlinked.',
      activity: {
        kind: 'join',
        mode: 'pairs',
        parent: 'owners',
        child: 'parcels',
        link: 'owner',
        left: [
          [3, 'Ada'],
          [2, 'Jin'],
        ],
        right: [
          [2, 'kite', null],
          [3, 'bag', 2],
          [9, 'bell', 3],
        ],
        sample: '- 2 3',
      },
      action: 'Check owners',
      hint: 'A parcel id is never evidence of its owner.',
      guide:
        'The kite’s owner field is NULL. The bag’s owner field is 2. Read the owner id of the bell the same way.',
      worked: 'Choose No link, Jin and Ada.',
      insight: 'You kept unknown data unknown',
      explain:
        'A foreign key can allow NULL when the relationship is optional. Without an owner value there is no equality match to follow.',
    }),
    task({
      id: 'many',
      title: 'One club, how many lines?',
      prompt:
        'Select every tag row that appears for Film. The query can use the same club more than once.',
      activity: {
        kind: 'join',
        mode: 'trace',
        ...groups,
        starter: 'inner link all',
        focus: 3,
        sample: '1 2',
      },
      action: 'Check tags',
      hint: 'The club table is in a different order from the event table.',
      guide: 'Film is club 3. Read the club column of every event, even after you find one match.',
      worked: 'Choose talk and play.',
      insight: 'Each match contributes a row',
      explain:
        'Both events refer to Film. The event with id 3 refers to Art instead. A join retains all matching pairs unless another operation combines or removes them.',
    }),
    task({
      id: 'ice',
      title: 'Keep every bay on the ice report',
      prompt:
        'Show only ice deliveries, but keep every bay, even a bay that received other cargo. Try the tag condition in ON and in WHERE. Which keeps a missing tag for Sea?',
      activity: {
        kind: 'join',
        mode: 'build',
        ...dock,
        fields: [2],
        filter: 'ice',
        starter: 'left link where',
        sample: 'left link on',
        target: [
          [2, null],
          [4, 2],
          [6, null],
        ],
      },
      action: 'Test report',
      hint: 'WHERE checks the rows that survive the join. ON decides which pairs match in the first place.',
      guide:
        'If the tag test happens during matching, Sea has no ice match. The left join can then keep a placeholder for Sea. Testing after the join discards its oil row.',
      worked: 'Place the tag condition in ON.',
      insight: 'The timing of the test matters',
      explain:
        'ON limits the candidate pairs. LEFT JOIN supplies a missing side where needed. A later WHERE c.tag = “ice” would also remove the placeholders because NULL does not make that comparison true.',
    }),
    task({
      id: 'only',
      title: 'An invitation list',
      prompt:
        'Only clubs with scheduled events get invitations. Read the query and decide what comes back for Ski.',
      activity: {
        kind: 'join',
        mode: 'trace',
        ...groups,
        starter: 'inner link all',
        focus: 2,
        sample: '-',
      },
      action: 'Check invitation',
      hint: 'Does the join promise to keep a row that has no partner?',
      guide:
        'Ski is club 2. No event has a club value of 2. Check whether an INNER JOIN adds a placeholder.',
      worked: 'Choose No rows.',
      insight: 'A missing pair can mean no output',
      explain:
        'An inner join returns matching pairs only. The event with id 2 is a talk for Film. Ski never forms a pair.',
    }),
  ],
  takeaway:
    'You can join records using the relationship between their keys and choose whether unmatched records stay visible.',
  bridge: 'If a club has an empty placeholder, how can we count its events as zero?',
  deeper:
    'The result is a view of the data produced by a query. The source rows keep their own identities. In a many-to-many relationship, a separate table can store one pair of references per link. For example, a membership links a club id to a student id.',
}
