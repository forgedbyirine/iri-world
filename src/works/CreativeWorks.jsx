import { playObject } from '../locker/sound'
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { auctionBalance, configured, local, lock, readBook, unlock, writeBook } from '../diary/storage'
import { visitorKey } from './visitor'
import { useAuction } from './useAuction'
import { imageData } from '../diary/gestures'
import locker from '../locker/inside.jpg'
import garden from '../locker/iri-photo-garden.jpg'
import mirror from '../locker/iri-photo-selfie.jpg'
import bunny from '../locker/ref-sticker-bunny.png'
import berry from '../locker/ref-sticker-strawberry.png'
import star from '../locker/ref-sticker-cat-star.png'
import tv from '../locker/ref-sticker-cat-tv.png'
import frog from '../diary/stickers/cat-frog.png'
import plant from '../diary/stickers/cat-plants-final.png'
import laptop from '../diary/stickers/cat-laptop.png'
import bag from '../diary/stickers/cat-shopping-bag.png'
import { Room, Furniture } from './Room'
import { palette } from './palette'
import { Feedback } from './Feedback'
import './works.css'
import SurfaceFinish from './SurfaceFinish'

const table = 'creative_works'
const sources = { locker, garden, mirror, bunny, berry, star, tv, frog, plant, laptop, bag }
// These details share the locker's original photograph. Store only their crop coordinates.
const opening = [
  [0,'Summer', 'A little square of blue sky, held in place by a strip of tape.', [276,311,42,43], 25, 43],
  [1,'Save It', 'A bright setting sun doubles as a coin. A small reminder to put something aside.', [282,32,70,78], 32, 34],
  [2,'Esports', 'A character in headphones anchors the type. Violet and yellow carry the energy of the competition.', [83,68,123,161], 40, 31],
  [3,'January', 'The last of the evening light, framed like a page from a pocket calendar.', [320,346,47,54], 26, 39],
  [4,'After the rain', 'A study of the way sunlight breaks through a canopy of leaves.', 'garden', 30, 44],
  [5,'A little fire', 'A small flame, drawn in layers of red, orange and yellow against midnight blue.', [273,154,40,40], 23, 42],
  [6,'In the mirror', 'A second frame inside the first, with the room left in the picture.', 'mirror', 34, 46],
].map(([id,title,story,art,size,level])=>({
  id, title, story, size, level, src:typeof art==='string'?art:'locker',
  crop:Array.isArray(art)?art:null, ratio:Array.isArray(art)?art[2]/art[3]:.8,
}))

// Alternate the original prints with small studies from the locker and diary.
const studyHeights=[33,41,33,42,33,42,35,42]
const studies = [
  [7,'Star','star',1.55,'A little black cat tucked into a golden star.'],
  [8,'Strawberry','berry',1.15,'A bright red berry with a leafy green crown.'],
  [9,'At home','tv',1.35,'A black cat peers out of a tiny green television.'],
  [10,'Little garden','plant',1.2,'A quiet moment among the houseplants.'],
  [11,'Bunny','bunny',.84,'A soft blue rabbit with long, rounded ears.'],
  [12,'Rainy day','frog',1.4,'A green frog hood frames a tiny orange face.'],
  [13,'Working late','laptop',1.15,'A little companion at the laptop.'],
  [14,'Market day','bag',.85,'A small shopping bag with a feline passenger.'],
].map(([id,title,src,ratio,story],i)=>({id,title,src,ratio,story,size:30+i%3*3,level:studyHeights[i]}))
const [summer,save,esports,january,leaves,fire,portrait]=opening
const collection=[studies[0],studies[1],save,leaves,studies[2],summer,esports,studies[3],january,
  portrait,studies[5],fire,studies[4],studies[6],studies[7]]

// Coordinates in the same 1200 by 672 space as Room.
// Repeat at the next column, leaving the outer margins only at the ends of the wall.
const columnGap=40
const slots=[
  [83,167,99,66],[74,290,114,96],[231,180,99,113],[228,322,106,112],
  [393,189,96,82],[374,310,121,123],[535,236,156,198],[744,201,85,85],
  [731,312,115,122],[886,220,96,113],[887,355,95,93],[1022,168,92,86],[1024,275,92,112]
]
const finishes=[1,6,5,4,5,1,2,3,3,1,1,5,4]
const originals=new Map(collection.map(work=>[work.id,work]))
const uploaded=work=>!sources[work.src]

