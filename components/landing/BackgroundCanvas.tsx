'use client'

import { useEffect, useRef } from 'react'

// ── Types ─────────────────────────────────────────────────────────────────────

type StarColor = [number, number, number]

interface Star {
  bx: number; by: number
  plane: 0 | 1 | 2
  r: number
  baseAlpha: number
  color: StarColor
  colorStr: string    // pre-computed "R,G,B" — avoids 3 number→string casts per star per frame
  twinkleSpeed: number
  twinklePhase: number
  hoverBright: number
  revealThreshold: number
}

interface SpaceObject {
  type: 'satellite' | 'debris' | 'rocket' | 'shooting_star'
  x: number; y: number
  vx: number; vy: number
  speed: number
  angle: number
  life: number; maxLife: number
  active: boolean
  rotAngle: number
  rotSpeed: number
  vertices: [number, number][]
  craters:  { cx: number; cy: number; r: number }[]
  flicker: number
}

// ── Star depth planes ─────────────────────────────────────────────────────────

const STAR_COUNT    = 420
const PLANE_PAR     = [0.005, 0.015, 0.040]  // cinematic, slow-drift parallax
const PLANE_R_MIN   = [0.18,  0.40,  0.75]
const PLANE_R_MAX   = [0.80,  1.30,  1.80]
const PLANE_A_SCL   = [0.64,  0.86,  1.00]
const PLANE_TWINKLE = [0.08,  0.14,  0.22]
const PLANE_GLOW    = [Infinity, 1.0, 0.9]

const COLORS: StarColor[] = [
  [212, 220, 228],  // white-grey  70 %
  [168, 188, 212],  // ice blue    16 %
  [192, 178, 212],  // pale violet 10 %
  [218, 176, 168],  // dusty rose   4 %
]

function pickColor(): StarColor {
  const r = Math.random()
  if (r < 0.70) return COLORS[0]
  if (r < 0.86) return COLORS[1]
  if (r < 0.96) return COLORS[2]
  return COLORS[3]
}

function pickPlane(): 0 | 1 | 2 {
  const r = Math.random()
  if (r < 0.45) return 0
  if (r < 0.80) return 1
  return 2
}

function initStars(W: number, H: number, count = STAR_COUNT): Star[] {
  return Array.from({ length: count }, () => {
    const plane    = pickPlane()
    const alwaysOn = Math.random() < 0.55
    const r        = PLANE_R_MIN[plane] + Math.random() * (PLANE_R_MAX[plane] - PLANE_R_MIN[plane])
    const color    = pickColor()
    return {
      bx: Math.random() * W,
      by: Math.random() * H * 0.74,
      plane,
      r,
      baseAlpha:        (Math.random() * 0.42 + 0.09) * PLANE_A_SCL[plane],
      color,
      colorStr:         `${color[0]},${color[1]},${color[2]}`,
      twinkleSpeed:     0.0006 + Math.random() * 0.0024,
      twinklePhase:     Math.random() * Math.PI * 2,
      hoverBright:      0,
      revealThreshold:  alwaysOn ? 0 : 0.18 + Math.random() * 0.77,
    }
  })
}

// ── Grain tile ────────────────────────────────────────────────────────────────

function buildGrainTile(): HTMLCanvasElement {
  const gc = document.createElement('canvas')
  gc.width = gc.height = 256
  const gctx = gc.getContext('2d')!
  const id   = gctx.createImageData(256, 256)
  for (let i = 0; i < id.data.length; i += 4) {
    const v = Math.floor(Math.random() * 255)
    id.data[i] = id.data[i+1] = id.data[i+2] = v
    id.data[i+3] = 6
  }
  gctx.putImageData(id, 0, 0)
  return gc
}

// ── Constellation types & data ────────────────────────────────────────────────

interface CStar { nx: number; ny: number; r: number }
interface CLine  { from: number; to: number }
interface Constellation { name: string; stars: CStar[]; lines: CLine[]; peripheral: CStar[] }

const CONSTELLATIONS: Constellation[] = [
  {
    name: 'CANCER',
    stars: [
      { nx: 0.66, ny: 0.06, r: 1.6 }, { nx: 0.72, ny: 0.09, r: 1.8 },
      { nx: 0.75, ny: 0.16, r: 2.0 }, { nx: 0.84, ny: 0.21, r: 1.8 },
      { nx: 0.68, ny: 0.23, r: 2.2 }, { nx: 0.81, ny: 0.07, r: 1.2 },
    ],
    lines: [
      { from: 0, to: 1 }, { from: 1, to: 2 }, { from: 2, to: 3 },
      { from: 2, to: 4 }, { from: 1, to: 5 },
    ],
    peripheral: [
      { nx: 0.63, ny: 0.04, r: 0.7 }, { nx: 0.87, ny: 0.05, r: 0.6 },
      { nx: 0.89, ny: 0.17, r: 0.8 }, { nx: 0.62, ny: 0.20, r: 0.5 },
      { nx: 0.79, ny: 0.27, r: 0.6 },
    ],
  },
  {
    name: 'LIBRA',
    stars: [
      { nx: 0.53, ny: 0.20, r: 2.4 }, { nx: 0.46, ny: 0.34, r: 2.0 },
      { nx: 0.62, ny: 0.30, r: 1.8 }, { nx: 0.52, ny: 0.42, r: 1.4 },
      { nx: 0.66, ny: 0.38, r: 1.2 }, { nx: 0.58, ny: 0.23, r: 1.0 },
    ],
    lines: [
      { from: 0, to: 1 }, { from: 0, to: 2 }, { from: 1, to: 3 },
      { from: 2, to: 3 }, { from: 2, to: 4 }, { from: 0, to: 5 },
    ],
    peripheral: [
      { nx: 0.42, ny: 0.26, r: 0.6 }, { nx: 0.60, ny: 0.17, r: 0.7 },
      { nx: 0.44, ny: 0.44, r: 0.5 }, { nx: 0.68, ny: 0.28, r: 0.6 },
      { nx: 0.48, ny: 0.16, r: 0.8 },
    ],
  },
  {
    name: 'SAGITTARIUS',
    stars: [
      { nx: 0.70, ny: 0.27, r: 1.8 }, { nx: 0.74, ny: 0.22, r: 1.8 },
      { nx: 0.76, ny: 0.13, r: 2.0 }, { nx: 0.80, ny: 0.33, r: 2.4 },
      { nx: 0.83, ny: 0.29, r: 1.8 }, { nx: 0.87, ny: 0.15, r: 2.2 },
      { nx: 0.91, ny: 0.22, r: 1.4 }, { nx: 0.89, ny: 0.30, r: 1.4 },
    ],
    lines: [
      { from: 0, to: 1 }, { from: 1, to: 2 }, { from: 1, to: 3 },
      { from: 2, to: 5 }, { from: 3, to: 4 }, { from: 4, to: 5 },
      { from: 5, to: 6 }, { from: 6, to: 7 }, { from: 7, to: 4 },
    ],
    peripheral: [
      { nx: 0.68, ny: 0.33, r: 0.7 }, { nx: 0.73, ny: 0.10, r: 0.6 },
      { nx: 0.85, ny: 0.09, r: 0.8 }, { nx: 0.93, ny: 0.28, r: 0.5 },
      { nx: 0.85, ny: 0.37, r: 0.6 },
    ],
  },
]

