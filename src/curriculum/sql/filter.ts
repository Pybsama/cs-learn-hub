import { task } from '../task'
import type { Lesson } from '../../engine/types'
import type { Query } from '../../engine/query'

const fleet: Pick<Query, 'table' | 'label' | 'measure' | 'rows'> = {
  table: 'boats',
  label: 'boat',
  measure: 'seats',
  rows: [
    [1, 'Jet', 4],
    [2, 'Fin', 2],
    [3, 'Kite', 6],
    [4, 'Ada', 4],
  ],
}
export const filter: Lesson = {
  id: 'sql-filter',
  version: 1,
  minutes: 8,
  afterFeedback: {
    id: 'races',
    reason: 'Try a results board. How do you order ties when the times are hidden?',
  },
  steps: [
    task({
      id: 'fleet',
      role: 'explore',
      title: 'Will we all fit?',
      prompt:
        'Find every boat with at least four seats. Choose a WHERE condition to keep matching rows. Tap a row number to see its test. Make your rule work for new boats too.',
      activity: {
        kind: 'query',
        mode: 'edit',
        ...fleet,
        columns: 'all',
        ordered: false,
        ids: [1, 3, 4],
        starter: 'all * 4 none',
        sample: 'all >= 4 none',
        fields: [1, 2],
      },
      action: 'Check rows',
      hint: 'A boat with exactly four seats fits the group.',
      guide:
        'Compare > with >= while inspecting Jet. The first one leaves Jet out. The second keeps it.',
      worked: 'Set WHERE to >= and compare with 4. More than 3 works for whole numbers too.',
      insight: 'You filtered the fleet',
      explain:
        'SQL describes the result you want. FROM boats identifies the source. WHERE tests each row. SELECT * displays every column of the matching rows. The original table stays the same.',
    }),
    task({
      id: 'shortlist',
      role: 'guide',
      title: 'Print only the names',
      prompt:
        'Keep the same four-seat rule. Use SELECT to show only boat names. Arrange them alphabetically using ORDER BY. ASC means ascending, from A to Z for these names.',
      activity: {
        kind: 'query',
        mode: 'edit',
        ...fleet,
        columns: 'name',
        ordered: true,
        ids: [4, 1, 3],
        starter: 'all >= 4 none',
        sample: 'name >= 4 az',
        fields: [0, 3],
      },
      action: 'Build list',
      hint: 'The display can leave out seats while WHERE still checks it.',
      guide: 'Choose boat as the output column. Then order the result by boat ASC so Ada leads.',
      worked: 'Select boat and sort by boat ASC.',
      insight: 'You changed the view without losing the rule',
      explain:
        'Choosing output columns is called projection. Filtering chooses rows. Sorting rearranges those rows. Here seats is still available to the filter, even when it is absent from the printed list.',
    }),
    task({
      id: 'durations',
      role: 'guide',
      title: 'Which film goes first?',
      prompt:
        'Predict the result by choosing row numbers in order. DESC puts larger values first. Where lengths tie, read the next sort column. Tap again to remove a row.',
      activity: {
        kind: 'query',
        mode: 'predict',
        table: 'films',
        label: 'film',
        measure: 'mins',
        rows: [
          [6, 'Wave', 5],
          [9, 'Glow', 5],
          [3, 'Pine', 8],
          [1, 'Fern', 4],
        ],
        columns: 'pair',
        ordered: true,
        ids: [3, 9, 6],
        starter: 'pair >= 5 highAz',
        sample: '3 9 6',
      },
      action: 'Check order',
      hint: 'Apply WHERE first. Rows shorter than five minutes disappear.',
      guide: 'Pine is the longest. Glow and Wave tie on minutes, so sort those two by name from A to Z.',
      worked: 'Choose rows 3, 2 and 1 in that order.',
      insight: 'The second column resolves the tie',
      explain:
        'The first ORDER BY column takes priority. A second column only rearranges rows tied on the first. Without a tie-breaker a database may return either tied row first.',
    }),
    task({
      id: 'library',
      role: 'challenge',
      title: 'Build a reading list',
      prompt:
        'Show only book and hours for books taking at most six hours. Put the shortest first and break ties alphabetically. The library will add new books, so the rule must hold for them too.',
      activity: {
        kind: 'query',
        mode: 'edit',
        table: 'books',
        label: 'book',
        measure: 'hours',
        rows: [
          [1, 'Reed', 6],
          [2, 'Fox', 8],
          [3, 'Rain', 3],
          [4, 'Dune', 6],
          [5, 'Map', 2],
        ],
        columns: 'pair',
        ordered: true,
        ids: [5, 3, 4, 1],
        starter: 'all > 5 az',
        sample: 'pair <= 6 lowAz',
      },
      action: 'Test reading list',
      hint: 'Make the right books survive before you arrange them.',
      guide:
        'Include both six-hour books. Use hours ASC as the first ordering and book ASC to arrange books of equal length.',
      worked: 'Select book, hours. Keep hours <= 6. Sort by hours ASC, book ASC.',
      insight: 'Your query handles a boundary and a tie',
      explain:
        'Map and Rain lead. Dune comes before Reed because both take six hours. A single sort by hours leaves their order uncertain. Sorting only by book would mix short and long reads.',
    }),
  ],
  reviews: [
    task({
      id: 'races',
      title: 'Find the fastest boats',
      prompt:
        'Build a results board showing just names. Keep times strictly below 9 seconds, fastest first. For a tie use alphabetical order.',
      activity: {
        kind: 'query',
        mode: 'edit',
        table: 'times',
        label: 'boat',
        measure: 'secs',
        rows: [
          [9, 'Mud', 9],
          [4, 'Fog', 8],
          [1, 'Ice', 6],
          [7, 'Sea', 8],
        ],
        columns: 'name',
        ordered: true,
        ids: [1, 4, 7],
        starter: 'pair <= 9 high',
        sample: 'name < 9 lowAz',
      },
      action: 'Check board',
      hint: 'A smaller time is faster. Exactly 9 misses the cutoff.',
      guide:
        'The time column can decide both membership and order, even when you display only the boat column.',
      worked: 'Select boat. Use secs < 9 and order by secs ASC, boat ASC.',
      insight: 'The sort column can stay out of view',
      explain:
        'The database still reads secs. It uses the value during filtering and ordering, then returns just the names.',
    }),
    task({
      id: 'quiet',
      title: 'The quiet rooms',
      prompt:
        'Trace the query. Pick the matching rooms in result order. Room IDs are unrelated to the number of people inside.',
      activity: {
        kind: 'query',
        mode: 'predict',
        table: 'rooms',
        label: 'room',
        measure: 'people',
        rows: [
          [5, 'Sky', 0],
          [2, 'Oak', 1],
          [4, 'Bay', 0],
          [1, 'Zen', 0],
        ],
        columns: 'name',
        ordered: true,
        ids: [1, 5, 4],
        starter: 'name = 0 za',
        sample: '1 5 4',
      },
      action: 'Check rooms',
      hint: 'An equals sign tests one exact value.',
      guide: 'Exclude Oak. DESC on a name puts Z before S and B.',
      worked: 'Pick rows 4, 1 and 3.',
      insight: 'Zero is a value worth finding',
      explain:
        'The filter accepts every room with zero people. The name sort works in reverse alphabetical order, ignoring both the room ID and the original table order.',
    }),
    task({
      id: 'messengers',
      title: 'A complete dispatch log',
      prompt:
        'Keep every row and every column. Put the most deliveries first and order ties by rider name from A to Z. Remove any filter so riders with zero trips can still appear.',
      activity: {
        kind: 'query',
        mode: 'edit',
        table: 'riders',
        label: 'rider',
        measure: 'trips',
        rows: [
          [5, 'Teo', 3],
          [1, 'Aya', 3],
          [6, 'Kit', 0],
          [2, 'Pia', 5],
        ],
        columns: 'all',
        ordered: true,
        ids: [2, 1, 5, 6],
        starter: 'name > 1 az',
        sample: 'all * 1 highAz',
      },
      action: 'Check log',
      hint: 'SELECT * includes all columns. A condition controls which riders appear.',
      guide: 'Use All rows. Then sort by trips DESC and rider ASC. Kit should still appear at the end.',
      worked: 'Choose *, All rows, then trips DESC, rider ASC.',
      insight: 'The order changed while every rider stayed',
      explain:
        'Sorting never discards a row. Omitting WHERE keeps the complete input. An unnecessary filter like trips > 0 would silently omit a rider.',
    }),
    task({
      id: 'tickets',
      title: 'Trust the receipt numbers',
      prompt:
        'The source has been rearranged. Choose the rows this query will return, in order. Watch which column is sorted.',
      activity: {
        kind: 'query',
        mode: 'predict',
        table: 'sales',
        label: 'item',
        measure: 'qty',
        rows: [
          [9, 'Tape', 3],
          [2, 'Cord', 1],
          [7, 'Pen', 2],
          [1, 'Wax', 6],
        ],
        columns: 'name',
        ordered: true,
        ids: [1, 7, 9],
        starter: 'name > 1 id',
        sample: '1 7 9',
      },
      action: 'Check receipts',
      hint: 'Your row number is a control. Use the id column inside the table for the order.',
      guide: 'Cord fails the quantity test. Read the remaining IDs in ascending order, starting with 1.',
      worked: 'Choose rows 4, 3 and 1.',
      insight: 'The query controls the result order',
      explain:
        'The id values 1, 7 and 9 decide the sequence. SELECT item returns only Wax, Pen and Tape. Neither physical placement nor hidden columns change the rule.',
    }),
  ],
  takeaway:
    'You can choose rows, display the columns you need and guarantee an order even when values tie.',
  bridge: 'What if a record only makes sense beside one in a different table?',
  deeper:
    'This lab models a small subset of SQLite. The logical steps help explain the result. A database engine can arrange its work differently, for example using an index to read only matching rows. The query still specifies the same result.',
}
