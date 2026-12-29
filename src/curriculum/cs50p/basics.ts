import type { PythonUnit } from './unit'
import { variables, functions } from './basics/functions'
import { conditions, logic } from './basics/conditions'
import { loops, collections } from './basics/loops'
import { exceptions, retry } from './basics/exceptions'
import { modules, libraries } from './basics/libraries'

export const basics: PythonUnit[] = [
  variables,
  functions,
  conditions,
  logic,
  loops,
  collections,
  exceptions,
  retry,
  modules,
  libraries,
]
