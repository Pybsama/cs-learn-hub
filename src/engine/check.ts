import { accepts } from './plugin'
import { checkPlugin, exerciseFor } from './plugins'
export { isLive, pluginVersion, validPluginDraft } from './plugins'
import { aggregateDraft, aggregateError, aggregateStart } from './aggregate'
import { bucketsDraft, bucketsError, bucketsStart } from './buckets'
import { cascadeDraft, cascadeError, cascadeStart } from './cascade'
import { chainDraft, chainError, chainStart } from './chain'
import { programError } from './code/activity'
import { decisionDraft, decisionError, decisionStart } from './decision'
import { dispatchDraft, dispatchError, dispatchStart } from './dispatch'
import { fileDraft, fileError, fileStart } from './file'
import { growthDraft, growthError, growthStart } from './growth'
import { joinDraft, joinError, joinStart } from './join'
import { lineDraft, lineError, lineStart } from './line'
import { listenerDraft, listenerError, listenerStart } from './listener'
import { makerDraft, makerError, makerStart } from './maker'
import { markupDraft, markupError, markupStart } from './markup'
import { memoryError, memoryStart } from './memory'
import { neighborDraft, neighborError, neighborStart } from './neighbor'
import { pipelineDraft, pipelineError, pipelineStart } from './pipeline'
import { pyDataDraft, pyDataError, pyDataStart } from './pyData'
import { pyInputDraft, pyInputError, pyInputStart } from './pyInput'
import { pyLabDraft, pyLabError, pyLabStart } from './pyLab'
import { pyLoopDraft, pyLoopError, pyLoopStart } from './pyLoop'
import { queryDraft, queryError, queryStart } from './query'
import { renderDraft, renderError, renderStart } from './render'
import { reportDraft, reportError, reportStart } from './report'
import { rowError, rowStart, strideDraft } from './row'
import { searchDraft, searchError, searchStart } from './search'
import { validProgram } from './sequence'
import { sharedError, sharedStart } from './shared'
import { sortDraft, sortError, sortStart } from './sort'
import { tapeDraft, tapeError, tapeStart } from './tape'
import { tradeDraft, tradeError, tradeStart } from './trade'
import { treeDraft, treeError, treeStart } from './tree'
import { visitsDraft, visitsError, visitsStart } from './visits'
import type { Feedback, Task } from './types'
import * as base from './base'
export { bitSum, places } from './base'
export function initialAnswer(task: Task): string {
  const { activity } = task
  if (activity.kind === 'plugin') return exerciseFor(activity).starter
  if (activity.kind === 'row') return rowStart(activity)
  if (activity.kind === 'tape') return tapeStart(activity)
  if (activity.kind === 'shared') return sharedStart(activity)
  if (activity.kind === 'search') return searchStart(activity)
  if (activity.kind === 'sort') return sortStart(activity)
  if (activity.kind === 'growth') return growthStart(activity)
  if (activity.kind === 'memory') return memoryStart(activity)
  if (activity.kind === 'file') return fileStart(activity)
  if (activity.kind === 'chain') return chainStart(activity)
  if (activity.kind === 'line') return lineStart(activity)
  if (activity.kind === 'tree') return treeStart(activity)
  if (activity.kind === 'buckets') return bucketsStart(activity)
  if (activity.kind === 'pyLoop') return pyLoopStart(activity)
  if (activity.kind === 'pyData') return pyDataStart(activity)
  if (activity.kind === 'pyInput') return pyInputStart(activity)
  if (activity.kind === 'pyLab') return pyLabStart(activity)
  if (activity.kind === 'query') return queryStart(activity)
  if (activity.kind === 'join') return joinStart(activity)
  if (activity.kind === 'aggregate') return aggregateStart(activity)
  if (activity.kind === 'decision') return decisionStart(activity)
  if (activity.kind === 'neighbor') return neighborStart(activity)
  if (activity.kind === 'report') return reportStart(activity)
  if (activity.kind === 'markup') return markupStart(activity)
  if (activity.kind === 'cascade') return cascadeStart(activity)
  if (activity.kind === 'listener') return listenerStart(activity)
  if (activity.kind === 'dispatch') return dispatchStart(activity)
  if (activity.kind === 'visits') return visitsStart(activity)
  if (activity.kind === 'render') return renderStart(activity)
  if (activity.kind === 'pipeline') return pipelineStart(activity)
  if (activity.kind === 'trade') return tradeStart(activity)
  if (activity.kind === 'maker') return makerStart(activity)
  if (activity.kind === 'c') return activity.starter
  return base.initialAnswer(task)
}
export function check(task: Task, answer: string): Feedback {
  const a = task.activity
  const fail = (message: string) => ({ ok: false, message })
  const success = { ok: true, message: task.explanation }
  switch (a.kind) {
    case 'plugin':
      return checkPlugin(a, answer)
    case 'row': {
      const reason = rowError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'tape': {
      const reason = tapeError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'shared': {
      const reason = sharedError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'search': {
      const reason = searchError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'sort': {
      const reason = sortError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'growth': {
      const reason = growthError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'memory': {
      const reason = memoryError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'file': {
      const reason = fileError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'chain': {
      const reason = chainError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'line': {
      const reason = lineError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'tree': {
      const reason = treeError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'buckets': {
      const reason = bucketsError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'pyLoop': {
      const reason = pyLoopError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'pyData': {
      const reason = pyDataError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'pyInput': {
      const reason = pyInputError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'pyLab': {
      const reason = pyLabError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'query': {
      const reason = queryError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'join': {
      const reason = joinError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'aggregate': {
      const reason = aggregateError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'decision': {
      const reason = decisionError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'neighbor': {
      const reason = neighborError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'report': {
      const reason = reportError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'markup': {
      const reason = markupError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'cascade': {
      const reason = cascadeError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'listener': {
      const reason = listenerError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'dispatch': {
      const reason = dispatchError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'visits': {
      const reason = visitsError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'render': {
      const reason = renderError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'pipeline': {
      const reason = pipelineError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'trade': {
      const reason = tradeError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'maker': {
      const reason = makerError(a, answer)
      return reason ? fail(reason) : success
    }
    case 'c': {
      const reason = programError(a, answer)
      return reason ? fail(reason) : success
    }
    default:
      return base.check(task, answer)
  }
}
export function validDraft(task: Task, answer: string) {
  const a = task.activity
  if (a.kind === 'plugin') return accepts(exerciseFor(a), answer)
  if (a.kind === 'search') return searchDraft(a, answer)
  if (a.kind === 'sort') return sortDraft(a, answer)
  if (a.kind === 'growth') return growthDraft(a, answer)
  if (a.kind === 'memory') return validProgram(a, answer)
  if (a.kind === 'file') return fileDraft(a, answer)
  if (a.kind === 'chain') return chainDraft(a, answer)
  if (a.kind === 'line') return lineDraft(a, answer)
  if (a.kind === 'tree') return treeDraft(a, answer)
  if (a.kind === 'buckets') return bucketsDraft(a, answer)
  if (a.kind === 'pyLoop') return pyLoopDraft(a, answer)
  if (a.kind === 'pyData') return pyDataDraft(a, answer)
  if (a.kind === 'pyInput') return pyInputDraft(a, answer)
  if (a.kind === 'pyLab') return pyLabDraft(a, answer)
  if (a.kind === 'query') return queryDraft(a, answer)
  if (a.kind === 'join') return joinDraft(a, answer)
  if (a.kind === 'aggregate') return aggregateDraft(a, answer)
  if (a.kind === 'decision') return decisionDraft(a, answer)
  if (a.kind === 'neighbor') return neighborDraft(a, answer)
  if (a.kind === 'report') return reportDraft(a, answer)
  if (a.kind === 'markup') return markupDraft(a, answer)
  if (a.kind === 'cascade') return cascadeDraft(a, answer)
  if (a.kind === 'listener') return listenerDraft(a, answer)
  if (a.kind === 'dispatch') return dispatchDraft(a, answer)
  if (a.kind === 'visits') return visitsDraft(a, answer)
  if (a.kind === 'render') return renderDraft(a, answer)
  if (a.kind === 'pipeline') return pipelineDraft(a, answer)
  if (a.kind === 'trade') return tradeDraft(a, answer)
  if (a.kind === 'maker') return makerDraft(a, answer)
  if (a.kind === 'tape') return tapeDraft(a, answer)
  if (a.kind === 'row' && a.mode === 'stride') return strideDraft(a, answer)
  if (a.kind === 'row' && a.mode === 'pick')
    return answer === '' || (/^[0-6]$/.test(answer) && Number(answer) <= a.values.length)
  return base.validDraft(task, answer)
}

export { validProject } from './studio/project'
