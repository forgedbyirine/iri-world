import { memo } from 'react'
import DeskBelongings from './DeskBelongings'
import Earphones from './Earphones'
import './contactDesk.css'

function BagPins() {
  return <div className="bag-pins" aria-hidden="true">
    <svg className="enamel-cat" viewBox="0 0 100 100">
      <defs>
        <linearGradient id="pin-brass" x2=".4" y2="1">
          <stop stopColor="#98632e"/>
          <stop offset=".22" stopColor="#ffedac"/>
          <stop offset=".49" stopColor="#b98142"/>
          <stop offset=".8" stopColor="#ffe6a4"/>
          <stop offset="1" stopColor="#92612e"/>
        </linearGradient>

        <path id="kitten" d="M10 43L13 13Q14 6 21 10L40 23Q51 20 62 23L81 10Q88 7 88 16L90 44Q103 86 52 90Q-1 88 10 43Z"/>
      </defs>

      <use href="#kitten" y="2" stroke="#643e28" strokeWidth="8"/>
      <use href="#kitten" fill="#fff1db" stroke="url(#pin-brass)" strokeWidth="6"/>

      <path fill="#cf8061" d="M12 44L16 12L39 26Q29 49 12 44"/>
      <path fill="#534851" d="M60 26L85 13L87 43Q77 56 64 47Q54 39 60 26"/>
      <path fill="#efa795" d="M20 21L31 29L20 33ZM80 21L79 33L70 29Z"/>

      <g fill="#342936">
        <ellipse cx="32" cy="55" rx="4" ry="6"/>
        <ellipse cx="67" cy="55" rx="4" ry="6"/>
        <path d="M46 60Q50 57 54 60L50 65Z"/>
      </g>

      <path d="M42 65Q45 71 50 64Q55 71 58 65" fill="none" stroke="#432d33" strokeWidth="3" strokeLinecap="round"/>

      <path stroke="#ed9c91" strokeWidth="6" strokeLinecap="round" d="M21 65h7m44 0h7"/>

      <path stroke="#fff8cf" strokeWidth="2" fill="none" d="M12 38L15 13L19 11M66 20L80 11"/>
    </svg>

    <svg className="enamel-star" viewBox="0 0 100 100">
      <defs>
        <path id="pin-star" d="M44 10Q50 -1 56 10L68 32L91 36Q101 38 94 46L76 64L80 88Q81 98 70 93L50 82L28 93Q18 97 20 86L24 63L6 45Q-1 37 10 35L32 32Z"/>

        <clipPath id="star-enamel">
          <use href="#pin-star"/>
        </clipPath>
      </defs>

      <use href="#pin-star" y="2" stroke="#694026" strokeWidth="8"/>

      <g clipPath="url(#star-enamel)" stroke="#ad743e" strokeWidth="2.5">
        <rect width="100" height="100" fill="#f1a0a0"/>
        <path d="M0 54L104 13V100H0Z" fill="#ffd368"/>
        <path d="M0 76L104 35V100H0Z" fill="#88c7bc"/>
        <path d="M0 96L104 55V100H0Z" fill="#b1a0da"/>
      </g>

      <use href="#pin-star" fill="none" stroke="url(#pin-brass)" strokeWidth="6"/>

      <path fill="#fff8d8" d="M43 37Q44 47 52 47Q44 48 43 57Q42 48 34 47Q42 46 43 37"/>
    </svg>
  </div>
}

export default memo(function ContactDesk() {
  return <div
    className="desk-play"
    onTouchStart={event => event.stopPropagation()}
  >
    <BagPins />
    <DeskBelongings />

    <div className="earphone-space">
      <Earphones />
    </div>
  </div>
})