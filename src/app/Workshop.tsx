import { useState, useRef } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  ArrowRight,
  Copy,
  Download,
  FileInput,
  Plus,
  Trash2,
} from 'lucide-react'
import type { Session } from './useBook'
import { type Machine, deck, skins } from '../engine/studio/device'
import { createProject, encodeProject, type Project } from '../engine/studio/project'
import {
  collection,
  copyProject,
  projectId,
  changeProjects,
  importProject,
  type Entry,
} from '../progress/projects'
import { StudioPreview } from '../ui/MakerPanel'
import { ProjectEditor } from '../ui/studio/Editor'
import { saveFile } from '../ui/studio/Console'
import '../ui/studio/workshop.css'

const sketch: Machine = {
  ...deck[0],
  title: '',
  buttons: ['Up', 'Down'],
  messages: ['Before', 'After'],
  theme: 'peach',
  pictures: ['0'.repeat(64), '0'.repeat(64)],
}
const offers = [
  { device: deck[0], prompt: 'Can you make the flower bloom for just one press?' },
  { device: deck[1], prompt: 'How could one button turn day into night and back?' },
  { device: deck[2], prompt: 'Can a boat send a secret signal?' },
  { device: sketch, prompt: 'Invent two actions. What will they change?' },
]

function Sample({ m }: { m: Machine }) {
  const palette = skins[m.theme]
  return (
    <span className="project-image" style={{ background: palette.cover }} aria-hidden>
      {m === sketch ? (
        <Plus size={36} />
      ) : (
        <svg
          viewBox="-1 -1 10 10"
          role="presentation"
          width="65"
          height="65"
          style={{ background: palette.paper }}
        >
          {[...m.pictures[1]].map((color, i) => {
            const row = Math.floor(i / 8),
              column = i % 8
            return (
              <rect
                key={`${row}-${column}`}
                y={row}
                x={column}
                width=".92"
                height=".92"
                rx=".08"
                fill={palette.ink[Number(color)]}
              />
            )
          })}
        </svg>
      )}
    </span>
  )
}
function Samples({ create }: { create: (p: Project) => void }) {
  const [error, show] = useState('')
  const [loading, busy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  async function restore(file: File | undefined) {
    if (!file) return
    busy(true)
    show('')
    try {
      if (file.size > 64000) throw new Error()
      const content = await file.text()
      if (input.current) create(importProject(content))
    } catch {
      show(
        'Choose an editable pocket project (.json) from CS Learn Hub. Open a playable page directly in your browser, or restore a full backup in My data. Your projects are unchanged.',
      )
    } finally {
      busy(false)
    }
  }
  return (
    <section className="starter-ideas">
      <h2>Start a new project</h2>
      <p>Pick an idea to change or draw your own. Everything is editable.</p>
      <div className="starter-grid">
        {offers.map(({ device, prompt }) => (
          <button
            key={device.theme}
            type="button"
            className="starter"
            onClick={() => create(createProject(device))}
          >
            <Sample m={device} />
            <span className="starter-label">
              <strong>{device.title || 'Blank canvas'}</strong>
              <span>{prompt}</span>
            </span>
            <Plus aria-hidden size={18} />
          </button>
        ))}
      </div>
      <div className="import-work">
        <label className="field">
          <span>
            <FileInput size={18} aria-hidden />
            Open an editable project
          </span>
          <input
            ref={input}
            type="file"
            accept=".json,application/json"
            disabled={loading}
            onChange={(e) => {
              restore(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </label>
        <p>
          Opens a project file as a new copy here. To restore your whole collection, visit{' '}
          <a href="#/data">My data</a>.
        </p>
      </div>
      {error && (
        <p role="alert" className="note notice">
          {error}
        </p>
      )}
    </section>
  )
}
function Shelf({ entries }: { entries: Entry[] }) {
  if (!entries.length) return null
  return (
    <section className="saved-work">
      <h2>My projects</h2>
      <div className="project-grid">
        {entries.map(({ id, project: p, locked, updated }) => (
          <a href={`#/studio/${id}`} key={id} className="creation-link">
            <Sample m={p.device} />
            <span>
              <strong>{p.device.title.trim() || 'Untitled project'}</strong>
              <small>
                {locked ? 'Lesson version' : 'Editable'} ·{' '}
                {new Date(updated).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </small>
            </span>
            <ArrowRight size={18} aria-hidden />
          </a>
        ))}
      </div>
    </section>
  )
}

function Library({
  entries,
  create,
  session,
}: {
  entries: Entry[]
  create: (p: Project) => void
  session: Session
}) {
  const lesson = session.book.runs.studio
  return (
    <article className="page workshop">
      <a href="#/explore" className="back">
        <ArrowLeft size={16} aria-hidden />
        Explore
      </a>
      <h1>Pocket studio</h1>
      <p className="lead">
        Make a tiny machine with two buttons and a number from 0 to 9. Give it a pair of pictures, change
        the rules and try it out. Keep a playable page when you like what happens.
      </p>
      <a className="workshop-guide" href="#/learn/studio">
        {lesson && !lesson.complete
          ? 'Continue the guided project'
          : lesson
            ? 'Revisit the project lesson'
            : 'Learn how with a guided project'}{' '}
        <ArrowUpRight size={18} aria-hidden />
      </a>
      <Shelf entries={entries} />
      <Samples create={create} />
      <p className="studio-detail">
        {session.warning
          ? 'Keep this tab open and download your work before leaving.'
          : 'Projects are saved in this browser. Anyone using this profile can open them.'}{' '}
        Free experiments stay separate from lesson progress.
      </p>
    </article>
  )
}
function AllProjects() {
  return (
    <a className="back" href="#/studio">
      <ArrowLeft size={17} aria-hidden />
      All projects
    </a>
  )
}

export function Workshop({ session, id }: { session: Session; id?: string }) {
  const { book, editProjects, warning } = session
  const [confirm, ask] = useState(false)
  const shelf = collection(book)
  const entry = shelf.find((row) => row.id === id)
  function create(p: Project) {
    const updated = Date.now()
    const next = projectId(book.projects ?? [], updated)
    const project = { id: next, updated, answer: encodeProject(p) }
    editProjects((all) => changeProjects(all, { type: 'add', project }))
    location.hash = `#/studio/${next}`
  }
  if (!id) return <Library entries={shelf} create={create} session={session} />
  if (!entry)
    return (
      <section className="summary">
        <h1>This project isn’t here</h1>
        <p className="lead">
          It may have been removed or saved in a different browser. You can open an editable copy from
          your projects page.
        </p>
        <AllProjects />
      </section>
    )
  const { locked, project: p } = entry
  function edit(next: Project) {
    if (!id || locked) return
    ask(false)
    const project = { id, updated: Date.now(), answer: encodeProject(next) }
    editProjects((all) => changeProjects(all, { type: 'edit', project }))
  }
  function remove() {
    if (!id || locked) return
    editProjects((all) => changeProjects(all, { type: 'remove', id }))
    location.hash = '#/studio'
  }
  return (
    <article className="page workshop">
      <AllProjects />
      <div className="workshop-header">
        <div>
          <h1>{locked ? 'Your lesson project' : 'Pocket studio'}</h1>
          <p>
            {locked
              ? 'Make a copy to change this version. Your lesson record stays as it is.'
              : warning
                ? 'Download a copy to keep your changes.'
                : 'Changes are saved in this browser. Make a copy to try another idea.'}
          </p>
        </div>
        <button type="button" className="secondary" onClick={() => create(copyProject(p))}>
          <Copy size={18} aria-hidden />
          Make a copy
        </button>
      </div>
      <div className="experience studio-work">
        <StudioPreview project={p} locked={locked} />
        <div className="controls">
          <ProjectEditor project={p} update={edit} locked={locked} practice />
          <div className="project-backup">
            <button
              type="button"
              className="bare"
              onClick={() => saveFile(encodeProject(p), 'application/json', 'pocket-project.json')}
            >
              <Download size={17} aria-hidden />
              Download editable project
            </button>
            <p>
              The editable file includes notes, tests and saved versions. The playable page includes only
              the device.
            </p>
            {!locked &&
              (confirm ? (
                <fieldset className="note notice" aria-label="Confirm deletion">
                  <p>
                    Delete “{p.device.title || 'Untitled project'}” from this browser? This cannot be
                    undone.
                  </p>
                  <div className="actions">
                    <button className="secondary" type="button" onClick={() => ask(false)}>
                      Cancel
                    </button>
                    <button className="bare danger" type="button" onClick={remove}>
                      Delete this project
                    </button>
                  </div>
                </fieldset>
              ) : (
                <button className="bare danger" type="button" onClick={() => ask(true)}>
                  <Trash2 size={16} aria-hidden />
                  Delete project
                </button>
              ))}
          </div>
        </div>
      </div>
    </article>
  )
}
