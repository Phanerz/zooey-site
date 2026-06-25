'use client'

import { useEffect, useRef } from 'react'
import Script from 'next/script'

export default function DesktopScene() {
  const initialized = useRef(false)

  useEffect(() => {
    if (initialized.current) return
    initialized.current = true

    // Starfield
    const starfield = document.getElementById('starfield')
    if (starfield) {
      for (let i = 0; i < 25; i++) {
        const star = document.createElement('div')
        star.className = 'star'
        const size = 1 + Math.random() * 2
        star.style.width = size + 'px'
        star.style.height = size + 'px'
        star.style.left = Math.random() * 100 + '%'
        star.style.top = Math.random() * 100 + '%'
        star.style.animationDelay = Math.random() * 4 + 's'
        star.style.animationDuration = (3 + Math.random() * 3) + 's'
        starfield.appendChild(star)
      }
    }

    // Clock
    function updateClock() {
      const el = document.getElementById('taskbar-clock')
      if (!el) return
      const now = new Date()
      el.textContent =
        now.getHours().toString().padStart(2, '0') + ':' +
        now.getMinutes().toString().padStart(2, '0')
    }
    updateClock()
    setInterval(updateClock, 10000)

    // Apply pixel art icons once script loads
    function tryApplyIcons() {
      if (typeof (window as any).ICONS !== 'undefined') {
        ;(window as any).ICONS.applyIcons()
        return true
      }
      return false
    }
    if (!tryApplyIcons()) {
      const poll = setInterval(() => {
        if (tryApplyIcons()) clearInterval(poll)
      }, 100)
    }
  }, [])

  return (
    <>
      <Script src="/desktop-icons.js" strategy="afterInteractive" />

      {/* Desktop Background */}
      <div id="desktop" className="relative w-full h-screen overflow-hidden"
        style={{ background: 'linear-gradient(160deg, #0a0e1a 0%, #141830 50%, #0d1225 100%)' }}>
        <div id="starfield" className="absolute inset-0 pointer-events-none" />

        {/* Desktop Icons */}
        <div className="absolute top-[30px] left-[30px] flex flex-col gap-7">
          {[
            { emoji: '📁', label: 'Documents' },
            { emoji: '🌐', label: 'Browser' },
            { emoji: '⬛', label: 'Terminal' },
            { emoji: '📝', label: 'Notes' },
            { emoji: '🎵', label: 'Music' },
          ].map((icon) => (
            <div key={icon.label} className="desktop-icon flex flex-col items-center gap-1.5 w-[72px] select-none">
              <div className="icon-img w-12 h-12 rounded-lg flex items-center justify-center text-[28px]"
                style={{ imageRendering: 'pixelated' }}>
                {icon.emoji}
              </div>
              <span className="text-[11px] text-center font-mono"
                style={{ color: 'rgba(255,255,255,0.92)', textShadow: '0 1px 4px rgba(0,0,0,0.8)' }}>
                {icon.label}
              </span>
            </div>
          ))}
        </div>

        {/* Taskbar */}
        <div id="taskbar" className="fixed bottom-0 left-0 right-0 h-12 flex items-center justify-between px-4 z-10"
          style={{
            background: 'rgba(10,14,26,0.92)',
            borderTop: '1px solid rgba(255,255,255,0.08)',
            backdropFilter: 'blur(8px)',
          }}>
          <div className="taskbar-left flex items-center gap-3">
            {['🪟', '🌐', '📁', '⬛'].map((e, i) => (
              <div key={i} className="taskbar-icon w-8 h-8 rounded-md flex items-center justify-center text-lg"
                style={{ background: 'rgba(255,255,255,0.05)' }}>
                {e}
              </div>
            ))}
          </div>
          <div className="taskbar-right flex items-center gap-3">
            <div className="taskbar-icon taskbar-zooey relative w-8 h-8 rounded-md flex items-center justify-center text-lg"
              style={{ background: 'rgba(255,255,255,0.05)' }}>
              👽
            </div>
            <span id="taskbar-clock" className="text-xs font-mono" style={{ color: 'rgba(255,255,255,0.92)' }}>
              12:00
            </span>
          </div>
        </div>
      </div>

      {/* Page Content — uses Supercharge + DM Mono fonts */}
      <div className="relative z-[5] pb-20">

        {/* Hero */}
        <section className="max-w-[900px] mx-auto px-6 pt-[60px] pb-20 text-center">
          <h1 className="font-display text-center mb-4 select-none"
            style={{
              fontSize: 'clamp(32px, 5vw, 64px)',
              lineHeight: 1.2,
              letterSpacing: '-0.01em',
              color: '#f2f2f2',
              textShadow: '0 0 40px rgba(74,158,255,0.15), 0 2px 12px rgba(0,0,0,0.5)',
            }}>
            <span className="block">MEET</span>
            <span className="block" style={{ color: '#4a9eff', textShadow: '0 0 18px rgba(74,158,255,0.4)' }}>
              ZOOEY
            </span>
          </h1>
          <p className="font-mono text-center max-w-[480px] mx-auto mb-8 leading-relaxed select-none"
            style={{
              fontSize: 'clamp(10px, 1vw, 13px)',
              color: 'rgba(255,255,255,0.35)',
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
            }}>
            YOUR AI COMPANION THAT LIVES ON YOUR DESKTOP. ALWAYS THERE, NEVER IN THE WAY.
          </p>
          <div className="flex items-center justify-center gap-4">
            <a href="https://github.com/phanuel-ai/zooey/releases" className="btn-primary">
              DOWNLOAD ZOOEY&nbsp;&nbsp;→
            </a>
            <button className="btn-secondary">
              <span className="btn-arrow">▶</span>
              WATCH DEMO
            </button>
          </div>
          <p className="font-mono mt-4 select-none"
            style={{ fontSize: '10px', color: 'rgba(255,255,255,0.2)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
            macOS coming soon
          </p>
        </section>

        {/* Features */}
        <section className="max-w-[900px] mx-auto px-6 py-20">
          <h2 className="font-display text-center mb-12 select-none"
            style={{
              fontSize: 'clamp(18px, 2.5vw, 28px)',
              letterSpacing: '0.08em',
              color: 'rgba(255,255,255,0.6)',
              textTransform: 'uppercase',
            }}>
            WHAT ZOOEY CAN DO
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              { emoji: '🛸', title: 'Always There', desc: 'Floats on your screen. No browser needed. Click to chat anytime.' },
              { emoji: '🧠', title: 'Multi-AI', desc: 'Qwen, DeepSeek, ChatGPT, Gemini, Claude — your choice.' },
              { emoji: '📁', title: 'File Converter', desc: 'PDF, Word, Excel, PowerPoint, images — all on-device.' },
              { emoji: '🎓', title: 'Study Modes', desc: 'Scholar, Code, Grammar, Maths — switch in one click.' },
              { emoji: '🔒', title: 'Privacy First', desc: 'Your files never leave your computer. Zero cloud uploads.' },
              { emoji: '⚡', title: 'Lightweight', desc: 'Under 100MB. No lag. No bloat. Just works.' },
            ].map((f) => (
              <div key={f.title} className="rounded-[14px] p-6 transition-all duration-200 hover:-translate-y-[3px]"
                style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.08)',
                }}>
                <span className="text-[28px] mb-3 block">{f.emoji}</span>
                <h3 className="font-display text-[15px] font-bold mb-1.5"
                  style={{ color: 'rgba(255,255,255,0.92)', letterSpacing: '0.04em' }}>
                  {f.title.toUpperCase()}
                </h3>
                <p className="font-mono text-[12px] leading-relaxed"
                  style={{ color: 'rgba(255,255,255,0.35)' }}>
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="max-w-[900px] mx-auto px-6 py-20 text-center">
          <h2 className="font-display mb-4 select-none"
            style={{
              fontSize: 'clamp(20px, 3vw, 36px)',
              letterSpacing: '0.06em',
              color: '#4a9eff',
              textShadow: '0 0 18px rgba(74,158,255,0.3)',
              textTransform: 'uppercase',
            }}>
            GET ZOOEY NOW
          </h2>
          <div className="flex justify-center mb-4">
            <a href="https://github.com/phanuel-ai/zooey/releases" className="btn-primary">
              DOWNLOAD FOR WINDOWS&nbsp;&nbsp;→
            </a>
          </div>
          <p className="font-mono" style={{ fontSize: '10px', color: 'rgba(255,255,255,0.2)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
            macOS coming soon
          </p>
        </section>
      </div>

      {/* Footer */}
      <footer className="text-center py-8 flex justify-center gap-4 flex-wrap font-mono text-[12px]"
        style={{ borderTop: '1px solid rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.3)' }}>
        <span>Built by Phanuel</span>
        <a href="https://github.com/phanuel-ai/zooey" className="hover:underline" style={{ color: '#4a9eff' }}>GitHub</a>
        <span>&copy; 2026 Zooey AI</span>
      </footer>
    </>
  )
}
