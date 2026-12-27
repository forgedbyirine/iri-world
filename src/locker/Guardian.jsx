import { memo, useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { animateGuardian } from './guardian.js'
import './floor.css'

import fur from './tabby.png'
import DecorationVisual from './DecorationVisual.jsx'
import { boxWidth, decorationAsset } from './decorations.js'

// All six fur pieces share one texture. Each local origin is a joint.
function Fur({ crop, x, y, width, height, className, restCrop }) {
  return (
    <svg className={className} x={x} y={y} width={width} height={height}
      viewBox={crop} data-awake={restCrop && crop} data-rest={restCrop} preserveAspectRatio="none" overflow="hidden">
      <image href={fur} width="1254" height="1254" />
    </svg>
  )
}

function Leg({ front }) {
  return <g className="limb">
    {front
      ? <Fur crop="184 779 270 470" x="-17" y="-9" width="34" height="59" />
      : <Fur crop="682 779 406 470" x="-25" y="-13" width="54" height="63" />}
  </g>
}

const Tabby = memo(function Tabby() {
  return (
    <svg viewBox="0 0 180 144" aria-hidden="true">
      <defs>
        {/* The tip pivots on y = -43 - x/2. Keep a narrow strip of solid
            fur under the hinge so antialiasing can't expose the background. */}
        <clipPath id="ear-tip"><path d="M-56 -46H6L-56 -15Z"/></clipPath>
        <clipPath id="cat-without-tip"><path d="M-56 -16.25L6 -47.25H56V46H-56Z"/></clipPath>
        <radialGradient id="paw-shade">
          <stop stopColor="#301905" stopOpacity=".78" />
          <stop offset="1" stopColor="#422807" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className="pose">
        <g className="contacts" fill="url(#paw-shade)">
          {[0,1,2,3].map(i => <ellipse key={i} rx="19" ry="4.8" />)}
        </g>
        <g className="tail">
          <Fur crop="643 434 610 343" x="-91" y="-27" width="101" height="54" />
        </g>
        <Leg />
        <g className="trunk">
          <Fur crop="4 436 635 342" x="29" y="42" width="124" height="83" />
        </g>
        <Leg />
        <Leg front />
        <g className="head">
          <g className="head-base">
            <Fur className="face" crop="22 0 601 425" restCrop="634 0 601 425"
              x="-55" y="-45" width="110" height="89" />
          </g>
          <g className="ear" display="none" clipPath="url(#ear-tip)">
            {/* Crop above the eyes at the same texture scale as the face. */}
            <Fur crop="22 0 323 144" restCrop="634 0 323 144"
              x="-55" y="-45" width={110 * 323 / 601} height={89 * 144 / 425} />
          </g>
          <g className="mouth">
            <ellipse cy="8" rx="8" ry="10" fill="#50231c" />
            <ellipse cy="13" rx="5" ry="3" fill="#d68172" />
          </g>
        </g>
        <Leg front />
      </g>
    </svg>
  )
})
function BoxDecoration({ item, selected, dragging, onStartDrag, onSelect }) {
  const asset = decorationAsset(item)
  return (
    <div
      className={[
        'box-decoration',
        asset.type === 'photo' ? 'is-photo' : 'is-sticker',
        selected ? 'is-selected' : '',
        dragging ? 'is-dragged' : '',
      ].filter(Boolean).join(' ')}
      inert={!onStartDrag}
      data-decoration-id={item.id}
      style={{
        left: item.x * 100 + '%',
        top: item.y * 100 + '%',
        width: boxWidth(item) * 100 + '%',
        transform: `translate(-50%, -50%) rotate(${item.rotation}deg)`,
      }}
      role={onStartDrag ? "button" : undefined}
      tabIndex={onStartDrag ? 0 : undefined}
      aria-label={asset.label}
      onPointerDown={event => onStartDrag?.(item.id, 'box', event)}
      onKeyDown={event => {
        if (onStartDrag && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault()
          onSelect(item.id)
        }
      }}
      onClick={event => event.stopPropagation()}
    >
      <DecorationVisual item={item} alt={asset.alt} />
    </div>
  )
}

export default function Guardian({
  active,
  open,
  muted,
  editorActive,
  reduced,
  decorations,
  selectedId,
  draggingId,
  owner,
  onLock,
  disabled,

  boxRef,
  boxAnchorRef,
  boxLayer,
  onStartDrag,
  onBoxBackground,
  onSelectItem,
}) {
  const root = useRef(null)
  useLayoutEffect(() => {
    if (!root.current || !boxRef.current || !boxLayer) return
    return animateGuardian(root.current, reduced, boxRef.current)
  }, [reduced, boxLayer, boxRef])
  const boxItems = decorations.filter(item => item.location === 'box')
  const boxContents = (
    <>
      <div
        className="belongings"
        ref={boxRef}
        role="group"
        aria-label="Cardboard box of locker decorations"
        onClick={event => {
          if (event.target.closest('.box-decoration')) return
          onBoxBackground()
        }}
      >
        <div className="box-items" role="group" aria-label="Decorations in the box">
          {boxItems.map(item => (
            <BoxDecoration
              key={item.id}
              item={item}
              selected={selectedId === item.id}
              dragging={draggingId === item.id}
              onStartDrag={onStartDrag}
              onSelect={onSelectItem}
            />
          ))}
        </div>
        <span className="box-label">Random stuff ♡</span>
      </div>
      {!open && <button type="button" className="decoration-lock" disabled={disabled}
        aria-label={owner ? 'Save and lock decorations' : 'Unlock locker'} onClick={onLock}>
        <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="4" y="8" width="12" height="10" rx="2" />
          <path d={owner ? 'M6 8V6a4 4 0 0 1 8 0' : 'M6 8V6a4 4 0 0 1 8 0v2'} />
          <path d="M10 12v3" />
        </svg>
      </button>}
      <div className="belongings rim" aria-hidden="true" />
    </>
  )

  return (
    <>
      <div className="play" inert={!active} ref={root} data-open={open} data-muted={muted || editorActive}>
        <div className="box-anchor" ref={boxAnchorRef} aria-hidden="true" />
        <button className="cat" type="button" aria-label="Pet the locker guardian">
          <Tabby />
          <span role="status" hidden={editorActive} />
        </button>
        <button className="food-bowl" type="button" aria-label="Feed the locker cat" />
        <button type="button" className="ball" aria-label="Roll the ball"><i /></button>
      </div>
      {boxLayer && createPortal(boxContents, boxLayer)}
    </>
  )
}




