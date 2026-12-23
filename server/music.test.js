import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { installMusic } from './music.js'

test('IRIFI shares recommendations across visitors and restricts moderation', async t=>{
  const db=new DatabaseSync(':memory:')
  const server=createServer()
  const sessions=new Map([['owner',Date.now()+60000],['expired',Date.now()-1]])
  installMusic({middlewares:{use(path,handler){
    if(path==='/api/irifi')return
    assert.equal(path,'/api/music-requests')
    server.on('request',handler)
  }}},async()=>db,sessions)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{server.close();db.close()})
  const first='a'.repeat(32),second='b'.repeat(32)
  async function send(visitor,action,fields={},status=200,owner=''){
    const response=await fetch('http://127.0.0.1:'+server.address().port+'/api/music-requests',{
      method:'POST',headers:{'Content-Type':'application/json','X-Owner':owner},
      body:JSON.stringify({visitor,action,...fields}),
    })
    assert.equal(response.status,status)
    return response.json()
  }
  const song={title:'Example',artist:'Artist'}
  await send(first,'add',{...song,link:'https://example.org/'},400)
  const [post]=await send(first,'add',song)
  assert.equal(post.nickname,'')
  assert.ok(!('visitor' in post))
  await send(first,'add',{...song,title:'Another'},429)
  await send(second,'add',{...song,title:' example '},409)
  const {id}=post
  await send(second,'like',{id})
  assert.equal((await send(second,'like',{id}))[0].likes,1)
  assert.equal((await send(first,'list'))[0].liked,0)
  assert.equal((await send(second,'list'))[0].liked,1)
  assert.equal((await send(second,'unlike',{id}))[0].likes,0)
  await send(first,'delete',{id},403)
  await send(first,'delete',{id},403,'expired')
  await send(second,'like',{id})
  assert.deepEqual(await send(first,'delete',{id},200,'owner'),[])
  assert.equal(db.prepare('SELECT count(*) n FROM music_hearts').get().n,0)
})
