import type { PythonUnit } from './unit'
import { assertions, tests } from './advanced/week5'
import { files, csv } from './advanced/week6'
import { regex, groups } from './advanced/week7'
import { objects, properties } from './advanced/week8'
import { comprehensions, generators } from './advanced/week9'

export const advanced: PythonUnit[] = [
  assertions,
  tests,
  files,
  csv,
  regex,
  groups,
  objects,
  properties,
  comprehensions,
  generators,
]
