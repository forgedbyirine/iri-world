import { memo } from 'react'
import desk from './contact-vintage.png'


// The case and decals share a single illustration. Keep the finish in that
// illustration's coordinate system so the screen and button hit areas stay clear.
const decals = [
  'M423 772Q443 739 481 731L487 718Q496 707 508 728L522 729Q539 732 520 752L525 766Q527 784 501 771L491 780Q488 783 481 782L460 801Q453 808 444 796L435 786Q420 779 423 772Z',
  'M710 768C689 751 706 730 723 736C728 717 755 717 761 738C783 735 790 764 768 770C776 789 755 803 740 789C723 803 701 787 710 768Z',
  'M934 752Q934 695 966 728Q978 725 988 727Q1019 689 1024 745L1031 754Q1044 755 1037 768Q1045 784 1029 783Q1026 789 1018 789C1000 809 953 808 939 791Q921 796 926 782Q913 776 927 766Q928 757 934 752Z',
  'M1102 726C1078 705 1040 735 1071 767L1096 788Q1102 793 1109 787C1128 770 1155 750 1139 729Q1124 712 1102 726Z',
  'M1182 730Q1189 715 1195 734Q1199 750 1213 753Q1227 759 1212 765Q1198 769 1195 785Q1189 800 1182 785Q1178 766 1162 765Q1150 759 1163 753Q1178 750 1182 730Z',
]

const placements = [
  [476,761,-7,.81], [741,764,9,.78], [978,764,5,.83],
  [1100,757,-12,.74], [1186,758,10,.78],
]

function Wallpaper() {
  return <g clipPath="url(#phone-glass)">
    <rect x="417" y="179" width="378" height="529" fill="url(#evening)"/>
    <path fill="#ffe7c4" d="M667 220a19 19 0 1 0 10 32q-23 -4 -10 -32"/>
    <g fill="#fff2d1">
      {[[535,271],[645,308],[450,348],[765,428],[566,513],[653,391],[620,244],[733,332],[481,478]].map(([x,y],i)=>
        <path key={x} transform={`translate(${x} ${y}) scale(${i%2 ? .5 : .9})`} d="M0 -12Q1 -1 8 0Q1 1 0 12Q-1 1 -8 0Q-1 -1 0 -12"/>)}
    </g>
    <path fill="#ffdfce" opacity=".6" d="M400 385Q426 331 464 360Q477 339 504 362Q533 359 562 384ZM617 478Q659 451 683 457Q694 420 730 434Q771 386 810 412V478Z"/>
    <path fill="#d6959f" d="M410 585Q454 531 538 561T679 547T801 512V720H410Z"/>
    <path fill="#795e80" d="M404 559Q471 571 549 619T811 555V724H403Z"/>
    <path fill="#514966" d="M398 661Q527 605 631 648T804 621V730H398Z"/>
  </g>
}

