import { playlistId, spotifyReader } from './irifiSpotify.js'

const dark='7wQgOC5tOEXaKaqQcy898f'
const initial=()=>({version:0,lists:[{id:dark,title:'Dark R&B'}]})
const invalid=message=>Object.assign(new Error(message),{status:400})

export function sqliteShelf(connect,sessions) {
  async function table(){
    const db=await connect()
    db.exec('CREATE TABLE IF NOT EXISTS irifi_shelf (id INTEGER PRIMARY KEY, version INTEGER, content TEXT)')
    db.prepare('INSERT OR IGNORE INTO irifi_shelf VALUES (1,0,?)').run(JSON.stringify(initial().lists))
    return db
  }
  return {
    owner:token=>sessions.get(token)>Date.now(),
    async load(){
      const row=(await table()).prepare('SELECT * FROM irifi_shelf WHERE id=1').get()
      return {version:row.version,lists:JSON.parse(row.content)}
    },
    async save(version,lists){
      return (await table()).prepare('UPDATE irifi_shelf SET version=version+1,content=? WHERE id=1 AND version=?')
        .run(JSON.stringify(lists),version).changes===1
    }
  }
}

function custom(body){
  const {name='',cover=''}=body
  if(typeof name!=='string'||name.length>80)throw invalid('Use a name of up to 80 characters.')
  if(typeof cover!=='string'||cover.length>180000||(cover&&!/^data:image\/(jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(cover)))
    throw invalid('Choose a smaller cover image.')
  return {name:name.trim(),cover}
}

async function change(body,lists,reader){
  if(body.action==='add'){
    const id=playlistId(body.url)
    if(!id)throw invalid('Paste a Spotify playlist link from open.spotify.com.')
    if(lists.some(p=>p.id===id))throw invalid('This playlist is already here.')
    const fields=custom(body)
    const list=await reader.read({id})
    if(!list)throw invalid('Spotify could not load that playlist. Check that it is public and try again.')
    lists.push({...list,...fields})
    return
  }
  const index=lists.findIndex(p=>p.id===body.id)
  if(index<0)throw invalid('Playlist not found. Refresh and try again.')
  if(body.action==='edit')Object.assign(lists[index],custom(body))
  else if(body.action==='remove'){
    lists.splice(index,1)
  }else if(body.action==='move'){
    if(!Number.isInteger(body.to)||body.to<0||body.to>=lists.length)throw invalid('Invalid position.')
    lists.splice(body.to,0,lists.splice(index,1)[0])
  }else throw invalid('Unknown playlist action.')
}

async function parse(req){
  if(req.headers['content-type']?.split(';')[0]!=='application/json')throw invalid('Expected JSON.')
  if(req.body&&typeof req.body==='object')return req.body
  let text=''
  req.setEncoding('utf8')
  for await(const chunk of req){
    text+=chunk
    if(text.length>190000)throw invalid('Cover is too large.')
  }
  try{return JSON.parse(text)}catch{throw invalid('Expected JSON.')}
}

export function playlistApi(store,env,reader=spotifyReader(env)){
  let syncing
  async function refresh(){
    const state=await store.load()
    const due=state.lists.filter(reader.due)
    if(!due.length)return state
    for(const list of due){
      const data=await reader.read(list)
      Object.assign(list,data||{stale:true,checked:Date.now()})
    }
    if(!await store.save(state.version,state.lists))return store.load()
    state.version++
    return state
  }
  return async (req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Type','application/json')
    const send=(status,data)=>{res.statusCode=status;res.end(JSON.stringify(data))}
    try{
      if(req.method==='GET'){
        syncing??=refresh().finally(()=>{syncing=null})
        const state=await syncing
        return send(200,req.headers['x-irifi-version']===String(state.version)?{version:state.version}:state)
      }
      if(req.method!=='POST')return send(405,{message:'Use GET or POST.'})
      const token=req.headers['x-owner']
      const denied=()=>send(403,{message:'Unlock with the diary owner account.'})
      if(!token||!await store.owner(token))return denied()
      const body=await parse(req)
      const state=await store.load()
      if(body.action==='unlock')return send(200,state)
      const conflict=async()=>send(409,{message:'Playlists changed. Check the latest list and try again.',state:await store.load()})
      if(body.version!==state.version)return conflict()
      await change(body,state.lists,reader)
      if(!await store.owner(token))return denied()
      if(!await store.save(state.version,state.lists))return conflict()
      send(200,{version:state.version+1,lists:state.lists})
    }catch(err){
      if(err.status===400)return send(400,{message:err.message})
      send(503,{message:'Playlist storage unavailable. Please try again.'})
    }
  }
}
