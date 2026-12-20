/** Small dioramas share a plinth and the campus' orange activity lights. */
function Files() {
  return (
    <>
      <path fill="#ced1ce" d="m36 61 38-13 41 11-39 16Z" />
      {[0, 1, 2].map(i => (
        <g transform={`translate(0 ${-i * 6})`} key={i}>
          <path fill={i === 1 ? '#ee542c' : '#717875'} d="m32 53 40 12 25-9v5l-25 10-40-12Z" />
          <path fill="#f9f9f8" d="m72 66 24-9v3l-24 10Z" />
          <path fill={i === 1 ? '#ff8054' : '#bfc4c4'} d="m32 53 24-10 41 13-25 9Z" />
        </g>
      ))}
      <g transform="translate(47 10) skewY(15)">
        <path d="M0 0H35L44 9V43H0Z" fill="#939b9a" />
        <path d="M2 0H35L44 9V42H2Z" fill="#fff" stroke="#d2d5d1" />
        <path fill="#b9bfbc" d="M35 0V9H44Z" />
        <path stroke="#4e5655" strokeWidth="3" d="M8 10h17" />
        <path stroke="#a5aba7" strokeWidth="2" d="M8 18h30M8 24h30M8 30h25M8 36h15" />
        <path className="scene-scan" stroke="currentColor" strokeWidth="2" d="M-4 26h54" />
      </g>
      <g transform="translate(92 44) rotate(-40)">
        <path d="M0 10V32" stroke="#282d2e" strokeLinecap="round" strokeWidth="6" />
        <circle r="13" fill="#fff" fillOpacity=".75" stroke="#343b3d" strokeWidth="3" />
        <path d="M-5 0L-1 4 6-4" transform="rotate(40)" strokeWidth="3" stroke="currentColor" fill="none" />
      </g>
    </>
  )
}

function Rack({ height }: { height: number }) {
  return (
    <>
      <path d="m0 -10 22-8 26 8-22 9Z" fill="#fafbfb" stroke="#e1e4e4" />
      <path d={`M26-1 48-10v${height}l-22 9Z`} fill="#919a9b" />
      <path d={`M0-10 26-1v${height}L0 ${height - 10}Z`} fill="#555f60" />
      <g transform="skewY(19)">
        {Array.from({ length: height / 8 }, (_, i) => (
          <g key={i} transform={`translate(2 ${8 * i - 8})`}>
            <rect width="22" height="5.5" fill="#252b2c" />
            <path d="M2 3h11" stroke="#748081" strokeWidth="2" />
            <circle
              className="scene-blink"
              style={{ animationDelay: -i * 0.42 + 's' }}
              cx="18.5"
              cy="2.8"
              r="1.35"
              fill="#ff7943"
            />
          </g>
        ))}
      </g>
    </>
  )
}

function Compute() {
  return (
    <>
      <path fill="#c2c7c6" d="M21 50 68 35 126 54 82 73Z" />
      <g transform="translate(66 25)">
        <Rack height={40} />
      </g>
      <g transform="translate(25 38)">
        <Rack height={24} />
      </g>
      <path d="M42 60v3l32 12 30-12v-6" stroke="#fff" strokeWidth="3" fill="none" />
      <path
        className="scene-signal"
        d="M42 60v3l32 12 30-12v-6"
        stroke="currentColor"
        strokeWidth="3"
        fill="none"
        strokeDasharray="12 16"
      />
    </>
  )
}

function Court() {
  return (
    <>
      <ellipse cx="60" cy="61" rx="37" ry="12" fill="#c7cccb" />
      <ellipse cx="54" cy="61" rx="28" ry="9" fill="#252a2a" />
      <ellipse cx="54" cy="57" rx="28" ry="9" fill="#676f6e" />
      <ellipse cx="54" cy="54" rx="24" ry="7" fill="#373d3d" stroke="#b6b9b7" />
      <g className="scene-gavel">
        <g transform="translate(54 30) rotate(21)">
          <path d="M0 0H63" stroke="#252b2c" strokeWidth="9" strokeLinecap="round" />
          <path d="M0 -2H62" stroke="#616765" strokeWidth="2" strokeLinecap="round" />
          <path d="M24 0H27M56 0H59" stroke="currentColor" strokeWidth="10" />
          <rect x="-12" y="-14" width="24" height="29" fill="#444b4d" />
          <path d="M-9-14V13" stroke="#747c7c" strokeWidth="3" />
          {[-16, 12].map(y => (
            <g key={y} transform={`translate(0 ${y})`}>
              <rect x="-15" width="30" height="7" rx="2" fill="#292f31" />
              <ellipse cy="0" rx="15" ry="3" fill="#797f80" />
              <path d="M-14 3Q0 9 14 3" stroke="currentColor" strokeWidth="2.5" fill="none" />
            </g>
          ))}
        </g>
      </g>
    </>
  )
}

