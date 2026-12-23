import { memo } from 'react'
import DecorationVisual from './DecorationVisual.jsx'
import { decorationAsset } from './decorations.js'

export const DoorDecoration = memo(function DoorDecoration({ item, selected, dragging, onStartDrag, onSelect }) {
  const asset = decorationAsset(item)
  const className = [
    'door-decoration',
    'door-decoration-' + item.id,
    asset.cutout ? 'is-cutout' : 'is-' + asset.type,
    selected ? 'is-selected' : '',
    dragging ? 'is-dragging' : '',
  ].filter(Boolean).join(' ')
  const style = {
    left: item.x * 100 + '%',
    top: item.y * 100 + '%',
    width: asset.width * item.scale * 100 + '%',
    transform: `translate(-50%, -50%) rotate(${item.rotation}deg)`,
  }

  return (
    <div
      className={className}
      inert={!onStartDrag}
      data-decoration-id={item.id}
      style={style}
      role={onStartDrag ? "button" : undefined}
      tabIndex={onStartDrag ? 0 : undefined}
      aria-label={asset.label}
      onPointerDown={event => onStartDrag?.(item.id, item.location, event)}
      onKeyDown={event => {
        if (onStartDrag && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault()
          onSelect(item.id)
        }
      }}
      onClick={event => event.stopPropagation()}
    >
      <DecorationVisual item={item} alt={asset.alt} />
      {dragging && <span className="peel-corner" aria-hidden="true" />}
    </div>
  )
})

export default function DoorArtwork({
  items,
  selectedId,
  draggingId,
  onStartDrag,
  onSelectItem,
  onSurfacePointerDown,
}) {
  const doorItems = items.filter(item => item.location === 'door')
  return (
    <div
      className="door-art"
      role="group"
      aria-label="Personal photos and keepsakes on the locker"
      onPointerDown={event => {
        if (!event.target.closest('.door-decoration')) onSurfacePointerDown(event)
      }}
    >
      <svg width="0" height="0" aria-hidden="true">
      <defs>
        {/* Trim faint cutout fringes without changing the printed colours. */}
        <filter id="locker-sticker-edge" colorInterpolationFilters="sRGB">
          <feComponentTransfer>
            <feFuncA type="linear" slope="1.12" intercept="-.12" />
          </feComponentTransfer>
        </filter>
        {/* Lift the dark printed strokes inside the lettering only. */}
        <filter id="open-me-paper" filterUnits="userSpaceOnUse" x="174" y="1008" width="160" height="80" colorInterpolationFilters="sRGB">
          <feComponentTransfer>
            <feFuncR type="table" tableValues=".923 .92 .923 .925 .92 .92 .92 .92 .92 .92 .96"/>
            <feFuncG type="table" tableValues=".9 .898 .9 .9 .9 .9 .90 .9 .9 .9 .94"/>
            <feFuncB type="table" tableValues=".88 .88 .88 .88 .88 .88 .88 .88 .88 .89 .93"/>
          </feComponentTransfer>
        </filter>
        <clipPath id="open-me-ink">
          <path d="M177 1036L320 1011L329 1015L329 1054L229 1068L221 1085H204L201 1076H177Z"/>
        </clipPath>
        <clipPath id="open-me-cutout">
          <path d="m159 1000 178 8-7 42 9 42-19 20-7 31-23 13-171-29-8-28 15-24-10-37Z" />
        </clipPath>
      </defs>
      </svg>
      {doorItems.filter(item => decorationAsset(item).type === 'photo').map(item => (
        <DoorDecoration
          key={item.id}
          item={item}
          selected={selectedId === item.id}
          dragging={draggingId === item.id}
          onStartDrag={onStartDrag}
          onSelect={onSelectItem}
        />
      ))}
      {doorItems.filter(item => decorationAsset(item).type !== 'photo').map(item => (
        <DoorDecoration
          key={item.id}
          item={item}
          selected={selectedId === item.id}
          dragging={draggingId === item.id}
          onStartDrag={onStartDrag}
          onSelect={onSelectItem}
        />
      ))}
    </div>
  )
}
