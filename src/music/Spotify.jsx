import { useEffect, useEffectEvent, useRef } from 'react'
import { effectsMuted } from '../locker/sound'
import { spotifyItem } from './collection'

let api
function spotify() {
  if (api) return api
  api = new Promise((resolve,reject) => {
    const script = document.createElement('script')
    script.src = 'https://open.spotify.com/embed/iframe-api/v1'
    script.async = true
    const fail = () => { script.remove(); api = null; reject(new Error('Spotify unavailable')) }
    const timeout = setTimeout(fail,15000)
    window.onSpotifyIframeApiReady = value => { clearTimeout(timeout); resolve(value) }
    script.onerror = () => { clearTimeout(timeout); fail() }
    document.body.append(script)
  })
  return api
}

export default function Spotify({ source, controller, update, ready, failed, ended }) {
  const finish=useEffectEvent(ended)
  const host = useRef(null)
  useEffect(() => {
    const node = host.current
    let disposed = false
    let instance
    const timeout = setTimeout(() => { if (!disposed) failed(true) },20000)
    const [,type,id] = spotifyItem(source)
    spotify().then(api => {
      if (disposed) return
      const target = document.createElement('div')
      node.replaceChildren(target)
      api.createController(target, {uri:'spotify:' + type + ':' + id,width:'100%',height:'100%'}, player => {
        if (disposed) return player.destroy()
        instance = player
        player.addListener('ready', () => {
          if (disposed) return
          clearTimeout(timeout)
          controller.current = player
          failed(false)
          ready(true)
        })
        let playing=false
        player.addListener('playback_update', ({data}) => {
          if(disposed)return
          if(effectsMuted() && !data.isPaused) {
            player.pause()
            return
          }
          const done=playing && data.isPaused && !data.isBuffering && data.duration>0 &&
            data.position>=data.duration-200
          if(!data.isBuffering)playing=!data.isPaused
          update({playing:!data.isPaused && !data.isBuffering,
            elapsed:data.position/1000 || 0, duration:data.duration/1000 || 0})
          if(done)finish()
        })
      })
    }).catch(() => { if (!disposed) failed(true) })
    return () => {
      disposed = true
      clearTimeout(timeout)
      controller.current = null
      instance?.destroy()
      node.replaceChildren()
    }
  }, [source, controller, update, ready, failed])
  return <div className="mix-embed" ref={host} />
}
