(() => {
  const $ = id => document.getElementById(id);

  const st = document.createElement("style");
  st.textContent = `
      body.uh-universe-active #inbox-header,
    body.uh-universe-active .inbox-header,
    body.uh-universe-active #chat-search-wrap,
    body.uh-universe-active .chat-filters,
    body.uh-universe-active .inbox-top-bar {
      display: none !important;
    }
    #tab-panel-universe {
      padding: 14px 14px 115px !important;
      background: radial-gradient(circle at 15% 10%, rgba(56, 189, 248, 0.12), transparent 45%),
                  linear-gradient(165deg, #07131c 0%, #0b1c28 55%, #071119 100%) !important;
      color: #f1f5f9 !important;
      min-height: 100dvh;
    }
    .uh-chip {
      padding: 6px 13px; border-radius: 999px;
      border: 1px solid rgba(148, 163, 184, 0.25);
      background: rgba(255, 255, 255, 0.05);
      color: #cbd5e1; font-size: 12px; font-weight: 750;
      white-space: nowrap; cursor: pointer; transition: all 0.15s ease;
    }
    .uh-chip.active {
      background: linear-gradient(135deg, #38bdf8, #818cf8);
      color: #040b12; border-color: transparent; font-weight: 850;
    }
    .uh-card {
      padding: 15px 16px; border-radius: 20px;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(148, 163, 184, 0.16);
      backdrop-filter: blur(14px);
      display: flex; flex-direction: column; gap: 10px;
      transition: transform 0.15s ease, border-color 0.2s ease;
    }
    .uh-card:hover { border-color: rgba(56, 189, 248, 0.45); }
    .uh-badge-paid {
      padding: 3px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 850;
      background: rgba(251, 191, 36, 0.16); color: #fbbf24;
      border: 1px solid rgba(251, 191, 36, 0.35);
    }
    .uh-badge-free {
      padding: 3px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 850;
      background: rgba(16, 185, 129, 0.15); color: #34d399;
      border: 1px solid rgba(16, 185, 129, 0.35);
    }
  `;
  document.head.appendChild(st);

  const CATEGORIES = ["All", "Tech & AI", "Music & Sound", "Business", "Faith & Purpose", "Comedy & Culture", "Education"];
  let selectedCat = "All";
  let searchQuery = "";
  let cachedUniverses = [];
  let myJoinedSet = new Set();

  async function loadUniverseHub() {
    const panel = $("tab-panel-universe");
    if (!panel) return;

    if (!cachedUniverses.length) {
      panel.innerHTML = `<div style="text-align:center;padding:60px 20px;opacity:0.7;font-size:14px;">🪐 Exploring Universes...</div>`;
    }

    try {
      const data = await window.api("/api/universe/discover");
      cachedUniverses = Array.isArray(data.universes) ? data.universes : [];
      myJoinedSet = new Set((data.myMemberships || []).map(m => m.field_id));
      renderUniverseHub();
    } catch (err) {
      panel.innerHTML = `<div style="text-align:center;padding:50px 20px;color:#fca5a5;">${err.message}</div>`;
    }
  }

  function renderUniverseHub() {
    const panel = $("tab-panel-universe");
    if (!panel) return;

    const myUniverses = cachedUniverses.filter(u => myJoinedSet.has(u.id));
    const filtered = cachedUniverses.filter(u => {
      const catOk = selectedCat === "All" || (u.category || "").toLowerCase().includes(selectedCat.toLowerCase());
      const q = searchQuery.trim().toLowerCase();
      const qOk = !q || (u.name || "").toLowerCase().includes(q) || (u.tagline || "").toLowerCase().includes(q) || (u.category || "").toLowerCase().includes(q);
      return catOk && qOk;
    });

    const myStripHtml = myUniverses.length
      ? `
        <div style="margin-bottom:16px;">
          <div style="font-size:12px;font-weight:800;letter-spacing:0.5px;opacity:0.75;margin-bottom:8px;">MY UNIVERSES (${myUniverses.length})</div>
          <div style="display:flex;gap:10px;overflow-x:auto;padding-bottom:4px;">
            ${myUniverses.map(u => `
              <div data-enter-univ="${u.id}" style="min-width:155px;padding:12px;border-radius:16px;background:linear-gradient(145deg,rgba(56,189,248,0.16),rgba(129,140,248,0.1));border:1px solid rgba(56,189,248,0.35);cursor:pointer;flex-shrink:0;">
                <div style="font-weight:850;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">🪐 ${u.name}</div>
                <div style="font-size:11px;opacity:0.75;margin-top:3px;">${u.member_count || 1} Citizens</div>
              </div>
            `).join("")}
          </div>
        </div>
      `
      : "";

    const cardsHtml = filtered.length
      ? filtered.map(u => {
          const isJoined = myJoinedSet.has(u.id);
          const accent = u.accent_color || "#38bdf8";
          return `
            <div class="uh-card" style="border-left:3px solid ${accent};">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
                <div>
                  <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                    <strong style="font-size:16px;">🪐 ${u.name}</strong>
                    <span class="${u.is_paid ? "uh-badge-paid" : "uh-badge-free"}">${u.is_paid ? (u.price_label || "VIP Access") : "Free Access"}</span>
                  </div>
                  <div style="font-size:11.5px;opacity:0.68;margin-top:3px;">${u.category || "General"} · 👥 ${u.member_count || 1} Citizens</div>
                </div>
                <button type="button" class="xf-glass-btn ${isJoined ? "" : "active"}" data-join-univ="${u.id}" style="padding:7px 14px;flex-shrink:0;">
                  ${isJoined ? "Enter ↗" : "+ Join"}
                </button>
              </div>
              ${u.tagline ? `<div style="font-size:13px;line-height:1.45;opacity:0.86;">${u.tagline}</div>` : ""}
            </div>
          `;
        }).join("")
      : `<div style="text-align:center;padding:42px 20px;opacity:0.7;font-size:13.5px;">No Universes match this filter yet. Tap <b>+ Launch</b> to create the first one!</div>`;

    panel.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
        <div>
          <h2 style="margin:0;font-size:21px;font-weight:900;letter-spacing:-0.3px;">Discover Universe</h2>
          <div style="font-size:12px;opacity:0.7;">Creator cities, VIP drops & live communities</div>
        </div>
        <button type="button" id="uh-launch-btn" class="xf-glass-btn active" style="padding:8px 15px;">+ Launch</button>
      </div>

      <input id="uh-search-inp" class="field-input" value="${searchQuery}" placeholder="🔍 Search Universes by name, topic, or creator..." style="width:100%;border-radius:999px;padding:10px 15px;background:rgba(255,255,255,0.07);color:#fff;border-color:rgba(255,255,255,0.16);margin-bottom:12px;">

      <div style="display:flex;gap:7px;overflow-x:auto;padding-bottom:12px;">
        ${CATEGORIES.map(c => `<button type="button" class="uh-chip ${selectedCat === c ? "active" : ""}" data-uh-cat="${c}">${c}</button>`).join("")}
      </div>

      ${myStripHtml}

      <div style="font-size:12px;font-weight:800;letter-spacing:0.5px;opacity:0.75;margin-bottom:10px;">EXPLORE COMMUNITIES (${filtered.length})</div>
      <div style="display:flex;flex-direction:column;gap:11px;">${cardsHtml}</div>
    `;
    $("uh-launch-btn").onclick = openLaunchUniverseModal;
    $("uh-search-inp").oninput = e => {
      searchQuery = e.target.value;
      renderUniverseHub();
      const inp = $("uh-search-inp");
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    };

    panel.querySelectorAll("[data-uh-cat]").forEach(btn => {
      btn.onclick = () => { selectedCat = btn.dataset.uhCat; renderUniverseHub(); };
    });

    panel.querySelectorAll("[data-enter-univ]").forEach(card => {
      card.onclick = () => {
        const fid = card.dataset.enterUniv;
        if (typeof window.openUniverseRoom === "function") window.openUniverseRoom(fid);
        else document.querySelector(`[data-open-univ="${fid}"]`)?.click();
      };
    });

    panel.querySelectorAll("[data-join-univ]").forEach(btn => {
      btn.onclick = async e => {
        e.stopPropagation();
        const fid = btn.dataset.joinUniv;
        btn.disabled = true;
        btn.textContent = "Opening...";
        try {
          if (!myJoinedSet.has(fid)) {
            await window.api(`/api/fields/${fid}/join`, { method: "POST" });
            myJoinedSet.add(fid);
          }
          if (typeof window.openUniverseRoom === "function") {
            window.openUniverseRoom(fid);
          } else {
            renderUniverseHub();
            document.querySelector(`[data-open-univ="${fid}"]`)?.click();
          }
        } catch (err) {
          alert(err.message);
          btn.disabled = false;
        }
      };
    });
  }

  // "+ Launch Universe" Creator Wizard Modal
  const launchModal = document.createElement("div");
  launchModal.id = "uh-launch-modal";
  launchModal.style.cssText = "display:none;position:fixed;inset:0;z-index:4050;background:#060e14;color:#f1f5f9;flex-direction:column;";
  document.body.appendChild(launchModal);

  function openLaunchUniverseModal() {
    let name = "";
    let category = "Tech & AI";
    let tagline = "";
    let accent = "#38bdf8";
    let isPaid = false;
    let priceLabel = "₦5,000/mo VIP";

    function drawWizard() {
      launchModal.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid rgba(148,163,184,0.15);">
          <button type="button" id="uhl-close" style="border:0;background:transparent;color:#fff;font-size:20px;cursor:pointer;">✕</button>
          <strong style="font-size:15.5px;">🪐 Launch Your Universe</strong>
          <button type="button" id="uhl-create" class="xf-glass-btn active" style="padding:7px 16px;">Create</button>
        </div>

        <div style="flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:14px;">
          <div>
            <label style="font-size:12px;font-weight:800;opacity:0.75;display:block;margin-bottom:6px;">UNIVERSE NAME</label>
            <input id="uhl-name" class="field-input" value="${name}" placeholder="e.g., Lagos AI Builders Club" style="background:rgba(255,255,255,0.08);color:#fff;">
          </div>

          <div>
            <label style="font-size:12px;font-weight:800;opacity:0.75;display:block;margin-bottom:6px;">CATEGORY</label>
            <select id="uhl-cat" class="field-input" style="background:#0d1c27;color:#fff;">
              ${CATEGORIES.filter(c => c !== "All").map(c => `<option value="${c}" ${category === c ? "selected" : ""}>${c}</option>`).join("")}
            </select>
          </div>

          <div>
            <label style="font-size:12px;font-weight:800;opacity:0.75;display:block;margin-bottom:6px;">MISSION & WHAT CITIZENS GET</label>
            <textarea id="uhl-tag" rows="3" placeholder="Describe your drops, live stages, and community vibe..." style="width:100%;background:rgba(255,255,255,0.06);border:1px solid rgba(148,163,184,0.22);border-radius:14px;padding:11px;color:#fff;font-size:14px;outline:none;resize:none;">${tagline}</textarea>
          </div>

          <div>
            <label style="font-size:12px;font-weight:800;opacity:0.75;display:block;margin-bottom:6px;">THEME ACCENT COLOR</label>
            <div style="display:flex;gap:10px;">
              ${["#38bdf8", "#a855f7", "#10b981", "#f59e0b", "#f43f5e"].map(col => `
                <button type="button" data-uhl-col="${col}" style="width:32px;height:32px;border-radius:50%;background:${col};border:${accent === col ? "3px solid #fff" : "1px solid rgba(255,255,255,0.25)"};cursor:pointer;"></button>
              `).join("")}
            </div>
          </div>

          <div style="padding:14px;border-radius:16px;background:rgba(255,255,255,0.04);border:1px solid rgba(148,163,184,0.18);display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:13.5px;">Membership Access Model</strong>
              <div style="display:flex;gap:6px;">
                <button type="button" id="uhl-free" class="xf-glass-btn ${!isPaid ? "active" : ""}">Free</button>
                <button type="button" id="uhl-paid" class="xf-glass-btn ${isPaid ? "active" : ""}">Paid VIP</button>
              </div>
            </div>
            ${isPaid ? `<input id="uhl-price" class="field-input" value="${priceLabel}" placeholder="e.g., ₦5,000/mo or $15/mo VIP" style="background:rgba(255,255,255,0.08);color:#fff;">` : `<div style="font-size:12px;opacity:0.7;">Anyone on Super Messenger can join for free.</div>`}
          </div>
        </div>
      `;

      launchModal.style.display = "flex";
      $("uhl-close").onclick = () => { launchModal.style.display = "none"; };
      $("uhl-name").oninput = e => { name = e.target.value; };
      $("uhl-cat").onchange = e => { category = e.target.value; };
      $("uhl-tag").oninput = e => { tagline = e.target.value; };
      $("uhl-free").onclick = () => { isPaid = false; drawWizard(); };
      $("uhl-paid").onclick = () => { isPaid = true; drawWizard(); };
      if ($("uhl-price")) $("uhl-price").oninput = e => { priceLabel = e.target.value; };

      launchModal.querySelectorAll("[data-uhl-col]").forEach(b => {
        b.onclick = () => { accent = b.dataset.uhlCol; drawWizard(); };
      });

      $("uhl-create").onclick = async () => {
        if (!name.trim()) return alert("Enter a name for your Universe.");
        const btn = $("uhl-create");
        btn.disabled = true; btn.textContent = "Launching...";
        try {
          const created = await window.api("/api/fields", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: name.trim(),
              category,
              tagline: tagline.trim(),
              accent_color: accent,
              is_paid: isPaid,
              price_label: isPaid ? priceLabel : "Open Access"
            })
          });
          launchModal.style.display = "none";
          await loadUniverseHub();
          if (created?.id && typeof window.openUniverseRoom === "function") {
            window.openUniverseRoom(created.id);
          }
        } catch (err) {
          alert(err.message);
        } finally {
          btn.disabled = false; btn.textContent = "Create";
        }
      };
    }

    drawWizard();
  }

  window.openLaunchUniverseModal = openLaunchUniverseModal;
  window.loadUniverseHub = loadUniverseHub;

     function setUniverseFullScreen(active) {
    document.body.classList.toggle("uh-universe-active", active);
    const panel = $("tab-panel-universe");
    const parent = panel?.parentElement;
    if (!parent) return;

    Array.from(parent.children).forEach(el => {
      if (el === panel || el.classList.contains("glass-bottom-nav") || el.tagName === "SCRIPT") return;
      if (active && !el.id.startsWith("tab-panel-")) {
        el.dataset.uhPrevDisplay = el.style.display || "";
        el.style.display = "none";
      } else if (!active && el.dataset.uhPrevDisplay !== undefined) {
        el.style.display = el.dataset.uhPrevDisplay;
        delete el.dataset.uhPrevDisplay;
      }
    });
  }

  document.addEventListener("click", e => {
    const btn = e.target.closest(".glass-nav-btn[data-tab]");
    if (!btn) return;
    const isUniverse = btn.dataset.tab === "universe";
    setUniverseFullScreen(isUniverse);
    if (isUniverse) setTimeout(loadUniverseHub, 30);
  });
})();
