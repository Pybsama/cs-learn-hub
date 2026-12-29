import { exerciseFor } from './plugins'
import { makerDescription } from './maker'
import { writing, decodeArgument } from './trade'
import { requestParts, stageName, stages } from './pipeline'
import { renderTrace } from './render'
import { steps } from './sequence'
import { visitOptions } from './visits'
import { dispatchView, handlerCode, visitLines } from './dispatch'
import { listenerCode } from './listener'
import { readReport } from './report'
import { decisions, pointLabel, readPoint } from './decision'
import { countChoices, runAggregate } from './aggregate'
import { childTag, parentName, runJoin } from './join'
import { chosenIds, rowName, runQuery } from './query'
import { sqlText } from './sqlText'
import { ledgerChoices } from './pyData'
import { loopFields } from './pyLoop'
import { inputChoices } from './pyInput'
import { pyLabDescription } from './pyLab'
import { tokens, blockLabels } from './blocks'
import { moves, moveNames } from './sort'
import { validDraft } from './check'
import type { Task } from './types'

function settings(choices: { label: string; options: string[]; codes: string[] }[], parts: string[]) {
  return choices
    .map(({ label, options, codes }, i) => `${label} → ${options[codes.indexOf(parts[i])]}`)
    .join('\n')
}

/** Historical attempts can predate current validators. Never send a malformed
 * or superseded answer to a simulation just to display its history. */
