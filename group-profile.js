window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const st = document.createElement("style");
  st.textContent = `
    #grp-profile-modal, #member-card-modal {
      display: none; position: fixed; inset: 0; z-index: 3500;
      background: rgba(15, 23, 42, 0.58); backdrop-filter: blur(14px);
      align-items: center; justify-content: center; padding: 18px;
    }
    #grp-profile-modal.open, #member-card-modal.open { display: flex; }
    .gpm-card {
      width: min(540px, 100%); max-height: 88dvh; overflow-y: auto;
      border-radius: 26px; background: var(--panel); border: 1px solid var(--border);
      box-shadow: 0 24px 64px rgba(0,0,0,0.35); padding: 24px;
      display: flex; flex-direction: column; gap: 16px;
    }
    .gpm-tabs { display: flex; gap: 8px; border-bottom: 1px solid var(--border); padding-bottom: 10px; }
    .gpm-tab {
      padding: 7px 14px; border-radius: 999px; border: 1px solid var(--border);
      background: transparent; color: var(--text); font-size: 12.5px; font-weight: 700;
    }
    .gpm-tab.active { background: var(--accent); color: #fff; border-color: var(--accent); }
    .gpm-member-row {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 10px 12px; border-radius: 14px; border: 1px solid var(--border);
      background: rgba(128,128,128,0.04); cursor: pointer;
    }
    .gpm-member-row:hover { background: var(--accent-soft); }
    .gpm-media-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .gpm-media-grid img, .gpm-media-grid video {
      width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 12px;
    }
    body.dark-mode .gpm-card { background: #141e26 !important; }
  `;
  document.head.appendChild(st);

  // Inject Strict DM Privacy Controls inside User's Personal Settings Modal
  const settingsBody = document.querySelector("#settings-modal .modal-body");
  if (settingsBody && !$("priv-group-dm-toggle")) {
    const privSection = document.createElement("div");
    privSection.style.cssText = "display:flex;flex-direction:column;gap:8px;margin-top:8px;";
    privSection.innerHTML = `
      <div style="font-size:12px;font-weight:800;color:var(--accent);text-transform:uppercase;">Strict Direct Message Privacy</div>
      <div class="setting-tile">
        <div>
          <div style="font-weight:700;">Allow DMs from Group Members</div>
          <div style="font-size:12px;color:var(--muted);">Off by default · Others cannot message you from a group unless enabled</div>
        </div>
        <input type="checkbox" id="priv-group-dm-toggle">
      </div>
      <div class="setting-tile">
        <div>
          <div style="font-weight:700;">Allow DMs from Discover Universe</div>
          <div style="font-size:12px;color:var(--muted);">Control whether Universe explorers can message you</div>
        </div>
        <input type="checkbox" id="priv-universe-dm-toggle">
      </div>
      <div class="setting-tile">
        <div>
          <div style="font-weight:700;">Allow DMs from Fields</div>
          <div style="font-size:12px;color:var(--muted);">Control direct messages initiated inside Field rooms</div>
        </div>
        <input type="checkbox" id="priv-field-dm-toggle">
      </div>
    `;
    settingsBody.appendChild(privSection);

    async function loadMyDmPrivacy() {
      try {
        const p = await window.api("/api/privacy/dm");
        $("priv-group-dm-toggle").checked = Boolean(p.allow_group_dm);
        $("priv-universe-dm-toggle").checked = Boolean(p.allow_universe_dm);
        $("priv-field-dm-toggle").checked = Boolean(p.allow_field_dm);
      } catch (_) {}
    }

    async function saveMyDmPrivacy() {
      try {
        await window.api("/api/privacy/dm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            allow_group_dm: $("priv-group-dm-toggle").checked,
            allow_universe_dm: $("priv-universe-dm-toggle").checked,
            allow_field_dm: $("priv-field-dm-toggle").checked
          })
        });
      } catch (err) {
        alert("Could not update privacy: " + err.message);
      }
    }

    ["priv-group-dm-toggle", "priv-universe-dm-toggle", "priv-field-dm-toggle"].forEach(id => {
      $(id).onchange = saveMyDmPrivacy;
    });
    if ($("settings-open-btn")) {
      $("settings-open-btn").addEventListener("click", loadMyDmPrivacy);
    }
  }

  // Group Profile Modal & Member Profile Modal
  const grpModal = document.createElement("div");
  grpModal.id = "grp-profile-modal";
  grpModal.innerHTML = `<div class="gpm-card" id="gpm-card-inner"></div>`;
  document.body.appendChild(grpModal);
  grpModal.onclick = e => { if (e.target === grpModal) grpModal.classList.remove("open"); };

  const memModal = document.createElement("div");
  memModal.id = "member-card-modal";
  memModal.innerHTML = `<div class="gpm-card" style="width:min(380px,100%);" id="mem-card-inner"></div>`;
  document.body.appendChild(memModal);
  memModal.onclick = e => { if (e.target === memModal) memModal.classList.remove("open"); };

  // Open Group Profile when clicking the active Group Header Title
  const peerMeta = document.querySelector("#chat-header .peer-meta");
  if (peerMeta) {
    peerMeta.style.cursor = "pointer";
    peerMeta.addEventListener("click", () => {
      if (window.activeGroup?._backendGroup?.id) {
        openGroupProfileModal(window.activeGroup._backendGroup.id);
      }
    });
  }
  const MUTED_GROUPS_KEY = "sm_muted_groups";
  function getMutedGroups() {
    try { return new Set(JSON.parse(localStorage.getItem(MUTED_GROUPS_KEY) || "[]")); } catch (_) { return new Set(); }
  }
  function toggleMuteGroup(groupId) {
    const s = getMutedGroups();
    if (s.has(groupId)) s.delete(groupId);
    else s.add(groupId);
    localStorage.setItem(MUTED_GROUPS_KEY, JSON.stringify([...s]));
    return s.has(groupId);
  }

  window.openGroupProfileModal = async function (groupId) {
    const card = $("gpm-card-inner");
    card.innerHTML = `<div style="text-align:center;padding:36px;color:var(--muted);">Loading group profile...</div>`;
    grpModal.classList.add("open");

    try {
      const data = await window.api(`/api/groups/${groupId}/profile`);
      const { group, myRole, members, media, links } = data;
      const isOwner = myRole === "owner";
      const isAdmin = isOwner || myRole === "admin";
      const isMuted = getMutedGroups().has(group.id);
      const av = group.avatar_url || `https://placehold.co{encodeURIComponent(group.name.slice(0, 2).toUpperCase())}`;

      card.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <strong style="font-size:13px;color:var(--accent);text-transform:uppercase;">${group.is_academy ? "🎓 Academy Info" : "👥 Group Info"}</strong>
          <button type="button" id="gpm-close" class="pill-btn">✕</button>
        </div>

        <div style="display:flex;align-items:center;gap:14px;">
          <img src="${av}" style="width:68px;height:68px;border-radius:20px;object-fit:cover;border:1px solid var(--out-border);">
          <div style="min-width:0;flex:1;">
            <h3 style="margin:0 0 4px;font-size:19px;">${group.name}</h3>
            <div style="font-size:12.5px;color:var(--muted);">${members.length} member(s) · Your role: <b>${myRole}</b> ${group.is_paused ? "· ⏸ PAUSED" : ""}</div>
          </div>
          ${isAdmin ? `<button type="button" id="gpm-edit-desc-btn" class="secondary-btn" style="padding:6px 12px;font-size:12px;">✏️ Edit</button>` : ""}
        </div>

        <div class="setting-tile" style="flex-direction:column;align-items:flex-start;gap:4px;">
          <div style="font-size:11px;font-weight:800;color:var(--muted);text-transform:uppercase;">About &amp; Description</div>
          <div style="font-size:13.5px;line-height:1.55;">${group.description || "No description added yet."}</div>
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" id="gpm-mute-btn" class="secondary-btn">${isMuted ? "🔔 Unmute Notifications" : "🔕 Mute Notifications"}</button>
          ${isAdmin ? `<button type="button" id="gpm-add-member-btn" class="primary-btn">+ Add Members</button>` : ""}
          ${isOwner ? `<button type="button" id="gpm-pause-btn" class="secondary-btn">${group.is_paused ? "▶️ Resume Group" : "⏸ Pause Group"}</button>` : ""}
          ${isOwner ? `<button type="button" id="gpm-transfer-btn" class="secondary-btn">👑 Transfer Ownership</button>` : ""}
        </div>

        <div class="gpm-tabs">
          <button type="button" class="gpm-tab active" data-gpm-tab="members">Members (${members.length})</button>
          <button type="button" class="gpm-tab" data-gpm-tab="media">Media (${media.length})</button>
          <button type="button" class="gpm-tab" data-gpm-tab="links">Links (${links.length})</button>
        </div>

        <div id="gpm-tab-body" style="display:flex;flex-direction:column;gap:8px;"></div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;padding-top:8px;border-top:1px solid var(--border);">
          ${!isOwner ? `<button type="button" id="gpm-leave-btn" class="secondary-btn" style="color:#ef4444;">🚪 Leave Group</button>` : ""}
          <button type="button" id="gpm-report-btn" class="secondary-btn" style="color:#d97706;">🚩 Report Group</button>
          ${isOwner ? `<button type="button" id="gpm-delete-btn" class="secondary-btn" style="color:#ef4444;margin-left:auto;">🗑️ Delete Group</button>` : ""}
        </div>
      `;

      $("gpm-close").onclick = () => grpModal.classList.remove("open");

      $("gpm-mute-btn").onclick = () => {
        const nowMuted = toggleMuteGroup(group.id);
        $("gpm-mute-btn").textContent = nowMuted ? "🔔 Unmute Notifications" : "🔕 Mute Notifications";
      };

      if ($("gpm-edit-desc-btn")) {
        $("gpm-edit-desc-btn").onclick = async () => {
          const newName = prompt("Group Name:", group.name);
          if (newName === null) return;
          const newDesc = prompt("Group Description:", group.description || "");
          if (newDesc === null) return;
          await window.api(`/api/groups/${group.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: newName.trim() || group.name, description: newDesc.trim() })
          });
          openGroupProfileModal(group.id);
        };
      }

      if ($("gpm-pause-btn")) {
        $("gpm-pause-btn").onclick = async () => {
          await window.api(`/api/groups/${group.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ is_paused: !group.is_paused })
          });
          openGroupProfileModal(group.id);
        };
      }

      if ($("gpm-transfer-btn")) {
        $("gpm-transfer-btn").onclick = async () => {
          const others = members.filter(m => m.user_id !== group.owner_id);
          if (!others.length) return alert("Add another member first before transferring ownership.");
          const choice = prompt("Enter exact name of new Owner:\n" + others.map(o => `- ${o.display_name}`).join("\n"));
          const target = others.find(o => o.display_name.toLowerCase() === (choice || "").trim().toLowerCase());
          if (!target) return alert("Member not found.");
          if (!confirm(`Transfer ownership of "${group.name}" to ${target.display_name}?`)) return;
          await window.api(`/api/groups/${group.id}/transfer`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ newOwnerId: target.user_id })
          });
          openGroupProfileModal(group.id);
        };
      }

      if ($("gpm-add-member-btn")) {
        $("gpm-add-member-btn").onclick = async () => {
          const existingIds = new Set(members.map(m => m.user_id));
          const candidates = (typeof allUsers !== "undefined" ? allUsers : []).filter(u => !existingIds.has(u.id));
          if (!candidates.length) return alert("All available contacts are already in this group.");
          const pick = prompt("Type name of contact to add:\n" + candidates.map(c => `- ${c.display_name}`).join("\n"));
          const match = candidates.find(c => c.display_name.toLowerCase() === (pick || "").trim().toLowerCase());
          if (!match) return alert("Contact not found.");
          await window.api(`/api/groups/${group.id}/members`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userIds: [match.id] })
          });
          openGroupProfileModal(group.id);
        };
      }

      if ($("gpm-leave-btn")) {
        $("gpm-leave-btn").onclick = async () => {
          if (!confirm(`Leave "${group.name}"?`)) return;
          const myId = typeof me !== "undefined" && me?.id ? me.id : "";
          await window.api(`/api/groups/${group.id}/members/${myId}`, { method: "DELETE" });
          grpModal.classList.remove("open");
          location.reload();
        };
      }

      $("gpm-report-btn").onclick = async () => {
        const reason = prompt("Why are you reporting this group?");
        if (!reason || !reason.trim()) return;
        await window.api(`/api/groups/${group.id}/report`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason })
        });
        alert("Thank you. Your report has been logged for review.");
      };

      if ($("gpm-delete-btn")) {
        $("gpm-delete-btn").onclick = async () => {
          if (!confirm(`Permanently DELETE "${group.name}" for everyone? This cannot be undone.`)) return;
          await window.api(`/api/groups/${group.id}`, { method: "DELETE" });
          grpModal.classList.remove("open");
          location.reload();
        };
      }

      renderGpmTab("members", data);
      card.querySelectorAll("[data-gpm-tab]").forEach(btn => {
        btn.onclick = () => {
          card.querySelectorAll("[data-gpm-tab]").forEach(b => b.classList.remove("active"));
          btn.classList.add("active");
          renderGpmTab(btn.dataset.gpmTab, data);
        };
      });
    } catch (err) {
      card.innerHTML = `<div style="padding:24px;color:#ef4444;font-weight:700;">${err.message}</div>`;
    }
  };
  function renderGpmTab(tab, data) {
    const box = $("gpm-tab-body");
    const { group, myRole, members, media, links } = data;
    const isAdmin = myRole === "owner" || myRole === "admin";
    const myUid = typeof me !== "undefined" && me?.id ? me.id : "";

    if (tab === "media") {
      if (!media.length) {
        box.innerHTML = `<div style="text-align:center;padding:24px;color:var(--muted);font-size:13px;">No shared media in this group yet.</div>`;
        return;
      }
      box.innerHTML = `<div class="gpm-media-grid">${media.map(m =>
        m.msg_type === "video"
          ? `<video src="${m.media_url}" controls></video>`
          : `<a href="${m.media_url}" target="_blank" rel="noopener"><img src="${m.media_url}" alt=""></a>`
      ).join("")}</div>`;
      return;
    }

    if (tab === "links") {
      if (!links.length) {
        box.innerHTML = `<div style="text-align:center;padding:24px;color:var(--muted);font-size:13px;">No links shared in this group yet.</div>`;
        return;
      }
      box.innerHTML = links.map(l => `
        <a href="${l.url}" target="_blank" rel="noopener" class="gpm-member-row" style="text-decoration:none;color:inherit;">
          <div style="min-width:0;flex:1;">
            <div style="font-weight:700;font-size:13px;color:var(--accent);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">🔗 ${l.url}</div>
            <div style="font-size:11.5px;color:var(--muted);">Shared by ${l.sender_name || "Member"}</div>
          </div>
          <span style="font-size:12px;">↗</span>
        </a>
      `).join("");
      return;
    }

    // Members Tab
    box.innerHTML = "";
    members.forEach(m => {
      const row = document.createElement("div");
      row.className = "gpm-member-row";
      const av = m.avatar_url || `https://placehold.co{encodeURIComponent((m.display_name || "M").slice(0, 2).toUpperCase())}`;
      row.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
          <img src="${av}" style="width:38px;height:38px;border-radius:50%;object-fit:cover;">
          <div style="min-width:0;">
            <div style="font-weight:700;font-size:13.5px;">${m.display_name} ${m.user_id === myUid ? "(You)" : ""}</div>
            <div style="font-size:11.5px;color:var(--muted);text-transform:capitalize;">${m.role} ${m.allow_group_dm ? "· 💬 DMs Open" : "· 🔒 DMs Private"}</div>
          </div>
        </div>
        <span style="font-size:12px;color:var(--muted);">View ›</span>
      `;
      row.onclick = () => openMemberPermissionCard(m, group, isAdmin, myUid);
      box.appendChild(row);
    });
  }

  function openMemberPermissionCard(member, group, isAdmin, myUid) {
    const inner = $("mem-card-inner");
    const av = member.avatar_url || `https://placehold.co{encodeURIComponent((member.display_name || "M").slice(0, 2).toUpperCase())}`;
    const isSelf = member.user_id === myUid;

    inner.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <strong style="font-size:12px;color:var(--accent);text-transform:uppercase;">Member Profile</strong>
        <button type="button" id="mem-card-close" class="pill-btn">✕</button>
      </div>
      <div style="text-align:center;padding:8px 0;">
        <img src="${av}" style="width:74px;height:74px;border-radius:50%;object-fit:cover;margin-bottom:8px;">
        <h3 style="margin:0 0 4px;">${member.display_name}</h3>
        <div style="font-size:12px;color:var(--muted);text-transform:capitalize;">Role: <b>${member.role}</b></div>
        ${member.bio ? `<p style="font-size:13px;color:var(--muted);margin:8px 0 0;">${member.bio}</p>` : ""}
      </div>

      ${!isSelf ? `
        <div class="setting-tile" style="flex-direction:column;align-items:stretch;gap:8px;">
          ${member.allow_group_dm
            ? `<button type="button" id="mem-dm-btn" class="primary-btn" style="width:100%;">💬 Message ${member.display_name}</button>`
            : `<div style="text-align:center;font-size:12.5px;color:var(--muted);padding:6px;">🔒 <b>${member.display_name}</b> has restricted direct messages from group members.</div>`
          }
        </div>
      ` : ""}

      ${isAdmin && !isSelf && member.role !== "owner" ? `
        <div style="display:flex;flex-direction:column;gap:6px;padding-top:8px;border-top:1px solid var(--border);">
          <div style="font-size:11px;font-weight:800;color:var(--muted);text-transform:uppercase;">Admin Member Controls</div>
          <button type="button" id="mem-toggle-admin" class="secondary-btn">${member.role === "admin" ? "Demote to Student" : "⭐ Promote to Supporting Admin"}</button>
          <button type="button" id="mem-toggle-inst" class="secondary-btn">${member.role === "instructor" ? "Set as Student" : "🎓 Set as Instructor"}</button>
          <button type="button" id="mem-kick-btn" class="secondary-btn" style="color:#ef4444;">Remove from Group</button>
        </div>
      ` : ""}
    `;

    memModal.classList.add("open");
    $("mem-card-close").onclick = () => memModal.classList.remove("open");

    if ($("mem-dm-btn")) {
      $("mem-dm-btn").onclick = async () => {
        try {
          const check = await window.api("/api/privacy/can-dm", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ targetUserId: member.user_id, source: "group" })
          });
          if (!check.allowed) {
            return alert(`${member.display_name} does not allow direct messages from group members.`);
          }
          memModal.classList.remove("open");
          grpModal.classList.remove("open");
          const peer = (typeof allUsers !== "undefined" ? allUsers : []).find(u => u.id === member.user_id)
            || { id: member.user_id, display_name: member.display_name, avatar_url: member.avatar_url };
          if (typeof window.openDirectChat === "function") window.openDirectChat(peer);
        } catch (err) {
          alert(err.message);
        }
      };
    }

    if ($("mem-toggle-admin")) {
      $("mem-toggle-admin").onclick = async () => {
        const nextRole = member.role === "admin" ? "student" : "admin";
        await window.api(`/api/groups/${group.id}/members/${member.user_id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: nextRole })
        });
        memModal.classList.remove("open");
        openGroupProfileModal(group.id);
      };
    }

    if ($("mem-toggle-inst")) {
      $("mem-toggle-inst").onclick = async () => {
        const nextRole = member.role === "instructor" ? "student" : "instructor";
        await window.api(`/api/groups/${group.id}/members/${member.user_id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: nextRole })
        });
        memModal.classList.remove("open");
        openGroupProfileModal(group.id);
      };
    }

    if ($("mem-kick-btn")) {
      $("mem-kick-btn").onclick = async () => {
        if (!confirm(`Remove ${member.display_name} from ${group.name}?`)) return;
        await window.api(`/api/groups/${group.id}/members/${member.user_id}`, { method: "DELETE" });
        memModal.classList.remove("open");
        openGroupProfileModal(group.id);
      };
    }
  }
});
