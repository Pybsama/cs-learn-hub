import { topic } from '../../opening'
import { pyTask, type PythonUnit } from '../unit'

export const comprehensions: PythonUnit = {
  concept: topic(
    'p9',
    'p-comprehensions',
    'Building collections',
    ['p-loops', 'p-collections'],
    'Filter and transform items into a list, set or dictionary using a comprehension',
    'The filter in a comprehension checks the new value after it has been transformed',
    'List only the excess kilograms for heavy bags',
    'Build a price lookup that excludes unavailable items',
    'Keep original positions, remove repeated labels and compare map with filter',
  ),
  question: 'Can you keep just the extra kilograms from a row of bags?',
  keywords: 'list dictionary dict set comprehension enumerate unpacking key value map filter duplicates',
  lesson: {
    id: 'p-comprehensions',
    version: 1,
    minutes: 9,
    afterFeedback: {
      id: 'latest',
      reason: 'Check which reading wins when a key appears twice.',
    },
    steps: [
      pyTask({
        id: 'bags',
        role: 'explore',
        title: 'Weigh only the extra kilos',
        prompt:
          'Each bag gets 8 kg free. A list comprehension builds a list from a loop. Choose which bags belong in the list and what amount to record for each. Leave out bags with nothing extra.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def extras(bags):
    amounts = [{{0}} for kg in bags
               if {{1}}]
    print(amounts)`,
          slots: [
            { label: 'Value to record', options: ['kg', '8 - kg', 'kg - 8'] },
            { label: 'Bags to keep', options: ['kg >= 8', 'kg > 8', 'kg < 8'] },
          ],
          cases: [
            { label: 'Three bags', run: 'extras([8, 12, 9])', output: '[4, 1]' },
            { label: 'Travelling light', run: 'extras([3, 7])', output: '[]' },
            { label: 'Two equal bags', run: 'extras([10, 10])', output: '[2, 2]' },
          ],
          notes: [
            'Read the for part first. For each kg, check the if condition, then calculate the value on the left.',
          ],
        },
        hint: 'What should happen to a bag that weighs exactly 8 kg?',
        guide:
          'The 8 kg bag drops out. The 12 kg bag stays in and contributes just 4. Test the original weight before taking away the allowance.',
        worked: 'Choose kg - 8 and kg > 8.',
        insight: 'Each heavy bag gets its own entry',
        explain:
          'The condition sees the original kg. For every weight that passes, the expression on the left gives the new list item. Lists preserve the encounter order and allow repeated amounts.',
      }),
      pyTask({
        id: 'positions',
        role: 'guide',
        title: 'Which seats are empty?',
        prompt:
          'enumerate pairs a position with each item. Seats are numbered from 1 here. Predict the original seat numbers kept by the filter, separated by a space.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `seats = ["Jo", "", "Li", ""]
free = [n for n, name in enumerate(seats, start=1)
        if name == ""]
print(*free)`,
          cases: [{ label: 'Available seats', run: '', output: '2 4' }],
          notes: ['An empty string marks a free seat. print(*free) prints the individual values.'],
        },
        hint: 'When are the seats numbered relative to the filtering?',
        guide:
          'Jo has number 1, so the first empty seat gets 2. Li still takes a number even though the filter leaves Li out.',
        worked: 'Enter 2 4.',
        insight: 'The empty seats keep their original numbers',
        explain:
          'The loop unpacks each pair into n and name. enumerate advances for every seat. The filter chooses which of those existing numbers enter the new list.',
      }),
      pyTask({
        id: 'index',
        role: 'guide',
        title: 'Make a lookup from pairs',
        prompt:
          'Each pair gives a port and its gate. Build a dictionary so the clerk can ask for a port and get its gate. The expression before the colon becomes the key.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def gate(rows, query):
    index = { {{0}}: {{1}}
              for port, number in rows }
    print(index.get(query, "missing"))`,
          slots: [
            { label: 'Lookup key', options: ['number', 'port'] },
            { label: 'Stored value', options: ['number', 'port'] },
          ],
          cases: [
            {
              label: 'Same gate for two ports',
              run: 'gate([("Ash", 2), ("Bay", 2)], "Ash")',
              output: '2',
            },
            { label: 'New lookup', run: 'gate([("Oak", 3), ("Sea", 7)], "Sea")', output: '7' },
            { label: 'Unlisted port', run: 'gate([("Ash", 2)], "Elm")', output: 'missing' },
          ],
        },
        hint: 'Which part of each pair will the clerk already know?',
        guide:
          'Looking up "Ash" should find the entry with "Ash" as the key. Its value needs to be the gate number 2.',
        worked: 'Choose port for the key and number for the value.',
        insight: 'Different keys can share the same gate',
        explain:
          'A dictionary comprehension creates a key and a value for each pair. Several ports can point to the same gate. Reversing the mapping would lose a port when two ports share one gate.',
      }),
      pyTask({
        id: 'stock',
        role: 'challenge',
        title: 'Quote a price from today’s stock',
        prompt:
          'Each row holds an item code, the quantity left and a price in cents as text. The shop sells pairs. Print the cost of two or print sold if fewer than two remain or the item is missing.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def quote(rows, code):
    prices = { {{0}}: {{1}}
               for item, left, cents in rows
               if {{2}} }
    if code in prices:
        print(prices[code] * 2)
    else:
        print("sold")`,
          slots: [
            { label: 'Key', options: ['item', 'cents'] },
            { label: 'Price per item', options: ['cents', 'left', 'int(cents)'] },
            { label: 'Include row', options: ['left > 0', 'left >= 2', 'int(cents) > 0', 'left > 2'] },
          ],
          cases: [
            {
              label: 'Two tins',
              run: 'quote([("tin", 5, "30"), ("cup", 2, "7")], "tin")',
              output: '60',
            },
            { label: 'Just one cup', run: 'quote([("cup", 1, "7")], "cup")', output: 'sold' },
            { label: 'Last pair', run: 'quote([("cup", 2, "7")], "cup")', output: '14' },
            { label: 'Free samples', run: 'quote([("tea", 6, "0")], "tea")', output: '0' },
            { label: 'Unlisted item', run: 'quote([], "jar")', output: 'sold' },
          ],
        },
        hint: 'The code, quantity and price have three different jobs. A free item might still be in stock.',
        guide:
          'The clerk looks things up by item. Multiplying the text "30" by 2 repeats it. You need at least two items for a pair, even when the price is zero.',
        worked: 'Choose item, int(cents) and left >= 2.',
        insight: 'A free item stays on the price list',
        explain:
          'The quantity controls membership and the code selects a price. Converting the cents to an integer makes multiplication count money. The membership test can tell a zero price from a missing item.',
      }),
    ],
    reviews: [
      pyTask({
        id: 'latest',
        title: 'Which reading survives?',
        prompt:
          'A station sends more than one reading. Predict the final values for Bay and Ash and the number of keys, separated by spaces.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `log = [("Bay", 2), ("Ash", 6), ("Bay", 9)]
last = {site: n for site, n in log}
print(last["Bay"], last["Ash"], len(last))`,
          cases: [{ label: 'Station report', run: '', output: '9 6 2' }],
        },
        hint: 'Count distinct names separately from the number of readings.',
        guide:
          'The last row uses Bay again. It writes 9 at the key that held 2. Ash still has a single entry.',
        worked: 'Enter 9 6 2.',
        insight: 'Two sites produce two keys',
        explain:
          'The latest value for a repeated key replaces its old value. To keep every reading, store a list for each site and append to it instead.',
      }),
      pyTask({
        id: 'badges',
        title: 'One badge per crew',
        prompt:
          'Count distinct crew names after removing outside spaces and ignoring case. A set keeps only one copy of each value. Supply the value that belongs inside it.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def badges(names):
    crews = { {{0}} for name in names }
    print(len(crews))`,
          slots: [
            {
              label: 'Name to collect',
              options: ['name', 'name.strip()', 'name.lower()', 'name.strip().lower()'],
            },
          ],
          cases: [
            { label: 'Same crew', run: 'badges(["Bay", " BAY ", "bay"])', output: '1' },
            { label: 'Extra spaces', run: 'badges(["Oak", " Oak "])', output: '1' },
            { label: 'Two crews', run: 'badges(["Elm", "Ash", " ELM"])', output: '2' },
          ],
        },
        hint: 'Look at the differences between "Bay" and " BAY ".',
        guide:
          'Stripping removes the spaces around the second name, but BAY and Bay still differ in letter case. Apply both operations before the set compares the strings.',
        worked: 'Choose name.strip().lower().',
        insight: 'One spelling stands for each crew',
        explain:
          'A set comprehension adds each transformed name once. These examples use simple English names. More varied alphabets may call for casefold() when comparing without case.',
      }),
      pyTask({
        id: 'rows',
        title: 'Number only the finishers',
        prompt:
          'Blank entries mark runners who withdrew. Remove them first, then give the remaining runners places starting at 1, with no gaps.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def rank(names):
    kept = [s for s in names if {{0}}]
    places = [f"{n}-{s}"
              for n, s in enumerate(kept, {{1}})]
    print(" ".join(places))`,
          slots: [
            { label: 'Keep a runner', options: ['s == ""', 's != ""', 'True'] },
            { label: 'First place', options: ['0', '1', '2'] },
          ],
          cases: [
            { label: 'Middle withdrawal', run: 'rank(["Ki", "", "Bo"])', output: '1-Ki 2-Bo' },
            { label: 'First withdrawal', run: 'rank(["", "May"])', output: '1-May' },
          ],
        },
        hint: 'Which list reaches enumerate?',
        guide:
          'When Ki and Bo are the only names in kept, enumerate can give them two consecutive places. Give it the desired starting number.',
        worked: 'Choose s != "" and 1.',
        insight: 'Withdrawals leave no gap in the ranking',
        explain:
          'Filtering before numbering gives each remaining item a new position. Filtering an already numbered sequence would leave a gap where a runner withdrew.',
      }),
      pyTask({
        id: 'map',
        title: 'A filter followed by a map',
        prompt:
          'filter keeps the numbers for which ready is true. map applies double to each survivor. Predict the numbers printed in order with a space between them.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def ready(n):
    return n >= 3

def double(n):
    return n * 2

items = filter(ready, [2, 4, 3, 1])
print(*map(double, items))`,
          cases: [{ label: 'Doubled items', run: '', output: '8 6' }],
        },
        hint: 'Do the numbers get doubled before their size is checked?',
        guide:
          'The original 2 fails the threshold. The next two numbers are 4 and 3. Double those in their original order.',
        worked: 'Enter 8 6.',
        insight: 'You traced selection before transformation',
        explain:
          'This sequence gives the same values as [double(n) for n in data if ready(n)] for the same data. The * unpacks the mapped values into separate arguments before print runs.',
      }),
    ],
    takeaway:
      'You can filter a sequence, keep or change its numbering, and choose a list, set or dictionary for the result.',
    bridge: 'What if you want the first useful result before the whole list is ready?',
    deeper:
      'A comprehension builds the whole collection. Keep the expression short enough that you can still read the loop and filter. A regular for loop may be easier to follow when several branches or error handlers are involved.',
  },
}

