import { calculate, scalar } from './code/expression'

export interface File {
  kind: 'file'
  format: 'icon' | 'record' | 'numbers'
  bytes: number[]
  offset: number
  size: number
  question?: 'count' | 'bits' | 'text' | 'guard'
  shorter?: number
}
export function readWindow(bytes: number[], offset: number, count: number) {
  const data = bytes.slice(offset, offset + count)
  return { data, short: count - data.length }
}
export function nibble(byte: number) {
  return (byte % 16).toString(2).padStart(4, '0')
}
export function fileText(bytes: number[]) {
  return bytes.map((n) => (n >= 32 && n < 127 ? String.fromCharCode(n) : '·')).join('')
}
export function fileStart(a: File) {
  if (a.question === 'guard') return `${a.size} ${a.shorter} have > 0`
  return a.question ? '' : '0 1'
}
export function fileExample(a: File) {
  const { data } = readWindow(a.bytes, a.offset, a.size)
  switch (a.question) {
    case 'guard':
      return `${a.size} ${a.shorter} have == need`
    case 'bits':
      return data.map(nibble).join(' ')
    case 'text':
      return fileText(data)
    case 'count':
      return String(data.length)
    default:
      return `${a.offset} ${a.size}`
  }
}
export function fileDraft(a: File, answer: string) {
  if (a.question === 'guard') {
    const match = /^([1-7]) ([0-7]) ([^\r\n]{0,100})$/.exec(answer)
    return (
      !!match && [a.size, a.shorter].includes(Number(match[1])) && Number(match[2]) <= Number(match[1])
    )
  }
  if (a.question) return answer.length <= 32
  const [start] = answer.split(' ').map(Number)
  return /^[0-7] [1-8]$/.test(answer) && start < a.bytes.length
}
export function fileError(a: File, answer: string) {
  if (!fileDraft(a, answer)) return 'Set the starting position and how many bytes to request.'
  if (a.question === 'guard') return guardError(a, answer)
  if (a.question) {
    const display = answer.trim().replace(/\s+/g, ' ').toUpperCase()
    const expected = fileExample(a)
    if (display === expected) return
    if (a.question === 'bits') {
      const rows = display.split(' ')
      const row = expected.split(' ').findIndex((s, i) => rows[i] !== s)
      return row < 0
        ? 'The expected rows are present. Remove the extra rows.'
        : `Check row ${row + 1}. The byte is ${a.bytes[a.offset + row]}. Use four places worth 8, 4, 2 and 1.`
    }
    if (a.question === 'count')
      return `A request for ${a.size} bytes can return fewer. Count the cells from offset ${a.offset} to the end and stop at the requested count.`
    const first = [...expected].findIndex((c, i) => c !== display[i])
    return first < 0
      ? 'Stop after the requested length.'
      : `Look at offset ${a.offset + first}. Translate that byte with the ASCII key.`
  }
  const [from, count] = answer.split(' ').map(Number)
  const { short, data } = readWindow(a.bytes, from, count)
  if (short && (from !== a.offset || count !== a.size))
    return `A short read. You requested ${count} but only ${data.length} bytes are available here. Check the starting offset and declared length.`
  if (from !== a.offset)
    return `Your read starts at offset ${from}. It begins ${from < a.offset ? 'too early. Skip the header or earlier records.' : 'too late. Count skipped bytes from zero.'}`
  if (count > a.size)
    return `The start is right. You included ${count - a.size} extra ${count - a.size === 1 ? 'byte.' : 'bytes.'} Where does the next field begin?`
  if (count < a.size)
    return `The start is right. Your requested length is ${count}. Check how many bytes the format declares, even if the file ends early.`
}
export function fileIssues(a: File) {
  const errors = []
  if (
    !['icon', 'record', 'numbers'].includes(a.format) ||
    a.bytes.length < 2 ||
    a.bytes.length > 8 ||
    !a.bytes.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)
  )
    errors.push('use 2 to 8 file bytes')
  if (
    !Number.isInteger(a.offset) ||
    a.offset < 0 ||
    a.offset >= a.bytes.length ||
    !Number.isInteger(a.size) ||
    a.size < 1 ||
    a.size > 8
  )
    errors.push('invalid byte range')
  if (
    a.format === 'icon' &&
    (a.offset + a.size > a.bytes.length ||
      a.bytes.slice(a.offset, a.offset + a.size).some((n) => n > 15))
  )
    errors.push('the icon needs one complete low-nibble row per byte')
  if (
    a.question === 'guard' &&
    (a.format !== 'record' ||
      a.offset !== 1 ||
      a.bytes[0] !== a.size ||
      a.bytes.length !== a.size + 1 ||
      !Number.isInteger(a.shorter) ||
      !a.shorter ||
      a.shorter < 1 ||
      a.shorter >= a.size ||
      a.bytes.slice(1).some((n) => n < 65 || n > 90))
  )
    errors.push('provide a length, an uppercase label and the length of a shorter label inside it')
  if (a.question && !['bits', 'text', 'count', 'guard'].includes(a.question))
    errors.push('unknown byte question')
  return errors
}

/** The trusted reference fixture embeds this listing in a void function with a FILE *file. */
export function guardCode(a: File) {
  return `int need = fgetc(file);
if (need < 1 || need > ${a.size}) return;
char name[${a.size}];
int have = (int)fread(name, 1, need, file);
if (?) {
    fwrite(name, 1, have, stdout);
}`
}

/** Only a typed expression is simulated. Both counts fit in a signed int. */
export function guardCase(a: File, rule: string, need: number, have: number) {
  const text = fileText(a.bytes.slice(1, 1 + have))
  const sample = { need, have, rule, text }
  try {
    const { value } = calculate(
      rule,
      new Map([
        ['need', scalar(need)],
        ['have', scalar(have)],
      ]),
    )
    return { ...sample, print: value !== 0, value, error: undefined }
  } catch (error) {
    return {
      ...sample,
      print: undefined,
      value: undefined,
      error: error instanceof Error ? error.message : 'Check the expression.',
    }
  }
}

export function guardView(a: File, answer: string) {
  const data = fileDraft(a, answer) ? answer : fileStart(a)
  return guardCase(a, data.slice(4), Number(data[0]), Number(data[2]))
}
function guardError(a: File, answer: string) {
  const current = guardView(a, answer)
  const explain = (s: typeof current) => {
    const { have, need, text, error, print } = s
    if (error) return `The reader stopped with have = ${have} and need = ${need}. ${error}`
    if (print && have < need)
      return `Your reader prints ${text ? `“${text}”` : 'an empty name'} with ${have} of ${need} letters. Which two counts must agree before the name is complete?`
    if (!print && have === need)
      return `All ${need} of ${need} letters arrived. Your reader holds back “${text}”. Test a condition that also works for this length.`
  }
  // The learner’s current experiment comes first, then its shorter or longer twin.
  const other = current.need === a.size ? a.shorter : a.size
  const problem =
    explain(current) ??
    (other && current.have <= other
      ? explain(guardCase(a, current.rule, other, current.have))
      : undefined)
  if (problem) return problem
  for (let need = 1; need <= a.size; need++)
    for (let have = 0; have <= need; have++) {
      const message = explain(guardCase(a, current.rule, need, have))
      if (message) return message
    }
}
