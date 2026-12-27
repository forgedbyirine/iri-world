import { memo, useEffect, useRef } from 'react'
import './desk.css'

const assets = import.meta.glob('./desk-assets/*.png', { eager: true, import: 'default' })
const image = name => assets['./desk-assets/' + name + '.png']

// Match the original 1586 x 992 composition, including the parts beyond the edges.
const pieces = [
  ['top-clip', 480, 15, 82, 53],
  ['coffee', 730, -132, 238, 199],
  ['cream-tape', 1127, -65, 122, 126],
  ['blue-tape', 1010, -54, 132, 128],
  ['pen-pot', 1348, -96, 240, 222],
  ['notes', -72, 825, 230, 235],
  ['star', 254, 911, 78, 76],
  ['bottom-clip', 398, 915, 76, 56],
  ['pink-sweet', 500, 912, 96, 56],
  ['mint-sweet', 604, 921, 95, 56],
  ['pen', 740, 897, 452, 83],
  ['tape-strip', 1303, 890, 91, 64],
  ['tablet', 1352, 836, 365, 425],
]

function Pens() {
  return ['purple', 'teal', 'white', 'pink', 'gold'].map((color, i) => (
    <img key={color} className="loose-pen" loading="lazy" decoding="async" draggable={false} alt=""
      src={image('pen-' + color)}
      style={{ left: (12 + i * 15) + '%', rotate: (i - 2) * 9 + 'deg' }} />
  ))
}

export default memo(function DeskArtwork({ canvas, editing, reduced }) {
  const motion = useRef(new WeakMap())
  useEffect(() => {
    if (reduced || navigator.maxTouchPoints || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const scene = canvas.current.closest('.diary-scene')
    const items = scene.querySelectorAll('.diary-book, .desk-piece, .desk-loose, .pencil-case, .sticker-box, .loose-pen, .pencil-item, .ink-pen, .rubber')
    const bodies = Array.from(items, item => {
      if (!motion.current.has(item)) {
        const travel = Number(getComputedStyle(item).getPropertyValue('--travel')) || 3
        const tilt = item.matches('.diary-book') ? .3 : 4
        motion.current.set(item, { item, travel, tilt, x: 0, y: 0, angle: 0, vx: 0, vy: 0 })
      }
      return motion.current.get(item)
    })
    let frame, lastTime, previous, cursor
    const clamp = (value, low, high) => Math.max(low, Math.min(high, value))

    function step(time) {
      frame = null
      const desk = scene.getBoundingClientRect()
      const from = previous
      const dx = cursor && from ? cursor.x - from.x : 0
      const dy = cursor && from ? cursor.y - from.y : 0
      const distance = Math.hypot(dx, dy)
      if (cursor) previous = cursor
      cursor = null
      // Exponential friction keeps the slide distance independent of refresh rate.
      const decay = Math.exp(-Math.max(1, time - lastTime) / 145)
      lastTime = time
      const moving = distance ? bodies : bodies.filter(b => b.vx || b.vy)
      const bounds = moving.map(b => b.item.getBoundingClientRect())
      moving.forEach((b, i) => {
        const r = bounds[i]
        if (distance) {
          // Check the path between frames so fast passes still brush small objects.
          const t = clamp(((r.left + r.width / 2 - from.x) * dx +
            (r.top + r.height / 2 - from.y) * dy) / (distance * distance), 0, 1)
          const x = from.x + t * dx, y = from.y + t * dy
          const gapX = Math.max(r.left - x, x - r.right, 0)
          const gapY = Math.max(r.top - y, y - r.bottom, 0)
          const contact = Math.max(0, 1 - Math.hypot(gapX, gapY) / 18)
          const push = contact * b.travel / Math.max(30, distance)
          b.vx = clamp(b.vx + dx * push, -10, 10)
          b.vy = clamp(b.vy + dy * push, -10, 10)
        }
        if (!b.vx && !b.vy) return
        // Cropped props may slide inward, never farther off the desk.
        const sx = clamp(b.vx * (1 - decay), Math.min(0, desk.left - r.left), Math.max(0, desk.right - r.right))
        const sy = clamp(b.vy * (1 - decay), Math.min(0, desk.top - r.top), Math.max(0, desk.bottom - r.bottom))
        b.x += sx
        b.y += sy
        const clearance = Math.min(r.left + sx - desk.left, desk.right - r.right - sx,
          r.top + sy - desk.top, desk.bottom - r.bottom - sy)
        const turn = (sx - sy * .65) * .18
        if (clearance > Math.abs(turn) * Math.hypot(r.width, r.height) * Math.PI / 360) {
          b.angle = clamp(b.angle + turn, -b.tilt, b.tilt)
        }
        b.item.style.setProperty('--slide-x', b.x + 'px')
        b.item.style.setProperty('--slide-y', b.y + 'px')
        b.item.style.transform = 'rotate(' + b.angle + 'deg)'
        b.vx = sx && Math.abs(b.vx) > .04 ? b.vx * decay : 0
        b.vy = sy && Math.abs(b.vy) > .04 ? b.vy * decay : 0
        if (!frame && (b.vx || b.vy)) frame = requestAnimationFrame(step)
      })
    }
    function leave() {
      previous = cursor = null
    }
    function steadyBook() {
      leave()
      const book = motion.current.get(scene.querySelector('.diary-book'))
      book.vx = book.vy = 0
    }
    function brush({ pointerType, buttons, clientX, clientY }) {
      if (pointerType !== 'mouse' || buttons) return leave()
      cursor = { x: clientX, y: clientY }
      previous ??= cursor
      if (!frame) {
        lastTime = performance.now()
        frame = requestAnimationFrame(step)
      }
    }
    scene.addEventListener('pointermove', brush)
    scene.addEventListener('pointerdown', steadyBook, true)
    scene.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(frame)
      scene.removeEventListener('pointermove', brush)
      scene.removeEventListener('pointerdown', steadyBook, true)
      scene.removeEventListener('pointerleave', leave)
    }
  }, [canvas, editing, reduced])

  return <div className="desk-art" aria-hidden="true">
    {pieces.map(([name, x, y, w, h]) => (
      <div key={name} className={'desk-piece ' + name}
        style={{ '--x': x / 15.86 + '%', '--y': y / 9.92 + '%', '--w': w / 15.86 + '%', '--h': h / 9.92 + '%',
          backgroundImage: 'url(' + image(name) + ')' }}>
        {name === 'pen-pot' && <Pens />}
      </div>
    ))}
  </div>
})

export const DeskDetails = memo(function DeskDetails() {
  return <div className="desk-details" aria-hidden="true">
    {['lemon', 'lined', 'rose', 'torn'].map(kind => (
      <div className={'desk-loose ' + kind} key={kind}>
        <span>{kind === 'lemon' ? '♡' : kind === 'rose' ? '✧' : ''}</span>
      </div>
    ))}
  </div>
})
