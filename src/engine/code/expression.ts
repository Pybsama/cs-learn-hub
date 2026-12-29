/** A small, side-effect-free model of C arithmetic. No host language or library calls. */
export type TypeName = 'int' | 'double'
export interface Scalar {
  type: TypeName
  value: number
}
export type Variables = Map<string, Scalar>
export interface Callable {
  params: number
  type: TypeName
  run: (args: Scalar[], argumentOf?: string) => Scalar
}

export function scalar(n: number, type: TypeName = 'int'): Scalar {
  const value = type === 'int' ? Math.trunc(n) : n
  if (!Number.isFinite(value) || Math.abs(value) > 1e12)
    throw new Error('This workbench models small, finite numbers only.')
  if (type === 'int' && (value < -2147483648 || value > 2147483647))
    throw new Error('The result is outside the signed 32-bit range used here. Try smaller values.')
  return { type, value: type === 'int' && value === 0 ? 0 : value }
}

const priority = new Map([
  ['||', 1],
  ['&&', 2],
  ['==', 3],
  ['!=', 3],
  ['<', 4],
  ['<=', 4],
  ['>', 4],
  ['>=', 4],
  ['+', 5],
  ['-', 5],
  ['*', 6],
  ['/', 6],
  ['%', 6],
])
export const zeroDivisor = 'A divisor is zero. Check it before dividing.'
function operate(op: string, l: Scalar, r: Scalar) {
  const type = l.type === 'int' && r.type === 'int' ? 'int' : 'double'
  const a = l.value,
    b = r.value
  if ((op === '/' || op === '%') && b === 0) throw new Error(zeroDivisor)
  if ((op === '/' || op === '%') && a === -2147483648 && b === -1 && type === 'int')
    throw new Error('The quotient cannot fit in a signed 32-bit integer.')
  switch (op) {
    case '==':
      return scalar(Number(a === b))
    case '!=':
      return scalar(Number(a !== b))
    case '>':
      return scalar(Number(a > b))
    case '>=':
      return scalar(Number(a >= b))
    case '<':
      return scalar(Number(a < b))
    case '<=':
      return scalar(Number(a <= b))
    case '&&':
      return scalar(Number(!!a && !!b))
    case '||':
      return scalar(Number(!!a || !!b))
    case '+':
      return scalar(a + b, type)
    case '-':
      return scalar(a - b, type)
    case '*':
      return scalar(a * b, type)
    case '/':
      return scalar(a / b, type)
    case '%':
      if (type !== 'int') throw new Error('The remainder operator % needs two integers in C.')
      return scalar(a % b)
    default:
      throw new Error('Choose a supported operator.')
  }
}

function scan(source: string) {
  if (!source.trim()) throw new Error('Enter an expression to fill the gap.')
  if (source.length > 160) throw new Error('Use a shorter expression, up to 160 characters.')
  const pattern = /\s+|[a-zA-Z_]\w*|\d+(?:\.\d*)?|\.\d+|\+\+|--|&&|\|\||[=!<>]=|[+\-*/%()<>!=,]/y
  const tokens: string[] = []
  while (pattern.lastIndex < source.length) {
    const index = pattern.lastIndex
    const token = pattern.exec(source)?.[0]
    if (token === '=') throw new Error('A single = assigns a value. Use == to compare two values.')
    if (!token)
      throw new Error(
        `Unexpected “${source[index]}” at character ${index + 1}. Use only the expression inside the gap.`,
      )
    if (token === '++' || token === '--')
      throw new Error('This expression needs a value. Use + 1 or - 1 to compute a new number.')
    if (token.trim()) tokens.push(token)
    if (tokens.length > 64) throw new Error('Use a shorter expression, up to 64 tokens.')
  }
  return tokens
}

// Keep the arithmetic type visible. In C, 1 / 2 and 1.0 / 2 give different results.
function display({ value, type }: Scalar) {
  if (Object.is(value, -0)) return '-0.0'
  if (type === 'double' && Number.isInteger(value)) return `${value}.0`
  return String(value)
}

export function calculate(
  source: string,
  vars: Variables,
  functions: ReadonlyMap<string, Callable> = new Map(),
  trace?: (calculation: string) => void,
): Scalar {
  const tokens = scan(source)
  let i = 0
  let argumentOf: string | undefined
  const next = () => tokens[i]
  function atom(skip: boolean): Scalar {
    const token = tokens[i++]
    if (!token) throw new Error('The expression ends too early. Add a value after the operator.')
    if (token === '(') {
      const word = next()
      if ((word === 'double' || word === 'int') && tokens[i + 1] === ')') {
        i += 2
        const item = atom(skip)
        const converted = scalar(skip ? 0 : item.value, word)
        if (!skip) trace?.(`(${word}) ${display(item)} → ${display(converted)}`)
        return converted
      }
      const inside = expression(1, skip)
      if (tokens[i++] !== ')') throw new Error('Add a closing parenthesis for the group.')
      return inside
    }
    if (token === '!' || token === '-' || token === '+') {
      const item = atom(skip)
      const result =
        token === '!'
          ? scalar(Number(!item.value))
          : scalar(skip ? 0 : token === '-' ? -item.value : item.value, item.type)
      if (!skip && trace) {
        const operand = display(item)
        trace(`${token}${operand.startsWith('-') ? `(${operand})` : operand} → ${display(result)}`)
      }
      return result
    }
    if (/^[\d.]/.test(token)) {
      if (/^0\d/.test(token) && !token.includes('.'))
        throw new Error('Use decimal integers without leading zeros here.')
      return scalar(Number(token), token.includes('.') ? 'double' : 'int')
    }
    if (next() === '(') {
      const call = functions.get(token)
      if (!call) throw new Error(`There is no function named ${token} in this program.`)
      i++
      const args: Scalar[] = []
      const enclosing = argumentOf
      argumentOf = token
      if (next() !== ')') {
        while (true) {
          args.push(expression(1, skip))
          if (next() !== ',') break
          i++
        }
      }
      argumentOf = enclosing
      if (tokens[i++] !== ')') throw new Error('Close the argument list with a parenthesis.')
      if (args.length !== call.params)
        throw new Error(
          `${token} expects ${call.params} argument${call.params === 1 ? '' : 's'}. You gave it ${args.length}.`,
        )
      return skip ? scalar(0, call.type) : call.run(args, enclosing)
    }
    const value = vars.get(token)
    if (!value) throw new Error(`“${token}” is not a value here. Check the variable names on this line.`)
    return value
  }
  function expression(min: number, skip = false): Scalar {
    let left = atom(skip)
    while ((priority.get(next()) ?? 0) >= min) {
      const op = tokens[i++]
      const ignoreRight = skip || (op === '&&' && !left.value) || (op === '||' && !!left.value)
      const right = expression((priority.get(op) ?? 0) + 1, ignoreRight)
      // Parse both sides to catch unknown names. A skipped operation only needs its result type.
      let result: Scalar
      try {
        result = skip
          ? operate(op, scalar(1, left.type), scalar(1, right.type))
          : operate(op, left, right)
      } catch (error) {
        if (!skip) trace?.(`${display(left)} ${op} ${display(right)} → stopped`)
        throw error
      }
      if (!skip)
        trace?.(
          ignoreRight
            ? `${display(left)} ${op} … → ${display(result)} (right side skipped)`
            : `${display(left)} ${op} ${display(right)} → ${display(result)}`,
        )
      left = result
    }
    return left
  }
  const result = expression(1)
  if (i !== tokens.length)
    throw new Error(`Unexpected “${next()}”. Check for a missing operator or extra parenthesis.`)
  return result
}
