const fs=require('fs')
function edit(name,fn){
 const path='src/diary/'+name
 const src=fs.readFileSync(path,'utf8')
 fs.writeFileSync(path,fn(src.replaceAll('\r\n','\n')).replaceAll('\n',src.includes('\r\n')?'\r\n':'\n'))
}
edit('DeskDetails.jsx',s=>s.replace("['cat-note', 0, 824, 135, 168]", "['notes', 0, 824, 232, 168]").replace("['tape-strip', 1303, 890, 91, 64]", "['tape-strip', 1303, 890, 91, 64],\n  ['tablet', 1360, 836, 226, 156]")
.replace("    ctx.drawImage", `    // Keep overlapping edge pieces on their own side of the cut.
    const shape = outlines[name]
    if (shape) {
      ctx.save()
      ctx.clip(new Path2D(shape))
    }
    ctx.drawImage`).replace("    const pixels", "    if (shape) ctx.restore()\n    const pixels")
.replace(/      const col =[\s\S]*?green \* light/, `      const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2]
      // The desk paint is darker and greener than the printed artwork.
      // Fade its contact shadows instead of leaving opaque black outlines.
      if (g > r && g > b && g < 102 && !['pen-pot', 'pen'].includes(name)) {
        const paint = Math.min(1, (g - r) / 3, (g - b) / 5)
        rgba[i + 3] *= 1 - paint * Math.min(1, g / 55)
      }`)
.replace('function unpack',`const outlines = {
  'blue-tape': 'M0 0H130Q128 40 115 58L96 78H0Z',
  'cream-tape': 'M8 0H123V78H0V42Q7 25 8 0',
  'pen-pot': 'M25 0H260Q249 90 198 109Q113 146 55 88L4 73L4 67L38 51Z',
  pen: 'M3 53L55 36L66 31L350 13L354 7L422 2L427 9L441 9L446 33L430 36L425 50L352 59L345 47L177 59L176 69L85 76L81 65L54 64Z',
  'tape-strip': 'M0 26L78 0L91 34L12 63Z',
  tablet: 'M0 156L66 32Q84 -6 124 6L226 44V156Z',
  notes: 'M0 0H116L132 94L204 80L232 168H0Z',
}

function unpack`))
edit('diary.css',s=>s.replace('    .diary-scene {\n    --locker','  .diary-scene {\n    --locker'))
edit('deskDrag.js',s=>s.replace('  event.stopPropagation()', '  event.stopPropagation()\n  event.preventDefault()'))
edit('desk.css',s=>s.replace('  pointer-events: none;\n\n}', '  pointer-events: none;\n}').replace('  .desk-piece { z-index: 1; }','').replace('.desk-piece {\n  position:', '.desk-piece {\n  z-index: 1;\n  position:').replace('.diary-scene .desk-front.desk-front.desk-front', '.diary-scene .desk-front:is(aside, canvas, div)').replaceAll('.diary-scene .lifted.lifted.lifted','.diary-scene .lifted:is(aside, canvas, div, button, span)').replaceAll('  z-index: 4;','  z-index: 4;').replace('.diary-scene :is(.desk-piece, .desk-loose, .pencil-case, .sticker-box, .pencil-item, .ink-pen, .rubber)[data-x]', ':where(.diary-scene) :where(.desk-piece, .desk-loose, .pencil-case, .sticker-box, .pencil-item, .ink-pen, .rubber)[data-x]').replace('.desk-art {\n  position:',`.diary-scene :is(.pencil-case, .sticker-box, .desk-loose) { z-index: 2; }
.diary-scene :is(.pencil-case, .sticker-box, .desk-loose)[data-x] { z-index: 4; }
.desk-art {
  position:`).replace('  .desk-art {\n    width:',`  .diary-world {
    z-index: 2;
    pointer-events: none;
  }
  .diary-canvas { pointer-events: auto; }
  .desk-art {
    width:`))