// Fit the print first, then add the same moulding and mat on all four sides.
function arrange(works,{width,height}){
  const sx=width/1200, sy=height/672
  const inset=Math.max(5,Math.round(11*sy))
  const gap=columnGap*sx
  const frames=[], lights=[]
  let left=74*sx
  for(let i=0;i<works.length;){
    const center=i%slots.length===6
    const first=i
    const end=Math.min(works.length,i+(center?1:2))
    let widest=0
    for(;i<end;i++){
      const work=works[i], original=originals.get(work.id)
      const [,y,w,h]=slots[i%slots.length]
      const lower=i>first
      const shift=(work.level-(original?.level||38))*4.37
      const ceiling=center?154:lower?309:135
      const floor=center?449:lower?450:285
      const scale=work.size/(original?.size||33)
      let frameWidth=w*sx*scale, frameHeight=h*sy*scale
      if(uploaded(work)){
        const size=work.size/33
        const maxWidth=Math.min((center?280:215)*sy*size,width*.24)
        const maxHeight=Math.min((center?212:117)*size,floor-ceiling)*sy
        const printHeight=Math.min(maxHeight-2*inset,(maxWidth-2*inset)/work.ratio)
        frameWidth=printHeight*work.ratio+2*inset
        frameHeight=printHeight+2*inset
      } else if(scale!==1){
        const fit=Math.min(1,(floor-ceiling)*sy/frameHeight)
        frameWidth*=fit
        frameHeight*=fit
      }
      const desired=(y+h/2+shift)*sy-frameHeight/2
      const top=Math.max(ceiling*sy,Math.min(desired,floor*sy-frameHeight))
      frames.push({top,width:frameWidth,height:frameHeight,'--ratio':work.ratio,'--inset':inset+'px'})
      widest=Math.max(widest,frameWidth)
    }
    for(let j=first;j<end;j++)frames[j].left=left+(widest-frames[j].width)/2
    lights.push({left:left-gap/4,width:widest+gap/2})
    left+=widest+gap
  }
  return {frames,lights}
}

function Frame({work,slot,focus=false,onLoad}) {
  const [x,y,w,h]=work.crop || []
  return <span className="cw-frame" data-upload={uploaded(work)} data-finish={work.finish ?? finishes[slot%slots.length]}>
    <span className="cw-print" data-study={Boolean(sources[work.src] && !work.crop && work.src!=='garden' && work.src!=='mirror')}>
      <img onLoad={onLoad} alt={work.title} loading={focus?'eager':'lazy'} draggable={false} decoding="async"
        src={sources[work.src] || work.src} style={w?{
          width:448/w*100+'%', height:561/h*100+'%', left:-x/w*100+'%', top:-y/h*100+'%'
        }:undefined}/>
    </span>
  </span>
}

function Balance({market,works}){
  const coins=market.data?.balance
  const collected=works.filter(w=>{
    const lot=market.data?.lots[w.id]
    return lot?.own&&lot.status==='sold'
  })
  const won=collected.find(w=>String(w.id)===market.win)
  return <>
  <button className="cw-balance" popoverTarget="cw-collection" aria-label={(coins==null?'Balance unavailable':coins+' coins')+', my collection'}>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12.5" cy="13" r="10" fill="#995923" stroke="#613919"/>
      <circle cx="11.5" cy="11" r="10" fill="#e8ae46" stroke="#74471d" strokeWidth="1.3"/>
      <circle cx="11.5" cy="11" r="7.2" fill="#d69332" stroke="#ffda78" strokeWidth="1.4"/>
      <path fill="#96571c" d="M12 6l1.7 4.2L18 12l-4.3 1.7L12 18l-1.7-4.3L6 12l4.3-1.8Z"/>
      <path fill="#ffdf84" d="M11.5 5l1.7 4.3 4.3 1.7-4.3 1.7-1.7 4.3-1.7-4.3L5.5 11l4.3-1.7Z"/>
    </svg>
    {coins??'—'}
  </button>
  <aside popover="auto" id="cw-collection" aria-label="My collection">
    <strong>My collection</strong>
    {!collected.length&&<p>{market.data?'No artworks yet':'Collection unavailable'}</p>}
    {collected.map(w=><div className="cw-collected" key={w.id}>
      <span style={{'--ratio':w.ratio}}><Frame work={w} slot={works.indexOf(w)}/></span>
      <b>{w.title||'Untitled'}</b><small>{market.data.lots[w.id].amount} coins</small>
    </div>)}
  </aside>
  {won&&<span className="cw-win" role="status">✦ You won {won.title||'Untitled'}! ✦</span>}
  </>
}

