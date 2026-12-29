import { type Brush, brush } from './pixel'

const ink = '#172142'
const gold = '#fff29c'
const cream = '#fff1cb'
const coral = '#fe6754'

/** The zero point in this scene is the waterline. Extra width adds coast, never cropped controls. */
export function drawHarbour(canvas: HTMLCanvasElement, ratio: number, signal: number, sent: boolean) {
  const ctx = canvas.getContext('2d')
  if (!ctx || ratio <= 0) return
  const height = Math.round(Math.max(214, Math.min(305, 272 / ratio ** 0.7)))
  const width = Math.round(height * ratio)
  canvas.width = width
  canvas.height = height
  const horizon = Math.round(height * 0.678)
  const tower = Math.round(width * 0.715)
  const boat = Math.round(width * 0.258) + (sent ? 23 : 0)
  ctx.translate(0, horizon)
  const b = brush(ctx)
  const { box, int, oval, glow, line, shape } = b
  const sky = ctx.createLinearGradient(0, -horizon, 0, 0)
  sky.addColorStop(0, '#21266a')
  sky.addColorStop(0.22, '#4948a2')
  sky.addColorStop(0.48, '#9570ce')
  sky.addColorStop(0.68, '#f692ad')
  sky.addColorStop(0.85, '#ffbc8c')
  sky.addColorStop(1, '#ffe2a7')
  box(0, -horizon, width, horizon, sky)
  glow(boat, -11, 106, '#ffba6277')
  for (let i = 0; i < width * 0.48; i++) {
    const x = int(0, width),
      y = int(-horizon, -58)
    box(x, y, 1, 1, i % 3 ? '#fffaf480' : '#fff7d9')
    if (i % 17 === 0) {
      box(x - 1, y, 3, 1, '#ffffff95')
      box(x, y - 2, 1, 5, '#ffe7c69c')
      box(x, y, 1, 1, '#ffffff')
    }
  }
  const mx = Math.floor(width * 0.19),
    my = -horizon + 36
  glow(mx, my, 33, '#fff7d445')
  for (let y = -10; y <= 10; y++) {
    for (let x = -10; x <= 10; x++) {
      if (x * x + y * y <= 103 && (x - 5) ** 2 + (y + 4) ** 2 > 81) box(mx + x, my + y, 1, 1, '#fff6cd')
    }
  }
  function cloud(
    x: number,
    y: number,
    w: number,
    h: number,
    light: string,
    medium: string,
    deep: string,
  ) {
    const parts = Array.from({ length: int(8, 15) }, () => {
      const offset = int(0, w)
      return [
        x + offset,
        int(2, Math.ceil(h * (1 - Math.abs(offset / w - 0.5)))) + 1,
        int(3, Math.ceil(w * 0.14)),
      ]
    })
    for (const [offset, color] of [
      [2, light],
      [0, medium],
      [-3, deep],
    ] as const) {
      for (const [cx, hh, ww] of parts) {
        if (offset === -3 && hh < 6) continue
        for (let i = 0; i < hh + offset; i++) {
          const dx = Math.floor(ww * Math.sqrt(1 - (i / (hh + offset)) ** 2))
          box(cx - dx, y + offset - i, dx * 2, 1, color)
        }
      }
    }
    for (let j = 0; j < 11; j++) box(int(x - 16, x + w + 5), y + int(1, 6), int(2, 16), 1, light)
  }
  cloud(width - 80, -101, 100, 16, '#da8cc0', '#9462bc', '#7759b2')
  cloud(-12, -80, width * 0.34, 13, '#ffb29f', '#db82b4', '#bb73be')
  cloud(width * 0.22, -70, width * 0.2, 7, '#ffb89e', '#e889ac', '#dd86b2')
  cloud(width * 0.43, -43, width * 0.5, 17, '#ffd49c', '#ff9b9d', '#ed85a8')
  cloud(-40, -34, width * 0.38, 15, '#ffd59d', '#ff9d94', '#f18baa')
  for (let i = 0; i < 35; i++) box(int(0, width), int(-45, -11), int(2, 22), 1, '#ffddae89')
  // Distant slopes become cooler and darker as they approach the viewer.
  for (let layer = 0; layer < 3; layer++) {
    let noise = 0
    const colors = ['#c781a2', '#8b68aa', '#5f5698']
    for (let x = 0; x < width; x++) {
      noise = Math.max(-4, Math.min(4, noise + int(-1, 1)))
      const fall = Math.min(1, Math.abs(x / width - 0.32) * 3)
      const peak =
        (1 + 0.53 * Math.sin(x / 22 + layer * 1.89) + 0.24 * Math.cos(x / 5.4)) * (28 - layer * 7)
      const size = Math.max(0, Math.round(fall * peak + noise + 6 - layer * 4))
      box(x, -size, 1, size, colors[layer])
      if (size > 5 && layer === 2 && x % 3 === 0) box(x, -size - int(1, 4), 1, 5, colors[2])
    }
  }
  const sea = ctx.createLinearGradient(0, 0, 0, height - horizon)
  sea.addColorStop(0, '#9675b8')
  sea.addColorStop(0.15, '#5769ae')
  sea.addColorStop(0.41, '#33569c')
  sea.addColorStop(0.75, '#243c82')
  sea.addColorStop(1, '#1b285c')
  box(0, 0, width, height, sea)
  const shimmers = ['#fcb6ac6b', '#57bae1a0', '#ada6f78a', '#23357880', '#6d85cb85']
  for (let j = 0; j < width * 2.4; j++) {
    const x = int(-8, width),
      y = int(0, height - horizon)
    box(x, y, int(1, 9) + Math.floor(y / 22), 1, shimmers[int(0, shimmers.length - 1)])
  }
  for (let i = 0; i < 200; i++) {
    const y = int(0, height - horizon)
    const x = Math.round(width * 0.34) + int(-16, 16) + int(-24, 24)
    box(x, y, int(1, 14), 1, y < 16 ? '#ffdfaca6' : y < 45 ? '#fa9baf9c' : '#ef89bb73')
  }
  box(0, 0, width, 1, '#ffedae99')
  for (let i = 0; i < 44; i++) {
    const x = int(0, width * 0.57)
    box(x, int(0, 7), int(1, 14), 1, '#ffccab')
  }
  // Small distant headland, cottages and navigation lights.
  shape('#393b76', 0, -25, 12, -21, 16, -15, 35, -12, 41, -6, 62, -2, 68, 5, 0, 5)
  for (let x = -2; x < 42; x += 3) {
    const y = Math.floor(-22 + x * 0.52)
    const h = int(5, 15)
    shape('#393b76', x - 3, y, x, y - h, x + 3, y)
  }
  for (let i = 0; i < 14; i++) box(int(1, 45), int(-6, 0), int(1, 2), 1, i % 2 ? gold : '#ff977b')
  box(0, 6, 66, 1, '#bbb7db')
  for (const [x, y] of [
    [0.31, -53],
    [0.37, -60],
    [0.42, -49],
  ]) {
    const cx = Math.round(x * width)
    line(cx - 4, y - 2, cx, y, ink)
    line(cx, y, cx + 3, y - 3, ink)
    box(cx, y, 1, 2, ink)
  }

  const top = -Math.round(Math.min(108, horizon * 0.64))
  const beam = sent ? 'ff' : (40 + Math.min(signal, 15) * 5).toString(16)
  const ray = ctx.createLinearGradient(tower, top, 5, top)
  ray.addColorStop(0, `#ffde86${beam}`)
  ray.addColorStop(1, '#ffebad00')
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(tower - 2, top - 3)
  ctx.lineTo(0, top - 19)
  ctx.lineTo(0, top + 47)
  ctx.lineTo(tower, top + 3)
  ctx.clip()
  box(0, top - 22, tower, 72, ray)
  ctx.restore()

  ctx.save()
  ctx.translate(tower, 0)
  const edge = width - tower
  for (let i = 0; i < 105; i++) {
    const y = int(10, 58)
    box(int(-70, edge), y, int(1, 22), int(1, 3), y < 34 ? '#161b48a6' : '#49367680')
  }
  for (let x = 17; x < edge + 10; x += 5)
    pine(b, x, -30 - int(0, 5), int(24, 45) + Math.round(x * 0.32), '#303769', '#564377')
  shape(
    '#382852',
    -85,
    14,
    -78,
    1,
    -68,
    -1,
    -60,
    -16,
    -49,
    -20,
    -39,
    -28,
    -24,
    -31,
    0,
    -36,
    41,
    -36,
    edge,
    -45,
    edge,
    28,
    4,
    18,
    -60,
    16,
  )
  shape(
    '#735078',
    -82,
    13,
    -72,
    0,
    -64,
    1,
    -60,
    -13,
    -45,
    -20,
    -39,
    -24,
    -13,
    -25,
    -30,
    -9,
    -47,
    -3,
    -59,
    11,
  )
  shape('#ba726d', -70, 1, -60, -14, -42, -20, -44, -17, -55, -12, -56, -4)
  shape('#534171', -48, 11, -30, -12, -7, -26, 17, -27, 5, -9, -2, 4, -20, 19)
  shape(
    '#1f204d',
    -60,
    18,
    -51,
    7,
    -33,
    4,
    -27,
    -3,
    -16,
    -3,
    -7,
    -13,
    8,
    -14,
    23,
    -27,
    36,
    -30,
    edge,
    -23,
    edge,
    41,
    27,
    31,
    -16,
    20,
  )
  for (let i = 0; i < 75; i++) {
    const x = int(-56, edge + 2),
      y = int(-14, 13)
    box(x, y, int(1, 5), 1, ['#836084', '#574879', '#463561', '#161b43'][int(0, 3)])
  }
  shape(
    '#246065',
    -61,
    -14,
    -44,
    -27,
    -21,
    -37,
    2,
    -40,
    edge,
    -45,
    edge,
    -16,
    43,
    -19,
    22,
    -28,
    -1,
    -22,
    -26,
    -23,
    -38,
    -17,
  )
  shape(
    '#51a071',
    -61,
    -14,
    -44,
    -27,
    -21,
    -37,
    2,
    -40,
    edge,
    -46,
    edge,
    -38,
    26,
    -32,
    7,
    -28,
    -19,
    -30,
    -41,
    -21,
  )
  for (let i = 0; i < 41; i++) {
    const x = int(-52, edge)
    const y = -33 + Math.max(0, (-x - 18) * 0.39)
    box(x, y + int(-3, 3), int(1, 4), 1, i % 2 ? '#ffb362' : '#b4c261')
  }
  for (const x of [-39, -29, 23, 38, 59, 72])
    pine(b, x, -31 + int(-2, 4), int(19, 36), '#18425a', '#407368')
  house(b, 31, -35)
  towerArt(b, top, sent, signal)
  box(-36, -26, 52, 1, '#232a4c')
  box(-36, -23, 52, 1, '#352948')
  for (let x = -36; x < 17; x += 7) box(x, -28, 1, 8, ink)
  for (let x = 44; x < edge + 18; x += 9) pine(b, x, -14 + int(-4, 8), int(29, 54), '#192744', '#2e5257')
  for (let i = 0; i < 60; i++) {
    const x = int(-26, edge),
      y = int(-22, -14)
    oval(x, y, int(1, 6), int(1, 4), i % 3 ? '#143151' : '#19465a')
    if (i % 3 === 0) box(x, y - 4, 3, 1, '#4a886e')
  }
  shape(
    '#121935',
    -89,
    18,
    -78,
    11,
    -62,
    13,
    -51,
    9,
    -42,
    12,
    -24,
    10,
    -4,
    18,
    15,
    12,
    25,
    3,
    39,
    -2,
    54,
    0,
    edge,
    -10,
    edge,
    43,
    5,
    35,
    -6,
    24,
    -48,
    19,
  )
  for (let i = 0; i < 54; i++) {
    const x = int(-91, edge),
      y = Math.round(25 + 0.13 * x) + int(-1, 6)
    box(x, y, int(2, 13), 1, i % 2 ? '#4868a2' : '#b5d6dd')
  }
  for (const [x, y, w] of [
    [-104, 25, 8],
    [-70, 32, 14],
    [-39, 43, 5],
    [1, 40, 10],
    [34, 51, 24],
  ]) {
    oval(x, y, w, Math.ceil(w * 0.34), '#182046')
    box(x - w, y + 2, 2 * w + 3, 1, '#6381b8')
    box(x - w + 3, y - Math.ceil(w * 0.34), w, 1, '#8e6b9e')
  }
  ctx.restore()
  ctx.save()
  ctx.translate(boat, Math.floor((height - horizon) * 0.51))
  sailboat(b, sent)
  ctx.restore()
  // Near shore frames the water.
  for (const side of [1, -1]) {
    ctx.save()
    ctx.translate(side === 1 ? 0 : width, height - horizon)
    ctx.scale(side, 1)
    const high = side === 1 ? -19 : -34
    shape('#121838', 0, high, 12, high + 1, 30, high * 0.6, 43, -7, 56, -6, 68, 0, 0, 5)
    for (let i = 0; i < 32; i++) {
      const x = int(0, 44),
        y = Math.round(high + x * (-high / 47))
      oval(x, y, int(3, 9), int(2, 6), i % 3 ? '#111932' : '#19334b')
      line(x, y, x + int(-6, 5), y - int(2, 9), '#215163')
      if (i % 4 === 0) box(x, y - 5, 2, 2, '#ff947e')
    }
    ctx.restore()
  }
}