// ── Constellation state ───────────────────────────────────────────────────────

interface CState {
  idx: number; phase: 'reveal' | 'hold' | 'fade'; progress: number
  starP: number[]; lineP: number[]; periP: number[]
}

const REVEAL_MS = 2800, HOLD_MS = 4200, FADE_MS = 1600

function freshCState(idx: number): CState {
  const c = CONSTELLATIONS[idx]
  return {
    idx, phase: 'reveal', progress: 0,
    starP: new Array(c.stars.length).fill(0),
    lineP: new Array(c.lines.length).fill(0),
    periP: new Array(c.peripheral.length).fill(0),
  }
}

function updateCState(s: CState, dt: number) {
  const c = CONSTELLATIONS[s.idx]
  if (s.phase === 'reveal') {
    s.progress = Math.min(s.progress + dt / REVEAL_MS, 1)
    c.stars.forEach((_, i) => {
      const t = (i / c.stars.length) * 0.65
      if (s.progress > t) s.starP[i] = Math.min((s.progress - t) / 0.30, 1)
    })
    c.lines.forEach((_, i) => {
      const t = 0.22 + (i / c.lines.length) * 0.58
      if (s.progress > t) s.lineP[i] = Math.min((s.progress - t) / 0.20, 1)
    })
    c.peripheral.forEach((_, i) => {
      const t = 0.62 + (i / c.peripheral.length) * 0.32
      if (s.progress > t) s.periP[i] = Math.min((s.progress - t) / 0.12, 1)
    })
    if (s.progress >= 1) { s.phase = 'hold'; s.progress = 0 }
    return
  }
  if (s.phase === 'hold') {
    s.progress = Math.min(s.progress + dt / HOLD_MS, 1)
    if (s.progress >= 1) { s.phase = 'fade'; s.progress = 0 }
    return
  }
  if (s.phase === 'fade') {
    s.progress = Math.min(s.progress + dt / FADE_MS, 1)
    if (s.progress >= 1) Object.assign(s, freshCState((s.idx + 1) % 3))
  }
}

// Constellation drawn at plane-0 parallax offset so it drifts with the star field
function drawCState(
  ctx: CanvasRenderingContext2D,
  s: CState,
  W: number, H: number,
  smx: number, smy: number    // smoothed mouse position
) {
  const c    = CONSTELLATIONS[s.idx]
  const fade  = s.phase === 'fade' ? 1 - s.progress : 1
  const intro = s.phase === 'reveal' && s.progress < 0.06 ? s.progress / 0.06 : 1
  const gA   = fade * intro

  // Plane-0 parallax offset — constellation rides the slowest star layer
  const dx = (smx - W * 0.5) * PLANE_PAR[0]
  const dy = (smy - H * 0.5) * PLANE_PAR[0]

  c.lines.forEach((ln, i) => {
    const p = s.lineP[i] * gA
    if (p <= 0) return
    const sx = c.stars[ln.from].nx * W + dx, sy = c.stars[ln.from].ny * H + dy
    const ex = c.stars[ln.to].nx   * W + dx, ey = c.stars[ln.to].ny   * H + dy
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(sx, sy)
    ctx.lineTo(sx + (ex - sx) * p, sy + (ey - sy) * p)
    ctx.strokeStyle = `rgba(130,170,255,${0.22 * gA})`
    ctx.lineWidth = 0.6
    ctx.stroke()
    ctx.restore()
  })

  // Constellation stars drawn at 55 % of their original radius
  c.stars.forEach((star, i) => {
    const a = s.starP[i] * gA
    if (a <= 0) return
    const x = star.nx * W + dx, y = star.ny * H + dy
    const R = star.r * 0.55
    const g = ctx.createRadialGradient(x, y, 0, x, y, R * 3.2)
    g.addColorStop(0,   `rgba(160,200,255,${0.26 * a})`)
    g.addColorStop(0.4, `rgba(120,160,255,${0.08 * a})`)
    g.addColorStop(1,   'rgba(80,120,255,0)')
    ctx.beginPath(); ctx.arc(x, y, R * 3.2, 0, Math.PI * 2)
    ctx.fillStyle = g; ctx.fill()
    ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(200,220,255,${a * 0.65})`; ctx.fill()
  })

  c.peripheral.forEach((star, i) => {
    const a = s.periP[i] * gA * 0.55
    if (a <= 0) return
    const x = star.nx * W + dx, y = star.ny * H + dy
    ctx.beginPath(); ctx.arc(x, y, star.r * 0.55, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(180,210,255,${a})`; ctx.fill()
  })
}

// ── Space object helpers ──────────────────────────────────────────────────────

function smoothstep(lo: number, hi: number, t: number): number {
  const x = Math.max(0, Math.min(1, (t - lo) / (hi - lo)))
  return x * x * (3 - 2 * x)
}

