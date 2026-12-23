// Only this server module handles the playlist reader's credentials.
const validId=/^[a-zA-Z0-9]{22}$/
export function playlistId(value) {
  return typeof value==='string' && /^https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?playlist\/([a-zA-Z0-9]{22})\/?(?:[?#].*)?$/.exec(value.trim())?.[1]
}
const secure=value=>typeof value==='string' && value.startsWith('https://') ? value : ''
const fiveMinutes=300000

export function spotifyReader(env,request=fetch) {
  const {SPOTIFY_CLIENT_ID:id,SPOTIFY_CLIENT_SECRET:secret,SPOTIFY_REFRESH_TOKEN:refresh}=env
  let token,expires=0,backoff=0
  async function json(url,init) {
    if(backoff>Date.now())throw Error('Rate limit')
    const res=await request(url,{...init,signal:AbortSignal.timeout(9000),redirect:'error'})
    if(res.status===429)backoff=Date.now()+1000*(Number(res.headers.get('retry-after'))||60)
    if(res.status===401)expires=0
    if(!res.ok)throw Error('Spotify unavailable')
    return res.json()
  }
  async function access() {
    if(expires>Date.now())return token
    const data=await json('https://accounts.spotify.com/api/token',{
      method:'POST',headers:{Authorization:'Basic '+Buffer.from(id+':'+secret).toString('base64')},
      body:new URLSearchParams(refresh?{grant_type:'refresh_token',refresh_token:refresh}:{grant_type:'client_credentials'})
    })
    if(!data.access_token)throw Error('Spotify authorization failed')
    token=data.access_token
    expires=Date.now()+(data.expires_in-60)*1000
    return token
  }
  async function tracks(list) {
    const base='https://api.spotify.com/v1/playlists/'+list.id
    const get=async path=>json(base+path,{headers:{Authorization:'Bearer '+await access()}})
    const meta=await get('?fields=name,public,images,snapshot_id')
    if(meta.public!==true||!meta.name)return null
    const info={title:meta.name,image:secure(meta.images?.[0]?.url)}
    if(list.songs && meta.snapshot_id && meta.snapshot_id===list.snapshot)return {...list,...info}
    const songs=[]
    let offset=0
    for(;;){
      const page=await get('/items?limit=50&offset='+offset)
      if(!Array.isArray(page.items)||(!page.items.length&&page.next))throw Error('Incomplete playlist')
      for(const entry of page.items){
        const t=entry?.item??entry?.track
        if(!t||t.is_local||entry.is_local||!validId.test(t.id)||t.type!=='track')continue
        songs.push({title:t.name,artist:t.artists.map(a=>a.name).join(', '),
          source:'https://open.spotify.com/track/'+t.id,cover:secure(t.album?.images?.[0]?.url),
          duration:t.duration_ms,preview:secure(t.preview_url)})
      }
      offset+=page.items.length
      if(!page.next)break
    }
    return {...list,...info,snapshot:meta.snapshot_id,songs}
  }
  return {
    enabled:Boolean(id&&secret),
    async read(list) {
      const checked=Date.now()
      if(id&&secret){
        try{
          const result=await tracks(list)
          if(!result)return null
          return {...result,checked,stale:false}
        }catch{
          if(list.songs||list.checked)return {...list,checked,stale:true}
        }
      }
      // oEmbed provides a title and image, never a track listing.
      try{
        const data=await json('https://open.spotify.com/oembed?url='+encodeURIComponent('https://open.spotify.com/playlist/'+list.id))
        if(!data.title||data.type!=='rich')return null
        return {...list,title:data.title,image:secure(data.thumbnail_url),checked,stale:false}
      }catch{return null}
    },
    due:list=>Boolean(id&&secret)&&Date.now()-(list.checked||0)>=fiveMinutes&&backoff<=Date.now()
  }
}
