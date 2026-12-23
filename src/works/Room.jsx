export function Room(){
  return <svg className="cw-scene" viewBox="0 0 1200 672" preserveAspectRatio="none" aria-hidden="true">
    <path fill="#314746" d="M0 0H1200V557H0Z"/>
    <path fill="#486962" d="M0 171L91 69H1113L1200 165V557H0Z"/>
    <path fill="#537c70" d="M93 110H1108L1180 508H14Z"/>
    <path fill="#5D8C7E" d="M101 212H1100L1147 557H56Z"/>
    <path fill="#cfb8a9" d="M0 0H1200V60H0Z"/>
    <path fill="#b5988c" d="M0 40H1200V60H0Z"/>
    <path fill="#795950" opacity=".43" d="M0 0H40L112 60H0ZM1170 0H1200V60H1097Z"/>
    <path stroke="#ab8e80" opacity=".55" d="M64 0l72 60M229 0l62 60M292 0l44 60M418 0l32 60M785 0l-34 60M884 0l-47 60M946 0l-63 60M1142 0l-72 60"/>
    <path stroke="#f4dfce" d="M604 0v60M418 0l11 18M786 0l-11 18"/>
    <path className="cw-lamps" fill="#fffefd" d="M135 25H377L387 41H149ZM484 25H721L716 41H488ZM830 25H1065L1050 41H819Z"/>
    <path fill="#312e34" d="M0 557H1200V574H0Z"/>
    <path fill="#ca694f" d="M0 574H1200V672H0Z"/>
    <path fill="#df8767" d="M0 600L93 574H1101L1200 600V638H0Z"/>
    <path fill="#ed9e79" d="M0 600L93 574H1101L1200 600V612H0Z"/>
    <path fill="#f6bb94" d="M0 600L93 574H200L76 612H0ZM411 574H459L415 612H363ZM715 574H758L796 612H742ZM1007 574H1101L1200 602V612H1111Z"/>
  </svg>
}

export function Furniture(){
  return <svg className="cw-scene cw-furniture" viewBox="0 0 1200 672" preserveAspectRatio="none" aria-hidden="true">
    <g fill="#803c31" opacity=".24">
      {[[78,54],[274,60],[610,79],[888,54],[1114,53]].map(([x,r])=><ellipse key={x} cx={x} cy="582" rx={r} ry="5"/>)}
    </g>
    <g className="cw-sculptures">
      <path fill="#100d14" d="M31 470H124V579L108 585H31ZM1062 470H1156V585H1080L1062 579Z"/>
      <path fill="#29252c" d="M107 470H124V579L107 585ZM1062 470H1081V585L1062 579Z"/>
      <path fill="#443d44" opacity=".35" d="M31 470H124V479H31ZM1062 470H1156V478H1062Z"/>
      <path fill="#30292e" d="M58 470V453H79V356H81V453H103V470Z"/>
      <circle cx="84" cy="357" r="35" fill="#45393c"/>
      <path fill="#292429" d="M73 324C60 339 70 360 83 363C73 340 102 340 106 358C112 387 59 397 51 368Q43 337 73 324"/>
      <circle cx="79" cy="420" r="26" fill="#43363b"/>
      <path fill="#282328" d="M63 400Q100 406 103 431Z"/>
      <path fill="#806963" d="M1074 443Q1061 407 1076 400Q1091 386 1115 383Q1124 355 1146 358Q1171 373 1157 398Q1154 427 1113 439Q1080 451 1074 443"/>
      <path fill="#604c49" d="M1070 421Q1064 392 1096 400L1112 414Q1156 401 1156 385Q1161 419 1120 434L1094 441L1100 425ZM1117 381Q1134 364 1144 397L1133 377ZM1130 369L1144 369L1149 358L1147 372Z"/>
      <path stroke="#211719" strokeWidth="2" fill="none" d="M1072 419Q1091 416 1084 443M1086 426Q1087 414 1108 429Q1142 425 1149 403"/>
      <path fill="#0e0b10" d="M1106 429H1112V458H1106ZM1089 466H1128V470H1089Z"/>
    </g>
    <path fill="#211217" d="M237 520H317V530H237ZM226 544H320V550H226ZM229 550H234V583H231ZM241 526H245L243 580H240ZM308 526H312L316 580H313ZM301 549H305L307 583H303Z"/>
    <path fill="#f23122" d="M226 544L239 537H313L320 544Z"/>
    <path fill="#11090d" d="M529 495H684V501H529ZM540 501H669V546H540Z"/>
    <path fill="#52130f" d="M542 501H660V545H542Z"/>
    <path fill="none" stroke="#bc4034" strokeWidth="2" d="M553 506H657V539H553ZM604 506V539"/>
    {[546,663].map(x=><path key={x} transform={'translate('+x+' 546)'} fill="#13090f" d="M-9 8Q-9 -2 0 0Q10 0 9 9L2 26C17 44 -16 43 -2 26Z"/>)}
    <path fill="#fff9ed" stroke="#e3bb97" strokeWidth="3" d="M583 490V468C598 465 594 430 632 467V488L606 495Z"/>
    <path fill="none" stroke="#253434" strokeWidth="2" d="M606 490Q595 480 605 470Q615 479 606 490Z"/>
    <path fill="#ce2628" d="M606 471Q592 455 603 460L608 464Q619 461 606 471M610 478Q615 464 619 472Q620 478 610 478"/>
    <path fill="#df6459" fillRule="evenodd" d="M836 581L845 545C856 521 823 495 848 495C876 495 873 509 899 483C923 460 970 497 940 502Q923 506 931 530Q934 544 921 551L930 581H925L916 558L920 585H916L907 552L852 549L839 581ZM854 536Q875 535 886 537C899 513 879 497 843 499Q854 523 854 536Z"/>
    <path fill="none" stroke="#f6a08a" strokeWidth="3" d="M917 522Q920 500 941 497"/>
  </svg>
}
