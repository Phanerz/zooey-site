'use client'

import { useRef, useCallback, useEffect } from 'react'

const CHARSET  = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*?'
const FRAMES   = 9
const FRAME_MS = 42

// Pre-check reduced-motion once per module load (client only).
// Falls back to false on SSR so nothing crashes during server render.
const prefersReduced =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function ScrambleLetter({
  char,
  className,
  style,
  mountReveal = false,
  mountDelay  = 0,
}: {
  char: string
  className?: string
  style?: React.CSSProperties
  mountReveal?: boolean
  mountDelay?: number
}) {
  const spanRef   = useRef<HTMLSpanElement>(null)
  const itvRef    = useRef<ReturnType<typeof setInterval> | null>(null)
  const settleRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const frames    = useRef(0)

  // Direct DOM write — bypasses React scheduler entirely.
  function setChar(c: string) {
    if (spanRef.current) spanRef.current.textContent = c
  }

  // ── Hover scramble ────────────────────────────────────────────────────────
  const scramble = useCallback(() => {
    if (char === ' ' || char === ',') return
    if (prefersReduced) return
    frames.current = 0
    if (itvRef.current) clearInterval(itvRef.current)
    itvRef.current = setInterval(() => {
      frames.current++
      if (frames.current >= FRAMES) {
        setChar(char)
        clearInterval(itvRef.current!)
        itvRef.current = null
      } else {
        setChar(CHARSET[Math.floor(Math.random() * CHARSET.length)])
      }
    }, FRAME_MS)
  }, [char])

  // ── Mount-reveal (client-side only) ──────────────────────────────────────
  useEffect(() => {
    if (!mountReveal || char === ' ') return

    // Respect system accessibility preference — reveal instantly.
    if (prefersReduced) {
      setChar(char)
      return
    }

    const rnd = () => CHARSET[Math.floor(Math.random() * CHARSET.length)]
    if (char !== ',') setChar(rnd())

    const loop = setInterval(() => {
      if (char !== ',') setChar(rnd())
    }, FRAME_MS)

    const resolve = setTimeout(() => {
      clearInterval(loop)
      if (char === ',') { setChar(char); return }
      let f = 0
      settleRef.current = setInterval(() => {
        f++
        if (f >= FRAMES) {
          setChar(char)
          clearInterval(settleRef.current!)
          settleRef.current = null
        } else {
          setChar(rnd())
        }
      }, FRAME_MS)
    }, mountDelay)

    return () => {
      clearInterval(loop)
      clearTimeout(resolve)
      // Fix: settle interval was previously leaked on unmount
      if (settleRef.current) { clearInterval(settleRef.current); settleRef.current = null }
      if (itvRef.current)    { clearInterval(itvRef.current);    itvRef.current    = null }
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Fixed-width space — never scrambled
  if (char === ' ') {
    return <span style={{ display: 'inline-block', width: '0.35em' }}>&nbsp;</span>
  }

  return (
    <span
      ref={spanRef}
      className={className}
      style={{ display: 'inline-block', cursor: 'default', ...style }}
      onMouseEnter={scramble}
    >
      {char}
    </span>
  )
}
