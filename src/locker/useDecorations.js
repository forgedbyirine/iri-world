import { playObject } from './sound'
import { useEffect, useRef, useState } from 'react'
import { lockerLayout, lock, unlock } from '../diary/storage.js'
import { defaultDecorations, frontDefaults, inBox } from './decorations.js'
import { withInnerDoor } from './innerDecorations.js'

function loadLayout(saved = defaultDecorations) {
  // Only legacy layouts need the original artwork added. Missing pieces in a
  // complete layout were deliberately deleted, even when the door is empty.
  if (saved?.[0]?.lockerVersion === 2) return saved.slice(1)
  const items = withInnerDoor(saved ?? defaultDecorations)
  // A moved or archived original still owns its ID, wherever it was put.
  return [...frontDefaults.filter(piece => !items.some(item => item.id === piece.id)), ...items]
}

export default function useDecorations() {
  const [items, setItems] = useState(() => loadLayout())
  const [owner, setOwner] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [history, setHistory] = useState([])
  const published = useRef(defaultDecorations)
  const justSaved = useRef(false)

  useEffect(() => {
    if (owner || busy) return
    // The completed write already supplied the layout for this lock transition.
    if (justSaved.current) {
      justSaved.current = false
      return
    }
    let active = true
    lockerLayout().then(layout => {
      if (active) setItems(loadLayout(layout))
    }).catch(() => { /* Keep the original artwork available offline. */ })
    return () => { active = false }
  }, [owner, busy])

  async function begin(email, password) {
    setBusy(true)
    setError('')
    try {
      if (!await unlock(email, password)) {
        setError('Check your owner credentials.')
        return
      }
      published.current = loadLayout(await lockerLayout())
      setItems(published.current)
      playObject('lock')
      setOwner(true)
      return true
    } catch {
      setError('Could not load the shared locker.')
      await lock()
    } finally {
      setBusy(false)
    }
  }

  async function finish(discard = false, keepEditing = false, next = items) {
    if (!owner || busy) return false
    setBusy(true)
    try {
      const shouldWrite = !discard && next !== published.current
      if (shouldWrite) {
        await lockerLayout([{ lockerVersion: 2 }, ...next])
        published.current = next
      }
      if (keepEditing) {
        setError('')
        return true
      }
      await lock()
      justSaved.current = shouldWrite
      if (discard) setItems(published.current)
      setHistory([])
      playObject('lock')
      setOwner(false)
      setError('')
      return true
    } catch {
      setError('Could not save. Retry or discard changes.')
      return false
    } finally {
      setBusy(false)
    }
  }

  function update(change, continuous = false) {
    if (!owner || busy) return
    if (!continuous) {
      setHistory([...history.slice(-39), items])
    }
    setError('')
    setItems(change(items))
  }

  return {
    items, owner, busy, error, begin, finish, update,
    saveSelection: () => finish(false, true),
    canUndo: history.length > 0,
    undo() {
      if (owner && !busy && history.length) {
        setItems(history.at(-1))
        setHistory(history.slice(0, -1))
      }
    },
    storeInBox(id) {
      if (!owner || busy) return
      const next = items.map(item => item.id === id ? inBox(item, items) : item)
      update(() => next)
      return finish(false, true, next)
    },
    async deleteItem(id) {
      const next = items.filter(item => item.id !== id)
      if (!await finish(false, true, next)) return false
      setItems(next)
      setHistory(previous => previous.map(layout => layout.filter(item => item.id !== id)))
      return true
    },
  }
}
