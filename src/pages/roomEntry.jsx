import { lazy, useEffect, useState } from 'react'
import { prepareCord } from '../locker/cord'
import cork from '../gallery/cork.svg'
import surface from '../diary/desk-assets/surface.png'
import denim from '../diary/denim.jpg'
import paper from '../diary/leaf.jpg'
import maple from '../diary/maple.jpg'
import phone from '../locker/contact-vintage.png'
import oak from '../diary/oak.svg'

// A speculative import alone doesn't initialize React.lazy. Use the resolved
// component synchronously on a warm visit, keeping its type stable until exit.
function room(load, assets) {
  let pending, ready
  function prepare() {
    pending ??= load().then(module => {
      ready = module.default
      return module
    }).catch(error => {
      pending = undefined
      throw error
    })
    return pending
  }
  const Cold = lazy(prepare)
  function Section(props) {
    const [Page] = useState(() => ready ?? Cold)
    return <Page {...props} />
  }
  return { Section, prepare, assets }
}

export const entries = {
  journal: room(() => import('../diary/DiarySection.jsx'), [surface, maple, denim, paper]),
  contact: room(() => import('../locker/ContactSection.jsx'), ['/phone-schoolbag.svg', phone]),
  'photo-diary': room(() => import('../gallery/Gallery.jsx'), [cork]),
  'creative-works': room(() => import('../works/CreativeWorks.jsx'), [oak]),
  music: room(() => import('../music/MusicSection.jsx'), []),
}

const prepared = new Set()
function warmImage(src, priority) {
  if (prepared.has(src)) return
  prepared.add(src)
  const image = new Image()
  image.fetchPriority = priority
  image.decoding = 'async'
  image.src = src
  return image.decode().catch(() => prepared.delete(src))
}

export function warmRoom(event) {
  const slug = event.target.closest('[data-room]')?.dataset.room
  const entry = entries[slug]
  if (!entry) return
  entry.prepare().catch(() => {})
  if (event.type !== 'pointerdown') return
  for (const src of entry.assets) warmImage(src, 'high')
  if (slug === 'photo-diary') {
    import('../gallery/published.js').then(({ refreshBoard }) => refreshBoard()).catch(() => {})
  }
}

// One idle job at a time. Only small shared textures are speculative.
// Large artwork such as the phone skin waits for an actual press.
const jobs = [
  // Warm both weights together so the diary fits its text with the final metrics.
  () => {
    for (const font of ['16px Gaegu', '700 16px Gaegu', '16px Kalam']) {
      document.fonts.load(font).catch(() => {})
    }
  },
  ...['journal', 'contact', 'photo-diary', 'creative-works'].map(slug => entries[slug].prepare),
  prepareCord,
  ...[surface, paper, denim, cork, '/phone-schoolbag.svg', oak, maple].map(src => () => warmImage(src, 'low')),
]
export function useIdleRooms(active) {
  useEffect(() => {
    const network = navigator.connection
    if (!active || !jobs.length || network?.saveData || /2g/.test(network?.effectiveType)) return
    let stopped = false, running = false, timer, idle
    function schedule() {
      if (stopped || running || document.hidden || !jobs.length) return
      if (window.requestIdleCallback) idle = window.requestIdleCallback(run)
      else timer = setTimeout(run, 180)
    }
    async function run() {
      if (stopped || document.hidden) return
      running = true
      try { await jobs.shift()?.() } catch { /* Retry on explicit intent. */ }
      running = false
      schedule()
    }
    function visibility() {
      clearTimeout(timer)
      if (idle) window.cancelIdleCallback(idle)
      schedule()
    }
    timer = setTimeout(schedule, 250)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', visibility)
      clearTimeout(timer)
      if (idle) window.cancelIdleCallback(idle)
    }
  }, [active])
}
