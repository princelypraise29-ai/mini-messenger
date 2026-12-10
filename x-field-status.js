window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  // Rename bottom dock "Status" button to "Updates"
   document.querySelectorAll('.glass-nav-btn[data-tab="status"] span, .glass-nav-btn[data-tab="status"] small, .glass-nav-btn[data-tab="status"] div').forEach(el => {
    if (el.textContent.trim().toLowerCase() === "status") el.textContent = "Updates";
  });

  const SVG_NS = ["http://www", "w3", "org/2000/svg"].join(".");
  const TG_PATTERN = "data:image/svg+xml;utf8," + encodeURIComponent(
    `<svg xmlns="${SVG_NS}" width="120" height="120" viewBox="0 0 120 120" fill="none" stroke="rgba(255,255,255,0.045)" stroke-width="1.2"><circle cx="24" cy="24" r="10"/><path d="M78 18l10 18H68z"/><rect x="18" y="76" width="16" height="16" rx="4"/><path d="M76 84c6-8 16-8 22 0"/><circle cx="60" cy="56" r="4"/></svg>`
  );

  const FALLBACK_AV = "data:image/svg+xml;utf8," + encodeURIComponent(
    `<svg xmlns="${SVG_NS}" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="#1e293b"/><circle cx="40" cy="31" r="14" fill="#cbd5e1"/><path d="M16 70c4-14 44-14 48 0" fill="#cbd5e1"/></svg>`
  );

  const FIELD_WALLPAPERS = {
    teal_serenity: {
      name: "Teal Serenity",
      bg: `url("${TG_PATTERN}"), linear-gradient(160deg, #071921 0%, #0d2b36 52%, #091e28 100%)`,
      card: "rgba(255, 255, 255, 0.025)",
      text: "#f1f5f9",
      muted: "#94a3b8"
    },
    midnight_aurora: {
      name: "Midnight Aurora",
      bg: `url("${TG_PATTERN}"), linear-gradient(160deg, #060913 0%, #0f172a 55%, #131c33 100%)`,
      card: "rgba(255, 255, 255, 0.025)",
      text: "#f8fafc",
      muted: "#94a3b8"
    },
    amethyst_silk: {
      name: "Amethyst Silk",
      bg: `url("${TG_PATTERN}"), linear-gradient(160deg, #10081c 0%, #1e1035 55%, #150b26 100%)`,
      card: "rgba(255, 255, 255, 0.025)",
      text: "#faf5ff",
      muted: "#c4b5fd"
    },
    emerald_mist: {
      name: "Emerald Mist",
      bg: `url("${TG_PATTERN}"), linear-gradient(160deg, #051611 0%, #0b2e23 55%, #071f18 100%)`,
      card: "rgba(255, 255, 255, 0.025)",
      text: "#ecfdf5",
      muted: "#a7f3d0"
    },
    daylight_pearl: {
      name: "Daylight Pearl",
      bg: `url("${TG_PATTERN}"), linear-gradient(160deg, #eef6f8 0%, #e3eff4 55%, #edf4f7 100%)`,
      card: "rgba(255, 255, 255, 0.78)",
      text: "#0f172a",
      muted: "#475569"
    }
  };

  const st = document.createElement("style");
  st.textContent = `
    body.xf-status-active #sidebar .ios-nav,
    body.xf-status-active #sidebar #segments-bar { display: none !important; }
    #tab-panel-status { padding: 0 0 115px !important; min-height: 100dvh; transition: background 0.35s ease; }

    /* Blended Brand-Colorless Glass Pills */
    .xf-glass-btn {
      padding: 6px 13px; border-radius: 999px;
      border: 1px solid rgba(148, 163, 184, 0.25);
      background: rgba(255, 255, 255, 0.07);
      backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
      color: inherit; font-size: 12px; font-weight: 700; cursor: pointer;
      display: inline-flex; align-items: center; gap: 5px;
      transition: background 0.18s, transform 0.14s;
    }
    .xf-glass-btn:hover { background: rgba(255, 255, 255, 0.14); }
    .xf-glass-btn:active { transform: scale(0.95); }
    .xf-glass-btn.active { background: rgba(255, 255, 255, 0.22); border-color: rgba(255, 255, 255, 0.45); }

    /* Updates Top Header + Wallpaper Dropdown */
    .xf-updates-head {
      display: flex; align-items: center; justify-content: space-between;
      padding: calc(12px + env(safe-area-inset-top)) 16px 6px;
      position: relative;
    }
    .xf-wp-dropdown {
      display: none; position: absolute; top: 100%; right: 14px; z-index: 60;
      min-width: 185px; padding: 6px; border-radius: 16px;
      background: rgba(12, 22, 31, 0.96); backdrop-filter: blur(20px);
      border: 1px solid rgba(255,255,255,0.14); box-shadow: 0 16px 40px rgba(0,0,0,0.45);
      flex-direction: column; gap: 3px; color: #f1f5f9;
    }
    .xf-wp-dropdown.open { display: flex; }
    .xf-wp-opt {
      padding: 9px 12px; border-radius: 10px; border: 0; background: transparent;
      color: inherit; font-size: 12.5px; font-weight: 650; text-align: left; cursor: pointer;
    }
    .xf-wp-opt:hover, .xf-wp-opt.active { background: rgba(255,255,255,0.12); }

    /* Compact 2x-Smaller WhatsApp Status Strip + Stacked Pen & Camera FABs */
    .xf-status-wrap {
      position: relative; border-bottom: 1px solid rgba(148, 163, 184, 0.14);
    }
    .xf-status-strip {
      display: flex; gap: 8px; overflow-x: auto; padding: 8px 86px 12px 14px;
      scrollbar-width: none;
    }
    .xf-status-strip::-webkit-scrollbar { display: none; }
    .xf-st-card {
      position: relative; width: 76px; height: 110px; border-radius: 14px; flex-shrink: 0;
      overflow: hidden; cursor: pointer; border: 1px solid rgba(255,255,255,0.16);
      display: flex; flex-direction: column; justify-content: space-between; padding: 7px;
      transition: transform 0.16s ease;
    }
    .xf-st-card:active { transform: scale(0.95); }
    .xf-st-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.84; }
    .xf-st-shade { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,0.16) 0%, rgba(0,0,0,0.74) 100%); }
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
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }

    /* WhatsApp Updates Stacked Writeup (Pen) & Camera Buttons on Status Section */
    .xf-wa-status-fabs {
      position: absolute; right: 12px; bottom: 10px; z-index: 15;
      display: flex; flex-direction: column; align-items: center; gap: 8px;
    }
    .xf-wa-pen-btn {
      width: 38px; height: 38px; border-radius: 12px;
      border: 1px solid rgba(255,255,255,0.2); background: rgba(20, 32, 42, 0.88);
      backdrop-filter: blur(12px); color: #fff; display: grid; place-items: center;
      box-shadow: 0 6px 18px rgba(0,0,0,0.35); cursor: pointer;
    }
    .xf-wa-cam-btn {
      width: 46px; height: 46px; border-radius: 15px; border: 0;
      background: #f8fafc; color: #0b141a; display: grid; place-items: center;
      box-shadow: 0 8px 22px rgba(0,0,0,0.4); cursor: pointer;
    }

    /* X-Style Tabs & Monochrome Brand-Blended Action Icons */
    .xf-x-tabs {
      position: sticky; top: 0; z-index: 20; display: flex;
      backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
      background: rgba(8, 15, 22, 0.72); border-bottom: 1px solid rgba(148, 163, 184, 0.14);
    }
    .xf-x-tab {
      flex: 1; padding: 12px 6px; border: 0; background: transparent;
      color: inherit; font-size: 13.5px; font-weight: 700; opacity: 0.65;
      position: relative; cursor: pointer;
    }
    .xf-x-tab.active { opacity: 1; font-weight: 800; }
    .xf-x-tab.active::after {
      content: ""; position: absolute; bottom: 0; left: 26%; right: 26%; height: 2.5px;
      border-radius: 999px; background: currentColor;
    }
    .xf-post {
      display: flex; gap: 11px; padding: 14px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.14);
      background: var(--xf-card, transparent);
    }
    .xf-post-av { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; flex-shrink: 0; }
    .xf-post-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
    .xf-carousel {
      display: flex; gap: 8px; overflow-x: auto; scroll-snap-type: x mandatory;
      border-radius: 16px; scrollbar-width: none;
    }
    .xf-carousel::-webkit-scrollbar { display: none; }
    .xf-carousel img {
      width: 88%; max-height: 330px; object-fit: cover; border-radius: 16px;
      scroll-snap-align: start; flex-shrink: 0; border: 1px solid rgba(148,163,184,0.18);
    }
    .xf-visit-univ-btn {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 9px 14px; border-radius: 13px;
      border: 1px solid rgba(148, 163, 184, 0.25);
      background: rgba(255, 255, 255, 0.05); color: inherit;
      font-size: 12.5px; font-weight: 700; cursor: pointer;
    }
    .xf-x-actions {
      display: flex; align-items: center; justify-content: space-between;
      padding-top: 4px; color: var(--xf-muted, #94a3b8); font-size: 12px;
    }
    .xf-x-act {
      border: 0; background: transparent; color: inherit; padding: 4px 6px;
      display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 600; cursor: pointer;
    }
    .xf-x-act svg { width: 16px; height: 16px; stroke: currentColor; fill: none; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
    .xf-fab {
      position: fixed; right: 18px; bottom: 88px; z-index: 45;
      width: 50px; height: 50px; border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.28);
      background: rgba(255, 255, 255, 0.14);
      backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
      color: #fff; font-size: 25px; font-weight: 500;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35);
      display: none; place-items: center; cursor: pointer;
    }
    body.xf-status-active .xf-fab { display: grid; }
    #xf-ip-viewer, #xf-ip-creator, #xf-x-composer {
      display: none; position: fixed; inset: 0; z-index: 3800;
      display: none; position: fixed; inset: 0; z-index: 3800;
      background: #000; color: #fff; flex-direction: column;
    }
    #xf-ip-viewer.open, #xf-ip-creator.open, #xf-x-composer.open { display: flex; }
  `;
  document.head.appendChild(st);
  let xfWallpaperKey = localStorage.getItem("sm_xf_wallpaper") || "teal_serenity";
  let xfActiveTab = "for_you";
  let xfStatuses = [];
  let xfFeedData = { meProfile: null, universes: [], myMemberships: [], publicPosts: [] };
  let xfFollowingIds = new Set();

  function cleanStatusText(raw) {
    return String(raw || "").split("||META:")[0].trim();
  }

  function getMyUid() {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("sb-") && k.endsWith("-auth-token")) {
        try { const p = JSON.parse(localStorage.getItem(k)); if (p?.user?.id) return p.user.id; } catch (_) {}
      }
    }
    return xfFeedData.meProfile?.id || window.me?.id || "";
  }

  function getMyRealProfile() {
    const domName = $("my-name")?.textContent?.trim();
    const domAv = $("my-avatar")?.src;
    const p = xfFeedData.meProfile || window.myProfile || {};
    const name = p.display_name || (domName && domName !== "You" ? domName : "Member");
    return {
      display_name: name,
      username: p.username || name.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 15) || "user",
      avatar_url: p.avatar_url || (domAv && !domAv.includes("placehold") ? domAv : FALLBACK_AV)
    };
  }

  // Floating "+" Action Button (Create X Post)
  const fabBtn = document.createElement("button");
  fabBtn.type = "button";
  fabBtn.className = "xf-fab";
  fabBtn.title = "New Post";
  fabBtn.textContent = "+";
  fabBtn.onclick = () => openXPostComposer();
  document.body.appendChild(fabBtn);

  document.addEventListener("click", e => {
    const btn = e.target.closest(".glass-nav-btn[data-tab]");
    if (!btn) return;
    const tab = btn.dataset.tab;
    const isStatus = tab === "status";
    document.body.classList.toggle("xf-status-active", isStatus);

    if (isStatus) setTimeout(loadStatusAndXField, 40);
    else if (tab === "universe") {
      const uPanel = $("tab-panel-universe");
      if (uPanel) uPanel.innerHTML = "";
    }
  });

  // Real-Time Socket Sync
  const sockPoll = setInterval(() => {
    if (typeof socket !== "undefined" && socket) {
      clearInterval(sockPoll);
      socket.on("field:global_post", post => {
        if (!xfFeedData.publicPosts.some(x => x.id === post.id)) {
          xfFeedData.publicPosts.unshift(post);
          if (document.body.classList.contains("xf-status-active")) renderStatusAndXField();
        }
      });
      socket.on("field:post_engaged", ({ postId, col, count }) => {
        const target = xfFeedData.publicPosts.find(x => x.id === postId);
        if (target) target[col] = count;
        const el = document.querySelector(`[data-count-for="${postId}-${col}"]`);
        if (el) el.textContent = String(count);
      });
      socket.on("status:new", stItem => {
        if (!xfStatuses.some(x => x.id === stItem.id)) {
          xfStatuses.unshift(stItem);
          if (document.body.classList.contains("xf-status-active")) renderStatusAndXField();
        }
      });
    }
  }, 1000);
  async function loadStatusAndXField() {
    const panel = $("tab-panel-status");
    if (!panel) return;
    applyFieldWallpaper(panel);

    try {
      const [stList, uData, folIds] = await Promise.all([
        window.api("/api/statuses").catch(() => []),
        window.api("/api/universe/discover").catch(() => ({ universes: [], myMemberships: [], publicPosts: [] })),
        window.api("/api/users/following/ids").catch(() => [])
      ]);
      xfStatuses = Array.isArray(stList) ? stList : [];
      xfFeedData = uData;
      xfFollowingIds = new Set(Array.isArray(folIds) ? folIds : []);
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
    panel.style.setProperty("--xf-muted", wp.muted);
  }

  function buildCompactStatusStripHtml() {
    const myUid = getMyUid();
    const meProf = getMyRealProfile();
    const myAv = meProf.avatar_url;
    const byUser = new Map();

    xfStatuses.forEach(s => {
      if (!byUser.has(s.user_id)) byUser.set(s.user_id, []);
      byUser.get(s.user_id).push(s);
    });

    const myStories = byUser.get(myUid) || [];
    const firstMy = myStories[0];
    const cleanMyTxt = cleanStatusText(firstMy?.text_content);
    const myBgStyle = firstMy && !firstMy.media_url ? `background:${firstMy.bg_color || "#075e54"};` : "";
    const myPreviewImg = firstMy?.media_url || (!firstMy ? myAv : "");

    const myInner = myPreviewImg
      ? `<img class="xf-st-bg" src="${myPreviewImg}" alt="">`
      : `<div style="position:relative;z-index:2;font-size:10px;color:#fff;margin:auto 0;text-align:center;font-weight:700;overflow:hidden;max-height:46px;">${cleanMyTxt || "🎤 Voice"}</div>`;

    let cardsHtml = `
      <div class="xf-st-card" style="${myBgStyle}" data-xf-st-uid="${myUid}" data-xf-my="1">
        ${myInner}
        <div class="xf-st-shade"></div>
        <div class="xf-st-ring" style="border-color:${myStories.length ? "#25d366" : "rgba(255,255,255,0.45)"};">
          <img src="${myAv}" alt="">
          <span class="xf-st-plus" id="xf-st-add-badge">+</span>
        </div>
        <div class="xf-st-name">My status</div>
      </div>
    `;

    byUser.forEach((items, uid) => {
      if (uid === myUid) return;
      const latest = items[0];
      const name = latest.user_name || "Contact";
      const av = (latest.user_avatar && !latest.user_avatar.includes("placehold")) ? latest.user_avatar : FALLBACK_AV;
      const cleanTxt = cleanStatusText(latest.text_content);
      const bgStyle = !latest.media_url ? `background:${latest.bg_color || "#1e293b"};` : "";
      const inner = latest.media_url
        ? `<img class="xf-st-bg" src="${latest.media_url}" alt="">`
        : `<div style="position:relative;z-index:2;font-size:10px;color:#fff;margin:auto 0;text-align:center;font-weight:700;overflow:hidden;max-height:46px;">${cleanTxt || "🎤 Voice"}</div>`;

      cardsHtml += `
        <div class="xf-st-card" style="${bgStyle}" data-xf-st-uid="${uid}">
          ${inner}
          <div class="xf-st-shade"></div>
          <div class="xf-st-ring"><img src="${av}" alt=""></div>
          <div class="xf-st-name">${name}</div>
        </div>
      `;
    });

    return `
      <div class="xf-status-wrap">
        <div class="xf-status-strip">${cardsHtml}</div>
        <div class="xf-wa-status-fabs">
          <button type="button" id="xf-wa-pen-btn" class="xf-wa-pen-btn" title="Text Status">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
          </button>
          <button type="button" id="xf-wa-cam-btn" class="xf-wa-cam-btn" title="Camera / Media Status">
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>
          </button>
        </div>
      </div>
    `;
  }
  function renderStatusAndXField() {
    const panel = $("tab-panel-status");
    if (!panel) return;
    applyFieldWallpaper(panel);

    const statusStripHtml = buildCompactStatusStripHtml();
    const joinedUnivIds = new Set((xfFeedData.myMemberships || []).map(m => m.field_id));

    panel.innerHTML = `
      <div class="xf-updates-head">
        <strong style="font-size:20px;font-weight:850;letter-spacing:-0.4px;">Updates</strong>
        <div style="display:flex;align-items:center;gap:8px;">
          <button type="button" id="xf-launch-univ-pill" class="xf-glass-btn" style="padding:5px 11px;font-size:11.5px;">+ Universe</button>
          <button type="button" id="xf-wp-menu-btn" class="xf-glass-btn" style="padding:6px 10px;" title="Wallpapers">🎨</button>
        </div>
        <div class="xf-wp-dropdown" id="xf-wp-dropdown">
          ${Object.entries(FIELD_WALLPAPERS).map(([key, wp]) =>
            `<button type="button" class="xf-wp-opt ${xfWallpaperKey === key ? "active" : ""}" data-wp="${key}">${wp.name}</button>`
          ).join("")}
        </div>
      </div>

      ${statusStripHtml}

      <div class="xf-x-tabs">
        <button type="button" class="xf-x-tab ${xfActiveTab === "for_you" ? "active" : ""}" data-xtab="for_you">For you</button>
        <button type="button" class="xf-x-tab ${xfActiveTab === "following" ? "active" : ""}" data-xtab="following">Following</button>
        <button type="button" class="xf-x-tab ${xfActiveTab === "universes" ? "active" : ""}" data-xtab="universes">Universes (${(xfFeedData.universes || []).length})</button>
      </div>

      <div id="xf-feed-list"></div>
    `;

    // Wallpaper Dropdown Toggle
    const wpDrop = $("xf-wp-dropdown");
    $("xf-wp-menu-btn").onclick = e => {
      e.stopPropagation();
      wpDrop.classList.toggle("open");
    };
    document.addEventListener("click", () => wpDrop.classList.remove("open"), { once: true });

    panel.querySelectorAll("[data-wp]").forEach(opt => {
      opt.onclick = () => {
        xfWallpaperKey = opt.dataset.wp;
        localStorage.setItem("sm_xf_wallpaper", xfWallpaperKey);
        renderStatusAndXField();
      };
    });

    // WhatsApp Stacked Pen (Text Status) & Camera (Photo/Video Status) Buttons
    $("xf-wa-pen-btn").onclick = () => openIphoneStatusCreator("text");
    $("xf-wa-cam-btn").onclick = () => openIphoneStatusCreator("media");
    $("xf-launch-univ-pill").onclick = () => $("u75-launch-modal")?.classList.add("open");

    // Compact Status Cards Click
    panel.querySelectorAll("[data-xf-st-uid]").forEach(card => {
      card.onclick = e => {
        const uid = card.dataset.xfStUid;
        const isMine = card.dataset.xfMy === "1";
        const clickedPlus = e.target.closest("#xf-st-add-badge");
        const userStories = xfStatuses.filter(s => s.user_id === uid);

        if ((isMine && !userStories.length) || clickedPlus) {
          openIphoneStatusCreator("media");
          return;
        }
        openIphoneStatusViewer(uid);
      };
    });

    panel.querySelectorAll("[data-xtab]").forEach(tab => {
      tab.onclick = () => { xfActiveTab = tab.dataset.xtab; renderStatusAndXField(); };
    });

    const feedBox = $("xf-feed-list");
    if (xfActiveTab === "universes") renderUniversesListInX(feedBox, joinedUnivIds);
    else renderPostsInX(feedBox, joinedUnivIds);
  }
  function renderXPostMedia(p) {
    if (Array.isArray(p.media_urls) && p.media_urls.length > 1) {
      return `<div class="xf-carousel">${p.media_urls.map(u => `<img src="${u}" alt="">`).join("")}</div>`;
    }
    const url = (Array.isArray(p.media_urls) && p.media_urls[0]) || p.media_url;
    if (!url) return "";

    if (p.media_type === "reel") {
      return `<div style="width:100%;max-height:390px;aspect-ratio:9/16;border-radius:16px;overflow:hidden;background:#000;"><video src="${url}" controls playsinline loop style="width:100%;height:100%;object-fit:cover;"></video></div>`;
    }
    if (p.media_type === "video") {
      const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/);
      if (yt) {
        const vidSrc = ["https://www.youtube", "com/embed/" + yt[1]].join(".");
        return `<div style="width:100%;aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:#000;"><iframe src="${vidSrc}" allowfullscreen style="width:100%;height:100%;border:0;"></iframe></div>`;
      }
      return `<div style="width:100%;aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:#000;"><video src="${url}" controls playsinline style="width:100%;height:100%;object-fit:cover;"></video></div>`;
    }
    return `<img src="${url}" alt="" style="width:100%;max-height:360px;object-fit:cover;border-radius:16px;border:1px solid rgba(148,163,184,0.18);">`;
  }

   function renderPostsInX(feedBox, joinedUnivIds) {
    const myUid = getMyUid();
    const myLikesSet = new Set(xfFeedData.myLikes || []);
    const myRepostsSet = new Set(xfFeedData.myReposts || []);
    let posts = xfFeedData.publicPosts || [];

    if (xfActiveTab === "following") {
      posts = posts.filter(p => xfFollowingIds.has(p.author_id) || joinedUnivIds.has(p.field_id));
    }

    if (!posts.length) {
      feedBox.innerHTML = `
        <div style="text-align:center;padding:44px 20px;opacity:0.85;">
          <div style="font-weight:800;font-size:15px;">${xfActiveTab === "following" ? "Follow creators to see their posts here" : "No posts in the Field yet"}</div>
          <div style="font-size:12.5px;opacity:0.75;margin-top:4px;">Tap the <b>+</b> button at the bottom right to share a post, carousel, or video.</div>
        </div>
      `;
      return;
    }

    posts.forEach(p => {
      const row = document.createElement("article");
      row.className = "xf-post";
      const author = p.author_name || "Member";
      const handle = "@" + (p.author_username || author.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 14));
      const isMe = p.author_id === myUid;
      const isFollowing = xfFollowingIds.has(p.author_id);
      const isLiked = myLikesSet.has(p.id);
      const isReposted = myRepostsSet.has(p.id);
      const viewsCount = Number(p.views_count || 1);
      const repliesCount = Number(p.replies_count || 0);
      const univName = p.universe?.name || "Universe";
      const visitLabel = p.portal_cta || `Visit ${author}'s Universe (${univName})`;
      const avSrc = (p.author_avatar && !p.author_avatar.includes("placehold")) ? p.author_avatar : FALLBACK_AV;

      const followBtnHtml = (!isMe && p.author_id)
        ? `<button type="button" class="xf-glass-btn ${isFollowing ? "active" : ""}" style="padding:4px 11px;font-size:11px;margin-left:auto;" data-x-follow="${p.author_id}">${isFollowing ? "Following" : "Follow"}</button>`
        : "";

      const visitUnivHtml = p.field_id
        ? `<button type="button" class="xf-visit-univ-btn" data-visit-univ="${p.field_id}"><span>${visitLabel}</span><span>→</span></button>`
        : "";

      row.innerHTML = `
        <img class="xf-post-av" src="${avSrc}" alt="">
        <div class="xf-post-main">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:13.5px;">
            <strong style="font-weight:800;">${author}</strong>
            <span style="color:var(--xf-muted);font-size:12px;">${handle} · ${new Date(p.created_at).toLocaleDateString([], { month: "short", day: "numeric" })}</span>
            ${followBtnHtml}
          </div>

          ${p.content ? `<div style="font-size:14.5px;line-height:1.52;white-space:pre-wrap;">${p.content}</div>` : ""}
          ${renderXPostMedia(p)}
          ${visitUnivHtml}

          <div class="xf-x-actions">
            <button type="button" class="xf-x-act" data-x-com="${p.id}">
              <svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
              <span data-count-for="${p.id}-replies_count">${repliesCount}</span>
            </button>
            <button type="button" class="xf-x-act" data-x-rep="${p.id}" style="color:${isReposted ? "#25d366" : "inherit"};">
              <svg viewBox="0 0 24 24"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>
              <span data-count-for="${p.id}-reposts_count">${p.reposts_count || 0}</span>
            </button>
            <button type="button" class="xf-x-act" data-x-spk="${p.id}" style="color:${isLiked ? "#f43f5e" : "inherit"};">
              <svg viewBox="0 0 24 24" style="fill:${isLiked ? "#f43f5e" : "none"};"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
              <span data-count-for="${p.id}-sparks_count">${p.sparks_count || 0}</span>
            </button>
            <span class="xf-x-act">
              <svg viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
              <span data-count-for="${p.id}-views_count">${viewsCount}</span>
            </span>
          </div>
          <div id="xf-com-box-${p.id}" style="display:none;flex-direction:column;gap:6px;padding-top:6px;"></div>
        </div>
      `;

      const folBtn = row.querySelector("[data-x-follow]");
      if (folBtn) {
        folBtn.onclick = async () => {
          const res = await window.api(`/api/users/${p.author_id}/follow`, { method: "POST" });
          if (res.following) xfFollowingIds.add(p.author_id);
          else xfFollowingIds.delete(p.author_id);
          renderStatusAndXField();
        };
      }

      const visitBtn = row.querySelector("[data-visit-univ]");
      if (visitBtn) {
        visitBtn.onclick = async () => {
          const fid = visitBtn.dataset.visitUniv;
          if (!joinedUnivIds.has(fid)) await window.api(`/api/fields/${fid}/join`, { method: "POST" }).catch(() => {});
          const dirCard = document.querySelector(`[data-open-univ="${fid}"]`);
          if (dirCard) dirCard.click();
        };
      }

      row.querySelector("[data-x-spk]").onclick = async function () {
        const res = await window.api(`/api/field-posts/${p.id}/engage`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "spark" })
        });
        this.style.color = res.active ? "#f43f5e" : "inherit";
        this.querySelector("svg").style.fill = res.active ? "#f43f5e" : "none";
        this.querySelector("span").textContent = String(res.sparks_count);
      };

      row.querySelector("[data-x-rep]").onclick = async function () {
        const res = await window.api(`/api/field-posts/${p.id}/engage`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "repost" })
        });
        this.style.color = res.active ? "#25d366" : "inherit";
        this.querySelector("span").textContent = String(res.reposts_count);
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
            <button type="button" class="xf-glass-btn active">Reply</button>
          </div>
        `;
        const inp = comBox.querySelector("input");
        comBox.querySelector("button").onclick = async () => {
          if (!inp.value.trim()) return;
          const res = await window.api(`/api/field-posts/${p.id}/comments`, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content: inp.value.trim() })
          });
          const cntEl = document.querySelector(`[data-count-for="${p.id}-replies_count"]`);
          if (cntEl && res.replies_count) cntEl.textContent = String(res.replies_count);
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
      row.innerHTML = `
        <div style="width:42px;height:42px;border-radius:14px;background:rgba(255,255,255,0.1);display:grid;place-items:center;flex-shrink:0;">🪐</div>
        <div style="flex:1;min-width:0;">
          <strong style="font-size:14.5px;">${u.name}</strong>
          <div style="font-size:12px;color:var(--xf-muted);margin-top:2px;">${u.tagline || u.category} · ${u.member_count || 1} Citizens</div>
        </div>
        <button type="button" class="xf-glass-btn active" data-x-enter-u="${u.id}">${joinedUnivIds.has(u.id) ? "Visit" : "Join"}</button>
      `;
      row.querySelector("[data-x-enter-u]").onclick = async () => {
        if (!joinedUnivIds.has(u.id)) await window.api(`/api/fields/${u.id}/join`, { method: "POST" }).catch(() => {});
        const dirCard = document.querySelector(`[data-open-univ="${u.id}"]`);
        if (dirCard) dirCard.click();
      };
      feedBox.appendChild(row);
    });
  }
  const xComp = document.createElement("div");
  xComp.id = "xf-x-composer";
  xComp.style.cssText = "display:none;position:fixed;left:0;right:0;top:0;height:100dvh;z-index:3800;background:#071219;color:#f1f5f9;flex-direction:column;";
  document.body.appendChild(xComp);

  function syncComposerToKeyboard() {
    if (xComp.style.display !== "flex") return;
    const vv = window.visualViewport;
    if (vv) {
      xComp.style.height = vv.height + "px";
      xComp.style.top = vv.offsetTop + "px";
    }
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", syncComposerToKeyboard);
    window.visualViewport.addEventListener("scroll", syncComposerToKeyboard);
  }

  const REPLY_POLICIES = [
    { id: "everyone", label: "Everyone" },
    { id: "verified", label: "Verified accounts" },
    { id: "following", label: "Accounts you follow" },
    { id: "mentioned", label: "Only accounts you mention" },
    { id: "following_and_followers", label: "Accounts you follow and who they follow" }
  ];

  function openXPostComposer() {
    let uploadedUrls = [];
    let postType = "text";
    let replyPolicy = "everyone";
    let selectedUniverseId = "none";
    let isLiveTag = false;
    let draftText = "";
    let undoStack = [""];
    let redoStack = [];

    function drawXComp() {
      const meProf = getMyRealProfile();
      const activePol = REPLY_POLICIES.find(r => r.id === replyPolicy) || REPLY_POLICIES[0];
      const replyLabel = replyPolicy === "everyone" ? "Everyone can reply" : activePol.label;
      const linkedUniv = (xfFeedData.universes || []).find(u => u.id === selectedUniverseId);

      const previewStrip = uploadedUrls.length
        ? `<div style="display:flex;gap:8px;overflow-x:auto;padding:6px 0;">
            ${uploadedUrls.map(u => postType === "image"
              ? `<img src="${u}" style="height:130px;border-radius:14px;border:1px solid rgba(255,255,255,0.16);">`
              : `<video src="${u}" controls style="height:140px;border-radius:14px;"></video>`
            ).join("")}
          </div>`
        : "";

      const tagBadges = [
        isLiveTag ? `<span class="xf-glass-btn active" style="font-size:11px;padding:3px 9px;">● LIVE Drop</span>` : "",
        linkedUniv ? `<span class="xf-glass-btn active" style="font-size:11px;padding:3px 9px;">🪐 Portal: ${linkedUniv.name}</span>` : ""
      ].filter(Boolean).join(" ");

      xComp.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;flex-shrink:0;">
          <button type="button" id="xc-cancel" style="border:0;background:transparent;color:inherit;font-size:21px;cursor:pointer;padding:4px;">✕</button>
          <button type="button" id="xc-publish" class="xf-glass-btn active" style="padding:7px 20px;font-size:13.5px;">Post</button>
        </div>

        <div style="flex:1;overflow-y:auto;padding:4px 16px 12px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;gap:11px;align-items:flex-start;">
            <img src="${meProf.avatar_url}" style="width:38px;height:38px;border-radius:50%;object-fit:cover;flex-shrink:0;">
            <div style="flex:1;min-width:0;">
              <textarea id="xc-text" rows="4" placeholder="What’s happening?" style="width:100%;background:transparent;border:0;outline:none;color:inherit;font-size:17px;line-height:1.45;resize:none;">${draftText}</textarea>
            </div>
          </div>
          ${tagBadges ? `<div style="display:flex;gap:6px;flex-wrap:wrap;">${tagBadges}</div>` : ""}
          ${previewStrip}
        </div>

        <div style="flex-shrink:0;background:rgba(10, 22, 30, 0.96);border-top:1px solid rgba(148,163,184,0.16);">
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 14px;border-bottom:1px solid rgba(148,163,184,0.12);">
            <button type="button" id="xc-who-btn" style="border:0;background:transparent;color:var(--xf-muted,#94a3b8);font-size:12.5px;font-weight:700;display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
              <span>🌐 ${replyLabel}</span>
            </button>
            <div style="display:flex;align-items:center;gap:12px;color:var(--xf-muted,#94a3b8);">
              <button type="button" id="xc-undo" style="border:0;background:transparent;color:inherit;cursor:pointer;padding:2px;" title="Undo">↶</button>
              <button type="button" id="xc-redo" style="border:0;background:transparent;color:inherit;cursor:pointer;padding:2px;" title="Redo">↷</button>
            </div>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;color:var(--xf-muted,#94a3b8);">
            <button type="button" id="xc-ic-gallery" style="border:0;background:transparent;color:inherit;cursor:pointer;padding:4px;" title="Gallery / Carousel">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            </button>
            <button type="button" id="xc-ic-cam" style="border:0;background:transparent;color:inherit;cursor:pointer;padding:4px;" title="Camera">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>
            </button>
            <button type="button" id="xc-ic-voice" style="border:0;background:transparent;color:inherit;cursor:pointer;padding:4px;" title="Reel">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>
            </button>
            <button type="button" id="xc-ic-live" style="border:0;background:transparent;color:inherit;cursor:pointer;padding:4px;" title="LIVE Tag">
              <svg width="22" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="2" y="6" width="20" height="12" rx="2.5"/><text x="5.5" y="14.5" font-size="6.5" font-weight="800" fill="currentColor" stroke="none">LIVE</text></svg>
            </button>
            <button type="button" id="xc-ic-video" style="border:0;background:transparent;color:inherit;cursor:pointer;padding:4px;" title="Video">
              <svg width="22" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="2" y="6" width="20" height="12" rx="2.5"/><text x="6.5" y="14.5" font-size="6.5" font-weight="800" fill="currentColor" stroke="none">VID</text></svg>
            </button>
            <button type="button" id="xc-ic-portal" style="border:0;background:transparent;color:inherit;cursor:pointer;padding:4px;" title="Link Universe Portal">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            </button>
            <button type="button" id="xc-ic-more" style="border:0;background:transparent;color:inherit;cursor:pointer;padding:4px;" title="Add Thread">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
            </button>
            <input type="file" id="xc-img-files" accept="image/*" multiple hidden>
            <input type="file" id="xc-cam-file" accept="image/*,video/*" capture="environment" hidden>
            <input type="file" id="xc-vid-file" accept="video/*" hidden>
          </div>
        </div>

        <div id="xc-who-sheet" style="display:none;position:fixed;inset:0;z-index:3900;background:rgba(0,0,0,0.65);align-items:flex-end;justify-content:center;">
          <div style="width:min(520px,100%);background:#0d171f;border-top-left-radius:24px;border-top-right-radius:24px;border-top:1px solid rgba(255,255,255,0.14);padding:18px 18px 24px;display:flex;flex-direction:column;gap:14px;">
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <strong style="font-size:17px;">Who can reply?</strong>
              <button type="button" id="xc-who-close" style="border:0;background:transparent;color:#fff;font-size:19px;cursor:pointer;">✕</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:4px;">
              ${REPLY_POLICIES.map(pol => `
                <button type="button" data-pick-pol="${pol.id}" style="display:flex;align-items:center;justify-content:space-between;padding:12px 6px;border:0;background:transparent;color:#f1f5f9;font-size:14.5px;text-align:left;cursor:pointer;">
                  <span>${pol.label}</span>
                  <span style="width:20px;height:20px;border-radius:50%;border:2px solid ${replyPolicy === pol.id ? "#fff" : "rgba(255,255,255,0.35)"};display:grid;place-items:center;">
                    ${replyPolicy === pol.id ? `<span style="width:10px;height:10px;border-radius:50%;background:#fff;"></span>` : ""}
                  </span>
                </button>
              `).join("")}
            </div>
            <button type="button" id="xc-who-apply" style="width:100%;padding:12px;border-radius:999px;border:0;background:#f8fafc;color:#05070B;font-size:14.5px;font-weight:800;cursor:pointer;">Apply</button>
          </div>
        </div>
      `;

      xComp.style.display = "flex";
      syncComposerToKeyboard();

      const ta = $("xc-text");
      ta.focus();
      ta.setSelectionRange(ta.value.length, ta.value.length);
      ta.oninput = () => {
        draftText = ta.value;
        if (undoStack[undoStack.length - 1] !== draftText) undoStack.push(draftText);
      };

      $("xc-cancel").onclick = () => { xComp.style.display = "none"; };
      $("xc-undo").onclick = () => {
        if (undoStack.length > 1) {
          redoStack.push(undoStack.pop());
          draftText = undoStack[undoStack.length - 1] || "";
          ta.value = draftText;
        }
      };
      $("xc-redo").onclick = () => {
        if (redoStack.length) {
          draftText = redoStack.pop();
          undoStack.push(draftText);
          ta.value = draftText;
        }
      };

      $("xc-who-btn").onclick = () => { $("xc-who-sheet").style.display = "flex"; };
      $("xc-who-close").onclick = () => { $("xc-who-sheet").style.display = "none"; };
      $("xc-who-apply").onclick = () => { $("xc-who-sheet").style.display = "none"; drawXComp(); };
      xComp.querySelectorAll("[data-pick-pol]").forEach(btn => {
        btn.onclick = () => {
          replyPolicy = btn.dataset.pickPol;
          drawXComp();
          $("xc-who-sheet").style.display = "flex";
        };
      });

      $("xc-ic-gallery").onclick = () => $("xc-img-files").click();
      $("xc-ic-cam").onclick = () => $("xc-cam-file").click();
      $("xc-ic-video").onclick = () => $("xc-vid-file").click();
      $("xc-ic-voice").onclick = () => { postType = "reel"; $("xc-vid-file").click(); };
      $("xc-ic-live").onclick = () => { isLiveTag = !isLiveTag; drawXComp(); };
      $("xc-ic-portal").onclick = () => {
        const univs = xfFeedData.universes || [];
        if (!univs.length) return alert("Create a Universe first (+ Universe) to attach a portal button.");
        const names = univs.map((u, i) => `${i + 1}. ${u.name}`).join("\n");
        const pick = prompt("Select Universe number to link (or 0 to remove):\n" + names);
        const idx = Number(pick) - 1;
        selectedUniverseId = univs[idx] ? univs[idx].id : "none";
        drawXComp();
      };
      $("xc-ic-more").onclick = () => {
        draftText += (draftText ? "\n\n1/ " : "1/ ");
        drawXComp();
      };

      async function handleUploadFiles(fileList, forcedType) {
        const files = [...(fileList || [])];
        if (!files.length) return;
        $("xc-publish").textContent = "Uploading...";
        try {
          for (const f of files) {
            const fd = new FormData(); fd.append("media", f);
            const up = await window.api("/api/upload", { method: "POST", body: fd });
            if (up.url || up.mediaUrl) uploadedUrls.push(up.url || up.mediaUrl);
          }
          postType = forcedType || (files[0].type.startsWith("video/") ? "video" : "image");
          drawXComp();
        } catch (err) {
          alert(err.message);
          $("xc-publish").textContent = "Post";
        }
      }

      $("xc-img-files").onchange = e => handleUploadFiles(e.target.files, "image");
      $("xc-cam-file").onchange = e => handleUploadFiles(e.target.files, null);
      $("xc-vid-file").onchange = e => handleUploadFiles(e.target.files, "video");

      $("xc-publish").onclick = async () => {
        const content = $("xc-text").value.trim();
        if (!content && !uploadedUrls.length) return alert("Write something or attach media first.");
        const endpoint = selectedUniverseId !== "none" ? `/api/fields/${selectedUniverseId}/posts` : "/api/field-posts";

        const btn = $("xc-publish");
        btn.disabled = true; btn.textContent = "Posting...";
        try {
          await window.api(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              field_id: selectedUniverseId !== "none" ? selectedUniverseId : null,
              scope: "public_field",
              media_type: postType,
              media_url: uploadedUrls[0] || "",
              media_urls: uploadedUrls,
              tag: isLiveTag ? "LIVE" : "Field",
              content
            })
          });
          xComp.style.display = "none";
          await loadStatusAndXField();
        } catch (err) {
          alert("Could not publish post: " + err.message);
        } finally {
          btn.disabled = false; btn.textContent = "Post";
        }
      };
    }

    drawXComp();
  }

  fabBtn.onclick = () => openXPostComposer();
});

