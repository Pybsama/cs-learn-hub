import { type Related, joinChoices, runJoin } from '../src/engine/join'
import { DatabaseSync } from 'node:sqlite'
import assert from 'node:assert/strict'
import test from 'node:test'
import { lessons } from '../src/curriculum'
import { queryChoices, runQuery, readQuery, queryDraft } from '../src/engine/query'
import { asSQL } from '../src/engine/sqlText'

// Only checked, shipped datasets and finite option lists enter the reference database.
function combinations(fields: { codes: string[] }[]) {
  return fields.reduce<string[]>(
    (plans, field) => plans.flatMap((plan) => field.codes.map((code) => `${plan} ${code}`.trim())),
    [''],
  )
}
test('filtering and sorting agree with SQLite, including queries with no guaranteed order', (t) => {
  let count = 0
  let structured = 0
  for (const lesson of lessons)
    for (const { activity: a } of [...lesson.steps, ...lesson.reviews]) {
      if (a.kind !== 'query') continue
      const db = new DatabaseSync(':memory:')
      try {
        db.exec(`CREATE TABLE ${a.table} (id INTEGER, ${a.label} TEXT, ${a.measure} INTEGER)`)
        const add = db.prepare(`INSERT INTO ${a.table} VALUES(?,?,?)`)
        for (const row of a.rows) add.run(...row)
        for (const plan of combinations(queryChoices(a))) {
          const { records, code, tie } = runQuery(a, plan)
          if (a.mode === 'edit' && queryDraft(a, plan)) {
            const entered = readQuery(a, asSQL(code))
            assert.ok(entered.ok, code)
            assert.equal(runQuery(a, entered.plan).code, code)
            structured++
          }
          const actual = db
            .prepare(code)
            .all()
            .map((row) => Object.values(row))
          if (tie) {
            records.sort()
            actual.sort()
          }
          assert.deepEqual(actual, records, code)
          count++
        }
      } finally {
        db.close()
      }
    }
  assert.ok(count > 0)
  assert.ok(structured > 0)
  t.diagnostic(`${structured} legal menu settings translated to text and back`)
  t.diagnostic(`${count} filter and order comparisons with SQLite`)
})

test('trusted handwritten queries agree with SQLite when a comparison is reversed or ASC is omitted', () => {
  const task = lessons.find((l) => l.id === 'sql-filter')?.steps.find((t) => t.id === 'library')
  assert.ok(task && task.activity.kind === 'query')
  const a = task.activity
  const db = new DatabaseSync(':memory:')
  try {
    db.exec('CREATE TABLE books (id INTEGER, book TEXT, hours INTEGER)')
    const insert = db.prepare('INSERT INTO books VALUES(?,?,?)')
    for (const row of a.rows) insert.run(...row)
    for (const source of [
      'SELECT book,hours FROM books WHERE 7>hours ORDER BY hours,book',
      'SELECT book,hours FROM books WHERE 6 >= hours ORDER BY hours,book ASC;',
      'SELECT book FROM books WHERE 6=hours ORDER BY book DESC',
      'SELECT * FROM books WHERE 5<hours ORDER BY id',
      'SELECT id,book,hours FROM books WHERE 3<=hours ORDER BY hours DESC, book',
    ]) {
      const read = readQuery(a, asSQL(source))
      assert.ok(read.ok, source)
      const actual = db
        .prepare(source)
        .all()
        .map((r) => Object.values(r))
      assert.deepEqual(runQuery(a, read.plan).records, actual, source)
    }
  } finally {
    db.close()
  }
})

function database(a: Related) {
  const db = new DatabaseSync(':memory:')
  db.exec(`CREATE TABLE ${a.parent} (id INTEGER PRIMARY KEY, name TEXT);
 CREATE TABLE ${a.child} (id INTEGER PRIMARY KEY, tag TEXT, ${a.link} INTEGER REFERENCES ${a.parent}(id));`)
  const addParent = db.prepare(`INSERT INTO ${a.parent} VALUES(?,?)`)
  const addChild = db.prepare(`INSERT INTO ${a.child} VALUES(?,?,?)`)
  for (const row of a.left) addParent.run(...row)
  for (const row of a.right) addChild.run(...row)
  return db
}
test('every join plan agrees with SQLite about multiplicity and missing values', (t) => {
  let count = 0
  for (const lesson of lessons)
    for (const { activity: a } of [...lesson.steps, ...lesson.reviews]) {
      if (a.kind !== 'join') continue
      const db = database(a)
      try {
        for (const plan of combinations(joinChoices(a))) {
          const { code, rows } = runJoin(a, plan)
          assert.deepEqual(
            db
              .prepare(code)
              .all()
              .map((row) => Object.values(row)),
            rows,
            code,
          )
          count++
        }
      } finally {
        db.close()
      }
    }
  assert.ok(count > 0)
  t.diagnostic(`${count} joins checked`)
})

test('the GROUP BY and HAVING model agrees with SQLite, including null and duplicate tags', async (t) => {
  const { runAggregate, aggregateChoices } = await import('../src/engine/aggregate')
  let count = 0
  for (const lesson of lessons)
    for (const { activity: a } of [...lesson.steps, ...lesson.reviews]) {
      if (a.kind !== 'aggregate') continue
      const db = database(a)
      try {
        for (const plan of combinations(aggregateChoices)) {
          const { code, rows } = runAggregate(a, plan)
          assert.deepEqual(
            db
              .prepare(code)
              .all()
              .map((row) => Object.values(row)),
            rows,
            code,
          )
          count++
        }
      } finally {
        db.close()
      }
    }
  assert.ok(count > 0)
  t.diagnostic(`${count} grouped queries checked`)
})
