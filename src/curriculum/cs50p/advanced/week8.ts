import { topic } from '../../opening'
import { pyTask, type PythonUnit } from '../unit'

export const objects: PythonUnit = {
  concept: topic(
    'p8',
    'p-objects',
    'Objects & methods',
    ['p-functions', 'p-collections'],
    'Give each new object its own data and follow changes through its methods',
    'Giving an object a second name makes an independent copy',
    'Load two crates and inspect their weights',
    'Keep two packing lists separate while preserving the order of additions',
    'Trace a shared list and give an object a printable label',
  ),
  question: 'Can putting a torch in one bag change what is in another?',
  keywords:
    'classes class objects instance variables attributes methods self __init__ __str__ alias list',
  lesson: {
    id: 'p-objects',
    version: 1,
    minutes: 9,
    afterFeedback: {
      id: 'copy',
      reason: 'See what happens when two objects start from one existing list.',
    },
    steps: [
      pyTask({
        id: 'crates',
        role: 'explore',
        title: 'Two crates, two weights',
        prompt:
          'A class describes how to make objects. Each call to Crate starts a new one. Change the line in __init__ so each crate remembers the weight it was given.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `class Crate:
    def __init__(self, kg):
        self.weight = {{0}}

def weigh(a, b):
    first = Crate(a)
    second = Crate(b)
    print(first.weight, second.weight)`,
          slots: [{ label: 'Weight to store', options: ['0', 'kg', 'kg + 1'] }],
          cases: [
            { label: 'Light and heavy', run: 'weigh(2, 8)', output: '2 8' },
            { label: 'Empty second crate', run: 'weigh(5, 0)', output: '5 0' },
          ],
          notes: [
            'During initialisation, self means the new object. self.weight is a value stored on that object.',
          ],
        },
        hint: 'Which name receives the number inside the parentheses in Crate(2)?',
        guide:
          'Python supplies self automatically. The second parameter, kg, gets 2 for the first crate and 8 for the second.',
        worked: 'Choose kg.',
        insight: 'Each crate remembers its own weight',
        explain:
          'An object made from a class is an instance. Initialising two instances runs __init__ twice, with a different self each time. Each instance keeps its own weight attribute.',
      }),
      pyTask({
        id: 'load',
        role: 'guide',
        title: 'Load one crate twice',
        prompt:
          'A method is a function on an object. Repair load so the crate gains the weight of each parcel, even on the second call. The initial weight must still count.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `class Crate:
    def __init__(self, kg):
        self.weight = kg

    def load(self, extra):
        {{0}}

def pack(start):
    box = Crate(start)
    box.load(3)
    box.load(2)
    print(box.weight)`,
          slots: [
            {
              label: 'Inside load',
              options: ['self.weight = extra', 'return self.weight + extra', 'self.weight += extra'],
            },
          ],
          cases: [
            { label: 'Empty start', run: 'pack(0)', output: '5' },
            { label: 'Already packed', run: 'pack(4)', output: '9' },
          ],
        },
        hint: 'Which choice updates the object itself and keeps its previous weight?',
        guide:
          'When box starts at 4, the first call should leave box.weight at 7. A returned number is lost here because the caller never stores it.',
        worked: 'Choose self.weight += extra.',
        insight: 'The second call builds on the first',
        explain:
          'Calling box.load(3) passes box as self and 3 as extra. The += assignment reads the existing weight and writes the sum back to the same object.',
      }),
      pyTask({
        id: 'alias',
        role: 'guide',
        title: 'A second name for the same crate',
        prompt:
          'The clerk calls one crate by a new name, then edits its label. Predict the three labels printed in order, separated by spaces.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `class Crate:
    def __init__(self, tag):
        self.tag = tag

a = Crate("red")
b = a
c = Crate("red")
b.tag = "blue"
print(a.tag, b.tag, c.tag)`,
          cases: [{ label: 'Names a, b and c', run: '', output: 'blue blue red' }],
        },
        hint: 'Count calls to Crate, then count the variable names.',
        guide:
          'b = a gives a second name to the first crate. Only c comes from a separate call after a was created.',
        worked: 'Enter blue blue red.',
        insight: 'Three names refer to two objects',
        explain:
          'Changing b.tag changes the object that a also names. The second Crate call made a different object even though the initial label looked identical.',
      }),
      pyTask({
        id: 'bags',
        role: 'challenge',
        title: 'Keep two packing lists apart',
        prompt:
          'Each bag starts empty. Add one whole item at a time to its own list, keeping the order of arrival. The second bag should stay empty until someone packs it.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `class Bag:
    shared = []

    def __init__(self):
        self.items = {{0}}

    def add(self, item):
        {{1}}

a = Bag()
b = Bag()
a.add("map")
a.add("torch")`,
          slots: [
            { label: 'Starting list', options: ['Bag.shared', '[]', '["bag"]'] },
            {
              label: 'Store an item',
              options: [
                'self.items.extend(item)',
                'self.items.append(item)',
                'self.items.insert(0, item)',
              ],
            },
          ],
          cases: [
            { label: 'Before packing b', run: 'print(*a.items, len(b.items))', output: 'map torch 0' },
            {
              label: 'After packing b',
              run: 'b.add("cup")\nprint(*b.items, len(a.items))',
              output: 'cup 2',
            },
          ],
          notes: [
            'Bag.shared is a single list on the class. print(*a.items, …) prints the individual items before the final count.',
          ],
        },
        hint: 'How many times is each empty list made? Does the method add a whole string or its individual letters?',
        guide:
          'A list created inside __init__ is new each time. extend takes a string apart. Inserting at position 0 would put the torch ahead of the map.',
        worked: 'Choose [] and self.items.append(item).',
        insight: 'The torch stays with the map',
        explain:
          'Each call to Bag creates its own empty list inside __init__. append adds the entire string at the end. Giving both objects the same class list would let either bag change the other’s contents.',
      }),
    ],
    reviews: [
      pyTask({
        id: 'copy',
        title: 'Start with a shared checklist',
        prompt:
          'Two teams start with the same list of text labels. Let the first team add an item without changing the second list or the original. Keep all the starting labels.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `class Team:
    def __init__(self, start):
        self.todo = {{0}}

def plan(start):
    a = Team(start)
    b = Team(start)
    a.todo.append("radio")
    print(*a.todo, len(b.todo), len(start))`,
          slots: [
            { label: 'Each team’s list', options: ['start', '[]', 'start.copy()', 'list(start)'] },
          ],
          cases: [
            { label: 'One chore', run: 'plan(["water"])', output: 'water radio 1 1' },
            { label: 'Two chores', run: 'plan(["map", "tide"])', output: 'map tide radio 2 2' },
          ],
        },
        hint: 'The two teams need the same initial items in different lists.',
        guide:
          'Using start directly shares one list. A new empty list loses the old chores. Look for a way to copy the existing items.',
        worked: 'Choose start.copy() or list(start).',
        insight: 'Each team can add its own chores',
        explain:
          'Both choices make a new outer list containing the same strings. This is a shallow copy. If the items were lists too, those inner lists would still be shared.',
      }),
      pyTask({
        id: 'badge',
        title: 'Make an object printable',
        prompt:
          'When print is given a Badge object, Python asks its __str__ method for text. Return the name followed by a dash and the badge number.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `class Badge:
    def __init__(self, name, number):
        self.name = name
        self.number = number

    def __str__(self):
        return {{0}}`,
          slots: [
            {
              label: 'Text representation',
              options: ['self.name', 'f"{self.number}-{self.name}"', 'f"{self.name}-{self.number}"'],
            },
          ],
          cases: [
            { label: 'First badge', run: 'print(Badge("Ada", 1))', output: 'Ada-1' },
            { label: 'Second badge', run: 'print(Badge("Min", 20))', output: 'Min-20' },
          ],
        },
        hint: 'Which attribute belongs on the left of the dash?',
        guide:
          'A formatted string turns the number into text for you. Place self.name inside the first pair of braces.',
        worked: 'Use f"{self.name}-{self.number}".',
        insight: 'Every badge has a readable label',
        explain:
          'The method returns one string made from that instance’s attributes. The outer print displays the returned text.',
      }),
      pyTask({
        id: 'change',
        title: 'Change a value and return one',
        prompt:
          'A turnstile returns the count before each new visitor. Predict the two returned values and the final stored count, separated by spaces.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `class Gate:
    def __init__(self):
        self.total = 0

    def enter(self):
        previous = self.total
        self.total += 1
        return previous

gate = Gate()
a = gate.enter()
b = gate.enter()
print(a, b, gate.total)`,
          cases: [{ label: 'Two visitors', run: '', output: '0 1 2' }],
        },
        hint: 'When is previous assigned relative to the increment?',
        guide:
          'The first call saves 0, stores 1 and returns the saved 0. The second starts with 1 stored on the gate.',
        worked: 'Enter 0 1 2.',
        insight: 'A method can both store and return values',
        explain:
          'The local name previous belongs to one call. The total on the object survives both calls, reaching 2.',
      }),
      pyTask({
        id: 'rebind',
        title: 'Send a different boat',
        prompt:
          'The two names start on one boat. A second boat is then assigned to spare. Predict the names printed for main and spare, separated by a space.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `class Boat:
    def __init__(self, name):
        self.name = name

main = Boat("Star")
spare = main
spare = Boat("Moon")
spare.name = "Sun"
print(main.name, spare.name)`,
          cases: [{ label: 'Fleet', run: '', output: 'Star Sun' }],
        },
        hint: 'Look for the last assignment to spare itself.',
        guide:
          'The second Boat call makes a new object. By the time spare.name changes, main still refers to the first boat.',
        worked: 'Enter Star Sun.',
        insight: 'The name moved to a different boat',
        explain:
          'Assigning spare changes which object the name refers to. Assigning spare.name edits an attribute of its current object.',
      }),
    ],
    takeaway:
      'You can initialise objects, update them through methods and tell when two names share a change.',
    bridge: 'Can an object check a value whenever someone changes it?',
    deeper:
      'The name self is a convention for the instance supplied to a method. Calling box.load(3) in the crate example has the same effect as Crate.load(box, 3). Shared class attributes can be useful for common information. A mutable collection meant to belong to one object usually belongs in its initialiser.',
  },
}

export const properties: PythonUnit = {
  concept: topic(
    'p8',
    'p-properties',
    'Properties & inheritance',
    ['p-objects', 'p-exceptions'],
    'Compute a property from current data and specialise behaviour in a subclass',
    'A property always stores the first value it computes',
    'Keep the count of available seats up to date',
    'Apply a different allowance to one type of ticket',
    'Trace a setter, a class method and an overloaded operator',
  ),
  question: 'How can a seat count update without anyone assigning to it?',
  keywords:
    'object oriented programming OOP inheritance subclass super property setter decorator classmethod staticmethod __add__',
  lesson: {
    id: 'p-properties',
    version: 1,
    minutes: 10,
    afterFeedback: {
      id: 'class',
      reason: 'Follow which class gets used when a subclass borrows a method.',
    },
    steps: [
      pyTask({
        id: 'seats',
        role: 'explore',
        title: 'A count that stays current',
        prompt:
          'A flight has ten seats. Choose a formula for the remaining seats. Read free before and after two seats are booked. The @property line makes Python run a method when you read flight.free.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `class Flight:
    def __init__(self, booked):
        self.booked = booked

    @property
    def free(self):
        return {{0}}

def board(start):
    flight = Flight(start)
    before = flight.free
    flight.booked += 2
    print(before, flight.free)`,
          slots: [{ label: 'Seats remaining', options: ['10', 'self.booked', '10 - self.booked'] }],
          cases: [
            { label: 'Empty cabin', run: 'board(0)', output: '10 8' },
            { label: 'Last pair', run: 'board(8)', output: '2 0' },
          ],
        },
        hint: 'Which stored value changes after a booking?',
        guide:
          'The flight still has ten seats in total. When two are booked, the second read of the property should give eight free seats.',
        worked: 'Choose 10 - self.booked.',
        insight: 'Each read uses the current booking count',
        explain:
          'This property computes an answer whenever it is read. The name before keeps the first number. A later read of flight.free uses the updated booked attribute.',
      }),
      pyTask({
        id: 'setter',
        role: 'guide',
        title: 'Protect the volume dial',
        prompt:
          'A setter runs on assignment. Choose the condition that rejects values outside 0 through 5. When the dial refuses a change it should stay at its old setting.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `class Dial:
    def __init__(self):
        self._level = 2

    @property
    def level(self):
        return self._level

    @level.setter
    def level(self, value):
        if {{0}}:
            raise ValueError
        self._level = value

def turn(value):
    dial = Dial()
    try:
        dial.level = value
    except ValueError:
        pass
    print(dial.level)`,
          slots: [
            {
              label: 'Reject when',
              options: ['value > 5', 'value <= 0 or value >= 5', 'value < 0 or value > 5'],
            },
          ],
          cases: [
            { label: 'Mute', run: 'turn(0)', output: '0' },
            { label: 'Loudest', run: 'turn(5)', output: '5' },
            { label: 'Below range', run: 'turn(-1)', output: '2' },
            { label: 'Above range', run: 'turn(6)', output: '2' },
          ],
          notes: [
            'level is the public property. _level is the separate attribute used to store its value.',
          ],
        },
        hint: 'Which two values on the edges should still work?',
        guide:
          'At 0 and 5 the condition must be false. At −1 or 6 the setter should raise before it overwrites the saved value.',
        worked: 'Choose value < 0 or value > 5.',
        insight: 'A refused change leaves the dial alone',
        explain:
          'Assigning dial.level calls the setter, which checks the value before storing it. Reading dial.level calls the getter. Keeping _level separate avoids calling the setter from inside itself.',
      }),
      pyTask({
        id: 'express',
        role: 'guide',
        title: 'An express delivery costs more',
        prompt:
          'Express is a subclass of Parcel. Its fee method builds on the ordinary parcel fee. Predict the two prices printed for an ordinary and an express parcel.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `class Parcel:
    def fee(self):
        return 4

class Express(Parcel):
    def fee(self):
        return super().fee() + 3

print(Parcel().fee(), Express().fee())`,
          cases: [{ label: 'Delivery fees', run: '', output: '4 7' }],
          notes: ['In this example super().fee() calls the method defined by Parcel.'],
        },
        hint: 'Find the first fee method Python sees for each object.',
        guide:
          'An ordinary parcel uses 4. Express supplies its own fee method. It asks for the original 4 and then adds its surcharge.',
        worked: 'Enter 4 7.',
        insight: 'The subclass adds to the original price',
        explain:
          'A subclass can replace a method by defining one with the same name. This override uses super() to reuse the original calculation before adding 3.',
      }),
      pyTask({
        id: 'luggage',
        role: 'challenge',
        title: 'Give a rail pass a different allowance',
        prompt:
          'Every ticket includes 8 kg. A Pass includes 5 kg more. The extra property should report only the kilograms above the current ticket’s allowance, or zero for a light bag.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `class Ticket:
    def __init__(self, kg):
        self.kg = kg

    def limit(self):
        return 8

    @property
    def extra(self):
        return max(0, self.kg - {{0}})

class Pass(Ticket):
    def limit(self):
        return {{1}}`,
          slots: [
            { label: 'Limit used by extra', options: ['8', 'self.limit()', '13'] },
            { label: 'Pass allowance', options: ['5', 'super().limit()', 'super().limit() + 5'] },
          ],
          cases: [
            { label: 'Regular ticket', run: 'print(Ticket(12).extra)', output: '4' },
            { label: 'Pass covers it', run: 'print(Pass(12).extra)', output: '0' },
            { label: 'Pass with heavy bag', run: 'print(Pass(16).extra)', output: '3' },
            { label: 'Repacked bag', run: 'p = Pass(16)\np.kg = 14\nprint(p.extra)', output: '1' },
          ],
          notes: ['max(0, amount) gives zero when the bag weighs less than its allowance.'],
        },
        hint: 'A single fixed number cannot describe both limits. Which object knows the right limit?',
        guide:
          'The name self still points to the Pass when it uses the inherited extra property. Ask that object for its limit, then give Pass the ordinary allowance plus five.',
        worked: 'Choose self.limit() and super().limit() + 5.',
        insight: 'One property handles two kinds of ticket',
        explain:
          'The inherited property calls the method on the current object. A regular ticket supplies 8, and a Pass supplies 13. Reading it again after repacking uses the latest weight.',
      }),
    ],
    reviews: [
      pyTask({
        id: 'class',
        title: 'Build a pass from text',
        prompt:
          'Both Ticket and Pass use the same class method to read a code. Make it return the kind of object that was asked for. The program prints the new object’s class name.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `class Ticket:
    def __init__(self, code):
        self.code = code

    @classmethod
    def read(cls, text):
        return {{0}}(text.strip())

class Pass(Ticket):
    pass`,
          slots: [{ label: 'Class to construct', options: ['Ticket', 'Pass', 'cls'] }],
          cases: [
            {
              label: 'Base class',
              run: 't = Ticket.read(" Q ")\nprint(type(t).__name__)',
              output: 'Ticket',
            },
            { label: 'Subclass', run: 'p = Pass.read(" A ")\nprint(type(p).__name__)', output: 'Pass' },
          ],
          notes: [
            '@classmethod supplies the calling class as the first argument. Its usual name is cls.',
          ],
        },
        hint: 'What changes when read is called through a different class?',
        guide:
          'Ticket.read receives Ticket as cls. Pass.read receives Pass even though it uses the same method body.',
        worked: 'Choose cls.',
        insight: 'The shared method respects the calling class',
        explain:
          'Calling cls with the cleaned text creates an instance of whichever class received read. A fixed name would always construct the same kind of object.',
      }),
      pyTask({
        id: 'guard',
        title: 'A warning that comes too late',
        prompt:
          'A cooler should reject values above 8. Predict its stored temperature after each attempted change. Look at the order of the check and the assignment.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `class Cooler:
    def __init__(self):
        self._temp = 4

    @property
    def temp(self):
        return self._temp

    @temp.setter
    def temp(self, value):
        self._temp = value
        if value > 8:
            raise ValueError

def set_temp(value):
    box = Cooler()
    try:
        box.temp = value
    except ValueError:
        pass
    print(box.temp)`,
          cases: [
            { label: 'At the limit', run: 'set_temp(8)', output: '8' },
            { label: 'Too warm', run: 'set_temp(10)', output: '10' },
          ],
        },
        hint: 'What has the setter already done by the time it can raise an error?',
        guide:
          'Both calls store the new value on the first line of the setter. When the second one raises, does the handler restore the old temperature?',
        worked: 'Enter 8 and 10.',
        insight: 'The warning left the change in place',
        explain:
          'Catching an exception leaves earlier assignments in place. Move the range check before self._temp = value to preserve the old setting on failure.',
      }),
      pyTask({
        id: 'sum',
        title: 'Combine two lengths',
        prompt:
          'The + operator can call a class’s __add__ method. Make the sum a new Length object with the combined metres. The two original measurements must stay unchanged.',
        activity: {
          kind: 'pyLab',
          mode: 'build',
          code: `class Length:
    def __init__(self, m):
        self.m = m

    def __add__(self, other):
        return {{0}}

def join(x, y):
    a = Length(x)
    b = Length(y)
    total = a + b
    print(total.m, a.m, b.m)`,
          slots: [
            {
              label: 'Return from __add__',
              options: ['self', 'self.m + other.m', 'Length(self.m + other.m)'],
            },
          ],
          cases: [
            { label: 'Two ropes', run: 'join(3, 5)', output: '8 3 5' },
            { label: 'Short extension', run: 'join(9, 1)', output: '10 9 1' },
          ],
        },
        hint: 'Look at what the caller expects to find on total.',
        guide:
          'Adding the two numbers gives the correct amount but leaves no .m attribute. Wrap the sum in a new Length.',
        worked: 'Choose Length(self.m + other.m).',
        insight: 'The combined length has its own identity',
        explain:
          'In this expression self is the left-hand length and other is the right-hand length. The method uses both numbers to initialise a third object.',
      }),
      pyTask({
        id: 'static',
        title: 'One helper for any badge',
        prompt:
          'A static method receives only the arguments in the call. Predict the two codes when the same helper is called through the class and through an instance.',
        activity: {
          kind: 'pyLab',
          mode: 'predict',
          code: `class Badge:
    @staticmethod
    def clean(text):
        return text.strip().upper()

a = Badge.clean(" dock ")
b = Badge().clean("bay")
print(a, b)`,
          cases: [{ label: 'Cleaned text', run: '', output: 'DOCK BAY' }],
        },
        hint: 'The method needs only the text supplied by the caller.',
        guide:
          'Strip the spaces around dock and turn the result into capitals. Apply the same two operations to bay.',
        worked: 'Enter DOCK BAY.',
        insight: 'Both calls use the same helper',
        explain:
          'A static method belongs to the class namespace but receives neither self nor cls automatically. It works here because all the data it needs comes from text.',
      }),
    ],
    takeaway:
      'You can use a property to compute or check a value and let a subclass change one part of the behaviour.',
    bridge: 'How could you collect just the tickets with extra baggage into a new list?',
    deeper:
      'The @ syntax applies a decorator to a function as the class is defined. A property changes how attribute access works. A class method gets the calling class and a static method gets no automatic first argument. Choose the simplest option that has the information it needs.',
  },
}