function towerArt(b: Brush, top: number, sent: boolean, signal: number) {
  const { box, shape, glow, line } = b
  const bottom = -32,
    y = top + 14,
    unit = Math.floor((bottom - y) / 4)
  function band(from: number, to: number, red: boolean) {
    const a = (n: number) => Math.round(10 + (n - y) * 0.095)
    const u = a(from),
      v = a(to)
    const colors = red
      ? ['#ff9674', '#ed5149', '#b3374d', '#76314e']
      : [cream, '#ffddb6', '#c8b5cf', '#8177a0']
    shape(ink, -u - 1, from, u + 2, from, v + 2, to, -v - 1, to)
    shape(colors[0], -u, from, u + 1, from, v + 1, to, -v, to)
    shape(colors[1], -u + 5, from, u + 1, from, v + 1, to, -v + 6, to)
    shape(colors[2], 2, from, u + 1, from, v + 1, to, 3, to)
    shape(colors[3], u - 3, from, u + 1, from, v + 1, to, v - 4, to)
  }
  for (let i = 0; i < 4; i++) band(y + i * unit, i === 3 ? bottom : y + (i + 1) * unit, i % 2 === 0)
  for (let i = 0; i < 3; i++) {
    const wy = y + 5 + i * unit
    box(-5, wy, 5, 7, ink)
    box(-4, wy + 1, 3, 4, i === 1 ? '#5b5493' : gold)
    box(-6, wy + 7, 7, 1, '#7c4756')
  }
  box(-7, bottom - 12, 9, 13, ink)
  box(-6, bottom - 11, 6, 11, '#70374c')
  box(-5, bottom - 10, 3, 3, '#ffbd63')
  box(-17, bottom - 1, 35, 3, ink)
  box(-17, bottom - 1, 20, 1, '#b18885')
  box(-10, bottom + 2, 14, 2, '#e7a566')
  // Gallery rail and lantern.
  shape(ink, -17, top + 10, 18, top + 10, 10, top + 17, -10, top + 17)
  box(-17, top + 9, 35, 3, ink)
  box(-15, top + 12, 24, 1, '#944755')
  for (let x = -16; x <= 16; x += 4) box(x, top + 3, 1, 7, ink)
  line(-16, top + 3, 16, top + 3, ink)
  box(-10, top - 9, 21, 16, ink)
  box(-8, top - 7, 17, 12, '#ff964a')
  box(-7, top - 7, 12, 11, '#ffd36d')
  box(-4, top - 6, 7, 9, '#fff3ad')
  box(-5, top - 8, 1, 13, ink)
  box(4, top - 8, 1, 13, ink)
  box(-12, top - 10, 25, 3, ink)
  shape(ink, -13, top - 10, -4, top - 19, 4, top - 19, 14, top - 10)
  shape(coral, -10, top - 10, -3, top - 18, 1, top - 18, 6, top - 10)
  shape('#ac354e', 2, top - 18, 9, top - 10, 4, top - 10)
  box(-1, top - 24, 2, 6, ink)
  box(-2, top - 25, 4, 3, ink)
  glow(0, top, sent ? 49 : 31, sent ? '#ffdc6bf5' : '#ffbb6379')
  glow(-1, top, 10 + signal, '#ffe679ab')
  box(-2, top - 4, 4, 7, sent ? '#ffffff' : '#fff6bc')
}

