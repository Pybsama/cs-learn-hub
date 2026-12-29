import { useState, type KeyboardEvent } from 'react'

/** One Tab stop for a rectangle of native buttons. Leave Space and Enter to the browser.
 * Left and Right stay in the same row. Only arrow keys, Home and End move the focus.
 */
export function useGridKeys(width: number, count: number, start = 0) {
  const [active, select] = useState(start)
  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const row = index - (index % width)
    const last = Math.min(row + width - 1, count - 1)
    const target: Record<string, number> = {
      ArrowRight: Math.min(last, index + 1),
      ArrowLeft: Math.max(row, index - 1),
      ArrowUp: index < width ? index : index - width,
      ArrowDown: index + width >= count ? index : index + width,
      Home: event.ctrlKey ? 0 : row,
      End: event.ctrlKey ? count - 1 : last,
    }
    if (!Object.hasOwn(target, event.key) || event.metaKey || event.altKey) return
    event.preventDefault()
    const root = event.currentTarget.closest('[data-key-grid]')
    root?.querySelectorAll('button')[target[event.key]]?.focus()
  }
  return (index: number) => ({
    tabIndex: index === Math.min(count - 1, active) ? 0 : -1,
    onFocus: () => select(index),
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => move(event, index),
  })
}
