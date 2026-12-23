const fs=require('fs')
const path='.desk-test/check.cjs'
fs.writeFileSync(path,fs.readFileSync(path,'utf8').replace("await move('.loose-pen',-55,255,.5,.77)",`await move('.loose-pen',-255,255,.65,.72)
console.log('holder static',await p.locator('.pen-pot').getAttribute('data-x'))
await move('.pen-pot',-150,140,.5,.92)`).replace('await p.waitForTimeout(220)','await p.waitForTimeout(450)').replace("} else await move('.top-clip',80,120)",`} else {
await move('.top-clip',80,120)
await move('.mint-sweet',35,-130,.52,.75)
}`).replace("await move('.pencil-item--pink',65,-65)",`const pencil=p.locator('.pencil-item--pink')
await pencil.evaluate(el=>el.addEventListener('click',()=>el.dataset.clicks=(+el.dataset.clicks||0)+1))
if(mobile)await pencil.tap({timeout:2000})
else await pencil.click({timeout:2000})
await move('.pencil-item--pink',65,-65)
console.log('click then drag',mobile,await pencil.getAttribute('data-clicks'))
const before=await pencil.boundingBox()`).replace("if(!mobile){\nawait move('.pink-sweet'",`console.log('pencil independent',Math.abs((await pencil.boundingBox()).x-before.x)<1)
if(!mobile){
await move('.pink-sweet'`))