export const generators: PythonUnit = {
  concept: topic(
    'p9',
    'p-generators',
    'Generators & iterators',
    ['p-comprehensions', 'p-functions'],
    'Produce one value at a time with yield and predict what a later read will receive',
    'Reading a generator again automatically takes you back to the beginning',
    'Advance a route one stop at a time',
    'Build a running meter that ignores faulty readings and stops on a signal',
    'Restart a sequence, unpack arguments and consume the rest of an iterator',
  ),
  question: 'How does a route remember which stop comes next?',
  keywords: 'generator yield iterator next return lazy evaluation unpacking *args type hints enumerate',
  lesson: {
    id: 'p-generators',
    version: 1,
    minutes: 9,
    afterFeedback: {
      id: 'countdown',
      reason: 'Compare a pause with an early finish in a countdown.',
    },
    steps: [
      pyTask({
        id: 'route',
        role: 'explore',
        title: 'One stop at a time',
        prompt:
          'A generator pauses at yield and gives one value to its caller. Each next asks it to continue. Change the middle line so the route visits Oak after Bay and reaches Sea on the third call.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def stops():
    yield "Bay"
    {{0}}
    yield "Sea"

route = stops()
print(next(route, "end"))
print(next(route, "end"))
print(next(route, "end"))`,
          slots: [{ label: 'At Oak', options: ['return "Oak"', 'pass', 'yield "Oak"'] }],
          cases: [{ label: 'Three calls', run: '', output: 'Bay\nOak\nSea' }],
          notes: ['next(route, "end") uses the word end if the route has no more stops.'],
        },
        hint: 'Watch the third call when you use return on the second line of the route.',
        guide:
          'A return ends the generator. pass gives nothing to the caller. The route needs a pause that delivers Oak and still allows the next call to reach Sea.',
        worked: 'Choose yield "Oak".',
        insight: 'The route resumes at the next line',
        explain:
          'Each yield supplies one stop and saves the place in the function. A return finishes the generator. Even a return with a value supplies no further item to next.',
      }),
      pyTask({
        id: 'rest',
        role: 'guide',
        title: 'What remains after the first call?',
        prompt:
          'One call takes a reading. sum then asks for all remaining readings. Predict the three results, including the final next call. Separate them with spaces.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def readings():
    for n in [3, 5, 8]:
        yield n

stream = readings()
first = next(stream)
rest = sum(stream)
print(first, rest, next(stream, "done"))`,
          cases: [{ label: 'First, sum and last try', run: '', output: '3 13 done' }],
        },
        hint: 'Cross out each number when the caller takes it.',
        guide:
          'The first 3 has already been taken. sum consumes 5 and 8. The final request has a fallback word for an exhausted generator.',
        worked: 'Enter 3 13 done.',
        insight: 'The first reading was counted only once',
        explain:
          'A generator is an iterator, an object that gives you the next item in sequence. Every reader of this same iterator starts where the previous reader left off.',
      }),
      pyTask({
        id: 'running',
        role: 'guide',
        title: 'Keep a running balance',
        prompt:
          'Each delivery changes the balance. Send the new balance after every change, including a withdrawal. The generator remembers its local variable across pauses.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def balances(changes):
    total = 0
    for change in changes:
        {{0}}
        yield {{1}}`,
          slots: [
            {
              label: 'Update the balance',
              options: ['total = change', 'total += change', 'total += 1'],
            },
            { label: 'Value to send', options: ['change', 'total', 'total + change'] },
          ],
          cases: [
            { label: 'Two deliveries', run: 'print(list(balances([2, 3])))', output: '[2, 5]' },
            { label: 'Withdrawal', run: 'print(list(balances([6, -4, 1])))', output: '[6, 2, 3]' },
          ],
          notes: ['list asks a generator for every remaining value and stores them in order.'],
        },
        hint: 'Does a new change replace the whole balance?',
        guide:
          'After a delivery of 6, subtracting 4 should leave 2. Add the signed change to the previous balance once, then send the result.',
        worked: 'Choose total += change and total.',
        insight: 'The generator kept its balance between turns',
        explain:
          'The total starts at zero once per generator. At each yield it pauses with the updated amount still available for the next turn.',
      }),
      pyTask({
        id: 'meter',
        role: 'challenge',
        title: 'Build a meter for a noisy sensor',
        prompt:
          'Send an initial zero, then a running total after every positive reading. Skip negative readings entirely. A zero in the input ends the session, even if more readings follow.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def meter(readings):
    total = 0
    yield total
    for n in readings:
        if n == 0:
            {{0}}
        if n < 0:
            {{1}}
        total += n
        {{2}} total`,
          slots: [
            { label: 'Zero reading', options: ['continue', 'break', 'pass'] },
            { label: 'Negative reading', options: ['break', 'pass', 'continue'] },
            { label: 'After a positive reading', options: ['yield', 'return'] },
          ],
          cases: [
            { label: 'Fault and recovery', run: 'print(list(meter([2, -1, 5])))', output: '[0, 2, 7]' },
            { label: 'End signal', run: 'print(list(meter([3, 0, 8])))', output: '[0, 3]' },
            { label: 'End at once', run: 'print(list(meter([0, 6])))', output: '[0]' },
            { label: 'Silent sensor', run: 'print(list(meter([])))', output: '[0]' },
          ],
        },
        hint: 'One signal ends the whole loop. A different signal only ends the current turn.',
        guide:
          'After −1, the 5 must still arrive and add to 2. After zero, an 8 must never arrive. Sending the total should pause the generator ready for more readings.',
        worked: 'Choose break, continue and yield.',
        insight: 'The meter knows when to pause, skip and stop',
        explain:
          'break leaves the loop on zero. continue skips both addition and output for a negative reading. Each yield preserves the accumulated total for the next request.',
      }),
    ],
    reviews: [
      pyTask({
        id: 'countdown',
        title: 'Cut the countdown short',
        prompt:
          'This generator sometimes finishes before the next number. Predict the two values requested and then the fallback word, with spaces between them.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def count():
    for n in [4, 3, 2, 1]:
        if n == 2:
            return
        yield n

clock = count()
print(next(clock), next(clock), next(clock, "stop"))`,
          cases: [{ label: 'Three requests', run: '', output: '4 3 stop' }],
        },
        hint: 'Which statement comes first on the turn where n is 2?',
        guide:
          'The generator sends 4 and 3. At 2 it reaches return before yield, so the third next call needs its default.',
        worked: 'Enter 4 3 stop.',
        insight: 'The exit happens before the next pause',
        explain:
          'A bare return finishes the generator. Any further call with a default gets that default. A call without one would raise StopIteration.',
      }),
      pyTask({
        id: 'restart',
        title: 'Replay the first sound',
        prompt:
          'The first sound has already been played. Play that same first sound a second time, then let the original track continue with its second sound.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def sounds():
    yield "tap"
    yield "ring"
    yield "buzz"

track = sounds()
first = next(track)
again = {{0}}
print(first, again, next(track))`,
          slots: [{ label: 'Replay', options: ['next(track, "tap")', 'next(sounds())', 'first'] }],
          cases: [{ label: 'Sound check', run: '', output: 'tap tap ring' }],
        },
        hint: 'Which choice asks a completely new generator for its first item?',
        guide:
          'Calling sounds() creates an independent track. A default on next is only used after a track ends.',
        worked: 'Choose next(sounds()) or use first, the saved sound.',
        insight: 'The original track kept its place',
        explain:
          'You can play back the saved value or use a new generator for the replay. Both choices leave track untouched. Its next item is still ring when print runs.',
      }),
      pyTask({
        id: 'unpack',
        title: 'Pass the readings one at a time',
        prompt:
          'The star in *values collects positional arguments into a tuple. Pass the numbers in a list as separate arguments. Then send the square of each number.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def squares(*values):
    for n in values:
        yield {{0}}

def show(data):
    print(list(squares({{1}})))`,
          slots: [
            { label: 'Value to send', options: ['n + n', 'n * n', 'n'] },
            { label: 'How to call squares', options: ['data', '*data'] },
          ],
          cases: [
            { label: 'Three values', run: 'show([2, 3, 5])', output: '[4, 9, 25]' },
            { label: 'No arguments', run: 'show([])', output: '[]' },
          ],
          notes: ['In a call, * before a collection unpacks its items as separate arguments.'],
        },
        hint: 'Passing a list directly gives the function one argument, even if the list is empty.',
        guide:
          'squares(*[2, 3, 5]) calls the function with three numbers. The square of 3 is 3 times 3, which distinguishes squaring from doubling.',
        worked: 'Choose n * n and *data.',
        insight: 'The star works in both directions',
        explain:
          'The call unpacks data. The definition gathers those arguments into values. Each yield works with one number, and an empty list supplies no arguments.',
      }),
      pyTask({
        id: 'hints',
        title: 'Do type hints convert the readings?',
        prompt:
          'The function says it expects an integer. One caller passes text anyway. Predict the first result from each generator.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def labels(n: int):
    yield n * 2`,
          cases: [
            { label: 'Number', run: 'print(next(labels(6)))', output: '12' },
            { label: 'Text', run: 'print(next(labels("6")))', output: '66' },
          ],
          notes: ['The annotation n: int describes what type the caller should pass.'],
        },
        hint: 'Look for a call to int that would actually perform a conversion.',
        guide:
          'Python does the multiplication using the value it received. Multiplying the string "6" by two repeats its characters.',
        worked: 'Enter 12 and 66.',
        insight: 'The annotation left the value alone',
        explain:
          'A type checker can warn you about the text argument, but the annotation alone does not enforce or convert types at runtime. Use int explicitly if conversion is part of your program.',
      }),
    ],
    takeaway:
      'You can pause a generator, consume just the values you need and remember which items are still available.',
    bridge: 'How could you turn a stream of readings into a small program you can test?',
    deeper:
      'A generator expression such as (n * 2 for n in data) produces results as a caller asks for them. Passing it to list saves all those results at once. For a long stream, a loop can process each item without keeping the entire output in memory.',
  },
}
