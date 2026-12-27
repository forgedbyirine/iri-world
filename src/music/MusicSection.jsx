import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { sectionMotion } from '../locker/sectionMotion'
import { configured, firstCollection, readCollection, spotifyItem } from './collection'
import Spotify from './Spotify'
import { effectsMuted, onMuteChange } from '../locker/sound'
import MusicEditor from './MusicEditor'
import { authorize, callback, clientId, connect, forgetSession } from './premium'
import PlaylistShelf from './PlaylistShelf'
import {dark,initialShelf,loadShelf,playlists} from './shelf'
import Recommendations, { OwnerAccess } from './Recommendations'
import { Icon, Sheet, Cover } from './IrifiUI'
import './music.css'

const stamp = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
const muteMessage = 'Sound is muted. Use the locker speaker to unmute.'
const stopped = { playing:false, elapsed:0, duration:0 }

function Control({name,label,click,selected,solid=false}){
  return <button type="button" aria-label={label} title={label} aria-pressed={selected}
    onClick={click}><Icon name={name} solid={solid}/></button>
}

export default function MusicSection({ active, onBack, reduced }) {
  const back = useRef(null)
  const audio = useRef(null)
  const controller = useRef(null)
  const interrupted = useRef(null)
  const [raw,setLists]=useState(firstCollection)
  const [shelf,setShelf]=useState(initialShelf)
  const [loading,setLoading]=useState(true)
  const lists=useMemo(()=>playlists(shelf,raw),[shelf,raw])
  const [hearts,setHearts]=useState(()=>{
    try{const saved=JSON.parse(localStorage.getItem('irifi-favourites'));return Array.isArray(saved)?saved:[]}catch{return []}
  })
  const [dialog,setDialog]=useState('')
  const [compact,setCompact]=useState(false)
  const [wide,setWide]=useState(false)
  const [shuffle,setShuffle]=useState(false)
  const [repeat,setRepeat]=useState(0)
  const [owner,setOwner]=useState(null)
  const history=useRef([])
  const previousVolume=useRef(.75)
  const autoplayEmbed=useRef(false)
  const [cd, setCd] = useState(0)
  const [index, setIndex] = useState(0)
  const [status, update] = useState(stopped)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [volume, setVolume] = useState(.75)
  const [editor, setEditor] = useState(false)
  const [retry, setRetry] = useState(0)
  const [premium, setPremium] = useState(null)
  const [now, setNow] = useState(null)
  const [notice, setNotice] = useState('')
  const session = useRef(null)
  const { playing, elapsed, duration } = status
  const mix = lists?.[cd] ?? {name:lists?'No playlist':'Loading…', songs:[]}
  const song = mix.songs[index]
  const spotify = song && (premium || !song.preview) && spotifyItem(song.source)
  const collection = spotify && spotify[1] !== 'track'
  const count = mix.songs.length


  // Run directly in the speaker gesture so mobile playback can resume.
  // Leave IRIFI's own volume and track position untouched.
  const changeMute = useEffectEvent(muted => {
    const native = audio.current
    const player = spotify ? premium ?? controller.current : native
    native.muted = muted
    if (muted) {
      autoplayEmbed.current = false
      const running = player === native ? !native.paused && !native.ended : playing
      interrupted.current = running ? player : null
      if (running) player?.pause()
    } else {
      const resume = interrupted.current
      interrupted.current = null
      setNotice(old => old === muteMessage ? '' : old)
      if (!resume || resume !== player) return
      if (player === native) playFile()
      else player.resume?.()
    }
  })
  useEffect(() => {
    audio.current.muted = effectsMuted()
    return onMuteChange(changeMute)
  }, [])

  function disconnect(message = '') {
    interrupted.current = null
    session.current?.abort()
    forgetSession()
    setPremium(null)
    setNow(null)
    update(stopped)
    setNotice(message)
  }

  function spotifyEnded(){
    if(effectsMuted() || !spotify || collection)return
    if(repeat===2 || (repeat===1 && count===1))choose(cd,index,lists,true)
    else if(index+1<count || repeat===1 || shuffle)step(1)
  }
  const premiumEnded=useEffectEvent(spotifyEnded)
  useEffect(() => {
    const auth = callback()
    if (!auth) return
    const attempt = new AbortController()
    session.current = attempt
    function fail() {
      if (!attempt.signal.aborted) disconnect('Premium unavailable. You can still play previews.')
    }
    const timer = setTimeout(fail,25000)
    let syncTimer, previous, connected
    function receive(state) {
      if (effectsMuted() && !state.paused) { connected?.pause(); return }
      const finished=previous && !previous.paused && state.paused &&
        previous.track_window.current_track.id===state.track_window.current_track.id &&
        previous.duration-previous.position<1800 && (state.position===0 || state.position>=state.duration)
      previous=state
      setNow(state.track_window.current_track)
      update({ playing:!state.paused, elapsed:state.position/1000, duration:state.duration/1000 })
      if(finished)premiumEnded()
    }
    connect(auth,receive,fail,attempt.signal).then(device => {
      clearTimeout(timer)
      if (attempt.signal.aborted) return
      connected=device
      setPremium(device)
      setError(false)
      syncTimer = setInterval(() => device.refresh(),1000)
    }).catch(fail)
    attempt.signal.addEventListener('abort',() => { clearTimeout(timer); clearInterval(syncTimer) })
    return () => attempt.abort()
  }, [])

  // Reconcile by playlist and track identity, never by position alone.
  function applyShelf(next,legacy=raw) {
    if(next.version<shelf.version)return
    const items=playlists(next,legacy)
    const same=items.findIndex(p=>p.id===mix.id)
    const position=same<0?Math.max(0,items.findIndex(p=>p.id===dark)):same
    const songs=items[position]?.songs||[]
    const track=same<0||!song?-1:songs[index]?.source===song.source?index:songs.findIndex(s=>s.source===song.source)
    if(same<0||mix.songs.length!==songs.length||songs.some((s,i)=>s.source!==mix.songs[i]?.source))history.current=[]
    setShelf(next)
    setLists(legacy)
    if(track<0)choose(position,0,items)
    else {setCd(position);setIndex(track)}
  }
  const refreshShelf=useEffectEvent(data=>{
    if(data.version>shelf.version)applyShelf(data)
    setLoadError(false)
  })
  const readShelf=useEffectEvent(()=>loadShelf(null,null,shelf.version))
  const refreshLegacy=useEffectEvent(items=>applyShelf(shelf,items))
  useEffect(()=>{
    if(!configured)return
    let ignore=false
    readCollection().then(items=>{if(!ignore)refreshLegacy(items)})
      .catch(()=>{if(!ignore)setNotice('Saved music collection unavailable.')})
    return ()=>{ignore=true}
  },[])
  useEffect(()=>{
    if(!active)return
    let ended=false,pending=false
    async function refresh(){
      if(document.hidden||pending)return
      pending=true
      try{
        const data=await readShelf()
        if(!ended)refreshShelf(data)
      }catch{if(!ended)setLoadError(true)}
      finally{pending=false;if(!ended)setLoading(false)}
    }
    refresh()
    const timer=setInterval(refresh,60000)
    window.addEventListener('focus',refresh)
    return ()=>{ended=true;clearInterval(timer);window.removeEventListener('focus',refresh)}
  },[active])

  function refreshAfterEdit(items,n){
    const next=playlists(shelf,items)
    const position=next.findIndex(p=>p.id==='legacy-'+n)
    if(position===-1)applyShelf(shelf,items)
    else {history.current=[];setLists(items);choose(position,0,next)}
    setEditor(false)
    setCompact(false)
  }
  function selectPlaylist(i){
    if(i!==cd){history.current=[];choose(i)}
    setCompact(false)
    document.querySelector('.ir-tracks')?.scrollTo(0,0)
    document.querySelector('.ir-main')?.scrollTo(0,0)
  }

  useEffect(() => {
    if (!active) return
    back.current?.focus({ preventScroll:true })
    document.title = 'IRIFI | IRI-WORLD'
    return () => {document.title = 'IRI-WORLD'}
  }, [active])

  useEffect(()=>{
    if(!active)return
    const row=document.querySelector('.ir-track[data-current=true]')
    if(!row)return
    const list=row.parentElement
    const bounds=list.getBoundingClientRect(), current=row.getBoundingClientRect()
    if(current.top<bounds.top || current.bottom>bounds.bottom)
      list.scrollTop+=current.top-bounds.top-6
  },[active,cd,index])

  function playFile() {
    if (effectsMuted()) return
    const player = audio.current
    player.volume = volume
    setError(false)
    player.play().catch(reason => { if (reason.name !== 'AbortError') setError(true) })
  }

  function choose(nextCd, nextIndex = 0, items = lists, autoplay = false) {
    interrupted.current=null
    if (autoplay && effectsMuted()) { setNotice(muteMessage); autoplay=false }
    const next = items[nextCd]?.songs[nextIndex]
    audio.current.pause()
    premium?.clear()
    setNow(null)
    if (controller.current) controller.current.pause()
    setError(false)
    setReady(false)
    update(stopped)
    setCd(nextCd)
    setIndex(nextIndex)
    setRetry(n => n+1)
    autoplayEmbed.current=false
    if(next?.preview && !premium) {
      audio.current.src=next.preview
      if(autoplay)playFile()
      return
    }
    autoplayEmbed.current=autoplay && !premium && !!next && !!spotifyItem(next.source)
    if (next && spotifyItem(next.source) && premium && autoplay) {
      const [,kind,id] = spotifyItem(next.source)
      premium.toggle('spotify:'+kind+':'+id)
    } else if (next && !spotifyItem(next.source)) {
      audio.current.src = next.source
      if (autoplay) playFile()
    }
  }

  // Native audio is persistent, including when a saved collection loads asynchronously.
  const file = !spotify && (song?.preview || song?.source)
  useEffect(() => {
    const player = audio.current
    if (file && player.getAttribute('src') !== file) player.src = file
    if (!file && player.hasAttribute('src')) { player.removeAttribute('src'); player.load() }
  }, [file])

  useEffect(()=>{
    if(ready && !effectsMuted() && autoplayEmbed.current && controller.current){
      autoplayEmbed.current=false
      controller.current.play()
    }
  },[ready])
  function reveal(){setDialog('embed')}
  function toggle() {
    if (!song) return
    if (effectsMuted()) {
      if (playing) interrupted.current=null
      return setNotice(muteMessage)
    }
    if (spotify) {
      if (premium) return premium.toggle('spotify:'+spotify[1]+':'+spotify[2])
      if (error) return choose(cd,index,lists,true)
      if (collection) reveal()
      if (!controller.current) return reveal()
      controller.current.togglePlay()
    } else if (audio.current.paused) playFile()
    else audio.current.pause()
  }
  function step(direction) {
    if (premium && collection && count === 1) {
      if (effectsMuted()) return setNotice(muteMessage)
      if (!now) return toggle()
      return direction > 0 ? premium.nextTrack() : premium.previousTrack()
    }
    // Spotify exposes playlist selection within its own full-size embed.
    if (count < 2) {
      if (collection) reveal()
      else if (premium&&spotify) choose(cd,0,lists,true)
      else if (spotify) choose(cd,0,lists,true)
      else if (file) audio.current.currentTime = 0
      return
    }
    let target=(index+direction+count)%count
    if(shuffle){
      if(direction<0)target=history.current.pop()??target
      else {
        history.current.push(index)
        target=(index+1+Math.floor(Math.random()*(count-1)))%count
      }
    }
    choose(cd,target,lists,true)
  }
  function seek(seconds) {
    if (spotify && premium) premium.seek(Math.round(seconds*1000))
    else if (spotify) controller.current?.seek(seconds)
    else audio.current.currentTime = seconds
    update(old => ({...old,elapsed:seconds}))
  }
  function finish(){
    if (effectsMuted()) return
    if(repeat===2 || (count===1 && repeat===1)){
      audio.current.currentTime=0
      playFile()
    } else if(index+1<count || repeat===1 || (shuffle && count>1)) step(1)
    else sync({currentTarget:audio.current})
  }
  function sync(e) {
    if (!file) return
    const player = e.currentTarget
    if (effectsMuted() && !player.paused) player.pause()
    update({playing:!player.paused,elapsed:player.currentTime,duration:Number.isFinite(player.duration) ? player.duration : 0})
  }

  function heart(source){
    const next=hearts.includes(source)?hearts.filter(s=>s!==source):[...hearts,source]
    setHearts(next)
    try{localStorage.setItem('irifi-favourites',JSON.stringify(next))}catch{/* In-memory favourites still work. */}
  }
  function changeVolume(v){
    if(v>0) previousVolume.current=v
    setVolume(v)
    audio.current.volume=v
    premium?.setVolume(v)
  }
  const play=<Control name={playing?'pause':'play'} label={playing?'Pause':'Play'} click={toggle} solid/>
  const random=<Control name="shuffle" label="Shuffle" click={()=>{history.current=[];setShuffle(!shuffle)}} selected={shuffle}/>
  const fav=s=><Control name="heart" label={(hearts.includes(s.source)?'Unsave ':'Save ')+s.title}
    click={()=>heart(s.source)} selected={hearts.includes(s.source)} solid={hearts.includes(s.source)}/>
  const title=now?.name||song?.title
  const artist=now?.artists.map(a=>a.name).join(', ')||song?.artist
  const visible=mix.songs.map((s,i)=>({s,i}))
  const animation = sectionMotion(reduced)
  return <motion.section className="music-room irifi" data-mini={compact} data-wide={wide} aria-label="Music" inert={!active}
    initial={animation.initial} animate={active ? animation.animate : { opacity:0 }} transition={animation.transition}
    style={{ visibility:active ? 'visible' : 'hidden' }}>
    <audio ref={audio} preload="metadata" onLoadedMetadata={sync} onTimeUpdate={sync} onPlaying={sync}
      onPause={sync} onError={()=>{if(file)setError(true)}} onEnded={finish}/>
    <div className="ir-window">
      <header className="ir-head">
        <button className="ir-spotify" aria-label="Spotify and collection" title="Spotify and collection" onClick={()=>setDialog('spotify')}>
        <svg viewBox="0 0 50 50" aria-hidden="true"><circle cx="25" cy="25" r="25"/>
          <path d="M9 17Q26 11 41 19M12 25Q25 20 38 27M15 33Q25 29 35 35" fill="none" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round"/>
        </svg>
        </button>
        <strong>IRIFI</strong><Icon name="note"/>
        <div className="ir-window-keys">
          <Control name="min" label={compact?'Restore':'Minimize'} click={()=>setCompact(!compact)}/>
          <Control name="max" label={compact?'Maximize':wide?'Show sidebar':'Expand player'}
            click={()=>compact?setCompact(false):setWide(!wide)}/>
          <button ref={back} aria-label="Return to the locker" title="Return to the locker" onClick={onBack}><Icon name="close"/></button>
        </div>
      </header>
      <div className="ir-main">
        {active&&<PlaylistShelf lists={lists} cd={cd} select={selectPlaylist} state={shelf}
          loading={loading} apply={applyShelf} legacyEditor={configured?()=>setEditor(true):null}/>}
        <div className="ir-content">
          <div className="ir-banner" data-alternate={mix.id!==dark||!!mix.cover}>
            {mix.cover&&<img className="ir-banner-cover" src={mix.cover} alt=""/>}
            <div><h1>{mix.name} <Icon name="heart"/></h1><p><span>my mix · open recommendations</span>
              <button className="ir-jump" onClick={e=>e.currentTarget.closest('.ir-content')
                .querySelector('.ir-compose button')?.focus()}><Icon name="envelope"/>Recommendations</button></p></div>
          </div>
          <section className="ir-library" aria-label="Tracklist">
            <div className="ir-mix">
              {play}{random}
              <div><h2>{mix.name}</h2>
                {mix.embedOnly?<p>Spotify playlist</p>:<p>{visible.length} {visible.length===1?'song':'songs'}<span> · {mix.note||(mix.defaultMix?'a moody mix of late nights, slow burns and soft chaos':'Spotify playlist')} <Icon name="heart"/></span></p>}
              </div>
            </div>
            <div className="ir-tracks" key={cd}>
              {mix.stale&&<p className="ir-sync-note" role="status">Spotify unavailable. Showing saved music.</p>}
              {mix.embedOnly&&premium&&<a className="ir-sync-note" href={mix.source} target="_blank" rel="noreferrer">See tracks in Spotify</a>}
              {mix.embedOnly&&!premium&&<button className="ir-sync-note" onClick={reveal}>Open Spotify player for the full list</button>}
              {visible.map(({s,i})=><div className="ir-track" key={i} data-current={index===i}>
                <button className="ir-pick" aria-label={(index===i&&playing?'Pause ':'Play ')+s.title}
                  onClick={()=>index===i?toggle():choose(cd,i,lists,true)}>
                  {index===i&&playing?<span className="ir-bars"><i/><i/><i/><i/></span>:<Icon name="play"/>}
                  <Cover src={s.cover} seed={i}/>
                  <span className="ir-title"><strong>{s.title}</strong><small>{s.artist?.replaceAll('\u00a0',' ')}</small></span>
                </button>
                {fav(s)}
                <button aria-label={'Details for '+s.title} onClick={()=>setDialog(s)}><Icon name="more"/></button>
              </div>)}
              {!visible.length&&<p className="ir-empty">{!lists?'Loading…':'No songs found.'}</p>}
            </div>
          </section>
          <Recommendations active={active&&!compact} owner={owner}/>
        </div>
      </div>
      <footer className="ir-player">
        <div className="ir-now">
          <Cover src={now?.album?.images?.[0]?.url||song?.cover} seed={index}/>
          <div className="ir-title">
            <div><button onClick={()=>setDialog(song)}>{title||mix.name}</button>{song&&fav(song)}</div>
            <small>{artist?.replaceAll('\u00a0',' ')}</small>
          </div>
        </div>
        <div className="ir-transport">
          <div className="ir-controls">
            {random}<Control name="prev" label="Previous" click={()=>step(-1)} solid/>
            {play}<Control name="next" label="Next" click={()=>step(1)} solid/>
            <button aria-label={['Repeat off','Repeat all','Repeat one'][repeat]} aria-pressed={!!repeat}
              onClick={()=>setRepeat((repeat+1)%3)}><Icon name="repeat"/>{repeat===2&&<sup>1</sup>}</button>
          </div>
          <div className="ir-time">
            <span>{stamp(elapsed)}</span>
            <input type="range" aria-label="Playback position" min="0" max={duration||1} step=".1" disabled={!duration}
              value={Math.min(duration,elapsed)} style={{'--value':(duration?100*elapsed/duration:0)+'%'}}
              onChange={e=>seek(+e.target.value)}/>
            <span>{stamp(duration)}</span>
          </div>
        </div>
        <div className="ir-volume">
          <Control name={volume?'volume':'mute'} label={volume?'Mute':'Unmute'} click={()=>changeVolume(volume?0:previousVolume.current)}/>
          <input type="range" aria-label="Volume" min="0" max="1" step=".01" value={volume}
            style={{'--value':volume*100+'%'}} onChange={e=>changeVolume(+e.target.value)}/>
        </div>
      </footer>
    </div>
    {(error||notice||loadError)&&<div className="ir-notice" role="status">
      {error?'Audio unavailable. ':notice||'Playlist refresh unavailable. Using saved music. '}
      {error&&song&&<a href={song.source} target="_blank" rel="noreferrer">Open source ↗</a>}
      <button className="ir-close" aria-label="Dismiss" onClick={()=>{setNotice('');setError(false);setLoadError(false)}}><Icon name="close"/></button>
    </div>}
    {spotify&&!premium&&<div className="ir-embed" hidden={dialog!=='embed'}>
      <button className="ir-close" aria-label="Close player" onClick={()=>setDialog('')}><Icon name="close"/></button>
      <Spotify key={song.source+retry} source={song.source} controller={controller} update={update} ready={setReady} failed={setError} ended={spotifyEnded}/>
      <a href={song.source} target="_blank" rel="noreferrer">Open Spotify ↗</a>
    </div>}
    {active&&dialog==='spotify'&&<Sheet title="Spotify and collection" close={()=>setDialog('')}>
      <p>{premium?'Spotify Premium connected.':'Spotify previews play here. Open a song in Spotify for the full track.'}</p>
      {premium?<button className="ir-action" onClick={()=>disconnect()}>Disconnect Premium</button>:
        clientId&&<button className="ir-action" onClick={()=>authorize().catch(()=>setNotice('Sign-in unavailable.'))}>Connect Premium</button>}
      <a href={mix.source||firstCollection[0].songs[0].source} target="_blank" rel="noreferrer">Open {mix.source?mix.name:'Dark R&B'} on Spotify ↗</a>
      <OwnerAccess owner={owner} setOwner={setOwner}/>
    </Sheet>}
    {active&&dialog&&typeof dialog==='object'&&<Sheet title={dialog.title} close={()=>setDialog('')}>
      <p>{dialog.artist}{dialog.preview&&' · Spotify preview'}</p>
      {dialog.note&&<p>{dialog.note}</p>}
      <a href={dialog.source} target="_blank" rel="noreferrer">{spotifyItem(dialog.source)?'Open in Spotify':'Open audio'} ↗</a>
      <button className="ir-action" onClick={()=>{
        setDialog('')
        const position=mix.songs.indexOf(dialog)
        const target=position>=0?position:mix.songs.findIndex(s=>s.source===dialog.source)
        if(target<0)setNotice('This track is no longer in the playlist.')
        else if(target===index)toggle()
        else choose(cd,target,lists,true)
      }}>{dialog===song&&playing?'Pause':'Play'}</button>
    </Sheet>}
    {active&&editor&&<MusicEditor close={()=>setEditor(false)} saved={(items,n)=>{
      refreshAfterEdit(items,n)
    }}/>}
  </motion.section>
}
