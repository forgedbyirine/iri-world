import LockerLabel from '../locker/LockerLabel'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { lazy, Suspense, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import Corridor from '../locker/Corridor.jsx'
import Guardian from '../locker/Guardian.jsx'
import LockerObject from '../locker/LockerObject.jsx'
import Destination from '../locker/Destination.jsx'
import SoundButton from '../locker/SoundButton.jsx'
import { rooms } from '../locker/rooms.js'
import ShelfDetails from '../locker/ShelfDetails'
import { effectsMuted, muteEffects, playButton, playLatch } from '../locker/sound.js'
import DoorArtwork from '../locker/DoorArtwork.jsx'
import InnerDoor from '../locker/InnerDoor.jsx'
import DecorationVisual from '../locker/DecorationVisual.jsx'
import DecorationEditor from '../locker/DecorationEditor.jsx'
import useDecorations from '../locker/useDecorations.js'
import { decorationAsset } from '../locker/decorations.js'
import door from '../locker/steel.jpg'
import inside from '../locker/inside.jpg'
// Keep the shared fonts and original stylesheet cascade available on first paint.
import '../locker/phoneApps.css'
import '../locker/deskBelongings.css'
import '../locker/contactDesk.css'
import '../locker/contact.css'
import '../diary/desk.css'
import '../diary/diary.css'
import '../diary/editing.css'
import '../gallery/gallery.css'
import '../gallery/room.css'
import '../works/works.css'
import '../works/finish.css'
import '../music/shelf.css'
import '../music/music.css'
import '../locker/locker.css'

const loaders = {
  contact: () => import('../locker/ContactSection.jsx'),
  journal: () => import('../diary/DiarySection.jsx'),
  'photo-diary': () => import('../gallery/Gallery.jsx'),
  'creative-works': () => import('../works/CreativeWorks.jsx'),
  music: () => import('../music/MusicSection.jsx'),
}
const ContactSection = lazy(loaders.contact)
const DiarySection = lazy(loaders.journal)
const Gallery = lazy(loaders['photo-diary'])
const CreativeWorks = lazy(loaders['creative-works'])
const MusicSection = lazy(loaders.music)

function warmRoom(event) {
  const slug = event.target.closest('[data-room]')?.dataset.room
  loaders[slug]?.().catch(() => {}) // Navigation can retry a failed speculative load.
}

// Keep the player mounted after its first visit so playback survives navigation.
function MusicPlayer(props) {
  const [visited, setVisited] = useState(props.active)
  if (props.active && !visited) setVisited(true)
  return visited ? <MusicSection {...props} /> : null
}
const narrowScreen = window.matchMedia('(max-aspect-ratio: 1/1) and (max-width: 1024px)')
const clamp = (value, min, max) => Math.max(min, Math.min(max, value))
const doorAspect = 809 / 1942
const handleBounds = { left: 0.025, top: 0.465, right: 0.225, bottom: 0.675 }

function itemBounds(item, x = item.x, y = item.y) {
  const asset = decorationAsset(item)
  const width = asset.width * item.scale
  const aspect = item.location === 'inner' ? 558 / 1320 : doorAspect
  const height = width * aspect / asset.ratio
  const angle = item.rotation * Math.PI / 180
  const halfWidth = (width * Math.abs(Math.cos(angle)) + height * Math.abs(Math.sin(angle)) / aspect) / 2
  const halfHeight = (width * Math.abs(Math.sin(angle)) * aspect + height * Math.abs(Math.cos(angle))) / 2
  return {
    left: x - halfWidth,
    right: x + halfWidth,
    top: y - halfHeight,
    bottom: y + halfHeight,
    halfWidth,
    halfHeight,
  }
}

function findSafeDoorPoint(item, x, y) {
  const bounds = itemBounds(item)
  const pointX = clamp(x, bounds.halfWidth + 0.005, 0.995 - bounds.halfWidth)
  const pointY = clamp(y, bounds.halfHeight + 0.005, 0.995 - bounds.halfHeight)
  const placedBounds = itemBounds(item, pointX, pointY)
  if (item.location === 'inner') {
    const {left, right, top, bottom, halfWidth} = placedBounds
    if (halfWidth > .495 || (item.id !== 'inner-bear' && bottom > .85 && left < .8 && right > .37)
      || (bottom > .44 && top < .51 && right > .63)
      || (bottom > .48 && top < .58 && right > .77)
      || (bottom > .63 && top < .76 && right > .79)) return null
    return { x: pointX, y: pointY }
  }
  const overlapsHandle = placedBounds.left < handleBounds.right && placedBounds.right > handleBounds.left
    && placedBounds.top < handleBounds.bottom && placedBounds.bottom > handleBounds.top
  // The original torn arrow overlaps the handle, which stays above the artwork.
  return bounds.halfWidth > .495 || (overlapsHandle && item.assetId !== 'open-me') ? null : { x: pointX, y: pointY }
}

function measureLockerGeometry(desk, open, peek) {
  const sourceLocker = desk.querySelector('.locker')
  const sourceHinge = desk.querySelector('.hinge')
  const sourceDoor = desk.querySelector('.inside-door')
  const probe = desk.cloneNode(false)
  probe.dataset.open = String(open)
  probe.dataset.peek = String(peek)
  probe.style.transition = 'none'
  probe.style.visibility = 'hidden'
  probe.style.pointerEvents = 'none'

  const lockerProbe = sourceLocker.cloneNode(false)
  const hingeProbe = sourceHinge.cloneNode(false)
  const doorProbe = sourceDoor.cloneNode(false)
  lockerProbe.style.transition = 'none'
  hingeProbe.style.transition = 'none'
  doorProbe.removeAttribute('inert')
  hingeProbe.append(doorProbe)
  lockerProbe.append(hingeProbe)
  probe.append(lockerProbe)
  desk.parentElement.append(probe)

  try {
    const lockerBounds = lockerProbe.getBoundingClientRect()
    const doorBounds = doorProbe.getBoundingClientRect()
    return {
      lockerLeft: lockerBounds.left,
      lockerTop: lockerBounds.top,
      doorRight: doorBounds.right,
    }
  } finally {
    probe.remove()
  }
}

export default function HomePage() {
  const { slug } = useParams()
  const current = rooms.find(room => room.slug === slug)
  const Section = slug === 'journal' ? DiarySection : slug === 'contact' ? ContactSection :
    slug === 'music' ? MusicSection : slug === 'photo-diary' ? Gallery :
    slug === 'creative-works' ? CreativeWorks : null
  const navigate = useNavigate()
  const location = useLocation()
  const reduced = useReducedMotion()
  const [open, setOpen] = useState(Boolean(current))
  const [peek, setPeek] = useState(false)
  const [narrow, setNarrow] = useState(() => narrowScreen.matches)
  const [boxLayer, setBoxLayer] = useState(null)
  const [selectedDecoration, setSelectedDecoration] = useState(null)
  const [dragging, setDragging] = useState(null)
  const lockerDecorations = useDecorations()
  const updateFrame = useEffectEvent(({ matches }) => {
    setNarrow(matches)
    setPeek(matches && open && lockerDecorations.owner)
  })
  useEffect(() => {
    narrowScreen.addEventListener('change', updateFrame)
    return () => narrowScreen.removeEventListener('change', updateFrame)
  }, [])
  const [muted, setMuted] = useState(effectsMuted)
  const locker = useRef(null)
  const lockerSwipe = useRef(null)
  const doorRef = useRef(null)
  const innerRef = useRef(null)
  const boxRef = useRef(null)
  const boxAnchorRef = useRef(null)
  const handle = useRef(null)
  const lastRoom = useRef(null)
  const activeDrag = useRef(null)
  const dragPreview = useRef(null)

  useLayoutEffect(() => {
    const box = boxRef.current
    const anchor = boxAnchorRef.current
    const layer = boxLayer
    const desk = locker.current
    if (!box || !anchor || !layer || !desk) return

    function syncBoxPosition() {
      const boxWidth = parseFloat(getComputedStyle(box).width)
      const anchorBounds = anchor.getBoundingClientRect()
      const closedGeometry = measureLockerGeometry(desk, false, false)
      const homeLeft = anchorBounds.left - closedGeometry.lockerLeft
      const homeTop = anchorBounds.top - closedGeometry.lockerTop
      layer.style.setProperty('left', homeLeft + 'px')
      layer.style.setProperty('top', homeTop + 'px')

      if (!open) {
        layer.style.setProperty('--box-slide', '0px')
        return
      }

      const openGeometry = measureLockerGeometry(desk, true, peek)
      // Keep the contents in the exposed half without shifting the box or the door.
      const visible = desk.parentElement.getBoundingClientRect().right - openGeometry.doorRight
      layer.style.setProperty('--tray-space', Math.max(0, visible - 3) + 'px')
      layer.style.setProperty(
        '--box-slide',
        openGeometry.doorRight - openGeometry.lockerLeft - homeLeft - boxWidth / 2 + 'px',
      )
    }

    syncBoxPosition()
    window.addEventListener('resize', syncBoxPosition)
    return () => window.removeEventListener('resize', syncBoxPosition)
  }, [open, peek, narrow, current, boxLayer])

  function changeSound(value) {
    muteEffects(value)
    setMuted(value)
  }

  const [login, setLogin] = useState(false)
  const [uploading, setUploading] = useState(false)
  const disabled = lockerDecorations.busy || uploading || Boolean(dragging)
  const editing = lockerDecorations.owner && !lockerDecorations.busy && !uploading

  async function saveLocker(discard = false) {
    if (disabled || !await lockerDecorations.finish(discard)) return false
    setSelectedDecoration(null)
    return true
  }

  async function toggle(event) {
    if (disabled || (lockerDecorations.owner && !await saveLocker())) return
    playLatch(!open)
    setOpen(!open)
    setPeek(false)
    if (!open && event?.detail) {
      locker.current.focus({ preventScroll: true })
      return
    }
    requestAnimationFrame(() => {
      const target = open ? handle.current : locker.current?.querySelector('.object')
      target?.focus({ preventScroll: true })
    })
  }

  function goBack() {
    if (location.state?.fromLocker) navigate(-1)
    else navigate('/', { replace: true })
  }

  function updateDecoration(id, changes) {
    lockerDecorations.update(items => items.map(item => item.id === id ? { ...item, ...changes } : item))
  }

  function returnToBox(id) {
    lockerDecorations.storeInBox(id)
    setSelectedDecoration(null)
  }

  function placeOnDoor(id, x, y) {
    const item = lockerDecorations.items.find(decoration => decoration.id === id)
    const location = open ? 'inner' : 'door'
    if (!item || (item.location !== 'box' && item.location !== location)) return false
    const point = findSafeDoorPoint({ ...item, location }, x, y)
    if (!point) return false
    updateDecoration(id, { location, ...point })
    setSelectedDecoration(id)
    return true
  }

  function startDecorationDrag(id, source, event) {
    if (!editing || activeDrag.current || !event.isPrimary || event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    const item = lockerDecorations.items.find(decoration => decoration.id === id)
    const box = source === 'box'
    const parentRect = (box ? boxRef.current?.querySelector('.box-items') :
      source === 'inner' ? innerRef.current : doorRef.current)?.getBoundingClientRect()
    if (!item || item.location !== source || !parentRect) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const rect = event.currentTarget.getBoundingClientRect()
    activeDrag.current = {
      id,
      source,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: box ? 0 : rect.left + rect.width / 2 - event.clientX,
      offsetY: box ? 0 : rect.top + rect.height / 2 - event.clientY,
      wasSelected: selectedDecoration === id,
      moved: false,
    }
    setSelectedDecoration(id)
    setDragging({
      id,
      source,
      x: event.clientX + activeDrag.current.offsetX,
      y: event.clientY + activeDrag.current.offsetY,
      width: box ? event.currentTarget.offsetWidth : parentRect.width * decorationAsset(item).width * item.scale,
      rotation: item.rotation,
    })
  }

  function moveDecorationDrag(event) {
    const active = activeDrag.current
    if (!active || active.pointerId !== event.pointerId) return
    if (!active.moved) {
      if (Math.hypot(event.clientX - active.startX, event.clientY - active.startY) <= 6) return
      active.moved = true
      setDragging(current => current && ({ ...current, moved: true }))
    }
    if (dragPreview.current) {
      dragPreview.current.style.translate = `${event.clientX - active.startX}px ${event.clientY - active.startY}px`
    }
  }

  function getOverlappingDecorationIds(source, x, y) {
    const root = source === 'box' ? boxRef.current : source === 'inner' ? innerRef.current : doorRef.current
    const selector = source === 'box' ? '.box-decoration' : '.door-decoration'
    return [...(root?.querySelectorAll(selector) || [])]
      .map((element, index) => {
        const rect = element.getBoundingClientRect()
        return {
          id: element.dataset.decorationId,
          index,
          zIndex: Number.parseInt(getComputedStyle(element).zIndex, 10) || 0,
          containsPoint: x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom,
        }
      })
      .filter(item => item.containsPoint)
      .sort((left, right) => left.zIndex - right.zIndex || left.index - right.index)
      .map(item => item.id)
  }

  function finishDecorationDrag(event) {
    const active = activeDrag.current
    if (!active || active.pointerId !== event.pointerId) return
    activeDrag.current = null
    setDragging(null)
    if (!active.moved) {
      const overlapping = getOverlappingDecorationIds(active.source, event.clientX, event.clientY)
      const index = overlapping.indexOf(active.id)
      const next = active.wasSelected && overlapping.length > 1
        ? overlapping[(index > 0 ? index : overlapping.length) - 1]
        : active.id
      setSelectedDecoration(next)
      return
    }
    const onDoor = (open ? innerRef : doorRef).current?.getBoundingClientRect()
    const onBox = boxRef.current?.getBoundingClientRect()
    const inBounds = (rect, x, y) => rect && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
    const overBox = inBounds(onBox, event.clientX, event.clientY)
      && (!open || !inBounds(onDoor, event.clientX, event.clientY))
    if (active.source === 'box' && overBox) {
      const tray = boxRef.current.querySelector('.box-items').getBoundingClientRect()
      updateDecoration(active.id, {
        x: clamp((event.clientX - tray.left) / tray.width, .1, .9),
        y: clamp((event.clientY - tray.top) / tray.height, .32, .65),
      })
    } else if (overBox) {
      returnToBox(active.id)
    } else if (inBounds(onDoor, event.clientX, event.clientY)) {
      placeOnDoor(
        active.id,
        (event.clientX + active.offsetX - onDoor.left) / onDoor.width,
        (event.clientY + active.offsetY - onDoor.top) / onDoor.height,
      )
    }
  }

  function cancelDecorationDrag(event) {
    if (activeDrag.current?.pointerId !== event.pointerId) return
    activeDrag.current = null
    setDragging(null)
  }

  function placeSelectedOnDoor(event) {
    if (!editing || open || !selectedDecoration) return
    const item = lockerDecorations.items.find(decoration => decoration.id === selectedDecoration)
    const rect = doorRef.current?.getBoundingClientRect()
    if (item?.location === 'door' || !item) return setSelectedDecoration(null)
    if (!item || item.location !== 'box' || !rect) return
    event.preventDefault()
    event.stopPropagation()
    placeOnDoor(selectedDecoration, (event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height)
  }

  function handleBoxSurface() {
    if (!editing) return
    const item = lockerDecorations.items.find(decoration => decoration.id === selectedDecoration)
    if (item && item.location !== 'box') returnToBox(item.id)
    else setSelectedDecoration(null)
  }

  useEffect(() => {
    if (current) {
      lastRoom.current = current.slug
    } else if (lastRoom.current) {
      locker.current?.querySelector('[data-room="' + lastRoom.current + '"]')?.focus({ preventScroll: true })
      lastRoom.current = null
    }
  }, [current])

  if (slug && !current) return <Navigate to="/" replace />
  return (
    <MotionConfig reducedMotion="user">
      <main
        className="scrapbook"
        onClickCapture={playButton}
        aria-label="IRI-WORLD"
        onKeyDown={event => {
          if (event.key !== 'Escape' || login) return
          if (current) goBack()
          else if (open) toggle()
        }}
        onPointerMove={moveDecorationDrag}
        onPointerUp={finishDecorationDrag}
        onPointerCancel={cancelDecorationDrag}
      >
        <div className="floor" aria-hidden="true"><div /></div>
        <div className="desk" tabIndex={-1} data-open={open} data-peek={peek} ref={locker} inert={Boolean(current)}>
          <div className="locker"
            onTouchStart={event => {
              lockerSwipe.current = narrow && open && !lockerDecorations.owner && event.touches.length === 1
                && !event.target.closest('.locker-box-layer, .locker-edge-tab, .locker-shelf-tab, .locker-close-note')
                ? event.touches[0]
                : null
            }}
            onTouchCancel={() => { lockerSwipe.current = null }}
            onTouchEnd={event => {
              const start = lockerSwipe.current
              lockerSwipe.current = null
              if (!start || !narrow || !open) return
              const dx = event.changedTouches[0].clientX - start.clientX
              const dy = event.changedTouches[0].clientY - start.clientY
              if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.5)) setPeek(dx < 0)
            }}>
            <Corridor />
            <div className="cabinet" inert={!open || peek}>
              <img className="shelves" src={inside} alt="" draggable="false" />
              <ShelfDetails />
              <nav aria-label="Explore my locker" onPointerDown={warmRoom} onFocus={warmRoom}
                onPointerOver={warmRoom}>
                {rooms.map(room => <LockerObject key={room.slug} room={room}
                  onVisit={async item => {
                    if (!lockerDecorations.owner || await saveLocker()) navigate('/' + item.slug, {state:{fromLocker:true}})
                  }} />)}
              </nav>
              {narrow && !current && (
                <button type="button" className="locker-edge-tab" inert={!open || peek}
                  onClick={() => setPeek(true)}
                  aria-label="Show inside of door">
                  <LockerLabel>Door</LockerLabel>
                  <svg viewBox="0 0 36 17" fill="none" aria-hidden="true"
                    stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 10Q15 6 33 9M24 2Q30 5 34 9L25 15" />
                  </svg>
                </button>
              )}
              {narrow && !current && (
                <button type="button" className="locker-close-note" inert={!open || peek}
                  onClick={toggle} aria-label="Close locker">
                  <LockerLabel>close</LockerLabel>
                </button>
              )}
            </div>
            <div className="hinge">
              <div className="outside" ref={doorRef} inert={open}>
                <img src={door} draggable="false" fetchPriority="high"
                  alt="Teal metal locker door with three horizontal ventilation slots." />
                <DoorArtwork
                  items={lockerDecorations.items}
                  selectedId={selectedDecoration}
                  draggingId={dragging?.source === 'door' ? dragging.id : null}
                  onStartDrag={!open && editing ? startDecorationDrag : null}
                  onSelectItem={setSelectedDecoration}
                  onSurfacePointerDown={placeSelectedOnDoor}
                />
                <button
                  type="button"
                  ref={handle}
                  className="handle"
                  onClick={toggle}
                  aria-label="Open locker"
                />
              </div>
              <InnerDoor doorRef={innerRef} {...{open, narrow, peek, disabled}}
                items={lockerDecorations.items} owner={open && lockerDecorations.owner}
                selectedId={selectedDecoration} draggingId={dragging?.id}
                onStartDrag={open && editing ? startDecorationDrag : null}
                onSelect={setSelectedDecoration} onClose={toggle}
                onUnlock={() => lockerDecorations.owner ? setSelectedDecoration(null) : setLogin(true)} />
              {narrow && !current && (
                <button type="button" className="locker-shelf-tab" data-peek="true"
                  inert={!open || !peek} onClick={async () => {
                    if (!lockerDecorations.owner || await saveLocker()) setPeek(false)
                  }}
                  aria-label="Show locker shelves">
                  <LockerLabel>Shelf</LockerLabel>
                  <svg viewBox="0 0 36 17" fill="none" aria-hidden="true"
                    stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 10Q15 6 33 9M24 2Q30 5 34 9L25 15" />
                  </svg>
                </button>
              )}
            </div>
            <div className="locker-box-layer" ref={setBoxLayer} />
          </div>
        </div>
        {!current && (
          <Guardian
            open={open}
            editorActive={lockerDecorations.owner}
            muted={muted}
            reduced={reduced}
            decorations={lockerDecorations.items}
            selectedId={selectedDecoration}
            draggingId={dragging?.source === 'box' ? dragging.id : null}
            owner={!open && lockerDecorations.owner}
            disabled={disabled}
            onLock={() => lockerDecorations.owner ? saveLocker() : setLogin(true)}
            boxRef={boxRef}
            boxAnchorRef={boxAnchorRef}
            boxLayer={boxLayer}
            onStartDrag={editing ? startDecorationDrag : null}
            onSelectItem={setSelectedDecoration}
            onBoxBackground={handleBoxSurface}
          />
        )}
        {dragging && (
          <div
            ref={dragPreview}
            className="drag-preview"
            style={{
              left: dragging.x,
              top: dragging.y,
              width: dragging.width,
              '--drag-angle': dragging.rotation + 'deg',
            }}
            aria-hidden="true"
          >
            <DecorationVisual item={lockerDecorations.items.find(item => item.id === dragging.id)} />
          </div>
        )}
        {(login || lockerDecorations.owner) && <DecorationEditor
          model={lockerDecorations} close={() => setLogin(false)} save={saveLocker}
          selectedId={selectedDecoration} select={setSelectedDecoration}
          inner={open} arranging={dragging?.moved}
          disabled={disabled} setUploading={setUploading} safePoint={findSafeDoorPoint}
        />}
        <Suspense fallback={null}>
          <MusicPlayer active={Section === MusicSection} reduced={reduced} onBack={goBack} />
        </Suspense>
        <AnimatePresence>
          {Section === MusicSection ? null : Section
            ? <Suspense key={slug} fallback={null}>
                <Section reduced={reduced} onBack={goBack} />
              </Suspense>
            : current && <motion.div className="room-layer" key={slug} initial={{opacity:0}}
              animate={{opacity:1}} exit={{opacity:0}} transition={{duration:reduced ? 0 : .17}}>
              <Destination room={current} reduced={reduced} onBack={goBack} />
            </motion.div>}
        </AnimatePresence>
        {!Section && <SoundButton muted={muted} onChange={changeSound} />}
      </main>
    </MotionConfig>
  )
}



