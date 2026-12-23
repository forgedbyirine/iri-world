const schema = `
  CREATE TABLE IF NOT EXISTS music_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT, visitor TEXT NOT NULL, created INTEGER NOT NULL,
    title TEXT NOT NULL, artist TEXT NOT NULL, nickname TEXT NOT NULL, link TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS music_hearts (
    request INTEGER REFERENCES music_requests(id) ON DELETE CASCADE,
    visitor TEXT NOT NULL, PRIMARY KEY(request,visitor)
  );
  CREATE INDEX IF NOT EXISTS music_by_visitor ON music_requests(visitor,created);
`

import {loadEnv} from 'vite'
import {playlistApi,sqliteShelf} from './irifi.js'
import {hostedShelf} from '../api/irifi.js'

export function installMusic(server,connect,sessions) {
  const env=loadEnv(server.config?.mode||'development',process.cwd(),['SPOTIFY_','VITE_SUPABASE_','IRIFI_SUPABASE_'])
  const shelf=env.VITE_SUPABASE_URL&&env.IRIFI_SUPABASE_SERVICE_KEY
    ? hostedShelf(env) : sqliteShelf(connect,sessions)
  server.middlewares.use('/api/irifi',playlistApi(shelf,env))
  let initialized = false
  server.middlewares.use('/api/music-requests',async (req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Type','application/json')
    const fail=(status,message)=>res.writeHead(status).end(JSON.stringify({message}))
    if(req.method!=='POST'||req.headers['content-type']!=='application/json')
      return fail(400,'Expected JSON.')
    try {
      let raw=''
      req.setEncoding('utf8')
      for await(const chunk of req){
        raw+=chunk
        if(raw.length>2048)return fail(413,'Request too long.')
      }
      const {action,visitor,id,title='',artist='',nickname='',link=''}=JSON.parse(raw)
      if(typeof visitor!=='string'||!/^[a-f0-9]{32}$/.test(visitor))return fail(400,'Invalid visitor.')
      const db=await connect()
      if(!initialized){db.exec(schema);initialized=true}
      const now=Date.now()
      if(action==='add'){
        const fields=[title,artist,nickname,link]
        if(fields.some((s,i)=>typeof s!=='string'||s.length>[100,100,32,100][i])||
          !title.trim()||!artist.trim()||(link&&!/^https:\/\/open\.spotify\.com\/track\/[a-zA-Z0-9]{22}$/.test(link)))
          return fail(400,'Check the song title, artist and Spotify track link.')
        if(db.prepare('SELECT 1 FROM music_requests WHERE visitor=? AND created>?').get(visitor,now-15000)||
           db.prepare('SELECT count(*) AS n FROM music_requests WHERE created>?').get(now-60000).n>=30)
          return fail(429,'Please wait a moment before sending another song.')
        if(db.prepare('SELECT 1 FROM music_requests WHERE lower(title)=lower(?) AND lower(artist)=lower(?)').get(title.trim(),artist.trim()))
          return fail(409,'Already recommended. Give it a heart instead!')
        db.prepare('INSERT INTO music_requests(visitor,created,title,artist,nickname,link) VALUES (?,?,?,?,?,?)')
          .run(visitor,now,title.trim(),artist.trim(),nickname.trim(),link)
      }else if(action==='delete'||action==='like'||action==='unlike'){
        if(!Number.isSafeInteger(id)||id<=0)return fail(400,'Invalid recommendation.')
        if(action==='delete'){
          if(!(sessions.get(req.headers['x-owner'])>now))return fail(403,'Owner sign-in required.')
          db.prepare('DELETE FROM music_requests WHERE id=?').run(id)
        }else if(action==='like'){
          db.prepare('INSERT OR IGNORE INTO music_hearts SELECT id,? FROM music_requests WHERE id=?').run(visitor,id)
        }else db.prepare('DELETE FROM music_hearts WHERE request=? AND visitor=?').run(id,visitor)
      }else if(action!=='list')return fail(400,'Invalid action.')
      const rows=db.prepare(`SELECT r.id,r.title,r.artist,r.nickname,r.link,count(h.request) likes,
        coalesce(max(h.visitor=?),0) liked FROM music_requests r LEFT JOIN music_hearts h ON h.request=r.id
        GROUP BY r.id ORDER BY r.id DESC`).all(visitor)
      res.end(JSON.stringify(rows))
    }catch(err){
      if(err instanceof SyntaxError||err instanceof TypeError)return fail(400,'Invalid request.')
      fail(503,'Recommendations unavailable. Please retry.')
    }
  })
}
