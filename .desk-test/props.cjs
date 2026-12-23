const {chromium}=require('playwright-core')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'})
p.on('pageerror',e=>console.log(e.message))
await p.goto('http://localhost:5173/contact',{waitUntil:'domcontentloaded'})
await p.waitForSelector('.phone-finish')
const shot=async name=>{await p.waitForTimeout(1000);await p.screenshot({path:'.desk-test/props'+name+'.jpg',quality:92})}
await shot('wide');await p.getByRole('button',{name:'Calculator'}).click();await p.locator('.contact-calc button').first().click();await p.locator('.contact-app button').last().click()
async function dragPieces(){
for(const item of await p.locator('.belonging').all()){
 const r=await item.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+12,y,{steps:5});await p.mouse.up()
 await p.waitForTimeout(80)
 console.log(await item.getAttribute('data-piece'),Math.round((await item.boundingBox()).x-r.x))
}}
await dragPieces()
await p.setViewportSize({width:390,height:844})
await shot('phone');await dragPieces()
const session=await p.context().newCDPSession(p)
async function swipe(x,y,end){
  const touch=async(type,x)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
  await touch('touchStart',x)
  for(let i=1;i<=8;i++)await touch('touchMove',x+(end-x)*i/8)
  await touch('touchEnd',end)
  await p.waitForTimeout(550)
}
await swipe(74,802,96)
console.log('accessory drag',await p.locator('.contact-phone').getAttribute('data-peek'))
await swipe(318,410,60)
console.log('phone swipe',await p.locator('.contact-phone').getAttribute('data-peek'))
await shot('snake');await p.getByRole('button',{name:'Start',exact:true}).click()
await p.getByRole('button',{name:'Down',exact:true}).click()
await p.getByRole('button',{name:'Back to phone apps'}).click()
await p.getByRole('button',{name:'Calculator'}).waitFor()
console.log(await p.locator('.contact-phone button').evaluateAll(a=>a.map(x=>x.ariaLabel)))
}finally{await b.close()}
})()


