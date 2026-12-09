import { Children, useEffect, useRef, useState } from 'react'

// Plays an entrance the first time its children scroll into view. Blocks unroll from the
// top while they rise; headings (h1/h2) rise word by word out of their line instead.
// The motion itself lives in index.css under "Scroll reveals".

// Wraps every word in a masked span, numbered with --w so CSS can stagger them. A "word" is
// everything between ordinary spaces, so an inline element and the punctuation touching it
// ("web,") stay together and never wrap apart. Non-breaking spaces stay inside their word.
// The spaces stay plain text, so lines wrap where they did before.
function splitWords(children) {
  const parts = []
  for (const child of Children.toArray(children)) {
    const pieces =
      typeof child === 'string' || typeof child === 'number' ? String(child).split(/([ \t\n]+)/) : [child]
    for (const piece of pieces) {
      if (piece === '') continue
      const isSpace = typeof piece === 'string' && /^[ \t\n]+$/.test(piece)
      const last = parts[parts.length - 1]
      if (isSpace) parts.push(piece)
      else if (Array.isArray(last)) last.push(piece)
      else parts.push([piece])
    }
  }
  let w = 0
  return parts.map((part, i) =>
    Array.isArray(part) ? (
      <span className="rw" key={i}>
        <span className="rw__in" style={{ '--w': w++ }}>
          {part}
        </span>
      </span>
    ) : (
      part
    )
  )
}

export default function Reveal({ as: Tag = 'div', className = '', delay = 0, style, children, ...rest }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)
  const words = Tag === 'h1' || Tag === 'h2'

  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) {
      setVisible(true)
      return
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          io.disconnect()
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <Tag
      ref={ref}
      className={`reveal ${words ? 'reveal--words' : ''} ${visible ? 'is-visible' : ''} ${className}`}
      style={{ '--reveal-delay': `${delay}ms`, ...style }}
      {...rest}
    >
      {words ? splitWords(children) : children}
    </Tag>
  )
}
