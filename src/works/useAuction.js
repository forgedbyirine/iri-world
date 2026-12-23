import { useEffect, useRef, useState } from 'react'
import { auctionState } from '../diary/storage'
import { visitorKey } from './visitor'

export function useAuction(enabled,owner){
  const [data,setData]=useState(null)
  const [pending,setPending]=useState(false)
  const version=useRef(0)
  const writing=useRef(false)
  const [win,setWin]=useState(null)
  const seen=useRef(new Set())

  function receive(next){
    setData(old=>JSON.stringify(old)===JSON.stringify(next)?old:next)
    for(const [poster,lot] of Object.entries(next.lots)){
      if(!lot.own||lot.status!=='sold')continue
      const key='iri-win-'+poster
      const sale=String(lot.revision)
      if(seen.current.has(key+':'+sale))continue
      seen.current.add(key+':'+sale)
      try{
        if(localStorage.getItem(key)===sale)continue
        localStorage.setItem(key,sale)
      }catch{/* Keep the celebration once per visit in private browsing. */}
      setWin(poster)
    }
  }
  useEffect(()=>{
    if(!win)return
    const timer=setTimeout(()=>setWin(null),2000)
    return ()=>clearTimeout(timer)
  },[win])

  useEffect(()=>{
    if(!enabled)return
    let active=true,reading=false
    async function refresh(){
      if(document.hidden||reading||writing.current)return
      reading=true
      const before=version.current
      try{
        const next=await auctionState(visitorKey())
        if(active&&before===version.current){
          receive(next)
        }
      }catch{
        if(active&&before===version.current)setData(null)
      }finally{reading=false}
    }
    refresh()
    const timer=setInterval(refresh,3000)
    document.addEventListener('visibilitychange',refresh)
    return ()=>{
      active=false
      clearInterval(timer)
      document.removeEventListener('visibilitychange',refresh)
    }
  },[enabled,owner])

  async function place(bid){
    if(writing.current)return 'Bid pending.'
    writing.current=true
    version.current++
    setPending(true)
    try{
      const next=await auctionState(visitorKey(),bid)
      receive(next)
      return next.error
    }catch{
      return bid.action?'Could not confirm auction change.':'Could not confirm bid. Check the latest bid.'
    }finally{
      writing.current=false
      setPending(false)
    }
  }
  return {data,pending,place,win}
}
