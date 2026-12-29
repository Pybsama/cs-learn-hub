import { spawnSync } from 'node:child_process'

// These probes only check the local tools used for trusted, offline comparisons.
export function findCompiler() {
  return ['clang', 'gcc', 'cc'].find(
    (cmd) => spawnSync(cmd, ['--version'], { timeout: 3000 }).status === 0,
  )
}
export function hasPython() {
  return spawnSync('python3', ['-I', '-S', '--version'], { timeout: 3000 }).status === 0
}
export function findFlask() {
  return [
    process.env.FLASK_PYTHON,
    '.tmp/flask/bin/python',
    '.tmp/flask/Scripts/python.exe',
    'python3',
  ].find((path) => path && spawnSync(path, ['-I', '-c', 'import flask'], { timeout: 5000 }).status === 0)
}
export function referenceRequirements(tools: { cc?: string; python: boolean; flask?: string }) {
  const missing: string[] = []
  if (!tools.cc) missing.push('Install a C compiler supporting C17 (clang, gcc or cc).')
  if (!tools.python) missing.push('Make python3 available on the command path.')
  if (!tools.flask) missing.push('Install the Flask reference fixture or set FLASK_PYTHON.')
  return missing
}
