const fs=require('fs')
function edit(name,fn){
 const path='src/diary/'+name
 const src=fs.readFileSync(path,'utf8')
 fs.writeFileSync(path,fn(src.replaceAll('\r\n','\n')).replaceAll('\n',src.includes('\r\n')?'\r\n':'\n'))
}
edit('DiarySection.jsx',s=>s.replace(/      \{\/\* Expose the maple[\s\S]*?      <DeskArtwork/, '      <DeskArtwork'))
edit('diary.css',s=>s.replace('  pointer-events:none;\n}\n.diary-scene::after {','  pointer-events:none;').replace("url('./olive-desk.png') 0 0 / 792px", "url('./desk-assets/surface.png') 0 0 / 792px").replace(/  .diary-scene .diary-back::before .*\n/,''))
edit('deskDrag.js',s=>s.replace("item.closest('.pencil-case')","item.closest('.pencil-case, .pen-pot')"))
edit('desk.css',s=>s.replace(/\.diary-scene :is\(\.pencil-case, \.sticker-box, \.desk-loose\).*\n/g,'')
.replace(/\.desk-base \{[^}]*\}/,'').replace('  inset: 0;\n  pointer-events: none;', "  inset: 0;\n  background: url('./desk-assets/surface.png') center / 100% 100%;\n  pointer-events: none;")
.replace('.desk-piece {\n  z-index:',`.desk-piece {
  background-size: 100% 100%;
  background-repeat: no-repeat;
  filter: drop-shadow(1px 3px 2px #341e104d);
  z-index:`)
.replace(/\.diary-scene :is\(\.desk-piece,[\s\S]*?(?=@media \(max-aspect)/,`
:is(.pencil-case, .sticker-box, .desk-loose) { z-index: 2; }
.pen-pot::after {
  content: "";
  position: absolute;
  inset: 0;
  background: inherit;
  clip-path: polygon(0 36%, 6% 50%, 15% 60%, 27% 68%, 40% 72%, 53% 73%, 66% 71%, 79% 65%, 90% 56%, 100% 36%, 100% 100%, 0 100%);
}
.loose-pen {
  position: absolute;
  top: -38%;
  width: 16%;
  height: 122%;
}
.loose-pen:not([data-x]) { clip-path: inset(0 0 10%); }

.diary-scene :is(.desk-piece, .desk-loose, .pencil-case, .sticker-box, .pencil-item, .ink-pen, .rubber, .loose-pen) {
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-touch-callout: none;
  translate: var(--move-x, 0px) var(--move-y, 0px);
  transition: filter .14s ease, transform .14s ease;
}
.pencil-case-inner, .pen-pot {
  --tray-x: var(--move-x, 0px);
  --tray-y: var(--move-y, 0px);
}
.diary-scene :is(.pencil-case-inner, .pen-pot) > :is(.pencil-item, .ink-pen, .rubber, .loose-pen) {
  --dx: calc(var(--move-x, 0px) - var(--tray-x));
  --dy: calc(var(--move-y, 0px) - var(--tray-y));
  translate: var(--dx) var(--dy);
}
.diary-scene [data-x]:where(.desk-piece, .desk-loose, .pencil-case, .sticker-box, .pencil-item, .ink-pen, .rubber, .loose-pen),
.diary-scene :is(.pencil-case, .pen-pot):has([data-x]) { z-index: 4; }
.diary-scene .desk-front:is(.desk-piece, .desk-loose, .pencil-case, .sticker-box) { z-index: 6; }
.diary-scene .lifted[data-x] {
  cursor: grabbing;
  z-index: 7;
  transform: rotate(-1.6deg) scale(1.018);
  filter: drop-shadow(4px 8px 5px #31200961);
}
@media (prefers-reduced-motion: reduce) {
  .diary-scene :is(.desk-piece, .desk-loose, .pencil-case, .sticker-box, .pencil-item, .ink-pen, .rubber, .loose-pen) {
    transition: none;
  }
  .diary-scene .lifted[data-x] { transform: none; }
}
`))
