import { useLayoutEffect, useRef, useState } from 'react'
import { pickUp } from '../diary/deskDrag'
import './deskBelongings.css'

// Centre and width of each piece on the side margins or the narrow denim strips.
const pieces = [
  ['keychain', -24, 10, [9.7,24], [54,5], 6],
  ['cat', -14, 6, [87.5,89], [46,95.4], 9],
  ['butterfly', 18, 5, [88,16], [89,5], 10],
]

function clearOfPhone(item, rect, bounds, compact) {
  // The rotated sprite bounds include transparent corners. Allow edge crops
  // while keeping the centre in the exposed denim strip.
  if (compact) {
    const y = (rect.top + rect.height/2 - bounds.top)/bounds.height
    return y >= .946 || (y <= .055 && rect.left + rect.width/2 > 105 + item.offsetWidth*.45)
  }
  const scene = item.closest('.contact-scene')
  const back = scene.querySelector('.contact-back').getBoundingClientRect()
  if (rect.left < back.right + 5 && rect.top < back.bottom + 5) return false
  const phone = scene.querySelector('.phone-finish').getBoundingClientRect()
  if (rect.bottom <= phone.top + .108*phone.height || rect.top >= phone.top + .905*phone.height) return true
  return rect.right <= bounds.left + (bounds.width - .56*phone.width)/2 ||
    rect.left >= bounds.right - (bounds.width - .56*phone.width)/2
}

function readPositions(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(saved)) return saved.filter(m => m && Number.isFinite(m.x) && Number.isFinite(m.y))
  } catch { /* Storage can be unavailable in private browsing. */ }
  return []
}

function Arrangement({ compact }) {
  const desk = useRef(null)
  const key = 'iri-world-phone-accessories-' + (compact ? 'edge' : 'wide')
  const [moves,setMoves] = useState(() => readPositions(key))

  useLayoutEffect(() => {
    const surface = desk.current
    const scene = surface.closest('.contact-scene')
    const items = Array.from(surface.children)
    const observer = new ResizeObserver(() => {
      const bounds = surface.getBoundingClientRect()
      const safe = moves.filter(move => {
        const item = items.find(el => el.dataset.piece === move.id)
        if (!item) return false
        const rect = item.getBoundingClientRect()
        if (compact) return clearOfPhone(item,rect,bounds,compact)
        return rect.left >= bounds.left && rect.top >= bounds.top && rect.right <= bounds.right &&
          rect.bottom <= bounds.bottom && clearOfPhone(item, rect, bounds)
      })
      if (safe.length !== moves.length) setMoves(safe)
    })
    observer.observe(surface)

    // Brush nearby pieces along the cursor path, with the diary's 18px reach
    // and short easing time. Keep this offset separate from the drag position.
    const hover = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)')
    let previous
    function leave() { previous = null }
    function brush(event) {
      if (!hover.matches || event.pointerType !== 'mouse' || event.buttons) return leave()
      const from = previous
      previous = { x:event.clientX, y:event.clientY }
      if (!from) return
      const dx = previous.x-from.x, dy = previous.y-from.y
      const length = Math.hypot(dx,dy)
      if (!length) return
      for (const item of items) {
        if (item.getAnimations().length) continue
        const r = item.getBoundingClientRect()
        const t = Math.max(0,Math.min(1,((r.left+r.width/2-from.x)*dx+(r.top+r.height/2-from.y)*dy)/(length*length)))
        const x = from.x+t*dx, y = from.y+t*dy
        const gap = Math.hypot(Math.max(r.left-x,x-r.right,0),Math.max(r.top-y,y-r.bottom,0))
        if (gap >= 18) continue
        const push = (1-gap/18)*3/Math.max(3,length)
        const shift = 'translate('+dx*push+'px,'+dy*push+'px) rotate('+((dx-.65*dy)*push*.18)+'deg)'
        item.animate({transform:['none',shift,'none']},{duration:435,easing:'ease-out'})
      }
    }
    scene.addEventListener('pointermove',brush)
    scene.addEventListener('pointerleave',leave)
    return () => {
      observer.disconnect()
      scene.removeEventListener('pointermove',brush)
      scene.removeEventListener('pointerleave',leave)
    }
  },[moves,compact])

  function drop(item,bounds) {
    const rect = item.getBoundingClientRect()
    const id = item.dataset.piece
    item.style.removeProperty('--move-x')
    item.style.removeProperty('--move-y')
    delete item.dataset.x
    delete item.dataset.y
    item.classList.remove('desk-front')
    const marginX = compact ? rect.width/2 - 24 : 0
    const marginY = compact ? rect.height/2 - 20 : 0
    const left = Math.max(bounds.left-marginX,Math.min(rect.left,bounds.right-rect.width+marginX))
    const top = Math.max(bounds.top-marginY,Math.min(rect.top,bounds.bottom-rect.height+marginY))
    if (!clearOfPhone(item,new DOMRect(left,top,rect.width,rect.height),bounds,compact)) return
    const x = 100*(left+rect.width/2-bounds.left)/bounds.width
    const y = 100*(top+rect.height/2-bounds.top)/bounds.height
    const next = [...moves.filter(m=>m.id!==id),{id,x,y}]
    setMoves(next)
    try { localStorage.setItem(key,JSON.stringify(next)) } catch { /* Keep the live layout. */ }
  }

  return <div ref={desk} className="desk-belongings" aria-hidden="true">
    {pieces.map(([id,rotation,width,wide,narrow,sprite])=>{
      const [left,top] = compact ? narrow : wide
      const layer = moves.findIndex(m=>m.id===id)
      return <div key={id} data-piece={id}
        className={'belonging piece-'+id}
        style={{'--left':(moves[layer]?.x??left)+'%', '--top':(moves[layer]?.y??top)+'%',
          '--size':width,rotate:(compact && id==='keychain' ? -86 : rotation)+'deg',zIndex:layer+1,
          backgroundPosition:(sprite%3)*50+'% '+Math.floor(sprite/3)*100/3+'%'}}
        onPointerDown={e=>{
          e.currentTarget.getAnimations().forEach(animation=>animation.cancel())
          pickUp(e,{desk:desk.current,onDrop:drop})
        }}/>
    })}
  </div>
}

export default function DeskBelongings() {
  const [media] = useState(()=>matchMedia('(max-aspect-ratio:3/2), (max-width:767px)'))
  const [compact,setCompact] = useState(media.matches)
  useLayoutEffect(()=>{
    const resize = () => setCompact(media.matches)
    media.addEventListener('change',resize)
    return () => media.removeEventListener('change',resize)
  },[media])
  return <Arrangement key={String(compact)} compact={compact}/>
}
