window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const FALLBACK_AV = "data:image/svg+xml;utf8," + encodeURIComponent(
    '<svg xmlns="http://w3.org" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="#1e293b"/><circle cx="40" cy="31" r="14" fill="#cbd5e1"/><path d="M16 70c4-14 44-14 48 0" fill="#cbd5e1"/></svg>'
  );

  let hiddenUserIds = new Set();
  let activeWallUserId = null;

  // Load blocked / hidden-from-feed user IDs so hidden users never clutter your feed
  async function syncHiddenUsers() {
    try {
      const ids = await window.api("/api/users/safety/hidden-ids");
      hiddenUserIds = new Set(Array.isArray(ids) ? ids : []);
    } catch (_) {}
  }
  setTimeout(syncHiddenUsers, 1200);

  // Real-time Socket listeners so Follow & Hype counts update live across devices
  const sockInit = setInterval(() => {
    if (typeof socket !== "undefined" && socket) {
      clearInterval(sockInit);
      socket.on("user:follow_updated", ({ targetId }) => {
        if (activeWallUserId === targetId) openUserWallProfile(targetId);
      });
      socket.on("user:hype_updated", ({ targetId, hypes }) => {
        const el = $("uwp-hype-count");
        if (activeWallUserId === targetId && el) el.textContent = String(hypes);
      });
    }
  }, 1000);

  // Create Fullscreen Creator Wall & Super Messenger Public Profile Modal
  const wallModal = document.createElement("div");
  wallModal.id = "uwp-wall-modal";
  wallModal.style.cssText = "display:none;position:fixed;inset:0;z-index:3880;background:#060e14;color:#f1f5f9;flex-direction:column;overflow:hidden;";
  document.body.appendChild(wallModal);

  // Click any Avatar or Creator Name on a Feed Post to open their Wall & Public Profile
  document.addEventListener("click", e => {
    const postCard = e.target.closest("#tab-panel-status .xf-post");
    if (!postCard) return;
    const clickedAvatar = e.target.closest(".xf-post-av");
    const clickedName = e.target.closest(".xf-post-main strong");
    if (!clickedAvatar && !clickedName) return;

    // Resolve author_id from the post's Follow button or cached feed data
    const folBtn = postCard.querySelector("[data-x-follow]");
    let authorId = folBtn?.dataset?.xFollow || "";
    if (!authorId) {
      const pid = postCard.dataset.postId;
      const nameTxt = postCard.querySelector(".xf-post-main strong")?.textContent?.trim();
      if (nameTxt && $("my-name")?.textContent?.trim() === nameTxt) {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith("sb-") && k.endsWith("-auth-token")) {
            try { const p = JSON.parse(localStorage.getItem(k)); if (p?.user?.id) authorId = p.user.id; } catch (_) {}
          }
        }
      }
      if (!authorId && pid) {
        // Fallback lookup via API room/discover cache
        window.api("/api/universe/discover").then(d => {
          const match = (d.publicPosts || []).find(x => x.id === pid);
          if (match?.author_id) openUserWallProfile(match.author_id);
        }).catch(() => {});
        return;
      }
    }
    if (authorId) openUserWallProfile(authorId);
  });

  window.openUserWallProfile = openUserWallProfile;
  async function openUserWallProfile(targetUserId) {
    activeWallUserId = targetUserId;
    wallModal.style.display = "flex";
    wallModal.innerHTML = `<div style="margin:auto;opacity:0.75;font-size:14px;">Loading profile & wall...</div>`;

    try {
      const data = await window.api(`/api/users/${targetUserId}/wall`);
      const { profile, stats, viewerState, universes, posts } = data;
      let subTab = "posts"; // 'posts' | 'profile' | 'universes'

      function renderWall() {
        const av = (profile.avatar_url && !profile.avatar_url.includes("placehold")) ? profile.avatar_url : FALLBACK_AV;
        const primaryUniv = universes[0];

        const actionBarHtml = viewerState.isMe
          ? `<button type="button" id="uwp-edit-own" class="xf-glass-btn active">Edit My Profile</button>`
          : `
            <button type="button" id="uwp-follow-btn" class="xf-glass-btn ${viewerState.isFollowing ? "active" : ""}">
              ${viewerState.isFollowing ? "Following ✓" : "+ Follow"}
            </button>
            <button type="button" id="uwp-hype-btn" class="xf-glass-btn ${viewerState.isHyped ? "active" : ""}">
              ⚡ ${viewerState.isHyped ? "Hyped" : "Hype"} (<span id="uwp-hype-count">${stats.hypes}</span>)
            </button>
            <button type="button" id="uwp-dm-btn" class="xf-glass-btn">💬 Message</button>
            ${primaryUniv ? `<button type="button" id="uwp-univ-btn" class="xf-glass-btn">🪐 Visit Universe</button>` : ""}
          `;

        let bodyHtml = "";
        if (subTab === "posts") {
          bodyHtml = posts.length
            ? posts.map(p => `
                <div style="padding:14px;border-bottom:1px solid rgba(148,163,184,0.14);display:flex;flex-direction:column;gap:7px;">
                  <div style="font-size:11.5px;opacity:0.65;">${new Date(p.created_at).toLocaleString([], { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })}</div>
                  ${p.content ? `<div style="font-size:14.5px;line-height:1.5;white-space:pre-wrap;">${p.content}</div>` : ""}
                  ${p.media_url ? (p.media_type === "video" || p.media_type === "reel"
                    ? `<video src="${p.media_url}" controls style="max-height:280px;border-radius:14px;"></video>`
                    : `<img src="${p.media_url}" style="max-height:280px;object-fit:cover;border-radius:14px;">`) : ""}
                  <div style="display:flex;gap:16px;font-size:12px;opacity:0.75;padding-top:2px;">
                    <span>♡ ${p.sparks_count || 0}</span>
                    <span>🔁 ${p.reposts_count || 0}</span>
                    <span>📊 ${p.views_count || 1} views</span>
                  </div>
                </div>
              `).join("")
            : `<div style="text-align:center;padding:38px;opacity:0.7;font-size:13.5px;">No posts on this wall yet.</div>`;
        } else if (subTab === "profile") {
          bodyHtml = `
            <div style="padding:16px;display:flex;flex-direction:column;gap:12px;">
              <div style="padding:14px;border-radius:16px;background:rgba(255,255,255,0.04);border:1px solid rgba(148,163,184,0.15);display:flex;flex-direction:column;gap:8px;">
                <div style="font-size:12px;opacity:0.65;font-weight:700;">PUBLIC SUPER MESSENGER DETAILS</div>
                <div><b>Display Name:</b> ${profile.display_name}</div>
                <div><b>Username:</b> @${profile.username}</div>
                <div><b>Bio:</b> ${profile.bio}</div>
                ${profile.location ? `<div><b>Location:</b> ${profile.location}</div>` : ""}
                ${profile.joined_at ? `<div><b>Joined:</b> ${new Date(profile.joined_at).toLocaleDateString([], { month: "long", year: "numeric" })}</div>` : ""}
                <div><b>Direct Messages:</b> ${profile.allow_dm ? "Open to Messages" : "Restricted"}</div>
              </div>

              ${!viewerState.isMe ? `
                <div style="padding:14px;border-radius:16px;background:rgba(255,255,255,0.04);border:1px solid rgba(148,163,184,0.15);display:flex;flex-direction:column;gap:8px;">
                  <div style="font-size:12px;opacity:0.65;font-weight:700;">PRIVACY & FEED CONTROLS</div>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button type="button" id="uwp-mute-btn" class="xf-glass-btn ${viewerState.isMutedFeed ? "active" : ""}">
                      ${viewerState.isMutedFeed ? "Unhide from Feed" : "Hide from My Feed"}
                    </button>
                    <button type="button" id="uwp-block-btn" class="xf-glass-btn" style="color:#fca5a5;">
                      ${viewerState.isBlocked ? "Unblock User" : "Block User"}
                    </button>
                    <button type="button" id="uwp-report-btn" class="xf-glass-btn" style="color:#fcd34d;">Report User</button>
                  </div>
                </div>
              ` : ""}
            </div>
          `;
        } else {
          bodyHtml = universes.length
            ? universes.map(u => `
                <div style="padding:14px;border-bottom:1px solid rgba(148,163,184,0.14);display:flex;align-items:center;justify-content:space-between;gap:10px;">
                  <div>
                    <div style="font-weight:800;font-size:14.5px;">🪐 ${u.name}</div>
                    <div style="font-size:12px;opacity:0.7;">${u.category} · Role: ${u.memberRole} · ${u.member_count || 1} Citizens</div>
                  </div>
                  <button type="button" class="xf-glass-btn active" data-uwp-open-univ="${u.id}">Visit</button>
                </div>
              `).join("")
            : `<div style="text-align:center;padding:38px;opacity:0.7;font-size:13.5px;">Not part of any Universe yet.</div>`;
        }

        wallModal.innerHTML = `
          <div style="padding:14px 16px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(148,163,184,0.15);background:rgba(10,20,28,0.95);">
            <div style="display:flex;align-items:center;gap:10px;">
              <button type="button" id="uwp-back" class="xf-glass-btn" style="padding:5px 11px;">‹ Back</button>
              <div>
                <div style="font-weight:850;font-size:15.5px;">${profile.display_name}</div>
                <div style="font-size:11.5px;opacity:0.65;">${stats.posts} posts</div>
              </div>
            </div>
            <button type="button" id="uwp-view-prof-top" class="xf-glass-btn">${subTab === "profile" ? "Wall Posts" : "View Profile"}</button>
          </div>

          <div style="flex:1;overflow-y:auto;">
            <div style="padding:18px 16px 14px;background:linear-gradient(160deg,#0b2330,#08151e);border-bottom:1px solid rgba(148,163,184,0.14);display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;align-items:center;gap:14px;">
                <img src="${av}" style="width:68px;height:68px;border-radius:50%;object-fit:cover;border:2px solid rgba(255,255,255,0.2);">
                <div>
                  <h3 style="margin:0;font-size:19px;font-weight:850;">${profile.display_name}</h3>
                  <div style="font-size:13px;opacity:0.7;">@${profile.username}</div>
                  <div style="display:flex;gap:12px;font-size:12.5px;margin-top:6px;">
                    <span><b>${stats.followers}</b> Followers</span>
                    <span><b>${stats.following}</b> Following</span>
                    <span><b>${stats.hypes}</b> Hypes</span>
                  </div>
                </div>
              </div>
              <div style="font-size:13.5px;line-height:1.45;opacity:0.9;">${profile.bio}</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;padding-top:2px;">${actionBarHtml}</div>
            </div>

            <div style="display:flex;border-bottom:1px solid rgba(148,163,184,0.15);background:rgba(8,16,22,0.85);position:sticky;top:0;z-index:5;">
              <button type="button" class="xf-x-tab ${subTab === "posts" ? "active" : ""}" data-uwp-tab="posts">Posts (${stats.posts})</button>
              <button type="button" class="xf-x-tab ${subTab === "profile" ? "active" : ""}" data-uwp-tab="profile">Profile & Privacy</button>
              <button type="button" class="xf-x-tab ${subTab === "universes" ? "active" : ""}" data-uwp-tab="universes">Universes (${universes.length})</button>
            </div>

            <div>${bodyHtml}</div>
          </div>
        `;

        $("uwp-back").onclick = () => { activeWallUserId = null; wallModal.style.display = "none"; };
        $("uwp-view-prof-top").onclick = () => { subTab = subTab === "profile" ? "posts" : "profile"; renderWall(); };
        wallModal.querySelectorAll("[data-uwp-tab]").forEach(t => {
          t.onclick = () => { subTab = t.dataset.uwpTab; renderWall(); };
        });

        if ($("uwp-edit-own")) {
          $("uwp-edit-own").onclick = () => {
            wallModal.style.display = "none";
            document.querySelector('.glass-nav-btn[data-tab="settings"], #open-profile-btn, #my-avatar')?.click();
          };
        }

        // Real-Time Follow Toggle
        if ($("uwp-follow-btn")) {
          $("uwp-follow-btn").onclick = async () => {
            const res = await window.api(`/api/users/${targetUserId}/follow`, { method: "POST" });
            viewerState.isFollowing = res.following;
            stats.followers += res.following ? 1 : -1;
            renderWall();
          };
        }

        // Real-Time Hype Toggle
        if ($("uwp-hype-btn")) {
          $("uwp-hype-btn").onclick = async () => {
            const res = await window.api(`/api/users/${targetUserId}/hype`, { method: "POST" });
            viewerState.isHyped = res.hyped;
            stats.hypes = res.hypes;
            renderWall();
          };
        }

        // Direct Message from Wall
        if ($("uwp-dm-btn")) {
          $("uwp-dm-btn").onclick = () => {
            wallModal.style.display = "none";
            document.querySelector('.glass-nav-btn[data-tab="chat"]')?.click();
            if (typeof window.openDirectChat === "function") {
              window.openDirectChat({ id: profile.id, display_name: profile.display_name, avatar_url: profile.avatar_url });
            }
          };
        }

        // Visit Creator's Universe
        if ($("uwp-univ-btn") && primaryUniv) {
          $("uwp-univ-btn").onclick = async () => {
            await window.api(`/api/fields/${primaryUniv.id}/join`, { method: "POST" }).catch(() => {});
            wallModal.style.display = "none";
            document.querySelector(`[data-open-univ="${primaryUniv.id}"]`)?.click();
          };
        }
        wallModal.querySelectorAll("[data-uwp-open-univ]").forEach(b => {
          b.onclick = async () => {
            const fid = b.dataset.uwpOpenUniv;
            await window.api(`/api/fields/${fid}/join`, { method: "POST" }).catch(() => {});
            wallModal.style.display = "none";
            document.querySelector(`[data-open-univ="${fid}"]`)?.click();
          };
        });

        // Privacy & Safety Controls (Hide from Feed, Block/Unblock, Report)
        if ($("uwp-mute-btn")) {
          $("uwp-mute-btn").onclick = async () => {
            const res = await window.api(`/api/users/${targetUserId}/safety`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "mute_feed" })
            });
            viewerState.isMutedFeed = res.active;
            renderWall();
          };
        }
        if ($("uwp-block-btn")) {
          $("uwp-block-btn").onclick = async () => {
            const res = await window.api(`/api/users/${targetUserId}/safety`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "block" })
            });
            viewerState.isBlocked = res.active;
            renderWall();
          };
        }
        if ($("uwp-report-btn")) {
          $("uwp-report-btn").onclick = async () => {
            const reason = prompt(`Why are you reporting ${profile.display_name}?`);
            if (!reason?.trim()) return;
            await window.api(`/api/users/${targetUserId}/safety`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "report", reason })
            });
            alert("Report submitted. Thank you for keeping Super Messenger safe.");
          };
        }
      }

      renderWall();
    } catch (err) {
      wallModal.innerHTML = `<div style="margin:auto;padding:20px;color:#fca5a5;">${err.message}</div>`;
    }
  }
});
