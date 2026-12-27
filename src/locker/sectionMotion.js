import { useLayoutEffect, useRef } from 'react'
import { useIsPresent } from 'framer-motion'

export function sectionMotion(reduced) {
  return {
    initial: reduced ? false : { opacity: 0, scale: .9, y: 28, rotate: -1.5 },
    animate: { opacity: 1, scale: 1, y: 0, rotate: 0 },
    exit: { opacity: 0, scale: .98, y: -10 },
    transition: { duration: reduced ? 0 : .58, ease: [.2, .75, .25, 1] },
  }
}

// Start the existing entrance at commit, without waiting for a JS animation
// frame after the room's first layout. Framer still owns presence and exit.
export function useSectionMotion(reduced) {
  const ref = useRef(null)
  const present = useIsPresent()
  useLayoutEffect(() => {
    if (reduced || !present || !ref.current.animate) return
    const { initial, transition } = sectionMotion(false)
    const animation = ref.current.animate([
      { opacity: 0, transform: `translateY(${initial.y}px) scale(${initial.scale}) rotate(${initial.rotate}deg)` },
      { opacity: 1, transform: 'none' },
    ], { duration: transition.duration * 1000, easing: 'cubic-bezier(' + transition.ease.join(',') + ')' })
    return () => animation.cancel()
  }, [present, reduced])
  return { ...sectionMotion(reduced), ref, initial: false, inert: !present }
}
