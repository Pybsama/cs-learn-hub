import { findCompiler, hasPython, findFlask, referenceRequirements } from './runtimes'
const missing = referenceRequirements({ cc: findCompiler(), python: hasPython(), flask: findFlask() })
if (missing.length) {
  console.error('The full check needs all reference tools. See docs/TESTING.md.')
  for (const step of missing) console.error('•', step)
  console.error('Use npm run check for a smaller run that reports skipped comparisons.')
  process.exitCode = 1
} else console.log('Found C, Python and Flask for independent comparisons.')
