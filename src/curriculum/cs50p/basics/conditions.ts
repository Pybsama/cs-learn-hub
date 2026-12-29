import { topic } from '../../opening'
import { pyTask, type PythonUnit } from '../unit'

export const conditions: PythonUnit = {
  concept: topic(
    'p1',
    'p-conditions',
    'Choosing a branch',
    ['p-functions'],
    'Order if, elif and else branches and test the exact cutoffs',
    'An elif branch runs every time its own test is true',
    'Find the first group that qualifies for a discount',
    'Classify a battery reading at two different boundaries',
    'Detect an exact match, overlapping branches and a reversed scale',
  ),
  question: 'Does a group of six get the discount for six or more?',
  keywords: 'conditional if elif else branch comparison equal greater less cutoff order boundary',
  lesson: {
    id: 'p-conditions',
    version: 1,
    minutes: 7,
    afterFeedback: {
      id: 'platform',
      reason:
        'Switch the direction of the scale. Which platform serves a train arriving exactly on time?',
    },
    steps: [
      pyTask({
        id: 'discount',
        role: 'explore',
        title: 'Six riders, one discount',
        prompt:
          'Groups of six or more get a discount. Change the test after if and compare the price labels for five, six and seven riders.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def fare(size):
    if {{0}}:
        return "group"
    else:
        return "regular"`,
          slots: [{ label: 'Discount rule', options: ['size > 6', 'size == 6', 'size >= 6'] }],
          cases: [
            { label: 'Five riders', run: 'print(fare(5))', output: 'regular' },
            { label: 'Six riders', run: 'print(fare(6))', output: 'group' },
            { label: 'Seven riders', run: 'print(fare(7))', output: 'group' },
          ],
        },
        hint: 'Try a change and watch the groups of six and seven together.',
        guide:
          'Python runs the indented line under if when its test is true. > means greater than, == tests equality and >= includes both.',
        worked: 'Choose size >= 6.',
        insight: 'You included the first eligible group',
        explain:
          'The comparison is true for 6 and 7. When it is false, as for 5, Python follows else. A test at the exact cutoff catches an error that checking just 5 and 7 would miss.',
      }),
      pyTask({
        id: 'sailing',
        role: 'guide',
        title: 'Which message wins?',
        prompt:
          'A board uses elif to ask another question only when the earlier test fails. Predict each message, even when more than one comparison would be true.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def board(minutes):
    if minutes <= 2:
        return "last call"
    elif minutes <= 8:
        return "boarding"
    else:
        return "wait"`,
          cases: [
            { label: 'At the gate', run: 'print(board(2))', output: 'last call' },
            { label: 'A little time', run: 'print(board(6))', output: 'boarding' },
            { label: 'Early', run: 'print(board(9))', output: 'wait' },
          ],
        },
        hint: 'Start at the top for each call.',
        guide:
          'At 2 minutes, the first test succeeds. At 6 it fails, so Python tries 6 <= 8. At 9 neither comparison succeeds.',
        worked: 'Enter last call, boarding and wait in that order.',
        insight: 'The first true branch wins',
        explain:
          'An if, elif, else chain picks one branch. The first test has already handled everything at or below 2 by the time the second test runs. That leaves values above 2 through 8 for boarding.',
      }),
      pyTask({
        id: 'parcel',
        role: 'guide',
        title: 'Find the hidden parcel size',
        prompt:
          'A parcel over 10 kg needs a cart. A parcel over 4 kg up to and including 10 kg needs a trolley. The rest can go by hand. Repair the order of the tests.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def carry(kg):
    if {{0}}:
        return "cart"
    elif {{1}}:
        return "trolley"
    return "hand"`,
          slots: [
            { label: 'First test', options: ['kg > 4', 'kg > 10', 'kg >= 10'] },
            { label: 'Next test', options: ['kg > 10', 'kg >= 4', 'kg > 4'] },
          ],
          cases: [
            { label: 'Hand limit', run: 'print(carry(4))', output: 'hand' },
            { label: 'Medium box', run: 'print(carry(5))', output: 'trolley' },
            { label: 'Trolley limit', run: 'print(carry(10))', output: 'trolley' },
            { label: 'Heavy box', run: 'print(carry(11))', output: 'cart' },
          ],
        },
        hint: 'A parcel of 11 kg is also heavier than 4 kg. Which label should it reach first?',
        guide:
          'Deal with the heaviest parcels first. Then check whether the remaining parcel is heavier than 4. The last return runs only if neither earlier return ran.',
        worked: 'Choose kg > 10 followed by kg > 4.',
        insight: 'The middle size has a path',
        explain:
          'Putting kg > 4 first would send every heavier parcel to the cart. Checking kg > 10 first lets 10 reach the trolley and 4 fall through to hand delivery.',
      }),
      pyTask({
        id: 'battery',
        role: 'challenge',
        title: 'Set a battery indicator',
        prompt:
          'Below 15 percent the indicator says “low”. From 15 through 40 it says “charge”. Above 40 it says “ready”. Complete both tests.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def battery(level):
    if {{0}}:
        return "low"
    elif {{1}}:
        return "charge"
    else:
        return "ready"`,
          slots: [
            { label: 'Low signal', options: ['level <= 15', 'level < 15', 'level < 40'] },
            { label: 'Charge signal', options: ['level < 40', 'level > 15', 'level <= 40'] },
          ],
          cases: [
            { label: '14 percent', run: 'print(battery(14))', output: 'low' },
            { label: '15 percent', run: 'print(battery(15))', output: 'charge' },
            { label: '40 percent', run: 'print(battery(40))', output: 'charge' },
            { label: '41 percent', run: 'print(battery(41))', output: 'ready' },
          ],
        },
        hint: 'Follow the two numbers that belong at the ends of “charge”.',
        guide:
          '15 must get past the first test. The second test needs to accept 40 and let 41 reach else.',
        worked: 'Choose level < 15 and level <= 40.',
        insight: 'Both edges show the right message',
        explain:
          'The first branch removes every reading below 15. Among the readings left over, the second comparison includes 40. That puts both 15 and 40 in the middle branch.',
      }),
    ],
    reviews: [
      pyTask({
        id: 'platform',
        title: 'Route an arriving train',
        prompt:
          'The number of minutes late is negative for an early train. Send early trains to platform A, trains exactly on time to B and late trains to C.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def platform(late):
    if {{0}}:
        return "C"
    elif {{1}}:
        return "B"
    return "A"`,
          slots: [
            { label: 'Late train', options: ['late >= 0', 'late > 0', 'late < 0'] },
            { label: 'On time', options: ['late < 0', 'late != 0', 'late == 0'] },
          ],
          cases: [
            { label: 'Early', run: 'print(platform(-1))', output: 'A' },
            { label: 'On time', run: 'print(platform(0))', output: 'B' },
            { label: 'Delayed', run: 'print(platform(1))', output: 'C' },
          ],
        },
        hint: 'Zero must reach the second test.',
        guide:
          'Test the positive delays first. Then choose the equality comparison that accepts exactly zero.',
        worked: 'Choose late > 0 and late == 0.',
        insight: 'Zero got its own platform',
        explain:
          'The positive numbers leave through the first return. The second branch picks out zero. Only negative numbers can reach the final return.',
      }),
      pyTask({
        id: 'double',
        title: 'Two signs light up',
        prompt:
          'Here the second test starts with another if. Predict the entire output, putting each printed word on its own line.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `height = 12
if height >= 10:
    print("tall")
if height >= 12:
    print("extra")
else:
    print("small")`,
          cases: [{ label: 'Sign lights', run: '', output: 'tall\nextra' }],
        },
        hint: 'Which if does the else belong to?',
        guide:
          'The first if prints tall. There is no return to end the program. Start the second if with the same height of 12.',
        worked: 'Enter tall on the first line and extra on the second.',
        insight: 'Two independent tests can both run',
        explain:
          'The second if begins a new choice and its condition is true. Its else is skipped. Using elif there would link the tests into a single choice and print only tall.',
      }),
      pyTask({
        id: 'station',
        title: 'Find the exact station',
        prompt:
          'Print “here” only for station code "04". The sign must distinguish "04" from "4" and from longer codes.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def sign(code):
    if {{0}}:
        return "here"
    return "next"`,
          slots: [
            { label: 'Station test', options: ['int(code) == 4', 'code != "04"', 'code == "04"'] },
          ],
          cases: [
            { label: 'Two digits', run: 'print(sign("04"))', output: 'here' },
            { label: 'Short code', run: 'print(sign("4"))', output: 'next' },
            { label: 'Long code', run: 'print(sign("004"))', output: 'next' },
          ],
        },
        hint: 'What happens to a leading zero during conversion?',
        guide:
          'The three codes represent the same integer. Compare the original strings. == means equal and != means different.',
        worked: 'Choose code == "04".',
        insight: 'The spelling determined the route',
        explain:
          'Equality on strings compares their characters in order. A numeric comparison would lose the distinction among these station codes.',
      }),
      pyTask({
        id: 'shade',
        title: 'Check the missing shade',
        prompt:
          'The paint chart never seems to print “navy”. Predict what it actually prints for both samples.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def shade(blue):
    if blue > 0:
        return "blue"
    elif blue > 8:
        return "navy"
    return "grey"`,
          cases: [
            { label: 'Dark sample', run: 'print(shade(10))', output: 'blue' },
            { label: 'Neutral sample', run: 'print(shade(0))', output: 'grey' },
          ],
        },
        hint: 'Before a sample can reach elif, which comparison must fail?',
        guide: 'Every value above 8 is also above 0. A sample of 0 fails both comparisons.',
        worked: 'Enter blue and grey.',
        insight: 'You found an unreachable branch',
        explain:
          'All positive samples return "blue" before Python can check for "navy". Put the more specific test and its matching return first to make both shades possible.',
      }),
    ],
    takeaway:
      'You can trace a chain of branches, spot a hidden case and check what happens exactly at a cutoff.',
    bridge: 'What if boarding depends on two conditions at once?',
    deeper:
      'An if checks a condition. Each elif is considered only if all the preceding tests failed. A separate if starts a new check. In Python 3.10 and later, match and case can select among several fixed labels. Comparisons work well for thresholds. To examine a boundary, try the boundary value itself and the nearest meaningful value on either side.',
  },
}

export const logic: PythonUnit = {
  concept: topic(
    'p1',
    'p-logic',
    'Combining conditions',
    ['p-conditions'],
    'Combine comparisons with the Boolean operators “and”, “or” and “not”',
    'One true condition is enough for every combined test',
    'Set a boarding gate that checks a ticket and a seat',
    'Apply a closure rule to two alternative ways into a museum',
    'Check a single open edge, parity and a short-circuit guard',
  ),
  question: 'Can a valid ticket get you onto a full ferry?',
  keywords:
    'boolean bool comparison and or not parentheses chained operators modulo remainder short circuit',
  lesson: {
    id: 'p-logic',
    version: 1,
    minutes: 7,
    afterFeedback: {
      id: 'stream',
      reason: 'Try another pair of alternatives controlled by one shared limit.',
    },
    steps: [
      pyTask({
        id: 'boarding',
        role: 'explore',
        title: 'Can the rider board?',
        prompt:
          'A ticket is valid when ticket is True. There must also be a spare seat. Change the rule so neither a ticket alone nor a spare seat alone is enough.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def board(ticket, seats):
    return {{0}}`,
          slots: [
            {
              label: 'Boarding rule',
              options: ['ticket or seats > 0', 'ticket and seats > 0', 'ticket and seats >= 0'],
            },
          ],
          cases: [
            { label: 'Full ferry', run: 'print(board(True, 0))', output: 'False' },
            { label: 'No ticket', run: 'print(board(False, 2))', output: 'False' },
            { label: 'Last seat', run: 'print(board(True, 1))', output: 'True' },
          ],
        },
        hint: 'Use the two cases where just one requirement is met.',
        guide:
          'True and False are Boolean values. The operator “or” accepts either test passing. The operator “and” requires both tests to pass. A spare seat means the count is above zero.',
        worked: 'Choose ticket and seats > 0.',
        insight: 'Both requirements count',
        explain:
          'On a full ferry, ticket can be True while seats > 0 is False. Joining those tests with “and” gives False. Both tests pass for a ticket holder taking the last seat.',
      }),
      pyTask({
        id: 'flags',
        role: 'guide',
        title: 'Which boats can be seen?',
        prompt:
          'A lamp or a bright flag makes a boat visible. Predict True or False for each boat. Use the capital first letter that Python prints.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def visible(lamp, flag):
    return lamp or flag`,
          cases: [
            { label: 'Flag alone', run: 'print(visible(False, True))', output: 'True' },
            { label: 'Both signals', run: 'print(visible(True, True))', output: 'True' },
            { label: 'No signal', run: 'print(visible(False, False))', output: 'False' },
          ],
        },
        hint: 'Does showing a second signal cancel the first one?',
        guide:
          'The operator “or” needs at least one true test. Check the boat with both signals before the boat with neither.',
        worked: 'Enter True, True and False.',
        insight: 'Either signal is enough',
        explain:
          'With Boolean values, “or” gives False only when both inputs are False. The boat that shows two signals still meets the rule.',
      }),
      pyTask({
        id: 'closure',
        role: 'guide',
        title: 'A closing time for both queues',
        prompt:
          'A rider may use a pass or a ticket, but everyone must wait if the gate is closed. Use parentheses to group the alternatives. The operator “not” flips True and False.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def enter(card, ticket, closed):
    return {{0}}`,
          slots: [
            {
              label: 'Gate test',
              options: [
                'card or ticket and not closed',
                '(card or ticket) and closed',
                '(card or ticket) and not closed',
              ],
            },
          ],
          cases: [
            { label: 'Card at a shut gate', run: 'print(enter(True, False, True))', output: 'False' },
            { label: 'Ticket at an open gate', run: 'print(enter(False, True, False))', output: 'True' },
            { label: 'Empty hands', run: 'print(enter(False, False, False))', output: 'False' },
          ],
        },
        hint: 'Watch the card holder when the gate is closed.',
        guide:
          'Python groups “and” more tightly than “or”. Put card or ticket in parentheses so the gate check applies to both.',
        worked: 'Choose (card or ticket) and not closed.',
        insight: 'One check now covers both queues',
        explain:
          'Without the parentheses, a True card alone can make the whole expression true. Grouping the alternatives first lets not closed reject either form of entry at a shut gate.',
      }),
      pyTask({
        id: 'workshop',
        role: 'challenge',
        title: 'Admit a museum visitor',
        prompt:
          'Members and guests with passes may enter from hour 9 until just before hour 17. Visitors need either a membership or a guest pass. Complete both checks.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def admit(member, guest, hour):
    pass_ok = {{0}}
    time_ok = {{1}}
    return pass_ok and time_ok`,
          slots: [
            { label: 'Pass check', options: ['member and guest', 'member or guest', 'not guest'] },
            {
              label: 'Opening hours',
              options: ['hour > 9 and hour <= 17', 'hour >= 9 or hour < 17', 'hour >= 9 and hour < 17'],
            },
          ],
          cases: [
            { label: 'Member at opening', run: 'print(admit(True, False, 9))', output: 'True' },
            { label: 'Guest after lunch', run: 'print(admit(False, True, 14))', output: 'True' },
            { label: 'No pass', run: 'print(admit(False, False, 12))', output: 'False' },
            { label: 'Before opening', run: 'print(admit(True, True, 8))', output: 'False' },
            { label: 'At closing', run: 'print(admit(False, True, 17))', output: 'False' },
          ],
        },
        hint: 'Separate the ways to qualify from the limits that everyone shares.',
        guide:
          'A single pass must work. The clock needs to meet both bounds. Include 9 in the lower test and exclude 17 in the upper test.',
        worked: 'Choose member or guest and then hour >= 9 and hour < 17.',
        insight: 'One rule handles both kinds of pass',
        explain:
          'The first expression accepts either pass. The second accepts hours from 9 through 16 for these whole-hour inputs. The final “and” requires a visitor to qualify on both counts.',
      }),
    ],
    reviews: [
      pyTask({
        id: 'stream',
        title: 'Keep a concert in sync',
        prompt:
          'Stream a concert if Wi-Fi or a cable is available, provided the player is unmuted. The flag muted is True when sound is off.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def play(wifi, cable, muted):
    online = {{0}}
    return {{1}}`,
          slots: [
            { label: 'Connection', options: ['wifi and cable', 'wifi or cable', 'not cable'] },
            {
              label: 'Play with sound',
              options: ['online or not muted', 'online and muted', 'online and not muted'],
            },
          ],
          cases: [
            { label: 'Cable only', run: 'print(play(False, True, False))', output: 'True' },
            { label: 'Wi-Fi only', run: 'print(play(True, False, False))', output: 'True' },
            { label: 'Muted', run: 'print(play(True, True, True))', output: 'False' },
            { label: 'Disconnected', run: 'print(play(False, False, False))', output: 'False' },
          ],
        },
        hint: 'Check the muted player even when both connections work.',
        guide:
          'Combine the two connections with “or”. Then require a working connection and the opposite of muted.',
        worked: 'Choose wifi or cable, followed by online and not muted.',
        insight: 'The sound switch applies either way',
        explain:
          'Either connection can make online True. When muted is True, the expression “not muted” gives False and blocks playback.',
      }),
      pyTask({
        id: 'times',
        title: 'Read a chained comparison',
        prompt:
          'Python lets you write two comparisons in a row. The middle number must satisfy both. Predict the single line of three answers with spaces between them.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def inside(x):
    return 2 < x <= 5

print(inside(2), inside(4), inside(5))`,
          cases: [{ label: 'Three positions', run: '', output: 'False True True' }],
        },
        hint: 'One end uses < and the other uses <=.',
        guide:
          'Read 2 < x <= 5 as 2 < x and x <= 5. At x = 2 the first comparison fails. Try 4 and 5 next.',
        worked: 'Enter False True True.',
        insight: 'You read both ends of the interval',
        explain:
          'The open lower end leaves out 2. The closed upper end admits 5. Every number between them, such as 4, passes both comparisons.',
      }),
      pyTask({
        id: 'pairs',
        title: 'Fill every pair of seats',
        prompt:
          'A team needs at least one pair, with nobody left over. The % operator gives the remainder after division. Check for a positive even number of players.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `def pairs(n):
    return {{0}} and {{1}}`,
          slots: [
            { label: 'Number of players', options: ['n >= 0', 'n > 0'] },
            { label: 'Pairing rule', options: ['n % 2 == 1', 'n % 2 == 0', 'n / 2 == 0'] },
          ],
          cases: [
            { label: 'Empty team', run: 'print(pairs(0))', output: 'False' },
            { label: 'One pair', run: 'print(pairs(2))', output: 'True' },
            { label: 'One left over', run: 'print(pairs(5))', output: 'False' },
            { label: 'Three pairs', run: 'print(pairs(6))', output: 'True' },
          ],
        },
        hint: 'Dividing zero by two also leaves a remainder of zero.',
        guide:
          'Require a number above zero. Then check that dividing it by 2 leaves a remainder equal to zero.',
        worked: 'Choose n > 0 and n % 2 == 0.',
        insight: 'You handled the empty team too',
        explain:
          'An even number splits into pairs with zero left over. The separate positive check excludes the empty team, which would pass the remainder test alone.',
      }),
      pyTask({
        id: 'ratio',
        title: 'Will Python divide by zero?',
        prompt:
          'With “and”, Python skips the second test if the first one is false. Predict whether each box averages at least three items per bag.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `def packed(items, bags):
    return bags > 0 and items / bags >= 3`,
          cases: [
            { label: 'No bags', run: 'print(packed(8, 0))', output: 'False' },
            { label: 'Exactly three', run: 'print(packed(6, 2))', output: 'True' },
            { label: 'Less than three', run: 'print(packed(8, 3))', output: 'False' },
          ],
        },
        hint: 'Check bags > 0 before doing any division.',
        guide:
          'When bags is zero, the first comparison already decides the answer. With two bags the average is exactly 3. With three bags it is less than 3.',
        worked: 'Enter False, True and False.',
        insight: 'The guard prevented a bad division',
        explain:
          'This shortcut is called short-circuit evaluation. Checking the bag count first keeps Python from dividing by zero. Reversing the tests would attempt the division too soon.',
      }),
    ],
    takeaway:
      'You can express alternatives, combine requirements and check that a rule still works when one input changes.',
    bridge: 'How would you apply a boarding rule to a line of fifty riders?',
    deeper:
      'With Boolean inputs, “and” requires both to be true. “or” needs at least one. Python checks from left to right and skips work once the answer is settled. With other types, these operators can return one of the original values. For example, "" or "guest" gives the string "guest".',
  },
}
