import { useState } from 'react'
import { phoneGlass } from './contactRegion'

const storageKey = 'iri-world-important-days'
const dateKey = date => date.toLocaleDateString('sv-SE')
const label = date => date.toLocaleDateString('en-US', { dateStyle: 'long' })

function readDays() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}')
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) return saved
  } catch { /* The calendar still works without browser storage. */ }
  return {}
}

export default function PhoneCalendar() {
  const [today] = useState(() => new Date())
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const [days, setDays] = useState(readDays)
  const [selected, select] = useState(null)
  const [note, setNote] = useState('')
  const [temporary, setTemporary] = useState(false)
  const year = month.getFullYear()
  const index = month.getMonth()
  const count = new Date(year, index + 1, 0).getDate()
  const key = selected && dateKey(selected)
  const marked = Object.hasOwn(days, key)

  function save(remove = false) {
    const updated = { ...days }
    if (remove) delete updated[key]
    else updated[key] = note.trim()
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated))
      setTemporary(false)
    } catch { setTemporary(true) }
    setDays(updated)
    select(null)
  }

  return <section className="phone-calendar" aria-label="Calendar" style={phoneGlass}>
    <svg viewBox="0 0 367 130" aria-hidden="true">
      <defs>
        <linearGradient id="calendar-sky" x2="0" y2="1">
          <stop stopColor="#c1accd"/><stop offset="1" stopColor="#ffdebe"/>
        </linearGradient>
        <g id="calendar-daisy">
          {[0,72,144,216,288].map(a => <ellipse key={a} transform={`rotate(${a})`} cy="-6" rx="4" ry="6" fill="#fff9df"/>)}
          <circle r="4.5" fill="#bf7347"/>
        </g>
      </defs>
      <rect width="367" height="130" fill="url(#calendar-sky)"/>
      <circle cx="293" cy="39" r="24" fill="#ffe1a9"/>
      <path fill="#fff9e8" d="M0 58Q13 36 31 42Q50 5 78 40Q95 39 106 58ZM250 67Q259 49 281 54Q310 23 327 55Q353 50 367 67Z"/>
      <path fill="#cd91a3" d="M0 75Q62 45 180 102Q279 56 367 69V130H0Z"/>
      <path fill="#886786" d="M0 90Q106 60 223 97Q324 58 367 93V130H0Z"/>
      {[[25,83],[61,79],[103,92],[260,93],[306,80],[348,88]].map(([x,y]) =>
        <use key={x} href="#calendar-daisy" x={x} y={y}/>)}
    </svg>
    <header>
      <button aria-label="Previous month" onClick={() => setMonth(new Date(year,index-1,1))}>‹</button>
      <strong>{month.toLocaleDateString('en-US',{month:'long',year:'numeric'})}</strong>
      <button aria-label="Next month" onClick={() => setMonth(new Date(year,index+1,1))}>›</button>
    </header>
    {selected ? <form onSubmit={e => { e.preventDefault(); save() }}>
      <strong>{label(selected)}</strong>
      <input aria-label="Important day note" placeholder="Add a note (optional)" maxLength={100}
        value={note} onChange={e => setNote(e.target.value)} />
      <button type="submit">♥ {marked ? 'Save changes' : 'Mark important'}</button>
      {marked && <button type="button" onClick={() => save(true)}>Remove mark</button>}
      <button type="button" onClick={() => select(null)}>Cancel</button>
    </form> : <div className="calendar-sheet">
      <div className="calendar-days">
        {['Su','Mo','Tu','We','Th','Fr','Sa'].map(d => <b key={d}>{d}</b>)}
        {Array.from({length:count},(_,i) => {
          const date = new Date(year,index,i+1)
          const id = dateKey(date)
          const important = Object.hasOwn(days,id)
          return <button key={id} style={i === 0 ? {gridColumnStart: month.getDay()+1} : undefined}
            aria-label={label(date) + (important ? ', important' : '')}
            aria-current={id === dateKey(today) ? 'date' : undefined}
            title={days[id]} onClick={() => { select(date); setNote(days[id] || '') }}>
            {i+1}{important && <span aria-hidden="true">♥</span>}
          </button>
        })}
      </div>
      <small role="status">{temporary ? 'Changes only last until you leave Calendar.' : 'Tap a date to mark it ♥'}</small>
    </div>}
    <footer>
      <button onClick={() => { select(null); setMonth(new Date(today.getFullYear(),today.getMonth(),1)) }}>Today</button>
    </footer>
  </section>
}
