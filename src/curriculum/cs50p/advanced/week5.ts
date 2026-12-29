import { topic } from '../../opening'
import { pyTask, type PythonUnit } from '../unit'

export const assertions: PythonUnit = {
  concept: topic(
    'p5',
    'p-assertions',
    'Checking a result',
    ['p-functions', 'p-exceptions'],
    'Write assertions that catch wrong results, including zero and missing values',
    'Any result that looks true is the right answer',
    'Repair a ticket price against two fixed examples',
    'Verify both parts of a weather report',
    'Test an empty basket, a missing seat and the order of a route',
  ),
  question: 'Why did a broken ticket machine pass its first check?',
  keywords: 'assert AssertionError unit tests expected actual equality truthy falsy None',
  lesson: {
    id: 'p-assertions',
    version: 1,
    minutes: 7,
    afterFeedback: {
      id: 'route',
      reason: 'Check another report where two details can go wrong independently.',
    },
    steps: [
      pyTask({
        id: 'ticket',
        role: 'explore',
        title: 'A return ticket for two fares',
        prompt:
          'A return trip costs twice the single fare. The machine passes one check by luck. Change the calculation until it passes both. Each assert compares the price with the expected amount.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def price(fare):
    return {{0}}

def check(fare, expected):
    try:
        assert price(fare) == expected
        print("pass")
    except AssertionError:
        print("got", price(fare))`,
          slots: [{ label: 'Return price', options: ['fare + 2', '4', 'fare * 2'] }],
          cases: [
            { label: 'Short trip', run: 'check(2, 4)', output: 'pass' },
            { label: 'Long trip', run: 'check(5, 10)', output: 'pass' },
          ],
        },
        hint: 'What do adding two and doubling have in common when the fare is two?',
        guide:
          'For a fare of 5, adding 2 gives 7. The test expects 10. Keep the test fixed and change how the price uses the fare.',
        worked: 'Choose fare * 2.',
        insight: 'Both routes get the right fare',
        explain:
          'A true assertion lets the next line run. A false one raises AssertionError. Here the except block prints the wrong price so you can see why the check failed.',
      }),
      pyTask({
        id: 'first',
        role: 'guide',
        title: 'Which message gets through?',
        prompt:
          'A sorter expects three parcels, all addressed to Bay. Predict the one word printed for each batch. The text after the comma in an assert describes the failure.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def inspect(batch):
    try:
        assert len(batch) == 3, "count"
        assert batch.count("Bay") == 3, "town"
        print("ready")
    except AssertionError as error:
        print(error)`,
          cases: [
            { label: 'Two problems', run: 'inspect(["Oak", "Bay"])', output: 'count' },
            { label: 'Three parcels', run: 'inspect(["Bay", "Oak", "Bay"])', output: 'town' },
          ],
        },
        hint: 'Start with the first assert and watch for a jump to except.',
        guide:
          'The first batch has only two parcels. Its first check raises an error immediately. The second batch gets as far as the town check.',
        worked: 'Enter count for the first batch and town for the second.',
        insight: 'You found the first failing line',
        explain:
          'An exception skips the remaining lines of this try block. One reported failure can hide a second problem in the same batch.',
      }),
      pyTask({
        id: 'balance',
        role: 'guide',
        title: 'A zero balance is good news',
        prompt:
          'After the last invoice is paid, the balance must be exactly zero. Change the assertion so it accepts zero and flags both an unpaid bill and an overpayment.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def check(balance):
    try:
        assert {{0}}
        print("settled")
    except AssertionError:
        print("check again")`,
          slots: [{ label: 'Required condition', options: ['balance', 'balance == 0', 'balance <= 0'] }],
          cases: [
            { label: 'Paid', run: 'check(0)', output: 'settled' },
            { label: 'Still due', run: 'check(3)', output: 'check again' },
            { label: 'Too much', run: 'check(-1)', output: 'check again' },
          ],
        },
        hint: 'Try the first choice. What does Python do with zero on its own?',
        guide:
          'Zero counts as false on its own. An explicit comparison can be true when the value is zero. The negative balance must fail too.',
        worked: 'Choose balance == 0.',
        insight: 'You checked the exact amount',
        explain:
          'An assert tests the truth of the expression you give it. The comparison 0 == 0 is true even though the number 0 alone counts as false.',
      }),
      pyTask({
        id: 'weather',
        role: 'challenge',
        title: 'Audit the weather board',
        prompt:
          'The board promises the lowest and highest temperatures from a day of readings. Set both assertions. Catch a faulty display even when its numbers are in the right order.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def audit(temps, low, high):
    try:
        assert {{0}}
        assert {{1}}
        print("publish")
    except AssertionError:
        print("hold")`,
          slots: [
            { label: 'Low reading', options: ['low <= high', 'low == temps[0]', 'low == min(temps)'] },
            {
              label: 'High reading',
              options: ['high in temps', 'high == max(temps)', 'high == temps[-1]'],
            },
          ],
          cases: [
            { label: 'Cold dawn', run: 'audit([-2, 6, 4], -2, 6)', output: 'publish' },
            { label: 'Afternoon dip', run: 'audit([4, 1, 8], 1, 8)', output: 'publish' },
            { label: 'Missed the low', run: 'audit([4, 1, 8], 4, 8)', output: 'hold' },
            { label: 'Missed the high', run: 'audit([-2, 6, 4], -2, 4)', output: 'hold' },
          ],
          notes: ['min finds the smallest value in a list. max finds the largest.'],
        },
        hint: 'Where in the list can the coldest moment occur?',
        guide:
          'In [4, 1, 8], the display 4 and 8 looks plausible. Compare the low with the smallest reading in the entire list. Apply the same reasoning to the high.',
        worked: 'Use low == min(temps) and high == max(temps).',
        insight: 'Both ends of the range are covered',
        explain:
          'The board can get either value wrong while still printing two readings in order. Each assertion checks one separate part of its promise against the original data.',
      }),
    ],
    reviews: [
      pyTask({
        id: 'basket',
        title: 'An empty order',
        prompt:
          'A packing function should return an empty list for an empty basket. Accept that result and flag both a missing return value and an unexpected item.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def test_empty(result):
    try:
        assert {{0}}
        print("pass")
    except AssertionError:
        print("fail")`,
          slots: [{ label: 'Empty result', options: ['not result', 'result is None', 'result == []'] }],
          cases: [
            { label: 'Empty list', run: 'test_empty([])', output: 'pass' },
            { label: 'Missing result', run: 'test_empty(None)', output: 'fail' },
            { label: 'Extra mug', run: 'test_empty(["mug"])', output: 'fail' },
          ],
        },
        hint: 'Which two values count as false here?',
        guide:
          'Both None and [] make not result true. Compare with the exact result the function promises to return.',
        worked: 'Use result == [].',
        insight: 'An empty list is a real result',
        explain:
          'An empty list can still be used in a loop. None cannot. The equality check catches a missing return that a truth check would miss.',
      }),
      pyTask({
        id: 'seat',
        title: 'The first seat is seat zero',
        prompt:
          'A seat search returns the seat number or None if there is no match. What word prints for each search?',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def check(seat):
    try:
        assert seat is not None
        print("found")
    except AssertionError:
        print("missing")`,
          cases: [
            { label: 'Front row', run: 'check(0)', output: 'found' },
            { label: 'Sold out', run: 'check(None)', output: 'missing' },
          ],
        },
        hint: 'Look at the exact value the comparison rules out.',
        guide: 'Zero is a number. Only the special value None fails the identity check here.',
        worked: 'Enter found, then missing.',
        insight: 'You kept seat zero in play',
        explain:
          'The test seat is not None passes whenever a seat number is present, including zero. A bare assert seat would reject a valid seat numbered zero.',
      }),
      pyTask({
        id: 'route',
        title: 'Inspect the first and last stops',
        prompt:
          'A shuttle must start at Elm and end at Quay. Any number of intermediate stops is fine. Check routes with at least two stops, even ones that call at a stop twice.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def verify(stops):
    try:
        assert {{0}}
        assert {{1}}
        print("ready")
    except AssertionError:
        print("reroute")`,
          slots: [
            { label: 'Start', options: ['stops[0] == "Elm"', '"Elm" in stops'] },
            {
              label: 'Finish',
              options: ['stops[1] == "Quay"', '"Quay" in stops', 'stops[-1] == "Quay"'],
            },
          ],
          cases: [
            { label: 'Direct', run: 'verify(["Elm", "Quay"])', output: 'ready' },
            { label: 'Local', run: 'verify(["Elm", "Oak", "Quay"])', output: 'ready' },
            { label: 'Wrong start', run: 'verify(["Oak", "Elm", "Quay"])', output: 'reroute' },
            { label: 'Wrong finish', run: 'verify(["Elm", "Quay", "Elm"])', output: 'reroute' },
          ],
        },
        hint: 'A stop can be on the route without being at the required end.',
        guide:
          'Use index 0 for the first stop. The index of the second stop stays fixed even when a new stop comes after it.',
        worked: 'Use stops[0] == "Elm" and stops[-1] == "Quay".',
        insight: 'The checks allow a longer route',
        explain:
          'A membership check loses the order of the route. Index −1 counts from the end, so it follows the final stop as the list grows.',
      }),
      pyTask({
        id: 'message',
        title: 'Read the repair note',
        prompt:
          'This test writes the difference between a measured length and its target into its failure message. Predict the printed line.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def check(actual, target):
    try:
        assert actual == target, f"off by {actual - target}"
        print("fits")
    except AssertionError as error:
        print(error)`,
          cases: [{ label: 'Short plank', run: 'check(8, 11)', output: 'off by -3' }],
        },
        hint: 'Which number comes first in the subtraction?',
        guide: 'The test fails. Put the result of 8 minus 11 in place of the expression in braces.',
        worked: 'Enter off by -3.',
        insight: 'The message tells the direction too',
        explain:
          'The f-string becomes the message of the AssertionError. Keeping the sign tells you whether to add or remove length.',
      }),
    ],
    takeaway:
      'You can compare a result with an exact expectation and trace a failed assertion to the first unmet condition.',
    bridge: 'Which few examples would expose a bug before it reaches a customer?',
    deeper:
      'Use assertions in tests to describe the results you expect. Python can omit assert statements when it runs with optimisation enabled. To reject invalid input in a program, use a regular condition and raise an appropriate exception.',
  },
}

