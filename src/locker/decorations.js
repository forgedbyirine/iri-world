import starfish from './ref-sticker-starfish.png'
import bunny from './ref-sticker-bunny.png'
import girlWithPlant from './ref-sticker-girl-plant.png'
import strawberry from './ref-sticker-strawberry.png'
import catStar from './ref-sticker-cat-star.png'
import catTelevision from './ref-sticker-cat-tv.png'
import selfie from './iri-photo-selfie.jpg'
import garden from './iri-photo-garden.jpg'
import { innerAssets } from './innerDecorations.js'
import title from './title-art.png'

// Coordinates match the original 809 x 1942 front-door artwork.
const frontArt = [
  ['title', .5045, .136 + .923 * 558/1320 * 183/746/2,
    { type: 'title', src: title, label: 'IRI-WORLD', width: .923, ratio: 746/183 }],
  ['open-me', 225/809, 1077/1942,
    { type: 'note', design: 'open', label: 'Open me!', text: 'Open me!', font: 'Gaegu', size: 10,
      color: '#140e0d', width: 230/809, ratio: 230/156 * (558/1320)/(809/1942) }],
  ['welcome', .705, .58,
    { type: 'note', design: 'welcome', label: 'Welcome note', font: 'Gaegu', size: 6, color: '#090908',
      text: 'Look who found\nmy little corner\nof the internet.\n\nMake yourself nosy.', width: .55, ratio: .55 * (558/1320)/.22 }],
]

const doodles = [
  [620,132,76,72,'M658 151c-13-24-43-9-33 13l31 35 33-34c13-23-15-39-31-14Z'],
  [282,901,66,62,'M316 919c-10-19-34-7-26 10l24 28 27-27c10-18-12-32-25-11Z'],
  [719,1228,52,51,'M746 1243c-8-15-27-6-21 8l19 22 21-21c8-14-10-25-19-9Z'],
  [330,1376,49,47,'M355 1390c-8-14-25-5-19 8l17 20 20-19c7-13-9-24-18-9Z'],
  [722,1527,44,42,'M744 1540c-7-12-22-4-16 7l15 17 17-16c6-11-8-21-16-8Z'],
  [34,55,64,49,'m77 91-11-20m28 11-2-22m-37 39-16-10'],
  [749,632,43,40,'m755 660 7-19m12 25 12-15m-27 4 1-18'],
  [285,1256,40,36,'m290 1280 8-13m8 19 13-8m-23-4 1-14'],
]
doodles.forEach(([x,y,w,h,path], i) => {
  frontArt.push(['doodle-' + i, (x+w/2)/809, (y+h/2)/1942, {
    type: 'doodle', label: (i < 5 ? 'Heart ' : 'Spark ') + (i+1), path, viewBox: [x,y,w,h].join(' '),
    width: w/809, ratio: w/h * (558/1320)/(809/1942),
    color: i < 3 ? '#f7e9ba' : i < 5 ? '#f0a3b2' : '#edc35c', stroke: i === 3 || i === 4 ? 4 : 5,
  }])
})

export const frontDefaults = frontArt.map(([id,x,y]) => ({
  id, assetId: id, location: 'door', x, y, rotation: id === 'welcome' ? 2 : 0, scale: 1,
}))

export const decorationCatalog = {
  ...Object.fromEntries(frontArt.map(([id,,,asset]) => [id, asset])),
  ...innerAssets,
  starfish: { type: 'sticker', src: starfish, width: 0.16, ratio: 312 / 336, label: 'Blue glitter starfish' },
  bunny: { type: 'sticker', src: bunny, width: 0.17, ratio: 327 / 396, label: 'Blue bunny' },
  girl: { type: 'sticker', src: girlWithPlant, width: 0.28, ratio: 591 / 645, label: 'Girl holding a plant' },
  strawberry: { type: 'sticker', src: strawberry, width: 0.245, ratio: 444 / 537, label: 'Red strawberry' },
  catStar: { type: 'sticker', src: catStar, width: 0.255, ratio: 555 / 570, label: 'Black cat in a yellow star' },
  catTelevision: { type: 'sticker', src: catTelevision, width: 0.29, ratio: 606 / 687, label: 'Black cat in a green television' },
  selfie: { type: 'photo', src: selfie, width: 0.348, ratio: 0.94, label: 'Mirror selfie Polaroid', alt: 'Iri taking a mirror selfie' },
  garden: { type: 'photo', src: garden, width: 0.334, ratio: 0.94, label: 'Garden Polaroid', alt: 'Iri standing in a leafy garden' },
}

export function decorationAsset(item) {
  return item.asset ?? decorationCatalog[item.assetId]
}

export function boxWidth(item) {
  const asset = decorationAsset(item)
  return (asset.type === 'photo' ? .28 : item.asset ? .2 * Math.min(1, asset.ratio) : .2) * item.scale
}

export const defaultDecorations = [
  { id: 'starfish', assetId: 'starfish', location: 'door', x: 0.145, y: 0.095, rotation: -7, scale: 1 },
  { id: 'bunny', assetId: 'bunny', location: 'door', x: 0.91, y: 0.34, rotation: 5, scale: 1 },
  { id: 'girl', assetId: 'girl', location: 'door', x: 0.25, y: 0.71, rotation: -3, scale: 1 },
  { id: 'strawberry', assetId: 'strawberry', location: 'door', x: 0.835, y: 0.82, rotation: 7, scale: 1 },
  { id: 'catStar', assetId: 'catStar', location: 'door', x: 0.205, y: 0.82, rotation: -7, scale: 1 },
  { id: 'catTelevision', assetId: 'catTelevision', location: 'door', x: 0.55, y: 0.79, rotation: 4, scale: 1 },
  { id: 'selfie', assetId: 'selfie', location: 'door', x: 0.296, y: 0.326, rotation: -10, scale: 1 },
  { id: 'garden', assetId: 'garden', location: 'door', x: 0.652, y: 0.345, rotation: 8, scale: 1 },
]

export const boxPositions = [
  { x: 0.2, y: 0.47, rotation: -15 },
  { x: 0.76, y: 0.52, rotation: 12 },
  { x: 0.34, y: 0.34, rotation: 7 },
  { x: 0.63, y: 0.36, rotation: -9 },
  { x: 0.46, y: 0.58, rotation: 4 },
  { x: 0.83, y: 0.42, rotation: -4 },
  { x: 0.16, y: 0.38, rotation: 11 },
  { x: 0.57, y: 0.48, rotation: -12 },
]

export function inBox(item, items) {
  const occupied = items.filter(other => other.location === 'box' && other.id !== item.id)
  const spot = boxPositions.find(pos => !occupied.some(other =>
    Math.abs(other.x - pos.x) < .13 && Math.abs(other.y - pos.y) < .13
  )) || boxPositions[occupied.length % boxPositions.length]
  return { ...item, location: 'box', x: spot.x, y: spot.y }
}
