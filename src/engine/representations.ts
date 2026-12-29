import type { CodeActivity, Feedback, PixelActivity } from './types'

export function codeWidth(alphabet: string) {
  return Math.log2(alphabet.length)
}
export function codeFor(letter: string, alphabet: string) {
  return alphabet.indexOf(letter).toString(2).padStart(codeWidth(alphabet), '0')
}
export function groups(word: string, alphabet: string) {
  return [...word].map((letter) => codeFor(letter, alphabet))
}
export function decode(bits: string, alphabet: string) {
  const width = codeWidth(alphabet)
  return Array.from(
    { length: Math.floor(bits.length / width) },
    (_, i) => alphabet[Number.parseInt(bits.slice(i * width, (i + 1) * width), 2)],
  ).join('')
}
export function checkCode(a: CodeActivity, answer: string): Feedback | undefined {
  const { alphabet, word, mode } = a
  const width = codeWidth(alphabet)
  const fail = (message: string) => ({ ok: false, message })
  if (mode === 'encode') {
    const len = width * word.length
    if (answer.length !== len || !/^[01]+$/.test(answer))
      return fail(`Use all ${len} bits. A zero at the start of a group still takes a place.`)
    const actual = decode(answer, alphabet)
    const index = [...word].findIndex((c, i) => c !== actual[i])
    if (index === -1) return
    const part = width === 2 ? 'pair ' : 'group '
    return fail(
      `Look at ${part}${index + 1}. You sent ${codeFor(actual[index], alphabet)}, which means ${actual[index]}. Find ${word[index]} in the codebook and compare its bits.`,
    )
  }
  // Some letters uppercase to two characters (ß → SS). Only fold the codebook's A–Z.
  const actual = answer.replace(/\s/g, '').replace(/[a-z]/g, (letter) => letter.toUpperCase())
  if (/^[01]+$/.test(actual))
    return fail('Those are bits. Use the table to translate each group into a letter.')
  if (actual === word) return
  if (actual.length > word.length && actual.startsWith(word))
    return fail(
      `The received bits run out after ${word.length} groups. Which extra letters did you add?`,
    )
  const i = [...word].findIndex((c, i) => c !== actual[i])
  const guess = actual[i]
  const reason =
    guess && alphabet.includes(guess)
      ? `You entered ${guess}, which uses ${codeFor(guess, alphabet)}. `
      : guess
        ? 'That character is missing from this codebook. '
        : 'There is still a group to read. '
  return fail(
    `Check group ${i + 1}. ${reason}Look up ${codeFor(word[i], alphabet)} using this crew’s table.`,
  )
}

export function lightPattern(rows: string[], light: '1' | '0') {
  return [...rows.join('')].map((bit) => (bit === light ? '1' : '0')).join('')
}

const orient = (bits: string, reverse: boolean) => (reverse ? [...bits].reverse().join('') : bits)

// Picture columns always run left to right. A printer can consume them in either order.
export function scans({ row, rows, scan }: PixelActivity) {
  const order = scan === 'turn' ? [false, true] : [scan === 'reverse']
  return order.map((reverse, i) => ({
    row: row + i,
    reverse,
    bits: orient(rows[row + i], reverse),
  }))
}

export function pictureBits(a: PixelActivity) {
  return a.mode === 'paint'
    ? lightPattern(a.rows, a.light)
    : scans(a)
        .map((s) => s.bits)
        .join('')
}

export function printed(a: PixelActivity, answer: string) {
  const bits = answer.replace(/\s/g, '')
  if (a.mode !== 'row' || bits.length !== pictureBits(a).length || !/^[01]+$/.test(bits)) return []
  const width = a.rows[0].length
  return scans(a).map(({ row, reverse }, i) => ({
    row,
    lights: lightPattern([orient(bits.slice(i * width, (i + 1) * width), reverse)], a.light),
  }))
}

export function checkPicture(a: PixelActivity, answer: string): Feedback | undefined {
  const { rows, mode, light } = a
  const width = rows[0].length
  const fail = (message: string) => ({ ok: false, message })
  const expected = pictureBits(a)
  const values = mode === 'row' ? answer.replace(/\s/g, '') : answer.trim()
  if (values === expected) return
  if (a.scan === 'turn' && values === expected.slice(0, width))
    return fail('That covers the first row. Add the second row starting at the right edge.')
  if (!/^[01]+$/.test(values) || values.length !== expected.length)
    return fail(`Use exactly ${expected.length} bits. Each dark square also needs a place.`)
  const i = [...expected].findIndex((b, k) => values[k] !== b)
  const pass = Math.floor(i / width)
  const line = mode === 'row' ? scans(a)[pass] : undefined
  const r = line?.row ?? pass
  const c = line?.reverse ? width - 1 - (i % width) : i % width
  const bit = rows[r][c]
  const where = `Row ${r + 1}, column ${c + 1}`
  if (line) {
    const mirrored = values.slice(pass * width, (pass + 1) * width) === orient(line.bits, true)
    const direction = mirrored
      ? `Those bits match this row in the other direction. Start at the ${line.reverse ? 'right' : 'left'} edge. `
      : ''
    return fail(
      `${direction}${where} is ${light === bit ? 'lit' : 'dark'}. You wrote ${values[i]}. Here ${light} means lit.`,
    )
  }
  if (light === '0' && values === rows.join(''))
    return fail(
      'This display uses the opposite rule. A 0 lights a pixel, and a 1 leaves it dark. Check the first row.',
    )
  return fail(
    `${where} has a ${bit} in the plan. Your pixel is ${values[i] === '1' ? 'lit' : 'dark'}. This display uses ${light} for light.`,
  )
}
