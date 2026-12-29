import { useState, useRef } from 'react'
import { Check, Circle, ChevronRight, ArrowUp } from 'lucide-react'
import { type Machine, themes, deck, limits, gateText } from '../../engine/studio/device'
import {
  type Project,
  checkDifference,
  reachability,
  screenIssue,
  projectChecklist,
} from '../../engine/studio/project'
import { setting, withRules, rules } from '../../engine/maker'
import { Settings } from '../Settings'
import { Choices } from '../Lab'
import { Draw } from './Draw'
import { Tests, Results } from './Tests'
import { ExportPage } from './Console'

const pages = ['Idea', 'Rules', 'Draw', 'Tests', 'Reflect'] as const
type Step = (typeof pages)[number]
type Props = { project: Project; update: (p: Project) => void }
function Idea({ project: p, update }: Props) {
  const m = p.device
  const [candidate, choose] = useState<Machine>()
  function replace(device: Machine) {
    choose(undefined)
    update({ ...p, device })
  }
  function field(label: string, value: string, max: number, change: (value: string) => void) {
    return (
      <label className="field" key={label}>
        {label}
        <input
          type="text"
          autoComplete="off"
          value={value}
          maxLength={max}
          onChange={(e) => change(e.target.value)}
        />
      </label>
    )
  }
  function patch(next: Partial<Machine>) {
    update({ ...p, device: { ...m, ...next } })
  }
  return (
    <>
      <details className="tag-help studio-ideas">
        <summary>Choose a brief or invent one</summary>
        <ul>
          <li>
            A signal for someone waiting on shore. What tells them it is safe to land in your story?
          </li>
          <li>A tiny virtual garden. What makes it bloom? What if you give it too much?</li>
          <li>A puzzle for a friend. Which sequence reveals the surprise?</li>
        </ul>
        <p>
          Choose a starting point to replace the current device. Your notes, tests and kept version stay
          here.
        </p>
        <div className="lab-buttons">
          {deck.map((device) => (
            <button
              type="button"
              key={device.title}
              aria-pressed={device === candidate}
              onClick={() => choose(device)}
            >
              {device.title}
            </button>
          ))}
        </div>
        {candidate && (
          <div className="studio-reach" role="status">
            <span>Replace the current labels, rules and drawings with {candidate.title}?</span>
            <button className="bare" type="button" onClick={() => replace(candidate)}>
              Replace design
            </button>
            <button className="bare" type="button" onClick={() => choose(undefined)}>
              Keep my design
            </button>
          </div>
        )}
      </details>
      {field('Project name', m.title, limits.title, (title) => patch({ title }))}
      <label className="field">
        My goal
        <textarea
          rows={2}
          maxLength={400}
          placeholder="Who is it for? What should they be able to do?"
          value={p.goal}
          onChange={(e) => update({ ...p, goal: e.target.value })}
        />
      </label>
      <div className="editor-pair">
        {field('Name A', m.buttons[0], limits.buttons, (label) =>
          patch({ buttons: [label, m.buttons[1]] }),
        )}
        {field('Name B', m.buttons[1], limits.buttons, (label) =>
          patch({ buttons: [m.buttons[0], label] }),
        )}
      </div>
      {field('Screen 1 message', m.messages[0], limits.messages, (message) =>
        patch({ messages: [message, m.messages[1]] }),
      )}
      {field('Screen 2 message', m.messages[1], limits.messages, (message) =>
        patch({ messages: [m.messages[0], message] }),
      )}
      <p className="studio-detail">
        Use invented names. Your playable page includes the title, labels and artwork. Goal and
        reflection stay in your work.
      </p>
    </>
  )
}
function Rules({ device: m, change }: { device: Machine; change: (m: Machine) => void }) {
  const seen = reachability(m)
  const problem = screenIssue(m)
  return (
    <>
      <p className="studio-detail">
        Each press updates the number n, then checks the condition. Screen 1 appears when it’s false. Try
        an input on the device.
      </p>
      <Settings
        choices={rules}
        fields={m.gate === 'odd' ? [0, 1, 2, 3, 5] : undefined}
        answer={setting(m)}
        change={(s) => change(withRules(m, s))}
        solved={false}
      />
      <div className="studio-reach" aria-live="polite">
        <code>Screen 2 if {gateText(m)}</code>
        <span>
          Reachable numbers ·{' '}
          {seen
            .map((v) => v.n)
            .sort((a, b) => a - b)
            .join(', ')}
        </span>
        {problem && <b>{problem}</b>}
      </div>
      <p className="studio-detail">
        Stop holds at the nearest end. Wrap goes from 9 back to 0, or 0 back to 9. Odd means an integer
        with remainder 1 when divided by 2.
      </p>
    </>
  )
}
export function Notes({ project: p, update }: Props) {
  return (
    <>
      <div className="studio-reach">
        <b>My goal</b>
        <span>{p.goal || 'Return to Idea to write a goal.'}</span>
      </div>
      <label className="field">
        What did you change and why?
        <textarea
          rows={4}
          value={p.reason}
          maxLength={400}
          placeholder="What surprised you? How do the tests support your choice?"
          onChange={(e) => update({ ...p, reason: e.target.value })}
        />
      </label>
      <p className="studio-detail">
        You judge how well your project meets its goal. The checks look at behaviour and whether you
        wrote a reflection. They cannot judge your words.
      </p>
      <Results project={p} />
    </>
  )
}
export function ProjectEditor({
  project: p,
  update,
  locked = false,
  practice = false,
}: Props & { locked?: boolean; practice?: boolean }) {
  const [page, go] = useState<Step>('Idea')
  const index = pages.indexOf(page)
  const setDevice = (device: Machine) => update({ ...p, device })
  const next =
    !practice && page === 'Tests'
      ? !p.first
        ? undefined
        : !checkDifference(p.first.device, p.device)
          ? 'Rules'
          : 'Reflect'
      : pages[index + 1]
  const checks = projectChecklist(p)
  const nav = useRef<HTMLFieldSetElement>(null)
  function visit(target: Step) {
    go(target)
    const btn = nav.current?.querySelectorAll('button')[pages.indexOf(target)]
    btn?.focus({ preventScroll: true })
    btn?.scrollIntoView({ block: 'nearest' })
  }
  return (
    <div className="maker-editor">
      {locked ? (
        <>
          <h2>{p.device.title}</h2>
          <p>{p.goal}</p>
          <Results project={p} />
          <p className="studio-detail">{p.reason}</p>
        </>
      ) : (
        <>
          <fieldset className="editor-nav" ref={nav} aria-label="Project sections">
            {pages.map((label) => (
              <button key={label} type="button" aria-pressed={page === label} onClick={() => go(label)}>
                {label}
              </button>
            ))}
          </fieldset>
          <button
            type="button"
            className="preview-jump bare"
            onClick={() => {
              const area = document.querySelector('.studio-preview')
              area
                ?.querySelector<HTMLButtonElement>('.pocket button:enabled')
                ?.focus({ preventScroll: true })
              area?.scrollIntoView({ block: 'start' })
            }}
          >
            <ArrowUp size={16} aria-hidden />
            Try my machine
          </button>
          {page === 'Idea' ? (
            <Idea project={p} update={update} />
          ) : page === 'Rules' ? (
            <Rules device={p.device} change={setDevice} />
          ) : page === 'Draw' ? (
            <>
              <Choices
                label="Palette"
                options={themes}
                value={p.device.theme}
                onPick={(theme) => setDevice({ ...p.device, theme })}
              />
              <Draw device={p.device} change={setDevice} />
            </>
          ) : page === 'Tests' ? (
            <Tests project={p} update={update} />
          ) : (
            <Notes project={p} update={update} />
          )}
          {next && (
            <button type="button" className="bare studio-next" onClick={() => visit(next)}>
              {next === 'Tests'
                ? 'Plan tests'
                : next === 'Rules' && p.first
                  ? 'Revise rules'
                  : `Next · ${next}`}
              <ChevronRight size={17} aria-hidden />
            </button>
          )}
          {!practice && (
            <div className="studio-list">
              {checks.map((check, i) => (
                <button
                  key={check.label}
                  type="button"
                  onClick={() => visit((['Idea', 'Tests', 'Tests', 'Reflect'] as const)[i])}
                >
                  {check.done ? (
                    <Check aria-label="Done" size={16} />
                  ) : (
                    <Circle aria-label="To do" size={14} />
                  )}{' '}
                  {check.label}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      <ExportPage m={p.device} />
    </div>
  )
}
