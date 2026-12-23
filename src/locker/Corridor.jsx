import { memo } from 'react'
import keepsakes from './keepsakes.png'
import './corridor.css'

function NumberPlate({ number }) {
  return (
    <svg className="plate" viewBox="0 0 120 45">
      <rect x="1" y="1" width="118" height="43" rx="5" fill="#414f4d" />
      <rect x="2" y="2" width="116" height="39" rx="4" fill="#c7c7af" stroke="#f5ecd0" />
      <path d="M3 3H112L51 40H3Z" fill="#fffce6" opacity=".24" />
      <path d="M4 37H116" stroke="#919487" />
      {[11,109].map(x => <g key={x} transform={'translate(' + x + ' 21)'}>
        <circle r="4" fill="#596664" stroke="#ede6d2" />
        <path d="M-2 2L2 -2" stroke="#283633" strokeWidth="2" />
      </g>)}
      <text x="61" y="31" textAnchor="middle" fill="#253635"
        fontFamily="Courier New, monospace" fontSize="30" fontWeight="bold" letterSpacing="3">{number}</text>
    </svg>
  )
}

// Crop each keepsake in sheet coordinates, then place it on the steel door.
function Keepsake({ crop, x, y, width, angle }) {
  const height = width * crop[3] / crop[2]
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle} ${width/2} ${height/2})`}>
      <svg viewBox={crop.join(' ')} width={width} height={height} overflow="hidden">
        <image href={keepsakes} width="1254" height="1254" />
      </svg>
    </g>
  )
}

const decorations = {
  200: <>
    <Keepsake crop={[18,110,406,302]} x={311} y={342} width={131} angle={-11} />
    <Keepsake crop={[429,78,417,340]} x={176} y={749} width={172} angle={6} />
    <path fill="#b5decb" opacity=".42" d="M368 612l79 -33 -62 29zM401 611l43 -21 -37 20zM134 939l27 39 -22 -26z" />
  </>,
  201: <>
    <Keepsake crop={[869,30,362,432]} x={120} y={331} width={167} angle={-7} />
    <Keepsake crop={[46,493,324,311]} x={320} y={506} width={59} angle={16} />
    <path transform="translate(330 820) rotate(-14)" fill="none" stroke="#152e39" opacity=".78"
      strokeWidth="4" strokeLinecap="round" d="M0 45Q38 5 63 43C107 104 168 -20 124 18Q104 -14 98 14Q97 27 130 46M17 49Q35 33 49 41" />
  </>,
  203: <>
    <Keepsake crop={[405,458,392,388]} x={334} y={297} width={101} angle={12} />
    <Keepsake crop={[804,531,446,260]} x={181} y={546} width={202} angle={-13} />
    <Keepsake crop={[34,859,345,357]} x={302} y={837} width={128} angle={8} />
  </>,
  204: <>
    <Keepsake crop={[394,868,408,334]} x={146} y={399} width={132} angle={-19} />
    <path transform="translate(334 522) rotate(15)" stroke="#ece2b5" strokeWidth="4" opacity=".67"
      fill="none" d="M0 0C-30 -28 18 -44 10 -6C44 -34 48 11 13 6C44 33 3 47 5 13C-10 48 -43 15 -7 8C-49 8 -28 -23 0 0ZM5 30Q-3 54 11 76Q33 47 6 63" />
    <Keepsake crop={[809,889,434,319]} x={224} y={927} width={147} angle={8} />
  </>,
}

// The two banks share the cabinet's coordinate system, including on mobile.
function Corridor() {
  return [-1, 1].map(side => (
    <div key={side} className={'bank ' + (side < 0 ? 'west' : 'east')} aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => {
        const offset = (i + 1) * side
        const number = 202 + offset
        return (
          <div key={offset} className="steel" style={{ '--distance': i }}>
            <NumberPlate number={number} />
            {decorations[number] && (
              <svg className="keepsakes" viewBox="0 0 558 1320">
                {decorations[number]}
              </svg>
            )}
            {number === 201 && <div className="board" />}
          </div>
        )
      })}
    </div>
  ))
}

export default memo(Corridor)