function PullCord({onSwitch,reduced}){
  const cord=useRef(null)
  const drag=useRef(null)
  function release(activate){
    const node=cord.current
    const distance=drag.current?.distance||0
    drag.current=null
    node.style.removeProperty('--pull')
    if(!reduced){
      node.getAnimations().forEach(animation=>animation.cancel())
      const rest=node.offsetHeight
      const tug=Math.min(rest*.18,14)
      node.animate([
        {height:rest+distance+'px',transform:'rotate(0deg)'},
        {height:rest+Math.max(distance,tug)+'px',offset:.12},
        {height:rest+'px',transform:'rotate(7deg)',offset:.33},
        {transform:'rotate(-4deg)',offset:.6},
        {transform:'rotate(1.6deg)',offset:.82},
        {transform:'rotate(0deg)'}
      ],{duration:940,easing:'ease-out'})
    }
    if(activate){ playObject('cord'); onSwitch() }
  }
  return <button className="cw-cord" aria-label="Gallery mode" onClick={e=>{if(e.detail===0)release(true)}}
    onPointerDown={e=>{
      if(!e.isPrimary||e.button!==0)return
      e.currentTarget.setPointerCapture(e.pointerId)
      cord.current.getAnimations().forEach(animation=>animation.cancel())
      drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,distance:0,limit:Math.min(18,e.currentTarget.offsetHeight*.24)}
    }}
    onPointerMove={e=>{
      const start=drag.current
      if(start?.id!==e.pointerId)return
      start.distance=Math.min(start.limit,Math.max(0,(e.clientY-start.y)*.45))
      cord.current.style.setProperty('--pull',start.distance+'px')
    }}
    onPointerUp={e=>{
      const start=drag.current
      if(start?.id!==e.pointerId)return
      const dx=Math.abs(e.clientX-start.x),dy=e.clientY-start.y
      release((dx<10&&Math.abs(dy)<10)||dy>=Math.max(10,dx))
    }}
    onLostPointerCapture={e=>{if(drag.current?.id===e.pointerId)release(false)}}>
    <span ref={cord}>
      <svg viewBox="0 0 18 29" aria-hidden="true">
        <path fill="#bf8138" stroke="#563c24" strokeWidth="1.5" d="M6 2H12V7L15 20Q17 27 9 27Q1 27 3 20L6 7Z"/>
        <path fill="#efbd67" d="M7 8H10L9 24Q5 24 5 21Z"/>
        <path stroke="#654427" strokeWidth="1.5" d="M5 7H13M3 21H15"/>
        <path stroke="#ffe3a1" d="M7 4H11M6 19L8 10"/>
      </svg>
    </span>
  </button>
}

function BidPlaque({lot,ready}){
  const count=lot?.bids??0
  const label={sold:'SOLD',accepted:'Accepted',closed:'Closed'}[lot?.status]
  return <span className="cw-bid" data-sold={lot?.status==='sold'}>{ready?label||count+(count===1?' bid':' bids'):'—'}</span>
}

