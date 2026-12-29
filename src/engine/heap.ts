type Pointer = 'p' | 'q'
export interface Block {
  capacity: number
  live: boolean
  text?: string
}
export interface Heap {
  refs: Record<Pointer, number | null>
  blocks: Block[]
  output: string[]
  error?: string
  note: string
}
export const blockName = (id: number) => String.fromCharCode(65 + id)
export function heapStep(d: Heap, code: string) {
  const { refs, blocks } = d
  function resolve(p: string, release = false) {
    const id = refs[p as Pointer]
    if (id === null) throw new Error(`${p} is null. Allocate a block or copy a live address first.`)
    const block = blocks[id]
    if (!block.live)
      throw new Error(
        `Block ${blockName(id)} was already released. ${release ? 'Free it only once, even if two names pointed there.' : 'Every alias lost access at the same time.'}`,
      )
    return block
  }
  function value(p: string) {
    const { text } = resolve(p)
    if (text === undefined)
      throw new Error(
        `Nothing has been written through ${p} yet. Allocation alone does not initialise a string.`,
      )
    return text
  }
  function point(p: Pointer, next: number) {
    const old = refs[p]
    if (old !== null && old !== next && blocks[old].live && refs[p === 'p' ? 'q' : 'p'] !== old)
      throw new Error(
        `You would lose the only address of block ${blockName(old)}. Release it or keep another reference first.`,
      )
    refs[p] = next
  }
  function put(p: string, text: string) {
    const block = resolve(p)
    if (text.length + 1 > block.capacity)
      throw new Error(
        `This string needs ${text.length + 1} bytes including its stop byte. The block has ${block.capacity}.`,
      )
    block.text = text
    d.note = `Wrote “${text}” and a null byte through ${p}.`
  }
  try {
    const allocation = /^([pq]) = malloc\(([1-6])\)$/.exec(code)
    const alias = /^([pq]) = ([pq])$/.exec(code)
    const write = /^put\(([pq]), "([A-Z]{1,5})"\)$/.exec(code)
    const clone = /^copy\(([pq]), ([pq])\)$/.exec(code)
    const edit = /^([pq])\[0\] = '([A-Z])'$/.exec(code)
    const show = /^print\(([pq])\)$/.exec(code)
    const release = /^free\(([pq])\)$/.exec(code)
    if (allocation) {
      if (blocks.length >= 2)
        throw new Error('This bench models two allocations. Undo and reuse your plan.')
      const id = blocks.length
      point(allocation[1] as Pointer, id)
      blocks.push({ live: true, capacity: Number(allocation[2]) })
      d.note = `Reserved ${allocation[2]} bytes in ${blockName(id)}. Contents are uninitialised.`
    } else if (alias) {
      const from = alias[2] as Pointer
      resolve(from)
      const id = refs[from]
      if (id === null) return
      point(alias[1] as Pointer, id)
      d.note = `Both names refer to block ${blockName(id)}. The bytes stayed where they were.`
    } else if (write) put(write[1], write[2])
    else if (clone) {
      if (resolve(clone[1]) === resolve(clone[2]))
        throw new Error('Use two separate blocks here. Both pointers currently lead to the same bytes.')
      put(clone[1], value(clone[2]))
    } else if (edit) {
      const text = value(edit[1])
      resolve(edit[1]).text = edit[2] + text.slice(1)
      d.note = 'Changed the first byte. Every live alias sees the edit.'
    } else if (show) {
      d.output.push(value(show[1]))
      d.note = `Read the current string through ${show[1]}.`
    } else if (release) {
      const p = release[1] as Pointer
      if (refs[p] === null) {
        d.note = 'free(NULL) has no effect.'
        return
      }
      resolve(p, true).live = false
      d.note = 'Released the block. Any old aliases are now invalid.'
    } else throw new Error('Unknown instruction.')
  } catch (e) {
    d.error = e instanceof Error ? e.message : 'Invalid instruction.'
  }
}
