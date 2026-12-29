import { topic } from '../../opening'
import { pyTask, type PythonUnit } from '../unit'

export const regex: PythonUnit = {
  concept: topic(
    'p7',
    'p-regex',
    'Checking text patterns',
    ['p-conditions', 'p-modules'],
    'Choose a regular expression and a matching method to validate an entire label',
    'Finding a matching piece proves the whole label is valid',
    'Stop a scanner accepting extra characters on a tag',
    'Validate sensor labels with a restricted prefix and a literal dot',
    'Adjust repetition, optional characters and case sensitivity',
  ),
  question: 'Why does a scanner accept a note that only contains a valid tag?',
  keywords:
    'regular expression regex re.search match fullmatch pattern validation digits character class raw string',
  lesson: {
    id: 'p-regex',
    version: 1,
    minutes: 8,
    afterFeedback: {
      id: 'suffix',
      reason: 'Change a scanner so it allows one optional letter at the end.',
    },
    steps: [
      pyTask({
        id: 'scan',
        role: 'explore',
        title: 'Scan a whole bin tag',
        prompt:
          'A bin tag is B followed by a single digit. Try three ways to look for this pattern. Accept the tag on its own and reject any extra text before or after it.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import re

def scan(text):
    found = {{0}}(r"B[0-9]", text)
    print(bool(found))`,
          slots: [{ label: 'How to look', options: ['re.search', 're.match', 're.fullmatch'] }],
          cases: [
            { label: 'Plain tag', run: 'scan("B7")', output: 'True' },
            { label: 'Note', run: 'scan("see B7")', output: 'False' },
            { label: 'Extra digit', run: 'scan("B70")', output: 'False' },
          ],
          notes: [
            'The re module reads patterns called regular expressions. [0-9] matches one digit from 0 to 9. bool turns a match into True and no match into False.',
          ],
        },
        hint: 'Which methods accept B70 because the beginning looks right?',
        guide:
          'search can find a piece anywhere. match starts at the beginning but can leave extra characters at the end.',
        worked: 'Choose re.fullmatch.',
        insight: 'The scanner checks the entire tag',
        explain:
          'fullmatch requires the pattern to account for every character. With an extra digit or a note before the B, the result is None, which becomes False.',
      }),
      pyTask({
        id: 'repeat',
        role: 'guide',
        title: 'Two letters on a locker',
        prompt:
          'A locker code has exactly two capital letters A to Z before a digit. Try changing the part that matches the letters. The brackets describe one character and the next symbol controls how often it repeats.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import re

def locker(code):
    pattern = r"{{0}}[0-9]"
    print(bool(re.fullmatch(pattern, code)))`,
          slots: [{ label: 'Letters', options: ['[A-Z]+', '[A-Z][A-Z]', '[A-Z]{2}', '[A-Z]'] }],
          cases: [
            { label: 'Two letters', run: 'locker("QS5")', output: 'True' },
            { label: 'One letter', run: 'locker("L5")', output: 'False' },
            { label: 'Three letters', run: 'locker("ABC5")', output: 'False' },
          ],
          notes: ['The + means one or more. {2} means exactly two.'],
        },
        hint: 'How many letters can a plus sign allow?',
        guide:
          'A single [A-Z] consumes just one capital. You can repeat that group of choices twice or use a count after it.',
        worked: 'Choose [A-Z]{2} or [A-Z][A-Z].',
        insight: 'Two patterns describe the same lockers',
        explain:
          'A character class chooses one character from its brackets. A count after the class applies to that whole choice. The two letters can be different.',
      }),
      pyTask({
        id: 'dot',
        role: 'guide',
        title: 'Does the dot have to be a dot?',
        prompt:
          'A plain dot in a pattern matches almost any one character. A backslash before it asks for an actual dot. Predict the two Boolean values for each label, separated by a space.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `import re

def compare(label):
    any_one = re.fullmatch(r"A.B", label)
    literal = re.fullmatch(r"A\\.B", label)
    print(bool(any_one), bool(literal))`,
          cases: [
            { label: 'Dash', run: 'compare("A-B")', output: 'True False' },
            { label: 'Period', run: 'compare("A.B")', output: 'True True' },
          ],
          notes: [
            'The r before the quotes makes a raw Python string. It passes the backslash on to the pattern reader.',
          ],
        },
        hint: 'Check the single character between A and B.',
        guide: 'The plain dot allows a dash or a period here. The escaped dot allows only one of those.',
        worked: 'Enter True False for the dash and True True for the period.',
        insight: 'You separated a wildcard from a literal',
        explain:
          'In the default mode a plain dot matches one character except a newline. Escaping the dot removes that special meaning.',
      }),
      pyTask({
        id: 'sensor',
        role: 'challenge',
        title: 'Register a pier sensor',
        prompt:
          'Accept only labels made of P or S, a literal dot and exactly two digits from 0 to 9. The entire label must obey the rule. A label with any extra text goes back for repair.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import re

def register(label):
    pattern = r"{{0}}{{1}}[0-9]{2}"
    if {{2}}(pattern, label):
        print("save")
    else:
        print("repair")`,
          slots: [
            { label: 'Prefix', options: ['[PS]', 'PS', '[A-Z]'] },
            { label: 'Separator', options: ['.', '\\.', '-'] },
            { label: 'Match', options: ['re.search', 're.fullmatch', 're.match'] },
          ],
          cases: [
            { label: 'Pier', run: 'register("P.04")', output: 'save' },
            { label: 'Shore', run: 'register("S.12")', output: 'save' },
            { label: 'Unknown sensor', run: 'register("Q.02")', output: 'repair' },
            { label: 'Wrong punctuation', run: 'register("P-04")', output: 'repair' },
            { label: 'Extra digit', run: 'register("S.123")', output: 'repair' },
            { label: 'Extra prefix', run: 'register("PS.04")', output: 'repair' },
          ],
        },
        hint: 'Inspect one type of rejected label at a time. What rules out Q? What rules out the dash?',
        guide:
          'Brackets offer a choice of one character. The separator must lose its wildcard meaning. Finally check what happens if a third digit follows a valid pair.',
        worked: 'Choose [PS], \\. and re.fullmatch.',
        insight: 'Only the two valid sensors get through',
        explain:
          'The class limits the first character, the backslash makes the dot literal, and the count applies only to the digit class. A whole-string match rejects any leftovers.',
      }),
    ],
    reviews: [
      pyTask({
        id: 'suffix',
        title: 'An optional express marker',
        prompt:
          'An order number contains one or more digits, sometimes followed by a single X for express delivery. Accept both forms. Reject an X on its own or a repeated marker.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import re

def order(tag):
    pattern = r"[0-9]{{0}}X{{1}}"
    print(bool(re.fullmatch(pattern, tag)))`,
          slots: [
            { label: 'Digit count', options: ['*', '+', '?'] },
            { label: 'X count', options: ['+', '?', '*'] },
          ],
          cases: [
            { label: 'Standard', run: 'order("71")', output: 'True' },
            { label: 'Express', run: 'order("5X")', output: 'True' },
            { label: 'Missing digits', run: 'order("X")', output: 'False' },
            { label: 'Two markers', run: 'order("5XX")', output: 'False' },
          ],
          notes: ['* allows zero or more. + requires one or more. ? allows zero or one.'],
        },
        hint: 'The digit and X follow different counting rules.',
        guide:
          'X by itself fails because a digit is required. The standard order has no X, but an express order can have only one.',
        worked: 'Choose + after the digits and ? after X.',
        insight: 'The marker is optional but limited',
        explain:
          'Each count applies to the item immediately before it. Together the two counts make a required number and an optional single letter.',
      }),
      pyTask({
        id: 'case',
        title: 'Read a faded label',
        prompt:
          'The word dock should work in any mix of uppercase and lowercase letters. Keep the rule that the word must fill the label.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import re

def accepted(label):
    found = re.fullmatch("dock", label, {{0}})
    print(bool(found))`,
          slots: [{ label: 'Flag for the comparison', options: ['0', 're.IGNORECASE'] }],
          cases: [
            { label: 'Mixed letters', run: 'accepted("DoCk")', output: 'True' },
            { label: 'Different word', run: 'accepted("deck")', output: 'False' },
            { label: 'Extra word', run: 'accepted("DOCK A")', output: 'False' },
          ],
          notes: ['A flag changes a matching rule. 0 requests the default behaviour.'],
        },
        hint: 'Which letters differ between DoCk and dock?',
        guide:
          'A flag for letter case lets D match d and C match c. fullmatch still checks every position.',
        worked: 'Choose re.IGNORECASE.',
        insight: 'Capital letters can vary',
        explain:
          'Case-insensitive matching changes which letters compare alike. A different vowel or an extra word still fails the pattern.',
      }),
      pyTask({
        id: 'first',
        title: 'Find a bay inside a note',
        prompt:
          'A clerk uses the same pattern twice on one note. Which Boolean values print when the bay code comes after a space? Type both with one space between them.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `import re

text = "see K9"
pattern = r"K[0-9]"
start = re.match(pattern, text)
anywhere = re.search(pattern, text)
print(bool(start), bool(anywhere))`,
          cases: [{ label: 'Clerk’s note', run: '', output: 'False True' }],
        },
        hint: 'Look at the first character in the whole note.',
        guide:
          'match needs K at the beginning. search can look farther along the string until it reaches K9.',
        worked: 'Enter False True.',
        insight: 'Only one method looks past the start',
        explain:
          'A search finds a match inside a longer message. A match anchored at the beginning cannot skip the word see.',
      }),
      pyTask({
        id: 'range',
        title: 'Choose a short crate code',
        prompt:
          'A crate needs two to four uppercase letters, including both limits. Choose a repetition count for the letter class.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import re

def crate(code):
    print(bool(re.fullmatch(r"[A-Z]{{0}}", code)))`,
          slots: [{ label: 'Range of lengths', options: ['{2,}', '{2,4}', '{4}', '{1,4}'] }],
          cases: [
            { label: 'Short', run: 'crate("A")', output: 'False' },
            { label: 'Minimum', run: 'crate("AB")', output: 'True' },
            { label: 'Maximum', run: 'crate("ABCD")', output: 'True' },
            { label: 'Long', run: 'crate("ABCDE")', output: 'False' },
          ],
          notes: [
            'In {m,n}, m gives the fewest repeats and n gives the most. Leaving n out removes the upper limit.',
          ],
        },
        hint: 'Which pattern would still allow five letters?',
        guide:
          'Fix the lower count at two. The upper count must allow the fourth letter and stop before the fifth.',
        worked: 'Choose {2,4}.',
        insight: 'You included both boundary lengths',
        explain:
          'The count accepts two, three or four choices from the letter class. fullmatch prevents a longer code from passing on just its first four letters.',
      }),
    ],
    takeaway:
      'You can describe a label with character classes and counts, and choose whether the pattern must fill the whole string.',
    bridge: 'Once a label matches, how can you take out just its number?',
    deeper:
      'A pattern and the method that applies it do separate jobs. Keep examples of text you mean to reject as well as text you mean to accept. For example, [0-9] specifies the ten ASCII digits. Python’s \\d can also match decimal digits from other writing systems.',
  },
}

