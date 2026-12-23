// Share the existing anonymous gallery identity across feedback and auctions.
let visitor
export function visitorKey(){
  if(visitor)return visitor
  const key='iri-works-visitor'
  try{visitor=localStorage.getItem(key)}catch{/* Private browsing */}
  if(!/^[a-f0-9]{32}$/.test(visitor)){
    visitor=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
    try{localStorage.setItem(key,visitor)}catch{/* Retain for this tab */}
  }
  return visitor
}
