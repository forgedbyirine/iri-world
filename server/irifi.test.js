import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {playlistApi,sqliteShelf} from './irifi.js'
import {spotifyReader} from './irifiSpotify.js'

const id='a'.repeat(22)
const url='https://open.spotify.com/playlist/'+id
test('shared playlist shelf requires a live owner session for every write',async t=>{
  const db=new DatabaseSync(':memory:')
  const sessions=new Map([['owner',Date.now()+60000],['expired',1]])
  const store=sqliteShelf(async()=>db,sessions)
  const reader=spotifyReader({},async path=>{
    assert(path.startsWith('https://open.spotify.com/oembed?'))
    return Response.json({title:'Test mix',type:'rich',thumbnail_url:'https://i.scdn.co/image/test'})
  })
  const server=createServer(playlistApi(store,{},reader))
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{server.close();db.close()})
  async function send(body,status=200,token='owner'){
    const res=await fetch('http://127.0.0.1:'+server.address().port,body?{
      method:'POST',headers:{'Content-Type':'application/json','X-Owner':token},body:JSON.stringify(body)
    }:{})
    assert.equal(res.status,status)
    return res.json()
  }
  for(const action of ['unlock','edit','move','remove','add']){
    for(const token of ['','expired','visitor'])await send({action,id,url},403,token)
  }
  const add={action:'add',version:0,url}
  await send({...add,url:'https://example.org/playlist/'+id},400)
  await send({...add,cover:'javascript:invalid'},400)
  const state=await send(add)
  assert.equal(state.lists[1].title,'Test mix')
  await send(add,409)
  await send({...add,version:1},400)
  await send({action:'edit',version:1,id,name:'New name'})
  await send({action:'move',version:2,id,to:0})
  assert.equal((await send()).lists[0].name,'New name')
  assert.equal((await sqliteShelf(async()=>db,sessions).load()).version,3)
  await send({action:'remove',version:3,id})
  const last=(await send()).lists
  assert.equal(last.length,1)
  await send({action:'remove',version:4,id:last[0].id})
  assert.equal((await send()).lists.length,0)
  await send({...add,version:5})
  sessions.clear()
  await send({...add,version:6},403)
})

test('Spotify reader paginates in order, checks snapshots, preserves last good tracks on failure',async()=>{
  let snapshot='1',fail=false,pages=0
  const reader=spotifyReader({SPOTIFY_CLIENT_ID:'test',SPOTIFY_CLIENT_SECRET:'secret'},async path=>{
    if(path.includes('/api/token'))return Response.json({access_token:'private',expires_in:3600})
    if(fail)return new Response(null,{status:503})
    if(!path.includes('/items?'))return Response.json({name:'Songs',snapshot_id:snapshot,public:true})
    const second=path.endsWith('offset=1')
    const name=second?snapshot==='1'?'B':'A':snapshot==='1'?'A':'B'
    pages++
    const item={type:'track',id:name.repeat(22),name,artists:[{name:'Singer'}],album:{images:[{url:'https://i.scdn.co/test'}]}}
    return Response.json({items:[second?{track:item}:{item}],next:second?null:'next'})
  })
  const first=await reader.read({id})
  assert.deepEqual(first.songs.map(s=>s.title),['A','B'])
  assert(!JSON.stringify(first).includes('private'))
  assert.equal(reader.due(first),false)
  assert.equal(reader.due({...first,checked:1}),true)
  await reader.read(first)
  assert.equal(pages,2)
  snapshot='2'
  const next=await reader.read(first)
  assert.deepEqual(next.songs.map(s=>s.title),['B','A'])
  fail=true
  const stale=await reader.read(next)
  assert.equal(stale.stale,true)
  assert.deepEqual(stale.songs,next.songs)
})
