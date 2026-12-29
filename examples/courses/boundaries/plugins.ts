import type { CoursePlugin, PluginExercise } from '../../engine/plugin'
import { pythonCheck } from '../../engine/python/grade'
import { limits } from '../../engine/python/draft'

function number(value: number): PluginExercise {
  return {
    starter: '',
    example: String(value),
    instructions: 'A seat can be empty or occupied. Count each seat once.',
    valid: (answer) => answer.length <= 60,
    check: (answer) =>
      answer.trim() === String(value)
        ? { ok: true, message: 'That count matches the available seats.' }
        : { ok: false, message: 'Try counting again from the capacity.' },
  }
}

const starter = 'def fits(people, capacity):\n    return people < capacity\n'
const valid = (answer: string) => answer.length <= limits.code

export default [
  {
    id: 'capacity',
    version: 1,
    editor: () => import('./Editor'),
    workshop: { starter: `${starter}\nprint(fits(8, 8))\n`, valid },
    exercises: {
      seats: number(3),
      full: number(8),
      fits: {
        starter,
        valid,
        example: starter.replace('<', '<='),
        instructions: 'The check tries an empty seat, a full ferry and an extra passenger.',
        live: pythonCheck(
          'from project import fits\n\ndef test_limit():\n    assert fits(7, 8)\n    assert fits(8, 8)\n    assert not fits(9, 8)\n',
          'The rule works on both sides of the limit.',
          'Check whether the rule admits the last person and rejects the next one.',
        ),
      },
      'limit-4': number(5),
      'limit-6': number(7),
      'limit-10': number(11),
      'limit-12': number(13),
    },
  },
] satisfies CoursePlugin[]
