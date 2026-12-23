import { createContext } from 'react'
import catLaptopSticker from './stickers/cat-laptop.png'
import sleepingCatSticker from './stickers/cat-box.png'
import frogCatSticker from './stickers/cat-frog.png'
import shoppingBagCatSticker from './stickers/cat-shopping-bag.png'
import plantsCatSticker from './stickers/cat-plants-final.png'
import relaxingGirlSticker from './stickers/girl-cat-clean.png'
import breakGirlSticker from './stickers/girl-break-clean.png'
import lockedInGirlSticker from './stickers/girl-locked-in-clean.png'

export const stickers = {
  plants: plantsCatSticker, break: breakGirlSticker, laptop: catLaptopSticker,
  frog: frogCatSticker, bag: shoppingBagCatSticker, girl: relaxingGirlSticker,
  sleepy: sleepingCatSticker, headphones: lockedInGirlSticker,
}

export const PaperContext = createContext(null)
