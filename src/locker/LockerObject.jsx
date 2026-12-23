import LockerLabel from './LockerLabel'
import { motion } from 'framer-motion'
import interior from './inside.jpg'
import shelfPhone from './shelf-phone.png'

export function Cutout({ room }) {
  const [x,y,w,h] = room.rect
  return (
    <span className="cutout" style={{ aspectRatio: w + '/' + h, clipPath: 'polygon(' + room.shape + ')' }}>
      <img src={interior} alt="" draggable="false" style={{
        width: 1122 / w * 100 + '%', left: -x / w * 100 + '%', top: -y / h * 100 + '%'
      }} />
    </span>
  )
}

export default function LockerObject({ room, onVisit }) {
  const [x,y,w,h] = room.rect
  const position = {
    left: (x - 56) / 558 * 100 + '%', top: (y - 36) / 1320 * 100 + '%',
    width: w / 558 * 100 + '%', height: h / 1320 * 100 + '%',
  }
  return (
    <div className={'item ' + room.slug} style={position}>
      <motion.button type="button" className="object" data-room={room.slug}
        aria-label={room.object + ' — ' + room.title} onClick={() => onVisit(room)}
        whileTap={{ scale: .95 }}>
        {room.slug === 'contact'
          ? <img src={shelfPhone} alt="" draggable={false} />
          : <Cutout room={room} />}
      </motion.button>
      <span className="hint" aria-hidden="true"><LockerLabel>{room.title}</LockerLabel></span>
    </div>
  )
}
