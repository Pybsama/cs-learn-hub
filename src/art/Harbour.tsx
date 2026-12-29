import { useEffect, useRef } from 'react'
import { drawHarbour } from './drawHarbour'

export function Harbour({ signal, sent }: { signal: number; sent: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const render = () => drawHarbour(canvas, canvas.clientWidth / canvas.clientHeight, signal, sent)
    render()
    const size = new ResizeObserver(render)
    size.observe(canvas)
    return () => size.disconnect()
  }, [signal, sent])
  return (
    <canvas
      className="harbour"
      ref={ref}
      role="img"
      aria-label={
        sent
          ? 'The lighthouse shines and the boat signals back.'
          : 'A sailboat waits for the lighthouse at dusk.'
      }
    />
  )
}
