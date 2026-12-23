export const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
export const rad = Math.PI / 180

export function rotate(x, y, angle) {
  const c = Math.cos(angle * rad), s = Math.sin(angle * rad)
  return { x: x*c - y*s, y: x*s + y*c }
}

export function release(item, pins, reduced) {
  const pin = pins[0]
  const dx = pin ? (.5-pin.u)*item.w : 0
  const dy = pin ? (.5-pin.v)*item.h : 0
  const offset = rotate(dx, dy, item.a)
  const pivot = { x: item.x-offset.x, y: item.y-offset.y }
  const target = Math.atan2(dx, dy)/rad
  let angle = target + ((item.a-target+540)%360)-180
  let speed = pin ? 0 : (item.a < 0 ? -1 : 1)*38
  let y = item.y, vy = 0
  return dt => {
    if (pin) {
      // Damped pendulum about the surviving tack.
      speed += (-Math.sin((angle-target)*rad)*2400-4*speed)*dt
      angle += speed*dt
      const done = reduced || (Math.abs(angle-target)<.25 && Math.abs(speed)<1)
      if (done) angle = target
      const v = rotate(dx,dy,angle)
      return { x:pivot.x+v.x, y:pivot.y+v.y, a:angle, done }
    }
    vy += 2050*dt
    y += vy*dt
    angle += speed*dt
    const floor = 650 - (item.h*Math.abs(Math.cos(angle*rad))+item.w*Math.abs(Math.sin(angle*rad)))/2
    if (y >= floor || reduced) {
      y = floor
      if (reduced || vy < 100) return { y, a:angle, done:true }
      vy *= -.19
      speed *= -.4
    }
    return { y, a:angle }
  }
}
