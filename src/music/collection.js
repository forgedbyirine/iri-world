const url = import.meta.env.VITE_MUSIC_SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_MUSIC_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const configured = Boolean(url && key)
export const firstCollection = [
  { name: 'Dark r n b', note: '', songs: [{
    title: 'Dark r n b', artist: '', source: 'https://open.spotify.com/playlist/7wQgOC5tOEXaKaqQcy898f',
    cover: '', note: '',
  }] },
  { name: 'Currently listening', note: '', songs: [], current: true },
]

export function spotifyItem(source) {
  return /^https:\/\/open\.spotify\.com\/(playlist|track|album)\/([a-zA-Z0-9]{22})(?:[?#].*)?$/.exec(source)
}

function mediaUrl(value) {
  try {
    const u = new URL(value, location.origin)
    return (value.startsWith('/') && u.origin === location.origin) ||
      (u.protocol === 'https:' && !u.username && !u.password && !u.hostname.endsWith('spotify.com'))
  } catch { return false }
}

export function validate(lists) {
  if (!Array.isArray(lists) || lists.filter(p => p.current).length !== 1) throw Error('Keep one Currently listening list.')
  for (const list of lists) {
    if (!list.name.trim()) throw Error('Give each CD a name.')
    for (const song of list.songs) {
      if (!song.title.trim()) throw Error('Add a title to each entry.')
      if (!spotifyItem(song.source) && !mediaUrl(song.source)) throw Error('Use a Spotify track, album or playlist link, or an authorised HTTPS audio file.')
      if (song.cover && !mediaUrl(song.cover)) throw Error('Use an HTTPS artwork URL or a local path starting with /.')
    }
  }
}

let connection
export async function db() {
  if (!configured) throw Error('Music owner access needs Supabase setup.')
  connection ??= import('@supabase/supabase-js').then(({createClient}) => createClient(url, key, {
    auth: { storageKey: 'iri-music', persistSession: false, detectSessionInUrl: false, autoRefreshToken: false },
  }))
  return connection
}

export async function readCollection() {
  if (!configured) return firstCollection
  const client = await db()
  const { data, error } = await client.from('music_collection').select('playlists').eq('id',1).maybeSingle()
  if (error) throw error
  const lists = data?.playlists ?? firstCollection
  validate(lists)
  return lists
}

export async function unlock(email,password) {
  const client = await db()
  const {error} = await client.auth.signInWithPassword({email,password})
  if (error) throw Error('Check your Music owner email and password.')
  const check = await client.rpc('is_music_owner')
  if (check.error || check.data !== true) {
    await lock()
    throw Error('This account does not have Music owner access.')
  }
}

export async function lock() {
  if (connection) {
    const client = await connection
    connection = undefined
    await client.auth.signOut({scope:'local'})
  }
}

export async function publish(playlists) {
  validate(playlists)
  const client = await db()
  const {error} = await client.from('music_collection').upsert({id:1,playlists}).select('id').single()
  if (error) throw Error('Could not save. Check the connection and Music owner session.')
}