export const groups: PythonUnit = {
  concept: topic(
    'p7',
    'p-groups',
    'Extracting matched text',
    ['p-regex', 'p-collections'],
    'Extract parts of a match, handle a missing match and rearrange captured text',
    'The first pair of parentheses captures group zero',
    'Read just the number on a crate label',
    'Turn a route code into a destination sign without losing leading zeros',
    'Reorder matched pieces and split a list at several separators',
  ),
  question: 'How can you lift just the number out of a crate label?',
  keywords:
    'regex re.search capture group extraction group findall re.sub replace split backreference None',
  lesson: {
    id: 'p-groups',
    version: 1,
    minutes: 9,
    afterFeedback: {
      id: 'relay',
      reason: 'Try a label whose useful number comes before the letters.',
    },
    steps: [
      pyTask({
        id: 'number',
        role: 'explore',
        title: 'Lift out the crate number',
        prompt:
          'The label carries letters, a dash and a number. Parentheses in the pattern save pieces of a match. Try each group to print only the number, including any leading zero.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import re

def crate(note):
    match = re.search(r"([A-Z]+)-([0-9]+)", note)
    if match:
        print(match.group({{0}}))
    else:
        print("missing")`,
          slots: [{ label: 'Group number', options: ['0', '1', '2'] }],
          cases: [
            { label: 'Long note', run: 'crate("move SEA-025 now")', output: '025' },
            { label: 'Short note', run: 'crate("P-9")', output: '9' },
          ],
        },
        hint: 'What do you see when you ask for group zero?',
        guide:
          'Group zero is the entire match. Count the opening parentheses from one. The first pair surrounds the letters.',
        worked: 'Choose 2.',
        insight: 'You kept just the digits',
        explain:
          'The second group contains the matched digit string. It stays text, so the 0 in 025 survives. The dash belongs to the whole match but neither saved group.',
      }),
      pyTask({
        id: 'missing',
        role: 'guide',
        title: 'Handle a note without a code',
        prompt:
          'A dispatch note may have no station code. Predict the word printed for each note. Watch what the if checks before asking for group 1.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `import re

def read(note):
    m = re.search(r"to=([A-Z]+)", note)
    if m:
        print(m.group(1))
    else:
        print("unknown")`,
          cases: [
            { label: 'Destination present', run: 'read("to=OAK from=ASH")', output: 'OAK' },
            { label: 'No letters after the sign', run: 'read("to=7")', output: 'unknown' },
          ],
        },
        hint: 'The plus sign requires at least one letter.',
        guide:
          'The first match stops before the space. In the second note no uppercase letter follows the equals sign, so m is None.',
        worked: 'Enter OAK and unknown.',
        insight: 'The missing code gets a safe fallback',
        explain:
          'A successful search produces a match object that has a group method. A failed search produces None. The condition keeps the group call inside the successful path.',
      }),
      pyTask({
        id: 'all',
        role: 'guide',
        title: 'Read every crate in order',
        prompt:
          'Turn a line with several crate labels into a list of their digit strings. findall looks for every non-overlapping match. Choose which part it should return.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import re

def numbers(line):
    matches = re.findall({{0}}, line)
    print(" ".join(matches))`,
          slots: [
            {
              label: 'Pattern to collect',
              options: ['r"C[0-9]+"', 'r"(C)[0-9]+"', 'r"C([0-9]+)"', 'r"([0-9]+)"'],
            },
          ],
          cases: [
            { label: 'Manifest', run: 'numbers("C07 C21 C2")', output: '07 21 2' },
            { label: 'Dock number mixed in', run: 'numbers("dock 8 C4 C4")', output: '4 4' },
          ],
          notes: [
            'With no capturing group, findall gives the complete matches. With one, it gives the contents of that group.',
          ],
        },
        hint: 'Use C to recognise a crate, but keep it out of the captured digits.',
        guide:
          'A pattern that asks only for numbers picks up dock 8 as well. Place C before the opening parenthesis.',
        worked: 'Choose r"C([0-9]+)".',
        insight: 'Only crate numbers came through',
        explain:
          'C is required to make a match. The single group tells findall to collect only the digits after it, in encounter order and with repeats.',
      }),
      pyTask({
        id: 'sign',
        role: 'challenge',
        title: 'Print the destination sign',
        prompt:
          'A valid ticket has two capital letters A to Z, a slash and exactly three digits. Print the digits first, then the letters. Print retry for any invalid ticket, including a longer code.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import re

def sign(code):
    rule = r"([A-Z]{2})/([0-9]{3})"
    m = {{0}}(rule, code)
    if m:
        print({{1}}, {{2}})
    else:
        print("retry")`,
          slots: [
            { label: 'Read ticket', options: ['re.search', 're.match', 're.fullmatch'] },
            { label: 'First on sign', options: ['m.group(0)', 'int(m.group(2))', 'm.group(2)'] },
            { label: 'Second on sign', options: ['m.group(1)', 'm.group(2)', 'm.group(0)'] },
          ],
          cases: [
            { label: 'Early service', run: 'sign("AB/007")', output: '007 AB' },
            { label: 'Night service', run: 'sign("QT/314")', output: '314 QT' },
            { label: 'Too many digits', run: 'sign("QT/3148")', output: 'retry' },
            { label: 'Extra letter', run: 'sign("ABC/007")', output: 'retry' },
            { label: 'Wrong separator', run: 'sign("AB-007")', output: 'retry' },
          ],
        },
        hint: 'One choice decides if the ticket is valid. The others decide what survives on the sign.',
        guide:
          'Check the whole ticket. The second group holds the digits as text. What happens to the zeros in 007 when you convert it to an integer?',
        worked: 'Choose re.fullmatch, m.group(2) and m.group(1).',
        insight: 'You changed the order and kept the code intact',
        explain:
          'A whole-string match rejects a fourth digit. The captures contain text without the slash. Printing the second group first changes the layout while preserving all three digits.',
      }),
    ],
    reviews: [
      pyTask({
        id: 'relay',
        title: 'Relay the reading',
        prompt:
          'A sensor writes the reading first and the unit second with no space. Use re.sub to print the unit first, then a space and the reading. Keep all the digits.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import re

def relay(text):
    rule = r"([0-9]+)([a-z]+)"
    print(re.sub(rule, {{0}}, text))`,
          slots: [
            {
              label: 'Replacement text',
              options: ['r"\\1 \\2"', 'r"\\2 \\1"', 'r"\\2 \\2"'],
            },
          ],
          cases: [
            { label: 'One measurement', run: 'relay("05kg")', output: 'kg 05' },
            { label: 'Two measurements', run: 'relay("7cm, 8mm")', output: 'cm 7, mm 8' },
          ],
          notes: [
            'In a raw replacement string, \\1 stands for the first capture and \\2 for the second.',
          ],
        },
        hint: 'Which pair of parentheses contains the letters?',
        guide:
          'Group one holds 05 and group two holds kg. Put the reference to the unit first in the replacement.',
        worked: 'Choose r"\\2 \\1".',
        insight: 'Every measurement changed places',
        explain:
          'sub replaces each match using its own captures. The comma and space between matches are outside the pattern, so they stay in place.',
      }),
      pyTask({
        id: 'split',
        title: 'Separate a mixed shopping list',
        prompt:
          'Some names have commas between them, others have several spaces. Split each run of commas or spaces into one break and join the resulting names with a bar.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `import re

def shopping(text):
    names = re.split({{0}}, text)
    print("|".join(names))`,
          slots: [{ label: 'Separator pattern', options: ['r","', 'r"[, ]"', 'r"[, ]+"', 'r" +"'] }],
          cases: [
            { label: 'Spaces after a comma', run: 'shopping("ink,  clay")', output: 'ink|clay' },
            { label: 'Mixed gaps', run: 'shopping("oil  tea,,rice")', output: 'oil|tea|rice' },
          ],
        },
        hint: 'If each adjacent separator matches on its own, what sits between two of them?',
        guide:
          'The brackets can include both comma and space. A plus after the brackets takes an entire run in one match.',
        worked: 'Choose r"[, ]+".',
        insight: 'Each gap makes one break',
        explain:
          'split keeps the text between matches. Matching a whole run prevents an empty name appearing between adjacent commas or spaces.',
      }),
      pyTask({
        id: 'pair',
        title: 'A pair in each match',
        prompt:
          'With two capturing groups, findall returns a pair for every match. Predict the letter and number printed from the last pair, with one space between them.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `import re

pairs = re.findall(r"([A-Z])([0-9]+)", "Q8 R03")
letter, number = pairs[-1]
print(letter, number)`,
          cases: [{ label: 'Last pair', run: '', output: 'R 03' }],
        },
        hint: 'Read the last match first. Where does the first group end?',
        guide:
          'The last pair comes from R03. The first group takes one letter and the second takes both digits as a string.',
        worked: 'Enter R 03.',
        insight: 'Each pair keeps its own fields',
        explain:
          'Each result is a tuple with one item per captured group. Unpacking gives the two strings separate names without converting either value.',
      }),
      pyTask({
        id: 'first',
        title: 'Replace just the first call',
        prompt:
          'A warning appears twice. The count setting limits the number of replacements. Predict the entire message after this call.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `import re

text = "bell 3, bell 5"
print(re.sub(r"bell [0-9]", "sent", text, count=1))`,
          cases: [{ label: 'Radio log', run: '', output: 'sent, bell 5' }],
        },
        hint: 'Which part of the message matches first from the left?',
        guide:
          'The first match includes bell, a space and 3. The comma falls outside that match. The count is already used up.',
        worked: 'Enter sent, bell 5.',
        insight: 'The second call stays in the log',
        explain:
          'count=1 limits the substitution to the first match. Without that limit both calls would change.',
      }),
    ],
    takeaway:
      'You can capture pieces of a pattern, check for a missing match and use matched text in a different order.',
    bridge: 'How could each labelled crate keep track of its own contents?',
    deeper:
      'A group can also have a name. For example, (?P<port>[A-Z]+) saves its letters under port so you can call match.group("port"). A name can keep the code readable if another group later appears before it.',
  },
}
