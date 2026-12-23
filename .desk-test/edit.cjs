const fs=require('fs')
function edit(name,fn){
 const path='src/diary/'+name
 const src=fs.readFileSync(path,'utf8')
 fs.writeFileSync(path,fn(src.replaceAll('\r\n','\n')).replaceAll('\n',src.includes('\r\n')?'\r\n':'\n'))
}
edit('DiarySection.jsx',s=>s.replace("import DeskDetails from", "import { pickUp } from './deskDrag'\nimport DeskArtwork, { DeskDetails } from")
.replaceAll('<aside className=', '<aside className=')
.replace(/<(aside className="(?:pencil-case|sticker-box)"|Tool key=\{name\}|button className="(?:ink-pen|rubber)")/g,'<$1 onPointerDown={pickUp}')
.replace('.desk-loose,.turn-corner','.desk-loose,.pencil-case,.sticker-box,.turn-corner')
.replace('      <button ref={back}', '      <DeskArtwork />\n      <button ref={back}'))
edit('diary.css',s=>s.replace('.diary-scene::before,.diary-scene::after','.diary-scene::after')
.replace(/\.diary-scene::before \{[^}]*\}\n/g,'')
.replace('  .diary-scene {\n    --locker-top','  .diary-scene {\n    --locker-top')
.replace('    overflow: hidden;\n  }\n  .pencil-case-inner','  }\n  .sticker-box { overflow: hidden; }\n  .pencil-case-inner'))
edit('desk.css',s=>s.replace('  overflow: clip;\n  isolation: isolate;','').replace(/\.desk-details:has.*\n/,'')
.replace(/\/\* The desk illustration.*\n.*\n/,'')
.replace(/\.desk-loose\.lifted \{[\s\S]*?(?=@media \(max-aspect)/,'')
.replace('    pointer-events: none;','    pointer-events: auto;'))
