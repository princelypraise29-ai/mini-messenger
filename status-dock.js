window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const st = document.createElement("style");
  st.textContent = `
    body.dark-mode .pill-btn .ui-ico { color: #e2e8f0 !important; }
    .ss-hub-hero {
      padding: 14px; border-radius: 22px; margin-bottom: 14px;
      background: linear-gradient(135deg, var(--accent-soft), rgba(56, 189, 248, 0.12));
      border: 1px solid var(--out-border);
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      box-shadow: 0 10px 28px rgba(15, 23, 42, 0.08);
    }
    .ss-mode-pills { display: flex; gap: 6px; margin-bottom: 12px; }
    .ss-quick-pill {
      flex: 1; padding: 9px 6px; border-radius: 16px; border: 1px solid var(--border);
      background: var(--panel); color: var(--text); font-size: 11.5px; font-weight: 700;
      display: flex; flex-direction: column; align-items: center; gap: 4px;
      transition: transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1), border-color 0.2s;
    }
    .ss-quick-pill:hover { transform: translateY(-2px); border-color: var(--accent); }
    .ss-quick-pill svg { width: 20px; height: 20px; stroke: var(--accent); fill: none; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 0 6px var(--accent-soft)); transition: transform 0.2s ease; }
    .ss-quick-pill:hover svg { transform: scale(1.14); }
    .ss-hero-badge { width: 34px; height: 34px; border-radius: 12px; background: var(--out); border: 1px solid var(--out-border); display: grid; place-items: center; flex-shrink: 0; }
    .ss-hero-badge svg { width: 18px; height: 18px; stroke: var(--accent); fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
    .ss-story-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
    .ss-story-card {
      position: relative; height: 168px; border-radius: 20px; overflow: hidden;
      cursor: pointer; border: 1px solid rgba(255,255,255,0.22);
      background: linear-gradient(155deg, #0f172a, #1e293b);
      box-shadow: 0 10px 24px rgba(15, 23, 42, 0.16);
      transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
      display: flex; flex-direction: column; justify-content: space-between; padding: 10px;
    }
    .ss-story-card:hover { transform: translateY(-3px) scale(1.015); }
    .ss-story-card-bg {
      position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.78;
    }
    .ss-story-card-overlay {
      position: absolute; inset: 0;
      background: linear-gradient(180deg, rgba(0,0,0,0.45) 0%, transparent 45%, rgba(0,0,0,0.8) 100%);
    }
    .ss-card-ring {
      position: relative; z-index: 2; width: 36px; height: 36px; border-radius: 50%;
      padding: 2px; background: linear-gradient(135deg, #25d366, #38bdf8);
    }
    .ss-card-ring img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }
    .ss-card-meta { position: relative; z-index: 2; color: #fff; }
    .ss-card-name { font-size: 12.5px; font-weight: 750; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #ss-pro-studio {
      display: none; position: fixed; inset: 0; z-index: 3200;
      background: #06090e; color: #fff; flex-direction: column;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif;
    }
    .ss-studio-top {
      position: absolute; top: 0; left: 0; right: 0; z-index: 20;
      padding: calc(12px + env(safe-area-inset-top)) 14px 10px;
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      background: linear-gradient(180deg, rgba(0,0,0,0.65), transparent);
    }
    .ss-glass-btn {
      padding: 7px 13px; border-radius: 999px;
      border: 1px solid rgba(255,255,255,0.22);
      background: rgba(15, 23, 42, 0.48); backdrop-filter: blur(18px);
      color: #fff; font-size: 12.5px; font-weight: 700; display: inline-flex; align-items: center; gap: 5px;
    }
    .ss-glass-btn.active { background: var(--accent, #38a1b6); border-color: #fff; }
    .ss-canvas-wrap {
      position: relative; flex: 1; display: grid; place-items: center; overflow: hidden;
      transition: background 0.4s ease;
    }
    #ss-wa-textarea {
      width: 86%; max-width: 440px; min-height: 180px; background: transparent; border: 0;
      color: #fff; font-size: 30px; font-weight: 700; text-align: center; outline: none;
      resize: none; line-height: 1.3; text-shadow: 0 4px 20px rgba(0,0,0,0.25);
    }
    #ss-wa-textarea::placeholder { color: rgba(255,255,255,0.55); }
    #ss-ig-overlay-layer {
      position: absolute; inset: 0; pointer-events: none; z-index: 12; overflow: hidden;
    }
    .ss-drag-sticker {
      position: absolute; left: 50%; top: 45%; transform: translate(-50%, -50%);
      pointer-events: auto; cursor: grab; user-select: none; touch-action: none;
      padding: 8px 16px; border-radius: 16px; font-weight: 800; font-size: 22px;
      background: rgba(15, 23, 42, 0.62); backdrop-filter: blur(14px);
      border: 1px solid rgba(255,255,255,0.28); color: #fff; text-align: center;
      box-shadow: 0 12px 30px rgba(0,0,0,0.35);
    }
    .ss-poll-card {
      width: 240px; padding: 12px; border-radius: 18px;
      background: rgba(255, 255, 255, 0.94); color: #0f172a;
      box-shadow: 0 14px 34px rgba(0,0,0,0.35);
    }
    .ss-poll-opt {
      margin-top: 6px; padding: 7px 10px; border-radius: 11px;
      background: #f1f5f9; font-size: 12.5px; font-weight: 700; text-align: left;
    }
    .ss-studio-bottom {
      position: relative; z-index: 20;
      padding: 10px 14px calc(16px + env(safe-area-inset-bottom));
      background: linear-gradient(0deg, rgba(0,0,0,0.88) 65%, transparent);
      display: flex; flex-direction: column; gap: 10px; align-items: center;
    }
    .ss-filter-bar { display: flex; gap: 6px; overflow-x: auto; max-width: 100%; }
    .ss-post-cta {
      padding: 10px 22px; border-radius: 999px; border: 0;
      background: linear-gradient(135deg, #25d366, #38a1b6);
      color: #fff; font-weight: 800; font-size: 14px;
      box-shadow: 0 8px 24px rgba(37, 211, 102, 0.4);
    }
    .sv-react-dock {
      display: flex; align-items: center; justify-content: center; gap: 10px;
      padding: 10px 14px calc(14px + env(safe-area-inset-bottom));
      background: linear-gradient(0deg, rgba(0,0,0,0.85), transparent);
    }
    .sv-react-emoji {
      width: 42px; height: 42px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.2);
      background: rgba(255,255,255,0.12); backdrop-filter: blur(12px);
      font-size: 20px; display: grid; place-items: center; transition: transform 0.16s;
    }
    .sv-react-emoji:active { transform: scale(1.3); }
  `;
  document.head.appendChild(st);
  const modeBtn = $("mode-btn");
  function applyDarkState() {
    const isDark = localStorage.getItem("sm_dark_mode") === "1";
    document.body.classList.toggle("dark-mode", isDark);
    if (modeBtn) modeBtn.textContent = isDark ? "☀️" : "🌙";
  }
  applyDarkState();
  if (modeBtn) {
    modeBtn.onclick = () => {
      const nextDark = !document.body.classList.contains("dark-mode");
      localStorage.setItem("sm_dark_mode", nextDark ? "1" : "0");
      applyDarkState();
    };
  }

  const sidebar = $("sidebar");
  const userList = $("user-list");
  const pinnedBar = $("pinned-chats-bar");
  if (!sidebar || !userList) return;

  const panels = {};
  ["status", "call", "universe", "tools"].forEach(key => {
    const div = document.createElement("div");
    div.id = `tab-panel-${key}`;
    div.className = "sidebar-tab-panel";
    sidebar.appendChild(div);
    panels[key] = div;
  });

  const nav = document.createElement("div");
  nav.id = "glass-bottom-nav";
  const ICONS = {
    chat: `<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    status: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" stroke-dasharray="14 5"/><circle cx="12" cy="12" r="4"/></svg>`,
    call: `<svg viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
    universe: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>`,
    tools: `<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>`
  };
  [
    { id: "chat", label: "Chat" },
    { id: "status", label: "Status", dot: true },
    { id: "call", label: "Call" },
    { id: "universe", label: "Discover Universe" },
    { id: "tools", label: "Tools", dot: true }
  ].forEach(t => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "glass-nav-btn" + (t.id === "chat" ? " active" : "");
    btn.dataset.tab = t.id;
    btn.innerHTML = `<div class="glass-nav-pill">${ICONS[t.id]}${t.dot ? `<span class="glass-nav-dot show" id="nav-dot-${t.id}"></span>` : ""}</div><span class="glass-nav-label">${t.label}</span>`;
    btn.onclick = () => switchTab(t.id);
    nav.appendChild(btn);
  });
  sidebar.appendChild(nav);

  function switchTab(tabId) {
    nav.querySelectorAll(".glass-nav-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tabId));
    const dot = $(`nav-dot-${tabId}`);
    if (dot) dot.classList.remove("show");
    const isChat = tabId === "chat";
    userList.style.display = isChat ? "" : "none";
    if (pinnedBar) pinnedBar.style.display = isChat && window.pinnedChatIds?.length ? "flex" : "none";
    Object.entries(panels).forEach(([k, p]) => p.classList.toggle("active", k === tabId));
    if (tabId === "status") loadStatuses();
  }

  panels.call.innerHTML = `<h3 style="margin:0 0 8px">📞 Calls</h3><p style="font-size:13px;color:var(--muted)">Open any chat to start a call or Live Classroom.</p>`;
  panels.universe.innerHTML = `<h3 style="margin:0 0 8px">🌌 Discover Universe</h3><div class="setting-tile" style="margin-top:10px"><div><strong>🎓 Academy Mode</strong><div style="font-size:12px;color:var(--muted)">Courses, AI Tutor, quizzes &amp; certificates.</div></div></div>`;
  panels.tools.innerHTML = `<h3 style="margin:0 0 10px">🧰 Super Tools</h3><div style="display:flex;flex-direction:column;gap:8px"><button type="button" class="secondary-btn" onclick="document.getElementById('mode-btn').click()">🌓 Toggle Light / Dark Mode</button><button type="button" class="secondary-btn" onclick="document.getElementById('theme-picker-btn').click()">🎨 Choose Theme Color</button><button type="button" class="secondary-btn" onclick="document.getElementById('settings-open-btn').click()">⚙️ Settings</button></div>`;
  const studio = document.createElement("div");
  studio.id = "ss-pro-studio";
  studio.innerHTML = `
    <div class="ss-studio-top">
      <button type="button" id="ss-close-btn" class="ss-glass-btn">✕</button>
      <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;">
        <button type="button" id="ss-font-btn" class="ss-glass-btn">Aa Font</button>
        <button type="button" id="ss-bg-btn" class="ss-glass-btn">🎨 Mesh</button>
        <button type="button" id="ss-add-text-sticker" class="ss-glass-btn" style="display:none;">Aa Text</button>
        <button type="button" id="ss-add-poll-sticker" class="ss-glass-btn">📊 Poll</button>
        <button type="button" id="ss-audience-btn" class="ss-glass-btn">🌍 Contacts</button>
      </div>
      <button type="button" id="ss-share-btn" class="ss-post-cta">Share ➤</button>
    </div>
    <div class="ss-canvas-wrap" id="ss-canvas-stage" style="background:linear-gradient(145deg,#075e54,#128c7e);">
      <textarea id="ss-wa-textarea" placeholder="Type a status..."></textarea>
      <video id="ss-live-cam" autoplay playsinline muted style="display:none;width:100%;height:100%;object-fit:cover;"></video>
      <div id="ss-media-holder" style="display:none;width:100%;height:100%;place-items:center;"></div>
      <div id="ss-ig-overlay-layer"></div>
    </div>
    <div class="ss-studio-bottom">
      <div class="ss-filter-bar" id="ss-filter-bar" style="display:none;">
        <button type="button" class="ss-glass-btn active" data-flt="none">Normal</button>
        <button type="button" class="ss-glass-btn" data-flt="contrast(1.22) saturate(1.38)">Prism Glow</button>
        <button type="button" class="ss-glass-btn" data-flt="hue-rotate(165deg) saturate(1.3)">Cyber Teal</button>
        <button type="button" class="ss-glass-btn" data-flt="sepia(0.38) contrast(1.15) saturate(1.3)">Golden Hour</button>
        <button type="button" class="ss-glass-btn" data-flt="grayscale(1) contrast(1.28)">Noir</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
        <button type="button" id="ss-mode-text" class="ss-glass-btn active">✍️ Text</button>
        <button type="button" id="ss-mode-cam" class="ss-glass-btn">📷 Camera</button>
        <button type="button" id="ss-mode-upload" class="ss-glass-btn">🖼️ Gallery</button>
        <button type="button" id="ss-mode-voice" class="ss-glass-btn">🎤 Voice</button>
        <button type="button" id="ss-snap-btn" class="ss-glass-btn" style="display:none;background:#25d366;color:#000;">📸 Snap</button>
        <button type="button" id="ss-rec-vid-btn" class="ss-glass-btn" style="display:none;background:#ef4444;">● Rec Video</button>
      </div>
      <input type="file" id="ss-file-input" accept="image/*,video/*,audio/*" hidden />
    </div>
  `;
  document.body.appendChild(studio);

  const WA_GRADIENTS = [
    "linear-gradient(145deg, #075e54, #128c7e)",
    "linear-gradient(145deg, #0f172a, #1d4ed8)",
    "linear-gradient(145deg, #581c87, #db2777)",
    "linear-gradient(145deg, #9a3412, #f59e0b)",
    "linear-gradient(145deg, #064e3b, #0d9488)",
    "linear-gradient(145deg, #18181b, #3f3f46)"
  ];
  const WA_FONTS = [
    { name: "Modern", css: '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif', weight: "700", style: "normal" },
    { name: "Editorial", css: 'Georgia, "Times New Roman", serif', weight: "700", style: "italic" },
    { name: "Neon Mono", css: '"Courier New", monospace', weight: "700", style: "normal" },
    { name: "Bold Caps", css: 'Impact, "Arial Black", sans-serif', weight: "800", style: "normal" }
  ];
  let gradIdx = 0, fontIdx = 0, selectedFile = null, activeFilter = "none";
  let audienceMode = "Contacts", camStream = null, mediaRec = null, chunks = [], viewerTimer = null;

  function stopStreams() {
    if (camStream) { camStream.getTracks().forEach(t => t.stop()); camStream = null; }
    if (mediaRec && mediaRec.state === "recording") { try { mediaRec.stop(); } catch (_) {} }
    $("ss-live-cam").style.display = "none";
    $("ss-snap-btn").style.display = "none";
    $("ss-rec-vid-btn").style.display = "none";
    $("ss-rec-vid-btn").textContent = "● Rec Video";
    $("ss-mode-voice").textContent = "🎤 Voice";
  }

  function makeDraggable(el) {
    let startX = 0, startY = 0, origX = 0, origY = 0;
    el.onpointerdown = e => {
      e.stopPropagation();
      el.setPointerCapture(e.pointerId);
      startX = e.clientX; startY = e.clientY;
      origX = el.offsetLeft; origY = el.offsetTop;
    };
    el.onpointermove = e => {
      if (!el.hasPointerCapture(e.pointerId)) return;
      el.style.left = `${origX + (e.clientX - startX)}px`;
      el.style.top = `${origY + (e.clientY - startY)}px`;
    };
  }
  function openStudio(initialMode = "text") {
    stopStreams();
    selectedFile = null;
    activeFilter = "none";
    $("ss-ig-overlay-layer").innerHTML = "";
    $("ss-wa-textarea").value = "";
    $("ss-media-holder").innerHTML = "";
    $("ss-media-holder").style.display = "none";
    $("ss-filter-bar").style.display = "none";
    studio.style.display = "flex";
    setStudioMode(initialMode);
  }

  function setStudioMode(mode) {
    ["text", "cam", "upload", "voice"].forEach(m => $(`ss-mode-${m}`).classList.toggle("active", m === mode));
    const isText = mode === "text";
    $("ss-wa-textarea").style.display = isText ? "block" : "none";
    $("ss-font-btn").style.display = isText ? "inline-flex" : "none";
    $("ss-bg-btn").style.display = isText ? "inline-flex" : "none";
    $("ss-add-text-sticker").style.display = isText ? "none" : "inline-flex";
    if (isText) {
      stopStreams();
      $("ss-media-holder").style.display = "none";
      $("ss-filter-bar").style.display = "none";
      $("ss-canvas-stage").style.background = WA_GRADIENTS[gradIdx];
      $("ss-wa-textarea").focus();
    } else if (mode === "upload") {
      stopStreams();
      $("ss-file-input").click();
    } else if (mode === "cam") {
      startStoryCamera();
    } else if (mode === "voice") {
      toggleStoryVoiceRec();
    }
  }

  function renderMediaOnStage(blobOrFile, mime) {
    selectedFile = blobOrFile;
    $("ss-wa-textarea").style.display = "none";
    $("ss-live-cam").style.display = "none";
    const holder = $("ss-media-holder");
    holder.innerHTML = "";
    holder.style.display = "grid";
    $("ss-canvas-stage").style.background = "#06090e";
    const url = URL.createObjectURL(blobOrFile);

    if (mime.startsWith("audio/")) {
      holder.innerHTML = `<div style="padding:26px;border-radius:26px;background:linear-gradient(145deg,#13222b,#0b151c);border:1px solid rgba(56,189,248,0.3);text-align:center;width:85%;max-width:340px;"><div style="font-size:42px;margin-bottom:8px;">🎙️</div><div style="font-weight:800;font-size:16px;margin-bottom:12px;">Voice Story Ready</div><audio src="${url}" controls style="width:100%;"></audio></div>`;
    } else {
      const el = document.createElement(mime.startsWith("video/") ? "video" : "img");
      el.src = url;
      el.style.cssText = `width:100%;height:100%;object-fit:contain;filter:${activeFilter};`;
      if (el.tagName === "VIDEO") { el.controls = true; el.autoplay = true; el.loop = true; el.playsInline = true; }
      holder.appendChild(el);
      $("ss-filter-bar").style.display = "flex";
    }
  }

  async function startStoryCamera() {
    stopStreams();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: true });
      camStream = stream;
      $("ss-media-holder").style.display = "none";
      const vid = $("ss-live-cam");
      vid.srcObject = stream;
      vid.style.filter = activeFilter;
      vid.style.display = "block";
      $("ss-filter-bar").style.display = "flex";
      $("ss-snap-btn").style.display = "inline-flex";
      $("ss-rec-vid-btn").style.display = "inline-flex";
    } catch (err) {
      alert("Camera error: " + err.message);
    }
  }

  async function toggleStoryVoiceRec() {
    if (mediaRec && mediaRec.state === "recording") { mediaRec.stop(); return; }
    stopStreams();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      camStream = stream;
      chunks = [];
      mediaRec = new MediaRecorder(stream);
      mediaRec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      mediaRec.onstop = () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        stream.getTracks().forEach(t => t.stop());
        camStream = null;
        $("ss-mode-voice").textContent = "🎤 Voice";
        renderMediaOnStage(blob, "audio/webm");
      };
      mediaRec.start();
      $("ss-mode-voice").textContent = "⏹ Stop Rec";
      const holder = $("ss-media-holder");
      holder.style.display = "grid";
      holder.innerHTML = `<div style="text-align:center;"><div style="font-size:52px;">🎙️</div><div style="font-weight:800;margin-top:8px;color:#38bdf8;">Recording Voice Story...</div><div style="font-size:12px;opacity:0.75;margin-top:4px;">Tap Stop Rec when finished</div></div>`;
    } catch (err) {
      alert("Mic error: " + err.message);
    }
  }

  $("ss-close-btn").onclick = () => { stopStreams(); studio.style.display = "none"; };
  $("ss-mode-text").onclick = () => setStudioMode("text");
  $("ss-mode-cam").onclick = () => setStudioMode("cam");
  $("ss-mode-upload").onclick = () => setStudioMode("upload");
  $("ss-mode-voice").onclick = () => setStudioMode("voice");

  $("ss-font-btn").onclick = () => {
    fontIdx = (fontIdx + 1) % WA_FONTS.length;
    const f = WA_FONTS[fontIdx];
    const ta = $("ss-wa-textarea");
    ta.style.fontFamily = f.css;
    ta.style.fontWeight = f.weight;
    ta.style.fontStyle = f.style;
    $("ss-font-btn").textContent = `Aa ${f.name}`;
  };
  $("ss-bg-btn").onclick = () => {
    gradIdx = (gradIdx + 1) % WA_GRADIENTS.length;
    $("ss-canvas-stage").style.background = WA_GRADIENTS[gradIdx];
  };
  $("ss-audience-btn").onclick = () => {
    audienceMode = audienceMode === "Contacts" ? "Close Circle" : "Contacts";
    $("ss-audience-btn").textContent = audienceMode === "Contacts" ? "🌍 Contacts" : "💚 Close Circle";
  };
  $("ss-add-text-sticker").onclick = () => {
    const txt = prompt("Enter overlay text sticker:");
    if (!txt || !txt.trim()) return;
    const el = document.createElement("div");
    el.className = "ss-drag-sticker";
    el.dataset.stickerText = txt.trim();
    el.textContent = txt.trim();
    makeDraggable(el);
    $("ss-ig-overlay-layer").appendChild(el);
  };
  $("ss-add-poll-sticker").onclick = () => {
    const q = prompt("Ask a question on your status:", "Which vibe looks better?");
    if (!q || !q.trim()) return;
    const optA = prompt("Option 1:", "🔥 Fire") || "Yes";
    const optB = prompt("Option 2:", "✨ Clean") || "No";
    const el = document.createElement("div");
    el.className = "ss-drag-sticker ss-poll-card";
    el.dataset.poll = JSON.stringify({ q: q.trim(), a: optA.trim(), b: optB.trim() });
    el.innerHTML = `<div style="font-size:13px;font-weight:800;">📊 ${q.trim()}</div><div class="ss-poll-opt">A: ${optA.trim()}</div><div class="ss-poll-opt">B: ${optB.trim()}</div>`;
    makeDraggable(el);
    $("ss-ig-overlay-layer").appendChild(el);
  };
  $("ss-filter-bar").querySelectorAll("[data-flt]").forEach(btn => {
    btn.onclick = () => {
      activeFilter = btn.dataset.flt;
      $("ss-filter-bar").querySelectorAll("[data-flt]").forEach(b => b.classList.toggle("active", b === btn));
      const mediaEl = $("ss-media-holder").querySelector("img, video");
      if (mediaEl) mediaEl.style.filter = activeFilter;
      if ($("ss-live-cam").style.display !== "none") $("ss-live-cam").style.filter = activeFilter;
    };
  });

  $("ss-file-input").onchange = e => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    renderMediaOnStage(file, file.type);
  };

  $("ss-snap-btn").onclick = () => {
    const vid = $("ss-live-cam");
    if (!vid.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = vid.videoWidth; c.height = vid.videoHeight;
    const ctx = c.getContext("2d");
    ctx.filter = activeFilter;
    ctx.drawImage(vid, 0, 0);
    c.toBlob(blob => { stopStreams(); if (blob) renderMediaOnStage(blob, "image/jpeg"); }, "image/jpeg", 0.92);
  };

  $("ss-rec-vid-btn").onclick = () => {
    if (!camStream) return;
    if (mediaRec && mediaRec.state === "recording") { mediaRec.stop(); return; }
    chunks = [];
    mediaRec = new MediaRecorder(camStream);
    mediaRec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    mediaRec.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      stopStreams();
      renderMediaOnStage(blob, "video/webm");
    };
    mediaRec.start();
    $("ss-rec-vid-btn").textContent = "⏹ Stop Video";
  };

  $("ss-share-btn").onclick = async () => {
    const btn = $("ss-share-btn");
    btn.disabled = true; btn.textContent = "Sharing...";
    try {
      let type = "text", media_url = "";
      const stickerTexts = [...$("ss-ig-overlay-layer").querySelectorAll("[data-sticker-text]")].map(s => s.dataset.stickerText);
      const pollEl = $("ss-ig-overlay-layer").querySelector("[data-poll]");
      const meta = { font: WA_FONTS[fontIdx].css, stickers: stickerTexts, poll: pollEl ? JSON.parse(pollEl.dataset.poll) : null, audience: audienceMode };
      const encodedMeta = "||META:" + JSON.stringify(meta);

      if (selectedFile) {
        const mime = selectedFile.type || "application/octet-stream";
        const ext = mime.startsWith("video/") ? "webm" : mime.startsWith("audio/") ? "webm" : "jpg";
        const fd = new FormData();
        fd.append("media", selectedFile, selectedFile.name || `story.${ext}`);
        const up = await window.api("/api/upload", { method: "POST", body: fd });
        media_url = up.url || up.mediaUrl || "";
        type = mime.startsWith("video/") ? "video" : mime.startsWith("audio/") ? "audio" : "image";
      } else if (!$("ss-wa-textarea").value.trim()) {
        alert("Write something or capture/upload media first!");
        return;
      }

      const rawText = selectedFile ? stickerTexts.join(" · ") : $("ss-wa-textarea").value.trim();
      await window.api("/api/statuses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          text_content: rawText + encodedMeta,
          bg_color: WA_GRADIENTS[gradIdx],
          media_url,
          user_name: window.myProfile?.display_name || "User",
          user_avatar: window.myProfile?.avatar_url || ""
        })
      });
      stopStreams();
      studio.style.display = "none";
      await loadStatuses();
    } catch (err) {
      alert("Share failed: " + err.message);
    } finally {
      btn.disabled = false; btn.textContent = "Share ➤";
    }
  };

  function parseStatusPayload(raw) {
    const str = String(raw || "");
    const splitIdx = str.indexOf("||META:");
    if (splitIdx === -1) return { cleanText: str, meta: {} };
    try {
      return { cleanText: str.slice(0, splitIdx), meta: JSON.parse(str.slice(splitIdx + 7)) };
    } catch (_) {
      return { cleanText: str.slice(0, splitIdx), meta: {} };
    }
  }

  async function loadStatuses() {
    let list = [];
    try { const r = await fetch("/api/statuses"); if (r.ok) list = await r.json(); } catch (_) {}
    const myUid = window.me?.id || "";
    const grouped = new Map();
    list.forEach(s => {
      if (!grouped.has(s.user_id)) grouped.set(s.user_id, []);
      grouped.get(s.user_id).push(s);
    });
    const myItems = grouped.get(myUid) || [];
    const fallback = "https://ui-avatars.com";

       panels.status.innerHTML = `
      <div class="ss-hub-hero">
        <div style="display:flex;align-items:center;gap:10px;">
          <div class="ss-hero-badge"><svg viewBox="0 0 24 24"><path d="M12 2 21 9.5 12 22 3 9.5 12 2z"/><path d="M3 9.5h18"/></svg></div>
          <div>
            <div style="font-weight:800;font-size:15.5px;">Super Status</div>
            <div style="font-size:11.5px;color:var(--muted);">24h Interactive Stories, Polls &amp; Voice</div>
          </div>
        </div>
        <button type="button" id="ss-hero-create" class="primary-btn" style="border-radius:999px;padding:8px 14px;font-size:12.5px;">+ Create</button>
      </div>
      <div class="ss-mode-pills">
        <button type="button" class="ss-quick-pill" id="ss-qp-text"><svg viewBox="0 0 24 24"><path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/></svg>Text</button>
        <button type="button" class="ss-quick-pill" id="ss-qp-cam"><svg viewBox="0 0 24 24"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6H8l1.2-2h5.6L16 6h1.5A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5v-8z"/><circle cx="12" cy="12.5" r="3.2"/></svg>Camera</button>
        <button type="button" class="ss-quick-pill" id="ss-qp-upload"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-5-5L5 20"/></svg>Gallery</button>
        <button type="button" class="ss-quick-pill" id="ss-qp-voice"><svg viewBox="0 0 24 24"><rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21m-3.5 0h7"/></svg>Voice</button>
      </div>
      <div class="ss-story-grid" id="ss-cards-grid"></div>
    `;


    $("ss-hero-create").onclick = () => openStudio("text");
    $("ss-qp-text").onclick = () => openStudio("text");
    $("ss-qp-cam").onclick = () => openStudio("cam");
    $("ss-qp-upload").onclick = () => openStudio("upload");
    $("ss-qp-voice").onclick = () => openStudio("voice");

    const grid = $("ss-cards-grid");
    const addCard = (items, uid, isMine) => {
      const latest = items[items.length - 1];
      const { cleanText } = parseStatusPayload(latest.text_content);
      const card = document.createElement("div");
      card.className = "ss-story-card";
      if (latest.type !== "image" && latest.type !== "video") card.style.background = latest.bg_color || WA_GRADIENTS[0];
      const bgImg = latest.type === "image" && latest.media_url ? `<img class="ss-story-card-bg" src="${latest.media_url}" alt="">` : "";
      const av = (isMine ? window.myProfile?.avatar_url : latest.user_avatar) || fallback;
      card.innerHTML = `${bgImg}<div class="ss-story-card-overlay"></div><div class="ss-card-ring"><img src="${av}" alt=""></div><div class="ss-card-meta"><div style="font-size:11.5px;margin-bottom:4px;opacity:0.92;overflow:hidden;">${latest.type === "voice" ? "🎙️ Voice Story" : (cleanText || "📷 Media Story")}</div><div class="ss-card-name">${isMine ? "My Story (" + items.length + ")" : (latest.user_name || "User")}</div></div>`;
      card.onclick = () => openViewer(items, myUid);
      grid.appendChild(card);
    };

    if (myItems.length) addCard(myItems, myUid, true);
    grouped.forEach((items, uid) => { if (uid !== myUid) addCard(items, uid, false); });
    if (!myItems.length && grouped.size === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:24px;color:var(--muted);font-size:13px;">No active stories yet. Tap <b>Text</b>, <b>Camera</b>, <b>Gallery</b>, or <b>Voice</b> above to launch the first one!</div>`;
    }
  }

  function openViewer(items, myUid) {
    const modal = $("status-viewer-modal");
    let idx = 0;
    const stageEl = $("sv-stage"), footerEl = $("sv-views-footer"), barsEl = $("sv-bars");
    modal.style.display = "flex";

    function show(i) {
      idx = i;
      clearTimeout(viewerTimer);
      if (i >= items.length) { modal.style.display = "none"; loadStatuses(); return; }
      const s = items[i];
      const { cleanText, meta } = parseStatusPayload(s.text_content);
      $("sv-name").textContent = s.user_name || "User";
      $("sv-avatar").src = s.user_avatar || "https://ui-avatars.com";
      $("sv-time").textContent = new Date(s.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      barsEl.innerHTML = items.map((_, b) => `<div class="sv-bar"><div class="sv-bar-fill" style="width:${b <= i ? 100 : 0}%"></div></div>`).join("");

      let pollHtml = "";
      if (meta.poll) {
        pollHtml = `<div class="ss-poll-card" style="margin:14px auto 0;text-align:left;" onclick="event.stopPropagation()"><div style="font-size:13.5px;font-weight:800;">📊 ${meta.poll.q}</div><button type="button" class="ss-poll-opt" style="width:100%;border:0;" onclick="this.style.background='#25d366';this.style.color='#fff';this.textContent='✓ Voted: ${meta.poll.a}'">${meta.poll.a}</button><button type="button" class="ss-poll-opt" style="width:100%;border:0;" onclick="this.style.background='#38a1b6';this.style.color='#fff';this.textContent='✓ Voted: ${meta.poll.b}'">${meta.poll.b}</button></div>`;
      }

      if (s.type === "image") {
        stageEl.innerHTML = `<div style="position:relative;"><img src="${s.media_url}">${cleanText ? `<div style="margin-top:8px;font-weight:700;">${cleanText}</div>` : ""}${pollHtml}</div>`;
      } else if (s.type === "video") {
        stageEl.innerHTML = `<div><video src="${s.media_url}" autoplay playsinline controls></video>${pollHtml}</div>`;
      } else if (s.type === "audio") {
        stageEl.innerHTML = `<div style="padding:26px;border-radius:24px;background:rgba(255,255,255,0.08);width:88%;max-width:340px;"><div style="font-size:44px;margin-bottom:8px;">🎙️</div><audio src="${s.media_url}" autoplay controls style="width:100%;"></audio>${pollHtml}</div>`;
      } else {
        stageEl.innerHTML = `<div class="sv-text-card" style="background:${s.bg_color || WA_GRADIENTS[0]};font-family:${meta.font || 'inherit'};flex-direction:column;"><div>${cleanText}</div>${pollHtml}</div>`;
      }

      if (s.user_id === myUid) {
        footerEl.innerHTML = `👁 Viewed by <b>${Array.isArray(s.views) ? s.views.length : 0}</b>`;
      } else {
        footerEl.innerHTML = `<div class="sv-react-dock" onclick="event.stopPropagation()">${["❤️","🔥","😂","😮","👏"].map(em => `<button type="button" class="sv-react-emoji" onclick="this.textContent='✓'">${em}</button>`).join("")}</div>`;
        fetch(`/api/statuses/${s.id}/view`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ viewerId: myUid }) }).catch(() => {});
      }
      viewerTimer = setTimeout(() => show(i + 1), s.type === "video" ? 12000 : 6000);
    }

    stageEl.onclick = () => show(idx + 1);
    $("sv-close-btn").onclick = () => { clearTimeout(viewerTimer); modal.style.display = "none"; loadStatuses(); };
    show(0);
  }
});
