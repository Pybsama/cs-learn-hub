import assert from 'node:assert/strict'
import test from 'node:test'
import { areas, concepts } from '../src/curriculum/catalogue'
import { lessonCourse } from '../src/curriculum/courses'

test('each path covers its official weeks in order with its own independent project', () => {
  assert.deepEqual(
    areas.filter((area) => area.course === 'cs50x').map((area) => area.id),
    ['0', '1', '2', '3', '4', '5', '6', '7', 'ai', '8', '9', '10', 'project'],
  )
  assert.deepEqual(
    areas.filter((area) => area.course === 'cs50p').map((area) => area.id),
    ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p-project'],
  )
  const available = new Set()
  for (const area of areas) {
    const python = area.course === 'cs50p'
    const path = python ? 'python' : 'x/2026'
    const week = python ? area.id.slice(1) : area.id
    const source = area.id.endsWith('project') ? 'project/' : `weeks/${week}/`
    if (python || area.course === 'cs50x')
      assert.equal(area.url, `https://cs50.harvard.edu/${path}/${source}`)
    else assert.match(area.url, /^https:\/\//)
    const topics = concepts.filter(
      (topic) => topic.area === area.id && lessonCourse(topic.id) === area.course,
    )
    assert.ok(topics.length, area.id)
    for (const topic of topics) {
      assert.ok(!available.has(topic.id), topic.id)
      assert.equal(lessonCourse(topic.id), area.course)
      for (const prior of topic.requires) {
        assert.ok(available.has(prior), prior)
        assert.equal(lessonCourse(prior), area.course)
      }
      for (const field of [
        'title',
        'outcome',
        'misconception',
        'activity',
        'transfer',
        'review',
      ] as const) {
        assert.ok(topic[field].trim().length, `${topic.id} lacks ${field}`)
      }
      available.add(topic.id)
    }
  }
  assert.equal(available.size, concepts.length)
})
