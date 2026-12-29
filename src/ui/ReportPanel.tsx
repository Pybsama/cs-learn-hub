import { FileSearch, Newspaper } from 'lucide-react'
import { useState } from 'react'
import {
  type Report,
  readReport,
  writeReport,
  refLetter,
  revision,
  remainingEvidence,
  verdicts,
} from '../engine/report'
import { Lab, Choices, TextEntry } from './Lab'
import type { PuzzleProps } from './Puzzle'
import './report.css'

type Props = PuzzleProps & { a: Report }

function focusRecords() {
  const first = document.getElementById('first-record')
  first?.focus({ preventScroll: true })
  first?.scrollIntoView({ block: 'center' })
}

export function ReportScene(props: Props) {
  return <EvidenceDesk key={props.solved ? 'recheck' : 'review'} {...props} />
}
function EvidenceDesk({ a, answer, change, solved }: Props) {
  const [removed, setRemoved] = useState('')
  const sheet = readReport(answer)
  const index = sheet.focus
  const { status, evidence } = sheet.items[index]
  const verified = solved ? revision(a, sheet, removed) : []
  const backup = removed ? remainingEvidence(a, sheet, removed) : []
  return (
    <Lab
      title="Evidence desk"
      subtitle="Fictional records"
      icon={<FileSearch size={20} aria-hidden />}
      theme="coral"
    >
      <div className="news-sheet">
        <h2>
          <Newspaper size={18} aria-hidden />
          {a.sheet}
        </h2>
        {solved && (
          <p className="source-question">
            What if a record goes missing? Hide one to see which statements still have enough evidence.
          </p>
        )}
        {a.records.map((record, i) => {
          const key = refLetter(i)
          const active = evidence.includes(key)
          const missing = removed.includes(key)
          return (
            <div className="record-slip" key={key}>
              <b>{key}</b>
              <span>{missing ? 'Record hidden' : record}</span>
              {solved ? (
                <button
                  type="button"
                  id={i === 0 ? 'first-record' : undefined}
                  onClick={() => setRemoved(missing ? removed.replace(key, '') : removed + key)}
                >
                  {missing ? 'Restore' : 'Hide'}
                  <span className="sr-only"> record {key}</span>
                </button>
              ) : (
                <button
                  type="button"
                  aria-label={`Cite ${key}`}
                  title={`Cite ${key}`}
                  disabled={status === 'Unverified'}
                  aria-pressed={active && status !== 'Unverified'}
                  onClick={() =>
                    change(
                      writeReport(answer, index, {
                        evidence: active ? evidence.replace(key, '') : evidence + key,
                      }),
                    )
                  }
                >
                  Cite{active && status !== 'Unverified' && <span aria-hidden> ✓</span>}
                </button>
              )}
            </div>
          )
        })}
      </div>
      {!solved ? (
        <div className="report-preview">
          <div className="strip-hint">
            <strong>Simulated AI report</strong>
            <small>Claim {index + 1}</small>
          </div>
          {a.claims.map((claim, i) => (
            <p key={claim.line.join('')} data-reading={i === index}>
              <b>{i + 1}.</b> {claim.line.join('')}
            </p>
          ))}
        </div>
      ) : (
        <div className="report-preview clean-copy">
          <div aria-live="polite" aria-atomic="true">
            <strong>{removed ? `Without ${[...removed].sort().join(', ')}` : 'Checked version'}</strong>
            {backup.map((proof, i) =>
              proof && [...sheet.items[i].evidence].some((key) => removed.includes(key)) ? (
                <p key={a.claims[i].line.join('')}>
                  Claim {i + 1} can use {[...proof].join(' and ')} instead.
                </p>
              ) : null,
            )}
            {verified.map((line) => (
              <p key={line}>{line}</p>
            ))}
            {!verified.length && <p>Leave this claim out until it can be verified.</p>}
            {a.claims.map(
              (c) =>
                c.status === 'Unverified' && <p key={c.clue}>Still to check · {a.sources[c.source]}</p>,
            )}
          </div>
          {removed && (
            <button
              type="button"
              className="restore-records"
              onClick={() => {
                setRemoved('')
                focusRecords()
              }}
            >
              Restore all records
            </button>
          )}
        </div>
      )}
    </Lab>
  )
}
export function ReportInput(props: Props) {
  const { a, answer, change, solved } = props
  if (solved)
    return (
      <button type="button" className="bare" onClick={focusRecords}>
        <FileSearch size={18} aria-hidden /> Try hiding a record
      </button>
    )
  const { items, focus } = readReport(answer)
  const item = items[focus]
  const current = a.claims[focus]
  const patch = (entry: Partial<typeof item>) => change(writeReport(answer, focus, entry))
  return (
    <>
      {items.length > 1 && (
        <fieldset className="lab-pick" disabled={solved}>
          <legend>Review each claim</legend>
          <div className="lab-buttons">
            {items.map((entry, i) => (
              <button
                key={a.claims[i].line.join('')}
                type="button"
                aria-pressed={i === focus}
                aria-label={`Claim ${i + 1} · ${entry.status || 'Open'}`}
                onClick={() => change(writeReport(answer, i, {}))}
              >
                {i + 1} · {entry.status || 'Open'}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <div className="report-line">{current.line.join('')}</div>
      <Choices
        label="How does the evidence fit?"
        options={verdicts}
        value={item.status}
        onPick={(status) => patch({ status })}
        disabled={solved}
      />
      {item.status === 'Unverified' ? (
        <div className="settings">
          <label className="field">
            Which source could settle it?
            <select
              disabled={solved}
              value={item.source}
              onChange={(event) => patch({ source: Number(event.target.value) })}
            >
              <option value={-1}>Choose a source</option>
              {a.sources.map((s, i) => (
                <option key={s} value={i}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          {item.source >= 0 && <span>{a.sources[item.source]}</span>}
        </div>
      ) : (
        <>
          <div className="sql-status" aria-live="polite">
            <b>Evidence for claim {focus + 1}</b>
            <span>
              {item.evidence
                ? `Cited ${[...item.evidence].sort().join(', ')}`
                : 'Use Cite on the records you need.'}
            </span>
          </div>
          {item.status === 'Contradicted' && (
            <TextEntry
              {...props}
              characters={40}
              label={`Replace “${current.line[1]}” with`}
              placeholder="Corrected detail only"
              answer={item.edit}
              change={(edit) => patch({ edit })}
            />
          )}
        </>
      )}
    </>
  )
}
