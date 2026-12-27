import { playObject } from '../locker/sound'
import { cancelRefresh, lastBoard, publishBoard, refreshBoard, table } from './published'
import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { configured, local, lock, readBook, unlock, writeBook } from '../diary/storage'
import garden from '../locker/iri-photo-garden.jpg'
import mirror from '../locker/iri-photo-selfie.jpg'
import berry from '../locker/ref-sticker-strawberry.png'
import bunny from '../locker/ref-sticker-bunny.png'
import star from '../locker/ref-sticker-cat-star.png'
import { clamp, release, rotate } from './motion'
import Stationery from './Stationery'
import NotePaper, { Inks, PaperPalette } from './NotePaper'
import './gallery.css'
import { RoomDetails, WallSwitch } from './RoomDetails'

const images = { garden, mirror, berry, bunny, star }
const { stickers, names } = Stationery
const palette = ['#b82426','#e6ab20','#258567','#285988','#ce7181','#eee3c6']
const noteFonts = {
  Handwriting: 'Kalam, cursive',
  'Casual print': 'Gaegu, "Segoe Print", cursive',
  Cursive: '"Segoe Script", "Apple Chancery", "Brush Script MT", cursive',
  Typewriter: '"Courier Prime", "Courier New", Courier, monospace',
}
const tack = (u=.5, color=palette[0]) => ({u,v:.064,color})
const initial = [
  {id:1,type:'photo',src:'garden',x:213,y:213,w:210,h:238,a:-9,pins:[tack(.12),tack(.88,palette[1])],text:'I wanted to remember how the light caught my hair under all those leaves.'},
  {id:2,type:'photo',src:'mirror',x:736,y:306,w:241,h:236,a:8,pins:[tack(.5,palette[2])],text:'The little bag on the wall made it into my outfit picture, too.'},
  {id:3,type:'note',x:442,y:509,w:237,h:116,a:-5,pins:[tack(.49,palette[3])],text:'little moments\nworth keeping ♡'},
  {id:4,type:'sticker',src:'berry',x:858,y:205,w:74,h:80,a:15,pins:[]},
]
const read = slot => readBook(slot,table)
const pct = n => n*100+'%'

async function photo(file) {
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const scale = Math.min(1,1440/Math.max(bitmap.width,bitmap.height))
  canvas.width = Math.max(1,bitmap.width*scale)
  canvas.height = Math.max(1,bitmap.height*scale)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
  bitmap.close()
  const blob = await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.83))
  const src = await new Promise((resolve,reject)=>{
    const reader = new FileReader()
    reader.onload = ()=>resolve(reader.result)
    reader.onerror = ()=>reject(reader.error)
    reader.readAsDataURL(blob)
  })
  return {src, ratio:canvas.height/canvas.width}
}

// Keep event closures current without rendering every sibling on each physics tick.
const Piece=memo(function Piece({i,chosen,owner,handlers}) {
  function events(k) {
    const handle=name=>e=>{
      const {controls,loosePin}=handlers.current
      const actions=i.type==='pin'?loosePin(i,i.pins[k]):controls(i,k)
      actions[name]?.(e)
    }
    return {
      onPointerDown:handle('onPointerDown'), onPointerMove:handle('onPointerMove'),
      onPointerUp:handle('onPointerUp'), onPointerCancel:handle('onPointerCancel'),
      onLostPointerCapture:handle('onLostPointerCapture'), onClick:handle('onClick'),
    }
  }
  return <div className={'g-piece '+i.type+(chosen?' chosen':'')}
    style={{left:0,top:0,width:pct(i.w/1100),height:pct(i.h/660),
      '--paper-angle':i.a+'deg',transform:'translate('+pct(i.x/i.w-.5)+','+pct(i.y/i.h-.5)+') rotate('+i.a+'deg)'}}>
    {i.type!=='pin' && <button className={i.paper?'g-paper g-custom-note':'g-paper'} style={{color:i.ink,fontFamily:noteFonts[i.font],touchAction:owner || !i.pins.length?'none':'pan-x'}}
      aria-label={i.type==='photo'?'Open photograph '+i.id:i.type} {...events()}>
      {i.type==='note'?(i.paper?<NotePaper item={i}/>:i.text):<Stationery src={i.src} images={images}/>}
    </button>}
    {i.pins.map((p,k)=><button key={k} aria-label="Pull pushpin" className="g-pin"
      style={{left:pct(p.u),top:pct(p.v),'--cap':p.color}} {...events(k)}/>)}
  </div>
})

