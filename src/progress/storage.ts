import { validPythonEntry } from '../engine/python/draft'
import { draftLimit } from '../engine/plugin'
import {
  type Attempt,
  type Book,
  type PriorUse,
  type Run,
  type SavedProject,
  type StoppingPoint,
  type WorkshopDraft,
  emptyBook,
  key,
  tried,
} from './book'
import type { Lesson } from '../engine/types'
import type { Checks } from '../engine/types'
import type { actionsFor } from './book'

type StoragePort = Pick<Storage, 'getItem' | 'setItem'>
const record = (o: unknown): o is Record<string, unknown> =>
  o !== null && typeof o === 'object' && !Array.isArray(o)
const text = (s: unknown): s is string => typeof s === 'string' && s.length <= draftLimit
const id = (s: unknown) =>
  text(s) && /^[a-z][a-z0-9-]{0,100}$/.test(s) && !Object.hasOwn(Object.prototype, s)
const count = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0
const time = (n: unknown) => count(n) && n <= 8640000000000000
const mode = (s: unknown) => s === 'learn' || s === 'review'
const bool = (s: unknown) => typeof s === 'boolean'

function validBase(item: Run | Attempt) {
  return (
    record(item) &&
    id(item.conceptId) &&
    id(item.taskId) &&
    count(item.version) &&
    item.version > 0 &&
    count(item.lessonVersion) &&
    item.lessonVersion > 0 &&
    text(item.answer) &&
    count(item.help) &&
    item.help <= 3 &&
    (item.hintAt === undefined || (item.help > 0 && time(item.hintAt))) &&
    (item.started === undefined || time(item.started))
  )
}
function validRun(run: Run) {
  return (
    validBase(run) &&
    time(run.updated) &&
    bool(run.complete) &&
    count(run.tries) &&
    (run.feedback === undefined ||
      (record(run.feedback) && bool(run.feedback.ok) && text(run.feedback.message)))
  )
}
function matchingRun([k, run]: [string, Run]) {
  return validRun(run) && k === run.conceptId
}
function runs(value: Record<string, Run>) {
  return record(value) && Object.entries(value).every(matchingRun)
}
function savedProject(p: SavedProject) {
  return record(p) && id(p.id) && /^p-[a-z0-9]+$/.test(p.id) && time(p.updated) && text(p.answer)
}
// Shape checks must work offline, before course-specific validators have loaded.
export function workshopDraft(draft: WorkshopDraft) {
  return (
    record(draft) &&
    id(draft.course) &&
    id(draft.tool) &&
    count(draft.version) &&
    draft.version > 0 &&
    text(draft.answer)
  )
}
function postcard(value: unknown) {
  return text(value) && /^[01]{25}$/.test(value)
}
function attempt(a: Attempt) {
  return (
    validBase(a) &&
    time(a.at) &&
    bool(a.ok) &&
    bool(a.independent) &&
    text(a.message) &&
    ['explore', 'guide', 'challenge', 'review'].includes(a.role) &&
    (a.fresh === undefined || bool(a.fresh)) &&
    (a.first === undefined || bool(a.first))
  )
}
function priorUse(a: PriorUse) {
  return (
    record(a) && id(a.conceptId) && id(a.taskId) && count(a.version) && a.version > 0 && time(a.started)
  )
}
function stop(s: StoppingPoint) {
  return (
    record(s) &&
    id(s.conceptId) &&
    mode(s.mode) &&
    time(s.at) &&
    (s.choice === undefined || id(s.choice))
  )
}
function validPattern(p: unknown) {
  // Incomplete expressions are real drafts. Only validate the shape and bounds.
  const expression = (s: unknown) => typeof s === 'string' && s.length <= 100 && !/[\n\r]/.test(s)
  return (
    record(p) &&
    expression(p.rule) &&
    (p.kept === undefined || expression(p.kept)) &&
    (p.goal === undefined ||
      (typeof p.goal === 'string' && ['free', 'cross', 'frame', 'checks', 'postcard'].includes(p.goal)))
  )
}
function validBook(b: Book) {
  return (
    record(b) &&
    b.schema === 1 &&
    (b.plugins === undefined || (Array.isArray(b.plugins) && b.plugins.every(workshopDraft))) &&
    (b.python === undefined || (record(b.python) && Object.entries(b.python).every(validPythonEntry))) &&
    (b.projects === undefined ||
      (Array.isArray(b.projects) &&
        b.projects.every(savedProject) &&
        new Set(b.projects.map((p) => p.id)).size === b.projects.length)) &&
    runs(b.runs) &&
    Array.isArray(b.attempts) &&
    b.attempts.every(attempt) &&
    (b.priorUse === undefined || (Array.isArray(b.priorUse) && b.priorUse.every(priorUse))) &&
    (b.reviews === undefined || runs(b.reviews)) &&
    (b.last === undefined || id(b.last)) &&
    (b.lastMode === undefined || mode(b.lastMode)) &&
    (b.postcard === undefined || postcard(b.postcard)) &&
    (b.pattern === undefined || validPattern(b.pattern)) &&
    (b.stops === undefined || (Array.isArray(b.stops) && b.stops.every(stop))) &&
    (b.archived === undefined || (Array.isArray(b.archived) && b.archived.every(validRun)))
  )
}

