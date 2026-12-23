const {chromium}=require('playwright-core')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
try {
const p=await browser.newPage({viewport:{width:1280,height:720}})
p.setDefaultTimeout(45000)
p.on('pageerror',e=>console.log('error',e.message))
p.on('response',r=>{if(r.url().includes('app-sky'))console.log(r.url(),r.status())})
let ready=true
await p.route('**/api/chat',route=>route.fulfill({json:{ready,text:'A test reply.'}}))
await p.goto('http://localhost:5173/contact',{waitUntil:'domcontentloaded'})
await p.waitForSelector('.phone-finish')
for(const width of [1280,390]){
await p.setViewportSize({width,height:width===390?844:720})
await p.waitForTimeout(900)
const click=sel=>p.locator(sel).first().click()
const open=name=>click('.contact-icon[aria-label="'+name+'"]')
async function shot(name,sel){
const el=p.locator(sel)
await el.waitFor()
const overflow=await el.evaluate(e=>[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight])
console.log(name,overflow)
await el.screenshot({path:'.desk-test/finalapp'+width+name+'.png'})
}
await p.screenshot({path:'.desk-test/finalscene'+width+'.jpg',quality:91})
await open('Clock');await shot('clock','.phone-clock');await click('.contact-key[aria-label="Home"]');await p.locator('.contact-icon').first().waitFor()
await open('Calendar');await click('[aria-label="Next month"]');await shot('date','.phone-calendar')
await click('.calendar-days button');await p.locator('.phone-calendar input').fill('Birthday');await shot('note','.phone-calendar')
await click('.phone-calendar [type=submit]');await click('.calendar-days button');await shot('edit','.phone-calendar')
await click('.contact-key[aria-label="Home"]');await p.locator('.contact-icon').first().waitFor()
await open('Calculator')
for(const key of ['7','+','3','='])await p.locator('.contact-calc button').getByText(key,{exact:true}).first().click()
await shot('calc','.contact-app');console.log(await p.locator('.contact-calc output').innerText());await click('.contact-key[aria-label="Home"]');await p.locator('.contact-icon').first().waitFor()
for(ready of [true,false]){
 await open('ChatGPT')
 if(ready){await p.locator('.mini-chat input').fill('Hello!');await click('.mini-chat form button');await p.getByText('A test reply.').waitFor()}
 else await p.locator('.mini-chat footer').waitFor()
 await shot(ready?'chat':'tips','.mini-chat');await click('.contact-key[aria-label="Home"]');await p.locator('.contact-icon').first().waitFor()
}
await open('Camera');await p.waitForTimeout(1200);await click('.camera-shutter');await p.locator('.camera-preview').waitFor()
await shot('photo','.contact-camera');await click('.contact-key[aria-label="Home"]');await p.locator('.contact-icon').first().waitFor()
if(width===390){
 await p.evaluate(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('blocked','NotAllowedError')}})
 await open('Camera');await p.getByText('Retry').waitFor()
 await shot('blocked','.contact-camera');await click('.contact-key[aria-label="Home"]');await p.locator('.contact-icon').first().waitFor()
}
}
}finally{await browser.close()}
})()

