import { useCourse } from './Course'
import type { Book } from '../progress/book'
import { summary } from '../progress/evidence'

function Counts({ title, entries }: { title: string; entries: [string, number][] }) {
  return (
    <div>
      <h3>{title}</h3>
      <dl>
        {entries.map(([name, count]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{count}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export function EvidenceDetails({ book }: { book: Book }) {
  const { lessons } = useCourse()
  const s = summary(book, lessons, Date.now())
  const unavailable = s.recall.reduce((sum, r) => sum + r.unavailable, 0)
  return (
    <details className="local-report">
      <summary>How learning evidence is counted</summary>
      <p>
        These counts cover all courses in this browser. They can include several people on a shared
        device. You can learn without checking them.
      </p>
      {(s.missing > 0 || !!book.priorUse?.length) && (
        <p>
          Some earlier results are missing. The totals include only recorded results. Repeating those
          tasks still counts as practice.
        </p>
      )}
      <div className="evidence-counts">
        <Counts
          title="Final challenges"
          entries={[
            ['Reached', s.reached],
            ['Tried', s.attempted],
            ['Solved unaided', s.transferSuccess],
          ]}
        />
        <Counts
          title="After feedback"
          entries={[
            ['Topics with a mistake or hint', s.hadIssue],
            ['Then tried a new problem', s.followedUp],
            ['Then solved one unaided', s.recovered],
          ]}
        />
      </div>
      <p>
        Unaided means solving a new problem on the first try without help. To see what you learned from
        feedback, we look at a different challenge you started later in the same topic. A correction
        still finishes the activity.
      </p>
      <p>
        <strong>Choosing another round</strong> ·{' '}
        {s.stops > 0
          ? `You opened another activity after ${s.continued} of ${s.stops} ${s.stops === 1 ? 'ending' : 'endings'}. `
          : ''}
        Only the first direct choice within 30 minutes of a lesson or review ending counts. You can stop
        and come back whenever you like.
      </p>
      <p>
        <strong>Recall</strong> · We count the first fresh review in each window after a lesson, around
        days 1, 7 and 30. An unattempted window simply passes. You keep all prior work.
      </p>
      <table>
        <caption>Review evidence by return window</caption>
        <thead>
          <tr>
            <th>Day</th>
            <th>Tried</th>
            <th>Unaided</th>
            <th>Missed</th>
          </tr>
        </thead>
        <tbody>
          {s.recall.map((r) => (
            <tr key={r.target}>
              <th scope="row">{r.target}</th>
              <td>{r.returned}</td>
              <td>{r.independent}</td>
              <td>{r.missed}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {unavailable > 0 && (
        <p>
          {unavailable} {unavailable === 1 ? 'window' : 'windows'} had no unseen review left to try.
          These are separate from missed reviews. Replays are always available.
        </p>
      )}
    </details>
  )
}
