window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  // Rename bottom dock "Status" button to "Updates"
  document.querySelectorAll('.glass-nav-btn[data-tab="status"] span, .glass-nav-btn[data-tab="status"] small, .glass-nav-btn[data-tab="status"] div').forEach(el => {
    if (el.textContent.trim().toLowerCase() === "status") el.textContent = "Updates";
  });

 const SVG_NS = "http://w3.org";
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
    #tab-panel-status > :not(.xf-updates-head):not(.xf-status-wrap):not(.xf-x-tabs):not(#xf-feed-list) {
      display: none !important;
    }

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

    .xf-status-wrap { position: relative; border-bottom: 1px solid rgba(148, 163, 184, 0.14); }
    .xf-status-strip { display: flex; gap: 8px; overflow-x: auto; padding: 8px 86px 12px 14px; scrollbar-width: none; }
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
    #xf-ip-viewer, #xf-ip-creator {
      display: none; position: fixed; inset: 0; z-index: 3800;
      background: #000; color: #fff; flex-direction: column;
    }
    #xf-ip-viewer.open, #xf-ip-creator.open { display: flex; }
  `;
  document.head.appendChild(st);
  let xfWallpaperKey = localStorage.getItem("sm_xf_wallpaper") || "teal_serenity";
  let xfActiveTab = "for_you";
  let xfStatuses = [];
  let xfFeedData = { meProfile: null, universes: [], myMemberships: [], publicPosts: [], chronologicalPosts: [], myLikes: [], myReposts: [] };
  let xfFollowingIds = new Set();
  let xfIsLoading = true;
  try {
    const cached = JSON.parse(localStorage.getItem("sm_xf_cache") || "null");
    if (cached?.feedData) {
      xfFeedData = cached.feedData;
      xfStatuses = cached.statuses || [];
      xfFollowingIds = new Set(cached.followingIds || []);
      xfIsLoading = false;
    }
  } catch (_) {}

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

  const fabBtn = document.createElement("button");
  fabBtn.type = "button";
  fabBtn.className = "xf-fab";
  fabBtn.title = "New Post";
  fabBtn.textContent = "+";
  document.body.appendChild(fabBtn);

  document.addEventListener("click", e => {
    const btn = e.target.closest(".glass-nav-btn[data-tab]");
    if (!btn) return;
    const tab = btn.dataset.tab;
    sessionStorage.setItem("sm_active_tab", tab);
    const isStatus = tab === "status";
    document.body.classList.toggle("xf-status-active", isStatus);

           if (isStatus) {
      requestAnimationFrame(() => renderStatusAndXField());
      loadStatusAndXField();
    }


    else if (tab === "universe") {
      const uPanel = $("tab-panel-universe");
      if (uPanel) uPanel.innerHTML = "";
    }
  });

  // Real-Time Socket Sync
  const sockPoll = setInterval(() => {
    if (typeof socket !== "undefined" && socket) {
      clearInterval(sockPoll);
      socket.on("field:global_post", () => {
        if (document.body.classList.contains("xf-status-active")) loadStatusAndXField();
      });
      socket.on("field:post_engaged", ({ postId, col, count }) => {
        const target = (xfFeedData.publicPosts || []).find(x => x.id === postId);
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

     async function loadStatusAndXField(isRetry = false) {
    const panel = $("tab-panel-status");
    if (!panel) return;
    applyFieldWallpaper(panel);

    try {
      const [stList, uData] = await Promise.all([
        window.api("/api/statuses").catch(() => null),
        window.api("/api/universe/discover").catch(() => null)
      ]);

      // If auth token wasn't ready yet on refresh, keep cached feed visible and retry once
      if (!uData || uData.error) {
        if (!isRetry) setTimeout(() => loadStatusAndXField(true), 900);
        xfIsLoading = false;
        renderStatusAndXField();
        return;
      }

      if (Array.isArray(stList)) xfStatuses = stList;
      xfFeedData = uData;
      xfFollowingIds = new Set(Array.isArray(uData.followingIds) ? uData.followingIds : []);
      xfIsLoading = false;

      try {
        localStorage.setItem("sm_xf_cache", JSON.stringify({
          statuses: xfStatuses,
          feedData: xfFeedData,
          followingIds: [...xfFollowingIds]
        }));
      } catch (_) {}

      renderStatusAndXField();
    } catch (_) {
      xfIsLoading = false;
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

    $("xf-wa-pen-btn").onclick = () => openIphoneStatusCreator("text");
    $("xf-wa-cam-btn").onclick = () => openIphoneStatusCreator("media");
    $("xf-launch-univ-pill").onclick = () => $("u75-launch-modal")?.classList.add("open");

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

   function parseVideoEmbedHtml(url, aspect = "16/9", maxH = "380px") {
    if (!url) return "";
    const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
    if (yt) {
      const isShort = url.includes("/shorts/");
      return `<div style="width:100%;max-height:${maxH};aspect-ratio:${isShort ? "9/16" : aspect};border-radius:16px;overflow:hidden;background:#000;"><iframe src="https://youtube.com{yt[1]}?playsinline=1" allowfullscreen allow="autoplay; encrypted-media" style="width:100%;height:100%;border:0;"></iframe></div>`;
    }
    const tt = url.match(/tiktok\.com\/.*\/video\/(\d+)/);
    if (tt) {
      return `<div style="width:100%;max-height:430px;aspect-ratio:9/16;border-radius:16px;overflow:hidden;background:#000;"><iframe src="https://tiktok.com{tt[1]}" allowfullscreen style="width:100%;height:100%;border:0;"></iframe></div>`;
    }
    const ig = url.match(/instagram\.com\/(?:p|reel|tv)\/([\w-]+)/);
    if (ig) {
      return `<div style="width:100%;max-height:430px;aspect-ratio:9/16;border-radius:16px;overflow:hidden;background:#000;"><iframe src="https://instagram.com{ig[1]}/embed" allowfullscreen style="width:100%;height:100%;border:0;"></iframe></div>`;
    }
    if (/facebook\.com|fb\.watch/.test(url)) {
      const fbSrc = `https://facebook.com{encodeURIComponent(url)}&show_text=false`;
      return `<div style="width:100%;max-height:${maxH};aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:#000;"><iframe src="${fbSrc}" allowfullscreen style="width:100%;height:100%;border:0;"></iframe></div>`;
    }
    return `<div style="width:100%;max-height:${maxH};aspect-ratio:${aspect};border-radius:16px;overflow:hidden;background:#000;"><video src="${url}" controls playsinline style="width:100%;height:100%;object-fit:cover;"></video></div>`;
  }

  function renderXPostMedia(p) {
    if (Array.isArray(p.media_urls) && p.media_urls.length > 1) {
      return `<div class="xf-carousel">${p.media_urls.map(u => `<img src="${u}" alt="">`).join("")}</div>`;
    }
    const url = (Array.isArray(p.media_urls) && p.media_urls[0]) || p.media_url;
    if (!url) return "";

    if (p.media_type === "reel") return parseVideoEmbedHtml(url, "9/16", "410px");
    if (p.media_type === "video") return parseVideoEmbedHtml(url, "16/9", "360px");
    return `<img src="${url}" alt="" style="width:100%;max-height:360px;object-fit:cover;border-radius:16px;border:1px solid rgba(148,163,184,0.18);">`;
  }
  const ipCreator = document.createElement("div");
  ipCreator.id = "xf-ip-creator";
  document.body.appendChild(ipCreator);

  const IP_COLORS = ["#075e54", "#7e5a7f", "#1d4ed8", "#7c3aed", "#be123c", "#0f172a"];
  const IP_FONTS = [
    { label: "Sans", css: "system-ui, sans-serif" },
    { label: "Serif", css: "Georgia, serif" },
    { label: "Mono", css: "monospace" },
    { label: "Script", css: "cursive" }
  ];

  function openIphoneStatusCreator(initialMode = "text") {
    let mode = initialMode;
    let colorIdx = mode === "text" ? 1 : 0;
    let fontIdx = 0;
    let uploadedMediaUrl = "";
    let uploadedMediaType = "image";
    let uploadedAudioUrl = "";
    let mediaRec = null;
    let audioChunks = [];

    function drawCreator() {
      const meProf = getMyRealProfile();
      ipCreator.style.background = mode === "text" ? IP_COLORS[colorIdx] : "#0b141a";

      const rightTools = mode === "text"
        ? `<div style="display:flex;gap:8px;"><button type="button" id="ipc-font" class="xf-glass-btn" style="width:38px;height:38px;justify-content:center;padding:0;">Aa</button><button type="button" id="ipc-color" class="xf-glass-btn" style="width:38px;height:38px;justify-content:center;padding:0;">🎨</button></div>`
        : `<span style="width:38px;"></span>`;

      let stageHtml = "";
      if (mode === "text") {
        stageHtml = `<textarea id="ipc-text" placeholder="Type a status" style="width:100%;max-width:520px;background:transparent;border:0;outline:none;color:#fff;font-size:30px;font-weight:700;text-align:center;resize:none;font-family:${IP_FONTS[fontIdx].css};" rows="4"></textarea>`;
      } else if (mode === "media") {
        const preview = uploadedMediaUrl
          ? (uploadedMediaType === "video"
              ? `<video src="${uploadedMediaUrl}" controls style="max-height:48dvh;border-radius:18px;"></video>`
              : `<img src="${uploadedMediaUrl}" style="max-height:48dvh;border-radius:18px;">`)
          : `<div style="padding:36px;border:1.5px dashed rgba(255,255,255,0.3);border-radius:20px;width:100%;opacity:0.85;">Tap below to capture or choose from gallery</div>`;
        stageHtml = `
          <div style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;width:100%;max-width:440px;">
            ${preview}
            <div style="display:flex;gap:8px;">
              <button type="button" id="ipc-open-cam" class="xf-glass-btn active">📷 Camera</button>
              <button type="button" id="ipc-pick-media" class="xf-glass-btn">🖼️ Gallery</button>
            </div>
            <input type="file" id="ipc-file" accept="image/*,video/*" hidden>
            <input id="ipc-caption" class="field-input" style="background:rgba(255,255,255,0.12);color:#fff;border-color:rgba(255,255,255,0.2);border-radius:999px;" placeholder="Add a caption...">
          </div>`;
      } else {
        stageHtml = `
          <div style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:14px;">
            <div style="font-size:48px;">🎙️</div>
            <div id="ipc-rec-status" style="font-size:15px;font-weight:700;">${uploadedAudioUrl ? "Voice update ready!" : "Tap to record voice update"}</div>
            <button type="button" id="ipc-rec-btn" class="xf-glass-btn active" style="padding:12px 22px;font-size:14px;">● Start Recording</button>
            ${uploadedAudioUrl ? `<audio src="${uploadedAudioUrl}" controls></audio>` : ""}
          </div>`;
      }

      ipCreator.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 18px;">
          <button type="button" id="ipc-close" class="xf-glass-btn" style="width:38px;height:38px;justify-content:center;padding:0;">✕</button>
          <button type="button" id="ipc-post-btn" class="xf-glass-btn active" style="padding:8px 18px;">Post ➤</button>
          ${rightTools}
        </div>
        <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;">${stageHtml}</div>
        <div style="padding:12px 16px calc(16px + env(safe-area-inset-bottom));display:flex;justify-content:center;gap:8px;background:rgba(0,0,0,0.32);">
          <button type="button" class="xf-glass-btn ${mode === "media" ? "active" : ""}" data-ipm="media">Photo / Video</button>
          <button type="button" class="xf-glass-btn ${mode === "text" ? "active" : ""}" data-ipm="text">Text</button>
          <button type="button" class="xf-glass-btn ${mode === "voice" ? "active" : ""}" data-ipm="voice">Voice</button>
        </div>
      `;

      ipCreator.classList.add("open");
      $("ipc-close").onclick = () => ipCreator.classList.remove("open");
      ipCreator.querySelectorAll("[data-ipm]").forEach(b => { b.onclick = () => { mode = b.dataset.ipm; drawCreator(); }; });
      if ($("ipc-font")) $("ipc-font").onclick = () => { fontIdx = (fontIdx + 1) % IP_FONTS.length; drawCreator(); };
      if ($("ipc-color")) $("ipc-color").onclick = () => { colorIdx = (colorIdx + 1) % IP_COLORS.length; drawCreator(); };

      async function uploadStatusFile(file, forcedType) {
        if (!file) return;
        if ($("ipc-pick-media")) $("ipc-pick-media").textContent = "Uploading...";
        try {
          const fd = new FormData(); fd.append("file", file);
          const up = await window.api("/api/field-upload", { method: "POST", body: fd });
          uploadedMediaUrl = up.url || "";
          uploadedMediaType = forcedType || (file.type.startsWith("video/") ? "video" : "image");
          drawCreator();
        } catch (err) {
          alert(err.message);
          if ($("ipc-pick-media")) $("ipc-pick-media").textContent = "🖼️ Gallery";
        }
      }

      if ($("ipc-open-cam")) {
        $("ipc-open-cam").onclick = () => openDeviceCameraModal((f, t) => uploadStatusFile(f, t));
      }
      if ($("ipc-pick-media")) {
        $("ipc-pick-media").onclick = () => $("ipc-file").click();
        $("ipc-file").onchange = e => uploadStatusFile(e.target.files?.[0], null);
      }

      if ($("ipc-rec-btn")) {
        $("ipc-rec-btn").onclick = async () => {
          if (mediaRec && mediaRec.state === "recording") { mediaRec.stop(); return; }
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          audioChunks = [];
          mediaRec = new MediaRecorder(stream);
          mediaRec.ondataavailable = ev => { if (ev.data.size) audioChunks.push(ev.data); };
          mediaRec.onstop = async () => {
            stream.getTracks().forEach(t => t.stop());
            $("ipc-rec-status").textContent = "Uploading voice update...";
            const blob = new Blob(audioChunks, { type: "audio/webm" });
            const fd = new FormData(); fd.append("file", blob, "voice-status.webm");
            const up = await window.api("/api/field-upload", { method: "POST", body: fd });
            uploadedAudioUrl = up.url || "";
            drawCreator();
          };
          mediaRec.start();
          $("ipc-rec-btn").textContent = "■ Stop Recording";
          $("ipc-rec-status").textContent = "Recording live...";
        };
      }

      $("ipc-post-btn").onclick = async () => {
        const payload = {
          type: mode === "media" ? uploadedMediaType : mode,
          text_content: $("ipc-text")?.value.trim() || "",
          caption: $("ipc-caption")?.value.trim() || "",
          media_url: mode === "media" ? uploadedMediaUrl : "",
          audio_url: mode === "voice" ? uploadedAudioUrl : "",
          bg_color: IP_COLORS[colorIdx],
          font_style: IP_FONTS[fontIdx].css,
          user_name: meProf.display_name,
          user_avatar: meProf.avatar_url
        };
        if (payload.type === "text" && !payload.text_content) return alert("Type a status message first.");
        if ((payload.type === "image" || payload.type === "video") && !payload.media_url) return alert("Select or capture a photo/video first.");
        if (payload.type === "voice" && !payload.audio_url) return alert("Record a voice note first.");

        $("ipc-post-btn").disabled = true; $("ipc-post-btn").textContent = "Sending...";
        try {
          await window.api("/api/statuses", {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
          });
          ipCreator.classList.remove("open");
          loadStatusAndXField();
        } catch (err) {
          alert(err.message);
        } finally {
          $("ipc-post-btn").disabled = false; $("ipc-post-btn").textContent = "Post ➤";
        }
      };
    }

    drawCreator();
  }

  const ipViewer = document.createElement("div");
  ipViewer.id = "xf-ip-viewer";
  document.body.appendChild(ipViewer);

  function openIphoneStatusViewer(startUid) {
    const orderedUids = [];
    xfStatuses.forEach(s => { if (!orderedUids.includes(s.user_id)) orderedUids.push(s.user_id); });
    let userIdx = Math.max(0, orderedUids.indexOf(startUid));
    let slideIdx = 0;
    let slideTimer = null;
    const myUid = getMyUid();

    function renderSlide() {
      clearTimeout(slideTimer);
      const currentUid = orderedUids[userIdx];
      if (!currentUid) { ipViewer.classList.remove("open"); return; }

      const userStories = xfStatuses.filter(s => s.user_id === currentUid);
      if (slideIdx >= userStories.length) { userIdx++; slideIdx = 0; return renderSlide(); }
      if (slideIdx < 0) { userIdx = Math.max(0, userIdx - 1); slideIdx = 0; return renderSlide(); }

      const s = userStories[slideIdx];
      const isMine = s.user_id === myUid;
      const cleanTxt = cleanStatusText(s.text_content);
      const av = (s.user_avatar && !s.user_avatar.includes("placehold")) ? s.user_avatar : FALLBACK_AV;

      let centerStage = "";
      if (s.type === "video" && s.media_url) {
        centerStage = `<video src="${s.media_url}" autoplay playsinline style="max-width:100%;max-height:70dvh;border-radius:16px;"></video>`;
      } else if (s.media_url) {
        centerStage = `<img src="${s.media_url}" style="max-width:100%;max-height:70dvh;object-fit:contain;border-radius:16px;">`;
      } else if (s.type === "voice" && s.audio_url) {
        centerStage = `<div style="text-align:center;"><div style="font-size:52px;margin-bottom:14px;">🎧</div><audio src="${s.audio_url}" autoplay controls></audio></div>`;
      } else {
        centerStage = `<div style="font-size:28px;font-weight:800;text-align:center;max-width:520px;font-family:${s.font_style || "inherit"};">${cleanTxt}</div>`;
      }

      const footerHtml = !isMine
        ? `<div style="padding:12px 14px 18px;background:linear-gradient(0deg,rgba(0,0,0,0.75),transparent);display:flex;flex-direction:column;gap:10px;z-index:5;">
            <div style="display:flex;justify-content:center;gap:10px;">
              ${["❤️", "😂", "😮", "😢", "🙏", "🔥"].map(em => `<button type="button" class="xf-glass-btn" style="font-size:18px;padding:6px 10px;" data-ipv-react="${em}">${em}</button>`).join("")}
            </div>
            <div style="display:flex;gap:8px;">
              <input id="ipv-reply-inp" class="field-input" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.25);border-radius:999px;" placeholder="Reply to ${s.user_name || "contact"}...">
              <button type="button" id="ipv-reply-send" class="xf-glass-btn active">Send ➤</button>
            </div>
          </div>`
        : `<div style="padding:14px;text-align:center;font-size:12px;opacity:0.75;">Tap right side to skip · Tap ‹ to return</div>`;

      ipViewer.style.background = !s.media_url ? (s.bg_color || "#075e54") : "#000";
      ipViewer.innerHTML = `
        <div style="padding:12px 14px 8px;display:flex;flex-direction:column;gap:10px;background:linear-gradient(180deg,rgba(0,0,0,0.6),transparent);z-index:5;">
          <div style="display:flex;gap:4px;">
            ${userStories.map((_, i) => `<div style="flex:1;height:2.5px;border-radius:999px;background:${i <= slideIdx ? "#fff" : "rgba(255,255,255,0.32)"};"></div>`).join("")}
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <div style="display:flex;align-items:center;gap:10px;">
              <button type="button" id="ipv-back" class="xf-glass-btn" style="padding:5px 10px;">‹</button>
              <img src="${av}" style="width:34px;height:34px;border-radius:50%;object-fit:cover;">
              <div>
                <div style="font-size:14px;font-weight:750;">${isMine ? "My status" : (s.user_name || "Contact")}</div>
                <div style="font-size:11px;opacity:0.75;">${new Date(s.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
              </div>
            </div>
            ${isMine ? `<button type="button" id="ipv-del" class="xf-glass-btn" style="color:#fca5a5;">Delete</button>` : ""}
          </div>
        </div>
        <div id="ipv-tap-stage" style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;position:relative;cursor:pointer;">
          ${centerStage}
          ${s.caption ? `<div style="margin-top:14px;padding:8px 16px;border-radius:999px;background:rgba(0,0,0,0.55);font-size:14px;">${s.caption}</div>` : ""}
        </div>
        ${footerHtml}
      `;

      ipViewer.classList.add("open");
      $("ipv-back").onclick = () => { clearTimeout(slideTimer); ipViewer.classList.remove("open"); };

      if ($("ipv-del")) {
        $("ipv-del").onclick = async () => {
          await window.api(`/api/statuses/${s.id}`, { method: "DELETE" });
          xfStatuses = xfStatuses.filter(x => x.id !== s.id);
          ipViewer.classList.remove("open");
          renderStatusAndXField();
        };
      }

      $("ipv-tap-stage").onclick = e => {
        if (e.target.tagName === "AUDIO" || e.target.tagName === "VIDEO") return;
        const rect = $("ipv-tap-stage").getBoundingClientRect();
        if (e.clientX - rect.left < rect.width * 0.32) slideIdx--;
        else slideIdx++;
        renderSlide();
      };

      async function sendStatusReplyText(txt) {
        await window.api(`/api/statuses/${s.id}/reply`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ownerId: s.user_id, message: txt, statusPreview: cleanTxt || s.caption || s.type })
        });
        if (typeof showPopupNotification === "function") showPopupNotification("Sent", `Delivered to ${s.user_name}`);
      }

      ipViewer.querySelectorAll("[data-ipv-react]").forEach(btn => {
        btn.onclick = async () => { await sendStatusReplyText(btn.dataset.ipvReact); slideIdx++; renderSlide(); };
      });
      if ($("ipv-reply-send")) {
        $("ipv-reply-send").onclick = async () => {
          const val = $("ipv-reply-inp").value.trim();
          if (!val) return;
          await sendStatusReplyText(val);
          $("ipv-reply-inp").value = "";
          slideIdx++; renderSlide();
        };
      }

      slideTimer = setTimeout(() => { slideIdx++; renderSlide(); }, s.type === "video" ? 10000 : 5000);
    }

    renderSlide();
  }

  const viewedInSession = new Set();
  const postViewObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const pid = entry.target.dataset.postId;
      if (!pid || viewedInSession.has(pid)) return;
      viewedInSession.add(pid);
      window.api(`/api/field-posts/${pid}/engage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "view" })
      }).catch(() => {});
    });
  }, { threshold: 0.6 });

  function renderPostsInX(feedBox, joinedUnivIds) {
    const myUid = getMyUid();
    const myLikesSet = new Set(xfFeedData.myLikes || []);
    const myRepostsSet = new Set(xfFeedData.myReposts || []);
    let posts = xfActiveTab === "following"
      ? (xfFeedData.chronologicalPosts || xfFeedData.publicPosts || []).filter(p => xfFollowingIds.has(p.author_id) || joinedUnivIds.has(p.field_id))
      : (xfFeedData.publicPosts || []);

    if (!posts.length && xfIsLoading) {
  feedBox.innerHTML = `<div style="text-align:center;padding:44px 20px;opacity:0.65;font-size:13.5px;">Loading your feed...</div>`;
  return;
}

    if (!posts.length) {
      feedBox.innerHTML = `
        <div style="text-align:center;padding:44px 20px;opacity:0.85;">
          <div style="font-weight:800;font-size:15px;">${xfActiveTab === "following" ? "Follow creators to see their posts here" : "No posts in the Field yet"}</div>
          <div style="font-size:12.5px;opacity:0.75;margin-top:4px;">Tap the <b>+</b> button at the bottom right to share a post, photo, or video.</div>
        </div>
      `;
      return;
    }

    const postMap = new Map(posts.map(x => [x.id, x]));

    posts.forEach(rawPost => {
      const isPureRepost = rawPost.media_type === "repost" && rawPost.repost_of_id;
      const p = isPureRepost ? (rawPost.parentPost || postMap.get(rawPost.repost_of_id) || rawPost) : rawPost;
      const quotedPost = (!isPureRepost && rawPost.repost_of_id) ? (rawPost.parentPost || postMap.get(rawPost.repost_of_id)) : null;

      const row = document.createElement("article");
      row.className = "xf-post";
      row.dataset.postId = p.id;
      row.style.flexDirection = "column";
      row.style.gap = "6px";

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

      const repostBannerHtml = isPureRepost
        ? `<div style="display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:750;color:var(--xf-muted);padding-left:28px;">🔁 <span>${rawPost.reposted_by_name || rawPost.author_name} reposted</span></div>`
        : "";

      const followBtnHtml = (!isMe && p.author_id)
        ? `<button type="button" class="xf-glass-btn ${isFollowing ? "active" : ""}" style="padding:4px 11px;font-size:11px;margin-left:auto;" data-x-follow="${p.author_id}">${isFollowing ? "Following" : "Follow"}</button>`
        : "";

      const quoteCardHtml = quotedPost
        ? `<div style="padding:10px 12px;border-radius:14px;border:1px solid rgba(148,163,184,0.22);background:rgba(255,255,255,0.03);display:flex;flex-direction:column;gap:5px;">
            <div style="display:flex;align-items:center;gap:6px;font-size:12px;">
              <img src="${quotedPost.author_avatar || FALLBACK_AV}" style="width:18px;height:18px;border-radius:50%;object-fit:cover;">
              <strong>${quotedPost.author_name || "Member"}</strong>
              <span style="color:var(--xf-muted);">@${quotedPost.author_username || "user"}</span>
            </div>
            ${quotedPost.content ? `<div style="font-size:13px;line-height:1.45;">${quotedPost.content}</div>` : ""}
            ${renderXPostMedia(quotedPost)}
          </div>`
        : "";

      const visitUnivHtml = p.field_id
        ? `<button type="button" class="xf-visit-univ-btn" data-visit-univ="${p.field_id}"><span>${visitLabel}</span><span>→</span></button>`
        : "";

      row.innerHTML = `
        ${repostBannerHtml}
        <div style="display:flex;gap:11px;width:100%;">
          <img class="xf-post-av" src="${avSrc}" alt="">
          <div class="xf-post-main">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:13.5px;">
              <strong style="font-weight:800;">${author}</strong>
              <span style="color:var(--xf-muted);font-size:12px;">${handle} · ${new Date(p.created_at).toLocaleDateString([], { month: "short", day: "numeric" })}</span>
              ${followBtnHtml}
            </div>

            ${p.content ? `<div style="font-size:14.5px;line-height:1.52;white-space:pre-wrap;">${p.content}</div>` : ""}
            ${renderXPostMedia(p)}
            ${quoteCardHtml}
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
        if (res.active) myLikesSet.add(p.id);
        else myLikesSet.delete(p.id);
        xfFeedData.myLikes = [...myLikesSet];
        this.style.color = res.active ? "#f43f5e" : "inherit";
        this.querySelector("svg").style.fill = res.active ? "#f43f5e" : "none";
        this.querySelector("span").textContent = String(res.sparks_count);
      };

      row.querySelector("[data-x-rep]").onclick = function () {
        openRepostActionSheet(p, isReposted, async () => {
          const res = await window.api(`/api/field-posts/${p.id}/engage`, {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "repost" })
          });
          if (res.active) myRepostsSet.add(p.id);
          else myRepostsSet.delete(p.id);
          xfFeedData.myReposts = [...myRepostsSet];
          await loadStatusAndXField();
        });
      };

            const comBox = row.querySelector(`#xf-com-box-${p.id}`);
      const comBtn = row.querySelector("[data-x-com]");

      async function loadAndRenderComments() {
        const list = await window.api(`/api/field-posts/${p.id}/comments`).catch(() => []);
        const itemsHtml = list.length
          ? list.map(c => `<div style="padding:7px 10px;border-radius:10px;background:rgba(255,255,255,0.06);font-size:12.5px;"><b>${c.author_name || "Member"}:</b> ${c.content}</div>`).join("")
          : `<div style="font-size:12px;opacity:0.65;padding:4px 2px;">No replies yet. Be the first to reply!</div>`;

        comBox.innerHTML = `
          ${itemsHtml}
          <div style="display:flex;gap:6px;margin-top:4px;">
            <input class="field-input" style="flex:1;padding:7px 10px;font-size:12.5px;background:rgba(255,255,255,0.08);color:inherit;border-color:rgba(255,255,255,0.18);" placeholder="Post your reply...">
            <button type="button" class="xf-glass-btn active">Reply</button>
          </div>
        `;

        const inp = comBox.querySelector("input");
        const sendBtn = comBox.querySelector("button");
        inp.focus();

        const submitReply = async () => {
          const text = inp.value.trim();
          if (!text) return;
          sendBtn.disabled = true;
          sendBtn.textContent = "...";
          try {
            const res = await window.api(`/api/field-posts/${p.id}/comments`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ content: text })
            });
            document.querySelectorAll(`[data-count-for="${p.id}-replies_count"]`).forEach(el => {
              el.textContent = String(res.replies_count || list.length + 1);
            });
            await loadAndRenderComments();
          } catch (err) {
            alert("Reply failed: " + err.message);
            sendBtn.disabled = false;
            sendBtn.textContent = "Reply";
          }
        };

        sendBtn.onclick = submitReply;
        inp.onkeydown = e => { if (e.key === "Enter") submitReply(); };
      }

      comBtn.onclick = async () => {
        const isOpen = comBox.style.display === "flex";
        comBox.style.display = isOpen ? "none" : "flex";
        if (!isOpen) await loadAndRenderComments();
      };

      feedBox.appendChild(row);
      postViewObserver.observe(row);
    });
  }
  const camModal = document.createElement("div");
  camModal.id = "xf-live-camera-modal";
  camModal.style.cssText = "display:none;position:fixed;inset:0;z-index:3950;background:#000;color:#fff;flex-direction:column;";
  document.body.appendChild(camModal);

  function openDeviceCameraModal(onCapturedFile) {
    let facingMode = "environment";
    let activeStream = null;
    let vidRecorder = null;
    let vidChunks = [];

    async function startStream() {
      if (activeStream) activeStream.getTracks().forEach(t => t.stop());
      try {
        activeStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode }, audio: true });
        const vidEl = $("xf-cam-preview");
        if (vidEl) vidEl.srcObject = activeStream;
      } catch (err) {
        alert("Camera access denied or unavailable: " + err.message);
        closeCam();
      }
    }

    function closeCam() {
      if (activeStream) activeStream.getTracks().forEach(t => t.stop());
      camModal.style.display = "none";
    }

    camModal.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 18px;z-index:5;">
        <button type="button" id="xf-cam-close" class="xf-glass-btn">✕</button>
        <span style="font-size:13px;font-weight:750;">Camera</span>
        <button type="button" id="xf-cam-flip" class="xf-glass-btn">🔄 Flip</button>
      </div>
      <div style="flex:1;display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative;">
        <video id="xf-cam-preview" autoplay playsinline muted style="width:100%;height:100%;object-fit:cover;"></video>
      </div>
      <div style="padding:18px 20px calc(22px + env(safe-area-inset-bottom));display:flex;align-items:center;justify-content:space-around;background:rgba(0,0,0,0.75);">
        <button type="button" id="xf-cam-rec" class="xf-glass-btn" style="padding:10px 16px;">🔴 Record Video</button>
        <button type="button" id="xf-cam-snap" style="width:66px;height:66px;border-radius:50%;border:4px solid #fff;background:rgba(255,255,255,0.28);cursor:pointer;" title="Take Photo"></button>
        <span style="width:90px;"></span>
      </div>
    `;

    camModal.style.display = "flex";
    $("xf-cam-close").onclick = closeCam;
    $("xf-cam-flip").onclick = () => {
      facingMode = facingMode === "environment" ? "user" : "environment";
      startStream();
    };

    $("xf-cam-snap").onclick = () => {
      const vidEl = $("xf-cam-preview");
      if (!vidEl || !vidEl.videoWidth) return;
      const canvas = document.createElement("canvas");
      canvas.width = vidEl.videoWidth;
      canvas.height = vidEl.videoHeight;
      canvas.getContext("2d").drawImage(vidEl, 0, 0);
      canvas.toBlob(blob => {
        if (!blob) return;
        const file = new File([blob], `camera-${Date.now()}.jpg`, { type: "image/jpeg" });
        closeCam();
        onCapturedFile(file, "image");
      }, "image/jpeg", 0.9);
    };

    $("xf-cam-rec").onclick = () => {
      if (vidRecorder && vidRecorder.state === "recording") { vidRecorder.stop(); return; }
      if (!activeStream) return;
      vidChunks = [];
      vidRecorder = new MediaRecorder(activeStream);
      vidRecorder.ondataavailable = ev => { if (ev.data.size) vidChunks.push(ev.data); };
      vidRecorder.onstop = () => {
        const blob = new Blob(vidChunks, { type: "video/webm" });
        const file = new File([blob], `camera-vid-${Date.now()}.webm`, { type: "video/webm" });
        closeCam();
        onCapturedFile(file, "video");
      };
      vidRecorder.start();
      $("xf-cam-rec").textContent = "⏹ Stop & Use";
      $("xf-cam-rec").style.background = "#ef4444";
    };

    startStream();
  }

  const repSheet = document.createElement("div");
  repSheet.id = "xf-repost-sheet";
  repSheet.style.cssText = "display:none;position:fixed;inset:0;z-index:3920;background:rgba(0,0,0,0.65);align-items:flex-end;justify-content:center;";
  document.body.appendChild(repSheet);

  function openRepostActionSheet(post, alreadyReposted, onDirectRepost) {
    repSheet.innerHTML = `
      <div style="width:min(520px,100%);background:#0d171f;border-top-left-radius:24px;border-top-right-radius:24px;border-top:1px solid rgba(255,255,255,0.14);padding:18px 18px 26px;display:flex;flex-direction:column;gap:10px;color:#f1f5f9;">
        <button type="button" id="xrs-direct" style="display:flex;align-items:center;gap:12px;padding:12px 8px;border:0;background:transparent;color:inherit;font-size:15.5px;font-weight:750;cursor:pointer;">
          <span>🔁</span>
          <span>${alreadyReposted ? "Undo Repost" : "Repost"}</span>
        </button>
        <button type="button" id="xrs-quote" style="display:flex;align-items:center;gap:12px;padding:12px 8px;border:0;background:transparent;color:inherit;font-size:15.5px;font-weight:750;cursor:pointer;">
          <span>✍️</span>
          <span>Quote</span>
        </button>
        <button type="button" id="xrs-cancel" class="xf-glass-btn" style="width:100%;justify-content:center;padding:11px;margin-top:4px;">Cancel</button>
      </div>
    `;
    repSheet.style.display = "flex";
    $("xrs-cancel").onclick = () => { repSheet.style.display = "none"; };
    $("xrs-direct").onclick = async () => { repSheet.style.display = "none"; await onDirectRepost(); };
    $("xrs-quote").onclick = () => { repSheet.style.display = "none"; openXPostComposer(post); };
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
    xComp.style.top = "0px";
    xComp.style.height = "100%";
    const vv = window.visualViewport;
    if (vv) {
      const kbGap = Math.max(0, window.innerHeight - (vv.height + vv.offsetTop));
      xComp.style.paddingBottom = kbGap + "px";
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

  function openXPostComposer(quotedPost = null) {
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

      const quotePreview = quotedPost
        ? `<div style="padding:10px 12px;border-radius:14px;border:1px solid rgba(148,163,184,0.22);background:rgba(255,255,255,0.04);font-size:13px;">
            <div style="font-weight:750;margin-bottom:3px;">Quoting ${quotedPost.author_name || "Member"}</div>
            <div style="opacity:0.85;">${quotedPost.content || "[Media Post]"}</div>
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
              <textarea id="xc-text" rows="4" placeholder="${quotedPost ? "Add a comment..." : "What’s happening?"}" style="width:100%;background:transparent;border:0;outline:none;color:inherit;font-size:17px;line-height:1.45;resize:none;">${draftText}</textarea>
            </div>
          </div>
          ${tagBadges ? `<div style="display:flex;gap:6px;flex-wrap:wrap;">${tagBadges}</div>` : ""}
          ${previewStrip}
          ${quotePreview}
        </div>

        <div style="flex-shrink:0;background:rgba(10, 22, 30, 0.96);border-top:1px solid rgba(148,163,184,0.16);">
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 14px;border-bottom:1px solid rgba(148,163,184,0.12);">
            <button type="button" id="xc-who-btn" style="border:0;background:transparent;color:var(--xf-muted,#94a3b8);font-size:12.5px;font-weight:700;display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
              <span>🌐 ${replyLabel}</span>
            </button>
            <div style="display:flex;align-items:center;gap:12px;color:var(--xf-muted,#94a3b8);">
              <button type="button" id="xc-undo" style="border:0;background:transparent;color:inherit;cursor:pointer;padding:2px;">↶</button>
              <button type="button" id="xc-redo" style="border:0;background:transparent;color:inherit;cursor:pointer;padding:2px;">↷</button>
            </div>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;color:var(--xf-muted,#94a3b8);">
            <button type="button" id="xc-ic-gallery" style="border:0;background:transparent;color:inherit;cursor:pointer;padding:4px;" title="Gallery / Carousel">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            </button>
            <button type="button" id="xc-ic-cam" style="border:0;background:transparent;color:inherit;cursor:pointer;padding:4px;" title="Open Device Camera">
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
        btn.onclick = () => { replyPolicy = btn.dataset.pickPol; drawXComp(); $("xc-who-sheet").style.display = "flex"; };
      });

      async function uploadFieldFiles(fileList, forcedType) {
        const files = [...(fileList || [])];
        if (!files.length) return;
        $("xc-publish").disabled = true;
        $("xc-publish").textContent = "Uploading...";
        try {
          for (const f of files) {
            const fd = new FormData();
            fd.append("file", f);
            const up = await window.api("/api/field-upload", { method: "POST", body: fd });
            if (up.url) uploadedUrls.push(up.url);
          }
          postType = forcedType || (files[0].type.startsWith("video/") ? "video" : "image");
          drawXComp();
        } catch (err) {
          alert("Upload error: " + err.message);
        } finally {
          if ($("xc-publish")) {
            $("xc-publish").disabled = false;
            $("xc-publish").textContent = "Post";
          }
        }
      }

      $("xc-ic-gallery").onclick = () => $("xc-img-files").click();
      $("xc-ic-cam").onclick = () => openDeviceCameraModal((file, type) => uploadFieldFiles([file], type));
            $("xc-ic-video").onclick = () => {
        const link = prompt("Paste a TikTok, YouTube, Instagram, or Facebook video link to embed in-app — OR leave blank and click OK to upload a video file from your device:");
        if (link && link.trim().startsWith("http")) {
          uploadedUrls = [link.trim()];
          postType = "video";
          drawXComp();
        } else if (link !== null) {
          $("xc-vid-file").click();
        }
      };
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
      $("xc-ic-more").onclick = () => { draftText += (draftText ? "\n\n1/ " : "1/ "); drawXComp(); };

      $("xc-img-files").onchange = e => uploadFieldFiles(e.target.files, "image");
      $("xc-vid-file").onchange = e => uploadFieldFiles(e.target.files, "video");

      $("xc-publish").onclick = async () => {
        const content = $("xc-text").value.trim();
        if (!content && !uploadedUrls.length && !quotedPost) return alert("Write something or attach media first.");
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
              repost_of_id: quotedPost ? quotedPost.id : null,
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
    // Pre-render & guard #tab-panel-status so the old Super Status screen never flashes
    setTimeout(() => {
    const p = $("tab-panel-status");
    if (p) {
      renderStatusAndXField();
      new MutationObserver(() => {
        if (p.querySelector("#ss-hero-create, #ss-cards-grid")) renderStatusAndXField();
      }).observe(p, { childList: true });
    }
    if (sessionStorage.getItem("sm_active_tab") === "status") {
      document.querySelector('.glass-nav-btn[data-tab="status"]')?.click();
    }
  }, 0);

});
