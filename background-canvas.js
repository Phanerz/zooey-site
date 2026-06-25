/**
 * background-canvas.js
 * Standalone vanilla JS port of BackgroundCanvas.tsx
 * Wraps all rendering logic in an IIFE exposing init() and destroy().
 *
 * Usage:
 *   BACKGROUND.init()    // creates canvas, starts animation
 *   BACKGROUND.destroy() // tears down canvas + listeners
 */

const BACKGROUND = (() => {
  'use strict'

  // ── Star depth planes ─────────────────────────────────────────────────────

  const STAR_COUNT    = 420
  const PLANE_PAR     = [0.005, 0.015, 0.040]  // cinematic, slow-drift parallax
  const PLANE_R_MIN   = [0.18,  0.40,  0.75]
  const PLANE_R_MAX   = [0.80,  1.30,  1.80]
  const PLANE_A_SCL   = [0.64,  0.86,  1.00]
  const PLANE_TWINKLE = [0.08,  0.14,  0.22]
  const PLANE_GLOW    = [Infinity, 1.0, 0.9]

  const COLORS = [
    [212, 220, 228],  // white-grey  70 %
    [168, 188, 212],  // ice blue    16 %
    [192, 178, 212],  // pale violet 10 %
    [218, 176, 168],  // dusty rose   4 %
  ]

  function pickColor() {
    const r = Math.random()
    if (r < 0.70) return COLORS[0]
    if (r < 0.86) return COLORS[1]
    if (r < 0.96) return COLORS[2]
    return COLORS[3]
  }

  function pickPlane() {
    const r = Math.random()
    if (r < 0.45) return 0
    if (r < 0.80) return 1
    return 2
  }

  function initStars(W, H, count) {
    if (count === undefined) count = STAR_COUNT
    return Array.from({ length: count }, function () {
      const plane    = pickPlane()
      const alwaysOn = Math.random() < 0.55
      const r        = PLANE_R_MIN[plane] + Math.random() * (PLANE_R_MAX[plane] - PLANE_R_MIN[plane])
      const color    = pickColor()
      return {
        bx: Math.random() * W,
        by: Math.random() * H * 0.74,
        plane: plane,
        r: r,
        baseAlpha:        (Math.random() * 0.42 + 0.09) * PLANE_A_SCL[plane],
        color: color,
        colorStr:         color[0] + ',' + color[1] + ',' + color[2],
        twinkleSpeed:     0.0006 + Math.random() * 0.0024,
        twinklePhase:     Math.random() * Math.PI * 2,
        hoverBright:      0,
        revealThreshold:  alwaysOn ? 0 : 0.18 + Math.random() * 0.77,
      }
    })
  }

  // ── Grain tile ────────────────────────────────────────────────────────────

  function buildGrainTile() {
    const gc = document.createElement('canvas')
    gc.width = gc.height = 256
    const gctx = gc.getContext('2d')
    const id   = gctx.createImageData(256, 256)
    for (var i = 0; i < id.data.length; i += 4) {
      var v = Math.floor(Math.random() * 255)
      id.data[i] = id.data[i+1] = id.data[i+2] = v
      id.data[i+3] = 6
    }
    gctx.putImageData(id, 0, 0)
    return gc
  }

  // ── Constellation data ────────────────────────────────────────────────────

  // Constellation shapes defined in a 0-1 local coordinate space.
  // The placement zone (left/center-left/center/center-right/right) is set per-cycle.
  var CONSTELLATIONS = [
    {
      name: 'CANCER',
      stars: [
        { lx: 0.15, ly: 0.08, r: 1.1 },  // ι — top-left
        { lx: 0.35, ly: 0.28, r: 1.0 },  // γ — upper-mid
        { lx: 0.50, ly: 0.48, r: 1.3 },  // δ — center junction
        { lx: 0.90, ly: 0.52, r: 1.1 },  // α — right
        { lx: 0.42, ly: 0.85, r: 1.5 },  // β — bottom (brightest)
      ],
      lines: [
        { from: 0, to: 1 }, { from: 1, to: 2 }, { from: 2, to: 3 },
        { from: 2, to: 4 },
      ],
      peripheral: [
        { lx: 0.05, ly: 0.02, r: 0.4 }, { lx: 0.95, ly: 0.45, r: 0.35 },
        { lx: 0.30, ly: 0.92, r: 0.45 }, { lx: 0.72, ly: 0.38, r: 0.3 },
        { lx: 0.60, ly: 0.12, r: 0.35 },
      ],
    },
    {
      name: 'LIBRA',
      // Triangle top (apex + left + right corners) with extra star on the base,
      // two lines descending to a bottom bar, dangling tail. 11 stars total.
      stars: [
        { lx: 0.50, ly: 0.00, r: 1.5 },  // 0: top apex — brightest
        { lx: 0.08, ly: 0.28, r: 1.2 },  // 1: upper-left corner
        { lx: 0.92, ly: 0.24, r: 1.4 },  // 2: upper-right corner (~3° tilt)
        { lx: 0.50, ly: 0.27, r: 1.0 },  // 3: extra star on triangle base
        { lx: 0.14, ly: 0.50, r: 1.1 },  // 4: mid-left
        { lx: 0.86, ly: 0.47, r: 1.3 },  // 5: mid-right (bright)
        { lx: 0.22, ly: 0.72, r: 1.0 },  // 6: lower-left (slants right)
        { lx: 0.78, ly: 0.70, r: 1.1 },  // 7: lower-right (slants right)
        { lx: 0.30, ly: 0.86, r: 0.9 },  // 8: left dangle (slants right)
        { lx: 0.36, ly: 0.95, r: 0.8 },  // 9: left tail end
        { lx: 0.84, ly: 0.84, r: 0.9 },  // 10: right extra star (slants right)
      ],
      lines: [
        { from: 0, to: 1 }, { from: 0, to: 2 },  // triangle sides
        { from: 1, to: 3 }, { from: 3, to: 2 },  // triangle base with extra star
        { from: 1, to: 4 }, { from: 2, to: 5 },  // descending from corners
        { from: 4, to: 6 }, { from: 5, to: 7 },  // continue down (separate, no bar)
        { from: 6, to: 8 }, { from: 8, to: 9 },  // left dangle
        { from: 7, to: 10 },                       // right extra star
      ],
      peripheral: [
        { lx: 0.35, ly: 0.12, r: 0.35 },
      ],
    },
    {
      name: 'SAGITTARIUS',
      // Manually traced from reference image — "The Teapot" shape
      stars: [
        // Arrow head (top-left zigzag)
        { lx: 0.13, ly: 0.19, r: 0.8 },  // 0: arrow left (lower)
        { lx: 0.20, ly: 0.13, r: 0.8 },  // 1: arrow peak (upper)
        { lx: 0.25, ly: 0.19, r: 0.9 },  // 2: arrow right (lower)
        // Central junction (arrow connects here)
        { lx: 0.32, ly: 0.30, r: 1.1 },  // 3: main junction
        // Upper body going right
        { lx: 0.42, ly: 0.26, r: 1.0 },  // 4: body star 1
        { lx: 0.52, ly: 0.15, r: 1.0 },  // 5: body star 2 (rising)
        // Top + upper-right arm
        { lx: 0.62, ly: 0.08, r: 1.1 },  // 6: top of constellation
        { lx: 0.72, ly: 0.05, r: 1.0 },  // 7: upper-right arm
        // Right branch (from body, going right then down)
        { lx: 0.80, ly: 0.13, r: 0.9 },  // 8: right branch top
        { lx: 0.88, ly: 0.22, r: 0.8 },  // 9: right branch corner
        { lx: 0.84, ly: 0.32, r: 0.8 },  // 10: right branch bottom
        // Bow (left side, long diagonal down from junction)
        { lx: 0.08, ly: 0.48, r: 1.0 },  // 11: bow left
        { lx: 0.04, ly: 0.58, r: 0.9 },  // 12: bow tip
        // Lower legs (descend from body star 4)
        { lx: 0.35, ly: 0.52, r: 1.0 },  // 13: upper leg junction
        { lx: 0.25, ly: 0.68, r: 0.9 },  // 14: knee
        // Two feet (V-shape at bottom)
        { lx: 0.16, ly: 0.82, r: 0.8 },  // 15: left foot
        { lx: 0.30, ly: 0.80, r: 0.8 },  // 16: right foot
      ],
      lines: [
        // Arrow head
        { from: 0, to: 1 }, { from: 1, to: 2 },
        // Arrow to junction
        { from: 2, to: 3 },
        // Upper body (junction → right)
        { from: 3, to: 4 }, { from: 4, to: 5 }, { from: 5, to: 6 },
        // Upper-right arm
        { from: 6, to: 7 },
        // Right branch (from upper body, going right then down)
        { from: 5, to: 8 }, { from: 8, to: 9 }, { from: 9, to: 10 },
        // Bow (junction → far left)
        { from: 3, to: 11 }, { from: 11, to: 12 },
        // Legs (body → down)
        { from: 4, to: 13 }, { from: 13, to: 14 },
        // Feet (V-split)
        { from: 14, to: 15 }, { from: 14, to: 16 },
      ],
      peripheral: [
        { lx: 0.06, ly: 0.12, r: 0.3 }, { lx: 0.45, ly: 0.04, r: 0.3 },
        { lx: 0.92, ly: 0.10, r: 0.3 }, { lx: 0.10, ly: 0.70, r: 0.3 },
      ],
    },
  ]

  // Random placement each cycle: X across full width, Y varies, size varies, rotation varies
  var lastZoneX = -1  // track last X region to avoid repeating same area

  function randomZone() {
    // Pick X region: 0=left, 1=center-left, 2=center, 3=center-right, 4=right
    var regions = [0.02, 0.18, 0.36, 0.54, 0.72]
    var pick
    do { pick = Math.floor(Math.random() * regions.length) } while (pick === lastZoneX)
    lastZoneX = pick

    var baseX = regions[pick] + (Math.random() - 0.5) * 0.06
    var baseY = 0.02 + Math.random() * 0.25  // random vertical offset
    var scale = 0.20 + Math.random() * 0.10  // random size (0.20–0.30)
    var rot = (Math.random() - 0.5) * 0.18   // random rotation ±~5 degrees in radians

    return {
      ox: Math.max(0.01, Math.min(baseX, 0.78)),
      oy: baseY,
      w: scale,
      h: scale * (1.1 + Math.random() * 0.3),  // slightly taller than wide
      rot: rot,
    }
  }

  // ── Constellation state ───────────────────────────────────────────────────

  var REVEAL_MS = 3200, HOLD_MS = 5000, FADE_MS = 2000

  function freshCState(idx) {
    var c = CONSTELLATIONS[idx]
    var z = randomZone()
    return {
      idx: idx, phase: 'reveal', progress: 0,
      zone: z,
      starP: new Array(c.stars.length).fill(0),
      lineP: new Array(c.lines.length).fill(0),
      periP: new Array(c.peripheral.length).fill(0),
    }
  }

  function updateCState(s, dt) {
    var c = CONSTELLATIONS[s.idx]
    if (s.phase === 'reveal') {
      s.progress = Math.min(s.progress + dt / REVEAL_MS, 1)
      c.stars.forEach(function (_, i) {
        var t = (i / c.stars.length) * 0.65
        if (s.progress > t) s.starP[i] = Math.min((s.progress - t) / 0.30, 1)
      })
      c.lines.forEach(function (_, i) {
        var t = 0.22 + (i / c.lines.length) * 0.58
        if (s.progress > t) s.lineP[i] = Math.min((s.progress - t) / 0.20, 1)
      })
      c.peripheral.forEach(function (_, i) {
        var t = 0.62 + (i / c.peripheral.length) * 0.32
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
      if (s.progress >= 1) {
        var next = freshCState((s.idx + 1) % CONSTELLATIONS.length)
        s.idx = next.idx; s.phase = next.phase; s.progress = next.progress
        s.zone = next.zone
        s.starP = next.starP; s.lineP = next.lineP; s.periP = next.periP
      }
    }
  }

  function drawCState(ctx, s, W, H, smx, smy) {
    var c    = CONSTELLATIONS[s.idx]
    var z    = s.zone
    var fade  = s.phase === 'fade' ? 1 - s.progress : 1
    var intro = s.phase === 'reveal' && s.progress < 0.06 ? s.progress / 0.06 : 1
    var gA   = fade * intro

    // Parallax offset (rides the mid star layer for visible drift)
    var px = (smx - W * 0.5) * PLANE_PAR[1]
    var py = (smy - H * 0.5) * PLANE_PAR[1]

    // Center of the constellation zone (rotation pivot)
    var cx = (z.ox + z.w * 0.5) * W + px
    var cy = (z.oy + z.h * 0.5) * H + py
    var cosR = Math.cos(z.rot), sinR = Math.sin(z.rot)

    // Map local coords to screen with rotation around zone center
    function sxy(lx, ly) {
      var rx = (z.ox + lx * z.w) * W + px
      var ry = (z.oy + ly * z.h) * H + py
      return [
        cx + (rx - cx) * cosR - (ry - cy) * sinR,
        cy + (rx - cx) * sinR + (ry - cy) * cosR,
      ]
    }

    // ── Lines: thin white glow, photographic ──
    c.lines.forEach(function (ln, i) {
      var p = s.lineP[i] * gA
      if (p <= 0) return
      var p1 = sxy(c.stars[ln.from].lx, c.stars[ln.from].ly)
      var p2 = sxy(c.stars[ln.to].lx,   c.stars[ln.to].ly)
      var x1 = p1[0], y1 = p1[1], x2 = p2[0], y2 = p2[1]
      var mx = x1 + (x2 - x1) * p, my = y1 + (y2 - y1) * p
      ctx.save()
      // Soft wide glow
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(mx, my)
      ctx.strokeStyle = 'rgba(180,210,255,' + (0.06 * gA) + ')'
      ctx.lineWidth = 3.5; ctx.stroke()
      // White glow
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(mx, my)
      ctx.strokeStyle = 'rgba(230,242,255,' + (0.18 * gA) + ')'
      ctx.lineWidth = 1.2; ctx.stroke()
      // Hot white core
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(mx, my)
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 * gA) + ')'
      ctx.lineWidth = 0.4; ctx.stroke()
      ctx.restore()
    })

    // ── Stars: photographic blue-white bloom ──
    c.stars.forEach(function (star, i) {
      var a = s.starP[i] * gA
      if (a <= 0) return
      var sp = sxy(star.lx, star.ly); var x = sp[0], y = sp[1]
      var R = star.r

      // Large blue-tinted bloom (like overexposed photo)
      var g1 = ctx.createRadialGradient(x, y, 0, x, y, R * 22)
      g1.addColorStop(0,    'rgba(160,195,255,' + (0.14 * a) + ')')
      g1.addColorStop(0.15, 'rgba(140,180,250,' + (0.08 * a) + ')')
      g1.addColorStop(0.4,  'rgba(120,160,240,' + (0.03 * a) + ')')
      g1.addColorStop(1,    'rgba(100,140,220,0)')
      ctx.beginPath(); ctx.arc(x, y, R * 22, 0, Math.PI * 2)
      ctx.fillStyle = g1; ctx.fill()

      // Mid blue-white halo
      var g2 = ctx.createRadialGradient(x, y, 0, x, y, R * 8)
      g2.addColorStop(0,   'rgba(210,230,255,' + (0.30 * a) + ')')
      g2.addColorStop(0.3, 'rgba(190,215,250,' + (0.15 * a) + ')')
      g2.addColorStop(0.7, 'rgba(170,200,245,' + (0.04 * a) + ')')
      g2.addColorStop(1,   'rgba(150,185,240,0)')
      ctx.beginPath(); ctx.arc(x, y, R * 8, 0, Math.PI * 2)
      ctx.fillStyle = g2; ctx.fill()

      // Tight white inner glow
      var g3 = ctx.createRadialGradient(x, y, 0, x, y, R * 3)
      g3.addColorStop(0,   'rgba(245,250,255,' + (0.60 * a) + ')')
      g3.addColorStop(0.4, 'rgba(230,240,255,' + (0.25 * a) + ')')
      g3.addColorStop(1,   'rgba(210,225,250,0)')
      ctx.beginPath(); ctx.arc(x, y, R * 3, 0, Math.PI * 2)
      ctx.fillStyle = g3; ctx.fill()

      // Diffraction cross (faint, long, tapered)
      ctx.save()
      for (var si = 0; si < 4; si++) {
        var ang = si * Math.PI / 2
        var sLen = R * 12
        var gS = ctx.createLinearGradient(x, y,
          x + Math.cos(ang) * sLen, y + Math.sin(ang) * sLen)
        gS.addColorStop(0,   'rgba(220,235,255,' + (0.22 * a) + ')')
        gS.addColorStop(0.3, 'rgba(200,220,250,' + (0.08 * a) + ')')
        gS.addColorStop(1,   'rgba(180,205,245,0)')
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + Math.cos(ang) * sLen, y + Math.sin(ang) * sLen)
        ctx.strokeStyle = gS; ctx.lineWidth = 0.4; ctx.stroke()
        // Opposite direction
        var gS2 = ctx.createLinearGradient(x, y,
          x - Math.cos(ang) * sLen, y - Math.sin(ang) * sLen)
        gS2.addColorStop(0,   'rgba(220,235,255,' + (0.22 * a) + ')')
        gS2.addColorStop(0.3, 'rgba(200,220,250,' + (0.08 * a) + ')')
        gS2.addColorStop(1,   'rgba(180,205,245,0)')
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x - Math.cos(ang) * sLen, y - Math.sin(ang) * sLen)
        ctx.strokeStyle = gS2; ctx.lineWidth = 0.4; ctx.stroke()
      }
      ctx.restore()

      // White-hot core
      ctx.beginPath(); ctx.arc(x, y, R * 0.8, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,255,255,' + a + ')'; ctx.fill()
    })

    // ── Peripheral: small photographic dots ──
    c.peripheral.forEach(function (star, i) {
      var a = s.periP[i] * gA * 0.55
      if (a <= 0) return
      var sp = sxy(star.lx, star.ly); var x = sp[0], y = sp[1]
      var R = star.r
      // Soft bloom
      var g = ctx.createRadialGradient(x, y, 0, x, y, R * 8)
      g.addColorStop(0,   'rgba(190,215,250,' + (0.18 * a) + ')')
      g.addColorStop(0.4, 'rgba(160,195,240,' + (0.05 * a) + ')')
      g.addColorStop(1,   'rgba(140,175,230,0)')
      ctx.beginPath(); ctx.arc(x, y, R * 8, 0, Math.PI * 2)
      ctx.fillStyle = g; ctx.fill()
      // Core
      ctx.beginPath(); ctx.arc(x, y, R * 0.6, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(235,245,255,' + (a * 0.7) + ')'; ctx.fill()
    })
  }

  // ── Space object helpers ──────────────────────────────────────────────────

  function smoothstep(lo, hi, t) {
    var x = Math.max(0, Math.min(1, (t - lo) / (hi - lo)))
    return x * x * (3 - 2 * x)
  }

  function makeDebrisVerts() {
    var n     = 6 + Math.floor(Math.random() * 3)
    var verts = []
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2
      var r = 5 + Math.random() * 4
      verts.push([
        Math.cos(a) * r * (0.6 + Math.random() * 0.8),
        Math.sin(a) * r * (0.6 + Math.random() * 0.8),
      ])
    }
    return verts
  }

  function makeDebrisCraters() {
    var n = 2 + Math.floor(Math.random() * 2)
    var craters = []
    for (var i = 0; i < n; i++) {
      craters.push({
        cx: (Math.random() - 0.5) * 6,
        cy: (Math.random() - 0.5) * 6,
        r:  0.8 + Math.random() * 0.6,
      })
    }
    return craters
  }

  function spawnObject(W, H) {
    // Always spawn at a visible position on screen, not off-screen
    var margin = 80
    var x = margin + Math.random() * (W - margin * 2)
    var y = margin + Math.random() * (H * 0.75)   // upper 75 % of screen

    // Angle: generally moving right and slightly downward
    var angle = (Math.random() - 0.5) * 0.9 + 0.15

    var roll  = Math.random()
    var type =
      roll < 0.30 ? 'satellite'
      : roll < 0.55 ? 'rocket'
      : roll < 0.75 ? 'debris'
      : 'shooting_star'

    var isStar   = type === 'shooting_star'
    var isDebris = type === 'debris'
    var speed    = isStar ? 4.5 + Math.random() * 3.5 : 0.4 + Math.random() * 0.7

    return {
      type: type, x: x, y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed * 0.35,
      speed: speed, angle: angle,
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

  // ── Space object draw functions ───────────────────────────────────────────

  // ── Ultra-realistic ISS-style satellite ───────────────────────────────────
  function drawSatellite(ctx, obj, alpha) {
    ctx.save()
    ctx.translate(obj.x, obj.y)
    ctx.rotate(obj.angle)
    // No globalAlpha -- all colours carry alpha directly to avoid double-fade

    var S = 2.2   // overall scale factor
    var a = alpha

    // ── Ion/engine glow trail ──────────────────────────────────────────────
    var tLen = (55 + obj.speed * 14) * S
    var tg   = ctx.createLinearGradient(0, 0, -tLen, 0)
    tg.addColorStop(0,   'rgba(120,200,255,' + (a * 0.18) + ')')
    tg.addColorStop(0.4, 'rgba(80,160,255,' + (a * 0.08) + ')')
    tg.addColorStop(1,   'rgba(40,120,255,0)')
    ctx.fillStyle = tg; ctx.fillRect(-tLen, -S * 0.8, tLen, S * 1.6)

    // ── Central truss (main structural backbone) ───────────────────────────
    ctx.fillStyle = 'rgba(195,200,210,0.92)'
    ctx.fillRect(-28*S, -1.1*S, 56*S, 2.2*S)           // long horizontal truss
    ctx.fillStyle = 'rgba(170,176,186,0.85)'
    ctx.fillRect(-4*S, -4*S, 8*S, 8*S)                  // centre node

    // ── Port solar array wing ──────────────────────────────────────────────
    //    Four panels in a 2x2 arrangement, left side
    var panelW = 14*S, panelH = 5.5*S, panelGap = 1.2*S
    var leftOff = [-28*S - panelGap - panelW*2, -28*S - panelGap - panelW]
    leftOff.forEach(function (ox, col) {
      for (var row = 0; row < 2; row++) {
        var oy = (row === 0 ? -(panelH + panelGap * 0.5) : panelGap * 0.5)
        // Panel backing
        var pg = ctx.createLinearGradient(ox, oy, ox + panelW, oy + panelH)
        pg.addColorStop(0,   'rgba(18,36,100,0.95)')
        pg.addColorStop(0.5, 'rgba(28,58,148,0.90)')
        pg.addColorStop(1,   'rgba(22,44,120,0.95)')
        ctx.fillStyle = pg
        ctx.fillRect(ox, oy, panelW, panelH)
        // Cell grid
        ctx.strokeStyle = 'rgba(60,100,200,0.55)'; ctx.lineWidth = 0.5
        for (var ci = 1; ci < 7; ci++) {
          var gx = ox + ci * (panelW / 7)
          ctx.beginPath(); ctx.moveTo(gx, oy); ctx.lineTo(gx, oy + panelH); ctx.stroke()
        }
        ctx.beginPath(); ctx.moveTo(ox, oy + panelH * 0.5); ctx.lineTo(ox + panelW, oy + panelH * 0.5); ctx.stroke()
        // Reflective sheen
        ctx.fillStyle = 'rgba(80,140,255,' + (0.06 + col * 0.02) + ')'
        ctx.fillRect(ox, oy, panelW * 0.3, panelH)
      }
    })

    // ── Starboard solar array wing (mirror) ────────────────────────────────
    var rightOff = [28*S + panelGap, 28*S + panelGap + panelW + panelGap]
    rightOff.forEach(function (ox, col) {
      for (var row = 0; row < 2; row++) {
        var oy = (row === 0 ? -(panelH + panelGap * 0.5) : panelGap * 0.5)
        var pg = ctx.createLinearGradient(ox, oy, ox + panelW, oy + panelH)
        pg.addColorStop(0, 'rgba(22,44,120,0.95)')
        pg.addColorStop(0.5, 'rgba(28,58,148,0.90)')
        pg.addColorStop(1, 'rgba(18,36,100,0.95)')
        ctx.fillStyle = pg; ctx.fillRect(ox, oy, panelW, panelH)
        ctx.strokeStyle = 'rgba(60,100,200,0.55)'; ctx.lineWidth = 0.5
        for (var ci = 1; ci < 7; ci++) {
          var gx = ox + ci * (panelW / 7)
          ctx.beginPath(); ctx.moveTo(gx, oy); ctx.lineTo(gx, oy + panelH); ctx.stroke()
        }
        ctx.beginPath(); ctx.moveTo(ox, oy + panelH * 0.5); ctx.lineTo(ox + panelW, oy + panelH * 0.5); ctx.stroke()
        ctx.fillStyle = 'rgba(80,140,255,' + (0.06 + col * 0.02) + ')'
        ctx.fillRect(ox + panelW * 0.7, oy, panelW * 0.3, panelH)
      }
    })

    // ── Pressurised habitat modules (centre stack) ─────────────────────────
    var modDefs = [
      { x: -18*S, y: -3.5*S, w: 8*S, h: 7*S, r: 180, g: 180, b: 185 },  // lab
      { x: -10*S, y: -3.8*S, w: 8*S, h: 7.6*S, r: 210, g: 212, b: 218 }, // node
      { x:  -2*S, y: -4*S,   w: 8*S, h: 8*S,   r: 200, g: 204, b: 210 }, // core
      { x:   6*S, y: -3.5*S, w: 8*S, h: 7*S,   r: 185, g: 188, b: 194 }, // hab
      { x:  14*S, y: -3*S,   w: 6*S, h: 6*S,   r: 175, g: 178, b: 184 }, // airlock
    ]
    modDefs.forEach(function (m) {
      var mg = ctx.createLinearGradient(m.x, m.y, m.x + m.w, m.y + m.h)
      mg.addColorStop(0, 'rgba(' + (m.r + 20) + ',' + (m.g + 20) + ',' + (m.b + 20) + ',0.96)')
      mg.addColorStop(0.6, 'rgba(' + m.r + ',' + m.g + ',' + m.b + ',0.92)')
      mg.addColorStop(1, 'rgba(' + (m.r - 30) + ',' + (m.g - 30) + ',' + (m.b - 30) + ',0.88)')
      ctx.fillStyle = mg
      // Rounded rect
      var rad = S * 1.2
      ctx.beginPath()
      ctx.moveTo(m.x + rad, m.y)
      ctx.lineTo(m.x + m.w - rad, m.y); ctx.quadraticCurveTo(m.x + m.w, m.y, m.x + m.w, m.y + rad)
      ctx.lineTo(m.x + m.w, m.y + m.h - rad); ctx.quadraticCurveTo(m.x + m.w, m.y + m.h, m.x + m.w - rad, m.y + m.h)
      ctx.lineTo(m.x + rad, m.y + m.h); ctx.quadraticCurveTo(m.x, m.y + m.h, m.x, m.y + m.h - rad)
      ctx.lineTo(m.x, m.y + rad); ctx.quadraticCurveTo(m.x, m.y, m.x + rad, m.y)
      ctx.closePath(); ctx.fill()
      // Module window
      ctx.beginPath(); ctx.arc(m.x + m.w * 0.5, m.y + m.h * 0.5, S * 1.1, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(100,180,255,0.55)'; ctx.fill()
      ctx.strokeStyle = 'rgba(220,226,235,0.40)'; ctx.lineWidth = 0.6; ctx.stroke()
      // Seam lines
      ctx.strokeStyle = 'rgba(140,145,155,0.35)'; ctx.lineWidth = 0.5
      ctx.beginPath(); ctx.moveTo(m.x, m.y + m.h * 0.33); ctx.lineTo(m.x + m.w, m.y + m.h * 0.33); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(m.x, m.y + m.h * 0.66); ctx.lineTo(m.x + m.w, m.y + m.h * 0.66); ctx.stroke()
    })

    // ── Antenna dishes ─────────────────────────────────────────────────────
    var dishes = [{ bx: 2*S, by: -7*S }, { bx: -8*S, by: -8*S }]
    dishes.forEach(function (d) {
      ctx.strokeStyle = 'rgba(200,210,220,0.70)'; ctx.lineWidth = 0.6
      ctx.beginPath(); ctx.moveTo(d.bx, d.by); ctx.lineTo(d.bx, d.by - 3*S); ctx.stroke()
      ctx.beginPath(); ctx.ellipse(d.bx, d.by - 3*S, 2.5*S, 1.2*S, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(210,218,228,0.82)'; ctx.fill(); ctx.stroke()
    })

    // ── Specular glint on truss ────────────────────────────────────────────
    ctx.fillStyle = 'rgba(255,255,255,' + (0.18 * a) + ')'
    ctx.fillRect(-25*S, -S * 0.3, 4*S, S * 0.6)

    ctx.restore()
  }

  function drawDebris(ctx, obj, alpha) {
    ctx.save()
    ctx.translate(obj.x, obj.y)
    ctx.rotate(obj.rotAngle)
    var a = alpha  // all colours carry alpha directly

    // Short trail
    if (obj.vertices.length >= 3) {
      var tLen = 12
      var tg = ctx.createLinearGradient(0, 0, -Math.cos(obj.angle) * tLen, -Math.sin(obj.angle) * tLen)
      tg.addColorStop(0, 'rgba(160,150,140,' + (a * 0.18) + ')')
      tg.addColorStop(1, 'rgba(160,150,140,0)')
      ctx.fillStyle = tg
      ctx.fillRect(-tLen * 0.5, -1, tLen, 2)
    }

    // Polygon body
    if (obj.vertices.length >= 3) {
      ctx.beginPath()
      ctx.moveTo(obj.vertices[0][0], obj.vertices[0][1])
      for (var i = 1; i < obj.vertices.length; i++) {
        ctx.lineTo(obj.vertices[i][0], obj.vertices[i][1])
      }
      ctx.closePath()
      ctx.fillStyle   = 'rgba(118,108,98,' + (a * 0.95) + ')'
      ctx.strokeStyle = 'rgba(165,155,145,' + (a * 0.45) + ')'
      ctx.lineWidth   = 0.6
      ctx.fill(); ctx.stroke()
    }

    // Craters
    obj.craters.forEach(function (cr) {
      ctx.beginPath(); ctx.arc(cr.cx, cr.cy, cr.r, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(90,82,74,' + (a * 0.80) + ')'; ctx.fill()
    })

    // Glint highlight
    ctx.beginPath()
    ctx.arc(-2, -3, 0.9, 0, Math.PI)
    ctx.strokeStyle = 'rgba(255,255,255,' + (a * 0.28) + ')'; ctx.lineWidth = 0.7; ctx.stroke()

    ctx.restore()
  }

  // ── Ultra-realistic Falcon-9-style rocket ─────────────────────────────────
  function drawRocket(ctx, obj, alpha, flicker) {
    ctx.save()
    ctx.translate(obj.x, obj.y)
    ctx.rotate(obj.angle)
    var a = alpha  // carry alpha directly, no globalAlpha
    ctx.globalAlpha = alpha

    var S = 2.0   // scale

    // ── Multi-layer exhaust plume ──────────────────────────────────────────
    var tLen = (60 + obj.speed * 14) * S
    // Outer smoke trail
    var smoke = ctx.createLinearGradient(0, 14*S, 0, 14*S + tLen)
    smoke.addColorStop(0,   'rgba(200,200,200,' + (alpha * 0.10) + ')')
    smoke.addColorStop(0.5, 'rgba(160,160,160,' + (alpha * 0.05) + ')')
    smoke.addColorStop(1,   'rgba(120,120,120,0)')
    ctx.fillStyle = smoke; ctx.fillRect(-5*S, 14*S, 10*S, tLen)

    // Core flame trail
    var tg = ctx.createLinearGradient(0, 12*S, 0, 12*S + tLen * 0.7)
    tg.addColorStop(0,   'rgba(255,200,80,' + (alpha * 0.55) + ')')
    tg.addColorStop(0.3, 'rgba(255,130,30,' + (alpha * 0.35) + ')')
    tg.addColorStop(1,   'rgba(255,60,0,0)')
    ctx.fillStyle = tg; ctx.fillRect(-3*S, 12*S, 6*S, tLen * 0.7)

    // Engine bell nozzle glow
    var fg = ctx.createRadialGradient(0, 12*S, 0, 0, 13*S, 7*S)
    fg.addColorStop(0,    'rgba(255,255,180,' + (flicker * alpha) + ')')
    fg.addColorStop(0.25, 'rgba(255,160,40,' + (flicker * alpha * 0.8) + ')')
    fg.addColorStop(0.6,  'rgba(255,80,10,' + (flicker * alpha * 0.4) + ')')
    fg.addColorStop(1,    'rgba(200,40,0,0)')
    ctx.fillStyle = fg
    ctx.beginPath(); ctx.ellipse(0, 13*S, 5*S, 10*S, 0, 0, Math.PI * 2); ctx.fill()

    // ── Stage 2 -- upper stage (slender, white) ────────────────────────────
    var bg2 = ctx.createLinearGradient(-2.2*S, -28*S, 2.2*S, -18*S)
    bg2.addColorStop(0, 'rgba(240,242,246,0.96)')
    bg2.addColorStop(1, 'rgba(200,204,212,0.92)')
    ctx.fillStyle = bg2
    ctx.beginPath()
    ctx.moveTo(-2.2*S, -28*S); ctx.lineTo(2.2*S, -28*S)
    ctx.lineTo(2.8*S, -16*S);  ctx.lineTo(-2.8*S, -16*S)
    ctx.closePath(); ctx.fill()

    // Payload fairing (nose cap)
    var ng = ctx.createLinearGradient(-3*S, -40*S, 3*S, -28*S)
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

    // ── Interstage ring ─────────────────────────────────────────────────────
    ctx.fillStyle = 'rgba(140,144,152,0.90)'
    ctx.fillRect(-3.2*S, -16*S, 6.4*S, 2.4*S)

    // ── Stage 1 -- main booster (larger diameter) ──────────────────────────
    var bg1 = ctx.createLinearGradient(-3.5*S, -14*S, 3.5*S, 10*S)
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

    // ── Engine section + skirt ──────────────────────────────────────────────
    var skirt = ctx.createLinearGradient(-5*S, 8*S, 5*S, 14*S)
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
    ;[-2.2*S, 0, 2.2*S].forEach(function (ex) {
      var eg = ctx.createRadialGradient(ex, 12*S, 0, ex, 12.5*S, 2*S)
      eg.addColorStop(0, 'rgba(100,104,115,0.95)')
      eg.addColorStop(1, 'rgba(60,62,70,0.90)')
      ctx.fillStyle = eg
      ctx.beginPath(); ctx.ellipse(ex, 12*S, 1.4*S, 1.8*S, 0, 0, Math.PI * 2); ctx.fill()
      // Inner throat glow
      ctx.beginPath(); ctx.arc(ex, 12*S, 0.5*S, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,200,80,' + (flicker * 0.7) + ')'; ctx.fill()
    })

    // ── Grid fins (landing legs -- visible during descent) ──────────────────
    ;[[-3.5*S, -10*S], [3.5*S, -10*S]].forEach(function (pair) {
      var fx = pair[0], fy = pair[1]
      var finW = 4.5 * Math.sign(fx)
      ctx.fillStyle = 'rgba(160,165,175,0.75)'
      ctx.beginPath()
      ctx.moveTo(fx, fy); ctx.lineTo(fx + finW, fy - 2*S)
      ctx.lineTo(fx + finW, fy + 2.5*S); ctx.lineTo(fx, fy + 1*S)
      ctx.closePath(); ctx.fill()
      ctx.strokeStyle = 'rgba(100,104,114,0.45)'; ctx.lineWidth = 0.4*S
      // Grid lines on fin
      ctx.beginPath(); ctx.moveTo(fx + finW*0.5, fy - 2*S); ctx.lineTo(fx + finW*0.5, fy + 2.5*S); ctx.stroke()
    })

    // ── Specular highlight on body ──────────────────────────────────────────
    ctx.fillStyle = 'rgba(255,255,255,' + (0.12 * a) + ')'
    ctx.fillRect(2*S, -13*S, 0.7*S, 20*S)

    ctx.restore()
  }

  // ── Shooting star ─────────────────────────────────────────────────────────
  function drawShootingStar(ctx, obj, alpha) {
    ctx.save()
    ctx.translate(obj.x, obj.y)
    ctx.rotate(Math.atan2(obj.vy, obj.vx))

    var speed = Math.sqrt(obj.vx * obj.vx + obj.vy * obj.vy)
    var tLen  = 80 + speed * 18

    // Core streak
    var tg = ctx.createLinearGradient(0, 0, -tLen, 0)
    tg.addColorStop(0,    'rgba(255,255,255,' + (alpha * 0.95) + ')')
    tg.addColorStop(0.08, 'rgba(200,230,255,' + (alpha * 0.70) + ')')
    tg.addColorStop(0.4,  'rgba(160,200,255,' + (alpha * 0.30) + ')')
    tg.addColorStop(1,    'rgba(120,170,255,0)')
    ctx.fillStyle = tg; ctx.fillRect(-tLen, -0.8, tLen, 1.6)

    // Soft outer glow
    var gg = ctx.createLinearGradient(0, 0, -tLen * 0.6, 0)
    gg.addColorStop(0,   'rgba(200,230,255,' + (alpha * 0.20) + ')')
    gg.addColorStop(1,   'rgba(150,200,255,0)')
    ctx.fillStyle = gg; ctx.fillRect(-tLen * 0.6, -3, tLen * 0.6, 6)

    // Head spark
    var hg = ctx.createRadialGradient(0, 0, 0, 0, 0, 4)
    hg.addColorStop(0, 'rgba(255,255,255,' + alpha + ')')
    hg.addColorStop(0.3, 'rgba(200,230,255,' + (alpha * 0.6) + ')')
    hg.addColorStop(1, 'rgba(150,200,255,0)')
    ctx.fillStyle = hg
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill()

    ctx.restore()
  }

  // ══════════════════════════════════════════════════════════════════════════
  // Module state (populated by init, cleared by destroy)
  // ══════════════════════════════════════════════════════════════════════════

  var canvas  = null
  var ctx     = null
  var rafId   = null
  var cState  = null

  var stars   = []
  var W = 0, H = 0, frame = 0, lastTime = 0, time = 0

  // Smooth mouse (lerped toward actual cursor for silky parallax)
  var mouseX = -9999,  mouseY = -9999
  var smoothX = -9999, smoothY = -9999

  var scrollProgress = 0

  var grainTile    = null
  var grainPattern = null

  // Cached static gradients (rebuilt on resize only, never per-frame)
  var cachedBgG       = null
  var cachedNebs      = []
  var cachedMilkyWay  = []   // 3 milky-way bands

  // Performance adaptation flags
  var lowPerf      = false   // set once at first init
  var grainOffX    = 0       // film-grain tile offset, updated every 4th frame
  var grainOffY    = 0
  var slowFrameCnt = 0       // adaptive frame-skip counter
  var skipNext     = false   // alternating skip flag

  // Space object pool -- max 3 simultaneous; one every ~45 s at 60 fps
  var objects = null
  // ~45 s average interval: 2200 + rand(1400) frames at 60 fps
  var nextObjectFrame = 0

  var resizeTimer = null

  // Bound listener references (for clean removal)
  var _onMouse      = null
  var _onMouseOut    = null
  var _onScroll      = null
  var _onResize      = null
  var _onVisibility  = null

  // ── Internal init (called on first init and on resize) ────────────────────

  function setupCanvas() {
    W = canvas.width  = window.innerWidth
    H = canvas.height = window.innerHeight

    // Fewer stars on low-end devices / reduced-motion preference
    stars = initStars(W, H, lowPerf ? 160 : STAR_COUNT)

    if (!grainTile) {
      grainTile    = buildGrainTile()
      grainPattern = ctx.createPattern(grainTile, 'repeat')
    }

    // Slightly darker, with a faint purple-blue tint in the centre
    cachedBgG = ctx.createRadialGradient(W*0.5, H*0.28, 0, W*0.5, H*0.28, W*0.92)
    cachedBgG.addColorStop(0,   'rgba(5,5,16,0.96)')
    cachedBgG.addColorStop(0.5, 'rgba(4,3,12,0.98)')
    cachedBgG.addColorStop(1,   'rgba(1,1,7,1.0)')

    var nebDefs = [
      // Original depth clouds
      { x: W*0.16, y: H*0.17, r: W*0.40, c: 'rgba(10,18,52,0.030)' },
      { x: W*0.50, y: H*0.22, r: W*0.50, c: 'rgba(14,8,44,0.022)'  },
      { x: W*0.84, y: H*0.21, r: W*0.36, c: 'rgba(32,6,50,0.020)'  },
      { x: W*0.60, y: H*0.10, r: W*0.44, c: 'rgba(18,28,60,0.016)' },
      // Extra texture clouds -- teal/green nebula wisps (match reference images)
      { x: W*0.08, y: H*0.40, r: W*0.32, c: 'rgba(6,28,30,0.034)'  },
      { x: W*0.78, y: H*0.55, r: W*0.28, c: 'rgba(4,22,18,0.028)'  },
      { x: W*0.35, y: H*0.68, r: W*0.38, c: 'rgba(8,20,14,0.024)'  },
      { x: W*0.90, y: H*0.12, r: W*0.22, c: 'rgba(5,18,28,0.032)'  },
      // Faint blue dust arm crossing top-left to center
      { x: W*0.22, y: H*0.08, r: W*0.55, c: 'rgba(10,14,40,0.018)' },
      // Dark rift (light-absorbing cloud lane)
      { x: W*0.50, y: H*0.50, r: W*0.60, c: 'rgba(2,3,8,0.025)'    },
    ]
    cachedNebs = nebDefs.map(function (def) {
      var g = ctx.createRadialGradient(def.x, def.y, 0, def.x, def.y, def.r)
      g.addColorStop(0, def.c); g.addColorStop(1, 'transparent')
      return g
    })

    // ── Pre-build Milky Way bands (formerly 3 new gradients every frame) ──
    cachedMilkyWay = Array.from({ length: 3 }, function (_, mi) {
      var mw = ctx.createLinearGradient(W*0.04, H*0.82, W*0.96, H*0.04)
      mw.addColorStop(0,    'transparent')
      mw.addColorStop(0.42, 'rgba(18,24,48,' + (0.009 + mi * 0.002) + ')')
      mw.addColorStop(0.58, 'rgba(22,30,56,' + (0.012 + mi * 0.002) + ')')
      mw.addColorStop(1,    'transparent')
      return mw
    })
  }

  // ── Draw ───────────────────────────────────────────────────────────────────

  function draw(ts) {
    if (!ctx) return
    var dt  = Math.min(ts - lastTime, 64)  // cap dt to avoid spiral on tab-hidden
    lastTime  = ts
    var dtN = dt / 16.667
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
    var pageReveal = Math.min(time / 3400, 1)

    updateCState(cState, dt)

    // Smooth mouse with lerp -- low factor = elegant, slow drift
    if (mouseX > -9000) {
      if (smoothX < -9000) { smoothX = mouseX; smoothY = mouseY }
      smoothX += (mouseX - smoothX) * 0.022 * dtN
      smoothY += (mouseY - smoothY) * 0.022 * dtN
    }

    // ── Background -- dark space with subtle purple/blue cast ─────────────
    ctx.fillStyle = '#010109'; ctx.fillRect(0, 0, W, H)
    if (cachedBgG) { ctx.fillStyle = cachedBgG; ctx.fillRect(0, 0, W, H) }

    // Milky Way -- pre-cached, no per-frame allocation
    cachedMilkyWay.forEach(function (mw) { ctx.fillStyle = mw; ctx.fillRect(0, 0, W, H) })
    cachedNebs.forEach(function (g) { ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) })

    // ── Stars (3 depth planes + smooth parallax) ─────────────────────────
    var smx = smoothX > -9000 ? smoothX : W * 0.5
    var smy = smoothY > -9000 ? smoothY : H * 0.5
    var TAU = Math.PI * 2

    stars.forEach(function (star) {
      var pm  = PLANE_PAR[star.plane]
      var sx  = star.bx + (smx - W * 0.5) * pm
      var sy  = star.by + (smy - H * 0.5) * pm

      var twinkle = Math.sin(time * star.twinkleSpeed + star.twinklePhase)
                      * PLANE_TWINKLE[star.plane]

      // Squared-distance hover -- avoids sqrt unless star is within 160 px;
      // also skips entirely when mouse is off-screen (mouseX = -9999).
      if (mouseX > -9000) {
        var hdx = mouseX - sx, hdy = mouseY - sy
        var dSq = hdx * hdx + hdy * hdy
        if (dSq < 25600) {          // 160^2 = 25600
          var t = 1 - Math.sqrt(dSq) / 160
          star.hoverBright = Math.min(1, star.hoverBright + t * t * t * 0.18 * dtN)
        } else if (star.hoverBright > 0) {
          star.hoverBright = Math.max(0, star.hoverBright - 0.07 * dtN)
        }
      } else if (star.hoverBright > 0) {
        star.hoverBright = Math.max(0, star.hoverBright - 0.07 * dtN)
      }

      var scrollBoost = scrollProgress > star.revealThreshold ? 0.28 : 0
      var alpha = star.baseAlpha + twinkle + star.hoverBright * 0.65 + scrollBoost

      // Stars without scroll-unlock are still faintly visible (not invisible)
      if (star.revealThreshold > 0 && scrollProgress < star.revealThreshold && star.hoverBright < 0.05) {
        alpha *= 0.16
      }

      // Universe materialises from darkness on page load
      alpha *= pageReveal

      if (alpha < 0.006) return

      // Glow pass -- skipped in low-perf mode; threshold raised to 0.45
      // (roughly halves glow draw calls vs the old 0.25 threshold).
      if (!lowPerf && star.r > PLANE_GLOW[star.plane] && alpha > 0.45) {
        var g = ctx.createRadialGradient(sx, sy, 0, sx, sy, star.r * 4.5)
        g.addColorStop(0, 'rgba(' + star.colorStr + ',' + (alpha * 0.34) + ')')
        g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.beginPath(); ctx.arc(sx, sy, star.r * 4.5, 0, TAU)
        ctx.fillStyle = g; ctx.fill()
      }
      ctx.beginPath(); ctx.arc(sx, sy, star.r, 0, TAU)
      ctx.fillStyle = 'rgba(' + star.colorStr + ',' + Math.min(alpha, 1) + ')'
      ctx.fill()
    })

    // ── Constellations -- plane 0 parallax ────────────────────────────────
    drawCState(ctx, cState, W, H, smx, smy)

    // ── Space objects ───────────────────────────────────────────────────────
    if (frame >= nextObjectFrame) {
      var slot = objects.find(function (o) { return !o.active })
      if (slot) {
        var spawned = spawnObject(W, H)
        for (var key in spawned) { slot[key] = spawned[key] }
        nextObjectFrame = frame + 2200 + Math.floor(Math.random() * 1400)
      }
    }

    for (var oi = 0; oi < objects.length; oi++) {
      var obj = objects[oi]
      if (!obj.active) continue
      obj.x        += obj.vx * dtN
      obj.y        += obj.vy * dtN
      obj.life     += dtN
      if (obj.type === 'debris') obj.rotAngle += obj.rotSpeed * dtN

      var p      = obj.life / obj.maxLife
      var isStar = obj.type === 'shooting_star'
      // Shooting stars fade fast; regular objects use wider envelope
      var objAlpha = isStar
        ? smoothstep(0, 0.06, p) * (1 - smoothstep(0.75, 1.0, p))
        : smoothstep(0, 0.08, p) * (1 - smoothstep(0.88, 1.0, p))

      // Retire when faded or well off-screen
      if (objAlpha <= 0.01 || obj.x > W + 400 || obj.x < -400 || obj.y > H + 300) {
        obj.active = false; continue
      }

      obj.flicker = 0.72 + Math.random() * 0.28

      if      (obj.type === 'satellite')     drawSatellite(ctx, obj, objAlpha)
      else if (obj.type === 'debris')        drawDebris(ctx, obj, objAlpha)
      else if (obj.type === 'shooting_star') drawShootingStar(ctx, obj, objAlpha)
      else                                   drawRocket(ctx, obj, objAlpha, obj.flicker)
    }

    // ── Film grain -- tile offset updated every 4th frame (~15fps shift) ──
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

  // ══════════════════════════════════════════════════════════════════════════
  // Public API
  // ══════════════════════════════════════════════════════════════════════════

  function init() {
    // Guard against double-init
    if (canvas) return

    // Create canvas element
    canvas = document.createElement('canvas')
    canvas.style.position       = 'fixed'
    canvas.style.inset          = '0'
    canvas.style.zIndex         = '0'
    canvas.style.pointerEvents  = 'none'
    canvas.style.willChange     = 'transform'
    document.body.appendChild(canvas)

    ctx = canvas.getContext('2d')
    if (!ctx) return

    // Reset all mutable state
    stars        = []
    W = 0; H = 0; frame = 0; lastTime = performance.now(); time = 0
    mouseX = -9999;  mouseY = -9999
    smoothX = -9999; smoothY = -9999
    scrollProgress = 0
    grainTile    = null
    grainPattern = null
    cachedBgG    = null
    cachedNebs   = []
    cachedMilkyWay = []
    lowPerf      = false
    grainOffX    = 0
    grainOffY    = 0
    slowFrameCnt = 0
    skipNext     = false

    // Space object pool -- max 3 simultaneous
    objects = Array.from({ length: 3 }, function () {
      return {
        type: 'satellite', x: 0, y: 0, vx: 0, vy: 0, speed: 0, angle: 0,
        life: 0, maxLife: 900, active: false, rotAngle: 0, rotSpeed: 0,
        vertices: [], craters: [], flicker: 1,
      }
    })
    nextObjectFrame = 120 + Math.floor(Math.random() * 180) // first one appears quickly

    // Constellation state
    cState = freshCState(0)

    // ── Detect performance tier once ────────────────────────────────────────
    lowPerf = (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 2)
    )

    // ── Listeners ───────────────────────────────────────────────────────────

    _onMouse = function (e) { mouseX = e.clientX; mouseY = e.clientY }
    _onMouseOut = function () { mouseX = -9999; mouseY = -9999 }
    _onScroll = function () {
      var max = document.body.scrollHeight - window.innerHeight
      scrollProgress = max > 0 ? Math.min(window.scrollY / max, 1) : 0
    }
    _onResize = function () {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(setupCanvas, 150)
    }

    // Pause RAF when tab is hidden -- zero GPU cost in background tabs
    _onVisibility = function () {
      if (document.hidden) {
        cancelAnimationFrame(rafId)
      } else {
        lastTime = performance.now()   // reset to avoid a huge dt spike on resume
        rafId    = requestAnimationFrame(draw)
      }
    }

    window.addEventListener('mousemove',  _onMouse)
    window.addEventListener('mouseleave', _onMouseOut)
    window.addEventListener('scroll',     _onScroll, { passive: true })
    window.addEventListener('resize',     _onResize)
    document.addEventListener('visibilitychange', _onVisibility)

    setupCanvas()
    rafId = requestAnimationFrame(draw)
  }

  function destroy() {
    if (rafId != null) cancelAnimationFrame(rafId)
    rafId = null

    if (_onMouse)      window.removeEventListener('mousemove',  _onMouse)
    if (_onMouseOut)    window.removeEventListener('mouseleave', _onMouseOut)
    if (_onScroll)      window.removeEventListener('scroll',     _onScroll)
    if (_onResize)      window.removeEventListener('resize',     _onResize)
    if (_onVisibility)  document.removeEventListener('visibilitychange', _onVisibility)

    _onMouse = _onMouseOut = _onScroll = _onResize = _onVisibility = null

    clearTimeout(resizeTimer)
    resizeTimer = null

    if (canvas && canvas.parentNode) {
      canvas.parentNode.removeChild(canvas)
    }
    canvas       = null
    ctx          = null
    cState       = null
    stars        = []
    objects      = null
    grainTile    = null
    grainPattern = null
    cachedBgG    = null
    cachedNebs   = []
    cachedMilkyWay = []
  }

  return { init: init, destroy: destroy }
})()
