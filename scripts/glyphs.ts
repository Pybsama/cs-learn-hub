import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  Binary,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Compass,
  CornerDownLeft,
  Download,
  FolderOpen,
  Hand,
  HardDrive,
  History,
  Lightbulb,
  Package,
  Radio,
  Redo2,
  Repeat2,
  RotateCcw,
  SendHorizontal,
  StepForward,
  Trash2,
  Undo2,
  X,
} from 'lucide-react'

const icons = {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  Binary,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Compass,
  CornerDownLeft,
  Download,
  FolderOpen,
  Hand,
  HardDrive,
  History,
  Lightbulb,
  Package,
  Radio,
  Redo2,
  Repeat2,
  RotateCcw,
  SendHorizontal,
  StepForward,
  Trash2,
  Undo2,
  X,
}
export type GlyphName = keyof typeof icons

// Ship each decorative outline once in the opening HTML, including for offline visits.
export function glyphs() {
  const symbols = Object.entries(icons)
    .map(([name, Icon]) => {
      const svg = renderToStaticMarkup(createElement(Icon))
      const paths = /^<svg[^>]*>(.+)<\/svg>$/.exec(svg)?.[1]
      if (!paths) throw new Error(`Unexpected SVG for ${name}`)
      return `<g id="hub-${name}">${paths}</g>`
    })
    .join('')
  return {
    tag: 'svg',
    attrs: { 'aria-hidden': 'true', width: '0', height: '0', style: 'position:absolute' },
    children: `<defs>${symbols}</defs>`,
    injectTo: 'body-prepend' as const,
  }
}
