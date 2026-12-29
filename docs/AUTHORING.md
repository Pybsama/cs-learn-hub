# Contributing a lesson

For a new course, follow [Add a course](COURSES.md) first. The [starter](../examples/courses/signals-demo/content.ts) shows a complete one-lesson course. For an existing course, edit the folder under [src/courses](../src/courses) and the source modules that its content file imports.

## Make the case for it

Read the [roadmap](../CS-Learn-Hub-Roadmap.md) and check [existing outcomes](../COVERAGE.md) first. Describe one ability a learner could demonstrate, when it would be useful, a likely misconception and a situation where it fails. State what they can already do, the smallest experiment that could surprise them, an unfamiliar application and a reason to come back. Prefer improving an existing lesson if its promise is the same.

Check the edition, official link, rights of each resource and [credits](SOURCES.md). Write original programs, puzzles, data and art. Leave out graded material and solutions. Keep unfinished courses in draft and add units to published courses when they are playable. Run `npm run coverage` to regenerate the register. Prerequisites suggest a path and never lock a learner out.

## Adding a Python exercise

CS50x IDs, including `py-loop`, `py-data` and `py-input`, remain valid. New CS50P lesson IDs start with `p-`. The [Python catalogue](../src/curriculum/cs50p/index.ts) combines the weekly units and project. Each unit carries a concept, question, search terms, lesson and reviews. Keep prerequisites earlier in the same course. Add an entry in [CS50P evidence](../src/courses/cs50p/evidence.ts) and verify the new lesson in Explore and Review.

Use [Week 0](../src/curriculum/cs50p/basics/functions.ts) as an example. A `build` exercise places numbered slots such as `{{0}}` in a Python program. Write distinct, labelled choices with an initially incorrect combination. A `predict` exercise asks what fixed code prints. Give each case a descriptive label, an optional call and exact output without the final newline. Prefer short examples that force a decision at a boundary, and check the explanation against each accepted combination.

