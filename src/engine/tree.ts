export type Tree = { kind: 'tree'; keys: number[] } & (
  | { mode: 'search' | 'insert'; target: number }
  | { mode: 'build'; levels: number; sample: string }
)
export function treeStart(_a: Tree) {
  return ''
}
export function putNode(tree: Map<string, number>, key: number) {
  let path = ''
  while (tree.has(path)) {
    const current = tree.get(path)
    if (current === key || current === undefined) return path
    path += key < current ? 'L' : 'R'
  }
  tree.set(path, key)
  return path
}
export function buildTree(keys: number[]) {
  const tree = new Map<string, number>()
  for (const key of keys) putNode(tree, key)
  return tree
}
export function treeExample(a: Tree) {
  if (a.mode === 'build') return a.sample
  const tree = buildTree(a.keys)
  const before = tree.size
  const path = putNode(tree, a.target)
  return a.mode === 'search' ? path + (tree.size === before ? '+' : '-') : path
}
export function treeOrder(answer: string) {
  return answer ? answer.split(' ').map(Number) : []
}
export function treeDraft(a: Tree, answer: string) {
  if (answer.length > 32) return false
  if (a.mode === 'build') {
    const keys = treeOrder(answer)
    return (
      new Set(keys).size === keys.length &&
      keys.join(' ') === answer &&
      keys.every((k) => a.keys.includes(k))
    )
  }
  if (!(a.mode === 'search' ? /^[LR]*[+-]?$/ : /^[LR]*$/).test(answer)) return false
  const nodes = buildTree(a.keys)
  const path = answer.replace(/[+-]$/, '')
  return !path || nodes.has(path.slice(0, -1))
}
export function treeState(a: Tree, answer: string) {
  const build = a.mode === 'build'
  const nodes = buildTree(build ? treeOrder(answer) : a.keys)
  const path = build ? '' : answer.replace(/[+-]$/, '')
  const route: number[] = []
  let issue = ''
  let cursor = ''
  const original = nodes.get(path)
  if (!build) {
    for (const dir of path) {
      const node = nodes.get(cursor)
      if (node === undefined) break
      route.push(node)
      if (!issue) {
        if (node === a.target) issue = `You already reached ${node}. Stop on a match.`
        else if (a.target < node !== (dir === 'L'))
          issue = `At ${node} the target ${a.target} belongs on the ${a.target < node ? 'left' : 'right'}. That comparison applies to the entire subtree.`
      }
      cursor += dir
    }
    if (original !== undefined) route.push(original)
    if (original === undefined && !issue && a.mode === 'insert') nodes.set(path, a.target)
  }
  const height = nodes.size ? 1 + Math.max(...[...nodes.keys()].map((k) => k.length)) : 0
  return { nodes, path, route, original, issue, height }
}
export function treeError(a: Tree, answer: string) {
  if (!treeDraft(a, answer)) return 'Use a path from the root, following only available links.'
  const { original, issue, height } = treeState(a, answer)
  if (issue) return issue
  if (a.mode === 'build') {
    if (treeOrder(answer).length !== a.keys.length)
      return 'Insert every available key once. The first one becomes the root.'
    if (height > a.levels)
      return `This tree uses ${height} levels. The limit is ${a.levels}. Try a root with keys on both sides, and use the same idea in each subtree.`
    return
  }
  if (a.mode === 'insert') {
    if (original !== undefined)
      return `The current node holds ${original}. Insert only at the correct empty child link.`
    return
  }
  if (original === a.target)
    return answer.endsWith('+') ? undefined : 'You reached the exact key. Report a match.'
  if (original === undefined)
    return answer.endsWith('-') ? undefined : 'There is no node on this link. Which conclusion follows?'
  return `The current key is ${original}. Follow the relevant link until a match or an empty child.`
}
export function treeIssues(a: Tree) {
  if (
    !a.keys.length ||
    a.keys.length > 7 ||
    new Set(a.keys).size !== a.keys.length ||
    !a.keys.every((n) => Number.isInteger(n) && n > 0 && n < 100)
  )
    return ['choose 1 to 7 distinct keys from 1 to 99']
  if (a.mode === 'build')
    return !Number.isInteger(a.levels) || a.levels < 2 || a.levels >= a.keys.length
      ? ['use a reachable height goal']
      : []
  if (
    !Number.isInteger(a.target) ||
    a.target < 1 ||
    a.target > 99 ||
    !['insert', 'search'].includes(a.mode) ||
    (a.mode === 'insert' && a.keys.includes(a.target))
  )
    return ['invalid target or duplicate inserted key']
  return []
}
