const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const page=await browser.newPage()
 const data=await page.evaluate(async()=>{
 const f=new FontFace('Locker Print','local("Segoe Print Bold"), local("SegoePrint-Bold")',{weight:'700',style:'normal'})
 document.fonts.add(await f.load())
 const labels=['Creative Works','Personal Diary','Photo Gallery','Music Room','Contact','Door','Shelf','Close','Close me!','close']
 return labels.map((text,i)=>{
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 const font='700 80px "Locker Print"'
 ctx.font=font
 canvas.width=Math.ceil(ctx.measureText(text).width);canvas.height=140
 ctx.font=font
 ctx.fillStyle=i<5?'#143e42':i<7?'#123e38':i<9?'#302927':'#30281c'
 ctx.fillText(text,0,100)
 return [text,i===9?'close-note':text.toLowerCase().replaceAll(' ','-').replace('!',''),canvas.toDataURL().split(',')[1]]
 })
 })
 fs.mkdirSync('src/locker/labels',{recursive:true})
 for(const [text,file,buffer] of data)fs.writeFileSync('src/locker/labels/'+file+'.png',Buffer.from(buffer,'base64'))
 }finally{await browser.close()}
})()