// Only recover recognised records. Every surviving item still has to pass
// the usual checks for its type before it can be used.
function readableEntries(b: Book) {
  const safe = emptyBook()
  if (!record(b) || b.schema !== 1) return safe
  if (Array.isArray(b.plugins)) safe.plugins = b.plugins.filter(workshopDraft)
  if (record(b.python))
    safe.python = Object.fromEntries(Object.entries(b.python).filter(validPythonEntry))
  if (record(b.runs)) safe.runs = Object.fromEntries(Object.entries(b.runs).filter(matchingRun))
  if (record(b.reviews)) safe.reviews = Object.fromEntries(Object.entries(b.reviews).filter(matchingRun))
  if (Array.isArray(b.attempts)) safe.attempts = b.attempts.filter(attempt)
  if (Array.isArray(b.priorUse)) safe.priorUse = b.priorUse.filter(priorUse)
  if (Array.isArray(b.stops)) safe.stops = b.stops.filter(stop)
  if (Array.isArray(b.archived)) safe.archived = b.archived.filter(validRun)
  if (Array.isArray(b.projects)) {
    // Conflicting copies with the same ID cannot be edited separately.
    const projects = b.projects.filter(savedProject)
    const seen = new Set<string>()
    const duplicates = new Set<string>()
    for (const p of projects) {
      if (seen.has(p.id)) duplicates.add(p.id)
      seen.add(p.id)
    }
    safe.projects = projects.filter((p) => !duplicates.has(p.id))
  }
  if (postcard(b.postcard)) safe.postcard = b.postcard
  if (validPattern(b.pattern)) safe.pattern = b.pattern
  if (id(b.last) && (b.lastMode === undefined || mode(b.lastMode))) {
    safe.last = b.last
    if (b.lastMode) safe.lastMode = b.lastMode
  }
  return safe
}

export function hasWork(book: Book) {
  return !!(
    book.plugins?.length ||
    Object.keys(book.python ?? {}).length ||
    book.postcard ||
    book.pattern ||
    book.projects?.length ||
    book.attempts.length ||
    book.priorUse?.length ||
    book.stops?.length ||
    book.archived?.length ||
    Object.keys(book.runs).length ||
    Object.keys(book.reviews ?? {}).length
  )
}

function failure(issue: SaveIssue, raw: string | null = null, book = emptyBook()): Loaded {
  return { raw, book, issue, warning: warnings[issue] }
}

