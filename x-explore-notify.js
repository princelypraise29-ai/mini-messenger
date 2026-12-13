window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  let unreadCount = 0;

  // Listen for real-time notifications via Socket.io
  const sockPoll = setInterval(() => {
    if (typeof socket !== "undefined" && socket) {
      clearInterval(sockPoll);
      const activeUid = localStorage.getItem("sm_dev_active_uid") || "";
      if (activeUid) {
        socket.on(`x:notify:${activeUid}`, () => {
          unreadCount++;
          updateBellBadge();
        });
      }
    }
  }, 1000);

  function updateBellBadge() {
    const badge = $("xen-bell-badge");
    if (!badge) return;
    badge.style.display = unreadCount > 0 ? "grid" : "none";
    badge.textContent = unreadCount > 9 ? "9+" : String(unreadCount);
  }

  // Fullscreen Drawer for Explore/Search, Notifications & Bookmarks
  const hubModal = document.createElement("div");
  hubModal.id = "xen-hub-modal";
  hubModal.style.cssText = "display:none;position:fixed;inset:0;z-index:3920;background:#060e14;color:#f1f5f9;flex-direction:column;overflow:hidden;";
  document.body.appendChild(hubModal);

  async function openExploreSearchModal(initialQuery = "") {
    hubModal.style.display = "flex";
    hubModal.innerHTML = `
      <div style="padding:12px 14px;display:flex;align-items:center;gap:8px;border-bottom:1px solid rgba(148,163,184,0.15);background:rgba(10,20,28,0.96);">
        <button type="button" id="xen-close" class="xf-glass-btn" style="padding:5px 11px;">‹</button>
        <input id="xen-search-inp" class="field-input" value="${initialQuery}" placeholder="Search posts, #hashtags, or Universes..." style="flex:1;border-radius:999px;padding:8px 14px;background:rgba(255,255,255,0.08);color:#fff;border-color:rgba(255,255,255,0.2);">
      </div>
      <div id="xen-hub-body" style="flex:1;overflow-y:auto;padding:12px 16px;">Loading trending...</div>
    `;

    $("xen-close").onclick = () => { hubModal.style.display = "none"; };
    const inp = $("xen-search-inp");
    const body = $("xen-hub-body");
    inp.focus();

    async function runSearch(q) {
      const term = q.trim();
      if (!term) {
        const trends = await window.api("/api/x/trending").catch(() => []);
        body.innerHTML = `
          <div style="font-size:13px;font-weight:800;opacity:0.75;margin-bottom:10px;">🔥 TRENDING IN THE FIELD</div>
          ${trends.length
            ? trends.map((t, i) => `
                <div data-pick-trend="${t.tag}" style="padding:12px 4px;border-bottom:1px solid rgba(148,163,184,0.12);cursor:pointer;display:flex;justify-content:space-between;align-items:center;">
                  <div>
                    <div style="font-size:11px;opacity:0.6;">${i + 1} · Trending</div>
                    <div style="font-size:15px;font-weight:800;color:#38bdf8;">${t.tag}</div>
                    <div style="font-size:11.5px;opacity:0.65;">${t.posts} post${t.posts === 1 ? "" : "s"}</div>
                  </div>
                  <span style="opacity:0.5;">→</span>
                </div>
              `).join("")
            : `<div style="opacity:0.7;font-size:13px;padding:20px 0;">No #hashtags trending yet. Use a #hashtag in your next post!</div>`}
        `;
        body.querySelectorAll("[data-pick-trend]").forEach(el => {
          el.onclick = () => { inp.value = el.dataset.pickTrend; runSearch(inp.value); };
        });
        return;
      }

      body.innerHTML = `<div style="opacity:0.7;font-size:13px;">Searching "${term}"...</div>`;
      const res = await window.api(`/api/x/search?q=${encodeURIComponent(term)}`).catch(() => ({ posts: [], universes: [] }));
      const uHtml = (res.universes || []).map(u => `
        <div style="padding:10px 12px;border-radius:14px;background:rgba(255,255,255,0.05);margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;">
          <div><strong>🪐 ${u.name}</strong><div style="font-size:11.5px;opacity:0.7;">${u.category} · ${u.member_count || 1} Citizens</div></div>
          <button type="button" class="xf-glass-btn active" data-xen-u="${u.id}">Open</button>
        </div>
      `).join("");

      const pHtml = (res.posts || []).map(p => `
        <div data-xen-post="${p.id}" style="padding:12px 0;border-bottom:1px solid rgba(148,163,184,0.14);cursor:pointer;">
          <div style="font-size:12.5px;font-weight:800;">${p.author_name || "Member"} <span style="opacity:0.6;font-weight:500;">· ${new Date(p.created_at).toLocaleDateString()}</span></div>
          <div style="font-size:14px;line-height:1.45;margin-top:4px;">${p.content || "[Media Post]"}</div>
        </div>
      `).join("");

      body.innerHTML = `
        ${uHtml ? `<div style="font-size:12px;font-weight:800;opacity:0.65;margin-bottom:6px;">UNIVERSES</div>${uHtml}` : ""}
        <div style="font-size:12px;font-weight:800;opacity:0.65;margin:10px 0 6px;">POSTS (${(res.posts || []).length})</div>
        ${pHtml || `<div style="opacity:0.7;font-size:13px;">No matching posts found.</div>`}
      `;

      body.querySelectorAll("[data-xen-post]").forEach(el => {
        el.onclick = () => {
          hubModal.style.display = "none";
          if (typeof window.openXThreadDetail === "function") window.openXThreadDetail(el.dataset.xenPost);
        };
      });
      body.querySelectorAll("[data-xen-u]").forEach(btn => {
        btn.onclick = () => {
          hubModal.style.display = "none";
          document.querySelector(`[data-open-univ="${btn.dataset.xenU}"]`)?.click();
        };
      });
    }

    let debounce = null;
    inp.oninput = () => { clearTimeout(debounce); debounce = setTimeout(() => runSearch(inp.value), 250); };
    runSearch(initialQuery);
  }
  async function openNotificationsHub() {
    hubModal.style.display = "flex";
    hubModal.innerHTML = `
      <div style="padding:14px 16px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(148,163,184,0.15);background:rgba(10,20,28,0.96);">
        <div style="display:flex;align-items:center;gap:10px;">
          <button type="button" id="xen-close" class="xf-glass-btn" style="padding:5px 11px;">‹</button>
          <strong style="font-size:16px;">Notifications</strong>
        </div>
        <button type="button" id="xen-mark-read" class="xf-glass-btn">Mark all read</button>
      </div>
      <div id="xen-hub-body" style="flex:1;overflow-y:auto;"></div>
    `;
    $("xen-close").onclick = () => { hubModal.style.display = "none"; };
    $("xen-mark-read").onclick = async () => {
      await window.api("/api/x/notifications/read", { method: "POST" }).catch(() => {});
      unreadCount = 0;
      updateBellBadge();
    };

    const list = await window.api("/api/x/notifications").catch(() => []);
    unreadCount = 0;
    updateBellBadge();
    window.api("/api/x/notifications/read", { method: "POST" }).catch(() => {});

    const icons = { like: "❤️", repost: "🔁", reply: "💬", follow: "👤", hype: "⚡", mention: "@" };
    const labels = {
      like: "liked your post",
      repost: "reposted your post",
      reply: "replied to you",
      follow: "followed you",
      hype: "hyped your profile",
      mention: "mentioned you"
    };

    const body = $("xen-hub-body");
    body.innerHTML = list.length
      ? list.map(n => `
          <div data-notif-post="${n.post_id || ""}" data-notif-actor="${n.actor_id || ""}" style="display:flex;gap:11px;padding:13px 16px;border-bottom:1px solid rgba(148,163,184,0.12);cursor:pointer;background:${n.is_read ? "transparent" : "rgba(56,189,248,0.07)"};">
            <div style="font-size:18px;width:26px;text-align:center;">${icons[n.kind] || "🔔"}</div>
            <div style="flex:1;min-width:0;">
              <div style="font-size:13.5px;"><b>${n.actor_name || "Member"}</b> ${labels[n.kind] || "interacted with you"}</div>
              ${n.preview_text ? `<div style="font-size:12.5px;opacity:0.7;margin-top:3px;">"${n.preview_text}"</div>` : ""}
              <div style="font-size:11px;opacity:0.55;margin-top:4px;">${new Date(n.created_at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</div>
            </div>
          </div>
        `).join("")
      : `<div style="text-align:center;padding:44px 20px;opacity:0.7;font-size:13.5px;">No notifications yet. Likes, reposts, replies, follows, and hypes appear here live!</div>`;

    body.querySelectorAll("[data-notif-actor]").forEach(row => {
      row.onclick = () => {
        hubModal.style.display = "none";
        const pid = row.dataset.notifPost;
        const aid = row.dataset.notifActor;
        if (pid && typeof window.openXThreadDetail === "function") window.openXThreadDetail(pid);
        else if (aid && typeof window.openUserWallProfile === "function") window.openUserWallProfile(aid);
      };
    });
  }

  async function openBookmarksDrawer() {
    hubModal.style.display = "flex";
    hubModal.innerHTML = `
      <div style="padding:14px 16px;display:flex;align-items:center;gap:10px;border-bottom:1px solid rgba(148,163,184,0.15);background:rgba(10,20,28,0.96);">
        <button type="button" id="xen-close" class="xf-glass-btn" style="padding:5px 11px;">‹</button>
        <strong style="font-size:16px;">Saved Bookmarks</strong>
      </div>
      <div id="xen-hub-body" style="flex:1;overflow-y:auto;"></div>
    `;
    $("xen-close").onclick = () => { hubModal.style.display = "none"; };

    const posts = await window.api("/api/x/bookmarks").catch(() => []);
    const body = $("xen-hub-body");
    body.innerHTML = posts.length
      ? posts.map(p => `
          <div data-bm-post="${p.id}" style="padding:14px 16px;border-bottom:1px solid rgba(148,163,184,0.14);cursor:pointer;">
            <div style="font-size:13px;font-weight:800;">${p.author_name || "Member"} <span style="opacity:0.6;font-weight:500;">· ${new Date(p.created_at).toLocaleDateString()}</span></div>
            <div style="font-size:14px;line-height:1.45;margin-top:4px;">${p.content || "[Media Post]"}</div>
          </div>
        `).join("")
      : `<div style="text-align:center;padding:44px 20px;opacity:0.7;font-size:13.5px;">No saved bookmarks yet. Tap the bookmark icon on any post to save it here.</div>`;

    body.querySelectorAll("[data-bm-post]").forEach(row => {
      row.onclick = () => {
        hubModal.style.display = "none";
        if (typeof window.openXThreadDetail === "function") window.openXThreadDetail(row.dataset.bmPost);
      };
    });
  }

  // Inject 🔍 Search, 🔔 Notifications & 🔖 Bookmarks buttons into the Updates Header
  function injectHeaderControls() {
    const head = document.querySelector("#tab-panel-status .xf-updates-head");
    if (!head || head.dataset.xenWired === "1") return;
    head.dataset.xenWired = "1";

    const rightBox = head.children[1];
    if (!rightBox) return;

    const searchBtn = document.createElement("button");
    searchBtn.type = "button";
    searchBtn.className = "xf-glass-btn";
    searchBtn.style.padding = "6px 10px";
    searchBtn.title = "Search & Trending";
    searchBtn.textContent = "🔍";
    searchBtn.onclick = () => openExploreSearchModal("");

    const bellBtn = document.createElement("button");
    bellBtn.type = "button";
    bellBtn.className = "xf-glass-btn";
    bellBtn.style.cssText = "padding:6px 10px;position:relative;";
    bellBtn.title = "Notifications";
    bellBtn.innerHTML = `🔔<span id="xen-bell-badge" style="display:none;position:absolute;top:-4px;right:-4px;min-width:16px;height:16px;border-radius:999px;background:#ef4444;color:#fff;font-size:10px;font-weight:800;place-items:center;padding:0 4px;">0</span>`;
    bellBtn.onclick = () => openNotificationsHub();

    const bmBtn = document.createElement("button");
    bmBtn.type = "button";
    bmBtn.className = "xf-glass-btn";
    bmBtn.style.padding = "6px 10px";
    bmBtn.title = "Saved Bookmarks";
    bmBtn.textContent = "🔖";
    bmBtn.onclick = () => openBookmarksDrawer();

    rightBox.prepend(bmBtn);
    rightBox.prepend(bellBtn);
    rightBox.prepend(searchBtn);
    updateBellBadge();
  }

  setInterval(injectHeaderControls, 450);
});
