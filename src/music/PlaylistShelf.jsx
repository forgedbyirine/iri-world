import {useEffect,useRef,useState} from 'react'
import {configured} from '../diary/storage'
import {Choice,Icon,Sheet} from './IrifiUI'
import {coverImage,loadShelf,login} from './shelf'
import './shelf.css'

function CoverField({value}){
  const [clear,setClear]=useState(false)
  return <>
    <label>Custom cover (optional)
      <input type="file" name="image" accept="image/jpeg,image/png,image/webp" disabled={clear}/>
    </label>
    {value&&<label className="ir-reset"><input type="checkbox" name="clear" checked={clear}
      onChange={e=>setClear(e.target.checked)}/>Restore original cover</label>}
  </>
}

export default function PlaylistShelf({lists,cd,select,state,apply,loading,legacyEditor}){
  const session=useRef(null)
  const [editing,setEditing]=useState(false)
  const [form,show]=useState(null)
  const [busy,setBusy]=useState(false)
  const [message,say]=useState('')
  const [target,mark]=useState(null)
  const dragging=useRef(null)
  const alive=useRef(false)
  useEffect(()=>{
    alive.current=true
    return ()=>{
      alive.current=false
      session.current?.close().catch(()=>{})
      session.current=null
    }
  },[])
  function lock(){
    session.current?.close().catch(()=>{})
    session.current=null
    setEditing(false)
    show(null)
    say('')
  }
  function open(action,item){
    say('')
    show({action,item,version:state.version})
  }
  async function run(task){
    if(busy)return
    setBusy(true)
    say('')
    try{
      const updated=await task()
      if(alive.current){
        apply(updated)
        show(null)
      }
    }catch(err){
      if(err.state)apply(err.state)
      if(err.status===403||err.status===409){
        if(err.status===403)lock()
        show(null)
      }
      say(err.message||'Unable to save. Try again.')
    }finally{setBusy(false)}
  }
  function submit(e){
    e.preventDefault()
    const fields=new FormData(e.currentTarget)
    const {action,item,version}=form
    run(async()=>{
      if(action==='unlock'){
        const auth=await login(fields.get('email'),fields.get('password'))
        try{
          const data=await loadShelf({action},auth)
          if(!alive.current){await auth.close();return}
          session.current=auth
          setEditing(true)
          return data
        }catch(err){await auth.close();throw err}
      }
      const body={action,id:item?.id,version}
      if(action!=='remove'){
        body.name=fields.get('name')
        body.url=fields.get('url')
        const file=fields.get('image')
        body.cover=file?.size?await coverImage(file):fields.has('clear')?'':item?.customCover||''
      }
      return loadShelf(body,session.current)
    })
  }
  function move(i,to){
    if(to===i||to<0||to>=state.lists.length)return
    run(()=>loadShelf({action:'move',version:state.version,id:lists[i].id,to},session.current))
  }
  function drag(e){
    if(dragging.current===null)return
    const row=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-shelf-index]')
    if(row){
      mark(Number(row.dataset.shelfIndex))
      row.scrollIntoView({block:'nearest'})
    }
  }
  const title={unlock:'Unlock playlists',add:'Add playlist',edit:'Edit playlist',remove:'Remove playlist?'}
  const toggle=editing?'Lock playlists':'Unlock playlists'
  return <><nav aria-label="Music" className="ir-shelf" data-editing={editing}>
    <button className="ir-home" aria-current="page" onClick={()=>select(Math.max(0,lists.findIndex(p=>p.defaultMix)))}><Icon name="home"/>Home</button>
    <h2><span>Playlists</span>
      {lists.length>0&&<Choice label="Choose playlist" options={lists.map(p=>p.name)} selected={cd} onSelect={select}/>}
      <button className="ir-lock" aria-label={toggle} title={toggle} disabled={busy}
        onClick={()=>editing?lock():open('unlock')}><Icon name={editing?'unlock':'lock'}/></button>
    </h2>
    {loading&&<small role="status">Loading playlists…</small>}
    <div className="ir-shelf-items">
      {lists.map((p,i)=><div key={p.id} className="ir-shelf-item" data-shelf-index={p.legacy?undefined:i} data-drop={target===i}>
        <button className="ir-playlist" title={p.name} aria-current={cd===i?'true':undefined} onClick={()=>select(i)}>
          {p.cover?<img className="ir-moon" src={p.cover} alt=""/>:<span className="ir-moon"/>}
          <span>{p.name}</span>
        </button>
        {editing&&!p.legacy&&<div className="ir-tools">
          <button disabled={busy} aria-label={'Edit '+p.name} onClick={()=>open('edit',p)}><Icon name="edit"/></button>
          <button disabled={busy} aria-label={'Remove '+p.name} onClick={()=>open('remove',p)}><Icon name="trash"/></button>
          <button disabled={busy||state.lists.length<2} className="ir-drag" aria-label={'Reorder '+p.name+' with up or down arrows'}
            title="Drag or use up and down arrows" onKeyDown={e=>{
              if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();move(i,i+(e.key==='ArrowUp'?-1:1))}
            }}
            onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);dragging.current=i}}
            onPointerMove={drag} onLostPointerCapture={()=>{dragging.current=null;mark(null)}}
            onPointerUp={()=>{if(target!==null)move(i,target)}}><Icon name="grip"/></button>
        </div>}
      </div>)}
      {editing&&<button className="ir-add" disabled={busy} onClick={()=>open('add')}>+ Add playlist</button>}
      {editing&&legacyEditor&&<button className="ir-add" onClick={legacyEditor}>Edit music collection</button>}
    </div>
    {!form&&message&&<small role="alert">{message}</small>}
    <div className="ir-decals" aria-hidden="true"/>
  </nav>
    {form&&<Sheet title={title[form.action]} close={()=>{if(!busy){show(null);say('')}}}>
      <form onSubmit={submit}>
        {form.action==='unlock'?<>
          {configured&&<label>Diary owner email<input type="email" autoComplete="username" name="email" required/></label>}
          <label>{configured?'Password':'Owner code'}<input name="password" type="password" autoComplete="current-password" required/></label>
        </>:form.action==='remove'?<p>Remove “{form.item.name}” from IRIFI? Your Spotify playlist will stay intact.</p>:<>
          {form.action==='add'&&<label>Spotify playlist URL<input type="url" name="url" required placeholder="https://open.spotify.com/playlist/…"/></label>}
          <label>Custom playlist name (optional)<input name="name" maxLength={80} defaultValue={form.item?.customName} placeholder={form.item?.title||'Use Spotify name'}/></label>
          <CoverField value={form.item?.customCover}/>
          {form.action==='add'&&<small>Public playlists only. If Spotify limits track access, visitors can use the Spotify embed.</small>}
        </>}
        {message&&<p role="alert">{message}</p>}
        <div className="ir-confirm">
          <button type="button" disabled={busy} onClick={()=>show(null)}>Cancel</button>
          <button className="ir-action" disabled={busy}>{busy?'Please wait…':({unlock:'Unlock',add:'Add',edit:'Save',remove:'Remove'})[form.action]}</button>
        </div>
      </form>
    </Sheet>}
  </>
}