export function storageFor(
  { validDraft, validProject }: Checks,
  { currentRun }: ReturnType<typeof actionsFor>,
) {
  /** Compatible tasks keep the original draft. Archive a changed task before starting its replacement. */
  function prepare(book: Book, lessons: Lesson[], repair: boolean): Book {
    let upgraded = book
    if (validProject && book.projects?.some((p) => !validProject(p.answer))) {
      if (!repair) throw new Error('A pocket project could not be opened. Check the backup version.')
      upgraded = { ...book, projects: book.projects.filter((p) => validProject(p.answer)) }
    }
    for (const lesson of lessons) {
      for (const mode of ['learn', 'review'] as const) {
        const field = mode === 'learn' ? 'runs' : 'reviews'
        const saved = upgraded[field]?.[lesson.id]
        if (!saved) continue
        const active = currentRun(upgraded, lesson, mode)
        const task = (mode === 'learn' ? lesson.steps : lesson.reviews).find(
          (t) => t.id === active.taskId,
        )
        if (!task || !validDraft(task, active.answer)) {
          if (!repair) throw new Error('The draft is incompatible with this lesson.')
          const rest = { ...upgraded[field] }
          delete rest[lesson.id]
          upgraded = { ...upgraded, [field]: rest }
          continue
        }
        if (
          saved.tries &&
          saved.taskId === task.id &&
          saved.version === task.version &&
          !tried(upgraded, lesson, task)
        ) {
          const use = {
            conceptId: lesson.id,
            taskId: task.id,
            version: task.version,
            started: saved.started || saved.updated,
          }
          upgraded = { ...upgraded, priorUse: [...(upgraded.priorUse ?? []), use] }
        }
        if (active === saved) continue
        upgraded = {
          ...upgraded,
          archived: [...(upgraded.archived ?? []), saved],
          [field]: {
            ...upgraded[field],
            [lesson.id]: { ...active, complete: saved.complete, updated: saved.updated },
          },
        }
      }
    }
    return upgraded
  }

  function upgrade(book: Book, lessons: Lesson[]) {
    return prepare(book, lessons, false)
  }

  // The caller keeps the original bytes. A restored file must always pass
  // strict validation, including a separate copy made from recovered work.
  function recover(book: Book, lessons: Lesson[]) {
    const safe = prepare(book, lessons, true)
    if (!hasWork(safe)) return emptyBook()
    if (safe.last && !(safe.lastMode === 'review' ? safe.reviews : safe.runs)?.[safe.last]) {
      const rest = { ...safe }
      delete rest.last
      delete rest.lastMode
      return rest
    }
    return safe
  }

  function parseBook(raw: string, lessons: Lesson[]): Book {
    const value = JSON.parse(raw)
    if (!validBook(value)) {
      if (record(value) && value.schema === 1)
        throw new Error('Some entries in this backup could not be read.')
      throw new Error('This file is not a supported CS Learn Hub backup.')
    }
    return upgrade(value, lessons)
  }

  function loadBook(storage: StoragePort | undefined, lessons: Lesson[] = []): Loaded {
    let raw: string | null
    if (!storage) return failure('blocked')
    try {
      raw = storage.getItem(key)
    } catch {
      return failure('blocked')
    }
    return raw === null ? { book: emptyBook(), raw } : readBook(raw, lessons)
  }

  function readBook(raw: string, lessons: Lesson[]): Loaded {
    try {
      const book = JSON.parse(raw)
      if (!validBook(book)) return failure('invalid', raw, recover(readableEntries(book), lessons))
      try {
        return { book: upgrade(book, lessons), raw }
      } catch {
        return failure('invalid', raw, recover(book, lessons))
      }
    } catch {
      return failure('invalid', raw)
    }
  }

  return { upgrade, recover, parseBook, loadBook, readBook }
}
export const warnings = {
  blocked: 'This browser cannot save locally. Your work lasts until you close or reload this tab.',
  invalid:
    'Some saved work could not be read. The original is untouched. Changes here last until you reload or close this tab.',
  write: 'Saving is unavailable. Changes are still in this tab. Download a backup before leaving.',
  conflict:
    'Another tab changed the saved copy. This tab has separate work. Download a backup before reloading.',
}
export type SaveIssue = keyof typeof warnings
type Loaded = { book: Book; raw: string | null; issue?: SaveIssue; warning?: string }

function write(storage: StoragePort | undefined, raw: string) {
  if (!storage) return false
  try {
    storage.setItem(key, raw)
    return true
  } catch {
    return false
  }
}
export function saveBook(storage: StoragePort | undefined, book: Book): boolean {
  return write(storage, JSON.stringify(book))
}

// Detect stale copies, including a clear from another tab. This is an
// optimistic check. Browser storage does not provide atomic transactions.
export function writeIfCurrent(
  storage: StoragePort | undefined,
  book: Book,
  expected: string | null,
): { raw: string | null; issue?: SaveIssue } {
  if (storage) {
    try {
      const existing = storage.getItem(key)
      if (existing !== expected) return { raw: existing, issue: 'conflict' }
      const raw = JSON.stringify(book)
      if (write(storage, raw)) return { raw }
    } catch {
      return { raw: expected, issue: 'write' }
    }
  }
  return { raw: expected, issue: 'write' }
}
