# CS Learn Hub | Product and implementation roadmap

**Project** · [CS Learn Hub](https://cslearnhub.vercel.app/)

**Mission** · Make world-class computer science education free, enjoyable and easy to return to throughout life.

**First curriculum** · Harvard CS50x, using the 2026 edition as the reference

## 1. How to use this roadmap

The [coverage register](COVERAGE.md) lists the current lessons. The milestones below describe the original plan. The checklists are historical goals. See the [contributor guide](CONTRIBUTING.md) for the current workflow.

## 2. What we are building

CS Learn Hub is a free learning platform for curious people, including beginners who have never written code. A student with five minutes between classes should be able to discover something, practise it and leave knowing where to continue. Becoming a professional software engineer is one possible outcome. Curiosity is enough reason to start.

Borrow short sessions and a clear path from Duolingo, replayable practice and mistake analysis from Lichess, and hands-on exploration from interactive science exhibits. Develop our own identity, interactions, artwork and teaching voice.

### Product commitments

- Keep all learning, practice, explanations, hints and retries free. No paid shortcuts, energy limits or penalties for taking a break.
- Teach the reasoning behind a concept. Include real programming where it helps learners understand what computers do.
- Make a first meaningful action possible without registration or a long introduction.
- Offer a suggested path, free exploration and a clear stopping point. Let learners choose their pace and return without guilt.
- Make every core activity work without XP, streaks, rankings or an AI subscription. Keep any existing optional rewards separate from learning progress.
- Prioritise depth over catalogue size. A topic with a title, a paragraph and a few recall questions is unfinished.

## 3. How a session should feel

Aim for **5–10 minutes** for a typical session. Allow a shorter visit and longer voluntary exploration. Keep one main idea in focus and save progress at meaningful steps.

| Moment | What the learner does | What the product provides |
| --- | --- | --- |
| Curiosity | Makes a prediction or tries to reach a visible goal | A situation that makes sense before any technical vocabulary |
| Experiment | Changes something and observes the result | Immediate, reversible feedback that shows cause and effect |
| Discovery | Spots a pattern, surprise or limit | A comparison or prompt that directs attention to what changed |
| Explanation | Connects the observation to a CS concept | A short explanation in plain language, a precise term and a worked example |
| Practice | Solves variations with decreasing support | Feedback tied to the learner's actual decision and a chance to retry |
| Transfer | Uses the idea in an unfamiliar situation | A fresh task that changes the context or constraints |
| Choice | Stops, remixes, reviews or follows a new question | A specific summary of what they can now do and a useful next step |

Use this as a design guide. Vary the order when direct teaching would help. Never leave a confused learner guessing until they stumble onto an answer.

### What makes another round worth playing?

- **Give the learner control.** Let them inspect a system, compare two strategies, undo a move or test an idea they invented.
- **Make failure informative.** Preserve their attempt. Point to the first meaningful difference between their prediction and the result. Offer a small hint, then a guided step, then a worked solution.
- **Change the thinking required.** Vary constraints, representations and edge cases. Swapping numbers alone rarely creates a fresh challenge.
- **Let knowledge unlock a capability.** Give learners something they can now build, explain, optimise or repair. Make room for multiple valid solutions.
- **End on a genuine question.** Show how the next topic answers something the learner has just encountered. Always offer a satisfying exit.

A multiple-choice item can check a prediction. A sequence of multiple-choice items cannot carry an entire topic.

## 4. CS50x curriculum map

Use the official syllabus to organise coverage. Split each area into concepts and prerequisites according to what learners need to understand. One university week may require many short sessions. The outcomes below are CS Learn Hub design goals, not official Harvard assessments.

| CS50x area | A learner should eventually be able to… | Useful interactions |
| --- | --- | --- |
| Week 0 · Scratch | Explain how information is represented and express a process with events, conditions and repetition | Manipulate representations, assemble and trace blocks |
| Week 1 · C | Read a small program, predict its behaviour and diagnose a basic error | Trace execution, edit expressions, repair control flow |
| Week 2 · Arrays | Reason about indexed data, strings, boundaries and how functions use inputs | Inspect sequences, predict changes, locate indexing errors |
| Week 3 · Algorithms | Compare search and sorting strategies and reason about how work grows with input size | Run competing strategies, count operations, construct difficult inputs |
| Week 4 · Memory | Distinguish values from addresses and reason about allocation, lifetime and file data | Step through memory diagrams and inspect changes to bytes |
| Week 5 · Data Structures | Choose a structure by considering the operations and trade-offs involved | Build and modify lists, trees, queues and hash tables |
| Week 6 · Python | Express familiar ideas in a higher-level language and recognise what the language handles | Translate logic, inspect collections, debug short programs |
| Week 7 · SQL | Model relationships and explain how a query produces its result | Explore tables, join records, predict and check query results |
| Artificial Intelligence · Separate unit | Explain how a system makes decisions or learns from examples and recognise unreliable generated output | Explore decision trees, compare predictions, investigate model mistakes |
| Week 8 · HTML, CSS, JavaScript | Explain how structure, presentation and behaviour work together in a browser | Modify a live page, inspect events and predict changes |
| Week 9 · Flask | Follow a request through a server, application logic and storage to a response | Trace requests, inspect state and repair broken flows |
| Week 10 · The End | Connect ideas across the course and articulate how a system works | Revisit earlier work and explain design choices |
| Independent project | Combine several concepts in an original creation and test it against a goal | Choose a brief, build, test, revise and explain |

Maintain a coverage register with one entry per concept. Track the source edition and URL, prerequisites, observable outcome, likely misconception, interactive activity, independent task, review task, source rights, tests and status. Distinguish **planned**, **playable**, **verified** and **learner-tested**. Keep incomplete topics clearly marked.

## 5. Delivery roadmap

Work in order unless the repository already satisfies a milestone. Check each item only after recording evidence.

### M0 · Establish the baseline

- [ ] Run the existing product if present. Try the learner journey on a phone-sized screen and desktop. Record where teaching, practice or navigation breaks down.
- [ ] Map existing content to the curriculum and identify missing explanations, shallow repetition and broken activities.
- [ ] Establish reproducible setup, test and build commands. Create the coverage register and a progress record.

**Exit condition** — A new session can reproduce the baseline and identify the most important learning gap.

### M1 · Prove learners want another round

- [ ] Build a small sequence of three connected sessions around a coherent CS50x concept group. Choose it based on prerequisite order and existing gaps.
- [ ] Include at least two distinct ways to interact, an explicit explanation, guided practice, an independent challenge and an optional creative extension.
- [ ] Complete the journey from first visit through a mistake, recovery, success, voluntary continuation, exit and resume. Keep rewards hidden during evaluation.
- [ ] Test with a beginner when available. Observe where they hesitate, what they can explain and whether they voluntarily continue. Record untested assumptions honestly.

**Exit condition** — The sequence works end to end, a wrong answer leads to useful teaching, and an unfamiliar task checks understanding. Separate technical verification from evidence of learner enjoyment. If learner feedback is pending, keep improving the product without claiming validation.

### M2 · Make good lessons repeatable

- [ ] Extract reusable interactions from the working sessions. Start with those that have proven useful, such as tracing, direct manipulation, debugging and construction.
- [ ] Separate curriculum content, activity behaviour, answer checking and progress storage. Give each concept and activity a stable ID and version.
- [ ] Support multiple valid answers, partial progress, deterministic replay, hint levels and explanations tied to common mistakes.
- [ ] Build an author preview and automated checks for missing fields, broken prerequisites, invalid variants and unreachable tasks.

**Exit condition** — Another contributor can add a complete session using existing components, preview it and test its learning logic without changing navigation or progress storage.

### M3 · Build a reason to return

- [ ] Create a simple home screen with one clear continuation, optional review and free exploration. Show the reason for each recommendation.
- [ ] Save unfinished work and mistakes. Offer a new variation after a guided solution and revisit the underlying concept later.
- [ ] Track independent success separately from assisted completion. Show evidence in plain language and avoid precise mastery percentages when evidence is sparse.
- [ ] Make guest progress survive refreshes and content updates. If accounts exist, verify isolation between users and preserve guest work during sign-in.

**Exit condition** — A returning learner can resume, understand a previous mistake and demonstrate improvement on a different task. Taking time away never removes progress.

### M4 · Expand across CS50x

- [ ] Deliver in connected groups. Start with foundations and C, continue through algorithms, memory and data structures, then cover Python, SQL, AI, web development and synthesis.
- [ ] For every core concept, provide teaching, guided practice, independent application and later review. Add enough varied practice to address distinct misconceptions.
- [ ] Include cumulative challenges that reuse earlier concepts. Preserve access to optional deeper explanations and the official source for each area.
- [ ] Complete an original, flexible project experience that lets learners combine concepts and explain their choices.

**Exit condition** — The coverage register accounts for every area in Section 4. Each published outcome has a working activity and verification evidence. Disclose any remaining gaps.

### M5 · Prepare for public use and future courses

- [ ] Test the full path on mobile and desktop, including keyboard navigation, reduced motion, slow connections, interrupted sessions and storage failures.
- [ ] Review factual accuracy, source permissions, credits, privacy and accessibility. Ensure learners can understand and control saved data.
- [ ] Document how contributors propose, author, test and review lessons. Include one completed example from the implemented product.
- [ ] Evaluate a second curriculum such as MIT OpenCourseWare only after the CS50x approach is reliable. Check reuse terms per resource and map overlapping concepts before adding content.

**Exit condition** — The product can be maintained and expanded without lowering teaching quality. Treat public deployment as a separate action requiring project authorisation.

## 6. Technical decisions to keep simple

Prefer a mobile-first web experience with fast local interactions. Use existing infrastructure where suitable. The initial learning loop should work without a live AI model or a paid backend.

- **Content** — Store versioned lesson definitions with objectives, prerequisites, source references, activity settings, explanations, hint sequences and checks. Keep them easy to review in version control.
- **Practice** — Generate reproducible variations from tested rules. Verify valid, invalid and boundary cases. Where several approaches work, evaluate the outcome and constraints.
- **Progress** — Record the concept, activity version, attempt outcome, help used and review history. Store only the data needed. Keep completion, independent performance and delayed recall distinct.
- **Code execution** — Use bounded simulations where appropriate and label simplified behaviour. Run learner code only in an isolated environment with resource limits and no access to application secrets.
- **Accessibility** — Provide keyboard and touch alternatives to dragging, text equivalents for visual state and feedback that works without sound or colour.

Defer global leagues, social feeds, elaborate avatars, a general AI tutor and additional courses until the learning experience is strong. Preserve existing features that work without letting them dictate lesson design.

## 7. How to tell whether it works

Use two measures together. **Voluntary continuation** tells us whether a learner wants another round. **Independent transfer** tells us whether that round taught something useful.

| Question | What to measure | How to interpret it |
| --- | --- | --- |
| Do learners want to continue? | Share of completed sessions followed by a voluntary start of another activity at a clear stopping point | Exclude autoplay, required transitions and reward prompts |
| Can they apply the idea? | First unaided success on an unfamiliar task among learners who attempt it | Also report how many reach and attempt the task |
| Does the idea stick? | Unaided success on a fresh variation after roughly 1, 7 and 30 days | Report returning sample sizes and missed reviews separately |
| Does feedback teach? | Independent success on a fresh task after a mistake or hint | Repeating a revealed answer does not count |
| Where is the friction? | Observed confusion, repeated errors, abandonment and learner comments | Inspect the activity before assuming a motivation problem |

Start with small, voluntary playtests. Invite beginners to think aloud, let them stop freely, then ask them to explain what changed and solve a fresh problem. Record actual observations separately from hypotheses. Use local or consented measurements. Avoid optimising for time spent, taps or daily attendance alone.

If people continue but cannot transfer the idea, improve teaching and practice. If they learn but rarely choose another round, investigate pacing, repetition and the next question. If both are weak, redesign the interaction before producing more content.

## 8. Curriculum sources and attribution

- [CS50x syllabus](https://cs50.harvard.edu/x/2026/syllabus/) and [course materials](https://cs50.harvard.edu/x/2026/)
- [CS50x artificial intelligence unit](https://cs50.harvard.edu/x/2026/weeks/ai/)
- [CS50x licence](https://cs50.harvard.edu/x/2026/license/) and [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)
- [CS50x academic honesty policy](https://cs50.harvard.edu/x/2026/honesty/)

Write original explanations, puzzles, datasets, interactions and projects by default. Link to official resources for deeper study. Do not publish solutions to graded CS50 assignments or present Hub activities as Harvard coursework, credentials or endorsement.

For adaptations of covered course material, credit the source and creators, link the licence, describe changes, keep use noncommercial and distribute adapted material under the same licence. Check third-party assets individually. Keep the rights record for educational content separate from the application code licence. If reuse rights are unclear, link to the source and teach the concept with original material.
