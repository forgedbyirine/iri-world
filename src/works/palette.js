// Sample only the visible artwork, including the original locker cutouts.
export function palette(image,crop){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=32
  const ctx=canvas.getContext('2d')
  const {naturalWidth:w,naturalHeight:h}=image
  const [x,y,width,height]=crop||[0,0,448,561]
  ctx.drawImage(image,x*w/448,y*h/561,width*w/448,height*h/561,0,0,32,32)
  const pixels=ctx.getImageData(0,0,32,32).data
  const bins=new Map()
  let best
  for(let i=0;i<pixels.length;i+=4){
    if(pixels[i+3]<128)continue
    const rgb=[pixels[i],pixels[i+1],pixels[i+2]]
    const key=rgb.map(c=>c>>6).join('')
    const bin=bins.get(key)||{sum:[0,0,0],count:0,score:0}
    bin.count++
    rgb.forEach((c,j)=>bin.sum[j]+=c)
    bin.score+=3+Math.max(...rgb)-Math.min(...rgb)
    bins.set(key,bin)
    if(!best||bin.score>best.score)best=bin
  }
  if(!best)return {}
  // Normalize the hue before tinting so dark prints still give colourful paper.
  const rgb=best.sum.map(c=>c/best.count)
  const low=Math.min(...rgb), range=Math.max(...rgb)-low
  const hue=rgb.map(c=>.5+(c-low-range/2)/Math.max(range,50))
  const tint=(base,scale)=>'rgb('+hue.map(c=>Math.round(base+scale*c)).join(' ')+')'
  return {
    '--paper':tint(166,84),'--field':tint(206,49),
    '--ink':tint(10,28),'--accent':tint(5,59)
  }
}

