import { Icon } from '../art/Icon'
import { courses } from '../curriculum/fullCourses'
import { useCourse } from './Course'

export default function About() {
  const { course } = useCourse()
  const { name, edition, source, prefix, home, first, intro, credits } = courses[course]
  const cs50 = course === 'cs50x' || course === 'cs50p'
  return (
    <article className="page review-page about">
      <h1>About CS Learn Hub</h1>
      <p className="lead">
        A free, independent place to try out computer science. Start anywhere, change your mind and stop
        whenever you like.
      </p>
      <section className="review-card data-body">
        <div className="review-top">
          <Icon id={first} />
          <h2>Try a small experiment</h2>
        </div>
        <p>
          {intro && `${intro} `}Try predicting what will change before you press a button. A hint can
          point you in a new direction. After a worked solution, try a different problem in Review.
        </p>
        <details className="lesson-notes">
          <summary>How the experiments work</summary>
          {course === 'cs50p' && (
            <p>
              In CS50P you can build a program from parts or predict what it prints. Most exercises use
              results recorded in Python. Some model loops, input or collections with interactive
              controls. In the optional workshop you can write your own program and run it in this
              browser with CPython 3.12. It uses a temporary folder and a limited standard library. Edits
              are saved separately from exercise results.
            </p>
          )}
          {course === 'cs50x' && (
            <>
              <p>
                These are small models with limits. Step through selected C programs, edit expressions,
                change a Python loop or try a SQL query with menus or text. A real compiler or database
                accepts many more programs.
              </p>
              <p>
                The page editor shows a limited set of real HTML and CSS. JavaScript events and Flask
                replies follow rules in this browser. Requests in the lessons stay here. The AI examples
                use small local datasets and written reports. No chat or model service is involved.
              </p>
            </>
          )}
          <p>
            The project checks examples and changes you make. You decide whether your explanation and
            design meet your goal. A completed lesson records practice. It cannot tell you everything you
            understand.
          </p>
        </details>
        <p>
          Work stays in this browser profile. Other people using it can read your entries. Use invented
          examples and keep personal information out of projects.{' '}
          <a href={`${prefix}/data`}>See, save or clear your data</a>.{' '}
          <a href="/practice/#privacy">How visits are counted</a>.
        </p>
      </section>
      <section className="review-card data-body">
        <h2>Course and credits</h2>
        {cs50 ? (
          <>
            <p>
              This path follows the <a href={`${source}syllabus/`}>{edition} syllabus</a> by David J.
              Malan and the CS50 team at Harvard University. Explore links to the official material for
              each subject. The Hub has its own explanations, experiments, examples and pixel art.
            </p>
            <p>
              This independent project has no Harvard affiliation or endorsement. It offers no course
              credit or certificate. If you take CS50, do your own assignments and read its{' '}
              <a href={`${source}honesty/`}>academic honesty policy</a>.
            </p>
            <p>
              The <a href={`${source}license/`}>{name} licence</a> links to{' '}
              <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a> for course
              material. We adapted the topics into interactive exercises with new scenarios, explanations
              and illustrations. These lessons and their artwork use the same licence. The software is
              available under the MIT licence.
            </p>
          </>
        ) : (
          <p>{source ? <a href={source}>{edition}</a> : edition}</p>
        )}
        {credits && <p>{credits}</p>}
        <p>
          The interface uses DM Sans, JetBrains Mono and Lucide icons.{' '}
          <a href="/third-party.txt">Third-party notices</a> include their credits and software licences.
        </p>
      </section>
      <div className="actions">
        <a href={`${prefix}/explore`} className="primary">
          Find a question
        </a>
        <a href={home} className="secondary">
          Return to learning
        </a>
      </div>
    </article>
  )
}
