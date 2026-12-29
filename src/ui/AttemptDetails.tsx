import { ChevronLeft, ChevronRight, History } from 'lucide-react'
import { useState } from 'react'
import { describeAnswer } from '../engine/describe'
import type { Attempt } from '../progress/book'
import type { Revisit } from '../progress/history'
import type { SavedTry } from '../progress/revisit'

function Help({ attempt }: { attempt: Attempt }) {
  if (!attempt.help) return null
  const kind = attempt.help === 3 ? 'a worked solution' : attempt.help === 2 ? 'a guided step' : 'a hint'
  return <p>You used {kind} on this attempt.</p>
}

export function AttemptDetails({
  history,
  query,
  copies,
}: {
  history: Revisit[]
  query: string
  copies: SavedTry[]
}) {
  const [selected, select] = useState(() =>
    Math.max(
      0,
      history.findIndex(({ task }) => task?.title.toLowerCase().includes(query)),
    ),
  )
  const i = Math.min(selected, history.length - 1)
  if (i < 0) return null
  const { attempt, correction, task } = history[i]
  const copy = copies.find((t) => t.attempt === attempt)
  return (
    <div className="review-mistake">
      {history.length > 1 && (
        <div className="history-actions">
          <button
            className="bare"
            type="button"
            disabled={i === history.length - 1}
            onClick={() => select(i + 1)}
          >
            <ChevronLeft size={17} aria-hidden /> Earlier try
          </button>
          <span role="status">
            Try {history.length - i} of {history.length} with feedback
          </span>
          <button className="bare" type="button" disabled={i === 0} onClick={() => select(i - 1)}>
            Later try <ChevronRight size={17} aria-hidden />
          </button>
        </div>
      )}
      <h3>
        <History size={17} aria-hidden />
        {task?.title ?? 'A previous attempt'}
      </h3>
      {task ? (
        <p>
          You tried <code>{describeAnswer(task, attempt.answer)}</code>
        </p>
      ) : (
        <p>This activity has changed. The original answer is in your backup.</p>
      )}
      <p>{attempt.message}</p>
      <Help attempt={attempt} />
      {copy && (
        <a className="saved-work" href={copy.href}>
          Try a copy of this attempt
        </a>
      )}
      {task && (
        <details key={i}>
          <summary>{correction ? 'Compare your correction' : 'Revisit the explanation'}</summary>
          <p>{task.prompt}</p>
          {correction && (
            <>
              <p>
                Your correction <code>{describeAnswer(task, correction.answer)}</code>
              </p>
              <Help attempt={correction} />
            </>
          )}
          <p>{task.explanation}</p>
        </details>
      )}
    </div>
  )
}
