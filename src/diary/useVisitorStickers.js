import { playObject } from '../locker/sound'
import { useEffect, useRef, useState } from 'react'
import { drag, paperPoint } from './gestures'

const clamp = (n, min, max) => Math.max(min, Math.min(max, n))

// Keep visitor placements separate from both the published pages and the owner's history.
export function useVisitorStickers(canvas, editing) {
  const [moves, setMoves] = useState({})
  const [selected, select] = useState(null)
  const preview = useRef(null)
  const active = useRef(null)

  useEffect(() => () => active.current?.(), [])

  function reset() {
    active.current?.()
    setMoves({})
    select(null)
  }

  function drop(sticker, target, x, y) {
    const page = target?.closest('article[data-index]')
    const box = target?.closest('.sticker-box')
    if (!canvas.current?.contains(target) || (!page && !box) || target.closest('button, form, .diary-clasp')) return
    const next = { ...moves }
    delete next[sticker.key]
    if (page) {
      const point = paperPoint(page, x, y)
      const width = sticker.width
      const height = width * sticker.ratio * page.clientWidth / page.clientHeight
      next[sticker.key] = {
        ...sticker, page: page.dataset.pageId,
        x: clamp(point.x, width / 2, 100 - width / 2),
        y: clamp(point.y, height / 2, 100 - height / 2),
      }
    } else if (!sticker.key.startsWith('box:')) {
      next[sticker.key] = { ...sticker, page: null }
    }
    playObject('sticker')
    setMoves(next)
    select(null)
  }

  function start(event, key, existing) {
    if (active.current || !event.isPrimary || event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    const node = event.currentTarget
    const image = node.querySelector('img') || node
    const page = node.closest('article')
    const world = canvas.current.parentElement
    const unit = (page || canvas.current.querySelector('article')).clientWidth / 100
    const ratio = image.naturalHeight / image.naturalWidth || 1
    const style = getComputedStyle(node)
    const rotation = new DOMMatrixReadOnly(style.transform === 'none' ? undefined : style.transform)
    const angle = (parseFloat(style.rotate) || 0) + (page ? Math.atan2(rotation.b, rotation.a) * 180 / Math.PI : 0)
    const sticker = existing || {
      key, src: image.src, alt: image.alt, ratio,
      width: page ? node.offsetWidth * (parseFloat(style.scale) || 1) / unit : 21,
      angle,
    }
    const rect = node.getBoundingClientRect()
    const offsetX = page ? rect.left + rect.width / 2 - event.clientX : 0
    const offsetY = page ? rect.top + rect.height / 2 - event.clientY : 0
    const ghost = preview.current
    let moved = false
    let frame
    let pointerY
    function scroll() {
      const bounds = world.getBoundingClientRect()
      const distance = pointerY - clamp(pointerY, bounds.top + 45, bounds.bottom - 45)
      if (distance) world.scrollTop += clamp(distance / 4, -12, 12)
      frame = requestAnimationFrame(scroll)
    }
    function cleanup() {
      cancelAnimationFrame(frame)
      ghost.hidden = true
      node.classList.remove('sticker-lifted')
      active.current = null
    }
    active.current = cleanup
    drag(event, point => {
      if (active.current !== cleanup) return
      pointerY = point.y
      if (!moved) {
        if (Math.hypot(point.dx, point.dy) <= 6) return
        moved = true
        node.classList.add('sticker-lifted')
        ghost.src = sticker.src
        ghost.style.width = sticker.width * unit + 'px'
        ghost.style.rotate = sticker.angle + 'deg'
        ghost.hidden = false
        if (world.scrollHeight > world.clientHeight) scroll()
      }
      ghost.style.left = point.x + offsetX + 'px'
      ghost.style.top = point.y + offsetY + 'px'
    }, (point, cancelled) => {
      if (active.current !== cleanup) return
      cleanup()
      if (cancelled) return
      if (!moved) {
        if (!page && selected?.page && selected.key !== key) drop(selected, node, point.x, point.y)
        else select(selected?.key === key ? null : { ...sticker, page: page?.dataset.pageId })
        return
      }
      drop(sticker, document.elementFromPoint(point.x, point.y), point.x + offsetX, point.y + offsetY)
    })
  }

  function bind(key, existing) {
    return {
      'data-visitor-sticker': key,
      'data-selected': selected?.key === key || undefined,
      hidden: !existing && Boolean(moves[key]),
      onPointerDown: event => start(event, key, existing),
    }
  }
  function placeSelected(event) {
    if (!selected || event.target.closest('[data-visitor-sticker], button, form, .desk-loose')) return
    drop(selected, event.target, event.clientX, event.clientY)
  }
  return editing ? null : { bind, preview, placeSelected, reset, moved: Object.values(moves) }
}
