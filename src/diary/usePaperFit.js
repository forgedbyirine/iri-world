import { useLayoutEffect } from 'react'

// Keep the last public fit for each template block. A change to its text,
// inline formatting, font availability or exact container size invalidates it.
const publishedSizes = new Map()
const selector = '.diary-greeting, .diary-left-copy, .fact-list'

function fit(blocks, editing) {
  const ready = document.fonts.check('16px Gaegu') && document.fonts.check('700 16px Gaegu')
  const work = []
  const cached = []
  for (const target of blocks) {
    const style = getComputedStyle(target)
    const width = target.clientWidth
    const height = target.clientHeight
    if (!width || !height) continue
    const key = !editing && ready && [style.width, style.height, style.rowGap, target.innerHTML].join('|')
    const saved = publishedSizes.get(target.className)
    if (key && saved?.key === key) {
      cached.push({ target, size: saved.size })
      continue
    }
    const lines = Array.from(target.children).filter(line => !line.hasAttribute('aria-hidden'))
    const gaps = parseFloat(style.rowGap) * (lines.length - 1)
    work.push({ target, key, lines, available: height - 2 - gaps, low: 0, high: width / 8 })
  }
  for (const { target, size } of cached) target.style.fontSize = size

  // Preserve the original nine-step fit, but share each layout pass across
  // the entire spread by writing all candidates before measuring any line.
  for (let step = 0; step < 9 && work.length; step++) {
    for (const block of work) {
      block.size = (block.low + block.high) / 2
      block.target.style.fontSize = block.size + 'px'
    }
    for (const block of work) {
      const height = block.lines.reduce((sum, line) => sum + line.offsetHeight, 0)
      if (height > block.available) block.high = block.size
      else block.low = block.size
    }
  }
  for (const { target, key, low } of work) {
    const size = low + 'px'
    target.style.fontSize = size
    if (key) publishedSizes.set(target.className, { key, size })
  }
}

export default function usePaperFit(canvas, left, right, editing) {
  useLayoutEffect(() => {
    const blocks = canvas.current.querySelectorAll(`.diary-page[data-index] :is(${selector})`)
    if (!blocks.length) return
    // The first ResizeObserver delivery runs before paint, including on turns.
    const resize = new ResizeObserver(() => fit(blocks, editing))
    for (const target of blocks) resize.observe(target)
    function fontsLoaded(event) {
      if (event.fontfaces.some(face => face.family === 'Gaegu') &&
          document.fonts.check('16px Gaegu') && document.fonts.check('700 16px Gaegu')) {
        fit(blocks, editing)
      }
    }
    document.fonts.addEventListener('loadingdone', fontsLoaded)
    return () => {
      resize.disconnect()
      document.fonts.removeEventListener('loadingdone', fontsLoaded)
    }
  }, [canvas, left, right, editing])
}
