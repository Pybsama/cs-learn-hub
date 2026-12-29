import { actions } from '../src/curriculum'
import assert from 'node:assert/strict'
import test from 'node:test'
import { binary } from '../src/curriculum/signals'
import { saveBook } from '../src/progress/storage'
import { emptyBook } from '../src/progress/book'

const { apply, currentRun, loadBook } = actions

test('a guest can leave after an error, recover with help and resume the next activity', () => {
  let book = emptyBook()
  let now = 1000
  const act = (type: 'edit' | 'check' | 'hint' | 'next', answer = '') => {
    book = apply(book, binary, { type, answer }, now++)
  }
  act('edit', '1100')
  act('check')
  act('hint')
  let local = ''
  const storage = {
    getItem: () => local,
    setItem: (_name: string, data: string) => {
      local = data
    },
  }
  assert.ok(saveBook(storage, book))
  book = loadBook(storage).book
  assert.equal(currentRun(book, binary).answer, '1100')
  assert.equal(currentRun(book, binary).help, 1)
  assert.match(currentRun(book, binary).feedback?.message ?? '', /1 more/)
  act('edit', '1101')
  act('check')
  assert.equal(book.attempts[0].answer, '1100')
  assert.equal(book.attempts[1].help, 1)
  assert.equal(book.attempts[1].independent, false)
  act('next')
  saveBook(storage, book)
  const next = currentRun(loadBook(storage).book, binary)
  assert.equal(next.taskId, 'next')
  assert.equal(next.answer, '0111')
  assert.equal(next.help, 0)
})
