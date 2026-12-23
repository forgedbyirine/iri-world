const {chromium}=require('playwright-core')
const fs=require('fs')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage()
await p.goto('http://localhost:5173/journal')
await p.waitForSelector('.desk-base')
await p.waitForFunction(()=>document.querySelector('.desk-base').getContext('2d').getImageData(50,50,1,1).data[3])
const result=await p.evaluate(async sources=>{
const assets={}
function save(name,canvas){ assets[name]=canvas.toDataURL('image/png').split(',')[1] }
for(const [src,rects] of sources){
const img=new Image()
img.src='data:image/png;base64,'+src
await img.decode()
for(const [name,x,y,w,h] of rects){
const c=document.createElement('canvas')
c.width=Math.round(w*.75);c.height=Math.round(h*.75)
const ctx=c.getContext('2d')
ctx.imageSmoothingQuality='high'
ctx.drawImage(img,x,y,w,h,0,0,c.width,c.height)
save(name,c)
}
}
const masks={
'pink-sweet':'M3 11L22 14Q28 6 61 3L68 7L77 0Q92 9 91 26L72 23Q54 45 26 43L16 53Q4 47 3 29Z',
'mint-sweet':'M16 2L27 12Q40 10 68 22L72 28L90 25L92 42L82 56L68 44Q49 50 25 32L24 29L4 30Q2 14 16 2',
'bottom-clip':'M0 39L54 0H75V19L17 55H0Z',
'star':'M0 22L22 14L28 1L48 0L54 11L75 14V69H0Z'
}
for(const name of ['top-clip','star','bottom-clip','pink-sweet','mint-sweet','pen','tape-strip']){
const c=document.querySelector('.desk-piece.'+name),ctx=c.getContext('2d')
if(masks[name]){
ctx.globalCompositeOperation='destination-in'
ctx.fill(new Path2D(masks[name]))
}
save(name,c)
}
const base=document.querySelector('.desk-base'),ctx=base.getContext('2d')
const pix=ctx.getImageData(0,0,base.width,base.height),d=pix.data
const clamp=x=>Math.max(0,Math.min(1,x))
for(let i=0;i<d.length;i+=4){
 const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255
 d[i+3]*=1-clamp(-22*r+25*g-3*b-.06)*clamp(-4*g-10*b+3.8)*clamp(4.6*g)
}
ctx.putImageData(pix,0,0)
save('surface',base)
return assets
},[
[fs.readFileSync('.desk-test/atlas.png','base64'),[['coffee',50,75,412,360],['blue-tape',620,92,294,318],['cream-tape',1122,95,300,320],['notes',550,540,415,423],['tablet',1074,520,395,460]]],
[fs.readFileSync('.desk-test/pens.png','base64'),[['pen-pot',60,108,598,717],...['purple','teal','white','pink','gold'].map((name,i)=>['pen-'+name,750+207*i,15,122,860])]]
])
for(const [name,data] of Object.entries(result))fs.writeFileSync('src/diary/desk-assets/'+name+'.png',Buffer.from(data,'base64'))
console.log(Object.keys(result))
}finally{await b.close()}
})()
