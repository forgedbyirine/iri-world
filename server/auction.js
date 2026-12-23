export function initAuction(db){
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS auction_names(
      visitor TEXT PRIMARY KEY REFERENCES auction_visitors(visitor),
      nickname TEXT NOT NULL CHECK(length(nickname) BETWEEN 1 AND 24));
    CREATE TABLE IF NOT EXISTS auction_lots(
      poster TEXT PRIMARY KEY, leader TEXT NOT NULL REFERENCES auction_names(visitor),
      amount INTEGER NOT NULL CHECK(amount>0), bids INTEGER NOT NULL CHECK(bids>0));
    CREATE TABLE IF NOT EXISTS auction_status(
      poster TEXT PRIMARY KEY, status TEXT NOT NULL, revision INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS auction_history(
      id INTEGER PRIMARY KEY, poster TEXT NOT NULL, bidder TEXT NOT NULL REFERENCES auction_names(visitor),
      amount INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS history_by_poster ON auction_history(poster,id);
    INSERT OR IGNORE INTO auction_status SELECT poster,'open',bids FROM auction_lots;
    INSERT INTO auction_history(poster,bidder,amount)
      SELECT poster,leader,amount FROM auction_lots l WHERE NOT EXISTS
      (SELECT 1 FROM auction_history h WHERE h.poster=l.poster);`)
}

function manage(db,{poster,action,revision},state){
  if(revision!==state.revision)return 'Auction changed. Check the latest bid.'
  const lot=db.prepare('SELECT leader,amount FROM auction_lots WHERE poster=?').get(poster)
  const {status}=state
  let next
  if(action==='accept'&&status==='open'&&lot)next='accepted'
  else if(action==='sell'&&status==='accepted'&&lot)next='sold'
  else if(action==='close'&&(status==='open'||status==='accepted'))next='closed'
  else if(action==='reopen'&&(status==='closed'||status==='accepted'))next='open'
  else if(action==='reset')next='open'
  else return 'Action unavailable.'

  // Only the current leader has coins held. Selling settles that hold as-is.
  if(action==='reset'||action==='close'){
    if(lot){
      db.prepare('UPDATE auction_visitors SET balance=balance+? WHERE visitor=?').run(lot.amount,lot.leader)
      db.prepare('DELETE FROM auction_lots WHERE poster=?').run(poster)
    }
    if(action==='reset')db.prepare('DELETE FROM auction_history WHERE poster=?').run(poster)
  }
  db.prepare('INSERT OR REPLACE INTO auction_status VALUES (?,?,?)').run(poster,next,revision+1)
  return null
}

function apply(db,visitor,bid,owner){
  const {poster,action}=bid
  if(typeof poster!=='string'||!/^(?:[0-9]|1[0-4]|\d{1,10}-\d{1,10}-\d{1,10})$/.test(poster))return 'Invalid poster.'
  const state=db.prepare('SELECT status,revision FROM auction_status WHERE poster=?').get(poster)??{status:'open',revision:0}
  if(action)return owner?manage(db,bid,state):'Owner only.'
  if(state.status!=='open')return 'Bidding is closed.'
  if(bid.revision!=null&&bid.revision!==state.revision)return 'Auction changed. Check the latest bid.'
  const error=place(db,visitor,bid)
  if(error)return error
  db.prepare('INSERT INTO auction_history(poster,bidder,amount) VALUES (?,?,?)').run(poster,visitor,bid.amount)
  db.prepare("INSERT OR REPLACE INTO auction_status VALUES (?,'open',?)").run(poster,state.revision+1)
  return null
}

function place(db,visitor,{poster,amount,nickname}){
  if(!Number.isSafeInteger(amount)||amount<1||amount>2147483647)return 'Enter a whole number of coins starting at 1.'
  const lot=db.prepare('SELECT leader,amount FROM auction_lots WHERE poster=?').get(poster)
  if(lot&&amount<=lot.amount)return 'Bid higher than the current bid.'
  const charge=amount-(lot?.leader===visitor?lot.amount:0)
  const first=!db.prepare('SELECT 1 FROM auction_names WHERE visitor=?').get(visitor)
  if(first&&(typeof nickname!=='string'||!nickname.trim()||nickname.trim().length>24))return 'Enter a nickname (1–24 characters).'
  const debit=db.prepare('UPDATE auction_visitors SET balance=balance-? WHERE visitor=? AND balance>=?')
  if(!debit.run(charge,visitor,charge).changes)return 'Not enough coins.'
  if(first)db.prepare('INSERT INTO auction_names VALUES (?,?)').run(visitor,nickname.trim())
  if(lot&&lot.leader!==visitor){
    db.prepare('UPDATE auction_visitors SET balance=balance+? WHERE visitor=?').run(lot.amount,lot.leader)
  }
  db.prepare(`INSERT INTO auction_lots(poster,leader,amount,bids) VALUES (?,?,?,1)
    ON CONFLICT(poster) DO UPDATE SET leader=excluded.leader,amount=excluded.amount,bids=bids+1`)
    .run(poster,visitor,amount)
  return null
}

export function auctionState(db,visitor,bid=null,owner=false){
  if(!db.prepare('SELECT 1 FROM auction_visitors WHERE visitor=?').get(visitor)){
    db.prepare('INSERT INTO auction_visitors(visitor) VALUES (?) ON CONFLICT DO NOTHING').run(visitor)
  }
  // Hold the write lock from reading the leader until both wallets and the lot agree.
  db.exec(bid?'BEGIN IMMEDIATE':'BEGIN')
  try{
    const error=bid?apply(db,visitor,bid,owner):null
    const account=db.prepare(`SELECT balance,nickname FROM auction_visitors
      LEFT JOIN auction_names USING(visitor) WHERE visitor=?`).get(visitor)
    const lots={}
    for(const {poster,own,...lot} of db.prepare(`SELECT poster,status,revision,coalesce(amount,0) amount,
      coalesce(bids,0) bids,nickname,leader=? AS own FROM auction_status LEFT JOIN auction_lots USING(poster)
      LEFT JOIN auction_names ON visitor=leader`).all(visitor)){
      lots[poster]={...lot,own:!!own}
    }
    if(owner){
      for(const {poster,...entry} of db.prepare(`SELECT poster,nickname,amount FROM auction_history
        JOIN auction_names ON visitor=bidder ORDER BY id DESC`).all()){
        (lots[poster].history??=[]).push(entry)
      }
    }
    db.exec('COMMIT')
    return {...account,lots,error}
  }catch(error){
    db.exec('ROLLBACK')
    throw error
  }
}

export function installAuction(server,connect,sessions){
  server.middlewares.use('/api/auction',async (req,res)=>{
    res.setHeader('Cache-Control','no-store')
    const visitor=req.headers['x-visitor']
    if(typeof visitor!=='string'||!/^[a-f0-9]{32}$/.test(visitor))return res.writeHead(400).end()
    let bid=null
    if(req.method==='POST'){
      if(req.headers['content-type']!=='application/json')return res.writeHead(415).end()
      try{
        let body=''
        req.setEncoding('utf8')
        for await(const chunk of req){
          body+=chunk
          if(body.length>1024)return res.writeHead(413).end()
        }
        bid=JSON.parse(body)
        if(!bid||typeof bid!=='object')return res.writeHead(400).end()
      }catch{return res.writeHead(400).end()}
    }else if(req.method!=='GET')return res.writeHead(405).end()
    try{
      const db=await connect()
      const owner=sessions.get(req.headers['x-owner'])>Date.now()
      if(bid?.action&&!owner)return res.writeHead(403).end()
      const state=auctionState(db,visitor,bid,owner)
      res.setHeader('Content-Type','application/json')
      res.end(JSON.stringify(state))
    }catch{res.writeHead(500).end()}
  })
}
