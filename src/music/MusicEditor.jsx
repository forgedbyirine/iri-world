import { useEffect, useRef, useState } from 'react'
import { configured, lock, publish, readCollection, unlock } from './collection'
import { Choice, Confirm, Icon } from './IrifiUI'

const fields = { title: 'Title', artist: 'Artist', source: 'Spotify link or authorised audio URL', cover: 'Album artwork URL', note: 'Why I love it' }

export default function MusicEditor({ close, saved }) {
  const dialog = useRef(null)
  const [lists, setLists] = useState(null)
  const [selected, choose] = useState(0)
  const [confirmRemove,setConfirmRemove] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const list = lists?.[selected]

  useEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => { node.close(); void lock() }
  }, [])

  function edit(changes) {
    setLists(lists.map((item,i) => i === selected ? {...item,...changes} : item))
  }
  function move(i, delta) {
    const songs = [...list.songs]
    songs.splice(i+delta,0,...songs.splice(i,1))
    edit({songs})
  }
  async function submit(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      if (!lists) {
        await unlock(form.get('email'),form.get('password'))
        setLists(await readCollection())
      } else {
        await publish(lists)
        saved(lists,selected)
      }
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }

  return <dialog className="music-editor" ref={dialog} aria-label="Edit my collection"
    onKeyDown={e => e.stopPropagation()} onCancel={e => { e.preventDefault(); if (!busy) close() }}>
    <form onSubmit={submit}>
      <header><strong>My CD collection</strong><button className="ir-close" aria-label="Close editor" type="button" disabled={busy} onClick={close}><Icon name="close"/></button></header>
      {!configured ? <p>Owner editing needs a Music account and database. See the Music setup guide in the project.</p> :
      <fieldset disabled={busy}>
        {!lists ? <>
          <label>Music owner email<input name="email" type="email" autoComplete="username" required /></label>
          <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        </> : <>
          <div>Choose a CD
            <Choice label="Choose a CD" options={lists.map(p=>p.name || 'Untitled')} selected={selected} onSelect={choose}/>
          </div>
          <button type="button" onClick={() => {
            setLists([...lists,{name:'',note:'',songs:[]}]); choose(lists.length)
          }}>+ Mood playlist</button>
          {!list.current && <>
            <button type="button" onClick={()=>setConfirmRemove(true)}>Remove playlist</button>
            {confirmRemove&&<Confirm title="Remove this playlist and its entries from the draft?"
              action="Remove" cancel={()=>setConfirmRemove(false)} accept={()=>{
                setConfirmRemove(false)
                setLists(lists.filter((_,i) => i !== selected)); choose(0)
              }}/>}
            <label>Mood or playlist name<input value={list.name} maxLength={36} onChange={e => edit({name:e.target.value})}/></label>
          </>}
          <label>Playlist note<textarea maxLength={260} value={list.note} onChange={e => edit({note:e.target.value})}/></label>
          <p>Add individual Spotify tracks, a Spotify mix, or audio you have permission to share. Changes apply to IRI-WORLD only.</p>
          {list.songs.map((song,i) => <details key={i}>
            <summary>{i+1}. {song.title || 'New entry'}</summary>
            {Object.entries(fields).map(([field,label]) => <label key={field}>{label}
              <input value={song[field]} maxLength={field === 'source' || field === 'cover' ? 2048 : 260}
                onChange={e => edit({songs:list.songs.map((s,j) => i === j ? {...s,[field]:e.target.value} : s)})}/>
            </label>)}
            <button type="button" disabled={i===0} onClick={() => move(i,-1)}>Earlier</button>
            <button type="button" disabled={i===list.songs.length-1} onClick={() => move(i,1)}>Later</button>
            <button type="button" onClick={() => edit({songs:list.songs.filter((_,j) => j!==i)})}>Remove</button>
          </details>)}
          <button type="button" onClick={() => edit({songs:[...list.songs,{title:'',artist:'',source:'',cover:'',note:''}]})}>+ Add song</button>
        </>}
        <button type="submit">{busy ? 'One moment…' : lists ? 'Publish collection' : 'Sign in'}</button>
      </fieldset>}
      {error && <p role="alert">{error}</p>}
    </form>
  </dialog>
}
