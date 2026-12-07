window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  // Inject 3-Pane Persistent Workspace, Academy Badges & Admin Section Panel CSS
  const st = document.createElement("style");
  st.textContent = `
    #app.workspace-mode { max-width: 100vw !important; border-inline: 0 !important; }
    #app.workspace-mode #sidebar { width: 310px !important; display: flex !important; }
    #group-sections-pane {
      display: none; width: 270px; flex-shrink: 0;
      background: var(--bar); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px);
      border-right: 1px solid var(--border); flex-direction: column; height: 100%; z-index: 6;
    }
    #app.has-section-pane #group-sections-pane { display: flex; }
    .gsp-header {
      padding: 14px 14px 10px; border-bottom: 1px solid var(--border);
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
    }
    .gsp-title { font-weight: 800; font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .gsp-badge {
      font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 999px;
      background: var(--accent); color: #fff; text-transform: uppercase; letter-spacing: 0.4px;
    }
    .gsp-list { flex: 1; overflow-y: auto; padding: 10px 8px; display: flex; flex-direction: column; gap: 4px; }
    .gsp-sec-row {
      display: flex; align-items: center; justify-content: space-between; gap: 6px;
      padding: 9px 10px; border-radius: 13px; cursor: pointer; font-size: 13.5px; font-weight: 600;
      color: var(--text); transition: background 0.16s, transform 0.14s;
    }
    .gsp-sec-row:hover { background: var(--accent-soft); }
    .gsp-sec-row.active {
      background: var(--out-solid); border: 1px solid var(--out-border);
      color: var(--out-text); font-weight: 750;
    }
    .gsp-sec-tools { display: flex; gap: 3px; opacity: 0.78; }
    .gsp-mini-btn {
      border: 0; background: rgba(128,128,128,0.14); color: inherit;
      border-radius: 7px; padding: 2px 6px; font-size: 11px; font-weight: 700;
    }
    .gsp-footer { padding: 10px; border-top: 1px solid var(--border); display: flex; flex-direction: column; gap: 6px; }
    .role-pill-tag {
      font-size: 10px; font-weight: 800; padding: 1px 6px; border-radius: 6px;
      background: var(--accent-soft); color: var(--accent); margin-left: 6px; text-transform: uppercase;
    }
    body.dark-mode #group-sections-pane { background: rgba(16, 24, 31, 0.95) !important; }
    @media (max-width: 860px) {
      #group-sections-pane {
        position: fixed; top: 0; bottom: 0; left: 0; width: 280px; z-index: 65;
        box-shadow: 16px 0 40px rgba(0,0,0,0.45);
        transform: translateX(-105%); transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
      }
      #app.has-section-pane.mobile-pane-open #group-sections-pane { transform: translateX(0); }
    }
  `;
  document.head.appendChild(st);
  let backendGroups = [];
  let activeDbGroup = null;
  let activeSection = null;
  let activeSectionSocketEvent = null;
  let workspaceMode = localStorage.getItem("sm_workspace_mode") === "1";

  const appEl = $("app");
  const sidebarEl = $("sidebar");
  const chatStageEl = $("chat-stage");
  if (!appEl || !sidebarEl || !chatStageEl) return;

  // 1. Add Persistent Workspace Mode Toggle Button in Sidebar Header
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
      if (typeof showPopupNotification === "function") {
        showPopupNotification(
          workspaceMode ? "Workspace Mode Active" : "Standard Mode Active",
          workspaceMode ? "Persistent 3-pane sidebar unlocked." : "Switched back to standard chat view."
        );
      }
    };
    if (workspaceMode) {
      appEl.classList.add("workspace-mode");
      wsBtn.style.background = "var(--accent)";
      wsBtn.style.color = "#fff";
    }
    navActions.prepend(wsBtn);
  }

  // 2. Inject Middle Group Navigation Pane (Sections, Modules, Admin Controls)
  const sectionsPane = document.createElement("aside");
  sectionsPane.id = "group-sections-pane";
  sectionsPane.innerHTML = `
    <div class="gsp-header">
      <div style="min-width:0;flex:1;">
        <div class="gsp-title" id="gsp-group-name">Group</div>
        <div style="display:flex;align-items:center;gap:5px;margin-top:3px;">
          <span class="gsp-badge" id="gsp-mode-badge">Community</span>
          <span style="font-size:11px;color:var(--muted);" id="gsp-role-label">Member</span>
        </div>
      </div>
      <button type="button" id="gsp-close-mobile" class="pill-btn" title="Close Sections">✕</button>
    </div>
    <div class="gsp-list" id="gsp-sections-list"></div>
    <div class="gsp-footer" id="gsp-admin-footer" style="display:none;">
      <button type="button" id="gsp-new-section-btn" class="primary-btn" style="width:100%;padding:8px;font-size:12.5px;">+ Add Section / Module</button>
    </div>
  `;
  appEl.insertBefore(sectionsPane, chatStageEl);

  $("gsp-close-mobile").onclick = () => {
    appEl.classList.remove("mobile-pane-open");
    if (window.innerWidth > 860 && !workspaceMode) {
      appEl.classList.remove("has-section-pane");
    }
  };

  // Add mobile drawer trigger button inside Chat Header when in a Group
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

  // 3. Upgrade Existing New Group Modal with Academy Mode Toggle + Real Backend Save
  const groupModalBody = document.querySelector("#group-create-modal .modal-body");
  if (groupModalBody && !$("group-academy-toggle")) {
    const academyTile = document.createElement("div");
    academyTile.className = "setting-tile";
    academyTile.style.borderColor = "var(--out-border)";
    academyTile.innerHTML = `
      <div>
        <div style="font-weight:750;">🎓 Enable Academy Mode</div>
        <div style="font-size:12px;color:var(--muted);">Creates General Room, Course Modules, Resource Library &amp; Instructor Lounge</div>
      </div>
      <input type="checkbox" id="group-academy-toggle">
    `;
    const modeTile = document.createElement("div");
    modeTile.className = "setting-tile";
    modeTile.id = "group-learning-mode-tile";
    modeTile.style.display = "none";
    modeTile.innerHTML = `
      <div>
        <div style="font-weight:700;">Learning Progression</div>
        <div style="font-size:12px;color:var(--muted);">How students unlock course modules</div>
      </div>
      <select id="group-learning-mode-select" class="field-select" style="width:auto;">
        <option value="sequential">Sequential</option>
        <option value="self_paced">Self-Paced</option>
        <option value="cohort">Cohort-Based</option>
      </select>
    `;
    const submitBtn = $("create-group-submit");
    groupModalBody.insertBefore(academyTile, submitBtn);
    groupModalBody.insertBefore(modeTile, submitBtn);

    $("group-academy-toggle").onchange = e => {
      modeTile.style.display = e.target.checked ? "flex" : "none";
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
            is_academy: $("group-academy-toggle").checked,
            learning_mode: $("group-learning-mode-select").value,
            slow_mode: Number($("group-slowmode-select").value || 0),
            memberIds
          })
        });
        $("group-create-modal").style.display = "none";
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
  }
  const SECTION_ICONS = {
    general: "💬",
    announcements: "📢",
    module: "📘",
    assignments: "📝",
    live_class: "🎥",
    mentorship: "🧭",
    resources: "📚",
    instructor_only: "🛡️",
    premium: "💎"
  };

  function isGroupStaff(grp) {
    return ["owner", "admin", "instructor"].includes(grp?.myRole);
  }

   function getStoredUserId() {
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

    // Intercept openGroupChat for ALL groups (opens Sections Pane immediately)
  const origOpenGroupChat = window.openGroupChat;
  window.openGroupChat = async function (groupObj) {
    if (!groupObj) return;

    // 1. If already synced with Supabase backend, open immediately
    if (groupObj._backendGroup) {
      openBackendGroup(groupObj._backendGroup);
      return;
    }

    // 2. Otherwise open a temporary instant pane right away while migrating to Supabase
    const tempGrp = {
      id: groupObj.id,
      name: groupObj.name || "Group",
      description: groupObj.description || "",
      is_academy: true,
      myRole: "owner",
      myTier: "premium",
      sections: [
        { id: "temp-gen-" + groupObj.id, title: "General Room", section_type: "general", position: 0, access_level: "all" }
      ]
    };
    openBackendGroup(tempGrp);

    // 3. Save to Supabase in the background and swap in real persistent sections
    try {
      const created = await window.api("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: groupObj.name || "New Academy Group",
          description: groupObj.description || "",
          is_academy: true,
          learning_mode: "sequential",
          slow_mode: Number(groupObj.slowMode || 0),
          memberIds: Array.isArray(groupObj.members) ? groupObj.members : []
        })
      });
      const idx = userGroups.findIndex(x => x.id === groupObj.id && !x._backendGroup);
      if (idx >= 0) {
        userGroups.splice(idx, 1);
        localStorage.setItem("sm_groups", JSON.stringify(userGroups.filter(x => !x._backendGroup)));
      }
      await syncBackendGroups();
      const fresh = backendGroups.find(g => g.id === created.id) || created;
      openBackendGroup(fresh);
    } catch (err) {
      alert("Backend group sync error: " + err.message);
    }
  };

  // Hide section pane when opening a 1-on-1 direct chat
  const origOpenDirectChat = window.openDirectChat;
  window.openDirectChat = async function (peer) {
    activeDbGroup = null;
    activeSection = null;
    appEl.classList.remove("has-section-pane", "mobile-pane-open");
    drawerToggleBtn.style.display = "none";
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
    $("peer-avatar").src = grp.avatar_url || `https://placehold.co{encodeURIComponent((grp.name || "GR").slice(0, 2).toUpperCase())}`;

    renderSectionsPane();
    const firstSec = (grp.sections || [])[0];
    if (firstSec) selectGroupSection(firstSec);
  }


  function renderSectionsPane() {
    if (!activeDbGroup) return;
    $("gsp-group-name").textContent = activeDbGroup.name;
    $("gsp-mode-badge").textContent = activeDbGroup.is_academy ? "Academy" : "Group";
    $("gsp-role-label").textContent = activeDbGroup.myRole || "student";

    const staff = isGroupStaff(activeDbGroup);
    $("gsp-admin-footer").style.display = staff ? "flex" : "none";

    const listEl = $("gsp-sections-list");
    listEl.innerHTML = "";
    const secs = [...(activeDbGroup.sections || [])].sort((a, b) => (a.position || 0) - (b.position || 0));

    secs.forEach((sec, idx) => {
      const row = document.createElement("div");
      row.className = "gsp-sec-row" + (activeSection?.id === sec.id ? " active" : "");
      const ico = SECTION_ICONS[sec.section_type] || "💬";
      const lockBadge = sec.is_locked ? " 🔒" : "";
      const tierBadge = sec.access_level === "instructors" ? " 🛡️" : sec.access_level === "premium" ? " 💎" : "";

      row.innerHTML = `
        <div style="min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
          <span>${ico}</span> <span>${sec.title}</span><span>${lockBadge}${tierBadge}</span>
        </div>
      `;

      if (staff) {
        const tools = document.createElement("div");
        tools.className = "gsp-sec-tools";
        tools.onclick = e => e.stopPropagation();

        const lockBtn = document.createElement("button");
        lockBtn.type = "button";
        lockBtn.className = "gsp-mini-btn";
        lockBtn.title = sec.is_locked ? "Unlock Section" : "Lock Section";
        lockBtn.textContent = sec.is_locked ? "🔓" : "🔒";
        lockBtn.onclick = () => patchSection(sec.id, { is_locked: !sec.is_locked });

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "gsp-mini-btn";
        editBtn.title = "Rename or Set Permissions";
        editBtn.textContent = "⚙️";
        editBtn.onclick = () => openSectionSettingsPrompt(sec);

        tools.append(lockBtn, editBtn);

        if (idx > 0) {
          const upBtn = document.createElement("button");
          upBtn.type = "button";
          upBtn.className = "gsp-mini-btn";
          upBtn.textContent = "↑";
          upBtn.onclick = () => patchSection(sec.id, { position: Math.max(0, (sec.position || idx) - 1) });
          tools.append(upBtn);
        }
        row.append(tools);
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

  async function openSectionSettingsPrompt(sec) {
    const newTitle = prompt("Rename section:", sec.title);
    if (newTitle === null) return;
    const access = prompt("Access level (all / premium / instructors):", sec.access_level || "all");
    if (access === null) return;
    await patchSection(sec.id, {
      title: newTitle.trim() || sec.title,
      access_level: ["all", "premium", "instructors"].includes(access.trim()) ? access.trim() : sec.access_level
    });
  }

  $("gsp-new-section-btn").onclick = async () => {
    if (!activeDbGroup) return;
    const title = prompt("New Section / Module Title (e.g. Module 2: Funnel Design):");
    if (!title || !title.trim()) return;
    const type = prompt(
      "Section type (general, announcements, module, assignments, live_class, mentorship, resources, instructor_only, premium):",
      activeDbGroup.is_academy ? "module" : "general"
    ) || "general";
    try {
      await window.api(`/api/groups/${activeDbGroup.id}/sections`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          section_type: type.trim(),
          access_level: type.trim() === "instructor_only" ? "instructors" : type.trim() === "premium" ? "premium" : "all",
          position: (activeDbGroup.sections || []).length
        })
      });
      await syncBackendGroups();
    } catch (err) {
      alert("Could not add section: " + err.message);
    }
  };
  async function selectGroupSection(sec) {
  if (!activeDbGroup) return;
  activeSection = sec;
  activeConvoId = sec.id;
  renderSectionsPane();

  if (sec.section_type === "module" && typeof window.openCourseModuleRoom === "function") {
    $("peer-name").textContent = `${activeDbGroup.name} · 📘 ${sec.title}`;
    $("peer-status").textContent = "Course Module · Classroom";
    return window.openCourseModuleRoom(activeDbGroup, sec);
  } else if (typeof window.closeCourseModuleRoom === "function") {
    window.closeCourseModuleRoom();
  }

    const ico = SECTION_ICONS[sec.section_type] || "💬";
    $("peer-name").textContent = `${activeDbGroup.name} · ${ico} ${sec.title}`;
    $("peer-status").textContent = `${sec.section_type.replace("_", " ")} ${sec.is_locked ? "• Locked" : "• Active"}`;

    const msgBox = $("messages");
    msgBox.innerHTML = `<div style="margin:auto;color:var(--muted);">Loading ${sec.title}...</div>`;

    try {
      const data = await window.api(`/api/groups/${activeDbGroup.id}/sections/${sec.id}/messages`);
      msgBox.innerHTML = "";
      (data.messages || []).forEach(m => renderSectionMessage(m));

      // Lock composer if section is locked/announcements and user is not staff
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
    } catch (err) {
      msgBox.innerHTML = `<div style="margin:auto;padding:24px;text-align:center;color:#ef4444;font-weight:700;">🔒 ${err.message}</div>`;
    }
  }

  function renderSectionMessage(m) {
    const msgBox = $("messages");
    if (!msgBox || $(`sec-msg-${m.id}`)) return;
    const isMe = m.sender_id === window.me?.id;
    const row = document.createElement("div");
    row.id = `sec-msg-${m.id}`;
    row.className = `msg-row ${isMe ? "mine" : "theirs"}`;

    const roleTag = m.sender_role && m.sender_role !== "student"
      ? `<span class="role-pill-tag">${m.sender_role}</span>`
      : "";

    row.innerHTML = `
      ${!isMe ? `<div class="group-sender-label">${m.sender_name || "Member"}${roleTag}</div>` : ""}
      <div class="bubble">
        ${m.msg_type === "image" && m.media_url ? `<img class="chat-media" src="${m.media_url}" style="margin-bottom:6px;">` : ""}
        ${m.msg_type === "video" && m.media_url ? `<video class="chat-media" src="${m.media_url}" controls style="margin-bottom:6px;"></video>` : ""}
        ${m.msg_type === "voice" && m.media_url ? `<audio src="${m.media_url}" controls style="max-width:230px;"></audio>` : ""}
        <span>${m.content || ""}</span>
        <span class="bubble-footer">${new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
      </div>
    `;
    msgBox.appendChild(row);
    msgBox.scrollTop = msgBox.scrollHeight;
  }

  // Route messages to backend Section API when inside a backend Group Section
  const origSendText = window.sendTextMessage;
  window.sendTextMessage = async function (customText = null, forcedMsgType = "text") {
    if (activeDbGroup && activeSection) {
      const input = $("input");
      const content = (customText ?? input.value).trim();
      if (!content) return;
      if (customText === null) input.value = "";
      try {
        await window.api(`/api/groups/${activeDbGroup.id}/sections/${activeSection.id}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content,
            msg_type: forcedMsgType,
            sender_name: window.myProfile?.display_name || "Member"
          })
        });
      } catch (err) {
        alert(err.message);
      }
      return;
    }
    if (typeof origSendText === "function") return origSendText(customText, forcedMsgType);
  };

   // Sync backend groups shortly after login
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
