const {chromium}=require('playwright-core')
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true})
try{
await Promise.all([false,true].map(async mobile=>{
const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1200,height:750},hasTouch:mobile,isMobile:mobile,reducedMotion:'no-preference'})
p.on('pageerror',e=>console.log(e.message))
await p.goto('http://localhost:5173/journal')
await p.waitForTimeout(2800)
await p.screenshot({path:'.desk-test/'+mobile+'.png'})
const c=await p.context().newCDPSession(p)
async function move(sel,dx,dy,fx=.5,fy=.5){
let el=p.locator(sel).first(),r=await el.boundingBox(),x=r.x+r.width*fx,y=r.y+r.height*fy
let hit=await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.className,[x,y])
if(mobile){
for(let i=0;i<=6;i++)await c.send('Input.dispatchTouchEvent',{type:i===0?'touchStart':i===6?'touchEnd':'touchMove',touchPoints:i===6?[]:[{x:x+dx*i/5,y:y+dy*i/5}]})
}else{
await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:6});await p.mouse.up()
}
await p.waitForTimeout(450)
let t=await el.boundingBox()
console.log(mobile,sel,hit,Math.round(t.x-r.x),Math.round(t.y-r.y))
}
if(!mobile) {
const sticker=p.locator('.box-sticker').first()
await sticker.click({timeout:2500})
console.log('selected',await sticker.getAttribute('data-selected'))
await p.mouse.click(755,350)
console.log('placed',await p.locator('.visitor-placement').count())
await move('.loose-pen',-255,255,.65,.72)
console.log('holder static',await p.locator('.pen-pot').getAttribute('data-x'))
await move('.pen-pot',-150,140,.5,.92)
} else {
await move('.blue-tape',75,140,.5,.75)
await move('.mint-sweet',35,-130,.52,.75)
}
const pencil=p.locator('.pencil-item--pink')
await pencil.evaluate(el=>el.addEventListener('click',()=>el.dataset.clicks=(+el.dataset.clicks||0)+1))
if(mobile){await p.evaluate(()=>{for(const type of ['pointerdown','pointerup','click'])document.addEventListener(type,e=>console.log(type,e.target.className),true)});p.on('console',msg=>console.log(msg.text()));for(let i=0;i<3;i++){await pencil.tap({timeout:2000});await p.waitForTimeout(400)}}
else await pencil.click({timeout:2000})
await move('.pencil-item--pink',65,-65)
console.log('click then drag',mobile,await pencil.getAttribute('data-clicks'))
const before=await pencil.boundingBox()
await move('.pencil-case',70,-90,.5,.966)
console.log('pencil independent',Math.abs((await pencil.boundingBox()).x-before.x)<1)
if(!mobile){
await move('.pink-sweet',-20,-120)
await move('.sticker-box',-100,12,.5,.96)
await move('.blue-tape',0,150,.5,.8)
}else await move('.diary-book',-225,0,.35,.4)
await p.screenshot({path:'.desk-test/after'+mobile+'.png'})
}))
}finally{await b.close()}
})()


