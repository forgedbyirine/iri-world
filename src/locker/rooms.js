// Object coordinates are measured on the 1122 x 1402 reference photograph.
const capsuleNavigationEnabled = false
export const rooms = [
  { slug: 'creative-works', title: 'Creative Works', object: 'Esports poster',
    text: 'Posters, designs and experiments from my creative desk.',
    rect: [204, 163, 317, 419], shape: '0 0,100% 0,100% 100%,12% 100%,10% 75%,0 73%' },
  { slug: 'photo-diary', title: 'Photo Gallery', object: 'Pink camera',
    text: 'A shoebox of snapshots and the stories behind them.',
    rect: [125, 470, 117, 134], shape: '3% 6%,13% 0,90% 1%,99% 10%,99% 91%,90% 100%,5% 99%,1% 89%' },
  { slug: 'journal', title: 'Personal Diary', object: 'Blue diary',
    text: 'Little observations, big feelings and all the days in between.',
    rect: [203, 659, 216, 281], shape: '2% 10%,83% 0,93% 10%,100% 58%,96% 91%,15% 100%,10% 97%,5% 35%' },
  { slug: 'time-capsule', title: 'Time Capsule', object: 'Glass bottle',
    text: 'A place for letters to a future version of yourself.',
    rect: [106, 650, 106, 287], shape: '33% 0,73% 0,69% 18%,97% 21%,95% 98%,44% 100%,43% 84%,17% 83%,12% 39%,30% 31%,0 30%,0 22%,30% 18%' },
  { slug: 'music', title: 'Music Room', object: 'CD case',
    text: 'Favourite songs, well-loved albums and homemade mixes.',
    rect: [152, 1049, 162, 168], shape: '0 4%,94% 0,100% 94%,6% 100%' },
  { slug: 'contact', title: 'Contact', object: 'Pastel blue phone', rect: [407, 880, 87, 120] },
].filter(room => capsuleNavigationEnabled || room.slug !== 'time-capsule')
