const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
await Promise.all([1600,390].map(async width=>{
const p=await b.newPage({viewport:{width,height:900},hasTouch:true,reducedMotion:'reduce'})
p.setDefaultTimeout(7000)
p.on('pageerror',e=>console.error(e.message))
async function open(){
await p.goto('http://localhost:5173/contact')
await p.waitForSelector('.phone-finish')
if(width===390)await p.locator('.desk-toggle').tap()
await p.waitForTimeout(900)
}
await open()
const c=await p.context().newCDPSession(p)
const hit=()=>p.evaluate(()=>Array.from(document.querySelectorAll('.belonging'),t=>{
const r=t.getBoundingClientRect()
const coords=[]
for(let y=Math.max(r.top,1);y<Math.min(innerHeight,r.bottom);y+=4)for(let x=Math.max(1,r.left);x<Math.min(innerWidth,r.right);x+=4)if(document.elementFromPoint(x,y)===t)coords.push({x,y})
return {id:t.dataset.piece,n:coords.length}
}).filter(a=>a.n<5))
console.log(width,'unreachable',await hit())
const piece=id=>p.locator('.piece-'+id)
const pos=async id=>{const r=await piece(id).boundingBox();return [r.x+r.width/2,r.y+r.height/2]}
async function move(id,x,y,cancel=false){
const [a,b]=await pos(id)
if(width===390){
const send=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]})
await send('touchStart',a,b)
await send('touchMove',(a+x)/2,(b+y)/2)
await send('touchMove',x,y)
await send(cancel?'touchCancel':'touchEnd')
}else{
await p.mouse.move(a,b);await p.mouse.down();await p.mouse.move(x,y,{steps:5});await p.mouse.up()
}
await p.waitForTimeout(150)
console.log(width,id,await pos(id))
}
const x=width===390?216:1460,y=width===390?517:803
if(width===390){const old=await pos('cat');await move('cat',x,y,true);assert.deepEqual(await pos('cat'),old)}
for(const id of ['cat','star']){
await move(id,x,y)
const [u,v]=await pos(id)
assert.ok(Math.hypot(u-x,v-y)<2)
}
await p.locator('.contact-back').click()
await p.waitForURL('http://localhost:5173/')
await open()
for (const id of ['cat','star']){
const [u,v]=await pos(id)
assert.ok(Math.hypot(u-x,v-y)<2)
}
assert.equal(await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.dataset.piece,[x,y]),'star')
console.log(width,'saved stack passed')
if(width===1600){
for(const [w,h] of [[1280,900],[1366,768],[1920,900],[1024,768],[844,390],[768,900],[667,375],[320,568],[1536,810],[2560,1080]]){
await p.setViewportSize({width:w,height:h})
await p.waitForTimeout(250)
if(await p.locator('.desk-toggle[aria-expanded=false]').isVisible())await p.locator('.desk-toggle').click()
console.log(w,await hit())
await p.screenshot({path:'.desk-test/props'+w+'.png'})
}
}
}))
}finally{await b.close()}
})()

