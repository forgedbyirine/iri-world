import { useLayoutEffect, useRef } from 'react'
import buds from './contact-buds.png'

// Three lengths of cord meet at the same Y joint. Resample the drawing into
// short links so a tug can travel through the slack without scaling the plugs.
const curves = [
  'M205 411 C333 664 499 184 811 438 S604 1052 286 797 C128 670 396 539 660 686',
  'M227 746 C379 982 898 861 812 639 C746 485 606 673 817 778 C1031 883 1032 399 728 478 C451 549 515 763 660 686',
  'M466 1324 C566 1185 824 1230 784 1058 S416 886 490 451 C562 28 1097 240 823 555 Q753 638 660 686',
]

function makeCord(paths) {
  const joint = {x:660,y:686}
  const links = []
  const strands = paths.map(path=>{
    const length = path.getTotalLength()
    const count = Math.ceil(length/24)
    const nodes = Array.from({length:count},(_,i)=>path.getPointAtLength(length*i/count))
    nodes.push(joint)
    for(let i=1;i<nodes.length;i++){
      const a=nodes[i-1], b=nodes[i]
      links.push({a,b,length:Math.hypot(b.x-a.x,b.y-a.y)})
      // Keep adjacent segments from folding into a sharp corner under tension.
      if (i > 1) links.push({a:nodes[i-2],b,length:1.91*length/count,bend:true})
    }
    return nodes
  })
  return {links,strands,nodes:[...new Set(strands.flat())]}
}

function relax(links,pin) {
  for(let pass=0;pass<26;pass++){
    for(const {a,b,length,bend} of links){
      const x=b.x-a.x, y=b.y-a.y
      const distance=Math.hypot(x,y)||1
      if(bend && distance>=length) continue
      const stretch=(1-length/distance)*(a===pin||b===pin?1:.5)
      if(a!==pin){a.x+=x*stretch;a.y+=y*stretch}
      if(b!==pin){b.x-=x*stretch;b.y-=y*stretch}
    }
  }
}

function smooth(nodes) {
  let d='M'+nodes[0].x+' '+nodes[0].y
  for(let i=1;i<nodes.length-1;i++){
    const p=nodes[i], q=nodes[i+1]
    d+='Q'+p.x+' '+p.y+' '+(p.x+q.x)/2+' '+(p.y+q.y)/2
  }
  const end=nodes.at(-1)
  return d+'L'+end.x+' '+end.y
}

const ends = [
  [205,411,'M67 316Q36 198 174 204Q235 214 201 320L228 407L192 426L151 350Q90 357 67 316'],
  [227,746,'M46 620Q65 524 163 561Q210 590 195 662L248 732L217 764L152 698Q49 697 46 620'],
  [466,1324,'M360 1456L422 1370L471 1305L512 1333L464 1405L391 1475Z'],
]
export default function Earphones() {
  const root = useRef(null)
  useLayoutEffect(()=>{
    const svg=root.current
    const paths=[...svg.querySelectorAll('.wire-curve')]
    const plugs=svg.querySelectorAll('.wire-plug')
    const {links,strands,nodes}=makeCord(paths)
    let grab, frame
    function paint(){
      strands.forEach((strand,i)=>{
        paths[i].setAttribute('d',smooth(strand))
        const p=strand[0]
        plugs[i].setAttribute('transform','translate('+(p.x-ends[i][0])+' '+(p.y-ends[i][1])+')')
      })
    }
    function tick(){
      if(!grab) return
      const {pin,x,y}=grab
      pin.x=x; pin.y=y
      relax(links,pin)
      paint()
      frame=requestAnimationFrame(tick)
    }
    function local(e){
      return new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
    }
    function start(e){
      if(grab || !e.isPrimary || e.button!==0) return
      const p=local(e)
      const dist=n=>Math.hypot(n.x-p.x,n.y-p.y)
      const index=e.target.closest('.wire-plug')?.dataset.end
      const pin=index===undefined?nodes.reduce((a,b)=>dist(a)<dist(b)?a:b):strands[index][0]
      grab={pin,id:e.pointerId,startX:e.clientX,startY:e.clientY,x:pin.x,y:pin.y,dx:pin.x-p.x,dy:pin.y-p.y}
      svg.setPointerCapture(e.pointerId)
    }
    function move(e){
      if(grab?.id!==e.pointerId)return
      if(!frame && Math.hypot(e.clientX-grab.startX,e.clientY-grab.startY)<4) return
      const p=local(e)
      grab.x=Math.max(75,Math.min(1024,p.x+grab.dx))
      grab.y=Math.max(165,Math.min(1390,p.y+grab.dy))
      if(!frame) tick()
    }
    function stop(e){
      if(grab?.id!==e.pointerId)return
      if(!frame){grab=null;return}
      cancelAnimationFrame(frame)
      frame=null
      grab.pin.x=grab.x
      grab.pin.y=grab.y
      for(let i=0;i<6;i++) relax(links,grab.pin)
      paint()
      grab=null
    }
    paint()
    svg.onpointerdown=start
    svg.onpointermove=move
    svg.onlostpointercapture=stop
    return ()=>{
      cancelAnimationFrame(frame)
      svg.onpointerdown=svg.onpointermove=svg.onlostpointercapture=null
    }
  },[])
  return <svg ref={root} className="desk-wire" viewBox="0 0 1024 1536" aria-label="Drag the earphones or cable">
    <defs>
      {curves.map((d,i)=><path key={i} id={'cord'+i} className="wire-curve" d={d}/>)}
      {ends.map(([, ,d],i)=><clipPath id={'tip'+i} key={i}><path d={d}/></clipPath>)}
    </defs>
    {curves.map((_,i)=><g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <use href={'#cord'+i} stroke="#644939" strokeWidth="21"/>
      <use href={'#cord'+i} stroke="#d4bca6" strokeWidth="17"/>
      <use href={'#cord'+i} stroke="#fff2db" strokeWidth="9" x="-2" y="-3"/>
      <use className="wire-hit" href={'#cord'+i} stroke="transparent" strokeWidth="78"/>
    </g>)}
    {ends.map(([x,y],i)=><g className="wire-plug" data-end={i} key={i}>
      <image href={buds} width="1024" height="1536" clipPath={'url(#tip'+i+')'}/>
      <circle cx={x} cy={y} r="44" fill="transparent"/>
    </g>)}
  </svg>
}
