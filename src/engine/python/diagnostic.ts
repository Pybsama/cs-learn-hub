import type { PythonDraft } from './draft'

export const filenames = { code: 'project.py', tests: 'test_project.py' } as const

// Ignore library and runner frames. A traceback may describe a call from
// the test file into the program, so prefer the last editable source line.
export function diagnostic(draft: PythonDraft, output: string) {
  const frames = output.matchAll(/^ +File "\/*(test_project|project)\.py", line (\d+)(?:, .*)?$/gm)
  const frame = Array.from(frames).at(-1)
  if (!frame) return
  const file = frame[1] === 'project' ? ('code' as const) : ('tests' as const)
  const line = Number(frame[2])
  const lines = draft[file].replace(/\r\n?/g, '\n').split('\n')
  if (line < 1 || line > lines.length) return
  const start = lines.slice(0, line - 1).reduce((n, text) => n + text.length + 1, 0)
  const text = lines[line - 1]
  const end = start + text.length
  return { file, line, start: end - text.trimStart().length, end }
}
