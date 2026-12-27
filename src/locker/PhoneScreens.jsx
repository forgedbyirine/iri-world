import { memo, useEffect, useState } from 'react'
import MiniChat, { ChatIcon } from './MiniChat'
import PhoneCalendar from './PhoneCalendar'
import Clock, { ClockIcon } from './PhoneClock'
import ContactCamera from './ContactCamera'
import SnakeScreen from './SnakeScreen'
export { SnakeScreen }

import './phoneApps.css'
import { phoneGlass, region } from './contactRegion'

const apps = [
  'Instagram','Portfolio','LinkedIn','Resume',
  'Clock','Calendar','Calculator','Weather',
  'ChatGPT','Phone','Email','Camera'
]

const links = {
  Portfolio: 'https://irine-design.vercel.app/',
  LinkedIn: 'https://www.linkedin.com/in/irine-paul-731290293/',
  Resume: '/Resume_Irine_Paul.pdf',
  Email: 'mailto:irineabypaul99@gmail.com',
  Weather: 'https://www.google.com/search?q=weather',
}

const portfolioEnabled = false
const resumeEnabled = false
const linkedInEnabled = false
const emailEnabled = false

function Calculator() {
  const [display, show] = useState('0')
  const [pending, setPending] = useState(null)
  const [history, setHistory] = useState('')
  const expression = pending
    ? pending.left + pending.op + display
    : display

  function press(key) {
    setHistory('')

    if (key === 'C') {
      setPending(null)
      show('0')
      return
    }

    if (/^[0-9.]$/.test(key)) {
      const value = history || display === 'Error' ? '' : display

      if (key === '.' && value.includes('.')) return

      if (key === '.' && !value) show('0.')
      else show((value === '0' && key !== '.' ? '' : value) + key)

      return
    }

    if (display === 'Error') return

    const op = key === '×' ? '*' : key

    if (!display) {
      if (key !== '=') setPending({ ...pending, op })
      return
    }

    let result = display

    if (pending) {
      const a = Number(pending.left)
      const b = Number(display)

      const n = ({
        '+': a+b,
        '−': a-b,
        '*': a*b,
        '÷': a/b
      })[pending.op]

      result = Number.isFinite(n)
        ? String(+n.toPrecision(10))
        : 'Error'
    }

    if (key === '=' || result === 'Error') {
      if (pending) setHistory(expression)
      setPending(null)
      show(result)
    } else {
      setPending({ left: result, op })
      show('')
    }
  }

  return <div className="contact-calc">
    <output aria-live="polite">
      <small>{history}</small>
      <span>{expression}</span>
    </output>

    {[...'789÷456×123−0.C+='].map(key =>
      <button key={key} onClick={() => press(key)}>
        {key}
      </button>
    )}
  </div>
}

const PhoneStatus = memo(function PhoneStatus() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    let timer
    function sync() {
      clearTimeout(timer)
      if (document.hidden) return
      const date = new Date()
      setNow(old => Math.floor(old.getTime() / 60000) === Math.floor(date.getTime() / 60000) ? old : date)
      timer = setTimeout(sync, 60000 - date.getTime() % 60000)
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  return <div
    className="phone-status"
    style={region(451,198,312,31)}
    aria-hidden="true"
  >
    <svg viewBox="0 0 54 16" fill="currentColor">
      <path d="M0 14v-4h4v4zm6 0V7h4v7zm6 0V4h4v10zm6 0V1h4v13z"/>
      <path
        d="M30 5Q41-4 52 5M34 9Q41 3 48 9M38 13Q41 10 44 13"
        stroke="currentColor"
        strokeWidth="2.5"
        fill="none"
      />
    </svg>

    <time>
      {now.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit'
      })}
    </time>

    <svg viewBox="0 0 54 16" fill="currentColor">
      <rect x="22" y="2" width="27" height="12" rx="3" fill="none" stroke="currentColor" strokeWidth="1.5"/>
      <rect x="24" y="4" width="21" height="8" rx="1"/>
      <path d="M51 5h2v6h-2z"/>
    </svg>
  </div>
})

export const HomeScreen = memo(function HomeScreen() {
  const [active, open] = useState(null)

  return <section aria-label="Personal phone">

    {!active && <PhoneStatus />}

    {!active && apps.map((name,i) => {
      const props = {
        className: 'contact-icon',
        'aria-label': name,
        style: region(
          442 + i%3*116,
          [232,351,467,586][Math.floor(i/3)],
          104,
          107
        ),
      }

      const icon =
        name === 'Clock' ? <ClockIcon /> :
        name === 'ChatGPT' ? <ChatIcon /> :
        <span className="phone-tile" aria-hidden="true" />

      const content = <>
        {icon}
        <span className="phone-label">{name}</span>
      </>

      if (links[name]) {
        const enabled = name === 'Portfolio' ? portfolioEnabled
          : name === 'Resume' ? resumeEnabled
          : name === 'LinkedIn' ? linkedInEnabled
          : name === 'Email' ? emailEnabled
          : true

        return <a
          key={name}
          {...props}
          href={enabled ? links[name] : undefined}
          target={enabled && /^(https?:|\/)/.test(links[name]) ? '_blank' : undefined}
          rel="noopener noreferrer"
          aria-disabled={!enabled || undefined}
          tabIndex={enabled ? undefined : -1}
        >
          {content}
        </a>
      }

      const inactive = name === 'Instagram' || name === 'Phone'

      return <button
        key={name}
        {...props}
        disabled={inactive}
        onClick={inactive ? undefined : () => open(name)}
      >
        {content}
      </button>
    })}

    {active === 'Calendar' ? <PhoneCalendar /> :
      active === 'Clock' ? <Clock /> :
      active === 'ChatGPT' ? <MiniChat /> :
      active === 'Camera' ? <ContactCamera /> :
      active && <div className="contact-app" style={phoneGlass}>
        <strong>{active}</strong>
        {active === 'Calculator'
          ? <Calculator />
          : <p>{active} details haven’t been added yet.</p>
        }
      </div>
    }

    <button
      aria-label="Home"
      className="contact-key"
      style={region(560,714,95,95)}
      onClick={() => open(null)}
    />
  </section>
})