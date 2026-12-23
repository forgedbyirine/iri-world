import { useEffect, useRef, useState } from 'react'
import { posterFeedback } from '../diary/storage'

import { visitorKey } from './visitor'

export function Feedback({work,owner,Icon}){
  const [data,setData]=useState(null)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(false)
  const [open,setOpen]=useState(false)
  const composer=useRef(null)
  const request=useRef(0)
  const writing=useRef(false)
  useEffect(()=>{
    if(open)composer.current?.scrollIntoView({block:'nearest'})
  },[open])
  const poster=String(work.id)
  useEffect(()=>{
    let active=true
    function refresh(){
      if(writing.current)return
      const id=++request.current
      posterFeedback({poster,visitor:visitorKey(),action:'read'}).then(result=>{
        if(active&&id===request.current){setData(result);setError(false)}
      }).catch(()=>{if(active&&id===request.current)setError(true)})
    }
    refresh()
    window.addEventListener('focus',refresh)
    return ()=>{active=false;window.removeEventListener('focus',refresh)}
  },[poster,open])
  async function send(action,fields={}){
    if(writing.current)return false
    writing.current=true
    request.current++
    setBusy(true)
    setError(false)
    try{
      setData(await posterFeedback({poster,visitor:visitorKey(),action,...fields}))
      return true
    }catch{setError(true);return false}
    finally{writing.current=false;setBusy(false)}
  }
  async function post(e){
    e.preventDefault()
    const form=e.currentTarget
    const {nickname,message}=Object.fromEntries(new FormData(form))
    if(message.trim()&&await send('comment',{nickname,message}))form.elements.message.value=''
  }
  return <article className="cw-description">
    <strong>{work.title||'Untitled'}</strong>
    {work.story&&<p>{work.story}</p>}
    <div className="cw-counts">
      <button aria-label={data?.liked?'Unlike':'Like'} aria-pressed={!!data?.liked} disabled={!data||busy}
        onClick={()=>send(data.liked?'unlike':'like')}><Icon name="heart"/>{data?.likes??'–'}</button>
      <button aria-label="Comments" aria-expanded={open} onClick={()=>setOpen(!open)}>
        <Icon name="comment"/>{data?.comments.length??'–'}</button>
    </div>
    {error&&<small role="alert">Could not connect. <button onClick={()=>send('read')}>Retry</button></small>}
    {open&&<section className="cw-comments">
      <form ref={composer} onSubmit={post}>
        <input name="nickname" aria-label="Nickname" placeholder="Nickname (optional)" maxLength={32}/>
        <textarea name="message" aria-label="Comment" placeholder="Leave a comment…" rows={2} maxLength={500} required/>
        <button disabled={busy||!data}>Post</button>
      </form>
      {data?.comments.map(c=><p key={c.id}>
        {owner&&<button aria-label="Delete comment" disabled={busy} onClick={()=>send('delete',{id:c.id})}><Icon name="remove"/></button>}
        <b>{c.nickname||'Anonymous'}</b><br/>{c.message}
      </p>)}
    </section>}
  </article>
}
