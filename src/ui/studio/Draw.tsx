import { useGridKeys } from '../useGridKeys'
import { useState } from 'react'
import { Undo2, Copy, Eraser } from 'lucide-react'
import { type Machine, type Side, changePixel, skins } from '../../engine/studio/device'
import { Choices } from '../Lab'

const shades = ['background', 'ink 1', 'ink 2', 'ink 3']
export function Draw({ device, change }: { device: Machine; change: (m: Machine) => void }) {
  const [side, setSide] = useState<Side>(0)
  const [color, setColor] = useState(1)
  const cellKeys = useGridKeys(8, 64)
  const [past, remember] = useState<{ index: Side; image: string }[]>([])
  const pixels = device.pictures[side]
  const colors = skins[device.theme].ink
  const other = side === 0 ? 1 : 0
  function update(index: Side, image: string) {
    const pictures: [string, string] = [...device.pictures]
    pictures[index] = image
    change({ ...device, pictures })
  }
  function edit(image: string) {
    if (image === pixels) return
    remember((items) => [...items.slice(-63), { index: side, image: pixels }])
    update(side, image)
  }
  function undo() {
    const last = past.at(-1)
    if (!last) return
    setSide(last.index)
    update(last.index, last.image)
    remember((items) => items.slice(0, -1))
  }
  return (
    <>
      <Choices
        label="Picture to edit"
        options={['Screen 1', 'Screen 2']}
        value={`Screen ${side + 1}`}
        onPick={(s) => setSide(s === 'Screen 1' ? 0 : 1)}
      />
      <fieldset className="ink-bar">
        <legend>Pixel colour</legend>
        {colors.map((hex, i) => (
          <button
            type="button"
            aria-pressed={color === i}
            aria-label={i ? `Paint ${i}` : 'Eraser'}
            key={hex}
            onClick={() => setColor(i)}
          >
            <i style={{ background: hex }} />
            {i || <Eraser size={16} aria-hidden />}
          </button>
        ))}
      </fieldset>
      <p className="studio-detail" id="pixel-help">
        Tap or use arrow keys and Space. Paint over the same colour to erase. The number on a cell names
        its ink.
      </p>
      <fieldset
        className="maker-paint"
        data-key-grid=""
        aria-label={`Screen ${side + 1} pixels`}
        aria-describedby="pixel-help"
      >
        {[...pixels].map((digit, i) => {
          const ink = Number(digit)
          const coord = `Row ${Math.floor(i / 8) + 1}, column ${(i % 8) + 1}`
          return (
            <button
              key={coord}
              type="button"
              aria-label={`${coord}, ${shades[ink]}`}
              style={{ background: colors[ink] }}
              {...cellKeys(i)}
              onClick={() =>
                edit(changePixel(device, side, i, String(ink === color ? 0 : color)).pictures[side])
              }
            >
              {ink || ''}
            </button>
          )
        })}
      </fieldset>
      <div className="paint-tools">
        <button type="button" className="bare" onClick={undo} disabled={!past.length}>
          <Undo2 size={16} aria-hidden />
          Undo pixel edit
        </button>
        <button type="button" className="bare" onClick={() => edit(device.pictures[other])}>
          <Copy size={16} aria-hidden />
          Copy screen {other + 1}
        </button>
        <button type="button" className="bare" onClick={() => edit('0'.repeat(64))}>
          Clear
        </button>
      </div>
    </>
  )
}
