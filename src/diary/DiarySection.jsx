import { flushSync } from 'react-dom'
import { motion } from 'framer-motion'
import { useSectionMotion } from '../locker/sectionMotion'
import { playPageTurn, playObject } from '../locker/sound.js'
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { Intro, Facts, Writing } from './DiaryPaper'
import { stickers, PaperContext } from './supplies'
import { newId, initialBook, history, revise, changePages, snapshot } from './book'
import { local, configured, readBook, writeBook, lock, unlock } from './storage'
import { drag, paperPoint, imageData } from './gestures'
import Ink from './Ink'
import usePaperFit from './usePaperFit'
import HandwritingControls from './HandwritingControls'
import DeskArtwork, { DeskDetails } from './DeskDetails'
import { useVisitorStickers } from './useVisitorStickers'
import './diary.css'
import './editing.css'

const pen = '#18191d'
const colors = ['pink', 'red', 'yellow', 'green', 'blue', 'purple']
const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

function PencilCase({ editing, draw, ink }) {
  const Tool = editing ? 'button' : 'span'
  return (
    <aside className="pencil-case" aria-label="Coloured pencils">
      <div className="pencil-case-inner" aria-hidden={!editing}>
        {colors.map(name => <Tool key={name} className={'pencil-item pencil-item--' + name}
          aria-label={name + ' pencil'} onClick={editing ? e => draw(getComputedStyle(e.currentTarget).getPropertyValue('--paint').trim()) : undefined} />)}
        {editing && <>
          <button className="ink-pen" aria-label="Black pen" aria-pressed={ink === pen} onClick={() => draw(pen)} />
          <button className="rubber" aria-label="Eraser" aria-pressed={ink === 'erase'} onClick={() => draw('erase')} />
        </>}
      </div>
      <span className="pencil-case-label">little tools ♡</span>
    </aside>
  )
}

function StickerBox({ editing, take, library, upload, visitor }) {
  const [extras, showExtras] = useState(false)
  const images = extras && editing ? ['sleepy', 'headphones', ...library] : Object.keys(stickers).slice(0, 6)
  const returned = visitor?.moved.filter(item => !item.page) || []
  return (
    <aside className="sticker-box" aria-label="Favourite stickers">
      <div className={'sticker-box-inner' + (extras && editing ? ' extra-stickers' : '')} aria-hidden={!editing}>
        {images.map((id, index) => <img key={index} className={'box-sticker box-sticker--' + (stickers[id] ? id : 'custom')}
          decoding="async" fetchPriority="low" src={stickers[id] || id} alt={stickers[id] ? id : 'Custom sticker'} draggable={false}
          role={editing ? 'button' : undefined} tabIndex={editing ? 0 : undefined}
          onKeyDown={editing ? e => { if (e.key === 'Enter') take(null, id) } : undefined}
          onPointerDown={editing ? e => take(e, id) : undefined}
          {...visitor?.bind('box:' + id)} />)}
        {returned.map((item, index) => <img key={item.key} className="box-sticker returned-sticker"
          {...visitor.bind(item.key, item)} src={item.src} alt={item.alt} draggable={false}
          style={{ top: (7 + index * 19 % 78) + '%', left: index % 2 ? '4%' : '38%', rotate: item.angle + 'deg' }} />)}
      </div>
      <span className="sticker-box-label">{editing ? <>
        <button onClick={() => showExtras(!extras)}>{extras ? 'back' : 'more'}</button>{' '}
        <button onClick={upload}>+ sticker</button>
      </> : 'tiny treasures ♡'}</span>
    </aside>
  )
}

