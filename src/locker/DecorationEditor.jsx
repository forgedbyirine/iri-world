import { useEffect, useRef, useState } from 'react'
import { configured } from '../diary/storage.js'
import { imageData } from '../diary/gestures.js'
import { decorationAsset, inBox } from './decorations.js'
import InnerTools from './InnerTools.jsx'
import './editor.css'

export default function DecorationEditor({ model, close, save, selectedId, select, disabled, setUploading, safePoint,
  inner, arranging }) {
  const dialog = useRef(null)
  const file = useRef(null)
  const action = useRef(null)
  const sliding = useRef(false)
  const [message, setMessage] = useState('')
  const selected = model.items.find(item => item.id === selectedId)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  if (!model.owner) return (
    <dialog className="locker-editor" ref={dialog} onCancel={event => {
      if (disabled) event.preventDefault()
      else close()
    }}>
      <form onSubmit={async event => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        if (await model.begin(data.get('email'), data.get('password'))) close()
      }}>
        <strong>Unlock locker</strong>
        {configured && <input type="email" name="email" autoComplete="username" placeholder="Owner email" required />}
        <input type="password" name="password" autoComplete="current-password" placeholder={configured ? 'Password' : 'Owner code'} required />
        {model.error && <span role="alert">{model.error}</span>}
        <button disabled={disabled}>Unlock</button>
        <button type="button" disabled={disabled} onClick={close}>Cancel</button>
      </form>
    </dialog>
  )

  function choose(type, replace = false) {
    action.current = { type, replace }
    file.current.click()
  }

  function put(item, continuous = false, replaced = null) {
    if (item.location === 'door' || item.location === 'inner') {
      const point = safePoint(item, item.x, item.y)
      if (!point) {
        setMessage(inner ? 'Keep the piece inside the door and clear of the controls.' : 'Move it away from the handle first.')
        return false
      }
      item = { ...item, ...point }
    }
    setMessage('')
    model.update(items => {
      if (replaced) {
        const others = items.filter(entry => entry.id !== item.id && entry.id !== replaced.id)
        return [...others, inBox(replaced, others), item]
      }
      return items.some(entry => entry.id === item.id)
        ? items.map(entry => entry.id === item.id ? item : entry)
        : [...items, item]
    }, continuous)
    select(item.id)
    return true
  }

  // Archive and place in a single history entry. Reused pieces keep their own ID and styling.
  function place(piece, replace = false) {
    const target = replace && selected.id !== piece.id ? selected : null
    const location = inner ? 'inner' : 'door'
    const item = { ...piece, location }
    const spots = [
      ...(target?.location === location ? [[target.x, target.y]] : []),
      [inner ? .41 : .55, inner ? .36 : .44], [.5, .23], [.5, .75], [.32, .15], [.71, .63],
    ]
    for (const [x, y] of spots) {
      const point = safePoint(item, x, y)
      if (point) return put({ ...item, ...point }, false, target)
    }
    if (piece.location === 'box') select(piece.id)
    setMessage('Resize or rotate this piece to fit it on the door.')
    return false
  }

  function addAsset(asset, replace = false) {
    return place({
      id: 'custom-' + crypto.getRandomValues(new Uint32Array(2)).join('-'),
      asset,
      rotation: replace ? selected.rotation : asset.type === 'photo' ? -5 : -4,
      scale: replace ? Math.min(selected.scale, .9 / asset.width) : 1,
    }, replace)
  }

  async function upload(event) {
    const image = event.target.files[0]
    if (!image) return
    event.target.value = ''
    const { type, replace } = action.current
    setUploading(true)
    try {
      const src = await imageData(image)
      const bitmap = new Image()
      bitmap.src = src
      await bitmap.decode()
      const photo = type === 'photo'
      const ratio = photo ? .94 : bitmap.naturalWidth / bitmap.naturalHeight
      const width = replace && !inner ? decorationAsset(selected).width : photo ? .34 : .23
      const asset = { type, src, ratio, width: Math.min(width, .36 * ratio), label: photo ? 'Polaroid' : 'Sticker' }
      if (model.items.reduce((sum, entry) => sum + (entry.asset?.src?.length ?? 0), src.length) > 15 * 1024 * 1024) {
        setMessage('Locker storage is full. Try a smaller image.')
        return
      }
      addAsset(asset, replace)
    } catch {
      setMessage('Choose a valid PNG, WebP or JPEG image.')
    } finally {
      setUploading(false)
    }
  }

  async function remove() {
    if (!window.confirm('Permanently delete this decoration? This cannot be undone.')) return
    if (!await model.deleteItem(selected.id)) return
    select(null)
    setMessage('')
  }

  function slider(key, label, min, max, step, icon) {
    return <label title={icon ? label : undefined}>{icon || label}
      <input type="range" aria-label={label} min={min} max={max} step={step} value={selected[key]}
        onPointerDown={() => { sliding.current = false }}
        onLostPointerCapture={() => { sliding.current = false }}
        onKeyDown={() => { sliding.current = false }}
        onChange={event => {
          sliding.current = put({ ...selected, [key]: Number(event.target.value) }, sliding.current)
        }} />
    </label>
  }

  return (
    <fieldset className="locker-editor" data-low={!!selected && selected.location !== 'box' && selected.y < .5}
      data-arranging={arranging}
      disabled={disabled} aria-label="Edit locker decorations">
      <input hidden type="file" accept="image/png,image/jpeg,image/webp" ref={file} onChange={upload} />
      <InnerTools key={selectedId} {...{ selected, addAsset, place, put, choose, slider, remove }}
      >
        <button disabled={!model.canUndo} onClick={() => {
          model.undo()
          select(null)
          setMessage('')
        }}>Undo</button>
        <button onClick={() => save()}>Save</button>
      </InnerTools>
      {selected && <button className="locker-save-item" aria-label="Save changes" title="Save changes"
        onClick={async () => {
          if (await model.saveSelection()) {
            setMessage('')
            select(null)
          }
        }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 3h13l4 4v13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z M7 3v6h9V3 M7 21v-8h10v8" />
        </svg>
      </button>}
      {(model.error || message) && <span role="alert">{model.error || message}</span>}
      {model.error && <button onClick={() => save(true)}>Discard and lock</button>}
    </fieldset>
  )
}
