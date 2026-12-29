import { lessons } from '../src/curriculum'
import { concepts } from '../src/curriculum/catalogue'
import { auditCourse } from '../src/engine/author'
const problems = auditCourse(concepts, lessons)
if (problems.length) {
  console.error(problems.join('\n'))
  process.exitCode = 1
} else {
  const tasks = lessons.flatMap((l) => [...l.steps, ...l.reviews])
  console.log(
    `Verified ${lessons.length} lesson definitions and ${tasks.length} reachable activities, including ${tasks.filter((t) => t.role === 'review').length} reviews.`,
  )
}
