import { resolve } from 'node:path'
import { normalizePath, type Plugin } from 'vite'
import { directory } from '../src/curriculum/generated/directory.ts'

// The initial six lessons must work without another request. Send the public
// navigation data once with the HTML, so adding lessons does not grow the JS
// entry point. Node and development see every registered course immediately.
// Production includes the unlisted index only with the full catalogue.
export function courseDirectory(): Plugin {
  const target = normalizePath(resolve('src/curriculum/generated/directory.ts'))
  return {
    name: 'course-directory',
    apply: 'build',
    load(id) {
      if (id === target)
        return `export const directory = JSON.parse(document.getElementById("course-directory").textContent)
                export const unlisted = { links: {}, lessonGroups: {} }`
    },
    transformIndexHtml() {
      return [
        {
          tag: 'script',
          attrs: { type: 'application/json', id: 'course-directory' },
          children: JSON.stringify(directory).replaceAll('<', '\\u003c'),
          injectTo: 'head',
        },
      ]
    },
  }
}
