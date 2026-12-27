import { drag } from '../diary/gestures'

export const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
export const rad = Math.PI / 180

export function rotate(x, y, angle) {
  const c = Math.cos(angle * rad), s = Math.sin(angle * rad)
  return { x: x*c - y*s, y: x*s + y*c }
}

// Touch uses the native horizontal scroller. Mouse users can pan the same
// viewport from the cork without changing the position of any decoration.
export function panBoard(event) {
  const node=event.currentTarget
  if(event.pointerType!=='mouse' || node.scrollWidth<=node.clientWidth ||
    event.target.closest('button,.g-piece,.g-ledge')) return
  const start=node.scrollLeft
  drag(event,({dx})=>{ node.scrollLeft=start-dx },()=>{})
}

// Keep pointer samples out of React. Read board bounds once per painted frame
// so native scrolling and responsive layout changes stay in board coordinates.
export function trackBoard(event,board,paint,finish) {
  const scroller=board.closest('.g-scroll')
  let frame, latest, moved=false, stopped=false
  function point({x,y}) {
    const rect=board.getBoundingClientRect()
    const scale=rect.width/1100
    return {x:(x-rect.left)/scale,y:(y-rect.top)/scale,scale,moved}
  }
  let lastFrame
  function draw(now) {
    frame=null
    const edge=latest.x<32?-1:latest.x>scroller.clientWidth-32?1:0
    if(edge) {
      const before=scroller.scrollLeft
      const dt=lastFrame==null?16:Math.min(32,now-lastFrame)
      scroller.scrollLeft+=edge*dt*.36
      if(before!==scroller.scrollLeft) frame=requestAnimationFrame(draw)
    }
    lastFrame=now
    paint(point(latest))
  }
  function cancel() {
    stopped=true
    cancelAnimationFrame(frame)
    delete scroller.dataset.dragging
  }
  scroller.dataset.dragging=''
  drag(event,sample=>{
    if(stopped || (!moved && Math.hypot(sample.dx,sample.dy)<3)) return
    moved=true
    latest=sample
    if(frame==null) frame=requestAnimationFrame(draw)
  },(sample,cancelled)=>{
    if(stopped) return
    cancel()
    moved ||= Math.hypot(sample.dx,sample.dy)>=3
    const final=cancelled?null:point(sample)
    paint(null)
    finish(final,cancelled)
  })
  return {cancel}
}