function AuctionDetails({poster,market,owner}){
  const {data,pending,place}=market
  const lot=data?.lots[poster]
  const highest=lot?.amount??0
  const phase=lot?.status??'open'
  const sold=phase==='sold'
  const revision=lot?.revision??0
  const [amount,setAmount]=useState('')
  const [message,setMessage]=useState(null)
  useEffect(()=>{
    if(!message)return
    const timer=setTimeout(()=>setMessage(null),2000)
    return ()=>clearTimeout(timer)
  },[message])
  async function submit(event){
    event.preventDefault()
    const nickname=new FormData(event.currentTarget).get('nickname')?.trim()
    const value=Number(amount)
    let error
    if(!data?.nickname&&!nickname)error='Enter a nickname.'
    else if(!/^\d+$/.test(amount)||!Number.isSafeInteger(value)||value<1)error='Enter a whole number of coins starting at 1.'
    else if(value<=highest)error='Bid higher than the current bid.'
    else if(value>data.balance+(lot?.own?highest:0))error='Not enough coins.'
    else error=await place({poster:String(poster),amount:value,nickname,revision})
    if(!error)setAmount('')
    setMessage({text:error||'Bid placed.'})
  }
  async function manage(action){
    const refund=highest?' Refund '+highest+' coins to '+lot.nickname+'.':''
    const prompt={
      accept:'Accept '+highest+' coins from '+lot?.nickname+' and pause bidding?',
      sell:'Sell to '+lot?.nickname+' for '+highest+' coins?',
      close:'Close this auction?'+refund,
      reset:'Reset this auction and clear its history?'+(sold?' Remove the artwork from the collection.':'')+refund,
      reopen:'Reopen bidding?'
    }
    if(!confirm(prompt[action]))return
    const error=await place({poster:String(poster),action,revision})
    const done={accept:'Bid accepted.',sell:'Artwork sold.',close:'Auction closed.',reset:'Auction reset.',reopen:'Auction reopened.'}
    setMessage({text:error||done[action]})
  }
  return <article className="cw-description">
    <div className="cw-bidding">
      <div>{sold?'Winning bid':'Highest bid'} <b>{data?highest+(highest===1?' coin':' coins'):'—'}</b></div>
      <div>{sold?'Collector':'Top collector'} <b>{data?lot?.nickname||'No bids yet':'—'}</b></div>
      <div>Bids <b>{data?lot?.bids??0:'—'}</b></div>
      {phase!=='open'&&<BidPlaque lot={lot} ready/>}
    </div>
    {owner&&data?<div className="cw-manage">
      <details>
        <summary>Bid history</summary>
        {lot?.history?.length?lot.history.map((entry,i)=><div key={i}><span>{entry.nickname}</span><b>{entry.amount} coins</b></div>):<small>No bids yet</small>}
      </details>
      <fieldset className="cw-offer" disabled={pending}>
        {phase==='open'&&highest>0&&<button onClick={()=>manage('accept')}>Accept bid</button>}
        {phase==='accepted'&&<button onClick={()=>manage('sell')}>Sell</button>}
        {phase==='open'&&<button onClick={()=>manage('close')}>Close</button>}
        {(phase==='closed'||phase==='accepted')&&<button onClick={()=>manage('reopen')}>Reopen</button>}
        {lot&&<button onClick={()=>manage('reset')}>Reset</button>}
      </fieldset>
    </div>:phase==='open'&&<form className="cw-offer" onSubmit={submit}>
      {!data?.nickname&&<input name="nickname" aria-label="Nickname" placeholder="Nickname" maxLength={24} disabled={pending}/>}
      <input name="amount" aria-label="Bid in coins" inputMode="numeric" placeholder={'Min. '+(highest+1)} maxLength={10}
        value={amount} onChange={e=>setAmount(e.target.value)} disabled={pending}/>
      <button disabled={pending||!data}>Place Bid</button>
    </form>}
    {message&&<small role="status">{message.text}</small>}
  </article>
}

function Spotlight({work,works,slot,origin,close,reduced,owner,auction,market}) {
  const [colors,setColors]=useState({})
  const dialog=useRef(null)
  const target=useRef(null)
  useLayoutEffect(()=>{
    const node=dialog.current
    node.showModal()
    const r=target.current.getBoundingClientRect()
    if(!reduced) target.current.animate([
      {transform:'translate3d('+(origin.left-r.left)+'px,'+(origin.top-r.top)+'px,0) scale('+Math.min(origin.width/r.width,origin.height/r.height)+')'},
      {transform:'none'}
    ],{duration:420,easing:'cubic-bezier(.2,.75,.2,1)'})
    return ()=>node.close()
  },[origin,reduced])
  return <dialog ref={dialog} style={colors} className="cw-focus" aria-label={work.title || 'Artwork'}
    onCancel={close} onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <i className="cw-light"/>
    <div ref={target} className="cw-zoom" data-upload={uploaded(work)} style={{'--ratio':work.ratio}}><Frame work={work} slot={slot} focus onLoad={e=>setColors(palette(e.currentTarget,work.crop))}/></div>
    {auction?<><Balance market={market} works={works}/><AuctionDetails poster={work.id} market={market} owner={owner}/></>:<Feedback work={work} owner={owner} Icon={Icon}/>}
    <button className="cw-dismiss" aria-label="Close artwork" onClick={close}>×</button>
  </dialog>
}

