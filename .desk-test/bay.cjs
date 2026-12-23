const {chromium}=require('playwright-core')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'})
p.setDefaultTimeout(7000)
p.on('pageerror',e=>console.log('err',e.message))
p.on('requestfailed',r=>{if(r.url().includes('mp3-preview'))console.log(r.failure())})
await p.route('**/*mp3-preview*/**',r=>r.fulfill({path:'src/music/bus.wav',contentType:'audio/wav'}));await p.goto('http://localhost:5173/music',{waitUntil:'domcontentloaded'})
await p.waitForSelector('.ir-tracks')
await p.waitForTimeout(2300);await p.locator('.ir-spotify').click();await p.locator('.ir-sheet').waitFor();await p.locator('.ir-sheet header button').click();await p.locator('.ir-compose button').click();await p.locator('.ir-sheet header button').click()
console.log(await p.locator('.ir-community').innerText(),await p.locator('audio').last().evaluate(a=>[a.duration,a.error?.message]))
await p.screenshot({path:'.desk-test/bay.png',timeout:15000})
await p.locator('.ir-mix button').first().click()
await p.waitForTimeout(1400)
console.log('playing',await p.locator('.ir-bars').count(),await p.locator('.ir-time').innerText())
await p.setViewportSize({width:390,height:844})
await p.screenshot({path:'.desk-test/baym.png'})
}finally{await b.close()}
})()

