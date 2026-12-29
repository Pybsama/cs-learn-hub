import { Fragment } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { PixelIcon } from '../../src/art/Icon'
import { advancedIcons } from '../../src/art/advancedIcons'
import { byId, paths } from '../../src/curriculum'
import { courses, lessonCourse, listedCourses } from '../../src/curriculum/courses'
import { foundations } from '../../src/curriculum/foundations'
import { puzzles, type Puzzle } from './puzzles'
import { directory, guidePath, origin, playPath } from './site'

export const needsFullCourse = (id: string) => !foundations.byId.has(id)

const intro = 'Free computer science practice questions'
const summary =
  'Try a short puzzle, check your reasoning and open an interactive lesson. Practise binary, Python, algorithms, SQL and C arrays without an account.'

function Art({ id }: { id: string }) {
  return <PixelIcon id={id} pixels={advancedIcons[id]} />
}

export function metadata(path: string, title: string, description: string) {
  const url = origin + path
  return renderToStaticMarkup(
    <>
      <link rel="canonical" href={url} />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="CS Learn Hub" />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={`${origin}/share.png`} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta
        property="og:image:alt"
        content="CS Learn Hub. A lighthouse signals a boat in a pixel art harbour."
      />
      <meta name="twitter:card" content="summary_large_image" />
      <script type="application/ld+json">
        {JSON.stringify({
          '@context': 'https://schema.org',
          '@type': path === '/' ? 'WebSite' : path === directory ? 'CollectionPage' : 'LearningResource',
          name: path === '/' ? 'CS Learn Hub' : title,
          url,
          description,
          inLanguage: 'en',
          isAccessibleForFree: true,
        }).replaceAll('<', '\\u003c')}
      </script>
    </>,
  )
}

function Directory() {
  return (
    <>
      <section className="feature">
        <div>
          <h1>Computer science practice questions</h1>
          <p>
            Pick a puzzle, make a prediction and see how it works. Every question leads to a hands-on
            lesson. No sign-up or timer.
          </p>
          <a className="play" href={guidePath(puzzles[0].slug)}>
            Start with binary
          </a>
        </div>
        <img src="/harbour.png" alt="A sailboat waiting for a signal from the lighthouse." />
      </section>
      <h2>Pick a question</h2>
      <ul className="list">
        {puzzles.map((p) => (
          <li key={p.slug}>
            <a href={guidePath(p.slug)}>
              <Art id={p.lesson} />
              <span>
                <strong>{p.topic}</strong>
                {p.question}
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p>
        {listedCourses.map((id, index) => (
          <Fragment key={id}>
            {index > 0 && ' · '}
            <a href={`/${id === 'cs50x' ? '#/explore' : courses[id].home}`}>
              Explore {paths[id].lessons.length} {courses[id].name}{' '}
              {paths[id].lessons.length === 1 ? 'lesson' : 'lessons'}
            </a>
          </Fragment>
        ))}
      </p>
    </>
  )
}

function Question({ p }: { p: Puzzle }) {
  const lesson = byId.get(p.lesson)
  const next = puzzles.find((q) => q.lesson === p.related)
  if (!lesson || !next || !p.choices.includes(p.answer) || new Set(p.choices).size !== 3)
    throw new Error(`Invalid practice question ${p.slug}`)
  return (
    <>
      <section className="feature">
        <div>
          <div className="topic">
            <Art id={p.lesson} />
            {p.topic}
          </div>
          <h1>{p.question}</h1>
          <p>{p.description}</p>
          <a className="play" href={playPath(p.slug)}>
            {p.action}
          </a>
          <small>Free {lesson.minutes}-minute lesson · No sign-up</small>
        </div>
        <div className="puzzle">
          <pre>
            <code>{p.example}</code>
          </pre>
          <p id="prompt">{p.prompt}</p>
          <fieldset hidden id="choices" aria-labelledby="prompt">
            {p.choices.map((choice) => (
              <button
                key={choice}
                type="button"
                aria-pressed="false"
                data-answer={choice === p.answer ? 'yes' : undefined}
              >
                {choice}
              </button>
            ))}
          </fieldset>
          <div role="status" id="feedback" />
        </div>
      </section>
      <div className="reading">
        <details id="solution">
          <summary>Show the worked answer</summary>
          <p>
            <strong>{p.answer}.</strong> {p.explanation}
          </p>
          <h2>Change one thing</h2>
          <p>{p.extension}</p>
          <a href={playPath(p.slug)}>Try the experiment · {lesson.steps[0].title}</a>
        </details>
        <div className="sharing">
          <button type="button" hidden id="copy">
            Copy question link
          </button>
          <span role="status" id="copied" />
        </div>
        <h2>Try another question</h2>
        <a className="related" href={guidePath(next.slug)}>
          <Art id={next.lesson} />
          {next.question}
        </a>
        <p>
          <a href={directory}>All practice questions</a>
        </p>
      </div>
    </>
  )
}

export function renderPage(p?: Puzzle) {
  const path = p ? guidePath(p.slug) : directory
  const title = p ? `${p.topic} practice | CS Learn Hub` : `${intro} | CS Learn Hub`
  const description = p?.description ?? summary
  const html = renderToStaticMarkup(
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="referrer" content="no-referrer" />
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="icon" href="/mark.svg" />
        <link rel="stylesheet" href="/practice.css" />
      </head>
      <body>
        <header>
          <nav aria-label="Main">
            <a className="brand" href="/">
              <img src="/mark.svg" width="36" height="36" alt="" />
              CS Learn Hub
            </a>
            <a href={p ? directory : '/#/explore'}>{p ? 'All questions' : 'CS50x lessons'}</a>
          </nav>
        </header>
        <main>{p ? <Question p={p} /> : <Directory />}</main>
        <footer>
          <a href={`/${courses[lessonCourse(p?.lesson)].prefix}/about`}>About &amp; credits</a>
          {p ? (
            <a href="/practice/#privacy">How visits are counted</a>
          ) : (
            <section id="privacy">
              <h2>How visits are counted</h2>
              <p>
                Vercel hosts this site and may log requests. On practice pages and when you open a lesson
                from one, Vercel Web Analytics counts page views. It can use the referring site, device
                and region and a temporary visitor ID that lasts up to 24 hours. We skip these counts
                when your browser requests Do Not Track or Global Privacy Control.
              </p>
              <p>
                Answers, projects and progress stay in your browser. Copying a question link includes
                only its public address. <a href="/#/data">Manage saved work</a> or read{' '}
                <a href="https://vercel.com/docs/analytics/privacy-policy">
                  Vercel’s analytics privacy notes
                </a>
                .
              </p>
            </section>
          )}
        </footer>
        <script src="/practice.js" defer />
        <script src="/visits.js" data-page={path} />
      </body>
    </html>,
  )
  return `<!doctype html>${html.replace('</head>', () => `${metadata(path, title, description)}</head>`)}`
}
