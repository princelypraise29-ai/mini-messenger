window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  // 1. Brighten dark-mode header icons
  const st = document.createElement("style");
  st.textContent = `body.dark-mode .pill-btn .ui-ico { color: #e2e8f0 !important; }`;
  document.head.appendChild(st);

  // 2. Light / Dark Mode Button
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

  // 3. Floating Glass Capsule Dock inside #sidebar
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

  panels.call.innerHTML = `<h3 style="margin:0 0 8px">📞 Calls</h3><p style="font-size:13px;color:var(--muted)">Select a contact in Chat to start a call.</p>`;
  panels.universe.innerHTML = `<h3 style="margin:0 0 8px">🌌 Discover Universe</h3><div class="setting-tile" style="margin-top:10px"><div><strong>🎓 Academy Mode</strong><div style="font-size:12px;color:var(--muted)">Courses, AI Tutor, quizzes &amp; certificates.</div></div></div>`;
  panels.tools.innerHTML = `<h3 style="margin:0 0 10px">🧰 Super Tools</h3><div style="display:flex;flex-direction:column;gap:8px"><button type="button" class="secondary-btn" onclick="document.getElementById('mode-btn').click()">🌓 Toggle Light / Dark Mode</button><button type="button" class="secondary-btn" onclick="document.getElementById('theme-picker-btn').click()">🎨 Choose Theme Color</button><button type="button" class="secondary-btn" onclick="document.getElementById('settings-open-btn').click()">⚙️ Settings</button></div>`;
  const BG_COLORS = ["#075e54", "#0a84ff", "#7e22ce", "#be123c", "#d97706", "#1e293b"];
  let colorIdx = 0, selectedFile = null, viewerTimer = null;
  let scCamStream = null, scMediaRec = null, scChunks = [];

  async function loadStatuses() {
    let list = [];
    try {
      const r = await fetch("/api/statuses");
      if (r.ok) list = await r.json();
    } catch (_) {}
    const myUid = window.me?.id || "";
    const grouped = new Map();
    list.forEach(s => {
      if (!grouped.has(s.user_id)) grouped.set(s.user_id, []);
      grouped.get(s.user_id).push(s);
    });
    const myItems = grouped.get(myUid) || [];
    const fallback = "https://ui-avatars.com";

    panels.status.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
        <h3 style="margin:0">⭕ Status (24h)</h3>
        <button type="button" id="tab-add-status-btn" class="primary-btn" style="padding:6px 12px;font-size:12.5px">+ Add Status</button>
      </div>
      <div id="my-status-card" class="chat-row" style="border-radius:14px;margin-bottom:10px">
        <div class="status-ring ${myItems.length ? "" : "add-mine"}">
          <img src="${window.myProfile?.avatar_url || window.me?.user_metadata?.avatar_url || fallback}" alt="">
          <span class="status-add-badge">+</span>
        </div>
        <div class="row-info">
          <div class="row-name">My Status</div>
          <div class="row-sub">${myItems.length ? `${myItems.length} update(s) · Tap to view` : "Tap to post text, photo, video or audio"}</div>
        </div>
      </div>
      <div id="contacts-status-list"></div>
    `;
    $("tab-add-status-btn").onclick = openCreator;
    $("my-status-card").onclick = () => (myItems.length ? openViewer(myItems, myUid) : openCreator());

    const cList = $("contacts-status-list");
    grouped.forEach((items, uid) => {
      if (uid === myUid) return;
      const latest = items[items.length - 1];
      const row = document.createElement("div");
      row.className = "chat-row";
      row.innerHTML = `<div class="status-ring"><img src="${latest.user_avatar || fallback}" alt=""></div><div class="row-info"><div class="row-name">${latest.user_name || "User"}</div><div class="row-sub">${items.length} update(s)</div></div>`;
      row.onclick = () => openViewer(items, myUid);
      cList.appendChild(row);
    });
  }

  function openCreator() {
    selectedFile = null;
    $("sc-text-input").style.display = "block";
    $("sc-text-input").value = "";
    $("sc-media-prev")?.remove();
    $("status-creator-modal").style.display = "flex";
  }

  function openViewer(items, myUid) {
    let idx = 0;
    const stageEl = $("sv-stage"), footerEl = $("sv-views-footer"), barsEl = $("sv-bars");
    $("status-viewer-modal").style.display = "flex";
    function show(i) {
      idx = i;
      clearTimeout(viewerTimer);
      if (i >= items.length) { $("status-viewer-modal").style.display = "none"; loadStatuses(); return; }
      const s = items[i];
      $("sv-name").textContent = s.user_name || "User";
      $("sv-avatar").src = s.user_avatar || "https://ui-avatars.com";
      $("sv-time").textContent = new Date(s.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      barsEl.innerHTML = items.map((_, b) => `<div class="sv-bar"><div class="sv-bar-fill" style="width:${b <= i ? 100 : 0}%"></div></div>`).join("");
      stageEl.innerHTML = s.type === "image" ? `<img src="${s.media_url}">`
        : s.type === "video" ? `<video src="${s.media_url}" autoplay playsinline controls></video>`
        : s.type === "audio" ? `<audio src="${s.media_url}" autoplay controls></audio>`
        : `<div class="sv-text-card" style="background:${s.bg_color || "#075e54"}">${s.text_content}</div>`;
      footerEl.textContent = s.user_id === myUid ? `👁 Viewed by ${(s.views || []).length}` : "Tap to advance";
      viewerTimer = setTimeout(() => show(i + 1), 5000);
    }
    stageEl.onclick = () => show(idx + 1);
    $("sv-close-btn").onclick = () => { clearTimeout(viewerTimer); $("status-viewer-modal").style.display = "none"; loadStatuses(); };
    show(0);
  }

  function stopScStreams() {
    if (scCamStream) { scCamStream.getTracks().forEach(t => t.stop()); scCamStream = null; }
    if (scMediaRec && scMediaRec.state === "recording") { try { scMediaRec.stop(); } catch (_) {} }
    if ($("sc-live-cam")) $("sc-live-cam").style.display = "none";
    if ($("sc-snap-btn")) $("sc-snap-btn").style.display = "none";
    if ($("sc-rec-vid-btn")) { $("sc-rec-vid-btn").style.display = "none"; $("sc-rec-vid-btn").textContent = "● Rec Video"; }
    if ($("sc-rec-audio-btn")) $("sc-rec-audio-btn").textContent = "🎤 Record Voice";
  }

  function showScPreview(blobOrFile, mimeType) {
    selectedFile = blobOrFile;
    $("sc-text-input").style.display = "none";
    $("sc-live-cam").style.display = "none";
    $("sc-caption-wrap").style.display = "block";
    $("sc-media-prev")?.remove();
    const el = document.createElement(mimeType.startsWith("video/") ? "video" : mimeType.startsWith("audio/") ? "audio" : "img");
    el.id = "sc-media-prev";
    if (el.tagName !== "IMG") el.controls = true;
    el.src = URL.createObjectURL(blobOrFile);
    $("sc-preview-box").appendChild(el);
  }

  document.addEventListener("click", async e => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.id === "sc-close-btn") {
      stopScStreams();
      $("status-creator-modal").style.display = "none";
    } else if (btn.id === "sc-color-btn") {
      stopScStreams();
      selectedFile = null;
      $("sc-media-prev")?.remove();
      $("sc-caption-wrap").style.display = "none";
      $("sc-text-input").style.display = "block";
      colorIdx = (colorIdx + 1) % BG_COLORS.length;
      $("sc-preview-box").style.background = BG_COLORS[colorIdx];
    } else if (btn.id === "sc-media-btn") {
      stopScStreams();
      $("sc-file-input")?.click();
    } else if (btn.id === "sc-rec-audio-btn") {
      if (scMediaRec && scMediaRec.state === "recording") { scMediaRec.stop(); return; }
      stopScStreams();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      scCamStream = stream;
      scChunks = [];
      scMediaRec = new MediaRecorder(stream);
      scMediaRec.ondataavailable = ev => { if (ev.data.size) scChunks.push(ev.data); };
      scMediaRec.onstop = () => {
        const blob = new Blob(scChunks, { type: "audio/webm" });
        stream.getTracks().forEach(t => t.stop());
        scCamStream = null;
        $("sc-rec-audio-btn").textContent = "🎤 Record Voice";
        showScPreview(blob, "audio/webm");
      };
      scMediaRec.start();
      btn.textContent = "⏹ Stop Voice";
    } else if (btn.id === "sc-cam-btn") {
      stopScStreams();
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: true });
      scCamStream = stream;
      $("sc-text-input").style.display = "none";
      $("sc-media-prev")?.remove();
      const vid = $("sc-live-cam");
      vid.srcObject = stream;
      vid.style.display = "block";
      $("sc-snap-btn").style.display = "inline-block";
      $("sc-rec-vid-btn").style.display = "inline-block";
    } else if (btn.id === "sc-snap-btn") {
      const vid = $("sc-live-cam");
      if (!vid || !vid.videoWidth) return;
      const c = document.createElement("canvas");
      c.width = vid.videoWidth;
      c.height = vid.videoHeight;
      c.getContext("2d").drawImage(vid, 0, 0);
      c.toBlob(blob => { stopScStreams(); if (blob) showScPreview(blob, "image/jpeg"); }, "image/jpeg", 0.92);
    } else if (btn.id === "sc-rec-vid-btn") {
      if (!scCamStream) return;
      if (scMediaRec && scMediaRec.state === "recording") { scMediaRec.stop(); return; }
      scChunks = [];
      scMediaRec = new MediaRecorder(scCamStream);
      scMediaRec.ondataavailable = ev => { if (ev.data.size) scChunks.push(ev.data); };
      scMediaRec.onstop = () => {
        const blob = new Blob(scChunks, { type: "video/webm" });
        stopScStreams();
        showScPreview(blob, "video/webm");
      };
      scMediaRec.start();
      btn.textContent = "⏹ Stop Video";
    } else if (btn.id === "sc-post-btn") {
      btn.disabled = true;
      btn.textContent = "Posting...";
      try {
        let type = "text", media_url = "";
        const text_content = selectedFile ? ($("sc-caption-input")?.value || "").trim() : ($("sc-text-input")?.value || "").trim();
        if (selectedFile) {
          const mime = selectedFile.type || "application/octet-stream";
          const ext = mime.startsWith("video/") ? "webm" : mime.startsWith("audio/") ? "webm" : "jpg";
          const fd = new FormData();
          fd.append("media", selectedFile, selectedFile.name || `status.${ext}`);
          const up = await window.api("/api/upload", { method: "POST", body: fd });
          media_url = up.url || up.mediaUrl || "";
          type = mime.startsWith("video/") ? "video" : mime.startsWith("audio/") ? "audio" : "image";
        } else if (!text_content) {
          alert("Type a message or choose/record media first.");
          return;
        }
        await window.api("/api/statuses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type, text_content, bg_color: BG_COLORS[colorIdx], media_url,
            user_name: window.myProfile?.display_name || "User", user_avatar: window.myProfile?.avatar_url || ""
          })
        });
        stopScStreams();
        if ($("sc-caption-input")) $("sc-caption-input").value = "";
        if ($("sc-caption-wrap")) $("sc-caption-wrap").style.display = "none";
        $("status-creator-modal").style.display = "none";
        await loadStatuses();
      } catch (err) {
        alert("Post failed: " + err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = "Post ➤";
      }
    }
  });

  document.addEventListener("change", e => {
    if (e.target && e.target.id === "sc-file-input") {
      const file = e.target.files?.[0];
      if (!file) return;
      e.target.value = "";
      showScPreview(file, file.type);
    }
  });
});
