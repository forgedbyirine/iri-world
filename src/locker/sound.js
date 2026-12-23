import meowUrl from './meow.wav'

let audio, output, meowBuffer, meow
let pending = false
let muted = false
let lastTap = -Infinity
try { muted = localStorage.getItem('iri-world-muted') === 'yes' } catch { /* Storage is optional. */ }

export function effectsMuted() { return muted }

export function muteEffects(value) {
  muted = value
  try { localStorage.setItem('iri-world-muted', value ? 'yes' : 'no') } catch { /* Session only. */ }
  if (value && output) {
    // Disconnect even the delayed latch notes so unmuting cannot replay them.
    output.disconnect()
    output = null
    meow?.stop()
  }
}

// Only called from interactions. The music player has its own audio path.
function effect(play) {
  if (muted || !window.AudioContext) return
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume().catch(() => {})
    if (!output) {
      output = audio.createGain()
      output.gain.value = .72
      output.connect(audio.destination)
    }
    play()
  } catch { /* Blocked audio must never interrupt an interaction. */ }
}

export function playLatch(opening) {
  effect(() => {
    // A short latch strike, a soft hinge and a lower strike as the door seats.
    const start = audio.currentTime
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
      note.connect(envelope).connect(output)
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
  effect(() => {
    const pitch = on ? 1 : .87
    tap(1540 * pitch,.021,.045)
    tap(460 * pitch,.034,.05,.016)
    tap(820 * pitch,.015,.048,.019)
  })
}

export function playButton(event) {
  const button = event.target.closest('button, a[href], [role="button"]')
  if (!event.isTrusted || !button || button.disabled || button.closest(
    '.sound,.cat,.ball,.handle,.inner-close,.locker-close-note,.turn-corner,.g-switch,.ir-player,.ir-pick,.door-decoration,.box-decoration,[aria-disabled="true"]'
  )) return
  const now = performance.now()
  if (now - lastTap < 110) return
  lastTap = now
  effect(() => {
    tap(580,.019,.044)
    tap(1040,.007,.025,.004)
  })
}

export function playPageTurn() {
  effect(() => {
    const t = audio.currentTime
    const paper = audio.createBuffer(1, Math.ceil(audio.sampleRate * .23), audio.sampleRate)
    const samples = paper.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    const source = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain()
    source.buffer = paper
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(3200,t)
    filter.frequency.exponentialRampToValueAtTime(850,t + .22)
    gain.gain.setValueAtTime(0,t)
    gain.gain.linearRampToValueAtTime(.038,t + .035)
    gain.gain.linearRampToValueAtTime(.012,t + .09)
    gain.gain.linearRampToValueAtTime(.03,t + .13)
    gain.gain.linearRampToValueAtTime(0,t + .225)
    source.connect(filter).connect(gain).connect(output)
    source.start(t)
  })
}

async function playMeow(bus) {
  if (pending || meow) return
  pending = true
  try {
    if (!meowBuffer) {
      const response = await fetch(meowUrl)
      if (!response.ok) return
      meowBuffer = await audio.decodeAudioData(await response.arrayBuffer())
    }
    if (bus !== output || muted) return
    const source = audio.createBufferSource(), gain = audio.createGain()
    source.buffer = meowBuffer
    gain.gain.value = .19
    source.connect(gain).connect(bus)
    source.onended = () => { meow = null }
    source.start()
    meow = source
  } catch { /* Keep petting available offline. */ }
  finally { pending = false }
}

export function playPet(kind) {
  effect(() => {
    if (kind === 'cat') void playMeow(output)
    else tap(206,.04,.11)
  })
}
