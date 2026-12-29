import { readFileSync } from 'node:fs'
import { tsImport } from 'tsx/esm/api'
import type { Plugin } from 'vite'
import { puzzles } from './puzzles.ts'
import { directory, guidePath, origin, playPath } from './site.ts'

// Keep the lesson graph outside Vite's config bundle. Load it only when rendering HTML.
type Renderer = typeof import('./pages.tsx')
let renderer: Promise<Renderer> | undefined
function loadRenderer(): Promise<Renderer> {
  renderer ??= tsImport('./pages.tsx', import.meta.url)
  return renderer
}

async function pages(app: string, font: (name: string) => string, assets: string[] = []) {
  const { renderPage, needsFullCourse } = await loadRenderer()
  // Start the additional lesson requests alongside the app on advanced entry pages.
  const hints = assets
    .filter((path) => /^assets\/(Advanced|curriculum|check|questions)-[\w-]+\.(js|css)$/.test(path))
    .map((path) =>
      path.endsWith('.js')
        ? `<link rel="modulepreload" crossorigin href="/${path}">`
        : `<link rel="preload" as="style" crossorigin href="/${path}">`,
    )
    .join('\n')
  const files = new Map<string, string>()
  const paths = ['/', directory]
  files.set(directory, renderPage())
  for (const puzzle of puzzles) {
    if (!/^[a-z0-9-]+$/.test(puzzle.slug) || files.has(guidePath(puzzle.slug)))
      throw new Error(`Check practice slug ${puzzle.slug}`)
    const path = guidePath(puzzle.slug)
    paths.push(path)
    files.set(path, renderPage(puzzle))
    // Open the actual app immediately. Replace the entry URL before React reads the route
    // so a reload or a copied lesson link goes straight back to the correct activity.
    const entry = playPath(puzzle.slug)
    files.set(
      entry,
      app.replace(
        '</head>',
        `
      ${needsFullCourse(puzzle.lesson) ? hints : ''}
      <meta name="robots" content="noindex" />
      <script defer src="/visits.js" data-page="${entry}"></script>
      <script>history.replaceState(null, '', '/#/learn/${puzzle.lesson}')</script>
    </head>`,
      ),
    )
  }
  files.set(
    '/practice.css',
    readFileSync('scripts/discovery/practice.css', 'utf8')
      .replace('DM_FONT', font('dm-sans'))
      .replace('MONO_FONT', font('jetbrains-mono')),
  )
  files.set('/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`)
  files.set(
    '/sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((path) => `  <url><loc>${origin}${path}</loc></url>`).join('\n')}
</urlset>\n`,
  )
  return files
}

export function discovery(): Plugin {
  return {
    name: 'practice-pages',
    enforce: 'post',
    async transformIndexHtml(html) {
      const { metadata } = await loadRenderer()
      const title = html.match(/<title>([^<]+)<\/title>/)?.[1]
      const description = html.match(/name="description" content="([^"]+)"/)?.[1]
      if (!title || !description) throw new Error('Missing site metadata')
      return html.replace('</head>', () => `${metadata('/', title, description)}</head>`)
    },
    async generateBundle(_options, bundle) {
      const app = bundle['index.html']
      if (app?.type !== 'asset') throw new Error('Missing built app')
      const output = await pages(
        String(app.source),
        (name) => {
          const font = Object.keys(bundle).find(
            (path) => path.startsWith(`assets/${name}-latin-wght-normal-`) && path.endsWith('.woff2'),
          )
          if (!font) throw new Error(`Missing font ${name}`)
          return `/${font}`
        },
        Object.keys(bundle),
      )
      output.set('/vercel.json', readFileSync('vercel.json', 'utf8'))
      for (const [path, source] of output) {
        const fileName = path.slice(1) + (path.endsWith('/') ? 'index.html' : '')
        this.emitFile({ type: 'asset', fileName, source })
      }
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split('?')[0] ?? ''
        if (!/^\/(practice(?:\/|\.css)|play\/|robots\.txt|sitemap\.xml)/.test(path)) return next()
        try {
          const app = await server.transformIndexHtml('/', readFileSync('index.html', 'utf8'))
          const output = await pages(
            app,
            (name) => `/node_modules/@fontsource-variable/${name}/files/${name}-latin-wght-normal.woff2`,
          )
          const page = output.get(path)
          if (!page) return next()
          res.setHeader(
            'Content-Type',
            `${
              path.endsWith('.css')
                ? 'text/css'
                : path.endsWith('.xml')
                  ? 'application/xml'
                  : path.endsWith('.txt')
                    ? 'text/plain'
                    : 'text/html'
            }; charset=utf-8`,
          )
          res.end(page)
        } catch (error) {
          next(error)
        }
      })
    },
  }
}