const icons={
  comment:'M3 3h14v11H9l-5 4v-4H3z',
  left:'M17 10H3m6-6-6 6 6 6',right:'M3 10h14m-6-6 6 6-6 6',
  heart:'M10 17C7 14 2 11 2 6.8A4.4 4.4 0 0 1 10 4.5 4.4 4.4 0 0 1 18 6.8C18 11 13 14 10 17Z',
  lock:'M4 8h12v10H4zM6 8V6a4 4 0 0 1 8 0v2m-4 4v2',
  add:'M10 3v14M3 10h14',publish:'M10 13V2m-5 5 5-5 5 5M3 12v5h14v-5',
  replace:'M2 6h15l-4-4M18 14H3l4 4',
  remove:'M3 5h14M8 2h4M5 5l1 13h8l1-13M9 9v5m2-5v5',
  done:'M3 10l5 5 9-10'
}
function Icon({name}){
  return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={icons[name]}/>
  </svg>
}

let lastPublished=collection

const Backdrop=memo(function Backdrop(){
  return <><Room/><SurfaceFinish/></>
})

export default function CreativeWorks({onBack,reduced}) {
  const [works,setWorks]=useState(lastPublished)
  const [auction,setAuction]=useState(false)
  const [owner,setOwner]=useState(false)
  const market=useAuction(auction,owner)
  useEffect(()=>{
    let active=true
    queueMicrotask(()=>{ if(active)auctionBalance(visitorKey()).catch(()=>{}) })
    return ()=>{active=false}
  },[])
  const [login,setLogin]=useState(false)
  const [selectedId,select]=useState(null)
  const [origin,setOrigin]=useState(null)
  const [busy,setBusy]=useState(false)
  const [status,setStatus]=useState(null)
  function say(message){
    setStatus(previous=>message?{message,id:(previous?.id??0)+1}:null)
  }
  useEffect(()=>{
    if(!status)return
    const timer=setTimeout(()=>setStatus(null),2000)
    return ()=>clearTimeout(timer)
  },[status])
  const wall=useRef(null)
  const [bounds,setBounds]=useState(()=>({width:Math.max(innerWidth,1.45*innerHeight),height:innerHeight}))
  useLayoutEffect(()=>{
    const observer=new ResizeObserver(([{contentRect}])=>{
      setBounds(old=>old.width===contentRect.width && old.height===contentRect.height ? old : contentRect)
    })
    observer.observe(wall.current.firstElementChild)
    return ()=>observer.disconnect()
  },[])
  const {frames,lights}=useMemo(()=>arrange(works,bounds),[works,bounds])
  const published=useRef(lastPublished)
  const alive=useRef(false)
  const editing=useRef(false)
  const index=works.findIndex(work=>work.id===selectedId)
  const current=works[index]
  const behavior=reduced?'instant':'smooth'
  useEffect(()=>{
    alive.current=true
    document.title='Creative Works | IRI-WORLD'
    const controller=new AbortController()
    async function refresh(){
      if(controller.signal.aborted)return
      try {
        const before=lastPublished
        const data=await readBook('published',table,controller.signal)
        if(!controller.signal.aborted && before===lastPublished && data){
          published.current=lastPublished=data
          if(!editing.current)setWorks(data)
        }
      } catch {
        if(!controller.signal.aborted && !editing.current)say('Published works could not load.')
      }
    }
    queueMicrotask(refresh)
    return ()=>{
      controller.abort()
      alive.current=false
      document.title='IRI-WORLD'
      if(editing.current)lock()
    }
  },[])
  useEffect(()=>{
    const node=wall.current
    function wheel(e) {
      stop()
      if(e.ctrlKey || Math.abs(e.deltaX)>=Math.abs(e.deltaY) || node.scrollWidth<=node.clientWidth)return
      e.preventDefault()
      node.scrollLeft+=e.deltaY*(e.deltaMode===1?16:1)
    }
    let frame, speed=0, last=0, position=0
    function stop(){
      cancelAnimationFrame(frame)
      frame=null
    }
    function pan(time){
      position+=speed*Math.max(0,Math.min(40,time-last))
      last=time
      node.scrollLeft=position
      if(speed<0 ? position<=0 : position>=node.scrollWidth-node.clientWidth)stop()
      else frame=requestAnimationFrame(pan)
    }
    function edge(e){
      if(e.pointerType!=='mouse' || e.buttons || node.closest('.cw-room').querySelector('dialog,form'))return stop()
      const zone=Math.min(120,innerWidth*.13)
      const amount=Math.max(0,1-Math.min(e.clientX,innerWidth-e.clientX)/zone)
      if(!amount)return stop()
      speed=(e.clientX<innerWidth/2?-1:1)*amount**2*(reduced ? .25 : .65)
      if(!frame){
        last=performance.now()
        position=node.scrollLeft
        frame=requestAnimationFrame(pan)
      }
    }
    node.addEventListener('pointermove',edge)
    node.addEventListener('pointerleave',stop)
    node.addEventListener('pointerdown',stop)
    window.addEventListener('blur',stop)
    node.addEventListener('wheel',wheel,{passive:false})
    return ()=>{
      stop()
      node.removeEventListener('wheel',wheel)
      node.removeEventListener('pointermove',edge)
      node.removeEventListener('pointerleave',stop)
      node.removeEventListener('pointerdown',stop)
      window.removeEventListener('blur',stop)
    }
  },[reduced])
  function close(){select(null);setOrigin(null);setLogin(false)}
  function reveal(i,list=works){
    select(list[i].id)
    requestAnimationFrame(()=>wall.current?.querySelectorAll('.cw-bay')[i]?.scrollIntoView({behavior,block:'nearest',inline:'center'}))
  }
  async function enter(e){
    e.preventDefault()
    const form=new FormData(e.currentTarget)
    setBusy(true);say('')
    try {
      if(!await unlock(form.get('email'),form.get('password')))return say('Could not unlock.')
      const draft=await readBook('draft',table)
      if(!alive.current)return await lock()
      editing.current=true
      setWorks(draft ?? published.current)
      setOwner(true);close()
    } catch {await lock();say('Could not open the exhibition draft.')}
    finally {setBusy(false)}
  }
  async function save(action){
    setBusy(true)
    try {
      await writeBook('draft',works,table)
      if(action==='publish'){
        await writeBook('published',works,table)
        published.current=lastPublished=works
        say(local?'Published on this browser':'Published')
      } else {
        await lock()
        editing.current=false
        setOwner(false);setWorks(published.current);close();say('')
        if(action==='leave')onBack()
      }
    } catch {say('Save failed. Please retry before leaving.')}
    finally {setBusy(false)}
  }
  function update(next){setWorks(next);say('Draft · saved on lock')}
  function patch(fields){update(works.map(w=>w.id===selectedId?{...w,...fields}:w))}
  function move(delta){
    const next=[...works]
    next.splice(index+delta,0,...next.splice(index,1))
    update(next);reveal(index+delta,next)
  }
  async function upload(e,replace){
    const file=e.target.files[0]
    e.target.value=''
    if(!file)return
    setBusy(true)
    try {
      const bitmap=await createImageBitmap(file)
      const {width,height}=bitmap
      bitmap.close()
      const art={src:await imageData(file),width,height,ratio:width/height,crop:null}
      if(replace){patch(art);reveal(index)}
      else {
        const next=[...works,{...art,id:crypto.getRandomValues(new Uint32Array(3)).join('-'),finish:works.length%3,title:file.name.replace(/\.[^.]+$/,''),story:'',size:33,level:37}]
        update(next);reveal(works.length,next)
      }
    } catch {say('Choose a PNG, JPEG or WebP poster.')}
    finally {setBusy(false)}
  }
  function leave(){
    if(busy)return
    if(owner)save('leave')
    else onBack()
  }
  const picker=replace=><label className="cw-upload">
    <Icon name={replace?'replace':'add'}/>{replace?'Replace':'Add Poster'}
    <input disabled={busy} type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>upload(e,replace)}/></label>
  return <section className="cw-room" data-auction={auction} aria-label="Creative Works" onKeyDown={e=>{
    if(e.key!=='Escape')return
    if(e.currentTarget.querySelector('#cw-collection:popover-open')){e.stopPropagation();return}
    e.stopPropagation()
    e.preventDefault()
    if(busy)return
    if(origin){setOrigin(null);if(!owner||auction)select(null)}
    else if(selectedId!==null||login)close()
    else leave()
  }}>
    <Backdrop/>
    <div ref={wall} className="cw-wall" tabIndex={0} aria-label="Exhibition wall">
      <div className="cw-wall-track">
        {lights.map((style,i)=><i key={i} className="cw-patch" style={style}/>)}
        {works.map((w,i)=><div className="cw-bay" key={w.id} data-center={i%slots.length===6}
          style={{...frames[i],visibility:origin&&w.id===selectedId?'hidden':undefined}}>
          {i%slots.length===6 && <svg className="cw-hanger" viewBox="0 0 156 68" preserveAspectRatio="none" aria-hidden="true">
            <path d="M26 68L58 6H98L130 68" stroke="#94633d" fill="none"/>
            <path fill="#d57b40" stroke="#96512c" d="M58 1H98V9H58Z"/>
          </svg>}

          <button className="cw-art" disabled={busy} aria-label={w.title||'Untitled'} onClick={e=>{
            if(owner&&!auction)reveal(i)
            else {setOrigin(e.currentTarget.getBoundingClientRect());select(w.id)}
          }}>
            <Frame work={w} slot={i}/>
            {auction&&<BidPlaque lot={market.data?.lots[w.id]} ready={!!market.data}/>}
          </button>
        </div>)}
      </div>
    </div>
    <Furniture/>
    <PullCord reduced={reduced} onSwitch={()=>{select(null);setAuction(value=>!value)}}/>
    {auction&&!origin&&<Balance market={market} works={works}/>}
    <button className="cw-back" onClick={leave}><Icon name="left"/>Locker</button>
    <button className="cw-key" aria-label={owner?'Save draft and lock':'A little secret...'} disabled={busy}
      onClick={()=>owner?save('lock'):setLogin(!login)}><Icon name={owner?'lock':'heart'}/></button>
    {login && <form className="cw-paper" onSubmit={enter}>
      {configured && <input aria-label="Email" type="email" name="email" required placeholder="Email"/>}
      {configured||local?<><input autoFocus aria-label="Secret code" type="password" name="password" placeholder="A little secret…" required/>
        <button disabled={busy}>Unlock</button></>:'Editing unavailable'}
      <button type="button" disabled={busy} onClick={close}>Close</button>
    </form>}
    {owner && !auction && <fieldset disabled={busy} className="cw-paper" aria-label="Poster editor">
      {picker(false)}<button className="cw-primary" onClick={()=>save('publish')}><Icon name="publish"/>Publish</button>
      {current && <>
        <div className="cw-order">
          <strong>Poster {index+1} / {works.length}</strong>
          <button aria-label="View poster and moderate comments" onClick={()=>{
            const button=wall.current.querySelectorAll('.cw-art')[index]
            setOrigin(button.getBoundingClientRect())
          }}><Icon name="comment"/></button>
          <button aria-label="Move poster earlier" disabled={!index} onClick={()=>move(-1)}><Icon name="left"/></button>
          <button aria-label="Move poster later" disabled={index===works.length-1} onClick={()=>move(1)}><Icon name="right"/></button>
        </div>
        <label>Title<input placeholder="Untitled" value={current.title} onChange={e=>patch({title:e.target.value})}/></label>
        <label>Design story<textarea rows={2} placeholder="About this design..." value={current.story} onChange={e=>patch({story:e.target.value})}/></label>
        <div className="cw-actions">
          {picker(true)}
          <button className="cw-remove" onClick={()=>{if(confirm('Remove this framed work?')){update(works.filter(w=>w!==current));close()}}}><Icon name="remove"/>Remove</button>
          <button className="cw-primary" onClick={close}><Icon name="done"/>Done</button>
        </div>
      </>}
    </fieldset>}
    {status && <small key={status.id} role="status">{status.message}</small>}
    {current && origin && <Spotlight key={current.id} works={works} auction={auction} market={market} owner={owner} work={current} slot={index} origin={origin} close={owner&&!auction?()=>setOrigin(null):close} reduced={reduced}/>}
  </section>
}
