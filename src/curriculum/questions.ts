import { courses, lessonCourse } from './courses'
import { areas, units, type Concept } from './catalogue'
import type { Book } from '../progress/book'
import { lessonState } from '../progress/navigation'
import type { Lesson } from '../engine/types'

const invitations: Record<string, string[]> = Object.fromEntries(
  units.map(({ concept, question, keywords }) => [concept.id, [question, keywords]]),
)
export function questionFor(id: string) {
  return invitations[id]?.[0] ?? ''
}

type Filters = { query?: string; area?: string; show?: string }

const words = (value: string) => value.toLowerCase().match(/[a-z0-9]+/g) ?? []

export function findLessons(
  concepts: Concept[],
  byId: Map<string, Lesson>,
  book: Book,
  { query = '', area = '', show = '' }: Filters,
) {
  const terms = words(query)
  if (query.trim() && !terms.length) return []
  return concepts.filter((c) => {
    const lesson = byId.get(c.id)
    if (!lesson || (area && c.area !== area)) return false
    const { inProgress, complete } = lessonState(book, c.id)
    if (show === 'started' && !inProgress) return false
    if (show === 'new' && (inProgress || complete)) return false
    if (show === 'complete' && !complete) return false
    if (show === 'short' && lesson.minutes > 6) return false
    if (!terms.length) return true
    const a = areas.find((a) => a.id === c.area && a.course === lessonCourse(c.id))
    const search = words(
      [
        c.title,
        c.outcome,
        c.activity,
        a?.title,
        a?.official,
        a?.label,
        a && courses[a.course].name,
        ...(invitations[c.id] ?? []),
      ].join(' '),
    )
    return terms.every((term) => search.some((w) => (term.length <= 2 ? w === term : w.includes(term))))
  })
}
