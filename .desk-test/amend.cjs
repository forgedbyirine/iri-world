const fs=require('fs')
const path='.desk-test/check.cjs'
fs.writeFileSync(path,fs.readFileSync(path,'utf8').replace("reducedMotion:'reduce'","reducedMotion:'no-preference'").replace('await move(\'.pencil-item--pink\'',`if(!mobile) {
const sticker=p.locator('.box-sticker').first()
await sticker.click({timeout:2500})
console.log('selected',await sticker.getAttribute('data-selected'))
await p.mouse.click(755,350)
console.log('placed',await p.locator('.visitor-placement').count())
await move('.loose-pen',-55,255,.5,.77)
} else await move('.top-clip',80,120)
await move('.pencil-item--pink'`).replace("await move('.blue-tape',0,120)","await move('.blue-tape',0,150,.5,.8)").replace('await p.waitForTimeout(1500)','await p.waitForTimeout(2800)'))
