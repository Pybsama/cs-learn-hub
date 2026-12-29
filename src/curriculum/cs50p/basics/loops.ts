import { topic } from '../../opening'
import { task } from '../../task'
import { pyTask, type PythonUnit } from '../unit'

export const loops: PythonUnit = {
  concept: topic(
    'p2',
    'p-loops',
    'Repeating & stopping',
    ['p-logic'],
    'Choose loop bounds and decide when to skip one item or stop',
    'Skipping the current item also ends the loop',
    'Give each rider a number and trace when boarding stops',
    'Count large parcels before the end marker in a shipment',
    'Reverse a count, time a print and follow a changing loop condition',
  ),
  question: 'How can you skip a rider without closing the whole queue?',
  keywords:
    'loop iteration for while range counter break continue stop step sum accumulator indentation',
  lesson: {
    id: 'p-loops',
    version: 1,
    minutes: 8,
    afterFeedback: {
      id: 'repairs',
      reason: 'Try a list of repairs. Which jobs can you skip and which signal ends the day?',
    },
    steps: [
      task({
        id: 'queue',
        role: 'explore',
        title: 'Continue the boarding numbers',
        prompt:
          'Riders 1 to 3 have boarded. Print 4, 5, 6, 7 and 8 for the next five. A for loop gives the name i to each number in range. Change the numbers and step through the loop.',
        activity: {
          kind: 'pyLoop',
          mode: 'edit',
          body: 'print',
          starter: 'out 5',
          sample: 'out 4, 9',
          output: '4 5 6 7 8',
        },
        action: 'Check the queue',
        hint: 'The first rider needs number 4. Does a single number in range choose where the count starts?',
        guide:
          'range(5) gives 0 through 4. With two numbers, the first is the start and the second is where to stop. Python leaves the stop out.',
        worked: 'Enter 4, 9 inside range.',
        insight: 'Five turns, five boarding numbers',
        explain:
          'range(4, 9) gives 4 through 8. On each turn, Python runs the indented print with a new value of i. Here the trace shows each new line as a space.',
      }),
      pyTask({
        id: 'chairs',
        role: 'guide',
        title: 'Stop when either supply runs out',
        prompt:
          'A while loop repeats as long as its test stays true. One rider takes one seat each turn. Predict the riders still waiting and the seats still free, separated by a space.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def board(waiting, seats):
    while waiting > 0 and seats > 0:
        waiting = waiting - 1
        seats = seats - 1
    print(waiting, seats)`,
          cases: [
            { label: 'Small boat', run: 'board(5, 2)', output: '3 0' },
            { label: 'Last run', run: 'board(1, 4)', output: '0 3' },
            { label: 'Nobody waiting', run: 'board(0, 2)', output: '0 2' },
          ],
        },
        hint: 'Cross out one rider and one seat together. Stop when you cannot cross out a pair.',
        guide:
          'The small boat starts with 5 waiting and 2 seats. After one turn that becomes 4 and 1. The next turn fills the boat. A false test at the start means no turns at all.',
        worked: 'Enter 3 0, then 0 3, then 0 2.',
        insight: 'The loop checked before every turn',
        explain:
          'The two indented assignments run together. When either number reaches zero, the test fails. The print is lined up with while, so it runs once after the loop, including when the loop takes no turns.',
      }),
      pyTask({
        id: 'scanner',
        role: 'guide',
        title: 'One empty ticket',
        prompt:
          'A list keeps ticket counts in order inside square brackets. A zero marks an empty slot. Try break and continue. Skip just the empty slot and add the rest.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def total(tickets):
    count = 0
    for n in tickets:
        if n == 0:
            {{0}}
        count += n
    return count`,
          slots: [{ label: 'At an empty slot', options: ['break', 'continue'] }],
          cases: [
            { label: 'Empty middle', run: 'print(total([2, 0, 3]))', output: '5' },
            { label: 'Empty start', run: 'print(total([0, 4]))', output: '4' },
            { label: 'No gap', run: 'print(total([2, 1]))', output: '3' },
          ],
          notes: ['count += n adds n to the current count.'],
        },
        hint: 'Does the scanner reach the 3 after the empty slot?',
        guide:
          'Use break to leave the loop. Use continue to skip the rest of the current turn and ask for the next item.',
        worked: 'Choose continue.',
        insight: 'The scanner kept going after the gap',
        explain:
          'The for loop takes one number at a time from the list. With continue, a zero skips the addition and the next ticket still gets a turn. With break, the remaining tickets never reach the scanner.',
      }),
      pyTask({
        id: 'cargo',
        role: 'challenge',
        title: 'Count the heavy parcels',
        prompt:
          'A zero ends the shipment, even if more numbers follow. Skip light parcels and return the count of those weighing at least 3 kg.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def heavy(weights):
    count = 0
    for kg in weights:
        if kg == 0:
            {{0}}
        if kg < 3:
            {{1}}
        {{2}}
    return count`,
          slots: [
            { label: 'End marker', options: ['continue', 'break'] },
            { label: 'Light parcel', options: ['break', 'continue'] },
            { label: 'Heavy parcel', options: ['count += kg', 'count = 1', 'count += 1'] },
          ],
          cases: [
            { label: 'Mixed shipment', run: 'print(heavy([2, 3, 5, 0, 6]))', output: '2' },
            { label: 'Marker first', run: 'print(heavy([0, 8]))', output: '0' },
            { label: 'No marker', run: 'print(heavy([4, 1, 3]))', output: '2' },
            { label: 'Only light parcels', run: 'print(heavy([2, 1]))', output: '0' },
          ],
        },
        hint: 'An end marker and a light parcel both add zero to the count. What happens to the next parcel in each case?',
        guide:
          'End the loop at zero. Skip just one turn for a light parcel. A parcel of 5 kg adds one parcel to the count.',
        worked: 'Choose break, continue and count += 1.',
        insight: 'You counted the right parcels',
        explain:
          'The mixed shipment skips 2, counts 3 and 5, then stops at 0. The 6 belongs to the next shipment. Adding the weights instead would give 8, the total mass of the two heavy parcels.',
      }),
    ],
    reviews: [
      task({
        id: 'countdown',
        title: 'Count down to the start',
        prompt:
          'Show 9, 6 and 3, then print “go” once. A third number in range sets the change each turn. Choose that change and decide where the final print belongs.',
        activity: {
          kind: 'pyLoop',
          mode: 'edit',
          body: 'end',
          starter: 'in 3, 10, 3',
          sample: 'out 9, 0, -3',
          output: '9 6 3 go',
        },
        action: 'Test the countdown',
        hint: 'Start at the largest number and make each step smaller by three.',
        guide:
          'A step of -3 takes you from 9 to 6 to 3. Exclude 0 and put the last print at the same indentation as for.',
        worked: 'Enter 9, 0, -3 and choose After the loop.',
        insight: 'One starting signal followed the count',
        explain:
          'When counting down, range takes values greater than its stop. Stops of 0, 1 or 2 all give the same countdown here. Putting the final print inside the loop would send three starting signals.',
      }),
      task({
        id: 'prices',
        title: 'Show each running total',
        prompt:
          'Add the prices 1, 4 and 7 in order. Print the new total every time, so the customer sees 1, 5 and 12. The line total += i adds the current price.',
        activity: {
          kind: 'pyLoop',
          mode: 'edit',
          body: 'sum',
          starter: 'out 1, 7, 3',
          sample: 'in 1, 8, 3',
          output: '1 5 12',
          items: [1, 4, 7],
        },
        action: 'Check the display',
        hint: 'The price and the running total are different numbers. Look at both columns in the trace.',
        guide:
          'Keep the step at 3. Set the stop just past 7 so the last price is included. The print should run as often as the addition.',
        worked: 'Enter 1, 8, 3 and choose Inside the loop.',
        insight: 'Each addition reached the display',
        explain:
          'The loop visits prices 1, 4 and 7. The total starts at 0 and keeps its value across turns. An indented print after the addition shows the total so far.',
      }),
      pyTask({
        id: 'fold',
        title: 'Fold a strip in half',
        prompt:
          'A paper strip starts 16 units long. Each fold halves its length. The // operator gives a whole-number quotient here. Predict the final length and the number of folds.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `length = 16
folds = 0
while length > 3:
    length = length // 2
    folds += 1
print(length, folds)`,
          cases: [{ label: 'Length and folds', run: '', output: '2 3' }],
        },
        hint: 'The test happens before folding. A length of 4 still passes it.',
        guide:
          'The first fold gives 8. The second gives 4. At each step compare the new length with 3 before deciding whether to fold again.',
        worked: 'Enter 2 3.',
        insight: 'You found the first failing test',
        explain:
          'After three turns the length is 2. Python checks 2 > 3, finds it false and leaves the loop. A loop can stop after crossing a threshold without landing exactly on it.',
      }),
      pyTask({
        id: 'repairs',
        title: 'Read the repair list',
        prompt:
          'A mechanic skips jobs marked “done” and finishes work at “close”. Each other job takes 5 minutes. Return the total work time before closing.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def minutes(jobs):
    time = 0
    for job in jobs:
        if job == "done":
            {{0}}
        if job == "close":
            {{1}}
        time += 5
    return time`,
          slots: [
            { label: 'Finished job', options: ['break', 'continue'] },
            { label: 'Closing time', options: ['continue', 'break'] },
          ],
          cases: [
            { label: 'Busy day', run: 'print(minutes(["done", "fix", "close", "fix"]))', output: '5' },
            { label: 'Already closed', run: 'print(minutes(["close", "fix"]))', output: '0' },
            { label: 'Two jobs', run: 'print(minutes(["fix", "done", "fit"]))', output: '10' },
          ],
        },
        hint: 'Which word makes all later entries irrelevant?',
        guide:
          'Skip one turn when a job is done. Leave the loop completely at closing time, before adding the next 5 minutes.',
        worked: 'Choose continue for “done” and break for “close”.',
        insight: 'The mechanic stopped at closing time',
        explain:
          'A completed job costs no new time but leaves later jobs in the queue. A closing marker makes every entry after it irrelevant to the day’s total.',
      }),
    ],
    takeaway:
      'You can repeat a block for a range or list, stop when a condition changes and skip one turn without losing the rest.',
    bridge: 'How could you keep a separate count for each kind of parcel?',
    deeper:
      'A for loop requests the next item until there are none left. A while loop tests a condition before each turn. Make sure a while loop can reach a false condition or a break, even when a continue skips part of its body.',
  },
}

