export function sectionMotion(reduced) {
  return {
    initial: reduced ? false : { opacity: 0, scale: .9, y: 28, rotate: -1.5 },
    animate: { opacity: 1, scale: 1, y: 0, rotate: 0 },
    exit: { opacity: 0, scale: .98, y: -10 },
    transition: { duration: reduced ? 0 : .58, ease: [.2, .75, .25, 1] },
  }
}
