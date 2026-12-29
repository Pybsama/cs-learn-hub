import { basics } from './basics'
import { advanced } from './advanced'
import { project } from './project'

export const pythonUnits = [...basics, ...advanced, project]
export const pythonLessons = pythonUnits.map(({ lesson }) => lesson)
