import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { createServer } from 'node:http'
import { initAuction, auctionState } from './auction.js'
import { installFeedback } from './feedback.js'

const a='a'.repeat(32), b='b'.repeat(32)
const bid=(amount,nickname,poster='7')=>({amount,nickname,poster})

test('only the owner can review and settle the latest offer; resets refund exactly once',async t=>{
  const routes=new Map()
  const server=createServer((req,res)=>routes.get(req.url)(req,res))
  const login=installFeedback({httpServer:server,middlewares:{use:(path,fn)=>routes.set(path,fn)}},':memory:')
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>server.close())
  const token=login()
  async function request(visitor,body,key=''){
    const response=await fetch('http://127.0.0.1:'+server.address().port+'/api/auction',{
      method:body?'POST':'GET',headers:{'Content-Type':'application/json','X-Visitor':visitor,'X-Owner':key},
      body:JSON.stringify(body)
    })
    return response.ok?response.json():response.status
  }
  const manage=(action,revision)=>request(a,{poster:'7',action,revision},token)
  await request(a,bid(10,'One'))
  await request(b,bid(30,'Two'))
  for(const action of ['accept','sell','close','reopen','reset']){
    assert.equal(await request(b,{poster:'7',action,revision:2}),403)
  }
  assert.equal((await request(a)).lots[7].history,undefined)
  assert.ok((await manage('accept',1)).error)
  assert.ok((await manage('sell',2)).error)
  const accepted=await manage('accept',2)
  assert.deepEqual(accepted.lots[7].history.map(h=>h.amount),[30,10])
  assert.ok((await request(a,bid(40))).error)
  assert.equal((await manage('sell',3)).lots[7].status,'sold')
  assert.ok((await manage('sell',3)).error)
  assert.ok((await manage('reopen',4)).error)
  assert.ok((await request(a,bid(40))).error)
  const winner=await request(b)
  assert.equal(winner.balance,70)
  assert.equal(winner.lots[7].own,true)
  assert.equal((await manage('reset',4)).lots[7].bids,0)
  assert.ok((await manage('reset',4)).error)
  assert.equal((await request(b)).balance,100)
  await request(a,bid(60))
  assert.equal((await manage('close',6)).balance,100)
  assert.ok((await request(a,bid(1))).error)
  assert.equal((await manage('reopen',7)).lots[7].status,'open')
  assert.equal((await request(b,bid(1))).balance,99)
  await manage('reset',9)
  assert.equal((await request(b)).balance,100)
})

test('bids reserve funds, refund the previous leader and charge only the difference on raises',t=>{
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  db.exec('CREATE TABLE auction_visitors(visitor TEXT PRIMARY KEY,balance INTEGER DEFAULT 100 CHECK(balance>=0))')
  initAuction(db)
  for(const invalid of [0,-1,1.5,'2',101,null]){
    assert.ok(auctionState(db,a,bid(invalid,'A')).error)
  }
  assert.ok(auctionState(db,a,bid(1,'   ')).error)
  assert.equal(auctionState(db,a).nickname,null)
  assert.equal(auctionState(db,a,bid(1,'A')).balance,99)
  assert.equal(auctionState(db,a,bid(70)).balance,30)
  assert.ok(auctionState(db,a,bid(31,null,'8')).error)
  assert.ok(auctionState(db,b,bid(70,'B')).error)
  assert.equal(auctionState(db,b,bid(80,'B')).balance,20)
  assert.equal(auctionState(db,a).balance,100)
  assert.equal(auctionState(db,b,bid(100)).balance,0)
  assert.deepEqual(auctionState(db,a).lots[7],{amount:100,nickname:'B',bids:4,own:false,status:'open',revision:4})
})

test('a failed lot update rolls back debit, nickname and refund',t=>{
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  db.exec('CREATE TABLE auction_visitors(visitor TEXT PRIMARY KEY,balance INTEGER DEFAULT 100)')
  initAuction(db)
  const before=auctionState(db,a,bid(30,'A'))
  db.exec("CREATE TRIGGER fail BEFORE UPDATE ON auction_lots BEGIN SELECT RAISE(ABORT,'test'); END")
  assert.throws(()=>auctionState(db,b,bid(50,'B')),/test/)
  assert.deepEqual(auctionState(db,a),before)
  assert.equal(auctionState(db,b).balance,100)
  assert.equal(auctionState(db,b).nickname,null)
})

test('competing HTTP requests cannot tie or spend one wallet twice',async t=>{
  const routes=new Map()
  const server=createServer((req,res)=>routes.get(req.url)(req,res))
  installFeedback({httpServer:server,middlewares:{use:(path,fn)=>routes.set(path,fn)}},':memory:')
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>server.close())
  async function offer(visitor,poster){
    const response=await fetch('http://127.0.0.1:'+server.address().port+'/api/auction',{
      method:'POST',headers:{'Content-Type':'application/json','X-Visitor':visitor},
      body:JSON.stringify(bid(60,'Test',poster))
    })
    assert.equal(response.status,200)
    return response.json()
  }
  const results=await Promise.all([offer(a,'7'),offer(b,'7')])
  assert.equal(results.filter(r=>!r.error).length,1)
  const other=results[0].error?a:b
  const more=await Promise.all([offer(other,'8'),offer(other,'9')])
  assert.equal(more.filter(r=>!r.error).length,1)
  assert.ok(more.every(r=>r.balance===40))
})
