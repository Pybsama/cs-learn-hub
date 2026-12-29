import { Component, lazy, Suspense, type ComponentPropsWithoutRef, type ReactNode } from 'react'
import { courses } from '../curriculum/fullCourses'
import { useCourse } from '../app/Course'
import type { Session } from '../app/useBook'
import {
  accepts,
  draftLimit,
  type CoursePlugin,
  type EditorProps,
  type PluginActivity,
} from '../engine/plugin'
import { exerciseFor, pluginFor } from '../engine/plugins'
import type { PuzzleProps } from './Puzzle'
import './plugin.css'

const editors = new WeakMap<CoursePlugin, ReturnType<typeof load>>()
function load(editor: NonNullable<CoursePlugin['editor']>) {
  return lazy(editor)
}

class EditorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  override render() {
    if (this.state.failed)
      return (
        <p role="alert">This editor couldn’t open. Reload to retry or download a backup from My data.</p>
      )
    return <Suspense fallback={<p role="status">Opening editor…</p>}>{this.props.children}</Suspense>
  }
}

// Gate the whole form so an unavailable editor cannot submit the starter answer.
export function PluginForm(props: ComponentPropsWithoutRef<'form'>) {
  return (
    <EditorBoundary>
      <form {...props} />
    </EditorBoundary>
  )
}

function Editor({ plugin, ...props }: EditorProps & { plugin: CoursePlugin }) {
  if (plugin.editor) {
    const View = editors.get(plugin) ?? load(plugin.editor)
    editors.set(plugin, View)
    return <View {...props} />
  }
  return (
    <label className="plugin-editor">
      {props.exercise ? 'Your answer' : 'Your work'}
      <textarea
        data-plugin-answer=""
        rows={6}
        autoCapitalize="off"
        spellCheck={false}
        maxLength={draftLimit}
        readOnly={props.locked}
        value={props.answer}
        onChange={(e) => props.change(e.target.value)}
      />
    </label>
  )
}

export function PluginInput({ a, answer, change, solved }: PuzzleProps & { a: PluginActivity }) {
  const plugin = pluginFor(a.course, a.tool)
  const exercise = exerciseFor(a)
  return (
    plugin && (
      <Editor
        plugin={plugin}
        exercise={a.exercise}
        answer={answer}
        locked={solved}
        change={(value) => {
          if (!solved && accepts(exercise, value)) change(value)
        }}
      />
    )
  )
}

export function PluginScene({ activity }: { activity: PluginActivity }) {
  const { instructions } = exerciseFor(activity)
  return (
    <div className="scene plugin-scene">
      <div>
        <strong>{courses[activity.course].name}</strong>
        <p>
          {instructions ?? 'Try an answer, then check your work. A hint is available if you need one.'}
        </p>
      </div>
    </div>
  )
}

export function PluginWorkshop({ id, session }: { id?: string; session: Session }) {
  const { course } = useCourse()
  const item = courses[course]
  const tool = item.tools?.find((t) => t.id === id && !t.href)
  const plugin = tool && pluginFor(course, tool.id)
  const workshop = plugin?.workshop
  if (!tool || !plugin || !workshop)
    return (
      <article className="page">
        <h1>Workshop unavailable</h1>
        <a href={item.home}>Back to {item.name}</a>
      </article>
    )
  const saved = session.pluginDraft(course, tool.id, plugin.version)
  return (
    <article className="page plugin-workshop">
      <a href={`${item.prefix}/explore`}>Explore {item.name}</a>
      <h1>{tool.label}</h1>
      <p>Experiment here without changing your lesson progress.</p>
      <EditorBoundary>
        <Editor
          plugin={plugin}
          answer={saved ?? workshop.starter}
          locked={false}
          change={(value) => {
            if (accepts(workshop, value)) session.editPlugin(course, tool.id, plugin.version, value)
          }}
        />
      </EditorBoundary>
      {saved !== undefined && (
        <p>{session.warning ? 'Your draft is in this tab.' : 'Draft saved on this device.'}</p>
      )}
    </article>
  )
}
