import {local, readBook, readGalleryVersion, writeBook} from '../diary/storage'

export const table = 'gallery_boards'
let published
let pending
let generation = 0

export function lastBoard() {
  return published
}

// The existing JSON array has no updated_at column. A token on the first
// published piece allows a small PostgREST projection on subsequent visits.
async function load(signal, checkOnly) {
  const token = published?.[0]?.boardVersion
  if (!local && published && (token || checkOnly)) {
    const version = await readGalleryVersion(signal)
    if (version === (token ?? null)) return published
  }
  const data = await readBook('published', table, signal)
  if (data == null && !published) return
  if (!Array.isArray(data) || !data.every(item => item?.id != null && Array.isArray(item.pins) &&
    (item.type !== 'photo' || typeof item.src === 'string'))) {
    throw Error('Invalid gallery response')
  }
  if (published && data.length === published.length && data.every((item,index) => {
    const previous = published[index]
    return item.src === previous.src && JSON.stringify({...item,src:null}) === JSON.stringify({...previous,src:null})
  })) return published
  return data
}

export function refreshBoard(checkOnly = false) {
  if (pending) return pending.promise
  const controller = new AbortController()
  const before = generation
  const promise = load(controller.signal, checkOnly).then(data => {
    if (before === generation) published = data
    return published
  }).finally(() => {
    if (pending?.controller === controller) pending = undefined
  })
  pending = {controller, promise}
  return promise
}

export function cancelRefresh() {
  generation++
  pending?.controller.abort()
  pending = undefined
}

export async function publishBoard(items) {
  const next = items.slice()
  if (next.length) {
    const boardVersion = crypto.getRandomValues(new Uint32Array(4)).join('-')
    next[0] = {...next[0], boardVersion}
  }
  await writeBook('published', next, table)
  cancelRefresh()
  published = next
  try {
    const channel = new BroadcastChannel('iri-gallery-published')
    channel.postMessage('refresh')
    channel.close()
  } catch { /* Other tabs also refresh on visibility change. */ }
  return next
}
