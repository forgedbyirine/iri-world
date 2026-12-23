import { useEffect, useState } from 'react'
import { phoneGlass } from './contactRegion'

const petals = [0, 72, 144, 216, 288]

function Flower({ now }) {
  const seconds = now?.getSeconds() ?? 0
  const minutes = (now?.getMinutes() ?? 10) + seconds / 60
  const hours = (now?.getHours() ?? 10) + minutes / 60
  const ink = now ? '#59405b' : '#58253f'
  return <>
    <defs>
      <radialGradient id="petal-gloss" cx=".38" cy=".22" r=".85">
        <stop stopColor="#ff90b0"/><stop offset=".57" stopColor="#f4548a"/><stop offset="1" stopColor="#c43268"/>
      </radialGradient>
      <radialGradient id="honey-dial" cx=".4" cy=".34" r=".7">
        <stop stopColor="#ffdf68"/><stop offset=".8" stopColor="#ffbe26"/><stop offset="1" stopColor="#f89720"/>
      </radialGradient>
      <path id="pink-petal" d="M-53-73C-74-174 74-174 53-73L0 0Z"/>
      <g id="flower-edge">
        {petals.map(a => <use key={a} href="#pink-petal" transform={`rotate(${a})`}/>)}
      </g>
    </defs>
    <use href="#flower-edge" y="7" stroke={now ? "#5b4666" : "#173c41"} strokeWidth="26" strokeLinejoin="round" opacity=".65"/>
    <use href="#flower-edge" stroke="#fff1d8" strokeWidth="26" strokeLinejoin="round"/>
    {petals.map(a => <g key={a} transform={`rotate(${a})`}>
      <use href="#pink-petal" fill={now ? "#dca5b4" : "url(#petal-gloss)"}/>
      <path d="M-53-73C-74-174 74-174 53-73" fill="none" stroke={ink} strokeWidth="4"/>
      <path d="M-43-107Q-36-132-10-137" fill="none" stroke={now ? "#ebbfbe" : "#ffd0d8"} strokeLinecap="round" strokeWidth="6"/>
    </g>)}
    <circle r={now ? 75 : 68} fill={now ? "#fff0cf" : "url(#honey-dial)"} stroke={ink} strokeWidth="4"/>
    {now && <>
      {Array.from({length:60},(_,i) => <path key={i} transform={`rotate(${i*6})`}
        stroke={ink} strokeWidth={i%5 ? 1.35 : 3.5} strokeLinecap="round" d={i%5 ? 'M0-68v2' : 'M0-68v6'}/>)}
      {[12,3,6,9].map((n,i) => <text key={n} transform={`rotate(${90*i}) translate(0 -49) rotate(${-90*i})`}
        y="7" textAnchor="middle" fill={ink} style={{font:'bold 19px Kalam, cursive'}}>{n}</text>)}
    </>}
    <g strokeLinecap="round" stroke={ink}>
      <path transform={`rotate(${hours*30})`} d="M0 4V-33" strokeWidth={now ? 7 : 13}/>
      <path transform={`rotate(${minutes*6})`} d="M0 5V-51" strokeWidth={now ? 5 : 11}/>
      {now && <path transform={`rotate(${seconds*6})`} d="M0 15V-61" stroke="#a44165" strokeWidth="2.5"/>}
    </g>
    <circle r={now ? 5 : 9} fill="#fff5d9" stroke={ink} strokeWidth="3"/>
  </>
}

export function ClockIcon() {
  return <svg viewBox="-164 -164 328 328" aria-hidden="true"><Flower /></svg>
}

export default function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  return <section className="phone-clock" aria-label="Clock" style={phoneGlass}>
    <svg viewBox="0 0 367 514" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="flower-sky" x2=".22" y2="1">
          <stop stopColor="#6a6087"/><stop offset=".58" stopColor="#9f82a3"/><stop offset="1" stopColor="#e5b5aa"/>
        </linearGradient>
        <pattern id="flower-print" width="106" height="106" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)">
          <g fill="#fff8db" opacity=".12">
            {petals.map(a => <ellipse key={a} transform={`translate(30 30) rotate(${a})`} cy="-9" rx="6" ry="9"/>)}
            <circle cx="81" cy="81" r="4"/><circle cx="81" cy="30" r="2"/><circle cx="30" cy="81" r="2"/>
          </g>
        </pattern>
      </defs>
      <rect width="367" height="514" fill="url(#flower-sky)"/>
      <rect width="367" height="514" fill="url(#flower-print)"/>
      <path fill="#d998a7" d="M0 315Q73 285 184 334T367 293V514H0Z"/>
      <path fill="#564864" d="M0 352Q91 319 183 343T367 337V514H0Z"/>
      <g fill="#fff4bd">
        {[[54,58],[299,43],[30,282],[325,308],[82,28],[339,91]].map(([x,y],i) =>
          <path key={x} transform={`translate(${x} ${y}) scale(${i%2 ? .65 : 1})`} d="M0-15Q1-1 11 0Q1 1 0 15Q-1 1-11 0Q-1-1 0-15"/>)}
      </g>
      <g transform="translate(183.5 195)"><Flower now={now}/></g>
    </svg>
    <time dateTime={now.toISOString()}>
      {now.toLocaleTimeString('en-US', {hour:'numeric', minute:'2-digit', second:'2-digit'})}
      <span>{now.toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric'})}</span>
    </time>
  </section>
}
