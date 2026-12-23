export function drag(event, move, finish) {
  if (!event.isPrimary || event.button !== 0) return
  const target = event.currentTarget
  const id = event.pointerId
  const point = e => ({ x: e.clientX, y: e.clientY,
    dx: e.clientX - event.clientX, dy: e.clientY - event.clientY })
  target.setPointerCapture(id)
  const controller = new AbortController()
  const options = { signal: controller.signal }
  target.addEventListener('pointermove', e => {
    if (e.pointerId === id) move(point(e))
  }, options)
  target.addEventListener('lostpointercapture', e => {
    if (e.pointerId !== id) return
    controller.abort()
    finish(point(e), true)
  }, options)
  target.addEventListener('pointerup', e => {
    if (e.pointerId !== id) return
    controller.abort()
    finish(point(e), false)
  }, options)
}

export function paperPoint(node, x, y) {
  const rect = node.getBoundingClientRect()
  return {
    x: (x - rect.left - node.clientLeft) / node.clientWidth * 100,
    y: (y - rect.top - node.clientTop) / node.clientHeight * 100,
  }
}

export async function imageData(file) {
  if (!['image/png', 'image/webp', 'image/jpeg'].includes(file.type)) throw Error('Choose PNG, WebP or JPEG')
  const image = await createImageBitmap(file)
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  return canvas.toDataURL('image/webp', .91)
}
