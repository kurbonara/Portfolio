import { useId } from 'react'
import { ICONS } from './IconField.jsx'

// Phones and small windows: a still, faint tiling of the same tool logos the desktop intro
// animates, shown instead of it (index.css swaps the two). Strongest behind the photo and
// name at the top, fading out before the text below. The fade is an SVG mask, not a CSS
// one: CSS masks behind the intro made Safari dim or blur the text above them.
const CELL = 26 // px between logos
const SIZE = 10 // px per logo
const COLS = 6
const ROWS = 4

export default function IconPattern() {
  const id = useId().replace(/:/g, '')
  const logos = []
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      // Every other row shifts half a cell, like the desktop grid's columns.
      const x = c * CELL + (r % 2 ? CELL / 2 : 0) + (CELL - SIZE) / 2
      const y = r * CELL + (CELL - SIZE) / 2
      const icon = ICONS[(r * COLS + c) % ICONS.length]
      logos.push(<path key={`${r}-${c}`} d={icon.path} transform={`translate(${x} ${y}) scale(${SIZE / 24})`} />)
    }
  }
  return (
    <svg className="icon-pattern" aria-hidden="true" width="100%" height="100%">
      <defs>
        <pattern id={`${id}-tile`} width={COLS * CELL} height={ROWS * CELL} patternUnits="userSpaceOnUse">
          {logos}
        </pattern>
        <radialGradient id={`${id}-fade`} cx="50%" cy="22%" r="70%" fx="50%" fy="22%">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.8" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id={`${id}-mask`}>
          <rect width="100%" height="100%" fill={`url(#${id}-fade)`} />
        </mask>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id}-tile)`} mask={`url(#${id}-mask)`} />
    </svg>
  )
}
