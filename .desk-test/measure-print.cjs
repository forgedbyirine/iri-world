const {chromium}=require('playwright-core')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const page=await browser.newPage()
 console.log(await page.evaluate(async()=>{
 const f=new FontFace('Locker Print','local("Segoe Print Bold"), local("SegoePrint-Bold")',{weight:'700',style:'normal'})
 document.fonts.add(await f.load())
 const ctx=document.createElement('canvas').getContext('2d')
 const span=document.body.appendChild(document.createElement('span'))
 return [16,20,80].map(px=>{
 span.style.font='700 '+px+'px "Locker Print"'
 span.textContent='Personal Diary'
 ctx.font=span.style.font
 const m=ctx.measureText(span.textContent)
 return [px,span.offsetWidth,span.offsetHeight,m.width,m.fontBoundingBoxAscent,m.fontBoundingBoxDescent,m.actualBoundingBoxAscent,m.actualBoundingBoxDescent,ctx.measureText('Close me!').width,ctx.measureText('Shelf').width]
 })
 }))
 }finally{await browser.close()}
})()
