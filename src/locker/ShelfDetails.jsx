import { memo } from 'react'
import inside from './inside.jpg'
import grain from '../diary/grain.svg'

// Register these details to inside.jpg, leaving the shared illustration untouched.
export default memo(function ShelfDetails() {
  return <svg className="shelves" viewBox="0 0 1122 1402" preserveAspectRatio="none"
    aria-hidden="true" pointerEvents="none">
    <defs>
      <filter id="spine-print"><feGaussianBlur stdDeviation=".45"/></filter>
      <linearGradient id="spine-ink">
        <stop stopColor="#901651"/>
        <stop offset=".6" stopColor="#9e1b59"/>
        <stop offset="1" stopColor="#a41d5b"/>
      </linearGradient>
      <pattern id="shelf-grain" width="180" height="180" patternUnits="userSpaceOnUse">
        <image href={grain} width="180" height="180"/>
      </pattern>
      <image id="shelf-source" href={inside} width="1122" height="1402"/>
      <clipPath id="book-cover">
        <path d="M95.5 898L107 889H150.5L151.5 956L163 1055L160 1199L145 1219Q142 1222 98 1220Z"/>
      </clipPath>
      <linearGradient id="book-overhang" x1="0" y1="894" x2="0" y2="930" gradientUnits="userSpaceOnUse">
        <stop stopColor="#140e1a" stopOpacity=".86"/>
        <stop offset=".14" stopColor="#200f21" stopOpacity=".62"/>
        <stop offset=".38" stopColor="#260f21" stopOpacity=".22"/>
        <stop offset="1" stopColor="#260f21" stopOpacity="0"/>
      </linearGradient>
      <clipPath id="behind-album">
        <path d="M90 960H166V1053L151 1054L158 1217L151 1224H90Z"/>
      </clipPath>
      <clipPath id="glass-base">
        <path d="M116 878H166V936H116Z"/>
      </clipPath>
      <clipPath id="shelf-edge">
        <path d="M92 935H164V960H92Z"/>
      </clipPath>
      <linearGradient id="shelf-return">
        <stop stopColor="#00564b"/><stop offset=".13" stopColor="#001815"/>
        <stop offset=".55" stopColor="#001311"/><stop offset="1" stopColor="#001b18"/>
      </linearGradient>
      <linearGradient id="paper-face" x2=".1" y2="1">
        <stop stopColor="#ffd784"/><stop offset="1" stopColor="#fbd079"/>
      </linearGradient>
      <filter id="book-shadow" x="-50%" y="-100%" width="200%" height="300%">
        <feGaussianBlur stdDeviation="2"/>
      </filter>
      <linearGradient id="base-fade">
        <stop stopColor="white" offset=".45"/><stop stopColor="white" stopOpacity="0" offset="1"/>
      </linearGradient>
      <linearGradient id="base-top" x2="0" y2="1">
        <stop stopColor="white" stopOpacity="0"/><stop stopColor="white" offset="1"/>
      </linearGradient>
      <mask id="base-blend" maskUnits="userSpaceOnUse" x="90" y="875" width="100" height="66">
        <rect x="91" y="876" width="74" height="14" fill="url(#base-top)"/>
        <rect x="91" y="889" width="61" height="48" fill="white"/>
        <rect x="151" y="889" width="15" height="48" fill="url(#base-fade)"/>
      </mask>
      <mask id="lip-blend" maskUnits="userSpaceOnUse" x="90" y="934" width="80" height="28">
        <rect x="91" y="934" width="61" height="28" fill="white"/>
        <rect x="151" y="934" width="14" height="28" fill="url(#base-fade)"/>
      </mask>
      <linearGradient id="return-light">
        <stop stopColor="#005245"/>
        <stop offset=".4" stopColor="#00332d"/>
        <stop offset="1" stopColor="#001712"/>
      </linearGradient>
    </defs>
    {/* Continue the original glass rim and shelf edge behind the lowered book. */}
    <g mask="url(#base-blend)">
      <path fill="url(#return-light)" d="M89 876H117V937H89Z"/>
      <g clipPath="url(#glass-base)">
        <use href="#shelf-source" transform="translate(330 0) scale(-1 1)"/>
      </g>
    </g>
    <g clipPath="url(#shelf-edge)" mask="url(#lip-blend)">
      <use href="#shelf-source" transform="translate(321 0) scale(-1 1)"/>
    </g>
    <path fill="#001711" d="M93 958H155V964H93Z"/>
    <g clipPath="url(#behind-album)">
      <path fill="url(#shelf-return)" d="M92 958H155L166 1053L155 1209L96 1218Z"/>
      <path fill="#00100e" opacity=".75" filter="url(#book-shadow)" d="M94 971L104 966H150L158 1208L145 1222H96Z"/>
      <ellipse cx="124" cy="1218" rx="31" ry="3.8" fill="#001410" opacity=".86" filter="url(#book-shadow)"/>
      <g transform="matrix(.96 0 -.012 .77 19.5 279)">
        {/* Foreshorten just the upper page edges, keeping the spine and base registered. */}
        <g clipPath="url(#book-cover)">
          <svg x="95" y="895" width="57" height="5" viewBox="95 889 57 11" preserveAspectRatio="none" overflow="hidden">
            <use href="#shelf-source"/>
          </svg>
          <svg x="95" y="899.5" width="70" height="322" viewBox="95 899.5 70 322" overflow="hidden">
            <use href="#shelf-source"/>
          </svg>
          <rect x="95" y="895" width="58" height="35" fill="url(#book-overhang)"/>
        </g>
        <path fill="url(#spine-ink)" d="M107 946H130V1038H107Z"/>
        <path fill="url(#shelf-grain)" opacity=".28" d="M107 946H130V1038H107Z"/>
        {/* Match the original 16-unit slab capitals. Leave + MAGIC in the source. */}
        <g transform="translate(126.5 943) rotate(90)" filter="url(#spine-print)" fill="#f6cfc1" fillRule="evenodd">
          <path d="M0 0H7Q15 0 15 8T7 16H0V14H1V2H0ZM4 2V14H7Q12 14 12 8T7 2Z"/>
          <path transform="translate(18)" d="M0 0H12V4H10V2H4V7H10V9H4V14H10V12H12V16H0V14H1V2H0Z"/>
          <path transform="translate(33)" d="M11 1V5H9Q9 2 6 2Q3 2 3 4C3 7 12 6 12 11Q12 17 5 16L0 15V11H2Q2 14 6 14Q9 14 9 12C9 9 0 10 0 5Q0 -2 11 1Z"/>
          <path transform="translate(48)" d="M0 0H7V2H5V14H7V16H0V14H2V2H0Z"/>
          <path transform="translate(58)" d="M14 1V5H12Q11 2 8 2Q3 2 3 8T8 14L11 13V10H9V8H15V10H14V15Q0 20 0 8Q0 -3 14 1Z"/>
          <path transform="translate(76)" d="M0 0H5L12 11V2H10V0H16V2H15V16H12L4 4V14H6V16H0V14H1V2H0Z"/>
        </g>
      </g>
    </g>
    {/* Match the nameplate's slanted baseline, keeping its star and second line. */}
    <g transform="matrix(.91 .115 -.2 1 352 1172)">
      <path fill="url(#paper-face)" d="M-2 -2H81V13H-2Z"/>
      <path fill="url(#shelf-grain)" opacity=".35" d="M-2 -2H81V13H-2Z"/>
      <g fill="none" stroke="#602b14" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" filter="url(#spine-print)">
        <path d="M2 1H6M4 1V10M2 10H6M9 10V1H12C17 1 17 6 12 6H9M12 6L16 10M19 1H23M21 1V10M19 10H23M26 6H30"/>
        <path d="M33 1L35 10L38 3L40 10L43 1M48 1C43 1 43 10 48 10C53 10 54 1 48 1ZM55 10V1H58C62 1 62 6 58 6H55M58 6L62 10M65 1V10H69"/>
        <path d="M72 1V10C81 10 81 1 72 1Z"/>
      </g>
    </g>
  </svg>
})
