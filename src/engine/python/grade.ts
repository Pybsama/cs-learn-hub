import type { LiveCheck } from '../plugin'
import type { PythonRequest, PythonResult } from './runtime'
import { limits } from './draft'

/** Grading cases belong to the course. Only the program is editable. */
export function pythonCheck(tests: string, success: string, retry: string): LiveCheck {
  if (!tests.trim() || tests.length > limits.tests) throw new Error('Check Python test length')
  return {
    worker: () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
    request(code): PythonRequest {
      if (code.length > limits.code) throw new Error('Check Python program length')
      return { mode: 'tests', draft: { code, tests, input: '', notes: '' } }
    },
    feedback(value) {
      const result = value as PythonResult
      if (typeof result.ok !== 'boolean' || typeof result.output !== 'string')
        throw new Error('Missing Python result')
      if (result.problem !== undefined) throw new Error('Python tests did not finish')
      return { ok: result.ok, message: result.ok ? success : retry }
    },
  }
}
