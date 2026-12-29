import type { Lesson } from '../../engine/types'
import { task } from '../task'

export const claims: Lesson = {
  id: 'claims',
  version: 1,
  minutes: 9,
  afterFeedback: {
    id: 'cause',
    reason:
      'Check a reported change and its proposed cause separately. What can the evidence establish?',
  },
  steps: [
    task({
      id: 'seats',
      role: 'explore',
      title: 'Would you print this?',
      prompt:
        'A fluent AI report can mix up details. Check its sentence against the ferry records. Choose Supported if they agree, Contradicted if they conflict, or Unverified if you cannot tell. Cite the record you need and repair any error.',
      activity: {
        kind: 'report',
        sheet: 'Ferry register',
        records: ['Iris has 12 seats.', 'Lark has 18 seats.', 'Both boats leave from Bay 2.'],
        sources: ['A seating plan', 'A departure timetable'],
        claims: [
          {
            line: ['Iris has ', '18', ' seats.'],
            status: 'Contradicted',
            proof: ['A'],
            fixes: ['12', 'twelve'],
            clue: 'Match the boat name before reading its seat count.',
          },
        ],
      },
      action: 'Check report',
      hint: 'The number 18 appears on the sheet. Which boat does it belong to?',
      guide:
        'Read the row for Iris. A different number for the same boat directly conflicts with the report. Cite that row and replace just the number.',
      worked: 'Mark Contradicted, cite A and enter 12.',
      insight: 'You caught a number attached to the wrong name',
      explain:
        'A plausible number can be real and still belong to another record. Checking the relationship between facts matters as much as checking the facts individually.',
    }),
    task({
      id: 'absence',
      role: 'guide',
      title: 'What is still unknown?',
      prompt:
        'The station keeps a timetable. Check each sentence separately. If the records leave one open, choose the source that could settle it.',
      activity: {
        kind: 'report',
        sheet: 'Station notice',
        records: ['The 8 am train uses Platform 3.', 'Tickets go on sale at 7 am.'],
        sources: ['The platform map', 'The train’s actual arrival log', 'The ticket price list'],
        claims: [
          {
            line: ['The 8 am train uses Platform ', '3', '.'],
            status: 'Supported',
            proof: ['A'],
            clue: 'Compare the platform number for this exact train.',
          },
          {
            line: ['The 8 am train arrived ', 'on time', '.'],
            status: 'Unverified',
            source: 1,
            clue: 'A schedule does not record what happened on the day.',
          },
        ],
      },
      action: 'Check both claims',
      hint: 'A platform assignment and an arrival record answer different questions.',
      guide:
        'The platform appears in A. Neither record tells you when the train arrived. What document would contain the actual time?',
      worked: 'Support claim 1 with A. Mark claim 2 Unverified and request the actual arrival log.',
      insight: 'You kept absence of evidence separate from conflict',
      explain:
        'A train can arrive on time or late at the assigned platform. The timetable alone cannot decide. A useful report preserves the confirmed detail while asking for stronger evidence on the rest.',
    }),
    task({
      id: 'sum',
      role: 'guide',
      title: 'Rebuild the total',
      prompt:
        'A concert had two ticket desks. Check the combined sales in the report. Cite only the records needed for the calculation. Use the shortest complete set you find.',
      activity: {
        kind: 'report',
        sheet: 'Final ticket sales',
        records: ['North desk sold 16 tickets.', 'South desk sold 9 tickets.', 'The hall has 30 seats.'],
        sources: ['A sales receipt', 'The stage plan'],
        claims: [
          {
            line: ['The desks sold ', '30', ' tickets in total.'],
            status: 'Contradicted',
            proof: ['AB'],
            fixes: ['25', 'twenty-five', 'twenty five'],
            clue: 'Add both desks. Capacity only gives the number of seats available.',
          },
        ],
      },
      action: 'Verify total',
      hint: 'Could seats remain empty?',
      guide:
        'A and B are separate sales counts. C describes the building. Recompute the total from A and B.',
      worked: 'Mark Contradicted, cite A and B, then enter 25.',
      insight: 'You checked a derived claim',
      explain:
        'Neither receipt states the total alone. Recomputing 16 + 9 gives 25. A full hall was possible, but the capacity record cannot establish that every seat sold.',
    }),
    task({
      id: 'gallery',
      role: 'challenge',
      title: 'Edit the gallery bulletin',
      prompt:
        'Review all three claims before publication. Give each supported or contradicted claim enough evidence, fix the inaccurate number and identify what you would need to check the remaining claim.',
      activity: {
        kind: 'report',
        sheet: 'Saturday gallery log',
        records: [
          'Morning visits numbered 14.',
          'Afternoon visits numbered 21.',
          'The sculpture room opened at noon.',
          'The two sessions were the only ones on Saturday.',
        ],
        sources: ['A floor plan', 'Dated visitor preference surveys', 'Sunday’s opening timetable'],
        claims: [
          {
            line: ['Most visitors preferred the ', 'sculpture', ' room.'],
            status: 'Unverified',
            source: 1,
            clue: 'Attendance and opening times do not record preferences.',
          },
          {
            line: ['The afternoon had ', '8', ' more visits than the morning.'],
            status: 'Contradicted',
            proof: ['AB'],
            fixes: ['7', 'seven'],
            clue: 'Compare afternoon visits with morning visits by subtraction.',
          },
          {
            line: ['The sculpture room opened at ', 'noon', '.'],
            status: 'Supported',
            proof: ['C'],
            clue: 'The opening time is recorded directly.',
          },
        ],
      },
      action: 'Edit bulletin',
      hint: 'Look for three kinds of evidence. A recorded time, a calculation and an opinion each need different support.',
      guide:
        'Check the timing against C. Use both visit counts to calculate a difference. Consider whether any record asked visitors what they liked.',
      worked:
        'Mark 1 Unverified and choose the preference surveys. Contradict 2 with A and B and enter 7. Support 3 with C.',
      insight: 'Your bulletin separates facts from open questions',
      explain:
        'The opening time and difference in visits can be checked here. A survey with suitable coverage could address preference. A busy afternoon alone cannot show what most visitors liked.',
    }),
  ],
  reviews: [
    task({
      id: 'versions',
      title: 'Which plan is current?',
      prompt:
        'Check the latest meeting room in this report. The log contains a proposal and a later confirmation. Cite just the decisive record.',
      activity: {
        kind: 'report',
        sheet: 'Meeting updates',
        records: [
          'Monday proposal for Friday’s meeting — Oak room.',
          'Thursday final confirmation for Friday’s meeting — Bay room.',
          'Bay room seats 20.',
        ],
        sources: ['A final booking notice', 'The building map'],
        claims: [
          {
            line: ['Friday’s confirmed room is ', 'Oak', '.'],
            status: 'Contradicted',
            proof: ['B'],
            fixes: ['Bay', 'Bay room'],
            clue: 'Look for the final confirmation, including its date.',
          },
        ],
      },
      action: 'Check room',
      hint: 'A true statement about a proposal can be wrong about the final plan.',
      guide: 'The later record explicitly confirms the booking. Which room does B name?',
      worked: 'Choose Contradicted, cite B and enter Bay.',
      insight: 'You checked which version the claim needs',
      explain:
        'A generated answer can repeat an older detail accurately and still misstate the current plan. Look at the date and the status of the record.',
    }),
    task({
      id: 'cause',
      title: 'A convincing explanation?',
      prompt:
        'A report describes a change and its cause. Check them separately. For an unresolved cause, choose the evidence that would help evaluate the explanation most directly.',
      activity: {
        kind: 'report',
        sheet: 'Library visits',
        records: [
          'The week before a poster campaign had 80 visits.',
          'The first poster week had 100 visits.',
          'The library also added evening hours during the poster week.',
        ],
        sources: [
          'A photograph of the poster',
          'A comparison varying only poster exposure',
          'A count of evening opening hours',
        ],
        claims: [
          {
            line: ['Visits increased by ', '20', '.'],
            status: 'Supported',
            proof: ['AB'],
            clue: 'Use the visit counts for both weeks.',
          },
          {
            line: ['The posters caused the ', 'entire increase', '.'],
            status: 'Unverified',
            source: 1,
            clue: 'Another change occurred in the same week. Isolate one cause in a comparison.',
          },
        ],
      },
      action: 'Investigate cause',
      hint: 'Which sentence can you settle with subtraction?',
      guide:
        '100 minus 80 gives the change. Longer opening hours could also affect visits. Look for a comparison holding hours constant.',
      worked:
        'Support claim 1 with A and B. Mark 2 Unverified and choose a comparison varying only poster exposure.',
      insight: 'A measured change leaves its cause open',
      explain:
        'A comparison designed to isolate poster exposure could test its effect. The two week totals alone cannot separate it from the changed hours. The posters might still have helped.',
    }),
    task({
      id: 'repeat',
      title: 'Count the right thing',
      prompt:
        'The report describes two different totals for Monday. Use the complete check-in list. Each visitor uses one unique badge. A person may return.',
      activity: {
        kind: 'report',
        sheet: 'All Monday check-ins',
        records: [
          'Morning badges in order — A, B, C.',
          'Afternoon badges in order — B, C, D.',
          'The scanner was installed in June.',
        ],
        sources: ['A visitor check-in log', 'The purchase date'],
        claims: [
          {
            line: ['There were ', '6', ' distinct visitors.'],
            status: 'Contradicted',
            proof: ['AB'],
            fixes: ['4', 'four'],
            clue: 'Count each badge just once across both sessions.',
          },
          {
            line: ['There were ', '6', ' check-ins.'],
            status: 'Supported',
            proof: ['AB'],
            clue: 'Count all entries including repeat visits.',
          },
        ],
      },
      action: 'Check counts',
      hint: 'Think back to COUNT and COUNT(DISTINCT …).',
      guide:
        'B and C appear twice. Group by badge for the people count. Keep every scan for the check-in count.',
      worked: 'Contradict 1 with A and B and enter 4. Support 2 with A and B.',
      insight: 'Your evidence matches the unit of each claim',
      explain:
        'The same records support six check-ins and four different people. A technically correct count of the wrong unit can make a report misleading.',
    }),
    task({
      id: 'receipts',
      version: 2,
      title: 'Two ways to verify',
      prompt:
        'Check the garden desk’s sales and the explanation for them. Keep only the evidence you need. Could you still verify the number if a receipt went missing?',
      activity: {
        kind: 'report',
        sheet: 'Toy fair sales',
        records: [
          'The main and garden desks together sold 28 kits.',
          'The garden desk put 12 kits on display at opening.',
          'The main desk sold 19 kits.',
          'The garden desk sold 9 kits.',
        ],
        sources: [
          'A dated stock count',
          'A photo of the displays',
          'A representative survey of buyers’ reasons',
        ],
        claims: [
          {
            line: ['The garden desk sold ', '12', ' kits.'],
            status: 'Contradicted',
            proof: ['D', 'AC'],
            fixes: ['9', 'nine'],
            clue: 'A display count tells you what was on show. Which records tell you what sold?',
          },
          {
            line: ['Most buyers chose a kit because of its ', 'colour', '.'],
            status: 'Unverified',
            source: 2,
            clue: 'A sales count alone does not explain purchase decisions.',
          },
        ],
      },
      action: 'Check report',
      hint: 'Check what the number 12 counts. Sales and reasons for buying need different evidence.',
      guide:
        'Try the garden receipt alone. Then cover it and subtract main desk sales from the total. What would you ask the buyers?',
      worked:
        'Contradict 1 using D alone or A and C. Replace 12 with 9. Mark 2 Unverified and choose the survey.',
      insight: 'Two ways to check the same sale count',
      explain:
        'D records 9 sales directly. A and C also give 28 − 19 = 9. Either route is enough. We still need to ask buyers why they chose a kit. Try setting aside one of your sources and see what survives.',
    }),
  ],
  takeaway:
    'You can check generated claims against records, repair a mistaken detail and identify the evidence still needed.',
  bridge: 'How could a web page show which statements have evidence?',
  deeper:
    'Language models can generate plausible text without checking a particular record. These reports were written for practice. In a real investigation, inspect the original source, its date, its scope and whether seemingly separate reports share the same underlying data.',
}
