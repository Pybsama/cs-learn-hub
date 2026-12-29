import type { PluginActivity } from './plugin'
import type { Maker } from './maker'
import type { Trade } from './trade'
import type { Pipeline } from './pipeline'
import type { Render } from './render'
import type { Visits } from './visits'
import type { Dispatch } from './dispatch'
import type { Listener } from './listener'
import type { Cascade } from './cascade'
import type { Markup } from './markup'
import type { Report } from './report'
import type { Neighbor } from './neighbor'
import type { Decision } from './decision'
import type { Aggregate } from './aggregate'
import type { Join } from './join'
import type { Query } from './query'
import type { PyInput } from './pyInput'
import type { PyLab } from './pyLab'
import type { PyData } from './pyData'
import type { PyLoop } from './pyLoop'
import type { Buckets } from './buckets'
import type { Tree } from './tree'
import type { Line } from './line'
import type { Chain } from './chain'
import type { File } from './file'
import type { Memory } from './memory'
import type { Growth } from './growth'
import type { Sort } from './sort'
import type { Search } from './search'
import type { Shared } from './shared'
import type { Tape } from './tape'
import type { Row } from './row'
import type { Program } from './code/activity'
import type { Rule } from './rules'
import type { Route } from './blocks'
export interface CodeActivity {
  kind: 'code'
  alphabet: string
  word: string
  mode: 'encode' | 'decode'
  grouped: boolean
  live: boolean
}

export interface PixelActivity {
  kind: 'pixel'
  rows: string[]
  light: '0' | '1'
  mode: 'paint' | 'row'
  row: number
  scan?: 'reverse' | 'turn'
}

export type Activity =
  | PluginActivity
  | Row
  | Tape
  | Shared
  | Search
  | Sort
  | Growth
  | Memory
  | File
  | Chain
  | Line
  | Tree
  | Buckets
  | PyLoop
  | PyData
  | PyInput
  | PyLab
  | Query
  | Join
  | Aggregate
  | Decision
  | Neighbor
  | Report
  | Markup
  | Cascade
  | Listener
  | Dispatch
  | Visits
  | Render
  | Pipeline
  | Trade
  | Maker
  | Program
  | Rule
  | Route
  | PixelActivity
  | CodeActivity
  | {
      kind: 'switches'
      target: number | { min: number; lit: number } | { min: number; max: number; changes: number }
      start: string
      showTotal: boolean
    }
  | { kind: 'read'; pattern: string; placeLabels: boolean; cover?: { index: number; above: number } }

export interface Task {
  id: string
  version: number
  role: 'explore' | 'guide' | 'challenge' | 'review'
  title: string
  prompt: string
  action: string
  activity: Activity
  hints: [string, string, string]
  insight: string
  explanation: string
}
export interface Lesson {
  id: string
  version: number
  minutes: number
  steps: Task[]
  reviews: Task[]
  afterFeedback?: { id: string; reason: string }
  takeaway: string
  bridge: string
  deeper: string
}

export interface Feedback {
  ok: boolean
  message: string
}

export interface Checks {
  isLive?(task: Task): boolean
  pluginVersion?(course: string, tool: string): number | undefined
  validPluginDraft?(course: string, tool: string, answer: string): boolean
  validProject?(answer: string): boolean
  initialAnswer(task: Task): string
  check(task: Task, answer: string): Feedback
  validDraft(task: Task, answer: string): boolean
}
