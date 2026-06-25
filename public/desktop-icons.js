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

  // ═══ FOLDER ═══ (16x16) Classic yellow folder with tab, shading, highlights
  var folderPal = {
    'o': '#6B4E14', // outline dark
    'O': '#8B6914', // outline mid
    'T': '#FDD835', // tab highlight
    't': '#F9A825', // tab mid
    'H': '#FFE082', // body highlight
    'L': '#FFC107', // body light
    'M': '#FFB300', // body mid
    'D': '#F57F17', // body dark/shadow
    'S': '#E65100', // bottom shadow
    'h': '#FFF9C4', // top shine
  };
  var folderMap = [
    '................',
    '..oooooo........',
    '.oTThhhto.......',
    '.otTTTTtooooooo.',
    'oHHHHHHHHHHHHHo.',
    'oHhhhhhhhhhhhHo.',
    'oHLLLLLLLLLLLHo.',
    'oHLMMMMMMMMMLHo.',
    'oHLMMMMMMMMMLHo.',
    'oHLMMMMMMMMMLHo.',
    'oHLMMMMMMMMMLHo.',
    'oHLMMMMMMMMMLHo.',
    'oHDDDDDDDDDDDHo.',
    'oODDDDDDDDDDDOo.',
    '.ooooooooooooo..',
    '................',
  ];

  // ═══ CHROME BROWSER ═══ (16x16) Recognizable Chrome icon
  var chromePal = {
    'o': '#263238', // outline
    'R': '#EA4335', // red
    'r': '#C62828', // red dark
    'G': '#34A853', // green
    'g': '#1B5E20', // green dark
    'Y': '#FBBC05', // yellow
    'y': '#F57F17', // yellow dark
    'B': '#4285F4', // blue
    'b': '#1565C0', // blue dark
    'W': '#FFFFFF', // white ring
    'w': '#E0E0E0', // white shadow
    'C': '#BBDEFB', // center highlight
  };
  var chromeMap = [
    '......oooo......',
    '....ooRRRRoo....',
    '...oRRRRRRRRo...',
    '..oRRRRRRRRRRo..',
    '.oRRRRoWWoYYYYo.',
    '.oRRRoWBBWoYYYo.',
    'oRRRRoWBBWoYYYYo',
    'oGGGGoWBbWoYYYYo',
    'oGGGGoWbbWoyyyyo',
    'oGGGGgowwogyyyyo',
    '.oGGGGooooyyyy..',
    '.oGGGGGGGGyyyy..',
    '..oGGGGGggyyo...',
    '...oggggggoo....',
    '....oooooo......',
    '................',
  ];

  // ═══ TERMINAL ═══ (16x16) Dark console with prompt
  var termPal = {
    'o': '#1a1a2e', // outer dark
    'F': '#2d2d4a', // frame
    'B': '#0f0f1a', // bg dark
    'b': '#161628', // bg lighter
    'T': '#3a3a5c', // title bar
    'r': '#FF5F56', // close
    'y': '#FFBD2E', // minimize
    'g': '#27C93F', // maximize
    'G': '#50FA7B', // green text
    'D': '#2A6A3B', // dim green
    'c': '#6272A4', // comment gray
    'P': '#8BE9FD', // cyan prompt
    'W': '#F8F8F2', // white text
  };
  var termMap = [
    'FFFFFFFFFFFFFFFF',
    'FTTTTTTTTTTTTTtF',
    'FT.r.y.g......TF',
    'FTTTTTTTTTTTTTTF',
    'FB..............F',
    'FB.PG.GGGG......F',
    'FB..............F',
    'FB.PD.WW.WW.....F',
    'FB..............F',
    'FB.Pc.cccc......F',
    'FB..............F',
    'FB.PG.GG.GGG....F',
    'FB..............F',
    'FB.PD.D_........F',
    'FB..............F',
    'FFFFFFFFFFFFFFFF',
  ];

  // ═══ NOTES ═══ (16x16) Notepad with yellow header, lines, dog-ear
  var notesPal = {
    'o': '#78716C', // outline
    'P': '#FAFAF9', // page white
    'p': '#E7E5E4', // page shadow
    'Y': '#FDE047', // yellow header
    'y': '#EAB308', // yellow dark
    'L': '#D6D3D1', // line
    'R': '#DC2626', // red margin
    'B': '#3B82F6', // blue text
    'b': '#93C5FD', // blue light
    'G': '#A8A29E', // gray
    'D': '#44403C', // dog-ear shadow
    'H': '#FEF9C3', // yellow highlight
  };
  var notesMap = [
    '..ooooooooooDD..',
    '.oPPPPPPPPPoDP..',
    '.oYYYYYYYYYoP...',
    '.oHHHHHHHHHo....',
    '.oP.R.PPPPPo....',
    '.oP.R.BBbPPo....',
    '.oP.R.PPPPPo....',
    '.oP.R.BbBPPo....',
    '.oLLLLLLLLLo....',
    '.oP.R.PPPPPo....',
    '.oP.R.BBPPPo....',
    '.oLLLLLLLLLo....',
    '.oP.R.PPPPPo....',
    '.oP.R.BPPPPo....',
    '.oppppppppppo....',
    '..oooooooooo....',
  ];

  // ═══ MUSIC ═══ (16x16) Purple music player with note
  var musicPal = {
    'o': '#1a0a30', // outline
    'D': '#2D1B4E', // dark purple
    'P': '#7C3AED', // purple
    'p': '#6D28D9', // purple mid
    'L': '#A78BFA', // lavender
    'M': '#C084FC', // light purple
    'N': '#FFFFFF', // note white
    'n': '#E0E0FF', // note shadow
    'G': '#34D399', // green accent
    'K': '#F472B6', // pink accent
    'H': '#DDD6FE', // highlight
  };
  var musicMap = [
    '....oooooo......',
    '..ooPPPPPPoo....',
    '.oPPPPPPPPPPo...',
    '.oPPLLLLLLPPo...',
    'oPDDDDDDDDDDPo..',
    'oPD..NNNNN.DPo..',
    'oPD..N...N.DPo..',
    'oPD..N...N.DPo..',
    'oPD..N...NNDPo..',
    'oPD..N....NDPo..',
    'oPD.NN....NDPo..',
    'oPDNNN...NNDPo..',
    '.oPD.NNN..DPo...',
    '.oPPDDDDDDPPo...',
    '..ooPPPPPPoo....',
    '....oooooo......',
  ];

  // ═══ WINDOWS ═══ (16x16) Classic 4-pane Windows logo with perspective
  var winPal = {
    'o': '#0C0C18', // outline
    'B': '#00A4EF', // blue
    'b': '#0078D4', // blue dark
    'G': '#7FBA00', // green
    'g': '#5C8A00', // green dark
    'Y': '#FFB900', // yellow
    'y': '#D48C00', // yellow dark
    'R': '#F25022', // red
    'r': '#C13B1B', // red dark
    '.': null,
  };
  var winMap = [
    '................',
    '..ooooo.ooooo...',
    '..oRRRo.oGGGo...',
    '..oRRRo.oGGGo...',
    '..oRrRo.oGgGo...',
    '..orrrr.ogggo...',
    '..ooooo.ooooo...',
    '................',
    '..ooooo.ooooo...',
    '..oBBBo.oYYYo...',
    '..oBBBo.oYYYo...',
    '..oBbBo.oYyYo...',
    '..obbbo.oyyyo...',
    '..ooooo.ooooo...',
    '................',
    '................',
  ];

  // ═══ ZOOEY TRAY ═══ (14x12) Tiny alien UFO
  var zooeyPal = {
    'o': '#03010A', // outline
    'g': '#78BFEE', // glass
    'G': '#C8E8FF', // glass highlight
    'A': '#7BDB5E', // alien green
    'a': '#A8F07A', // alien light
    'E': '#050D05', // eye
    'W': '#FFFFFF', // white
    'I': '#5DE85D', // iris
    'M': '#3A8C2A', // mouth
    'S': '#1565C0', // saucer blue
    's': '#071A50', // saucer dark
    'L': '#0D47A1', // saucer mid
    'Y': '#FFF176', // thruster yellow
    'O': '#FF8F00', // thruster orange
    '1': '#FF5252', '2': '#FFD740', '3': '#69F0AE',
    '4': '#40C4FF', '5': '#7C4DFF', '6': '#FF4081',
  };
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

  // ═══ FILE EXPLORER ═══ (16x16) File manager with sidebar and files
  var explorerPal = {
    'o': '#1E293B', // frame
    'F': '#334155', // frame border
    'T': '#3B82F6', // title bar
    't': '#2563EB', // title dark
    'r': '#FF5F56', 'y': '#FFBD2E', 'g': '#27C93F',
    'S': '#0F172A', // sidebar
    'B': '#1E293B', // body
    'f': '#F0C848', // folder yellow
    'e': '#D4A020', // folder dark
    'W': '#94A3B8', // file white
    'w': '#64748B', // file gray
    'H': '#60A5FA', // highlight
  };
  var explorerMap = [
    'FFFFFFFFFFFFFFFF',
    'FTTTTTTTTTTTTTtF',
    'FT.r.y.g......TF',
    'FTTTTTTTTTTTTTTF',
    'FSSB............F',
    'FSfB.fe.WW.fe..F',
    'FSSB.fe.WW.fe..F',
    'FSfB............F',
    'FSSB.WW.fe.WW..F',
    'FSfB.WW.fe.WW..F',
    'FSSB............F',
    'FSfB.fe.WW.fe..F',
    'FSSB.fe.ww.fe..F',
    'FSSB............F',
    'FHHHHHHHHHHHHHHF',
    'FFFFFFFFFFFFFFFF',
  ];

  // ── Apply to page ──
  function applyIcons() {
    var DESK_SCALE = 3;
    var TASK_SCALE = 2;

    var desktopMap = {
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
      var def = desktopMap[name];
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
  }

  return { applyIcons: applyIcons };
})();
