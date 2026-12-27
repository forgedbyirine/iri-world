import { playObject, playPet, prepareCrunch, stopCrunch } from './sound.js'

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
const idleLines = [
  ...messages,
  'Rent? Never heard of it.',
  "She's the designer. I'm the management.",
  "I'm busy doing absolutely nothing.",
  'This is my locker. She just lives here.',
]
const mealLines = [
  "Stop staring. I'm eating.",
  'Finally, some decent service.',
  'I can see the bottom. Emergency.',
  'Compliments to whoever opened the bag.',
]
const sleepyLines = [
  'Being adorable is exhausting.',
  'Five more hours.',
  'Keep it down. I have a nap at three.',
  "I'm resting my judgement.",
]
const playLines = [
  'It moved first.',
  'That ball knows what it did.',
  'I meant to miss.',
  'Fetch? Your turn.',
]
const visitorLines = [
  'Personal space is a suggestion.',
  'You again? Interesting.',
  "Pet me. Actually, don't.",
  'Two pats. Then we renegotiate.',
]

function pose(part, transform) {
  if (part.getAttribute('transform') !== transform) part.setAttribute('transform', transform)
}

// Horizontal distances are in viewport pixels. Joint positions use the cat's SVG units.
export function animateGuardian(root, reduced, box) {
  const cat = root.querySelector('.cat')
  const ball = root.querySelector('.ball')
  const bowl = root.querySelector('.food-bowl')
  const bubble = cat.querySelector('span')
  const parts = Object.fromEntries(['head','tail','pose','trunk','face','head-base','ear','mouth'].map(k => [k, cat.querySelector('.'+k)]))
  const [farHind, nearHind, farFront, nearFront] = cat.querySelectorAll('.limb')
  const legs = [farHind, farFront, nearHind, nearFront]
  const contacts = cat.querySelectorAll('.contacts ellipse')
  const expressionPieces = cat.querySelectorAll('.head [data-rest]')
  const boxLayer = box.parentElement
  const anchor = root.querySelector('.box-anchor')
  let paused = root.inert || document.hidden
  let reaction = 0, eyes = 0, breath = 0
  let restingFace = parts.face.getAttribute('viewBox') === parts.face.dataset.rest
  let twitching = parts.ear.getAttribute('display') !== 'none'
  // These joint weights survive a change of intent. Interrupting a gesture
  // releases the current pose rather than snapping its channels to zero.
  let tap = 0, pounce = 0, yawn = 0
  let boxX, boxLift, nest = 0, gesture = 0, stroke, playStyle
  let nextBlink = 2, twitchAt = 5, strideWeight = 0, affection = false
  const bedStates = new Set(['climbing','peeking','nesting','waking','bedStretch'])
  const events = new AbortController()
  boxLayer.dataset.catInside = 'false'
  const listen = (el, name, fn) => el.addEventListener(name, event => {
    if (paused) return
    fn(event)
    if (reduced) requestFrame()
  }, { signal: events.signal })
  let width, size, radius, x, bx, target, board
  let velocity = 0, roll = 0, stride = 0, direction = 1, turn = 1
  let state = 'guarding', elapsed = 0, duration = 4, arrival = 'idle', chase = 0
  cat.dataset.state = state
  let time = 0, sit = 1, sleep = 0, stretch = 0, gaze = 1
  let mealX, headDip = 0, nextMeal = 45 + Math.random()*60, nextBite = 0, lastBite = 0, cooldown = 0
  const approaching = () => state === 'walking' && arrival === 'eating'
  let open = root.dataset.open === 'true', drag, frame, last = performance.now(), tapped = false
  let reactionTimer, bubbleTimer, dialogueTimer
  let bubbleWidth = 0
  let bubblePending = false
  let lastLine
  function currentLines() {
    if (state==='eating') return mealLines
    if (state==='sleeping' || state==='nesting' || state==='yawning') return sleepyLines
    if (state==='playing' || state==='chasing') return playLines
    if (state==='reacting') return visitorLines
    return idleLines
  }
  function showBubble() {
    if (paused || bubble.hidden || bubblePending || bubble.textContent) return
    bubblePending = true
    clearTimeout(bubbleTimer)
    bubble.dataset.visible = 'false'
    bubbleTimer = setTimeout(() => {
      bubblePending = false
      lastLine = pick(currentLines().filter(line => line !== lastLine))
      bubble.textContent = lastLine
      bubble.dataset.visible = 'true'
      bubbleTimer = setTimeout(() => {
        bubble.dataset.visible = 'false'
        bubbleTimer = setTimeout(() => {
          bubble.textContent = ''
          bubbleWidth = 0
        }, 180)
      }, 3000)
    }, 160)
  }
  function scheduleDialogue(delay = 5200) {
    clearTimeout(dialogueTimer)
    dialogueTimer = setTimeout(() => {
      showBubble()
      scheduleDialogue(9000 + Math.random()*1000)
    }, delay)
  }
  function syncDialogue() {
    clearTimeout(dialogueTimer)
    bubblePending = false
    clearTimeout(bubbleTimer)
    bubble.dataset.visible = 'false'
    bubble.textContent = ''
    bubbleWidth = 0
    if (!paused && !bubble.hidden) scheduleDialogue()
  }
  // Measure after layout, independently of the pose loop and dialogue timers.
  const bubbleSize = new ResizeObserver(([entry]) => {
    if (paused || !bubble.textContent) return
    bubbleWidth = entry.borderBoxSize?.[0]?.inlineSize ?? bubble.offsetWidth
    positionBubble()
  })
  bubbleSize.observe(bubble)
  function positionBubble() {
    if (!bubbleWidth || x == null) return
    const margin = Math.min(bubbleWidth/2+8,width/2)
    bubble.style.left = clamp(x,margin,width-margin)-x+size/2+'px'
  }
  const dialogueChanges = new MutationObserver(syncDialogue)
  dialogueChanges.observe(bubble, { attributes: true, attributeFilter: ['hidden'] })
  syncDialogue()
  function requestFrame() {
    if (!paused && frame == null && width && size && radius) frame = requestAnimationFrame(tick)
  }
  function stopFrame() {
    if (frame != null) cancelAnimationFrame(frame)
    frame = null
  }
  const sound = kind => { if (root.dataset.muted !== 'true') playPet(kind) }
  const limit = value => clamp(value, size/2, width-size/2)
  function measure() {
    if (paused || !root.isConnected || !root.clientWidth) return
    const previousWidth = width
    width = root.clientWidth
    size = cat.offsetWidth
    // The box itself slides during a door transition. Its closed anchor
    // remains stable even when the viewport changes halfway through.
    const bounds = anchor.getBoundingClientRect()
    const rootBounds = root.getBoundingClientRect()
    const dish = bowl.getBoundingClientRect()
    // Stand just outside the rim and reach forward with the head.
    mealX = limit(dish.left-rootBounds.left + dish.width/2 + size*.32)
    boxX = limit(bounds.left-rootBounds.left+bounds.width*.54)

    const floor = cat.offsetTop + cat.offsetHeight
    boxLift = floor - (bounds.top-rootBounds.top) - bounds.height*.84
    radius = ball.offsetWidth/2
    board = root.parentElement.querySelector('.board').getBoundingClientRect().right - rootBounds.left
    const seat = limit(width*.5-size*1.6)
    if (x == null) {
      x = open ? seat : limit(Math.min(width*.47, boxX-size*1.25))
      target = x
      bx = Math.min(width*.68, boxX-bounds.width*.54)
      if (open) enter('sitting')
    } else if (width !== previousWidth) {
      // Keep the same relative floor position on rotation. Never reset an
      // ongoing action because the mobile browser toolbar changed height.
      const ratio = width / previousWidth
      x *= ratio
      target *= ratio
      bx *= ratio
    }
    x = limit(x)
    bx = clamp(bx, radius, width-radius)
    if (bedStates.has(state)) x = boxX
    if (state==='walking' && arrival==='climbing') target = boxX
    if (approaching()) target = mealX
    else if (state==='eating') x = mealX
    else if (open) {
      target = seat
      if (reduced) x = seat
      else if (state==='sitting' && Math.abs(x-seat)>1) walk(seat,'sitting')
    }
    target = limit(target)
    requestFrame()
  }
  const observer = new ResizeObserver(measure)
  observer.observe(root)
  observer.observe(cat)
  observer.observe(anchor)

  function scheduleReactionEnd(seconds) {
    clearTimeout(reactionTimer)
    reactionTimer = setTimeout(() => {
      enter('sitting')
      requestFrame()
    }, seconds*1000)
  }

  function enter(next, seconds = 3) {
    if (state==='eating') stopCrunch()
    if (next==='eating') {
      seconds = 4 + Math.random()*2
      lastBite = -1
      nextBite = .65
      cooldown = performance.now() + (seconds+18)*1000
      nextMeal = time + 65 + Math.random()*85
    }
    if ((next==='climbing' || next==='exiting') && root.dataset.muted !== 'true') playObject('box')
    if (next==='playing') playStyle = pick(['push','kick','pounce'])
    state = next
    elapsed = 0
    duration = seconds
    tapped = false
    cat.dataset.state = next
    if (reduced && next === 'reacting') scheduleReactionEnd(seconds)
    else clearTimeout(reactionTimer)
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
  listen(bowl,'click',() => {
    if (drag || stroke || approaching() || state==='eating' || performance.now()<cooldown) return
    if (root.dataset.muted !== 'true') prepareCrunch()
    walk(mealX,'eating')
  })
  function kick(speed) {
    velocity = reduced ? 0 : speed
    if (reduced) bx = clamp(bx + Math.sign(speed)*size*.6, radius, width-radius)
    sound('ball')
  }
  function pet(stroking = false) {
    if (state === 'reacting') {
      // Stroking and the click generated on release belong to one reaction.
      // Keep its clock, blink phase, dialogue and affection choice intact.
      duration = elapsed + 2.6
      if (reduced) scheduleReactionEnd(2.6)
      if (!stroking && !bubble.textContent && !bubblePending) showBubble()
      return
    }
    if (bedStates.has(state)) {
      if (state==='nesting' || state==='peeking') enter('waking', 1.9)
      return
    }
    affection = !open && !reduced && Math.random()<.36
    enter('reacting', 2.6)
    clearTimeout(dialogueTimer)
    showBubble()
    if (!bubble.hidden) scheduleDialogue(9000 + Math.random()*1000)
  }
  listen(cat,'pointerdown',e => {
    if (!e.isPrimary || e.button !== 0 || stroke || drag) return
    cat.setPointerCapture(e.pointerId)
    stroke = { id:e.pointerId, x:e.clientX }
  })
  listen(cat,'pointermove',e => {
    if (stroke?.id === e.pointerId && Math.abs(e.clientX-stroke.x)>9) {
      pet(true)
      stroke.x = e.clientX
    }
  })
  function endStroke(e) {
    if (stroke?.id === e.pointerId) stroke = undefined
  }
  listen(cat,'pointercancel',endStroke)
  listen(cat,'lostpointercapture',endStroke)
  listen(cat,'click',() => {
    if (paused || drag) return
    sound('cat')
    pet()
  })
  listen(ball, 'pointerdown', e => {
    if (drag || stroke || !e.isPrimary || e.button !== 0) return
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
  function cancelDrag(e) {
    if (drag?.id !== e.pointerId) return
    drag = null
    velocity = 0
  }
  listen(ball,'pointercancel',cancelDrag)
  listen(ball,'lostpointercapture',cancelDrag)
  listen(ball,'click',e => {
    if (!e.detail) {
      kick((bx>width/2 ? -1 : 1)*size*4)
      notice()
    }
  })

  function decide() {
    if (state==='eating') {
      if (open) return walk(width*.5-size*1.6,'sitting')
      return enter('idle', 2+Math.random()*3)
    }
    if (open || reduced) return enter('sitting', 6)
    if (time>=nextMeal && !stroke && !velocity && ['guarding','idle','sitting'].includes(state)
      && x>mealX+size*.15 && bx>mealX+size*.45+radius*.68) return walk(mealX,'eating')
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

  function advance(dt) {
    time += dt
    elapsed += dt
    const unit = size/180
    const lockerOpen = root.dataset.open === 'true'
    if (open !== lockerOpen) {
      open = lockerOpen
      if (nest && root.dataset.muted !== 'true') playObject('box')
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
        if (Math.abs(bx-x)>radius*.3) direction = bx>x ? 1 : -1
        target = limit(bx-direction*(size*.42+radius*.55))
      } else if (Math.abs(target-x)>=1) direction = Math.sign(target-x)
      else if (approaching()) direction = -1
      const distance = target-x
      const speed = approaching() ? Math.min(size*.70, Math.abs(distance)*8) : size*(playing ? 1.5 : .70)
      if (Math.abs(distance)<1 && turn*direction>.95) {
        if (playing) enter('playing', .56)
        else enter(arrival, arrival==='climbing' ? .85 : 2+Math.random()*4)
      } else if (turn*direction>.85) {
        const step = clamp(distance,-speed*dt,speed*dt)
        x += step
        stride += step*direction*Math.PI/(unit*36)
        moving = Math.abs(step)>.01
      }
    } else if (state === 'eating') {
      if (elapsed>=duration) decide()
      else if (elapsed>=nextBite && duration-elapsed>.45) {
        if (root.dataset.muted !== 'true') playObject('crunch')
        lastBite = nextBite
        nextBite += .65+Math.random()*.34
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
    } else if (!drag && elapsed>duration) decide()
    return moving
  }

  function render(dt, moving) {
    const inBox = bedStates.has(state)

    const blend = (a,b,rate=6) => reduced ? b : a+(b-a)*Math.min(1,dt*rate)
    turn += clamp(direction-turn,-dt*6,dt*6)
    reaction = blend(reaction,state==='reacting' ? 1 : 0,14)
    eyes = blend(eyes,state==='reacting' && elapsed>.45 ? 1 : 0,18)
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
    breath += dt*(3+12*reaction)
    const bob = reduced ? 0 : Math.cos(stride*2-.4)*2.3*strideWeight + Math.sin(breath)*1.6*(1-strideWeight)
    const swing = reduced ? 0 : Math.sin(time*1.65)*6
    const pulse = Math.sin(Math.PI*clamp(elapsed/duration,0,1))
    const release = value => reduced ? 0 : Math.max(0, value - dt*6)
    tap = state==='playing' ? pulse : release(tap)
    pounce = state==='playing' && playStyle==='pounce' ? tap : release(pounce)
    yawn = state==='yawning' || state==='waking' ? pulse : release(yawn)
    const leap = Math.sin(nest*Math.PI)*size*.52 + size*.15*pounce
    if ((cat.dataset.inside==='true') !== (nest>.48)) {
      cat.dataset.inside = nest>.48
      boxLayer.dataset.catInside = String(nest>.48)
    }
    // Ease out of a bite even when play or petting interrupts the meal.
    const eating = state==='eating'
    if (eating) {
      const progress = clamp(Math.min(elapsed, duration-elapsed)/.55,0,1)
      headDip = progress*progress*(3-2*progress)
    } else {
      headDip = Math.max(0, headDip-dt*4)
    }
    const flip = turn<0 ? -1 : 1
    // Mirror the same artwork, but carry joint centres through the spine.
    // Previously the sign switch teleported every off-centre joint at once.
    const side = Math.abs(turn)
    const scale = .74+.26*side
    const project = localX => 90 + (localX-90)*side
    pose(parts.pose,`translate(90 0) scale(${flip*scale} 1) translate(-90 0)`)
    pose(parts.tail,`translate(${project(64+nest*12)} ${92+sleep*21+sit*19}) rotate(${(28+swing*(1-.8*sleep)+8*Math.sin(stride-.6)*strideWeight-sit*31-sleep*25)*side}) scale(${(.83-.23*nest)*side} .96)`)
    pose(parts.trunk,`translate(90 ${86+bob+sit*4+sleep*24+6*headDip}) rotate(${(stretch*24-sit*29+17*headDip)*side}) scale(${1-.24*sit} ${1+.31*sit-.29*sleep}) translate(-90 -86)`)
    legs.forEach((leg,i) => {
      const front = i%2
      // During stance the paw travels back exactly as far as the body advances.
      const phase = ((stride+(i===0||i===3 ? 0 : Math.PI)+front*.32)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)
      const stepX = phase < Math.PI ? -18*Math.cos(phase) : 18-36*(phase/Math.PI-1)
      const reach = side*(strideWeight*stepX + front*stretch*27 + (i===3 ? 62*tap : 0))
      const lift = strideWeight*Math.max(0,Math.sin(phase))*13+(i===3 ? 18*tap : 0)
      const hip = project((front ? 116-9*headDip : 60)+(front ? -14:10)*sit+(i<2 ? 8:-7)
        + (front ? (i<2 ? 7 : -7)*sit : 0)) + flip*(i<2 ? 9 : -9)*(1-side)
      const length = 42-(front ? stretch*21 : sit*17)-sleep*23
      const paw = i===3 ? gesture : 0
      const angle = paw*(171+Math.sin(time*9)*6)
      const groomingLift = 1-.46*paw
      const floor = i<2 ? 139 : 142
      pose(leg,`translate(${hip} ${floor-length}) rotate(${angle}) matrix(1 0 ${reach/48} ${groomingLift*(length-lift)/48} 0 0)`)
      pose(contacts[i],`translate(${hip+reach+(front?0:9*side)} ${floor-1})`)
      contacts[i].style.opacity = (1-paw)*Math.max(0,1-lift/15-leap/12)
    })
    const nod = gesture*(8+Math.sin(time*9)*5)
    const biteDistance = Math.min(elapsed-lastBite, nextBite<duration-.45 ? nextBite-elapsed : Infinity)
    const chew = eating && !reduced ? Math.cos(clamp(biteDistance,0,.3)*Math.PI/.6)**2 : 0
    const dip = headDip*(44+4*chew)
    pose(parts.head,`translate(${project(122-sit*19-sleep*12+(1-gaze)*5+16*headDip)} ${58+bob-sit*6+stretch*38+sleep*40+tap*10+nod+dip}) rotate(${side*(-10*reaction+(1-reaction)*(stretch*16-yawn*13+sleep*17-nod+(1-gaze)*6+12*headDip))})`)
    if (time>nextBlink+.19) nextBlink = time+2+Math.random()*5
    if (time>twitchAt+.32) twitchAt = time+3+Math.random()*6
    const twitch = reduced ? 0 : Math.sin(clamp((time-twitchAt)/.32,0,1)*Math.PI)
    // During a twitch, partition the current expression into two pieces.
    // Fix the shared edge in place while the tip follows the original arc.
    const activeTip = twitch > .01
    if (activeTip !== twitching) {
      twitching = activeTip
      if (twitching) parts['head-base'].setAttribute('clip-path', 'url(#cat-without-tip)')
      else parts['head-base'].removeAttribute('clip-path')
      parts.ear.setAttribute('display', twitching ? 'inline' : 'none')
    }
    if (twitching) {
      const dx = Math.sin(14 * twitch * Math.PI / 180)
      const dy = -.1 * twitch
      pose(parts.ear, `matrix(${1+dx/2} ${dy/2} ${dx} ${1+dy} ${43*dx} ${43*dy})`)
    }
    const blink = reduced ? 0 : clamp(1-Math.abs(time-nextBlink-.095)/.095,0,1)
    const closed = Math.max(blink,sleep,yawn,gesture,eyes)
    // Switch both crops in the same paint. Blending two heads exposes
    // the trunk through the forehead, even at complementary opacities.
    const useRest = closed >= (restingFace ? .45 : .5)
    if (useRest !== restingFace) {
      restingFace = useRest
      for (const piece of expressionPieces) {
        piece.setAttribute('viewBox', useRest ? piece.dataset.rest : piece.dataset.awake)
      }
    }
    pose(parts.mouth,`translate(0 11) scale(1 ${yawn}) translate(0 -8)`)
    cat.style.transform = `translate(${x-size/2}px,${-leap-nest*boxLift}px)`
    positionBubble()
    ball.style.transform = 'translateX('+(bx-radius)+'px)'
    ball.firstElementChild.style.transform = 'rotate('+roll+'rad)'
  }

  function tick(now) {
    frame = null
    if (paused || !width || !size || !radius) return
    const dt = clamp((now-last)/1000,0,.05)
    last = now
    const moving = advance(dt)
    render(dt, moving)
    if (!reduced || state==='walking' || state==='eating' || headDip>.001) requestFrame()
  }
  function visibility() {
    const hidden = document.hidden || root.inert
    if (hidden || root.dataset.muted==='true') stopCrunch()
    if (hidden === paused) {
      if (reduced && !hidden) requestFrame()
      return
    }
    paused = hidden
    stopFrame()
    clearTimeout(reactionTimer)
    syncDialogue()
    if (drag) velocity = 0
    stroke = drag = null
    if (paused) return
    if (reduced && state === 'reacting') enter('sitting')
    measure()
    stopFrame()
    last = performance.now()
    tick(last)
  }
  const changes = new MutationObserver(visibility)
  changes.observe(root, { attributes:true, attributeFilter:['inert','data-open','data-muted'] })
  document.addEventListener('visibilitychange',visibility)
  // Establish every SVG joint before the first paint, including reduced motion.
  measure()
  stopFrame()
  tick(last)
  return () => {
    paused = true
    stopCrunch()
    document.removeEventListener('visibilitychange',visibility)
    changes.disconnect()
    bubbleSize.disconnect()
    dialogueChanges.disconnect()
    clearTimeout(reactionTimer)
    clearTimeout(bubbleTimer)
    clearTimeout(dialogueTimer)
    events.abort()
    observer.disconnect()
    stopFrame()
  }
}