function makeDebrisVerts(): [number, number][] {
  const n     = 6 + Math.floor(Math.random() * 3)
  const verts: [number, number][] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const r = 5 + Math.random() * 4
    verts.push([
      Math.cos(a) * r * (0.6 + Math.random() * 0.8),
      Math.sin(a) * r * (0.6 + Math.random() * 0.8),
    ])
  }
  return verts
}

function makeDebrisCraters(): { cx: number; cy: number; r: number }[] {
  const n = 2 + Math.floor(Math.random() * 2)
  const craters = []
  for (let i = 0; i < n; i++) {
    craters.push({
      cx: (Math.random() - 0.5) * 6,
      cy: (Math.random() - 0.5) * 6,
      r:  0.8 + Math.random() * 0.6,
    })
  }
  return craters
}

function spawnObject(W: number, H: number): Partial<SpaceObject> {
  // Always spawn at a visible position on screen, not off-screen
  const margin = 80
  const x = margin + Math.random() * (W - margin * 2)
  const y = margin + Math.random() * (H * 0.75)   // upper 75 % of screen

  // Angle: generally moving right and slightly downward
  const angle = (Math.random() - 0.5) * 0.9 + 0.15

  const roll  = Math.random()
  const type: SpaceObject['type'] =
    roll < 0.30 ? 'satellite'
    : roll < 0.55 ? 'rocket'
    : roll < 0.75 ? 'debris'
    : 'shooting_star'

  const isStar   = type === 'shooting_star'
  const isDebris = type === 'debris'
  const speed    = isStar ? 4.5 + Math.random() * 3.5 : 0.4 + Math.random() * 0.7

  return {
    type, x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed * 0.35,
    speed, angle,
    life: 0,
    maxLife: isStar ? 120 + Math.random() * 80 : 1000 + Math.random() * 600,
    active: true,
    rotAngle: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() - 0.5) * 0.055,
    vertices: isDebris ? makeDebrisVerts() : [],
    craters:  isDebris ? makeDebrisCraters() : [],
    flicker:  1,
  }
}

// ── Space object draw functions ───────────────────────────────────────────────

