import { type Machine, showState, skins, step, validMachine } from './device'

function escapeText(s: string) {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}
export function palette(m: Machine) {
  const { cover, shadow, paper, ink } = skins[m.theme]
  return { '--cover': cover, '--shadow': shadow, '--face': paper, '--led': ink[1] }
}
// Compile the complete ten-state machine to ordinary fragment links.
// No script, remote dependency, lesson notes, tests or progress is exported.
export function offlinePage(m: Machine, sheet: string) {
  if (!validMachine(m)) throw Error('Check the project before exporting it.')
  const name = escapeText(m.title.trim() || 'Pocket machine')
  const colors = Object.entries(palette(m))
    .map(([k, v]) => `${k}:${v}`)
    .join(';')
  const order = Array.from({ length: 10 }, (_, i) => i)
    .filter((i) => i !== m.start)
    .concat(m.start)
  const states = order
    .map((n) => {
      const state = showState(m, n)
      const picture = [...state.picture]
        .map((p) => `<i style="background:${skins[m.theme].ink[Number(p)]}"></i>`)
        .join('')
      const buttons = (['A', 'B'] as const)
        .map(
          (key, i) =>
            `<a href="#s${step(m, n, key)}"><b>${key}</b><span>${escapeText(m.buttons[i])}</span></a>`,
        )
        .join('')
      return `<section id="s${n}" class="pocket" tabindex="-1" aria-label="Value ${n}. Screen ${state.active ? 2 : 1}. ${escapeText(state.message)}">
<div class="pocket-name"><span>${name}</span><i aria-hidden="true"></i></div>
<div class="pocket-screen"><div class="pocket-pixels" aria-hidden="true">${picture}</div>
<div class="pocket-text"><small>Screen ${state.active ? 2 : 1}</small><strong>${n}</strong><span>${escapeText(state.message)}</span></div></div>
<div class="pocket-keys">${buttons}</div>
<div class="pocket-foot"><a href="#s${m.start}">Restart</a><i aria-hidden="true"></i></div>
</section>`
    })
    .join('\n')
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${name}</title>
<style>
* {box-sizing:border-box}
body{${colors};margin:0;min-height:100vh;background:radial-gradient(#fff2 1px, transparent 1px) 0 0/18px 18px,#1c2945;color:#fff;font:500 16px/1.5 system-ui,sans-serif;display:grid;place-items:center}
main{width:min(400px,93vw);padding:20px 0}
main>p{text-align:center;font-size:.9rem;color:#cfd7ec;margin:2rem 0 0}
${sheet}
section.pocket:not(:target):not(:last-of-type),section.pocket:target~section.pocket{display:none}
</style></head>
<body><main>
${states}
<p>Made in CS Learn Hub · Plays offline</p>
</main></body></html>`
}