function Clasp({ editing, close, opened, setOpened, login, error, busy }) {
  return <div className="clasp-mount">
    <div className="diary-clasp">
      <button type="button" className="clasp-strap" aria-label={editing ? 'Lock diary' : 'A little secret...'}
        onClick={() => editing ? close() : setOpened(!opened)}>
        <span className="clasp-face" aria-hidden="true">
          <svg className="clasp-thread" viewBox="0 0 130 80" preserveAspectRatio="none">
            <path d="M132 7Q97 8 43 6C-4 6 -6 73 42 73Q84 71 131 74"/>
            <path d="M132 10Q94 11 43 9C1 8 -1 70 42 70Q84 68 131 71"/>
          </svg>
          <span className="clasp-button" />
        </span>
        <span className="clasp-face clasp-reverse" aria-hidden="true">
          <svg className="clasp-buttonhole" viewBox="0 0 36 100" preserveAspectRatio="none">
            <path fill="#142332" stroke="#a88d67" strokeWidth="9"
              d="M9 92Q7 54 9 13C9 1 27 1 27 13Q26 57 27 92Z" />
            <path fill="#070f18" d="M16 89Q13 46 16 16Q18 10 20 16Q23 52 19 89Z" />
            <g fill="none" strokeLinecap="round">
              <path stroke="#f4dfb7" strokeWidth="2.6" d="M5 14Q17-7 31 14M13 14Q18 7 23 14" />
              {Array.from({ length: 26 }, (_, i) => (
                <path key={i} transform={`translate(0 ${14 + i * 3})`}
                  stroke={i % 3 ? '#f9eac8' : '#e2ca9f'} strokeWidth="2.2"
                  d={i % 2 ? 'M4 0Q8-1 13 1M23 1Q27-1 31 0' : 'M5 1Q9-1 13 0M23 0Q26-1 32 1'} />
              ))}
              <path stroke="#fff0ce" strokeWidth="2.4" d="M5 12l8 1M9 6l6 5M17 3l1 7M26 5l-5 6M31 11l-8 2M4 92l28-1M5 95l26-1" />
            </g>
          </svg>
        </span>
      </button>
      {!editing && !opened && <span className="secret-hint">A little secret...</span>}
      {opened && !editing && <form className="secret-note" onSubmit={login}>
        {configured && <input name="email" type="email" placeholder="Email" aria-label="Email" autoComplete="username" required />}
        {(configured || local) ? <>
          <input name="password" type="password" aria-label="Diary password" placeholder="A little secret..."
            autoComplete="current-password" autoFocus required />
          <button disabled={busy}>unlock ♡</button>
        </> : 'Editing is unavailable'}
        <span role="alert">{error}</span>
      </form>}
    </div>
  </div>
}

function fold(direction, angle) {
  return {
    transformOrigin: direction > 0 ? 'left center' : 'right center',
    transform: `perspective(1500px) rotateY(${-direction * angle}deg) skewY(${direction * angle / 36}deg)`,
    filter: `brightness(${1 - angle / 310})`,
  }
}

function Turn({ direction, go, reduced }) {
  return <button className={'turn-corner ' + (direction > 0 ? 'next' : 'previous')}
    aria-label={direction > 0 ? 'Turn forward' : 'Turn backward'}
    onClick={e => { if (!e.detail) go(direction) }}
    onPointerDown={e => {
      const page = e.currentTarget.parentElement
      const width = page.clientWidth
      let angle = 0
      drag(e, ({ dx }) => {
        if (reduced) return
        angle = clamp(-direction * dx / width * 85, 0, 76)
        Object.assign(page.style, fold(direction, angle))
      }, ({ dx, dy }, cancelled) => {
        Object.assign(page.style, { transform: '', transformOrigin: '', filter: '' })
        if (!cancelled && (Math.hypot(dx, dy) < 12 || dx * direction < -10)) go(direction, angle)
        else if (angle) page.animate([fold(direction, angle), fold(direction, 0)], { duration: 180 })
      })
    }} />
}

// Keep the outgoing paper, including hand-drawn ink, visible while React swaps spreads.
function paperCopy(page, bounds) {
  const copy = page.cloneNode(true)
  copy.inert = true
  copy.removeAttribute('data-index')
  copy.removeAttribute('data-page-id')
  const rect = page.getBoundingClientRect()
  Object.assign(copy.style, {
    position: 'absolute', left: rect.left - bounds.left + 'px', top: rect.top - bounds.top + 'px',
    width: rect.width + 'px', height: rect.height + 'px', pointerEvents: 'none', zIndex: 4,
  })
  const originals = page.querySelectorAll('canvas')
  copy.querySelectorAll('canvas').forEach((node, i) => {
    if (node.width && node.height) node.getContext('2d').drawImage(originals[i], 0, 0)
  })
  return copy
}

