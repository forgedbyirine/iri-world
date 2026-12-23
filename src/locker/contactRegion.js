// Coordinates in the original desk illustration.
export function region(x, y, w, h) {
  return {
    left: x / 16.71 + '%', top: y / 9.41 + '%',
    width: w / 16.71 + '%', height: h / 9.41 + '%',
    backgroundSize: 167100 / w + '% ' + 94100 / h + '%',
    backgroundPosition: x * 100 / (1671 - w) + '% ' + y * 100 / (941 - h) + '%',
  }
}


// Match the inner edge of PhoneFinish's 8-unit bezel in its 1670 x 941 viewBox.
export const phoneGlass = {
  left: 421 / 1670 * 100 + '%',
  top: 183 / 941 * 100 + '%',
  width: 370 / 1670 * 100 + '%',
  height: 521 / 941 * 100 + '%',
  borderRadius: (34 / 370 * 100) + '% / ' + (34 / 521 * 100) + '%',
}