export const tests: PythonUnit = {
  concept: topic(
    'p5',
    'p-tests',
    'Tests that catch bugs',
    ['p-assertions', 'p-conditions'],
    'Choose test inputs that distinguish a correct function from plausible bugs',
    'A passing test proves every input works',
    'Catch a gate opening an hour late',
    'Expose two different packing mistakes with one pair of tests',
    'Separate test failures and check a promised exception',
  ),
  question: 'Can you catch a gate that opens an hour late with a single test?',
  keywords: 'unit testing pytest test functions test_ boundary edge cases exceptions raises test suite',
  lesson: {
    id: 'p-tests',
    version: 1,
    minutes: 9,
    afterFeedback: {
      id: 'stamp',
      reason: 'Choose a small test that can tell three stamp machines apart.',
    },
    steps: [
      pyTask({
        id: 'gate',
        role: 'explore',
        title: 'The gate that opens late',
        prompt:
          'The gate should open at six. Choose an hour that lets the working gate pass and makes the late gate fail. Try a later hour too. Why does the broken gate pass then?',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def test_gate(gate):
    assert gate({{0}})

def run(gate):
    try:
        test_gate(gate)
        print("pass")
    except AssertionError:
        print("fail")`,
          slots: [{ label: 'Hour to test', options: ['7', '5', '6'] }],
          cases: [
            {
              label: 'On time',
              run: 'def opens(hour):\n    return hour >= 6\nrun(opens)',
              output: 'pass',
            },
            { label: 'Late', run: 'def opens(hour):\n    return hour > 6\nrun(opens)', output: 'fail' },
          ],
          notes: ['run(opens) passes the function itself. The test calls it under the name gate.'],
        },
        hint: 'Find the hour when the two comparisons disagree.',
        guide:
          'At 7, both gates open. At 5, both stay shut. Look at the difference between greater than and greater than or equal to.',
        worked: 'Choose 6.',
        insight: 'One hour distinguishes the two gates',
        explain:
          'At exactly 6 the first comparison is true and the second is false. An example well inside the opening hours would miss this boundary bug.',
      }),
      pyTask({
        id: 'separate',
        role: 'guide',
        title: 'Give each failure a name',
        prompt:
          'The lift should serve floors 0 through 4. This runner calls two separate tests and collects their names if they fail. Which names appear, in order?',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def serves(floor):
    return 0 < floor < 4

def test_ground():
    assert serves(0)

def test_top():
    assert serves(4)

failed = []
for test in [test_ground, test_top]:
    try:
        test()
    except AssertionError:
        failed.append(test.__name__)`,
          cases: [{ label: 'Failure list', run: 'print(*failed)', output: 'test_ground test_top' }],
          notes: ['__name__ gives a function’s name. print(*failed) prints those names with spaces.'],
        },
        hint: 'What does the strict comparison do at each end?',
        guide:
          'The ground floor fails. The loop catches the error on that turn, so the top-floor test gets a turn too.',
        worked: 'Enter test_ground test_top.',
        insight: 'You saw both failures in one run',
        explain:
          'Each function gets its own try block here. A tool like pytest can find separate test_ functions in a file such as test_lift.py and report them individually.',
      }),
      pyTask({
        id: 'error',
        role: 'guide',
        title: 'When a good function raises an error',
        prompt:
          'An empty tray has no average weight. The agreed response is a ValueError. Finish this test so returning a made-up average fails, and raising the expected error passes.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def test_empty(average):
    try:
        average([])
    except ValueError:
        print({{0}})
    else:
        print({{1}})`,
          slots: [
            { label: 'Caught ValueError', options: ['"fail"', '"pass"'] },
            { label: 'Returned normally', options: ['"pass"', '"fail"'] },
          ],
          cases: [
            {
              label: 'Refuses an empty tray',
              run: 'def mean(items):\n    raise ValueError\ntest_empty(mean)',
              output: 'pass',
            },
            {
              label: 'Invents a result',
              run: 'def mean(items):\n    return 0\ntest_empty(mean)',
              output: 'fail',
            },
          ],
        },
        hint: 'An exception can be the expected behaviour.',
        guide:
          'The except block runs only when the requested error arrives. The else block runs after a normal return, including a return of 0.',
        worked: 'Choose "pass" for the caught ValueError and "fail" for a normal return.',
        insight: 'You tested a promise about bad input',
        explain:
          'This small runner prints its own verdict. With pytest, place the call in a block headed by “with pytest.raises(ValueError):” to make a missing exception fail the test.',
      }),
      pyTask({
        id: 'boxes',
        role: 'challenge',
        title: 'Catch both packing mistakes',
        prompt:
          'A box holds four jars. A partly filled box still counts. Choose an order for each assertion so the correct packer passes and both faulty packers fail.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def test_boxes(pack):
    assert pack({{0}}) == 1
    assert pack({{1}}) == 2

def run(pack):
    try:
        test_boxes(pack)
        print("pass")
    except AssertionError:
        print("fail")`,
          slots: [
            { label: 'Jars needing one box', options: ['3', '4', '5'] },
            { label: 'Jars needing two boxes', options: ['6', '9', '8'] },
          ],
          cases: [
            {
              label: 'Correct',
              run: 'def boxes(n):\n    return (n + 3) // 4\nrun(boxes)',
              output: 'pass',
            },
            {
              label: 'Drops the leftovers',
              run: 'def boxes(n):\n    return n // 4\nrun(boxes)',
              output: 'fail',
            },
            {
              label: 'Always adds a box',
              run: 'def boxes(n):\n    return n // 4 + 1\nrun(boxes)',
              output: 'fail',
            },
          ],
          notes: ['The // operator gives the whole number of groups that fit.'],
        },
        hint: 'Find a case that leaves a box partly full and one that fills every box.',
        guide:
          'With 4 jars the extra-box bug gives 2. To expose the packer that ignores leftovers, try an order with more than 4 and fewer than 8 jars.',
        worked: 'Choose 4 and 6. Another pair is 3 and 8.',
        insight: 'Each test exposes a different bug',
        explain:
          'When every jar fits into full boxes, adding another box is wrong. With leftovers, counting only full boxes is wrong. Together the tests catch both mistakes, though other bugs could still pass.',
      }),
    ],
    reviews: [
      pyTask({
        id: 'stamp',
        title: 'Find a useful stamp',
        prompt:
          'A stamp machine must double each letter in a one-letter order. Pick one input and its expected result. Only the working machine should pass.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def test_stamp(stamp):
    try:
        assert stamp({{0}}) == {{1}}
        print("pass")
    except AssertionError:
        print("fail")`,
          slots: [
            { label: 'Letter', options: ['"A"', '"b"'] },
            { label: 'Expected mark', options: ['"AA"', '"b"', '"bb"', '"BB"'] },
          ],
          cases: [
            { label: 'Double', run: 'def mark(s):\n    return s * 2\ntest_stamp(mark)', output: 'pass' },
            {
              label: 'Always AA',
              run: 'def mark(s):\n    return "AA"\ntest_stamp(mark)',
              output: 'fail',
            },
            {
              label: 'Changes case',
              run: 'def mark(s):\n    return s.upper() * 2\ntest_stamp(mark)',
              output: 'fail',
            },
          ],
        },
        hint: 'Which input lets you see an unwanted change to uppercase?',
        guide:
          'Uppercase A hides two mistakes. Try a lowercase letter and work out its doubled form by hand.',
        worked: 'Choose "b" and "bb".',
        insight: 'One letter reveals both mistakes',
        explain:
          'A fixed AA is wrong for b. Uppercasing gives BB, which is different from bb. The right answer comes from the promise about the stamp.',
      }),
      pyTask({
        id: 'copy',
        title: 'A test that agrees with itself',
        prompt:
          'A fee should be three coins per trip. The code charges only two. Predict the printed verdict when the test computes its own expectation by calling the same function.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def fee(trips):
    return 2 * trips

def test_fee():
    expected = fee(4)
    assert fee(4) == expected`,
          cases: [
            {
              label: 'Four trips',
              run: 'try:\n    test_fee()\n    print("pass")\nexcept AssertionError:\n    print("fail")',
              output: 'pass',
            },
          ],
        },
        hint: 'What exact number is stored in expected?',
        guide: 'Both calls return 8. The test never asks what four trips at three coins should cost.',
        worked: 'Enter pass.',
        insight: 'A broken fee passed a weak test',
        explain:
          'This test compares 8 with itself. An independent expectation of 12 would catch the undercharge.',
      }),
      pyTask({
        id: 'exception',
        title: 'Check the kind of error',
        prompt:
          'A missing dictionary key should raise KeyError. Make this test pass only for that exception. It should flag both a normal return and a different error.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def test_missing(look):
    try:
        look()
    except {{0}}:
        print("pass")
    except Exception:
        print("wrong error")
    else:
        print("no error")`,
          slots: [{ label: 'Expected exception', options: ['Exception', 'ValueError', 'KeyError'] }],
          cases: [
            {
              label: 'Unknown key',
              run: 'def read():\n    return {}["ink"]\ntest_missing(read)',
              output: 'pass',
            },
            {
              label: 'Conversion bug',
              run: 'def read():\n    return int("ink")\ntest_missing(read)',
              output: 'wrong error',
            },
            {
              label: 'Hidden problem',
              run: 'def read():\n    return None\ntest_missing(read)',
              output: 'no error',
            },
          ],
        },
        hint: 'Which except section handles an error if both match?',
        guide:
          'Python picks the first matching handler. A broad Exception there would accept a conversion bug too.',
        worked: 'Choose KeyError.',
        insight: 'The test spots the wrong failure',
        explain:
          'KeyError catches the missing key. A ValueError still reaches the second handler. An ordinary return reaches else, even if its value is None.',
      }),
      pyTask({
        id: 'shared',
        title: 'Two tests borrow one notebook',
        prompt:
          'Two checks use the same list. Each run starts fresh and calls the checks in a different order. Which word does the runner print each time?',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `notes = []

def test_add():
    notes.append("bay")
    assert "bay" in notes

def test_empty():
    assert notes == []

def run(first, second):
    try:
        first()
        second()
        print("green")
    except AssertionError:
        print("red")`,
          cases: [
            { label: 'Write first', run: 'run(test_add, test_empty)', output: 'red' },
            { label: 'Inspect first', run: 'run(test_empty, test_add)', output: 'green' },
          ],
        },
        hint: 'Does the first test leave a mark for the second?',
        guide:
          'If test_add goes first, the next test sees a list containing "bay". If test_empty goes first, it sees the original empty list.',
        worked: 'Enter red for the first run and green for the second.',
        insight: 'The test order changed the result',
        explain:
          'Each call in one run shares the same notes list. Giving each test a fresh list removes the hidden dependency on what ran earlier.',
      }),
    ],
    takeaway:
      'You can choose examples that expose boundary mistakes, check for an expected error and recognise when one test affects another.',
    bridge: 'What happens to your notebook after the program closes?',
    deeper:
      'Here the lesson calls test_boxes(pack) to try different versions of pack. In the workshop, put from project import pack in test_project.py and write test_boxes() with no arguments. Use assert to check the result. Printing “fail” still lets a test pass. Outside the workshop, install pytest and run python -m pytest to find and call your tests. You can use pytest.raises to check for an expected exception.',
  },
}
