import { ConsoleStdout, File, OpenFile, PreopenDirectory, WASI, wasi } from '@bjorn3/browser_wasi_shim'
import { validPythonDraft, type PythonDraft } from './draft'

export interface PythonRequest {
  draft: PythonDraft
  mode: 'program' | 'tests'
}

export interface PythonResult {
  ok: boolean
  output: string
  problem?: string
}

// The locked WASI build declares one unbounded memory, initially 160 pages.
// Add a 1024-page (64 MiB) maximum before compiling. Reject a changed layout.
export function limitMemory(binary: Uint8Array) {
  let offset = 8
  while (offset < binary.length) {
    const id = binary[offset++]
    let size = 0
    let shift = 0
    while (offset < binary.length && shift < 35) {
      const byte = binary[offset++]
      size += (byte & 127) * 2 ** shift
      if (byte < 128) break
      shift += 7
    }
    if (id === 5) {
      if (
        size !== 4 ||
        binary[offset - 1] !== 4 ||
        binary.slice(offset, offset + 4).join() !== '1,0,160,1'
      )
        break
      const capped = new Uint8Array(binary.length + 2)
      capped.set(binary.subarray(0, offset - 1))
      // Payload length, count, limits flag, minimum and maximum (unsigned LEB128).
      capped.set([6, 1, 1, 160, 1, 128, 8], offset - 1)
      capped.set(binary.subarray(offset + size), offset + 6)
      return capped
    }
    offset += size
  }
  throw new Error('Unexpected Python memory declaration.')
}

const fileSize = 64n * 1024n
class ScratchFile extends OpenFile {
  override fd_allocate() {
    return wasi.ERRNO_NOTSUP
  }
  override fd_filestat_set_size(size: bigint) {
    if (this.file.readonly || size < 0n || size > fileSize) return wasi.ERRNO_FBIG
    return super.fd_filestat_set_size(size)
  }
  override fd_pwrite(data: Uint8Array, offset: bigint) {
    if (offset < 0n || offset + BigInt(data.length) > fileSize)
      return { ret: wasi.ERRNO_FBIG, nwritten: 0 }
    return super.fd_pwrite(data, offset)
  }
  override fd_write(data: Uint8Array) {
    if (this.file_pos + BigInt(data.length) > fileSize) return { ret: wasi.ERRNO_FBIG, nwritten: 0 }
    return super.fd_write(data)
  }
}

// A single temporary directory. No browser storage, network, host files or shell.
class ScratchDirectory extends PreopenDirectory {
  private remaining = 128
  override path_open(
    ...args: Parameters<PreopenDirectory['path_open']>
  ): ReturnType<PreopenDirectory['path_open']> {
    if (--this.remaining < 0) return { ret: wasi.ERRNO_MFILE, fd_obj: null }
    const opened = super.path_open(...args)
    if (opened.fd_obj instanceof OpenFile) {
      const file = new ScratchFile(opened.fd_obj.file)
      file.file_pos = opened.fd_obj.file_pos
      return { ret: opened.ret, fd_obj: file }
    }
    if (opened.fd_obj) return { ret: opened.ret, fd_obj: this }
    return opened
  }
  override path_create_directory() {
    return wasi.ERRNO_NOTSUP
  }
}

// A small standard-library runner for zero-argument test functions. Each test
// uses its real Python assertions. No third-party package or service is required.
const checkTests = `import traceback
from types import CoroutineType, GeneratorType
try:
    import test_project
except SystemExit:
    raise SystemExit("The program exited during import. Call main() only inside the __main__ guard.")

tests = [(name, fn) for name, fn in vars(test_project).items()
         if name.startswith("test_") and callable(fn)]
if not tests:
    raise SystemExit("Add a function with a name starting with test_ in test_project.py.")

failed = 0
for name, test in tests:
    try:
        result = test()
        if result is not None:
            if isinstance(result, (GeneratorType, CoroutineType)):
                result.close()
            raise TypeError("Use assert in a regular test function. Do not return or yield a value.")
        print("Passed", name)
    except (Exception, SystemExit) as error:
        failed += 1
        print("Failed", name)
        traceback.print_exception(type(error), error, error.__traceback__.tb_next)
print(f"{len(tests) - failed} of {len(tests)} tests passed")
raise SystemExit(1 if failed else 0)
`

export const outputLimit = 16384
const encoder = new TextEncoder()
const source = (text: string) => new File(encoder.encode(text), { readonly: true })

// Instantiate from scratch for every run, including after a failed program.
// In the app this is invoked only by the disposable worker.
export async function executePython(
  module: WebAssembly.Module,
  request: PythonRequest,
  preview?: (output: string) => void,
): Promise<PythonResult> {
  const { draft, mode } = request
  if (!validPythonDraft(draft)) throw new Error('Check the size of each editor field.')
  const folder = new ScratchDirectory(
    '.',
    new Map([
      ['project.py', source(draft.code)],
      ['test_project.py', source(draft.tests)],
      ['checks.py', source(checkTests)],
    ]),
  )
  let written = 0
  const bytes = new Uint8Array(outputLimit)
  const text = () => new TextDecoder().decode(bytes.subarray(0, written))
  let nextUpdate = 0
  const print = (chunk: Uint8Array) => {
    const remaining = outputLimit - written
    bytes.set(chunk.subarray(0, remaining), written)
    written += Math.min(remaining, chunk.length)
    if (chunk.length > remaining) throw new Error('Output limit')
    // A stuck loop has to be terminated from the main thread. Keep a bounded
    // preview of earlier prints without sending a message for every character.
    if (preview && written && Date.now() >= nextUpdate) {
      nextUpdate = Date.now() + 100
      preview(text())
    }
  }
  const instance = new WASI(
    ['python', '-B', '-S', '-u', '-X', 'utf8', mode === 'tests' ? 'checks.py' : 'project.py'],
    [],
    [
      new ScratchFile(
        source(draft.input && !draft.input.endsWith('\n') ? `${draft.input}\n` : draft.input),
      ),
      new ConsoleStdout(print),
      new ConsoleStdout(print),
      folder,
    ],
    { debug: false },
  )
  // Do not grant networking or allow other directory entries or extra host handles.
  const unavailable = () => wasi.ERRNO_NOTSUP
  const imports = {
    ...instance.wasiImport,
    path_link: unavailable,
    path_symlink: unavailable,
    path_rename: unavailable,
    sock_accept: unavailable,
    sock_recv: unavailable,
    sock_send: unavailable,
    sock_shutdown: unavailable,
  }
  const vm = await WebAssembly.instantiate(module, { wasi_snapshot_preview1: imports })
  try {
    const result = instance.start(vm as Parameters<WASI['start']>[0])
    const output = text()
    // An early interpreter exit can return zero even before the first assertion.
    if (mode === 'tests' && result === 0 && !/(?:^|\n)(\d+) of \1 tests passed\n$/.test(output))
      return { ok: false, output, problem: 'The program exited before all tests finished.' }
    return { ok: result === 0, output }
  } catch {
    return {
      ok: false,
      output: text(),
      problem:
        written === outputLimit
          ? 'Output stopped at 16 KB. Print fewer values or check the loop condition.'
          : 'Python stopped. Check for deep recursion, large values or an unsupported operation.',
    }
  }
}
