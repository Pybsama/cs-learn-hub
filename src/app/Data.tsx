import { Glyph } from '../art/Glyph'
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { useCourse } from './Course'
import type { Book } from '../progress/book'
import type { SelectedBackup } from './RestoreFile'
import type { Session } from './useBook'

type Change = 'clear' | 'restore'
type Result = { current: Book; action: Change; error: boolean; message: ReactNode }

function download(text: string, name: string) {
  const file = new Blob([text], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

export function Data({ session, failed }: { session: Session; failed: boolean }) {
  const { panels } = useCourse()
  const { book, replaceBook, previousSave, temporary, issue, retrySave } = session
  const [decision, setDecision] = useState<{
    target: SelectedBackup | 'clear'
    current: Book
    temporary: boolean
  }>()
  const pending =
    decision?.current === book && decision.temporary === temporary ? decision.target : undefined
  const cancel = useRef<HTMLButtonElement>(null)
  const clearButton = useRef<HTMLButtonElement>(null)
  const chooser = useRef<HTMLInputElement>(null)
  const previous = useRef<typeof pending>(undefined)
  useLayoutEffect(() => {
    if (pending) cancel.current?.focus()
    else if (previous.current) {
      const source = previous.current === 'clear' ? clearButton : chooser
      source.current?.focus()
    }
    previous.current = pending
  }, [pending])
  function setPending(target: SelectedBackup | 'clear' | undefined) {
    setDecision(target ? { target, current: book, temporary } : undefined)
  }
  const place = temporary ? 'this tab' : 'this browser'
  const [reading, setReading] = useState(false)
  const [result, setResult] = useState<Result>()
  const error = result?.current === book && result.error
  // Keep the selected filename visible until the learner acts. Clearing the
  // field afterwards also allows the same file to be picked again.
  useLayoutEffect(() => {
    if (!reading && !error && (!pending || pending === 'clear') && chooser.current)
      chooser.current.value = ''
  }, [pending, reading, error])
  const action = pending === 'clear' ? 'clear' : 'restore'
  function confirm() {
    if (!pending) return
    const clear = pending === 'clear'
    const replacement = replaceBook(clear ? undefined : pending.book)
    setPending(undefined)
    setResult({
      current: replacement || book,
      action,
      error: !replacement,
      message: !replacement
        ? 'The browser could not change saved data. Your previous work is still here.'
        : clear
          ? `Saved work cleared from ${place}.`
          : pending.success,
    })
  }
  // Keep local actions above the panels that arrive with the full catalogue.
  // A download must not move a control between pointer down and pointer up.
  const confirmation = pending && (
    <div className="note notice">
      <p id="data-confirmation">
        {pending === 'clear'
          ? `Clear all CS Learn Hub lessons, reviews, attempts and creations from ${place}? This cannot be undone.`
          : pending.prompt}
      </p>
      <div className="actions">
        <button
          ref={cancel}
          aria-describedby="data-confirmation"
          className="secondary"
          type="button"
          onClick={() => setPending(undefined)}
        >
          Cancel
        </button>
        <button aria-describedby="data-confirmation" className="primary" type="button" onClick={confirm}>
          {pending === 'clear'
            ? `Clear ${place}`
            : temporary
              ? 'Use in this tab'
              : 'Restore this backup'}
        </button>
      </div>
    </div>
  )
  function feedback(section: Change) {
    if (pending) return section === action ? confirmation : null
    if (result?.current !== book || result.action !== section) return null
    return error ? (
      <div className="note notice" role="alert">
        {result.message}
      </div>
    ) : (
      <p className="note success" role="status">
        {result.message}
      </p>
    )
  }
  return (
    <article className="page review-page">
      <h1>My data</h1>
      <p className="lead">
        {temporary
          ? 'You are working in a temporary copy. Restoring or clearing affects only this tab. Reloading closes the temporary copy.'
          : 'Your work belongs to this browser profile. You can take a copy or clear your work here.'}
      </p>
      <section className="review-card data-body">
        <h2>
          <Glyph name="Download" size={23} /> Back up or clear
        </h2>
        <p>
          One backup includes all your courses. Download a copy before you clear or replace your saved
          work.
        </p>
        {issue === 'invalid' && (
          <p>
            Download backup keeps the work that could be read. Download previous save keeps the original
            file, including any damaged entries.
          </p>
        )}
        {issue === 'conflict' && (
          <p>
            Download backup keeps this tab’s work.{' '}
            {previousSave === null
              ? 'The other tab cleared the saved copy.'
              : 'Download browser copy keeps the other saved version.'}{' '}
            Reload after downloading to use the browser copy.
          </p>
        )}
        <div className="actions">
          <button
            type="button"
            className="primary"
            onClick={() => download(JSON.stringify(book), 'cs-learn-hub.json')}
          >
            <Glyph name="Download" size={18} />
            Download backup
          </button>
          {previousSave !== null && (
            <button
              type="button"
              className="secondary"
              onClick={() =>
                download(previousSave, issue === 'invalid' ? 'previous-save.json' : 'browser-copy.json')
              }
            >
              {issue === 'invalid' ? 'Download previous save' : 'Download browser copy'}
            </button>
          )}
          {issue === 'write' && (
            <button type="button" className="secondary" onClick={retrySave}>
              Try saving again
            </button>
          )}
          {!pending && !reading && (
            <button
              ref={clearButton}
              className="bare danger"
              type="button"
              onClick={() => {
                setPending('clear')
                setResult(undefined)
              }}
            >
              <Glyph name="Trash2" size={17} />{' '}
              {temporary ? 'Clear work in this tab' : 'Clear saved work'}
            </button>
          )}
        </div>
        {feedback('clear')}
      </section>
      <section className="review-card data-body">
        <h2>
          <Glyph name="FolderOpen" size={23} /> Restore a backup
        </h2>
        {!panels && (
          <p role="status" className="note">
            {!failed
              ? 'Loading the rest of the course to check backups…'
              : issue
                ? 'Download a copy before reloading. Reconnect to check backups and review evidence.'
                : 'Reconnect and reload to review evidence or restore a backup.'}
          </p>
        )}
        {panels ? (
          <panels.RestoreFile
            temporary={temporary}
            chooser={chooser}
            reading={reading}
            download={download}
            onChange={({ reading, error, backup }) => {
              setPending(backup)
              setResult(
                error ? { current: book, action: 'restore', error: true, message: error } : undefined,
              )
              setReading(reading)
            }}
          />
        ) : (
          <p>
            Unavailable lessons and projects haven’t been checked. Download a backup and check it after
            reconnecting before you clear all work from {place}.
          </p>
        )}
        {feedback('restore')}
      </section>
      <section className="review-card data-body">
        <h2>
          <Glyph name="HardDrive" size={23} /> What stays here
        </h2>
        {panels ? (
          <panels.DataInfo book={book} />
        ) : (
          <p>
            This browser stores drafts, projects and progress. Anyone using this profile can see them.
            Avoid personal information. <a href="/practice/#privacy">How visits are counted</a>
          </p>
        )}
        {panels && <panels.EvidenceDetails book={book} />}
      </section>
    </article>
  )
}
