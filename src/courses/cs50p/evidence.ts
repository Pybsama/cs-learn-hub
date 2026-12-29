import type { Evidence } from '../../curriculum/courseTypes'

function verified(source: string, unit: string[], browser: string[] = []): Evidence {
  return { source, status: 'verified', unit, browser }
}

const python = (file: string) =>
  verified(`cs50p/${file}`, ['cs50p', 'pyLab', 'pythonWorkshop'], ['cs50p', 'pyLab', 'pythonWorkshop'])
export default {
  'p-variables': python('basics/functions'),
  'p-functions': python('basics/functions'),
  'p-conditions': python('basics/conditions'),
  'p-logic': python('basics/conditions'),
  'p-loops': python('basics/loops'),
  'p-collections': python('basics/loops'),
  'p-exceptions': python('basics/exceptions'),
  'p-retry': python('basics/exceptions'),
  'p-modules': python('basics/libraries'),
  'p-libraries': python('basics/libraries'),
  'p-assertions': python('advanced/week5'),
  'p-tests': python('advanced/week5'),
  'p-files': python('advanced/week6'),
  'p-csv': python('advanced/week6'),
  'p-regex': python('advanced/week7'),
  'p-groups': python('advanced/week7'),
  'p-objects': python('advanced/week8'),
  'p-properties': python('advanced/week8'),
  'p-comprehensions': python('advanced/week9'),
  'p-generators': python('advanced/week9'),
  'p-project': python('project'),
} satisfies Record<string, Evidence>
