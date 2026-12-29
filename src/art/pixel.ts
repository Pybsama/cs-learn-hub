// Draw on a small, integer grid. A seeded brush keeps the coast still as a signal changes.
export function brush(ctx: CanvasRenderingContext2D, seed = 617) {
  const { floor, round, abs } = Math
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
  const int = (low: number, high: number) => low + floor(rand() * (1 + high - low))
  function box(x: number, y: number, w: number, h: number, ink: string | CanvasGradient) {
    ctx.fillStyle = ink
    ctx.fillRect(round(x), round(y), round(w), round(h))
  }
  function line(x1: number, y1: number, x2: number, y2: number, ink: string) {
    const n = Math.max(abs(x2 - x1), abs(y2 - y1), 1)
    for (let i = 0; i <= n; i++) box(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, 1, 1, ink)
  }
  function oval(x: number, y: number, a: number, b: number, ink: string) {
    for (let j = -b; j <= b; j++) {
      const dx = round(a * Math.sqrt(1 - (j / (b + 0.4)) ** 2))
      box(x - dx, y + j, 2 * dx + 1, 1, ink)
    }
  }
  function shape(ink: string, ...points: number[]) {
    const ys = points.filter((_, i) => i % 2 !== 0)
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const xs: number[] = []
      for (let i = 0; i < points.length; i += 2) {
        const j = (i + 2) % points.length
        const y1 = points[i + 1],
          y2 = points[j + 1]
        if ((y1 <= y && y < y2) || (y2 <= y && y < y1)) {
          xs.push(round(points[i] + ((y - y1) / (y2 - y1)) * (points[j] - points[i])))
        }
      }
      xs.sort((a, b) => a - b)
      for (let i = 0; i < xs.length - 1; i += 2) box(xs[i], y, xs[i + 1] - xs[i], 1, ink)
    }
  }
  function glow(x: number, y: number, r: number, color: string) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, r)
    light.addColorStop(0, color)
    light.addColorStop(1, `${color.slice(0, 7)}00`)
    box(x - r, y - r, 2 * r, 2 * r, light)
  }
  return { rand, int, box, line, oval, shape, glow }
}
export type Brush = ReturnType<typeof brush>
