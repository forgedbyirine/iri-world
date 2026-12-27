import kibbleUrl from './kibble.wav'
import meowUrl from './meow.wav'

let audio, output, meowBuffer, meow
let recording, noise, latch
let pending = false
let muted = false
let lastTap = -Infinity
const listeners = new Set()
const recent = new Map()

export function onMuteChange(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function allowed(name, gap) {
  const now = performance.now()
  if (muted || now - (recent.get(name) ?? -Infinity) < gap) return false
  recent.set(name, now)
  return true
}

function loadRecording() {
  recording ??= fetch(meowUrl).then(response => {
    if (!response.ok) throw Error('Meow unavailable')
    return response.arrayBuffer()
  }).catch(() => { recording = undefined })
  return recording
}

export function prepareSounds() {
  if (muted || navigator.connection?.saveData) return
  const warm = () => { if (!muted && !document.hidden && !meowBuffer) void loadRecording() }
  if (window.requestIdleCallback) {
    const id = requestIdleCallback(warm)
    return () => cancelIdleCallback(id)
  }
  const timer = setTimeout(warm, 1200)
  return () => clearTimeout(timer)
}

try { muted = localStorage.getItem('iri-world-muted') === 'yes' } catch { /* Storage is optional. */ }

export function effectsMuted() { return muted }

export function muteEffects(value) {
  if (muted === value) return
  muted = value
  if (value) stopCrunch()
  try { localStorage.setItem('iri-world-muted', value ? 'yes' : 'no') } catch { /* Session only. */ }
  if (value && output) {
    // Disconnect even the delayed latch notes so unmuting cannot replay them.
    output.disconnect()
    output = null
    meow?.stop()
    latch = null
  }
  for (const listener of listeners) listener(value)
}

// Only called from interactions. The music player has its own audio path.
function effect(play) {
  if (muted || !window.AudioContext || document.hidden || navigator.userActivation?.hasBeenActive === false) return
  try {
    audio ??= new AudioContext()
    if (audio.state !== 'running') {
      if (navigator.userActivation?.isActive === false) return
      void audio.resume().catch(() => {})
    }
    if (!output) {
      output = audio.createGain()
      output.gain.value = .72
      output.connect(audio.destination)
    }
    play()
  } catch { /* Blocked audio must never interrupt an interaction. */ }
}

export function playLatch(opening) {
  if (!allowed('latch', 100)) return
  effect(() => {
    // A short latch strike, a soft hinge and a lower strike as the door seats.
    latch?.disconnect()
    latch = audio.createGain()
    latch.gain.value = 1.16
    latch.connect(output)
    const start = audio.currentTime
    rustle(1800, 420, .19, .026, .04, latch)
    rustle(520, 190, .29, .033, .17, latch)
    for (const [delay, pitch, volume, length] of [
      [0, 940, .027, .08], [.035, 1580, .016, .14],
      [.08, 248, .014, .29], [opening ? .65 : .74, 134, .045, .14],
      [opening ? .67 : .76, 642, .019, .12],
    ]) {
      const note = audio.createOscillator()
      const envelope = audio.createGain()
      const t = start + delay
      note.type = 'triangle'
      note.frequency.setValueAtTime(pitch, t)
      note.frequency.exponentialRampToValueAtTime(pitch * .85, t + length)
      envelope.gain.setValueAtTime(0, t)
      envelope.gain.linearRampToValueAtTime(volume, t + .004)
      envelope.gain.exponentialRampToValueAtTime(.0001, t + length)
      note.connect(envelope).connect(latch)
      note.start(t)
      note.stop(t + length)
    }
  })
}

function tap(pitch, level, length, delay = 0) {
  const t = audio.currentTime + delay
  const tone = audio.createOscillator(), gain = audio.createGain()
  tone.type = 'triangle'
  tone.frequency.setValueAtTime(pitch,t)
  tone.frequency.exponentialRampToValueAtTime(pitch * .4,t + length)
  gain.gain.setValueAtTime(0,t)
  gain.gain.linearRampToValueAtTime(level,t + .002)
  gain.gain.exponentialRampToValueAtTime(.0001,t + length)
  tone.connect(gain).connect(output)
  tone.start(t)
  tone.stop(t + length)
}

export function playSwitch(on) {
  if (!allowed('switch', 100)) return
  effect(() => {
    const pitch = on ? 1 : .87
    tap(1540 * pitch,.021,.045)
    tap(460 * pitch,.034,.05,.016)
    tap(820 * pitch,.015,.048,.019)
  })
}

export function playButton(event) {
  const button = event.target.closest('button, a[href], [role="button"]')
  if (!event.isTrusted || !button || button.disabled || button.matches('.food-bowl') || button.closest(
    '.sound,.cat,.ball,.g-pin,.g-paper,.g-spare,.cw-cord,.clasp-strap,.decoration-lock,.handle,.inner-close,.locker-close-note,.turn-corner,.g-switch,.ir-player,.ir-pick,.door-decoration,.box-decoration,[aria-disabled="true"]'
  )) return
  if (button.closest('.contact-scene')) {
    return playObject(button.getAttribute('aria-label') === 'Clock' ? 'clock' : 'key')
  }
  const now = performance.now()
  if (now - lastTap < 110) return
  lastTap = now
  effect(() => {
    tap(580,.019,.044)
    tap(1040,.007,.025,.004)
  })
}

// All friction sounds share one short noise sample. Only the envelopes and
// swept filters are per gesture. Web Audio releases the nodes when they end.
function rustle(from, to, length, level, delay = 0, bus = output) {
  if (!noise) {
    noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * .33), audio.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  }
  const t = audio.currentTime + delay
  const source = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain()
  source.buffer = noise
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(from,t)
  filter.frequency.exponentialRampToValueAtTime(to,t + length)
  gain.gain.setValueAtTime(0,t)
  gain.gain.linearRampToValueAtTime(level,t + length*.155)
  gain.gain.linearRampToValueAtTime(level*.32,t + length*.4)
  gain.gain.linearRampToValueAtTime(level*.79,t + length*.58)
  gain.gain.linearRampToValueAtTime(0,t + length)
  source.connect(filter).connect(gain).connect(bus)
  source.start(t,0,length)
}

