import { topic } from '../../opening'
import { pyTask, type PythonUnit } from '../unit'

export const variables: PythonUnit = {
  concept: topic(
    'p0',
    'p-variables',
    'Names, text & numbers',
    [],
    'Trace assignments and convert text before calculating with it',
    'Putting a variable name in quotes retrieves its value',
    'Put a ferry name on a departure board',
    'Keep a carriage code intact while adding a group of passengers',
    'Trace a swap, tidy a label and measure lengths from text',
  ),
  question: 'How can the board say “boat” when the ferry is called Orca?',
  keywords:
    'variables assignment input print str strings text integer int float numbers plus conversion strip',
  lesson: {
    id: 'p-variables',
    version: 1,
    minutes: 6,
    afterFeedback: {
      id: 'ribbon',
      reason: 'Try a measurement with a decimal point. Which details must survive the calculation?',
    },
    steps: [
      pyTask({
        id: 'boat',
        role: 'explore',
        title: 'What is the ferry called?',
        prompt: 'The board says “boat”. Change what goes inside print() to show the ferry’s name, Orca.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `boat = "Orca"
print({{0}})`,
          slots: [{ label: 'What to print', options: ['"boat"', 'boat', '"ferry"'] }],
          cases: [{ label: 'Departure board', run: '', output: 'Orca' }],
        },
        action: 'Check the board',
        hint: 'Watch what happens when you take away the quotation marks.',
        guide:
          'The first line gives the name boat to the text "Orca". With quotes, "boat" means the four letters b, o, a, t.',
        worked: 'Choose boat, without quotes.',
        insight: 'The board reads the stored name',
        explain:
          'A variable is a name for a value. The = sign assigns the value on the right to the name on the left. print(boat) looks up that name and displays its value. If you rename the ferry on line one, the same print line will still work.',
      }),
      pyTask({
        id: 'boarding',
        role: 'guide',
        title: 'Count the next arrivals',
        prompt:
          'Python reads these lines from top to bottom. The crew saves the count, then three more people board. Enter the two printed numbers with a space between them.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `aboard = 8
before = aboard
aboard = aboard + 3
print(before, aboard)`,
          cases: [{ label: 'Old and new counts', run: '', output: '8 11' }],
        },
        hint: 'Write down the number that aboard means when Python reaches the second line.',
        guide:
          'before gets 8. On the next line, Python adds 3 to the current 8, then assigns the result to aboard. Which name changed?',
        worked: 'Enter 8 11.',
        insight: 'You kept the earlier count',
        explain:
          'Assigning a new value to aboard leaves before at 8. The comma in print(before, aboard) separates two values. Python puts a space between them by default.',
      }),
      pyTask({
        id: 'till',
        role: 'guide',
        title: 'Six tickets or forty-two?',
        prompt:
          'The two ticket machines send text, just as Python’s input() does. Try the + sign with text, then turn the digits into whole numbers so the till prints their sum.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `left = "4"
right = "2"
print({{0}})`,
          slots: [
            {
              label: 'Total tickets',
              options: ['left + right', 'int(left + right)', 'int(left) + int(right)'],
            },
          ],
          cases: [{ label: 'Both machines', run: '', output: '6' }],
        },
        hint: 'Does + get the two numbers, or two pieces of text?',
        guide:
          'A string is text in quotes. For strings, + joins characters. int("4") produces the integer 4. Convert each side before using +.',
        worked: 'Choose int(left) + int(right).',
        insight: 'You changed what + does',
        explain:
          'Joining "4" and "2" gives "42". Converting that result gives the number 42. Converting each string first makes + add 4 and 2 instead.',
      }),
      pyTask({
        id: 'carriage',
        role: 'challenge',
        title: 'Print a train reservation',
        prompt:
          'A group of two adds one traveller. Print the carriage code exactly as booked, including both leading zeros, followed by the new group size.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `car = "007"
group = "2"
extra = "1"
print({{0}}, {{1}})`,
          slots: [
            { label: 'Carriage', options: ['int(car)', '"car"', 'car'] },
            {
              label: 'Party size',
              options: ['group + extra', 'int(group) + int(extra)', 'int(group + extra)'],
            },
          ],
          cases: [{ label: 'Reservation', run: '', output: '007 3' }],
        },
        hint: 'Only one part of the reservation needs arithmetic.',
        guide:
          'Compare "007" with the number 7. Which one remembers the zeros? Then decide whether to convert the group sizes before or after combining them.',
        worked: 'Choose car and int(group) + int(extra).',
        insight: 'A code can look like a number',
        explain:
          'The string "007" preserves all three characters. For the group size, the values 2 and 1 count people, so integer addition gives 3.',
      }),
    ],
    reviews: [
      pyTask({
        id: 'swap',
        title: 'Trade two radio channels',
        prompt:
          'A crew wants to swap the channels used by two teams. Predict what the attempted swap prints, with a space between the names.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `east = "Red"
west = "Blue"
east = west
west = east
print(east, west)`,
          cases: [{ label: 'East and west', run: '', output: 'Blue Blue' }],
        },
        hint: 'Follow the names one assignment at a time.',
        guide:
          'After east = west, both names refer to "Blue". Look up east at the moment the next line runs.',
        worked: 'Enter Blue Blue.',
        insight: 'The first assignment lost a channel',
        explain:
          'Python reads the current value of east on the fourth line. To keep the original Red, save it under another name before changing east, or assign both names at once with east, west = west, east.',
      }),
      pyTask({
        id: 'stamps',
        title: 'Make a strip of stamps',
        prompt:
          'Multiplying a string by a whole number repeats its characters. Predict the two values printed here. Keep the space that separates them.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `stamp = "05"
print(stamp * 2, int(stamp) * 2)`,
          cases: [{ label: 'Strip and total', run: '', output: '0505 10' }],
        },
        hint: 'Which side still holds two characters?',
        guide:
          'Repeat the entire string "05" twice. On the other side, read "05" as the number 5 before doubling it.',
        worked: 'Enter 0505 10.',
        insight: 'The same symbol did two jobs',
        explain:
          'The type of each value determines how Python uses *. Repeating text keeps the leading zero in each copy. Multiplying an integer computes a product.',
      }),
      pyTask({
        id: 'ribbon',
        title: 'Measure two ribbons',
        prompt:
          'Each ribbon’s length is written as text. Use float() to read a number with a decimal point. Print the length of two ribbons followed by the unit m.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `label = "1.25"
length = {{0}}
print({{1}}, "m")`,
          slots: [
            { label: 'Read the label', options: ['label', 'float(label)', 'int(label)'] },
            { label: 'Length for the pair', options: ['length', 'length * 2', 'length / 2'] },
          ],
          cases: [{ label: 'Ribbon reel', run: '', output: '2.5 m' }],
        },
        hint: 'The decimal point matters to the length.',
        guide:
          'float("1.25") gives a number that you can multiply. Leaving the length as text makes * repeat the whole label.',
        worked: 'Choose float(label) and length * 2.',
        insight: 'You kept the fraction',
        explain:
          'int cannot read a decimal point in a string. float handles the fractional length, so doubling 1.25 metres gives 2.5 metres.',
      }),
      pyTask({
        id: 'badge',
        title: 'Tidy the crew badge',
        prompt:
          'strip() removes spaces at both ends of a string. upper() changes letters to capitals. Print the name in capitals with the space between the two words intact.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `name = "  sea fox  "
badge = {{0}}
print("[" + badge + "]")`,
          slots: [
            {
              label: 'Badge text',
              options: ['name.upper()', 'name.strip()', 'name.strip().upper()', 'name.upper().strip()'],
            },
          ],
          cases: [{ label: 'Badge frame', run: '', output: '[SEA FOX]' }],
        },
        hint: 'The brackets make extra spaces visible.',
        guide:
          'Try each operation on its own. You can put a second operation after the first one, using a dot.',
        worked: 'Choose name.strip().upper() or name.upper().strip().',
        insight: 'You combined two text operations',
        explain:
          'Each method returns a new string. Either order works for this name because changing the letters leaves the outer spaces alone, and trimming the ends keeps the space in the middle.',
      }),
    ],
    takeaway:
      'You can trace what a name holds, keep a code as text and convert a quantity before doing arithmetic.',
    bridge: 'How could the same few lines print a ticket for every new group?',
    deeper:
      'Python calls a text value a str, a whole number an int and a floating-point number a float. The quotes in the program mark the boundaries of text. They disappear when print displays the string. In an interactive program, input() returns a string even when someone types only digits.',
  },
}

export const functions: PythonUnit = {
  concept: topic(
    'p0',
    'p-functions',
    'Functions & return values',
    ['p-variables'],
    'Write a function that passes a result back to its caller',
    'A function that prints a result also returns that result',
    'Make a ticket printer reuse a calculation',
    'Compose two functions to prepare a reading label',
    'Track local names, defaults and named arguments',
  ),
  question: 'Why did a ticket printer show the right price and then say None?',
  keywords: 'def scope parameter argument function call print return None keyword default f string',
  lesson: {
    id: 'p-functions',
    version: 1,
    minutes: 7,
    afterFeedback: {
      id: 'bakery',
      reason: 'Try a second calculation that depends on what the first function sends back.',
    },
    steps: [
      pyTask({
        id: 'tickets',
        role: 'explore',
        title: 'Where did None come from?',
        prompt:
          'A ticket costs 3 coins. Change the indented line so each call prints the group price once, without the extra None.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def price(people):
    {{0}}`,
          slots: [
            {
              label: 'Inside price',
              options: ['print(people * 3)', 'return people * 3', 'return people + 3'],
            },
          ],
          notes: [
            'def defines a function. A call to price(2) runs the indented body with people set to 2. The * multiplies.',
          ],
          cases: [
            { label: 'Two riders', run: 'print(price(2))', output: '6' },
            { label: 'One rider', run: 'print(price(1))', output: '3' },
          ],
        },
        hint: 'There is a print inside the function and another one around the call.',
        guide:
          'def names a function. Calling price(2) gives the name people the value 2. Use return to send a value to the outer print.',
        worked: 'Choose return people * 3.',
        insight: 'The caller received the price',
        explain:
          'Python runs the indented body each time you call price. A function that reaches the end without returning a value gives its caller None. An inner print displays the price but leaves the outer print with that None.',
      }),
      pyTask({
        id: 'tickets-left',
        role: 'guide',
        title: 'Which count changes?',
        prompt:
          'The function has a local name seats. Outside the function, seats starts at 12. Predict both values printed, separated by a space.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def reserve(seats):
    seats = seats - 2
    return seats

seats = 12
left = reserve(seats)
print(left, seats)`,
          cases: [{ label: 'Remaining and original', run: '', output: '10 12' }],
        },
        hint: 'Find the line that receives the return value.',
        guide:
          'Inside reserve, the local seats becomes 10. Outside, the result gets the name left. Look for any later assignment to the outer seats.',
        worked: 'Enter 10 12.',
        insight: 'You traced two separate names',
        explain:
          'A parameter is a local name for the value supplied in a call. Assigning 10 to that local name leaves the outer seats at 12. The range where a name belongs is its scope.',
      }),
      pyTask({
        id: 'default',
        role: 'guide',
        title: 'Allow a custom ticket price',
        prompt:
          'A group normally pays 3 coins per person. A named argument such as rate=2 can replace that default. Set the usual rate and use it for both groups.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def total(size, rate={{0}}):
    return {{1}}`,
          slots: [
            { label: 'Usual rate', options: ['2', '3', '4'] },
            { label: 'Group cost', options: ['size * 3', 'size + rate', 'size * rate'] },
          ],
          cases: [
            { label: 'Regular day', run: 'print(total(4))', output: '12' },
            { label: 'Discount day', run: 'print(total(4, rate=2))', output: '8' },
          ],
        },
        hint: 'A fixed multiplier can give the correct answer on just one day.',
        guide:
          'In the first call Python supplies the default. In the second call rate is 2. Multiply the size by the rate that this call received.',
        worked: 'Choose 3 and size * rate.',
        insight: 'One function handled both calls',
        explain:
          'The default in def total(size, rate=3) lets the caller leave out rate. An explicit argument takes its place for that call only.',
      }),
      pyTask({
        id: 'reading',
        role: 'challenge',
        title: 'Label a weather reading',
        prompt:
          'A sensor sends text. Make adjust convert it to a number and subtract 2. Use the result in label to make a sign like “Air 6”. Braces insert a value into an f-string.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def adjust(raw):
    {{0}}

def label(raw):
    n = {{1}}
    return f"Air {n}"`,
          slots: [
            {
              label: 'Sensor correction',
              options: ['print(int(raw) - 2)', 'return int(raw) - 2', 'return int(raw) + 2'],
            },
            { label: 'Number for the label', options: ['raw', 'int(raw)', 'adjust(raw)'] },
          ],
          cases: [
            { label: 'Morning', run: 'print(label("08"))', output: 'Air 6' },
            { label: 'Evening', run: 'print(label("1"))', output: 'Air -1' },
          ],
        },
        hint: 'Which line should give the corrected number to n?',
        guide:
          'First send a number back from adjust. Then call that function with the text that label receives, so the f-string can insert its result.',
        worked: 'Choose return int(raw) - 2 and adjust(raw).',
        insight: 'Two functions shared one result',
        explain:
          'adjust converts "08" to 8 and returns 6. label uses that return value to form the string "Air 6". The only print belongs to the caller, so each reading produces one line.',
      }),
    ],
    reviews: [
      pyTask({
        id: 'bakery',
        title: 'Pack a bakery order',
        prompt:
          'A tray holds six buns. Each order includes one spare bun after all the trays are counted. Complete the two functions so the final print can use the order size.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def buns(trays):
    {{0}}

def order(trays):
    return {{1}}`,
          slots: [
            {
              label: 'Full trays',
              options: ['print(6 * trays)', 'return 6 * trays', 'return 6 + trays'],
            },
            { label: 'With one spare', options: ['buns(trays + 1)', 'buns(trays) + 1', 'trays + 1'] },
          ],
          cases: [
            { label: 'Three trays', run: 'print(order(3))', output: '19' },
            { label: 'Just the spare', run: 'print(order(0))', output: '1' },
          ],
        },
        hint: 'A spare bun takes less space than a spare tray.',
        guide:
          'First return the number on all the trays. Add 1 after buns has finished, even when the order has zero trays.',
        worked: 'Choose return 6 * trays and buns(trays) + 1.',
        insight: 'You added at the right stage',
        explain:
          'The position of the closing parenthesis matters. buns(trays + 1) includes another full tray, while buns(trays) + 1 adds just one bun. A returned number can take part in that addition.',
      }),
      pyTask({
        id: 'calls',
        title: 'Whose name goes first?',
        prompt:
          'A message names the sender before the receiver. Predict the line printed for each call. In a named argument, the name decides where the value goes.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def note(sender, receiver):
    return f"{sender} to {receiver}"`,
          cases: [
            { label: 'By position', run: 'print(note("Ada", "Jo"))', output: 'Ada to Jo' },
            { label: 'By name', run: 'print(note(receiver="Ada", sender="Jo"))', output: 'Jo to Ada' },
          ],
        },
        hint: 'Look for sender in the second call.',
        guide:
          'The first call gives the first position to Ada. The second call explicitly gives Ada the role of receiver.',
        worked: 'Enter Ada to Jo for the first call and Jo to Ada for the second.',
        insight: 'Names can override the written order',
        explain:
          'Positional arguments fill parameters in order. Keyword arguments identify the parameters by name. In both calls the function builds the string in sender, receiver order.',
      }),
      pyTask({
        id: 'ending',
        title: 'Does the bell ring?',
        prompt:
          'A function returns a word and has another instruction below it. Predict the complete output of the program.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def bell():
    return "ding"
    print("dong")

print(bell())`,
          cases: [{ label: 'Bell', run: '', output: 'ding' }],
        },
        hint: 'Find the instruction that finishes the call.',
        guide:
          'When Python reaches return, control goes straight back to the caller. Check whether the indented print can still run.',
        worked: 'Enter ding.',
        insight: 'The function ended at return',
        explain:
          'The line after this return is unreachable. The outer print displays the returned string once. Moving the inner print above return would display dong first.',
      }),
      pyTask({
        id: 'spacing',
        title: 'Set a separator',
        prompt:
          'A sign printer normally puts a slash between two names. A caller can request a different separator. Make both signs with one function.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def sign(a, b, gap={{0}}):
    return {{1}}`,
          slots: [
            { label: 'Usual separator', options: ['"-"', '"/"', '"gap"'] },
            { label: 'Sign text', options: ['a + "/" + b', 'a + gap + b', 'gap + a + b'] },
          ],
          cases: [
            { label: 'Platform sign', run: 'print(sign("A", "B"))', output: 'A/B' },
            { label: 'Route sign', run: 'print(sign("A", "B", gap=">"))', output: 'A>B' },
          ],
        },
        hint: 'Which part of the sign changes between calls?',
        guide:
          'Give gap the default text "/". Inside the function, use the local name gap between the two strings.',
        worked: 'Choose "/" and a + gap + b.',
        insight: 'A default still leaves room for choice',
        explain:
          'The first call takes the default slash. The second provides its own string for gap. Using a literal slash in the return line would ignore the second caller’s choice.',
      }),
    ],
    takeaway:
      'You can pass arguments into a function, trace its local names and use its return value in another calculation.',
    bridge: 'How could a ticket function charge a different price when a group reaches a certain size?',
    deeper:
      'The names listed in a definition are parameters. The values supplied in a call are arguments. A function can display something, return something, or do both. Keeping display separate makes it easier to reuse the same calculation in a sign, a receipt or a test.',
  },
}
