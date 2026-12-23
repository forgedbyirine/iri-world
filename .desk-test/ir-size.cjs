const {chromium}=require('playwright-core')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce',hasTouch:true})
p.setDefaultTimeout(9000)
p.on('pageerror',e=>console.log('error',e.message))
await p.route('https://p.scdn.co/**',r=>r.fulfill({path:'src/music/moon.wav',contentType:'audio/wav'}))
await p.route('https://image-cdn-ak.spotifycdn.com/**',r=>r.abort())
await p.goto('http://localhost:5173/music',{waitUntil:'domcontentloaded'})
await p.waitForSelector('.ir-tracks')
await p.waitForTimeout(1800)
for(const [width,height] of [[1440,900],[1280,720],[1024,768],[900,530],[820,1180],[390,844],[320,568],[844,390]]){
await p.setViewportSize({width,height})
await p.waitForTimeout(140)
console.log(width,await p.evaluate(()=>[...document.querySelectorAll('.ir-content,.ir-community,.ir-player,.ir-main nav,.ir-head,.ir-library,.ir-tracks,.ir-sort,.ir-compose,.ir-controls,.ir-time,.ir-volume,.ir-banner,.ir-main')].filter(e=>e.scrollWidth>e.clientWidth+2||(!e.matches('.ir-main,.ir-tracks,.ir-main nav')&&e.scrollHeight>e.clientHeight+3)).map(e=>[e.className,e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight])))
if([320,844,1440].includes(width))await p.screenshot({path:'.desk-test/iri-'+width+'.png'})
}
}finally{await b.close()}
})()
