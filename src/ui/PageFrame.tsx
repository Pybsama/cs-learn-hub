import { createPortal } from 'react-dom'
import { type ReactNode, useEffect, useState } from 'react'
import { Globe2 } from 'lucide-react'
import './page.css'

// This document is constant. All scripts and fetches are disabled. Keep the
// origin so the parent can render a whitelist of elements and observe height.
const blank = `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Local page experiment</title><style>
* { box-sizing: border-box; }
body { margin:0; padding: 20px; color:#24304d; background:#fffdf7; font:500 17px/1.5 system-ui,sans-serif; overflow-wrap:anywhere; }
h1,h2 { margin:0.1em 0 0.4em; line-height:1.15; letter-spacing:-0.035em; }
h1 { font-size:1.8em; } h2 {font-size:1.22em;}
p {margin:0.55em 0;}
ul,ol {padding-inline-start:1.35em; margin:0.5em 0;}
details {margin-top:12px;}
summary {cursor:pointer; padding:9px 0; font-weight:650;}
button, input, select {font:inherit; max-width:100%; border:1px solid #384965; border-radius:8px; padding:8px 13px; min-height:44px;}
button {background:#fbd48d; font-weight:650; color:inherit; cursor:pointer; box-shadow:0 2px #384965; margin:5px 0;}
button:active {box-shadow:none; transform:translateY(2px);}
:focus-visible {outline:3px solid #543ee8;outline-offset:3px;}
</style></head><body></body></html>`

export function PageFrame({
  children,
  caption = 'index.html',
}: {
  children: ReactNode
  caption?: string
}) {
  const [body, setBody] = useState<HTMLElement | null>(null)
  const [height, setHeight] = useState(142)
  useEffect(() => {
    if (!body) return
    const observer = new ResizeObserver(() => {
      setHeight(Math.max(106, Math.ceil(body.getBoundingClientRect().height)))
    })
    observer.observe(body)
    return () => observer.disconnect()
  }, [body])
  return (
    <div className="mini-browser">
      <div className="page-bar">
        <i aria-hidden />
        <span>
          <Globe2 size={15} aria-hidden />
          {caption}
        </span>
      </div>
      <iframe
        title="Live page"
        sandbox="allow-same-origin"
        height={height}
        srcDoc={blank}
        onLoad={(event) => setBody(event.currentTarget.contentDocument?.body ?? null)}
      />
      {body && createPortal(children, body)}
    </div>
  )
}
