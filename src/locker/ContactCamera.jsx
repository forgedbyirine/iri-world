import { useEffect, useRef, useState } from 'react'
import { phoneGlass } from './contactRegion'

export default function ContactCamera() {
  const video = useRef(null)
  const [front, setFront] = useState(true)
  const [photo, setPhoto] = useState(null)
  const [status, setStatus] = useState('Opening camera…')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (photo) return
    const player = video.current
    let stream, closed = false
    function stop() { stream?.getTracks().forEach(track => track.stop()) }
    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus(window.isSecureContext ? 'This browser doesn’t support camera access.' : 'Open this page over HTTPS to use the camera.')
        return
      }
      try {
        const facingMode = front ? { ideal: 'user' } : { exact: 'environment' }
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode, width: { ideal: 1920 }, height: { ideal: 1080 } },
        })
        if (closed) return stop()
        player.srcObject = stream
        await player.play()
        if (!closed) setStatus('')
      } catch (error) {
        stop()
        if (closed) return
        if (error.name === 'NotAllowedError') {
          setStatus('Camera access blocked. Allow camera access in site settings, then retry.')
        } else if (error.name === 'NotReadableError') {
          setStatus('Camera busy. Close other camera apps and retry.')
        } else {
          setStatus(front ? 'Camera unavailable. Check your device and retry.' : 'Rear camera unavailable. Switch back to the front camera.')
        }
      }
    }
    start()
    return () => { closed = true; stop(); player.srcObject = null }
  }, [front, photo, retry])

  useEffect(() => {
    if (photo) return () => URL.revokeObjectURL(photo.url)
  }, [photo])

  function capture() {
    const player = video.current
    if (!player.videoWidth || !player.videoHeight) return setStatus('Camera isn’t ready. Please retry.')
    // Match the visible object-fit cover crop, including the selfie mirror.
    const ratio = player.clientWidth / player.clientHeight
    const w = Math.min(player.videoWidth, player.videoHeight * ratio)
    const h = w / ratio
    const frame = document.createElement('canvas')
    frame.width = Math.round(w)
    frame.height = Math.round(h)
    const ctx = frame.getContext('2d')
    if (front) ctx.setTransform(-1, 0, 0, 1, frame.width, 0)
    ctx.drawImage(player, (player.videoWidth-w)/2, (player.videoHeight-h)/2,
      w, h, 0, 0, frame.width, frame.height)
    setStatus('Saving preview…')
    frame.toBlob(blob => {
      if (!player.isConnected) return
      if (!blob) return setStatus('Couldn’t capture photo. Try again.')
      setStatus('')
      setPhoto({ blob, url: URL.createObjectURL(blob) })
    }, 'image/jpeg', .9)
  }

  return <div className="contact-camera" style={phoneGlass}>
    {photo ? <img src={photo.url} alt="Photo preview" /> :
      <video ref={video} muted playsInline autoPlay style={{ transform: front ? 'scaleX(-1)' : undefined }} />}
    {photo ? <div className="camera-preview">
      <p role="status">Photo preview</p>
      <div className="camera-tools">
        <button type="button" onClick={() => { setStatus('Opening camera…'); setPhoto(null) }}>Retake</button>
        <a download="iri-world.jpg" href={photo.url}>Save</a>
        <button type="button" className="camera-send" disabled>Send ↗</button>
      </div>
    </div> : <>
      {status && <p role="status">{status}
        {!status.endsWith('…') && <button onClick={() => { setStatus('Opening camera…'); setRetry(retry+1) }}>Retry</button>}
      </p>}
      <div className="camera-tools">
        <button className="camera-shutter" aria-label="Take photo" disabled={!!status} onClick={capture} />
        <button className="camera-flip" disabled={status === 'Saving preview…'} aria-label={front ? 'Use rear camera' : 'Use front camera'}
          onClick={() => { setStatus('Opening camera…'); setFront(!front) }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 11a9 9 0 0 1 16-5l2 3m0-6v6h-6M21 13a9 9 0 0 1-16 5l-2-3m0 6v-6h6" />
          </svg>
        </button>
      </div>
    </>}
  </div>
}

