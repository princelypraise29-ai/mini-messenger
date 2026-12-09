window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const DEFAULT_AVATAR = "data:image/svg+xml;utf8," + encodeURIComponent(
    '<svg xmlns="http://w3.org" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="#38a1b6"/><circle cx="40" cy="31" r="14" fill="#fff"/><path d="M16 70c4-14 44-14 48 0" fill="#fff"/></svg>'
  );

  const UNIVERSE_THEMES = {
    cyber_aqua: { label: "Cyber Aqua", bg: "linear-gradient(145deg, #06131a, #0e2a36)", accent: "#38bdf8" },
    obsidian_gold: { label: "Obsidian Gold", bg: "linear-gradient(145deg, #0f0d0a, #271e12)", accent: "#f59e0b" },
    royal_amethyst: { label: "Royal Amethyst", bg: "linear-gradient(145deg, #13091f, #291345)", accent: "#c084fc" },
    emerald_horizon: { label: "Emerald Horizon", bg: "linear-gradient(145deg, #051711, #0c3326)", accent: "#34d399" },
    solar_crimson: { label: "Solar Crimson", bg: "linear-gradient(145deg, #1a080c, #38111b)", accent: "#fb7185" }
  };

  const st = document.createElement("style");
  st.textContent = `
    /* 2075 Spatial Field Stream */
    .u75-shell { display: flex; flex-direction: column; gap: 14px; }
    .u75-banner {
      padding: 16px 18px; border-radius: 22px;
      background: linear-gradient(135deg, var(--accent-soft), rgba(56, 189, 248, 0.14));
      border: 1px solid var(--out-border);
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
    }
    .u75-top-switch {
      display: grid; grid-template-columns: 1fr 1fr; gap: 6px;
      padding: 5px; border-radius: 16px; background: rgba(128,128,128,0.08); border: 1px solid var(--border);
    }
    .u75-seg-btn {
      padding: 9px 10px; border-radius: 12px; border: 0; background: transparent;
      color: var(--text); font-size: 12.5px; font-weight: 800; transition: all 0.2s ease;
    }
    .u75-seg-btn.active {
      background: var(--panel); color: var(--accent);
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.08);
    }
    .u75-affinity-bar { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; }
    .u75-chip {
      padding: 6px 12px; border-radius: 999px; border: 1px solid var(--border);
      background: var(--panel); color: var(--text); font-size: 11.5px; font-weight: 700; white-space: nowrap;
    }
    .u75-chip.active { background: var(--accent); color: #fff; border-color: var(--accent); }

    /* Spatial Post Card */
    .u75-post {
      padding: 16px; border-radius: 22px; background: var(--panel);
      border: 1px solid var(--border); display: flex; flex-direction: column; gap: 12px;
      box-shadow: 0 8px 26px rgba(15, 23, 42, 0.05);
      transition: transform 0.2s ease, border-color 0.2s;
    }
    .u75-post:hover { border-color: var(--accent); }
    .u75-resonance {
      font-size: 10.5px; font-weight: 800; padding: 3px 9px; border-radius: 999px;
      background: rgba(37, 211, 102, 0.14); color: #16a34a; letter-spacing: 0.3px;
    }
    body.dark-mode .u75-resonance { color: #4ade80; }
    .u75-role-badge {
      font-size: 10px; font-weight: 800; padding: 2px 8px; border-radius: 999px;
      text-transform: uppercase; letter-spacing: 0.4px;
    }
    .u75-role-owner { background: linear-gradient(135deg, #f59e0b, #ea580c); color: #fff; }
    .u75-role-sub { background: linear-gradient(135deg, #38bdf8, #6366f1); color: #fff; }
    .u75-role-citizen { background: rgba(128,128,128,0.14); color: var(--muted); }

    /* Reel (9:16) & Cinema (16:9) Media Containers */
    .u75-media-reel {
      width: 100%; max-height: 440px; aspect-ratio: 9 / 16; border-radius: 18px;
      overflow: hidden; background: #05080c; margin: 0 auto;
    }
    .u75-media-cinema {
      width: 100%; aspect-ratio: 16 / 9; border-radius: 18px;
      overflow: hidden; background: #05080c;
    }
    .u75-media-reel video, .u75-media-cinema video, .u75-media-cinema iframe, .u75-media-img {
      width: 100%; height: 100%; object-fit: cover; border: 0; border-radius: 18px; display: block;
    }
    .u75-portal-btn {
      width: 100%; padding: 11px 16px; border-radius: 15px;
      border: 1px solid var(--out-border);
      background: linear-gradient(135deg, var(--accent-soft), rgba(56, 189, 248, 0.16));
      color: var(--text); font-weight: 800; font-size: 13px;
      display: flex; align-items: center; justify-content: space-between;
      transition: transform 0.18s ease, box-shadow 0.2s;
    }
    .u75-portal-btn:hover { transform: translateY(-1px); box-shadow: 0 8px 22px rgba(56, 161, 182, 0.18); }
    .u75-actions {
      display: flex; align-items: center; justify-content: space-between; gap: 6px;
      padding-top: 8px; border-top: 1px solid var(--border);
    }
    .u75-act-btn {
      flex: 1; padding: 7px 6px; border-radius: 11px; border: 0; background: transparent;
      color: var(--muted); font-size: 12px; font-weight: 750; display: inline-flex;
      align-items: center; justify-content: center; gap: 5px;
    }
    .u75-act-btn:hover { background: var(--accent-soft); color: var(--text); }

    /* Fullscreen VIP Universe World Modal & Composer Modal */
    #u75-universe-modal, #u75-composer-modal, #u75-launch-modal {
      display: none; position: fixed; inset: 0; z-index: 3550;
      background: rgba(6, 10, 16, 0.72); backdrop-filter: blur(18px);
      align-items: center; justify-content: center; padding: 14px;
    }
    #u75-universe-modal.open, #u75-composer-modal.open, #u75-launch-modal.open { display: flex; }
    .u75-world-shell {
      width: min(820px, 100%); height: min(90dvh, 800px); border-radius: 28px;
      background: var(--bg); border: 1px solid rgba(255,255,255,0.16);
      box-shadow: 0 28px 70px rgba(0,0,0,0.5); display: flex; flex-direction: column; overflow: hidden;
    }
    .u75-world-hero {
      padding: 20px 22px; color: #fff; display: flex; flex-direction: column; gap: 10px;
    }
    .u75-live-pulse {
      display: inline-flex; align-items: center; gap: 6px; padding: 4px 11px; border-radius: 999px;
      background: #ef4444; color: #fff; font-size: 11px; font-weight: 800; letter-spacing: 0.4px;
    }
    .u75-early-tag {
      display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border-radius: 999px;
      background: rgba(245, 158, 11, 0.16); color: #f59e0b; font-size: 11px; font-weight: 800;
    }
    body.dark-mode .u75-world-shell { background: #0b1218 !important; }
  `;
  document.head.appendChild(st);
  const NICHES = ["All", "AI & Future", "Marketing & Funnels", "Tech & Software", "Business & Wealth", "Design & Creative", "Mindset"];
  let uState = {
    universes: [],
    myMemberships: [],
    publicPosts: [],
    viewMode: "field", // 'field' | 'universes'
    selectedNiche: localStorage.getItem("sm_neural_niche") || "All"
  };

  function getStoredUid() {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("sb-") && k.endsWith("-auth-token")) {
        try { const p = JSON.parse(localStorage.getItem(k)); if (p?.user?.id) return p.user.id; } catch (_) {}
      }
    }
    return window.me?.id || "";
  }

  document.addEventListener("click", e => {
    if (e.target.closest('.glass-nav-btn[data-tab="universe"]')) loadUniverseHub();
  });

  async function loadUniverseHub() {
    const panel = $("tab-panel-universe");
    if (!panel) return;
    panel.innerHTML = `<div style="text-align:center;padding:42px;color:var(--muted);">Synchronizing Neural Field...</div>`;
    try {
      const data = await window.api("/api/universe/discover");
      uState.universes = data.universes || [];
      uState.myMemberships = data.myMemberships || [];
      uState.publicPosts = data.publicPosts || [];
      renderUniverseHub();
    } catch (err) {
      panel.innerHTML = `<div style="padding:20px;color:#ef4444;font-weight:700;">${err.message}</div>`;
    }
  }

  function computeResonanceScore(post) {
    const cat = post.universe?.category || post.tag || "";
    const pref = localStorage.getItem("sm_neural_niche") || "All";
    let score = 84 + ((post.sparks_count || 0) * 2) + ((post.reposts_count || 0) * 3);
    if (pref !== "All" && cat.toLowerCase().includes(pref.toLowerCase())) score += 9;
    return Math.min(99, score);
  }

  function renderRoleBadge(role) {
    if (role === "owner") return `<span class="u75-role-badge u75-role-owner">👑 Architect</span>`;
    if (role === "sub_creator") return `<span class="u75-role-badge u75-role-sub">⚡ Sub-Creator</span>`;
    return `<span class="u75-role-badge u75-role-citizen">🌟 Citizen</span>`;
  }

  function renderPostMedia(p) {
    if (!p.media_url) return "";
    if (p.media_type === "reel") {
      return `<div class="u75-media-reel"><video src="${p.media_url}" controls playsinline loop></video></div>`;
    }
    if (p.media_type === "video") {
      const yt = p.media_url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/);
      if (yt) return `<div class="u75-media-cinema"><iframe src="https://youtube.com{yt[1]}" allowfullscreen></iframe></div>`;
      return `<div class="u75-media-cinema"><video src="${p.media_url}" controls playsinline></video></div>`;
    }
    return `<img class="u75-media-img" src="${p.media_url}" alt="">`;
  }

  function renderUniverseHub() {
    const panel = $("tab-panel-universe");
    if (!panel) return;

    panel.innerHTML = `
      <div class="u75-shell">
        <div class="u75-banner">
          <div>
            <div style="font-weight:850;font-size:16px;">🌌 Universe &amp; Field</div>
            <div style="font-size:11.5px;color:var(--muted);">2075 Spatial Discovery &amp; VIP Creator Worlds</div>
          </div>
          <div style="display:flex;gap:6px;">
            <button type="button" id="u75-new-post-btn" class="secondary-btn" style="border-radius:999px;padding:7px 12px;font-size:12px;">+ Drop</button>
            <button type="button" id="u75-launch-univ-btn" class="primary-btn" style="border-radius:999px;padding:7px 12px;font-size:12px;">+ Universe</button>
          </div>
        </div>

        <div class="u75-top-switch">
          <button type="button" class="u75-seg-btn ${uState.viewMode === "field" ? "active" : ""}" id="u75-sw-field">⚡ Public Field Stream</button>
          <button type="button" class="u75-seg-btn ${uState.viewMode === "universes" ? "active" : ""}" id="u75-sw-univ">🪐 VIP Universes (${uState.universes.length})</button>
        </div>

        <div class="u75-affinity-bar">
          ${NICHES.map(n => `<button type="button" class="u75-chip ${uState.selectedNiche === n ? "active" : ""}" data-niche="${n}">${n}</button>`).join("")}
        </div>

        <div id="u75-stream-container" style="display:flex;flex-direction:column;gap:12px;"></div>
      </div>
    `;

    $("u75-sw-field").onclick = () => { uState.viewMode = "field"; renderUniverseHub(); };
    $("u75-sw-univ").onclick = () => { uState.viewMode = "universes"; renderUniverseHub(); };
    $("u75-launch-univ-btn").onclick = () => $("u75-launch-modal").classList.add("open");
    $("u75-new-post-btn").onclick = () => openFieldComposer("public_field", null);

    panel.querySelectorAll("[data-niche]").forEach(btn => {
      btn.onclick = () => {
        uState.selectedNiche = btn.dataset.niche;
        localStorage.setItem("sm_neural_niche", uState.selectedNiche);
        renderUniverseHub();
      };
    });

    const box = $("u75-stream-container");
    if (uState.viewMode === "universes") {
      renderUniversesDirectory(box);
    } else {
      renderPublicFieldFeed(box);
    }
  }

  function renderPublicFieldFeed(box) {
    const posts = (uState.publicPosts || []).filter(p => {
      if (uState.selectedNiche === "All") return true;
      const cat = p.universe?.category || p.tag || "";
      return cat.toLowerCase().includes(uState.selectedNiche.toLowerCase());
    });

    if (!posts.length) {
      box.innerHTML = `<div class="u75-post" style="text-align:center;padding:32px;color:var(--muted);font-size:13px;">No drops in this niche yet. Tap <b>+ Universe</b> to claim your Universe or <b>+ Drop</b> to publish the first Reel, Video, or Insight!</div>`;
      return;
    }

    posts.forEach(p => {
      const card = document.createElement("div");
      card.className = "u75-post";
      const matchPct = computeResonanceScore(p);
      const portalLabel = p.portal_cta || (p.universe ? `Enter ${p.universe.name} Universe` : "");

      card.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div style="display:flex;align-items:center;gap:9px;min-width:0;">
            <img src="${p.author_avatar || DEFAULT_AVATAR}" style="width:36px;height:36px;border-radius:50%;object-fit:cover;">
            <div style="min-width:0;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <strong style="font-size:14px;">${p.author_name || "Creator"}</strong>
                ${renderRoleBadge(p.author_role)}
              </div>
              <div style="font-size:11.5px;color:var(--muted);">${p.universe?.name || "Public Field"} · ${new Date(p.created_at).toLocaleDateString()}</div>
            </div>
          </div>
          <span class="u75-resonance">${matchPct}% Match</span>
        </div>

        ${p.content ? `<div style="font-size:14.5px;line-height:1.6;">${p.content}</div>` : ""}
        ${renderPostMedia(p)}

        ${portalLabel && p.field_id ? `
          <button type="button" class="u75-portal-btn" data-portal-id="${p.field_id}">
            <span>🪐 ${portalLabel}</span>
            <span>Enter VIP →</span>
          </button>
        ` : ""}

        <div class="u75-actions">
          <button type="button" class="u75-act-btn" data-spark="${p.id}">⚡ Spark (${p.sparks_count || 0})</button>
          <button type="button" class="u75-act-btn" data-comment="${p.id}">💬 Discuss</button>
          <button type="button" class="u75-act-btn" data-repost="${p.id}">🔁 Amplify (${p.reposts_count || 0})</button>
        </div>
        <div id="u75-comments-${p.id}" style="display:none;flex-direction:column;gap:8px;padding-top:8px;"></div>
      `;

      const portalBtn = card.querySelector("[data-portal-id]");
      if (portalBtn) portalBtn.onclick = () => enterVipUniverse(portalBtn.dataset.portalId);

      wirePostInteractions(card, p);
      box.appendChild(card);
    });
  }
  function renderUniversesDirectory(box) {
    const joinedMap = new Map((uState.myMemberships || []).map(m => [m.field_id, m.role]));
    const filtered = (uState.universes || []).filter(u =>
      uState.selectedNiche === "All" || (u.category || "").toLowerCase().includes(uState.selectedNiche.toLowerCase())
    );

    if (!filtered.length) {
      box.innerHTML = `<div class="u75-post" style="text-align:center;padding:32px;color:var(--muted);font-size:13px;">No Universes in this category yet. Tap <b>+ Universe</b> above to create yours!</div>`;
      return;
    }

    filtered.forEach(u => {
      const theme = UNIVERSE_THEMES[u.theme_preset] || UNIVERSE_THEMES.cyber_aqua;
      const myRole = joinedMap.get(u.id);
      const card = document.createElement("div");
      card.className = "u75-post";
      card.style.borderColor = theme.accent;
      card.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span class="u75-chip" style="border-color:${theme.accent};color:${theme.accent};">${u.category || "Universe"}</span>
          ${u.is_live ? `<span class="u75-live-pulse">● LIVE NOW</span>` : `<span style="font-size:11.5px;color:var(--muted);">👥 ${u.member_count || 1} Citizens</span>`}
        </div>
        <div>
          <div style="font-weight:850;font-size:16px;">🪐 ${u.name}</div>
          <div style="font-size:12.5px;color:var(--muted);margin-top:3px;">${u.tagline || "Exclusive creator world & VIP inner circle"}</div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span style="font-size:12px;font-weight:800;color:${theme.accent};">${u.price_label || "Open VIP Access"}</span>
          <button type="button" class="primary-btn" style="padding:8px 16px;font-size:12.5px;background:${theme.accent};" data-open-univ="${u.id}">
            ${myRole ? "Enter Universe ›" : "Join VIP Universe ›"}
          </button>
        </div>
      `;
      card.querySelector("[data-open-univ]").onclick = async () => {
        if (!myRole) {
          await window.api(`/api/fields/${u.id}/join`, { method: "POST" });
        }
        enterVipUniverse(u.id);
      };
      box.appendChild(card);
    });
  }

  function wirePostInteractions(card, p) {
    const sparkBtn = card.querySelector("[data-spark]");
    if (sparkBtn) {
      sparkBtn.onclick = async () => {
        const res = await window.api(`/api/field-posts/${p.id}/engage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "spark" })
        });
        sparkBtn.textContent = `⚡ Spark (${res.sparks_count})`;
      };
    }

    const repBtn = card.querySelector("[data-repost]");
    if (repBtn) {
      repBtn.onclick = async () => {
        const res = await window.api(`/api/field-posts/${p.id}/engage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "repost" })
        });
        repBtn.textContent = `🔁 Amplify (${res.reposts_count})`;
      };
    }

    const comBtn = card.querySelector("[data-comment]");
    const comBox = $(`u75-comments-${p.id}`);
    if (comBtn && comBox) {
      comBtn.onclick = async () => {
        const isOpen = comBox.style.display === "flex";
        comBox.style.display = isOpen ? "none" : "flex";
        if (isOpen) return;
        comBox.innerHTML = `<div style="font-size:12px;color:var(--muted);">Loading discussion...</div>`;
        const comments = await window.api(`/api/field-posts/${p.id}/comments`);
        comBox.innerHTML = `
          ${comments.map(c => `<div style="padding:8px 12px;border-radius:12px;background:rgba(128,128,128,0.08);font-size:12.5px;"><b>${c.author_name}:</b> ${c.content}</div>`).join("")}
          <div style="display:flex;gap:6px;">
            <input class="field-input" style="padding:7px 10px;font-size:12.5px;" placeholder="Add to discussion...">
            <button type="button" class="primary-btn" style="padding:7px 12px;font-size:12px;">Send</button>
          </div>
        `;
        const inp = comBox.querySelector("input");
        comBox.querySelector("button").onclick = async () => {
          if (!inp.value.trim()) return;
          await window.api(`/api/field-posts/${p.id}/comments`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content: inp.value.trim(), author_name: window.myProfile?.display_name || "Explorer" })
          });
          comBox.style.display = "none";
          comBtn.click();
        };
      };
    }
  }

  // Launch New VIP Universe Modal
  const launchModal = document.createElement("div");
  launchModal.id = "u75-launch-modal";
  launchModal.innerHTML = `
    <div style="width:min(440px,100%);border-radius:26px;background:var(--panel);border:1px solid var(--border);padding:24px;display:flex;flex-direction:column;gap:14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 style="margin:0;">🪐 Launch Your Bespoke Universe</h3>
        <button type="button" id="u75-l-close" class="pill-btn">✕</button>
      </div>
      <div>
        <label style="font-size:12px;font-weight:700;">Universe Name *</label>
        <input id="u75-l-name" class="field-input" placeholder="e.g. Apex AI & Funnel Empire">
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div>
          <label style="font-size:12px;font-weight:700;">Primary Niche</label>
          <select id="u75-l-cat" class="field-select">
            ${NICHES.filter(n => n !== "All").map(n => `<option value="${n}">${n}</option>`).join("")}
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;">World Glass Theme</label>
          <select id="u75-l-theme" class="field-select">
            ${Object.entries(UNIVERSE_THEMES).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join("")}
          </select>
        </div>
      </div>
      <div>
        <label style="font-size:12px;font-weight:700;">Tagline &amp; VIP Promise</label>
        <input id="u75-l-tag" class="field-input" placeholder="What VIP citizens gain inside your world...">
      </div>
      <div class="setting-tile">
        <div>
          <div style="font-weight:750;">💎 Paid Subscription Universe</div>
          <div style="font-size:12px;color:var(--muted);">Monetize your inner circle &amp; early-access drops</div>
        </div>
        <input type="checkbox" id="u75-l-paid">
      </div>
      <input id="u75-l-price" class="field-input" style="display:none;" placeholder="Subscription Price Label (e.g. $29/mo or ₦15,000/mo)">
      <button type="button" id="u75-l-submit" class="primary-btn" style="width:100%;">Ignite Universe 🚀</button>
    </div>
  `;
  document.body.appendChild(launchModal);
  $("u75-l-close").onclick = () => launchModal.classList.remove("open");
  $("u75-l-paid").onchange = e => { $("u75-l-price").style.display = e.target.checked ? "block" : "none"; };
  $("u75-l-submit").onclick = async () => {
    const name = $("u75-l-name").value.trim();
    if (!name) return alert("Enter your Universe name.");
    const themeKey = $("u75-l-theme").value;
    const created = await window.api("/api/fields", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        category: $("u75-l-cat").value,
        theme_preset: themeKey,
        accent_color: UNIVERSE_THEMES[themeKey]?.accent || "#38bdf8",
        tagline: $("u75-l-tag").value.trim(),
        is_paid: $("u75-l-paid").checked,
        price_label: $("u75-l-price").value.trim() || "$19/mo VIP"
      })
    });
    launchModal.classList.remove("open");
    await loadUniverseHub();
    enterVipUniverse(created.id);
  };
  // Multi-Format Drop Composer (Text, Image, 9:16 Reel, 16:9 Cinema Video, Portal CTA & Early Access)
  const compModal = document.createElement("div");
  compModal.id = "u75-composer-modal";
  compModal.innerHTML = `
    <div style="width:min(460px,100%);border-radius:26px;background:var(--panel);border:1px solid var(--border);padding:24px;display:flex;flex-direction:column;gap:12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 style="margin:0;" id="u75-c-title">⚡ Publish Drop</h3>
        <button type="button" id="u75-c-close" class="pill-btn">✕</button>
      </div>
      <div id="u75-c-univ-row">
        <label style="font-size:12px;font-weight:700;">Link to Your Universe (Optional)</label>
        <select id="u75-c-univ-sel" class="field-select"></select>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <select id="u75-c-type" class="field-select">
          <option value="text">✍️ Spatial Text Drop</option>
          <option value="image">🖼️ High-Res Image</option>
          <option value="reel">📱 Vertical Reel (9:16)</option>
          <option value="video">🎬 Cinema Video (16:9)</option>
        </select>
        <button type="button" id="u75-c-up-btn" class="secondary-btn">⬆️ Upload Media</button>
        <input type="file" id="u75-c-file" accept="image/*,video/*" hidden>
      </div>
      <input id="u75-c-media-url" class="field-input" placeholder="Media URL (auto-filled on upload or paste YouTube link)">
      <textarea id="u75-c-body" class="field-textarea" rows="3" placeholder="Share your insight, story, or announcement..."></textarea>
      <input id="u75-c-cta" class="field-input" placeholder="Optional Portal Button Text (e.g. Enter My VIP Universe →)">
      <div class="setting-tile" id="u75-c-early-row" style="display:none;">
        <div>
          <div style="font-weight:700;">⏳ VIP Early-Access Drop</div>
          <div style="font-size:11.5px;color:var(--muted);">Exclusive to Universe members before public release</div>
        </div>
        <input type="checkbox" id="u75-c-early">
      </div>
      <button type="button" id="u75-c-submit" class="primary-btn" style="width:100%;">Broadcast Drop ➤</button>
    </div>
  `;
  document.body.appendChild(compModal);
  $("u75-c-close").onclick = () => compModal.classList.remove("open");
  $("u75-c-up-btn").onclick = () => $("u75-c-file").click();
  $("u75-c-file").onchange = async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    $("u75-c-up-btn").textContent = "Uploading...";
    try {
      const fd = new FormData();
      fd.append("media", file);
      const up = await window.api("/api/upload", { method: "POST", body: fd });
      $("u75-c-media-url").value = up.url || up.mediaUrl || "";
      if (file.type.startsWith("video/") && $("u75-c-type").value === "text") $("u75-c-type").value = "reel";
      if (file.type.startsWith("image/")) $("u75-c-type").value = "image";
    } finally {
      $("u75-c-up-btn").textContent = "⬆️ Upload Media";
    }
  };

  let composerContext = { scope: "public_field", fixedFieldId: null, onDone: null };
  function openFieldComposer(scope, fixedFieldId = null, onDone = null, role = "owner") {
    composerContext = { scope, fixedFieldId, onDone };
    $("u75-c-title").textContent = scope === "vip_universe" ? "🪐 Post Inside VIP Universe" : "⚡ Drop to Public Field";
    $("u75-c-univ-row").style.display = fixedFieldId ? "none" : "block";
    $("u75-c-early-row").style.display = scope === "vip_universe" && ["owner", "sub_creator"].includes(role) ? "flex" : "none";
    $("u75-c-cta").style.display = scope === "public_field" ? "block" : "none";

    // Restrict ordinary citizens inside VIP Universe to Text & Image only
    const typeSel = $("u75-c-type");
    [...typeSel.options].forEach(opt => {
      opt.disabled = scope === "vip_universe" && role === "citizen" && ["reel", "video"].includes(opt.value);
    });
    if (scope === "vip_universe" && role === "citizen") typeSel.value = "text";

    if (!fixedFieldId) {
      const sel = $("u75-c-univ-sel");
      sel.innerHTML = uState.universes.map(u => `<option value="${u.id}">${u.name}</option>`).join("");
    }
    compModal.classList.add("open");
  }

  $("u75-c-submit").onclick = async () => {
    const targetFieldId = composerContext.fixedFieldId || $("u75-c-univ-sel").value;
    if (!targetFieldId) return alert("Please launch or select a Universe first!");
    const btn = $("u75-c-submit");
    btn.disabled = true; btn.textContent = "Broadcasting...";
    try {
      await window.api(`/api/fields/${targetFieldId}/posts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scope: composerContext.scope,
          media_type: $("u75-c-type").value,
          media_url: $("u75-c-media-url").value.trim(),
          content: $("u75-c-body").value.trim(),
          portal_cta: $("u75-c-cta").value.trim(),
          is_early_access: $("u75-c-early").checked,
          author_name: window.myProfile?.display_name || "Explorer",
          author_avatar: window.myProfile?.avatar_url || ""
        })
      });
      compModal.classList.remove("open");
      $("u75-c-body").value = "";
      $("u75-c-media-url").value = "";
      if (composerContext.onDone) composerContext.onDone();
      else loadUniverseHub();
    } catch (err) {
      alert(err.message);
    } finally {
      btn.disabled = false; btn.textContent = "Broadcast Drop ➤";
    }
  };

  // Fullscreen Bespoke VIP Universe World Modal
  const worldModal = document.createElement("div");
  worldModal.id = "u75-universe-modal";
  worldModal.innerHTML = `<div class="u75-world-shell" id="u75-world-shell"></div>`;
  document.body.appendChild(worldModal);
  worldModal.onclick = e => { if (e.target === worldModal) worldModal.classList.remove("open"); };

  async function enterVipUniverse(fieldId) {
    const shell = $("u75-world-shell");
    shell.innerHTML = `<div style="margin:auto;color:#fff;">Entering Universe...</div>`;
    worldModal.classList.add("open");

    try {
      const data = await window.api(`/api/fields/${fieldId}/room`);
      const { field, myRole, posts, members } = data;
      const theme = UNIVERSE_THEMES[field.theme_preset] || UNIVERSE_THEMES.cyber_aqua;
      const isOwner = myRole === "owner";
      let worldTab = "vip_feed";

      function renderWorld() {
        shell.innerHTML = `
          <div class="u75-world-hero" style="background:${theme.bg};">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <div style="display:flex;align-items:center;gap:8px;">
                <span style="font-size:11px;font-weight:800;padding:3px 10px;border-radius:999px;background:rgba(255,255,255,0.14);">${field.category}</span>
                ${field.is_live ? `<span class="u75-live-pulse">● LIVE: ${field.live_title || "VIP Broadcast"}</span>` : ""}
              </div>
              <button type="button" id="u75-w-close" class="pill-btn" style="color:#fff;">✕</button>
            </div>
            <div>
              <h2 style="margin:0;font-size:22px;">🪐 ${field.name}</h2>
              <div style="font-size:13px;opacity:0.85;margin-top:3px;">${field.tagline || "Exclusive VIP Creator Universe"}</div>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
              <div style="display:flex;gap:6px;">
                <button type="button" class="u75-chip ${worldTab === "vip_feed" ? "active" : ""}" id="u75-wt-feed">✨ VIP World (${posts.length})</button>
                <button type="button" class="u75-chip ${worldTab === "citizens" ? "active" : ""}" id="u75-wt-cit">👥 Hierarchy (${members.length})</button>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${isOwner ? `<button type="button" id="u75-w-live-btn" class="u75-chip" style="background:#ef4444;color:#fff;border:0;">${field.is_live ? "⏹ End Live" : "🔴 Go Live"}</button>` : ""}
                ${isOwner ? `<button type="button" id="u75-w-theme-btn" class="u75-chip">🎨 Theme</button>` : ""}
                <button type="button" id="u75-w-post-btn" class="primary-btn" style="padding:6px 14px;font-size:12px;background:${theme.accent};">+ Post in Universe</button>
              </div>
            </div>
          </div>
          <div style="flex:1;overflow-y:auto;padding:18px 20px;display:flex;flex-direction:column;gap:14px;" id="u75-w-body"></div>
        `;

        $("u75-w-close").onclick = () => worldModal.classList.remove("open");
        $("u75-wt-feed").onclick = () => { worldTab = "vip_feed"; renderWorld(); };
        $("u75-wt-cit").onclick = () => { worldTab = "citizens"; renderWorld(); };
        $("u75-w-post-btn").onclick = () => openFieldComposer("vip_universe", field.id, () => enterVipUniverse(field.id), myRole || "citizen");

        if ($("u75-w-live-btn")) {
          $("u75-w-live-btn").onclick = async () => {
            const nextLive = !field.is_live;
            const liveTitle = nextLive ? (prompt("Live Session Topic:", "VIP Q&A & Inner Circle Live") || "VIP Live") : "";
            await window.api(`/api/fields/${field.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ is_live: nextLive, live_title: liveTitle })
            });
            enterVipUniverse(field.id);
          };
        }

        if ($("u75-w-theme-btn")) {
          $("u75-w-theme-btn").onclick = async () => {
            const keys = Object.keys(UNIVERSE_THEMES);
            const nextKey = keys[(keys.indexOf(field.theme_preset) + 1) % keys.length];
            await window.api(`/api/fields/${field.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ theme_preset: nextKey, accent_color: UNIVERSE_THEMES[nextKey].accent })
            });
            enterVipUniverse(field.id);
          };
        }

        const body = $("u75-w-body");
        if (worldTab === "vip_feed") {
          if (!posts.length) {
            body.innerHTML = `<div class="u75-post" style="text-align:center;padding:34px;color:var(--muted);">Welcome to <b>${field.name}</b>! Tap <b>+ Post in Universe</b> above to publish your first VIP drop.</div>`;
            return;
          }
          posts.forEach(p => {
            const card = document.createElement("div");
            card.className = "u75-post";
            const earlyBadge = p.is_early_access ? `<span class="u75-early-tag">⏳ Early Access Drop</span>` : "";
            const bodyText = p.content ? `<div style="font-size:14.5px;line-height:1.6;">${p.content}</div>` : "";
            card.innerHTML = `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <div style="display:flex;align-items:center;gap:9px;">
                  <img src="${p.author_avatar || DEFAULT_AVATAR}" style="width:34px;height:34px;border-radius:50%;object-fit:cover;">
                  <div>
                    <div style="display:flex;align-items:center;gap:6px;">
                      <strong style="font-size:13.5px;">${p.author_name || "Member"}</strong>
                      ${renderRoleBadge(p.author_role)}
                    </div>
                    <div style="font-size:11px;color:var(--muted);">${new Date(p.created_at).toLocaleString()}</div>
                  </div>
                </div>
                ${earlyBadge}
              </div>
              ${bodyText}
              ${renderPostMedia(p)}
              <div class="u75-actions">
                <button type="button" class="u75-act-btn" data-spark="${p.id}">⚡ Spark (${p.sparks_count || 0})</button>
                <button type="button" class="u75-act-btn" data-comment="${p.id}">💬 Discuss</button>
                <button type="button" class="u75-act-btn" data-repost="${p.id}">🔁 Amplify (${p.reposts_count || 0})</button>
              </div>
              <div id="u75-comments-${p.id}" style="display:none;flex-direction:column;gap:8px;padding-top:8px;"></div>
            `;
            wirePostInteractions(card, p);
            body.appendChild(card);
          });
        } else {
          const myUid = getStoredUid();
          members.forEach(m => {
            const row = document.createElement("div");
            row.className = "u75-post";
            row.style.flexDirection = "row";
            row.style.alignItems = "center";
            row.style.justifyContent = "space-between";
            const isSelf = m.id === myUid;
            const promBtnHtml = (isOwner && !isSelf && m.role !== "owner")
              ? `<button type="button" class="secondary-btn" style="padding:6px 10px;font-size:11.5px;" data-prom-sub="${m.id}">${m.role === "sub_creator" ? "Demote" : "⚡ Sub-Creator"}</button>`
              : "";
            const dmBtnHtml = (!isSelf && m.allow_field_dm)
              ? `<button type="button" class="primary-btn" style="padding:6px 12px;font-size:11.5px;" data-dm-cit="${m.id}">💬 DM</button>`
              : "";

            row.innerHTML = `
              <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
                <img src="${m.avatar_url || DEFAULT_AVATAR}" style="width:38px;height:38px;border-radius:50%;object-fit:cover;">
                <div style="min-width:0;">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <strong style="font-size:13.5px;">${m.display_name || "Citizen"}</strong>
                    ${renderRoleBadge(m.role)}
                  </div>
                  <div style="font-size:11.5px;color:var(--muted);">${m.allow_field_dm ? "💬 Field DMs Open" : "🔒 Field DMs Locked"}</div>
                </div>
              </div>
              <div style="display:flex;gap:6px;align-items:center;">${promBtnHtml}${dmBtnHtml}</div>
            `;

            if (row.querySelector("[data-prom-sub]")) {
              row.querySelector("[data-prom-sub]").onclick = async () => {
                const nextRole = m.role === "sub_creator" ? "citizen" : "sub_creator";
                await window.api(`/api/fields/${field.id}/members/${m.id}`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ role: nextRole })
                });
                enterVipUniverse(field.id);
              };
            }
            if (row.querySelector("[data-dm-cit]")) {
              row.querySelector("[data-dm-cit]").onclick = async () => {
                const check = await window.api("/api/privacy/can-dm", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ targetUserId: m.id, source: "field" })
                });
                if (!check.allowed) return alert(`${m.display_name} has restricted direct messages from Fields.`);
                worldModal.classList.remove("open");
                document.querySelector('.glass-nav-btn[data-tab="chat"]')?.click();
                if (typeof window.openDirectChat === "function") window.openDirectChat(m);
              };
            }
            body.appendChild(row);
          });
        }
      }

      renderWorld();
    } catch (err) {
      shell.innerHTML = `<div style="margin:auto;padding:24px;color:#ef4444;font-weight:700;">${err.message}</div>`;
    }
  }
});