function Sheet({ page, index, editing, selection, choose, patch, place, tool, visitor, children }) {
  const root = useRef(null)
  const { items, strokes, template } = page

  function update(id, changes) { patch(index, id, changes) }
  function layer(id, type = 'decoration') {
    const item = items[id] || {}
    const style = {
      display: item.deleted ? 'none' : undefined,
      translate: (item.x || item.y) ? (item.x || 0) + 'cqi ' + (item.y || 0) + 'cqi' : undefined,
      rotate: item.angle ? item.angle + 'deg' : undefined, scale: item.scale,
      color: item.color, fontSize: item.size ? item.size + 'cqi' : undefined,
      width: item.width ? item.width + 'cqi' : undefined,
    }
    if (id.startsWith('fact') && (item.x || item.y || item.scale || item.angle)) style.display = item.deleted ? 'none' : 'inline-block'
    const props = { style, 'data-piece': id }
    if (visitor && type === 'sticker') return { ...props, ...visitor.bind(page.id + ':' + id) }
    if (!editing || tool) return props
    return {
      ...props, 'data-picked': selection?.index === index && selection.id === id || undefined,
      onPointerDown(e) {
        e.stopPropagation()
        choose({ index, id, type })
        if (type === 'text' || id === 'paper-stack' || id === 'right-pocket') return
        movePiece(e, e.currentTarget, item, changes => update(id, changes), type)
      },
    }
  }

  return <article ref={root} data-index={index} data-page-id={page.id} aria-label={'Diary page ' + (index + 1)}
    className={'diary-page diary-page--' + (index % 2 ? 'right' : 'left') + (template ? ' template-' + template : '')}
    onClick={e => {
      if (!editing || tool?.ink || e.target.closest('button, form')) return
      if (tool) place(index, paperPoint(root.current, e.clientX, e.clientY), tool)
      else if (!e.target.closest('[data-piece]')) choose({ index })
    }}>
    <PaperContext.Provider value={{ items, layer, editing: editing && !tool, update }}>
      {template === 'intro' && <Intro />}
      {template === 'facts' && <Facts />}
      {Object.entries(items).map(([id, item]) => {
        if (!item.kind || item.deleted) return null
        if (item.kind === 'text' || item.kind === 'paper') return <Writing key={id} as="div" name={id}
          className={'placed written ' + item.kind}>Write here…</Writing>
        return <figure key={id} {...layer(id, item.kind)} className={'placed ' + item.kind + ' ' + (item.frame || '')}>
          <img decoding="async" src={stickers[item.src] || item.src} alt={item.kind} draggable={false} />
        </figure>
      })}
    </PaperContext.Provider>
    {visitor?.moved.filter(item => item.page === page.id).map(item =>
      <img key={item.key} className="diary-sticker visitor-placement" {...visitor.bind(item.key, item)}
        src={item.src} alt={item.alt} draggable={false}
        style={{ left: item.x + '%', top: item.y + '%', width: item.width + '%', rotate: item.angle + 'deg' }} />
    )}
    {(strokes.length > 0 || (editing && tool?.ink)) && <Ink strokes={strokes} ink={editing && tool?.ink} commit={stroke => patch(index, null, { strokes: [...strokes, stroke] })} />}
    {children}
  </article>
}

function movePiece(event, node, item, commit, type) {
  if (!node) return
  const page = node.closest('article')
  const rect = node.getBoundingClientRect()
  const bounds = page.getBoundingClientRect()
  const unit = page.clientWidth / 100
  const start = node.style.translate
  const delta = ({ dx, dy }) => ({
    x: (item.x || 0) + clamp(dx, bounds.left - rect.right + 24, bounds.right - rect.left - 24) / unit,
    y: (item.y || 0) + clamp(dy, bounds.top - rect.bottom + 24, bounds.bottom - rect.top - 24) / unit,
  })
  drag(event, point => {
    const { x, y } = delta(point)
    node.style.translate = x + 'cqi ' + y + 'cqi'
  }, (point, cancelled) => {
    node.style.translate = start
    if (cancelled) return
    if (type === 'sticker' && document.elementFromPoint(point.x, point.y)?.closest('.sticker-box')) commit({ deleted: true })
    else if (Math.hypot(point.dx, point.dy) > 2) commit(delta(point))
  })
}

function JournalIcon({ name }) {
  const paths = {
    undo: 'M8 4 2 10l6 5M3 10Q23 6 20 17q-1 4-9 3',
    redo: 'M16 4l6 6-6 5m5-5Q1 6 4 17q1 4 9 3',
    add: 'M4 3l11-1 5 5-1 14-15 1ZM15 2v6l5-1m-9 3v8m-4-4 8-1',
    publish: 'M2 10 22 2l-7 19-5-7ZM10 14 22 2M10 14l-2 6 4-3',
  }
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>
}

