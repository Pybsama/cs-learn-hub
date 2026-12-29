import { topic } from '../../opening'
import { pyTask, type PythonUnit } from '../unit'

export const modules: PythonUnit = {
  concept: topic(
    'p4',
    'p-modules',
    'Imports & command-line tools',
    ['p-retry'],
    'Import a library function and use the arguments passed to a script',
    'The first entry in a script’s argument list is the first value the user typed after its name',
    'Choose a summary for a list of waiting times',
    'Calculate an average from a command line with an optional empty list',
    'Inspect a random sample, an import guard and a missing argument',
  ),
  question: 'Why is the average ferry wait 20 minutes when the middle wait is six?',
  keywords:
    'modules library import from statistics mean median random sample sys argv command line arguments slice alias __name__ __main__',
  lesson: {
    id: 'p-modules',
    version: 1,
    minutes: 9,
    afterFeedback: {
      id: 'route',
      reason: 'Try a command that needs exactly two names. Which argument is the script itself?',
    },
    steps: [
      pyTask({
        id: 'median',
        role: 'explore',
        title: 'One ferry was very late',
        prompt:
          'Three waits are recorded in minutes. Report the middle wait after sorting, even if a single long delay pulls the average up. Try the functions that come with Python.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import statistics

def typical(waits):
    return {{0}}`,
          slots: [
            {
              label: 'Measure of a typical wait',
              options: ['statistics.mean(waits)', 'statistics.median(waits)', 'max(waits)'],
            },
          ],
          cases: [
            { label: 'One delay', run: 'print(typical([50, 4, 6]))', output: '6' },
            { label: 'Three short waits', run: 'print(typical([3, 7, 2]))', output: '3' },
          ],
        },
        hint: 'Write the first three waits in order from shortest to longest.',
        guide:
          'The sorted waits are 4, 6 and 50. mean divides their sum by 3. median finds the middle value for an odd number of readings.',
        worked: 'Choose statistics.median(waits).',
        insight: 'A single delay changed the mean',
        explain:
          'The first mean is 20 while the median is 6. import statistics makes a module available, a collection of code that Python supplies. The dot tells Python to find median inside that module.',
      }),
      pyTask({
        id: 'direct',
        role: 'guide',
        title: 'Call a function by its short name',
        prompt:
          'The crew wants the arithmetic mean this time. Keep the short call mean(times) and choose an import that makes that name available.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `{{0}}

def average(times):
    return mean(times)`,
          slots: [
            {
              label: 'Import line',
              options: [
                'import statistics',
                'from statistics import median',
                'from statistics import mean',
              ],
            },
          ],
          cases: [
            { label: 'Three waits', run: 'print(average([3, 4, 8]))', output: '5' },
            { label: 'Half a minute', run: 'print(average([4, 5]))', output: '4.5' },
          ],
        },
        hint: 'Which name does the function use directly on its last line?',
        guide:
          'import statistics gives you the name statistics, so the full call would be statistics.mean(times). Use from to bring a particular name into this program.',
        worked: 'Choose from statistics import mean.',
        insight: 'The import and the call agree',
        explain:
          'Python can now find mean directly. Both import styles can use the same library function. The difference is which name your program can look up.',
      }),
      pyTask({
        id: 'arguments',
        role: 'guide',
        title: 'Read a command from the terminal',
        prompt:
          'Running python wait.py 04 8 gives a script a list of strings like the one shown. Predict the two outputs on separate lines. The slice [1:] takes everything from position 1 onward.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `args = ["wait.py", "04", "8"]
values = args[1:]
print(args[0])
print(values[0] + values[1])`,
          cases: [{ label: 'Script and joined text', run: '', output: 'wait.py\n048' }],
          notes: ['In a real script, import sys and read this list from sys.argv.'],
        },
        hint: 'First find the script name. Then check the type of each remaining entry.',
        guide:
          'Position 0 holds "wait.py". The slice keeps two strings, "04" and "8". Adding strings joins their characters.',
        worked: 'Enter wait.py on the first line and 048 on the second.',
        insight: 'Command-line values arrive as text',
        explain:
          'For a Python script, sys.argv[0] holds its name or path. The following entries are strings. You can keep a code such as "04" intact or convert it to 4 for arithmetic.',
      }),
      pyTask({
        id: 'average',
        role: 'challenge',
        title: 'Report the average journey',
        prompt:
          'The trip.py script receives whole-minute journey times after its name. Calculate the arithmetic mean. Return “no trips” when the command supplies no times.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `from statistics import mean, median

def report(args):
    trips = []
    for text in {{0}}:
        trips.append({{1}})
    if len(trips) == 0:
        return "no trips"
    return {{2}}`,
          slots: [
            { label: 'Arguments to read', options: ['args', 'args[1:]', 'args[2:]'] },
            { label: 'Value to append', options: ['text', 'int(text)'] },
            { label: 'Trip summary', options: ['median(trips)', 'mean(trips)', 'max(trips)'] },
          ],
          cases: [
            { label: 'Three journeys', run: 'print(report(["trip.py", "3", "4", "14"]))', output: '7' },
            { label: 'One journey', run: 'print(report(["trip.py", "06"]))', output: '6' },
            { label: 'No journeys', run: 'print(report(["trip.py"]))', output: 'no trips' },
          ],
          notes: ['append adds one item to the end of a list.'],
        },
        hint: 'Find the first entry that really measures a journey.',
        guide:
          'Skip the script name, convert each remaining string to an integer and use the imported function that divides the sum by the count.',
        worked: 'Choose args[1:], int(text) and mean(trips).',
        insight: 'The report uses only the journey times',
        explain:
          'The slice removes the script name. The loop collects 3, 4 and 14 as numbers, so their mean is 21 divided by 3. The length check avoids asking the library for the mean of an empty list.',
      }),
    ],
    reviews: [
      pyTask({
        id: 'route',
        title: 'Accept exactly two stops',
        prompt:
          'A script needs a start and a destination after its filename. If either is missing or there is an extra word, return “usage”. For a valid command, return the destination.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def destination(args):
    if {{0}}:
        return "usage"
    return {{1}}`,
          slots: [
            {
              label: 'Wrong argument count',
              options: ['len(args) != 2', 'len(args) != 3', 'len(args) < 3'],
            },
            { label: 'Destination', options: ['args[1]', 'args[2]', 'args[-1]'] },
          ],
          cases: [
            { label: 'Two stops', run: 'print(destination(["go.py", "Oak", "Bay"]))', output: 'Bay' },
            {
              label: 'Missing destination',
              run: 'print(destination(["go.py", "Ash"]))',
              output: 'usage',
            },
            {
              label: 'Extra word',
              run: 'print(destination(["go.py", "A", "B", "C"]))',
              output: 'usage',
            },
          ],
        },
        hint: 'Count the filename as an entry, even though it is never a stop.',
        guide:
          'A valid list has three strings. After the length check, the destination is at position 2 and is also the last item.',
        worked: 'Choose len(args) != 3 and either args[2] or args[-1].',
        insight: 'The length check protects the lookup',
        explain:
          'The check rejects both too few and too many words. After it passes, the positive index 2 and the negative index -1 refer to the same destination.',
      }),
      pyTask({
        id: 'sample',
        title: 'Predict a random draw',
        prompt:
          'random.sample picks entries without replacement. Predict the size of the draw, whether its two names match and the size of the original list.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `import random

names = ["Jo", "Ada", "Lin", "Pia"]
draw = random.sample(names, 2)
print(len(draw), draw[0] == draw[1], len(names))`,
          cases: [{ label: 'Three facts', run: '', output: '2 False 4' }],
        },
        hint: 'You can predict properties of the draw without knowing either winner.',
        guide:
          'The call requests two entries and leaves the original list alone. Each name occurs once, so the two selected entries must be different.',
        worked: 'Enter 2 False 4.',
        insight: 'You found a result that holds for every draw',
        explain:
          'The names can change from draw to draw. The sample size, the absence of repeats for these distinct names and the original list length stay fixed. Duplicate names in the original list would change the equality question.',
      }),
      pyTask({
        id: 'alias',
        title: 'Give a module a nickname',
        prompt:
          'An import can give a module a shorter local name with as. Call the median function through the name the import supplies.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import statistics as stats

values = [1, 10, 4, 6]
print({{0}})`,
          slots: [
            {
              label: 'Middle value',
              options: [
                'statistics.median(values)',
                'median(values)',
                'stats.mean(values)',
                'stats.median(values)',
              ],
            },
          ],
          cases: [{ label: 'Four measurements', run: '', output: '5.0' }],
        },
        hint: 'Which name follows as on the first line?',
        guide:
          'Use stats, then a dot, then the function name. With four numbers the median is the mean of the two middle values in sorted order.',
        worked: 'Choose stats.median(values).',
        insight: 'An alias gave the module a local name',
        explain:
          'The import binds the name stats here. The middle two sorted values are 4 and 6, giving a median of 5.0. Importing the module this way does not also create a bare name median.',
      }),
      pyTask({
        id: 'guard',
        title: 'Keep an import quiet',
        prompt:
          'When a script runs directly, Python sets __name__ to "__main__". An imported module has its own name. Predict what this model prints in each situation.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def launch(name):
    if name == "__main__":
        print("start")
    print("ready")`,
          cases: [
            { label: 'Direct run', run: 'launch("__main__")', output: 'start\nready' },
            { label: 'Imported as tools', run: 'launch("tools")', output: 'ready' },
          ],
        },
        hint: 'Find the print at the same indentation as if.',
        guide:
          'The direct run passes the test. The import fails it. The unguarded line belongs to both paths.',
        worked:
          'Enter start then ready on separate lines for the direct run. Enter ready for the import.',
        insight: 'Only the guarded line depends on the name',
        explain:
          'A Python script can guard its main call with the condition __name__ == "__main__". Other top-level statements still run when the module first loads, so keep interactive work inside the guard.',
      }),
    ],
    takeaway:
      'You can match a library call to its import, separate a script name from its arguments and convert the values a calculation needs.',
    bridge: 'How could your program read a structured reply from another service?',
    deeper:
      'Python ships with a standard library that includes statistics, random and sys. In a command-line script, import sys and pass sys.argv into a function like report. Keeping the list as a parameter lets you try different commands without launching a new process each time.',
  },
}

export const libraries: PythonUnit = {
  concept: topic(
    'p4',
    'p-libraries',
    'API replies & JSON',
    ['p-modules'],
    'Decode a saved JSON response, check its status and extract a nested value',
    'A reply containing readable JSON always means the request succeeded',
    'Open a saved ferry reply and find the first departure',
    'Report the number of bikes at a named station, including zero',
    'Distinguish null, malformed replies and empty results, then encode a message',
  ),
  question: 'Could a failed request still send a perfectly readable reply?',
  keywords:
    'libraries packages pip PyPI requests HTTP API JSON json loads dumps parsing status response nested data',
  lesson: {
    id: 'p-libraries',
    version: 1,
    minutes: 9,
    afterFeedback: {
      id: 'forecast',
      reason:
        'Try another saved reply where an empty result and a failed request need different messages.',
    },
    steps: [
      pyTask({
        id: 'reply',
        role: 'explore',
        title: 'Read the ferry board’s reply',
        prompt:
          'An API lets programs exchange information. This saved reply is text in a format called JSON. Turn it into a Python dictionary so the board can read the pier name.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import json

body = '{"pier": "Elm", "open": true}'
reply = {{0}}
print(reply["pier"])`,
          slots: [
            { label: 'Read the reply', options: ['body', 'json.dumps(body)', 'json.loads(body)'] },
          ],
          cases: [{ label: 'Saved reply', run: '', output: 'Elm' }],
          notes: ['These replies are stored examples. The lesson makes no web requests.'],
        },
        hint: 'A string holds characters. Which operation can turn the text into something with named keys?',
        guide:
          'json.loads reads a JSON string into a Python value. json.dumps goes the other way, encoding a Python value as JSON text.',
        worked: 'Choose json.loads(body).',
        insight: 'The reply became a dictionary',
        explain:
          'The JSON object becomes a Python dictionary with the keys "pier" and "open". The value for "pier" is the string "Elm". The JSON value true becomes Python’s True.',
      }),
      pyTask({
        id: 'departures',
        role: 'guide',
        title: 'Follow a path into a reply',
        prompt:
          'A JSON array becomes a Python list. The board needs the time of the first departure. Choose the list position and the key inside the selected entry.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import json

body = '{"trips": [{"hour": 9}, {"hour": 12}]}'
data = json.loads(body)
trip = data["trips"][{{0}}]
print(trip[{{1}}])`,
          slots: [
            { label: 'Departure position', options: ['1', '0', '2'] },
            { label: 'Detail to show', options: ['"trips"', '"hour"'] },
          ],
          cases: [{ label: 'First departure', run: '', output: '9' }],
        },
        hint: 'Read from the outside in. Which value is the list?',
        guide:
          'data["trips"] gives a list of two dictionaries. Its first position is 0. The dictionary there names the detail "hour".',
        worked: 'Choose 0 and "hour".',
        insight: 'Each step followed a different container',
        explain:
          'The first key finds the list. Its index selects one trip. The final key reads the hour. Asking for the second trip would show 12 instead.',
      }),
      pyTask({
        id: 'status',
        role: 'guide',
        title: 'A message can arrive with an error',
        prompt:
          'This service promises a usable time only with HTTP status 200. Other replies can contain old data. Predict what the board prints for each saved response.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `import json

def board(status, body):
    if status != 200:
        return "offline"
    data = json.loads(body)
    return data["hour"]`,
          notes: [
            'An HTTP status is a number describing a reply. The operator != means “is different from”.',
          ],
          cases: [
            { label: 'Normal response', run: `print(board(200, '{"hour": 11}'))`, output: '11' },
            { label: 'Service unavailable', run: `print(board(503, '{"hour": 8}'))`, output: 'offline' },
            { label: 'Missing page', run: `print(board(404, 'missing'))`, output: 'offline' },
          ],
        },
        hint: 'Which call can get past the first return?',
        guide:
          'Status 200 lets Python decode the text. Both other codes return immediately, even when the reply contains a plausible hour.',
        worked: 'Enter 11, offline and offline.',
        insight: 'The status decides whether to trust the time',
        explain:
          'A service can return readable JSON with an error. It can also return plain text. Checking this service’s expected status first keeps either kind of error response off the timetable.',
      }),
      pyTask({
        id: 'bikes',
        role: 'challenge',
        title: 'Update a bike station sign',
        prompt:
          'On status 200, read the count for the requested station from the bikes dictionary. Preserve a real zero. Return “unknown” for an absent station and “offline” for any other status.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import json

def bikes(status, body, name):
    if {{0}}:
        return "offline"
    data = {{1}}
    return {{2}}`,
          slots: [
            { label: 'Stop early', options: ['status == 200', 'status != 200', 'status == 404'] },
            { label: 'Station counts', options: ['json.loads(body)', 'json.loads(body)["bikes"]'] },
            {
              label: 'Requested station',
              options: ['data[name]', 'data.get(name) or "unknown"', 'data.get(name, "unknown")'],
            },
          ],
          cases: [
            {
              label: 'Two stations',
              run: `print(bikes(200, '{"bikes":{"A":1,"B":4}}', "B"))`,
              output: '4',
            },
            { label: 'Empty rack', run: `print(bikes(200, '{"bikes":{"A":0}}', "A"))`, output: '0' },
            {
              label: 'No such station',
              run: `print(bikes(200, '{"bikes":{}}', "C"))`,
              output: 'unknown',
            },
            { label: 'No service', run: `print(bikes(503, "busy", "B"))`, output: 'offline' },
          ],
        },
        hint: 'An empty rack, a missing rack and a failed reply each mean something different.',
        guide:
          'Reject a status other than 200 before decoding. Select the inner dictionary. Give get a default for an absent key so that zero is still a valid count.',
        worked: 'Choose status != 200, json.loads(body)["bikes"] and data.get(name, "unknown").',
        insight: 'The sign preserves a real zero',
        explain:
          'An early return keeps the busy message away from the JSON decoder. On success, the nested dictionary has station names as keys. get uses its fallback only when the key is absent. Using “or” would replace a count of zero too.',
      }),
    ],
    reviews: [
      pyTask({
        id: 'forecast',
        title: 'Read the first forecast',
        prompt:
          'A weather service sends a JSON list of temperatures on status 200. Return the first temperature, “empty” for an empty list or “unavailable” for another status.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import json

def first(status, body):
    if {{0}}:
        return "unavailable"
    temps = json.loads(body)
    if {{1}}:
        return "empty"
    return {{2}}`,
          slots: [
            { label: 'Request failed', options: ['status == 200', 'status != 200'] },
            {
              label: 'No temperatures',
              options: ['temps[0] == 0', 'len(temps) == 0', 'len(temps) == 1'],
            },
            { label: 'First reading', options: ['temps[-1]', 'temps[0]'] },
          ],
          cases: [
            { label: 'Two readings', run: 'print(first(200, "[0, 8]"))', output: '0' },
            { label: 'Single reading', run: 'print(first(200, "[5]"))', output: '5' },
            { label: 'No readings', run: 'print(first(200, "[]"))', output: 'empty' },
            { label: 'Server error', run: 'print(first(500, "failed"))', output: 'unavailable' },
          ],
        },
        hint: 'Before you ask for a position in a list, what must you know?',
        guide:
          'Handle a failed request first. An empty list has length zero. When there are readings, the first one is at position 0.',
        worked: 'Choose status != 200, len(temps) == 0 and temps[0].',
        insight: 'The first reading can itself be zero',
        explain:
          'An empty list has no position 0. The length test handles it without indexing. A list containing 0 still has an element, so the function can return that reading.',
      }),
      pyTask({
        id: 'null',
        title: 'Translate a missing time',
        prompt:
          'JSON uses null when a value is absent and false for a Boolean flag that is off. Predict the Python printout, with one space between the two values.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `import json

body = '{"delay": null, "open": false}'
data = json.loads(body)
print(data["delay"], data["open"])`,
          cases: [{ label: 'Delay and gate', run: '', output: 'None False' }],
        },
        hint: 'The keys are present, even when one of their values represents missing data.',
        guide:
          'The decoder maps null to None. It translates the JSON Boolean false to Python’s Boolean with a capital first letter.',
        worked: 'Enter None False.',
        insight: 'A missing value and a false flag differ',
        explain:
          'The dictionary contains the key "delay" with the value None. The "open" key has the distinct Boolean value False. You can inspect the first with is None without confusing it with the second.',
      }),
      pyTask({
        id: 'damaged',
        title: 'Spot a damaged reply',
        prompt:
          'A reply can be cut off in the middle of a JSON object. Catch the decoder’s specific exception and return “damaged”. A complete object should still report its code.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import json

def read(body):
    try:
        data = json.loads(body)
    except {{0}}:
        return "damaged"
    return data["code"]`,
          slots: [
            { label: 'Decoder error', options: ['KeyError', 'json.JSONDecodeError', 'IndexError'] },
          ],
          cases: [
            { label: 'Cut off', run: `print(read('{"code":'))`, output: 'damaged' },
            { label: 'Complete', run: `print(read('{"code": "OK"}'))`, output: 'OK' },
          ],
        },
        hint: 'The failure happens before Python has a dictionary to look in.',
        guide:
          'json.loads raises json.JSONDecodeError for malformed JSON text. A missing dictionary key would be a separate problem after decoding.',
        worked: 'Choose json.JSONDecodeError.',
        insight: 'You caught a decoding failure',
        explain:
          'The partial text ends before a value and closing brace arrive. The handler recognises that parsing failure. It leaves unrelated mistakes, such as looking up an unexpected key, visible.',
      }),
      pyTask({
        id: 'encode',
        title: 'Send a reply back',
        prompt:
          'The sign must send JSON text with a Boolean value. Start with the Python dictionary and choose the operation that writes valid JSON, including double quotes and lowercase true.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import json

message = {"ready": True}
print({{0}})`,
          slots: [
            {
              label: 'Outgoing text',
              options: ['str(message)', 'json.loads(message)', 'json.dumps(message)'],
            },
          ],
          cases: [{ label: 'Reply body', run: '', output: '{"ready": true}' }],
        },
        hint: 'The direction has changed. You already have a Python object.',
        guide:
          'loads reads text. dumps produces text. Python’s own dictionary display can use single quotes and the capitalised Boolean True.',
        worked: 'Choose json.dumps(message).',
        insight: 'The reply uses JSON spelling',
        explain:
          'Encoding converts the dictionary to a JSON object written as text. The receiving program can decode that string to recover the value in its own language.',
      }),
    ],
    takeaway:
      'You can decode JSON, follow a path through lists and dictionaries, and keep failed responses separate from empty results.',
    bridge: 'How would you catch a mistake in the bike sign before anyone reads it?',
    deeper:
      'The standard library includes json. Outside the workshop you can install requests with pip from the Python Package Index (PyPI). After import requests, response = requests.get(url, timeout=5) asks a service for data. If it replies, board(response.status_code, response.text) uses the same status and body as our saved examples. A connection problem can raise an exception before you get a reply.',
  },
}
