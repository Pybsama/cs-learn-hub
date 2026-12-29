import { type CSSProperties, useState } from 'react'
import { Download, Undo2, RotateCcw } from 'lucide-react'
import { type Machine, runMachine, skins, codeForMachine } from '../../engine/studio/device'
import { palette, offlinePage } from '../../engine/studio/offline'
import { Listing } from '../Workbench'
import sheet from './device.css?raw'
import './device.css'
import './studio.css'

export function saveFile(content: string, type: string, name: string) {
  const a = document.createElement('a')
  const url = URL.createObjectURL(new Blob([content], { type }))
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}
export function ExportPage({ m }: { m: Machine }) {
  return (
    <button
      type="button"
      className="secondary export-machine"
      onClick={() => saveFile(offlinePage(m, sheet), 'text/html;charset=utf-8', 'pocket-machine.html')}
    >
      <Download size={18} aria-hidden /> Download playable page
    </button>
  )
}
export function Console({
  m,
  keys,
  run,
  limit = 16,
  disabled = false,
}: {
  m: Machine
  keys: string
  run: (s: string) => void
  limit?: number
  disabled?: boolean
}) {
  const frames = runMachine(m, keys)
  const display = frames[frames.length - 1]
  const full = keys.length >= limit
  return (
    <>
      <div className="pocket" style={palette(m) as CSSProperties}>
        <div className="pocket-name">
          <span>{m.title || 'Name your creation'}</span>
          <i aria-hidden />
        </div>
        <div className="pocket-screen">
          <div className="pocket-pixels" aria-hidden>
            {[...display.picture].map((p, i) => {
              const cell = i + 1
              return <i key={cell} style={{ background: skins[m.theme].ink[Number(p)] }} />
            })}
          </div>
          <div className="pocket-text" aria-live="polite" aria-atomic="true">
            <small>Screen {display.active ? 2 : 1}</small>
            <strong>{display.value}</strong>
            <span>{display.message || '…'}</span>
          </div>
        </div>
        <div className="pocket-keys">
          {(['A', 'B'] as const).map((key, i) => (
            <button type="button" key={key} disabled={full || disabled} onClick={() => run(keys + key)}>
              <b>{key}</b> <span>{m.buttons[i]}</span>
            </button>
          ))}
        </div>
        <div className="pocket-foot">
          <button type="button" disabled={disabled || !keys} onClick={() => run('')}>
            <RotateCcw size={16} aria-hidden />
            Restart
          </button>
          <button
            type="button"
            aria-label="Undo press"
            disabled={disabled || !keys}
            onClick={() => run(keys.slice(0, -1))}
          >
            <Undo2 size={16} aria-hidden />
            Undo
          </button>
          <i aria-hidden />
        </div>
      </div>
      <div className="play-trace">
        <span>Presses</span> <b>{keys || '—'}</b>
        {full && <span>Restart or undo to play again.</span>}
      </div>
    </>
  )
}
export function Play({ m }: { m: Machine }) {
  const [keys, run] = useState('')
  return <Console m={m} keys={keys} run={run} />
}
export function MachineSource({ m }: { m: Machine }) {
  return (
    <details className="machine-source">
      <summary>See the rules in Python</summary>
      <p>
        Start with n. For each A or B, set n to the result of press(n, key). Use screen(n) to choose the
        picture after each change.
      </p>
      <Listing code={codeForMachine(m)} />
    </details>
  )
}
