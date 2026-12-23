import { playPet } from './sound.js'

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const pick = values => values[Math.floor(Math.random() * values.length)]
const messages = [
  "Oh, you're still here?",
  'Professional snooper, I see.',
  'My locker. My rules.',
  "Don't mind me. I'm supervising.",
  'You better have snacks.',
  'Human, behave.',
  'Nothing suspicious here. Probably.',
  "I'm the main character, obviously.",
]
function pose(part, transform) {
  if (part.getAttribute('transform') !== transform) part.setAttribute('transform', transform)
}

// Horizontal distances are in viewport pixels. Joint positions use the cat's SVG units.
export function animateGuardian(root, reduced, box) {
  const cat = root.querySelector('.cat')
  const ball = root.querySelector('.ball')
  const bubble = cat.querySelector('span')
  const parts = Object.fromEntries(['head','tail','pose','trunk','face','rest-face','ear','mouth'].map(k => [k, cat.querySelector('.'+k)]))
  const [farHind, nearHind, farFront, nearFront] = cat.querySelectorAll('.limb')
  const legs = [farHind, farFront, nearHind, nearFront]
  const contacts = cat.querySelectorAll('.contacts ellipse')
  const boxLayer = box.parentElement
  let boxX, boxLift, nest = 0, gesture = 0, stroke, playStyle
  let nextBlink = 2, twitchAt = 5, strideWeight = 0, affection = false
  const bedStates = new Set(['climbing','peeking','nesting','waking','bedStretch'])
  const events = new AbortController()
  boxLayer.dataset.catInside = 'false'
  const listen = (el, name, fn) => el.addEventListener(name, event => {
    fn(event)
    if (reduced) redraw()
  }, { signal: events.signal })
  let width, size, radius, x, bx, target, board
  let velocity = 0, roll = 0, stride = 0, direction = 1, turn = 1
  let state = 'guarding', elapsed = 0, duration = 4, arrival = 'idle', chase = 0
  cat.dataset.state = state
  let time = 0, sit = 1, sleep = 0, stretch = 0, gaze = 1
  let open = false, drag, frame, last = performance.now(), tapped = false
  let reactionTimer, bubbleTimer, dialogueTimer
  let bubbleWidth = 0
  function showBubble(text, duration = 2800) {
    if (bubble.hidden) return
    clearTimeout(bubbleTimer)
    bubble.dataset.visible = 'false'
    bubbleTimer = setTimeout(() => {
      bubble.textContent = text
      bubbleWidth = bubble.offsetWidth
      bubble.dataset.visible = 'true'
      bubbleTimer = setTimeout(() => {
        bubble.dataset.visible = 'false'
        bubbleTimer = setTimeout(() => {
          bubble.textContent = ''
          bubbleWidth = 0
        }, 180)
      }, duration)
    }, 160)
  }
  function scheduleDialogue(delay = 5200) {
    dialogueTimer = setTimeout(() => {
      showBubble(pick(messages), 3000)
      scheduleDialogue(11000)
    }, delay)
  }
  function syncDialogue() {
    clearTimeout(dialogueTimer)
    clearTimeout(bubbleTimer)
    bubble.dataset.visible = 'false'
    bubble.textContent = ''
    bubbleWidth = 0
    if (!bubble.hidden) scheduleDialogue()
  }
  const dialogueChanges = new MutationObserver(syncDialogue)
  dialogueChanges.observe(bubble, { attributes: true, attributeFilter: ['hidden'] })
  syncDialogue()
  function redraw() {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(tick)
  }
  const sound = kind => { if (root.dataset.muted !== 'true') playPet(kind) }
  const limit = value => clamp(value, size/2, width-size/2)
  function measure() {
    if (!root.isConnected) return
    width = root.clientWidth
    size = cat.offsetWidth
    const bounds = box.getBoundingClientRect()
    const rootBounds = root.getBoundingClientRect()
    boxX = limit(bounds.left-rootBounds.left+bounds.width*.54)

    boxLift = root.clientHeight*.8 - (bounds.top-rootBounds.top) - bounds.height*.84
    if (nest || (state==='walking' && arrival==='climbing')) target = boxX
    radius = ball.offsetWidth/2
    board = root.parentElement.querySelector('.board').getBoundingClientRect().right
    // A stationary cat cannot walk clear of the lock after a viewport change.
    if (x == null || (reduced && !open)) x = Math.min(width*.47, boxX-size*1.25)
    x = limit(x)
    if (open) target = limit(width*.5-size*1.6)
    target = limit(target ?? x)
    bx = clamp(bx ?? Math.min(width*.68, boxX-bounds.width*.54), radius, width-radius)
    if (reduced) redraw()
  }
  const observer = new ResizeObserver(measure)
  observer.observe(root)
  measure()


  function enter(next, seconds = 3) {
    if (next==='playing') playStyle = pick(['push','kick','pounce'])
    state = next
    elapsed = 0
    duration = seconds
    tapped = false
    cat.dataset.state = next
    if (reduced) {
      clearTimeout(reactionTimer)
      if (next === 'reacting') reactionTimer = setTimeout(() => {
        enter('sitting')
        redraw()
      }, seconds*1000)
    }
  }
  function walk(to, then) {
    const destination = limit(to)
    if (state === 'walking' && arrival === then && Math.abs(target-destination)<1) return
    target = destination
    arrival = then
    enter('walking')
  }
  function notice() {
    if (!open && !reduced) {
      chase = 1 + Math.floor(Math.random()*3)
      enter('chasing')
    }
  }
  function kick(speed) {
    velocity = reduced ? 0 : speed
    if (reduced) bx = clamp(bx + Math.sign(speed)*size*.6, radius, width-radius)
    sound('ball')
  }
  function pet() {
    if (bedStates.has(state)) {
      if (state==='nesting' || state==='peeking') enter('waking', 1.9)
      return
    }
    affection = !open && !reduced && Math.random()<.36
    enter('reacting', 2.6)
    showBubble(pick(messages), 3000)
  }
  listen(cat,'pointerdown',e => {
    cat.setPointerCapture(e.pointerId)
    stroke = e.clientX
  })
  listen(cat,'pointermove',e => {
    if (stroke !== undefined && Math.abs(e.clientX-stroke)>9) {
      if (state!=='reacting') pet()
      if (state==='reacting') elapsed = 0
      stroke = e.clientX
    }
  })
  listen(cat,'lostpointercapture',() => { stroke = undefined })
  listen(cat,'click',() => {
    sound('cat')
    if (state!=='reacting' || elapsed>.3) pet()
  })
  listen(ball, 'pointerdown', e => {
    if (drag || e.button !== 0) return
    ball.setPointerCapture(e.pointerId)
    velocity = 0
    drag = { id:e.pointerId, start:e.clientX, last:e.clientX, time:e.timeStamp, moved:false }
    if (!open) enter('idle')
  })
  listen(ball, 'pointermove', e => {
    if (drag?.id !== e.pointerId) return
    const delta = e.clientX-drag.last
    drag.moved ||= Math.abs(e.clientX-drag.start)>4
    velocity = clamp(delta*1000/Math.max(12,e.timeStamp-drag.time), -950, 950)
    bx += delta
    roll += delta/(radius*.67)
    drag.last = e.clientX
    drag.time = e.timeStamp
  })
  function release(e) {
    if (drag?.id !== e.pointerId) return
    const speed = drag.moved ? (e.timeStamp-drag.time>110 ? 0 : velocity) : (bx>width/2 ? -1 : 1)*size*4
    drag = null
    kick(speed)
    notice()
  }
  listen(ball,'pointerup',release)
  listen(ball,'pointercancel',() => { drag = null; velocity = 0 })
  listen(ball,'click',e => {
    if (!e.detail) {
      kick((bx>width/2 ? -1 : 1)*size*4)
      notice()
    }
  })

  function decide() {
    if (open || reduced) return enter('sitting', 6)
    if (state === 'sleeping') return enter('yawning', 1.7)
    if (state === 'yawning') return enter('stretching', 2.2)
    if (state === 'reacting' && affection) return enter('stretching', 2)
    if (state === 'climbing') {
      direction = -1
      return enter('peeking', 2.5)
    }
    if (state === 'peeking') return enter('nesting', 7+Math.random()*8)
    if (state === 'nesting') return enter('waking', 1.9)
    if (state === 'waking') return enter('bedStretch', 1.7)
    if (state === 'bedStretch') return enter('exiting', .8)
    if (state === 'exiting') return walk(width*.5,'guarding')
    switch (pick(['guard','board','patrol','patrol','play','rest','stretch','box','groom','guard'])) {
      case 'box': return walk(boxX,'climbing')
      case 'groom': return enter('grooming',3)
      case 'guard': return walk(width*.5,'guarding')
      case 'board': return walk(board+size*.4,'sitting')
      case 'patrol': return walk(x>width/2 ? width*.12 : width*.88,'idle')
      case 'play': return notice()
      case 'rest': return enter('sleeping', 5+Math.random()*5)
      default: enter('stretching', 2)
    }
  }

  function tick(now) {
    const dt = clamp((now-last)/1000,0,.05)
    last = now
    time += dt
    elapsed += dt
    const unit = size/180
    const lockerOpen = root.dataset.open === 'true'
    if (open !== lockerOpen) {
      open = lockerOpen
      if (open) {
        walk(width*.5-size*1.6,'sitting')
        if (reduced) { x = target; enter('sitting') }
      } else if (reduced) enter('guarding')
      else walk(width*.5,'guarding')
    }
    if (!drag) {
      bx += velocity*dt
      roll += velocity*dt/(radius*.67)
      velocity *= Math.exp(-1.55*dt)
      if (Math.abs(velocity)<2) velocity = 0
    }
    if (bx < radius || bx > width-radius) {
      bx = clamp(bx,radius,width-radius)
      velocity *= -.48
    }
    let moving = false
    const inBox = bedStates.has(state)
    nest = clamp(nest + (inBox ? 1 : -1)*dt*1.3,0,1)
    if (nest>.01 && !inBox && state!=='exiting') {
      elapsed = 0
    } else if (state === 'walking' || state === 'chasing') {
      const playing = state === 'chasing'
      if (playing) {
        direction = bx>x ? 1 : -1
        target = limit(bx-direction*(size*.42+radius*.55))
      } else if (Math.abs(target-x)>1) direction = Math.sign(target-x)
      const distance = target-x
      const speed = size*(playing ? 1.5 : .70)
      if (Math.abs(distance)<1 && turn*direction>.95) {
        if (playing) enter('playing', .56)
        else enter(arrival, arrival==='climbing' ? .85 : 2+Math.random()*4)
      } else if (turn*direction>.85) {
        const step = clamp(distance,-speed*dt,speed*dt)
        x += step
        stride += step*direction*Math.PI/(unit*36)
        moving = Math.abs(step)>.01
      }
    } else if (state === 'playing') {
      if (!tapped && elapsed>.22) {
        tapped = true
        if (Math.abs(bx-x)<size*.68 && !drag) kick(direction*size*(playStyle==='push' ? .85 : 2+Math.random()*1.4))
      }
      if (elapsed>duration) {
        if (--chase>0) enter('chasing')
        else if (Math.random()<.32) walk(boxX,'climbing')
        else walk(width*.5,'guarding')
      }
    } else if (elapsed>duration) decide()

    const blend = (a,b,rate=6) => reduced ? b : a+(b-a)*Math.min(1,dt*rate)
    turn += clamp(direction-turn,-dt*6,dt*6)
    const grooming = state==='grooming'
    const inBed = state==='nesting'
    const resting = grooming || inBox || ['sitting','guarding','reacting','yawning'].includes(state)
    gesture = blend(gesture,grooming && elapsed>.35 && elapsed<duration-.36 ? 1 : 0,10)
    sit = blend(sit,resting && !inBed && state!=='bedStretch' ? 1 : 0)
    sleep = blend(sleep,state==='sleeping' || state==='nesting' ? 1 : 0)
    stretch = blend(stretch,['stretching','bedStretch'].includes(state) ? Math.sin(Math.PI*elapsed/duration) : 0)
    const watching = open && state==='sitting' && (drag || Math.abs(velocity)>5)
    gaze = blend(gaze,watching ? 1-direction*Math.sign(bx-x) : resting || state==='idle' || Math.abs(turn)<.9 ? 1 : 0)
    strideWeight = blend(strideWeight,moving ? 1 : 0,14)
    const bob = reduced ? 0 : moving ? Math.cos(stride*2-.4)*2.3 : Math.sin(time*(state==='reacting'?15:3))*1.6
    const swing = reduced ? 0 : Math.sin(time*1.65)*6
    const tap = state==='playing' ? Math.sin(Math.PI*elapsed/duration) : 0
    const leap = Math.sin(nest*Math.PI)*size*.52 + (playStyle==='pounce' ? size*.15*tap : 0)
    if ((cat.dataset.inside==='true') !== (nest>.48)) {
      cat.dataset.inside = nest>.48
      boxLayer.dataset.catInside = String(nest>.48)
    }
    const yawn = state==='yawning' || state==='waking' ? Math.sin(Math.PI*elapsed/duration) : 0
    const flip = turn<0 ? -1 : 1
    const scale = .74+.26*Math.abs(turn)
    pose(parts.pose,`translate(90 0) scale(${flip*scale} 1) translate(-90 0)`)
    pose(parts.tail,`translate(${64+nest*12} ${92+sleep*21+sit*19}) rotate(${28+swing*(1-.8*sleep)+8*Math.sin(stride-.6)*strideWeight-sit*31-sleep*25}) scale(${.83-.23*nest} .96)`)
    pose(parts.trunk,`translate(90 ${86+bob+sit*4+sleep*24}) rotate(${stretch*24-sit*29}) scale(${1-.24*sit} ${1+.31*sit-.29*sleep}) translate(-90 -86)`)
    legs.forEach((leg,i) => {
      const front = i%2
      // During stance the paw travels back exactly as far as the body advances.
      const phase = (stride+(i===0||i===3 ? 0 : Math.PI)+front*.32)%(2*Math.PI)
      const stepX = phase < Math.PI ? -18*Math.cos(phase) : 18-36*(phase/Math.PI-1)
      const reach = strideWeight*stepX + front*stretch*27 + (i===3 ? 62*tap : 0)
      const lift = strideWeight*Math.max(0,Math.sin(phase))*13+(i===3 ? 18*tap : 0)
      const hip = (front ? 116 : 60)+(front ? -14:10)*sit+(i<2 ? 8:-7)
        + (front ? (i<2 ? 7 : -7)*sit : 0)
      const length = 42-(front ? stretch*21 : sit*17)-sleep*23
      const paw = i===3 ? gesture : 0
      const angle = paw*(171+Math.sin(time*9)*6)
      const groomingLift = grooming ? 1-.46*paw : 1
      const floor = i<2 ? 139 : 142
      pose(leg,`translate(${hip} ${floor-length}) rotate(${angle}) matrix(1 0 ${reach/48} ${groomingLift*(length-lift)/48} 0 0)`)
      pose(contacts[i],`translate(${hip+reach+(front?0:9)} ${floor-1})`)
      contacts[i].style.opacity = (1-paw)*Math.max(0,1-lift/15-leap/12)
    })
    const nod = grooming ? gesture*(8+Math.sin(time*9)*5) : 0
    pose(parts.head,`translate(${122-sit*19-sleep*12+(1-gaze)*5} ${58+bob-sit*6+stretch*38+sleep*40+tap*10+nod}) rotate(${state==='reacting' ? -10 : stretch*16-yawn*13+sleep*17-nod+(1-gaze)*6})`)
    if (time>nextBlink+.19) nextBlink = time+2+Math.random()*5
    if (time>twitchAt+.32) twitchAt = time+3+Math.random()*6
    const twitch = reduced ? 0 : Math.sin(clamp((time-twitchAt)/.32,0,1)*Math.PI)
    pose(parts.ear,`rotate(${-14*twitch} -28 -25)`)
    parts.ear.style.opacity = twitch>0.01 ? 1 : 0
    const blink = reduced ? 0 : clamp(1-Math.abs(time-nextBlink-.095)/.095,0,1)
    const closed = Math.max(blink,sleep,yawn,gesture,state==='reacting' && elapsed>.45 ? 1 : 0)
    parts.face.style.opacity = 1-closed
    parts['rest-face'].style.opacity = closed
    pose(parts.mouth,`translate(0 11) scale(1 ${yawn}) translate(0 -8)`)
    cat.style.transform = `translate(${x-size/2}px,${-leap-nest*boxLift}px)`
    const minCenter = Math.min(bubbleWidth/2+8,width/2)
    const maxCenter = Math.max(width-bubbleWidth/2-8,width/2)
    bubble.style.left = clamp(x,minCenter,maxCenter)-x+size/2+'px'
    ball.style.transform = 'translateX('+(bx-radius)+'px)'
    ball.firstElementChild.style.transform = 'rotate('+roll+'rad)'
    if (!reduced) frame = requestAnimationFrame(tick)
  }
  const changes = new MutationObserver(redraw)
  if (reduced) changes.observe(root, { attributes:true, attributeFilter:['data-open'] })
  redraw()
  return () => {
    changes.disconnect()
    dialogueChanges.disconnect()
    clearTimeout(reactionTimer)
    clearTimeout(bubbleTimer)
    clearTimeout(dialogueTimer)
    events.abort()
    observer.disconnect()
    cancelAnimationFrame(frame)
  }
}


