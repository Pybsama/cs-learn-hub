# Voluntary beginner playtest

## Evidence to date

No beginner has taken part. Automated tasks cover controls and worked answers. They cannot tell us whether a person will choose to play again, can explain the mechanism or remembers it next week. Do not report automated visits as learner observations.

## Before the participant arrives

1. With Node.js 22.13 or newer, run `npm ci` in the project folder for the initial install. [Launch the playtest](../README.md#run-a-beginner-playtest) with `npm run playtest`. Wait for [the local preview](http://127.0.0.1:4173/) and leave it running. This address works on the computer serving the app. The preview uses its own fixed port so it can find the same work on another day. If the port is occupied, check for an existing preview before starting another.
2. In a disposable practice profile, open the preview. Check that the lighthouse appears, change a switch and refresh. The switch should stay on. Check that Explore opens and that Learn takes you back. For planned return visits, close and reopen the practice profile and check the switch again. A “Memory only” notice means this browser cannot be relied on for a return visit. Close that profile after the check.
3. Prepare a separate, empty profile for each participant. Open the root link and check that all four switches are off. Use the same device, address and profile for any agreed follow-up. Avoid private browsing for return visits. Keep these notes and the README off the participant's screen. Do not clear someone else's work to get a fresh start.

Allow about five to ten minutes for a first visit. Keep time for planning only. The participant can leave earlier or explore longer.

For a paper session, print the [observation sheet and optional puzzles](PLAYTEST-SHEET.pdf) on two separate sheets. Keep page one private. Cut page two along the dashed lines before the visit. Offer a single card only after the learner has decided whether to continue. If they prefer to listen, read the matching prompt aloud. The table below contains the observer’s notes and answers.

## A neutral invitation

> We're trying out a way to learn computer science. Would it be okay if I watched and took a few anonymous notes about how the page works for you? You can skip anything or stop at any time. If you like, tell me what you're thinking as you go. You decide what to do and when you're done.

If they agree, hand over the controls. If they ask for help, first ask what they expected to happen. Record any help you give. Avoid naming a switch, suggesting a particular ending or explaining the next question in advance.

## How to run one

Ask for consent to observe and record short anonymous notes. Keep the participant in control. Do not request a name, screen recording or account. Use a new browser profile and avoid erasing another person's work. Explain they can stop or skip any question. Tell them the design is being tested. Do not promise rewards.

1. Start at the lighthouse without a background lesson. Invite the participant to think aloud. Notice whether the goal, the reset control and the difference between a total and a pattern are clear.
2. Leave room for a prediction. If they make a mistake, see whether feedback points to a useful next action. Record the last unaided decision, any hesitation and the help actually used.
3. At the ending, stay silent. Let the learner stop, start a fresh challenge, try the postcard or choose the next lesson. Only an unprompted start here counts as a voluntary continuation. A learner stopping with a clear takeaway is a valid outcome.
4. After the learner has made their own choice, ask if they want to explain the idea or try a short puzzle away from the app. Choose one of the prompts below for a lesson they finished. Keep the observer notes hidden. Allow spoken, drawn or typed answers. Record the first response before offering help or giving a second chance.
5. If they voluntarily return, try fresh tasks around days 1, 7 and 30. Record missed windows separately. Ask which moment they would keep or change. Let them choose whether to keep local progress.

At the end, offer **My data**. The participant can keep, back up or clear the guest record. A backup includes their answers and notes. Avoid collecting it. Before a restore, check the filename and contents in the confirmation. Cancel if they are unexpected. Clearing the browser leaves previously downloaded files in place. Close the participant's profile before the next session. Stop the preview with Control-C when the session is finished.

## A first visit to CS50P

Use the same invitation, consent and empty profile. For a Python-first visit, open [CS50P](http://127.0.0.1:4173/#/cs50p) instead of the lighthouse. This path assumes no CS50x experience. The printable cards cover CS50x. Use the Python prompts below only after the participant has made their own choice at an ending.

1. Give the participant control at the ferry. Notice what they try first and whether they can explain what changes on the sign. Leave the choice to open a lesson to them.
2. If they try the first lesson, listen for how they explain the difference between the written name `boat` and the value it refers to. Watch for the point where they decide to convert a string to a number.
3. If they open an editable copy, ask what they expect to happen before pressing Run. Observe whether the distinction between the copy and their saved answer is clear. Avoid suggesting a particular edit. The first run needs a connection to load Python.
4. At a return visit, see whether they can find their own work after switching courses. Record any help needed to locate a saved lesson, program or review. Clearing work affects both courses.

## A fresh situation

Use each prompt at most once per participant. Skip any puzzle the person recognises. Supply the rules of the new setting so the challenge is using the idea. A demonstration of the method counts as help.

| Topic | Ask the learner | Notes for the observer |
| --- | --- | --- |
| Python names | A theatre kiosk stores `row = "04"` and `seats = "8"`. What will `print(row, seats + "2")` show? How would you add two seats while keeping the row code intact? | It prints `04 82`. One repair is `print(row, int(seats) + 2)`, which prints `04 10`. Listen for why only one value needs conversion. |
| Python functions | A helper called `twice` prints its argument times two and has no return statement. A caller runs `cost = twice(7)` and then `print(cost)`. What appears? How could the caller use the result in another calculation? | The helper prints 14. The caller prints None. Returning the number from the helper makes it available for addition or multiplication. |
| Binary | What changed from seven to eight at the lighthouse? A new sensor sends `010101` with the ones place on the right. What number is that? Show how you decided. | Listen for carrying or the limit of the smaller places. The sensor gives 16 + 4 + 1 = 21. Counting lit lamps gives 3. |
| Messages | A drummer reads `00` as rest, `01` as clap, `10` as step and `11` as tap. Perform or describe `00011000`. What changes if a different drummer swaps the codes for rest and step? | The first rhythm is rest, clap, step, rest. With the revised table it is step, clap, rest, step. Check how they group the leading zeros. |
| Pictures | A sign lights on zero. Read `011100` from the left, three squares across. Show the picture. What if the sign were only two squares across? | With width three, the lit columns are 1 in the first row and 2 and 3 in the second. With width two, the rows light column 1, neither, then both. Look for a decision about row boundaries. |

An accurate explanation and a correct result are separate observations. Capture the learner's strategy, especially if it differs from the example. For a mistake, ask which part of the feedback helped them decide what to try next. If they want to continue, use an unseen variation to check the idea. Never count a corrected copy of the same answer as fresh transfer.

## Blank observation form

- Date, device class and prior familiarity
- First action, confusion, observed decision and exact feedback seen
- Reached transfer, attempted it, first result, hints and correction
- Stopped or chose another activity, without prompting
- Explanation in their own words and new task result
- Delayed check window, return and unaided result
- Separate interpretation, proposed change and next check

Keep raw notes private. Summarise only consented observations, with sample sizes and the number of non-returners. One session is a prompt to investigate. Do not generalise from one person.

## Reporting a small group

Count participants separately from sessions. For each topic give counts with denominators. Report an empty denominator as “no opportunity”.

- Count unprompted new starts out of observed, completed sessions with a free choice. Record interruptions and facilitator-led transitions separately. A link click in the local report is a proxy. Check whether the learner actually began the next activity.
- Report how many people reached an unfamiliar task, how many attempted it and how many solved it unaided on the first attempt. Keep the off-screen puzzles separate from in-app challenges. Include people who requested help in the attempted count when they made a submission.
- For recovery, count those with a mistake or help, those who tried a different task after it and those who succeeded without help on that task. For each delayed check, distinguish eligible, returned, tried an unseen task, unaided success, no fresh task available and missed. Never treat a non-return as an incorrect answer.
- If people continue but struggle to apply the idea, examine the worked example and the difference between practice and transfer. If transfer is strong and continuation is rare, ask about pacing and the next invitation. Investigate both when both measures are weak. Record one proposed revision and the observation that would count against it.
