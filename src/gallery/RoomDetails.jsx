import { playSwitch } from '../locker/sound.js'
import { memo } from 'react'
import bear from './teddy.png'
import Stationery from './Stationery'
import './room.css'

// Each quadratic is one stretch of cable between two hooks, in board coordinates.
const runs = [
  [-17,531,-44,419,-13,305,3],
  [-13,305,-36,133,-10,-17,4],
  [-10,-17,129,36,258,-13,4],
  [258,-13,397,53,548,-18,4],
  [548,-18,690,32,830,-12,4],
  [830,-12,987,46,1111,-18,4],
  [1111,-18,1140,145,1112,294,4],
  [1112,294,1143,448,1115,600,4],
  // Hang from the lower lip between the bears, dipping below the heart and tape.
  [54,692,176,716,303,691,4],
  [303,691,464,741,631,692,5],
  [631,692,756,724,887,691,4],
  [887,691,983,712,1074,692,3],
]
const wire=runs.map(([x,y,c,d,a,b],i)=>{
  const connected=i && runs[i-1][4]===x && runs[i-1][5]===y
  return (connected?'':'M'+x+' '+y)+'Q'+[c,d,a,b].join(' ')
}).join('')
// Tinted glass, illuminated core and reflected light.
const tints = [
  ['#e4be69','#fff2bd','#ffb650'],
  ['#dd9297','#ffd3dc','#ff869c'],
  ['#90c7ac','#cbffe1','#75e8bd'],
  ['#b49ac8','#ebdcff','#c3a0ff'],
  ['#8cbad2','#d1efff','#86caff'],
]
const bulbs=runs.flatMap(([x,y,c,d,a,b,count],k)=>Array.from({length:count},(_,i)=>{
  const t=(i+.5+.09*Math.sin(4*i+k))/count
  const at=(p,q,r)=>p*(1-t)**2+2*q*t*(1-t)+r*t*t
  return {x:at(x,c,a),y:at(y,d,b),tilt:Math.sin(7*k+5*i)*24+(a<0?-12:x>1100?15:0)}
}))

export const RoomDetails=memo(function RoomDetails() {
  return <>
    <div className="g-keepsakes" aria-hidden="true">
      <div className="g-trinket bracelets"/>
      <div className="g-trinket keys"/>
      <div className="g-trinket enamel"/>
      <div className="g-trinket plush"/>
      <div className="g-washi gingham"/>
      <div className="g-washi dots"/>
      <div className="g-washi stripes"/>
      <div className="g-scrap after-class"/>
      <div className="g-scrap practice"/>
      <div className="g-scrap varsity"/>
      <div className="g-ribbon mint"><i/><b/><em/></div>
      <div className="g-ribbon violet"><i/><b/><em/></div>
      <div className="g-frame-sticker lucky"><Stationery src="stars"/></div>
      <div className="g-frame-sticker love"><Stationery src="heart"/></div>
      <div className="g-frame-sticker lilac"><Stationery src="heart"/></div>
      <div className="g-frame-sticker teal"><Stationery src="stars"/></div>
      <div className="g-postcards"><i/><b/><em/></div>
      <div className="g-ribbon"><i/><b/><em/></div>
      <div className="g-charm"><i/></div>
      <div className="g-butterfly"/>
      <div className="g-bear"><img src={bear} alt="" decoding="async"/><i/></div>
    </div>
    <svg className="g-lights" aria-hidden="true" viewBox="0 0 1100 660">
      <defs>
        {tints.map(([glass,core,spill],k)=><g key={glass}>
          <radialGradient id={'g-lamp-'+k}>
            <stop stopColor={core} stopOpacity=".9"/>
            <stop offset=".11" stopColor={spill} stopOpacity=".62"/>
            <stop offset=".31" stopColor={spill} stopOpacity=".24"/>
            <stop offset=".65" stopColor={spill} stopOpacity=".075"/>
            <stop offset="1" stopColor={spill} stopOpacity="0"/>
          </radialGradient>
          <radialGradient id={'g-glass-'+k} cx=".35" cy=".33" r=".79">
            <stop stopColor={core}/><stop offset=".45" stopColor={glass}/><stop offset="1" stopColor="#604c42"/>
          </radialGradient>
        </g>)}
      </defs>
      <g fill="none" strokeLinecap="round">
        <path d={wire} stroke="#190f0966" strokeWidth="3" transform="translate(1 2)"/>
        <path d={wire} stroke="#35372a" strokeWidth="2.2"/>
        <path d={wire} stroke="#a19b76" strokeWidth=".6"/>
      </g>
      {bulbs.map(({x,y,tilt},i)=><g key={i} transform={`translate(${x} ${y}) rotate(${tilt})`}>
        <path d="M0 0v5M-2 5h4v4h-4z" stroke="#42372a" fill="#615438" strokeWidth="1.7"/>
        <ellipse cx="1.6" cy="17" rx="5" ry="7" fill="#24140d55"/>
        <ellipse cy="14" rx="4.6" ry="6.7" fill={`url(#g-glass-${i%tints.length})`} stroke="#62462a" strokeWidth=".7"/>
        <g className="g-lit">
          <g className="g-twinkle" style={{
            '--period':(3.4+(i*17%41)*.06)+'s',
            '--phase':-(i*7.13+1.2)+'s',
            '--halo':`url(#g-lamp-${i%tints.length})`,
            '--core':tints[i%tints.length][1],
          }}>
            <circle cy="14" r={y>660?54:i%3===1?82:71} fill="var(--halo)"/>
            <ellipse cy="14" rx="4.7" ry="6.8" fill="var(--core)"/>
          </g>
        </g>
      </g>)}
    </svg>
  </>
})

export function WallSwitch({night,toggle}) {
  return <button type="button" className="g-switch" role="switch" aria-label="Room light"
    aria-checked={!night}
    onClick={()=>{playSwitch(night);toggle(!night)}}><i/></button>
}