let lastPublished = initialBook

export default function DiarySection({ onBack, reduced }) {
  const entrance = useSectionMotion(reduced)
  const canvas = useRef(null)
  const back = useRef(null)
  const [mobileLayout] = useState(() => window.matchMedia('(max-aspect-ratio: 1/1), (max-width: 760px)'))
  const [rightVisible, setRightVisible] = useState(false)
  const alignedRight = useRef(false)
  const file = useRef(null)
  const uploadTarget = useRef(null)
  const [published, setPublished] = useState(lastPublished)
  const [state, setState] = useState(null)
  const current = useRef(null)
  const [opened, setOpened] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [spread, setSpread] = useState(0)
  const [selection, setSelection] = useState(null)
  const [tool, setTool] = useState(null)
  const [menu, setMenu] = useState(false)
  const [actionsOpen, setActionsOpen] = useState(false)
  const actionsToggle = useRef(null)
  const [ghost, setGhost] = useState(null)
  const editing = Boolean(state)
  const visitor = useVisitorStickers(canvas, editing)
  const book = state?.book || published
  const last = Math.floor((book.pages.length - 1) / 2) * 2
  const start = Math.min(spread, last)
  usePaperFit(canvas, book.pages[start], book.pages[start + 1], editing)
  const timer = useRef()
  const live = useRef(false)
  const turn = useRef(null)
  const saving = useRef(0)
  const lastEdit = useRef(null)
  const hold = useRef(null)
  const holdPoint = useRef(null)
  function stopHold() {
    clearTimeout(hold.current)
    holdPoint.current = null
  }
  useEffect(() => stopHold, [])

  useEffect(() => {
    live.current = true
    let cancelled = false
    const focusFrame = requestAnimationFrame(() => {
      if (document.activeElement === document.body) back.current?.focus({ preventScroll: true })
    })
    document.title = 'Personal Journal | IRI-WORLD'
    const controller = new AbortController()
    let refreshing = false
    function refresh() {
      if (cancelled || document.hidden || current.current || refreshing) return
      refreshing = true
      const before = lastPublished
      readBook('published', 'diary_books', controller.signal).then(value => {
        if (cancelled || current.current || before !== lastPublished) return
        if (Array.isArray(value?.pages) && value.pages.length) setPublished(lastPublished = value)
        setStatus('')
      }).catch(() => {
        if (!cancelled && !current.current) setStatus('Could not load the published diary')
      }).finally(() => { refreshing = false })
    }
    queueMicrotask(refresh)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    function flush() {
      if (timer.current && current.current) {
        clearTimeout(timer.current)
        timer.current = null
        save(current.current.book)
      }
    }
    window.addEventListener('pagehide', flush)
    return () => {
      cancelled = true
      cancelAnimationFrame(focusFrame)
      controller.abort()
      live.current = false
      turn.current?.cancel()
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('pagehide', flush)
      flush()
      if (current.current) lock()
      document.title = 'IRI-WORLD'
    }
  }, [])

  function choose(item) {
    if (item?.id) setMenu(false)
    if (item) setRightVisible(Boolean(item.index % 2))
    setSelection(item)
  }
  function resetTools() {
    setTool(null)
    choose(null)
    setMenu(false)
    setOpened(false)
  }
  async function save(value) {
    const n = ++saving.current
    try {
      await writeBook('draft', value)
      if (n === saving.current) setStatus('Draft saved')
      return true
    } catch {
      if (n === saving.current) setStatus('Draft not saved — retry')
      return false
    }
  }
  function change(action, group) {
    if (!current.current) return
    // Group typing bursts and slider input without merging separate page actions.
    const now = performance.now()
    const merge = group && lastEdit.current?.group === group && now - lastEdit.current.time < 900
    lastEdit.current = group ? { group, time: now } : null
    const next = merge ? { ...current.current, book: action } : revise(current.current, action)
    current.current = next
    setState(next)
    saving.current++
    setStatus('Saving…')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      timer.current = null
      save(next.book)
    }, 450)
    if (typeof action === 'string') {
      resetTools()
      const index = Math.min(selectedIndex, next.book.pages.length - 1)
      setSpread(Math.floor(index / 2) * 2)
      setRightVisible(Boolean(index % 2))
    }
  }
  function patch(index, id, changes) {
    const value = current.current?.book
    if (!value) return
    const pages = [...value.pages]
    const page = pages[index]
    if (!page) return
    pages[index] = id ? { ...page, items: { ...page.items, [id]: { ...page.items[id], ...changes } } }
      : { ...page, ...changes }
    const field = Object.keys(changes)[0]
    const group = id && ['text', 'size', 'width', 'color'].includes(field) ? [page.id, id, field].join('/') : null
    change({ ...value, pages }, group)
  }
  async function login(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      if (!await unlock(form.get('email'), form.get('password'))) {
        setError('Not your diary, silly ♡')
        return
      }
      const draft = await readBook('draft') || await readBook('published') || published
      if (!live.current) return await lock()
      lastEdit.current = null
      visitor.reset()
      playObject('lock')
      current.current = history(draft)
      setState(current.current)
      setStatus(local ? 'Local' : 'Private')
      resetTools()
    } catch {
      setError('Could not open the private draft')
      await lock()
    } finally { setBusy(false) }
  }
  async function finish(publish = false, leave = false) {
    if (busy) return
    if (!current.current) return leave && onBack()
    document.activeElement?.blur()
    setBusy(true)
    clearTimeout(timer.current)
    timer.current = null
    lastEdit.current = null
    const draft = current.current.book
    try {
      if (!await save(draft)) {
        if (publish || !window.confirm('The draft could not be saved. Lock and discard unsaved changes?')) return
      }
      if (publish) {
        const copy = snapshot(draft)
        await writeBook('published', copy)
        setPublished(lastPublished = copy)
        setStatus(local ? 'Published on this browser' : 'Published ♡')
      } else {
        playObject('lock')
        current.current = null
        setActionsOpen(false)
        setState(null)
        resetTools()
        setStatus('')
        setSpread(0)
        setRightVisible(false)
        await lock()
        if (leave) onBack()
      }
    } catch { setStatus(publish ? 'Publish failed' : 'Could not sign out') }
    finally { setBusy(false) }
  }

  function show(index) {
    resetTools()
    setSpread(Math.floor(index / 2) * 2)
    setRightVisible(Boolean(index % 2))
  }

  // Scrolling exposes the other half of the same spread. Only the owner
  // controls below can change which spread is open.
  useLayoutEffect(() => {
    const world = canvas.current.parentElement
    function align() {
      if (!mobileLayout.matches) return
      const left = rightVisible ? world.scrollWidth - world.clientWidth : 0
      if (Math.abs(world.scrollLeft - left) > 1) {
        world.scrollTo({ left, behavior: reduced ? 'instant' : 'smooth' })
      }
    }
    // A new scroll container already starts on the left. Reading scrollLeft
    // here would otherwise synchronously lay out the entire desk on entry.
    if (rightVisible !== alignedRight.current) align()
    alignedRight.current = rightVisible
    mobileLayout.addEventListener('change', align)
    return () => mobileLayout.removeEventListener('change', align)
  }, [mobileLayout, rightVisible, reduced])

  const settled = useEffectEvent(() => {
    const world = canvas.current.parentElement
    if (!mobileLayout.matches || busy || canvas.current.hasAttribute('data-turning')) return
    const right = world.scrollLeft > (world.scrollWidth - world.clientWidth) / 2
    if (right === rightVisible) return
    if (editing && !tool) slideToSide(right)
    else setRightVisible(right)
  })
  useEffect(() => {
    const world = canvas.current.parentElement
    let timer
    function delayed() {
      clearTimeout(timer)
      timer = setTimeout(settled, 140)
    }
    const nativeEnd = 'onscrollend' in world
    const event = nativeEnd ? 'scrollend' : 'scroll'
    const handler = nativeEnd ? settled : delayed
    world.addEventListener(event, handler, { passive: true })
    return () => {
      clearTimeout(timer)
      world.removeEventListener(event, handler)
    }
  }, [])

  function slideToSide(right) {
    if (!editing || !mobileLayout.matches || busy || canvas.current.hasAttribute('data-turning')) return
    const index = right ? start + 1 : start
    if (index === selectedIndex) return
    if (!book.pages[index]) {
      // An owner can still complete a spread with an empty right half.
      change(changePages(current.current.book, index, 'add'))
    }
    show(index)
  }

  function go(direction, angle = 0) {
    const root = canvas.current
    if (!editing || busy || root.hasAttribute('data-turning')) return
    const mobile = mobileLayout.matches
    if (mobile && (direction > 0) !== (selectedIndex !== start)) return
    const next = start + (direction > 0 ? 2 : -1)
    if (next < 0) return
    playPageTurn()

    function advance() {
      if (next >= pageCount) {
        // One undo step per turn, even when a full blank spread is needed.
        let updated = current.current.book
        const count = next + (mobile ? 1 : 2)
        while (updated.pages.length < count) updated = changePages(updated, next, 'add')
        change(updated)
      }
      show(next)
    }

    // Both faces must travel with the spine as the viewport follows the turn.
    const host = root.querySelector('.diary-pages')
    const pages = root.querySelectorAll('.diary-page')
    const side = Number(direction > 0)
    const bounds = !reduced && host.getBoundingClientRect()
    const outgoing = !reduced && paperCopy(pages[side], bounds)
    const resting = !reduced && paperCopy(pages[1 - side], bounds)
    root.setAttribute('data-turning', '')
    flushSync(advance)
    if (reduced) {
      root.removeAttribute('data-turning')
      return
    }
    host.append(outgoing)
    const duration = 270 * (1 - angle / 100)
    outgoing.animate([fold(direction, angle), fold(direction, 90)],
      { duration, easing: 'ease-in', fill: 'forwards' })
    resting.style.zIndex = 1
    host.append(resting)
    const incoming = root.querySelector(direction > 0 ? '.diary-page--left' : '.diary-page--right')
    const end = incoming.animate([{ ...fold(-direction, 90), zIndex: 3 }, { ...fold(-direction, 0), zIndex: 3 }],
      { delay: duration, duration: 340, easing: 'cubic-bezier(.18,.65,.35,1)', fill: 'backwards' })
    turn.current = end
    function cleanup() {
      turn.current = null
      outgoing.remove()
      resting.remove()
      root.removeAttribute('data-turning')
    }
    end.finished.then(cleanup, cleanup)
  }

  function manage(action, index) {
    if (action === 'delete' && !window.confirm('Remove this diary page?')) return
    const updated = changePages(current.current.book, index, action)
    change(updated)
    const destination = action === 'add' ? updated.pages.length - 1
      : index + ({ earlier: -1, later: 1, duplicate: 1 }[action] || 0)
    show(clamp(destination, 0, updated.pages.length - 1))
  }
  function place(index, point, supply) {
    if (!current.current || !current.current.book.pages[index]) return
    if (supply.kind === 'sticker') playObject('sticker')
    const id = newId()
    const kind = supply.kind
    const width = { sticker: 23, photo: 36, paper: 44, text: 42 }[kind]
    const root = canvas.current.querySelector('[data-index="' + index + '"]')
    const x = clamp(point.x - width / 2, 1, 99 - width)
    const y = clamp(point.y * root.clientHeight / root.clientWidth - 8, 1, 117)
    patch(index, id, { ...supply, x, y, width })
    setTool(null)
    choose({ index, id, type: kind === 'paper' ? 'text' : kind })
    if (kind === 'text' || kind === 'paper') requestAnimationFrame(() => {
      const target = root.querySelector('[data-piece="' + id + '"]')
      target?.focus()
      if (target) window.getSelection().selectAllChildren(target)
    })
  }
  function selectSupply(value) {
    resetTools()
    canvas.current.parentElement.scrollTop = 0
    setTool(value)
  }
  function take(e, src) {
    const supply = { kind: 'sticker', src }
    if (!e) return selectSupply(supply)
    drag(e, p => setGhost({ ...p, src }), (p, cancelled) => {
      setGhost(null)
      if (cancelled) return
      const page = document.elementFromPoint(p.x, p.y)?.closest('[data-index]')
      if (page) place(Number(page.dataset.index), paperPoint(page, p.x, p.y), supply)
      else selectSupply(supply)
    })
  }
  function upload(target) {
    uploadTarget.current = target
    file.current.click()
  }
  async function receive(e) {
    const image = e.target.files[0]
    e.target.value = ''
    if (!image) return
    const target = uploadTarget.current
    const session = current.current
    setBusy(true)
    try {
      const src = await imageData(image)
      if (!session || current.current !== session) return
      if (target.id) patch(target.index, target.id, { src })
      else if (target.kind === 'sticker') {
        change({ ...session.book, stickers: [...(session.book.stickers || []), src] })
        selectSupply({ kind: 'sticker', src })
      } else selectSupply({ ...target, src })
    } catch { setStatus('Choose a PNG, JPEG or WebP image') }
    finally { setBusy(false) }
  }

  const active = selection?.id && book.pages[selection.index]?.items[selection.id] || {}
  const edit = changes => patch(selection.index, selection.id, changes)
  const selectedNode = () => canvas.current.querySelector('[data-index="' + selection.index + '"] [data-piece="' + selection.id + '"]')
  const selectedIndex = rightVisible && book.pages[start + 1] ? start + 1 : start
  const pageCount = book.pages.length
  return (
    <motion.section className={'diary-scene' + (editing ? ' editing' : '')} aria-label="Iri's open diary"
      {...entrance}
      onPointerDownCapture={e => {
        if (actionsOpen && !e.target.closest('.journal-toggle, .journal-actions')) setActionsOpen(false)
      }}
      onKeyDown={e => {
        if (e.key === 'Escape' && (editing || opened)) {
          e.stopPropagation()
          if (actionsOpen && mobileLayout.matches) {
            setActionsOpen(false)
            actionsToggle.current?.focus()
            return
          }
          if (menu) {
            setMenu(false)
            return
          }
          e.target.blur()
          resetTools()
        }
      }}>
      <DeskArtwork canvas={canvas} editing={editing} reduced={reduced} />
      <button ref={back} className="diary-back" type="button" disabled={busy} onClick={() => finish(false, true)} aria-label="Return to the locker">
        <span aria-hidden="true">↶</span> locker
      </button>
      <div className="diary-world" inert={editing && busy} onClick={visitor?.placeSelected}>
        <div ref={canvas} className="diary-canvas" data-peek={selectedIndex !== start}>
          <DeskDetails />
          <PencilCase editing={editing} ink={tool?.ink} draw={ink => selectSupply({ ink })} />
          <div className="diary-book" role="group" aria-label="Open light-blue denim diary">
            <div className="diary-pages"
              onContextMenu={editing ? e => {
                const page = e.target.closest('[data-index]')
                if (!editing || tool || !page || e.target.closest('button,input,[contenteditable=plaintext-only]')) return
                e.preventDefault()
                stopHold()
                choose({ index: Number(page.dataset.index) })
                setMenu(true)
              } : undefined}
              onPointerDown={editing ? e => {
                stopHold()
                const page = e.target.closest('[data-index]')
                if (!editing || tool || !page || e.pointerType === 'mouse' || e.target.closest('button,input,[data-piece]')) return
                holdPoint.current = { x: e.clientX, y: e.clientY }
                hold.current = setTimeout(() => {
                  choose({ index: Number(page.dataset.index) })
                  setMenu(true)
                }, 550)
              } : undefined}
              onPointerMove={editing ? e => {
                const p = holdPoint.current
                if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 9) stopHold()
              } : undefined} onPointerUp={editing ? stopHold : undefined} onPointerCancel={editing ? stopHold : undefined}>
              {[start, start + 1].map(index => {
                const page = book.pages[index]
                const corners = editing && !tool && <>
                  {index === start && start > 0 && <Turn direction={-1} go={go} reduced={reduced} />}
                  {index !== start && <Turn direction={1} go={go} reduced={reduced} />}
                </>
                if (!page) return <div key="end" className="diary-page diary-page--right">{corners}</div>
                return <Sheet key={page.id + editing} {...{ page, index, editing, selection, choose, patch, place, tool, visitor }}>
                  {corners}
                </Sheet>
              })}
            </div>
            {editing && !tool && (
              <button type="button" className="diary-slide-arrow"
                aria-label={selectedIndex === start ? 'Show right page' : 'Show left page'}
                onClick={() => slideToSide(selectedIndex === start)}>
                <svg viewBox="0 0 36 14" aria-hidden="true" fill="none" stroke="currentColor"
                  strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 8q14-2 31-1M24 2l10 5-9 5" />
                </svg>
              </button>
            )}
            <Clasp {...{ editing, opened, setOpened, login, error, busy }} close={() => finish()} />
          </div>
          <StickerBox visitor={visitor} editing={editing} take={take} library={book.stickers || []} upload={() => upload({ kind: 'sticker' })} />
        </div>
      </div>
      {visitor && <img ref={visitor.preview} hidden className="flying-sticker" alt="" />}
      {ghost && <img className="flying-sticker" style={{ left: ghost.x, top: ghost.y }} src={stickers[ghost.src] || ghost.src} alt="" />}

      {editing && <>
        <input hidden ref={file} type="file" accept="image/png,image/jpeg,image/webp" onChange={receive} />
        <button type="button" ref={actionsToggle} className="journal-toggle"
          aria-label="Diary editing tools" aria-expanded={actionsOpen} aria-controls="journal-actions"
          onClick={() => setActionsOpen(open => !open)}>
          <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24"
            stroke="currentColor" strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {actionsOpen ? <path d="M5 5l14 14M19 5 5 19" /> : <>
              <path fill="#dca860" d="M3 21l1-6L16 3q2-2 4 0t1 4L9 20Z" />
              <path fill="#fff2cf" d="M3 21l1-6 5 5Z" />
              <path d="M14 5l5 5M7 17l9-9M3 21l2-2" />
            </>}
          </svg>
        </button>
        <div id="journal-actions" className="journal-actions" role="group" aria-label="Diary editing" inert={busy}>
          <button disabled={!state.past.length} onClick={() => change('undo')}><JournalIcon name="undo" />Undo</button>
          <button disabled={!state.future.length} onClick={() => change('redo')}><JournalIcon name="redo" />Redo</button>
          <button onClick={() => manage('add', start)}><JournalIcon name="add" />Add page</button>
          <button onClick={() => finish(true)}><JournalIcon name="publish" />Publish</button>
          <span className="journal-save" role="status">{status}
            {status.includes('retry') && <button aria-label="Retry save" onClick={() => save(current.current.book)}>&#8635;</button>}
          </span>
        </div>
        <div className="journal-note" role="group" aria-label="Page tools" inert={busy}>
          {menu ? <>
            <button onClick={() => manage('duplicate', selectedIndex)}>Duplicate</button>
            <button disabled={!selectedIndex} onClick={() => manage('earlier', selectedIndex)}>Move earlier</button>
            <button disabled={selectedIndex === pageCount - 1} onClick={() => manage('later', selectedIndex)}>Move later</button>
            <button disabled={pageCount < 2} onClick={() => manage('delete', selectedIndex)}>Delete page</button>
          </> : tool ? <>
            {tool.ink ? <span style={{ color: tool.ink === 'erase' ? undefined : tool.ink }}>{tool.ink === 'erase' ? 'Erase' : 'Draw'} on the page</span>
              : <span>Tap a page to place {tool.kind}</span>}
          </> : selection?.id ? <>
            <button className="move-handle" onPointerDown={e => movePiece(e, selectedNode(), active, edit, selection.type)}>✥ move</button>
            <button aria-label="Smaller" onClick={() => edit({ scale: Math.max(.2, (active.scale || 1) - .1) })}>−</button>
            <button aria-label="Larger" onClick={() => edit({ scale: Math.min(4, (active.scale || 1) + .1) })}>＋</button>
            <button aria-label="Rotate left" onClick={() => edit({ angle: (active.angle || 0) - 8 })}>↶</button>
            <button aria-label="Rotate right" onClick={() => edit({ angle: (active.angle || 0) + 8 })}>↷</button>
            {selection.type === 'text' && <>
              <HandwritingControls active={active} edit={edit} pen={pen} />
              {active.kind && <input type="range" aria-label="Text width" min="12" max="95" value={active.width} onChange={e => edit({ width: +e.target.value })} />}
            </>}
            {selection.type === 'photo' && <>
              <button onClick={() => upload(selection)}>Replace</button>
              <button onClick={() => edit({ frame: active.frame === 'polaroid' ? 'stamp' : 'polaroid' })}>Frame</button>
            </>}
            <button onClick={() => { edit({ deleted: true }); resetTools() }}>{selection.type === 'sticker' ? 'Return' : 'Remove'}</button>
          </> : <>
            <button onClick={() => selectSupply({ kind: 'text' })}>Writing</button>
            <button onClick={() => selectSupply({ kind: 'paper' })}>Scrap</button>
            <button onClick={() => upload({ kind: 'photo', frame: 'polaroid' })}>Photo</button>

          </>}
          <button onClick={() => (menu || tool || selection?.id) ? resetTools() : finish()}>Done</button>
        </div>
      </>}
      {!editing && status && <div className="journal-status" role="alert">{status}</div>}
    </motion.section>
  )
}

