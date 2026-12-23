import { useEffect, useRef, useState } from 'react'
import { phoneGlass } from './contactRegion'

export function ChatIcon() {
  return <span className="chat-tile">
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinejoin="round" aria-hidden="true">
      {[0,60,120,180,240,300].map(angle =>
        <path key={angle} transform={`rotate(${angle} 32 32)`} d="M24 37V17L36 10C46 5 57 15 54 26M24 37L32 42" />)}
    </svg>
  </span>
}

const tips = {
  'How do I play Snake?': 'Tap the heart button, then the snake sticker on mobile. Press Start and use the arrows to eat apples. Each apple adds one point!',
  'How do I take a selfie?': 'Tap the heart button, open Camera and allow access. Tap the white shutter, then Save to keep your photo on your device.',
}

export default function MiniChat() {
  const [ready, setReady] = useState(null)
  const [draft, setDraft] = useState('')
  const [messages, setMessages] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const log = useRef(null)
  const request = useRef(null)
  useEffect(() => {
    const check = new AbortController()
    fetch('/api/chat', { signal: check.signal }).then(r => r.json())
      .then(data => setReady(data.ready === true)).catch(() => {
        if (!check.signal.aborted) setReady(false)
      })
    return () => { check.abort(); request.current?.abort() }
  }, [])
  useEffect(() => { log.current.scrollTop = log.current.scrollHeight }, [messages, busy, error])

  async function send(content) {
    if (!content || busy) return
    const next = [...messages, { role: 'user', content }]
    setError('')
    setDraft('')
    if (!ready) {
      setMessages([...next, { role: 'assistant', content: tips[content] }])
      return
    }
    setBusy(true)
    setMessages(next)
    request.current = new AbortController()
    try {
      const result = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        signal: request.current.signal,
        body: JSON.stringify(next.slice(-7).map(m => ({ ...m, content: m.content.slice(0,1500) }))),
      })
      if (!result.ok) throw new Error()
      const { text } = await result.json()
      if (!text) throw new Error()
      setMessages([...next, { role: 'assistant', content: text }])
    } catch {
      setMessages(messages)
      setDraft(content)
      setError('Couldn’t get a reply. Try again in a moment.')
    } finally { setBusy(false) }
  }

  return <section className="mini-chat" aria-label="Mini ChatGPT" style={phoneGlass}>
    <header><span>Mini ChatGPT</span>
      <button disabled={busy} onClick={() => { setMessages([]); setError(''); setDraft('') }}>New</button>
    </header>
    <div ref={log} role="log">
      {!messages.length && <p>{ready === null ? 'Connecting…' : ready ? 'Hi! What’s on your mind?' : 'AI offline · Try these phone tips.'}</p>}
      {messages.map((m,i) => <p key={i} data-role={m.role}>{m.content}</p>)}
      {busy && <p>Thinking…</p>}
      {error && <p>{error}</p>}
    </div>
    {ready ? <form onSubmit={e => { e.preventDefault(); send(draft.trim()) }}>
      <input aria-label="Message" placeholder="Ask anything…" maxLength={600} value={draft} disabled={busy} onChange={e => setDraft(e.target.value)} />
      <button aria-label="Send" disabled={busy || !draft.trim()}>↑</button>
    </form> : ready === false && <footer>{Object.keys(tips).map(tip => <button key={tip} onClick={() => send(tip)}>{tip}</button>)}</footer>}
  </section>
}
