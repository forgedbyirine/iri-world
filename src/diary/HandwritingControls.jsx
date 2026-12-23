export default function HandwritingControls({ active, edit, pen }) {
  return <>
    <input type="color" aria-label="Handwriting colour" value={active.color || pen} onChange={e => edit({ color: e.target.value })} />
    <input type="range" aria-label="Handwriting size" min="2" max="12" step=".25" value={active.size || 4} onChange={e => edit({ size: +e.target.value })} />
  </>
}
