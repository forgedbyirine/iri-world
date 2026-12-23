import { decorationAsset } from './decorations.js'
import { stickers } from '../diary/supplies.js'
import NotePaper from '../gallery/NotePaper.jsx'
import FrontPaper from './FrontPaper.jsx'

export default function DecorationVisual({ item, className = '', alt = '' }) {
  const asset = decorationAsset(item)
  if (asset.design) return <FrontPaper asset={asset} />
  if (asset.type === 'title') return <img className="door-title-image" src={asset.src} alt={asset.label} draggable="false" />
  if (asset.type === 'doodle') return (
    <svg className="door-doodle" viewBox={asset.viewBox} preserveAspectRatio="none" style={{ aspectRatio: asset.ratio }}>
      <path d={asset.path} fill="none" stroke={asset.color} strokeWidth={asset.stroke} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
  if (asset.type === 'note') return (
    <span className="locker-paper" style={{ aspectRatio: asset.ratio, fontFamily: asset.font, '--tint': asset.tint }}>
      <NotePaper item={{ ...asset, ink: asset.color }} size={asset.size * 2} />
    </span>
  )
  if (asset.cutout) return <span style={asset.cutout} />
  if (asset.type === 'photo') {
    return (
      <span className={'decoration-photo ' + className}>
        <img src={asset.src} alt={alt} draggable="false" />
        <span className="photo-tape" aria-hidden="true" />
      </span>
    )
  }
  return <img className={'decoration-sticker ' + className} src={stickers[asset.sticker] || asset.src} alt="" draggable="false" />
}
