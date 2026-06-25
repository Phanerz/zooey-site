'use client'

import { useRef, useEffect } from 'react'

// ── Mouse tracker ─────────────────────────────────────────────────────────────
const mouse = { x: -9999, y: -9999 }
if (typeof window !== 'undefined') {
  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX
    mouse.y = e.clientY
  }, { passive: true })
}

// ── Letter registry + single shared RAF loop ──────────────────────────────────
type Entry = { el: HTMLSpanElement; ox: number; oy: number; or: number }
const registry: Entry[] = []
let rafId = 0

const REPEL_START = 100
const MAX_FORCE   = 55
const MAX_ROT     = 12
const SPRING_PUSH = 0.15
const SPRING_BACK = 0.060
const SPRING_ROT  = 0.09

function startLoop() {
  if (rafId) return
  function tick() {
    const rects = registry.map(e => e.el.getBoundingClientRect())

    for (let i = 0; i < registry.length; i++) {
      const entry = registry[i]
      const rect  = rects[i]

      const naturalCx = rect.left + rect.width  / 2 - entry.ox
      const naturalCy = rect.top  + rect.height / 2 - entry.oy

      const dx   = naturalCx - mouse.x
      const dy   = naturalCy - mouse.y
      const dist = Math.sqrt(dx * dx + dy * dy)

      let tx = 0, ty = 0, tr = 0

      if (dist < REPEL_START && dist > 0) {
        const t     = 1 - dist / REPEL_START
        const force = t * t * MAX_FORCE
        const nx    = dx / dist
        const ny    = dy / dist
        tx = nx * force
        ty = ny * force
        tr = (tx / MAX_FORCE) * MAX_ROT
      }

      const active = dist < REPEL_START
      const sp  = active ? SPRING_PUSH : SPRING_BACK
      const srp = active ? SPRING_ROT  : SPRING_BACK * 0.85

      entry.ox += (tx - entry.ox) * sp
      entry.oy += (ty - entry.oy) * sp
      entry.or += (tr - entry.or) * srp

      if (!active) {
        if (Math.abs(entry.ox) < 0.012) entry.ox = 0
        if (Math.abs(entry.oy) < 0.012) entry.oy = 0
        if (Math.abs(entry.or) < 0.008) entry.or = 0
      }

      entry.el.style.transform =
        `translate(${entry.ox.toFixed(2)}px, ${entry.oy.toFixed(2)}px)` +
        ` rotate(${entry.or.toFixed(2)}deg)`
    }
    rafId = requestAnimationFrame(tick)
  }
  rafId = requestAnimationFrame(tick)
}

// ── MagneticChar ──────────────────────────────────────────────────────────────
function MagneticChar({
  char,
  style,
}: {
  char: string
  style?: React.CSSProperties
}) {
  const spanRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = spanRef.current
    if (!el) return
    const entry: Entry = { el, ox: 0, oy: 0, or: 0 }
    registry.push(entry)
    startLoop()
    return () => {
      const i = registry.indexOf(entry)
      if (i >= 0) registry.splice(i, 1)
    }
  }, [])

  if (char === ' ') {
    return <span style={{ display: 'inline-block', width: '0.28em' }}>&nbsp;</span>
  }

  return (
    <span
      ref={spanRef}
      style={{
        display: 'inline-block',
        willChange: 'transform',
        transformOrigin: '50% 82%',
        cursor: 'default',
        ...style,
      }}
    >
      {char}
    </span>
  )
}

// ── Per-word style helpers ────────────────────────────────────────────────────

const DIM_GLOW =
  '0 0 1px rgba(255,255,255,0.80), ' +
  '0 0 5px rgba(255,255,255,0.18), ' +
  '0 2px 10px rgba(0,0,0,0.38)'

// ARCADE neon: icy cyan fill + cyan inner glow + magenta/purple outer bloom
const ARCADE_GLOW =
  '0 0 1px rgba(255,255,255,0.95), '    +
  '0 0 6px rgba(180,255,255,0.92), '    +
  '0 0 20px rgba(100,220,255,0.72), '   +
  '0 0 55px rgba(220,100,255,0.50), '   +
  '0 0 110px rgba(160,80,255,0.32), '   +
  '0 0 180px rgba(120,60,255,0.18), '   +
  '0 2px 12px rgba(0,0,0,0.52)'

type WordStyle = 'normal' | 'light' | 'desktop'

function charStyle(ws: WordStyle): React.CSSProperties {
  switch (ws) {
    case 'normal':
      return {
        color: 'rgba(240,240,240,0.90)',
      }
    case 'light':
      return {
        color: 'rgba(230,230,230,0.72)',
        fontSize: '0.80em',
        textShadow: DIM_GLOW,
      }
    case 'desktop':
      return {
        color: '#d8ffff',
        fontSize: '1.20em',
        fontFamily: 'var(--font-desktop)',
        textShadow: ARCADE_GLOW,
      }
  }
}

// ── Headline word config ──────────────────────────────────────────────────────
const LINES: Array<Array<{ text: string; ws: WordStyle }>> = [
  [
    { text: 'INTELLIGENCE', ws: 'normal' },
    { text: 'that',         ws: 'light'  },
  ],
  [
    { text: 'lives', ws: 'light' },
    { text: 'on',    ws: 'light' },
    { text: 'your',  ws: 'light' },
  ],
  [
    { text: 'DESKTOP.', ws: 'desktop' },
  ],
]

// ── Component ─────────────────────────────────────────────────────────────────
export function MagneticHeadline() {
  return (
    <h1
      className="font-display text-center mb-5 select-none"
      style={{
        fontSize: 'clamp(38px, 5.4vw, 76px)',
        lineHeight: 1.20,
        letterSpacing: '0.03em',
        fontWeight: 400,
      }}
    >
      {LINES.map((line, li) => (
        <span
          key={li}
          style={{ display: 'block', whiteSpace: 'nowrap', textAlign: 'center', lineHeight: 'inherit' }}
        >
          {line.map((word, wi) => (
            <span key={wi} style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>
              {wi > 0 && (
                <span style={{ display: 'inline-block', width: '0.28em' }}>&nbsp;</span>
              )}
              {word.text.split('').map((char, ci) => (
                <MagneticChar
                  key={ci}
                  char={char}
                  style={charStyle(word.ws)}
                />
              ))}
            </span>
          ))}
        </span>
      ))}
    </h1>
  )
}
