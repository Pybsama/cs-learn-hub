// The reader below carries the information. This painted sign is a preview of the proposal.
export function Ferry({ name, fits }: { name: string; fits: boolean }) {
  return (
    <svg className="sign-ferry" aria-hidden="true" viewBox="0 0 240 88">
      <title>Ferry at sunset</title>
      <g shapeRendering="crispEdges">
        <path fill="#877aca" d="M0 0h240v88H0z" />
        <path fill="#bc8ed0" d="M0 12h72v2h24v-2h144v54H0z" />
        <path fill="#f6a4a8" d="M0 25h155v-2h21v2h64v40H0z" />
        <path fill="#ffca91" d="M0 36h81v2h40v-2h119v20H0z" />
        <path fill="#ffedaa" d="M32 17h10v2h4v3h3v4h2v10h-2v4h-3v3H28v-3h-3v-4h-2V26h2v-4h3v-3h4z" />
        <path
          fill="#fbc7b4"
          d="M0 16h12v-3h18v2h6v2H0zM45 23h34v2H45zM180 9h16V7h5V5h16v3h9v2h14v2h-60zM169 15h30v1h-30z"
        />
        <path
          fill="#967cbb"
          d="M0 31h7v3h9v5h7v3h9v2h45v-4h6v-4h27v9h44v-5h15v-3h17v-4h20v-3h20v-7h14v36H0z"
        />
        <path
          fill="#574e90"
          d="M0 42h12v4h6v-2h10v5h39v-4h7v4h76v-5h23v-4h16v2h8v-6h18v-3h5v3h8v-6h12v28H0z"
        />
        <path fill="#f9d697" d="M3 45h3v2H3zM9 45h2v2H9zM180 42h2v3h-2zM209 38h4v2h-4zM231 33h2v2h-2z" />
        <path fill="#393b75" d="M0 49h13v3h7v-2h19v4h143v-6h21v-4h29v-4h8v25H0z" />
        <path fill="#ffecd1" d="M211 43V33h1V22h6v11h1v10z" />
        <path fill="#cb534e" d="M211 33h8v5h-8zm1-7h6v4h-6z" />
        <path fill="#373462" d="M210 21h10v2h-10zm1-5h2v-2h4v2h2v2h-8zm0 2h2v3h-2zm6 0h2v3h-2z" />
        <path fill="#fff29c" d="M213 18h4v3h-4z" />
        <path fill="#5559a1" d="M0 54h240v34H0z" />
        <path fill="#333c7a" d="M0 74h23v-2h21v2h80v-3h42v3h55v-3h19v17H0z" />
        <path
          fill="#f9b6a5"
          d="M20 55h25v1H20zm8 4h22v1H28zm-6 2h13v2H22zm7 4h14v1H29zm-6 4h10v1H23zm-5 5h21v1H18zm9 4h7v1h-7z"
        />
        <path
          fill="#9b94e7"
          d="M0 57h11v2H0zm5 8h14v1H5zm198-5h27v1h-27zm10 5h23v1h-23zm-11 4h14v2h-14zM6 80h13v1H6zm167 2h22v1h-22zm50-5h17v1h-17z"
        />
        <path
          fill="#222751"
          d="M54 79h129v2h-19v2H80v-2H54zM40 50h25V37h12V26h40V14h3v12h34v11h15v13h30v5h-3v5h-4v5h-5v5h-6v6H59v-4h-5v-5h-4v-5h-4v-5h-6z"
        />
        <path fill="#f05857" d="M91 27v-9h14v9zm29-11h15v6h-15z" />
        <path fill="#272953" d="M90 16h16v4H90zm-2 11h68v2H88z" />
        <path fill="#eee0ec" d="M83 9h11v3h-5v1h-6zM70 5h10v3H70zM61 3h5v2h-5z" />
        <path fill="#fff0d6" d="M80 29h71v10H80zm-12 11h98v10H68z" />
        <path fill="#355281" d="M84 31h14v6H84zm17 0h14v6h-14zm17 0h13v6h-13zm16 0h13v6h-13z" />
        <path
          fill="#435e92"
          d="M72 42h6v5h-6zM81.5 42h6v5h-6zM91 42h6v5h-6zM100.5 42h6v5h-6zM119.5 42h6v5h-6zM129 42h6v5h-6zM148 42h6v5h-6zM157.5 42h6v5h-6z"
        />
        <path fill="#eb8756" d="M110 42h6v5h-6zM138.5 42h6v5h-6z" />
        <path fill="#ef6a56" d="M44 53h151v3h-3v4h-4v4h-4v4h-6v5H62v-4h-5v-4h-4v-5h-4v-4h-5z" />
        <path fill="#a73f57" d="M58 66h123v3h-4v4H62v-4h-4z" />
        <path fill="#24294d" d="M67 54h106v17H67zM53 55h7v7h-7zm125 0h7v7h-7z" />
        <path fill="#f9d99c" d="M55 57h3v3h-3zm125 0h3v3h-3z" />
        <path fill="#ffedc0" d="M70 56h100v13H70z" />
        <path fill="#262d53" d="M117 9h3v5h-3zm-3-2h9v6h-9z" />
        <path fill={fits ? '#7ff8d6' : '#ff9958'} d="M116 8h5v3h-5z" />
        <path
          fill="#acb4f6"
          d="M42 74h19v1H42zm37 2h19v1H79zm85 0h13v1h-13zm16-2h20v1h-20zM96 84h27v1H96z"
        />
      </g>
      <text
        textAnchor="middle"
        x="120"
        y="62.7"
        dominantBaseline="central"
        direction="ltr"
        xmlSpace="preserve"
        style={{ unicodeBidi: 'plaintext' }}
        fontSize={Math.min(10.5, 82 / Math.max(1, Array.from(name).length))}
        fontWeight="850"
        fill="#25274b"
      >
        {name}
      </text>
    </svg>
  )
}
