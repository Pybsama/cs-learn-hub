import { courses, lessonOwner } from '../../src/curriculum/courses.ts'
// Each warm-up has its own data, separate from the corresponding lesson and reviews.
export type Puzzle = {
  slug: string
  lesson: string
  topic: string
  question: string
  description: string
  example: string
  prompt: string
  choices: [string, string, string]
  answer: string
  explanation: string
  extension: string
  action: string
  related: string
}

const questions: Puzzle[] = [
  {
    slug: 'binary-to-decimal',
    lesson: 'bits',
    topic: 'Binary to decimal',
    question: 'What number is 1011 in binary?',
    description:
      'Read four bits as switches, convert a binary number to decimal and use a lighthouse to signal a boat.',
    example: 'Weight    8   4   2   1\nSwitch    1   0   1   1',
    prompt: 'Add the weights of the switches that are on. What total reaches the boat?',
    choices: ['3', '11', '14'],
    answer: '11',
    explanation:
      'Each 1 turns on the weight above it. The first switch contributes 8, the second skips 4, and the last two contribute 2 and 1. That gives 8 + 2 + 1 = 11. Counting just the lit switches gives 3 and loses their positions.',
    extension:
      'Turn the last 1 off. The pattern becomes 1010 and the total falls by one. Turning off the first 1 instead gives 0011 and removes eight. Reading from right to left, each place is worth twice as much as its neighbour.',
    action: 'Try the lighthouse',
    related: 'arrays',
  },
  {
    slug: 'python-range',
    lesson: 'py-loop',
    topic: 'Python range()',
    question: 'Where does Python’s range() stop?',
    description:
      'Predict the output of a Python for loop, trace its step size and fix a missing number in a cabin sign.',
    example: 'for i in range(2, 8, 2):\n    print(i)',
    prompt: 'Which numbers appear, one per line?',
    choices: ['2 4 6 8', '2 3 4 5 6 7', '2 4 6'],
    answer: '2 4 6',
    explanation:
      'The three arguments give the start, stop and step. Begin at 2 and add 2 after each print. The next values are 4, 6 and 8. The loop stops before 8 because the stop value is excluded.',
    extension:
      'Change the step to −2 and reverse the boundaries. Now range(8, 2, -2) produces 8, 6 and 4. The stop is still excluded. Keeping the original boundaries with that negative step would give an empty range.',
    action: 'Number the cabin doors',
    related: 'py-input',
  },
  {
    slug: 'sql-inner-vs-left-join',
    lesson: 'sql-join',
    topic: 'SQL INNER JOIN vs LEFT JOIN',
    question: 'Which rows survive a LEFT JOIN?',
    description:
      'Compare two SQL joins on the same tables. See why an unmatched row remains and why one match can produce several rows.',
    example: 'Docks         Boats\nA             Kite → A\nB             Swan → A',
    prompt: 'Start with Docks and LEFT JOIN Boats on the dock letter. How many result rows do you get?',
    choices: ['2', '3', '4'],
    answer: '3',
    explanation:
      'Dock A pairs with Kite and again with Swan. Dock B has no match, so the LEFT JOIN keeps B once with NULL in the boat columns. That makes three rows. An INNER JOIN keeps only the two matching pairs.',
    extension:
      'Move Swan to B and try again. Now both docks have exactly one match. Both joins produce two rows. Compare the number of matches per dock before predicting the size of a join.',
    action: 'Match cargo to bays',
    related: 'sql-group',
  },
  {
    slug: 'binary-search',
    lesson: 'search',
    topic: 'Binary search',
    question: 'How can one look rule out four lockers?',
    description:
      'Trace a binary search by hand, then compare it with a linear scan in a row of parcel lockers.',
    example: 'Target    17\nRow   3  5  8  12  14  17  20',
    prompt:
      'The row is sorted. You open the middle locker and find 12. How many lockers could still contain 17?',
    choices: ['3', '4', '6'],
    answer: '3',
    explanation:
      'The three numbers to the left are all at most 12. The middle locker also misses. Cross out those four positions and keep 14, 17 and 20. The middle of the remaining three holds 17, so the search takes two looks.',
    extension:
      'Shuffle the row and put 17 on the far left. Finding 12 in the middle now tells you nothing about which way to go. A linear scan can still find the target by visiting the lockers in order.',
    action: 'Search the lockers',
    related: 'growth',
  },
  {
    slug: 'c-array-index',
    lesson: 'arrays',
    topic: 'Array indexing in C',
    question: 'Why does a C array start at zero?',
    description: 'Find a value by its offset and spot the first out-of-bounds index in a short C array.',
    example: 'int tide[] = {6, 9, 4, 7};\nint last = tide[3];',
    prompt: 'What value ends up in last?',
    choices: ['4', 'Out of bounds', '7'],
    answer: '7',
    explanation:
      'An index counts how many elements to move from the beginning. At offset 0 you have 6. Move one place to 9, two to 4 and three to 7. Four elements give four usable indices, from 0 through 3.',
    extension:
      'Try writing the stopping rule for a loop. With four elements, i < 4 keeps every nonnegative index in range. Using i <= 4 would also read tide[4]. That read has undefined behaviour in C.',
    action: 'Inspect the tide readings',
    related: 'search',
  },
  {
    slug: 'python-input-int',
    lesson: 'py-input',
    topic: 'Python input() and int()',
    question: 'Why does doubling 5 give 55 in Python?',
    description:
      'See what input() returns, compare string repetition with multiplication and practise converting text to integers.',
    example: 'n = input()    # type 5\nprint(n * 2)\nprint(int(n) * 2)',
    prompt: 'What appears on the two lines, in order?',
    choices: ['55 then 10', '10 then 10', '55 then 55'],
    answer: '55 then 10',
    explanation:
      'input() returns a string. Repeating the text “5” twice prints 55. The second line converts the text into the integer 5 before multiplying. That result is 10.',
    extension:
      'Type 05 next. The first print keeps both zeros and shows 0505. The second still gives 10. Try a word and the conversion raises ValueError. A program can catch that error and ask for a whole number.',
    action: 'Test the costume maker',
    related: 'py-loop',
  },
  {
    slug: 'sql-count-null',
    lesson: 'sql-group',
    topic: 'SQL COUNT(*) vs COUNT(column)',
    question: 'Can an empty club have a count of one?',
    description:
      'Compare COUNT(*) and COUNT(column) after a LEFT JOIN. Find the right count for a club with no bookings.',
    example: 'Club      Booking ID\nChess     21\nChess     24\nDrama     NULL',
    prompt:
      'These rows come from a LEFT JOIN. For Drama, what do COUNT(*) and COUNT(booking_id) return, in that order?',
    choices: ['0 and 0', '1 and 1', '1 and 0'],
    answer: '1 and 0',
    explanation:
      'COUNT(*) counts the one result row for Drama. COUNT(booking_id) counts only rows where the ID has a value. The join kept Drama with a NULL booking ID, so the second count is zero.',
    extension:
      'Group by club and count the booking ID again. Chess has two real bookings. If a booking can lack a description, counting descriptions could miss it. Pick a column that is always filled for a real booking.',
    action: 'Count the club events',
    related: 'sql-join',
  },
  {
    slug: 'big-o-binary-search',
    lesson: 'growth',
    topic: 'Big O of binary search',
    question: 'What changes when a sorted list doubles?',
    description:
      'Compare worst-case search costs, count probes and see why binary search grows logarithmically.',
    example: 'Sorted list   7 items\nTarget        larger than all 7',
    prompt:
      'Check the middle item and halve the remaining range each time. How many items do you inspect before you know the target is absent?',
    choices: ['2', '3', '7'],
    answer: '3',
    explanation:
      'Look at the fourth item. Only three larger candidates remain. Look at the sixth, leaving one. Look at the seventh and the range is empty. Three probes settle the question.',
    extension:
      'Add eight items to make fifteen. The candidate counts now fall from 15 to 7, 3, 1 and 0. Just one extra probe handles that longer row. This repeated halving gives O(log n) worst-case search time. A linear scan of an unordered row may need all n probes.',
    action: 'Compare search costs',
    related: 'search',
  },
  {
    slug: 'python-print-vs-return',
    lesson: 'p-functions',
    topic: 'CS50P · print and return',
    question: 'Why does Python print None after the right number?',
    description:
      'Follow a function call through a tiny program. Find out which value goes to the screen and which one comes back to the caller.',
    example: 'def double(n):\n    print(n * 2)\n\nanswer = double(4)\nprint(answer)',
    prompt: 'The first line of output is 8. What appears on the second line?',
    choices: ['8', 'None', '4'],
    answer: 'None',
    explanation:
      'The call to print displays 8. Then double reaches the end of its body without a return statement. Python returns None, so that is the value stored in answer.',
    extension:
      'Replace print(n * 2) with return n * 2. The function now sends 8 back to the caller. Only the last line prints, so you see 8 once. You could also use answer in another calculation.',
    action: 'Fix the ticket printer',
    related: 'p-assertions',
  },
  {
    slug: 'python-assert',
    lesson: 'p-assertions',
    topic: 'CS50P · Python assertions',
    question: 'Which test catches the mistake?',
    description:
      'A function should square a number. Two tests pass even though the code is wrong. Find a value that reveals the mistake.',
    example: 'def square(n):\n    return n + n',
    prompt: 'Which assertion fails when you run it with this function?',
    choices: ['assert square(0) == 0', 'assert square(2) == 4', 'assert square(3) == 9'],
    answer: 'assert square(3) == 9',
    explanation:
      'Adding 3 to itself gives 6. Squaring 3 gives 9. The comparison is false, so Python raises AssertionError. Doubling and squaring happen to agree at 0 and 2.',
    extension:
      'Change the function to return n * n. All three assertions now pass. Try one more input, such as −2, to check how the function handles negative numbers.',
    action: 'Test a ticket machine',
    related: 'p-functions',
  },
]

// The same list drives the directory, static lessons, sitemap and release checks.
export const puzzles = questions.filter((question) => {
  const owner = lessonOwner(question.lesson)
  if (!owner) throw new Error(`Public practice links to missing lesson ${question.lesson}`)
  return courses[owner].status === 'published'
})
