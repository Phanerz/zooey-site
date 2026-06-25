'use client'

import { useEffect } from 'react'
import Script from 'next/script'

export default function ZooeyOverlay() {
  useEffect(() => {
    function tryInit() {
      if (
        typeof (window as any).SPRITE === 'undefined' ||
        typeof (window as any).PHYSICS === 'undefined' ||
        typeof (window as any).CHAT === 'undefined'
      ) return false

      const SPRITE = (window as any).SPRITE
      const PHYSICS = (window as any).PHYSICS
      const CHAT = (window as any).CHAT

      // Create wrapper
      const wrapper = document.createElement('div')
      wrapper.id = 'zooey-wrapper'
      wrapper.appendChild(SPRITE.canvas)
      document.body.appendChild(wrapper)

      // Particle overlay
      const pCanvas = document.createElement('canvas')
      pCanvas.id = 'particle-canvas'
      document.body.appendChild(pCanvas)
      const pCtx = pCanvas.getContext('2d')!

      function resizeParticleCanvas() {
        pCanvas.width = window.innerWidth
        pCanvas.height = window.innerHeight
      }
      resizeParticleCanvas()
      window.addEventListener('resize', resizeParticleCanvas)

      PHYSICS.init()

      // Click / double-click handling
      let clickStart = 0
      let clickMoved = false
      let isDragging = false
      let clickTimer: ReturnType<typeof setTimeout> | null = null

      wrapper.addEventListener('mousedown', (e: MouseEvent) => {
        e.preventDefault()
        clickStart = Date.now()
        clickMoved = false
        isDragging = true
        PHYSICS.startDrag(e.clientX, e.clientY)
      })
      window.addEventListener('mousemove', (e: MouseEvent) => {
        if (isDragging) {
          clickMoved = true
          PHYSICS.moveDrag(e.clientX, e.clientY)
        }
      })
      window.addEventListener('mouseup', () => {
        if (isDragging) {
          isDragging = false
          PHYSICS.endDrag()
          const elapsed = Date.now() - clickStart
          if (!clickMoved && elapsed < 300) {
            if (clickTimer) return
            clickTimer = setTimeout(() => {
              clickTimer = null
              SPRITE.handleClick()
              CHAT.toggle()
            }, 250)
          }
        }
      })

      wrapper.addEventListener('dblclick', (e: Event) => {
        e.preventDefault()
        if (clickTimer) { clearTimeout(clickTimer); clickTimer = null }
        SPRITE.setFace('happy', 90)
        SPRITE.spawnSparks(48, 44)
        CHAT.showDoubleClickMessage()
      })

      // Touch
      wrapper.addEventListener('touchstart', (e: TouchEvent) => {
        const t = e.touches[0]
        clickStart = Date.now()
        clickMoved = false
        isDragging = true
        PHYSICS.startDrag(t.clientX, t.clientY)
      }, { passive: true })
      window.addEventListener('touchmove', (e: TouchEvent) => {
        if (isDragging) {
          clickMoved = true
          const t = e.touches[0]
          PHYSICS.moveDrag(t.clientX, t.clientY)
        }
      }, { passive: true })
      window.addEventListener('touchend', () => {
        if (isDragging) {
          isDragging = false
          PHYSICS.endDrag()
          const elapsed = Date.now() - clickStart
          if (!clickMoved && elapsed < 300) {
            if (clickTimer) return
            clickTimer = setTimeout(() => {
              clickTimer = null
              SPRITE.handleClick()
              CHAT.toggle()
            }, 250)
          }
        }
      })

      // Physics at 30fps
      setInterval(() => { PHYSICS.physicsTick() }, 33)

      // Render at 60fps
      function draw() {
        const speed = PHYSICS.getSpeed()
        SPRITE.draw(PHYSICS.mode, speed, false)

        wrapper.style.left = PHYSICS.x + 'px'
        wrapper.style.top = PHYSICS.y + 'px'
        const squishTransform = SPRITE.squishY !== 1 ? ' scaleY(' + SPRITE.squishY + ')' : ''
        wrapper.style.transform = 'rotate(' + PHYSICS.tilt + 'rad)' + squishTransform

        CHAT.updatePosition(PHYSICS.x, PHYSICS.y)

        const bounce = PHYSICS.consumeBounce()
        if (bounce) {
          SPRITE.spawnBurst(48, 44, 10, bounce.speed * 0.1)
        }

        pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height)
        SPRITE.updateParticles(pCtx, PHYSICS.x, PHYSICS.y)

        requestAnimationFrame(draw)
      }
      requestAnimationFrame(draw)

      return true
    }

    // Poll until scripts are loaded
    const poll = setInterval(() => {
      if (tryInit()) clearInterval(poll)
    }, 50)

    return () => clearInterval(poll)
  }, [])

  return (
    <>
      <Script src="/zooey-sprite.js" strategy="afterInteractive" />
      <Script src="/zooey-physics.js" strategy="afterInteractive" />
      <Script src="/zooey-chat.js" strategy="afterInteractive" />
    </>
  )
}
