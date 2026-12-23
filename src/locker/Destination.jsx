import { motion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { Cutout } from './LockerObject.jsx'

export default function Destination({ room, onBack, reduced }) {
  const back = useRef(null)
  useEffect(() => {
    back.current.focus({ preventScroll: true })
    document.title = room.title + ' | IRI-WORLD'
    return () => { document.title = 'IRI-WORLD' }
  }, [room])
  return (
    <motion.section className="destination" aria-labelledby="room-name"
      initial={reduced ? false : { opacity: 0, scale: .83, rotate: -4 }}
      animate={{ opacity: 1, scale: 1, rotate: -1 }}
      exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .27 }}>
      <div className="keepsake"><Cutout room={room} /></div>
      <h1 id="room-name">{room.title}</h1>
      <p>{room.text}</p>
      <button ref={back} type="button" onClick={onBack}>← Back to my locker</button>
    </motion.section>
  )
}
