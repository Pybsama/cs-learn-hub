export interface PythonDraft {
  code: string
  tests: string
  input: string
  notes: string
}

export const limits = { code: 12000, tests: 6000, input: 1000, notes: 1000 }

export function validPythonDraft(value: unknown): value is PythonDraft {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return Object.entries(limits).every(([key, max]) => {
    const field = (value as Record<string, unknown>)[key]
    return typeof field === 'string' && field.length <= max
  })
}

export function validPythonEntry([key, value]: [string, unknown]) {
  return (
    /^(board|project|blank|p-[a-z0-9-]{1,98}\/[a-z][a-z0-9-]{0,99})$/.test(key) &&
    validPythonDraft(value)
  )
}