export default memo(function PhoneFinish() {
  return <svg className="phone-finish" viewBox="0 0 1670 941" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <image id="phone-source" href={desk} width="1670" height="941"/>
      {/* Trace the original casing and hinge, leaving the desk outside the clip. */}
      <clipPath id="phone-outline">
        <path d="M374 168Q374 108 436 102L775 103Q801 103 814 117Q830 98 850 117Q859 104 878 103L1222 104C1252 104 1285 135 1285 166L1290 780Q1290 839 1231 850H877Q857 849 849 836Q833 856 816 836Q804 850 779 850H438Q383 848 374 788Z"/>
      </clipPath>
      <linearGradient id="case-enamel" x2=".25" y2="1">
        <stop stopColor="#d6aeba"/><stop offset=".52" stopColor="#C69BA8"/><stop offset="1" stopColor="#ba8d9b"/>
      </linearGradient>
      <linearGradient id="case-rim" x2="0" y2="1">
        <stop stopColor="#E5C6A0"/><stop offset="1" stopColor="#987366"/>
      </linearGradient>
      <linearGradient id="evening" x2="0" y2="1">
        <stop stopColor="#60577f"/><stop offset=".46" stopColor="#b887a4"/><stop offset=".76" stopColor="#ffc59c"/>
      </linearGradient>
      <filter id="phone-grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".36" numOctaves="3" seed="13"/>
        <feColorMatrix type="saturate" values="0"/>
        <feComponentTransfer>
          <feFuncA type="linear" slope="0" intercept="1"/>
        </feComponentTransfer>
      </filter>
      <filter id="phone-wash">
        <feTurbulence type="fractalNoise" baseFrequency=".016 .032" numOctaves="4" seed="8"/>
        <feColorMatrix type="saturate" values="0"/>
      </filter>
      <clipPath id="phone-glass">
        <rect x="417" y="179" width="378" height="529" rx="38"/>

      </clipPath>
      <clipPath id="phone-hardware">
        <rect x="417" y="179" width="378" height="529" rx="38"/>
        <rect x="881" y="182" width="372" height="526" rx="35"/>
        <circle cx="606" cy="130" r="11"/>
        <rect x="557" y="141" width="94" height="22" rx="11"/>
        {[1009,1037,1065,1093,1121].map(x=><circle key={x} cx={x} cy="150" r="10"/>)}
        <circle cx="607" cy="764" r="52"/>
        <path d="M813 102H850V853H813Z"/>
      </clipPath>
      {decals.map((d,i)=><clipPath key={d} id={`phone-paper-${i}`}><path d={d}/></clipPath>)}
    </defs>
    <g clipPath="url(#phone-outline)">
      <use href="#phone-source" style={{filter:"grayscale(1) sepia(.42)"}}/>
      <g fill="url(#case-enamel)" stroke="url(#case-rim)" strokeWidth="6" opacity="1">
        <path d="M378 169Q378 107 439 107H775Q813 107 813 144V796Q813 836 776 836H440Q378 836 378 776Z"/>
        <path d="M850 143Q850 107 883 107H1221Q1282 107 1282 169L1286 776Q1286 836 1225 836H884Q850 836 850 799Z"/>
      </g>
      <g fill="none" stroke="#ffeacc" strokeOpacity=".42" strokeWidth="2">
        <rect x="417" y="180" width="378" height="529" rx="38"/>
        <rect x="881" y="183" width="372" height="526" rx="35"/>
      </g>
      <use href="#phone-source" clipPath="url(#phone-hardware)" style={{filter:'grayscale(1) sepia(.58) contrast(.92)'}}/>
      <circle cx="607" cy="761" r="43" fill="#c99fab" stroke="#E5C6A0" strokeWidth="4"/>
      <path d="M569 759Q573 721 611 722" stroke="#f8ecc9" strokeOpacity=".52" strokeWidth="2" fill="none"/>
      <rect x="881" y="182" width="372" height="526" rx="35" fill="#67545a" stroke="#E5C6A0" strokeWidth="4"/>
      <rect x="899" y="201" width="340" height="272" rx="25" fill="#302b30" stroke="#987f78" strokeWidth="3"/>
      <g transform="translate(993 592)" strokeLinejoin="round">
        <path d="M-18 -73H18Q25 -73 25 -66V-26H66Q73 -26 73 -19V18Q73 25 66 25H25V66Q25 73 18 73H-18Q-25 73 -25 66V25H-66Q-73 25 -73 18V-19Q-73 -26 -66 -26H-25V-66Q-25 -73 -18 -73Z" fill="#f3e2cb" stroke="#392c36" strokeWidth="5"/>
        {[0,90,180,270].map(a=><path key={a} transform={`rotate(${a})`} d="M-11 -43L0 -56L11 -43Z" fill="#916775"/>)}
        <circle r="16" fill="#C69BA8" stroke="#ab7e86" strokeWidth="2"/>
      </g>
      <g className="phone-prints">
        {placements.map(([x,y,angle,size],i)=><g key={x} transform={`translate(${x} ${y}) rotate(${angle}) scale(${size}) translate(${-x} ${-y})`}>
          <use href="#phone-source" clipPath={`url(#phone-paper-${i})`}/>
          <path d={decals[i]} fill="#ffedce" fillOpacity=".16" stroke="#574037" strokeOpacity=".55" strokeWidth="1.5"/>
        </g>)}
      </g>
      <g fill="none" stroke="#744c60" strokeWidth="2.2" strokeLinecap="round" opacity=".82">
        <path d="M597 758Q587 740 606 753Q627 737 619 758L607 774Z"/>
        <path d="M1181 143l4 -11 3 10 9 2 -9 3 -3 10 -3 -10 -8 -1ZM1207 149l1 12m-6 -5 12 -2"/>
        <path d="M915 782q-21 -11 -13 -18q5 -4 11 4q8 -14 12 -6q3 6 -10 20"/>
      </g>
      <text x="435" y="155" fill="#734959" fontFamily="Kalam,cursive" fontSize="26" transform="rotate(-8 435 155)">iri</text>
      <path d="M474 146Q455 136 461 129Q465 125 471 132Q478 119 482 127Q486 132 474 146Z" fill="none" stroke="#734959" strokeWidth="1.8"/>
      <path stroke="#ffeedf" strokeWidth="1.5" opacity=".62" d="M399 263l7 -12m-4 12 3 -4m359 558 15 -4m-9 -2 6 -2M863 367l5 15m394 308 7 -16M526 121l12 1m637 687 9 -4"/>

      <g fill="none" strokeWidth="1.7">
        <path stroke="#fff1cc" opacity=".58" d="M382 641L382 170Q383 113 439 112L770 111M855 587L855 147Q855 111 889 112L1219 112Q1252 111 1269 139"/>
        <path stroke="#76505d" opacity=".8" d="M813 143V799Q813 838 774 838H439Q380 838 378 781M850 143V800Q850 838 885 838H1225Q1284 837 1286 777"/>
      </g>
      <rect x="374" y="102" width="916" height="748" filter="url(#phone-wash)" opacity=".24" style={{mixBlendMode:'overlay'}}/>
      <rect x="374" y="102" width="916" height="748" filter="url(#phone-grain)" opacity=".32" style={{mixBlendMode:'overlay'}}/>
      <Wallpaper />
      <rect x="417" y="179" width="378" height="529" rx="38" fill="none" stroke="#654d55" strokeWidth="8"/>
      <rect x="417" y="179" width="378" height="529" rx="38" fill="none" stroke="#322b38" strokeWidth="4"/>
    </g>
  </svg>
})
