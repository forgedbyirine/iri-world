const {chromium}=require('playwright-core')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:4})
p.on('pageerror',e=>console.log(e.message))
await p.goto('http://localhost:5173/time-capsule',{waitUntil:'domcontentloaded'})
await p.waitForURL('http://localhost:5173/')
await p.locator('.handle').click()
for(const width of [1440,390]){
await p.setViewportSize({width,height:width===390?844:900})
await p.waitForTimeout(1300)
console.log(width,await p.locator('[data-room]').evaluateAll(a=>a.map(x=>x.dataset.room)))
const r=await p.locator('.cabinet').boundingBox()
await p.mouse.click(r.x+r.width*0.19,r.y+r.height*0.57)
await p.waitForTimeout(300)
if(new URL(p.url()).pathname!=='/' || await p.locator('.time-capsule').count()) throw Error('Time Capsule active')
await p.screenshot({path:'.desk-test/bookfit'+width+'.png',clip:{x:r.x,y:r.y+r.height*.62,width:r.width*.3,height:r.height*.3}})
}
}finally{await b.close()}
})()



