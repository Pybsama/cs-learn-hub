import python from '@antonz/python-wasi/dist/python.wasm?url'
import { executePython, limitMemory, type PythonRequest } from './runtime'

// Only the interpreter is reused. Neither source nor input is part of a request URL.
async function load() {
  const response = await fetch(python, { credentials: 'omit' })
  if (!response.ok) throw new Error('Python is unavailable')
  return WebAssembly.compile(limitMemory(new Uint8Array(await response.arrayBuffer())))
}

let ready: Promise<WebAssembly.Module> | undefined
self.onmessage = async ({ data }: MessageEvent<PythonRequest>) => {
  try {
    ready ??= load()
    const module = await ready
    self.postMessage({ state: 'running' })
    const result = await executePython(module, data, (output) => {
      self.postMessage({ state: 'preview', output })
    })
    self.postMessage({ state: 'done', result })
  } catch {
    self.postMessage({ state: 'failed' })
  }
}