Review each authored program and call before executing it. Run `npm run python:fixtures` with Python 3 to update [the recorded results](../src/curriculum/cs50p/results.json), then `npm run python:check`. Include the generated file with the lesson. Only trusted, fixed source belongs in this generator. Learner Python runs in browser workers for workshops and live exercises. Keep calls self-contained so every example can run with fresh state in the editor. Preview a task at [the ferry exercise](http://127.0.0.1:5173/#/author/p-variables/boat) or substitute the new lesson and task IDs.

## When direction is part of the idea

Choose an asymmetric row to check reading direction. A mirrored answer for the original heart looked correct. In [the sailboat](../src/curriculum/pixels.ts), `00111` and `11100` face different ways. The `row` field counts from zero and the learner sees row numbers from one. An optional `scan` of `reverse` starts on the right. Use `turn` for two consecutive rows starting from the left, with the second read from the right. Check the printed result, physical column numbers and screen-reader text. Include a fresh task version when the intended answer changes.

For ordered [search tasks](../src/engine/search.ts), add `occurrence: 'first'` when a single match is insufficient. Check an early match, a repeated value, an absent value and the first position. A mixed rack supports existence and absence probes. The first-match exercise needs ordering to justify excluding entire ranges.

## A complete example

Open `/#/author/bits/beacon` after [starting the app](../README.md). The [binary lesson](../src/curriculum/signals.ts) starts without terminology. Someone looking for 13 can turn on 8 and 4, see 12 and get feedback about the missing 1. Send the corrected signal. The explanation connects each position to a bit. Reset the preview to try a different mistake. Nothing entered in the preview changes the guest record.

| Activity ID | What changes | What to check independently |
| --- | --- | --- |
| `beacon` | Change four lights and watch their sum | 1100 leaves one missing, 1111 adds two extra, 1101 sends 13 |
| `next` | Add one to seven | 0111 becomes 1000. Ask why the three small lamps all went dark |
| `rain` | Read a wider instrument without a running total | 10110 means 16 + 4 + 2. Counting lamps gives 3 and ignoring the first place gives 6. The feedback distinguishes these |
| `battery` | Use exactly two lights to reach at least 9 | Eight must be lit. Each partner gives a different valid answer, 9, 10 or 12 |
| `sixteen` and `empty` | Carry beyond four bits, then interpret zero | 01111 becomes 10000. An unlit sensor can still report a reading |
| `cargo` | Add an identical load | Moving each lit place one step left turns 01100 into 11000 |
| `altitude` | Infer a covered place | Only 26 is above 20 out of the two possible readings, 18 and 26 |
| `ice` | Change exactly one switch | From 0010, either 0110 or 1010 is between 5 and 10. Reaching 5 would change three places |

In `/#/author/bits/battery` choose 8 alone. Test the signal, add 2 and try again. Reset and load the example, which uses a different valid pair. Expand the version line for the author notes. [The unit test](../tests/signals.test.ts) checks all 16 four-bit constructions. [The preview test](../e2e/author.spec.ts) checks the two solutions and guest isolation. [The learner walkthrough](../e2e/lesson.spec.ts) checks a mistake, correction, stopping and return. The optional [postcard](../src/app/Postcard.tsx) turns those same places into pictures.

## Check whether practice gave away the final task

Compare the learner's decisions in the guided and independent steps. The [transfer regression](../tests/transfer.test.ts) tries the earlier worked inputs against each challenge that uses the same interaction. A direct match calls for review. If the same answer is meaningful in a genuinely new task, document the reasoning and test what distinguishes them. A different answer alone cannot establish transfer. For instance, checking an array with an odd trailing item and an even row forces two different stopping decisions. The old example with only odd lengths missed that difference.

## Add a session with existing interactions

For review tasks, try a worked input from the lesson and from every other review. A learner can choose the order. The [transfer checks](../tests/transfer.test.ts) do this for link changes, departure schedules, file settings and annotated reports. Look beyond coincidentally matching final numbers. Check which decisions the learner needed to reach them.

For a report, list every independently sufficient set of records in `proof`. For instance, in [Two ways to verify](../src/curriculum/ai/claims.ts) D alone and A with C both establish the corrected sales. A with C and D adds no new justification. Preview the checked copy, hide D, then hide C. The validator rejects duplicate or redundant sets. A person must still check that the evidence supports the statement.

Choose an unseen problem that lets someone revisit the final challenge's idea from a different angle. In `afterFeedback` give its review `id` and a short `reason` a learner can use to decide whether to try it. Avoid revealing an answer or assuming what caused the mistake. For example, [the sail](../src/curriculum/pixels.ts) leads to a scanner that starts from the other side. In the [sail preview](http://127.0.0.1:5173/#/author/pixels/patch), expand the version line and follow the link to the window. Check the new problem works even if someone chose it first.

1. Choose stable lowercase IDs. Add the unit to the course’s content after the ideas it depends on. Include the area, prerequisite IDs, misconception, activity, transfer and review. A new area also needs a source. Include the Explore question and search terms in your unit. CS50x keeps its original [question list](../src/courses/cs50x/content.ts).
2. Write a typed [Lesson](../src/engine/types.ts) in your course folder or its existing lesson modules. Use [the task helper](../src/curriculum/task.ts) or a plain definition like the example. Start with an experiment, add guided practice, then one final independent challenge. Vary the constraint, representation or direction. Give four or more distinct reviews so one can follow feedback and others remain for later visits. Keep one question in focus. Write a takeaway, optional deeper explanation and a genuine question leading to the next idea.
3. For every activity, include three levels of help. First focus attention, then model one step, then show the whole solution with reasoning. Explain why a correct answer works. Check common wrong answers against the actual feedback. Keep all essential information in the activity. Use the official link for further study.
4. Start lesson and task versions at 1. Keep task IDs unique within the lesson. Increase the task version when changing the question, input meaning, rule or correct outcome. Increase the lesson version for a structural change. Leave versions alone for spelling. Test a saved draft from the earlier version and make sure its work is preserved. [The storage tests](../tests/storage.test.ts) show how to do this.
5. Export the unit in your course's `content.ts` and add its ID in `evidence.ts`. Follow the [evidence path conventions](COURSES.md#the-three-required-files). Run `npm run coverage`. Preview via `/#/author/lesson-id/task-id`. Try the first hint, reset and solve unaided. Check the worked explanation against a separately calculated result.
6. Write a public behaviour test under `tests/` covering the misconception, boundaries and alternative solutions. Add browser tests for new behaviours. Test wrong feedback, recovery, pause, reload and a fresh review through the actual controls. Check the answer and rendered state independently of the example generator. Use [the testing guide](TESTING.md) to install reference tools.
7. Review the learning design, sources, accuracy, privacy, rendering and accessibility. Check keyboard and touch, motion preferences and text scaling. Let a learner stop. Document observations separately using [the playtest protocol](PLAYTEST.md). Never count scripted sessions as people.

## Reproduce the example

Run these from the repository root. Each browser suite starts a production preview, so run them sequentially.

```sh
npm run coverage
npm run validate
npx tsx --test tests/signals.test.ts tests/author.test.ts tests/register.test.ts
npm run check
npm run journeys -- --grep 'bits'
npm run reflow -- --grep 'bits'
npm run accessibility -- --grep 'bits'
npm run compatibility -- --grep 'bits|author.spec|lesson.spec'
```

Replace the filter with the changed concept IDs and test files. For shared controls and saved data also run the [full checks](TESTING.md). The build catches stale generated records, missing source or test paths, duplicate activities and unreachable examples. File presence alone cannot establish a result. After the checks pass and the course review is complete, record the exact evidence, skips and limitations in [PROGRESS.md](../PROGRESS.md). Update the evidence entry with `status: 'verified'` and the actual test file stems. Regenerate and check the register again. A `learner-tested` entry requires a link in `observations` to a consented, anonymised summary of real sessions.

## A new interaction

Separate the definition, deterministic initial answer, outcome checker, draft validator, worked example and accessible controls. Treat entered code as data. Bound work, memory and input, explain the limits on screen and keep personal data out of test fixtures. Include a readable description of a saved mistake and its correction.

The [opening download](../src/curriculum/foundations.ts) supplies the six foundation lessons. Their [descriptions and the first onward destination](../src/curriculum/opening.ts) are shared with the full catalogue. Additional [pixel icons](../src/art/advancedIcons.ts) arrive with the later controls. The [complete catalogue](../src/curriculum/index.ts) supplies all lessons. Both use the same progress and storage functions. For course-specific tools, follow the [plugin guide](COURSES.md#add-an-optional-plugin). [Boundary Lab](../examples/courses/boundaries) shows how to supply checks, examples, workshop state and a custom editor inside the course folder. Keep activity references serialisable and test each supported variation.
