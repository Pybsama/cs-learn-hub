import type { Lesson } from '../../engine/types'
import type { Neighbor } from '../../engine/neighbor'
import { task } from '../task'

const bugs: Pick<Neighbor, 'labels' | 'axes'> = { labels: ['Pip', 'Moss'], axes: ['Dots', 'Stripes'] }
const tunes: typeof bugs = { labels: ['Bell', 'Chirp'], axes: ['Pitch', 'Echo'] }
export const examples: Lesson = {
  id: 'examples',
  version: 1,
  minutes: 9,
  afterFeedback: {
    id: 'audit',
    reason: 'Test four new cases. Where does copying the closest example go wrong?',
  },
  steps: [
    task({
      id: 'collection',
      role: 'explore',
      title: 'Meet a new garden bug',
      prompt:
        'A field guide predicts Pip or Moss by copying the closest labelled bug. The map uses dots across and stripes up. Try adding D or E to the training examples. Can all three separate check cases match their recorded labels?',
      activity: {
        kind: 'neighbor',
        mode: 'train',
        ...bugs,
        k: 1,
        fixed: 3,
        limit: 1,
        data: [
          [1, 1, 0],
          [5, 1, 0],
          [5, 4, 1],
          [1, 5, 1],
          [1, 4, 0],
        ],
        queries: [
          [0, 5, 1],
          [2, 2, 0],
          [4, 5, 1],
        ],
        sample: 'D',
      },
      action: 'Test examples',
      hint: 'Inspect case 1. Its recorded label stays fixed as you change the examples.',
      guide:
        'The case has no dots and five stripes. A is five grid steps away. Which candidate is just one step away and labelled Moss?',
      worked: 'Add D alone. Inspect the other two cases to check for new errors.',
      insight: 'One example changed a prediction',
      explain:
        'A nearest-neighbour model learns by storing examples. It compares a new case with the stored ones. The validation cases stay separate so you can see how the predictions behave away from the training points.',
    }),
    task({
      id: 'nearest',
      role: 'guide',
      title: 'Measure a prediction',
      prompt:
        'For a bug at (3, 2), select the single nearest example and predict its label. Count one step per unit of difference along either axis. A diagonal move costs two steps.',
      activity: {
        kind: 'neighbor',
        mode: 'vote',
        ...bugs,
        k: 1,
        data: [
          [0, 0, 0],
          [4, 2, 1],
          [0, 5, 0],
          [6, 6, 1],
        ],
        queries: [[3, 2, 1]],
        sample: 'B:1',
      },
      action: 'Check neighbour',
      hint: 'Compare the horizontal and vertical gaps separately, then add them.',
      guide:
        'B sits at (4, 2). The gap is one across and zero up. Every other example needs at least five steps.',
      worked: 'Choose B, then Moss.',
      insight: 'You traced a nearest-neighbour prediction',
      explain:
        'Distance here means the sum of the two absolute differences, often called Manhattan distance. A different way of measuring similarity can give a different neighbour.',
    }),
    task({
      id: 'majority',
      role: 'guide',
      title: 'What if three bugs vote?',
      prompt:
        'Select the three closest bugs and the label they predict. Each gets one vote. If several are equally close, take earlier letters first. Can a correct prediction of the model’s answer still disagree with the recorded bug?',
      activity: {
        kind: 'neighbor',
        mode: 'vote',
        ...bugs,
        k: 3,
        data: [
          [2, 2, 0],
          [4, 3, 1],
          [1, 4, 1],
          [6, 0, 0],
          [3, 2, 0],
        ],
        queries: [[2, 3, 0]],
        sample: 'ABC:1',
      },
      action: 'Check votes',
      hint: 'Rank the distances before you look at the labels.',
      guide:
        'A is one step away. B, C and E are two steps away. Use the earlier letters to fill the last two places.',
      worked: 'Choose A, B and C. Predict Moss.',
      insight: 'You traced a model mistake',
      explain:
        'B and C outvote A. The model predicts Moss, but the recorded label is Pip. One neighbour would have been right on this case. One case cannot settle which setting works better overall.',
    }),
    task({
      id: 'sound',
      role: 'challenge',
      title: 'Tune a sound detector',
      prompt:
        'An exhibit labels a sound by the nearest example on a pitch and echo map. Add at most two recordings to fix every validation error. Keep the correct prediction for the quiet corner too.',
      activity: {
        kind: 'neighbor',
        mode: 'train',
        ...tunes,
        k: 1,
        fixed: 3,
        limit: 2,
        data: [
          [1, 0, 0],
          [2, 1, 0],
          [4, 3, 1],
          [0, 5, 1],
          [5, 0, 1],
          [2, 4, 0],
          [4, 6, 1],
        ],
        queries: [
          [0, 6, 1],
          [6, 0, 1],
          [1, 1, 0],
        ],
        sample: 'DE',
      },
      action: 'Test detector',
      hint: 'Inspect the missed cases one at a time. Do both need a similar recording from the same part of the map?',
      guide:
        'Case 2 needs a nearby Chirp with high pitch and low echo. Case 1 needs the opposite corner. Check the Bell case after each change.',
      worked: 'Add D and E. E and G also work.',
      insight: 'Two different regions now have useful examples',
      explain:
        'You chose examples using feedback from these three validation cases. To estimate how well the result works elsewhere, reserve another set of recordings you have never used to make choices.',
    }),
  ],
  reviews: [
    task({
      id: 'tie',
      title: 'A tie at the boundary',
      prompt:
        'Choose the neighbour and prediction for this sound. The model takes the earlier letter when distances tie, regardless of the class name.',
      activity: {
        kind: 'neighbor',
        mode: 'vote',
        ...tunes,
        k: 1,
        data: [
          [1, 3, 1],
          [5, 3, 0],
          [3, 0, 0],
        ],
        queries: [[3, 3, 0]],
        sample: 'A:1',
      },
      action: 'Check tie',
      hint: 'Both left and right are two steps away.',
      guide: 'A and B tie. The first letter wins under this model’s rule. Use that example’s label.',
      worked: 'Choose A, then Chirp.',
      insight: 'The tie rule can change the answer',
      explain:
        'This recorded sound is a Bell. A different tie rule could change this one prediction. Documenting the rule lets another person reproduce the model’s behaviour.',
    }),
    task({
      id: 'audit',
      title: 'Audit a field guide',
      prompt:
        'Inspect all four cases. The guide copies its single closest training label. Select only the cases it gets wrong. Each button gives the recorded label.',
      activity: {
        kind: 'neighbor',
        mode: 'audit',
        ...bugs,
        k: 1,
        data: [
          [0, 1, 0],
          [0, 4, 1],
          [4, 0, 0],
          [5, 5, 1],
        ],
        queries: [
          [1, 1, 0],
          [1, 4, 0],
          [5, 4, 1],
          [5, 1, 1],
        ],
        sample: '24',
      },
      action: 'Check audit',
      hint: 'Write down the prediction first. Then read the recorded label.',
      guide:
        'A, B, D and C are nearest in case order. Their predictions are Pip, Moss, Moss and Pip. Compare each with the corresponding button.',
      worked: 'Mark cases 2 and 4.',
      insight: 'You isolated the failed predictions',
      explain:
        'A perfect match on each training example is easy with one neighbour because it can find itself. Two different cases here fail. Performance on unseen examples is the more useful test.',
    }),
    task({
      id: 'three',
      title: 'Change a majority',
      prompt:
        'Three neighbours vote. Add one example so the first bug is recognised as Moss while the second stays Pip. A new neighbour replaces one of the old three voters.',
      activity: {
        kind: 'neighbor',
        mode: 'train',
        ...bugs,
        k: 3,
        fixed: 4,
        limit: 1,
        data: [
          [1, 1, 0],
          [0, 1, 0],
          [1, 5, 1],
          [6, 5, 1],
          [0, 3, 1],
          [1, 0, 0],
        ],
        queries: [
          [1, 3, 1],
          [0, 0, 0],
        ],
        sample: 'E',
      },
      action: 'Test voters',
      hint: 'Watch which of the three letters leaves the first vote.',
      guide:
        'A and C are two steps away from case 1. B is three away. E is a Moss just one step away and can replace B.',
      worked: 'Add E.',
      insight: 'One change can tip a close vote',
      explain:
        'E and C now give Moss two votes. For case 2, A and B are still close enough to keep a Pip majority. An improvement in one region can affect another, so check both.',
    }),
    task({
      id: 'missing',
      title: 'The collection has a blind spot',
      prompt:
        'Every recorded training sound came from one type of instrument. Which validation cases will the single-neighbour detector miss? Use the labels on the case buttons as evidence.',
      activity: {
        kind: 'neighbor',
        mode: 'audit',
        ...tunes,
        k: 1,
        data: [
          [1, 1, 0],
          [4, 2, 0],
          [6, 4, 0],
        ],
        queries: [
          [5, 4, 1],
          [1, 2, 0],
          [4, 5, 1],
        ],
        sample: '13',
      },
      action: 'Find misses',
      hint: 'Can this version ever predict Chirp?',
      guide:
        'Every possible voter is labelled Bell. Find all the recorded Chirps, even ones that sit close to a training point.',
      worked: 'Mark cases 1 and 3.',
      insight: 'The missing class limits every prediction',
      explain:
        'A model that copies labels cannot produce a class that never appears in its training examples. More examples from the same narrow source could leave this blind spot unchanged.',
    }),
  ],
  takeaway:
    'You can trace a nearest-neighbour prediction, change its training examples and check errors on separate cases.',
  bridge: 'When an AI writes a confident explanation, how could you check each part?',
  deeper:
    'The number of neighbours, the distance measure and the example selection all affect predictions. The tie rule here is deliberately fixed. A validation set helps you choose a model. A separate untouched test set gives a better check on how that choice generalises. These tiny fictional datasets cannot establish performance on a real population.',
}
