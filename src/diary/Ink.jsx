import { useLayoutEffect, useRef } from 'react'

// Store points in paper coordinates so the same strokes fit either layout.
function paint(ctx, stroke, index) {
  const { points, ink } = stroke
  const [x, y, pressure] = points[index]
  const [a, b] = points[index - 1] || points[index]
  const erase = ink === 'erase'
  const pen = ink === '#18191d'
  ctx.globalCompositeOperation = erase ? 'destination-out' : 'source-over'
  ctx.strokeStyle = erase ? '#000' : ink
  ctx.lineCap = 'round'
  ctx.lineWidth = erase ? 48 : pen ? 4 : 3 + pressure * 5
  ctx.globalAlpha = erase || pen ? 1 : .55
  ctx.beginPath()
  ctx.moveTo(a, b)
  ctx.lineTo(x + .01, y)
  ctx.stroke()
  if (erase || pen) return
  ctx.globalAlpha = .28
  ctx.lineWidth = 1
  for (let n = 1; n <= 4; n++) {
    const dx = 4 * Math.sin(x * n)
    const dy = 4 * Math.cos(y * n)
    ctx.beginPath()
    ctx.moveTo(a + dx, b + dy)
    ctx.lineTo(x + dx, y + dy)
    ctx.stroke()
  }
}

export default function Ink({ strokes, ink, commit }) {
  const canvas = useRef(null)
  const active = useRef(null)
  useLayoutEffect(() => {
    active.current = null
    const ctx = canvas.current.getContext('2d')
    ctx.clearRect(0, 0, 1000, 1440)
    strokes.forEach(stroke => stroke.points.forEach((_, i) => paint(ctx, stroke, i)))
  }, [strokes, ink])

  function trace(e) {
    if (active.current?.id !== e.pointerId) return
    const rect = canvas.current.getBoundingClientRect()
    const ctx = canvas.current.getContext('2d')
    const { stroke } = active.current
    const samples = e.nativeEvent.getCoalescedEvents?.()
    for (const sample of samples?.length ? samples : [e]) {
      stroke.points.push([Math.round((sample.clientX - rect.left) * 1000 / rect.width),
        Math.round((sample.clientY - rect.top) * 1440 / rect.height),
        Math.round((sample.pressure || .5) * 10) / 10])
      paint(ctx, stroke, stroke.points.length - 1)
    }
  }
  function finish(e) {
    if (active.current?.id !== e.pointerId) return
    commit(active.current.stroke)
    active.current = null
  }
  return <canvas className="diary-ink" ref={canvas} width="1000" height="1440"
    style={{ pointerEvents: ink ? 'auto' : 'none' }}
    onPointerDown={e => {
      if (!ink || active.current || e.button !== 0) return
      e.currentTarget.setPointerCapture(e.pointerId)
      active.current = { id: e.pointerId, stroke: { ink, points: [] } }
      trace(e)
    }}
    onPointerMove={trace} onLostPointerCapture={finish} onPointerUp={finish} />
}
