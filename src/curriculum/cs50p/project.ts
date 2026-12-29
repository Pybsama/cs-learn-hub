import { topic } from '../opening'
import { pyTask, type PythonUnit } from './unit'

export const project: PythonUnit = {
  concept: topic(
    'p-project',
    'p-project',
    'A project in pieces',
    ['p-tests', 'p-csv', 'p-generators'],
    'Divide a program into functions, connect them and test what happens at the edges',
    'A correct example proves that all the parts work together',
    'Turn a list of ferry departures into a working sign',
    'Build a stock report that handles empty and uneven deliveries',
    'Trace a pipeline, improve a test, reject bad input and format a summary',
  ),
  question: 'When does the next ferry leave if you arrive exactly on time?',
  keywords: 'project design functions test main boundary integration program debugging',
  lesson: {
    id: 'p-project',
    minutes: 10,
    version: 1,
    afterFeedback: {
      id: 'totals',
      reason: 'Try passing a new set of filtered numbers to a different summary function.',
    },
    steps: [
      pyTask({
        id: 'board',
        role: 'explore',
        title: 'Catch the next ferry',
        prompt:
          'The sign lists departures in minutes after noon. You can still board at the exact departure time. Choose which times to keep and which one to show first.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def next_boat(times, now):
    left = [t for t in times if {{0}}]
    return {{1}} if left else "Closed"`,
          notes: [
            'A if left else B chooses A when the list has items. For an empty list, Python evaluates only B.',
          ],
          slots: [
            { label: 'Still boarding', options: ['t > now', 't >= now', 't <= now'] },
            { label: 'Time to show', options: ['max(left)', 'left[0]', 'min(left)'] },
          ],
          cases: [
            { label: 'Right on time', run: 'print(next_boat([5, 20, 45], 20))', output: '20' },
            { label: 'Extra sailing', run: 'print(next_boat([40, 25, 10], 15))', output: '25' },
            { label: 'Last boat gone', run: 'print(next_boat([10], 11))', output: 'Closed' },
          ],
        },
        hint: 'Which departure disappears when you arrive one minute later?',
        guide:
          'Keep a time equal to now. The extra sailing comes out of order, so the first item may be too late.',
        worked: 'Use t >= now and min(left).',
        insight: 'The sign handles all three cases',
        explain:
          'The filter answers which boats are available. The minimum selects the earliest. The empty list has no minimum, so the guard gives the sign a closing message.',
      }),
      pyTask({
        id: 'parse',
        role: 'guide',
        title: 'Read the timetable',
        prompt:
          'One function reads numbers. Another prepares the message. Trace what reaches the sign when a volunteer leaves a blank field or types an extra zero.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def read(text):
    return [int(x) for x in text.split(",")
            if x.strip()]

def sign(text):
    times = read(text)
    return min(times) if times else "Closed"`,
          cases: [
            { label: 'A gap in the list', run: 'print(sign("40, ,07"))', output: '7' },
            { label: 'No times entered', run: 'print(sign(", "))', output: 'Closed' },
          ],
        },
        hint: 'A field made of spaces becomes an empty string after strip().',
        guide: 'First, read returns [40, 7] to sign. In the second example it returns an empty list.',
        worked: 'Enter 7 and Closed.',
        insight: 'You followed data through both functions',
        explain:
          'The sign function passes text to read, which returns a list of integers. That conversion drops the leading zero. The rule for selecting a time works on the list. You could change the input format without changing the rule for choosing a time.',
      }),
      pyTask({
        id: 'arrival',
        role: 'guide',
        title: 'Catch a quiet mistake',
        prompt:
          'This version forgets that boarding is allowed at departure time. The timetable has a single boat at 30. Build an accurate test that fails on this version and passes after the fix.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def test(boat):
    assert boat([30], {{0}}) == {{1}}

def result(boat):
    try:
        test(boat)
        return "pass"
    except AssertionError:
        return "fail"`,
          slots: [
            { label: 'Arrival minute', options: ['29', '30', '31'] },
            { label: 'Expected result', options: ['"Closed"', '30', '29'] },
          ],
          cases: [
            {
              label: 'Current sign',
              run: 'def old(ts, n):\n    return min((t for t in ts if t > n),\n               default="Closed")\nprint(result(old))',
              output: 'fail',
            },
            {
              label: 'Repaired sign',
              run: 'def new(ts, n):\n    return min((t for t in ts if t >= n),\n               default="Closed")\nprint(result(new))',
              output: 'pass',
            },
          ],
          notes: [
            'The test takes a function as its argument. Each trial gives it a different version of the sign.',
          ],
        },
        hint: 'Before and after the departure, the two versions agree.',
        guide: 'Arrive exactly at 30. The repaired sign should still show the boat.',
        worked: 'Choose 30 for both arrival and expected result.',
        insight: 'Your test separates the two versions',
        explain:
          'A failing test is useful when it describes the right behaviour. With an arrival of 30, the old sign says Closed and the repaired sign returns 30.',
      }),
      pyTask({
        id: 'supply',
        role: 'challenge',
        title: 'Stock the island shop',
        prompt:
          'Turn a list of deliveries into a report. Each pair holds a shop name and a box count. Total every delivery for the requested shop. Show zero if there are none.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def deliveries(rows, shop):
    return [n for name, n in rows
            if {{0}}]

def count(boxes):
    return {{1}}

def report(rows, shop):
    boxes = {{2}}
    return f"{shop} {count(boxes)}"`,
          slots: [
            { label: 'Select rows', options: ['n > 0', 'name != shop', 'name == shop'] },
            { label: 'Count boxes', options: ['len(boxes)', 'sum(boxes)', 'max(boxes)'] },
            {
              label: 'Connect the functions',
              options: ['rows', 'deliveries(rows, shop)', 'deliveries(shop, rows)'],
            },
          ],
          cases: [
            {
              label: 'Two crates and a return visit',
              run: 'log = [("Bay", 2), ("Oak", 4), ("Bay", 5)]\nprint(report(log, "Bay"))',
              output: 'Bay 7',
            },
            { label: 'Different shop', run: 'print(report([("Oak", 4)], "Bay"))', output: 'Bay 0' },
            { label: 'No deliveries', run: 'print(report([], "Oak"))', output: 'Oak 0' },
          ],
        },
        hint: 'Check what one item in boxes should look like. Does count need a name?',
        guide:
          'Pass the rows and the requested shop to deliveries. The first case should give count the list [2, 5].',
        worked: 'Choose name == shop, sum(boxes) and deliveries(rows, shop).',
        insight: 'Three small functions make a report',
        explain:
          'The filter selects a shop and passes numbers to the counter. Summing an empty list gives zero, so the same code handles a quiet day. The report adds the name at the very end.',
      }),
    ],
    reviews: [
      pyTask({
        id: 'totals',
        title: 'Average the useful readings',
        prompt:
          'A weather station marks missing readings with None. Keep real zeros and calculate the mean. Return a dash when nothing was recorded.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def mean(values):
    kept = [v for v in values if {{0}}]
    if not kept:
        return "-"
    return sum(kept) / {{1}}`,
          slots: [
            { label: 'Reading present', options: ['v', 'v is not None', 'v != 0'] },
            { label: 'Divisor', options: ['len(values)', 'len(kept)', '2'] },
          ],
          cases: [
            { label: 'Still air counts', run: 'print(mean([0, None, 8]))', output: '4.0' },
            { label: 'One reading', run: 'print(mean([None, 3]))', output: '3.0' },
            { label: 'Sensor off', run: 'print(mean([None]))', output: '-' },
          ],
        },
        hint: 'Zero is a real measurement even though it tests false.',
        guide: 'Remove only None. Count the numbers you actually added.',
        worked: 'Use v is not None and len(kept).',
        insight: 'The mean includes calm days',
        explain:
          'Using the cleaned list for both the sum and the count makes the two parts agree about which readings exist.',
      }),
      pyTask({
        id: 'labels',
        title: 'Print the race results',
        prompt:
          'Follow the filter, the sort and the final join. Type the exact line the announcer sees.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def finish(rows):
    return sorted(name for name, t in rows
                  if t < 60)

def show(rows):
    print(" / ".join(finish(rows)))`,
          cases: [
            {
              label: 'Under a minute',
              run: 'show([("Zee", 51), ("Rio", 60), ("Ada", 58)])',
              output: 'Ada / Zee',
            },
          ],
        },
        hint: 'The sorted values are names. Check what happens at 60 seconds.',
        guide: 'The filter leaves Zee and Ada. Python sorts these two strings alphabetically.',
        worked: 'Enter Ada / Zee.',
        insight: 'The order follows the selected value',
        explain:
          'The time controls which names qualify. Only names reach sorted, so the original finishing order is lost.',
      }),
      pyTask({
        id: 'spare',
        title: 'Test an exact fit',
        prompt:
          'A box holds four jars. A helper predicts how many boxes an order needs. Build a test that catches the helper adding an extra box on a positive exact multiple.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def check(pack):
    try:
        assert pack({{0}}) == {{1}}
        print("ok")
    except AssertionError:
        print("bug")`,
          slots: [
            { label: 'Jars ordered', options: ['7', '8', '9'] },
            { label: 'Boxes needed', options: ['3', '1', '2'] },
          ],
          cases: [
            {
              label: 'Always adds one',
              run: 'def pack(n):\n    return n // 4 + 1\ncheck(pack)',
              output: 'bug',
            },
            {
              label: 'Rounds up only when needed',
              run: 'def pack(n):\n    return (n + 3) // 4\ncheck(pack)',
              output: 'ok',
            },
          ],
        },
        hint: 'At which offered order size is every box full?',
        guide: 'With eight jars the first version adds one even though there is no remainder.',
        worked: 'Choose 8 jars and 2 boxes.',
        insight: 'Your test catches the spare box',
        explain:
          'Both functions handle seven and nine jars correctly. A multiple of four exposes the needless addition.',
      }),
      pyTask({
        id: 'tags',
        title: 'Keep the valid parcels',
        prompt:
          'Each parcel tag should contain a positive whole number. Ignore blank, broken, zero and negative entries without losing later tags. Show the sum of the valid numbers.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def total(tags):
    count = 0
    for tag in tags:
        try:
            n = int(tag)
        except ValueError:
            {{0}}
        if {{1}}:
            count += n
    return count`,
          slots: [
            { label: 'Broken tag', options: ['break', 'continue', 'return 0'] },
            { label: 'Accept a number', options: ['n != 0', 'n > 0', 'n < 0'] },
          ],
          cases: [
            { label: 'Torn label', run: 'print(total(["2", "?", "7"]))', output: '9' },
            { label: 'Correction slip', run: 'print(total(["-4", "0", "3"]))', output: '3' },
            { label: 'Empty tags', run: 'print(total(["", " "]))', output: '0' },
          ],
        },
        hint: 'What is the difference between skipping one turn and stopping the whole loop?',
        guide:
          'Continue after a conversion error. Check the sign of the number separately, because int("-4") succeeds.',
        worked: 'Use continue and n > 0.',
        insight: 'One torn tag no longer stops the line',
        explain:
          'Conversion checks the format, then the comparison checks the value. Skipping the rest of one iteration also prevents an earlier n from being counted again.',
      }),
    ],
    takeaway:
      'Give each function one job. Test it on its own, then check that the values passed between functions match what the next one needs.',
    bridge: 'What would you build for someone at the harbour?',
    deeper:
      'Choose an example where two designs disagree. Write down the expected result before changing either program. Keep that test when you revise the code so an old mistake is easier to catch.',
  },
}
