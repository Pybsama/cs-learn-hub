import type { ReactNode, Ref } from 'react'
import { RotateCcw } from 'lucide-react'
import { useGridKeys } from './useGridKeys'
import type { PuzzleProps } from './Puzzle'
import './lab.css'

export function Lab({
  icon,
  title,
  subtitle,
  children,
  theme = 'sea',
}: {
  icon: ReactNode
  title: string
  subtitle: string
  children: ReactNode
  theme?: string
}) {
  return (
    <div className={`scene lab-scene lab-${theme}`}>
      <div className="lab-head">
        <span>
          {icon}
          {title}
        </span>
        <small>{subtitle}</small>
      </div>
      {children}
    </div>
  )
}

export function TextEntry({
  label,
  placeholder,
  answer,
  change,
  solved,
  characters = 100,
  starter,
  info,
}: { label: string; placeholder: string; characters?: number; starter?: string; info?: string } & Pick<
  PuzzleProps,
  'answer' | 'change' | 'solved'
>) {
  return (
    <div className="code-input">
      <label className="field">
        {label}
        <input
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value={answer}
          disabled={solved}
          maxLength={characters}
          placeholder={placeholder}
          onChange={(e) => change(e.target.value)}
        />
      </label>
      {(info || starter !== undefined) && (
        <div className="edit-info">
          <span>{info}</span>
          {starter !== undefined && (
            <button
              type="button"
              className="bare"
              onClick={() => change(starter)}
              disabled={solved || answer === starter}
            >
              <RotateCcw size={15} aria-hidden /> Restore
            </button>
          )}
        </div>
      )}
    </div>
  )
}
export function TryCase({
  index,
  pick,
  labels,
  title = 'Preview row',
  selectRef,
}: {
  index: number
  pick: (index: number) => void
  labels: string[]
  title?: string
  selectRef?: Ref<HTMLSelectElement>
}) {
  return (
    <label className="trace-choose">
      {title}
      <select ref={selectRef} value={index} onChange={(e) => pick(Number(e.target.value))}>
        {labels.map((s, i) => (
          <option key={s} value={i}>
            {s}
          </option>
        ))}
      </select>
    </label>
  )
}

export function Strip({
  values,
  index,
  edge = false,
  onPick,
  locked = false,
  bytes = false,
  changed = [],
  append = false,
}: {
  values: (string | number)[]
  index?: number
  edge?: boolean
  onPick?: (i: number) => void
  locked?: boolean
  bytes?: boolean
  changed?: number[]
  append?: boolean
}) {
  const cells = edge ? [...values, '×'] : values
  const keyProps = useGridKeys(cells.length, cells.length, index)
  const strip = (
    <div className="cell-strip" style={{ gridTemplateColumns: `repeat(${cells.length},minmax(0,1fr))` }}>
      {cells.map((value, i) => {
        const outside = i === values.length
        const zero = bytes && value === '_'
        const label = `Index ${i}, ${outside ? 'outside' : zero ? 'null byte' : `value ${value}`}${bytes ? `, byte ${zero ? 0 : String(value).charCodeAt(0)}` : ''}`
        const contents = (
          <>
            <small>
              <i className="sr-only">Index {i},</i>
              <span aria-hidden>{i}</span>
            </small>
            <b>
              <i className="sr-only">{outside ? 'outside' : zero ? 'null byte' : 'value '}</i>
              {outside || zero ? <span aria-hidden>{zero ? '\\0' : value}</span> : value}
            </b>
            {bytes && (
              <span>
                <i className="sr-only">decimal </i>
                {zero ? 0 : String(value).charCodeAt(0)}
              </span>
            )}
          </>
        )
        const props = {
          className: 'cell',
          'data-active': i === index,
          'data-edge': outside,
          'data-null': zero,
          'data-changed': changed.includes(i),
        }
        const key = `index-${i}`
        return onPick ? (
          <button
            key={key}
            type="button"
            {...props}
            {...(append ? keyProps(i) : {})}
            disabled={locked}
            aria-pressed={append ? undefined : i === index}
            onClick={() => onPick(i)}
          >
            {contents}
          </button>
        ) : (
          <div role="img" aria-label={label} key={key} {...props}>
            {contents}
          </div>
        )
      })}
    </div>
  )
  return append ? (
    <div
      role="toolbar"
      aria-label="Add a read. Use the arrow keys to move between indices."
      data-key-grid
    >
      {strip}
    </div>
  ) : (
    strip
  )
}

export function Choices<T extends string>({
  label,
  options,
  value,
  onPick,
  disabled = false,
}: {
  label: string
  options: readonly T[]
  value: T | ''
  onPick: (value: T) => void
  disabled?: boolean
}) {
  return (
    <fieldset className="lab-pick" disabled={disabled}>
      <legend>{label}</legend>
      <div className="lab-buttons">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === value}
            onClick={() => onPick(option)}
          >
            {option}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