export default function Gallery({onBack,reduced}) {
  const [items,set] = useState(()=>lastBoard() ?? [])
  const [loading,loadingBoard] = useState(()=>!lastBoard())
  const session = useRef(false)
  const [night,setNight] = useState(false)
  const published = useRef(lastBoard())
  const [owner,edit] = useState(false)
  const [secret,show] = useState(false)
  const [selected,select] = useState(null)
  const [view,inspect] = useState(null)
  const [busy,wait] = useState(false)
  const [status,say] = useState('')
  const [color,choose] = useState(palette[0])
  const board = useRef(null), drag = useRef(null), frames = useRef(new Map())
  const current = items.find(i=>i.id===selected)
  const writing = useRef(null)
  useLayoutEffect(()=>{
    const field=writing.current
    if(!field || CSS.supports('field-sizing','content')) return
    function fit() {
      field.style.height='auto'
      field.style.height=field.scrollHeight+1+'px'
    }
    fit()
    window.addEventListener('resize',fit)
    return ()=>window.removeEventListener('resize',fit)
  },[current?.id,current?.text,current?.font])
  const dialog = useRef(null)
  const picker = useRef(null)
  const draftState = useRef({saved:null,latest:null})
  const dropped = useRef(null)
  const [spare,preview] = useState(null)
  const pan = useRef(0)
  useEffect(()=>()=>cancelAnimationFrame(pan.current),[])
  useEffect(()=>{
    if(!night || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return
    const scroller=board.current.closest('.g-scroll')
    const nativeEnd='onscrollend' in scroller
    let timer
    function resume() {
      scroller.removeAttribute('data-scrolling')
      if(nativeEnd) scroller.addEventListener('scroll',pause,{passive:true,once:true})
    }
    function pause() {
      if(!timer) scroller.setAttribute('data-scrolling','')
      if(!nativeEnd) {
        clearTimeout(timer)
        timer=setTimeout(()=>{timer=0;resume()},180)
      }
    }
    scroller.addEventListener('scroll',pause,{passive:true,once:nativeEnd})
    scroller.addEventListener('scrollend',resume)
    return ()=>{
      scroller.removeEventListener('scroll',pause)
      scroller.removeEventListener('scrollend',resume)
      clearTimeout(timer)
      scroller.removeAttribute('data-scrolling')
    }
  },[night])

  function stop(id) {
    cancelAnimationFrame(frames.current.get(id))
    frames.current.delete(id)
  }
  function reset() {
    frames.current.forEach(cancelAnimationFrame)
    frames.current.clear()
    set(published.current ?? initial)
    select(null)
  }
  useEffect(()=>{
    let live = true
    const draft = draftState.current
    function flush() {
      if(draft.latest && draft.latest!==draft.saved && draft.latest!==draft.saving) {
        const snapshot=draft.latest
        draft.saving=snapshot
        draft.task=writeBook('draft',snapshot,table).then(()=>{
          draft.saved=snapshot
          if(live && snapshot===draft.latest) say('')
        }).catch(()=>{ if(live) say('Draft not saved. Check your connection.') })
          .finally(()=>{ if(draft.saving===snapshot) draft.saving=null })
      }
    }
    function onVisibility() { if(document.hidden) flush() }
    document.addEventListener('visibilitychange',onVisibility)
    draft.flush=flush
    const animations = frames.current
    document.title = 'Photo Gallery | IRI-WORLD'
    return ()=>{
      live=false
      document.title='IRI-WORLD'
      animations.forEach(cancelAnimationFrame)
      document.removeEventListener('visibilitychange',onVisibility)
      flush()
      if(session.current) lock()
    }
  },[])
  useEffect(()=>{
    if(owner || secret) return
    let live=true, refreshing=false, rerun=false
    const channel=typeof BroadcastChannel==='function' ? new BroadcastChannel('iri-gallery-published') : null
    async function refresh(checkOnly=false) {
      if(!live || document.hidden || session.current || refreshing) return
      refreshing=true
      try {
        const data=await refreshBoard(checkOnly===true) ?? initial
        if(!live || session.current) return
        if(data!==published.current) {
          const rect=board.current.getBoundingClientRect()
          const previous=new Map(published.current?.map(i=>[i.id,i.src]))
          const visible=data.filter(i=>i.type==='photo' && previous.get(i.id)!==i.src &&
            rect.left+(i.x+i.w)*rect.width/1100>0 && rect.left+(i.x-i.w)*rect.width/1100<innerWidth)
          await Promise.all(visible.map(i=>{
            const img=new Image()
            img.src=images[i.src]??i.src
            return img.decode().catch(()=>{})
          }))
          if(!live || session.current || rerun || drag.current) return
          published.current=data
          reset()
        }
        say('')
      } catch {
        if(live) {
          if(!published.current) set(initial)
          say('Could not refresh the board. Showing the last available photos.')
        }
      } finally {
        refreshing=false
        if(live) loadingBoard(false)
        if(rerun) { rerun=false; refresh() }
      }
    }
    if(channel) channel.onmessage=()=>{
      if(refreshing) rerun=true
      else refresh()
    }
    queueMicrotask(refresh)
    window.addEventListener('online',refresh)
    window.addEventListener('focus',refresh)
    document.addEventListener('visibilitychange',refresh)
    const timer=setInterval(()=>{ if(configured) refresh(true) },30000)
    return ()=>{
      live=false
      clearInterval(timer)
      channel?.close()
      window.removeEventListener('online',refresh)
      window.removeEventListener('focus',refresh)
      document.removeEventListener('visibilitychange',refresh)
      if(refreshing) cancelRefresh()
    }
  },[owner,secret])
  useLayoutEffect(()=>{
    if(!view) return
    const preview=dialog.current
    preview.showModal()
    const caption=preview.querySelector('figcaption')
    if(!caption) return
    function fit() {
      if(!preview.open || !preview.isConnected) return
      caption.style.fontSize=''
      const limit=parseFloat(getComputedStyle(caption).maxHeight)-1
      if(caption.scrollHeight<=limit) return
      let low=1, high=parseFloat(getComputedStyle(caption).fontSize)
      while(high-low>.1) {
        const size=(low+high)/2
        caption.style.fontSize=size+'px'
        if(caption.scrollHeight>limit) high=size
        else low=size
      }
      caption.style.fontSize=low+'px'
    }
    fit()
    const observer=new ResizeObserver(fit)
    observer.observe(preview.querySelector('img'))
    document.fonts.ready.then(fit)
    window.addEventListener('resize',fit)
    return ()=>{
      observer.disconnect()
      window.removeEventListener('resize',fit)
    }
  },[view])
  useEffect(()=>{
    if(!owner) return
    const draft=draftState.current
    draft.latest=items
    if(items===draft.saved) return
    const timer=setTimeout(draft.flush,500)
    return ()=>clearTimeout(timer)
  },[owner,items])

  function patch(id,changes) {
    set(prev=>prev.map(i=>i.id===id ? {...i,...changes} : i))
  }
  function change(fields) {
    patch(selected,fields)
    say('')
  }
  async function login(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    wait(true)
    try {
      if (!await unlock(form.get('email'),form.get('password'))) return say('Try again ♡')
      if(!board.current) return lock()
      session.current=true
      const [draft,latest] = await Promise.all([read('draft'),refreshBoard()])
      if(!board.current) return
      published.current = latest ?? initial
      reset()
      const restored=draft ?? published.current
      draftState.current.saved=draftState.current.latest=restored
      set(restored)
      edit(true)
      show(false)
      say('')
    } catch { session.current=false; await lock(); say('Couldn’t open the board. Check the connection and gallery setup.') }
    finally { wait(false) }
  }
  async function finish(action) {
    show(false)
    wait(true)
    try {
      const draft=draftState.current
      draft.latest=items
      draft.flush()
      await draft.task
      if(items!==draft.saved) throw Error('Draft not saved')
      if(action==='publish') {
        published.current=await publishBoard(items)
        say(local?'Published on this browser only':'Published ♡')
      } else {
        await lock()
        session.current=false
        draftState.current.latest=null
        reset()
        edit(false)
        say('')
        if(action==='leave') onBack()
      }
    } catch { say('Save failed. Check connection and board size.') }
    finally { wait(false) }
  }
  function add(data) {
    const id = crypto.getRandomValues(new Uint32Array(3)).join('-')
    const rect = board.current.getBoundingClientRect()
    const x = clamp((innerWidth/2-rect.left)*1100/rect.width,200,900)
    set(prev=>[...prev,{id,x,y:300,a:-4,pins:[tack(.5,color)],...data}])
    if(owner) select(id)
    say('')
  }
  async function upload(e,replace) {
    const file = e.target.files[0]
    e.target.value=''
    if(!file) return
    wait(true)
    try {
      const {src,ratio} = await photo(file)
      const aspect = clamp(ratio,.48,1.8)+.14
      const w = Math.min(replace?current.w:192,480/aspect)
      const data = {src,w,h:w*aspect}
      if(replace) change(data)
      else add({...data,type:'photo',text:''})
    } catch { say('Couldn’t read this image.') }
    finally { wait(false) }
  }
  function pull(item,index) {
    playObject('pinOut')
    stop(item.id)
    const pins = item.pins.filter((_,k)=>k!==index)
    patch(item.id,{pins})
    if(owner || pins.length>1) return
    const step = release(item,pins,reduced)
    let last = performance.now()
    function tick(now) {
      let dt = Math.max(.001,Math.min(.05,(now-last)/1000))
      last=now
      let state
      do {
        state=step(Math.min(dt,.008))
        dt-=.008
      } while(dt>0 && !state.done)
      const {done,...pose}=state
      patch(item.id,pose)
      if(!done) frames.current.set(item.id,requestAnimationFrame(tick))
      else frames.current.delete(item.id)
    }
    tick(last)
  }
  function start(e,item,index) {
    dropped.current=null
    if(!e.isPrimary || e.button!==0 || busy || drag.current) return
    if(index===undefined && !owner && item.pins.length) return
    stop(item.id)
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current={item,index,...locate(e),pointer:e.pointerId}
    if(owner) select(item.id)
  }
  function move(e) {
    const d=drag.current
    if(!d || d.pointer!==e.pointerId) return
    const {item:i,index}=d
    const rect=board.current.getBoundingClientRect()
    const point=locate(e,rect)
    const dx=point.x-d.x, dy=point.y-d.y
    if(!d.moved && Math.hypot(dx,dy)<6) return
    d.moved=true
    if(index!==undefined) {
      if(!owner) {
        const delta=rotate(dx,dy,-i.a)
        const scale=rect.width/1100
        e.currentTarget.style.translate=delta.x*scale+'px '+delta.y*scale+'px'
        return
      }
      const v=rotate(dx,dy,-i.a)
      patch(i.id,{pins:i.pins.map((p,k)=>k===index ? {...p,u:clamp(p.u+v.x/i.w,.03,.97),v:clamp(p.v+v.y/i.h,.03,.97)}:p)})
    } else {
      patch(i.id,{x:clamp(i.x+dx,i.w*.35,1100-i.w*.35),y:clamp(i.y+dy,i.h*.45,660-i.h*.45)})
    }
  }
  function end(e,cancel) {
    const d=drag.current
    if(!d || d.pointer!==e.pointerId) return
    drag.current=null
    e.currentTarget.style.translate=''
    const {item:i,index,moved}=d
    if(cancel) return
    if(index!==undefined) {
      // Touch browsers can retarget the click to the photo after its pin disappears.
      dropped.current=i.id
      if(!owner || !moved) pull(i,index)
    } else if(i.type==='sticker') {
      if(moved && e.clientY>board.current.getBoundingClientRect().bottom) {
        set(prev=>prev.filter(item=>item.id!==i.id))
        select(null)
      }
    } else if(!owner) {
      if(moved) {
        dropped.current=i.id
        playObject('pinIn')
        patch(i.id,{pins:[tack()],a:clamp(i.a,-12,12)})
      }
    }
  }
  function locate(e,r=board.current.getBoundingClientRect()) {
    return {x:(e.clientX-r.left)*1100/r.width,y:(e.clientY-r.top)*660/r.height}
  }
  function place(supply,point) {
    const {x,y}=point
    if(x<0 || x>1100 || y<0 || y>660) return
    playObject(supply.src ? 'sticker' : 'pinIn')
    if(supply.src) {
      add({...point,type:'sticker',src:supply.src,w:81,h:81,pins:[],a:supply.angle})
      return
    }
    const pin={...tack(.5,supply.color),v:.5}
    for(const i of [...items].reverse()) {
      if(i.type==='pin') continue
      const v=rotate(x-i.x,y-i.y,-i.a)
      if(Math.abs(v.x)>i.w/2 || Math.abs(v.y)>i.h/2) continue
      stop(i.id)
      patch(i.id,{pins:[...i.pins,{...pin,u:.5+v.x/i.w,v:.5+v.y/i.h}]})
      return
    }
    add({...point,type:'pin',w:36,h:36,pins:[pin],a:0})
  }
  function edgeScroll(e,update) {
    cancelAnimationFrame(pan.current)
    const scroller=board.current.closest('.g-scroll')
    const step=e.clientX<38?-6:e.clientX>scroller.clientWidth-38?6:0
    if(!step) return
    const tick=()=>{
      const before=scroller.scrollLeft
      scroller.scrollLeft+=step
      if(before===scroller.scrollLeft) return
      update(e)
      pan.current=requestAnimationFrame(tick)
    }
    pan.current=requestAnimationFrame(tick)
  }
  function loosePin(i,p) {
    const handlers=supplyControls({color:p.color})
    const remove=()=>set(prev=>prev.filter(item=>item.id!==i.id))
    return {...handlers,onPointerUp:e=>{
      if(!e.currentTarget.hasPointerCapture(e.pointerId)) return
      remove()
      const point=locate(e)
      if(Math.hypot(point.x-i.x,point.y-i.y)>5) handlers.onPointerUp(e)
      else preview(null)
    },onClick:e=>{if(!e.detail) remove()}}
  }
  function supplyControls(supply) {
    return {
      onPointerDown:e=>{
        if(!e.isPrimary || e.button!==0 || busy) return
        e.currentTarget.setPointerCapture(e.pointerId)
        preview({...supply,...locate(e)})
      },
      onPointerMove:e=>{
        if(!e.currentTarget.hasPointerCapture(e.pointerId)) return
        const update=point=>preview({...supply,...locate(point)})
        update(e)
        edgeScroll(e,update)
      },
      onPointerUp:e=>{
        if(!e.currentTarget.hasPointerCapture(e.pointerId)) return
        preview(null)
        const point=locate(e)
        if(owner && supply.color && point.y>=660 && e.currentTarget.closest('.g-ledge')) {
          choose(supply.color)
          if(current?.pins.length) change({pins:current.pins.map(p=>({...p,color:supply.color}))})
        } else place(supply,point)
      },
      onPointerCancel:()=>preview(null),
      onLostPointerCapture:()=>cancelAnimationFrame(pan.current),
      onClick:e=>{
        if(!e.detail) place(supply,{x:clamp(locate({clientX:innerWidth/2,clientY:0}).x,50,1050),y:330})
      }
    }
  }
  function controls(i,k) {
    const pin=k!==undefined
    const draggable=pin || owner || !i.pins.length
    return {
      onPointerDown:e=>start(e,i,k),onPointerMove:draggable ? e=>{
        move(e)
        if(!pin && drag.current?.moved) edgeScroll(e,move)
      } : undefined,onPointerUp:e=>end(e,false),
      onLostPointerCapture:()=>cancelAnimationFrame(pan.current),
      onPointerCancel:e=>end(e,true),
      onClick:e=>{
        if(pin) {if(!e.detail) pull(i,k)}
        else if(owner) select(i.id)
        else if(i.type==='photo' && (!e.detail || dropped.current!==i.id)) {
          const paper=e.currentTarget
          const rect=paper.getBoundingClientRect()
          const img=paper.querySelector('img')
          playObject('paper')
          inspect({...i,style:{
            '--ratio':img.naturalWidth/img.naturalHeight || 1,
            '--from-x':rect.left+rect.width/2-innerWidth/2+'px',
            '--from-y':rect.top+rect.height/2-innerHeight/2+'px',
            '--from-angle':i.a+'deg',
            '--from-width':paper.offsetWidth+'px',
          }})
        }
      }
    }
  }

  const handlers=useRef(null)
  useLayoutEffect(()=>{ handlers.current={controls,loosePin} })

  return <section className={night?'gallery g-night':'gallery'} aria-label="Photo Gallery" onPointerDownCapture={e=>{
    if(!e.target.closest('.g-secret,.g-menu,form.g-tools,.g-papers')) show(false)
    if(owner && !e.target.closest('.g-piece,.g-tools,.g-ledge')) select(null)
  }} onKeyDown={e=>{
    if(e.key!=='Escape') return
    if(view || secret || current) { e.stopPropagation(); show(false); select(null) }
    else if(owner) { e.stopPropagation(); if(!busy) finish('leave') }
  }}>
    <button className="diary-back g-back" aria-label="Return to the locker" disabled={busy && (owner || secret)} onClick={()=>owner?finish('leave'):onBack()}><span aria-hidden="true">↶</span> locker</button>
    <div className="g-scroll">
      <div className="g-wall">
        <WallSwitch night={night} toggle={setNight}/>
        <div className="g-board" ref={board}>
          {items.map(i=><Piece key={i.id} i={i} chosen={owner && selected===i.id}
            owner={owner} handlers={handlers}/>)}
          <RoomDetails/>
          <div className="g-ledge">
            {stickers.map((src,k)=>{
              const angle=[-12,10,-6,13,-8][k%5]
              return <button key={src} className="g-spare" aria-label={'Drag '+(names[src]??src)+' sticker'}
                style={{rotate:angle+'deg'}} {...supplyControls({src,angle})}><Stationery src={src} images={images}/></button>
            })}
            {palette.map(c=><button className="g-pin" key={c} aria-label={'Drag pin '+c}
              style={{'--cap':c}} {...supplyControls({color:c})}/>)}
          </div>
          {spare && <div className="g-preview" style={{left:pct(spare.x/1100),top:pct(spare.y/660)}}>
            {spare.src?<Stationery src={spare.src} images={images}/>:<span className="g-pin" style={{'--cap':spare.color}}/>}
          </div>}
        </div>
      </div>
    </div>
    <button className="g-secret" aria-label={owner?'Editor menu':'A little secret...'} aria-expanded={Boolean(secret)}
      disabled={busy || loading} onClick={()=>{select(null);show(!secret);if(!owner) say('')}}>
      <span aria-hidden="true"/>
    </button>
    {owner && <>
      <input hidden ref={picker} type="file" accept="image/*" onChange={e=>upload(e,false)}/>
      {secret==='paper' && <PaperPalette onBack={()=>show(true)}
        onPick={paper=>{show(false);add({type:'note',...paper,text:''})}}/>}
      {secret===true && <nav className="g-menu" aria-label="Gallery editor">
        <button onClick={()=>{show(false);picker.current.click()}}>+ Photo</button>
        <button onClick={()=>show('paper')}>+ Note</button>
        <button onClick={()=>finish('publish')}>Publish</button>
        <button onClick={()=>finish('lock')}>Lock editor ♡</button>
      </nav>}
    </>}
    {loading && <span className="g-hint" role="status">Loading photos...</span>}
    {status && (owner || !secret) && <span className="g-hint" role="status">{status}</span>}
    {!owner && secret && <form className="g-tools" onSubmit={login}>
      {configured && <input name="email" type="email" placeholder="Email" aria-label="Email" autoComplete="username" required/>}
      {configured || local ? <>
        <input name="password" type="password" aria-label="Password" placeholder="A little secret..." autoComplete="current-password" autoFocus required/>
        <button disabled={busy}>unlock ♡</button>
      </>:'Editing is unavailable'}
      <span role="alert">{status}</span>
    </form>}
    {view && <dialog ref={dialog} className="g-view" aria-label="Photograph and memory" style={view.style}
      onClose={()=>inspect(null)} onClick={e=>{if(e.target===e.currentTarget) dialog.current.close()}}>
      <figure>
        <img decoding="async" src={images[view.src]??view.src} alt="Enlarged photograph"/>
        {view.text && <figcaption>{view.text}</figcaption>}
      </figure>
      <button aria-label="Close photograph" onClick={()=>dialog.current.close()}>×</button>
    </dialog>}
    {owner && current && current.type!=='pin' && <fieldset disabled={busy} className="g-tools g-item"
      data-bottom={current.y<330}>
        {current.type==='photo' && <label>replace<input type="file" accept="image/*" onChange={e=>upload(e,true)}/></label>}
        {current.type==='note' && <label className="g-font">Font
          <select value={current.font ?? 'Handwriting'} onChange={e=>change({font:e.target.value})}>
            {Object.entries(noteFonts).map(([name,fontFamily])=><option key={name} style={{fontFamily}}>{name}</option>)}
          </select>
        </label>}
        {['note','photo'].includes(current.type) && <textarea ref={writing} rows={1} placeholder={current.type==='note'?'Write a little note…':'The story…'} aria-label="Handwriting" style={{color:current.ink,fontFamily:noteFonts[current.font]}} value={current.text} onChange={e=>change({text:e.target.value})}/>}
        {current.type==='note' && <Inks ink={current.ink} onChange={ink=>change({ink})}/>}
        <label>size <input type="range" min="70" max={Math.min(650,560*current.w/current.h)} value={current.w} onChange={e=>change({w:+e.target.value,h:current.h*e.target.value/current.w})}/></label>
        <label>tilt <input type="range" min="-180" max="180" value={current.a} onChange={e=>change({a:+e.target.value})}/></label>
        <div className="g-item-actions">
          <button onClick={()=>{set(items.filter(i=>i!==current));select(null)}}>Remove</button>
          <button onClick={()=>select(null)}>Done</button>
        </div>
    </fieldset>}
  </section>
}
