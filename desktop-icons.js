const ICONS = (() => {

  function renderMap(map, palette) {
    var h = map.length, w = map[0].length;
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var ctx = c.getContext('2d');
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var ch = map[y][x];
        if (ch === '.' || !palette[ch]) continue;
        ctx.fillStyle = palette[ch];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return c;
  }

  function scaleCanvas(src, scale) {
    var c = document.createElement('canvas');
    c.width = src.width * scale;
    c.height = src.height * scale;
    c.style.imageRendering = 'pixelated';
    var ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }

  // ═══════════════════════════════════════════════════════════
  //  PIXEL ART ICON DEFINITIONS (16x16 grids)
  // ═══════════════════════════════════════════════════════════

  // ── FOLDER (open style, detailed shading) ──
  var folderMap = [
    '................',
    '..oooooo........',
    '.oTThhhho.......',
    '.otTTTTToooooooo',
    'oHHHHHHHHHHHHHHo',
    'oHhhhhhhhhhhhHHo',
    'oHLLLLLLLLLLLHo.',
    'oHLMMMMMMMMMMLo.',
    'oHLMMMMMMMMMMLo.',
    'oHLMMMMMMMMMMLo.',
    'oHLMMMMMMMMMMLo.',
    'oHLMMMMMMMMMMLo.',
    'oHDDDDDDDDDDDDo.',
    'oODDDDDDDDDDDOo.',
    '.oooooooooooooo.',
    '................',
  ];
  var folderPal = {
    o:'#6B4E14',O:'#8B6914',T:'#FDD835',t:'#F9A825',
    H:'#FFE082',h:'#FFF9C4',L:'#FFC107',M:'#FFB300',D:'#F57F17',
  };

  // ── CHROME BROWSER ──
  var chromeMap = [
    '......oooo......',
    '....oRRRRRRo....',
    '...oRRRRRRRRo...',
    '..oRRRRrrRRRRo..',
    '.oRRRRowwoYYYYo.',
    '.oRRRowBBBwoYYo.',
    'oRRRRwBBBBwYYYYo',
    'oGGGGwBBBBwyyyyo',
    'oGGGGowBBwoyyyyo',
    'oGGGGoowwooyyyyo',
    '.oGGGGooooyyyyo.',
    '.oGGGGGGGGyyyyo.',
    '..oGGGGGGyyyyo..',
    '...oGGGGyyyyo...',
    '....oooooooo....',
    '................',
  ];
  var chromePal = {
    o:'#263238',R:'#EA4335',r:'#C62828',G:'#34A853',g:'#1B5E20',
    Y:'#FBBC05',y:'#F57F17',B:'#4285F4',b:'#1565C0',w:'#FFFFFF',W:'#E0E0E0',
  };

  // ── TERMINAL ──
  var termMap = [
    'FFFFFFFFFFFFFFFF',
    'FTTTTTTTTTTTTTtF',
    'FTxryxgxxxxxxxTF',
    'FTTTTTTTTTTTTTTF',
    'FBBBBBBBBBBBBBBBF',
    'FBxPGxGGGGxxxxxBF',
    'FBBBBBBBBBBBBBBBF',
    'FBxPDxWWxWWxxxxBF',
    'FBBBBBBBBBBBBBBBF',
    'FBxPcxccccxxxxxBF',
    'FBBBBBBBBBBBBBBBF',
    'FBxPGxGGxGGGxxxBF',
    'FBBBBBBBBBBBBBBBF',
    'FBxPDxDxxxxxxxxBF',
    'FBBBBBBBBBBBBBBBF',
    'FFFFFFFFFFFFFFFF',
  ];
  var termPal = {
    F:'#2d2d4a',T:'#3a3a5c',t:'#2d2d4a',B:'#0f0f1a',
    r:'#FF5F56',y:'#FFBD2E',g:'#27C93F',
    G:'#50FA7B',D:'#2A6A3B',P:'#8BE9FD',W:'#F8F8F2',c:'#6272A4',x:null,
  };

  // ── NOTES / NOTEPAD ──
  var notesMap = [
    '..oooooooooooo..',
    '.oPPPPPPPPPPoDo.',
    '.oYYYYYYYYYYoPo.',
    '.oHHHHHHHHHHo...',
    '.oPxRxPPPPPPo...',
    '.oPxRxBBbBPPo...',
    '.oPxRxPPPPPPo...',
    '.oPxRxBBbPPPo...',
    '.oLLLLLLLLLLo...',
    '.oPxRxPPPPPPo...',
    '.oPxRxBBPPPPo...',
    '.oLLLLLLLLLLo...',
    '.oPxRxPPPPPPo...',
    '.oPxRxBPPPPPo...',
    '.opppppppppppo...',
    '..oooooooooo....',
  ];
  var notesPal = {
    o:'#78716C',P:'#FAFAF9',p:'#E7E5E4',Y:'#FDE047',y:'#EAB308',
    H:'#FEF9C3',L:'#D6D3D1',R:'#DC2626',B:'#3B82F6',b:'#93C5FD',
    D:'#44403C',G:'#A8A29E',x:null,
  };

  // ── MUSIC PLAYER ──
  var musicMap = [
    '....oooooooo....',
    '...oPPPPPPPPo...',
    '..oPPLLLLLLPPo..',
    '.oPPLLLLLLLLPPo.',
    '.oPDDDDDDDDDDPo.',
    'oPDDxNNNNNxDDPo.',
    'oPDDxNxxxNxDDPo.',
    'oPDDxNxxxNxDDPo.',
    'oPDDxNxxxNNDDPo.',
    'oPDDxNxxxxNDDPo.',
    'oPDDNNxxxxNDDPo.',
    '.oPDNNNxNNNDPo..',
    '.oPPDxNNNxDPPo..',
    '..oPPDDDDDPPo...',
    '...ooPPPPPoo....',
    '....oooooo......',
  ];
  var musicPal = {
    o:'#1a0a30',D:'#2D1B4E',P:'#7C3AED',p:'#6D28D9',
    L:'#A78BFA',M:'#C084FC',N:'#FFFFFF',n:'#E0E0FF',
    G:'#34D399',K:'#F472B6',H:'#DDD6FE',x:null,
  };

  // ── WINDOWS LOGO ──
  var winMap = [
    '................',
    '..ooooo.ooooo...',
    '..oRRRo.oGGGo...',
    '..oRRRo.oGGGo...',
    '..oRrRo.oGgGo...',
    '..ooooo.ooooo...',
    '................',
    '................',
    '..ooooo.ooooo...',
    '..oBBBo.oYYYo...',
    '..oBBBo.oYYYo...',
    '..oBbBo.oYyYo...',
    '..ooooo.ooooo...',
    '................',
    '................',
    '................',
  ];
  var winPal = {
    o:'#0C0C18',B:'#00A4EF',b:'#0078D4',G:'#7FBA00',g:'#5C8A00',
    Y:'#FFB900',y:'#D48C00',R:'#F25022',r:'#C13B1B',
  };

  // ── ZOOEY TRAY ──
  var zooeyMap = [
    '...oooooo...',
    '..oGgggggo..',
    '.oGAaaaAAgo.',
    '.ogAEEAAEEo.',
    '.ogAWEAAWEo.',
    '.ogAIEAAIEo.',
    '.ogAAMMMAAo.',
    'ooSSSSSSSSoo',
    'os12345612so',
    '.oLLLLLLLLo.',
    '..oYYYYYYo..',
    '...oOOOOo...',
  ];
  var zooeyPal = {
    o:'#03010A',g:'#78BFEE',G:'#C8E8FF',A:'#7BDB5E',a:'#A8F07A',
    E:'#050D05',W:'#FFFFFF',I:'#5DE85D',M:'#3A8C2A',
    S:'#1565C0',s:'#071A50',L:'#0D47A1',Y:'#FFF176',O:'#FF8F00',
    '1':'#FF5252','2':'#FFD740','3':'#69F0AE','4':'#40C4FF','5':'#7C4DFF','6':'#FF4081',
  };

  // ── FILE EXPLORER ──
  var explorerMap = [
    'FFFFFFFFFFFFFFFF',
    'FTTTTTTTTTTTTTtF',
    'FTxryxgxxxxxxxTF',
    'FTTTTTTTTTTTTTTF',
    'FSSBBBBBBBBBBBxF',
    'FSfBxfexWWxfexBF',
    'FSSBxfexWWxfexBF',
    'FSfBBBBBBBBBBBxF',
    'FSSBxWWxfexWWxBF',
    'FSfBxWWxfexWWxBF',
    'FSSBBBBBBBBBBBxF',
    'FSfBxfexWWxfexBF',
    'FSSBxfexwwxfexBF',
    'FSSBBBBBBBBBBBxF',
    'FHHHHHHHHHHHHHHF',
    'FFFFFFFFFFFFFFFF',
  ];
  var explorerPal = {
    F:'#334155',T:'#3B82F6',t:'#2563EB',S:'#0F172A',B:'#1E293B',
    r:'#FF5F56',y:'#FFBD2E',g:'#27C93F',
    f:'#F0C848',e:'#D4A020',W:'#94A3B8',w:'#64748B',H:'#60A5FA',x:null,
  };

  // ═══════════════════════════════════════════════════════════
  //  DRAG + SELECT BEHAVIOR
  // ═══════════════════════════════════════════════════════════

  var selectedIcon = null;
  var dragState = null; // { el, startX, startY, origLeft, origTop, moved }

  function setupDragAndSelect() {
    // Click anywhere to deselect
    document.addEventListener('mousedown', function(e) {
      if (!e.target.closest('.desktop-icon')) {
        if (selectedIcon) {
          selectedIcon.classList.remove('selected');
          selectedIcon = null;
        }
      }
    });

    var icons = document.querySelectorAll('.desktop-icon');
    for (var i = 0; i < icons.length; i++) {
      var icon = icons[i];

      // Make each icon absolutely positioned for dragging
      var rect = icon.getBoundingClientRect();
      var parent = icon.parentElement;
      var parentRect = parent.getBoundingClientRect();

      icon.style.position = 'absolute';
      icon.style.left = (rect.left - parentRect.left) + 'px';
      icon.style.top = (rect.top - parentRect.top) + 'px';

      icon.addEventListener('mousedown', onIconMouseDown);
      icon.addEventListener('touchstart', onIconTouchStart, { passive: false });
    }

    // Convert parent to relative positioning
    var container = document.querySelector('.desktop-icons');
    if (container) {
      container.style.position = 'fixed';
      container.style.top = '0';
      container.style.left = '0';
      container.style.right = '0';
      container.style.bottom = '0';
      container.style.display = 'block';
    }

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);
  }

  function onIconMouseDown(e) {
    e.preventDefault();
    e.stopPropagation();
    var icon = e.currentTarget;
    startDrag(icon, e.clientX, e.clientY);
  }

  function onIconTouchStart(e) {
    e.preventDefault();
    var icon = e.currentTarget;
    var t = e.touches[0];
    startDrag(icon, t.clientX, t.clientY);
  }

  function startDrag(icon, cx, cy) {
    // Select
    if (selectedIcon && selectedIcon !== icon) selectedIcon.classList.remove('selected');
    selectedIcon = icon;
    icon.classList.add('selected');

    dragState = {
      el: icon,
      startX: cx,
      startY: cy,
      origLeft: parseInt(icon.style.left) || 0,
      origTop: parseInt(icon.style.top) || 0,
      moved: false,
    };
    icon.classList.add('dragging');
  }

  function onMouseMove(e) {
    if (!dragState) return;
    var dx = e.clientX - dragState.startX;
    var dy = e.clientY - dragState.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragState.moved = true;
    if (dragState.moved) {
      dragState.el.style.left = (dragState.origLeft + dx) + 'px';
      dragState.el.style.top = (dragState.origTop + dy) + 'px';
    }
  }

  function onTouchMove(e) {
    if (!dragState) return;
    e.preventDefault();
    var t = e.touches[0];
    var dx = t.clientX - dragState.startX;
    var dy = t.clientY - dragState.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragState.moved = true;
    if (dragState.moved) {
      dragState.el.style.left = (dragState.origLeft + dx) + 'px';
      dragState.el.style.top = (dragState.origTop + dy) + 'px';
    }
  }

  function onMouseUp() {
    if (!dragState) return;
    dragState.el.classList.remove('dragging');
    dragState = null;
  }

  function onTouchEnd() {
    if (!dragState) return;
    dragState.el.classList.remove('dragging');
    dragState = null;
  }

  // ═══════════════════════════════════════════════════════════
  //  APPLY ICONS TO PAGE
  // ═══════════════════════════════════════════════════════════

  function applyIcons() {
    var DESK_SCALE = 3;
    var TASK_SCALE = 2;

    var desktopData = {
      'Documents': { map: folderMap, pal: folderPal },
      'Browser':   { map: chromeMap, pal: chromePal },
      'Terminal':  { map: termMap,   pal: termPal },
      'Notes':     { map: notesMap,  pal: notesPal },
      'Music':     { map: musicMap,  pal: musicPal },
    };

    // Replace desktop icons
    var deskIcons = document.querySelectorAll('.desktop-icon');
    for (var i = 0; i < deskIcons.length; i++) {
      var label = deskIcons[i].querySelector('span');
      var imgDiv = deskIcons[i].querySelector('.icon-img');
      if (!label || !imgDiv) continue;
      var name = label.textContent.trim();
      var def = desktopData[name];
      if (def) {
        var src = renderMap(def.map, def.pal);
        var scaled = scaleCanvas(src, DESK_SCALE);
        scaled.style.width = (src.width * DESK_SCALE) + 'px';
        scaled.style.height = (src.height * DESK_SCALE) + 'px';
        imgDiv.textContent = '';
        imgDiv.style.fontSize = '0';
        imgDiv.style.display = 'flex';
        imgDiv.style.alignItems = 'center';
        imgDiv.style.justifyContent = 'center';
        imgDiv.appendChild(scaled);
      }
    }

    // Replace taskbar icons
    var taskbarData = [
      { map: winMap, pal: winPal },
      { map: chromeMap, pal: chromePal },
      { map: explorerMap, pal: explorerPal },
      { map: termMap, pal: termPal },
    ];

    var taskbarIcons = document.querySelectorAll('.taskbar-icon');
    for (var j = 0; j < taskbarIcons.length; j++) {
      if (taskbarIcons[j].classList.contains('taskbar-zooey')) {
        var zSrc = renderMap(zooeyMap, zooeyPal);
        var zScaled = scaleCanvas(zSrc, TASK_SCALE);
        zScaled.style.width = (zSrc.width * TASK_SCALE) + 'px';
        zScaled.style.height = (zSrc.height * TASK_SCALE) + 'px';
        taskbarIcons[j].textContent = '';
        taskbarIcons[j].style.fontSize = '0';
        taskbarIcons[j].appendChild(zScaled);
        continue;
      }
      if (j < taskbarData.length) {
        var def = taskbarData[j];
        var tSrc = renderMap(def.map, def.pal);
        var tScaled = scaleCanvas(tSrc, TASK_SCALE);
        tScaled.style.width = (tSrc.width * TASK_SCALE) + 'px';
        tScaled.style.height = (tSrc.height * TASK_SCALE) + 'px';
        taskbarIcons[j].textContent = '';
        taskbarIcons[j].style.fontSize = '0';
        taskbarIcons[j].appendChild(tScaled);
      }
    }

    // Set up drag and select after icons are rendered
    setupDragAndSelect();
  }

  return { applyIcons: applyIcons };
})();