// ── Ultra-realistic ISS-style satellite ───────────────────────────────────────
function drawSatellite(ctx: CanvasRenderingContext2D, obj: SpaceObject, alpha: number) {
  ctx.save()
  ctx.translate(obj.x, obj.y)
  ctx.rotate(obj.angle)
  // No globalAlpha — all colours carry alpha directly to avoid double-fade

  const S = 2.2   // overall scale factor
  const a = alpha

  // ── Ion/engine glow trail ────────────────────────────────────────────────
  const tLen = (55 + obj.speed * 14) * S
  const tg   = ctx.createLinearGradient(0, 0, -tLen, 0)
  tg.addColorStop(0,   `rgba(120,200,255,${a * 0.18})`)
  tg.addColorStop(0.4, `rgba(80,160,255,${a * 0.08})`)
  tg.addColorStop(1,   'rgba(40,120,255,0)')
  ctx.fillStyle = tg; ctx.fillRect(-tLen, -S * 0.8, tLen, S * 1.6)

  // ── Central truss (main structural backbone) ─────────────────────────────
  ctx.fillStyle = 'rgba(195,200,210,0.92)'
  ctx.fillRect(-28*S, -1.1*S, 56*S, 2.2*S)           // long horizontal truss
  ctx.fillStyle = 'rgba(170,176,186,0.85)'
  ctx.fillRect(-4*S, -4*S, 8*S, 8*S)                  // centre node

  // ── Port solar array wing ────────────────────────────────────────────────
  //    Four panels in a 2×2 arrangement, left side
  const panelW = 14*S, panelH = 5.5*S, panelGap = 1.2*S
  const leftOff = [-28*S - panelGap - panelW*2, -28*S - panelGap - panelW]
  leftOff.forEach((ox, col) => {
    for (let row = 0; row < 2; row++) {
      const oy = (row === 0 ? -(panelH + panelGap * 0.5) : panelGap * 0.5)
      // Panel backing
      const pg = ctx.createLinearGradient(ox, oy, ox + panelW, oy + panelH)
      pg.addColorStop(0,   'rgba(18,36,100,0.95)')
      pg.addColorStop(0.5, 'rgba(28,58,148,0.90)')
      pg.addColorStop(1,   'rgba(22,44,120,0.95)')
      ctx.fillStyle = pg
      ctx.fillRect(ox, oy, panelW, panelH)
      // Cell grid
      ctx.strokeStyle = 'rgba(60,100,200,0.55)'; ctx.lineWidth = 0.5
      for (let ci = 1; ci < 7; ci++) {
        const gx = ox + ci * (panelW / 7)
        ctx.beginPath(); ctx.moveTo(gx, oy); ctx.lineTo(gx, oy + panelH); ctx.stroke()
      }
      ctx.beginPath(); ctx.moveTo(ox, oy + panelH * 0.5); ctx.lineTo(ox + panelW, oy + panelH * 0.5); ctx.stroke()
      // Reflective sheen
      ctx.fillStyle = `rgba(80,140,255,${0.06 + col * 0.02})`
      ctx.fillRect(ox, oy, panelW * 0.3, panelH)
    }
  })

  // ── Starboard solar array wing (mirror) ──────────────────────────────────
  const rightOff = [28*S + panelGap, 28*S + panelGap + panelW + panelGap]
  rightOff.forEach((ox, col) => {
    for (let row = 0; row < 2; row++) {
      const oy = (row === 0 ? -(panelH + panelGap * 0.5) : panelGap * 0.5)
      const pg = ctx.createLinearGradient(ox, oy, ox + panelW, oy + panelH)
      pg.addColorStop(0, 'rgba(22,44,120,0.95)')
      pg.addColorStop(0.5, 'rgba(28,58,148,0.90)')
      pg.addColorStop(1, 'rgba(18,36,100,0.95)')
      ctx.fillStyle = pg; ctx.fillRect(ox, oy, panelW, panelH)
      ctx.strokeStyle = 'rgba(60,100,200,0.55)'; ctx.lineWidth = 0.5
      for (let ci = 1; ci < 7; ci++) {
        const gx = ox + ci * (panelW / 7)
        ctx.beginPath(); ctx.moveTo(gx, oy); ctx.lineTo(gx, oy + panelH); ctx.stroke()
      }
      ctx.beginPath(); ctx.moveTo(ox, oy + panelH * 0.5); ctx.lineTo(ox + panelW, oy + panelH * 0.5); ctx.stroke()
      ctx.fillStyle = `rgba(80,140,255,${0.06 + col * 0.02})`
      ctx.fillRect(ox + panelW * 0.7, oy, panelW * 0.3, panelH)
    }
  })

  // ── Pressurised habitat modules (centre stack) ───────────────────────────
  const modDefs = [
    { x: -18*S, y: -3.5*S, w: 8*S, h: 7*S, r: 180, g: 180, b: 185 },  // lab
    { x: -10*S, y: -3.8*S, w: 8*S, h: 7.6*S, r: 210, g: 212, b: 218 }, // node
    { x:  -2*S, y: -4*S,   w: 8*S, h: 8*S,   r: 200, g: 204, b: 210 }, // core
    { x:   6*S, y: -3.5*S, w: 8*S, h: 7*S,   r: 185, g: 188, b: 194 }, // hab
    { x:  14*S, y: -3*S,   w: 6*S, h: 6*S,   r: 175, g: 178, b: 184 }, // airlock
  ]
  modDefs.forEach(m => {
    const mg = ctx.createLinearGradient(m.x, m.y, m.x + m.w, m.y + m.h)
    mg.addColorStop(0, `rgba(${m.r + 20},${m.g + 20},${m.b + 20},0.96)`)
    mg.addColorStop(0.6, `rgba(${m.r},${m.g},${m.b},0.92)`)
    mg.addColorStop(1, `rgba(${m.r - 30},${m.g - 30},${m.b - 30},0.88)`)
    ctx.fillStyle = mg
    // Rounded rect
    const rad = S * 1.2
    ctx.beginPath()
    ctx.moveTo(m.x + rad, m.y)
    ctx.lineTo(m.x + m.w - rad, m.y); ctx.quadraticCurveTo(m.x + m.w, m.y, m.x + m.w, m.y + rad)
    ctx.lineTo(m.x + m.w, m.y + m.h - rad); ctx.quadraticCurveTo(m.x + m.w, m.y + m.h, m.x + m.w - rad, m.y + m.h)
    ctx.lineTo(m.x + rad, m.y + m.h); ctx.quadraticCurveTo(m.x, m.y + m.h, m.x, m.y + m.h - rad)
    ctx.lineTo(m.x, m.y + rad); ctx.quadraticCurveTo(m.x, m.y, m.x + rad, m.y)
    ctx.closePath(); ctx.fill()
    // Module window
    ctx.beginPath(); ctx.arc(m.x + m.w * 0.5, m.y + m.h * 0.5, S * 1.1, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(100,180,255,0.55)`; ctx.fill()
    ctx.strokeStyle = `rgba(220,226,235,0.40)`; ctx.lineWidth = 0.6; ctx.stroke()
    // Seam lines
    ctx.strokeStyle = `rgba(140,145,155,0.35)`; ctx.lineWidth = 0.5
    ctx.beginPath(); ctx.moveTo(m.x, m.y + m.h * 0.33); ctx.lineTo(m.x + m.w, m.y + m.h * 0.33); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(m.x, m.y + m.h * 0.66); ctx.lineTo(m.x + m.w, m.y + m.h * 0.66); ctx.stroke()
  })

  // ── Antenna dishes ───────────────────────────────────────────────────────
  const dishes = [{ bx: 2*S, by: -7*S }, { bx: -8*S, by: -8*S }]
  dishes.forEach(d => {
    ctx.strokeStyle = 'rgba(200,210,220,0.70)'; ctx.lineWidth = 0.6
    ctx.beginPath(); ctx.moveTo(d.bx, d.by); ctx.lineTo(d.bx, d.by - 3*S); ctx.stroke()
    ctx.beginPath(); ctx.ellipse(d.bx, d.by - 3*S, 2.5*S, 1.2*S, 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(210,218,228,0.82)'; ctx.fill(); ctx.stroke()
  })

  // ── Specular glint on truss ──────────────────────────────────────────────
  ctx.fillStyle = `rgba(255,255,255,${0.18 * a})`
  ctx.fillRect(-25*S, -S * 0.3, 4*S, S * 0.6)

  ctx.restore()
}

function drawDebris(ctx: CanvasRenderingContext2D, obj: SpaceObject, alpha: number) {
  ctx.save()
  ctx.translate(obj.x, obj.y)
  ctx.rotate(obj.rotAngle)
  const a = alpha  // all colours carry alpha directly

  // Short trail
  if (obj.vertices.length >= 3) {
    const tLen = 12
    const tg = ctx.createLinearGradient(0, 0, -Math.cos(obj.angle) * tLen, -Math.sin(obj.angle) * tLen)
    tg.addColorStop(0, `rgba(160,150,140,${a * 0.18})`)
    tg.addColorStop(1, 'rgba(160,150,140,0)')
    ctx.fillStyle = tg
    ctx.fillRect(-tLen * 0.5, -1, tLen, 2)
  }

  // Polygon body
  if (obj.vertices.length >= 3) {
    ctx.beginPath()
    ctx.moveTo(obj.vertices[0][0], obj.vertices[0][1])
    for (let i = 1; i < obj.vertices.length; i++) {
      ctx.lineTo(obj.vertices[i][0], obj.vertices[i][1])
    }
    ctx.closePath()
    ctx.fillStyle   = `rgba(118,108,98,${a * 0.95})`
    ctx.strokeStyle = `rgba(165,155,145,${a * 0.45})`
    ctx.lineWidth   = 0.6
    ctx.fill(); ctx.stroke()
  }

  // Craters
  obj.craters.forEach(({ cx, cy, r }) => {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(90,82,74,${a * 0.80})`; ctx.fill()
  })

  // Glint highlight
  ctx.beginPath()
  ctx.arc(-2, -3, 0.9, 0, Math.PI)
  ctx.strokeStyle = `rgba(255,255,255,${a * 0.28})`; ctx.lineWidth = 0.7; ctx.stroke()

  ctx.restore()
}

// ── Ultra-realistic Falcon-9-style rocket ─────────────────────────────────────
function drawRocket(ctx: CanvasRenderingContext2D, obj: SpaceObject, alpha: number, flicker: number) {
  ctx.save()
  ctx.translate(obj.x, obj.y)
  ctx.rotate(obj.angle)
  const a = alpha  // carry alpha directly, no globalAlpha
  ctx.globalAlpha = alpha

  const S = 2.0   // scale

  // ── Multi-layer exhaust plume ────────────────────────────────────────────
  const tLen = (60 + obj.speed * 14) * S
  // Outer smoke trail
  const smoke = ctx.createLinearGradient(0, 14*S, 0, 14*S + tLen)
  smoke.addColorStop(0,   `rgba(200,200,200,${alpha * 0.10})`)
  smoke.addColorStop(0.5, `rgba(160,160,160,${alpha * 0.05})`)
  smoke.addColorStop(1,   'rgba(120,120,120,0)')
  ctx.fillStyle = smoke; ctx.fillRect(-5*S, 14*S, 10*S, tLen)

  // Core flame trail
  const tg = ctx.createLinearGradient(0, 12*S, 0, 12*S + tLen * 0.7)
  tg.addColorStop(0,   `rgba(255,200,80,${alpha * 0.55})`)
  tg.addColorStop(0.3, `rgba(255,130,30,${alpha * 0.35})`)
  tg.addColorStop(1,   'rgba(255,60,0,0)')
  ctx.fillStyle = tg; ctx.fillRect(-3*S, 12*S, 6*S, tLen * 0.7)

  // Engine bell nozzle glow
  const fg = ctx.createRadialGradient(0, 12*S, 0, 0, 13*S, 7*S)
  fg.addColorStop(0,    `rgba(255,255,180,${flicker * alpha})`)
  fg.addColorStop(0.25, `rgba(255,160,40,${flicker * alpha * 0.8})`)
  fg.addColorStop(0.6,  `rgba(255,80,10,${flicker * alpha * 0.4})`)
  fg.addColorStop(1,    'rgba(200,40,0,0)')
  ctx.fillStyle = fg
  ctx.beginPath(); ctx.ellipse(0, 13*S, 5*S, 10*S, 0, 0, Math.PI * 2); ctx.fill()

  // ── Stage 2 — upper stage (slender, white) ───────────────────────────────
  const bg2 = ctx.createLinearGradient(-2.2*S, -28*S, 2.2*S, -18*S)
  bg2.addColorStop(0, 'rgba(240,242,246,0.96)')
  bg2.addColorStop(1, 'rgba(200,204,212,0.92)')
  ctx.fillStyle = bg2
  ctx.beginPath()
  ctx.moveTo(-2.2*S, -28*S); ctx.lineTo(2.2*S, -28*S)
  ctx.lineTo(2.8*S, -16*S);  ctx.lineTo(-2.8*S, -16*S)
  ctx.closePath(); ctx.fill()

  // Payload fairing (nose cap)
  const ng = ctx.createLinearGradient(-3*S, -40*S, 3*S, -28*S)
  ng.addColorStop(0,   'rgba(245,248,252,0.97)')
  ng.addColorStop(0.5, 'rgba(210,215,225,0.93)')
  ng.addColorStop(1,   'rgba(180,184,194,0.90)')
  ctx.fillStyle = ng
  ctx.beginPath()
  ctx.moveTo(-2.2*S, -28*S)
  ctx.bezierCurveTo(-2.2*S, -34*S, -1*S, -40*S, 0, -42*S)
  ctx.bezierCurveTo(1*S, -40*S, 2.2*S, -34*S, 2.2*S, -28*S)
  ctx.closePath(); ctx.fill()
  // Fairing seam line
  ctx.strokeStyle = 'rgba(160,165,175,0.40)'; ctx.lineWidth = 0.5*S
  ctx.beginPath(); ctx.moveTo(0, -42*S); ctx.lineTo(0, -28*S); ctx.stroke()

  // ── Interstage ring ───────────────────────────────────────────────────────
  ctx.fillStyle = 'rgba(140,144,152,0.90)'
  ctx.fillRect(-3.2*S, -16*S, 6.4*S, 2.4*S)

  // ── Stage 1 — main booster (larger diameter) ─────────────────────────────
  const bg1 = ctx.createLinearGradient(-3.5*S, -14*S, 3.5*S, 10*S)
  bg1.addColorStop(0,   'rgba(238,240,246,0.97)')
  bg1.addColorStop(0.4, 'rgba(218,222,230,0.95)')
  bg1.addColorStop(0.8, 'rgba(195,200,210,0.93)')
  bg1.addColorStop(1,   'rgba(170,175,185,0.90)')
  ctx.fillStyle = bg1
  ctx.beginPath()
  ctx.moveTo(-3.5*S, -13.6*S)
  ctx.lineTo( 3.5*S, -13.6*S)
  ctx.lineTo( 3.5*S,  8*S)
  ctx.lineTo(-3.5*S,  8*S)
  ctx.closePath(); ctx.fill()

  // Stage-1 LOX tank ring (subtle blue tint band)
  ctx.fillStyle = 'rgba(180,210,240,0.12)'
  ctx.fillRect(-3.5*S, -6*S, 7*S, 8*S)

  // Black stripe / branding grid lines
  ctx.strokeStyle = 'rgba(40,44,54,0.28)'; ctx.lineWidth = 0.7*S
  ctx.beginPath(); ctx.moveTo(-3.5*S, -4*S); ctx.lineTo(3.5*S, -4*S); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(-3.5*S,  2*S); ctx.lineTo(3.5*S,  2*S); ctx.stroke()

  // ── Engine section + skirt ────────────────────────────────────────────────
  const skirt = ctx.createLinearGradient(-5*S, 8*S, 5*S, 14*S)
  skirt.addColorStop(0, 'rgba(155,158,168,0.92)')
  skirt.addColorStop(1, 'rgba(120,124,134,0.88)')
  ctx.fillStyle = skirt
  ctx.beginPath()
  ctx.moveTo(-3.5*S, 8*S)
  ctx.lineTo( 3.5*S, 8*S)
  ctx.lineTo( 4.5*S, 12*S)
  ctx.lineTo(-4.5*S, 12*S)
  ctx.closePath(); ctx.fill()

  // 3 Merlin engine bells
  ;[-2.2*S, 0, 2.2*S].forEach(ex => {
    const eg = ctx.createRadialGradient(ex, 12*S, 0, ex, 12.5*S, 2*S)
    eg.addColorStop(0, 'rgba(100,104,115,0.95)')
    eg.addColorStop(1, 'rgba(60,62,70,0.90)')
    ctx.fillStyle = eg
    ctx.beginPath(); ctx.ellipse(ex, 12*S, 1.4*S, 1.8*S, 0, 0, Math.PI * 2); ctx.fill()
    // Inner throat glow
    ctx.beginPath(); ctx.arc(ex, 12*S, 0.5*S, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(255,200,80,${flicker * 0.7})`; ctx.fill()
  })

  // ── Grid fins (landing legs — visible during descent) ────────────────────
  ;[[-3.5*S, -10*S], [3.5*S, -10*S]].forEach(([fx, fy]) => {
    const finW = 4.5 * Math.sign(fx)
    ctx.fillStyle = 'rgba(160,165,175,0.75)'
    ctx.beginPath()
    ctx.moveTo(fx, fy); ctx.lineTo(fx + finW, fy - 2*S)
    ctx.lineTo(fx + finW, fy + 2.5*S); ctx.lineTo(fx, fy + 1*S)
    ctx.closePath(); ctx.fill()
    ctx.strokeStyle = 'rgba(100,104,114,0.45)'; ctx.lineWidth = 0.4*S
    // Grid lines on fin
    ctx.beginPath(); ctx.moveTo(fx + finW*0.5, fy - 2*S); ctx.lineTo(fx + finW*0.5, fy + 2.5*S); ctx.stroke()
  })

  // ── Specular highlight on body ────────────────────────────────────────────
  ctx.fillStyle = `rgba(255,255,255,${0.12 * a})`
  ctx.fillRect(2*S, -13*S, 0.7*S, 20*S)

  ctx.restore()
}

// ── Shooting star ─────────────────────────────────────────────────────────────
function drawShootingStar(ctx: CanvasRenderingContext2D, obj: SpaceObject, alpha: number) {
  ctx.save()
  ctx.translate(obj.x, obj.y)
  ctx.rotate(Math.atan2(obj.vy, obj.vx))

  const speed = Math.sqrt(obj.vx * obj.vx + obj.vy * obj.vy)
  const tLen  = 80 + speed * 18

  // Core streak
  const tg = ctx.createLinearGradient(0, 0, -tLen, 0)
  tg.addColorStop(0,    `rgba(255,255,255,${alpha * 0.95})`)
  tg.addColorStop(0.08, `rgba(200,230,255,${alpha * 0.70})`)
  tg.addColorStop(0.4,  `rgba(160,200,255,${alpha * 0.30})`)
  tg.addColorStop(1,    'rgba(120,170,255,0)')
  ctx.fillStyle = tg; ctx.fillRect(-tLen, -0.8, tLen, 1.6)

  // Soft outer glow
  const gg = ctx.createLinearGradient(0, 0, -tLen * 0.6, 0)
  gg.addColorStop(0,   `rgba(200,230,255,${alpha * 0.20})`)
  gg.addColorStop(1,   'rgba(150,200,255,0)')
  ctx.fillStyle = gg; ctx.fillRect(-tLen * 0.6, -3, tLen * 0.6, 6)

  // Head spark
  const hg = ctx.createRadialGradient(0, 0, 0, 0, 0, 4)
  hg.addColorStop(0, `rgba(255,255,255,${alpha})`)
  hg.addColorStop(0.3, `rgba(200,230,255,${alpha * 0.6})`)
  hg.addColorStop(1, 'rgba(150,200,255,0)')
  ctx.fillStyle = hg
  ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill()

  ctx.restore()
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function BackgroundCanvas() {
  const canvasRef  = useRef<HTMLCanvasElement>(null)
  const cStateRef  = useRef<CState>(freshCState(0))

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId: number
    let stars: Star[] = []
    let W = 0, H = 0, frame = 0, lastTime = performance.now(), time = 0

    // Smooth mouse (lerped toward actual cursor for silky parallax)
    let mouseX = -9999,  mouseY = -9999
    let smoothX = -9999, smoothY = -9999

    let scrollProgress = 0

    let grainTile:    HTMLCanvasElement | null = null
    let grainPattern: CanvasPattern    | null  = null

    // Cached static gradients (rebuilt on resize only, never per-frame)
    let cachedBgG:       CanvasGradient | null = null
    let cachedNebs:      CanvasGradient[]      = []
    let cachedMilkyWay:  CanvasGradient[]      = []   // 3 milky-way bands

    // Performance adaptation flags
    let lowPerf      = false   // set once at first init
    let grainOffX    = 0       // film-grain tile offset, updated every 4th frame
    let grainOffY    = 0
    let slowFrameCnt = 0       // adaptive frame-skip counter
    let skipNext     = false   // alternating skip flag

    // Space object pool — max 3 simultaneous; one every ~45 s at 60 fps
    const objects: SpaceObject[] = Array.from({ length: 3 }, () => ({
      type: 'satellite' as const, x: 0, y: 0, vx: 0, vy: 0, speed: 0, angle: 0,
      life: 0, maxLife: 900, active: false, rotAngle: 0, rotSpeed: 0,
      vertices: [], craters: [], flicker: 1,
    }))
    // ~45 s average interval: 2200 + rand(1400) frames at 60 fps
    let nextObjectFrame = 120 + Math.floor(Math.random() * 180) // first one appears quickly

    // ── Detect performance tier once ──────────────────────────────────────────
    lowPerf = (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 2)
    )

    // ── Init ─────────────────────────────────────────────────────────────────

    function init() {
      W = canvas!.width  = window.innerWidth
      H = canvas!.height = window.innerHeight

      // Fewer stars on low-end devices / reduced-motion preference
      stars = initStars(W, H, lowPerf ? 160 : STAR_COUNT)

      if (!grainTile) {
        grainTile    = buildGrainTile()
        grainPattern = ctx!.createPattern(grainTile, 'repeat')
      }

      // Slightly darker, with a faint purple-blue tint in the centre
      cachedBgG = ctx!.createRadialGradient(W*0.5, H*0.28, 0, W*0.5, H*0.28, W*0.92)
      cachedBgG.addColorStop(0,   'rgba(5,5,16,0.96)')
      cachedBgG.addColorStop(0.5, 'rgba(4,3,12,0.98)')
      cachedBgG.addColorStop(1,   'rgba(1,1,7,1.0)')

      const nebDefs = [
        // Original depth clouds
        { x: W*0.16, y: H*0.17, r: W*0.40, c: 'rgba(10,18,52,0.030)' },
        { x: W*0.50, y: H*0.22, r: W*0.50, c: 'rgba(14,8,44,0.022)'  },
        { x: W*0.84, y: H*0.21, r: W*0.36, c: 'rgba(32,6,50,0.020)'  },
        { x: W*0.60, y: H*0.10, r: W*0.44, c: 'rgba(18,28,60,0.016)' },
        // Extra texture clouds — teal/green nebula wisps (match reference images)
        { x: W*0.08, y: H*0.40, r: W*0.32, c: 'rgba(6,28,30,0.034)'  },
        { x: W*0.78, y: H*0.55, r: W*0.28, c: 'rgba(4,22,18,0.028)'  },
        { x: W*0.35, y: H*0.68, r: W*0.38, c: 'rgba(8,20,14,0.024)'  },
        { x: W*0.90, y: H*0.12, r: W*0.22, c: 'rgba(5,18,28,0.032)'  },
        // Faint blue dust arm crossing top-left to center
        { x: W*0.22, y: H*0.08, r: W*0.55, c: 'rgba(10,14,40,0.018)' },
        // Dark rift (light-absorbing cloud lane)
        { x: W*0.50, y: H*0.50, r: W*0.60, c: 'rgba(2,3,8,0.025)'    },
      ]
      cachedNebs = nebDefs.map(({ x, y, r, c }) => {
        const g = ctx!.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, c); g.addColorStop(1, 'transparent')
        return g
      })

      // ── Pre-build Milky Way bands (formerly 3 new gradients every frame) ──
      cachedMilkyWay = Array.from({ length: 3 }, (_, mi) => {
        const mw = ctx!.createLinearGradient(W*0.04, H*0.82, W*0.96, H*0.04)
        mw.addColorStop(0,    'transparent')
        mw.addColorStop(0.42, `rgba(18,24,48,${0.009 + mi * 0.002})`)
        mw.addColorStop(0.58, `rgba(22,30,56,${0.012 + mi * 0.002})`)
        mw.addColorStop(1,    'transparent')
        return mw
      })

    }

    // ── Draw ─────────────────────────────────────────────────────────────────

    function draw(ts: number) {
      if (!ctx) return
      const dt  = Math.min(ts - lastTime, 64)  // cap dt to avoid spiral on tab-hidden
      lastTime  = ts
      const dtN = dt / 16.667
      time     += dt
      frame    ++

      // ── Adaptive frame-skip: if device consistently misses 30fps, render ──
      // every other frame instead of flooding the thread.                     ──
      if (time > 5000) {  // ignore noisy startup period
        if (dt > 30) slowFrameCnt = Math.min(slowFrameCnt + 1, 20)
        else if (dt < 20) slowFrameCnt = Math.max(slowFrameCnt - 1, 0)
      }
      if (slowFrameCnt >= 15) {
        skipNext = !skipNext
        if (skipNext) { rafId = requestAnimationFrame(draw); return }
      }

      // ── Page-reveal: stars materialise from darkness over first 3.4 s ────
      const pageReveal = Math.min(time / 3400, 1)

      updateCState(cStateRef.current, dt)

      // Smooth mouse with lerp — low factor = elegant, slow drift
      if (mouseX > -9000) {
        if (smoothX < -9000) { smoothX = mouseX; smoothY = mouseY }
        smoothX += (mouseX - smoothX) * 0.022 * dtN
        smoothY += (mouseY - smoothY) * 0.022 * dtN
      }

      // ── Background — dark space with subtle purple/blue cast ───────────────
      ctx.fillStyle = '#010109'; ctx.fillRect(0, 0, W, H)
      if (cachedBgG) { ctx.fillStyle = cachedBgG; ctx.fillRect(0, 0, W, H) }

      // Milky Way — pre-cached, no per-frame allocation
      cachedMilkyWay.forEach(mw => { ctx.fillStyle = mw; ctx.fillRect(0, 0, W, H) })
      cachedNebs.forEach(g => { ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) })

      // ── Stars (3 depth planes + smooth parallax) ─────────────────────────
      const smx = smoothX > -9000 ? smoothX : W * 0.5
      const smy = smoothY > -9000 ? smoothY : H * 0.5
      const TAU = Math.PI * 2

      stars.forEach(star => {
        const pm  = PLANE_PAR[star.plane]
        const sx  = star.bx + (smx - W * 0.5) * pm
        const sy  = star.by + (smy - H * 0.5) * pm

        const twinkle = Math.sin(time * star.twinkleSpeed + star.twinklePhase)
                        * PLANE_TWINKLE[star.plane]

        // Squared-distance hover — avoids sqrt unless star is within 160 px;
        // also skips entirely when mouse is off-screen (mouseX = -9999).
        if (mouseX > -9000) {
          const hdx = mouseX - sx, hdy = mouseY - sy
          const dSq = hdx * hdx + hdy * hdy
          if (dSq < 25600) {          // 160² = 25600
            const t = 1 - Math.sqrt(dSq) / 160
            star.hoverBright = Math.min(1, star.hoverBright + t * t * t * 0.18 * dtN)
          } else if (star.hoverBright > 0) {
            star.hoverBright = Math.max(0, star.hoverBright - 0.07 * dtN)
          }
        } else if (star.hoverBright > 0) {
          star.hoverBright = Math.max(0, star.hoverBright - 0.07 * dtN)
        }

        const scrollBoost = scrollProgress > star.revealThreshold ? 0.28 : 0
        let alpha = star.baseAlpha + twinkle + star.hoverBright * 0.65 + scrollBoost

        // Stars without scroll-unlock are still faintly visible (not invisible)
        if (star.revealThreshold > 0 && scrollProgress < star.revealThreshold && star.hoverBright < 0.05) {
          alpha *= 0.16
        }

        // Universe materialises from darkness on page load
        alpha *= pageReveal

        if (alpha < 0.006) return

        // Glow pass — skipped in low-perf mode; threshold raised to 0.45
        // (roughly halves glow draw calls vs the old 0.25 threshold).
        if (!lowPerf && star.r > PLANE_GLOW[star.plane] && alpha > 0.45) {
          const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, star.r * 4.5)
          g.addColorStop(0, `rgba(${star.colorStr},${alpha * 0.34})`)
          g.addColorStop(1, 'rgba(0,0,0,0)')
          ctx.beginPath(); ctx.arc(sx, sy, star.r * 4.5, 0, TAU)
          ctx.fillStyle = g; ctx.fill()
        }
        ctx.beginPath(); ctx.arc(sx, sy, star.r, 0, TAU)
        ctx.fillStyle = `rgba(${star.colorStr},${Math.min(alpha, 1)})`
        ctx.fill()
      })

      // ── Constellations — plane 0 parallax ────────────────────────────────
      drawCState(ctx, cStateRef.current, W, H, smx, smy)

      // ── Space objects ─────────────────────────────────────────────────────
      if (frame >= nextObjectFrame) {
        const slot = objects.find(o => !o.active)
        if (slot) {
          Object.assign(slot, spawnObject(W, H))
          nextObjectFrame = frame + 2200 + Math.floor(Math.random() * 1400)
        }
      }

      for (const obj of objects) {
        if (!obj.active) continue
        obj.x        += obj.vx * dtN
        obj.y        += obj.vy * dtN
        obj.life     += dtN
        if (obj.type === 'debris') obj.rotAngle += obj.rotSpeed * dtN

        const p     = obj.life / obj.maxLife
        const isStar = obj.type === 'shooting_star'
        // Shooting stars fade fast; regular objects use wider envelope
        const alpha = isStar
          ? smoothstep(0, 0.06, p) * (1 - smoothstep(0.75, 1.0, p))
          : smoothstep(0, 0.08, p) * (1 - smoothstep(0.88, 1.0, p))

        // Retire when faded or well off-screen
        if (alpha <= 0.01 || obj.x > W + 400 || obj.x < -400 || obj.y > H + 300) {
          obj.active = false; continue
        }

        obj.flicker = 0.72 + Math.random() * 0.28

        if      (obj.type === 'satellite')    drawSatellite(ctx, obj, alpha)
        else if (obj.type === 'debris')       drawDebris(ctx, obj, alpha)
        else if (obj.type === 'shooting_star') drawShootingStar(ctx, obj, alpha)
        else                                  drawRocket(ctx, obj, alpha, obj.flicker)
      }

      // ── Film grain — tile offset updated every 4th frame (~15fps shift) ────
      // Keeps the noise effect while cutting GPU texture-cache pressure 75 %.
      if (grainPattern) {
        if (frame % 4 === 0) { grainOffX = Math.random() * 128; grainOffY = Math.random() * 128 }
        ctx.save()
        ctx.translate(grainOffX, grainOffY)
        ctx.fillStyle   = grainPattern
        ctx.globalAlpha = 0.022
        ctx.globalCompositeOperation = 'luminosity'
        ctx.fillRect(-grainOffX, -grainOffY, W + 128, H + 128)
        ctx.globalAlpha = 1
        ctx.globalCompositeOperation = 'source-over'
        ctx.restore()
      }

      rafId = requestAnimationFrame(draw)
    }

    // ── Listeners ─────────────────────────────────────────────────────────────

    const onMouse    = (e: MouseEvent) => { mouseX = e.clientX; mouseY = e.clientY }
    const onMouseOut = ()              => { mouseX = -9999;     mouseY = -9999     }
    const onScroll   = ()              => {
      const max = document.body.scrollHeight - window.innerHeight
      scrollProgress = max > 0 ? Math.min(window.scrollY / max, 1) : 0
    }
    let resizeTimer: ReturnType<typeof setTimeout>
    const onResize = () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(init, 150) }

    // Pause RAF when tab is hidden — zero GPU cost in background tabs
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId)
      } else {
        lastTime = performance.now()   // reset to avoid a huge dt spike on resume
        rafId    = requestAnimationFrame(draw)
      }
    }

    window.addEventListener('mousemove',  onMouse)
    window.addEventListener('mouseleave', onMouseOut)
    window.addEventListener('scroll',     onScroll, { passive: true })
    window.addEventListener('resize',     onResize)
    document.addEventListener('visibilitychange', onVisibility)

    init()
    rafId = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('mousemove',  onMouse)
      window.removeEventListener('mouseleave', onMouseOut)
      window.removeEventListener('scroll',     onScroll)
      window.removeEventListener('resize',     onResize)
      document.removeEventListener('visibilitychange', onVisibility)
      clearTimeout(resizeTimer)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-0 pointer-events-none"
      style={{ willChange: 'transform' }}
    />
  )
}
