import type { PythonDraft } from '../engine/python/draft'
import type { LoadedCourse } from './Course'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { foundations } from '../curriculum/foundations'
import { writeIfCurrent, warnings, type SaveIssue } from '../progress/storage'
import {
  key,
  emptyBook,
  type Book,
  type SavedProject,
  type Mode,
  type Action,
  type StoppingPoint,
} from '../progress/book'
import { choose } from '../progress/navigation'
import { firstVisit } from './courseRoute'
import type { Lesson } from '../engine/types'

function local() {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}

type Arrival = { to: string; point: StoppingPoint | undefined; choice: string; at: number }

export function applyArrival(previous: Book, target: Arrival, library: LoadedCourse) {
  const { choice, point, at } = target
  if (point && point !== previous.stops?.at(-1)) return previous
  // Tool IDs are local to a course and may match a lesson in another path.
  const next = target.to === `#/learn/${choice}` ? library.byId.get(choice) : undefined
  if (next && previous.runs[next.id]?.complete) return previous
  // "stop" is the historical pause marker and can also be a local tool ID.
  const recorded = choice === 'stop' && !target.to.endsWith('/pause') ? 'continue' : choice
  const selected = point ? choose(previous, point.conceptId, point.mode, recorded, at, !!next) : previous
  return next ? library.actions.apply(selected, next, { type: 'start' }, at) : selected
}

export function useBook() {
  const [library, setLibrary] = useState<LoadedCourse>(foundations)
  const {
    lessons,
    actions: { loadBook, apply },
  } = library
  const [initial] = useState(() => loadBook(local(), lessons))
  const [book, setBook] = useState(initial.book)
  // Pin the opening destination, even when another tab saves a different lesson.
  const [landing, setLanding] = useState(() => firstVisit(initial.book))
  type Status = { raw: string | null; issue?: SaveIssue }
  const current = useRef(book)
  const snapshot = useRef<Status>({ raw: initial.raw, issue: initial.issue })
  const [status, setStatus] = useState(snapshot.current)
  const report = useCallback((next: Status) => {
    const before = snapshot.current
    snapshot.current = next
    if (next.issue || before.issue) setStatus(next)
  }, [])
  useLayoutEffect(() => {
    if (current.current === book) return
    current.current = book
    const { issue, raw } = snapshot.current
    if (!issue || issue === 'write') {
      report(writeIfCurrent(local(), book, raw))
    }
  }, [book, report])
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== key && event.key !== null) return
      const replacement = loadBook(local(), lessons)
      const past = snapshot.current
      if (past.issue || replacement.issue) {
        if (replacement.issue === 'blocked') report({ raw: past.raw, issue: 'blocked' })
        else if (replacement.raw !== past.raw) report({ raw: replacement.raw, issue: 'conflict' })
        return
      }
      current.current = replacement.book
      report({ raw: replacement.raw })
      setBook(replacement.book)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [lessons, loadBook, report])
  // Validate the remaining drafts before the next catalogue is displayed.
  // Use the latest in-memory book, including work done with storage disabled.
  const activate = useCallback(
    (next: LoadedCourse) => {
      try {
        const checked = next.actions.upgrade(current.current, next.lessons)
        current.current = checked
        setBook(checked)
      } catch {
        const state = snapshot.current
        report({ raw: state.raw, issue: state.issue === 'conflict' ? 'conflict' : 'invalid' })
        current.current = next.actions.recover(current.current, next.lessons)
        setBook(current.current)
      }
      // The first download can't tell a retired or invalid draft from one that
      // just needs the full catalogue. Resolve its fallback once, after validation.
      const checked = current.current
      setLanding((pending) => {
        // Resolve the original tab's destination using the new ownership index.
        // A later storage event may have switched the most recent course.
        const start = pending.lookup ? firstVisit(initial.book, next.byId) : pending
        const records = start.mode === 'review' ? checked.reviews : checked.runs
        return !start.saved || (next.byId.has(start.last) && records?.[start.last])
          ? start
          : firstVisit(checked, next.byId)
      })
      setLibrary(next)
    },
    [initial.book, report],
  )
  function act(lesson: Lesson, action: Action, mode: Mode = 'learn') {
    const now = Date.now()
    setBook((previous) => apply(previous, lesson, action, now, mode))
  }
  // Clicking a link is an intention. Count the choice only once its activity
  // has opened, and only for the same book that showed the stopping point.
  const intent = useRef<Arrival | undefined>(undefined)
  function select(lesson: Lesson, mode: Mode, choice: string, to?: string) {
    const now = Date.now()
    if (to) {
      const last = book.stops?.at(-1)
      const point = last?.conceptId === lesson.id && last.mode === mode ? last : undefined
      intent.current = { to, point, choice, at: now }
      return
    }
    setBook((previous) => choose(previous, lesson.id, mode, choice, now, false))
  }
  const arrive = useCallback(
    (hash: string, loading: boolean, unavailable: boolean) => {
      const target = intent.current
      if (!target) return
      if (target.to === hash && loading && !unavailable) return
      intent.current = undefined
      if (unavailable || target.to !== hash) return
      setBook((previous) => applyArrival(previous, target, library))
    },
    [library],
  )
  const openReview = (lesson: Lesson, reviewId?: string) =>
    act(lesson, { type: 'start', reviewId }, 'review')
  const editCard = (postcard: string) => setBook((b) => ({ ...b, postcard }))
  const editPattern = (pattern: Book['pattern']) => setBook((b) => ({ ...b, pattern }))
  function editPython(id: string, draft?: PythonDraft) {
    setBook((previous) => {
      const python = { ...previous.python }
      if (draft) python[id] = draft
      else delete python[id]
      return { ...previous, python }
    })
  }
  function editProjects(edit: (shelf: SavedProject[]) => SavedProject[]) {
    setBook((previous) => ({ ...previous, projects: edit(previous.projects ?? []) }))
  }
  function pluginDraft(course: string, tool: string, version: number) {
    return library.panels?.workshops.read(book, course, tool, version)
  }
  function editPlugin(course: string, tool: string, version: number, answer?: string) {
    const workshops = library.panels?.workshops
    if (workshops) setBook((previous) => workshops.edit(previous, course, tool, version, answer))
  }
  const temporary = status.issue === 'blocked' || status.issue === 'conflict'
  const warning = status.issue && warnings[status.issue]
  function retrySave() {
    if (snapshot.current.issue === 'write') setBook((previous) => ({ ...previous }))
  }
  function replaceBook(backup?: Book) {
    const replacement = backup ?? emptyBook()
    if (!temporary) {
      const storage = local()
      if (!storage) return false
      try {
        const before = storage.getItem(key)
        if (before !== snapshot.current.raw) {
          report({ raw: before, issue: 'conflict' })
          return false
        }
        const raw = backup ? JSON.stringify(backup) : null
        if (raw === null) storage.removeItem(key)
        else storage.setItem(key, raw)
        report({ raw })
      } catch {
        return false
      }
    }
    current.current = replacement
    setBook(replacement)
    return replacement
  }
  return {
    book,
    landing,
    library,
    activate,
    warning,
    act,
    arrive,
    editCard,
    editPattern,
    editPython,
    pluginDraft,
    editPlugin,
    editProjects,
    select,
    openReview,
    replaceBook,
    retrySave,
    temporary,
    issue: status.issue,
    previousSave: status.issue === 'invalid' || status.issue === 'conflict' ? status.raw : null,
  }
}
export type Session = ReturnType<typeof useBook>
