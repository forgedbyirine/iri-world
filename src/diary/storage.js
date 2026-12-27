const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const local = import.meta.env.DEV && !url && !key &&
  /^(localhost|127\.0\.0\.1|\[::1\]|(?:192\.168|10\.\d+|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+)$/.test(location.hostname)
export const configured = Boolean(url && key)

let connection
let localSession
export async function lockerLayout(content) {
  const writing = content !== undefined
  if (configured) return writing
    ? writeBook('published', content, 'locker_decorations')
    : readBook('published', 'locker_decorations')
  if (!local) throw Error('Locker storage unavailable')
  const response = await fetch('/api/locker-decorations', {
    cache: 'no-store',
    method: writing ? 'PUT' : 'GET',
    headers: writing ? { 'Content-Type': 'application/json', 'X-Owner': localSession || '' } : {},
    body: JSON.stringify(content),
  })
  if (!response.ok) throw Error('Locker storage failed')
  if (!writing) return response.json()
}

export async function auctionState(visitor, bid = null) {
  if (configured) {
    const client = await database()
    const { data, error } = await client.rpc('auction_state', { visitor_key:visitor, bid })
    if (error) throw error
    return data
  }
  const response = await fetch('/api/auction', {
    method:bid?'POST':'GET', cache:'no-store',
    headers:{'X-Visitor':visitor,'X-Owner':localSession||'','Content-Type':'application/json'},
    body:bid?JSON.stringify(bid):undefined
  })
  if (response.status===403)throw Error('Owner only.')
  if (!response.ok) throw Error('Auction unavailable')
  return response.json()
}

export async function auctionBalance(visitor) {
  if (configured) {
    const client = await database()
    const { data, error } = await client.rpc('auction_balance', { visitor_key: visitor })
    if (error) throw error
    return data
  }
  const response = await fetch('/api/auction-balance', { headers: { 'X-Visitor': visitor }, cache:'no-store' })
  if (!response.ok) throw Error('Balance unavailable')
  return response.json()
}

export async function posterFeedback(payload) {
  if (configured) {
    const client = await database()
    const { data, error } = await client.rpc('poster_feedback', { payload })
    if (error) throw error
    return data
  }
  const response = await fetch('/api/poster-feedback', {
    method:'POST', headers:{'Content-Type':'application/json','X-Owner':localSession || ''},
    body: JSON.stringify(payload)
  })
  if (!response.ok) throw Error('Feedback unavailable')
  return response.json()
}

function database() {
  connection ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url, key, {
      global: {
        fetch(input, init) {
          const path = new URL(input.url ?? input, location.href).pathname
          return fetch(input, path.endsWith('/rest/v1/gallery_boards') && init?.method === 'GET'
            ? { ...init, cache: 'no-store' } : init)
        },
      },
      auth: { persistSession: false, detectSessionInUrl: false },
    }))
  return connection
}

function offline(slot, value) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('iri-journal', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('books')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('books', value ? 'readwrite' : 'readonly')
      const store = tx.objectStore('books')
      const request = value ? store.put(value, slot) : store.get(slot)
      tx.oncomplete = () => resolve(request.result)
      tx.onabort = () => reject(tx.error)
      db.close()
    }
  })
}

export async function readGalleryVersion(signal) {
  const client = await database()
  const { data, error } = await client.from('gallery_boards')
    .select('version:content->0->>boardVersion').eq('slot', 'published').abortSignal(signal).maybeSingle()
  if (error) throw error
  return data?.version
}

export async function readBook(slot, table = 'diary_books', signal) {
  if (local) return offline(table === 'diary_books' ? slot : table + ':' + slot)
  if (!configured) return null
  const client = await database()
  const query = client.from(table).select('content').eq('slot', slot)
  if (signal) query.abortSignal(signal)
  const { data, error } = await query.maybeSingle()
  if (error) throw error
  return data?.content
}

export async function unlock(email, password) {
  if (local) {
    const response = await fetch('/api/local-unlock', {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({password})
    })
    if (response.status === 204) localSession = response.headers.get('X-Owner')
    return response.status === 204
  }
  if (!configured) return false
  const client = await database()
  const login = await client.auth.signInWithPassword({ email, password })
  if (login.error) return false
  const { data, error } = await client.rpc('is_diary_owner')
  if (error || !data) {
    await lock()
    if (error) throw error
    return false
  }
  return true
}

let pending = Promise.resolve()
export function writeBook(slot, content, table = 'diary_books') {
  const task = pending.then(async () => {
    if (local) return offline(table === 'diary_books' ? slot : table + ':' + slot, content)
    const client = await database()
    const { error } = await client.from(table).upsert({ slot, content })
    if (error) throw error
  })
  pending = task.catch(() => {})
  return task
}

export async function lock() {
  if (localSession) {
    void fetch('/api/poster-feedback/logout', {
      method:'POST', headers:{'X-Owner':localSession}, keepalive:true
    }).catch(()=>{})
  }
  localSession = undefined
  await pending
  if (connection) {
    const client = await connection
    connection = undefined
    await client.auth.signOut({ scope: 'local' })
  }
}
