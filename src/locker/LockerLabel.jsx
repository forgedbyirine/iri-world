import { useEffect, useState } from 'react'

// Whole phrases rendered at 80px in Segoe Print Bold. Keep the native face
// where installed, without shipping the Windows font or relying on UA detection.
const images = import.meta.glob('./labels/*.png', { eager: true, import: 'default' })
let localPrint

export default function LockerLabel({ children }) {
  const [native, setNative] = useState(false)
  useEffect(() => {
    if (!document.fonts) return
    localPrint ??= document.fonts.load('700 16px "Locker Print"')
      .then(faces => faces.length > 0, () => false)
    localPrint.then(setNative)
  }, [])

  const name = children === 'close' ? 'close-note' : children.toLowerCase().replaceAll(' ', '-').replace('!', '')
  const src = images['./labels/' + name + '.png']
  if (native || !src) return children
  return <img className="locker-lettering" src={src} alt={children} draggable={false} />
}
