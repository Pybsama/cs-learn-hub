import { test } from 'node:test'
import assert from 'node:assert/strict'
import { actions, byId } from '../src/curriculum'
import { filter } from '../src/curriculum/sql/filter'
import {
  queryDraft,
  queryError,
  queryIssues,
  readQuery,
  runQuery,
  type Query,
} from '../src/engine/query'
import { asSQL, maxSQL, sqlText } from '../src/engine/sqlText'
import { describeAnswer } from '../src/engine/describe'
import { emptyBook } from '../src/progress/book'
import { check } from '../src/engine/check'

const library = filter.steps[3]
const task = (n: number) => {
  const a = filter.steps[n].activity
  assert.ok(a.kind === 'query')
  return a
}
const books = task(3)
const boats = task(0)

function parsed(a: Query, text: string) {
  const result = readQuery(a, asSQL(text))
  assert.ok(result.ok, JSON.stringify(result))
  return result.plan
}

test('typed SELECT keeps ties, implicit ascending order and equivalent integer boundaries', () => {
  for (const [text, want] of [
    ['SELECT book,hours FROM books WHERE hours<=6 ORDER BY hours, book;', 'pair <= 6 lowAz'],
    [' select BOOK, Hours from Books\n where 7>hours order BY hours ASC, book asc ', 'pair < 7 lowAz'],
    ['SeLeCt book, hours FROM books WHERE 6 >= hours ORDER BY hours,book;', 'pair <= 6 lowAz'],
  ]) {
    const plan = parsed(books, text)
    assert.equal(plan, want)
    assert.equal(queryError(books, asSQL(text)), undefined)
    assert.deepEqual(runQuery(books, plan).records, [
      ['Map', 2],
      ['Rain', 3],
      ['Dune', 6],
      ['Reed', 6],
    ])
    assert.equal(describeAnswer(library, asSQL(text)), text)
    assert.equal(check(library, asSQL(text)).ok, true)
  }
  assert.match(
    queryError(books, asSQL('SELECT book,hours FROM books WHERE hours < 8 ORDER BY hours, book')) ?? '',
    /new row with 7/,
  )
  assert.match(
    queryError(books, asSQL('SELECT book,hours FROM books WHERE hours <= 6 ORDER BY hours')) ?? '',
    /tie/,
  )
  assert.equal(parsed(boats, 'SELECT id,boat,seats FROM boats WHERE 3 < seats'), 'all > 3 none')
  assert.equal(parsed(books, 'SELECT * FROM books'), 'all * 5 none')
})

test('incomplete and unsupported statements stop at the first part that needs work', () => {
  for (const [text, problem] of [
    ['', /SELECT/],
    ['select from books', /column/],
    ['SELECT book hours FROM books', /comma/],
    ['SELECT shelf FROM books', /shelf/],
    ['SELECT book FROM boat', /books/],
    ['SELECT book FROM books WHERE', /hours/],
    ['SELECT book FROM books WHERE hours', /comparison/],
    ['SELECT book FROM books WHERE hours => 5', />=/],
    ['SELECT book FROM books WHERE hours >', /number/],
    ['SELECT book FROM books WHERE hours > 5.5', /whole|integer/],
    ['SELECT book FROM books WHERE hours > 5ORDER BY hours', /space|number/],
    ['SELECT book FROM books ORDER BY hours WHERE hours > 5', /before ORDER BY/],
    ['SELECT book FROM books ORDER BY hours,', /column/],
    ['SELECT book FROM books ORDER hours', /ORDER BY/],
    ['SELECT book FROM books LIMIT 2', /LIMIT/i],
    ['SELECT book FROM books; SELECT * FROM books', /one SELECT/],
    ['SELECT book FROM books WHERE hours > 11', /0.*10/],
  ] as const) {
    assert.ok(queryDraft(books, asSQL(text)))
    assert.match(queryError(books, asSQL(text)) ?? '', problem, text)
    assert.equal(check(library, asSQL(text)).ok, false)
  }
  const long = 'x'.repeat(maxSQL + 1)
  assert.equal(queryDraft(books, asSQL(long)), false)
  assert.equal(readQuery(books, asSQL(long)).ok, false)
})

test('writing preserves the lesson constraints and does not open a shortcut in a prediction', () => {
  assert.match(queryError(boats, asSQL('select boat from boats where seats >= 4')) ?? '', /keep SELECT/i)
  assert.match(
    queryError(boats, asSQL('select * from boats where seats >= 4 order by boat')) ?? '',
    /ORDER BY/,
  )
  assert.match(queryError(task(1), asSQL('SELECT boat FROM boats ORDER BY boat')) ?? '', /WHERE/)
  const predict = task(2)
  assert.equal(queryDraft(predict, asSQL('SELECT * FROM films')), false)
  assert.equal(readQuery(predict, asSQL('SELECT * FROM films')).ok, false)
  assert.ok(
    queryIssues({
      ...books,
      sample: asSQL('SELECT book,hours FROM books WHERE hours <= 6 ORDER BY hours, book'),
    }).length,
  )
  assert.equal(sqlText(boats.starter), undefined)
  assert.equal(parsed(boats, runQuery(boats, boats.starter).code), boats.starter)
})

test('partial text survives leaving and recovery, retains the exact failed attempt, and has ordinary evidence', () => {
  const lesson = byId.get('sql-filter')
  assert.ok(lesson)
  const text = 'select *\nfrom boats\nwhere seats >'
  const attempt = actions.apply(emptyBook(), lesson, { type: 'edit', answer: asSQL(text) }, 1)
  const returned = actions.upgrade(JSON.parse(JSON.stringify(attempt)), [lesson])
  const draft = actions.currentRun(returned, lesson)
  assert.equal(sqlText(draft.answer), text)
  const checked = actions.apply(returned, lesson, { type: 'check' }, 2)
  assert.equal(describeAnswer(lesson.steps[0], checked.attempts[0].answer), text)
  const fixed = actions.apply(checked, lesson, { type: 'edit', answer: asSQL(`${text} 3`) }, 3)
  const success = actions.apply(fixed, lesson, { type: 'check' }, 4)
  assert.equal(success.attempts[1].ok, true)
  assert.equal(success.attempts[1].independent, false)
  assert.equal(success.attempts[0].ok, false)
  assert.equal(success.attempts[1].first, false)
})
