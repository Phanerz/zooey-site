const SPRITE = (() => {
  const P = 4;
  const W = 24, H = 17;
  const CW = W * P, CH = H * P;

  const C = {
    gh: '#C8E8FF', gl: '#78BFEE', gd: '#4A9FD4',
    ag: '#7BDB5E', al: '#A8F07A', as: '#4CAF50',
    ae: '#050D05', am: '#3A8C2A',
    sb: '#1565C0', sm: '#0D47A1', sl: '#1976D2', sd: '#071A50',
    gy: '#FFF176', go: '#FF8F00',
    dk: '#03010A', wr: '#FFFFFF', ms: '#FF6060'
  };

  const LIGHTS = ['#FF5252', '#FFD740', '#69F0AE', '#40C4FF', '#7C4DFF', '#FF4081'];
  const SPARK_COLS = ['#FFFFFF', '#FFFF88', '#FF8800', '#88FFFF', '#FF88FF', '#88FF88'];
  const FART_COLS = ['#88CC44', '#AADD66', '#669922', '#BBEE88', '#DDFF99', '#557711'];

  const canvas = document.createElement('canvas');
  canvas.width = CW;
  canvas.height = CH;
  canvas.id = 'zooey-canvas';
  const ctx = canvas.getContext('2d');

  let frame = 0;
  let blinkTimer = randInt(140, 420);
  let blinkFrames = 0;
  let blinkType = 'both'; // 'both', 'left', 'right'
  let faceState = 'normal';
  let faceTimer = 0;
  let lightOffset = 0;
  let lightSpeed = 9; // frames per cycle step (9 = desktop app normal)
  let lightCounter = 0;
  let particles = [];
  let excited = false;
  let excitedTimer = 0;
  let squishY = 1;
  let squishTarget = 1;
  let squishPhase = 0; // 0=none, 1=compressing, 2=bouncing

  function randInt(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  function blk(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x * P, y * P, w * P, h * P);
  }

  function drawBody() {
    blk(7, 0, 10, 1, C.dk);
    blk(6, 1, 12, 1, C.dk);
    blk(7, 1, 10, 1, C.gl);
    blk(7, 1, 4, 1, C.gh);
    blk(14, 1, 2, 1, C.gd);
    blk(5, 2, 14, 6, C.dk);
    blk(6, 2, 12, 6, C.gl);
    blk(6, 2, 1, 6, C.gh);
    blk(17, 3, 1, 3, C.gd);
    blk(8, 2, 8, 1, C.ag);
    blk(7, 3, 10, 5, C.ag);
    blk(8, 2, 5, 1, C.al);
    blk(8, 3, 5, 1, C.al);
    blk(7, 7, 4, 1, C.as);
    blk(13, 7, 4, 1, C.as);
    blk(3, 8, 18, 1, C.dk);
    blk(4, 8, 16, 1, C.sb);
    blk(1, 9, 22, 1, C.dk);
    blk(2, 9, 20, 1, C.sb);
    blk(0, 10, 24, 2, C.sd);

    // Running lights
    const lx = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21];
    for (let i = 0; i < lx.length; i++) {
      const ci = (i + lightOffset) % LIGHTS.length;
      blk(lx[i], 10, 2, 1, LIGHTS[ci]);
    }

    blk(0, 12, 24, 1, C.dk);
    blk(1, 12, 22, 1, C.sl);
    blk(3, 13, 18, 1, C.sm);
    blk(5, 13, 14, 1, C.sd);
    blk(4, 14, 16, 1, C.dk);
    blk(7, 14, 10, 1, C.gy);
    blk(9, 15, 6, 1, C.gy);
    blk(10, 16, 4, 1, C.go);
  }

  function drawFaceNormal() {
    const leftOpen = blinkFrames <= 0 || blinkType === 'right';
    const rightOpen = blinkFrames <= 0 || blinkType === 'left';

    if (leftOpen) {
      blk(7, 4, 4, 3, C.ae);
      blk(8, 4, 1, 1, C.wr);
      blk(8, 5, 1, 1, '#5DE85D');
    } else {
      blk(7, 4, 4, 3, C.ag);
      blk(7, 5, 4, 1, C.ae);
      blk(8, 5, 1, 1, C.am);
    }

    if (rightOpen) {
      blk(13, 4, 4, 3, C.ae);
      blk(14, 4, 1, 1, C.wr);
      blk(14, 5, 1, 1, '#5DE85D');
    } else {
      blk(13, 4, 4, 3, C.ag);
      blk(13, 5, 4, 1, C.ae);
      blk(14, 5, 1, 1, C.am);
    }

    blk(10, 7, 4, 1, C.am);
    blk(11, 7, 2, 1, C.as);
  }

  function drawFaceHappy() {
    blk(7, 4, 4, 3, C.ag);
    blk(7, 6, 4, 1, C.ae);
    blk(8, 6, 2, 1, '#A8FF88');
    blk(13, 4, 4, 3, C.ag);
    blk(13, 6, 4, 1, C.ae);
    blk(14, 6, 2, 1, '#A8FF88');
    blk(6, 6, 1, 1, '#FF99BB');
    blk(7, 7, 1, 1, '#FF99BB');
    blk(16, 6, 1, 1, '#FF99BB');
    blk(17, 7, 1, 1, '#FF99BB');
    blk(8, 7, 8, 1, C.ae);
    blk(9, 7, 6, 1, C.wr);
    blk(9, 7, 1, 1, C.am);
    blk(14, 7, 1, 1, C.am);
  }

  function drawFaceScared() {
    blk(7, 3, 5, 4, C.ae);
    blk(13, 3, 4, 4, C.ae);
    blk(8, 3, 2, 2, C.wr);
    blk(14, 3, 2, 2, C.wr);
    blk(8, 4, 1, 1, '#AAFFAA');
    blk(14, 4, 1, 1, '#AAFFAA');
    blk(17, 3, 1, 1, '#AADDFF');
    blk(17, 4, 1, 2, '#66AAFF');
    blk(9, 6, 6, 2, C.ae);
    blk(10, 6, 4, 1, C.ag);
    blk(10, 7, 4, 1, C.ms);
  }

  function drawFaceScreaming() {
    blk(6, 2, 6, 5, C.ae);
    blk(13, 2, 5, 5, C.ae);
    blk(7, 2, 3, 3, C.wr);
    blk(14, 2, 3, 3, C.wr);
    blk(7, 3, 2, 2, '#CCFFCC');
    blk(14, 3, 2, 2, '#CCFFCC');
    blk(7, 2, 1, 1, '#FFFFAA');
    blk(14, 2, 1, 1, '#FFFFAA');
    blk(8, 6, 1, 2, '#88CCFF');
    blk(15, 6, 1, 2, '#88CCFF');
    blk(8, 6, 8, 2, C.ae);
    blk(9, 6, 6, 1, C.ag);
    blk(9, 7, 6, 1, C.ms);
    blk(10, 7, 4, 1, '#880000');
  }

  function drawFaceDizzy() {
    blk(7, 4, 4, 3, C.ag);
    blk(7, 4, 1, 1, C.ae); blk(10, 4, 1, 1, C.ae);
    blk(8, 5, 2, 1, C.ae);
    blk(7, 6, 1, 1, C.ae); blk(10, 6, 1, 1, C.ae);
    blk(9, 3, 1, 1, '#FFFF44');
    blk(13, 4, 4, 3, C.ag);
    blk(13, 4, 1, 1, C.ae); blk(16, 4, 1, 1, C.ae);
    blk(14, 5, 2, 1, C.ae);
    blk(13, 6, 1, 1, C.ae); blk(16, 6, 1, 1, C.ae);
    blk(15, 3, 1, 1, '#FFFF44');
    blk(9, 7, 2, 1, C.ae);
    blk(13, 7, 2, 1, C.ae);
    blk(11, 7, 2, 1, C.ms);
  }

  function drawFaceThinking() {
    blk(7, 4, 4, 3, C.ae);
    blk(8, 4, 2, 1, C.wr);
    blk(9, 4, 1, 1, '#AAFFAA');
    blk(13, 4, 4, 3, C.ae);
    blk(14, 4, 2, 1, C.wr);
    blk(15, 4, 1, 1, '#AAFFAA');
    blk(14, 3, 3, 1, C.ae);
    blk(11, 7, 2, 1, C.am);
  }

  function getFaceState(mode, speed, isThinking) {
    if (isThinking) return 'thinking';
    if (mode === 'dragging') return 'scared';
    if (mode === 'ragdoll' && speed > 14) return 'dizzy';
    if (mode === 'ragdoll' && speed > 6) return 'screaming';
    if (mode === 'ragdoll') return 'scared';
    if (mode === 'settling') return 'normal';
    if (excited) return 'happy';
    if (faceState !== 'normal') return faceState;
    return 'normal';
  }

  function setFace(state, duration) {
    faceState = state;
    faceTimer = duration || 90;
    if (state === 'happy') {
      excited = true;
      excitedTimer = duration || 90;
    }
  }

  function setLightSpeed(fast) {
    lightSpeed = fast ? 2 : 9;
  }

  function spawnSparks(cx, cy) {
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.4;
      const speed = 0.5 + Math.random() * 2;
      particles.push({
        x: cx, y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: randInt(18, 35),
        maxLife: 0,
        color: SPARK_COLS[i % SPARK_COLS.length],
        size: 3 + Math.random() * 2,
        type: 'spark'
      });
      particles[particles.length - 1].maxLife = particles[particles.length - 1].life;
    }
  }

  function spawnFart() {
    const count = randInt(5, 8);
    for (let i = 0; i < count; i++) {
      const angle = Math.PI + (Math.random() - 0.5) * 1.2;
      const speed = 1.2 + Math.random() * 2.5;
      particles.push({
        x: 32 + Math.random() * 8,
        y: 52 + Math.random() * 4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.4,
        life: 22 + Math.floor(Math.random() * 14),
        maxLife: 0,
        color: FART_COLS[i % FART_COLS.length],
        size: 4 + Math.random() * 5,
        type: 'fart'
      });
      particles[particles.length - 1].maxLife = particles[particles.length - 1].life;
    }
    // Start squish
    squishPhase = 1;
    squishTarget = 0.85;
  }

  const BOUNCE_COLS = ['#FFFFFF', '#FFFF44', '#FF8800'];

  function spawnBurst(cx, cy, count, speedMult) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
      const spd = (0.5 + Math.random() * 1.5) * Math.min(speedMult, 1.5);
      particles.push({
        x: cx, y: cy,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: randInt(12, 24),
        maxLife: 0,
        color: BOUNCE_COLS[i % BOUNCE_COLS.length],
        size: 2 + Math.random() * 3,
        type: 'spark'
      });
      particles[particles.length - 1].maxLife = particles[particles.length - 1].life;
    }
  }

  function updateParticles(parentCtx, ox, oy) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.type === 'spark') {
        p.vy += 0.04;
      }
      if (p.type === 'fart') {
        p.size *= 1.03;
        p.vy -= 0.02;
      }
      p.life--;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      const alpha = p.life / p.maxLife;
      parentCtx.globalAlpha = alpha;
      parentCtx.fillStyle = p.color;
      parentCtx.beginPath();
      parentCtx.arc(ox + p.x, oy + p.y, p.size, 0, Math.PI * 2);
      parentCtx.fill();
    }
    parentCtx.globalAlpha = 1;
  }

  function handleClick() {
    if (Math.random() < 0.7) {
      setFace('happy', 90);
      spawnSparks(48, 44);
      return 'happy';
    } else {
      spawnFart();
      setFace('happy', 60);
      return 'fart';
    }
  }

  function draw(mode, speed, isThinking) {
    frame++;

    // Light cycle
    lightCounter++;
    if (lightCounter >= lightSpeed) {
      lightCounter = 0;
      lightOffset = (lightOffset + 1) % LIGHTS.length;
    }

    // Fast lights during ragdoll or excited
    if (mode === 'ragdoll' || excited) {
      lightSpeed = 2;
    } else {
      lightSpeed = 9;
    }

    // Blink logic (only during roam, not excited)
    if (mode === 'roam' && !excited) {
      if (blinkFrames > 0) {
        blinkFrames--;
      } else {
        blinkTimer--;
        if (blinkTimer <= 0) {
          const r = Math.random();
          if (r < 0.55) {
            blinkType = 'both';
            blinkFrames = 5;
          } else if (r < 0.78) {
            blinkType = 'left';
            blinkFrames = 14;
          } else {
            blinkType = 'right';
            blinkFrames = 14;
          }
          blinkTimer = randInt(140, 420);
        }
      }
    }

    // Face timer
    if (faceTimer > 0) {
      faceTimer--;
      if (faceTimer === 0) faceState = 'normal';
    }
    if (excitedTimer > 0) {
      excitedTimer--;
      if (excitedTimer === 0) excited = false;
    }

    // Squish animation
    if (squishPhase === 1) {
      squishY += (squishTarget - squishY) * 0.5;
      if (Math.abs(squishY - squishTarget) < 0.01) {
        squishPhase = 2;
        squishTarget = 1;
      }
    } else if (squishPhase === 2) {
      squishY += (squishTarget - squishY) * 0.25;
      if (Math.abs(squishY - squishTarget) < 0.005) {
        squishY = 1;
        squishPhase = 0;
      }
    }

    const face = getFaceState(mode || 'roam', speed || 0, isThinking || false);

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Apply squish
    if (squishPhase > 0) {
      ctx.save();
      ctx.translate(CW / 2, CH);
      ctx.scale(1, squishY);
      ctx.translate(-CW / 2, -CH);
    }

    drawBody();

    switch (face) {
      case 'happy': drawFaceHappy(); break;
      case 'scared': drawFaceScared(); break;
      case 'screaming': drawFaceScreaming(); break;
      case 'dizzy': drawFaceDizzy(); break;
      case 'thinking': drawFaceThinking(); break;
      default: drawFaceNormal(); break;
    }

    if (squishPhase > 0) ctx.restore();
  }

  return {
    canvas, ctx, draw, setFace, handleClick,
    spawnSparks, spawnFart, spawnBurst, updateParticles, particles,
    CW, CH, W, H, P,
    get faceState() { return faceState; },
    get excited() { return excited; },
    get squishY() { return squishY; }
  };
})();
