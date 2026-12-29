import { lessonOwner } from '../curriculum/courses'
import { exerciseFor, pluginIssues, isLive } from './plugins'
import { makerIssues, makerExample } from './maker'
import { tradeIssues, tradeExample } from './trade'
import { pipelineIssues, pipelineExample } from './pipeline'
import { renderIssues, renderExample } from './render'
import { visitsIssues, visitsExample } from './visits'
import { dispatchIssues, dispatchExample } from './dispatch'
import { listenerIssues, listenerExample } from './listener'
import { cascadeIssues, cascadeExample } from './cascade'
import { markupIssues, markupExample } from './markup'
import { reportIssues, reportExample } from './report'
import { neighborIssues, neighborExample } from './neighbor'
import { decisionIssues, decisionExample } from './decision'
import { aggregateIssues, aggregateExample } from './aggregate'
import { joinIssues, joinExample } from './join'
import { queryIssues, queryExample } from './query'
import { pyInputIssues, pyInputExample } from './pyInput'
import { pyLabIssues, pyLabExample } from './pyLab'
import { pyDataIssues, pyDataExample } from './pyData'
import { pyLoopIssues, pyLoopExample } from './pyLoop'
import { bucketsIssues, bucketsExample } from './buckets'
import { treeIssues, treeExample } from './tree'
import { lineIssues, lineExample } from './line'
import { chainIssues, chainExample } from './chain'
import { fileIssues, fileExample } from './file'
import { memoryIssues, memoryExample } from './memory'
import { growthIssues, growthExample } from './growth'
import { sortIssues, sortExample } from './sort'
import { searchIssues, searchExample } from './search'
import { sharedIssues, sharedExample } from './shared'
import { tapeIssues, tapeExample } from './tape'
import { rowIssues, rowExample } from './row'
import { programIssues } from './code/activity'
import { ruleIssues, ruleExample, routeIssues } from './foundationAuthor'
import { traceRoute } from './blocks'
import { areas, type Concept } from '../curriculum/catalogue'
import { questionFor } from '../curriculum/questions'
import type { Activity, Task, Lesson } from './types'
import { bitSum, check, initialAnswer, validDraft } from './check'
import { groups, pictureBits } from './representations'

const nonempty = (text: unknown) => typeof text === 'string' && !!text.trim()
const validId = (id: string) =>
  typeof id === 'string' && /^[a-z][a-z0-9-]{0,100}$/.test(id) && !Object.hasOwn(Object.prototype, id)
const version = (n: number) => Number.isSafeInteger(n) && n > 0

/** A concrete example for testing reachability and author preview. Independent examples belong in tests. */
export function example(task: Task): string {
  const a = task.activity
  switch (a.kind) {
    case 'plugin':
      return exerciseFor(a).example
    case 'row':
      return rowExample(a)
    case 'tape':
      return tapeExample(a)
    case 'shared':
      return sharedExample(a)
    case 'search':
      return searchExample(a)
    case 'sort':
      return sortExample(a)
    case 'growth':
      return growthExample(a)
    case 'memory':
      return memoryExample(a)
    case 'file':
      return fileExample(a)
    case 'chain':
      return chainExample(a)
    case 'line':
      return lineExample(a)
    case 'tree':
      return treeExample(a)
    case 'buckets':
      return bucketsExample(a)
    case 'pyLoop':
      return pyLoopExample(a)
    case 'pyData':
      return pyDataExample(a)
    case 'pyInput':
      return pyInputExample(a)
    case 'pyLab':
      return pyLabExample(a)
    case 'query':
      return queryExample(a)
    case 'join':
      return joinExample(a)
    case 'aggregate':
      return aggregateExample(a)
    case 'decision':
      return decisionExample(a)
    case 'neighbor':
      return neighborExample(a)
    case 'report':
      return reportExample(a)
    case 'markup':
      return markupExample(a)
    case 'cascade':
      return cascadeExample(a)
    case 'listener':
      return listenerExample(a)
    case 'dispatch':
      return dispatchExample(a)
    case 'visits':
      return visitsExample(a)
    case 'render':
      return renderExample(a)
    case 'pipeline':
      return pipelineExample(a)
    case 'trade':
      return tradeExample(a)
    case 'maker':
      return makerExample(a)
    case 'c':
      return a.sample
    case 'rule':
      return ruleExample(a)
    case 'route':
      if (a.mode === 'trace') return traceRoute(a, a.sample).cells.slice(1).join(' ')
      return a.mode === 'build' ? a.sample : a.goal
    case 'switches': {
      if (typeof a.target === 'number') return a.target.toString(2).padStart(a.start.length, '0')
      for (let value = 0; value < 2 ** a.start.length; value++) {
        const binary = value.toString(2).padStart(a.start.length, '0')
        if (check(task, binary).ok) return binary
      }
      throw new Error('no valid answer for this number of switches')
    }
    case 'read':
      return String(bitSum(a.pattern))
    case 'code':
      return a.mode === 'encode' ? groups(a.word, a.alphabet).join('') : a.word
    case 'pixel':
      return pictureBits(a)
  }
}

