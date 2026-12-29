import assert from 'node:assert/strict'
import { test } from 'node:test'
import { courseRoute, firstVisit, restoredLink, resumeLink, toolHref } from '../src/app/courseRoute'
import { summaryAction } from '../src/app/summaryAction'
import { applyArrival } from '../src/app/useBook'
import { foundations } from '../src/curriculum/foundations'
import { courses, courseIds, lessonOwner } from '../src/curriculum/fullCourses'
import { emptyBook, type Book } from '../src/progress/book'

test('every registered path owns its home, first lesson, reviews, and plugin links', () => {
  for (const id of courseIds) {
    const { first, home, prefix, tools } = courses[id]
    assert.equal(courseRoute(home).course, id)
    assert.equal(courseRoute(home).page, 'home')
    assert.equal(lessonOwner(first), id)
    assert.equal(resumeLink(id, emptyBook()), `#/learn/${first}`)
    for (const page of ['learn', 'author', 'practice', 'review']) {
      assert.equal(courseRoute(`#/${page}/${first}`).course, id)
      assert.equal(courseRoute(`${prefix}/${page}/${first}`).id, first)
    }
    for (const page of ['explore', 'data', 'about', 'review', 'pause']) {
      assert.equal(courseRoute(`${prefix}/${page}/`).course, id)
    }
    for (const tool of tools ?? []) {
      const href = toolHref(id, tool)
      if (tool.href) assert.equal(href, tool.href)
      else
        assert.deepEqual(courseRoute(href), {
          course: id,
          page: 'tools',
          id: tool.id,
          taskId: undefined,
        })
    }
  }
})

test('unknown and inherited course names never open another course by accident', () => {
  for (const name of ['withdrawn-course', '__proto__', 'constructor', 'toString']) {
    for (const path of ['', '/explore', '/tools/demo', '/learn/bits']) {
      assert.equal(courseRoute(`#/${name}${path}`).page, 'missing')
    }
  }
  assert.equal(courseRoute('#/explore/p3').course, 'cs50p')
  assert.equal(courseRoute('#/explore/project').course, 'cs50x')
  assert.equal(courseRoute('#/cs50p/learn/removed').course, 'cs50p')
  assert.equal(courseRoute('#/cs50p/learn/py-input').course, 'cs50x')
  assert.equal(courseRoute('#/cs50x/explore/p3').course, 'cs50x')
})

test('withdrawn work stays in the backup but cannot become a lesson or history link', () => {
  const retired = 'p-lost-topic'
  const book: Book = {
    ...emptyBook(),
    last: retired,
    stops: [{ conceptId: retired, at: 2, mode: 'review' }],
  }
  assert.equal(restoredLink(book), undefined)
  assert.equal(firstVisit(book).saved, false)
  assert.equal(firstVisit(book).last, 'bits')
  assert.equal(resumeLink('cs50p', book), '#/learn/p-variables')
  book.stops?.unshift({ conceptId: 'p-functions', at: 1, mode: 'learn' })
  assert.equal(restoredLink(book), '#/cs50p/review')
  assert.equal(restoredLink(book, new Set(['bits'])), undefined)
  assert.equal(book.last, retired)
  assert.equal(book.stops?.length, 2)
})

test('completion actions and edited examples preserve the original workshop destinations', () => {
  assert.equal(summaryAction('cs50x', 'bits', false)?.href, '#/lab')
  assert.equal(summaryAction('cs50x', 'codes', false)?.href, '#/letters')
  assert.equal(summaryAction('cs50x', 'recursion', false)?.href, '#/patterns')
  assert.equal(summaryAction('cs50x', 'studio', true)?.href, '#/studio')
  const solution = '#/cs50p/workshop/p-variables/boat'
  assert.equal(summaryAction('cs50p', 'p-variables', false, solution)?.href, solution)
  assert.equal(summaryAction('cs50p', 'p-project', true)?.href, '#/cs50p/workshop/project')
})

test('a workshop named after a lesson never starts or resumes that lesson', () => {
  const point = { conceptId: 'codes', mode: 'learn' as const, at: 1 }
  const book: Book = { ...emptyBook(), stops: [point], last: 'codes' }
  const choice = { point, choice: 'bits', at: 2 }
  const to = toolHref('cs50p', { id: 'bits' })
  const workshop = applyArrival(book, { ...choice, to }, foundations)
  assert.equal(workshop.stops?.[0].choice, 'bits')
  assert.equal(workshop.last, 'codes')
  assert.deepEqual(workshop.runs, {})
  const lesson = applyArrival(book, { ...choice, to: '#/learn/bits' }, foundations)
  assert.equal(lesson.last, 'bits')
  assert.equal(lesson.runs.bits.started, 2)
  const earlier = { ...book, runs: { bits: { ...lesson.runs.bits, complete: true } } }
  assert.equal(applyArrival(earlier, { ...choice, to }, foundations).stops?.[0].choice, 'bits')
  const namedStop = applyArrival(
    book,
    { ...choice, choice: 'stop', to: '#/course/tools/stop' },
    foundations,
  )
  assert.equal(namedStop.stops?.[0].choice, 'continue')
})
