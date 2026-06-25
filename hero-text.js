const HERO_TEXT = (() => {
  // ── Scramble system ──
  const CHARSET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*?';
  const FRAMES = 9;
  const FRAME_MS = 42;
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function scrambleLetter(span, char, mountDelay) {
    if (char === ' ' || char === ',') return;
    if (prefersReduced) { span.textContent = char; return; }

    const rnd = () => CHARSET[Math.floor(Math.random() * CHARSET.length)];
    span.textContent = rnd();

    const loop = setInterval(() => { span.textContent = rnd(); }, FRAME_MS);

    setTimeout(() => {
      clearInterval(loop);
      let f = 0;
      const settle = setInterval(() => {
        f++;
        if (f >= FRAMES) {
          span.textContent = char;
          clearInterval(settle);
        } else {
          span.textContent = rnd();
        }
      }, FRAME_MS);
    }, mountDelay);

    span.addEventListener('mouseenter', () => {
      if (prefersReduced) return;
      let fr = 0;
      const itv = setInterval(() => {
        fr++;
        if (fr >= FRAMES) {
          span.textContent = char;
          clearInterval(itv);
        } else {
          span.textContent = rnd();
        }
      }, FRAME_MS);
    });
  }

  // ── Magnetic repel system ──
  const mouse = { x: -9999, y: -9999 };
  const registry = [];
  let rafId = 0;

  const REPEL_START = 100;
  const MAX_FORCE = 55;
  const MAX_ROT = 12;
  const SPRING_PUSH = 0.15;
  const SPRING_BACK = 0.060;
  const SPRING_ROT = 0.09;

  function startMagneticLoop() {
    if (rafId) return;
    function tick() {
      for (let i = 0; i < registry.length; i++) {
        const entry = registry[i];
        const rect = entry.el.getBoundingClientRect();

        const naturalCx = rect.left + rect.width / 2 - entry.ox;
        const naturalCy = rect.top + rect.height / 2 - entry.oy;

        const dx = naturalCx - mouse.x;
        const dy = naturalCy - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        let tx = 0, ty = 0, tr = 0;

        if (dist < REPEL_START && dist > 0) {
          const t = 1 - dist / REPEL_START;
          const force = t * t * MAX_FORCE;
          const nx = dx / dist;
          const ny = dy / dist;
          tx = nx * force;
          ty = ny * force;
          tr = (tx / MAX_FORCE) * MAX_ROT;
        }

        const active = dist < REPEL_START;
        const sp = active ? SPRING_PUSH : SPRING_BACK;
        const srp = active ? SPRING_ROT : SPRING_BACK * 0.85;

        entry.ox += (tx - entry.ox) * sp;
        entry.oy += (ty - entry.oy) * sp;
        entry.or += (tr - entry.or) * srp;

        if (!active) {
          if (Math.abs(entry.ox) < 0.012) entry.ox = 0;
          if (Math.abs(entry.oy) < 0.012) entry.oy = 0;
          if (Math.abs(entry.or) < 0.008) entry.or = 0;
        }

        entry.el.style.transform =
          'translate(' + entry.ox.toFixed(2) + 'px, ' + entry.oy.toFixed(2) + 'px)' +
          ' rotate(' + entry.or.toFixed(2) + 'deg)';
      }
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
  }

  // ── Glow styles ──
  const DIM_GLOW =
    '0 0 1px rgba(255,255,255,0.80), ' +
    '0 0 5px rgba(255,255,255,0.18), ' +
    '0 2px 10px rgba(0,0,0,0.38)';

  const ARCADE_GLOW =
    '0 0 1px rgba(255,255,255,0.95), ' +
    '0 0 6px rgba(180,255,255,0.92), ' +
    '0 0 20px rgba(100,220,255,0.72), ' +
    '0 0 55px rgba(220,100,255,0.50), ' +
    '0 0 110px rgba(160,80,255,0.32), ' +
    '0 0 180px rgba(120,60,255,0.18), ' +
    '0 2px 12px rgba(0,0,0,0.52)';

  // ── Headline config ──
  const LINES = [
    [
      { text: 'INTELLIGENCE', ws: 'normal' },
      { text: 'that', ws: 'light' },
    ],
    [
      { text: 'lives', ws: 'light' },
      { text: 'on', ws: 'light' },
      { text: 'your', ws: 'light' },
    ],
    [
      { text: 'DESKTOP.', ws: 'desktop' },
    ],
  ];

  function getCharStyle(ws) {
    switch (ws) {
      case 'normal': return { color: 'rgba(240,240,240,0.90)' };
      case 'light': return { color: 'rgba(230,230,230,0.72)', fontSize: '0.80em', textShadow: DIM_GLOW };
      case 'desktop': return { color: '#d8ffff', fontSize: '1.20em', textShadow: ARCADE_GLOW };
    }
    return {};
  }

  // ── Build DOM ──
  function init() {
    window.addEventListener('mousemove', function(e) {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    }, { passive: true });

    var container = document.getElementById('hero-text');
    if (!container) return;

    // Corner brackets
    var positions = ['tl', 'tr', 'bl', 'br'];
    for (var i = 0; i < positions.length; i++) {
      var pos = positions[i];
      var bracket = document.createElement('div');
      bracket.className = 'hero-bracket';
      var top = pos === 'tl' || pos === 'tr';
      var left = pos === 'tl' || pos === 'bl';
      bracket.style.position = 'absolute';
      bracket.style.width = '16px';
      bracket.style.height = '16px';
      bracket.style.pointerEvents = 'none';
      if (top) bracket.style.top = '0'; else bracket.style.bottom = '0';
      if (left) bracket.style.left = '0'; else bracket.style.right = '0';
      if (top) bracket.style.borderTop = '1px solid rgba(255,255,255,0.18)';
      else bracket.style.borderBottom = '1px solid rgba(255,255,255,0.18)';
      if (left) bracket.style.borderLeft = '1px solid rgba(255,255,255,0.18)';
      else bracket.style.borderRight = '1px solid rgba(255,255,255,0.18)';
      container.appendChild(bracket);
    }

    // Eyebrow
    var eyebrow = document.createElement('div');
    eyebrow.className = 'hero-eyebrow animate-fade-up';
    eyebrow.style.animationDelay = '200ms';
    eyebrow.innerHTML =
      '<div class="hero-eyebrow-line" style="background:linear-gradient(to right, transparent, rgba(255,255,255,0.15))"></div>' +
      '<span class="hero-eyebrow-text">AI DESKTOP ASSISTANT</span>' +
      '<div class="hero-eyebrow-line" style="background:linear-gradient(to left, transparent, rgba(255,255,255,0.15))"></div>';
    container.appendChild(eyebrow);

    // Headline
    var h1 = document.createElement('h1');
    h1.className = 'hero-headline';
    h1.style.cssText = 'font-size:clamp(38px,5.4vw,76px);line-height:1.20;letter-spacing:0.03em;font-weight:400;text-align:center;margin-bottom:20px;user-select:none;';

    var charIndex = 0;
    for (var li = 0; li < LINES.length; li++) {
      var lineSpan = document.createElement('span');
      lineSpan.style.cssText = 'display:block;white-space:nowrap;text-align:center;line-height:inherit;';

      for (var wi = 0; wi < LINES[li].length; wi++) {
        var word = LINES[li][wi];
        var wordSpan = document.createElement('span');
        wordSpan.style.cssText = 'display:inline-block;white-space:nowrap;';

        if (wi > 0) {
          var space = document.createElement('span');
          space.style.cssText = 'display:inline-block;width:0.28em;';
          space.innerHTML = '&nbsp;';
          wordSpan.appendChild(space);
        }

        for (var ci = 0; ci < word.text.length; ci++) {
          var ch = word.text[ci];
          var span = document.createElement('span');
          span.style.display = 'inline-block';
          span.style.willChange = 'transform';
          span.style.transformOrigin = '50% 82%';
          span.style.cursor = 'default';
          var cs = getCharStyle(word.ws);
          if (cs.color) span.style.color = cs.color;
          if (cs.fontSize) span.style.fontSize = cs.fontSize;
          if (cs.textShadow) span.style.textShadow = cs.textShadow;
          span.textContent = ch;

          // Register for magnetic repel
          var entry = { el: span, ox: 0, oy: 0, or: 0 };
          registry.push(entry);

          // Scramble on mount
          scrambleLetter(span, ch, 720 + charIndex * 26);

          wordSpan.appendChild(span);
          charIndex++;
        }
      }
      h1.appendChild(lineSpan);
    }
    container.appendChild(h1);
    startMagneticLoop();

    // Subtext
    var subtext = document.createElement('p');
    subtext.className = 'hero-subtext animate-fade-up';
    subtext.style.cssText = 'font-size:clamp(9px,0.88vw,11px);color:rgba(255,255,255,0.26);text-transform:uppercase;text-align:center;max-width:400px;margin-bottom:36px;line-height:1.9;letter-spacing:0.03em;user-select:none;animation-delay:600ms;';
    subtext.textContent = 'ZOOEY UNDERSTANDS YOUR WORLD, ADAPTS TO YOUR WORKFLOW, AND GETS THINGS DONE WHILE YOU FOCUS ON WHAT MATTERS.';
    container.appendChild(subtext);

    // CTA buttons
    var ctas = document.createElement('div');
    ctas.className = 'hero-ctas animate-fade-up';
    ctas.style.cssText = 'display:flex;align-items:center;gap:16px;animation-delay:900ms;';
    ctas.innerHTML =
      '<button class="btn-primary">DOWNLOAD ZOOEY &nbsp;→</button>' +
      '<button class="btn-secondary"><span class="btn-arrow">▶</span>WATCH INTERFACE</button>';
    container.appendChild(ctas);
  }

  return { init: init };
})();
