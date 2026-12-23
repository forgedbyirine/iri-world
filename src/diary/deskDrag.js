import { drag } from './gestures'

function suppressClick(event) {
  if (event.target !== event.currentTarget || event.detail === 0) return
  event.stopPropagation()
  event.preventDefault()
}

// A pencil's offset is measured from the original tray, even after the tray moves.
export function pickUp(event, { desk = event.currentTarget.closest('.diary-world, .diary-scene'), onDrop } = {}) {
  if (!event.isPrimary || event.button !== 0) return
  const item = event.currentTarget
  if (event.target.closest('.box-sticker, .sticker-box-label button, .extra-stickers')) return
  item.removeEventListener('click', suppressClick, true)
  event.stopPropagation()
  event.preventDefault()
  const bounds = desk.getBoundingClientRect()
  const rect = item.getBoundingClientRect()
  const tray = item.closest('.pencil-case, .pen-pot')
  const tool = tray && tray !== item
  const x = Number(item.dataset.x || (tool && tray.dataset.x) || 0)
  const y = Number(item.dataset.y || (tool && tray.dataset.y) || 0)
  const wasLoose = item.hasAttribute('data-x')
  const limit = (delta, start, end, low, high) =>
    Math.min(high - start - 18, Math.max(low - end + 18, delta))
  let moving = false

  function position(a, b) {
    item.dataset.x = a
    item.dataset.y = b
    item.style.setProperty('--move-x', a + 'px')
    item.style.setProperty('--move-y', b + 'px')
  }
  function move({ dx, dy }) {
    if (!moving) {
      if (Math.hypot(dx, dy) < (event.pointerType === 'touch' ? 7 : 4)) return
      moving = true
      item.classList.add('lifted')
      const layer = tray || item
      const scene = item.closest('.diary-scene') || desk
      scene.querySelector('.desk-front')?.classList.remove('desk-front')
      layer.classList.add('desk-front')
    }
    position(x + limit(dx, rect.left, rect.right, bounds.left, bounds.right),
      y + limit(dy, rect.top, rect.bottom, bounds.top, bounds.bottom))
  }
  drag(event, move, (point, cancelled) => {
    if (!cancelled) move(point)
    if (!moving) {
      // A browser can omit the first synthesized tap after a touch drag.
      if (!cancelled && tool && event.pointerType === 'touch') {
        item.click()
        item.addEventListener('click', suppressClick, true)
      }
      return
    }
    item.classList.remove('lifted')
    if (cancelled) {
      position(x, y)
      if (!wasLoose) {
        delete item.dataset.x
        delete item.dataset.y
        item.style.removeProperty('--move-x')
        item.style.removeProperty('--move-y')
      }
      return
    }
    // Ignore the release click until a fresh press, including delayed taps.
    item.addEventListener('click', suppressClick, true)
    onDrop?.(item, bounds)
  })
}
