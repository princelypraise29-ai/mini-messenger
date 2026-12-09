window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const st = document.createElement("style");
  st.textContent = `
    .fu-hero {
      padding: 16px; border-radius: 22px; margin-bottom: 14px;
      background: linear-gradient(135deg, var(--accent-soft), rgba(99, 102, 241, 0.14));
      border: 1px solid var(--out-border);
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
    }
    .fu-search {
      width: 100%; padding: 10px 14px; border-radius: 14px;
      border: 1px solid var(--border); background: var(--panel); color: var(--text);
      font-size: 13.5px; outline: none; margin-bottom: 12px;
    }
    .fu-tabs { display: flex; gap: 6px; margin-bottom: 14px; overflow-x: auto; }
    .fu-tab {
      padding: 7px 13px; border-radius: 999px; border: 1px solid var(--border);
      background: var(--panel); color: var(--text); font-size: 12px; font-weight: 700; white-space: nowrap;
    }
    .fu-tab.active { background: var(--accent); color: #fff; border-color: var(--accent); }
    .fu-list { display: flex; flex-direction: column; gap: 10px; }
    .fu-card {
      padding: 14px; border-radius: 18px; border: 1px solid var(--border);
      background: var(--panel); display: flex; flex-direction: column; gap: 10px;
      transition: transform 0.18s ease, border-color 0.2s;
    }
    .fu-card:hover { transform: translateY(-2px); border-color: var(--accent); }
    .fu-cat-badge {
      font-size: 10.5px; font-weight: 800; padding: 3px 9px; border-radius: 999px;
      background: var(--accent-soft); color: var(--accent); text-transform: uppercase;
    }

    /* Fullscreen Field Room & Create Field Modal */
    #fu-room-modal, #fu-create-modal {
      display: none; position: fixed; inset: 0; z-index: 3450;
      background: rgba(15, 23, 42, 0.62); backdrop-filter: blur(14px);
      align-items: center; justify-content: center; padding: 14px;
    }
    #fu-room-modal.open, #fu-create-modal.open { display: flex; }
    .fu-room-shell {
      width: min(760px, 100%); height: min(88dvh, 760px); border-radius: 26px;
      background: var(--bg); border: 1px solid var(--border);
      box-shadow: 0 24px 64px rgba(0,0,0,0.38); display: flex; flex-direction: column; overflow: hidden;
    }
    .fu-room-head {
      padding: 16px 20px; border-bottom: 1px solid var(--border); background: var(--panel);
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
    }
    .fu-room-body { flex: 1; overflow-y: auto; padding: 18px 20px; display: flex; flex-direction: column; gap: 14px; }
    .fu-post-card {
      padding: 16px 18px; border-radius: 18px; background: var(--panel);
      border: 1px solid var(--border); display: flex; flex-direction: column; gap: 8px;
    }
    .fu-room-composer {
      padding: 12px 16px; border-top: 1px solid var(--border); background: var(--panel);
      display: flex; gap: 8px; align-items: center;
    }
    body.dark-mode .fu-room-shell { background: #0d151c !important; }
  `;
  document.head.appendChild(st);
  let universeData = { fields: [], joinedFieldIds: [], publicAcademies: [], joinedGroupIds: [] };
  let activeUniverseTab = "fields";
  let universeSearch = "";

  // Hook into Discover Universe tab button on the bottom glass dock
  document.addEventListener("click", e => {
    const navBtn = e.target.closest('.glass-nav-btn[data-tab="universe"]');
    if (navBtn) loadDiscoverUniverse();
  });

  // Also inject "List in Discover Universe" toggle inside Group Profile modal for Owners/Admins
  const grpModalObs = new MutationObserver(() => {
    const gpmCard = $("gpm-card-inner");
    const editBtn = $("gpm-edit-desc-btn");
    if (gpmCard && editBtn && !$("gpm-public-toggle-btn") && window.activeGroup?._backendGroup) {
      const grp = window.activeGroup._backendGroup;
      const pubBtn = document.createElement("button");
      pubBtn.type = "button";
      pubBtn.id = "gpm-public-toggle-btn";
      pubBtn.className = "secondary-btn";
      pubBtn.textContent = grp.is_public ? "🌐 Listed in Universe" : "🔒 Private (List in Universe)";
      pubBtn.onclick = async () => {
        const nextVal = !grp.is_public;
        await window.api(`/api/groups/${grp.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ is_public: nextVal })
        });
        grp.is_public = nextVal;
        pubBtn.textContent = nextVal ? "🌐 Listed in Universe" : "🔒 Private (List in Universe)";
      };
      editBtn.parentElement.after(pubBtn);
    }
  });
  grpModalObs.observe(document.body, { childList: true, subtree: true });

  async function loadDiscoverUniverse() {
    const panel = $("tab-panel-universe");
    if (!panel) return;
    panel.innerHTML = `<div style="text-align:center;padding:36px;color:var(--muted);">Scanning Universe...</div>`;

    try {
      universeData = await window.api("/api/universe/discover");
      renderDiscoverUniverse();
    } catch (err) {
      panel.innerHTML = `<div style="padding:20px;color:#ef4444;font-weight:700;">${err.message}</div>`;
    }
  }

  function renderDiscoverUniverse() {
    const panel = $("tab-panel-universe");
    if (!panel) return;

    panel.innerHTML = `
      <div class="fu-hero">
        <div>
          <div style="font-weight:800;font-size:16px;">🌌 Discover Universe</div>
          <div style="font-size:11.5px;color:var(--muted);">Niche Fields, Public Academies &amp; Explorers</div>
        </div>
        <button type="button" id="fu-open-create-btn" class="primary-btn" style="border-radius:999px;padding:8px 14px;font-size:12.5px;">+ New Field</button>
      </div>

      <input id="fu-search-input" class="fu-search" placeholder="Search fields, topics, or academies..." value="${universeSearch}">

      <div class="fu-tabs">
        <button type="button" class="fu-tab ${activeUniverseTab === "fields" ? "active" : ""}" data-utab="fields">🧭 Fields (${universeData.fields.length})</button>
        <button type="button" class="fu-tab ${activeUniverseTab === "academies" ? "active" : ""}" data-utab="academies">🎓 Academies (${universeData.publicAcademies.length})</button>
      </div>

      <div class="fu-list" id="fu-cards-list"></div>
    `;

    $("fu-open-create-btn").onclick = () => $("fu-create-modal").classList.add("open");
    $("fu-search-input").oninput = e => {
      universeSearch = e.target.value.toLowerCase();
      renderUniverseCards();
    };
    panel.querySelectorAll("[data-utab]").forEach(btn => {
      btn.onclick = () => {
        activeUniverseTab = btn.dataset.utab;
        renderDiscoverUniverse();
      };
    });

    renderUniverseCards();
  }
  function renderUniverseCards() {
    const listEl = $("fu-cards-list");
    if (!listEl) return;
    listEl.innerHTML = "";

    if (activeUniverseTab === "fields") {
      const joinedSet = new Set(universeData.joinedFieldIds || []);
      const filtered = (universeData.fields || []).filter(f =>
        (f.name || "").toLowerCase().includes(universeSearch) ||
        (f.category || "").toLowerCase().includes(universeSearch) ||
        (f.tagline || "").toLowerCase().includes(universeSearch)
      );

      if (!filtered.length) {
        listEl.innerHTML = `<div style="text-align:center;padding:28px;color:var(--muted);font-size:13px;">No Fields found. Tap <b>+ New Field</b> above to launch the first niche Field!</div>`;
        return;
      }

      filtered.forEach(f => {
        const isJoined = joinedSet.has(f.id);
        const card = document.createElement("div");
        card.className = "fu-card";
        card.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span class="fu-cat-badge">${f.category || "Field"}</span>
            <span style="font-size:11.5px;color:var(--muted);">👥 ${f.member_count || 1} explorer(s)</span>
          </div>
          <div>
            <div style="font-weight:800;font-size:15px;">${f.name}</div>
            <div style="font-size:12.5px;color:var(--muted);margin-top:3px;">${f.tagline || "Niche discussion & insight space"}</div>
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="${isJoined ? "secondary-btn" : "primary-btn"}" style="flex:1;padding:8px;font-size:12.5px;" data-enter-field="${f.id}">
              ${isJoined ? "Enter Field Room ›" : "+ Join & Enter Field"}
            </button>
          </div>
        `;
        card.querySelector("[data-enter-field]").onclick = async () => {
          if (!isJoined) {
            await window.api(`/api/fields/${f.id}/join`, { method: "POST" });
            universeData.joinedFieldIds.push(f.id);
            renderUniverseCards();
          }
          openFieldRoom(f.id);
        };
        listEl.appendChild(card);
      });
      return;
    }

    // Public Academies Tab
    const joinedGrpSet = new Set(universeData.joinedGroupIds || []);
    const filteredAcad = (universeData.publicAcademies || []).filter(a =>
      (a.name || "").toLowerCase().includes(universeSearch) ||
      (a.description || "").toLowerCase().includes(universeSearch)
    );

    if (!filteredAcad.length) {
      listEl.innerHTML = `<div style="text-align:center;padding:28px;color:var(--muted);font-size:13px;">No public Academies listed yet. Group owners can list their Academy from <b>Group Info → List in Universe</b>.</div>`;
      return;
    }

    filteredAcad.forEach(a => {
      const isMember = joinedGrpSet.has(a.id);
      const card = document.createElement("div");
      card.className = "fu-card";
      card.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <span class="fu-cat-badge">${a.is_academy ? "🎓 Academy" : "👥 Community"}</span>
          <span style="font-size:11.5px;color:#25d366;font-weight:700;">● Open Enrollment</span>
        </div>
        <div>
          <div style="font-weight:800;font-size:15px;">${a.name}</div>
          <div style="font-size:12.5px;color:var(--muted);margin-top:3px;">${a.description || "Structured learning & community hub"}</div>
        </div>
        <button type="button" class="${isMember ? "secondary-btn" : "primary-btn"}" style="width:100%;padding:8px;font-size:12.5px;" data-join-acad="${a.id}">
          ${isMember ? "✓ Enrolled · Open in Chats" : "Join Academy"}
        </button>
      `;
      card.querySelector("[data-join-acad]").onclick = async () => {
        if (!isMember) {
          await window.api(`/api/groups/${a.id}/join-public`, { method: "POST" });
          universeData.joinedGroupIds.push(a.id);
          renderUniverseCards();
          if (typeof showPopupNotification === "function") {
            showPopupNotification("Joined Academy", `You are now enrolled in ${a.name}!`);
          }
        } else {
          document.querySelector('.glass-nav-btn[data-tab="chat"]')?.click();
        }
      };
      listEl.appendChild(card);
    });
  }

  // Create New Field Modal
  const createModal = document.createElement("div");
  createModal.id = "fu-create-modal";
  createModal.innerHTML = `
    <div style="width:min(420px,100%);border-radius:24px;background:var(--panel);border:1px solid var(--border);padding:22px;display:flex;flex-direction:column;gap:14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 style="margin:0;">🧭 Launch a New Field</h3>
        <button type="button" id="fu-create-close" class="pill-btn">✕</button>
      </div>
      <div>
        <label style="font-size:12px;font-weight:700;">Field Name *</label>
        <input id="fu-new-name" class="field-input" placeholder="e.g. AI Funnel Builders">
      </div>
      <div>
        <label style="font-size:12px;font-weight:700;">Category</label>
        <select id="fu-new-cat" class="field-select">
          <option value="AI & Automation">AI &amp; Automation</option>
          <option value="Marketing & Funnels">Marketing &amp; Funnels</option>
          <option value="Tech & Software">Tech &amp; Software</option>
          <option value="Business & Finance">Business &amp; Finance</option>
          <option value="Design & Creative">Design &amp; Creative</option>
          <option value="Personal Growth">Personal Growth</option>
        </select>
      </div>
      <div>
        <label style="font-size:12px;font-weight:700;">Tagline / Mission</label>
        <input id="fu-new-tag" class="field-input" placeholder="What explorers share and build in this Field...">
      </div>
      <button type="button" id="fu-create-submit" class="primary-btn" style="width:100%;">Create Field ➤</button>
    </div>
  `;
  document.body.appendChild(createModal);
  $("fu-create-close").onclick = () => createModal.classList.remove("open");
  $("fu-create-submit").onclick = async () => {
    const name = $("fu-new-name").value.trim();
    if (!name) return alert("Please enter a Field name.");
    const btn = $("fu-create-submit");
    btn.disabled = true; btn.textContent = "Creating...";
    try {
      const created = await window.api("/api/fields", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          category: $("fu-new-cat").value,
          tagline: $("fu-new-tag").value.trim()
        })
      });
      createModal.classList.remove("open");
      $("fu-new-name").value = "";
      $("fu-new-tag").value = "";
      await loadDiscoverUniverse();
      openFieldRoom(created.id);
    } catch (err) {
      alert(err.message);
    } finally {
      btn.disabled = false; btn.textContent = "Create Field ➤";
    }
  };
  // Live Field Discussion & Explorers Room Modal
  const roomModal = document.createElement("div");
  roomModal.id = "fu-room-modal";
  roomModal.innerHTML = `<div class="fu-room-shell" id="fu-room-shell"></div>`;
  document.body.appendChild(roomModal);
  roomModal.onclick = e => { if (e.target === roomModal) roomModal.classList.remove("open"); };

  let activeFieldSocketEvent = null;
  const DEFAULT_AVATAR = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://w3.org" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="#38a1b6"/><circle cx="40" cy="31" r="14" fill="#fff"/><path d="M16 70c4-14 44-14 48 0" fill="#fff"/></svg>');

  async function openFieldRoom(fieldId) {
    const shell = $("fu-room-shell");
    shell.innerHTML = `<div style="margin:auto;color:var(--muted);">Entering Field...</div>`;
    roomModal.classList.add("open");

    try {
      const data = await window.api(`/api/fields/${fieldId}/room`);
      const { field, posts, members } = data;
      let roomTab = "feed";

      function renderRoom() {
        shell.innerHTML = `
          <div class="fu-room-head">
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;gap:8px;">
                <span class="fu-cat-badge">${field.category || "Field"}</span>
                <span style="font-size:11.5px;color:var(--muted);">👥 ${members.length} Explorer(s)</span>
              </div>
              <h3 style="margin:4px 0 0;font-size:18px;">${field.name}</h3>
            </div>
            <div style="display:flex;gap:6px;align-items:center;">
              <button type="button" class="fu-tab ${roomTab === "feed" ? "active" : ""}" id="fur-tab-feed">Feed (${posts.length})</button>
              <button type="button" class="fu-tab ${roomTab === "explorers" ? "active" : ""}" id="fur-tab-exp">Explorers (${members.length})</button>
              <button type="button" id="fur-close" class="pill-btn">✕</button>
            </div>
          </div>
          <div class="fu-room-body" id="fur-body"></div>
          ${roomTab === "feed" ? `
            <div class="fu-room-composer">
              <select id="fur-tag-sel" class="field-select" style="width:auto;padding:8px 10px;">
                <option value="Insight">💡 Insight</option>
                <option value="Question">❓ Question</option>
                <option value="Resource">📎 Resource</option>
                <option value="Showcase">🚀 Showcase</option>
              </select>
              <input id="fur-post-input" class="field-input" style="flex:1;" placeholder="Share an insight with ${field.name}...">
              <button type="button" id="fur-post-send" class="primary-btn">Post ➤</button>
            </div>
          ` : ""}
        `;

        $("fur-close").onclick = () => roomModal.classList.remove("open");
        $("fur-tab-feed").onclick = () => { roomTab = "feed"; renderRoom(); };
        $("fur-tab-exp").onclick = () => { roomTab = "explorers"; renderRoom(); };

        const bodyEl = $("fur-body");
        if (roomTab === "feed") {
          if (!posts.length) {
            bodyEl.innerHTML = `<div style="margin:auto;text-align:center;color:var(--muted);font-size:13.5px;">No posts in this Field yet. Share the first insight below!</div>`;
          } else {
            bodyEl.innerHTML = posts.map(p => `
              <div class="fu-post-card">
                <div style="display:flex;align-items:center;justify-content:space-between;">
                  <div style="display:flex;align-items:center;gap:8px;">
                    <img src="${p.author_avatar || DEFAULT_AVATAR}" style="width:28px;height:28px;border-radius:50%;object-fit:cover;">
                    <strong style="font-size:13.5px;">${p.author_name || "Explorer"}</strong>
                  </div>
                  <span class="fu-cat-badge">${p.tag || "Insight"}</span>
                </div>
                <div style="font-size:14.5px;line-height:1.6;">${p.content}</div>
                <div style="font-size:11px;color:var(--muted);">${new Date(p.created_at).toLocaleString()}</div>
              </div>
            `).join("");
          }

          $("fur-post-send").onclick = async () => {
            const content = $("fur-post-input").value.trim();
            if (!content) return;
            $("fur-post-input").value = "";
            const saved = await window.api(`/api/fields/${field.id}/posts`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                content,
                tag: $("fur-tag-sel").value,
                author_name: window.myProfile?.display_name || "Explorer",
                author_avatar: window.myProfile?.avatar_url || ""
              })
            });
            posts.unshift(saved);
            renderRoom();
          };
        } else {
          // Explorers Directory with Strict Field DM Privacy Lock
          const myUid = typeof me !== "undefined" && me?.id ? me.id : "";
          members.forEach(m => {
            const row = document.createElement("div");
            row.className = "fu-post-card";
            row.style.flexDirection = "row";
            row.style.alignItems = "center";
            row.style.justifyContent = "space-between";
            const isSelf = m.id === myUid;
            row.innerHTML = `
              <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
                <img src="${m.avatar_url || DEFAULT_AVATAR}" style="width:40px;height:40px;border-radius:50%;object-fit:cover;">
                <div style="min-width:0;">
                  <div style="font-weight:750;font-size:14px;">${m.display_name || "Explorer"} ${isSelf ? "(You)" : ""}</div>
                  <div style="font-size:12px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${m.bio || (m.allow_field_dm ? "💬 Field DMs Open" : "🔒 Field DMs Private")}</div>
                </div>
              </div>
              ${!isSelf ? (m.allow_field_dm
                ? `<button type="button" class="primary-btn" style="padding:7px 14px;font-size:12px;" data-dm-exp="${m.id}">💬 Message</button>`
                : `<span style="font-size:11.5px;color:var(--muted);font-weight:700;">🔒 DMs Locked</span>`
              ) : ""}
            `;
            const dmBtn = row.querySelector("[data-dm-exp]");
            if (dmBtn) {
              dmBtn.onclick = async () => {
                const check = await window.api("/api/privacy/can-dm", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ targetUserId: m.id, source: "field" })
                });
                if (!check.allowed) return alert(`${m.display_name} does not allow direct messages from Fields.`);
                roomModal.classList.remove("open");
                document.querySelector('.glass-nav-btn[data-tab="chat"]')?.click();
                if (typeof window.openDirectChat === "function") window.openDirectChat(m);
              };
            }
            bodyEl.appendChild(row);
          });
        }
      }

      renderRoom();

      if (typeof socket !== "undefined" && socket) {
        if (activeFieldSocketEvent) socket.off(activeFieldSocketEvent);
        activeFieldSocketEvent = `field:post:${field.id}`;
        socket.on(activeFieldSocketEvent, incoming => {
          if (!posts.some(x => x.id === incoming.id)) {
            posts.unshift(incoming);
            if (roomTab === "feed") renderRoom();
          }
        });
      }
    } catch (err) {
      shell.innerHTML = `<div style="margin:auto;padding:24px;color:#ef4444;font-weight:700;">${err.message}</div>`;
    }
  }
});
