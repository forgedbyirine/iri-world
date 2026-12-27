import { memo } from 'react'

const ink='#633f34', parchment='#fff2ce'
const art = {
  stars:<>
    <path fill="#efb943" d="M42 10 54 36 84 39 62 58 68 86 42 72 15 85 21 56 5 37 32 35Z"/>
    <path fill="#ee9580" d="M80 6Q80 20 94 21Q80 24 80 36Q78 23 66 21Q79 19 80 6"/>
    <path d="M33 47v5m16-5v5m-12 5q4 5 8 0"/>
  </>,
  butterfly:<>
    <path fill="#7facaa" d="M49 48C-8 -26 0 52 23 55C-1 79 36 102 50 61C68 102 99 73 76 54C103 47 98 -24 49 48Z"/>
    <path fill="#e6b35e" d="M36 49Q11 46 19 27Q29 30 36 49M64 49Q89 46 81 27Q71 30 64 49"/>
    <path d="M49 67Q56 36 39 26M50 57Q49 35 62 27"/>
    <circle cx="31" cy="68" r="7" fill="#da8077"/><circle cx="69" cy="68" r="7" fill="#da8077"/>
  </>,
  cherries:<>
    <path stroke="#415f43" strokeWidth="5" d="M23 69Q50 53 60 12Q60 39 75 57"/>
    <path fill="#81984b" d="M59 18Q45 1 16 23Q36 36 59 18Z"/>
    <path fill="#b94244" d="M28 55C3 47 0 91 28 90C56 92 55 48 28 55ZM74 46C45 40 51 84 74 83C101 82 97 39 74 46Z"/>
    <path stroke={parchment} d="M16 67q0-5 5-6m42-4q1-5 5-5"/>
  </>,
  flower:<>
    <path fill="#ecac99" d="M39 33C18 1 79 -4 61 33C91 9 109 58 71 53C112 70 61 109 52 69C46 111 -7 77 29 55C-8 66 4 10 39 33Z"/>
    <circle cx="50" cy="50" r="16" fill="#eeb745"/>
    <path d="M43 45v4m13-4v4m-10 6q4 4 8 0"/>
  </>,
  heart:<>
    <path fill="#d66269" d="M49 88C-40 30 32 -11 50 34C71 -8 141 31 49 88Z"/>
    <path stroke={parchment} strokeWidth="4" d="M20 40q0-10 9-11M62 58l5 4 11-13"/>
  </>,
  cloud:<>
    <path fill="#b8d5cf" d="M21 71C-1 69 3 39 24 42C24 9 65 8 67 35C93 25 104 67 78 70Z"/>
    <path d="M34 51q4 6 8 0m16 0q4 6 8 0M47 58q3 4 6 0"/>
    <path stroke="#6085a1" strokeWidth="5" d="M31 79l-4 7m24-7-4 7m24-7-4 7"/>
  </>,
  doodle:<>
    <path stroke="#34456a" strokeWidth="4" d="M10 66C33 12 75 8 53 43S18 56 37 49Q51 45 65 62L88 33M70 34L90 30 89 50M16 21l9 9M12 38l9 1M33 14v9"/>
    <path stroke="#ad463d" d="M73 86Q48 63 74 71Q99 56 73 86Z"/>
  </>
}
function StationeryView({src,images}) {
  if(!art[src]) return <img draggable="false" decoding="async" loading={src.startsWith('data:image/')?'lazy':'eager'} src={images[src]??src} alt=""/>
  return <svg viewBox="-4 -4 108 108" aria-hidden="true" fill="none" stroke={ink}
    strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
    <g stroke={parchment} style={{filter:'brightness(0) invert(95%) sepia(20%)'}}>
      <g style={{transformOrigin:'50% 50%',transform:'scale(1.07)'}}>{art[src]}</g>
    </g>
    {art[src]}
  </svg>
}

const Stationery = memo(StationeryView)
Stationery.stickers = ['star','berry',...Object.keys(art),'bunny']
Stationery.names = {star:'cat',berry:'strawberry'}

export default Stationery
