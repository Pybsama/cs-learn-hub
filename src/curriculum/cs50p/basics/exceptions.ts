import { topic } from '../../opening'
import { task } from '../../task'
import { pyTask, type PythonUnit } from '../unit'

export const exceptions: PythonUnit = {
  concept: topic(
    'p3',
    'p-exceptions',
    'Catching exceptions',
    ['p-collections'],
    'Choose a handler for a failing operation and follow the success path',
    'An except block handles every error in the program',
    'Keep a missing locker key from stopping a lookup',
    'Distinguish a bad seat number from a missing list position',
    'Trace a skipped assignment, a division error and a failed type comparison',
  ),
  question: 'What can a locker screen show when a key is missing?',
  keywords:
    'exceptions try except else KeyError ValueError TypeError IndexError NameError ZeroDivisionError input conversion SyntaxError',
  lesson: {
    id: 'p-exceptions',
    version: 1,
    minutes: 8,
    afterFeedback: {
      id: 'menu',
      reason: 'Try two different failures again, this time with names instead of seat numbers.',
    },
    steps: [
      pyTask({
        id: 'locker',
        role: 'explore',
        title: 'Look up a missing locker',
        prompt:
          'The screen should show “ask desk” for an unknown name. Try a lookup that stops. Pick the error name after except that lets the screen recover.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `lockers = {"Ada": 4, "Jo": 9}

def locker(name):
    try:
        return lockers[name]
    except {{0}}:
        return "ask desk"`,
          slots: [{ label: 'Catch this error', options: ['IndexError', 'KeyError', 'ValueError'] }],
          cases: [
            { label: 'New visitor', run: 'print(locker("Sam"))', output: 'ask desk' },
            { label: 'Known visitor', run: 'print(locker("Jo"))', output: '9' },
          ],
        },
        hint: 'Find the error name printed for Sam. What kind of container is lockers?',
        guide:
          'An exception signals that something failed while Python was running. A missing dictionary key raises KeyError. The code under except can respond if the type matches.',
        worked: 'Choose KeyError.',
        insight: 'The screen can recover from a missing key',
        explain:
          'Python attempts the lookup inside try. For Sam, KeyError transfers control to the matching except block. For Jo, the lookup succeeds and returns 9 immediately.',
      }),
      task({
        id: 'entry',
        role: 'guide',
        title: 'Test what a visitor types',
        prompt:
          'The counter accepts integers, including zero and negatives. Show “retry” if conversion fails. Try a word or signed number using up to 12 keyboard characters.',
        activity: {
          kind: 'pyInput',
          mode: 'edit',
          action: 'echo',
          fields: [1],
          starter: 'int none any',
          sample: 'int ValueError any',
          cases: [
            ['three', 'retry'],
            ['+08', '8'],
            ['-2', '-2'],
            ['', 'retry'],
            ['3.5', 'retry'],
          ],
        },
        action: 'Check the counter',
        hint: 'Look at the trace as Python tries int(raw) on the word “three”.',
        guide:
          'int can receive a string. When its characters fail to spell an integer, Python raises ValueError. The handler must match the exception type.',
        worked: 'Choose ValueError.',
        insight: 'You caught a failed conversion',
        explain:
          'input() returns text. The sign and leading zero in "+08" are valid for int, so it produces 8. The decimal point in "3.5" prevents integer conversion. That case reaches the handler and prints retry once.',
      }),
      pyTask({
        id: 'status',
        role: 'guide',
        title: 'When is the reading ready?',
        prompt:
          'The else block after except runs when the try block finishes without an exception. Predict each line of output. The last print is outside all three blocks.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def read(text):
    try:
        n = int(text)
    except ValueError:
        print("bad")
    else:
        print(n + 1)
    print("end")`,
          cases: [
            { label: 'Good reading', run: 'read("09")', output: '10\nend' },
            { label: 'Broken reading', run: 'read("?")', output: 'bad\nend' },
          ],
        },
        hint: 'Only one of the two calls gives n a value.',
        guide:
          'A successful conversion gives 9, so else prints 10. A failure jumps to except and skips else. Both paths reach the final print.',
        worked:
          'For "09", enter 10 then end on separate lines. For "?", enter bad then end on separate lines.',
        insight: 'Only a good reading reached else',
        explain:
          'When conversion fails, Python never assigns to n in this call. Keeping the calculation inside else ensures that n exists when it is used. The final print runs after either path here.',
      }),
      pyTask({
        id: 'seats',
        role: 'challenge',
        title: 'Give directions to a seat',
        prompt:
          'Positions start at 0. Show “digits” if conversion fails, “absent” for a position past the end and the seat name otherwise. Assume numeric entries are nonnegative.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `seats = ["Oak", "Bay", "Pine"]

def find(text):
    try:
        position = int(text)
        return seats[position]
    except {{0}}:
        return "digits"
    except {{1}}:
        return "absent"`,
          slots: [
            { label: 'Bad number', options: ['IndexError', 'ValueError', 'TypeError'] },
            { label: 'Missing position', options: ['KeyError', 'ValueError', 'IndexError'] },
          ],
          cases: [
            { label: 'Unreadable', run: 'print(find("two"))', output: 'digits' },
            { label: 'First seat', run: 'print(find("0"))', output: 'Oak' },
            { label: 'Last seat', run: 'print(find("02"))', output: 'Pine' },
            { label: 'Past the end', run: 'print(find("3"))', output: 'absent' },
          ],
        },
        hint: 'Follow the program until the first operation that fails for each input.',
        guide:
          'The word "two" fails inside int. The string "3" becomes the number 3, but the list has only positions 0, 1 and 2. A missing list position raises IndexError.',
        worked: 'Choose ValueError and then IndexError.',
        insight: 'You identified two separate failures',
        explain:
          'The first matching handler decides the reply. A conversion failure goes to ValueError before the list is touched. A valid number can still lead to IndexError. The two valid positions return their names directly.',
      }),
    ],
    reviews: [
      pyTask({
        id: 'menu',
        title: 'Find a price on a menu',
        prompt:
          'The menu stores prices as text. Tell a customer “unknown” for a missing item and “check price” for a listed item whose price cannot become an integer.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `menu = {"tea": "4", "ice": "?"}

def cost(item):
    try:
        return int(menu[item])
    except {{0}}:
        return "unknown"
    except {{1}}:
        return "check price"`,
          slots: [
            { label: 'Unlisted item', options: ['ValueError', 'IndexError', 'KeyError'] },
            { label: 'Price problem', options: ['KeyError', 'ValueError', 'TypeError'] },
          ],
          cases: [
            { label: 'Cup of tea', run: 'print(cost("tea"))', output: '4' },
            { label: 'Unpriced item', run: 'print(cost("ice"))', output: 'check price' },
            { label: 'Missing item', run: 'print(cost("cake"))', output: 'unknown' },
          ],
        },
        hint: 'The dictionary lookup must finish before int receives anything.',
        guide:
          'For cake, menu[item] raises KeyError. For ice, the lookup returns "?" and the conversion raises ValueError.',
        worked: 'Choose KeyError and ValueError.',
        insight: 'Each reply names the real issue',
        explain:
          'The two operations share one line but can fail separately. The key lookup happens first. Only an existing value reaches int.',
      }),
      pyTask({
        id: 'skipped',
        title: 'Did the replacement arrive?',
        prompt:
          'Which value is still on the sign after the failed conversion? Predict the final print. The pass instruction does nothing.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `sign = 12
try:
    sign = int("closed")
    sign = sign + 1
except ValueError:
    pass
print(sign)`,
          cases: [{ label: 'Old or updated', run: '', output: '12' }],
        },
        hint: 'Python computes the right side of an assignment before changing the name on the left.',
        guide: 'int("closed") fails. Control jumps to except, so the addition is skipped as well.',
        worked: 'Enter 12.',
        insight: 'The old reading survived',
        explain:
          'The failed expression never replaced the earlier value. pass leaves the handler empty. Silently keeping a stale sign can mislead someone, so a real sign might also show a warning.',
      }),
      task({
        id: 'mistype',
        title: 'Why reject a valid height?',
        prompt:
          'A gauge checks for a positive height. Predict what it prints when a visitor types 12. Comparing text with a number using > raises TypeError.',
        activity: {
          kind: 'pyInput',
          mode: 'predict',
          action: 'echo',
          starter: 'raw TypeError positive',
          sample: 'retry',
          cases: [['12', 'retry']],
        },
        action: 'Check the error',
        hint: 'Look for a conversion before the comparison.',
        guide:
          'The comparison tries "12" > 0. The resulting TypeError matches the handler. Look at its print line.',
        worked: 'Enter retry.',
        insight: 'The handler hid a problem in the code',
        explain:
          'Even valid digits reach the handler because input() gives text. Retyping 12 cannot fix the gauge. Convert with int(raw) before comparing and handle ValueError for unreadable entries.',
      }),
      pyTask({
        id: 'share',
        title: 'Share a batch of paint',
        prompt:
          'When there are no pots, return “no pots”. Otherwise return the amount of paint per pot. Catch only a failed division by zero.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def split(paint, pots):
    try:
        amount = paint / pots
    except {{0}}:
        return "no pots"
    else:
        return amount`,
          slots: [
            { label: 'Division failure', options: ['ValueError', 'ZeroDivisionError', 'NameError'] },
          ],
          cases: [
            { label: 'No containers', run: 'print(split(6, 0))', output: 'no pots' },
            { label: 'Two containers', run: 'print(split(5, 2))', output: '2.5' },
            { label: 'No paint', run: 'print(split(0, 3))', output: '0.0' },
          ],
        },
        hint: 'Compare zero pots with zero paint.',
        guide:
          'The right side of / is the divisor. A zero divisor raises ZeroDivisionError. A zero quantity shared among three pots is valid.',
        worked: 'Choose ZeroDivisionError.',
        insight: 'You handled zero in the right place',
        explain:
          'The division succeeds when the numerator is zero and the divisor is positive. The / operator on these integers gives a float, so an empty batch prints 0.0. A zero divisor takes the handler instead.',
      }),
    ],
    takeaway:
      'You can identify a failing operation, catch the matching exception and keep a calculation on the success path.',
    bridge: 'How could the program try another entry after a failure?',
    deeper:
      'Keep try focused on the operation whose failure you understand. A missing variable name can raise NameError and usually calls for a code fix. A SyntaxError in the program itself can stop Python from parsing the file before it reaches any handler.',
  },
}

