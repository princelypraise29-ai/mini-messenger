window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const SVG_NS = ["http://www", "w3", "org/2000/svg"].join(".");
  const TG_PATTERN = "data:image/svg+xml;utf8," + encodeURIComponent(
    `<svg xmlns="${SVG_NS}" width="120" height="120" viewBox="0 0 120 120" fill="none" stroke="rgba(255,255,255,0.045)" stroke-width="1.2"><circle cx="24" cy="24" r="10"/><path d="M78 18l10 18H68z"/><rect x="18" y="76" width="16" height="16" rx="4"/><path d="M76 84c6-8 16-8 22 0"/><circle cx="60" cy="56" r="4"/></svg>`
  );

  const FALLBACK_AV = "data:image/svg+xml;utf8," + encodeURIComponent(
    `<svg xmlns="${SVG_NS}" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="#334155"/><circle cx="40" cy="31" r="14" fill="#fff"/><path d="M16 70c4-14 44-14 48 0" fill="#fff"/></svg>`
  );

  const FIELD_WALLPAPERS = {
    teal_serenity: {
      name: "Teal Serenity",
      bg: `url("${TG_PATTERN}"), linear-gradient(160deg, #071921 0%, #0d2b36 52%, #091e28 100%)`,
      card: "rgba(255, 255, 255, 0.03)",
      text: "#f1f5f9",
      muted: "#94a3b8"
    },
    midnight_aurora: {
      name: "Midnight Aurora",
      bg: `url("${TG_PATTERN}"), linear-gradient(160deg, #060913 0%, #0f172a 55%, #131c33 100%)`,
      card: "rgba(255, 255, 255, 0.03)",
      text: "#f8fafc",
      muted: "#94a3b8"
    },
    amethyst_silk: {
      name: "Amethyst Silk",
      bg: `url("${TG_PATTERN}"), linear-gradient(160deg, #10081c 0%, #1e1035 55%, #150b26 100%)`,
      card: "rgba(255, 255, 255, 0.03)",
      text: "#faf5ff",
      muted: "#c4b5fd"
    },
    emerald_mist: {
      name: "Emerald Mist",
      bg: `url("${TG_PATTERN}"), linear-gradient(160deg, #051611 0%, #0b2e23 55%, #071f18 100%)`,
      card: "rgba(255, 255, 255, 0.03)",
      text: "#ecfdf5",
      muted: "#a7f3d0"
    },
    daylight_pearl: {
      name: "Daylight Pearl",
      bg: `url("${TG_PATTERN}"), linear-gradient(160deg, #eef6f8 0%, #e3eff4 55%, #edf4f7 100%)`,
      card: "rgba(255, 255, 255, 0.72)",
      text: "#0f172a",
      muted: "#475569"
    }
  };

  const st = document.createElement("style");
  st.textContent = `
    body.xf-status-active #sidebar .ios-nav,
    body.xf-status-active #sidebar #segments-bar { display: none !important; }
    #tab-panel-status { padding: 0 0 110px !important; min-height: 100dvh; transition: background 0.35s ease; }

    /* Blended Brand-Colorless Frosted Glass Buttons */
    .xf-glass-btn {
      padding: 6px 13px; border-radius: 999px;
      border: 1px solid rgba(148, 163, 184, 0.28);
      background: rgba(255, 255, 255, 0.07);
      backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
      color: inherit; font-size: 12px; font-weight: 700; cursor: pointer;
      transition: background 0.18s, transform 0.14s;
    }
    .xf-glass-btn:hover { background: rgba(255, 255, 255, 0.14); }
    .xf-glass-btn:active { transform: scale(0.95); }
    .xf-glass-btn.active {
      background: rgba(255, 255, 255, 0.20);
      border-color: rgba(255, 255, 255, 0.45);
    }

    /* 2x-Smaller WhatsApp Horizontal Status Bar */
    .xf-status-strip {
      display: flex; gap: 8px; overflow-x: auto;
      padding: calc(12px + env(safe-area-inset-top)) 14px 10px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.14);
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
    .xf-st-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.82; }
    .xf-st-shade { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0.72) 100%); }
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

    /* X Tabs & Wallpaper Bar */
    .xf-x-tabs {
      position: sticky; top: 0; z-index: 20; display: flex;
      backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
      background: rgba(8, 15, 22, 0.65); border-bottom: 1px solid rgba(148, 163, 184, 0.14);
    }
    .xf-x-tab {
      flex: 1; padding: 12px 6px; border: 0; background: transparent;
      color: inherit; font-size: 13.5px; font-weight: 700; opacity: 0.65;
      position: relative; cursor: pointer;
    }
    .xf-x-tab.active { opacity: 1; font-weight: 800; }
    .xf-x-tab.active::after {
      content: ""; position: absolute; bottom: 0; left: 24%; right: 24%; height: 2.5px;
      border-radius: 999px; background: currentColor;
    }
    .xf-theme-bar {
      display: flex; align-items: center; gap: 6px; overflow-x: auto;
      padding: 8px 14px; border-bottom: 1px solid rgba(148, 163, 184, 0.12);
      scrollbar-width: none;
    }
    .xf-theme-bar::-webkit-scrollbar { display: none; }

    /* X Feed Post Rows & Multi-Image Carousel */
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
      border: 1px solid rgba(148, 163, 184, 0.28);
      background: rgba(255, 255, 255, 0.06); color: inherit;
      font-size: 12.5px; font-weight: 700; cursor: pointer;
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
      width: 50px; height: 50px; border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.28);
      background: rgba(255, 255, 255, 0.14);
      backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
      color: #fff; font-size: 25px; font-weight: 500;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35);
      display: none; place-items: center; cursor: pointer;
    }
    body.xf-status-active .xf-fab { display: grid; }

    /* Fullscreen iPhone WhatsApp Status Viewer & Creator Modals */
    #xf-ip-viewer, #xf-ip-creator, #xf-x-composer {
      display: none; position: fixed; inset: 0; z-index: 3800;
      background: #000; color: #fff; flex-direction: column;
    }
    #xf-ip-viewer.open, #xf-ip-creator.open, #xf-x-composer.open { display: flex; }
  `;
  document.head.appendChild(st);
  let xfWallpaperKey = localStorage.getItem("sm_xf_wallpaper") || "teal_serenity";
  let xfActiveTab = "for_you";
  let xfStatuses = [];
  let xfFeedData = { universes: [], myMemberships: [], publicPosts: [] };
  let xfFollowingIds = new Set();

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

  // Blended Frosted Glass Floating "+" Button (Create X Post)
  const fabBtn = document.createElement("button");
  fabBtn.type = "button";
  fabBtn.className = "xf-fab";
  fabBtn.title = "New X Post";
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

  // Real-Time Socket Listeners for Instant Posts & Statuses
  const sockPoll = setInterval(() => {
    if (typeof socket !== "undefined" && socket) {
      clearInterval(sockPoll);
      socket.on("field:global_post", post => {
        if (!xfFeedData.publicPosts.some(x => x.id === post.id)) {
          xfFeedData.publicPosts.unshift(post);
          if (document.body.classList.contains("xf-status-active")) renderStatusAndXField();
        }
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
    const myAv = getMyAvatar();
    const byUser = new Map();

    xfStatuses.forEach(s => {
      if (!byUser.has(s.user_id)) byUser.set(s.user_id, []);
      byUser.get(s.user_id).push(s);
    });

    const myStories = byUser.get(myUid) || [];
    const firstMy = myStories[0];
    const myBgStyle = firstMy && !firstMy.media_url ? `background:${firstMy.bg_color || "#075e54"};` : "";
    const myPreviewImg = firstMy?.media_url || (!firstMy ? myAv : "");

    let cardsHtml = `
      <div class="xf-st-card" style="${myBgStyle}" data-xf-st-uid="${myUid}" data-xf-my="1">
        ${myPreviewImg ? `<img class="xf-st-bg" src="${myPreviewImg}" alt="">` : `<div style="position:relative;z-index:2;font-size:9px;color:#fff;margin:auto 0;text-align:center;font-weight:700;overflow:hidden;max-height:42px;">${firstMy?.text_content || "🎤 Voice"}</div>`}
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
      const bgStyle = !latest.media_url ? `background:${latest.bg_color || "#1e293b"};` : "";
      cardsHtml += `
        <div class="xf-st-card" style="${bgStyle}" data-xf-st-uid="${uid}">
          ${latest.media_url ? `<img class="xf-st-bg" src="${latest.media_url}" alt="">` : `<div style="position:relative;z-index:2;font-size:9px;color:#fff;margin:auto 0;text-align:center;font-weight:700;overflow:hidden;max-height:42px;">${latest.text_content || "🎤 Voice"}</div>`}
          <div class="xf-st-shade"></div>
          <div class="xf-st-ring"><img src="${av}" alt=""></div>
          <div class="xf-st-name">${name}</div>
        </div>
      `;
    });

    return `<div class="xf-status-strip">${cardsHtml}</div>`;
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
        <span style="font-size:11px;font-weight:750;opacity:0.75;white-space:nowrap;">Wallpaper:</span>
        ${Object.entries(FIELD_WALLPAPERS).map(([key, wp]) =>
          `<button type="button" class="xf-glass-btn ${xfWallpaperKey === key ? "active" : ""}" style="padding:4px 10px;font-size:11px;" data-wp="${key}">${wp.name}</button>`
        ).join("")}
        <button type="button" class="xf-glass-btn" id="xf-add-status-pill" style="margin-left:auto;padding:4px 11px;font-size:11px;">+ Status</button>
        <button type="button" class="xf-glass-btn" id="xf-launch-univ-pill" style="padding:4px 11px;font-size:11px;">+ Universe</button>
      </div>

      <div id="xf-feed-list"></div>
    `;

    // Wire Compact Status Cards
    panel.querySelectorAll("[data-xf-st-uid]").forEach(card => {
      card.onclick = e => {
        const uid = card.dataset.xfStUid;
        const isMine = card.dataset.xfMy === "1";
        const clickedPlus = e.target.closest("#xf-st-add-badge");
        const userStories = xfStatuses.filter(s => s.user_id === uid);

        if ((isMine && !userStories.length) || clickedPlus) {
          openIphoneStatusCreator();
          return;
        }
        openIphoneStatusViewer(uid);
      };
    });

    $("xf-add-status-pill").onclick = () => openIphoneStatusCreator();
    $("xf-launch-univ-pill").onclick = () => $("u75-launch-modal")?.classList.add("open");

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

    const feedBox = $("xf-feed-list");
    if (xfActiveTab === "universes") renderUniversesListInX(feedBox, joinedUnivIds);
    else renderPostsInX(feedBox, joinedUnivIds);
  }

  function renderXPostMedia(p) {
    // Support Multi-Image Carousel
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
      const vidSrc = yt ? ["https://www.youtube", "com/embed/" + yt[1]].join(".") : url;
      if (yt) {
        return `<div style="width:100%;aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:#000;"><iframe src="${vidSrc}" allowfullscreen style="width:100%;height:100%;border:0;"></iframe></div>`;
      }
      return `<div style="width:100%;aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:#000;"><video src="${url}" controls playsinline style="width:100%;height:100%;object-fit:cover;"></video></div>`;
    }
    return `<img src="${url}" alt="" style="width:100%;max-height:360px;object-fit:cover;border-radius:16px;border:1px solid rgba(148,163,184,0.18);">`;
  }

  function renderPostsInX(feedBox, joinedUnivIds) {
    const myUid = getMyUid();
    let posts = xfFeedData.publicPosts || [];
    if (xfActiveTab === "following") {
      posts = posts.filter(p => xfFollowingIds.has(p.author_id) || joinedUnivIds.has(p.field_id));
    }

    if (!posts.length) {
      feedBox.innerHTML = `
        <div style="text-align:center;padding:44px 20px;opacity:0.85;">
          <div style="font-weight:800;font-size:15px;">${xfActiveTab === "following" ? "Follow creators to see their posts here" : "No posts in the Field yet"}</div>
          <div style="font-size:12.5px;opacity:0.75;margin-top:4px;">Tap the frosted <b>+</b> button at the bottom right to publish your first post, carousel, or video.</div>
        </div>
      `;
      return;
    }

    posts.forEach(p => {
      const row = document.createElement("article");
      row.className = "xf-post";
      const author = p.author_name || "Creator";
      const handle = "@" + author.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12);
      const isMe = p.author_id === myUid;
      const isFollowing = xfFollowingIds.has(p.author_id);
      const viewsCount = ((p.sparks_count || 0) * 14) + ((p.reposts_count || 0) * 29) + 42;
      const univName = p.universe?.name || "Creator's Universe";
      const visitLabel = p.portal_cta || `Visit ${author}'s Universe (${univName})`;
      const avSrc = (p.author_avatar && !p.author_avatar.includes("placehold")) ? p.author_avatar : FALLBACK_AV;

      const followBtnHtml = (!isMe && p.author_id)
        ? `<button type="button" class="xf-glass-btn ${isFollowing ? "active" : ""}" style="padding:4px 11px;font-size:11px;margin-left:auto;" data-x-follow="${p.author_id}">${isFollowing ? "Following" : "Follow"}</button>`
        : "";

      const visitUnivHtml = p.field_id
        ? `<button type="button" class="xf-visit-univ-btn" data-visit-univ="${p.field_id}"><span>🪐 ${visitLabel}</span><span>Enter →</span></button>`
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
            <button type="button" class="xf-x-act" data-x-com="${p.id}">💬 <span>Reply</span></button>
            <button type="button" class="xf-x-act" data-x-rep="${p.id}">🔁 <span>${p.reposts_count || 0}</span></button>
            <button type="button" class="xf-x-act" data-x-spk="${p.id}">♡ <span>${p.sparks_count || 0}</span></button>
            <span class="xf-x-act">📊 ${viewsCount}</span>
          </div>
          <div id="xf-com-box-${p.id}" style="display:none;flex-direction:column;gap:6px;padding-top:6px;"></div>
        </div>
      `;

      // Follow / Unfollow Toggle
      const folBtn = row.querySelector("[data-x-follow]");
      if (folBtn) {
        folBtn.onclick = async () => {
          const res = await window.api(`/api/users/${p.author_id}/follow`, { method: "POST" });
          if (res.following) xfFollowingIds.add(p.author_id);
          else xfFollowingIds.delete(p.author_id);
          renderStatusAndXField();
        };
      }

      // Visit Creator's Universe
      const visitBtn = row.querySelector("[data-visit-univ]");
      if (visitBtn) {
        visitBtn.onclick = async () => {
          const fid = visitBtn.dataset.visitUniv;
          if (!joinedUnivIds.has(fid)) await window.api(`/api/fields/${fid}/join`, { method: "POST" }).catch(() => {});
          const dirCard = document.querySelector(`[data-open-univ="${fid}"]`);
          if (dirCard) dirCard.click();
        };
      }

      // Spark & Repost
      row.querySelector("[data-x-spk]").onclick = async function () {
        const res = await window.api(`/api/field-posts/${p.id}/engage`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "spark" })
        });
        this.innerHTML = `♥ <span style="font-weight:700;">${res.sparks_count}</span>`;
      };
      row.querySelector("[data-x-rep]").onclick = async function () {
        const res = await window.api(`/api/field-posts/${p.id}/engage`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "repost" })
        });
        this.innerHTML = `🔁 <span style="font-weight:700;">${res.reposts_count}</span>`;
      };

      // Inline Reply Thread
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
  // 1. iPhone WhatsApp Status Creator (Text, Photo/Video, Voice Note)
  const ipCreator = document.createElement("div");
  ipCreator.id = "xf-ip-creator";
  document.body.appendChild(ipCreator);

  const IP_COLORS = ["#075e54", "#1d4ed8", "#7c3aed", "#be123c", "#b45309", "#0f172a"];
  const IP_FONTS = [
    { label: "Sans", css: "system-ui, sans-serif" },
    { label: "Serif", css: "Georgia, serif" },
    { label: "Mono", css: "monospace" },
    { label: "Script", css: "cursive" }
  ];

  function openIphoneStatusCreator() {
    let mode = "text";
    let colorIdx = 0;
    let fontIdx = 0;
    let uploadedMediaUrl = "";
    let uploadedMediaType = "image";
    let uploadedAudioUrl = "";
    let mediaRec = null;
    let audioChunks = [];

    function drawCreator() {
      ipCreator.style.background = mode === "text" ? IP_COLORS[colorIdx] : "#0b141a";
      const topControls = mode === "text"
        ? `<div style="display:flex;gap:6px;"><button type="button" id="ipc-font" class="xf-glass-btn">Tt</button><button type="button" id="ipc-color" class="xf-glass-btn">🎨</button></div>`
        : `<span style="width:36px;"></span>`;

      let centerHtml = "";
      if (mode === "text") {
        centerHtml = `<textarea id="ipc-text" placeholder="Type a status..." style="width:100%;max-width:520px;background:transparent;border:0;outline:none;color:#fff;font-size:28px;font-weight:800;text-align:center;resize:none;font-family:${IP_FONTS[fontIdx].css};" rows="4"></textarea>`;
      } else if (mode === "media") {
        const prevHtml = uploadedMediaUrl
          ? (uploadedMediaType === "video" ? `<video src="${uploadedMediaUrl}" controls style="max-height:50dvh;border-radius:18px;"></video>` : `<img src="${uploadedMediaUrl}" style="max-height:50dvh;border-radius:18px;">`)
          : `<div style="padding:36px;border:1.5px dashed rgba(255,255,255,0.35);border-radius:20px;width:100%;">Select a photo or video</div>`;
        centerHtml = `
          <div style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;width:100%;max-width:440px;">
            ${prevHtml}
            <button type="button" id="ipc-pick-media" class="xf-glass-btn active">Choose Photo / Video</button>
            <input type="file" id="ipc-file" accept="image/*,video/*" hidden>
            <input id="ipc-caption" class="field-input" style="background:rgba(255,255,255,0.12);color:#fff;border-color:rgba(255,255,255,0.2);" placeholder="Add a caption...">
          </div>`;
      } else {
        centerHtml = `
          <div style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:14px;">
            <div style="font-size:48px;">🎙️</div>
            <div id="ipc-rec-status" style="font-size:15px;font-weight:700;">${uploadedAudioUrl ? "Voice note ready!" : "Tap to record up to 30s voice status"}</div>
            <button type="button" id="ipc-rec-btn" class="xf-glass-btn active" style="padding:12px 22px;font-size:14px;">● Start Recording</button>
            ${uploadedAudioUrl ? `<audio src="${uploadedAudioUrl}" controls></audio>` : ""}
          </div>`;
      }

      ipCreator.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 18px;">
          <button type="button" id="ipc-close" class="xf-glass-btn">✕</button>
          <div style="display:flex;gap:6px;">
            <button type="button" class="xf-glass-btn ${mode === "text" ? "active" : ""}" data-ipm="text">Aa Text</button>
            <button type="button" class="xf-glass-btn ${mode === "media" ? "active" : ""}" data-ipm="media">📷 Media</button>
            <button type="button" class="xf-glass-btn ${mode === "voice" ? "active" : ""}" data-ipm="voice">🎤 Voice</button>
          </div>
          ${topControls}
        </div>
        <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;">${centerHtml}</div>
        <div style="padding:16px 20px;display:flex;justify-content:flex-end;background:rgba(0,0,0,0.28);">
          <button type="button" id="ipc-post-btn" class="xf-glass-btn active" style="padding:11px 24px;font-size:14px;">Send Status ➤</button>
        </div>
      `;

      ipCreator.classList.add("open");
      $("ipc-close").onclick = () => ipCreator.classList.remove("open");
      ipCreator.querySelectorAll("[data-ipm]").forEach(b => { b.onclick = () => { mode = b.dataset.ipm; drawCreator(); }; });
      if ($("ipc-font")) $("ipc-font").onclick = () => { fontIdx = (fontIdx + 1) % IP_FONTS.length; drawCreator(); };
      if ($("ipc-color")) $("ipc-color").onclick = () => { colorIdx = (colorIdx + 1) % IP_COLORS.length; drawCreator(); };

      if ($("ipc-pick-media")) {
        $("ipc-pick-media").onclick = () => $("ipc-file").click();
        $("ipc-file").onchange = async e => {
          const file = e.target.files?.[0];
          if (!file) return;
          $("ipc-pick-media").textContent = "Uploading...";
          const fd = new FormData(); fd.append("media", file);
          const up = await window.api("/api/upload", { method: "POST", body: fd });
          uploadedMediaUrl = up.url || up.mediaUrl || "";
          uploadedMediaType = file.type.startsWith("video/") ? "video" : "image";
          drawCreator();
        };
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
            $("ipc-rec-status").textContent = "Uploading voice status...";
            const blob = new Blob(audioChunks, { type: "audio/webm" });
            const fd = new FormData(); fd.append("media", blob, "voice-status.webm");
            const up = await window.api("/api/upload", { method: "POST", body: fd });
            uploadedAudioUrl = up.url || up.mediaUrl || "";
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
          user_name: window.myProfile?.display_name || "User",
          user_avatar: getMyAvatar()
        };
        if (payload.type === "text" && !payload.text_content) return alert("Type a status message first.");
        if ((payload.type === "image" || payload.type === "video") && !payload.media_url) return alert("Select a photo or video first.");
        if (payload.type === "voice" && !payload.audio_url) return alert("Record a voice note first.");

        $("ipc-post-btn").disabled = true;
        await window.api("/api/statuses", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
        });
        ipCreator.classList.remove("open");
        loadStatusAndXField();
      };
    }

    drawCreator();
  }
  // 2. Fullscreen iPhone WhatsApp Status Viewer (Tap Right/Left, Auto-Advance, Emoji React & Direct DM Reply)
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
      const av = (s.user_avatar && !s.user_avatar.includes("placehold")) ? s.user_avatar : FALLBACK_AV;

      let centerStage = "";
      if (s.type === "video" && s.media_url) {
        centerStage = `<video src="${s.media_url}" autoplay playsinline style="max-width:100%;max-height:70dvh;border-radius:16px;"></video>`;
      } else if (s.media_url) {
        centerStage = `<img src="${s.media_url}" style="max-width:100%;max-height:70dvh;object-fit:contain;border-radius:16px;">`;
      } else if (s.type === "voice" && s.audio_url) {
        centerStage = `<div style="text-align:center;"><div style="font-size:52px;margin-bottom:14px;">🎧</div><audio src="${s.audio_url}" autoplay controls></audio></div>`;
      } else {
        centerStage = `<div style="font-size:28px;font-weight:800;text-align:center;max-width:520px;font-family:${s.font_style || "inherit"};">${s.text_content || ""}</div>`;
      }

      const footerHtml = !isMine
        ? `<div style="padding:12px 14px 18px;background:linear-gradient(0deg,rgba(0,0,0,0.75),transparent);display:flex;flex-direction:column;gap:10px;z-index:5;">
            <div style="display:flex;justify-content:center;gap:10px;">
              ${["❤️", "😂", "😮", "😢", "🙏", "🔥"].map(em => `<button type="button" class="xf-glass-btn" style="font-size:18px;padding:6px 10px;" data-ipv-react="${em}">${em}</button>`).join("")}
            </div>
            <div style="display:flex;gap:8px;">
              <input id="ipv-reply-inp" class="field-input" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.25);border-radius:999px;" placeholder="Reply directly to ${s.user_name || "contact"}...">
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
            ${isMine ? `<button type="button" id="ipv-del" class="xf-glass-btn" style="color:#fca5a5;">🗑️ Delete</button>` : ""}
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
          body: JSON.stringify({ ownerId: s.user_id, message: txt, statusPreview: s.text_content || s.caption || s.type })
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
  // 3. X-Style Multi-Format Post Composer (Text, Multi-Image Carousel, Short Reel, Long Video)
  const xComp = document.createElement("div");
  xComp.id = "xf-x-composer";
  xComp.style.background = "rgba(7, 16, 24, 0.96)";
  document.body.appendChild(xComp);

  function openXPostComposer() {
    let uploadedUrls = [];
    let postType = "text";

    function drawXComp() {
      const previewStrip = uploadedUrls.length
        ? `<div style="display:flex;gap:8px;overflow-x:auto;padding:6px 0;">
            ${uploadedUrls.map(u => postType === "image"
              ? `<img src="${u}" style="height:120px;border-radius:12px;">`
              : `<video src="${u}" style="height:120px;border-radius:12px;"></video>`
            ).join("")}
          </div>`
        : "";

      xComp.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid rgba(255,255,255,0.1);">
          <button type="button" id="xc-cancel" class="xf-glass-btn">Cancel</button>
          <strong style="font-size:15px;">New Field Post</strong>
          <button type="button" id="xc-publish" class="xf-glass-btn active">Post ➤</button>
        </div>
        <div style="flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:12px;">
          <div style="display:flex;gap:10px;">
            <img src="${getMyAvatar()}" style="width:38px;height:38px;border-radius:50%;object-fit:cover;">
            <textarea id="xc-text" placeholder="What's happening in your world?" style="flex:1;background:transparent;border:0;outline:none;color:#fff;font-size:16px;resize:none;" rows="4"></textarea>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" id="xc-add-imgs" class="xf-glass-btn">🖼️ Photo / Carousel</button>
            <button type="button" id="xc-add-reel" class="xf-glass-btn">📱 Short Video (Reel)</button>
            <button type="button" id="xc-add-long" class="xf-glass-btn">🎬 Long-Form Video</button>
            <input type="file" id="xc-img-files" accept="image/*" multiple hidden>
            <input type="file" id="xc-vid-file" accept="video/*" hidden>
          </div>

          ${previewStrip}

          <select id="xc-univ-link" class="field-select" style="background:rgba(255,255,255,0.08);color:#fff;border-color:rgba(255,255,255,0.18);">
            <option value="none">No Universe Button (Public Field Post Only)</option>
            ${(xfFeedData.universes || []).map(u => `<option value="${u.id}">Attach Portal: Visit ${u.name}</option>`).join("")}
          </select>
        </div>
      `;

      xComp.classList.add("open");
      $("xc-cancel").onclick = () => xComp.classList.remove("open");

      $("xc-add-imgs").onclick = () => $("xc-img-files").click();
      $("xc-img-files").onchange = async e => {
        const files = [...(e.target.files || [])];
        if (!files.length) return;
        $("xc-add-imgs").textContent = "Uploading...";
        for (const f of files) {
          const fd = new FormData(); fd.append("media", f);
          const up = await window.api("/api/upload", { method: "POST", body: fd });
          if (up.url || up.mediaUrl) uploadedUrls.push(up.url || up.mediaUrl);
        }
        postType = "image";
        drawXComp();
      };

      const pickVid = modeType => { postType = modeType; $("xc-vid-file").click(); };
      $("xc-add-reel").onclick = () => pickVid("reel");
      $("xc-add-long").onclick = () => pickVid("video");
      $("xc-vid-file").onchange = async e => {
        const f = e.target.files?.[0];
        if (!f) return;
        const fd = new FormData(); fd.append("media", f);
        const up = await window.api("/api/upload", { method: "POST", body: fd });
        uploadedUrls = [up.url || up.mediaUrl];
        drawXComp();
      };

      $("xc-publish").onclick = async () => {
        const content = $("xc-text").value.trim();
        if (!content && !uploadedUrls.length) return alert("Write something or attach media first.");
        const univId = $("xc-univ-link").value;
        const endpoint = univId !== "none" ? `/api/fields/${univId}/posts` : "/api/field-posts";

        $("xc-publish").disabled = true; $("xc-publish").textContent = "Posting...";
        await window.api(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            field_id: univId !== "none" ? univId : null,
            scope: "public_field",
            media_type: postType,
            media_url: uploadedUrls[0] || "",
            media_urls: uploadedUrls,
            content,
            author_name: window.myProfile?.display_name || "Creator",
            author_avatar: getMyAvatar()
          })
        });
        xComp.classList.remove("open");
        loadStatusAndXField();
      };
    }

    drawXComp();
  }
});
