import { useCallback, useEffect, useRef, useState } from 'react'
import { visitorKey } from '../works/visitor'
import { configured, db, spotifyItem, unlock, lock } from './collection'
import { Choice, Confirm, Cover, Icon, Sheet } from './IrifiUI'

const orders=['Recent','Most liked']

async function board(action,fields,owner) {
  const visitor=visitorKey()
  if(configured){
    const client=await db()
    const params=Object.fromEntries(Object.entries({action,visitor,...fields}).map(([k,v])=>['p_'+k,v]))
    const {data,error}=await client.rpc('music_board',params)
    if(error) throw Error(error.code==='P0001'?error.message:'Recommendations unavailable. Check the music board setup.')
    return data
  }
  const response=await fetch('/api/music-requests',{
    method:'POST',headers:{'Content-Type':'application/json',...(owner?{'X-Owner':owner}:{})},
    body:JSON.stringify({visitor,action,...fields}),
  })
  const data=await response.json()
  if(!response.ok) throw Error(data.message)
  return data
}

export function OwnerAccess({owner,setOwner}) {
  const [error,setError]=useState('')
  async function signIn(event){
    event.preventDefault()
    const form=new FormData(event.currentTarget)
    const password=form.get('password')
    try {
      if(configured){
        await unlock(form.get('email'),password)
        setOwner(true)
      }else{
        const res=await fetch('/api/local-unlock',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({password})})
        const token=res.headers.get('X-Owner')
        if(!res.ok||!token) throw Error('Check the local owner code.')
        setOwner(token)
      }
    }catch(err){setError(err.message)}
  }
  if(owner) return <button className="ir-action" onClick={async()=>{
    setOwner(null)
    if(configured)await lock()
    else await fetch('/api/poster-feedback/logout',{method:'POST',headers:{'X-Owner':owner}})
  }}>End moderation</button>
  return <details><summary>Owner moderation</summary><form onSubmit={signIn}>
    {configured && <input required type="email" name="email" placeholder="Music owner email" autoComplete="username"/>}
    <input required type="password" name="password" autoComplete="current-password" placeholder={configured?'Password':'Local owner code'}/>
    <button className="ir-action">Sign in</button>{error&&<p role="alert">{error}</p>}
  </form></details>
}

export default function Recommendations({active,owner}) {
  const [rows,setRows]=useState(null)
  const [sort,setSort]=useState('Recent')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [dialog,setDialog]=useState(null)
  const [confirmDelete,setConfirmDelete]=useState(false)
  const sequence=useRef(0)
  const request=useCallback(async(action='list',fields={})=>{
    const id=++sequence.current
    if(action!=='list')setBusy(true)
    try{
      const result=await board(action,fields,owner)
      if(id!==sequence.current)return
      setRows(result)
      setError('')
      if(action!=='list')setDialog(null)
    }catch(err){
      if(id===sequence.current)setError(err instanceof SyntaxError?'Recommendations unavailable. Please retry.':err.message)
    }finally{if(action!=='list')setBusy(false)}
  },[owner])
  useEffect(()=>{
    if(!active || busy || dialog)return
    const initial=setTimeout(request,0)
    const refresh=()=>{if(!document.hidden)request()}
    const timer=setInterval(refresh,12000)
    window.addEventListener('focus',refresh)
    return ()=>{clearTimeout(initial);clearInterval(timer);window.removeEventListener('focus',refresh)}
  },[active,busy,dialog,request])
  function submit(event){
    event.preventDefault()
    const fields=Object.fromEntries([...new FormData(event.currentTarget)].map(([key,value])=>[key,value.trim()]))
    if(!fields.title||!fields.artist)return setError('Enter both a title and an artist.')
    if(fields.link){
      const item=spotifyItem(fields.link)
      if(item?.[1]!=='track')return setError('Use a Spotify track link, or leave the link blank.')
      fields.link='https://open.spotify.com/track/'+item[2]
    }
    request('add',fields)
  }
  const ordered=sort==='Recent'?rows:[...(rows||[])].sort((a,b)=>b.likes-a.likes||b.id-a.id)
  const open=value=>{setError('');setConfirmDelete(false);setDialog(value)}
  return <aside className="ir-community" aria-label="Song recommendations">
    <div className="ir-compose">
      <h2>Recommend a Song <Icon name="heart"/></h2>
      <button onClick={()=>open('new')} aria-label="Recommend a song">
        <span><Icon name="note"/> Song name – Artist</span><b><Icon name="send"/></b>
      </button>
    </div>
    <div className="ir-sort"><h2>From Others <Icon name="heart"/></h2>
      <Choice label="Sort recommendations" options={orders} selected={orders.indexOf(sort)}
        onSelect={index=>setSort(orders[index])}/>
    </div>
    <div className="ir-posts">
      {!dialog&&error&&<button role="alert" onClick={()=>request()}>{error} Retry</button>}
      {!rows&&!error&&<p>Loading…</p>}
      {rows?.length===0&&<p className="ir-empty"><Icon name="heart"/>Be the first to recommend a song.</p>}
      {ordered?.map(row=><div className="ir-post" key={row.id}>
        <Cover seed={row.id}/>
        <button className="ir-title" onClick={()=>open(row)}><strong>{row.title}</strong><small>{row.artist}</small></button>
        <span className="ir-by">by {row.nickname||'anon'}</span>
        <button disabled={busy} aria-label={(row.liked?'Unlike ':'Like ')+row.title} aria-pressed={!!row.liked}
          onClick={()=>request(row.liked?'unlike':'like',{id:row.id})}>
          <Icon name="heart" solid={!!row.liked}/>{row.likes>0&&<small>{row.likes}</small>}
        </button>
        <button aria-label={'Details for '+row.title} onClick={()=>open(row)}><Icon name="more"/></button>
      </div>)}
    </div>
    {active&&dialog&&<Sheet title={dialog==='new'?'Recommend a Song ♡':dialog.title} close={()=>open(null)}>
      {dialog==='new'?<form onSubmit={submit}>
        <label>Song title<input name="title" required maxLength="100" placeholder="Song name"/></label>
        <label>Artist<input name="artist" required maxLength="100"/></label>
        <label>Spotify link (optional)<input name="link" type="url" maxLength="300" placeholder="https://open.spotify.com/track/…"/></label>
        <label>Nickname (optional)<input name="nickname" maxLength="32" placeholder="Anonymous"/></label>
        <button className="ir-action" disabled={busy}>{busy?'Sending…':'Send recommendation'}</button>
      </form>:<>
        <p>{dialog.artist} · Recommended by {dialog.nickname||'anon'}</p>
        {dialog.link&&<a target="_blank" rel="noreferrer" href={dialog.link}>Open in Spotify ↗</a>}
        {owner&&<button className="ir-action" disabled={busy}
          onClick={()=>setConfirmDelete(true)}>Delete recommendation</button>}
        {owner&&confirmDelete&&<Confirm title="Delete this recommendation?" action="Delete"
          cancel={()=>setConfirmDelete(false)}
          accept={()=>{setConfirmDelete(false);request('delete',{id:dialog.id})}}/>}
      </>}
      {error&&<p role="alert">{error}</p>}
    </Sheet>}
  </aside>
}
