import { randomUUID } from 'node:crypto'

import { initAuction, installAuction } from './auction.js'
import { installMusic } from './music.js'

// Local development and preview. Vite denies HTTP access to .env.* and Git ignores it.
export function installFeedback(server, file = '.env.works.sqlite') {
  const sessions = new Map()
  let db
  async function connect(){
    if(db)return db
    const {DatabaseSync}=await import('node:sqlite')
    if(db)return db
    db=new DatabaseSync(file)
    db.exec(`CREATE TABLE IF NOT EXISTS likes(poster TEXT,visitor TEXT,PRIMARY KEY(poster,visitor));
      CREATE TABLE IF NOT EXISTS comments(id INTEGER PRIMARY KEY AUTOINCREMENT,poster TEXT,nickname TEXT,message TEXT);
      CREATE INDEX IF NOT EXISTS by_poster ON comments(poster,id);
      CREATE TABLE IF NOT EXISTS auction_visitors(
        visitor TEXT PRIMARY KEY NOT NULL,
        balance INTEGER NOT NULL DEFAULT 100 CHECK(balance>=0)
      )`)
    db.exec('CREATE TABLE IF NOT EXISTS locker_layout(id INTEGER PRIMARY KEY, content TEXT NOT NULL)')
    initAuction(db)
    return db
  }
  installAuction(server,connect,sessions)
  installMusic(server,connect,sessions)
  server.middlewares.use('/api/locker-decorations', async (req, res) => {
    try {
      if (req.method === 'GET') {
        const store = await connect()
        const row = store.prepare('SELECT content FROM locker_layout WHERE id=1').get()
        return res.writeHead(200, {'Content-Type':'application/json','Cache-Control':'no-store'}).end(row?.content ?? 'null')
      }
      if (req.method !== 'PUT') return res.writeHead(405).end()
      if (!(sessions.get(req.headers['x-owner']) > Date.now())) return res.writeHead(403).end()
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > 16 * 1024 * 1024) return res.writeHead(413).end()
      }
      if (!Array.isArray(JSON.parse(body))) return res.writeHead(400).end()
      const store = await connect()
      store.prepare('INSERT OR REPLACE INTO locker_layout(id,content) VALUES(1,?)').run(body)
      res.writeHead(204).end()
    } catch (error) {
      res.writeHead(error instanceof SyntaxError ? 400 : 500).end()
    }
  })
  server.httpServer?.once('close',()=>db?.close())
  server.middlewares.use('/api/auction-balance',async (req,res)=>{
    res.setHeader('Cache-Control','no-store')
    const visitor=req.headers['x-visitor']
    if(req.method!=='GET')return res.writeHead(405).end()
    if(typeof visitor!=='string'||!/^[a-f0-9]{32}$/.test(visitor))return res.writeHead(400).end()
    try{
      const store=await connect()
      store.prepare('INSERT INTO auction_visitors(visitor) VALUES (?) ON CONFLICT(visitor) DO NOTHING').run(visitor)
      const row=store.prepare('SELECT balance FROM auction_visitors WHERE visitor=?').get(visitor)
      res.setHeader('Content-Type','application/json')
      res.end(JSON.stringify(row.balance))
    }catch{res.writeHead(500).end()}
  })
  server.middlewares.use('/api/poster-feedback/logout',(req,res)=>{
    if(req.method==='POST')sessions.delete(req.headers['x-owner'])
    res.writeHead(204).end()
  })
  server.middlewares.use('/api/poster-feedback',async (req,res)=>{
    res.setHeader('Cache-Control','no-store')
    if(req.method!=='POST'||req.headers['content-type']!=='application/json')return res.writeHead(400).end()
    try {
      let body=''
      req.setEncoding('utf8')
      for await(const part of req){
        body+=part
        if(body.length>4096)return res.writeHead(413).end()
      }
      const {poster,visitor,action,message,nickname='',id}=JSON.parse(body)
      if(typeof poster!=='string'||typeof visitor!=='string'||!/^[0-9-]{1,64}$/.test(poster)||!/^[a-f0-9]{32}$/.test(visitor))return res.writeHead(400).end()
      await connect()
      if(action==='like')db.prepare('INSERT OR IGNORE INTO likes VALUES (?,?)').run(poster,visitor)
      if(action==='unlike')db.prepare('DELETE FROM likes WHERE poster=? AND visitor=?').run(poster,visitor)
      if(action==='comment'){
        if(!message.trim()||message.length>500||nickname.length>32)return res.writeHead(400).end()
        db.prepare('INSERT INTO comments(poster,nickname,message) VALUES (?,?,?)').run(poster,nickname.trim(),message.trim())
      }
      if(action==='delete'){
        if(!(sessions.get(req.headers['x-owner'])>Date.now()))return res.writeHead(403).end()
        db.prepare('DELETE FROM comments WHERE poster=? AND id=?').run(poster,id)
      }
      const {likes,liked}=db.prepare('SELECT count(*) likes,max(visitor=?) liked FROM likes WHERE poster=?').get(visitor,poster)
      const comments=db.prepare('SELECT id,nickname,message FROM comments WHERE poster=? ORDER BY id DESC').all(poster)
      res.setHeader('Content-Type','application/json')
      res.end(JSON.stringify({likes,liked:!!liked,comments}))
    }catch{res.writeHead(400).end()}
  })
  return ()=>{
    for(const [token,end] of sessions)if(end<Date.now())sessions.delete(token)
    const token=randomUUID()
    sessions.set(token,Date.now()+86400000)
    return token
  }
}
