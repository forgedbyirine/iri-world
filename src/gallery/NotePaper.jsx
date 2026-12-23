import { useLayoutEffect, useRef, useState } from 'react'
import './paper.css'

import { papers, shades } from './paperOptions.js'

export function PaperPalette({onPick,onBack}) {
  const [tint,choose]=useState(null)
  return <section className="g-tools g-papers" aria-label="Note papers">
    <button onClick={onBack} aria-label="Back to editor menu">‹</button>
    <span>choose a little paper</span>
    <div className="g-samples">
      {papers.map(([paper,name,shade,w,h])=>{
        const tone=tint ?? shade
        return <button key={paper} aria-label={name} title={name}
          onClick={()=>onPick({paper,tone,w,h})}>
          <span style={{aspectRatio:w/h}}><NotePaper item={{paper,tone}}/></span>
        </button>
      })}
    </div>
    <div className="g-tints">
      {Object.keys(shades).map(tone=><button key={tone} title={tone} aria-label={tone}
        aria-pressed={tone===tint} onClick={()=>choose(tint===tone?null:tone)}>
        <NotePaper item={{paper:'torn',tone}}/>
      </button>)}
    </div>
    <small>{tint ?? 'try a different shade'}</small>
  </section>
}

export function Inks({ink,onChange}) {
  const pens = {Sepia:'#392e25',Black:'#18191c',Blue:'#183b71',Forest:'#17523f',Wine:'#882c40',Violet:'#5a346f'}
  return <div className="g-inks" role="radiogroup" aria-label="Ink">
    {Object.entries(pens).map(([name,value])=><label key={name} title={name} style={{color:value}}>
      <input type="radio" name="note-ink" aria-label={name+' ink'} checked={(ink??pens.Sepia)===value}
        onChange={()=>onChange(value)}/>Aa
    </label>)}
  </div>
}

export default function NotePaper({item, size = 13}) {
  const writing=useRef(null)
  useLayoutEffect(()=>{
    const node=writing.current
    if(!node) return
    function fit() {
      let pixels=node.clientWidth*size/100
      node.style.fontSize=pixels+'px'
      while(pixels>2 && node.scrollHeight>node.clientHeight) {
        pixels*=.92
        node.style.fontSize=pixels+'px'
      }
    }
    const observer=new ResizeObserver(fit)
    observer.observe(node)
    fit()
    document.fonts.ready.then(()=>{if(node.isConnected) fit()})
    return ()=>observer.disconnect()
  },[item.text,item.font,size])
  return <span className={'g-sheet sheet-'+item.paper} style={{'--tint':shades[item.tone],color:item.ink}}>
    {item.text && <span ref={writing}>{item.text}</span>}
  </span>
}
