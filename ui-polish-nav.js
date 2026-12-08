window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const st = document.createElement("style");
  st.textContent = `
    /* 1. Declutter Inbox Top Bar & Brand Title */
    #sidebar .nav-actions > button:not(#up-cam-btn):not(#up-inbox-more-btn) {
      display: none !important;
    }
    .large-title {
      font-size: 21px !important;
      letter-spacing: -0.4px !important;
      white-space: nowrap !important;
    }

    /* 2. Declutter Active Chat / Group Top Bar (Zero Collision) */
    #chat-header {
      padding: 10px 12px !important;
      gap: 10px !important;
      min-height: 62px !important;
    }
    #chat-header #back-btn {
      padding: 6px 10px !important;
      font-size: 16px !important;
      flex-shrink: 0 !important;
    }
    #chat-header .peer-meta {
      flex: 1 !important;
      min-width: 0 !important;
      overflow: hidden !important;
    }
    #chat-header #peer-name {
      font-size: 15.5px !important;
      white-space: nowrap !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
    }
    #chat-header #peer-status {
      font-size: 12px !important;
      white-space: nowrap !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      display: block !important;
    }
    /* Move crowded top-bar pills into the clean 3-dot dropdown */
    #chat-header #fav-chat-toggle,
    #chat-header #auto-play-vn-toggle,
    #chat-header #hf-toggle-btn,
    #chat-header #gsp-drawer-btn {
      display: none !important;
    }

    /* 3. Spacious Composer & Non-Colliding Voice Note Recording Bar */
    #composer {
      padding: 10px 12px calc(12px + env(safe-area-inset-bottom)) !important;
      gap: 8px !important;
    }
    #composer .composer-pill {
      flex: 1 !important;
      min-width: 0 !important;
      padding: 6px 12px !important;
      gap: 8px !important;
    }
    /* Hide Auto-VN pill from crowding the text box; show inside recording dock instead */
    #composer #auto-vn-toggle {
      display: none !important;
    }
    #composer #input {
      flex: 1 !important;
      min-width: 60px !important;
      font-size: 15.5px !important;
    }
    #composer.is-recording .composer-pill {
      display: grid !important;
      grid-template-columns: auto 1fr auto auto !important;
      align-items: center !important;
      gap: 8px !important;
      padding: 8px 12px !important;
    }
    #up-rec-autovn-chip {
      display: none;
      padding: 5px 10px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: rgba(128,128,128,0.12);
      color: var(--text);
      font-size: 11px;
      font-weight: 750;
      white-space: nowrap;
    }
    #up-rec-autovn-chip.active {
      background: var(--accent);
      color: #fff;
      border-color: var(--accent);
    }
    #composer.is-recording #up-rec-autovn-chip {
      display: inline-flex;
    }

    /* 4. WhatsApp-Style Frosted Dropdown Menus */
    .up-menu-anchor { position: relative; display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; }
    .up-icon-btn {
      width: 38px; height: 38px; border-radius: 50%; border: 1px solid var(--border);
      background: var(--panel); color: var(--text); display: grid; place-items: center;
      cursor: pointer; flex-shrink: 0; transition: transform 0.15s ease, background 0.2s;
    }
    .up-icon-btn:active { transform: scale(0.9); }
    .up-icon-btn svg { width: 19px; height: 19px; stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

    .up-dropdown {
      display: none; position: absolute; top: calc(100% + 8px); right: 0; z-index: 2600;
      min-width: 225px; padding: 8px; border-radius: 18px;
      background: var(--panel); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px);
      border: 1px solid var(--border); box-shadow: 0 18px 48px rgba(15, 23, 42, 0.24);
      flex-direction: column; gap: 3px;
    }
    .up-dropdown.open { display: flex; }
    body.dark-mode .up-dropdown { background: rgba(20, 29, 37, 0.96) !important; border-color: rgba(255,255,255,0.12) !important; }
    .up-drop-item {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 11px 13px; border-radius: 12px; border: 0; background: transparent;
      color: var(--text); font-size: 14px; font-weight: 600; text-align: left; cursor: pointer;
    }
    .up-drop-item:hover { background: var(--accent-soft); }
    .up-drop-left { display: flex; align-items: center; gap: 10px; }
    .up-drop-left svg { width: 17px; height: 17px; stroke: var(--accent); fill: none; stroke-width: 2; }
    .up-badge-pill {
      font-size: 10.5px; font-weight: 800; padding: 2px 7px; border-radius: 999px;
      background: var(--accent-soft); color: var(--accent);
    }

    /* 5. Unread Count Badge & Archive Indicator */
    .up-unread-count {
      min-width: 21px; height: 21px; padding: 0 6px; border-radius: 999px;
      background: #25d366; color: #fff; font-size: 11.5px; font-weight: 800;
      display: inline-grid; place-items: center; flex-shrink: 0;
    }
  `;
  document.head.appendChild(st);
  // 1. Set Brand Title at Top of Inbox to "Super Messenger"
  const titleEl = document.querySelector("#sidebar .large-title");
  if (titleEl) titleEl.textContent = "Super Messenger";

  // 2. Build Inbox Top Right: [Camera Icon] + [3-Dot Dropdown Menu]
  const navActions = document.querySelector("#sidebar .nav-actions");
  if (navActions) {
    const wrap = document.createElement("div");
    wrap.className = "up-menu-anchor";
    wrap.innerHTML = `
      <button type="button" id="up-cam-btn" class="up-icon-btn" title="Camera & Quick Share">
        <svg viewBox="0 0 24 24"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6H8l1.2-2h5.6L16 6h1.5A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5v-8z"/><circle cx="12" cy="12.5" r="3.2"/></svg>
      </button>
      <button type="button" id="up-inbox-more-btn" class="up-icon-btn" title="More Options">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="19" r="1.6" fill="currentColor"/></svg>
      </button>
      <div class="up-dropdown" id="up-inbox-dropdown">
        <button type="button" class="up-drop-item" id="up-m-newgroup"><span class="up-drop-left"><svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>New Group / Academy</span></button>
        <button type="button" class="up-drop-item" id="up-m-workspace"><span class="up-drop-left"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/><line x1="15" y1="4" x2="15" y2="20"/></svg>Workspace Mode</span><span class="up-badge-pill" id="up-ws-state">OFF</span></button>
        <button type="button" class="up-drop-item" id="up-m-archived"><span class="up-drop-left"><svg viewBox="0 0 24 24"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>Archived Chats</span><span class="up-badge-pill" id="up-arch-count">0</span></button>
        <button type="button" class="up-drop-item" id="up-m-theme"><span class="up-drop-left"><svg viewBox="0 0 24 24"><circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-5.5-4.5-9.6-10-9.6z"/></svg>Chat Theme</span></button>
        <button type="button" class="up-drop-item" id="up-m-darkmode"><span class="up-drop-left"><svg viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>Light / Dark Mode</span></button>
        <button type="button" class="up-drop-item" id="up-m-settings"><span class="up-drop-left"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>Settings &amp; Storage</span></button>
      </div>
    `;
    navActions.appendChild(wrap);

    const inboxDrop = $("up-inbox-dropdown");
    $("up-inbox-more-btn").onclick = e => {
      e.stopPropagation();
      $("up-ws-state").textContent = document.body.querySelector("#app.workspace-mode") ? "ON" : "OFF";
      $("up-arch-count").textContent = String(getArchivedSet().size);
      closeAllDropdowns(inboxDrop);
      inboxDrop.classList.toggle("open");
    };

    $("up-m-newgroup").onclick = () => { inboxDrop.classList.remove("open"); $("new-group-btn")?.click(); };
    $("up-m-workspace").onclick = () => { inboxDrop.classList.remove("open"); $("workspace-mode-btn")?.click(); };
    $("up-m-theme").onclick = () => { inboxDrop.classList.remove("open"); $("theme-picker-btn")?.click(); };
    $("up-m-darkmode").onclick = () => { inboxDrop.classList.remove("open"); $("mode-btn")?.click(); };
    $("up-m-settings").onclick = () => { inboxDrop.classList.remove("open"); $("settings-open-btn")?.click(); };
    $("up-m-archived").onclick = () => {
      inboxDrop.classList.remove("open");
      showingArchivedOnly = !showingArchivedOnly;
      $("up-m-archived").style.background = showingArchivedOnly ? "var(--accent-soft)" : "";
      if (typeof renderUserList === "function" && typeof allUsers !== "undefined") renderUserList(allUsers);
    };

    // Quick Camera / Gallery Share Modal (Post to Status OR Send to Chat)
    const camModal = document.createElement("div");
    camModal.id = "up-quick-cam-modal";
    camModal.style.cssText = "display:none;position:fixed;inset:0;z-index:3600;background:rgba(15,23,42,0.65);backdrop-filter:blur(12px);align-items:center;justify-content:center;padding:18px;";
    camModal.innerHTML = `
      <div style="width:min(380px,100%);border-radius:24px;background:var(--panel);border:1px solid var(--border);padding:22px;display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:16px;">📷 Camera &amp; Media Share</strong>
          <button type="button" id="up-qcam-close" class="pill-btn">✕</button>
        </div>
        <p style="margin:0;font-size:13px;color:var(--muted);">Snap a live photo/video or choose from your gallery:</p>
        <button type="button" id="up-qcam-status" class="primary-btn" style="width:100%;">✨ Open Status Camera &amp; Studio</button>
        <button type="button" id="up-qcam-gallery" class="secondary-btn" style="width:100%;">🖼️ Pick from Gallery to Send in Chat</button>
        <input type="file" id="up-qcam-file" accept="image/*,video/*" hidden>
      </div>
    `;
    document.body.appendChild(camModal);
    $("up-cam-btn").onclick = () => { camModal.style.display = "flex"; };
    $("up-qcam-close").onclick = () => { camModal.style.display = "none"; };
    $("up-qcam-status").onclick = () => {
      camModal.style.display = "none";
      const statusNavBtn = document.querySelector('.glass-nav-btn[data-tab="status"]');
      if (statusNavBtn) statusNavBtn.click();
      setTimeout(() => { $("ss-qp-cam")?.click(); }, 150);
    };
    $("up-qcam-gallery").onclick = () => $("up-qcam-file").click();
    $("up-qcam-file").onchange = async e => {
      const file = e.target.files?.[0];
      if (!file) return;
      camModal.style.display = "none";
      const targetName = prompt("Send this media to which contact? (Type their name):");
      if (!targetName) return;
      const peer = (typeof allUsers !== "undefined" ? allUsers : []).find(u =>
        (u.display_name || "").toLowerCase().includes(targetName.trim().toLowerCase())
      );
      if (!peer) return alert("Contact not found.");
      if (typeof openDirectChat === "function") await openDirectChat(peer);
      if (typeof optimisticUploadAndSend === "function") {
        await optimisticUploadAndSend(file, file.name, file.type.startsWith("video/") ? "video" : "image", "");
      }
    };
  }
  function closeAllDropdowns(exceptEl = null) {
    document.querySelectorAll(".up-dropdown.open").forEach(d => {
      if (d !== exceptEl) d.classList.remove("open");
    });
  }
  document.addEventListener("click", () => closeAllDropdowns());

  // 3. Active Chat & Group Top Bar: [Call Dropdown] + [3-Dot Overflow Menu]
  const chatHeader = $("chat-header");
  if (chatHeader) {
    const rightWrap = document.createElement("div");
    rightWrap.className = "up-menu-anchor";
    rightWrap.innerHTML = `
      <button type="button" id="up-call-menu-btn" class="up-icon-btn" title="Voice or Video Call">
        <svg viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
      </button>
      <div class="up-dropdown" id="up-call-dropdown">
        <button type="button" class="up-drop-item" id="up-do-voice-call"><span class="up-drop-left"><svg viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>Voice Call</span></button>
        <button type="button" class="up-drop-item" id="up-do-video-call"><span class="up-drop-left"><svg viewBox="0 0 24 24"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>Video Call</span></button>
      </div>

      <button type="button" id="up-chat-more-btn" class="up-icon-btn" title="Chat Options">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="19" r="1.6" fill="currentColor"/></svg>
      </button>
      <div class="up-dropdown" id="up-chat-dropdown">
        <button type="button" class="up-drop-item" id="up-cm-sections" style="display:none;"><span class="up-drop-left"><svg viewBox="0 0 24 24"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>Group Sections</span></button>
        <button type="button" class="up-drop-item" id="up-cm-info"><span class="up-drop-left"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>Contact / Group Info</span></button>
        <button type="button" class="up-drop-item" id="up-cm-media"><span class="up-drop-left"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>Media, Links &amp; Docs</span></button>
        <button type="button" class="up-drop-item" id="up-cm-search"><span class="up-drop-left"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>Search Messages</span></button>
        <button type="button" class="up-drop-item" id="up-cm-star"><span class="up-drop-left"><svg viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>Star / Favorite Chat</span></button>
        <button type="button" class="up-drop-item" id="up-cm-autovn"><span class="up-drop-left"><svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>Auto-Play VN</span><span class="up-badge-pill" id="up-apvn-state">OFF</span></button>
        <button type="button" class="up-drop-item" id="up-cm-hf"><span class="up-drop-left"><svg viewBox="0 0 24 24"><path d="M12 2 21 9.5 12 22 3 9.5 12 2z"/></svg>Hands-Free AI Mode</span></button>
        <button type="button" class="up-drop-item" id="up-cm-archive"><span class="up-drop-left"><svg viewBox="0 0 24 24"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg><span id="up-arch-label">Archive Chat</span></span></button>
      </div>
    `;
    chatHeader.appendChild(rightWrap);

    const callDrop = $("up-call-dropdown");
    const chatDrop = $("up-chat-dropdown");

    $("up-call-menu-btn").onclick = e => {
      e.stopPropagation();
      closeAllDropdowns(callDrop);
      callDrop.classList.toggle("open");
    };

    $("up-do-voice-call").onclick = () => {
      callDrop.classList.remove("open");
      if (typeof startCall === "function") startCall("audio");
      else $("audio-call-btn")?.click();
    };
    $("up-do-video-call").onclick = () => {
      callDrop.classList.remove("open");
      if (typeof startCall === "function") startCall("video");
      else $("video-call-btn")?.click();
    };

    $("up-chat-more-btn").onclick = e => {
      e.stopPropagation();
      const inGroup = Boolean(window.activeGroup?._backendGroup);
      $("up-cm-sections").style.display = inGroup ? "flex" : "none";
      const apBtn = $("auto-play-vn-toggle");
      $("up-apvn-state").textContent = apBtn && apBtn.classList.contains("active") ? "ON" : "OFF";
      const cid = window.activeConvoId || "";
      $("up-arch-label").textContent = getArchivedSet().has(cid) ? "Unarchive Chat" : "Archive Chat";
      closeAllDropdowns(chatDrop);
      chatDrop.classList.toggle("open");
    };

    $("up-cm-sections").onclick = () => { chatDrop.classList.remove("open"); $("gsp-drawer-btn")?.click(); };
    $("up-cm-info").onclick = () => {
      chatDrop.classList.remove("open");
      if (window.activeGroup?._backendGroup?.id && typeof window.openGroupProfileModal === "function") {
        window.openGroupProfileModal(window.activeGroup._backendGroup.id);
      } else {
        $("media-drawer-btn")?.click();
      }
    };
    $("up-cm-media").onclick = () => { chatDrop.classList.remove("open"); $("media-drawer-btn")?.click(); };
    $("up-cm-search").onclick = () => {
      chatDrop.classList.remove("open");
      const q = prompt("Search in this conversation:");
      if (!q) return;
      document.querySelectorAll("#messages .msg-row").forEach(r => {
        const hit = r.textContent.toLowerCase().includes(q.toLowerCase());
        r.style.outline = hit ? "2px solid var(--accent)" : "";
        if (hit) r.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    };
    $("up-cm-star").onclick = () => { chatDrop.classList.remove("open"); $("fav-chat-toggle")?.click(); };
    $("up-cm-autovn").onclick = () => { chatDrop.classList.remove("open"); $("auto-play-vn-toggle")?.click(); };
    $("up-cm-hf").onclick = () => { chatDrop.classList.remove("open"); $("hf-toggle-btn")?.click(); };
    $("up-cm-archive").onclick = () => {
      chatDrop.classList.remove("open");
      const cid = window.activeConvoId;
      if (!cid) return;
      const set = getArchivedSet();
      if (set.has(cid)) set.delete(cid); else set.add(cid);
      localStorage.setItem(ARCHIVED_KEY, JSON.stringify([...set]));
      $("back-btn")?.click();
      if (typeof renderUserList === "function" && typeof allUsers !== "undefined") renderUserList(allUsers);
    };
  }

  // 4. Clean Voice Note Recording Bar: Move Auto-VN Inside Recording Bar Only
  const composerPill = document.querySelector("#composer .composer-pill");
  const origAutoVn = $("auto-vn-toggle");
  if (composerPill && origAutoVn) {
    const recAutoChip = document.createElement("button");
    recAutoChip.type = "button";
    recAutoChip.id = "up-rec-autovn-chip";
    recAutoChip.textContent = "⚡ Auto-VN";
    recAutoChip.onclick = () => {
      origAutoVn.click();
      recAutoChip.classList.toggle("active", origAutoVn.classList.contains("active"));
    };
    composerPill.appendChild(recAutoChip);

    const recObs = new MutationObserver(() => {
      const recBox = $("recording-bar");
      const isRec = recBox && getComputedStyle(recBox).display !== "none";
      $("composer").classList.toggle("is-recording", Boolean(isRec));
      recAutoChip.classList.toggle("active", origAutoVn.classList.contains("active"));
    });
    recObs.observe($("composer"), { attributes: true, subtree: true, attributeFilter: ["style", "class"] });
  }
  // 5. Phone Back Button Navigation (Prevents App Exit / Forced Re-login)
  function pushNavState(viewName) {
    try { history.pushState({ smView: viewName }, "", "#view-" + viewName); } catch (_) {}
  }
  pushNavState("inbox");

  const appEl = $("app");
  if (appEl) {
    const viewObs = new MutationObserver(() => {
      if (appEl.classList.contains("in-chat") && !location.hash.includes("chat")) {
        pushNavState("chat");
      }
    });
    viewObs.observe(appEl, { attributes: true, attributeFilter: ["class"] });
  }

  window.addEventListener("popstate", () => {
    // 1. Close any open fullscreen studio or modal first
    const openModal = document.querySelector("#ss-pro-studio[style*='flex'], #status-viewer-modal[style*='flex'], #grp-profile-modal.open, #sec-studio-modal.open, #settings-modal[style*='flex'], #group-create-modal[style*='flex']");
    if (openModal) {
      openModal.style.display = "none";
      openModal.classList.remove("open");
      pushNavState("inbox");
      return;
    }
    // 2. Close mobile group sections drawer if open
    if (appEl && appEl.classList.contains("mobile-pane-open")) {
      appEl.classList.remove("mobile-pane-open");
      pushNavState("chat");
      return;
    }
    // 3. Return from active chat/group to inbox instead of closing browser tab
    if (appEl && appEl.classList.contains("in-chat")) {
      $("back-btn")?.click();
      pushNavState("inbox");
      return;
    }
    // 4. Keep history buffer so accidental double-back stays inside Super Messenger
    pushNavState("inbox");
  });

  // 6. Chat Archiving & Unread Message Count Badges
  const ARCHIVED_KEY = "sm_archived_chats";
  let showingArchivedOnly = false;
  function getArchivedSet() {
    try { return new Set(JSON.parse(localStorage.getItem(ARCHIVED_KEY) || "[]")); } catch (_) { return new Set(); }
  }

  const origRenderUserList = window.renderUserList;
  if (typeof origRenderUserList === "function") {
    window.renderUserList = function (list) {
      const arch = getArchivedSet();
      const filtered = (list || []).filter(item => {
        const cid = item._backendGroup ? item.id : (typeof convoIdFor === "function" && window.me?.id ? convoIdFor(window.me.id, item.id) : item.id);
        return showingArchivedOnly ? arch.has(cid) : !arch.has(cid);
      });
      origRenderUserList(filtered);

      // Enhance unread dots with exact message counts
      document.querySelectorAll("#user-list .chat-row").forEach((row, idx) => {
        const item = filtered[idx];
        if (!item) return;
        const cid = item._backendGroup ? item.id : (typeof convoIdFor === "function" && window.me?.id ? convoIdFor(window.me.id, item.id) : item.id);
        const unreadMap = typeof unreadCounts !== "undefined" ? unreadCounts : {};
        const count = Number(unreadMap[cid] || 0);
        const dot = row.querySelector(".unread-dot");
        if (dot && count > 0) {
          dot.className = "up-unread-count";
          dot.textContent = count > 99 ? "99+" : String(count);
        }
      });
    };
  }
});
