// One reusable tile, projected into the floor plane by CSS.
export function terrazzo() {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 512
  const ctx = tile.getContext('2d')
  ctx.fillStyle = '#c1b59f'
  ctx.fillRect(0,0,512,512)
  let seed = 142
  const rand = () => (seed = seed*16807 % 2147483647)/2147483647
  for (let i=0; i<9400; i++) {
    const x=rand()*512, y=rand()*512, r=.5+rand()**5*5
    ctx.fillStyle = ['#342f2959','#fff6dcaa','#5d443253','#92868293','#fbf3e287'][i%5]
    ctx.beginPath()
    for (let j=0;j<6;j++) {
      ctx.lineTo(x+Math.cos(j)*r*rand(), y+Math.sin(j)*r*rand())
    }
    ctx.fill()
  }
  ctx.strokeStyle='#716459'
  ctx.lineWidth=3
  ctx.strokeRect(0,0,512,512)
  return 'url('+tile.toDataURL()+')'
}
