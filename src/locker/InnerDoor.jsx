import { DoorDecoration } from './DoorArtwork.jsx'
import { innerAssets, innerDefaults } from './innerDecorations.js'
import LockerLabel from './LockerLabel.jsx'
import inside from './inside.jpg'

export default function InnerDoor({ doorRef, open, narrow, peek, items, selectedId, draggingId,
  onStartDrag, onSelect, onClose, onUnlock, owner, disabled }) {
  const pieces = items.filter(item => item.location === 'inner')
  const bear = pieces.find(item => item.id === 'inner-bear')
  const lifted = innerDefaults.filter(original => !pieces.some(item =>
    item.id === original.id && !item.asset && item.x === original.x && item.y === original.y &&
    item.rotation === 0 && item.scale === 1))
  return (
    <div className="inside-door" ref={doorRef} inert={!open || (narrow && !peek)}
      onClick={event => {
        if (owner && !event.target.closest('button,.door-decoration')) onSelect(null)
      }}>
      <img src={inside} alt="" draggable="false" />
      {lifted.length > 0 && (
        <svg className="inner-metal" viewBox="615 0 476 1402" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            {/* Sample bare metal between the photos and the handle. */}
            <pattern id="inner-enamel" patternUnits="userSpaceOnUse" width="52" height="165" viewBox="936 850 52 165">
              <image href={inside} width="1122" height="1402" />
            </pattern>
          </defs>
          <g fill="url(#inner-enamel)" stroke="url(#inner-enamel)" strokeWidth="10" strokeLinejoin="round">
            {lifted.map(item => <polygon key={item.id} points={innerAssets[item.id].points} />)}
          </g>
        </svg>
      )}
      <button type="button" className="inner-close" data-editing={owner} onClick={onClose} aria-label="Close locker">
        <span className="close-label"><LockerLabel>{narrow ? 'Close me!' : 'Close'}</LockerLabel></span>
      </button>
      {pieces.filter(item => owner || lifted.length || item.asset || !item.assetId?.startsWith('inner-')).map(item => (
        <DoorDecoration key={item.id} item={item} selected={selectedId === item.id}
          dragging={draggingId === item.id} onStartDrag={onStartDrag} onSelect={onSelect} />
      ))}
      {!owner && <button type="button" className="inner-bear" disabled={disabled}
        style={bear ? {
          left: bear.x * 100 + '%', top: bear.y * 100 + '%',
          width: 198/476 * bear.scale * 100 + '%', height: 141/1402 * bear.scale * 100 + '%',
          transform: `translate(-50%, -50%) rotate(${bear.rotation}deg)`,
        } : undefined}
        aria-label="Unlock inner door decorations" onClick={onUnlock}>
        {!bear && <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <rect x="4" y="8" width="12" height="10" rx="2" /><path d="M6 8V6a4 4 0 0 1 8 0v2M10 12v3" />
        </svg>}
      </button>}
    </div>
  )
}