function Terminal({ mode }: { mode: 'call' | 'trend' | 'decline' | 'review' }) {
  return (
    <>
      <path fill="#c6cccb" d="m38 59 27-14 54 14-28 12Z" />
      <path fill="#919999" d="m57 57 16-6 24 7v3l-16 5-24-6Z" />
      <path fill="#fafafa" d="m57 57 17-6 23 7-16 6Z" />
      <path fill="#a2abab" d="M67 40v16l15 5 5-2V41Z" />
      <g transform="translate(43 5) skewY(15)">
        <rect x="4" y="0" width="64" height="39" rx="3" fill="#869190" />
        <rect y="1" width="65" height="40" rx="3" fill="#d3d9d8" />
        <rect x="2" y="3" width="61" height="34" rx="2" fill="#252b2c" />
        <path d="M8 9H18" stroke="#7e8685" strokeWidth="2" />
        <circle cx="57" cy="9" r="1.65" fill="currentColor" className="scene-blink" />
        {mode === 'call' ? (
          [6, 12, 23, 13, 8, 18, 26, 10, 16, 8, 4].map((height, i) => (
            <rect
              className="scene-voice"
              style={{ animationDelay: -i * 0.18 + 's' }}
              key={i}
              x={11 + i * 4}
              y={21 - height / 2}
              width="2.6"
              height={height}
              rx="1.3"
              fill={i === 6 || i === 2 ? '#ff774e' : '#fff'}
            />
          ))
        ) : mode === 'review' ? (
          <>
            {[13, 20, 27].map((y, i) => (
              <g key={y} transform={`translate(10 ${y})`}>
                <path
                  d="M0 1L2 3 6-1"
                  fill="none"
                  stroke={i === 2 ? 'currentColor' : '#fff'}
                  strokeWidth="1.9"
                />
                <path d="M11 2H40" stroke="#a5acad" strokeWidth="2" />
              </g>
            ))}
            <path className="scene-scan" stroke="currentColor" d="M3 20H62" strokeWidth="2" />
          </>
        ) : (
          <>
            <path stroke="#495151" d="M8 16H56M8 23H56M8 30H56" />
            <path
              className="scene-trend"
              pathLength={100}
              stroke="#ff774e"
              strokeWidth="2.5"
              strokeLinejoin="round"
              fill="none"
              d={
                mode === 'decline'
                  ? 'M8 14 21 23 28 17 41 29 47 23 56 31'
                  : 'M8 30 19 20 28 24 38 12 46 19 56 13'
              }
            />
          </>
        )}
      </g>
      <path fill="#8b9393" d="m30 57 43 12v3L60 77 17 64v-2Z" />
      <path fill="#fff" d="m30 57 43 12-13 6-43-13Z" />
      <path d="m29 60 34 10m-39-8 34 10" stroke="#9ca4a4" strokeDasharray="2.8 1.2" strokeWidth="1.8" />
    </>
  )
}

function Scene({ id }: { id: string }) {
  switch (id) {
    case 'grad':
    case 'talent':
    case 'college':
      return <Terminal mode="call" />
    case 'viral':
    case 'pitch':
    case 'plugin':
      return <Terminal mode="trend" />
    case 'price':
      return <Terminal mode="decline" />
    case 'agent':
    case 'model-cards':
    case 'drift':
    case 'truthfulqa':
    case 'crows-pairs':
      return <Terminal mode="review" />
    case 'grant':
    case 'cache':
    case 'latency':
      return <Compute />
    case 'times-complaint':
    case 'publisher-hearing':
    case 'kadrey-order':
    case 'bartz-final':
      return <Court />
    default:
      return <Files />
  }
}

export function IncidentScene({ id }: { id: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 144 92" className="incident-scene">
      <path fill="#e0e3e0" d="M6 55 72 28 138 55V59L72 90 6 59Z" />
      <path fill="#f5f5f2" stroke="#e3e6e2" d="M6 55 72 27 138 55 72 86Z" />
      <path d="M26 48 72 29 119 48M21 59 72 82 124 59" fill="none" stroke="#c6cbc9" strokeDasharray="2 4" />
      <Scene id={id} />
    </svg>
  )
}
