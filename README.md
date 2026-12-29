# CS Learn Hub

Learn computer science by making predictions, running experiments and fixing mistakes. Try 64 interactive lessons in your browser. No signup required.

[Open CS Learn Hub](https://cslearnhub.vercel.app/) · [Try a practice question](https://cslearnhub.vercel.app/practice/) · [Find a first contribution](https://github.com/lyshuen/cs-learn-hub/contribute) · [Build your own site](docs/DISCOVERY.md)

**Does Python print 8?** Predict the last number in `for i in range(2, 8, 2): print(i)`. [Check your prediction](https://cslearnhub.vercel.app/practice/python-range/) and try changing the direction of the loop.

Choose **CS50x** to turn four switches into a message for a boat and eventually design a two-button machine. Choose **CS50P** to put a ferry name on a sign, trace Python programs and write a project of your own. Every lesson, hint, retry and project is free. There are no accounts, streaks or rankings.

The [coverage register](COVERAGE.md) lists **43 CS50x lessons** across the 13 areas of the [roadmap](CS-Learn-Hub-Roadmap.md) and **21 CS50P lessons** across ten weeks and a final project. We design our own exercises around the CS50 syllabuses. This independent project has no Harvard affiliation and awards no course credit. The [course review](docs/REVIEW.md) describes scope and simplifications. [Verification notes](PROGRESS.md) describe the public release. No beginner study has been conducted.

## Licensing

The software is open source under [MIT](LICENSE). The [lessons and teaching artwork](CONTENT-LICENSE.md) use [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). We adapted topics from CS50x and CS50P by David J. Malan and the CS50 team at Harvard University. See [credits and third-party terms](docs/SOURCES.md).

## Start locally

Use Node.js 22.13 or newer and npm. From the repository root run

```sh
npm ci
npm run dev
```

Open the local address that Vite prints, normally [127.0.0.1:5173](http://127.0.0.1:5173/). The app runs in the browser. No API keys, remote services or compilers are needed to learn. Keep the same browser profile, host and port to return to local work. For a separate production preview, run `npm run build` and then `npm run preview`.

## Run a beginner playtest

After `npm ci`, run `npm run playtest`. This checks and builds the app, then serves it on [127.0.0.1:4173](http://127.0.0.1:4173/) on this computer. Keep the terminal open. Stop it with Control-C before running the verification suites in the same folder. Use a fresh browser profile for each new participant and the same profile for a return visit. The [facilitator guide](docs/PLAYTEST.md) includes a short setup check, a neutral invitation and a blank observation form. Keep the examples below out of sight until the learner has made their own choices.

The [printable kit](docs/PLAYTEST-SHEET.pdf) separates private observation notes from three cut-apart puzzles. It contains no answer key or recorded results.

## Try it

The first visit opens CS50x. Light 8 and 4, send the signal and use the boat's reply to find the missing switch. Or select CS50P in the header and try changing the ferry name. In the first Python lesson, compare printing a variable with printing its name in quotes. Solve an exercise and choose **Edit in Python workshop** to try a variation.

| To do this | Open |
| --- | --- |
| Resume a lesson or see why one is suggested | [Home](http://127.0.0.1:5173/#/home) |
| Start Python or see the weekly outline | [CS50P](http://127.0.0.1:5173/#/cs50p) |
| Find a Python topic or return to a past attempt | [Explore CS50P](http://127.0.0.1:5173/#/cs50p/explore) · [Review CS50P](http://127.0.0.1:5173/#/cs50p/review) |
| Write, test and download Python files | [Python workshop](http://127.0.0.1:5173/#/cs50p/workshop) · [Final project](http://127.0.0.1:5173/#/cs50p/workshop/project) |
| Search by idea, choose a subject or try a surprise question | [Explore](http://127.0.0.1:5173/#/explore) |
| Compare a mistake with its correction, change a copy of earlier work or try a new problem | [Review](http://127.0.0.1:5173/#/review) |
| Draw a 5 × 5 picture that fits in five characters | [Pixel postcard](http://127.0.0.1:5173/#/lab) |
| Name a ferry and compare the bytes behind two identical-looking signs | [Inside a letter](http://127.0.0.1:5173/#/letters) |
| Test a C expression at every square and inspect the steps | [Draw with code](http://127.0.0.1:5173/#/patterns) |
| Create, test, remix and download a playable project | [Pocket studio](http://127.0.0.1:5173/#/studio) |
| Understand what is saved, download a copy, restore or clear it | [My data](http://127.0.0.1:5173/#/data) |
| See the limits of simulations and the original sources | [About and credits](http://127.0.0.1:5173/#/about) |

The links use the default local address. Use the same path after your own local address if it differs. The course switcher preserves each course’s lessons, recommendations and review history. Anyone with the same browser profile can see the guest record. Use invented data. A single backup includes attempts, drafts, notes and projects for both courses. A warning explains if a change stays only in the current tab. Restore and clear affect both courses after confirmation.

The Python workshop loads its own copy of CPython 3.12 on the first run (about 25 MiB before compression). It runs locally, with a fresh memory-only folder, a four-second limit and a subset of the standard library. Supply one line per `input()` call. **Run tests** calls ordinary zero-argument `test_` functions that check results with `assert`. A **Show line** button jumps to the failing statement when a traceback points to either file. You can download the two files separately. For third-party packages and official project submissions, use an external Python environment and follow the [official requirements](https://cs50.harvard.edu/python/project/).

Once the opening page has loaded, the first six lessons, the pixel postcard, backup download and clearing work are available even if the rest of the course cannot load. A returning learner can resume an available foundation lesson or review while waiting. Keep the tab open while working offline. Download a copy before reloading if saving is unavailable. Restoring a backup and reviewing evidence need the full course.

## Verify changes

Install Chromium with `npx playwright install chromium` or use an installed Google Chrome. Run `npm run check` for lint, behaviour tests, type checks, catalogue and credit validation, a production build and desktop and phone browser tests. Missing compilers or reference interpreters can cause reported skips in this smaller run.

For the complete check, set up a C17 compiler, Python 3 and the [Flask fixture](docs/TESTING.md). Install the additional browsers with `npx playwright install webkit firefox`. Then run `npm run verify`. It checks for the reference tools, runs the smaller suite, walks every lesson and review, tests enlarged text, scans accessibility and repeats browser journeys in WebKit and Firefox. Use the [testing guide](docs/TESTING.md) for platform-specific setup and individual commands. The checks use temporary browser contexts.

## Contribute

Browse [open starter tasks](https://github.com/lyshuen/cs-learn-hub/contribute) and read the [contributing guide](CONTRIBUTING.md). You can improve a single hint, test a lesson with a keyboard or build a new course. If a question confused you, tell us [which answer you expected and why](https://github.com/lyshuen/cs-learn-hub/issues/new). Use a public lesson link and invented examples. Keep learner backups private.

Run `npm run course:new -- circuits "Circuit Lab"` to create a working draft in `src/courses/circuits/`. The [course folder guide](docs/COURSES.md) covers customization and publishing. The starter uses [Lamp Lab](examples/courses/signals-demo). Add `--plugin` for [Boundary Lab](examples/courses/boundaries) with a custom editor, instant checks, Python grading and an independent workshop. Both start as drafts. Run `npm run courses:proof` to try the registration and withdrawal workflow in a disposable copy.

Follow the [worked example and author guide](docs/AUTHORING.md). Open the [two-lamp challenge in preview](http://127.0.0.1:5173/#/author/bits/battery) to inspect a task without changing the guest record. Use `npm run coverage` to regenerate the register after a curriculum change. Commit the register with the activity, checks and evidence.

The [design notes](docs/DESIGN.md) explain the first interaction. The [voluntary playtest](docs/PLAYTEST.md) separates enjoyment, transfer and later recall. [Sources and rights](docs/SOURCES.md) distinguish application code, original teaching material and third-party terms. A [historical comparison with MIT 6.0001](docs/NEXT-COURSE.md) records earlier planning.
