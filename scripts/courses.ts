import { resolve } from 'node:path'
import { courseRoots, discoverCourses, generateIndexes } from './courseRegistry'

async function register(preview: boolean) {
  const data = await discoverCourses(courseRoots(), preview)
  const target = resolve('src/curriculum', preview ? 'generated-preview' : 'generated')
  generateIndexes(target, data, preview)
}
await register(false)
if (process.argv.includes('--preview')) await register(true)
