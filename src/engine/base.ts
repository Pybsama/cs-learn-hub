import { bitSum, places, setting } from './signal'
export { bitSum, places } from './signal'
import { routeDraft, routeError } from './blocks'
import { checkCode, checkPicture, codeWidth } from './representations'
import { parts, ruleError } from './rules'
import type { Feedback, Task } from './types'

export function initialAnswer({ activity }: Task): string {
  if (activity.kind === 'rule')
    return activity.mode === 'trace' ? '0'.repeat(activity.changes.length) : '== 0'
  if (activity.kind === 'pixel' && activity.mode === 'paint')
    return '0'.repeat(activity.rows.join('').length)
  if (activity.kind === 'code' && activity.mode === 'encode')
    return '0'.repeat(codeWidth(activity.alphabet) * activity.word.length)
  return activity.kind === 'switches' ? activity.start : ''
}

export function check(task: Task, answer: string): Feedback {
  const a = task.activity
  const fail = (message: string) => ({ ok: false, message })
  const success = { ok: true, message: task.explanation }
  switch (a.kind) {
    case 'rule': {
      const reason = ruleError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'route': {
      const reason = routeError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'pixel':
      return checkPicture(a, answer) ?? success
    case 'code':
      return checkCode(a, answer) ?? success
    case 'switches': {
      if (!/^[01]+$/.test(answer) || answer.length !== a.start.length)
        return fail('Set each switch to on or off.')
      if (typeof a.target !== 'number') {
        const { value, count, fits } = setting(a.target, a.start, answer)
        if ('changes' in a.target) {
          const changed = count
          const { min, max, changes } = a.target
          if (changed !== changes)
            return fail(
              `Your setting differs from ${a.start} at ${changed} ${changed === 1 ? 'switch' : 'switches'}. Leave exactly ${changes} changed. Compare the patterns from left to right.`,
            )
          if (!fits)
            return fail(
              `The new reading is ${value}. Aim for ${min} through ${max}. Which switch changes the reading by a ${value < min ? 'larger' : 'smaller'} amount?`,
            )
          return { ...success, message: `Your setting gives ${value}. ${task.explanation}` }
        }
        if (count !== a.target.lit)
          return fail(
            `You have ${count} ${count === 1 ? 'light' : 'lights'} on. The battery needs exactly ${a.target.lit}. Change the number of lit switches first.`,
          )
        if (!fits)
          return fail(
            `You have the right number of lights. Their total is ${value}. You need at least ${a.target.min}. Swap a small value for a larger one.`,
          )
        return { ...success, message: `You sent ${value} with ${count} lights. ${task.explanation}` }
      }
      const value = bitSum(answer)
      const gap = a.target - value
      if (!gap) return success
      const total = places(answer).filter((_, i) => answer[i] === '1')
      const detail = total.length > 1 ? `${total.join(' + ')} = ` : ''
      // A missing amount can already be lit. Adding alone then cannot close the gap.
      const shared = value & a.target
      if (gap > 0) {
        const short = `${detail + value}. You need ${gap} more.`
        if (shared === value) return fail(`${short} Which switches could you turn on?`)
        const blocked = total.includes(gap)
          ? `The ${gap} switch is already on.`
          : 'Turning on more switches alone won’t work.'
        return fail(
          `${short} ${blocked} A carry turns on a larger place. Which smaller switches should turn off?`,
        )
      }
      const extra = `${detail + value}. That’s ${-gap} too many.`
      return fail(
        shared === a.target
          ? `${extra} Which switches could you turn off?`
          : `${extra} Turning switches off alone skips ${a.target}. Try turning a smaller one on too.`,
      )
    }
    case 'read': {
      const digits = answer.trim()
      if (!/^\d+$/.test(digits)) return fail('Use a whole number, like 7 or 12. Zero is possible too.')
      const value = Number(digits)
      const target = bitSum(a.pattern)
      if (value === target) return success
      if (a.cover) {
        const { index, above } = a.cover
        const weight = places(a.pattern)[index]
        if (value === target - weight)
          return fail(
            `${value} is what the visible lamps add up to. The reading is above ${above}. What could the covered lamp add?`,
          )
        if (value === weight)
          return fail(
            `${value} is the value of the hidden place. Add the other lit places to find the whole reading.`,
          )
      }
      if (digits === a.pattern)
        return fail(
          'That is the light pattern. Add the values of its on places to write an ordinary number.',
        )
      if (!a.cover && value === [...a.pattern].filter((b) => b === '1').length)
        return fail(
          'You counted the lights. Each place has its own value. Start at 1 on the right and double as you go left.',
        )
      const weights = places(a.pattern)
      if (value >= 2 ** a.pattern.length)
        return fail('That is more than every place turned on together. Start at 1 on the right.')
      const found = value.toString(2).padStart(a.pattern.length, '0')
      const i = [...found].findIndex((digit, k) => a.pattern[k] !== digit)
      if (i === a.cover?.index)
        return fail(
          `Your number would light up ${found}. Check the visible lamps first, then use the clue about the hidden place.`,
        )
      return fail(
        `Your number would light up ${found}. Compare the ${weights[i]} place. The display has it ${a.pattern[i] === '1' ? 'on.' : 'off.'}`,
      )
    }

    default:
      throw new Error('This task requires the full catalogue.')
  }
}
export function validDraft(task: Task, answer: string) {
  const a = task.activity
  if (a.kind === 'rule')
    return a.mode === 'trace'
      ? /^[01]+$/.test(answer) && answer.length === a.changes.length
      : !!parts(answer)
  if (a.kind === 'route') return routeDraft(a, answer)
  if (
    a.kind === 'switches' ||
    (a.kind === 'pixel' && a.mode === 'paint') ||
    (a.kind === 'code' && a.mode === 'encode')
  ) {
    return /^[01]+$/.test(answer) && answer.length === initialAnswer(task).length
  }
  return answer.length <= 100
}
