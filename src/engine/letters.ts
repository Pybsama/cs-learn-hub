export const sampleNames = ['Café', 'A0', '波', '🌊', '👩🏽‍🔧']
export const signSizes = [4, 6, 8, 12, 16, 24]
const limit = 24
const encoder = new TextEncoder()
const splitter =
  typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : undefined

type Point = { code: string; bytes: number[] }
export type Sign = {
  ok: true
  clustered: boolean
  groups: { text: string; points: Point[] }[]
  points: number
  cells: { byte: number; group: number | null }[]
  length: number
  spare: number
  alternate?: string
}

export function showByte(value: number, base: number) {
  return value
    .toString(base)
    .toUpperCase()
    .padStart(base === 2 ? 8 : base === 16 ? 2 : 1, '0')
}
function pointOf(symbol: string): Point {
  const hex = symbol.codePointAt(0)?.toString(16).toUpperCase().padStart(4, '0')
  return { code: `U+${hex}`, bytes: Array.from(encoder.encode(symbol)) }
}

// The encoding is real. The capacity and single trailing zero model one C sign.
// Refuse a partial name instead of writing a prefix of a multi-byte sequence.
export function encodeName(name: string, capacity: number): Sign | { ok: false; error: string } {
  if (name.length > limit * 2 || Array.from(name).length > limit)
    return {
      ok: false,
      error: `Try a shorter name. This sign editor can inspect up to ${limit} code points.`,
    }
  if (name.includes('\0'))
    return {
      ok: false,
      error: 'This name already contains a stop byte. Remove it to inspect the whole name.',
    }
  if (/\p{Cs}/u.test(name))
    return { ok: false, error: 'An incomplete character arrived. Try typing or pasting it again.' }
  if (/[\p{Cc}\p{Bidi_Control}\p{Zl}\p{Zp}]/u.test(name))
    return {
      ok: false,
      error: 'Use a single line without control characters. You can use any writing direction.',
    }
  const symbols = splitter ? Array.from(splitter.segment(name), (s) => s.segment) : Array.from(name)
  const groups = symbols.map((text) => ({ text, points: Array.from(text, pointOf) }))
  const cells: Sign['cells'] = groups.flatMap((g, group) =>
    g.points.flatMap((p) => p.bytes.map((byte) => ({ byte, group }))),
  )
  const length = cells.length
  cells.push({ byte: 0, group: null })
  const composed = name.normalize('NFC')
  const other = composed === name ? name.normalize('NFD') : composed
  return {
    ok: true,
    clustered: !!splitter,
    groups,
    points: Array.from(name).length,
    cells,
    length,
    spare: capacity - cells.length,
    alternate: other !== name && Array.from(other).length <= limit ? other : undefined,
  }
}
