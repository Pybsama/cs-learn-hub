import type { Lesson } from '../../engine/types'
import type { Decision } from '../../engine/decision'
import { task } from '../task'

const park: Pick<Decision, 'features' | 'leaves' | 'rule' | 'probe'> = {
  features: ['Rain', 'Wind'],
  leaves: ['Tunnel', 'Kite', 'Garden'],
  rule: '0 4 3',
  probe: [3, 3],
}
const music: typeof park & { music: true } = {
  music: true,
  features: ['Bells', 'Drums'],
  leaves: ['Chime', 'March', 'Hum'],
  rule: '1 2 4',
  probe: [3, 4],
}

export const decisions: Lesson = {
  id: 'decisions',
  version: 1,
  minutes: 8,
  afterFeedback: {
    id: 'demand',
    reason: 'Move the rules to a library. Which request should take priority?',
  },
  steps: [
    task({
      id: 'park',
      role: 'explore',
      title: 'Can you make it fly a kite?',
      prompt:
        'A toy park guide follows questions from the top of the tree. Change the rain and wind levels to reach Kite. Try turning both up first. Which question can end the trip early?',
      activity: {
        kind: 'decision',
        mode: 'find',
        ...park,
        starter: '2 1',
        sample: '3 4',
        target: 'Kite',
      },
      action: 'Check route',
      hint: 'The ≥ mark means “at least”. Kite lives under the No branch of the first question.',
      guide:
        'Keep rain below 4 to reach the wind test. Now find the smallest wind value that takes the Yes branch.',
      worked: 'Try rain 3 and wind 4. Wind 3 also works.',
      insight: 'You reached the kite by taking two branches',
      explain:
        'A decision tree uses one question at a time. The inputs it examines are called features. An ending, or leaf, gives a prediction. At rain 4 the first match ends the route before wind can matter.',
    }),
    task({
      id: 'border',
      role: 'guide',
      title: 'Follow the exact boundary',
      prompt:
        'Read the input and trace the branch choices yourself. Stop as soon as you reach a leaf. You can undo a branch and compare.',
      activity: { kind: 'decision', mode: 'predict', ...park, starter: '', sample: 'NY' },
      action: 'Check branches',
      hint: 'Start with rain. Its number and the cutoff are different.',
      guide:
        'Rain 3 is below 4. Follow No. Wind 3 is exactly the second cutoff. Does ≥ include equality?',
      worked: 'Choose No, then Yes.',
      insight: 'Equality belongs to the Yes branch here',
      explain:
        'The two features are both 3 but the tests use different cutoffs. The path depends on which question you are answering.',
    }),
    task({
      id: 'compare',
      role: 'guide',
      title: 'Make two guides disagree',
      prompt:
        'The guides use the same cutoffs but ask their questions in different orders. Find a counterexample, a pair of inputs that makes their suggestions differ.',
      activity: {
        kind: 'decision',
        mode: 'contrast',
        ...park,
        starter: '1 4',
        sample: '4 3',
        second: '1 4 3',
      },
      action: 'Compare leaves',
      hint: 'If only one question has a Yes answer, either tree can eventually find it.',
      guide:
        'Try to make the first question in each tree true at the same time. Each guide will stop immediately.',
      worked: 'Rain 4 and wind 3 give Tunnel in A and Kite in B.',
      insight: 'Question order sets a priority',
      explain:
        'A single counterexample disproves the idea that the two trees always agree. It cannot tell us which guide is better. That needs a stated goal and evidence about how the guides perform.',
    }),
    task({
      id: 'remix',
      role: 'challenge',
      title: 'Repair a mechanical band',
      prompt:
        'The band must play March whenever there are at least 4 drums. Otherwise, 2 or more bells should give Chime. In every other case it should Hum. Set the priority and cutoffs, then test combinations.',
      activity: { kind: 'decision', mode: 'repair', ...music, starter: '0 3 5', sample: '1 2 4' },
      action: 'Test band',
      hint: 'Set both features high. Which sound must win?',
      guide:
        'Drums take priority, even when there are plenty of bells. Try 3 then 4 drums while holding bells at 2. Watch the path switch from Chime to March. You can play either sound.',
      worked: 'Ask about Drums first. Set Bells to 2 and Drums to 4.',
      insight: 'The band follows the entire rule',
      explain:
        'With both tests true, the drum question decides first. Testing 3 and 4 drums reveals an off-by-one cutoff. This tree was designed by hand. Learning systems can also choose splits from examples.',
    }),
  ],
  reviews: [
    task({
      id: 'duet',
      title: 'Share six instruments',
      prompt:
        'Use exactly six instruments. Make the band play Chime. Find one arrangement, then try shifting a single instrument between the groups.',
      activity: {
        kind: 'decision',
        mode: 'find',
        ...music,
        starter: '1 5',
        sample: '3 3',
        target: 'Chime',
        total: 6,
      },
      action: 'Test arrangement',
      hint: 'Chime is available only after a No for drums.',
      guide:
        'With three drums you have three instruments left. Set them to bells and look at the second question.',
      worked: 'Three bells and three drums work. Four bells and two drums also work.',
      insight: 'Several inputs can reach the same leaf',
      explain:
        'The tree treats many exact values alike. Every six-instrument arrangement with fewer than four drums has enough bells to reach Chime.',
    }),
    task({
      id: 'turn',
      title: 'A new question comes first',
      prompt:
        'This park guide asks about wind first. Trace it with both readings above their cutoffs. Pick only the branches it actually takes.',
      activity: {
        kind: 'decision',
        mode: 'predict',
        ...park,
        rule: '1 4 3',
        probe: [6, 5],
        starter: '',
        sample: 'Y',
      },
      action: 'Check route',
      hint: 'Do not assume the old order still applies.',
      guide:
        'Wind 5 passes the first test. Look at the node directly beneath Yes. Is it a new question?',
      worked: 'Choose Yes and stop.',
      insight: 'One branch can be enough',
      explain:
        'This arrangement stops at Kite. Rain would have changed the outcome of the earlier tree, but this guide never asks about it.',
    }),
    task({
      id: 'lantern',
      title: 'Find a fragile cutoff',
      prompt:
        'Two lantern controllers ask about brightness before motion. Their motion cutoffs differ by one. Find a pair of readings where they show different colours.',
      activity: {
        kind: 'decision',
        mode: 'contrast',
        features: ['Light', 'Motion'],
        leaves: ['Blue', 'Gold', 'Rose'],
        rule: '0 3 5',
        second: '0 3 4',
        starter: '4 4',
        sample: '1 4',
        probe: [4, 4],
      },
      action: 'Find difference',
      hint: 'Make sure both trees reach their second question.',
      guide:
        'Stay below 3 for light. Look for the one motion value that reaches 4 but falls short of 5.',
      worked: 'Try light 1 and motion 4.',
      insight: 'The boundary exposes the difference',
      explain:
        'Motion 4 is the only value that separates the two cutoffs. Even that difference is hidden when the first question already chooses Blue.',
    }),
    task({
      id: 'demand',
      title: 'Route the library carts',
      prompt:
        'A report groups book requests by room. Use Van for 5 or more crates. Otherwise, 3 or more books need Cart. A smaller load gets Bag. The order is fixed. Repair the cutoffs.',
      activity: {
        kind: 'decision',
        mode: 'repair',
        features: ['Crates', 'Books'],
        leaves: ['Van', 'Cart', 'Bag'],
        rule: '0 5 3',
        starter: '0 4 4',
        sample: '0 5 3',
        probe: [4, 3],
        fields: [1, 2],
      },
      action: 'Check dispatch',
      hint: 'Use counts on both sides of each boundary.',
      guide:
        'A room with four crates must get past the first question. A room with exactly three books and no crates must reach Cart.',
      worked: 'Set Crates to 5 and Books to 3.',
      insight: 'Your rule also handles the first qualifying load',
      explain:
        'A grouped count can become a feature. An error upstream, such as counting empty rows, could still cause a wrong dispatch even with the corrected tree.',
    }),
  ],
  takeaway:
    'You can follow a tree, construct a counterexample and repair a decision that fails at a boundary.',
  bridge: 'How might a machine make a prediction using examples instead of hand-written cutoffs?',
  deeper:
    'A tree encodes a series of conditional tests. A person can supply them, or a learning algorithm can choose tests that separate labelled training examples. An understandable path tells us how a result was produced. It does not establish that the result is accurate or fair.',
}
