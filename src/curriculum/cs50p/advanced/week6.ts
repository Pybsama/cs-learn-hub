import { topic } from '../../opening'
import { pyTask, type PythonUnit } from '../unit'

export const files: PythonUnit = {
  concept: topic(
    'p6',
    'p-files',
    'Reading & writing files',
    ['p-loops', 'p-modules'],
    'Append to a text file and process its lines without losing earlier entries',
    'Opening a file for writing always keeps its contents',
    'Preserve the first entry in a harbour log',
    'Count valid entries in a file with a header and blank lines',
    'Recover a second reading and separate blank lines from the end of a file',
  ),
  question: 'Where did the first boat in the log go?',
  keywords:
    'file I/O open with as read write append context manager readline seek newline text StringIO strip',
  lesson: {
    id: 'p-files',
    version: 1,
    minutes: 8,
    afterFeedback: {
      id: 'blank',
      reason: 'Inspect the difference between a blank line and running out of lines.',
    },
    steps: [
      pyTask({
        id: 'log',
        role: 'explore',
        title: 'Keep both arrivals',
        prompt:
          'A new log starts with Orca. Add Puffin after it. Try each mode on the second open and see what survives when the log opens for reading.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `path = "log.txt"
with open(path, "x", encoding="utf-8") as log:
    log.write("Orca\\n")
with open(path, {{0}}, encoding="utf-8") as log:
    log.write("Puffin\\n")
with open(path, "r", encoding="utf-8") as log:
    print(" / ".join(log.read().splitlines()))`,
          slots: [{ label: 'Mode for the second opening', options: ['"w"', '"r"', '"a"'] }],
          cases: [{ label: 'Harbour log', run: '', output: 'Orca / Puffin' }],
          notes: [
            'Each run starts fresh. The "x" mode creates a file and raises FileExistsError if it already exists. No files on your device are opened.',
          ],
        },
        hint: 'Which mode lets you add text at the end of a file?',
        guide:
          'Opening with "w" clears the old contents immediately. The "r" mode only reads. Look for the mode that appends.',
        worked: 'Choose "a".',
        insight: 'Orca stays in the log',
        explain:
          'Appending puts the new text after the old text. Each \\n ends a line. The final read takes the whole text, splitlines separates the names and join displays them side by side.',
      }),
      pyTask({
        id: 'cursor',
        role: 'guide',
        title: 'What is left to read?',
        prompt:
          'A file remembers where you stopped. Predict the first line, the remaining text and the length of one last read, separated by spaces. strip() removes the line ending.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `from io import StringIO

with StringIO("Bay\\nOak") as f:
    first = f.readline().strip()
    rest = f.read()
    print(first, rest, len(f.read()))`,
          cases: [{ label: 'Three reads', run: '', output: 'Bay Oak 0' }],
          notes: [
            'StringIO turns text into an in-memory file. readline() takes one line. read() takes everything left.',
          ],
        },
        hint: 'Move a finger along the text after each read.',
        guide:
          'The first read takes Bay and the newline after it. The second takes Oak. How many characters can the last one still get?',
        worked: 'Enter Bay Oak 0.',
        insight: 'The last read finds the end',
        explain:
          'Reading advances the position. At the end of a text file, read() returns an empty string, which has length zero.',
      }),
      pyTask({
        id: 'lines',
        role: 'guide',
        title: 'One name per line',
        prompt:
          'The printer joins several names into one long line. Repair the write so the display sees exactly one line per name, including names with a space inside.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `from io import StringIO

def labels(names):
    with StringIO() as out:
        for name in names:
            out.write({{0}})
        lines = out.getvalue().splitlines()
        print("|".join(lines))`,
          slots: [
            {
              label: 'Text to write',
              options: ['name', 'name + "\\n"', 'name + " "', 'name + "\\n\\n"'],
            },
          ],
          cases: [
            { label: 'Two labels', run: 'labels(["Blue Sky", "Ivy"])', output: 'Blue Sky|Ivy' },
            { label: 'Repeated name', run: 'labels(["Bay", "Bay", "Elm"])', output: 'Bay|Bay|Elm' },
          ],
          notes: [
            'getvalue() returns all the text in a StringIO file. The display puts | between lines.',
          ],
        },
        hint: 'Look for the character that tells splitlines() where a name ends.',
        guide:
          'write() copies exactly what you give it. A space can be part of a name. A single newline marks the end of a line.',
        worked: 'Choose name + "\\n".',
        insight: 'Each name gets one line',
        explain:
          'One newline separates adjacent labels. Two newlines add an empty line, visible as an extra bar on the display.',
      }),
      pyTask({
        id: 'visitors',
        role: 'challenge',
        title: 'Count the guestbook entries',
        prompt:
          'The first line is a heading. After it, each line with a name counts as a visit, even if someone returns. Ignore empty lines and lines containing only spaces.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `from io import StringIO

def visits(text):
    count = 0
    with StringIO(text) as book:
        {{0}}
        for line in book:
            if {{1}}:
                count += 1
    print(count)`,
          slots: [
            { label: 'Before the loop', options: ['pass', 'book.read()', 'book.readline()'] },
            { label: 'Line to count', options: ['line', 'line.strip()', 'line != "\\n"'] },
          ],
          cases: [
            { label: 'Heading alone', run: 'visits("Guests\\n")', output: '0' },
            { label: 'Return visit', run: 'visits("Guests\\nJo\\n\\nJo\\n")', output: '2' },
            {
              label: 'Spaces and no final newline',
              run: 'visits("Guests\\n   \\nMay Li")',
              output: '1',
            },
          ],
          notes: [
            'pass leaves the file untouched. A loop over a file reads one line per turn from its current position.',
          ],
        },
        hint: 'Which read uses up only the heading? What characters can be on a line that looks blank?',
        guide:
          'After one readline(), the loop starts with the first possible guest. A space and a newline both count as characters until you strip them away.',
        worked: 'Use book.readline() before the loop and line.strip() for the condition.',
        insight: 'You counted visits, including repeats',
        explain:
          'The heading is already behind the file position when the loop starts. Stripping a line of just whitespace leaves an empty string, which counts as false. A final name still counts without a newline.',
      }),
    ],
    reviews: [
      pyTask({
        id: 'blank',
        title: 'Blank line or end of file?',
        prompt:
          'This tiny file contains one blank line. Predict the lengths of two successive readline() results. Type the numbers with a space between them.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `from io import StringIO

with StringIO("\\n") as f:
    first = f.readline()
    second = f.readline()
    print(len(first), len(second))`,
          cases: [{ label: 'Line lengths', run: '', output: '1 0' }],
        },
        hint: 'There is a single character in the whole file.',
        guide: 'The newline belongs to the first read. The next read reaches the end immediately.',
        worked: 'Enter 1 0.',
        insight: 'A blank line has a length',
        explain:
          'A blank line ends in a newline character. At the end of the file readline() returns an empty string. Stripping both first would erase this difference.',
      }),
      pyTask({
        id: 'again',
        title: 'Replay the first line',
        prompt:
          'An inspector reads the whole route to measure it. Now recover the first stop from the same file. Choose how to move the position and how much to read.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `from io import StringIO

def inspect(text):
    with StringIO(text) as f:
        size = len(f.read())
        {{0}}
        stop = {{1}}
        print(size, stop.strip())`,
          slots: [
            { label: 'Position', options: ['pass', 'f.seek(0)', 'f.seek(1)'] },
            { label: 'Next read', options: ['f.read()', 'f.read(3)', 'f.readline()'] },
          ],
          cases: [
            { label: 'Short stop', run: 'inspect("Bay\\nSea")', output: '7 Bay' },
            { label: 'Long stop', run: 'inspect("Forest\\nElm")', output: '10 Forest' },
          ],
          notes: [
            'In StringIO, seek(0) moves to the start and seek(1) skips the first character. read(3) takes up to three characters.',
          ],
        },
        hint: 'The first read has already reached the end.',
        guide:
          'Return to the start before reading again. The stop name can vary in length, so its first newline is a better boundary than a fixed number.',
        worked: 'Use f.seek(0) and f.readline().',
        insight: 'The second pass starts at the beginning',
        explain:
          'Seeking repositions the file. Reading one line then finds a whole stop, regardless of the number of letters in its name.',
      }),
      pyTask({
        id: 'close',
        title: 'When is the file closed?',
        prompt:
          'The closed attribute tells you if the file has been closed. Predict the two Boolean values printed inside and after a with block, with a space between them.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `from io import StringIO

with StringIO("sand") as f:
    inside = f.closed
print(inside, f.closed)`,
          cases: [{ label: 'File state', run: '', output: 'False True' }],
        },
        hint: 'Look at where the indentation ends.',
        guide:
          'The file is open when inside is assigned. Leaving with closes it automatically before print runs.',
        worked: 'Enter False True.',
        insight: 'The block looked after the file',
        explain:
          'The name f can still refer to the closed file. Reading from it again would raise ValueError, but checking its closed attribute is fine.',
      }),
      pyTask({
        id: 'poster',
        title: 'Preserve the poster margins',
        prompt:
          'Each poster line includes intentional spaces at both edges. Remove only a final newline. Brackets show exactly which spaces survive.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `from io import StringIO

def frame(text):
    with StringIO(text) as f:
        line = f.readline()
        print("[" + {{0}} + "]")`,
          slots: [
            {
              label: 'Line inside the frame',
              options: ['line.strip()', 'line[:-1]', 'line.rstrip("\\n")', 'line.rstrip()'],
            },
          ],
          cases: [
            { label: 'Padded', run: 'frame(" hi  \\n")', output: '[ hi  ]' },
            { label: 'No line break', run: 'frame(" go ")', output: '[ go ]' },
          ],
        },
        hint: 'Which characters should the right edge lose?',
        guide:
          'strip() drops spaces too. Removing the final character unconditionally would cut off part of a line that has no newline.',
        worked: 'Choose line.rstrip("\\n").',
        insight: 'The margins are intact',
        explain:
          'rstrip with a character argument removes just those characters from the right edge. If a line ends in a space, that space stays.',
      }),
    ],
    takeaway:
      'You can add to a text file, read one line at a time and decide exactly which characters to keep.',
    bridge: 'What if a single line has several fields and one of them contains a comma?',
    deeper:
      'A with block closes an open file even when an exception leaves the block. Specify the text encoding when opening a file so readers and writers agree on how to interpret its bytes. StringIO gives tests a text stream that needs no permanent file.',
  },
}

export const csv: PythonUnit = {
  concept: topic(
    'p6',
    'p-csv',
    'Working with CSV',
    ['p-files', 'p-collections'],
    'Read a quoted CSV field, select a column by name and convert numeric text',
    'Every comma in a CSV file starts a new field',
    'Keep a two-part place name in one field',
    'Total only the cargo that arrived across two different column orders',
    'Write quoted fields and sort numbered stops by value',
  ),
  question: 'Can a place name contain a comma and still fit in one column?',
  keywords: 'csv reader writer DictReader rows columns delimiter quotes sorted key files int',
  lesson: {
    id: 'p-csv',
    version: 1,
    minutes: 9,
    afterFeedback: {
      id: 'sort',
      reason: 'Use a different numeric column to put the stops in travel order.',
    },
    steps: [
      pyTask({
        id: 'place',
        role: 'explore',
        title: 'One stop with two names',
        prompt:
          'Each line has a place and a dock number. The first place includes a comma inside quotes. Try two ways of reading the line and keep that whole place in the first field.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import csv

def label(line):
    row = {{0}}
    print(" / ".join(row))`,
          slots: [
            {
              label: 'Read one row',
              options: ['line.split(",")', 'next(csv.reader([line]))', 'line.split()'],
            },
          ],
          cases: [
            { label: 'Quoted place', run: `label('"Bay, East",7')`, output: 'Bay, East / 7' },
            { label: 'Simple place', run: 'label("Oak,2")', output: 'Oak / 2' },
          ],
          notes: [
            'CSV stands for comma-separated values. next takes one row from the reader. The display puts / between fields.',
          ],
        },
        hint: 'How many separators appear when you split on every comma?',
        guide:
          'The quotes mark the edges of one field. A CSV reader recognises them even when that field contains a comma.',
        worked: 'Choose next(csv.reader([line])).',
        insight: 'A whole place fits in one field',
        explain:
          'The CSV reader removes the outer quotes and keeps the comma inside them. Splitting on every comma would turn this record into three fields.',
      }),
      pyTask({
        id: 'digits',
        role: 'guide',
        title: 'Are those counts numbers yet?',
        prompt:
          'A reader returns the fields in each row as strings by default. Predict the result of joining the two counts with +, then adding them after conversion. Use one space between results.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `import csv

rows = csv.reader(["3,12"])
left, right = next(rows)
print(left + right, int(left) + int(right))`,
          cases: [{ label: 'Two totals', run: '', output: '312 15' }],
        },
        hint: 'Which + receives two strings?',
        guide:
          'The first expression puts the characters 1 and 2 after 3. The second adds twelve to three.',
        worked: 'Enter 312 15.',
        insight: 'The same fields support two different operations',
        explain:
          'CSV describes how to split records into fields. The program decides which fields represent numbers and which should keep their exact spelling.',
      }),
      pyTask({
        id: 'headers',
        role: 'guide',
        title: 'A column moves',
        prompt:
          'Two depots export the same headings in a different order. Print the item and then the bay for both. DictReader turns each data row into a dictionary using the first row as its keys.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import csv

def unload(lines):
    row = next(csv.DictReader(lines))
    print({{0}}, {{1}})`,
          slots: [
            { label: 'Item', options: ['row["item"]', 'row["bay"]', 'row["count"]'] },
            { label: 'Bay', options: ['row["count"]', 'row["item"]', 'row["bay"]'] },
          ],
          cases: [
            { label: 'North depot', run: 'unload(["item,bay,count", "rope,A,2"])', output: 'rope A' },
            { label: 'South depot', run: 'unload(["bay,count,item", "B,7,sail"])', output: 'sail B' },
          ],
        },
        hint: 'Look for the same key above rope in the first file and sail in the second.',
        guide:
          'In the second file, "item" maps to "sail" even though it is the third heading. Read the bay using its own heading too.',
        worked: 'Choose row["item"] and row["bay"].',
        insight: 'The label survives a column move',
        explain:
          'DictReader pairs each value with the heading at its own position in that file. Looking up a key keeps the meaning stable when fields change places.',
      }),
      pyTask({
        id: 'cargo',
        role: 'challenge',
        title: 'Weigh what reached the dock',
        prompt:
          'Total the kilograms in rows marked in. Leave out rows marked due. The exports can move columns and some ship names include a comma.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import csv
from io import StringIO

def weigh(text):
    total = 0
    with StringIO(text) as f:
        for row in csv.DictReader(f):
            if {{0}}:
                total += {{1}}
    print(total)`,
          slots: [
            {
              label: 'Which rows',
              options: ['row["state"]', 'row["state"] == "in"', 'row["state"] == "due"'],
            },
            { label: 'Amount to add', options: ['1', 'len(row["kg"])', 'int(row["kg"])'] },
          ],
          cases: [
            {
              label: 'Mixed manifest',
              run: `weigh('ship,state,kg\\n"Bay, I",in,12\\nOak,due,8\\nIvy,in,3')`,
              output: '15',
            },
            {
              label: 'Reordered columns',
              run: 'weigh("kg,ship,state\\n4,Sea,in\\n7,Eel,in")',
              output: '11',
            },
            { label: 'Nothing landed', run: 'weigh("state,kg,ship\\ndue,25,Fern")', output: '0' },
          ],
        },
        hint: 'First decide whether a row counts. Then decide how much that row contributes.',
        guide:
          'Both "in" and "due" contain characters, so checking the field on its own includes both. The first shipment weighs 12 kg even though its weight takes only two characters to write.',
        worked: 'Use row["state"] == "in" and int(row["kg"]).',
        insight: 'Only landed cargo reaches the total',
        explain:
          'The reader keeps the quoted ship name intact and supplies the correct keys for each export. The condition selects the landed rows and int turns their weights into numbers before addition.',
      }),
    ],
    reviews: [
      pyTask({
        id: 'write',
        title: 'Send a label to another depot',
        prompt:
          'Write one CSV record with the place first and the bay second. Keep a comma inside a place name safe for the receiving reader. The display shows the saved line, including its quotes.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import csv
from io import StringIO

def send(place, bay):
    with StringIO(newline="") as f:
        {{0}}
        print(f.getvalue().strip())`,
          slots: [
            {
              label: 'Save a row',
              options: [
                'f.write(place + "," + bay)',
                'csv.writer(f).writerow([bay, place])',
                'csv.writer(f).writerow([place, bay])',
              ],
            },
          ],
          cases: [
            { label: 'With a comma', run: 'send("East, Bay", "7")', output: '"East, Bay",7' },
            { label: 'Without a comma', run: 'send("Isle", "A")', output: 'Isle,A' },
          ],
        },
        hint: 'Who will add the quotes when a field contains its own comma?',
        guide:
          'writerow expects a sequence of fields in the order you want. A writer can add the necessary quotes for you.',
        worked: 'Choose csv.writer(f).writerow([place, bay]).',
        insight: 'The receiver can recover both fields',
        explain:
          'The writer quotes a field that contains the separator. Joining the strings with a comma by hand would leave no way to tell these two commas apart.',
      }),
      pyTask({
        id: 'sort',
        title: 'Put stop 10 after stop 2',
        prompt:
          'Sort stops in increasing order by their numeric position and print their names. sorted calls the key function once per row to get a value to compare.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import csv

def position(row):
    return {{0}}

def route(lines):
    rows = csv.DictReader(lines)
    names = []
    for row in sorted(rows, key=position):
        names.append(row["stop"])
    print(" ".join(names))`,
          slots: [{ label: 'Sort key', options: ['row["n"]', 'row["stop"]', 'int(row["n"])'] }],
          cases: [
            { label: 'Two digits', run: 'route(["stop,n", "Elm,10", "Quay,2"])', output: 'Quay Elm' },
            { label: 'Number first', run: 'route(["n,stop", "4,Bay", "1,Sea"])', output: 'Sea Bay' },
          ],
        },
        hint: 'The character 1 comes before 2 in text order.',
        guide:
          'As strings, "10" and "2" are ordered by their first different characters. Give sorted an integer to compare instead.',
        worked: 'Choose int(row["n"]).',
        insight: 'The route follows numerical order',
        explain:
          'A key function can convert the position for comparison while leaving the original row and the displayed stop unchanged.',
      }),
      pyTask({
        id: 'delimiter',
        title: 'A different separator',
        prompt:
          'This export uses a vertical bar between fields. What place and field count print? Keep the comma and the space inside the place name.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `import csv

rows = csv.reader(["7|Bay, West|in"], delimiter="|")
row = next(rows)
print(row[1], len(row))`,
          cases: [{ label: 'Western dock', run: '', output: 'Bay, West 3' }],
        },
        hint: 'Count the bars that divide the line.',
        guide: 'Two bars make three fields. Index 1 points to the middle one, including its comma.',
        worked: 'Enter Bay, West 3.',
        insight: 'The reader used the declared separator',
        explain:
          'The delimiter setting changes what separates fields. In this format the comma carries no special meaning.',
      }),
      pyTask({
        id: 'record',
        title: 'A record crosses a line',
        prompt:
          'A quoted note contains a newline. Predict the number of records and the number of fields in the first record, separated by a space.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `import csv
from io import StringIO

text = 'A,"top\\nbottom"\\nB,left'
with StringIO(text, newline="") as f:
    rows = list(csv.reader(f))
    print(len(rows), len(rows[0]))`,
          cases: [{ label: 'Two notes', run: '', output: '2 2' }],
        },
        hint: 'Find the closing quote after bottom.',
        guide:
          'The newline before bottom belongs inside the first note. The newline after the closing quote ends the first record.',
        worked: 'Enter 2 2.',
        insight: 'One record can span several lines',
        explain:
          'The reader keeps reading until the quoted field closes. A physical line count alone would give three, even though there are only two records.',
      }),
    ],
    takeaway:
      'You can read and write quoted CSV data, follow columns by name and treat numeric fields as numbers.',
    bridge: 'How can you check that a code inside a field has the right shape?',
    deeper:
      'When opening a real CSV file, set newline="" so the csv module can handle line endings itself. Choose the encoding that matches the file. DictReader understands column headings, but spelling, duplicate names and missing fields still need your attention.',
  },
}