function activityErrors(a: Activity) {
  const errors: string[] = []
  switch (a.kind) {
    case 'plugin':
      exerciseFor(a)
      return []
    case 'row':
      return rowIssues(a)
    case 'tape':
      return tapeIssues(a)
    case 'shared':
      return sharedIssues(a)
    case 'search':
      return searchIssues(a)
    case 'sort':
      return sortIssues(a)
    case 'growth':
      return growthIssues(a)
    case 'memory':
      return memoryIssues(a)
    case 'file':
      return fileIssues(a)
    case 'chain':
      return chainIssues(a)
    case 'line':
      return lineIssues(a)
    case 'tree':
      return treeIssues(a)
    case 'buckets':
      return bucketsIssues(a)
    case 'pyLoop':
      return pyLoopIssues(a)
    case 'pyData':
      return pyDataIssues(a)
    case 'pyInput':
      return pyInputIssues(a)
    case 'pyLab':
      return pyLabIssues(a)
    case 'query':
      return queryIssues(a)
    case 'join':
      return joinIssues(a)
    case 'aggregate':
      return aggregateIssues(a)
    case 'decision':
      return decisionIssues(a)
    case 'neighbor':
      return neighborIssues(a)
    case 'report':
      return reportIssues(a)
    case 'markup':
      return markupIssues(a)
    case 'cascade':
      return cascadeIssues(a)
    case 'listener':
      return listenerIssues(a)
    case 'dispatch':
      return dispatchIssues(a)
    case 'visits':
      return visitsIssues(a)
    case 'render':
      return renderIssues(a)
    case 'pipeline':
      return pipelineIssues(a)
    case 'trade':
      return tradeIssues(a)
    case 'maker':
      return makerIssues(a)
    case 'c':
      return programIssues(a)
    case 'rule':
      return ruleIssues(a)
    case 'route':
      return routeIssues(a)
    case 'switches': {
      if (!/^[01]{2,5}$/.test(a.start) || typeof a.showTotal !== 'boolean')
        errors.push('use 2 to 5 switches with a display setting')
      if (typeof a.target === 'number') {
        if (!Number.isInteger(a.target) || a.target < 0 || a.target >= 2 ** a.start.length)
          errors.push('target out of range')
      } else if (
        !a.target ||
        !version(a.target.min) ||
        ('changes' in a.target
          ? !version(a.target.changes) ||
            !version(a.target.max) ||
            a.target.max < a.target.min ||
            a.target.max >= 2 ** a.start.length
          : !version(a.target.lit))
      )
        errors.push('invalid switch constraints')
      break
    }
    case 'read':
      if (!/^[01]{2,6}$/.test(a.pattern) || typeof a.placeLabels !== 'boolean')
        errors.push('use 2 to 6 bits with a label setting')
      if (a.cover) {
        const { index, above } = a.cover
        const value = bitSum(a.pattern)
        const weight = 2 ** (a.pattern.length - 1 - index)
        if (
          !Number.isInteger(index) ||
          a.pattern[index] !== '1' ||
          !Number.isInteger(above) ||
          above >= value ||
          above < value - weight
        )
          errors.push('the clue must give a unique reading for the covered lamp')
      }
      break
    case 'code': {
      if (!/^(?:[A-Z]{4}|[A-Z]{8})$/.test(a.alphabet) || new Set(a.alphabet).size !== a.alphabet.length)
        errors.push('alphabet must have 4 or 8 different letters')
      if (!/^[A-Z]{1,6}$/.test(a.word) || ![...a.word].every((c) => a.alphabet.includes(c)))
        errors.push('word not encodable')
      if (a.mode === 'encode' && a.word.length * Math.log2(a.alphabet.length) > 6)
        errors.push('too many bit controls')
      if (
        !['encode', 'decode'].includes(a.mode) ||
        typeof a.grouped !== 'boolean' ||
        typeof a.live !== 'boolean'
      )
        errors.push('missing codebook settings')
      break
    }
    case 'pixel': {
      if (
        !Array.isArray(a.rows) ||
        a.rows.length < 2 ||
        a.rows.length > 5 ||
        !a.rows.every((r) => r.length === a.rows[0].length && /^[01]{2,5}$/.test(r))
      )
        errors.push('rows must form a rectangle of bits')
      if (
        !['0', '1'].includes(a.light) ||
        !['row', 'paint'].includes(a.mode) ||
        !Number.isInteger(a.row) ||
        a.row < 0 ||
        a.row >= a.rows.length
      )
        errors.push('invalid row or display rule')
      if (
        a.scan !== undefined &&
        (a.mode !== 'row' ||
          !['turn', 'reverse'].includes(a.scan) ||
          (a.scan === 'turn' && a.row + 1 >= a.rows.length))
      )
        errors.push('invalid scan direction or missing second row')
      break
    }
    default:
      errors.push('unknown interaction')
  }
  return errors
}

// Field order is irrelevant in a definition. Array order can change the exercise.
function signature(activity: Activity) {
  return JSON.stringify(activity, (_, value: unknown) => {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return value
    return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)))
  })
}