export function describeAnswer(task: Task, answer: string): string {
  const a = task.activity
  if (!validDraft(task, answer)) return 'An earlier answer in an unavailable format'
  if (!answer.trim()) return 'a blank answer'
  const pieces = answer.split(' ')
  switch (a.kind) {
    case 'plugin': {
      // A course may change its display helper while retaining earlier drafts.
      try {
        const description = exerciseFor(a).describe?.(answer)
        if (typeof description === 'string' && description.trim()) return description
      } catch {
        // The original, validated text is still readable.
      }
      return answer
    }
    case 'maker':
      return makerDescription(a, answer)
    case 'trade':
      return a.mode === 'argue'
        ? writing(a, decodeArgument(answer))
        : a.mode === 'pair'
          ? steps(answer).join(' → ')
          : answer
    case 'pipeline': {
      if (a.mode === 'forecast') return answer
      const { bits, n, stage, value } = requestParts(answer)
      const key = stages.find((s) => s === stage)
      return [
        `Code ${bits}`,
        `${a.limit ? 'Add' : 'Take'} ${n}`,
        key && stageName[key],
        value && `Expected ${value}`,
      ]
        .filter(Boolean)
        .join(' · ')
    }
    case 'render':
      return a.mode === 'wire' ? renderTrace(a, answer).code : answer
    case 'visits':
      return a.mode === 'place'
        ? settings(visitOptions(a), pieces)
        : a.mode === 'probe'
          ? steps(answer).join(' → ')
          : answer
    case 'dispatch': {
      if (a.mode === 'predict') return answer
      const { request, routes } = dispatchView(a, answer)
      return a.mode === 'send' ? visitLines(request) : handlerCode(routes[0])
    }
    case 'listener':
      return a.mode === 'wire' ? listenerCode(a, answer) : answer
    case 'cascade':
      if (a.mode === 'match') return [...answer].map((c) => a.rows[Number(c) - 1].text).join(', ')
      if (a.mode === 'predict') return a.rows.map((r, i) => `${r.text} → ${pieces[i]}`).join('\n')
      return answer
    case 'report':
      return readReport(answer)
        .items.map((item, i) =>
          [
            `Claim ${i + 1}`,
            item.status || 'No verdict',
            item.status === 'Unverified'
              ? a.sources[item.source]
              : item.evidence && `cited ${[...item.evidence].sort().join(', ')}`,
            item.status === 'Contradicted' && item.edit && `entered ${item.edit}`,
          ]
            .filter(Boolean)
            .join(' · '),
        )
        .join('\n')
    case 'neighbor': {
      const [keys, guess] = answer.split(':')
      if (a.mode === 'train') return `Added ${[...keys].join(', ')}`
      if (a.mode === 'audit') return `Marked cases ${[...keys].join(', ')}`
      return `Voters ${[...keys].join(', ') || 'undecided'} · prediction ${a.labels[Number(guess)] ?? 'undecided'}`
    }
    case 'decision': {
      if (a.mode === 'predict') return [...answer].map((d) => (d === 'Y' ? 'Yes' : 'No')).join(' → ')
      if (a.mode === 'repair') {
        const { order, cuts } = decisions(answer)
        return order.map((i) => `${a.features[i]} ≥ ${cuts[i]}`).join(' then ')
      }
      return pointLabel(a, readPoint(answer))
    }
    case 'aggregate':
      return a.mode === 'predict' ? settings(countChoices(a), pieces) : runAggregate(a, answer).code
    case 'query':
      return a.mode === 'edit'
        ? (sqlText(answer) ?? runQuery(a, answer).code)
        : chosenIds(answer)
            .map((id) => rowName(a, id))
            .join(' → ')
    case 'join': {
      if (a.mode === 'build') return runJoin(a, answer).code
      if (a.mode === 'pairs')
        return pieces
          .map((v, i) => `${a.right[i][1]} → ${v === '?' ? 'undecided' : parentName(a, Number(v))}`)
          .join(' · ')
      return answer === '-'
        ? 'No rows'
        : answer === '0'
          ? 'One NULL row'
          : pieces.map((id) => childTag(a, Number(id))).join(', ')
    }
    case 'pyInput':
      return a.mode === 'predict' ? answer : settings(inputChoices, pieces)
    case 'pyLab':
      return pyLabDescription(a, answer)
    case 'pyData':
      return a.mode === 'ledger'
        ? settings(ledgerChoices(a), pieces)
        : a.mode === 'slice'
          ? `items[${answer}]`
          : answer
    case 'pyLoop': {
      if (a.mode === 'predict') return answer
      const { inside, args } = loopFields(answer)
      return `range(${args})${a.body === 'print' ? '' : inside ? ' · last print inside' : ' · last print after loop'}`
    }
    case 'tree':
    case 'buckets':
      if (a.kind === 'buckets' && a.mode === 'resize') {
        const [size, route] = answer.split(':')
        return `${size} buckets${route ? ` · ${describeAnswer({ ...task, activity: { ...a, mode: 'lookup', slots: Number(size) } }, route)}` : ''}`
      }
      if (a.kind === 'tree' && a.mode === 'build') return pieces.join(' → ')
      return [...answer]
        .map((c) =>
          c === 'L'
            ? 'Left'
            : c === 'R'
              ? 'Right'
              : c === '+'
                ? 'Found'
                : c === '-'
                  ? 'Absent'
                  : c === '>'
                    ? 'Next link'
                    : `Bucket ${c}`,
        )
        .join(' → ')
    case 'chain':
      return pieces.map((s) => s.replace(':', ' → ')).join(a.mode === 'trace' ? ' → ' : ' · ')
    case 'line': {
      let next = 0
      return [
        pieces[0],
        ...pieces.slice(1).map((s) => (s === '+' ? `Add ${a.arrivals[next++] ?? 'extra'}` : 'Remove')),
      ].join(' → ')
    }
    case 'file':
      if (a.question === 'guard')
        return `have = ${pieces[1]} · need = ${pieces[0]} · if (${answer.slice(4)})`
      return a.question ? answer : `Offset ${pieces[0]} · read ${pieces[1]} bytes`
    case 'growth': {
      const plan = (key: string) =>
        key === 'scan' ? 'Scan' : key === 'prepare' ? 'Sort once' : 'Not chosen'
      if (a.mode === 'batches')
        return `First · ${plan(pieces[0])} · Second · ${plan(pieces[1])} · saved ${pieces[2] || '?'}`
      if (a.mode === 'plan') return `${plan(pieces[0])} · saved ${pieces[1] || '?'}`
      return a.mode === 'limit' ? `Row length ${answer}` : [...answer].join(' ')
    }
    case 'sort':
      return moves(answer)
        .map((m) => moveNames[m])
        .join(' → ')
    case 'search':
      return pieces.map((p) => (/^\d$/.test(p) ? `Locker ${p}` : p)).join(' → ')
    case 'memory':
      return answer.split(' | ').join(' → ')
    case 'row':
      if (a.mode === 'stride') return pieces.map((i) => `${a.name}[${i}]`).join(' → ')
      return a.mode === 'pick' ? `Index ${answer}` : answer
    case 'tape':
      return a.mode === 'repair' ? answer.replaceAll('_', '\\0') : answer
    case 'route':
      if (a.mode === 'trace') return [a.origin, ...pieces].join(' → ')
      return a.mode === 'predict'
        ? answer
        : tokens(answer)
            .map((t) => blockLabels[t])
            .join(' → ')
    case 'rule':
      return a.mode === 'trace'
        ? `Rounds ${[...answer].flatMap((v, i) => (v === '1' ? [i + 1] : [])).join(', ') || 'none'}`
        : `${a.input} ${answer}`
    default:
      return answer
  }
}