export const retry: PythonUnit = {
  concept: topic(
    'p3',
    'p-retry',
    'Validation & retries',
    ['p-exceptions'],
    'Recover from invalid entries and raise an exception for a broken rule',
    'A successful conversion guarantees an acceptable value',
    'Try the next entry after a scanner failure',
    'Read the first usable duration or report that no entry worked',
    'Reject a negative value and keep valid readings across failures',
  ),
  question: 'Can a scanner skip a typo and still accept the next entry?',
  keywords: 'validation raise retry continue pass error range except try ValueError None input fallback',
  lesson: {
    id: 'p-retry',
    version: 1,
    minutes: 8,
    afterFeedback: {
      id: 'batch',
      reason: 'Try saving every valid reading when a batch contains two different kinds of mistakes.',
    },
    steps: [
      pyTask({
        id: 'scan',
        role: 'explore',
        title: 'Give the scanner another try',
        prompt:
          'A list holds attempts in order. Return the first one that converts to a whole number. If all attempts fail, the scanner should return “empty”. Change what happens inside except.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def scan(attempts):
    for text in attempts:
        try:
            n = int(text)
        except ValueError:
            {{0}}
        else:
            return n
    return "empty"`,
          slots: [{ label: 'When conversion fails', options: ['break', 'continue', 'return "retry"'] }],
          cases: [
            { label: 'Typo first', run: 'print(scan(["bad", "04", "5"]))', output: '4' },
            { label: 'Two failures', run: 'print(scan(["?", ""]))', output: 'empty' },
            { label: 'Valid zero', run: 'print(scan(["0", "2"]))', output: '0' },
          ],
        },
        hint: 'After a typo, the second entry still deserves a turn.',
        guide:
          'break ends the loop. return leaves the function. continue goes to the next item in the list.',
        worked: 'Choose continue.',
        insight: 'The first failure left another chance',
        explain:
          'The loop skips failed conversions. A successful conversion takes the else branch and returns immediately. If no entry works, the loop finishes and the final return reports empty.',
      }),
      task({
        id: 'stools',
        role: 'guide',
        title: 'Choose a stool height',
        prompt:
          'The stool has settings 1 through 4. Display a valid setting, “range” for any other integer or “retry” for unreadable text. Compare a typed zero with a blank entry.',
        activity: {
          kind: 'pyInput',
          mode: 'edit',
          action: 'echo',
          fields: [1, 2],
          starter: 'int TypeError any',
          sample: 'int ValueError small',
          cases: [
            ['0', 'range'],
            ['', 'retry'],
            ['1', '1'],
            ['04', '4'],
            ['5', 'range'],
            ['low', 'retry'],
          ],
        },
        action: 'Test the settings',
        hint: 'A zero can be read as a number. Is it an available setting?',
        guide:
          'Catch ValueError when int fails. After a successful conversion, use a comparison that includes both 1 and 4.',
        worked: 'Choose ValueError and 1 <= n <= 4.',
        insight: 'The two bad entries got different replies',
        explain:
          'The text "0" becomes an integer outside the allowed range. Empty text raises ValueError during conversion. A successful conversion alone cannot tell you whether the stool has that setting.',
      }),
      pyTask({
        id: 'raise',
        role: 'guide',
        title: 'Signal an impossible weight',
        prompt:
          'A negative weight should raise ValueError. Zero is allowed. The caller catches the error and prints its message. Fill the test and the instruction that reports the problem.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def weight(text):
    n = int(text)
    if {{0}}:
        {{1}}
    return n

def show(text):
    try:
        print(weight(text) + 2)
    except ValueError as error:
        print(error)`,
          slots: [
            { label: 'Impossible weight', options: ['n <= 0', 'n < 0', 'n == 0'] },
            {
              label: 'Signal the problem',
              options: ['return 0', 'raise ValueError("negative")', 'pass'],
            },
          ],
          cases: [
            { label: 'Below zero', run: 'show("-1")', output: 'negative' },
            { label: 'Empty box', run: 'show("0")', output: '2' },
            { label: 'Box and contents', run: 'show("3")', output: '5' },
          ],
          notes: ['The caller adds 2 for the box. pass takes no action.'],
        },
        hint: 'A negative amount must stop the addition in show.',
        guide:
          'Test only values below zero. raise ValueError("negative") sends an exception to the caller. The handler gives that exception the name error.',
        worked: 'Choose n < 0 and raise ValueError("negative").',
        insight: 'The function reported a broken rule',
        explain:
          'The string "-1" converts successfully. The explicit raise prevents the caller from adding 2 to an impossible weight. With zero, the function returns normally and the caller prints the empty box’s weight.',
      }),
      pyTask({
        id: 'duration',
        role: 'challenge',
        title: 'Find a usable recording length',
        prompt:
          'Read attempts in order. A recording must last 1 through 60 minutes. Skip unreadable text and out-of-range numbers. Return the first usable length, or “none” if there is no match.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def duration(entries):
    for text in entries:
        try:
            n = int(text)
            if {{0}}:
                raise ValueError("length")
        except ValueError:
            {{1}}
        else:
            {{2}}
    return "none"`,
          slots: [
            {
              label: 'Invalid length',
              options: ['n < 1 and n > 60', 'n < 1 or n > 60', 'n <= 1 or n >= 60'],
            },
            { label: 'Rejected entry', options: ['break', 'continue'] },
            { label: 'Usable entry', options: ['continue', 'return n'] },
          ],
          cases: [
            { label: 'Lower limit', run: 'print(duration(["?", "0", "1", "2"]))', output: '1' },
            { label: 'Upper limit', run: 'print(duration(["61", "60"]))', output: '60' },
            { label: 'No valid length', run: 'print(duration(["bad", "-2", "90"]))', output: 'none' },
            { label: 'No attempts', run: 'print(duration([]))', output: 'none' },
          ],
        },
        hint: 'An entry can fail in two different places. Both failures should leave the next entry available.',
        guide:
          'A number is invalid below 1 or above 60. Move on after an exception. As soon as one entry clears both tests, leave the function with that number.',
        worked: 'Choose n < 1 or n > 60, then continue, then return n.',
        insight: 'The first valid duration won',
        explain:
          'The same handler catches a conversion error and the ValueError raised by the range check. A valid length reaches else. Returning there preserves the first good value, and the final fallback handles an empty or exhausted list.',
      }),
    ],
    reviews: [
      pyTask({
        id: 'batch',
        title: 'Keep all the usable readings',
        prompt:
          'Count every nonnegative integer in the batch. Skip negative values and unreadable text. A zero counts as a real reading.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def readings(batch):
    good = 0
    for text in batch:
        try:
            n = int(text)
            if {{0}}:
                raise ValueError("low")
        except ValueError:
            {{1}}
        good += 1
    return good`,
          slots: [
            { label: 'Reject a reading', options: ['n <= 0', 'n < 0', 'n > 0'] },
            { label: 'After a rejection', options: ['pass', 'break', 'continue'] },
          ],
          cases: [
            { label: 'Mixed batch', run: 'print(readings(["0", "?", "2", "-1"]))', output: '2' },
            { label: 'Last value good', run: 'print(readings(["-9", "-5", "1"]))', output: '1' },
            { label: 'Only bad text', run: 'print(readings(["bad", ""]))', output: '0' },
          ],
        },
        hint: 'What will happen to good if the handler just does nothing?',
        guide:
          'Raise for numbers below zero. The increment is after the handler, so skip the rest of the current turn on any failure.',
        worked: 'Choose n < 0 and continue.',
        insight: 'Every good reading reached the counter',
        explain:
          'pass would allow the increment to run even after an exception. break would discard the rest of the batch. continue skips just the failed reading and preserves all later chances.',
      }),
      pyTask({
        id: 'reason',
        title: 'Who decides the message?',
        prompt:
          'A ticket function raises a problem and its caller chooses how to display it. Predict the printed message for each request.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def issue(count):
    if count < 1:
        raise ValueError("minimum")
    return count

def desk(count):
    try:
        print(issue(count))
    except ValueError:
        print("choose again")`,
          cases: [
            { label: 'Empty request', run: 'desk(0)', output: 'choose again' },
            { label: 'First valid count', run: 'desk(1)', output: '1' },
          ],
        },
        hint: 'Find the print that executes when the call inside it fails.',
        guide:
          'At zero, issue raises before the outer print can run. The handler has its own message. At 1 the return succeeds.',
        worked: 'Enter choose again and 1.',
        insight: 'You traced the exception to the caller',
        explain:
          'An exception carries information, but raising it does not print that text. The matching handler can display a different message, record the problem or try another value.',
      }),
      pyTask({
        id: 'lost',
        title: 'What survived the failed attempt?',
        prompt:
          'This scanner remembers the most recent good reading and ignores bad text. Predict the final print for each list. None means no successful reading yet.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def last(entries):
    saved = None
    for text in entries:
        try:
            saved = int(text)
        except ValueError:
            pass
    return saved`,
          cases: [
            { label: 'Bad ending', run: 'print(last(["8", "0", "x"]))', output: '0' },
            { label: 'No reading', run: 'print(last(["x"]))', output: 'None' },
          ],
        },
        hint: 'An unsuccessful conversion cannot assign its result to saved.',
        guide:
          'In the first list, 8 is replaced by 0. pass leaves saved alone. In the second list no conversion ever succeeds.',
        worked: 'Enter 0 and None.',
        insight: 'A real zero replaced the earlier reading',
        explain:
          'The assignment happens only when int returns normally. pass takes no action here, so the last successful value survives. None distinguishes a missing reading from a recorded zero.',
      }),
      pyTask({
        id: 'limit',
        title: 'Allow just two attempts',
        prompt:
          'Try at most the first two entries, including any typos. Return the first integer you find in those two, or “stop” if both fail or the list ends.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def limited(entries):
    for text in {{0}}:
        try:
            return int(text)
        except {{1}}:
            continue
    return "stop"`,
          slots: [
            { label: 'Attempts to try', options: ['entries', 'entries[2:]', 'entries[:2]'] },
            { label: 'Failed conversion', options: ['TypeError', 'ValueError'] },
          ],
          cases: [
            { label: 'Too late', run: 'print(limited(["x", "", "4"]))', output: 'stop' },
            { label: 'Second try', run: 'print(limited(["x", "7", "9"]))', output: '7' },
            { label: 'Short list', run: 'print(limited(["0"]))', output: '0' },
          ],
        },
        hint: 'A typo uses one of the two available positions.',
        guide:
          'A slice with a stop of 2 keeps positions 0 and 1. Catch the exception raised when int cannot read a string.',
        worked: 'Choose entries[:2] and ValueError.',
        insight: 'The loop respected the attempt limit',
        explain:
          'Slicing before the loop sets an upper bound on how many entries can reach the conversion. Even a perfectly good value in the third position is too late.',
      }),
    ],
    takeaway:
      'You can distinguish a bad conversion from a broken rule, raise a clear exception and decide whether to retry or stop.',
    bridge: 'How could you use a ready-made function to summarise the readings you accepted?',
    deeper:
      'A retry needs a way to make progress. These loops take the next entry from a finite list. A program that calls input() inside a while loop can ask again, but it also needs a way to stop. Catch only failures that the program can reasonably handle.',
  },
}
