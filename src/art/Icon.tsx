import { useCourse } from '../app/Course'
import { Glyph } from './Glyph'

const images: Record<string, string[]> = {
  events: [
    '      dd      ',
    '     dyyd     ',
    '   dddddddd   ',
    '  dyywwyyyyd  ',
    ' dywwyyyyyrpd ',
    ' dywyyyyyyrpd ',
    ' dywyyyyyyrpd ',
    ' dyyyyyyyyrpd ',
    ' dyyyyyyyyrpd ',
    'dyyyyyyyyyyrpd',
    'dddddddddddddd',
    '     drrd     ',
    '      dd      ',
  ],
  loops: [
    '         d    ',
    '         dd   ',
    '  ddddddddgd  ',
    ' dgggggggmgmd ',
    'dgmdddddddmd  ',
    'dgmdd    dd   ',
    'dddd     d    ',
    '    d     dddd',
    '   dd    ddmgd',
    '  dgmddddddmgd',
    ' dgmggggggggd ',
    '  dgmddddddd  ',
    '   dd         ',
    '    d         ',
  ],
  conditions: [
    '      dd      ',
    '     dyyd     ',
    '    dyyyyd    ',
    '   dydyydyd   ',
    '  dyyyddyyyd  ',
    ' dyyyddddyyyd ',
    'dyyyyyddyyyyyd',
    ' dyyyyddyyyyd ',
    '  dyyyddyyyd  ',
    '   dyyyyyyd   ',
    '    dyyyyd    ',
    '     dyyd     ',
    '      dd      ',
    '      dd      ',
    '      dd      ',
  ],
  bits: [
    '       d   ',
    '      drd  ',
    '     drrrd ',
    '      dyd  ',
    '    yydydyy',
    '     ddddd ',
    '      rrd  ',
    '     dwwd  ',
    '     drrd  ',
    '     dwwd  ',
    '    drrrrd ',
    '    dwwdwd ',
    '   dgdddggd',
    '  dgdppppdd',
    'ddppppddddd',
    'bbmmmmbbbbb',
  ],
  codes: [
    '           d  ',
    '          d   ',
    '         d    ',
    '        d     ',
    '  ddddddddddd ',
    ' dbmmmmmmmmmbd',
    ' dbmmmmmmmmmbd',
    ' dbdddddddddbd',
    ' dbdgggggdgdbd',
    ' dbdddddddddbd',
    ' dbmmmmmmmmmbd',
    ' dbdbdbdbyyybd',
    ' dbdbdbdbyyybd',
    ' dbmmmmmmmmmbd',
    '  ddddddddddd ',
    '   dd     dd  ',
  ],
  pixels: [
    '              ',
    '              ',
    '  dddd  dddd  ',
    ' drwwrddrwwrd ',
    'drwwrrrrrrrrrd',
    'drwrrrrrrrrrpd',
    'drrrrrrrrrrppd',
    'drrrrrrrrrpppd',
    ' drrrrrrrpppd ',
    '  drrrrrpppd  ',
    '   drrrpppd   ',
    '    drpppd    ',
    '     dppd     ',
    '      dd      ',
  ],
}
const palette: Record<string, string> = {
  d: '#272449',
  r: '#ff7165',
  w: '#fff9ec',
  y: '#ffce65',
  p: '#b4416a',
  g: '#94edbb',
  m: '#80d7e0',
  b: '#5e7ed4',
}
export function Icon({ id }: { id: string }) {
  const { panels } = useCourse()
  return <PixelIcon id={id} pixels={panels?.advancedIcons[id]} />
}
export function PixelIcon({ id, pixels = images[id] }: { id: string; pixels?: string[] }) {
  return (
    <span className={`icon icon-${id}`} aria-hidden>
      {pixels ? (
        <svg viewBox="0 0 16 16" width={42} height={42} shapeRendering="crispEdges" aria-hidden="true">
          {Object.entries(palette).map(([key, fill]) => (
            <path
              key={key}
              fill={fill}
              d={pixels
                .flatMap((r, y) =>
                  [...r].flatMap((ch, x) => (ch === key ? [`M${x + 1} ${y}h1v1h-1z`] : [])),
                )
                .join('')}
            />
          ))}
        </svg>
      ) : (
        <Glyph name="Binary" />
      )}
    </span>
  )
}
