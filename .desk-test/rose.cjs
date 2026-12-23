const {chromium}=require('playwright-core')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'})
p.on('pageerror',e=>console.log(e.message))
await p.goto('http://localhost:5173/contact',{waitUntil:'domcontentloaded'})
await p.waitForSelector('.phone-finish')
const shot=async name=>{await p.waitForTimeout(1000);await p.screenshot({path:'.desk-test/rose'+name+'.jpg',quality:92})}
await shot('wide');await p.getByRole('button',{name:'Calculator'}).click();await p.locator('.contact-calc button').first().click();await p.locator('.contact-app button').last().click()
await p.setViewportSize({width:390,height:844})
await shot('phone')
await p.locator('.desk-toggle').click()
await shot('bag')
await p.locator('.desk-toggle').click()
await p.getByRole('button',{name:'Slide right to Snake'}).click()
await shot('snake');await p.getByRole('button',{name:'Start',exact:true}).click()
await p.getByRole('button',{name:'Down',exact:true}).click()
await p.getByRole('button',{name:'Back to phone apps'}).click()
await p.getByRole('button',{name:'Calculator'}).waitFor()
console.log(await p.locator('.contact-phone button').evaluateAll(a=>a.map(x=>x.ariaLabel)))
}finally{await b.close()}
})()


