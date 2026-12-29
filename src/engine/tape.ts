// A "_" in a draft encodes one null byte. The UI always displays it as \0.
export type Tape = { kind: 'tape'; bytes: string } & (
  | { mode: 'read'; question: 'length' | 'word' | 'room' }
  | { mode: 'repair'; target: string; keepTail: boolean }
)
export function readTape(bytes: string) {
  const display = bytes.split('_')[0]
  return {
    display,
    length: display.length,
    capacity: bytes.length,
    terminated: display.length < bytes.length,
  }
}
export function palette(a: Tape) {
  return [...new Set(`_0${a.bytes}${a.mode === 'repair' ? a.target : ''}`)]
}
export function glyph(s: string) {
  return s === '_' ? '\\0' : s
}
export function tapeStart(a: Tape) {
  return a.mode === 'repair' ? a.bytes : ''
}
export function tapeExample(a: Tape) {
  if (a.mode === 'repair') return `${a.target}_${a.bytes.slice(a.target.length + 1)}`
  const { length, capacity, display } = readTape(a.bytes)
  return a.question === 'word'
    ? display
    : String(a.question === 'length' ? length : capacity - length - 1)
}
export function tapeDraft(a: Tape, value: string) {
  if (a.mode === 'read') return value.length <= 12
  const choices = palette(a)
  return value.length === a.bytes.length && [...value].every((v) => choices.includes(v))
}
export function tapeError(a: Tape, value: string) {
  if (!tapeDraft(a, value)) return 'Keep the same number of bytes. Use the choices on this strip.'
  if (a.mode === 'read') {
    const { length, capacity, display } = readTape(a.bytes)
    const answer = value.trim().toUpperCase()
    if (answer === tapeExample(a)) return
    if (!answer) return 'Trace from the left until you reach the first null byte.'
    if (a.question === 'word') {
      const first = [...display].findIndex((c, i) => answer[i] !== c)
      if (first < 0)
        return 'The letters match up to the first null byte. The bytes beyond that stop are not printed.'
      return `Check index ${first}. The byte there is ${display.charCodeAt(first)}. Only byte 0 stops the read.`
    }
    if (a.question === 'room') {
      if (Number(answer) === capacity - length)
        return 'Leave one byte for the terminator, even when the buffer looks full.'
      return `The capacity is ${capacity}. Reserve a stop byte and account for the ${length} letters already present.`
    }
    if (Number(answer) === capacity)
      return 'That counts the full capacity. The length stops before the first null byte.'
    if (Number(answer) === length + 1)
      return 'The terminator uses space but does not count toward the length.'
    return 'Count only the bytes before the first \\0. A visible 0 has byte value 48 and still counts.'
  }
  const result = readTape(value)
  if (!result.terminated)
    return 'No null byte remains. A C string read could go outside this array. Insert a stop byte inside it.'
  const first = [...a.target].findIndex((ch, i) => ch !== value[i])
  if (first >= 0)
    return value[first] === '_'
      ? `The reader stops early at index ${first}. Which character should be there?`
      : `At index ${first} the label reads ${value[first]}. Compare that with the requested text.`
  if (result.length > a.target.length)
    return `The intended characters are in place. At index ${a.target.length} the next byte is ${value.charCodeAt(a.target.length)}. Use a null byte to stop there.`
  if (a.keepTail && value.slice(a.target.length + 1) !== a.bytes.slice(a.target.length + 1))
    return 'The visible label matches. Restore the bytes after its terminator to preserve the next record.'
}
export function tapeIssues(a: Tape) {
  const errors = []
  if (!/^[A-Z0-9_]{2,6}$/.test(a.bytes)) errors.push('use two to six ASCII cells')
  if (a.mode === 'repair') {
    if (
      !/^[A-Z0-9]*$/.test(a.target) ||
      a.target.length >= a.bytes.length ||
      typeof a.keepTail !== 'boolean'
    )
      errors.push('leave space for a null byte')
  } else if (!readTape(a.bytes).terminated || !['length', 'word', 'room'].includes(a.question))
    errors.push('only read an in-bounds terminated label')
  return errors
}
