import type { ReactNode, Ref } from 'react'
import { useCourse } from './Course'
import { restoredLink } from './courseRoute'
import { pluginVersion, validPluginDraft } from '../engine/check'
import type { Book } from '../progress/book'
import { hasWork } from '../progress/storage'
import { workshopsFor } from '../progress/workshops'

// The full catalogue includes all available workshop validators. Keep them out
// of the initial download so a backup can still be exported while offline.
export const workshops = workshopsFor({ pluginVersion, validPluginDraft })

export interface SelectedBackup {
  book: Book
  prompt: ReactNode
  success: ReactNode
}

export function DataInfo({ book }: { book: Book }) {
  const { byId } = useCourse()
  const unavailable = workshops.unavailable(book, byId)
  return (
    <>
      <p>
        We keep drafts from all courses, your attempts and feedback, hints used, when you tried or
        finished a task, and choices at the end of a session. We also save your postcard, drawing rules
        and workshop projects, including their artwork, code, inputs, tests and notes. Updates may leave
        older drafts in your backup.
      </p>
      {unavailable && <p className="note">{unavailable}</p>}
      <p>
        No sign-in is needed. Anyone using this browser profile can see this work. Avoid personal
        information. Clearing site data or closing a private browser can remove progress. Following an
        outside link opens a different site.
      </p>
      <p>
        Vercel hosts this site and may log requests. We use Vercel Web Analytics to count visits to
        public practice pages and lesson openings from those pages. Your answers, saved work and lesson
        history stay here. <a href="/practice/#privacy">How visits are counted</a>
      </p>
    </>
  )
}

export function backupContents(book: Book, source = 'This backup') {
  const parts: string[] = []
  const add = (label: string, count = 0) => {
    if (count) parts.push(`${count} ${label}${count === 1 ? '' : 's'}`)
  }
  add('attempt', book.attempts.length)
  add('prior task record', book.priorUse?.length)
  add('lesson record', Object.keys(book.runs).length)
  add('review record', Object.keys(book.reviews ?? {}).length)
  add('editable project', book.projects?.length)
  add('Python draft', Object.keys(book.python ?? {}).length)
  add('workshop draft', book.plugins?.length)
  add('archived draft', book.archived?.length)
  if (!parts.length) add('stopping point', book.stops?.length)
  if (book.postcard) parts.push('a pixel postcard')
  if (book.pattern) parts.push('a drawing rule')
  return parts.length
    ? `${source} contains ${new Intl.ListFormat('en').format(parts)}.`
    : 'This backup is empty. Restoring it will clear your current work.'
}

// Restoring a file requires the full set of validators. Backup download and clearing stay local.
export function RestoreFile({
  temporary,
  chooser,
  reading,
  download,
  onChange,
}: {
  temporary: boolean
  chooser: Ref<HTMLInputElement>
  reading: boolean
  download: (text: string, name: string) => void
  onChange: (state: { reading: boolean; error?: ReactNode; backup?: SelectedBackup }) => void
}) {
  const place = temporary ? 'this tab' : 'this browser'
  const {
    lessons,
    byId,
    actions: { parseBook, readBook },
  } = useCourse()
  const maxBytes = 8 * 1024 * 1024

  // Reuse local recovery on the file alone. A recovered copy must pass the same
  // import checks as any other file, and never becomes a pending restore here.
  function recoveredCopy(raw: string) {
    const { book, issue } = readBook(raw, lessons)
    if (issue !== 'invalid' || !hasWork(book)) return
    const copy = JSON.stringify(book)
    if (new Blob([copy]).size > maxBytes) return
    try {
      return { json: copy, contents: backupContents(parseBook(copy, lessons), 'The recovered copy') }
    } catch {
      return
    }
  }

  async function select(file: File | undefined) {
    onChange({ reading: !!file })
    if (!file) return
    let raw: string | undefined
    try {
      if (file.size > maxBytes) throw new Error('Choose a backup smaller than 8 MB.')
      raw = await file.text()
      const book = parseBook(raw, lessons)
      const href = restoredLink(book, byId) ?? workshops.restoredLink(book)
      onChange({
        reading: false,
        backup: {
          book,
          prompt: (
            <>
              <strong>
                <bdi>{file.name}</bdi>
              </strong>{' '}
              {backupContents(book)} Replace the work in {place}?
            </>
          ),
          success: (
            <>
              {temporary
                ? 'Backup opened in this tab. Download a copy before leaving.'
                : 'Backup restored.'}{' '}
              {href && <a href={href}>Open restored work</a>}
            </>
          ),
        },
      })
    } catch (e) {
      const copy = raw && recoveredCopy(raw)
      const reason =
        e instanceof SyntaxError
          ? 'That file is not valid JSON. Choose a CS Learn Hub backup.'
          : e instanceof Error
            ? e.message
            : 'This backup could not be read.'
      onChange({
        reading: false,
        error: copy ? (
          <>
            {reason} Your current work is unchanged.
            <p>{copy.contents}</p>
            <p>
              Keep the original. To restore just the readable work, download the recovered copy, choose
              that file above and confirm.
            </p>
            <div className="actions">
              <button
                type="button"
                className="secondary"
                onClick={() => download(copy.json, 'cs-learn-hub-recovered.json')}
              >
                Download recovered copy
              </button>
            </div>
          </>
        ) : (
          reason
        ),
      })
    }
  }
  return (
    <>
      <p>
        Restoring replaces the work in {place}. Download a backup first if you want to keep both
        versions.
      </p>
      <label className="field">
        Choose a backup
        <input
          ref={chooser}
          type="file"
          disabled={reading}
          accept=".json,application/json"
          onChange={(e) => select(e.target.files?.[0])}
        />
      </label>
      {reading && <p role="status">Checking this backup…</p>}
    </>
  )
}