export function auditCourse(topics: Concept[], lessons: Lesson[]) {
  const errors: string[] = pluginIssues()
  const names = new Set<string>()
  const registered = new Set(topics.map((t) => t.id))
  const published = new Set(lessons.map((l) => l.id))
  for (const c of topics) {
    if (!validId(c.id) || names.has(c.id)) errors.push(`invalid or duplicate concept ${c.id}`)
    if (!areas.some((area) => area.id === c.area && area.url.startsWith('https://')))
      errors.push(`${c.id} needs a source area`)
    for (const field of [
      'title',
      'activity',
      'outcome',
      'misconception',
      'transfer',
      'review',
    ] as const) {
      if (!nonempty(c[field])) errors.push(`${c.id} needs ${field}`)
    }
    if (!Array.isArray(c.requires)) errors.push(`${c.id} needs a prerequisite list`)
    else
      for (const dep of c.requires) {
        if (!registered.has(dep)) errors.push(`${c.id} missing prerequisite ${dep}`)
        else if (!names.has(dep)) errors.push(`${c.id} prerequisite order or cycle at ${dep}`)
        else if (published.has(c.id) && !published.has(dep))
          errors.push(`${c.id} has an unpublished prerequisite ${dep}`)
      }
    names.add(c.id)
  }
  const seen = new Set<string>()
  const questions = new Set<string>()
  for (const lesson of lessons) {
    if (!registered.has(lesson.id) || seen.has(lesson.id))
      errors.push(`missing concept or duplicate lesson ${lesson.id}`)
    seen.add(lesson.id)
    const question = questionFor(lesson.id).trim()
    if (!question.endsWith('?') || questions.has(question))
      errors.push(`${lesson.id} needs a distinct question in Explore`)
    questions.add(question)
    if (!version(lesson.version) || !version(lesson.minutes))
      errors.push(`${lesson.id} needs a version and duration`)
    for (const field of ['takeaway', 'deeper', 'bridge'] as const)
      if (!nonempty(lesson[field])) errors.push(`${lesson.id} needs ${field}`)
    if (!Array.isArray(lesson.steps) || !Array.isArray(lesson.reviews)) {
      errors.push(`${lesson.id} needs steps and reviews`)
      continue
    }
    if (
      lesson.steps.at(0)?.role !== 'explore' ||
      !lesson.steps.some((t) => t?.role === 'guide') ||
      lesson.steps.filter((t) => t?.role === 'challenge').length !== 1 ||
      lesson.steps.at(-1)?.role !== 'challenge' ||
      lesson.steps.some((t) => !['explore', 'guide', 'challenge'].includes(t?.role))
    )
      errors.push(`${lesson.id} needs exploration, guidance and one final independent challenge`)
    if (lesson.reviews.length < 4 || lesson.reviews.some((t) => t?.role !== 'review'))
      errors.push(`${lesson.id} needs four review variations for follow-up and delayed recall`)
    const related = lesson.afterFeedback
    if (
      !related ||
      !nonempty(related.reason) ||
      related.reason.trim().length <= 10 ||
      !lesson.reviews.some((t) => t?.id === related.id)
    )
      errors.push(`${lesson.id} needs a follow-up review ID and a reason longer than 10 characters`)
    const ids = new Set<string>()
    const settings = new Set<string>()
    for (const task of [...lesson.steps, ...lesson.reviews]) {
      const key = `${lesson.id}/${task?.id}`
      if (!task || !validId(task.id) || ids.has(task.id))
        errors.push(`invalid or duplicate activity ${key}`)
      if (!task) continue
      ids.add(task.id)
      if (!version(task.version)) errors.push(`${key} needs a positive activity version`)
      for (const field of ['title', 'prompt', 'action', 'insight', 'explanation'] as const)
        if (!nonempty(task[field])) errors.push(`${key} needs ${field}`)
      if (
        !Array.isArray(task.hints) ||
        task.hints.length !== 3 ||
        !task.hints.every(nonempty) ||
        new Set(task.hints).size !== 3
      )
        errors.push(`${key} needs three hints of increasing specificity`)
      try {
        if (task.activity.kind === 'plugin' && lessonOwner(lesson.id) !== task.activity.course)
          errors.push(`${key} references a plugin in another course`)
        const invalid = activityErrors(task.activity)
        if (invalid.length) {
          errors.push(...invalid.map((reason) => `${key} ${reason}`))
          continue
        }
        const config = signature(task.activity)
        if (settings.has(config)) errors.push(`${key} repeats a previous activity exactly`)
        settings.add(config)
        const initial = initialAnswer(task)
        const solved = example(task)
        if (!validDraft(task, initial) || !validDraft(task, solved))
          errors.push(`${key} cannot restore the starting or worked answer`)
        // Worker results are checked in the browser journey, never by executing a draft in Node.
        if (isLive(task)) continue
        if (check(task, initial).ok) errors.push(`${key} already solved at the start`)
        if (!check(task, solved).ok) errors.push(`${key} no valid answer for the worked example`)
      } catch (error) {
        errors.push(`${key} ${error instanceof Error ? error.message : 'invalid activity'}`)
      }
    }
  }
  return errors
}
