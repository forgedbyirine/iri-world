import {configured,local} from '../diary/storage'
import {spotifyItem} from './collection'
import tracks from './dark-rnb.json'

export const dark='7wQgOC5tOEXaKaqQcy898f'
export const initialShelf={version:0,lists:[{id:dark,title:'Dark R&B'}]}
const previews=new Map(tracks.map(song=>[song.source,song.preview]))

export function playlists(state,legacy){
  const managed=state.lists.map(p=>{
    const source='https://open.spotify.com/playlist/'+p.id
    const name=p.name||(p.id===dark?'Dark R&B':p.title)
    const cover=p.cover||(p.id===dark?'':p.image)
    const songs=p.songs?.map(song=>({...song,preview:song.preview||previews.get(song.source)||''}))
      ?? (p.id===dark?tracks:[{title:name,artist:'Spotify playlist',cover,source}])
    return {...p,defaultMix:p.id===dark,customName:p.name,customCover:p.cover,name,cover,source,songs,embedOnly:!p.songs&&p.id!==dark}
  })
  // Existing owner-supplied audio files and mixes remain playable.
  const extra=[]
  for(const [i,list] of legacy.entries()){
    const other=list.songs.filter(song=>spotifyItem(song.source)?.[2]!==dark)
    if(!other.length)continue
    const original=managed.find(p=>p.id===dark)
    if(original&&other.length!==list.songs.length){
      original.songs=list.songs.flatMap(song=>spotifyItem(song.source)?.[2]===dark?original.songs:[song])
      original.note=list.note
    }else extra.push({...list,id:'legacy-'+i,legacy:true,songs:other,cover:other[0].cover})
  }
  return managed.concat(extra)
}

export async function loadShelf(body,session,version){
  const token=session&&await session.token()
  const response=await fetch('/api/irifi',body?{
    method:'POST',headers:{'Content-Type':'application/json','X-Owner':token},body:JSON.stringify(body)
  }:{cache:'no-store',headers:{'X-IRIFI-Version':String(version)}})
  if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Playlist server is unavailable.')
  const data=await response.json()
  if(!response.ok)throw Object.assign(Error(data.message),{state:data.state,status:response.status})
  return data
}

export async function login(email,password){
  // Use the diary endpoint and owner check with a separate, memory-only session.
  if(local){
    const res=await fetch('/api/local-unlock',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password})})
    const token=res.headers.get('X-Owner')
    if(!res.ok||!token)throw Error(res.status===429?'Try again in a minute.':'Check the owner code.')
    return {token:()=>token,close:()=>fetch('/api/poster-feedback/logout',{method:'POST',headers:{'X-Owner':token},keepalive:true})}
  }
  if(!configured)throw Error('Set up the diary owner account to edit playlists.')
  const {createClient}=await import('@supabase/supabase-js')
  const client=createClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    {auth:{storageKey:'irifi-shelf',persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  const {error}=await client.auth.signInWithPassword({email,password})
  if(error)throw Error('Check the diary owner email and password.')
  return {
    token:async()=>(await client.auth.getSession()).data.session?.access_token||'',
    close:()=>client.auth.signOut({scope:'local'})
  }
}

export async function coverImage(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10000000)
    throw Error('Choose a JPG, PNG or WebP under 10 MB.')
  const image=await createImageBitmap(file)
  const size=Math.min(image.width,image.height)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=Math.min(480,size)
  const ctx=canvas.getContext('2d')
  ctx.drawImage(image,(image.width-size)/2,(image.height-size)/2,size,size,0,0,canvas.width,canvas.height)
  image.close()
  return canvas.toDataURL('image/jpeg',.8)
}
