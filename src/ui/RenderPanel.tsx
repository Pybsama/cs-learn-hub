import { PanelsTopLeft } from 'lucide-react'
import { createElement } from 'react'
import { type Render, renderTrace, renderChoices } from '../engine/render'
import { Lab, TextEntry } from './Lab'
import { Listing } from './Workbench'
import { Settings } from './Settings'
import { Records } from './Records'
import { PageFrame } from './PageFrame'
import type { PuzzleProps } from './Puzzle'
import './server.css'

type Props = PuzzleProps & { a: Render }
const questions = {
  html: 'HTML source between the tags',
  visible: 'Text the browser displays',
  saved: 'Title left in the database',
}
export function RenderScene({ a, answer, checked, solved, help }: Props) {
  const show = a.mode !== 'inspect' || checked || solved || help >= 2
  const view = renderTrace(a, answer)
  return (
    <Lab
      title="Poster server"
      subtitle="Flask simulation"
      icon={<PanelsTopLeft aria-hidden size={20} />}
    >
      <Records
        caption="Before the request"
        columns={['ID', 'Title', 'Room']}
        rows={a.rows.map((r, i) => [i + 1, ...r])}
        highlight={[a.id - 1]}
      />
      <div>
        <div className="server-stage">
          POST /posters/{a.id} · title = “{a.submitted}”
        </div>
        <Listing code={view.code} />
      </div>
      <div className="template-flow">
        <div>
          <b>card.html</b>
          <code>{view.template}</code>
        </div>
        {show && (
          <>
            <div className="template-stored">
              <b>Stored in row {a.id}</b>
              <code>{view.saved}</code>
            </div>
            {view.issue ? (
              <span>{view.issue}</span>
            ) : (
              <div>
                <b>Response HTML</b>
                <code className="template-html">{view.html}</code>
              </div>
            )}
          </>
        )}
      </div>
      {show && !view.issue ? (
        <PageFrame caption="Rendered page">{createElement(a.tag, null, view.shown)}</PageFrame>
      ) : !show ? (
        <p>Predict the result, then check to inspect storage, HTML and the browser.</p>
      ) : null}
    </Lab>
  )
}
export function RenderInput(props: Props) {
  const { a, answer } = props
  const view = renderTrace(a, answer)
  return (
    <>
      {a.mode === 'slot' ? (
        <TextEntry
          {...props}
          label="Inside the element"
          placeholder="Template text"
          info={`Between <${a.tag}> and </${a.tag}>`}
          starter={a.starter}
        />
      ) : a.mode === 'wire' ? (
        <>
          <Settings {...props} choices={renderChoices} fields={a.fields} />
          <div className="color-report" aria-live="polite">
            <b>After one request</b>
            <div>
              <span>Stored · {view.saved}</span>
              <b>{a.goal.saved === view.saved ? 'Matches' : `Aim for ${a.goal.saved}`}</b>
            </div>
            <div>
              <span>On page · {view.shown}</span>
              <b>{a.goal.shown === view.shown ? 'Matches' : `Aim for ${a.goal.shown}`}</b>
            </div>
          </div>
        </>
      ) : (
        <TextEntry
          {...props}
          label={questions[a.question]}
          placeholder="Exact text"
          info="Leave out the surrounding element tags."
        />
      )}
      <details className="tag-help">
        <summary>How this view works</summary>
        <p>
          The view runs on the server. read_title and read_room look up fields by ID. save_title updates
          and commits one title. strip removes spaces at the ends.
        </p>
        <p>
          render_template fills names in a Jinja template. Double braces insert a value. This small model
          uses only title and room inside an HTML text element.
        </p>
      </details>
    </>
  )
}
