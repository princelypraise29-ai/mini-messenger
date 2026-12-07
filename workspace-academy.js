window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const st = document.createElement("style");
  st.textContent = `
    #app.workspace-mode { max-width: 100vw !important; border-inline: 0 !important; }
    #app.workspace-mode #sidebar { width: 290px !important; display: flex !important; }
    #group-sections-pane {
      display: none; width: 265px; flex-shrink: 0;
      background: var(--bar); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px);
      border-right: 1px solid var(--border); flex-direction: column; height: 100%; z-index: 6;
    }
    #app.has-section-pane #group-sections-pane { display: flex; }

    /* Keep Course Studio & Classroom wide when 3-pane workspace is open */
    #app.has-section-pane #course-classroom-view { flex-direction: column !important; }
    #app.has-section-pane .cc-curriculum {
      width: 100% !important; height: auto !important; max-height: 155px !important;
      border-right: 0 !important; border-bottom: 1px solid var(--border) !important;
    }
    #app.has-section-pane .cc-lesson-list {
      flex-direction: row !important; overflow-x: auto !important; overflow-y: hidden !important;
    }
    #app.has-section-pane .cc-lesson-item { min-width: 210px !important; flex-shrink: 0 !important; }

    .gsp-header {
      padding: 16px; border-bottom: 1px solid var(--border);
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
    }
    .gsp-grp-avatar-wrap {
      position: relative; width: 42px; height: 42px; border-radius: 14px; flex-shrink: 0;
      overflow: hidden; cursor: pointer; border: 1px solid var(--out-border);
      background: var(--out);
    }
    .gsp-grp-avatar-wrap img { width: 100%; height: 100%; object-fit: cover; }
    .gsp-grp-avatar-edit {
      position: absolute; inset: 0; background: rgba(0,0,0,0.48); color: #fff;
      font-size: 11px; font-weight: 800; display: grid; place-items: center;
      opacity: 0; transition: opacity 0.18s;
    }
    .gsp-grp-avatar-wrap:hover .gsp-grp-avatar-edit { opacity: 1; }
    .gsp-title { font-weight: 800; font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .gsp-badge {
      font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 999px;
      background: var(--accent); color: #fff; text-transform: uppercase; letter-spacing: 0.4px;
    }
    .gsp-list { flex: 1; overflow-y: auto; padding: 12px 10px; display: flex; flex-direction: column; gap: 6px; }
    .gsp-sec-row {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 10px 12px; border-radius: 14px; cursor: pointer; font-size: 13.5px; font-weight: 650;
      color: var(--text); transition: background 0.16s, transform 0.14s;
    }
    .gsp-sec-row:hover { background: var(--accent-soft); }
    .gsp-sec-row.active {
      background: var(--out-solid); border: 1px solid var(--out-border);
      color: var(--out-text); font-weight: 750;
    }
    .gsp-sec-avatar {
      width: 28px; height: 28px; border-radius: 9px; flex-shrink: 0;
      background: var(--accent-soft); border: 1px solid var(--out-border);
      display: grid; place-items: center; overflow: hidden; color: var(--accent);
    }
    .gsp-sec-avatar img { width: 100%; height: 100%; object-fit: cover; }
    .gsp-sec-avatar svg { width: 16px; height: 16px; stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
    .gsp-sec-tools { display: flex; gap: 4px; opacity: 0.85; }
    .gsp-mini-btn {
      border: 0; background: rgba(128,128,128,0.14); color: inherit;
      border-radius: 7px; padding: 3px 6px; font-size: 11px; font-weight: 700;
    }
    .gsp-footer { padding: 12px; border-top: 1px solid var(--border); }

    /* Telegram-Style Section Creator & Vibe Icon Pack Modal */
    #sec-studio-modal {
      display: none; position: fixed; inset: 0; z-index: 3400;
      background: rgba(15, 23, 42, 0.55); backdrop-filter: blur(12px);
      align-items: center; justify-content: center; padding: 18px;
    }
    #sec-studio-modal.open { display: flex; }
    .ssm-card {
      width: min(460px, 100%); max-height: 88dvh; overflow-y: auto;
      border-radius: 24px; background: var(--panel); border: 1px solid var(--border);
      box-shadow: 0 24px 60px rgba(0,0,0,0.35); padding: 22px;
      display: flex; flex-direction: column; gap: 14px;
    }
    .ssm-pack-tabs { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; }
    .ssm-pack-tab {
      padding: 6px 11px; border-radius: 999px; border: 1px solid var(--border);
      background: transparent; color: var(--text); font-size: 11.5px; font-weight: 700; white-space: nowrap;
    }
    .ssm-pack-tab.active { background: var(--accent); color: #fff; border-color: var(--accent); }
    .ssm-icon-grid {
      display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px;
      padding: 10px; border-radius: 16px; background: rgba(128,128,128,0.06); border: 1px solid var(--border);
    }
    .ssm-icon-btn {
      height: 46px; border-radius: 13px; border: 1.5px solid transparent;
      background: var(--panel); color: var(--text); display: grid; place-items: center;
      transition: transform 0.15s, border-color 0.15s;
    }
    .ssm-icon-btn:hover { transform: scale(1.06); }
    .ssm-icon-btn.selected { border-color: var(--accent); background: var(--accent-soft); color: var(--accent); }
    .ssm-icon-btn svg { width: 20px; height: 20px; stroke: currentColor; fill: none; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
    body.dark-mode #group-sections-pane, body.dark-mode .ssm-card { background: #141e26 !important; }
    @media (max-width: 860px) {
      #group-sections-pane {
        position: fixed; top: 0; bottom: 0; left: 0; width: 285px; z-index: 65;
        box-shadow: 16px 0 40px rgba(0,0,0,0.45);
        transform: translateX(-105%); transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
      }
      #app.has-section-pane.mobile-pane-open #group-sections-pane { transform: translateX(0); }
    }
  `;
  document.head.appendChild(st);
  // Curated Telegram-Style Inbuilt Vibe Icon Packs (Brand-Tinted SVGs)
  const ICON_PACKS = {
    "Academy": [
      { id: "book", label: "Course Module", svg: `<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>` },
      { id: "grad", label: "Graduation", svg: `<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>` },
      { id: "bulb", label: "Ideas & Mindset", svg: `<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>` },
      { id: "target", label: "Action & Goals", svg: `<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>` },
      { id: "folder", label: "Resource Vault", svg: `<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>` }
    ],
    "Community": [
      { id: "chat", label: "General Chat", svg: `<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>` },
      { id: "megaphone", label: "Announcements", svg: `<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>` },
      { id: "users", label: "Mentorship", svg: `<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>` },
      { id: "heart", label: "Wins & Support", svg: `<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>` },
      { id: "compass", label: "Onboarding", svg: `<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>` }
    ],
    "Media & Live": [
      { id: "video", label: "Video Lessons", svg: `<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>` },
      { id: "mic", label: "Audio & Podcast", svg: `<rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><line x1="12" y1="19" x2="12" y2="22"/>` },
      { id: "radio", label: "Live Class", svg: `<circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/>` },
      { id: "sparkles", label: "AI Assistant", svg: `<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>` },
      { id: "gift", label: "Bonuses", svg: `<polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>` }
    ],
    "Business & VIP": [
      { id: "rocket", label: "Launch & Scale", svg: `<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/>` },
      { id: "chart", label: "Sales & Funnels", svg: `<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>` },
      { id: "gem", label: "Premium VIP", svg: `<path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/>` },
      { id: "shield", label: "Instructors Only", svg: `<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>` },
      { id: "award", label: "Certification", svg: `<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>` }
    ]
  };

  function renderSectionAvatarHtml(sec) {
    const ic = sec.icon || "";
    if (ic.startsWith("http")) {
      return `<div class="gsp-sec-avatar"><img src="${ic}" alt=""></div>`;
    }
    const allIcons = Object.values(ICON_PACKS).flat();
    const found = allIcons.find(x => x.id === ic) || allIcons.find(x => x.id === (sec.section_type === "module" ? "book" : "chat"));
    return `<div class="gsp-sec-avatar"><svg viewBox="0 0 24 24">${found.svg}</svg></div>`;
  }

  let backendGroups = [];
  let activeDbGroup = null;
  let activeSection = null;
  let activeSectionSocketEvent = null;
  let workspaceMode = localStorage.getItem("sm_workspace_mode") === "1";

  const appEl = $("app");
  const sidebarEl = $("sidebar");
  const chatStageEl = $("chat-stage");
  if (!appEl || !sidebarEl || !chatStageEl) return;

  // Workspace Mode Toggle Button in Sidebar Header
  const navActions = sidebarEl.querySelector(".nav-actions");
  if (navActions) {
    const wsBtn = document.createElement("button");
    wsBtn.type = "button";
    wsBtn.id = "workspace-mode-btn";
    wsBtn.className = "pill-btn";
    wsBtn.title = "Toggle 3-Pane Workspace Mode";
    wsBtn.innerHTML = `<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/><line x1="15" y1="4" x2="15" y2="20"/></svg>`;
    wsBtn.onclick = () => {
      workspaceMode = !workspaceMode;
      localStorage.setItem("sm_workspace_mode", workspaceMode ? "1" : "0");
      appEl.classList.toggle("workspace-mode", workspaceMode);
      wsBtn.style.background = workspaceMode ? "var(--accent)" : "";
      wsBtn.style.color = workspaceMode ? "#fff" : "";
    };
    if (workspaceMode) {
      appEl.classList.add("workspace-mode");
      wsBtn.style.background = "var(--accent)";
      wsBtn.style.color = "#fff";
    }
    navActions.prepend(wsBtn);
  }

  // Middle Sections Pane with Clickable Group Profile Photo
  const sectionsPane = document.createElement("aside");
  sectionsPane.id = "group-sections-pane";
  sectionsPane.innerHTML = `
    <div class="gsp-header">
      <div class="gsp-grp-avatar-wrap" id="gsp-grp-avatar-btn" title="Change Group Profile Photo">
        <img id="gsp-grp-avatar-img" src="" alt="">
        <div class="gsp-grp-avatar-edit">📷</div>
        <input type="file" id="gsp-grp-avatar-file" accept="image/*" hidden>
      </div>
      <div style="min-width:0;flex:1;">
        <div class="gsp-title" id="gsp-group-name">Group</div>
        <div style="display:flex;align-items:center;gap:5px;margin-top:3px;">
          <span class="gsp-badge" id="gsp-mode-badge">Group</span>
          <span style="font-size:11px;color:var(--muted);" id="gsp-role-label">owner</span>
        </div>
      </div>
      <button type="button" id="gsp-close-mobile" class="pill-btn" title="Close Sections">✕</button>
    </div>
    <div class="gsp-list" id="gsp-sections-list"></div>
    <div class="gsp-footer" id="gsp-admin-footer" style="display:none;">
      <button type="button" id="gsp-new-section-btn" class="primary-btn" style="width:100%;padding:9px;font-size:13px;">+ Add Section</button>
    </div>
  `;
  appEl.insertBefore(sectionsPane, chatStageEl);

  // Admin: Upload/Change Group Profile Picture anytime
  $("gsp-grp-avatar-btn").onclick = () => {
    if (!activeDbGroup || !["owner", "admin"].includes(activeDbGroup.myRole)) return;
    $("gsp-grp-avatar-file").click();
  };
  $("gsp-grp-avatar-file").onchange = async e => {
    const file = e.target.files?.[0];
    if (!file || !activeDbGroup) return;
    try {
      const fd = new FormData();
      fd.append("media", file);
      const up = await window.api("/api/upload", { method: "POST", body: fd });
      const avatar_url = up.url || up.mediaUrl || "";
      if (avatar_url) {
        await window.api(`/api/groups/${activeDbGroup.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ avatar_url })
        });
        await syncBackendGroups();
      }
    } catch (err) {
      alert("Photo upload failed: " + err.message);
    }
  };

  $("gsp-close-mobile").onclick = () => {
    appEl.classList.remove("mobile-pane-open");
    if (window.innerWidth > 860 && !workspaceMode) appEl.classList.remove("has-section-pane");
  };

  const chatHeader = $("chat-header");
  const drawerToggleBtn = document.createElement("button");
  drawerToggleBtn.type = "button";
  drawerToggleBtn.id = "gsp-drawer-btn";
  drawerToggleBtn.className = "header-toggle-pill";
  drawerToggleBtn.style.display = "none";
  drawerToggleBtn.textContent = "☰ Sections";
  drawerToggleBtn.onclick = () => {
    appEl.classList.add("has-section-pane");
    appEl.classList.toggle("mobile-pane-open");
  };
  if (chatHeader) chatHeader.insertBefore(drawerToggleBtn, $("fav-chat-toggle"));
const groupModalBody = document.querySelector("#group-create-modal .modal-body");
  if (groupModalBody && !$("group-academy-toggle")) {
    let newGroupAvatarUrl = "";

    const picTile = document.createElement("div");
    picTile.className = "setting-tile";
    picTile.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;">
        <img id="new-grp-pic-prev" src="https://placehold.co" style="width:42px;height:42px;border-radius:12px;object-fit:cover;">
        <div>
          <div style="font-weight:700;">Group Profile Picture</div>
          <div style="font-size:12px;color:var(--muted);">Optional cover photo for your community</div>
        </div>
      </div>
      <div>
        <button type="button" id="new-grp-pic-btn" class="secondary-btn">📷 Upload</button>
        <input type="file" id="new-grp-pic-file" accept="image/*" hidden>
      </div>
    `;

    const academyTile = document.createElement("div");
    academyTile.className = "setting-tile";
    academyTile.innerHTML = `
      <div>
        <div style="font-weight:750;">🎓 Enable Academy Mode</div>
        <div style="font-size:12px;color:var(--muted);">Starts with General Room; add Course Modules anytime via + Add Section</div>
      </div>
      <input type="checkbox" id="group-academy-toggle">
    `;

    const submitBtn = $("create-group-submit");
    groupModalBody.insertBefore(picTile, submitBtn);
    groupModalBody.insertBefore(academyTile, submitBtn);

    $("new-grp-pic-btn").onclick = () => $("new-grp-pic-file").click();
    $("new-grp-pic-file").onchange = async e => {
      const file = e.target.files?.[0];
      if (!file) return;
      $("new-grp-pic-btn").textContent = "Uploading...";
      try {
        const fd = new FormData();
        fd.append("media", file);
        const up = await window.api("/api/upload", { method: "POST", body: fd });
        newGroupAvatarUrl = up.url || up.mediaUrl || "";
        if (newGroupAvatarUrl) $("new-grp-pic-prev").src = newGroupAvatarUrl;
      } finally {
        $("new-grp-pic-btn").textContent = "📷 Upload";
      }
    };

    submitBtn.onclick = async () => {
      const name = $("group-name-input").value.trim();
      if (!name) return alert("Please enter a group name.");
      const memberIds = [...$("group-member-checklist").querySelectorAll("input:checked")].map(c => c.value);
      submitBtn.disabled = true;
      submitBtn.textContent = "Creating...";
      try {
        const created = await window.api("/api/groups", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            description: $("group-desc-input").value.trim(),
            avatar_url: newGroupAvatarUrl,
            is_academy: $("group-academy-toggle").checked,
            slow_mode: Number($("group-slowmode-select").value || 0),
            memberIds
          })
        });
        $("group-create-modal").style.display = "none";
        newGroupAvatarUrl = "";
        await syncBackendGroups();
        const found = backendGroups.find(g => g.id === created.id) || created;
        openBackendGroup(found);
      } catch (err) {
        alert("Could not create group: " + err.message);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Create Group";
      }
    };
  } function getStoredUserId() {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("sb-") && k.endsWith("-auth-token")) {
        try {
          const p = JSON.parse(localStorage.getItem(k));
          if (p?.user?.id) return p.user.id;
        } catch (_) {}
      }
    }
    return window.me?.id || "";
  }

  function isGroupStaff(grp) {
    return ["owner", "admin", "instructor"].includes(grp?.myRole);
  }

  async function syncBackendGroups() {
    try {
      const list = await window.api("/api/groups");
      backendGroups = Array.isArray(list) ? list : [];
      if (typeof userGroups !== "undefined" && Array.isArray(userGroups)) {
        const mapped = backendGroups.map(g => ({
          id: g.id,
          name: g.is_academy ? `🎓 ${g.name}` : g.name,
          description: g.description || (g.is_academy ? "Academy" : "Community Group"),
          slowMode: g.slow_mode || 0,
          members: [],
          _backendGroup: g
        }));
        const localOnly = userGroups.filter(g => !g._backendGroup);
        userGroups.splice(0, userGroups.length, ...mapped, ...localOnly);
        if (typeof renderSegmentsBar === "function") renderSegmentsBar();
        if (typeof renderUserList === "function") renderUserList(allUsers);
      }
      if (activeDbGroup) {
        const refreshed = backendGroups.find(g => g.id === activeDbGroup.id);
        if (refreshed) {
          activeDbGroup = refreshed;
          renderSectionsPane();
        }
      }
    } catch (_) {}
  }

  const origOpenGroupChat = window.openGroupChat;
  window.openGroupChat = async function (groupObj) {
    if (!groupObj) return;
    if (groupObj._backendGroup) {
      openBackendGroup(groupObj._backendGroup);
      return;
    }
    const tempGrp = {
      id: groupObj.id,
      name: groupObj.name || "Group",
      is_academy: true,
      myRole: "owner",
      sections: [{ id: "temp-" + groupObj.id, title: "General Room", section_type: "general", icon: "chat", position: 0, access_level: "all" }]
    };
    openBackendGroup(tempGrp);
    try {
      const created = await window.api("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: groupObj.name || "New Group",
          description: groupObj.description || "",
          is_academy: true,
          memberIds: Array.isArray(groupObj.members) ? groupObj.members : []
        })
      });
      await syncBackendGroups();
      const fresh = backendGroups.find(g => g.id === created.id) || created;
      openBackendGroup(fresh);
    } catch (_) {}
  };

  const origOpenDirectChat = window.openDirectChat;
  window.openDirectChat = async function (peer) {
    activeDbGroup = null;
    activeSection = null;
    appEl.classList.remove("has-section-pane", "mobile-pane-open");
    drawerToggleBtn.style.display = "none";
    if (typeof window.closeCourseModuleRoom === "function") window.closeCourseModuleRoom();
    if (typeof origOpenDirectChat === "function") return origOpenDirectChat(peer);
  };

  function openBackendGroup(grp) {
    activeDbGroup = grp;
    activePeer = null;
    activeGroup = { id: grp.id, name: grp.name, slowMode: grp.slow_mode || 0, _backendGroup: grp };
    appEl.classList.add("in-chat", "has-section-pane");
    if (window.innerWidth <= 860) appEl.classList.add("mobile-pane-open");
    drawerToggleBtn.style.display = "inline-flex";

    $("empty-state").style.display = "none";
    $("active-chat").style.display = "flex";
    const av = grp.avatar_url || `https://placehold.co{encodeURIComponent((grp.name || "GR").slice(0, 2).toUpperCase())}`;
    $("peer-avatar").src = av;
    $("gsp-grp-avatar-img").src = av;

    renderSectionsPane();
    const firstSec = (grp.sections || [])[0];
    if (firstSec) selectGroupSection(firstSec);
  }

  function renderSectionsPane() {
    if (!activeDbGroup) return;
    $("gsp-group-name").textContent = activeDbGroup.name;
    $("gsp-mode-badge").textContent = activeDbGroup.is_academy ? "Academy" : "Group";
    $("gsp-role-label").textContent = activeDbGroup.myRole || "owner";
    const av = activeDbGroup.avatar_url || `https://placehold.co{encodeURIComponent((activeDbGroup.name || "GR").slice(0, 2).toUpperCase())}`;
    $("gsp-grp-avatar-img").src = av;

    const staff = isGroupStaff(activeDbGroup);
    $("gsp-admin-footer").style.display = staff ? "block" : "none";

    const listEl = $("gsp-sections-list");
    listEl.innerHTML = "";
    const secs = [...(activeDbGroup.sections || [])].sort((a, b) => (a.position || 0) - (b.position || 0));

    secs.forEach((sec, idx) => {
      const row = document.createElement("div");
      row.className = "gsp-sec-row" + (activeSection?.id === sec.id ? " active" : "");
      const lockBadge = sec.is_locked ? " 🔒" : "";
      const tierBadge = sec.access_level === "instructors" ? " 🛡️" : sec.access_level === "premium" ? " 💎" : "";

      row.innerHTML = `
        <div style="display:flex;align-items:center;gap:9px;min-width:0;flex:1;">
          ${renderSectionAvatarHtml(sec)}
          <div style="min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${sec.title}${lockBadge}${tierBadge}</div>
        </div>
      `;

      if (staff) {
        const tools = document.createElement("div");
        tools.className = "gsp-sec-tools";
        tools.onclick = e => e.stopPropagation();

        const lockBtn = document.createElement("button");
        lockBtn.type = "button";
        lockBtn.className = "gsp-mini-btn";
        lockBtn.title = sec.is_locked ? "Unlock" : "Lock";
        lockBtn.textContent = sec.is_locked ? "🔓" : "🔒";
        lockBtn.onclick = () => patchSection(sec.id, { is_locked: !sec.is_locked });

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "gsp-mini-btn";
        editBtn.title = "Customize Icon, Photo & Settings";
        editBtn.textContent = "⚙️";
        editBtn.onclick = () => openSectionStudioModal(sec);

        tools.append(lockBtn, editBtn);
        if (idx > 0) {
          const upBtn = document.createElement("button");
          upBtn.type = "button";
          upBtn.className = "gsp-mini-btn";
          upBtn.textContent = "↑";
          upBtn.onclick = () => patchSection(sec.id, { position: Math.max(0, (sec.position || idx) - 1) });
          tools.append(upBtn);
        }
        row.appendChild(tools);
      }

      row.onclick = () => {
        appEl.classList.remove("mobile-pane-open");
        selectGroupSection(sec);
      };
      listEl.appendChild(row);
    });
  }

  async function patchSection(sectionId, updates) {
    if (!activeDbGroup) return;
    try {
      await window.api(`/api/groups/${activeDbGroup.id}/sections/${sectionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates)
      });
      await syncBackendGroups();
    } catch (err) {
      alert("Update failed: " + err.message);
    }
  }
  // Telegram-Style Section Creator & Vibe Icon Studio Modal
  const secModal = document.createElement("div");
  secModal.id = "sec-studio-modal";
  secModal.innerHTML = `
    <div class="ssm-card">
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <h3 style="margin:0;" id="ssm-modal-title">Add Section</h3>
        <button type="button" id="ssm-close-btn" class="pill-btn">✕</button>
      </div>

      <div>
        <label style="font-size:12px;font-weight:700;">Section Title *</label>
        <input id="ssm-title-input" class="field-input" placeholder="e.g. Module 1: Sales Funnel Mastery">
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div>
          <label style="font-size:12px;font-weight:700;">Section Room Type</label>
          <select id="ssm-type-select" class="field-select">
            <option value="module">📘 Course Module (Studio)</option>
            <option value="general">💬 Discussion Room</option>
            <option value="announcements">📢 Announcements</option>
            <option value="assignments">📝 Assignments</option>
            <option value="live_class">🎥 Live Class</option>
            <option value="mentorship">🧭 Mentorship</option>
            <option value="resources">📚 Resource Library</option>
            <option value="premium">💎 Premium VIP</option>
            <option value="instructor_only">🛡️ Instructors Only</option>
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;">Access Permission</label>
          <select id="ssm-access-select" class="field-select">
            <option value="all">All Members</option>
            <option value="premium">Premium Only</option>
            <option value="instructors">Instructors &amp; Admins</option>
          </select>
        </div>
      </div>

      <div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <label style="font-size:12px;font-weight:700;">Section Vibe Icon or Custom Photo (Optional)</label>
          <div>
            <button type="button" id="ssm-upload-pic-btn" class="secondary-btn" style="padding:5px 10px;font-size:11.5px;">📷 Upload Photo</button>
            <input type="file" id="ssm-pic-file" accept="image/*" hidden>
          </div>
        </div>
        <div id="ssm-custom-pic-banner" style="display:none;align-items:center;justify-content:space-between;padding:8px 12px;border-radius:12px;background:var(--accent-soft);margin-bottom:8px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <img id="ssm-custom-pic-img" src="" style="width:32px;height:32px;border-radius:8px;object-fit:cover;">
            <span style="font-size:12px;font-weight:700;">Custom Photo Selected</span>
          </div>
          <button type="button" id="ssm-clear-pic-btn" class="gsp-mini-btn">Use Icon Instead</button>
        </div>
        <div class="ssm-pack-tabs" id="ssm-pack-tabs"></div>
        <div class="ssm-icon-grid" id="ssm-icon-grid" style="margin-top:8px;"></div>
      </div>

      <div style="display:flex;justify-content:space-between;gap:8px;margin-top:4px;">
        <button type="button" id="ssm-delete-btn" class="secondary-btn" style="display:none;color:#ef4444;">🗑️ Delete Section</button>
        <button type="button" id="ssm-save-btn" class="primary-btn" style="margin-left:auto;">Save Section ➤</button>
      </div>
    </div>
  `;
  document.body.appendChild(secModal);

  let editingSectionObj = null;
  let chosenIconVal = "book";
  let activePackName = Object.keys(ICON_PACKS)[0];

  function renderIconPackTabsAndGrid() {
    const tabsEl = $("ssm-pack-tabs");
    const gridEl = $("ssm-icon-grid");
    tabsEl.innerHTML = Object.keys(ICON_PACKS).map(pack =>
      `<button type="button" class="ssm-pack-tab ${pack === activePackName ? "active" : ""}" data-pack="${pack}">${pack}</button>`
    ).join("");
    tabsEl.querySelectorAll("[data-pack]").forEach(btn => {
      btn.onclick = () => { activePackName = btn.dataset.pack; renderIconPackTabsAndGrid(); };
    });

    gridEl.innerHTML = (ICON_PACKS[activePackName] || []).map(ic => `
      <button type="button" class="ssm-icon-btn ${chosenIconVal === ic.id ? "selected" : ""}" data-ic-id="${ic.id}" title="${ic.label}">
        <svg viewBox="0 0 24 24">${ic.svg}</svg>
      </button>
    `).join("");
    gridEl.querySelectorAll("[data-ic-id]").forEach(btn => {
      btn.onclick = () => {
        chosenIconVal = btn.dataset.icId;
        $("ssm-custom-pic-banner").style.display = "none";
        renderIconPackTabsAndGrid();
      };
    });
  }

  function openSectionStudioModal(secToEdit = null) {
    editingSectionObj = secToEdit;
    $("ssm-modal-title").textContent = secToEdit ? "Customize Section" : "Add Section";
    $("ssm-title-input").value = secToEdit ? secToEdit.title : "";
    $("ssm-type-select").value = secToEdit ? secToEdit.section_type : (activeDbGroup?.is_academy ? "module" : "general");
    $("ssm-access-select").value = secToEdit ? (secToEdit.access_level || "all") : "all";
    $("ssm-delete-btn").style.display = (secToEdit && secToEdit.position > 0) ? "inline-flex" : "none";

    chosenIconVal = secToEdit?.icon || (activeDbGroup?.is_academy ? "book" : "chat");
    if (chosenIconVal.startsWith("http")) {
      $("ssm-custom-pic-img").src = chosenIconVal;
      $("ssm-custom-pic-banner").style.display = "flex";
    } else {
      $("ssm-custom-pic-banner").style.display = "none";
    }
    renderIconPackTabsAndGrid();
    secModal.classList.add("open");
  }

  $("gsp-new-section-btn").onclick = () => openSectionStudioModal(null);
  $("ssm-close-btn").onclick = () => secModal.classList.remove("open");
  $("ssm-upload-pic-btn").onclick = () => $("ssm-pic-file").click();
  $("ssm-clear-pic-btn").onclick = () => {
    chosenIconVal = "book";
    $("ssm-custom-pic-banner").style.display = "none";
    renderIconPackTabsAndGrid();
  };

  $("ssm-pic-file").onchange = async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    $("ssm-upload-pic-btn").textContent = "Uploading...";
    try {
      const fd = new FormData();
      fd.append("media", file);
      const up = await window.api("/api/upload", { method: "POST", body: fd });
      const url = up.url || up.mediaUrl || "";
      if (url) {
        chosenIconVal = url;
        $("ssm-custom-pic-img").src = url;
        $("ssm-custom-pic-banner").style.display = "flex";
        renderIconPackTabsAndGrid();
      }
    } finally {
      $("ssm-upload-pic-btn").textContent = "📷 Upload Photo";
    }
  };

  $("ssm-delete-btn").onclick = async () => {
    if (!editingSectionObj || !activeDbGroup) return;
    if (!confirm(`Delete "${editingSectionObj.title}"?`)) return;
    await window.api(`/api/groups/${activeDbGroup.id}/sections/${editingSectionObj.id}`, { method: "DELETE" });
    secModal.classList.remove("open");
    await syncBackendGroups();
  };

  $("ssm-save-btn").onclick = async () => {
    if (!activeDbGroup) return;
    const title = $("ssm-title-input").value.trim();
    if (!title) return alert("Please enter a section title.");
    const payload = {
      title,
      section_type: $("ssm-type-select").value,
      access_level: $("ssm-access-select").value,
      icon: chosenIconVal
    };
    const btn = $("ssm-save-btn");
    btn.disabled = true; btn.textContent = "Saving...";
    try {
      if (editingSectionObj) {
        await patchSection(editingSectionObj.id, payload);
      } else {
        await window.api(`/api/groups/${activeDbGroup.id}/sections`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, position: (activeDbGroup.sections || []).length })
        });
        await syncBackendGroups();
      }
      secModal.classList.remove("open");
    } catch (err) {
      alert("Error: " + err.message);
    } finally {
      btn.disabled = false; btn.textContent = "Save Section ➤";
    }
  };

  async function selectGroupSection(sec) {
    if (!activeDbGroup) return;
    activeSection = sec;
    activeConvoId = sec.id;
    renderSectionsPane();

    if (sec.section_type === "module" && typeof window.openCourseModuleRoom === "function") {
      $("peer-name").textContent = `${activeDbGroup.name} · ${sec.title}`;
      $("peer-status").textContent = "Course Module · Classroom";
      return window.openCourseModuleRoom(activeDbGroup, sec);
    } else if (typeof window.closeCourseModuleRoom === "function") {
      window.closeCourseModuleRoom();
    }

    $("peer-name").textContent = `${activeDbGroup.name} · ${sec.title}`;
    $("peer-status").textContent = `${sec.section_type.replace("_", " ")} ${sec.is_locked ? "• Locked" : "• Open"}`;

    const msgBox = $("messages");
    msgBox.innerHTML = `<div style="margin:auto;color:var(--muted);">Loading ${sec.title}...</div>`;

    try {
      const data = await window.api(`/api/groups/${activeDbGroup.id}/sections/${sec.id}/messages`);
      msgBox.innerHTML = "";
      (data.messages || []).forEach(m => renderSectionMessage(m));

      const staff = isGroupStaff(activeDbGroup);
      const readOnly = (sec.is_locked || sec.section_type === "announcements") && !staff;
      $("input").disabled = readOnly;
      $("input").placeholder = readOnly ? "🔒 Only Admins & Instructors can post here" : `Message #${sec.title}`;

      if (typeof socket !== "undefined" && socket) {
        if (activeSectionSocketEvent) socket.off(activeSectionSocketEvent);
        activeSectionSocketEvent = `section:msg:${sec.id}`;
        socket.on(activeSectionSocketEvent, incoming => {
          if (activeSection?.id === sec.id) renderSectionMessage(incoming);
        });
      }
    } catch (err) { msgBox.innerHTML = `<div style="margin:auto;padding:24px;text-align:center;color:#ef4444;font-weight:700;">🔒 ${err.message}</div>`;
    }
  }

  function renderSectionMessage(m) {
    const msgBox = $("messages");
    if (!msgBox || $(`sec-msg-${m.id}`)) return;
    const isMe = m.sender_id === getStoredUserId();
    const row = document.createElement("div");
    row.id = `sec-msg-${m.id}`;
    row.className = `msg-row ${isMe ? "mine" : "theirs"}`;
    row.innerHTML = `${!isMe ? `<div class="group-sender-label">${m.sender_name || "Member"}</div>` : ""}<div class="bubble"><span>${m.content || ""}</span><span class="bubble-footer">${new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span></div>`;
    msgBox.appendChild(row);
    msgBox.scrollTop = msgBox.scrollHeight;
  }

  const origSendText = window.sendTextMessage;
  window.sendTextMessage = async function (customText = null, forcedMsgType = "text") {
    if (activeDbGroup && activeSection) {
      const input = $("input");
      const content = (customText ?? input.value).trim();
      if (!content) return;
      if (customText === null) input.value = "";
      await window.api(`/api/groups/${activeDbGroup.id}/sections/${activeSection.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, msg_type: forcedMsgType, sender_name: window.myProfile?.display_name || "Member" })
      });
      return;
    }
    if (typeof origSendText === "function") return origSendText(customText, forcedMsgType);
  };

  const pollLogin = setInterval(() => {
    const uid = getStoredUserId();
    if (uid) {
      clearInterval(pollLogin);
      syncBackendGroups();
      if (typeof socket !== "undefined" && socket) {
        socket.on(`group:refresh:${uid}`, syncBackendGroups);
      }
    }
  }, 800);
});