export const collections: PythonUnit = {
  concept: topic(
    'p2',
    'p-collections',
    'Lists & dictionaries',
    ['p-loops'],
    'Look up items by position or key and update a separate total for each key',
    'A repeated key creates another dictionary entry',
    'Read a route and follow repeated stops to their fares',
    'Accumulate shared supplies across teams and collections',
    'Copy a list, slice a route and distinguish missing data from zero',
  ),
  question: 'How do you keep the total for a stop that appears twice?',
  keywords: 'collections list dict dictionary key index indexing len get None append slice copy alias',
  lesson: {
    id: 'p-collections',
    version: 1,
    minutes: 9,
    afterFeedback: {
      id: 'counts',
      reason: 'Try counting visits instead of quantities when the same name comes back.',
    },
    steps: [
      pyTask({
        id: 'last',
        role: 'explore',
        title: 'Find the last stop',
        prompt:
          'A route is a list. Python numbers its positions from 0 and len(stops) counts the stops. Find the last one on both routes. Try more than one way.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def last(stops):
    return stops[{{0}}]`,
          slots: [{ label: 'Position', options: ['len(stops)', '0', 'len(stops) - 1', '-1'] }],
          cases: [
            { label: 'River route', run: 'print(last(["Ash", "Bay", "Elm"]))', output: 'Elm' },
            { label: 'Short route', run: 'print(last(["Oak"]))', output: 'Oak' },
          ],
        },
        hint: 'How many stops are there, and what number belongs to the first one?',
        guide:
          'The three positions are 0, 1 and 2. Subtract one from the count to reach 2. A negative position counts from the end, starting at -1.',
        worked: 'Choose len(stops) - 1 or -1.',
        insight: 'The last position is one below the count',
        explain:
          'Both choices reach the last element of a nonempty list. Asking for stops[len(stops)] goes one place too far and raises IndexError. An empty list has no last element.',
      }),
      task({
        id: 'stretch',
        role: 'guide',
        title: 'Show a shorter route',
        prompt:
          'Show only Bay, Oak and Inn from this six-stop list. Edit the slice inside the brackets. A slice takes a run of items, using start:stop and leaving the stop out.',
        activity: {
          kind: 'pyData',
          mode: 'slice',
          values: ['Elm', 'Bay', 'Oak', 'Inn', 'Fox', 'Ash'],
          starter: '0:3',
          sample: '1:4',
          goal: 'Bay Oak Inn',
        },
        action: 'Check the route',
        hint: 'Bay is the second name, at position 1.',
        guide: 'Inn has position 3 and Fox has position 4. Start at Bay and stop just before Fox.',
        worked: 'Enter 1:4. The slice 1:-2 also stops just before Fox.',
        insight: 'The slice kept the original order',
        explain:
          'The slice selects positions 1, 2 and 3. It makes a new list with those items. The original six-stop route stays available.',
      }),
      pyTask({
        id: 'fares',
        role: 'guide',
        title: 'Use a stop name as a key',
        prompt:
          'A dictionary pairs each key with a value. Here each stop name is a key for its fare. Predict the total cost of every visit in each list, including repeats.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `fare = {"Bay": 3, "Oak": 5}

def cost(route):
    total = 0
    for stop in route:
        total += fare[stop]
    return total`,
          cases: [
            { label: 'Return to Bay', run: 'print(cost(["Bay", "Oak", "Bay"]))', output: '11' },
            { label: 'No stops', run: 'print(cost([]))', output: '0' },
          ],
        },
        hint: 'The list picks the order. The dictionary supplies the price each time.',
        guide:
          'The first route looks up 3 for Bay and 5 for Oak. The last stop looks up Bay again. The empty list takes no turns.',
        worked: 'Enter 11 and 0.',
        insight: 'A repeated key can be read twice',
        explain:
          'The route can contain Bay as often as needed. The dictionary has a single entry for Bay. Every lookup of that key adds the same fare until the entry changes.',
      }),
      task({
        id: 'docks',
        role: 'guide',
        title: 'Keep a tally by stop',
        prompt:
          'Each log row gives a stop, a boat and the number of bags. Track the bags per stop. Step to row 3 and check whether Bay still remembers its first delivery.',
        activity: {
          kind: 'pyData',
          mode: 'ledger',
          columns: ['stop', 'boat', 'bags'],
          rows: [
            ['Bay', 'Orca', 3],
            ['Oak', 'Orca', 1],
            ['Bay', 'Tern', 2],
          ],
          starter: '0 zero n',
          sample: '0 get n',
          goal: { Bay: 5, Oak: 1 },
        },
        action: 'Test the tally',
        hint: 'A new stop needs a starting value. A returning stop needs its earlier value.',
        guide:
          'The dictionary d starts empty. d.get(key, 0) gives the previous amount for that key, or 0 if the key is absent. Add the bags from this row.',
        worked: 'Choose stop, d.get(key, 0) and bags.',
        insight: 'Bay kept both deliveries',
        explain:
          'A dictionary assignment replaces the value for a key. At the second Bay row, reading the old 3 before adding 2 lets the program store 5. Starting over at zero would lose the first three bags.',
      }),
      pyTask({
        id: 'supplies',
        role: 'challenge',
        title: 'Share the workshop supplies',
        prompt:
          'Each row lists a team, a supply and a quantity. Add up each kind of supply across all teams. Return the requested total, or 0 if the supply never arrived.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def stock(rows, wanted):
    counts = {}
    for team, item, qty in rows:
        key = {{0}}
        old = {{1}}
        counts[key] = {{2}}
    return counts.get(wanted, 0)`,
          slots: [
            { label: 'Group by', options: ['team', 'item'] },
            { label: 'Previous supply', options: ['0', 'counts[key]', 'counts.get(key, 0)'] },
            { label: 'New total', options: ['old + 1', 'old + qty', 'qty'] },
          ],
          cases: [
            {
              label: 'Shared tool',
              run: 'print(stock([["A", "pen", 2], ["B", "pen", 4]], "pen"))',
              output: '6',
            },
            {
              label: 'Two supplies',
              run: 'print(stock([["A", "pen", 5], ["A", "pin", 3]], "pin"))',
              output: '3',
            },
            { label: 'Missing supply', run: 'print(stock([["A", "pin", 2]], "pen"))', output: '0' },
          ],
        },
        hint: 'Which word must be the same for two rows to contribute to the same total?',
        guide:
          'Use the supply name as the key. When it first appears, begin with zero. On every visit, add the amount on that row to the total so far.',
        worked: 'Choose item, counts.get(key, 0) and old + qty.',
        insight: 'Two teams contributed to one total',
        explain:
          'Both pen deliveries use the key "pen". The second reads the first 2 and adds 4. A pin has a different key even when the same team supplied it. The final get returns 0 when no row matches.',
      }),
    ],
    reviews: [
      pyTask({
        id: 'copy',
        title: 'Keep a spare packing list',
        prompt:
          'append adds one item to a list. Predict the lengths of the original, the second name for it and the separate copy, in that order.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `kit = ["rope", "lamp"]
shared = kit
spare = kit[:]
shared.append("map")
print(len(kit), len(shared), len(spare))`,
          cases: [{ label: 'Three lengths', run: '', output: '3 3 2' }],
        },
        hint: 'Which assignment uses a slice to make a new list?',
        guide:
          'shared and kit name the same list. The slice kit[:] takes every item into a new list before the map is added.',
        worked: 'Enter 3 3 2.',
        insight: 'Two names shared the same edit',
        explain:
          'append changes the existing list. Both kit and shared see that change. The slice made a shallow copy with its own list of two items. If an item were itself a list, both copies would still refer to that inner list.',
      }),
      task({
        id: 'express',
        title: 'Skip alternate stations',
        prompt:
          'An express service calls at Elm, Bay and Ash. Select those stops with one slice. A third number sets the step between positions.',
        activity: {
          kind: 'pyData',
          mode: 'slice',
          values: ['Elm', 'Sky', 'Bay', 'Inn', 'Ash', 'Sun'],
          starter: '0:3',
          sample: '::2',
          goal: 'Elm Bay Ash',
        },
        action: 'Check the express',
        hint: 'Compare the positions of Elm, Bay and Ash.',
        guide:
          'Visit positions 0, 2 and 4. With a positive step you can leave start and stop empty to cover the whole list.',
        worked: 'Enter ::2 or 0:6:2.',
        insight: 'One step selected three stations',
        explain:
          'The final part of start:stop:step changes the position by two each time. Starting at 1 instead would select Sky, Inn and Sun.',
      }),
      task({
        id: 'counts',
        title: 'Count trips by driver',
        prompt:
          'Each row is one trip and shows how many boxes it carried. Count trips per driver across all routes, even when the same driver returns.',
        activity: {
          kind: 'pyData',
          mode: 'ledger',
          columns: ['route', 'driver', 'boxes'],
          rows: [
            ['Hill', 'Jo', 4],
            ['Lake', 'Ada', 2],
            ['Lake', 'Jo', 1],
            ['Hill', 'Jo', 3],
          ],
          starter: '0 zero n',
          sample: '1 get 1',
          goal: { Jo: 3, Ada: 1 },
        },
        action: 'Check trip counts',
        hint: 'Would carrying four boxes count as four trips?',
        guide:
          'Use the driver’s name as the key. Read the earlier count if present and add one for this row.',
        worked: 'Choose driver, d.get(key, 0) and 1.',
        insight: 'Each row added one trip',
        explain:
          'Jo appears three times across two routes. Adding the boxes would give eight, while the trip counter records three. Ada appears once.',
      }),
      pyTask({
        id: 'unknown',
        title: 'Did the counter report zero?',
        prompt:
          'A recorded zero means the counter worked. A missing name means there was no report. get(key) returns None when the key is absent. Preserve the difference.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `counts = {"A": 0, "B": 7}

def display(key):
    value = {{0}}
    if {{1}}:
        return "unknown"
    return value`,
          slots: [
            {
              label: 'Look up a counter',
              options: ['counts.get(key, 0)', 'counts.get(key)', 'counts[key]'],
            },
            { label: 'No report', options: ['value == 0', 'value is None', 'not value'] },
          ],
          cases: [
            { label: 'Quiet counter', run: 'print(display("A"))', output: '0' },
            { label: 'Busy counter', run: 'print(display("B"))', output: '7' },
            { label: 'Absent counter', run: 'print(display("C"))', output: 'unknown' },
          ],
        },
        hint: 'A missing key and the number 0 need different values.',
        guide:
          'Use get without a numeric fallback. Check specifically for None. In a condition, both zero and None act false.',
        worked: 'Choose counts.get(key) and value is None.',
        insight: 'Zero and missing stayed distinct',
        explain:
          'The dictionary has a real entry for A. A test such as not value would label both zero and None as unknown. Testing for None alone preserves the recorded zero.',
      }),
    ],
    takeaway:
      'You can take a slice of a list, read a value by key and keep a separate running total for each key.',
    bridge: 'What happens when you ask for a key or a position that is missing?',
    deeper:
      'Lists preserve order and allow repeated items. A dictionary has one value per key. The expression d[key] raises KeyError for a missing key. Using d.get(key, fallback) gives a value for that lookup without adding an entry. Assignment stores the new value.',
  },
}
