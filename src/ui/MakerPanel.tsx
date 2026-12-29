import { useState } from 'react'
import { Gamepad2, ArrowDown } from 'lucide-react'
import { type Maker, withRules, rules } from '../engine/maker'
import { type Machine, actionText, gateText } from '../engine/studio/device'
import { type Project, encodeProject, readProject, outcome } from '../engine/studio/project'
import { Lab, TextEntry } from './Lab'
import { Settings } from './Settings'
import { Console, Play, MachineSource } from './studio/Console'
import { ProjectEditor } from './studio/Editor'
import type { PuzzleProps } from './Puzzle'
import { Records } from './Records'

type Props = PuzzleProps & { a: Maker }
function RuleCard({ m }: { m: Machine }) {
  return (
    <div className="machine-card">
      <b>
        Start at {m.start} · {m.edge === 'wrap' ? 'wrap around' : 'stop at the limits'}
      </b>
      <div>
        A · {actionText[m.ops[0]]} &nbsp; B · {actionText[m.ops[1]]}
      </div>
      <code>Screen 2 if {gateText(m)}</code>
    </div>
  )
}
export function StudioPreview({ project, locked = false }: { project: Project; locked?: boolean }) {
  const [version, swap] = useState<string>()
  const current = encodeProject(project)
  const viewFirst = version === current && !!project.first
  const m = viewFirst && project.first ? project.first.device : project.device
  return (
    <div className="studio-preview">
      <Lab
        title="Pocket studio"
        subtitle={viewFirst ? 'First version' : 'Current version'}
        icon={<Gamepad2 size={20} aria-hidden />}
        theme="iris"
      >
        <Play m={m} />
        {project.first && (
          <button
            className="swap-version"
            aria-pressed={viewFirst}
            type="button"
            onClick={() => swap(viewFirst ? undefined : current)}
          >
            {viewFirst ? 'Back to current version' : 'Play first version'}
          </button>
        )}
        <RuleCard m={m} />
        <MachineSource m={m} />
        {!locked && (
          <button
            type="button"
            className="preview-jump swap-version"
            onClick={() => {
              const nav = document.querySelector('.editor-nav')
              nav
                ?.querySelector<HTMLButtonElement>('[aria-pressed=true]')
                ?.focus({ preventScroll: true })
              nav?.scrollIntoView({ block: 'start' })
            }}
          >
            Back to editor
            <ArrowDown size={16} aria-hidden />
          </button>
        )}
      </Lab>
    </div>
  )
}
export function MakerScene({ a, answer, change, checked, solved, help }: Props) {
  if (a.mode === 'build') return <StudioPreview project={readProject(answer)} locked={solved} />
  const m = a.mode === 'fix' ? withRules(a.device, answer) : a.device
  const show = a.mode !== 'forecast' || checked || help > 1 || solved
  return (
    <Lab
      title="Pocket studio"
      subtitle="Number · 0 to 9"
      icon={<Gamepad2 size={20} aria-hidden />}
      theme="iris"
    >
      {a.mode === 'play' ? (
        <Console m={m} limit={a.limit} run={change} keys={answer} disabled={solved} />
      ) : (
        show && <Play m={m} />
      )}
      <RuleCard m={m} />
      {a.mode === 'fix' && (
        <Records
          caption="Each test starts over"
          columns={['Presses', 'Goal', 'Now']}
          rows={a.cases.map(([keys, value, screen]) => {
            const result = outcome(m, keys)
            return [keys, `${value} · screen ${screen}`, `${result.value} · screen ${result.screen}`]
          })}
        />
      )}
      {a.mode === 'forecast' && (
        <Records
          caption="Fresh start for each row"
          columns={['Presses', 'Screen']}
          rows={a.inputs.map((keys) => [keys, show ? outcome(m, keys).screen : '?'])}
        />
      )}
      <MachineSource m={m} />
    </Lab>
  )
}
export function MakerInput(props: Props) {
  const { a, answer, solved, change } = props
  if (a.mode === 'build')
    return (
      <ProjectEditor
        project={readProject(answer)}
        update={(p) => change(encodeProject(p))}
        locked={solved}
      />
    )
  if (a.mode === 'play')
    return (
      <div className="lab-result">
        <span>Use up to {a.limit} presses</span>
        <code>{answer || 'Try A or B'}</code>
      </div>
    )
  if (a.mode === 'forecast')
    return (
      <TextEntry
        {...props}
        label="Final screens from top to bottom"
        placeholder="Screen numbers"
        info="Use 1 or 2, separated by spaces."
      />
    )
  return <Settings {...props} choices={rules} fields={a.fields} />
}
