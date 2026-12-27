// Three lengths of cord meet at the same Y joint. Resample the drawing into
// short links so a tug can travel through the slack without scaling the plugs.
export const curves = [
  'M205 411 C333 664 499 184 811 438 S604 1052 286 797 C128 670 396 539 660 686',
  'M227 746 C379 982 898 861 812 639 C746 485 606 673 817 778 C1031 883 1032 399 728 478 C451 549 515 763 660 686',
  'M466 1324 C566 1185 824 1230 784 1058 S416 886 490 451 C562 28 1097 240 823 555 Q753 638 660 686',
]

// Sample the three original SVG paths once. The simulation mutates only copies.
let samples
export function prepareCord() {
  samples ??= curves.map(d=>{
    const path=document.createElementNS('http://www.w3.org/2000/svg','path')
    path.setAttribute('d',d)
    const length=path.getTotalLength()
    const count=Math.ceil(length/24)
    const points=Array.from({length:count},(_,i)=>path.getPointAtLength(length*i/count))
    return {length,points}
  })
  return samples
}
