const {chromium}=require('playwright-core')
;(async()=>{
const {preview}=await import('vite')
const server=await preview({configFile:false,build:{outDir:'.desk-test/print-final'},preview:{host:'127.0.0.1',port:4198}})
const b=await chromium.launch({channel:'chrome'})
try{
for (const [width,block] of [[390,true],[360,true]]){
 const p=await b.newPage({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500,deviceScaleFactor:2})
 const session=await p.context().newCDPSession(p)
 await session.send('DOM.enable');await session.send('CSS.enable')
 if(block) await p.route('**/*.css', async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replaceAll('Segoe Print','Absent Print').replaceAll('SegoePrint','AbsentPrint')})})
 p.on('response',r=>{if(r.status()>=400)console.log('error',r.url(),r.status())})
 p.on('pageerror',e=>console.log('exception',e.message))
 await p.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded'})
 await p.locator('.handle').click()
 await p.waitForTimeout(1200)
 const {root}=await session.send('DOM.getDocument')
 const {nodeId}=await session.send('DOM.querySelector',{nodeId:root.nodeId,selector:'.journal .hint'})
 console.log(width,block,await session.send('CSS.getPlatformFontsForNode',{nodeId}))
 console.log(await p.evaluate(()=>[...document.querySelectorAll('.hint,.close-label,.locker-close-note,.locker-edge-tab,.locker-shelf-tab')].map(el=>[el.innerText||el.querySelector('img')?.alt,el.offsetWidth,el.offsetHeight,el.querySelector('img')?.naturalWidth,getComputedStyle(el).fontWeight])))
 await p.addStyleTag({content:'.journal .hint{opacity:1!important;transform:translate(-50%,0) rotate(-4deg)!important;transition:none!important}'})
 const r=await p.locator('.journal .hint').boundingBox()
 await p.screenshot({path:'.desk-test/font'+width+block+'.png',clip:{x:r.x-4,y:r.y-4,width:r.width+8,height:r.height+8}})
 await p.close()
}
}finally{await b.close();await server.close()}
})()


