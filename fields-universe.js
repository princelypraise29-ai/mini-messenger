window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  // Load Lucide Icons dynamically if not already loaded
  if (!window.lucide) {
    const ls = document.createElement("script");
    ls.src = ["https://unpkg", "com/lucide@latest"].join(".");
    ls.onload = () => window.lucide?.createIcons?.();
    document.head.appendChild(ls);
  }
  const refreshIcons = () => { try { window.lucide?.createIcons?.(); } catch (_) {} };

  const DEFAULT_AVATAR = "data:image/svg+xml;utf8," + encodeURIComponent(
    '<svg xmlns="http://w3.org" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="#3B82F6"/><circle cx="40" cy="31" r="14" fill="#fff"/><path d="M16 70c4-14 44-14 48 0" fill="#fff"/></svg>'
  );

  const UNIVERSE_THEMES = {
    cyber_aqua: { label: "Electric Cyan", bg: "linear-gradient(145deg, #05070B, #0D1321 55%, #121A2E)", accent: "#38BDF8" },
    obsidian_gold: { label: "Obsidian Gold", bg: "linear-gradient(145deg, #05070B, #1A140B 55%, #2B2010)", accent: "#F59E0B" },
    royal_amethyst: { label: "Quantum Violet", bg: "linear-gradient(145deg, #05070B, #160D29 55%, #241445)", accent: "#7C3AED" },
    emerald_horizon: { label: "Emerald Matrix", bg: "linear-gradient(145deg, #05070B, #071D16 55%, #0D3326)", accent: "#10B981" },
    solar_crimson: { label: "Solar Crimson", bg: "linear-gradient(145deg, #05070B, #210A11 55%, #38111D)", accent: "#F43F5E" }
  };

  // Inject Holographic Obsidian Glass Design System (Matches Reference HTML)
  const st = document.createElement("style");
  st.textContent = `
    #tab-panel-universe {
      background: radial-gradient(circle at top right, rgba(59,130,246,0.12), transparent 45%),
                  radial-gradient(circle at bottom left, rgba(124,58,237,0.10), transparent 45%),
                  #05070B !important;
      color: #E2E8F0 !important;
    }
    .u-glass-panel {
      background: rgba(13, 19, 33, 0.72);
      backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
      border: 1px solid rgba(255, 255, 255, 0.08);
    }
    .u-glass-card {
      position: relative;
      background: rgba(18, 26, 46, 0.62);
      backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
      border: 1px solid rgba(255, 255, 255, 0.07);
      box-shadow: 0 12px 36px rgba(0, 0, 0, 0.45);
      border-radius: 22px; padding: 18px;
      display: flex; flex-direction: column; gap: 14px;
      transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s;
    }
    .u-glass-card:hover { transform: translateY(-2px); box-shadow: 0 16px 42px rgba(59, 130, 246, 0.16); }
    .u-holo-border::before {
      content: ''; position: absolute; inset: 0; border-radius: inherit; padding: 1px;
      background: linear-gradient(135deg, rgba(59,130,246,0.55), rgba(124,58,237,0.45), rgba(6,182,212,0.55));
      -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
      -webkit-mask-composite: xor; mask-composite: exclude; pointer-events: none;
    }
    .u-gradient-text {
      background: linear-gradient(135deg, #38BDF8 0%, #60A5FA 50%, #A78BFA 100%);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent;
    }
    .u-top-switch {
      display: grid; grid-template-columns: 1fr 1fr; gap: 6px; padding: 5px;
      border-radius: 16px; background: rgba(9, 13, 22, 0.85); border: 1px solid rgba(255,255,255,0.08);
    }
    .u-seg-btn {
      padding: 9px 10px; border-radius: 12px; border: 0; background: transparent;
      color: #94A3B8; font-size: 12.5px; font-weight: 700; display: inline-flex;
      align-items: center; justify-content: center; gap: 6px; transition: all 0.2s;
    }
    .u-seg-btn.active {
      background: linear-gradient(135deg, rgba(59,130,246,0.22), rgba(124,58,237,0.22));
      color: #38BDF8; border: 1px solid rgba(56,189,248,0.35);
    }
    .u-affinity-bar { display: flex; gap: 7px; overflow-x: auto; padding-bottom: 4px; }
    .u-chip {
      padding: 6px 13px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.1);
      background: rgba(18, 26, 46, 0.65); color: #CBD5E1; font-size: 11.5px; font-weight: 600; white-space: nowrap;
    }
    .u-chip.active {
      background: linear-gradient(135deg, #3B82F6, #7C3AED);
      color: #fff; border-color: transparent; box-shadow: 0 4px 16px rgba(59,130,246,0.35);
    }
    .u-resonance {
      font-size: 10.5px; font-weight: 800; padding: 3px 10px; border-radius: 999px;
      background: rgba(6, 182, 212, 0.16); color: #38BDF8; border: 1px solid rgba(56,189,248,0.3);
    }
    .u-role-badge {
      font-size: 10px; font-weight: 800; padding: 2px 8px; border-radius: 999px; text-transform: uppercase;
    }
    .u-role-owner { background: linear-gradient(135deg, #F59E0B, #EA580C); color: #fff; }
    .u-role-sub { background: linear-gradient(135deg, #3B82F6, #7C3AED); color: #fff; }
    .u-role-citizen { background: rgba(255,255,255,0.08); color: #93C5FD; }
    .u-media-reel { width: 100%; max-height: 430px; aspect-ratio: 9/16; border-radius: 16px; overflow: hidden; background: #05070B; }
    .u-media-cinema { width: 100%; aspect-ratio: 16/9; border-radius: 16px; overflow: hidden; background: #05070B; }
    .u-media-reel video, .u-media-cinema video, .u-media-cinema iframe, .u-media-img {
      width: 100%; height: 100%; object-fit: cover; border: 0; border-radius: 16px; display: block;
    }
    .u-portal-btn {
      width: 100%; padding: 12px 16px; border-radius: 14px; border: 1px solid rgba(56,189,248,0.35);
      background: linear-gradient(135deg, rgba(59,130,246,0.2), rgba(124,58,237,0.22));
      color: #E2E8F0; font-weight: 750; font-size: 13px;
      display: flex; align-items: center; justify-content: space-between;
    }
    .u-actions {
      display: flex; align-items: center; justify-content: space-between; gap: 6px;
      padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.07);
    }
    .u-act-btn {
      flex: 1; padding: 8px 6px; border-radius: 11px; border: 0; background: transparent;
      color: #94A3B8; font-size: 12px; font-weight: 650; display: inline-flex;
      align-items: center; justify-content: center; gap: 6px;
    }
    .u-act-btn:hover { background: rgba(59,130,246,0.14); color: #38BDF8; }
    .u-modal-backdrop {
      display: none; position: fixed; inset: 0; z-index: 3550;
      background: rgba(5, 7, 11, 0.82); backdrop-filter: blur(18px);
      align-items: center; justify-content: center; padding: 14px; color: #E2E8F0;
    }
    .u-modal-backdrop.open { display: flex; }
    .u-dark-input {
      width: 100%; padding: 10px 14px; border-radius: 12px;
      background: rgba(9, 13, 22, 0.9); border: 1px solid rgba(255,255,255,0.12);
      color: #E2E8F0; font-size: 13.5px; outline: none;
    }
  `;
  document.head.appendChild(st);
  const NICHES = ["All", "AI & Future", "Marketing & Funnels", "Tech & Software", "Business & Wealth", "Design & Creative", "Mindset"];
  let uState = {
    universes: [],
    myMemberships: [],
    publicPosts: [],
    viewMode: "field",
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
    panel.innerHTML = `<div style="text-align:center;padding:48px;color:#93C5FD;font-weight:600;">Synchronizing Quantum Field...</div>`;
    try {
      const data = await window.api("/api/universe/discover");
      uState.universes = data.universes || [];
      uState.myMemberships = data.myMemberships || [];
      uState.publicPosts = data.publicPosts || [];
      renderUniverseHub();
    } catch (err) {
      panel.innerHTML = `<div style="padding:20px;color:#F43F5E;font-weight:700;">${err.message}</div>`;
    }
  }

  function computeResonanceScore(post) {
    const cat = post.universe?.category || post.tag || "";
    const pref = localStorage.getItem("sm_neural_niche") || "All";
    let score = 86 + ((post.sparks_count || 0) * 2) + ((post.reposts_count || 0) * 3);
    if (pref !== "All" && cat.toLowerCase().includes(pref.toLowerCase())) score += 8;
    return Math.min(99, score);
  }

  function renderRoleBadge(role) {
    if (role === "owner") return `<span class="u-role-badge u-role-owner">Architect</span>`;
    if (role === "sub_creator") return `<span class="u-role-badge u-role-sub">Inner Council</span>`;
    return `<span class="u-role-badge u-role-citizen">Citizen</span>`;
  }

  function renderPostMedia(p) {
    if (!p.media_url) return "";
    if (p.media_type === "reel") {
      return `<div class="u-media-reel"><video src="${p.media_url}" controls playsinline loop></video></div>`;
    }
    if (p.media_type === "video") {
      const yt = p.media_url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/);
      if (yt) return `<div class="u-media-cinema"><iframe src="https://youtube.com{yt[1]}" allowfullscreen></iframe></div>`;
      return `<div class="u-media-cinema"><video src="${p.media_url}" controls playsinline></video></div>`;
    }
    return `<img class="u-media-img" src="${p.media_url}" alt="">`;
  }

  function renderUniverseHub() {
    const panel = $("tab-panel-universe");
    if (!panel) return;

    panel.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <div class="u-glass-card u-holo-border" style="padding:18px;gap:10px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <div>
              <div class="u-gradient-text" style="font-weight:800;font-size:18px;letter-spacing:-0.3px;">SUPER MESSENGER — UNIVERSE</div>
              <div style="font-size:12px;color:#94A3B8;margin-top:2px;">Spatial Discovery Field &amp; Bespoke Creator Worlds</div>
            </div>
            <div style="display:flex;gap:6px;">
              <button type="button" id="u75-new-post-btn" class="u-chip" style="cursor:pointer;">+ Drop</button>
              <button type="button" id="u75-launch-univ-btn" class="u-chip active" style="cursor:pointer;">+ Universe</button>
            </div>
          </div>
        </div>

        <div class="u-top-switch">
          <button type="button" class="u-seg-btn ${uState.viewMode === "field" ? "active" : ""}" id="u75-sw-field">
            <i data-lucide="zap" style="width:15px;height:15px;"></i> Public Field
          </button>
          <button type="button" class="u-seg-btn ${uState.viewMode === "universes" ? "active" : ""}" id="u75-sw-univ">
            <i data-lucide="orbit" style="width:15px;height:15px;"></i> VIP Universes (${uState.universes.length})
          </button>
        </div>

        <div class="u-affinity-bar">
          ${NICHES.map(n => `<button type="button" class="u-chip ${uState.selectedNiche === n ? "active" : ""}" data-niche="${n}">${n}</button>`).join("")}
        </div>

        <div id="u75-stream-container" style="display:flex;flex-direction:column;gap:14px;"></div>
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
    if (uState.viewMode === "universes") renderUniversesDirectory(box);
    else renderPublicFieldFeed(box);
    refreshIcons();
  }

  function renderPublicFieldFeed(box) {
    const posts = (uState.publicPosts || []).filter(p => {
      if (uState.selectedNiche === "All") return true;
      const cat = p.universe?.category || p.tag || "";
      return cat.toLowerCase().includes(uState.selectedNiche.toLowerCase());
    });

    if (!posts.length) {
      box.innerHTML = `<div class="u-glass-card" style="text-align:center;padding:34px;color:#94A3B8;font-size:13px;">No transmissions in this sector yet. Tap <b>+ Universe</b> to ignite your world or <b>+ Drop</b> to broadcast!</div>`;
      return;
    }

    posts.forEach(p => {
      const card = document.createElement("div");
      card.className = "u-glass-card u-holo-border";
      const matchPct = computeResonanceScore(p);
      const portalLabel = p.portal_cta || (p.universe ? `Enter ${p.universe.name}` : "");

      card.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;">
            <img src="${p.author_avatar || DEFAULT_AVATAR}" style="width:38px;height:38px;border-radius:50%;object-fit:cover;border:1px solid rgba(56,189,248,0.4);">
            <div style="min-width:0;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <strong style="font-size:14px;color:#F8FAFC;">${p.author_name || "Creator"}</strong>
                ${renderRoleBadge(p.author_role)}
              </div>
              <div style="font-size:11.5px;color:#94A3B8;">${p.universe?.name || "Public Field"} · ${new Date(p.created_at).toLocaleDateString()}</div>
            </div>
          </div>
          <span class="u-resonance">${matchPct}% Affinity</span>
        </div>

        ${p.content ? `<div style="font-size:14.5px;line-height:1.65;color:#E2E8F0;">${p.content}</div>` : ""}
        ${renderPostMedia(p)}

        ${portalLabel && p.field_id ? `
          <button type="button" class="u-portal-btn" data-portal-id="${p.field_id}">
            <span style="display:inline-flex;align-items:center;gap:7px;"><i data-lucide="orbit" style="width:16px;height:16px;color:#38BDF8;"></i> ${portalLabel}</span>
            <span style="color:#38BDF8;">Enter VIP →</span>
          </button>
        ` : ""}

        <div class="u-actions">
          <button type="button" class="u-act-btn" data-spark="${p.id}"><i data-lucide="zap" style="width:15px;height:15px;"></i> Spark (${p.sparks_count || 0})</button>
          <button type="button" class="u-act-btn" data-comment="${p.id}"><i data-lucide="message-square" style="width:15px;height:15px;"></i> Discuss</button>
          <button type="button" class="u-act-btn" data-repost="${p.id}"><i data-lucide="repeat-2" style="width:15px;height:15px;"></i> Amplify (${p.reposts_count || 0})</button>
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
      box.innerHTML = `<div class="u-glass-card" style="text-align:center;padding:34px;color:#94A3B8;font-size:13px;">No VIP Universes in this sector yet. Tap <b>+ Universe</b> above to create yours!</div>`;
      return;
    }

    filtered.forEach(u => {
      const theme = UNIVERSE_THEMES[u.theme_preset] || UNIVERSE_THEMES.cyber_aqua;
      const myRole = joinedMap.get(u.id);
      const card = document.createElement("div");
      card.className = "u-glass-card u-holo-border";
      card.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span class="u-chip" style="border-color:${theme.accent};color:${theme.accent};">${u.category || "Universe"}</span>
          ${u.is_live ? `<span style="padding:3px 10px;border-radius:999px;background:#EF4444;color:#fff;font-size:11px;font-weight:800;">● LIVE NOW</span>` : `<span style="font-size:11.5px;color:#94A3B8;">${u.member_count || 1} Citizens</span>`}
        </div>
        <div>
          <div class="u-gradient-text" style="font-weight:800;font-size:17px;">${u.name}</div>
          <div style="font-size:12.5px;color:#94A3B8;margin-top:4px;line-height:1.5;">${u.tagline || "Exclusive creator world & VIP inner circle"}</div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:4px;">
          <span style="font-size:12px;font-weight:800;color:${theme.accent};">${u.price_label || "Open VIP Access"}</span>
          <button type="button" class="u-chip active" style="cursor:pointer;padding:8px 16px;" data-open-univ="${u.id}">
            ${myRole ? "Enter Universe →" : "Join VIP Universe →"}
          </button>
        </div>
      `;
      card.querySelector("[data-open-univ]").onclick = async () => {
        if (!myRole) await window.api(`/api/fields/${u.id}/join`, { method: "POST" });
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
        sparkBtn.innerHTML = `<i data-lucide="zap" style="width:15px;height:15px;"></i> Spark (${res.sparks_count})`;
        refreshIcons();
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
        repBtn.innerHTML = `<i data-lucide="repeat-2" style="width:15px;height:15px;"></i> Amplify (${res.reposts_count})`;
        refreshIcons();
      };
    }

    const comBtn = card.querySelector("[data-comment]");
    const comBox = $(`u75-comments-${p.id}`);
    if (comBtn && comBox) {
      comBtn.onclick = async () => {
        const isOpen = comBox.style.display === "flex";
        comBox.style.display = isOpen ? "none" : "flex";
        if (isOpen) return;
        comBox.innerHTML = `<div style="font-size:12px;color:#94A3B8;">Loading discussion...</div>`;
        const comments = await window.api(`/api/field-posts/${p.id}/comments`);
        comBox.innerHTML = `
          ${comments.map(c => `<div style="padding:9px 12px;border-radius:12px;background:rgba(9,13,22,0.8);font-size:12.5px;"><b style="color:#38BDF8;">${c.author_name}:</b> ${c.content}</div>`).join("")}
          <div style="display:flex;gap:6px;">
            <input class="u-dark-input" placeholder="Transmit reply...">
            <button type="button" class="u-chip active" style="cursor:pointer;">Send</button>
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
  launchModal.className = "u-modal-backdrop";
  launchModal.innerHTML = `
    <div class="u-glass-card u-holo-border" style="width:min(450px,100%);background:#0D1321;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 class="u-gradient-text" style="margin:0;font-size:18px;">Ignite Your Bespoke Universe</h3>
        <button type="button" id="u75-l-close" class="u-chip" style="cursor:pointer;">✕</button>
      </div>
      <input id="u75-l-name" class="u-dark-input" placeholder="Universe Name (e.g. Apex AI & Funnel Empire)">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <select id="u75-l-cat" class="u-dark-input">${NICHES.filter(n => n !== "All").map(n => `<option value="${n}">${n}</option>`).join("")}</select>
        <select id="u75-l-theme" class="u-dark-input">${Object.entries(UNIVERSE_THEMES).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join("")}</select>
      </div>
      <input id="u75-l-tag" class="u-dark-input" placeholder="Tagline & VIP Promise...">
      <label style="display:flex;align-items:center;justify-content:space-between;font-size:13px;padding:8px 4px;">
        <span>Paid Subscription Universe</span>
        <input type="checkbox" id="u75-l-paid">
      </label>
      <input id="u75-l-price" class="u-dark-input" style="display:none;" placeholder="Subscription Price (e.g. $29/mo or ₦15,000/mo)">
      <button type="button" id="u75-l-submit" class="u-chip active" style="width:100%;padding:11px;font-size:13.5px;cursor:pointer;">Launch Universe →</button>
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
        accent_color: UNIVERSE_THEMES[themeKey]?.accent || "#38BDF8",
        tagline: $("u75-l-tag").value.trim(),
        is_paid: $("u75-l-paid").checked,
        price_label: $("u75-l-price").value.trim() || "$19/mo VIP"
      })
    });
    launchModal.classList.remove("open");
    await loadUniverseHub();
    enterVipUniverse(created.id);
  };

  // Multi-Format Drop Composer Modal
  const compModal = document.createElement("div");
  compModal.id = "u75-composer-modal";
  compModal.className = "u-modal-backdrop";
  compModal.innerHTML = `
    <div class="u-glass-card u-holo-border" style="width:min(460px,100%);background:#0D1321;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 class="u-gradient-text" style="margin:0;font-size:18px;" id="u75-c-title">Publish Drop</h3>
        <button type="button" id="u75-c-close" class="u-chip" style="cursor:pointer;">✕</button>
      </div>
      <div id="u75-c-univ-row"><select id="u75-c-univ-sel" class="u-dark-input"></select></div>
      <div style="display:grid;grid-template-columns:1fr auto;gap:8px;">
        <select id="u75-c-type" class="u-dark-input">
          <option value="text">Spatial Text Drop</option>
          <option value="image">High-Res Image</option>
          <option value="reel">Vertical Reel (9:16)</option>
          <option value="video">Cinema Video (16:9)</option>
        </select>
        <button type="button" id="u75-c-up-btn" class="u-chip" style="cursor:pointer;">⬆️ Upload</button>
        <input type="file" id="u75-c-file" accept="image/*,video/*" hidden>
      </div>
      <input id="u75-c-media-url" class="u-dark-input" placeholder="Media URL or YouTube link...">
      <textarea id="u75-c-body" class="u-dark-input" rows="3" placeholder="Write your transmission..."></textarea>
      <input id="u75-c-cta" class="u-dark-input" placeholder="Optional Portal Button Text (e.g. Enter My VIP Universe →)">
      <label id="u75-c-early-row" style="display:none;align-items:center;justify-content:space-between;font-size:12.5px;">
        <span>⏳ VIP Early-Access Drop</span>
        <input type="checkbox" id="u75-c-early">
      </label>
      <button type="button" id="u75-c-submit" class="u-chip active" style="width:100%;padding:11px;font-size:13.5px;cursor:pointer;">Broadcast Drop →</button>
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
      $("u75-c-up-btn").textContent = "⬆️ Upload";
    }
  };

  let composerContext = { scope: "public_field", fixedFieldId: null, onDone: null };
  function openFieldComposer(scope, fixedFieldId = null, onDone = null, role = "owner") {
    composerContext = { scope, fixedFieldId, onDone };
    $("u75-c-title").textContent = scope === "vip_universe" ? "Post Inside VIP Universe" : "Drop to Public Field";
    $("u75-c-univ-row").style.display = fixedFieldId ? "none" : "block";
    $("u75-c-early-row").style.display = scope === "vip_universe" && ["owner", "sub_creator"].includes(role) ? "flex" : "none";
    $("u75-c-cta").style.display = scope === "public_field" ? "block" : "none";

    const typeSel = $("u75-c-type");
    [...typeSel.options].forEach(opt => {
      opt.disabled = scope === "vip_universe" && role === "citizen" && ["reel", "video"].includes(opt.value);
    });
    if (scope === "vip_universe" && role === "citizen") typeSel.value = "text";

    if (!fixedFieldId) {
      $("u75-c-univ-sel").innerHTML = uState.universes.map(u => `<option value="${u.id}">${u.name}</option>`).join("");
    }
    compModal.classList.add("open");
  }

  $("u75-c-submit").onclick = async () => {
    const targetFieldId = composerContext.fixedFieldId || $("u75-c-univ-sel").value;
    if (!targetFieldId) return alert("Launch or select a Universe first!");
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
      btn.disabled = false; btn.textContent = "Broadcast Drop →";
    }
  };

  // Fullscreen Bespoke VIP Universe World Modal
  const worldModal = document.createElement("div");
  worldModal.id = "u75-universe-modal";
  worldModal.className = "u-modal-backdrop";
  worldModal.innerHTML = `<div class="u-glass-card u-holo-border" style="width:min(820px,100%);height:min(90dvh,800px);padding:0;overflow:hidden;background:#05070B;" id="u75-world-shell"></div>`;
  document.body.appendChild(worldModal);
  worldModal.onclick = e => { if (e.target === worldModal) worldModal.classList.remove("open"); };

  async function enterVipUniverse(fieldId) {
    const shell = $("u75-world-shell");
    shell.innerHTML = `<div style="margin:auto;color:#93C5FD;">Entering Universe...</div>`;
    worldModal.classList.add("open");

    try {
      const data = await window.api(`/api/fields/${fieldId}/room`);
      const { field, myRole, posts, members } = data;
      const theme = UNIVERSE_THEMES[field.theme_preset] || UNIVERSE_THEMES.cyber_aqua;
      const isOwner = myRole === "owner";
      let worldTab = "vip_feed";
      function renderWorld() {
        const liveBtnHtml = isOwner
          ? `<button type="button" id="u75-w-live-btn" class="u-chip" style="background:#EF4444;color:#fff;border:0;cursor:pointer;">${field.is_live ? "End Live" : "Go Live"}</button>`
          : "";
        const themeBtnHtml = isOwner ? `<button type="button" id="u75-w-theme-btn" class="u-chip" style="cursor:pointer;">Theme</button>` : "";
        const liveBadgeHtml = field.is_live
          ? `<span style="padding:3px 10px;border-radius:999px;background:#EF4444;color:#fff;font-size:11px;font-weight:800;">● LIVE: ${field.live_title || "VIP Stream"}</span>`
          : "";

        shell.innerHTML = `
          <div style="padding:20px 22px;background:${theme.bg};border-bottom:1px solid rgba(255,255,255,0.08);display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <div style="display:flex;align-items:center;gap:8px;">
                <span class="u-chip" style="border-color:${theme.accent};color:${theme.accent};">${field.category}</span>
                ${liveBadgeHtml}
              </div>
              <button type="button" id="u75-w-close" class="u-chip" style="cursor:pointer;">✕</button>
            </div>
            <div>
              <h2 class="u-gradient-text" style="margin:0;font-size:22px;">${field.name}</h2>
              <div style="font-size:13px;color:#94A3B8;margin-top:3px;">${field.tagline || "Exclusive VIP Creator Universe"}</div>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
              <div style="display:flex;gap:6px;">
                <button type="button" class="u-chip ${worldTab === "vip_feed" ? "active" : ""}" id="u75-wt-feed" style="cursor:pointer;">VIP World (${posts.length})</button>
                <button type="button" class="u-chip ${worldTab === "citizens" ? "active" : ""}" id="u75-wt-cit" style="cursor:pointer;">Hierarchy (${members.length})</button>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${liveBtnHtml}
                ${themeBtnHtml}
                <button type="button" id="u75-w-post-btn" class="u-chip active" style="cursor:pointer;">+ Post in Universe</button>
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
            body.innerHTML = `<div class="u-glass-card" style="text-align:center;padding:34px;color:#94A3B8;">Welcome to <b>${field.name}</b>! Tap <b>+ Post in Universe</b> above to publish your first VIP drop.</div>`;
          } else {
            posts.forEach(p => {
              const card = document.createElement("div");
              card.className = "u-glass-card u-holo-border";
              const earlyTag = p.is_early_access ? `<span style="padding:3px 9px;border-radius:999px;background:rgba(245,158,11,0.18);color:#F59E0B;font-size:11px;font-weight:800;">Early Access</span>` : "";
              const contentHtml = p.content ? `<div style="font-size:14.5px;line-height:1.62;color:#E2E8F0;">${p.content}</div>` : "";
              card.innerHTML = `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                  <div style="display:flex;align-items:center;gap:9px;">
                    <img src="${p.author_avatar || DEFAULT_AVATAR}" style="width:34px;height:34px;border-radius:50%;object-fit:cover;">
                    <div>
                      <div style="display:flex;align-items:center;gap:6px;">
                        <strong style="font-size:13.5px;color:#F8FAFC;">${p.author_name || "Member"}</strong>
                        ${renderRoleBadge(p.author_role)}
                      </div>
                      <div style="font-size:11px;color:#94A3B8;">${new Date(p.created_at).toLocaleString()}</div>
                    </div>
                  </div>
                  ${earlyTag}
                </div>
                ${contentHtml}
                ${renderPostMedia(p)}
                <div class="u-actions">
                  <button type="button" class="u-act-btn" data-spark="${p.id}"><i data-lucide="zap" style="width:15px;height:15px;"></i> Spark (${p.sparks_count || 0})</button>
                  <button type="button" class="u-act-btn" data-comment="${p.id}"><i data-lucide="message-square" style="width:15px;height:15px;"></i> Discuss</button>
                  <button type="button" class="u-act-btn" data-repost="${p.id}"><i data-lucide="repeat-2" style="width:15px;height:15px;"></i> Amplify (${p.reposts_count || 0})</button>
                </div>
                <div id="u75-comments-${p.id}" style="display:none;flex-direction:column;gap:8px;padding-top:8px;"></div>
              `;
              wirePostInteractions(card, p);
              body.appendChild(card);
            });
          }
        } else {
          const myUid = getStoredUid();
          members.forEach(m => {
            const row = document.createElement("div");
            row.className = "u-glass-card";
            row.style.flexDirection = "row";
            row.style.alignItems = "center";
            row.style.justifyContent = "space-between";
            const isSelf = m.id === myUid;
            const promBtn = (isOwner && !isSelf && m.role !== "owner")
              ? `<button type="button" class="u-chip" style="cursor:pointer;" data-prom-sub="${m.id}">${m.role === "sub_creator" ? "Demote" : "Make Sub-Creator"}</button>`
              : "";
            const dmBtn = (!isSelf && m.allow_field_dm)
              ? `<button type="button" class="u-chip active" style="cursor:pointer;" data-dm-cit="${m.id}">DM</button>`
              : "";

            row.innerHTML = `
              <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
                <img src="${m.avatar_url || DEFAULT_AVATAR}" style="width:38px;height:38px;border-radius:50%;object-fit:cover;">
                <div style="min-width:0;">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <strong style="font-size:13.5px;color:#F8FAFC;">${m.display_name || "Citizen"}</strong>
                    ${renderRoleBadge(m.role)}
                  </div>
                  <div style="font-size:11.5px;color:#94A3B8;">${m.allow_field_dm ? "Field DMs Open" : "Field DMs Locked"}</div>
                </div>
              </div>
              <div style="display:flex;gap:6px;align-items:center;">${promBtn}${dmBtn}</div>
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
        refreshIcons();
      }

      renderWorld();
    } catch (err) {
      shell.innerHTML = `<div style="margin:auto;padding:24px;color:#F43F5E;font-weight:700;">${err.message}</div>`;
    }
  }
});
