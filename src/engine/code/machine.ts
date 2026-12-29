import {
  type Callable,
  type Scalar,
  type TypeName,
  type Variables,
  calculate,
  scalar,
} from './expression'
import type { Frame, Execution } from '../trace'
export type { Frame, Execution } from '../trace'
export type Inputs = Record<string, number>
interface Invocation {
  name: string
  parameters: Record<string, number>
  argumentOf?: string
  returned?: number
}
export function instantiate(template: string, inputs: Inputs) {
  return template.replace(/\$(\w+)/g, (_, name: string) => String(inputs[name]))
}

// Match printf with the default ties-to-even mode. An exact half at d places
// is an odd integer divided by 2^(d+1). JS toFixed rounds those away from zero.
function fixed(n: number, digits: number) {
  if (Object.is(n, -0)) return `-${(0).toFixed(digits)}`
  const units = Math.abs(n) * 2 ** (digits + 1)
  if (units % 2 !== 1) return n.toFixed(digits)
  const halfUnits = BigInt(units) * 5n ** BigInt(digits)
  const rounded = (halfUnits / 2n + (halfUnits % 4n === 3n ? 1n : 0n))
    .toString()
    .padStart(digits + 1, '0')
  return (
    (n < 0 ? '-' : '') + (digits ? `${rounded.slice(0, -digits)}.${rounded.slice(-digits)}` : rounded)
  )
}

/** Only the fixed lesson templates supply statements. The learner fills a single expression hole. */
export function runC(
  template: string,
  inputs: Inputs = {},
  answer = '',
  traceGap?: (calculation: string) => void,
): Execution & { calls: Invocation[] } {
  const lines = instantiate(template, inputs)
    .split('\n')
    .map((l) => l.trim())
  const frames: Frame[] = []
  const calls: Invocation[] = []
  let output = ''
  let vars: Variables = new Map()
  let scope = 'main'
  const stack: string[] = []
  const functions = new Map<string, Callable>()
  let line = 0
  function read(expr: string) {
    const source = expr.trim()
    return source === '?'
      ? calculate(answer, vars, functions, traceGap)
      : calculate(source, vars, functions)
  }
  function record(note: string, entering?: boolean) {
    if (frames.length >= 120) throw new Error('Stopped at 120 steps. Check what makes this loop stop.')
    frames.push({
      line,
      entering,
      stack: stack.slice(),
      locals: Object.fromEntries([...vars].map(([name, v]) => [name, v.value])),
      scope,
      output: output.trim(),
      note,
    })
  }
  function statement(code: string) {
    const change = /^(\w+)(\+\+|--);?$/.exec(code)
    if (change) {
      statement(`${change[1]} = ${change[1]}${change[2][0]}1`)
      return
    }
    const assignment = /^(?:(int|double) +)?(\w+) *= *(.+?);?$/.exec(code)
    if (assignment) {
      const [, type, name, expression] = assignment
      const old = vars.get(name)
      if (!old && !type) throw new Error(`Unknown variable ${name}.`)
      const n = read(expression)
      const result = scalar(n.value, (type as TypeName) || old?.type)
      vars.set(name, result)
      record(
        `${(old ? `${name} changes from ${old.value} to ` : `Store ${result.type} ${name} = `) + result.value}.`,
      )
      return
    }
    const print = /^printf\("(%d|%\.\df)( *)", *(.+)\);$/.exec(code)
    if (print) {
      const [, format, space, expression] = print
      const v = read(expression)
      if ((format === '%d') !== (v.type === 'int'))
        throw new Error('The print format and the expression type disagree.')
      const text = format === '%d' ? String(v.value) : fixed(v.value, Number(format[2]))
      output += text + space
      record(`Print ${text}.`)
      return
    }
    throw new Error('Unsupported statement in this small C model.')
  }
  function bounds(start: number) {
    let depth = 1,
      otherwise = -1
    for (let i = start + 1; i < lines.length; i++) {
      if (lines[i] === '} else {') {
        if (depth === 1) otherwise = i
      } else if (lines[i].endsWith('{')) depth++
      else if (lines[i] === '}' && --depth === 0) return { end: i, otherwise }
    }
    throw new Error('A block in this lesson is missing its closing brace.')
  }
  function walk(start: number, stop: number): Scalar | undefined {
    const outer = new Set(vars.keys())
    for (let index = start; index < stop; index++) {
      line = index
      const code = lines[index]
      if (!code) continue
      const branch = /^if \((.*)\) \{$/.exec(code)
      const loop = /^for \((.+); (.+); (.+)\) \{$/.exec(code)
      const fn = /^(int|double) (\w+)\((.*)\) \{$/.exec(code)
      const returns = /^return (.+);$/.exec(code)
      if (fn) {
        const { end } = bounds(index)
        const type = fn[1] as TypeName
        const name = fn[2]
        const params = fn[3].split(', ').map((part) => part.split(' '))
        const definition = index
        functions.set(name, {
          params: params.length,
          type,
          run: (args, argumentOf) => {
            if (stack.length >= 8)
              throw new Error('Stopped after 8 nested calls. Check the stopping condition.')
            const caller = { vars, scope, line }

            scope = name
            line = definition
            vars = new Map(
              params.map(([kind, param], i) => [param, scalar(args[i].value, kind as TypeName)]),
            )
            const call: Invocation = {
              name,
              argumentOf,
              parameters: Object.fromEntries([...vars].map(([param, v]) => [param, v.value])),
            }
            calls.push(call)
            stack.push(`${name}(${[...vars.values()].map((v) => v.value).join(', ')})`)
            record(`Enter ${name} with local copies of the arguments.`, true)
            const returned = walk(definition + 1, end)
            if (!returned) throw new Error(`${name} must return a value on every path.`)
            call.returned = returned.value
            vars = caller.vars
            line = caller.line
            scope = caller.scope
            stack.pop()
            return returned
          },
        })
        index = end
      } else if (returns) {
        const value = read(returns[1])
        const result = scalar(value.value, functions.get(scope)?.type ?? value.type)
        record(`Return ${result.value} to the caller.`)
        return result
      } else if (branch) {
        const { end, otherwise } = bounds(index)
        const yes = !!read(branch[1]).value
        record(
          yes
            ? 'True. Enter the if block.'
            : otherwise === -1
              ? 'False. Skip this block.'
              : 'False. Take the else branch.',
        )
        const returned = yes
          ? walk(index + 1, otherwise === -1 ? end : otherwise)
          : otherwise !== -1
            ? walk(otherwise + 1, end)
            : undefined
        if (returned) return returned
        index = end
      } else if (loop) {
        const { end } = bounds(index)
        const local = /^int (\w+)/.exec(loop[1])?.[1]
        statement(loop[1])
        while (true) {
          line = index
          const yes = !!read(loop[2]).value
          record(
            yes ? 'The condition is true. Run the body once.' : 'The condition is false. Exit the loop.',
          )
          if (!yes) break
          const returned = walk(index + 1, end)
          if (returned) return returned
          line = index
          statement(loop[3])
        }
        if (local) vars.delete(local)
        index = end
      } else statement(code)
    }
    for (const name of vars.keys()) if (!outer.has(name)) vars.delete(name)
  }
  try {
    walk(0, lines.length)
    return { output: output.trim(), frames, calls }
  } catch (e) {
    return {
      output: output.trim(),
      frames,
      calls,
      error: `Line ${line + 1}. ${e instanceof Error ? e.message : 'Check this expression.'}`,
    }
  }
}
