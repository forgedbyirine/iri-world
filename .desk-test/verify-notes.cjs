const {chromium}=require('playwright-core')
;(async()=>{
const {preview}=await import('vite')
const server=await preview({configFile:false,build:{outDir:'.desk-test/notes-final'},preview:{host:'127.0.0.1',port:4198}})
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:false,hasTouch:false,deviceScaleFactor:3})
p.on('response',r=>{if(r.url().includes('gaegu')||r.status()>=400)console.log(r.status(),r.url())})
await p.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded'})
await p.waitForSelector('.door-note-content')
await p.evaluate(()=>document.fonts.ready)
const s=await p.context().newCDPSession(p)
await s.send('DOM.enable');await s.send('CSS.enable')
const {root}=await s.send('DOM.getDocument')
for(const selector of ['.door-note-ink','.door-note-content p','.door-note-content p:last-child']){
 const {nodeId}=await s.send('DOM.querySelector',{nodeId:root.nodeId,selector})
 console.log(selector,(await s.send('CSS.getPlatformFontsForNode',{nodeId})).fonts)
}
for(const [width,height] of [[390,844],[320,568],[1440,900]]){
await p.setViewportSize({width,height})
await p.waitForTimeout(650)
console.log(width,await p.evaluate(()=>[...document.querySelectorAll('.door-note-content,.door-note-content p')].map(el=>[el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight])))
const r=await p.locator('.outside').boundingBox()
await p.screenshot({path:'.desk-test/notes'+width+'.png',clip:{x:r.x,y:r.y+r.height*.44,width:r.width,height:r.height*.28}})
}
}finally{await b.close();await server.close()}
})()

