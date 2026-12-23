import inside from './inside.jpg'

// Coordinates in the original photograph. Keep only IDs and transforms in storage.
const pieces = {
  Bear: '796,1283 806,1250 804,1226 814,1206 830,1198 854,1201 867,1210 896,1206 922,1211 945,1225 965,1218 984,1225 994,1240 990,1260 976,1276 981,1305 973,1327 958,1339 937,1338 904,1320 875,1312 821,1315 802,1305',
  'Save it poster': '682,67 778,46 779,34 804,30 805,38 903,16 907,322 684,357',
  Rainbow: '921,82 935,57 944,35 961,18 985,10 1009,11 1031,23 1044,42 1055,55 1053,75 1034,84 1008,87 992,78 994,64 1005,52 989,49 974,57 973,65 984,76 980,90 951,100 926,96',
  'Pink flower': '957,128 960,119 973,117 984,106 995,110 999,117 1010,115 1016,128 1011,136 1014,149 1006,157 996,155 990,166 979,167 971,155 961,154 957,144 964,135',
  'Small flower': '992,202 997,192 1009,192 1016,181 1027,181 1033,190 1044,189 1050,200 1044,209 1049,220 1041,231 1031,230 1024,242 1012,240 1006,230 996,229 992,218 998,209',
  Tree: '921,298 927,277 943,264 969,249 992,251 1014,270 1023,296 1018,317 1001,332 982,332 1003,353 998,366 963,362 919,354 915,343 939,331 944,320 924,312',
  'Fire print': '661,381 714,372 719,361 743,358 748,367 780,359 805,385 792,388 797,450 793,493 663,506 670,453',
  Key: '664,562 667,549 680,540 697,547 701,566 717,593 730,594 737,609 726,625 704,633 690,627 690,613 698,604 682,579 669,575',
  'Room 202': '653,659 750,646 761,661 761,693 748,709 662,717 653,707',
  Summer: '689,752 748,751 753,736 772,740 770,750 822,749 823,793 834,804 823,819 822,848 791,850 791,889 686,889 689,820 677,801 689,795',
  'Math sticker': '860,771 890,750 915,743 940,746 962,760 978,790 950,811 921,820 897,815 873,798',
  January: '791,849 849,846 849,835 872,833 873,845 925,843 929,1003 794,1005',
  Ticket: '655,931 663,920 760,922 770,933 769,983 757,995 663,990 655,981',
  'To do': '674,1102 679,1047 687,1038 891,1060 899,1069 893,1126 872,1133 874,1110 797,1102 795,1121 764,1118 766,1099 690,1092 688,1109',
  Karaoke: '690,1092 766,1099 756,1177 677,1168',
  '4T forever': '797,1102 875,1110 866,1188 785,1178',
  'Orange flower': '910,1155 918,1132 925,1128 922,1114 939,1099 941,1089 963,1081 982,1071 996,1075 995,1084 1008,1088 1013,1105 1009,1114 1019,1120 1018,1138 998,1152 982,1152 967,1168 949,1172 941,1164 920,1166',
  'Yellow note': '685,1189 763,1197 754,1274 674,1264',
}

export const innerAssets = {}
export const innerDefaults = Object.entries(pieces).map(([label, points]) => {
  const coords = points.split(' ').map(pair => pair.split(',').map(Number))
  const xs = coords.map(([x]) => x), ys = coords.map(([,y]) => y)
  const left = Math.min(...xs), top = Math.min(...ys)
  const w = Math.max(...xs) - left, h = Math.max(...ys) - top
  const assetId = 'inner-' + label.toLowerCase().replaceAll(' ', '-')
  const polygon = coords.map(([x,y]) => (x-left)/w*100+'% '+(y-top)/h*100+'%').join(',')
  innerAssets[assetId] = {
    type: 'sticker', label, points, width: w/476, ratio: w/h * (558/1320)/(476/1402),
    cutout: {
      display: 'block', aspectRatio: w/h * (558/1320)/(476/1402),
      backgroundImage: 'url(' + inside + ')',
      backgroundSize: 1122/w*100+'% '+1402/h*100+'%',
      backgroundPosition: left/(1122-w)*100+'% '+top/(1402-h)*100+'%',
      clipPath: 'polygon(' + polygon + ')',
    },
  }
  return { id: assetId, assetId, location: 'inner', x: (left-615+w/2)/476, y: (top+h/2)/1402, rotation: 0, scale: 1 }
})

// Older layouts used a positionless bear entry to mark an initialized inner door.
export function withInnerDoor(items) {
  // Older layouts can contain retired decorations, including replacements for original pieces.
  items = items.filter(item => item.location !== 'inner' || item.asset?.type !== 'dot')
  if (!items.some(item => item.id === 'inner-bear')) return [...items, ...innerDefaults]
  return items.map(item => item.id === 'inner-bear' && !item.assetId
    ? innerDefaults.find(piece => piece.id === 'inner-bear') : item)
}
