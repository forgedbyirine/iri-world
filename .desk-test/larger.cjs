const {chromium}=require('playwright-core')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'})
p.on('pageerror',e=>console.log(e.message))
await p.goto('http://localhost:5173/contact',{waitUntil:'domcontentloaded'})
await p.waitForSelector('.phone-finish')
const shot=async name=>{await p.waitForTimeout(1000);await p.screenshot({path:'.desk-test/larger'+name+'.jpg',quality:92})}
await p.setViewportSize({width:1220,height:800});await shot('narrow');await p.setViewportSize({width:1280,height:720});await shot('wide');await p.getByRole('button',{name:'Calculator'}).click();await p.locator('.contact-calc button').first().click();await p.locator('.contact-key[aria-label=Home]').first().click()
async function dragPieces(){
for(const item of await p.locator('.belonging').all()){
 const r=await item.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+12,y,{steps:5});await p.mouse.up()
 await p.waitForTimeout(80)
 console.log(await item.getAttribute('data-piece'),Math.round((await item.boundingBox()).x-r.x))
}}
await dragPieces()
await p.setViewportSize({width:390,height:844})
await p.setViewportSize({width:320,height:640});await shot('small')
await p.setViewportSize({width:390,height:844});await shot('phone')
const plug=p.locator('.wire-plug').nth(1)
const before=await plug.getAttribute('transform')
await p.mouse.move(283,799);await p.mouse.down();await p.mouse.move(295,812,{steps:6});await p.mouse.up()
console.log('plug moved',before!==await plug.getAttribute('transform'))
await dragPieces()
const session=await p.context().newCDPSession(p)
async function swipe(x,y,end){
  const touch=async(type,x)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
  await touch('touchStart',x)
  for(let i=1;i<=8;i++)await touch('touchMove',x+(end-x)*i/8)
  await touch('touchEnd',end)
  await p.waitForTimeout(550)
}
await swipe(182,802,203)
console.log('accessory drag',await p.locator('.contact-phone').getAttribute('data-peek'))
const layout=()=>p.evaluate(()=>Array.from(document.querySelectorAll('.belonging,.wire-plug'),e=>e.getAttribute('style')||e.getAttribute('transform')))
const props=await layout()
await swipe(318,410,60)
await swipe(50,410,315)
console.log('reverse swipe',await p.locator('.contact-phone').getAttribute('data-peek'),'unchanged',JSON.stringify(props)===JSON.stringify(await layout()))
await swipe(318,410,60)
console.log('phone swipe',await p.locator('.contact-phone').getAttribute('data-peek'))
await shot('snake');await p.getByRole('button',{name:'Start',exact:true}).click()
await p.getByRole('button',{name:'Down',exact:true}).click()
await p.getByRole('button',{name:'Back to phone apps'}).click()
await p.getByRole('button',{name:'Calculator'}).waitFor()
console.log(await p.locator('.contact-phone button').evaluateAll(a=>a.map(x=>x.ariaLabel)))
}finally{await b.close()}
})()




