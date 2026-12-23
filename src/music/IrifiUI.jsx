import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'

const lines = {
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2',
  unlock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0M12 15v2',
  edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
  trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  grip:'M7 6h10M7 12h10M7 18h10',
  envelope:'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 7l9 7 9-7',
  home:'M2 11 12 2l10 9M5 9v13h5v-8h4v8h5V9',
  search:'M17 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 5 7 7',
  books:'M2 3h4v18H2zM9 3h4v18H9zM14 5l4-1 5 16-4 1zM2 7h4m3 9h4m2-7 4-1',
  heart:'M12 21 3.4 12.4C-2.6 5.3 6.5-.8 12 6.5 17.5-.8 26.6 5.3 20.6 12.4Z',
  play:'M6 3v18l15-9Z', pause:'M7 4h2v16H7zm8 0h2v16h-2z',
  prev:'M19 4v16L7 12zM4 4v16', next:'M5 4v16l12-8zM20 4v16',
  shuffle:'M2 6h3c6 0 7 12 13 12h4m-4-3 4 3-4 3M2 18h3c2 0 3-1 4-3m5-7c1-2 3-2 5-2h3m-4-3 4 3-4 3',
  repeat:'M3 13V9q0-4 5-4h11l-3-3m3 3-3 3m5 3v4q0 4-5 4H5l3-3m-3 3 3 3',
  note:'M8 18V5l13-3v13M8 9l13-3M8 18a3 2.6 0 1 1-6 0 3 2.6 0 1 1 6 0m13-3a3 2.6 0 1 1-6 0 3 2.6 0 1 1 6 0',
  send:'M3 3l19 9-19 9 4-9zM7 12h10',
  volume:'M2 9h5l6-5v16l-6-5H2zM16 8q5 4 0 8m3-11q7 7 0 14',
  mute:'M2 9h5l6-5v16l-6-5H2zM17 9l6 6m0-6-6 6',
  close:'M5 5l14 14M5 19 19 5',min:'M3 15h18',max:'M4 6h16v12H4z',
  more:'M4 12h.1m7.9 0h.1m7.9 0h.1',
  gear:'M10 2h4l.6 3 2 .9 2.6-1.6 2.4 3-2 2.1.6 2.3 2.8 1-.8 3.6-3.1-.1-1.6 1.9.8 2.7-3.5 1.4-1.5-2.5h-2.5L9 22.2l-3.2-1.5.7-2.8L5 16l-3 .2-.8-3.7 2.9-1 .5-2.1-2.1-2.3 2.5-3 2.5 1.7L9.4 5ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
}

export function Icon({name,solid=false}) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill={solid?'currentColor':'none'} stroke="currentColor"
    strokeWidth={name==='more'?4:1.9} strokeLinecap="round" strokeLinejoin="round"><path d={lines[name]}/></svg>
}

export function Cover({src,seed=0}) {
  const [broken,setBroken]=useState('')
  return <span className="ir-cover" style={{'--sky':(seed%4)*23+'%'}}>
    {src && src!==broken && <img src={src} alt="" loading="lazy" onError={()=>setBroken(src)}/>}
  </span>
}

export function Choice({label,options,selected,onSelect}) {
  const id=useId()
  const trigger=useRef(null)
  const menu=useRef(null)
  const [cursor,setCursor]=useState(null)
  const open=cursor!==null
  const search=useRef({text:'',time:0})

  useLayoutEffect(()=>{
    if(!open)return
    const button=trigger.current, list=menu.current
    function position(){
      const box=button.getBoundingClientRect()
      const below=window.innerHeight-box.bottom-12
      const above=box.top-12
      const up=below<Math.min(list.scrollHeight,240)&&above>below
      list.style.maxHeight=Math.min(240,Math.max(0,up?above:below))+'px'
      list.style.width=Math.min(window.innerWidth-16,Math.max(box.width,158))+'px'
      list.style.left=Math.max(8,box.right-list.offsetWidth)+'px'
      list.style.top=(up?box.top-list.offsetHeight-5:box.bottom+5)+'px'
    }
    function outside(e){
      if(!list.contains(e.target)&&!button.contains(e.target))setCursor(null)
    }
    list.showPopover?.()
    position()
    window.addEventListener('resize',position)
    document.addEventListener('scroll',position,true)
    document.addEventListener('pointerdown',outside,true)
    return ()=>{
      list.hidePopover?.()
      window.removeEventListener('resize',position)
      document.removeEventListener('scroll',position,true)
      document.removeEventListener('pointerdown',outside,true)
    }
  },[open])
  useLayoutEffect(()=>{
    if(open)menu.current.children[cursor]?.scrollIntoView({block:'nearest'})
  },[cursor,open])
  function choose(index){
    onSelect(index)
    setCursor(null)
    trigger.current.focus({preventScroll:true})
  }
  function keyDown(e){
    const index=cursor??selected
    switch(e.key){
      case 'Escape':
        if(!open)return
        e.stopPropagation()
        setCursor(null)
        break
      case 'Tab': setCursor(null);return
      case 'Enter': case ' ': if(open)choose(index);else setCursor(selected);break
      case 'ArrowDown': setCursor(Math.min(options.length-1,index+1));break
      case 'ArrowUp': setCursor(Math.max(0,index-1));break
      case 'Home': setCursor(0);break
      case 'End': setCursor(options.length-1);break
      default: {
        if(e.key.length!==1||e.metaKey||e.ctrlKey||e.altKey)return
        const last=search.current
        const text=(e.timeStamp-last.time<600?last.text:'')+e.key.toLowerCase()
        search.current={text,time:e.timeStamp}
        const match=options.findIndex(option=>option.toLowerCase().startsWith(text))
        if(match>=0)setCursor(match)
      }
    }
    e.preventDefault()
  }
  return <div className="ir-choice">
    <button type="button" ref={trigger} role="combobox" aria-label={label}
      aria-expanded={open} aria-controls={id} aria-activedescendant={open?id+'-'+cursor:undefined}
      onKeyDown={keyDown} onBlur={()=>setCursor(null)}
      onClick={()=>setCursor(open?null:selected)}>
      <span>{options[selected]}</span>
    </button>
    {open&&<div className="ir-options" popover="manual" ref={menu} id={id} role="listbox"
      aria-label={label} onMouseDown={e=>e.preventDefault()}>
      {options.map((option,i)=><div key={i} role="option" id={id+'-'+i}
        aria-selected={i===selected} data-focused={i===cursor} onClick={()=>choose(i)}>{option}</div>)}
    </div>}
  </div>
}

export function Confirm({title,action,cancel,accept}) {
  return <Sheet title={title} close={cancel}>
    <div className="ir-confirm">
      <button type="button" onClick={cancel}>Cancel</button>
      <button type="button" className="ir-action" onClick={accept}>{action}</button>
    </div>
  </Sheet>
}

export function Sheet({title,close,children}) {
  const dialog=useRef(null)
  useEffect(()=>{
    const node=dialog.current
    node.showModal()
    return ()=>node.close()
  },[])
  return <dialog className="ir-sheet" ref={dialog} aria-label={title}
    onKeyDown={e=>e.stopPropagation()} onCancel={e=>{e.stopPropagation();close()}}
    onClick={e=>{if(e.target===dialog.current)close()}}>
    <div><header><h2>{title}</h2><button type="button" className="ir-close" aria-label="Close dialog" onClick={close}><Icon name="close"/></button></header>
      {children}</div>
  </dialog>
}
