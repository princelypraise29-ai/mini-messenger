window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const SVG_NS = ["http://www", "w3", "org/2000/svg"].join(".");
  const TG_PATTERN = "data:image/svg+xml;utf8," + encodeURIComponent(
    `<svg xmlns="${SVG_NS}" width="120" height="120" viewBox="0 0 120 120" fill="none" stroke="rgba(255,255,255,0.045)" stroke-width="1.2"><circle cx="24" cy="24" r="10"/><path d="M78 18l10 18H68z"/><rect x="18" y="76" width="16" height="16" rx="4"/><path d="M76 84c6-8 16-8 22 0"/><circle cx="60" cy="56" r="4"/></svg>`
  );

  const FALLBACK_AV = "data:image/svg+xml;utf8," + encodeURIComponent(
    `<svg xmlns="${SVG_NS}" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="#1d9bf0"/><circle cx="40" cy="31" r="14" fill="#fff"/><path d="M16 70c4-14 44-14 48 0" fill="#fff"/></svg>`
  );

  const FIELD_WALLPAPERS = {
    teal_serenity: {
      name: "Teal Serenity",
      bg: `url("${TG_PATTERN}"), linear-gradient(160deg, #071921 0%, #0d2b36 52%, #091e28 100%)`,
      card: "rgba(13, 38, 48, 0.65)",
      accent: "#38bdf8",
      text: "#f1f5f9",
      muted: "#94a3b8"
    },
    midnight_aurora: {
      name: "Midnight Aurora",
      bg: `url("${TG_PATTERN}"), linear-gradient(160deg, #060913 0%, #0f172a 55%, #131c33 100%)`,
      card: "rgba(15, 23, 42, 0.70)",
      accent: "#60a5fa",
      text: "#f8fafc",
      muted: "#94a3b8"
    },
    amethyst_silk: {
      name: "Amethyst Silk",
      bg: `url("${TG_PATTERN}"), linear-gradient(160deg, #10081c 0%, #1e1035 55%, #150b26 100%)`,
      card: "rgba(28, 16, 48, 0.68)",
      accent: "#c084fc",
      text: "#faf5ff",
      muted: "#c4b5fd"
    },
    emerald_mist: {
      name: "Emerald Mist",
      bg: `url("${TG_PATTERN}"), linear-gradient(160deg, #051611 0%, #0b2e23 55%, #071f18 100%)`,
      card: "rgba(10, 42, 32, 0.68)",
      accent: "#34d399",
      text: "#ecfdf5",
      muted: "#a7f3d0"
    },
    daylight_pearl: {
      name: "Daylight Pearl",
      bg: `url("${TG_PATTERN}"), linear-gradient(160deg, #eef6f8 0%, #e3eff4 55%, #edf4f7 100%)`,
      card: "rgba(255, 255, 255, 0.86)",
      accent: "#0284c7",
      text: "#0f172a",
      muted: "#475569"
    }
  };

  const st = document.createElement("style");
  st.textContent = `
    /* Remove top white header/search/segments ONLY when Status tab is active */
    body.xf-status-active #sidebar .ios-nav,
    body.xf-status-active #sidebar #segments-bar {
      display: none !important;
    }

    #tab-panel-status {
      padding: 0 0 110px !important;
      min-height: 100dvh;
      transition: background 0.35s ease;
    }

    /* Compact 2x-Smaller WhatsApp Horizontal Status Bar */
    .xf-status-strip {
      display: flex; gap: 8px; overflow-x: auto;
      padding: calc(12px + env(safe-area-inset-top)) 14px 10px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.15);
      scrollbar-width: none;
    }
    .xf-status-strip::-webkit-scrollbar { display: none; }
    .xf-st-card {
      position: relative; width: 76px; height: 110px; border-radius: 14px; flex-shrink: 0;
      overflow: hidden; cursor: pointer; border: 1px solid rgba(255,255,255,0.16);
      background: linear-gradient(145deg, #132a36, #1d3f50);
      display: flex; flex-direction: column; justify-content: space-between; padding: 7px;
      transition: transform 0.16s ease;
    }
    .xf-st-card:active { transform: scale(0.95); }
    .xf-st-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.78; }
    .xf-st-shade {
      position: absolute; inset: 0;
      background: linear-gradient(180deg, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0.74) 100%);
    }
    .xf-st-ring {
      position: relative; z-index: 2; width: 30px; height: 30px; border-radius: 50%;
      padding: 2px; border: 2px solid #25d366; background: #0b141a;
    }
    .xf-st-ring img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }
    .xf-st-plus {
      position: absolute; bottom: -2px; right: -2px; width: 14px; height: 14px;
      border-radius: 50%; background: #25d366; color: #fff; font-size: 11px; font-weight: 900;
      display: grid; place-items: center; border: 1.5px solid #0b141a;
    }
    .xf-st-name {
      position: relative; z-index: 2; font-size: 10.5px; font-weight: 700; color: #fff;
      line-height: 1.15; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }

    /* X-Style Sticky Tabs & Soothing Wallpaper Picker */
    .xf-x-tabs {
      position: sticky; top: 0; z-index: 20;
      display: flex; align-items: center;
      backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
      background: rgba(8, 15, 22, 0.74); border-bottom: 1px solid rgba(148, 163, 184, 0.15);
    }
    .xf-x-tab {
      flex: 1; padding: 12px 6px; border: 0; background: transparent;
      color: inherit; font-size: 13.5px; font-weight: 700; opacity: 0.68;
      position: relative; cursor: pointer;
    }
    .xf-x-tab.active { opacity: 1; font-weight: 800; }
    .xf-x-tab.active::after {
      content: ""; position: absolute; bottom: 0; left: 22%; right: 22%; height: 3px;
      border-radius: 999px; background: var(--xf-accent, #38bdf8);
    }
    .xf-theme-bar {
      display: flex; align-items: center; gap: 6px; overflow-x: auto;
      padding: 8px 14px; border-bottom: 1px solid rgba(148, 163, 184, 0.12);
      scrollbar-width: none;
    }
    .xf-theme-bar::-webkit-scrollbar { display: none; }
    .xf-theme-pill {
      padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;
      border: 1px solid rgba(148,163,184,0.25); background: rgba(255,255,255,0.06);
      color: inherit; white-space: nowrap; cursor: pointer;
    }
    .xf-theme-pill.active {
      background: var(--xf-accent, #38bdf8); color: #041017; border-color: transparent;
    }

    /* X-Style Feed Rows */
    .xf-post {
      display: flex; gap: 11px; padding: 14px 14px 12px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.14);
      background: var(--xf-card, transparent);
    }
    .xf-post-av { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; flex-shrink: 0; }
    .xf-post-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 7px; }
    .xf-verified {
      display: inline-grid; place-items: center; width: 15px; height: 15px; border-radius: 50%;
      background: #1d9bf0; color: #fff; font-size: 9.5px; font-weight: 900; flex-shrink: 0;
    }
    .xf-visit-univ-btn {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 9px 13px; border-radius: 13px; margin-top: 2px;
      border: 1px solid rgba(56, 189, 248, 0.35);
      background: rgba(56, 189, 248, 0.12); color: inherit;
      font-size: 12.5px; font-weight: 750; cursor: pointer;
    }
    .xf-x-actions {
      display: flex; align-items: center; justify-content: space-between;
      padding-top: 4px; color: var(--xf-muted, #94a3b8); font-size: 12px;
    }
    .xf-x-act {
      border: 0; background: transparent; color: inherit; padding: 4px 6px;
      display: inline-flex; align-items: center; gap: 4px; font-size: 12px; cursor: pointer;
    }
    .xf-fab {
      position: fixed; right: 18px; bottom: 88px; z-index: 45;
      width: 52px; height: 52px; border-radius: 50%; border: 0;
      background: #1d9bf0; color: #fff; font-size: 26px; font-weight: 600;
      box-shadow: 0 10px 28px rgba(29, 155, 240, 0.45);
      display: none; place-items: center; cursor: pointer;
    }
    body.xf-status-active .xf-fab { display: grid; }
  `;
  document.head.appendChild(st);
  let xfWallpaperKey = localStorage.getItem("sm_xf_wallpaper") || "teal_serenity";
  let xfActiveTab = "for_you";
  let xfStatuses = [];
  let xfFeedData = { universes: [], myMemberships: [], publicPosts: [] };

  function getMyUid() {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("sb-") && k.endsWith("-auth-token")) {
        try { const p = JSON.parse(localStorage.getItem(k)); if (p?.user?.id) return p.user.id; } catch (_) {}
      }
    }
    return window.me?.id || "";
  }

  function getMyAvatar() {
    const domAv = $("my-avatar")?.src;
    if (domAv && !domAv.includes("placehold")) return domAv;
    return window.myProfile?.avatar_url || FALLBACK_AV;
  }

  // Floating "+" Action Button (Posts to Field or Creates Status)
  const fabBtn = document.createElement("button");
  fabBtn.type = "button";
  fabBtn.className = "xf-fab";
  fabBtn.title = "New Field Post";
  fabBtn.textContent = "+";
  fabBtn.onclick = () => {
    const modal = $("u75-composer-modal");
    if (modal) modal.classList.add("open");
  };
  document.body.appendChild(fabBtn);

  // Switch between Chat, Status (Full-Screen Status + X Field), and Blank Discover Universe
  document.addEventListener("click", e => {
    const btn = e.target.closest(".glass-nav-btn[data-tab]");
    if (!btn) return;
    const tab = btn.dataset.tab;
    const isStatus = tab === "status";
    document.body.classList.toggle("xf-status-active", isStatus);

    if (isStatus) {
      setTimeout(loadStatusAndXField, 40);
    } else if (tab === "universe") {
      const uPanel = $("tab-panel-universe");
      if (uPanel) uPanel.innerHTML = "";
    }
  });

  async function loadStatusAndXField() {
    const panel = $("tab-panel-status");
    if (!panel) return;
    applyFieldWallpaper(panel);

    try {
      const [stList, uData] = await Promise.all([
        window.api("/api/statuses").catch(() => []),
        window.api("/api/universe/discover").catch(() => ({ universes: [], myMemberships: [], publicPosts: [] }))
      ]);
      xfStatuses = Array.isArray(stList) ? stList : [];
      xfFeedData = uData;
      renderStatusAndXField();
    } catch (_) {
      renderStatusAndXField();
    }
  }

  function applyFieldWallpaper(panel) {
    const wp = FIELD_WALLPAPERS[xfWallpaperKey] || FIELD_WALLPAPERS.teal_serenity;
    panel.style.setProperty("background", wp.bg, "important");
    panel.style.setProperty("color", wp.text, "important");
    panel.style.setProperty("--xf-card", wp.card);
    panel.style.setProperty("--xf-accent", wp.accent);
    panel.style.setProperty("--xf-muted", wp.muted);
  }

  function buildCompactStatusStripHtml() {
    const myUid = getMyUid();
    const myAv = getMyAvatar();

    const byUser = new Map();
    xfStatuses.forEach(s => {
      if (!byUser.has(s.user_id)) byUser.set(s.user_id, []);
      byUser.get(s.user_id).push(s);
    });

    const myStories = byUser.get(myUid) || [];
    const myPreview = myStories[0]?.media_url || myAv;

    let cardsHtml = `
      <div class="xf-st-card" data-xf-st-uid="${myUid}" data-xf-my="1">
        <img class="xf-st-bg" src="${myPreview}" alt="">
        <div class="xf-st-shade"></div>
        <div class="xf-st-ring" style="border-color:${myStories.length ? "#25d366" : "rgba(255,255,255,0.45)"};">
          <img src="${myAv}" alt="">
          <span class="xf-st-plus">+</span>
        </div>
        <div class="xf-st-name">My status</div>
      </div>
    `;

    byUser.forEach((items, uid) => {
      if (uid === myUid) return;
      const latest = items[0];
      const name = latest.user_name || "Contact";
      const av = latest.user_avatar || FALLBACK_AV;
      const bgImg = latest.media_url || av;
      cardsHtml += `
        <div class="xf-st-card" data-xf-st-uid="${uid}">
          <img class="xf-st-bg" src="${bgImg}" alt="">
          <div class="xf-st-shade"></div>
          <div class="xf-st-ring"><img src="${av}" alt=""></div>
          <div class="xf-st-name">${name}</div>
        </div>
      `;
    });

    return `<div class="xf-status-strip">${cardsHtml}</div>`;
  }
  function renderXPostMedia(p) {
    if (!p.media_url) return "";
    if (p.media_type === "reel") {
      return `<div style="width:100%;max-height:390px;aspect-ratio:9/16;border-radius:16px;overflow:hidden;background:#000;"><video src="${p.media_url}" controls playsinline loop style="width:100%;height:100%;object-fit:cover;"></video></div>`;
    }
    if (p.media_type === "video") {
      const yt = p.media_url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/);
      const vidSrc = yt ? ["https://www.youtube", "com/embed/" + yt[1]].join(".") : p.media_url;
      if (yt) {
        return `<div style="width:100%;aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:#000;"><iframe src="${vidSrc}" allowfullscreen style="width:100%;height:100%;border:0;"></iframe></div>`;
      }
      return `<div style="width:100%;aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:#000;"><video src="${p.media_url}" controls playsinline style="width:100%;height:100%;object-fit:cover;"></video></div>`;
    }
    return `<img src="${p.media_url}" alt="" style="width:100%;max-height:360px;object-fit:cover;border-radius:16px;border:1px solid rgba(148,163,184,0.18);">`;
  }

  function renderStatusAndXField() {
    const panel = $("tab-panel-status");
    if (!panel) return;
    applyFieldWallpaper(panel);

    const statusStripHtml = buildCompactStatusStripHtml();
    const joinedUnivIds = new Set((xfFeedData.myMemberships || []).map(m => m.field_id));

    panel.innerHTML = `
      ${statusStripHtml}

      <div class="xf-x-tabs">
        <button type="button" class="xf-x-tab ${xfActiveTab === "for_you" ? "active" : ""}" data-xtab="for_you">For you</button>
        <button type="button" class="xf-x-tab ${xfActiveTab === "following" ? "active" : ""}" data-xtab="following">Following</button>
        <button type="button" class="xf-x-tab ${xfActiveTab === "universes" ? "active" : ""}" data-xtab="universes">Universes (${(xfFeedData.universes || []).length})</button>
      </div>

      <div class="xf-theme-bar">
        <span style="font-size:11px;font-weight:750;opacity:0.75;white-space:nowrap;">🎨 Wallpaper:</span>
        ${Object.entries(FIELD_WALLPAPERS).map(([key, wp]) =>
          `<button type="button" class="xf-theme-pill ${xfWallpaperKey === key ? "active" : ""}" data-wp="${key}">${wp.name}</button>`
        ).join("")}
        <button type="button" class="xf-theme-pill" id="xf-add-status-pill" style="margin-left:auto;border-color:#25d366;">+ Status</button>
        <button type="button" class="xf-theme-pill" id="xf-launch-univ-pill" style="border-color:var(--xf-accent);">+ Universe</button>
      </div>

      <div id="xf-feed-list"></div>
    `;

    // Wire Compact Status Strip Clicks -> Opens Fullscreen Status Viewer or Status Creator Studio
    panel.querySelectorAll("[data-xf-st-uid]").forEach(card => {
      card.onclick = () => {
        const uid = card.dataset.xfStUid;
        const isMine = card.dataset.xfMy === "1";
        const userStories = xfStatuses.filter(s => s.user_id === uid);
        if (isMine && !userStories.length) {
          if ($("ss-pro-studio")) $("ss-pro-studio").style.display = "flex";
          return;
        }
        openFullscreenStatusFallback(userStories.length ? userStories : xfStatuses);
      };
    });

    $("xf-add-status-pill").onclick = () => {
      if ($("ss-pro-studio")) $("ss-pro-studio").style.display = "flex";
    };

    panel.querySelectorAll("[data-xtab]").forEach(tab => {
      tab.onclick = () => { xfActiveTab = tab.dataset.xtab; renderStatusAndXField(); };
    });

    panel.querySelectorAll("[data-wp]").forEach(pill => {
      pill.onclick = () => {
        xfWallpaperKey = pill.dataset.wp;
        localStorage.setItem("sm_xf_wallpaper", xfWallpaperKey);
        renderStatusAndXField();
      };
    });

    $("xf-launch-univ-pill").onclick = () => $("u75-launch-modal")?.classList.add("open");

    const feedBox = $("xf-feed-list");
    if (xfActiveTab === "universes") renderUniversesListInX(feedBox, joinedUnivIds);
    else renderPostsInX(feedBox, joinedUnivIds);
  }

  // Fullscreen WhatsApp Status Playback with Back Arrow returning to Status + X Field
  function openFullscreenStatusFallback(stories) {
    if (!stories || !stories.length) return;
    const modal = $("status-viewer-modal");
    const stage = $("sv-media-stage");
    const bars = $("sv-progress-bars");
    if (!modal || !stage) return;

    let idx = 0;
    let timer = null;
    modal.style.display = "flex";

    function showSlide(i) {
      clearTimeout(timer);
      if (i >= stories.length || i < 0) {
        modal.style.display = "none";
        return;
      }
      idx = i;
      const s = stories[i];
      if (bars) {
        bars.innerHTML = stories.map((_, k) =>
          `<div style="flex:1;height:3px;border-radius:99px;background:${k <= i ? "#fff" : "rgba(255,255,255,0.3)"};"></div>`
        ).join("");
      }
      if ($("sv-user-name")) $("sv-user-name").textContent = s.user_name || "Status";
      if ($("sv-user-time")) $("sv-user-time").textContent = new Date(s.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      if ($("sv-user-avatar")) $("sv-user-avatar").src = s.user_avatar || getMyAvatar();

      if (s.type === "video" && s.media_url) {
        stage.innerHTML = `<video src="${s.media_url}" autoplay playsinline style="max-width:100%;max-height:100%;"></video>`;
      } else if (s.media_url) {
        stage.innerHTML = `<img src="${s.media_url}" style="max-width:100%;max-height:100%;object-fit:contain;">`;
      } else {
        stage.innerHTML = `<div style="padding:32px;text-align:center;color:#fff;font-size:24px;font-weight:800;">${s.text_content || s.caption || ""}</div>`;
      }
      timer = setTimeout(() => showSlide(i + 1), s.type === "video" ? 10000 : 5000);
    }

    stage.onclick = () => showSlide(idx + 1);
    if ($("sv-close-btn")) {
      $("sv-close-btn").onclick = () => { clearTimeout(timer); modal.style.display = "none"; };
    }
    showSlide(0);
  }

  function renderPostsInX(feedBox, joinedUnivIds) {
    let posts = xfFeedData.publicPosts || [];
    if (xfActiveTab === "following") {
      posts = posts.filter(p => joinedUnivIds.has(p.field_id));
    }

    if (!posts.length) {
      feedBox.innerHTML = `
        <div style="text-align:center;padding:42px 20px;opacity:0.85;">
          <div style="font-size:30px;margin-bottom:8px;">✦</div>
          <div style="font-weight:800;font-size:15px;">${xfActiveTab === "following" ? "No posts from Universes you follow yet" : "Your Field feed is ready"}</div>
          <div style="font-size:12.5px;opacity:0.75;margin-top:4px;">Tap the blue <b>+</b> button at the bottom right to drop a post, image, or video.</div>
        </div>
      `;
      return;
    }

    posts.forEach(p => {
      const row = document.createElement("article");
      row.className = "xf-post";
      const author = p.author_name || "Creator";
      const handle = "@" + author.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12);
      const isVerified = ["owner", "sub_creator"].includes(p.author_role);
      const viewsCount = ((p.sparks_count || 0) * 14) + ((p.reposts_count || 0) * 29) + 42;
      const univName = p.universe?.name || "Creator's Universe";
      const visitLabel = p.portal_cta || `Visit ${author}'s Universe (${univName})`;
      const avSrc = (p.author_avatar && !p.author_avatar.includes("placehold")) ? p.author_avatar : FALLBACK_AV;

      row.innerHTML = `
        <img class="xf-post-av" src="${avSrc}" alt="">
        <div class="xf-post-main">
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:13.5px;">
            <strong style="font-weight:800;">${author}</strong>
            ${isVerified ? `<span class="xf-verified" title="Verified Creator">✓</span>` : ""}
            <span style="color:var(--xf-muted);font-size:12.5px;">${handle} · ${new Date(p.created_at).toLocaleDateString([], { month: "short", day: "numeric" })}</span>
          </div>

          ${p.content ? `<div style="font-size:14.5px;line-height:1.52;white-space:pre-wrap;">${p.content}</div>` : ""}
          ${renderXPostMedia(p)}

          ${p.field_id ? `
            <button type="button" class="xf-visit-univ-btn" data-visit-univ="${p.field_id}">
              <span>🪐 ${visitLabel}</span>
              <span style="color:var(--xf-accent);">Enter →</span>
            </button>
          ` : ""}

          <div class="xf-x-actions">
            <button type="button" class="xf-x-act" data-x-com="${p.id}">💬 <span>Reply</span></button>
            <button type="button" class="xf-x-act" data-x-rep="${p.id}">🔁 <span>${p.reposts_count || 0}</span></button>
            <button type="button" class="xf-x-act" data-x-spk="${p.id}">♡ <span>${p.sparks_count || 0}</span></button>
            <span class="xf-x-act">📊 ${viewsCount}</span>
          </div>
          <div id="xf-com-box-${p.id}" style="display:none;flex-direction:column;gap:6px;padding-top:6px;"></div>
        </div>
      `;

      const visitBtn = row.querySelector("[data-visit-univ]");
      if (visitBtn) {
        visitBtn.onclick = async () => {
          const fid = visitBtn.dataset.visitUniv;
          if (!joinedUnivIds.has(fid)) {
            await window.api(`/api/fields/${fid}/join`, { method: "POST" }).catch(() => {});
          }
          const dirCard = document.querySelector(`[data-open-univ="${fid}"]`);
          if (dirCard) dirCard.click();
          else loadStatusAndXField();
        };
      }

      row.querySelector("[data-x-spk]").onclick = async function () {
        const res = await window.api(`/api/field-posts/${p.id}/engage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "spark" })
        });
        this.innerHTML = `♥ <span style="color:#f43f5e;font-weight:700;">${res.sparks_count}</span>`;
      };

      row.querySelector("[data-x-rep]").onclick = async function () {
        const res = await window.api(`/api/field-posts/${p.id}/engage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "repost" })
        });
        this.innerHTML = `🔁 <span style="color:#25d366;font-weight:700;">${res.reposts_count}</span>`;
      };

      const comBox = $(`xf-com-box-${p.id}`);
      row.querySelector("[data-x-com]").onclick = async () => {
        const open = comBox.style.display === "flex";
        comBox.style.display = open ? "none" : "flex";
        if (open) return;
        const list = await window.api(`/api/field-posts/${p.id}/comments`).catch(() => []);
        comBox.innerHTML = `
          ${list.map(c => `<div style="padding:7px 10px;border-radius:10px;background:rgba(255,255,255,0.06);font-size:12.5px;"><b>${c.author_name}:</b> ${c.content}</div>`).join("")}
          <div style="display:flex;gap:6px;">
            <input class="field-input" style="padding:7px 10px;font-size:12.5px;" placeholder="Post your reply...">
            <button type="button" class="primary-btn" style="padding:7px 12px;font-size:12px;">Reply</button>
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
          row.querySelector("[data-x-com]").click();
        };
      };

      feedBox.appendChild(row);
    });
  }

  function renderUniversesListInX(feedBox, joinedUnivIds) {
    const univs = xfFeedData.universes || [];
    if (!univs.length) {
      feedBox.innerHTML = `<div style="text-align:center;padding:38px;opacity:0.75;font-size:13px;">No Universes launched yet. Tap <b>+ Universe</b> above to create yours!</div>`;
      return;
    }
    univs.forEach(u => {
      const row = document.createElement("div");
      row.className = "xf-post";
      row.style.alignItems = "center";
      const livePill = u.is_live ? `<span style="padding:2px 7px;border-radius:999px;background:#ef4444;color:#fff;font-size:10px;font-weight:800;">● LIVE</span>` : "";
      row.innerHTML = `
        <div style="width:44px;height:44px;border-radius:14px;background:var(--xf-accent);color:#041017;font-weight:900;display:grid;place-items:center;flex-shrink:0;">🪐</div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;gap:6px;">
            <strong style="font-size:14.5px;">${u.name}</strong>
            ${livePill}
          </div>
          <div style="font-size:12px;color:var(--xf-muted);margin-top:2px;">${u.tagline || u.category} · ${u.member_count || 1} Citizens</div>
        </div>
        <button type="button" class="primary-btn" style="padding:7px 14px;font-size:12px;" data-x-enter-u="${u.id}">
          ${joinedUnivIds.has(u.id) ? "Visit" : "Join"}
        </button>
      `;
      row.querySelector("[data-x-enter-u]").onclick = async () => {
        if (!joinedUnivIds.has(u.id)) await window.api(`/api/fields/${u.id}/join`, { method: "POST" }).catch(() => {});
        const dirCard = document.querySelector(`[data-open-univ="${u.id}"]`);
        if (dirCard) dirCard.click();
      };
      feedBox.appendChild(row);
    });
  }
});
