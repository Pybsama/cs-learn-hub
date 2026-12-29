import { task, type Exercise } from './task'
import type { Deck } from '../engine/sequence'
import type { Activity } from '../engine/types'

type ProgramStep<A extends Activity & Deck> = Omit<Exercise<A>, 'action' | 'worked'> & {
  action?: string
}
export function programTask<A extends Activity & Deck>(e: ProgramStep<A>) {
  const sample = e.activity.sample.join(' → ')
  return task({ ...e, worked: `One program is ${sample}.`, action: e.action ?? 'Check program' })
}