function pine(b: Brush, x: number, y: number, h: number, main: string, light: string) {
  const { box, int, shape } = b
  box(x - 1, y - h, 2, h, main)
  for (let i = 0; i < 5; i++) {
    const w = Math.round(h * (0.08 + i * 0.024))
    const top = y - h + Math.round(h * 0.137 * i),
      end = top + Math.round(h * 0.32)
    shape(main, x - w, end, x, top, x + w + 1, end)
    for (let j = 0; j < w; j++) {
      const dx = int(1, w)
      box(x - dx - 1, end - int(0, 3), dx + 1, 2, j === 0 ? light : main)
      box(x + 1, end - int(0, 3), int(1, w), 2, main)
    }
  }
}
function house(b: Brush, x: number, y: number) {
  const { box, shape } = b
  box(x - 13, y - 12, 27, 13, '#a87882')
  box(x - 13, y - 12, 14, 13, '#f9c995')
  shape('#f9c995', x - 14, y - 11, x - 6, y - 19, x + 1, y - 11)
  shape(
    ink,
    x - 16,
    y - 10,
    x - 7,
    y - 21,
    x + 10,
    y - 21,
    x + 18,
    y - 10,
    x + 1,
    y - 10,
    x - 6,
    y - 17,
    x - 13,
    y - 10,
  )
  shape('#ed5653', x - 5, y - 20, x + 9, y - 20, x + 15, y - 12, x + 1, y - 12)
  box(x + 5, y - 23, 3, 7, ink)
  for (const wx of [x - 10, x - 4, x + 5]) {
    box(wx, y - 9, 4, 6, ink)
    box(wx + 1, y - 8, 2, 4, gold)
  }
}
function sailboat(b: Brush, sent: boolean) {
  const { box, shape, line, glow } = b
  box(-28, 1, 53, 1, '#8abedd')
  for (let i = 0; i < 7; i++) {
    box(-17 + i, 3 + i * 2, 30 - i * 3, 1, i % 2 ? '#2c316a' : '#5e5891')
    box(-6, 4 + i * 2, 7, 1, '#ffb5a8')
  }
  box(0, -42, 2, 39, ink)
  shape(ink, -18, -9, 0, -40, 0, -9)
  shape(cream, -16, -10, -1, -36, -1, -10)
  shape('#ffb590', -15, -10, -3, -15, -1, -10)
  shape(ink, 2, -34, 16, -10, 2, -10)
  shape('#ffdb9e', 3, -30, 14, -11, 3, -11)
  shape(coral, 2, -42, 13, -39, 2, -36)
  box(-23, -8, 44, 2, ink)
  shape(ink, -23, -6, 21, -6, 15, 1, -17, 1)
  box(-18, -6, 35, 2, '#fb6a58')
  box(-13, -3, 22, 1, '#693556')
  line(-19, -8, -19, -13, ink)
  box(-20, -14, 3, 4, gold)
  glow(-19, -12, 10, '#ffdd64bb')
  if (sent) {
    box(17, -16, 2, 9, ink)
    box(16, -19, 4, 4, gold)
    glow(18, -17, 15, '#ffce61f2')
  }
}
