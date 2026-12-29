import { decode, groups } from './representations'

export const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
export const codeInstructions = 'Use exactly five characters from A–Z or 2–7.'
export function postcard(word: string) {
  if (!/^[a-zA-Z2-7]{5}$/.test(word)) throw new Error(codeInstructions)
  return groups(word.toUpperCase(), alphabet).join('')
}
export function asWord(bits: string) {
  if (!/^[01]{25}$/.test(bits)) throw new Error('A postcard has 25 pixels.')
  return decode(bits, alphabet)
}
export function asNumbers(bits: string) {
  return [...asWord(bits)].map((letter) => alphabet.indexOf(letter))
}

// Only the current picture goes into the guest book. Earlier edits belong to this visit.
export function startDrawing(bits: string) {
  return { pictures: [bits], at: 0 }
}

type Drawing = ReturnType<typeof startDrawing>

export function draw(current: Drawing, bits: string) {
  if (current.pictures[current.at] === bits) return current
  return { pictures: [...current.pictures.slice(0, current.at + 1), bits], at: current.at + 1 }
}

export function stepDrawing(current: Drawing, direction: 1 | -1) {
  const at = current.at + direction
  return at < 0 || at >= current.pictures.length ? current : { ...current, at }
}
