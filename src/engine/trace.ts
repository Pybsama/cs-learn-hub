export interface Frame {
  line: number
  locals: Record<string, string | number>
  scope: string
  output: string
  stack?: string[]
  entering?: boolean
  note: string
}
export interface Execution {
  output: string
  frames: Frame[]
  error?: string
}
