const {chromium}=require('playwright-core')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
await Promise.all([1280,390].map(async width=>{
const p=await b.newPage({viewport:{width,height:900},hasTouch:true,reducedMotion:'reduce'})
p.setDefaultTimeout(6000)
p.on('pageerror',e=>console.log(e.message))
await p.goto('http://localhost:5173/contact')
await p.waitForSelector('.phone-finish')
if(width===390)await p.locator('.desk-toggle').tap()
await p.waitForTimeout(1800)
const shot=n=>p.screenshot({path:'.desk-test/'+n+width+'.png'})
await shot('open')
const c=await p.context().newCDPSession(p)
async function drag(pts){
const [a,...rest]=pts
if(width===390){
const send=(type,point)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]})
await send('touchStart',a)
for(const pt of rest)await send('touchMove',pt)
await send('touchEnd')
}else{
await p.mouse.move(a.x,a.y);await p.mouse.down()
for(const pt of rest)await p.mouse.move(pt.x,pt.y)
await p.mouse.up()
}}
const pts=await p.locator('.desk-seam path[stroke-width="29"]').evaluate(t=>Array.from({length:25},(_,i)=>{const {x,y}=t.getPointAtLength(t.getTotalLength()*i/24).matrixTransform(t.getScreenCTM());return {x,y}}))
for(const name of ['closed','again']){
await drag(pts)
console.log(width,name,await p.locator('.zip-grip').getAttribute('aria-valuenow'))
await shot(name)
pts.reverse()
}
const r=await p.locator('.desk-wire').boundingBox()
const pt=(x,y)=>({x:r.x+x*r.width,y:r.y+y*r.height})
await drag([pt(.47,.27),pt(.18,.21),pt(.3,.25),pt(.26,.36)])
console.log(width,await p.locator('.wire-curve').first().getAttribute('d').then(d=>d.slice(0,60)))
for(let i=-1;i>=0;i--){
const el=p.locator('.supply-'+i)
const start=await el.evaluate(t=>{
const r=t.getBoundingClientRect()
const pts=[];for(let y=r.top;y<r.bottom;y+=3)for(let x=r.left;x<r.right;x+=3)if(document.elementFromPoint(x,y)===t)pts.push({x,y,d:Math.hypot(x-r.left-r.width/2,y-r.top-r.height/2)});pts.sort((a,b)=>a.d-b.d);if(pts.length)return {x:pts[0].x,y:pts[0].y}
})
if(!start){console.log('missing',width,i);continue}
await drag([start,{x:width*.12,y:width===390?510:780},{x:width*.09,y:width===390?527:710}])
console.log(width,i,await el.evaluate(t=>t.style.translate))
}
await shot('moved')
if(width===390)await p.locator('.desk-toggle').tap()
else for(let name of ['Start','Pause','Restart'])await p.getByRole('button',{name,exact:true}).click()
await p.locator('.contact-back').click()
console.log(p.url())
}))
}finally{await b.close()}
})()


