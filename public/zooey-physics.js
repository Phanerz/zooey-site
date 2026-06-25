const PHYSICS = (() => {
  const HOVER_AMP = 6;

  let wx = 0, wy = 0;
  let homeY = 0;
  let vx = 0, vy = 0;
  let roamX = 0;
  let roamDir = 1;
  let roamSpeed = randSpeed();
  let mode = 'roam'; // 'roam', 'dragging', 'ragdoll', 'settling'
  let tilt = 0;
  let settleTimer = 0;
  let dragOffsetX = 0, dragOffsetY = 0;
  let tick = 0;
  let frozen = false; // when chat is open, freeze X roaming
  let bounceVx = 0, bounceVy = 0;
  let bouncing = false;
  let lastBounce = null; // { side: 'left'|'right'|'top'|'bottom', speed: number } or null

  function randSpeed() { return 0.25 + Math.random() * 0.85; }

  function init() {
    roamX = window.innerWidth / 2 - SPRITE.CW / 2;
    homeY = window.innerHeight - SPRITE.CH - 60;
    wx = roamX;
    wy = homeY;
    roamSpeed = randSpeed();
    roamDir = Math.random() > 0.5 ? 1 : -1;
  }

  function getMinX() { return 10; }
  function getMaxX() { return window.innerWidth - SPRITE.CW - 10; }
  function getMinY() { return 10; }

  function physicsTick() {
    tick++;
    const minX = getMinX();
    const maxX = getMaxX();
    const minY = getMinY();

    if (mode === 'roam') {
      if (!frozen) {
        roamX += roamDir * roamSpeed;

        if (roamX >= maxX) {
          roamX = maxX;
          roamDir = -1;
          roamSpeed = randSpeed();
          bounceVx = -2.5;
          bounceVy = -1.5;
          bouncing = true;
        }
        if (roamX <= minX) {
          roamX = minX;
          roamDir = 1;
          roamSpeed = randSpeed();
          bounceVx = 2.5;
          bounceVy = -1.5;
          bouncing = true;
        }

        if (Math.random() < 0.002) { roamDir = -roamDir; roamSpeed = randSpeed(); }

        if (Math.random() < 0.001) {
          const s = roamSpeed;
          roamSpeed = 0;
          setTimeout(() => { roamSpeed = s; }, 1000 + Math.random() * 2000);
        }
      }

      wx = roamX;
      wy = homeY + Math.sin(Date.now() * 0.00121) * HOVER_AMP;

      // Edge bounce effect
      if (bouncing) {
        wx += bounceVx;
        wy += bounceVy;
        bounceVx *= 0.88;
        bounceVy *= 0.88;
        bounceVy += 0.15;
        if (Math.abs(bounceVx) < 0.1 && Math.abs(bounceVy) < 0.1) {
          bouncing = false;
          bounceVx = bounceVy = 0;
        }
      }

      // Tilt toward movement direction
      let targetTilt = (frozen ? 0 : roamSpeed * roamDir) * 0.06;
      if (bouncing) targetTilt += bounceVx * 0.08;
      tilt += (targetTilt - tilt) * 0.10;

    } else if (mode === 'dragging') {
      // Tilt based on vertical velocity
      const targetTilt = Math.atan2(vy, 12) * 0.5;
      tilt += (targetTilt - tilt) * 0.10;

    } else if (mode === 'ragdoll') {
      lastBounce = null;
      vy += (homeY - wy) * 0.055;
      vx *= 0.91;
      vy *= 0.91;
      wx += vx;
      wy += vy;

      const preSpeed = Math.hypot(vx, vy);
      if (wx < minX) { wx = minX; vx = Math.abs(vx) * 0.55; if (preSpeed > 5) lastBounce = { side: 'left', speed: preSpeed }; }
      if (wx > maxX) { wx = maxX; vx = -Math.abs(vx) * 0.55; if (preSpeed > 5) lastBounce = { side: 'right', speed: preSpeed }; }
      if (wy < minY) { wy = minY; vy = Math.abs(vy) * 0.4; if (preSpeed > 5) lastBounce = { side: 'top', speed: preSpeed }; }
      if (wy > homeY) { wy = homeY; vy *= -0.25; if (preSpeed > 5) lastBounce = { side: 'bottom', speed: preSpeed }; }

      const speed = Math.hypot(vx, vy);
      if (speed < 0.4 && Math.abs(wy - homeY) < 3) {
        mode = 'settling';
        settleTimer = 90;
        vx = vy = 0;
        roamDir = Math.random() < 0.5 ? 1 : -1;
        roamSpeed = randSpeed();
        roamX = wx;
      }

      const targetTilt = Math.atan2(vy, 8) * 0.45;
      tilt += (targetTilt - tilt) * 0.10;

    } else if (mode === 'settling') {
      wy = homeY + Math.sin(Date.now() * 0.00121) * HOVER_AMP;
      const targetTilt = Math.sin(tick * 0.3) * 0.22;
      tilt += (targetTilt - tilt) * 0.10;
      settleTimer--;
      if (settleTimer <= 0) {
        mode = 'roam';
        roamX = wx;
      }
    }
  }

  function startDrag(ex, ey) {
    mode = 'dragging';
    dragOffsetX = ex - wx;
    dragOffsetY = ey - wy;
    vx = 0;
    vy = 0;
  }

  function moveDrag(ex, ey) {
    if (mode !== 'dragging') return;
    const newX = ex - dragOffsetX;
    const newY = ey - dragOffsetY;
    vx = vx * 0.3 + (newX - wx) * 0.7;
    vy = vy * 0.3 + (newY - wy) * 0.7;
    wx = newX;
    wy = newY;
  }

  function endDrag() {
    if (mode !== 'dragging') return;
    mode = 'ragdoll';
  }

  function freeze() { frozen = true; }
  function unfreeze() { frozen = false; }

  function getSpeed() { return Math.hypot(vx, vy); }

  function consumeBounce() {
    const b = lastBounce;
    lastBounce = null;
    return b;
  }

  return {
    init, physicsTick, startDrag, moveDrag, endDrag,
    freeze, unfreeze, getSpeed, consumeBounce,
    get x() { return wx; },
    get y() { return wy; },
    get tilt() { return tilt; },
    get mode() { return mode; },
    get vx() { return vx; },
    get vy() { return vy; },
    set x(v) { wx = v; },
    set y(v) { wy = v; }
  };
})();
