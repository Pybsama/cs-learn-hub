import {
  type Project,
  type TestCase,
  tryTests,
  freezeFirst,
  currentResult,
  completeCases,
  experiment,
  checkDifference,
  screenIssue,
  testLength,
} from '../../engine/studio/project'
import { type Side, runMachine } from '../../engine/studio/device'
import { Play, Undo2 } from 'lucide-react'
import { ExtraPress } from './ExtraPress'

type Props = { project: Project; update: (p: Project) => void }
function Case({ project: p, update, index }: { index: Side } & Props) {
  const test = p.tests[index]
  const number = index + 1
  function patch(values: Partial<TestCase>) {
    const tests: Project['tests'] = [...p.tests]
    tests[index] = { ...test, ...values }
    update({ ...p, tests })
  }
  return (
    <fieldset className="trial">
      <legend>Test {number}</legend>
      <label className="field">
        Press sequence {number}
        <input
          autoComplete="off"
          spellCheck={false}
          value={test.keys}
          maxLength={testLength}
          placeholder="e.g. AAB"
          onChange={(e) => patch({ keys: e.target.value.toUpperCase().replace(/[^AB]/g, '') })}
        />
      </label>
      <div className="trial-pad">
        {(['A', 'B'] as const).map((key) => (
          <button
            type="button"
            key={key}
            aria-label={`Add ${key} to test ${number}`}
            disabled={test.keys.length >= testLength}
            onClick={() => patch({ keys: test.keys + key })}
          >
            + {key}
          </button>
        ))}
        <button
          type="button"
          aria-label={`Undo test ${number} press`}
          onClick={() => patch({ keys: test.keys.slice(0, -1) })}
          disabled={!test.keys}
        >
          <Undo2 size={16} aria-hidden />
        </button>
      </div>
      <div className="settings">
        <label className="field">
          Final n · {number}
          <select
            value={test.expect ?? ''}
            onChange={(e) => patch({ expect: e.target.value === '' ? null : Number(e.target.value) })}
          >
            <option value="">Predict</option>
            {Array.from({ length: 10 }, (_, i) => (
              <option key={String(i)}>{i}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Screen · {number}
          <select
            value={test.screen ?? ''}
            onChange={(e) =>
              patch({ screen: e.target.value === '1' ? 1 : e.target.value === '2' ? 2 : null })
            }
          >
            <option value="">Predict</option>
            <option>1</option>
            <option>2</option>
          </select>
        </label>
      </div>
    </fieldset>
  )
}
export function Results({ project: p }: { project: Project }) {
  if (!currentResult(p))
    return p.result ? <p>The rules or predictions have changed. Run both tests again.</p> : null
  return (
    <>
      <div className="trial-results">
        {p.tests.map((t, i) => {
          const test = experiment(p.device, t)
          const old = p.first && experiment(p.first.device, t)
          const id = `Test ${i + 1}`
          return (
            <div key={id} data-ok={test.ok}>
              <b>
                {id} · {test.ok ? 'Matches' : 'Different result'}
              </b>
              <p>
                {t.keys} gives {test.value} on screen {test.screen}.
              </p>
              {!test.ok && (
                <p>
                  Expected {t.expect} on screen {t.screen}.
                </p>
              )}
              {old && (
                <p>
                  First version · {old.value} on screen {old.screen}
                </p>
              )}
              <details>
                <summary>Trace the presses</summary>
                {runMachine(p.device, t.keys).map((f, index) => {
                  const key = index === 0 ? 'Start' : `${index} · ${t.keys[index - 1]}`
                  return (
                    <div key={key}>
                      {key} → {f.value} · {f.message}
                    </div>
                  )
                })}
              </details>
            </div>
          )
        })}
      </div>
      <ExtraPress project={p} />
    </>
  )
}
export function Tests({ project: p, update }: Props) {
  const issue = screenIssue(p.device)
  const changed = p.first && checkDifference(p.first.device, p.device)
  return (
    <>
      <p className="studio-detail">
        Start each test from {p.device.start}. Write up to twelve presses using A and B. Predict a number
        and screen for each. Try to reach both pictures.
      </p>
      {issue && <p className="studio-reach">{issue}</p>}
      <div className="test-set">
        <Case project={p} update={update} index={0} />
        <Case project={p} update={update} index={1} />
      </div>
      <button
        type="button"
        className="secondary trial-button"
        disabled={!completeCases(p)}
        onClick={() => update(tryTests(p))}
      >
        <Play size={17} aria-hidden />
        Run both tests
      </button>
      <div aria-live="polite">
        {!completeCases(p) && <p>Add a sequence and both predictions to each test.</p>}
        <Results project={p} />
        {currentResult(p) && !p.first && (
          <>
            <p>
              Keep this as your first version, even if a result surprised you. You can compare it with
              your next idea.
            </p>
            <button
              type="button"
              className="secondary trial-button"
              onClick={() => update(freezeFirst(p))}
            >
              Keep first version
            </button>
          </>
        )}
        {p.first && !changed && (
          <p>
            First version kept. Change a rule, then return to Tests. Choose a change you can demonstrate.
          </p>
        )}
        {p.first && changed && (
          <details className="trial-change">
            <summary>Find a difference between versions</summary>
            <p>
              {changed.keys ? `After ${changed.keys}` : 'At the start'}, the first version gives{' '}
              {changed.before.value} on screen {changed.before.active ? 2 : 1}. Now it gives{' '}
              {changed.after.value} on screen {changed.after.active ? 2 : 1}.
            </p>
          </details>
        )}
      </div>
    </>
  )
}
