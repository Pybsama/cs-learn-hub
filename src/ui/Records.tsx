import type { ReactNode } from 'react'
import './records.css'

type Cell = string | number | null | ReactNode
export function Records({
  caption,
  columns,
  rows,
  highlight = [],
  pick,
  through,
  indexLabel = 'Row',
  indexHeader = indexLabel,
}: {
  caption: string
  columns: readonly string[]
  rows: readonly (readonly Cell[])[]
  highlight?: number[]
  pick?: (index: number) => void
  through?: number
  indexLabel?: string
  indexHeader?: string
}) {
  return (
    <table className="records">
      <caption>{caption}</caption>
      <thead>
        <tr>
          {pick && <th scope="col">{indexHeader}</th>}
          {columns.map((name) => (
            <th key={name} scope="col">
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => {
          const active = highlight.includes(i)
          const id = `${indexLabel} ${i + 1}`
          return (
            <tr key={id} data-print={active}>
              {pick && (
                <th scope="row">
                  <button
                    type="button"
                    aria-label={id}
                    aria-pressed={active}
                    disabled={through !== undefined && i > through}
                    onClick={() => pick(i)}
                  >
                    {i + 1}
                  </button>
                </th>
              )}
              {row.map((cell, j) => (
                <td key={columns[j]}>
                  {cell === null ? <span className="null-cell">NULL</span> : cell}
                </td>
              ))}
            </tr>
          )
        })}
        {!rows.length && (
          <tr>
            <td colSpan={columns.length + (pick ? 1 : 0)}>No rows</td>
          </tr>
        )}
      </tbody>
    </table>
  )
}
