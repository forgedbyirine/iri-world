import { useLayoutEffect, useRef } from 'react'
import decoratedDoor from './door.jpg'

export default function FrontPaper({ asset }) {
  const { text, font, color, size, ratio } = asset
  if (asset.design === 'open') return (
    <svg viewBox="110 999 230 156" preserveAspectRatio="none" className="open-paper"
      style={{ aspectRatio: ratio }} aria-label={text}>
      <g clipPath="url(#open-me-cutout)">
        <image href={decoratedDoor} width="809" height="1942" />
        <g clipPath="url(#open-me-ink)">
          <image href={decoratedDoor} width="809" height="1942" filter="url(#open-me-paper)" />
        </g>
        <text className="door-note-ink" transform="translate(250 1059) rotate(-10)"
          style={{ fontFamily: font, fontSize: 3.9 * size }} fill={color} textAnchor="middle"
          textLength={text.length * size > 85 ? 165 : undefined} lengthAdjust="spacingAndGlyphs">{text}</text>
      </g>
    </svg>
  )
  return <WelcomePaper asset={asset} />
}

function WelcomePaper({ asset }) {
  const { text, font, color, size, ratio } = asset
  const writing = useRef(null)
  useLayoutEffect(() => {
    const node = writing.current
    function fit() {
      if (!node.isConnected || !node.clientHeight) return
      let scale = size * 11.5 / 6
      node.style.fontSize = scale + 'cqi'
      while (scale > 2 && node.scrollHeight > node.clientHeight + 1) {
        scale *= .92
        node.style.fontSize = scale + 'cqi'
      }
    }
    const observer = new ResizeObserver(fit)
    observer.observe(node)
    fit()
    document.fonts.ready.then(fit)
    return () => observer.disconnect()
  }, [text, size, font])
  const paragraphs = text.split('\n\n')
  return (
    <article className="door-note" style={{ aspectRatio: ratio, color }} aria-label={asset.label}>
      <div className="door-note-paper">
        <span className="door-note-holes" aria-hidden="true" />
        <div ref={writing} className="door-note-content" style={{ fontFamily: font }}>
          {paragraphs.map((line, index) => <p key={index}>{line}{index === paragraphs.length-1 && <> <svg className="door-note-heart" viewBox="0 0 24 24" role="img" aria-label="&#9825;">
            <path d="M12 21C8 16 1 11 2 6C3 1 9 2 12 8C15 1 22 1 22 7Q22 12 12 21Z" />
          </svg></>}</p>)}
        </div>
      </div>
      <span className="door-note-tape" aria-hidden="true" />
    </article>
  )
}
