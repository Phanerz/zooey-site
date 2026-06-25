/**
 * hero-scene.js — Standalone vanilla Three.js hero scene
 * Ported verbatim from HeroScene.tsx (React + Three.js)
 * Assumes THREE is available globally via CDN <script> tag.
 */
const HERO_SCENE = (() => {
  'use strict';

  // ── Shared noise (2-D value noise + fbm, cellular for craters) ─────────────
  const N = /* glsl */`
float _h(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+19.19);return fract(p.x*p.y);}
float _vn(vec2 p){
  vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
  return mix(mix(_h(i),_h(i+vec2(1,0)),u.x),mix(_h(i+vec2(0,1)),_h(i+vec2(1,1)),u.x),u.y);
}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*_vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
float fbm3(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*_vn(p);p=p*2.1+vec2(3.1,7.4);a*=.5;}return v;}
`;

  // ── Planet vertex ───────────────────────────────────────────────────────────
  const PV = /* glsl */`
precision highp float;
varying vec2 vUv; varying vec3 vWN; varying vec3 vWP; varying vec3 vLP;
void main(){
  vUv=uv; vLP=position;
  vWN=normalize(mat3(modelMatrix)*normal);
  float d=(fract(sin(dot(position.xy,vec2(12.98,78.23)))*43758.5)
          +fract(sin(dot(position.yz,vec2(39.98,12.23)))*43758.5)-1.)*0.009;
  vec4 wp=modelMatrix*vec4(position+normal*d,1.); vWP=wp.xyz;
  gl_Position=projectionMatrix*viewMatrix*wp;
}`;

  // ── Planet fragment ─────────────────────────────────────────────────────────
  // Bands drift with uTime -> visually animated texture surface
  const PF = /* glsl */`
precision highp float;
${N}
varying vec2 vUv; varying vec3 vWN; varying vec3 vWP; varying vec3 vLP;
uniform float uTime; uniform vec3 uLD;

void main(){
  vec3 p=normalize(vLP);
  // Primary domain-warp — bands scroll rightward with time
  vec2 uv0=p.xz*2.8+vec2(uTime*0.055, p.y*1.1);
  float f1=fbm(uv0);
  float f2=fbm(uv0+vec2(f1*2.4,f1*1.8)+vec2(3.9,6.2));
  // Fine detail
  vec2 uv2=p.xz*6.5+vec2(uTime*0.085, p.y*0.9)+vec2(f1,f2)*1.5;
  float det=fbm3(uv2);
  // Multi-harmonic bands
  float by=p.y+(f1-.5)*.65+(f2-.5)*.28;
  float b1=.5+.5*sin(by*9.2);
  float b2=.5+.5*sin(by*21.+f1*3.5);
  float b3=.5+.5*sin(by*42.+f2*5.2);
  float b4=.5+.5*sin(by*80.+det*8.);
  float bv=b1*.42+b2*.28+b3*.18+b4*.12;
  bv=mix(bv,det,0.16); bv=clamp(pow(bv,1.3),0.,1.);

  // Palette
  vec3 c0=vec3(0.01,0.04,0.06), c1=vec3(0.00,0.18,0.16), c2=vec3(0.01,0.32,0.27),
       c3=vec3(0.03,0.52,0.42), c4=vec3(0.02,0.70,0.58), c5=vec3(0.00,0.90,0.76),
       c6=vec3(0.22,0.40,0.14), c7=vec3(0.30,0.22,0.08);
  vec3 sc=c0;
  sc=mix(sc,c1,smoothstep(0.00,0.16,bv)); sc=mix(sc,c2,smoothstep(0.16,0.33,bv));
  sc=mix(sc,c3,smoothstep(0.33,0.52,bv)); sc=mix(sc,c4,smoothstep(0.52,0.70,bv));
  sc=mix(sc,c5,smoothstep(0.70,0.86,bv)); sc=mix(sc,c6,smoothstep(0.86,1.00,bv));
  sc=mix(sc,c6*.85,clamp((f2-.58)*2.8,0.,1.)*.25);
  sc+=sc*clamp((det-.58)*.8,0.,.18);

  // Lighting
  vec3 N2=normalize(vWN), vd=normalize(cameraPosition-vWP);
  float diff=max(dot(N2,uLD),0.); float term=smoothstep(-.10,.14,diff);
  vec3 hd=normalize(uLD+vd);
  float spec=pow(max(dot(N2,hd),0.),22.)*.30;
  float shad=smoothstep(.18,-.10,diff);
  vec3 col=sc*(.025+pow(diff,.65)*term)+vec3(0.,0.90,0.84)*spec*term+c7*shad*.38;
  // Fresnel haze
  col+=vec3(0.,0.52,0.48)*pow(1.-max(dot(N2,vd),0.),4.)*.12*term;
  // Pole darkening
  col*=1.-p.y*p.y*.42;
  gl_FragColor=vec4(col,1.);
}`;

  // ── Atmosphere ──────────────────────────────────────────────────────────────
  const AV = /* glsl */`
precision highp float;
varying vec3 vN,vVP,vWN;
void main(){
  vN=normalize(normalMatrix*normal);
  vWN=normalize(mat3(modelMatrix)*normal);
  vec4 mv=modelViewMatrix*vec4(position,1.); vVP=mv.xyz;
  gl_Position=projectionMatrix*mv;
}`;
  const AF = /* glsl */`
precision mediump float;
varying vec3 vN,vVP,vWN; uniform vec3 uLD;
void main(){
  vec3 vd=normalize(-vVP);
  float rim=pow(1.-max(dot(normalize(vN),vd),0.),5.5);
  float lit=max(dot(vWN,uLD),0.); float term=smoothstep(-.05,.20,lit);
  vec3 col=mix(vec3(0.,.40,.38),vec3(0.,.82,1.),term);
  gl_FragColor=vec4(col,rim*.065*mix(.3,1.,term));
}`;

  // ── Moon vertex ─────────────────────────────────────────────────────────────
  const MV = /* glsl */`
precision highp float;
varying vec3 vWN,vWP,vLP;
void main(){
  vWN=normalize(mat3(modelMatrix)*normal); vLP=position;
  vec4 wp=modelMatrix*vec4(position,1.); vWP=wp.xyz;
  gl_Position=projectionMatrix*viewMatrix*wp;
}`;

  // ── Moon fragment — cellular craters + realistic lighting ───────────────────
  const MF = /* glsl */`
precision highp float;
varying vec3 vWN,vWP,vLP;
uniform vec3 uLD; uniform float uSeed;

float _h(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+19.19);return fract(p.x*p.y);}
float _vn(vec2 p){
  vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
  return mix(mix(_h(i),_h(i+vec2(1,0)),u.x),mix(_h(i+vec2(0,1)),_h(i+vec2(1,1)),u.x),u.y);
}
// Cellular (Voronoi) distance — creates crater-like bowl shapes
float cel(vec2 p, float seed){
  vec2 i=floor(p); float md=8.;
  for(int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++){
    vec2 c=i+vec2(float(dx),float(dy));
    vec2 pt=c+vec2(_h(c+seed),_h(c+seed+3.7));
    md=min(md,length(p-pt));
  }
  return md;
}

void main(){
  vec3 p=normalize(vLP);
  float lon=atan(p.z,p.x)*.15915+.5;
  float lat=acos(clamp(p.y,-1.,1.))*.31831;
  vec2 uv=vec2(lon,lat);

  // Three crater scales
  float c1=cel(uv*5.+uSeed, uSeed);
  float c2=cel(uv*13.+uSeed*2.1, uSeed*1.3);
  float c3=cel(uv*30.+uSeed*3.8, uSeed*2.7);

  // Dark crater floor + bright rim
  float floor1=smoothstep(.40,.15,c1)*.40+smoothstep(.25,.08,c2)*.22+smoothstep(.13,.04,c3)*.12;
  float rim1=(smoothstep(.15,.40,c1)*smoothstep(.55,.40,c1))*.18
            +(smoothstep(.08,.25,c2)*smoothstep(.35,.25,c2))*.09;

  // Fine terrain
  float terrain=_vn(uv*18.+uSeed)*.5+_vn(uv*44.+uSeed*1.4)*.3+_vn(uv*90.+uSeed*2.9)*.15;

  // Surface colour
  vec3 base=vec3(.52,.49,.46);
  vec3 sc=base+terrain*.12*vec3(1.1,1.05,1.)-vec3(floor1*.14);
  sc=mix(sc,vec3(.27,.25,.22),floor1*.75);
  sc=mix(sc,vec3(.70,.67,.64),rim1*.65);

  // Lighting
  vec3 N2=normalize(vWN), vd=normalize(cameraPosition-vWP);
  float diff=max(dot(N2,uLD),0.); float term=smoothstep(-.04,.08,diff);
  float spec=pow(max(dot(normalize(uLD+vd),N2),0.),64.)*.04;
  vec3 col=sc*(.01+diff*term)+vec3(spec);
  col+=vec3(.04,.05,.07)*pow(1.-max(dot(N2,vd),0.),5.)*.06;
  gl_FragColor=vec4(col,1.);
}`;

  // ── Scene constants ─────────────────────────────────────────────────────────
  const PR = 1.80;   // planet radius
  const PX = 0.05;   // planet base X (slight right)
  const PY = -1.20;  // planet base Y (lower half of screen)

  // Moon 1 (larger), Moon 2 (smaller) — clearly different sizes
  const M1R = 0.17, M1O = 2.30;   // radius, orbit radius
  const M2R = 0.10, M2O = 3.05;
  // Orbital speeds: 1 orbit in ~60 s and ~90 s respectively
  const M1S = 0.105, M2S = 0.070;  // rad/s

  // ── State ───────────────────────────────────────────────────────────────────
  var _container = null;
  var _renderer = null;
  var _scene = null;
  var _camera = null;
  var _planet = null;
  var _atmo = null;
  var _moon1 = null;
  var _moon2 = null;
  var _pGeo, _pMat, _aGeo, _aMat;
  var _rafId = 0;
  var _rT = null;
  var _onMouse, _onScroll, _onTS, _onTM, _onResize, _onVis;

  function init() {
    // WebGL probe
    var probe = document.createElement('canvas');
    if (!probe.getContext('webgl') && !probe.getContext('webgl2')) return;

    // ── Container div ──────────────────────────────────────────────────────
    _container = document.createElement('div');
    _container.setAttribute('aria-hidden', 'true');
    _container.style.position = 'fixed';
    _container.style.inset = '0';
    _container.style.zIndex = '2';
    _container.style.pointerEvents = 'none';
    document.body.appendChild(_container);

    // ── Performance tier ──────────────────────────────────────────────────
    var ua  = navigator.userAgent;
    var ios = /iPhone|iPad|iPod/.test(ua);
    var mob = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
    var low = mob || (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4);
    var dpr  = low ? Math.min(window.devicePixelRatio, 1) : Math.min(window.devicePixelRatio, 1.5);
    var seg  = low ? 72 : 128;   // planet sphere segments
    var mseg = low ? 20 : 36;    // moon sphere segments

    // ── Renderer ─────────────────────────────────────────────────────────
    _renderer = new THREE.WebGLRenderer({
      antialias: !low, alpha: true,
      powerPreference: ios ? 'default' : 'high-performance',
    });
    _renderer.setPixelRatio(dpr);
    _renderer.setSize(window.innerWidth, window.innerHeight);
    _renderer.setClearColor(0x000000, 0);
    _renderer.toneMapping         = THREE.ACESFilmicToneMapping;
    _renderer.toneMappingExposure = 1.15;

    var cvs = _renderer.domElement;
    cvs.style.position = 'fixed';
    cvs.style.top = '0';
    cvs.style.left = '0';
    cvs.style.width = '100%';
    cvs.style.height = '100%';
    cvs.style.pointerEvents = 'none';
    _container.appendChild(cvs);

    // ── Scene / camera ────────────────────────────────────────────────────
    _scene  = new THREE.Scene();
    _camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
    _camera.position.z = 4;

    // Shared light direction
    var ld = new THREE.Vector3(-0.55, 0.72, 0.38).normalize();

    // ── Planet ────────────────────────────────────────────────────────────
    _pGeo = new THREE.SphereGeometry(PR, seg, seg);
    _pMat = new THREE.ShaderMaterial({
      vertexShader: PV, fragmentShader: PF,
      uniforms: { uTime:{ value:0 }, uLD:{ value:ld } },
    });
    _planet = new THREE.Mesh(_pGeo, _pMat);
    _planet.rotation.z = THREE.MathUtils.degToRad(15);  // axial tilt
    _planet.position.set(PX, PY, 0);
    _planet.renderOrder = 1;
    _scene.add(_planet);

    // ── Atmosphere ────────────────────────────────────────────────────────
    _aGeo = new THREE.SphereGeometry(PR * 1.020, Math.ceil(seg * 0.5), Math.ceil(seg * 0.5));
    _aMat = new THREE.ShaderMaterial({
      vertexShader: AV, fragmentShader: AF,
      uniforms: { uLD:{ value:ld } },
      transparent:true, blending:THREE.NormalBlending, depthWrite:false, depthTest:true,
    });
    _atmo = new THREE.Mesh(_aGeo, _aMat);
    _atmo.position.copy(_planet.position);
    _atmo.renderOrder = 2;
    _scene.add(_atmo);

    // ── Moons ─────────────────────────────────────────────────────────────
    function makeMoon(r, seed) {
      var g = new THREE.SphereGeometry(r, mseg, mseg);
      var m = new THREE.ShaderMaterial({
        vertexShader: MV, fragmentShader: MF,
        uniforms: { uLD:{ value:ld }, uSeed:{ value:seed } },
      });
      var mesh = new THREE.Mesh(g, m);
      mesh.renderOrder = 1;
      _scene.add(mesh);
      return { mesh: mesh, geo: g, mat: m };
    }
    _moon1 = makeMoon(M1R, 1.73);
    _moon2 = makeMoon(M2R, 4.29);

    // ── Input ─────────────────────────────────────────────────────────────
    var tMX = 0, tMY = 0, sMX = 0, sMY = 0;
    var scrollY = 0, lastScrollY = 0, totalRot = 0;
    var mVel1 = 0, mVel2 = 0;   // scroll-driven moon velocity

    _onMouse = function(e) {
      tMX = (e.clientX / window.innerWidth - .5) * 2;
      tMY = -(e.clientY / window.innerHeight - .5) * 2;
    };
    _onScroll = function() { scrollY = window.scrollY; };
    var lastTY = 0;
    _onTS = function(e) { lastTY = e.touches[0].clientY; };
    _onTM = function(e) {
      var dy = lastTY - e.touches[0].clientY; lastTY = e.touches[0].clientY; scrollY += dy * .8;
    };
    window.addEventListener('mousemove', _onMouse,  {passive:true});
    window.addEventListener('scroll',    _onScroll, {passive:true});
    window.addEventListener('touchstart',_onTS,     {passive:true});
    window.addEventListener('touchmove', _onTM,     {passive:true});

    // ── Resize ────────────────────────────────────────────────────────────
    _onResize = function() {
      clearTimeout(_rT); _rT = setTimeout(function() {
        _camera.aspect = window.innerWidth / window.innerHeight;
        _camera.updateProjectionMatrix();
        _renderer.setSize(window.innerWidth, window.innerHeight);
      }, 100);
    };
    window.addEventListener('resize', _onResize);

    // ── Moon orbit angles (start offset so moons are visible immediately) ─
    var a1 = 0.4, a2 = 2.2;

    // ── Animation loop ────────────────────────────────────────────────────
    var t0 = performance.now(), last = t0;

    function animate() {
      _rafId = requestAnimationFrame(animate);
      var now = performance.now();
      var dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      var elapsed = (now - t0) / 1000;

      // Smooth mouse
      sMX += (tMX - sMX) * .038; sMY += (tMY - sMY) * .038;

      // Scroll
      var sd = scrollY - lastScrollY; lastScrollY = scrollY;
      var rotD = sd * .0005; if (Math.abs(rotD) > .035) rotD = Math.sign(rotD) * .035;
      totalRot += rotD;

      // Planet: rotate RIGHT = positive Y axis, 0.10 rad/s
      _planet.rotation.y = elapsed * 0.10 + totalRot;
      _planet.rotation.x = totalRot * 0.08;   // slight tilt from scroll
      _planet.position.x = PX + sMX * .04;
      _planet.position.y = PY + sMY * .03;

      _atmo.position.copy(_planet.position);

      // Light direction follows mouse subtly
      ld.set(-0.55 + sMX * .08, 0.72 + sMY * .08, 0.38).normalize();
      _pMat.uniforms['uTime'].value = elapsed;

      // Moon orbits — scroll adds a velocity burst (same direction)
      if (Math.abs(sd) > 0.5) { mVel1 += sd * .00022; mVel2 += sd * .00016; }
      var decay = Math.pow(0.90, 60 * dt);
      mVel1 *= decay; mVel2 *= decay;

      a1 += (M1S + mVel1) * dt;
      a2 += (M2S + mVel2) * dt;

      // Moon 1: 25-degree inclined orbit (XY projection + slight Z)
      _moon1.mesh.position.set(
        _planet.position.x + Math.cos(a1) * M1O,
        _planet.position.y + Math.sin(a1) * M1O * 0.28,
        Math.sin(a1) * M1O * 0.55
      );

      // Moon 2: 38-degree different inclination, opposite initial phase
      _moon2.mesh.position.set(
        _planet.position.x + Math.cos(a2) * M2O,
        _planet.position.y + Math.sin(a2) * M2O * 0.20,
        Math.cos(a2 * 0.8) * M2O * 0.60
      );

      _renderer.render(_scene, _camera);
    }
    animate();

    _onVis = function() {
      if (document.hidden) cancelAnimationFrame(_rafId);
      else { last = performance.now(); animate(); }
    };
    document.addEventListener('visibilitychange', _onVis);
  }

  function destroy() {
    cancelAnimationFrame(_rafId);
    clearTimeout(_rT);
    window.removeEventListener('mousemove',   _onMouse);
    window.removeEventListener('scroll',      _onScroll);
    window.removeEventListener('touchstart',  _onTS);
    window.removeEventListener('touchmove',   _onTM);
    window.removeEventListener('resize',      _onResize);
    document.removeEventListener('visibilitychange', _onVis);

    if (_pGeo)       _pGeo.dispose();
    if (_pMat)       _pMat.dispose();
    if (_aGeo)       _aGeo.dispose();
    if (_aMat)       _aMat.dispose();
    if (_moon1) { _moon1.geo.dispose(); _moon1.mat.dispose(); }
    if (_moon2) { _moon2.geo.dispose(); _moon2.mat.dispose(); }
    if (_renderer)   _renderer.dispose();

    if (_container && _container.parentNode) {
      _container.parentNode.removeChild(_container);
    }

    _container = null;
    _renderer = null;
    _scene = null;
    _camera = null;
    _planet = null;
    _atmo = null;
    _moon1 = null;
    _moon2 = null;
    _pGeo = null; _pMat = null;
    _aGeo = null; _aMat = null;
    _rafId = 0;
    _rT = null;
  }

  return { init: init, destroy: destroy };
})();
