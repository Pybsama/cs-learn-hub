import { useState } from 'react'
import { explainPress, gateText, showState } from '../../engine/studio/device'
import { type Project, untriedPresses, outcome } from '../../engine/studio/project'

export function ExtraPress({ project }: { project: Project }) {
  const { device, first } = project
  const options = untriedPresses(project)
  const [choice, choose] = useState('')
  const [guess, predict] = useState<boolean>()
  const press = options.find(({ keys, key }) => keys + key === choice) ?? options[0]
  if (!press)
    return (
      <p>
        Your tests used both buttons from every number you can reach. Try joining the presses in a new
        order. Does it still feel right for your goal?
      </p>
    )
  const { n, key, keys, screen } = press
  const message = device.messages[screen - 1]
  const { action, raw, value } = explainPress(device, n, key)
  const after = showState(device, value)
  const changes = screen !== (after.active ? 2 : 1)
  const prior = first && outcome(first.device, keys + key)
  return (
    <details className="extra-press">
      <summary>What did my tests miss?</summary>
      <p>
        Each move depends on the number and the button. Pick a combination your tests missed. Your saved
        tests stay the same.
      </p>
      <label className="field settings">
        Untested press
        <select
          value={keys + key}
          onChange={(e) => {
            choose(e.target.value)
            predict(undefined)
          }}
        >
          {options.map(({ keys, key, n }) => (
            <option key={keys + key} value={keys + key}>
              {key} from {n}
            </option>
          ))}
        </select>
      </label>
      <p aria-live="polite">
        {keys ? `Restart. Press ${keys} to reach ${n}` : `Start at ${n}`} on screen {screen}
        {message && ` “${message}”`}.
      </p>
      <fieldset>
        <legend>Will {key} switch screens?</legend>
        {[false, true].map((change) => (
          <button
            type="button"
            key={String(change)}
            aria-pressed={guess === change}
            onClick={() => predict(change)}
          >
            {change ? 'It changes' : 'It stays'}
          </button>
        ))}
      </fieldset>
      <div role="status">
        {guess !== undefined && (
          <>
            <p>
              <b>{changes ? 'It changes.' : 'It stays.'}</b>
              {guess !== changes &&
                (guess ? ' You predicted a switch.' : ' You predicted the same screen.')}
            </p>
            <p>
              From {n}, {key} uses “{action}” to get {raw}.
              {raw !== value &&
                ` The dial ${device.edge === 'wrap' ? 'wraps to' : 'stops at'} ${value}.`}{' '}
              The test <code>{gateText(device)}</code> is {String(after.active)}, so screen{' '}
              {after.active ? 2 : 1}
              {after.message && ` “${after.message}”`} appears.
            </p>
            {prior && (
              <p>
                After {keys + key}, the first version ends at {prior.value} on screen {prior.screen}.
              </p>
            )}
          </>
        )}
      </div>
    </details>
  )
}
