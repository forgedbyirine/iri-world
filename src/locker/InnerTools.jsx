import { useState } from 'react'
import HandwritingControls from '../diary/HandwritingControls.jsx'
import { stickers } from '../diary/supplies.js'
import { shades } from '../gallery/paperOptions.js'
import { decorationAsset } from './decorations.js'

const sticky = { type: 'note', label: 'Note', width: .18, ratio: 1,
  text: '', font: 'Kalam', size: 10, color: '#392e25', paper: 'sticky', tone: 'Yellow', tint: '#ffe34b' }
const tones = { Yellow: sticky.tint, ...shades }
const inks = { Sepia: '#392e25', Black: '#18191c', Blue: '#183b71', Forest: '#17523f', Wine: '#882c40', Violet: '#5a346f' }

function Swatches({ label, colors, value, change }) {
  return <span className="locker-swatches" role="group" aria-label={label}>
    {Object.entries(colors).map(([name, color]) => <button key={name} title={name}
      aria-label={label + ' ' + name} aria-pressed={value === name || value === color}
      style={{ '--sample': color }} onClick={() => change(name, color)} />)}
  </span>
}
const originalNotes = {
  'inner-karaoke': { text: 'Today\nKA RA\nOKE♪', rotation: 6 },
  'inner-4t-forever': { text: '4T\nforever\n♡', tone: 'Dusty pink', rotation: 7 },
  'inner-yellow-note': { text: 'Red is\nthe new\nBlack ♡', rotation: 7 },
}

function ToolIcon({ path }) {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={path} />
  </svg>
}

export default function InnerTools({ selected, addAsset, place, put, choose, slider, remove, children }) {
  const [menu, setMenu] = useState('')
  const asset = selected && decorationAsset(selected)
  const original = asset?.cutout && originalNotes[selected.id]
  const replacing = menu.startsWith('replace')
  const picking = menu === 'stickers' || menu === 'replace-sticker'
  const edit = changes => put({ ...selected, asset: { ...asset, ...changes } })
  const upload = type => { setMenu(''); choose(type, replacing) }
  const choices = <>
      <button aria-expanded={picking} onClick={() => setMenu(picking ? '' : replacing ? 'replace-sticker' : 'stickers')}>Sticker</button>
      <button onClick={() => upload('photo')}>Polaroid</button>
      <button onClick={() => addAsset(sticky, replacing)}>Note</button>
  </>
  return <>
    {!selected && <header>{choices}{children}</header>}
    {replacing && <div>{choices}</div>}
    {picking && <div className="locker-supplies">
    {Object.entries(stickers).map(([name, src]) => (
      <button key={name} aria-label={'Use ' + name + ' sticker'} onClick={e => {
        const img = e.currentTarget.firstChild
        if (!img.naturalWidth) return
        const ratio = img.naturalWidth / img.naturalHeight
        addAsset({ type: 'sticker', sticker: name, label: name + ' sticker', ratio, width: Math.min(.24, .36 * ratio) }, replacing)
      }}><img src={src} alt="" /></button>
    ))}
    <button onClick={() => upload('sticker')}>Upload</button>
    </div>}
    {selected && !replacing && <>
    {asset.type === 'note' && <div className="locker-writing">
      <textarea rows={2} aria-label="Note text" placeholder="Write a note…" value={asset.text}
        maxLength={asset.design === 'open' ? 24 : 240} onChange={e => edit({ text: e.target.value })} />
      {!asset.design && <Swatches label="Paper" colors={tones} value={asset.tone} change={tone => edit({ tone, tint: tones[tone] })} />}
      <Swatches label="Ink" colors={inks} value={asset.color} change={(_, color) => edit({ color })} />
      {['Kalam', 'Gaegu', 'Locker Print'].map(font => <button key={font} style={{ fontFamily: font }}
        aria-pressed={asset.font === font} aria-label={font} title={font} onClick={() => edit({ font })}>Aa</button>)}
      <HandwritingControls active={asset} edit={edit} pen="#392e25" />
    </div>}
    <div className="locker-transforms">
      {slider('scale', 'Size', .35, 1.8, .01, <ToolIcon path="M4 14v6h6M14 4h6v6M4 20 20 4" />)}
      {slider('rotation', 'Rotate', -180, 180, 1, <ToolIcon path="M20 4v6h-6M20 10a8 8 0 1 0-.5 6" />)}
    </div>
    <div className="locker-item-actions">
      {original && <button onClick={() => {
        const { rotation, ...writing } = original
        put({ ...selected, rotation: selected.rotation + rotation,
          asset: { ...sticky, ...writing, tint: tones[writing.tone || sticky.tone], width: asset.width * .9 } })
      }}>Edit text</button>}
      {selected.location !== 'box' && <button aria-label="Replace" title="Replace" onClick={() => setMenu('replace')}>
        <ToolIcon path="M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4" />
      </button>}
      {selected.location === 'box' && <button onClick={() => place(selected)}>Place on door</button>}
      <button aria-label="Delete" title="Delete" onClick={remove}>
        <ToolIcon path="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
      </button>
    </div>
    </>}
  </>
}
