// Page and layer IDs also work on local HTTP previews on a phone.
export const newId = () => crypto.getRandomValues(new Uint32Array(4)).join('-')

export const blank = (template = '') => ({
  id: newId(), template, items: {}, strokes: [],
})

export const initialBook = () => ({ pages: [blank('intro'), blank('facts')], stickers: [] })

export function history(book) {
  return { past: [], book, future: [] }
}

export function revise(state, action) {
  const { past, book, future } = state
  if (action === 'undo') return past.length
    ? { past: past.slice(0, -1), book: past.at(-1), future: [book, ...future] } : state
  if (action === 'redo') return future.length
    ? { past: [...past, book], book: future[0], future: future.slice(1) } : state
  return { past: [...past.slice(-39), book], book: action, future: [] }
}

export function changePages(book, index, action) {
  const pages = [...book.pages]
  if (action === 'add') pages.push(blank())
  if (action === 'duplicate') pages.splice(index + 1, 0, { ...pages[index], id: newId() })
  if (action === 'delete' && pages.length > 1) pages.splice(index, 1)
  if (action === 'earlier' && index > 0) pages.splice(index - 1, 0, ...pages.splice(index, 1))
  if (action === 'later' && index < pages.length - 1) pages.splice(index + 1, 0, ...pages.splice(index, 1))
  return { ...book, pages }
}

export function snapshot(book) {
  // The private supply of unused stickers never belongs in the public copy.
  return { pages: book.pages.map(page => ({
    ...page, items: Object.fromEntries(Object.entries(page.items).map(([id, item]) =>
      [id, item.deleted ? { deleted: true } : item])),
  })) }
}
