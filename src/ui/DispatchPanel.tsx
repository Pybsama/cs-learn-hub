import { Globe2, ArrowDown, Server, Send } from 'lucide-react'
import {
  type Dispatch,
  dispatchParts,
  dispatchView,
  handlerCode,
  verbs,
  visitLines,
} from '../engine/dispatch'
import { Lab, Choices, TextEntry } from './Lab'
import type { PuzzleProps } from './Puzzle'
import { Listing } from './Workbench'
import './server.css'

type Props = PuzzleProps & { a: Dispatch }
export function DispatchScene({ a, answer, checked, solved, help }: Props) {
  const { request, routes, result, issue } = dispatchView(a, answer)
  const show = a.mode !== 'predict' || checked || solved || help >= 2
  return (
    <Lab title="Request trace" subtitle="Flask simulation" icon={<Server size={20} aria-hidden />}>
      <div className="route-request">
        <b>
          <Globe2 size={17} aria-hidden /> Browser sends
        </b>
        <code>{visitLines(request)}</code>
      </div>
      <div>
        <div className="server-stage">
          <ArrowDown size={19} aria-hidden /> Flask looks for a route
        </div>
        {routes.map((r, i) => (
          <Listing
            key={r.name}
            code={issue && i === 0 && a.mode === 'repair' ? 'Editing the route…' : handlerCode(r)}
            highlight={show && !issue && result.name === r.name ? 0 : undefined}
          />
        ))}
      </div>
      {show ? (
        <div className="route-response" aria-live="polite">
          {issue ? (
            <span>{issue}</span>
          ) : (
            <>
              <b>
                <Send size={17} aria-hidden />
                {result.name ? `${result.name}() runs` : 'No handler runs'}
              </b>
              <span>{result.detail}</span>
              <code>
                HTTP {result.status} ·{' '}
                {result.body || (result.status === 404 ? 'Not Found' : 'Method Not Allowed')}
              </code>
            </>
          )}
        </div>
      ) : (
        <p>Follow the request. Check your prediction to reveal the server’s response.</p>
      )}
    </Lab>
  )
}
export function DispatchInput(props: Props) {
  const { a, answer, change, solved } = props
  const { method, path, data } = dispatchParts(answer)
  const edit = a.mode === 'repair'
  const choices = edit ? ['request.args', 'request.form'] : ['No item', 'URL query', 'Form body']
  const values = edit ? ['args', 'form'] : ['none', 'args', 'form']
  return (
    <>
      {a.mode === 'predict' ? (
        <TextEntry
          {...props}
          label="Status and successful reply"
          placeholder="e.g. 200 Hi or 404"
          info="For an error, type only its number."
        />
      ) : (
        <>
          <div className="lab-result">
            <b>{edit ? 'Edit server' : 'Edit browser'}</b>
            <code>Goal · {a.goal.body}</code>
          </div>
          {(!a.fields || a.fields.includes(0)) && (
            <Choices
              label="HTTP method"
              options={verbs}
              value={method}
              disabled={solved}
              onPick={(m) => change(`${m} ${path} ${data}`)}
            />
          )}
          {(!a.fields || a.fields.includes(1)) && (
            <TextEntry
              {...props}
              answer={path}
              change={(p) => change(`${method} ${p} ${data}`)}
              label="Path"
              placeholder="/…"
              characters={32}
              starter={dispatchParts(a.starter).path}
            />
          )}
          {(!a.fields || a.fields.includes(2)) && (
            <Choices
              label={edit ? 'Read item from' : `Send item=${a.word} in`}
              options={choices}
              value={choices[values.indexOf(data)]}
              disabled={solved}
              onPick={(choice) => change(`${method} ${path} ${values[choices.indexOf(choice)]}`)}
            />
          )}
        </>
      )}
      <details className="tag-help">
        <summary>Reading a request</summary>
        <p>
          The path starts with a slash. The method tells the server what kind of request to expect. Here
          GET reads and POST submits. The @app line links both to a function.
        </p>
        <p>
          request.args holds URL query values after ?. request.form reads a submitted form body here.
          Each example uses one field called item.
        </p>
        <p>
          200 means success here. 404 means no matching path. 405 means a matching path exists for a
          different method.
        </p>
      </details>
    </>
  )
}
