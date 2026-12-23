const {chromium}=require("playwright-core")
;(async()=>{
const b=await chromium.launch({channel:"chrome"})
try{
await Promise.all([1600].map(async width=>{
const p=await b.newPage({viewport:{width,height:900},hasTouch:true})
p.setDefaultTimeout(5000)
p.on('pageerror',e=>console.log(e.message))
await p.goto('http://localhost:5173/contact')
await p.waitForSelector('.phone-finish')
if(width===390)await p.locator('.desk-toggle').tap()
await p.waitForTimeout(1800)
const grip=p.locator('.zip-grip')
for(const closing of [true,false]){
await p.evaluate(()=>{window.samples=[];window.obs=new MutationObserver(()=>samples.push(+document.querySelector('.zip-grip').getAttribute('aria-valuenow')));obs.observe(document.querySelector('.zip-grip'),{attributes:true,attributeFilter:['aria-valuenow']})})
if(width===390)await grip.tap();else await grip.click()
await p.waitForFunction(n=>document.querySelector('.zip-grip').getAttribute('aria-valuenow')===n,closing?'100':'0');await p.waitForTimeout(120)
console.log(width,closing,await p.evaluate(()=>{obs.disconnect();return samples.join(',')}))
}
await p.screenshot({path:'.desk-test/smooth'+width+'.png'})
if(width===1600){
for(let i=0;i<10;i++){await grip.press('ArrowRight');await p.waitForTimeout(240)}
console.log(await grip.getAttribute('aria-valuenow'),await p.locator('.desk-pouch').boundingBox());await p.screenshot({path:'.desk-test/half.png',clip:{x:0,y:210,width:420,height:470}})
}
}))
}finally{await b.close()}
})()


