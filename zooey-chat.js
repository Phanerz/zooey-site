const CHAT = (() => {
  const RESPONSES = [
    "Hey! I'm Zooey — your desktop AI buddy. Download me and I'll float right on your screen! 🛸",
    "I can help you with homework, coding, writing, file conversions, and way more. All from your desktop!",
    "Try asking me anything — I work with Qwen, DeepSeek, ChatGPT, Gemini, and Claude!",
    "I live on your desktop and I'm always here when you need me. No browser tabs needed!",
    "Want to see something cool? Download me and try dragging me around your screen! 😄",
    "I'm built for students — study modes for coding, grammar, maths, and research. All in one place!",
    "I can convert your files too — PDFs, Word docs, images, you name it. Right from the desktop!",
    "Think of me as your tiny alien assistant. I never sleep, and I never judge your 3am questions. 👽",
    "Fun fact: you can drag me around your screen! I bounce when you let go. Try it!",
    "I'm lightweight — under 100MB, no lag, no cloud uploads. Your privacy stays yours. 🔒"
  ];

  const DOUBLE_CLICK_MESSAGES = [
    "Hey! That tickles! 😄",
    "Whatcha need? Click me to chat! 💬",
    "I'm Zooey! Your desktop AI buddy 🛸",
    "Download me and I'll live on your screen! ✨",
    "Psst... try dragging me around! 🤫",
    "I can help with homework, coding, writing... you name it!",
    "Boop! 👉👈",
    "I run on Qwen, DeepSeek, ChatGPT, and more!",
  ];

  // Layout constants (exact desktop app values)
  const CANVAS_W = 96;
  const CANVAS_H = 68;
  const BUBBLE_WRAP_W = 260;
  const BUBBLE_WRAP_H = 116;
  const BUBBLE_BOX_W = 252;
  const BUBBLE_GAP = 2;    // gap between bubble-wrap bottom and canvas top
  const PANEL_W = 280;
  const PANEL_H = 420;
  const CHAT_GAP = 4;      // gap between chat panel bottom and bubble-wrap top

  let panel = null;
  let chatLog = null;
  let chatWelcome = null;
  let input = null;
  let isOpen = false;
  let responseIndex = 0;
  let hasMessages = false;

  // Speech bubble elements
  let bubbleWrap = null;
  let bubbleMsg = null;
  let bubbleDots = null;
  let bubbleTimer = null;
  let bubbleFadeTimer = null;

  // ── BUBBLE ──

  function createBubble() {
    if (bubbleWrap) return;
    bubbleWrap = document.createElement('div');
    bubbleWrap.id = 'bubble-wrap';
    bubbleWrap.innerHTML =
      '<div id="bubble-box">' +
        '<span id="bubble-msg"></span>' +
        '<span id="bubble-dots"><span>.</span><span>.</span><span>.</span></span>' +
      '</div>';
    document.body.appendChild(bubbleWrap);
    bubbleMsg = document.getElementById('bubble-msg');
    bubbleDots = document.getElementById('bubble-dots');
  }

  function clearBubbleTimers() {
    if (bubbleFadeTimer) { clearTimeout(bubbleFadeTimer); bubbleFadeTimer = null; }
    if (bubbleTimer) { clearTimeout(bubbleTimer); bubbleTimer = null; }
  }

  function showBubble(text) {
    createBubble();
    clearBubbleTimers();

    bubbleMsg.textContent = text;
    bubbleDots.classList.remove('visible');
    bubbleWrap.classList.remove('fade-out');
    bubbleWrap.classList.add('visible');

    const words = text.split(/\s+/).length;
    const duration = Math.max(3000, words * 350);

    bubbleTimer = setTimeout(() => {
      bubbleWrap.classList.add('fade-out');
      bubbleFadeTimer = setTimeout(() => {
        bubbleWrap.classList.remove('visible', 'fade-out');
        bubbleMsg.textContent = '';
      }, 900);
    }, duration);
  }

  function showBubbleThinking() {
    createBubble();
    clearBubbleTimers();

    bubbleMsg.textContent = '';
    bubbleDots.classList.add('visible');
    bubbleWrap.classList.remove('fade-out');
    bubbleWrap.classList.add('visible');
  }

  function hideBubble() {
    if (!bubbleWrap) return;
    clearBubbleTimers();
    bubbleWrap.classList.add('fade-out');
    bubbleFadeTimer = setTimeout(() => {
      bubbleWrap.classList.remove('visible', 'fade-out');
      if (bubbleMsg) bubbleMsg.textContent = '';
      if (bubbleDots) bubbleDots.classList.remove('visible');
    }, 900);
  }

  function showDoubleClickMessage() {
    const msg = DOUBLE_CLICK_MESSAGES[Math.floor(Math.random() * DOUBLE_CLICK_MESSAGES.length)];
    createBubble();
    clearBubbleTimers();

    bubbleMsg.textContent = msg;
    bubbleDots.classList.remove('visible');
    bubbleWrap.classList.remove('fade-out');
    bubbleWrap.classList.add('visible');

    bubbleTimer = setTimeout(() => {
      bubbleWrap.classList.add('fade-out');
      bubbleFadeTimer = setTimeout(() => {
        bubbleWrap.classList.remove('visible', 'fade-out');
        bubbleMsg.textContent = '';
      }, 900);
    }, 4000);
  }

  // ── CHAT PANEL ──

  function create() {
    panel = document.createElement('div');
    panel.className = 'zooey-chat-panel';
    panel.id = 'chatPanel';
    panel.innerHTML =
      '<div class="chat-header">' +
        '<button class="chat-sidebar-toggle"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg></button>' +
        '<div class="chat-header-center">' +
          '<span class="chat-title">CHAT WITH ZOOEY</span>' +
          '<span class="chat-mode-badge">ASK ZOOEY</span>' +
        '</div>' +
        '<button class="chat-close" id="chatClose">✕</button>' +
      '</div>' +
      '<div class="chat-body">' +
        '<div class="chat-main">' +
          '<div class="chat-welcome" id="chatWelcome">' +
            '<div class="chat-welcome-title">ASK ZOOEY ANYTHING</div>' +
            '<div class="chat-welcome-sub">How can I help you today?</div>' +
            '<div class="chat-welcome-actions">' +
              '<button class="chat-quick-btn" id="chatQuickHelp">' +
                '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>' +
                'HOW CAN ZOOEY HELP ME?' +
              '</button>' +
              '<button class="chat-quick-btn" id="chatQuickFart">' +
                '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z"/></svg>' +
                'FART FOR ME!' +
              '</button>' +
            '</div>' +
          '</div>' +
          '<div class="chat-log" id="chatLog" style="display:none"></div>' +
        '</div>' +
      '</div>' +
      '<div class="chat-input-row">' +
        '<div class="chat-input-wrap">' +
          '<textarea class="chat-input" id="chatInput" placeholder="Ask Zooey…" autocomplete="off" spellcheck="false" maxlength="500" rows="1"></textarea>' +
        '</div>' +
        '<button class="chat-send" id="chatSend">' +
          '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>' +
        '</button>' +
      '</div>';

    document.body.appendChild(panel);

    chatLog = document.getElementById('chatLog');
    chatWelcome = document.getElementById('chatWelcome');
    input = document.getElementById('chatInput');

    document.getElementById('chatClose').addEventListener('click', close);

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        send();
      }
    });

    input.addEventListener('input', () => {
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 90) + 'px';
    });

    document.getElementById('chatSend').addEventListener('click', send);

    document.getElementById('chatQuickHelp').addEventListener('click', () => {
      sendText('How can Zooey help me?');
    });

    document.getElementById('chatQuickFart').addEventListener('click', () => {
      SPRITE.spawnFart();
      SPRITE.setFace('happy', 60);
      switchToChat();
      addMessage('Fart for me!', 'user');
      showBubbleThinking();
      SPRITE.setFace('thinking', 90);
      setTimeout(() => {
        addMessage("*PFFFFFT* 💨 Hehe... excuse me! That was a good one though, right? 😆", 'zooey');
        SPRITE.setFace('happy', 90);
        showBubble("*PFFFFFT* Hehe... excuse me! 😆");
      }, 800);
    });

    // ☰ button clears chat and reverts to welcome screen
    panel.querySelector('.chat-sidebar-toggle').addEventListener('click', function() {
      resetChat();
    });
  }

  function resetChat() {
    if (!chatLog || !chatWelcome) return;
    chatLog.innerHTML = '';
    chatLog.style.display = 'none';
    chatWelcome.style.display = 'flex';
    hasMessages = false;
  }

  function switchToChat() {
    if (!hasMessages) {
      hasMessages = true;
      chatWelcome.style.display = 'none';
      chatLog.style.display = 'flex';
    }
  }

  function sendText(text) {
    switchToChat();
    addMessage(text, 'user');

    showBubbleThinking();
    SPRITE.setFace('thinking', 90);

    const delay = 1000 + Math.random() * 1000;
    setTimeout(() => {
      const resp = RESPONSES[responseIndex % RESPONSES.length];
      responseIndex++;
      addMessage(resp, 'zooey');
      SPRITE.setFace('happy', 90);
      const words = resp.split(/\s+/);
      const preview = words.slice(0, 20).join(' ') + (words.length > 20 ? '...' : '');
      showBubble(preview);
    }, delay);
  }

  function send() {
    const text = input.value.trim();
    if (!text) return;

    input.value = '';
    input.style.height = 'auto';

    const btn = document.getElementById('chatSend');
    btn.classList.add('chat-send--fly');
    setTimeout(() => btn.classList.remove('chat-send--fly'), 500);

    switchToChat();
    addMessage(text, 'user');

    const thinkEl = document.createElement('div');
    thinkEl.className = 'chat-msg chat-msg--zooey chat-msg--thinking';
    thinkEl.innerHTML = '<span class="thinking-dots"><span>.</span><span>.</span><span>.</span></span>';
    chatLog.appendChild(thinkEl);
    chatLog.scrollTop = chatLog.scrollHeight;

    showBubbleThinking();
    SPRITE.setFace('thinking', 90);

    const delay = 1000 + Math.random() * 1000;
    setTimeout(() => {
      thinkEl.remove();
      const resp = RESPONSES[responseIndex % RESPONSES.length];
      responseIndex++;
      addMessage(resp, 'zooey');
      SPRITE.setFace('happy', 90);
      const words = resp.split(/\s+/);
      const preview = words.slice(0, 20).join(' ') + (words.length > 20 ? '...' : '');
      showBubble(preview);
    }, delay);
  }

  function addMessage(text, sender) {
    const el = document.createElement('div');
    el.className = 'chat-msg ' + (sender === 'user' ? 'chat-msg--user' : 'chat-msg--zooey');
    el.innerHTML = '<span>' + escapeHtml(text) + '</span>';
    chatLog.appendChild(el);
    chatLog.scrollTop = chatLog.scrollHeight;
  }

  function escapeHtml(s) {
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  // ── POSITIONING (exact desktop app math) ──

  function updatePosition(zooeyX, zooeyY) {
    // 1. Bubble-wrap: centered on canvas, directly above it
    if (bubbleWrap) {
      const bx = zooeyX + (CANVAS_W / 2) - (BUBBLE_WRAP_W / 2);
      const by = zooeyY - BUBBLE_WRAP_H - BUBBLE_GAP;
      bubbleWrap.style.left = bx + 'px';
      bubbleWrap.style.top = by + 'px';
    }

    // 2. Chat panel: above the bubble stack
    if (!panel || !isOpen) return;

    const bubbleY = zooeyY - BUBBLE_WRAP_H - BUBBLE_GAP;
    let chatX = zooeyX + (CANVAS_W / 2) - (PANEL_W / 2);
    let chatY = bubbleY - PANEL_H - CHAT_GAP;

    chatX = Math.max(8, Math.min(chatX, window.innerWidth - PANEL_W - 8));
    if (chatY < 8) chatY = 8;

    panel.style.left = chatX + 'px';
    panel.style.top = chatY + 'px';
  }

  function open() {
    if (!panel) create();
    createBubble();
    isOpen = true;
    panel.style.display = 'flex';
    panel.offsetHeight;
    panel.classList.add('visible');
    PHYSICS.freeze();
    setTimeout(() => input && input.focus(), 300);
  }

  function close() {
    if (!panel) return;
    isOpen = false;
    panel.classList.remove('visible');
    setTimeout(() => {
      if (!isOpen) panel.style.display = 'none';
    }, 150);
    PHYSICS.unfreeze();
  }

  function toggle() {
    if (isOpen) close(); else open();
  }

  return {
    create, open, close, toggle, updatePosition,
    showBubble, showBubbleThinking, hideBubble, showDoubleClickMessage,
    get isOpen() { return isOpen; }
  };
})();
