import type { PuzzleProps } from './Puzzle'
import './settings.css'

export type Setting = { label: string; codes: string[]; options: string[] }
export function Settings({
  choices,
  answer,
  change,
  solved,
  fields,
  disabled = [],
}: Pick<PuzzleProps, 'answer' | 'change' | 'solved'> & {
  choices: Setting[]
  fields?: number[]
  disabled?: number[]
}) {
  const codes = answer.split(' ')
  return (
    <div className="settings">
      {choices.map(({ label, options, codes: entries }, i) => {
        if (fields && !fields.includes(i)) return null
        return (
          <label className="field" key={label}>
            {label}
            <select
              value={codes[i]}
              disabled={solved || disabled.includes(i)}
              onChange={(event) =>
                change(codes.map((code, j) => (i === j ? event.target.value : code)).join(' '))
              }
            >
              {options.map((option, k) => (
                <option key={entries[k]} value={entries[k]}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        )
      })}
    </div>
  )
}
