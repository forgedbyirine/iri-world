import './finish.css'

// Keep the room drawing intact. The filter follows each existing silhouette.
export default function SurfaceFinish(){
  return <div className="cw-finish" aria-hidden="true">
    <svg width="100%" height="100%">
      <defs>
        <filter id="cw-paint" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".012 .019" numOctaves="4"
            seed="17" stitchTiles="stitch" result="wash"/>
          <feTurbulence type="fractalNoise" baseFrequency=".22 .025" numOctaves="2"
            seed="9" stitchTiles="stitch" result="bristles"/>
          <feDisplacementMap in="bristles" in2="wash" scale="13" xChannelSelector="R" yChannelSelector="G"/>
          <feComposite in2="wash" operator="arithmetic" k2=".38" k3=".62" result="paint"/>
          <feTurbulence type="fractalNoise" baseFrequency=".46" numOctaves="3"
            seed="23" stitchTiles="stitch"/>
          <feComposite in2="paint" operator="arithmetic" k2=".28" k3=".72"/>
          <feColorMatrix values="2 0 0 0 -.5  2 0 0 0 -.5  2 0 0 0 -.5  0 0 0 0 1"/>
        </filter>
        <pattern id="cw-plaster" patternUnits="userSpaceOnUse" width="547" height="457">
          <rect width="547" height="457" filter="url(#cw-paint)"/>
        </pattern>
        <filter id="cw-wall-grain" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".032" numOctaves="4" seed="17" result="wash"/>
          <feTurbulence type="fractalNoise" baseFrequency=".69" numOctaves="2" seed="23"/>
          <feComposite in2="wash" operator="arithmetic" k2=".8" k3=".2"/>
          <feColorMatrix values="2 0 0 0 -.5  2 0 0 0 -.5  2 0 0 0 -.5  0 0 0 0 1"/>
        </filter>
        <filter id="cw-relief" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="2" result="edge"/>
          <feOffset in="edge" dx="1" dy="2" result="lower"/>
          <feOffset in="edge" dx="-1" dy="-2" result="upper"/>
          <feComposite in="upper" in2="lower" operator="out" result="lit"/>
          <feComposite in="lower" in2="upper" operator="out" result="shade"/>
          <feFlood floodColor="#fff1cc" floodOpacity=".23"/>
          <feComposite in2="lit" operator="in" result="rim"/>
          <feFlood floodColor="#2b1016" floodOpacity=".38"/>
          <feComposite in2="shade" operator="in" result="base"/>
          <feMerge>
            <feMergeNode in="base"/>
            <feMergeNode in="rim"/>
          </feMerge>
          <feComposite in2="SourceGraphic" operator="atop" result="shaded"/>
          <feTurbulence type="fractalNoise" baseFrequency=".12 .55" numOctaves="2"/>
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 .92  0 0 0 0 .78  .12 0 0 0 -.055"/>
          <feComposite in2="shaded" operator="atop"/>
        </filter>
      </defs>
      <rect width="100%" height="100%" className="cw-ceiling-finish" fill="url(#cw-plaster)"/>
      <rect width="100%" height="100%" className="cw-wall-finish" filter="url(#cw-wall-grain)"/>
    </svg>
  </div>
}
