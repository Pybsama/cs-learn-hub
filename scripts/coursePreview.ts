import { execFileSync } from 'node:child_process'
import { resolve, sep } from 'node:path'
import type { Plugin } from 'vite'
import { courseRoots } from './courseRegistry.ts'

// Keep a long-running development server on the preview index while builds and
// standalone checks use the release index. A fresh process avoids caching old units.
export function coursePreview(): Plugin {
  const roots = courseRoots()
  const generated = ['generated', 'generated-preview'].map((dir) => resolve('src/curriculum', dir))
  const inside = (file: string, dirs: string[]) =>
    dirs.some((root) => resolve(file).startsWith(root + sep))
  return {
    name: 'course-folder-preview',
    apply: 'serve',
    config(_config, env) {
      if (env.isPreview) return
      return {
        resolve: {
          alias: [
            { find: /^\.\/generated\//, replacement: `${resolve('src/curriculum/generated-preview')}/` },
          ],
        },
      }
    },
    // A course edit can update several indexes at once. Only reload the app
    // once their contents agree, without hot-replacing the React entry point.
    hotUpdate({ file }) {
      if (inside(file, roots) || inside(file, generated)) return []
    },
    configureServer(server) {
      let timer: ReturnType<typeof setTimeout> | undefined
      server.watcher.add(roots)
      server.httpServer?.once('close', () => clearTimeout(timer))
      server.watcher.on('all', (_event, path) => {
        if (!inside(path, roots)) return
        clearTimeout(timer)
        timer = setTimeout(() => {
          try {
            execFileSync(process.execPath, ['--import', 'tsx', 'scripts/courses.ts', '--preview'], {
              stdio: 'inherit',
            })
            server.environments.client.moduleGraph.invalidateAll()
            server.ws.send({ type: 'full-reload' })
          } catch {
            server.config.logger.error(
              'Course registration failed. Fix the course files to reload the preview.',
            )
          }
        }, 125)
      })
    },
  }
}