let biteBuffer, biteLoading, activeBite
let lastSample = -1

export function stopCrunch() {
  if (!activeBite) return
  if (activeBite.buffer) activeBite.stop()
  activeBite = null
}

function loadBites() {
  biteLoading ??= fetch(kibbleUrl)
    .then(r => r.arrayBuffer())
    .then(bytes => audio.decodeAudioData(bytes))
    .catch(() => { biteLoading = null })
  return biteLoading
}

// Unlock mobile audio during the tap, before the walk uses up user activation.
export function prepareCrunch() {
  effect(() => { void loadBites() })
}

async function crunch() {
  if (activeBite || audio.state !== 'running') return
  const source = audio.createBufferSource()
  activeBite = source
  try {
    // Reserve the bite during decoding so an interruption cancels it too.
    biteBuffer ??= await loadBites()
    if (activeBite !== source) return
    if (!biteBuffer || muted || document.hidden || audio.state !== 'running') return stopCrunch()
    const gain = audio.createGain()
    gain.gain.value = .075
    source.buffer = biteBuffer
    source.connect(gain).connect(output)
    source.onended = () => {
      if (activeBite === source) activeBite = null
    }
    // Three equally spaced bites with quiet edges.
    lastSample = (lastSample + 1 + Math.floor(Math.random()*2)) % 3
    source.start(0, lastSample*.4, .4)
  } catch {
    biteLoading = null
    if (activeBite === source) activeBite = null
  }
}

const objects = {
  crunch,
  clock() { tap(870,.019,.027); tap(610,.014,.035,.105) },
  key() { tap(490,.022,.035); rustle(1600,700,.026,.015) },
  lock() { tap(760,.034,.06); tap(1430,.019,.045,.038); rustle(2100,530,.075,.03) },
  box() { rustle(620,270,.26,.046); tap(153,.022,.09,.21) },
  page() { rustle(3200,850,.225,.038) },
  paper() { rustle(1750,820,.145,.024) },
  sticker() { rustle(2400,880,.08,.033); tap(320,.025,.055,.04) },
  pinOut() { rustle(800,2200,.075,.027); tap(1260,.022,.045,.045) },
  pinIn() { tap(510,.035,.075); rustle(1500,440,.064,.03) },
  cord() { rustle(670,1350,.16,.035); tap(720,.03,.055,.11); tap(390,.025,.07,.13) },
}

export function playObject(name) {
  if (allowed(name, name === 'key' ? 85 : 145)) effect(objects[name])
}

export function playPageTurn() { playObject('page') }

async function playMeow(bus) {
  if (pending || meow) return
  pending = true
  try {
    if (!meowBuffer) {
      const bytes = await loadRecording()
      if (!bytes) return
      recording = undefined
      meowBuffer = await audio.decodeAudioData(bytes)
    }
    if (bus !== output || muted || document.hidden || !document.querySelector('.play:not([inert])')) return
    const source = audio.createBufferSource(), gain = audio.createGain()
    source.buffer = meowBuffer
    gain.gain.value = .22
    source.connect(gain).connect(bus)
    source.onended = () => { meow = null }
    source.start()
    meow = source
  } catch { /* Keep petting available offline. */ }
  finally { pending = false }
}

export function playPet(kind) {
  if (!allowed(kind, kind === 'cat' ? 550 : 130)) return
  effect(() => {
    if (kind === 'cat') void playMeow(output)
    else tap(206,.04,.11)
  })
}
