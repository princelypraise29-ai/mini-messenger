(() => {
  const $ = id => document.getElementById(id);

  async function uploadUniverseAsset(file) {
    const headers = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("sb-") && k.endsWith("-auth-token")) {
        try {
          const parsed = JSON.parse(localStorage.getItem(k));
          if (parsed?.access_token) headers["Authorization"] = `Bearer ${parsed.access_token}`;
        } catch (_) {}
      }
    }
    const fd = new FormData();
    fd.append("media", file, file.name || `asset-${Date.now()}`);
    const res = await fetch("/api/upload", { method: "POST", headers, body: fd });
    const data = await res.json();
    if (!res.ok || !data.url) throw new Error(data.error || "Upload failed");
    return data.url;
  }

  // Forum Discussion Drawer (Nested Replies, Quote-Comments & @Mentions under any Universe Post)
  const forumModal = document.createElement("div");
  forumModal.id = "ur-forum-modal";
  forumModal.style.cssText = "display:none;position:fixed;inset:0;z-index:4095;background:#060e14;color:#f1f5f9;flex-direction:column;overflow:hidden;";
  document.body.appendChild(forumModal);

  async function openUniverseForum(fieldId, post, onReplyAdded) {
    forumModal.style.display = "flex";
    forumModal.innerHTML = `<div style="margin:auto;opacity:0.75;font-size:14px;">💬 Opening Forum Discussion...</div>`;

    let comments = await window.api(`/api/universe-v2/posts/${post.id}/forum`).catch(() => []);
    let replyTarget = null; // { id, author_name, text, isQuote }

    function drawForum() {
      const topLevel = comments.filter(c => !c.parent_comment_id);
      const childrenByParent = new Map();
      comments.filter(c => c.parent_comment_id).forEach(c => {
        const list = childrenByParent.get(c.parent_comment_id) || [];
        list.push(c);
        childrenByParent.set(c.parent_comment_id, list);
      });

      function renderCommentCard(c, isNested = false) {
        const quoteBlock = c.quoted_comment_text
          ? `<div style="padding:7px 10px;border-left:3px solid #38bdf8;background:rgba(56,189,248,0.08);border-radius:8px;font-size:12px;margin:5px 0;opacity:0.9;">
              <strong style="color:#38bdf8;">@${c.quoted_author_name || "Member"}:</strong> ${c.quoted_comment_text}
            </div>`
          : "";

        const nestedReplies = childrenByParent.get(c.id) || [];
        return `
          <div style="padding:11px 12px;border-radius:14px;background:rgba(255,255,255,${isNested ? "0.025" : "0.045"});border:1px solid rgba(148,163,184,0.14);margin-bottom:8px;${isNested ? "margin-left:20px;border-left:2px solid rgba(56,189,248,0.45);" : ""}">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;margin-bottom:4px;">
              <strong>${c.author_name || "Citizen"}</strong>
              <span style="opacity:0.6;font-size:11px;">${new Date(c.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
            </div>
            ${quoteBlock}
            <div style="font-size:13.8px;line-height:1.45;white-space:pre-wrap;">${c.content}</div>
            <div style="display:flex;gap:14px;margin-top:8px;font-size:11.5px;opacity:0.82;">
              <button type="button" data-f-like="${c.id}" style="border:0;background:transparent;color:inherit;cursor:pointer;padding:0;">❤️ ${c.likes_count || 0}</button>
              <button type="button" data-f-reply="${c.id}" data-f-author="${c.author_name || "Citizen"}" style="border:0;background:transparent;color:#38bdf8;cursor:pointer;padding:0;">↩️ Reply</button>
              <button type="button" data-f-quote="${c.id}" data-f-author="${c.author_name || "Citizen"}" data-f-text="${encodeURIComponent(c.content)}" style="border:0;background:transparent;color:#c084fc;cursor:pointer;padding:0;">❝ Quote</button>
            </div>
          </div>
          ${nestedReplies.map(nr => renderCommentCard(nr, true)).join("")}
        `;
      }

      const targetBanner = replyTarget
        ? `<div style="padding:7px 14px;background:rgba(56,189,248,0.14);border-top:1px solid rgba(56,189,248,0.3);display:flex;justify-content:space-between;align-items:center;font-size:12px;">
            <span>${replyTarget.isQuote ? `❝ Quoting <b>@${replyTarget.author_name}</b>` : `↩️ Replying to <b>@${replyTarget.author_name}</b>`}</span>
            <button type="button" id="urf-clear-target" style="border:0;background:transparent;color:#fca5a5;cursor:pointer;">✕</button>
          </div>`
        : "";

      forumModal.innerHTML = `
        <div style="padding:13px 16px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(148,163,184,0.16);background:rgba(10,20,28,0.96);">
          <div style="display:flex;align-items:center;gap:10px;">
            <button type="button" id="urf-close" class="xf-glass-btn" style="padding:5px 11px;">‹ Back</button>
            <strong style="font-size:15.5px;">💬 Post Forum (${comments.length})</strong>
          </div>
        </div>

        <div style="flex:1;overflow-y:auto;padding:14px 16px;">
          <div style="padding:13px 14px;border-radius:16px;background:rgba(56,189,248,0.08);border:1px solid rgba(56,189,248,0.28);margin-bottom:14px;">
            <div style="font-size:12px;font-weight:800;color:#38bdf8;margin-bottom:4px;">${post.author_name || "Creator"} · Original Post</div>
            <div style="font-size:14px;line-height:1.45;white-space:pre-wrap;">${post.content || "[Media Post]"}</div>
          </div>

          ${topLevel.length
            ? topLevel.map(c => renderCommentCard(c, false)).join("")
            : `<div style="text-align:center;padding:34px 16px;opacity:0.7;font-size:13px;">No forum replies yet. Start the discussion below!</div>`}
        </div>

        ${targetBanner}
        <div style="padding:10px 14px calc(12px + env(safe-area-inset-bottom));background:rgba(10,20,28,0.98);border-top:1px solid rgba(148,163,184,0.16);display:flex;gap:8px;align-items:center;">
          <input id="urf-inp" class="field-input" placeholder="Join the forum discussion (@mention supported)..." style="flex:1;border-radius:999px;padding:9px 14px;background:rgba(255,255,255,0.08);color:#fff;border-color:rgba(255,255,255,0.2);">
          <button type="button" id="urf-send" class="xf-glass-btn active" style="padding:8px 16px;">Send</button>
        </div>
      `;

      $("urf-close").onclick = () => { forumModal.style.display = "none"; };
      if ($("urf-clear-target")) $("urf-clear-target").onclick = () => { replyTarget = null; drawForum(); };

      forumModal.querySelectorAll("[data-f-like]").forEach(btn => {
        btn.onclick = async () => {
          const cid = btn.dataset.fLike;
          const r = await window.api(`/api/universe-v2/comments/${cid}/like`, { method: "POST" }).catch(() => null);
          if (r) {
            comments = comments.map(item => item.id === cid ? { ...item, likes_count: r.likes_count } : item);
            drawForum();
          }
        };
      });

      forumModal.querySelectorAll("[data-f-reply]").forEach(btn => {
        btn.onclick = () => {
          replyTarget = { id: btn.dataset.fReply, author_name: btn.dataset.fAuthor, isQuote: false };
          drawForum();
          const inp = $("urf-inp");
          if (inp) { inp.value = `@${btn.dataset.fAuthor.toLowerCase().replace(/\s+/g, "")} `; inp.focus(); }
        };
      });

      forumModal.querySelectorAll("[data-f-quote]").forEach(btn => {
        btn.onclick = () => {
          replyTarget = {
            id: btn.dataset.fQuote,
            author_name: btn.dataset.fAuthor,
            text: decodeURIComponent(btn.dataset.fText || ""),
            isQuote: true
          };
          drawForum();
          $("urf-inp")?.focus();
        };
      });

      const submitComment = async () => {
        const txt = $("urf-inp")?.value?.trim();
        if (!txt) return;
        $("urf-send").disabled = true;
        try {
          const saved = await window.api(`/api/universe-v2/posts/${post.id}/forum`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              field_id: fieldId,
              content: txt,
              parent_comment_id: replyTarget && !replyTarget.isQuote ? replyTarget.id : null,
              quoted_comment_text: replyTarget && replyTarget.isQuote ? replyTarget.text : "",
              quoted_author_name: replyTarget && replyTarget.isQuote ? replyTarget.author_name : ""
            })
          });
          comments.push(saved);
          replyTarget = null;
          if (onReplyAdded) onReplyAdded(comments.length);
          drawForum();
        } catch (err) {
          alert(err.message);
          $("urf-send").disabled = false;
        }
      };

      $("urf-send").onclick = submitComment;
      $("urf-inp").onkeydown = e => { if (e.key === "Enter") submitComment(); };
    }

    drawForum();
  }
  const roomModal = document.createElement("div");
  roomModal.id = "ur-room-modal";
  roomModal.style.cssText = "display:none;position:fixed;inset:0;z-index:3980;background:#060e14;color:#f1f5f9;flex-direction:column;overflow:hidden;";
  document.body.appendChild(roomModal);

  async function openUniverseRoom(fieldId) {
    if (!fieldId) return;
    roomModal.style.display = "flex";
    roomModal.innerHTML = `<div style="margin:auto;opacity:0.75;font-size:14px;">🪐 Entering Universe...</div>`;

    let activeZone = "pulse"; // 'pulse' | 'commons' | 'arena' | 'hierarchy'
    let commonsFilter = "All";
    let pendingMediaUrl = "";
    let pendingMediaType = "image";
    let showEventBuilder = false;
    let arenaMode = "video"; // 'video' | 'audio'
    let arenaLive = false;
    let handRaised = false;
    let raisedHands = new Map();
    let approvedSpeakers = new Map();

    async function refreshRoomData() {
      try {
        const data = await window.api(`/api/universe-v2/${fieldId}/room`);
        const { field, myMembership } = data;
        let members = Array.isArray(data.members) ? data.members : [];
        let posts = Array.isArray(data.posts) ? data.posts : [];

        const myRole = myMembership?.role || "citizen";
        const isFounder = myRole === "owner";
        const isGovernor = isFounder || myRole === "sub_creator" || myRole === "governor";
        const accent = field?.accent_color || "#38bdf8";

        if (typeof socket !== "undefined" && socket) {
          socket.off(`universe:stage:${fieldId}`);
          socket.on(`universe:stage:${fieldId}`, payload => {
            if (payload.event === "start") arenaLive = true;
            if (payload.event === "end") { arenaLive = false; raisedHands.clear(); approvedSpeakers.clear(); }
            if (payload.event === "raise_hand") raisedHands.set(payload.actorId, { name: payload.actorName });
            if (payload.event === "lower_hand") raisedHands.delete(payload.actorId);
            if (payload.event === "promote_speaker" && payload.targetId) {
              const info = raisedHands.get(payload.targetId) || { name: "Citizen" };
              raisedHands.delete(payload.targetId);
              approvedSpeakers.set(payload.targetId, info);
            }
            if (roomModal.style.display === "flex" && activeZone === "arena") drawRoom();
          });
        }

        function renderMediaAsset(p) {
          if (!p.media_url) return "";
          const isAud = p.media_type === "audio" || /\.(mp3|wav|ogg|m4a|webm)(\?|$)/i.test(p.media_url);
          const isVid = p.media_type === "video" || /\.(mp4|mov)(\?|$)/i.test(p.media_url);
          if (isAud) return `<audio src="${p.media_url}" controls style="width:100%;margin-top:8px;"></audio>`;
          if (isVid) return `<video src="${p.media_url}" controls playsinline style="width:100%;max-height:280px;border-radius:12px;margin-top:8px;"></video>`;
          return `<img src="${p.media_url}" style="width:100%;max-height:280px;object-fit:cover;border-radius:12px;margin-top:8px;">`;
        }

        function drawRoom() {
          const pulsePosts = posts.filter(p => p.scope === "creator_pulse" || p.scope === "universe_drop" || (!p.scope && (p.author_role === "owner" || p.author_role === "sub_creator")));
          const commonsPosts = posts.filter(p => p.scope === "commons" || p.scope === "town_square");
          const vaultItems = posts.filter(p => p.media_url || /https?:\/\//.test(p.content || ""));

          let zoneBody = "";

          // ZONE 1: ⚡ CREATOR PULSE (Channel + Post-Level Forum + Quote to Commons)
          if (activeZone === "pulse") {
            const composerHtml = isGovernor
              ? `<div style="padding:13px;border-radius:18px;background:rgba(255,255,255,0.045);border:1px solid ${accent}55;margin-bottom:14px;display:flex;flex-direction:column;gap:9px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span style="font-size:11px;font-weight:850;color:${accent};">⚡ CREATOR PULSE BROADCAST</span>
                    <button type="button" id="ur-toggle-ev" class="xf-glass-btn ${showEventBuilder ? "active" : ""}" style="padding:4px 10px;font-size:11px;">📅 Live Stream Alert</button>
                  </div>
                  <textarea id="ur-pulse-txt" rows="2" placeholder="Start a new Creator Pulse conversation (video, audio, image, or update)..." style="width:100%;background:transparent;border:0;outline:none;color:#fff;font-size:14.5px;resize:none;"></textarea>

                  ${showEventBuilder ? `
                    <div style="padding:10px;border-radius:12px;background:rgba(168,85,247,0.12);border:1px solid rgba(168,85,247,0.35);display:flex;flex-direction:column;gap:7px;">
                      <input id="ur-ev-title" class="field-input" placeholder="Live Stream Title (e.g., Live Q&A + Beat Breakdown)" style="background:rgba(255,255,255,0.08);color:#fff;font-size:12.5px;">
                      <div style="display:flex;gap:6px;">
                        <select id="ur-ev-type" class="field-input" style="background:#0d1c27;color:#fff;font-size:12px;">
                          <option value="Live Video Stream">🎥 Live Video Stream</option>
                          <option value="Live Audio Room">🎙️ Live Audio Room</option>
                          <option value="Live Interactive AMA">⚡ Live Interactive AMA</option>
                        </select>
                        <input id="ur-ev-time" class="field-input" placeholder="When? (e.g., Tonight 8PM WAT)" style="background:rgba(255,255,255,0.08);color:#fff;font-size:12px;">
                      </div>
                    </div>
                  ` : ""}

                  ${pendingMediaUrl ? `<div style="font-size:11.5px;color:#34d399;display:flex;justify-content:space-between;"><span>📎 Attached (${pendingMediaType})</span><button type="button" id="ur-clr-med" style="border:0;background:transparent;color:#fca5a5;cursor:pointer;">✕</button></div>` : ""}

                  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
                    <div style="display:flex;align-items:center;gap:8px;">
                      <button type="button" id="ur-pulse-att" class="xf-glass-btn" style="padding:5px 10px;font-size:11.5px;">📎 Media / Audio</button>
                      <input type="file" id="ur-pulse-file" accept="image/*,video/*,audio/*" hidden>
                      <label style="font-size:11.5px;color:#fbbf24;display:flex;align-items:center;gap:4px;cursor:pointer;">
                        <input type="checkbox" id="ur-pulse-vip"> 🔒 VIP
                      </label>
                    </div>
                    <button type="button" id="ur-pulse-send" class="xf-glass-btn active" style="padding:6px 16px;">Broadcast</button>
                  </div>
                </div>`
              : "";

            const pulseListHtml = pulsePosts.length
              ? pulsePosts.map(p => {
                  const evCard = p.event_meta
                    ? `<div style="margin-top:8px;padding:10px 12px;border-radius:14px;background:linear-gradient(135deg,rgba(168,85,247,0.18),rgba(56,189,248,0.12));border:1px solid rgba(168,85,247,0.4);display:flex;justify-content:space-between;align-items:center;gap:8px;">
                        <div>
                          <div style="font-size:10.5px;font-weight:850;color:#c084fc;">📅 UPCOMING ${String(p.event_meta.stream_type || "LIVE STREAM").toUpperCase()}</div>
                          <div style="font-size:13.5px;font-weight:800;">${p.event_meta.title}</div>
                          <div style="font-size:11.5px;opacity:0.8;">🕒 ${p.event_meta.when || "Soon"}</div>
                        </div>
                        <button type="button" class="xf-glass-btn active" data-goto-arena="1" style="padding:6px 11px;font-size:11px;">Live Arena ↗</button>
                      </div>`
                    : "";

                  return `
                    <div id="ur-post-${p.id}" style="padding:14px;border-radius:18px;background:rgba(255,255,255,0.04);border:1px solid rgba(148,163,184,0.16);margin-bottom:11px;">
                      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                        <strong style="font-size:13.5px;">${p.author_name || "Founder"} <span style="font-size:10.5px;color:${accent};">· ${p.author_role === "owner" ? "👑 Founder" : "🛡️ Governor"}</span></strong>
                        <div style="display:flex;align-items:center;gap:6px;">
                          ${p.is_early_access ? `<span style="font-size:10px;padding:2px 8px;border-radius:999px;background:rgba(251,191,36,0.18);color:#fbbf24;font-weight:800;">🔒 VIP</span>` : ""}
                          ${isGovernor ? `<button type="button" data-gov-del="${p.id}" style="border:0;background:transparent;color:#fca5a5;font-size:12px;cursor:pointer;">🗑️</button>` : ""}
                        </div>
                      </div>
                      <div style="font-size:14.2px;line-height:1.48;white-space:pre-wrap;">${p.content || ""}</div>
                      ${renderMediaAsset(p)}
                      ${evCard}
                      <div style="display:flex;align-items:center;justify-content:space-between;margin-top:10px;padding-top:8px;border-top:1px solid rgba(148,163,184,0.12);font-size:12px;">
                        <button type="button" class="xf-glass-btn" data-open-forum="${p.id}" style="padding:5px 11px;font-size:11.5px;">💬 Forum (${p.replies_count || 0})</button>
                        <button type="button" class="xf-glass-btn" data-quote-commons="${p.id}" style="padding:5px 11px;font-size:11.5px;">❝ Quote to Commons</button>
                        <button type="button" class="xf-glass-btn" data-ur-like="${p.id}" style="padding:5px 11px;font-size:11.5px;">❤️ ${p.sparks_count || 0}</button>
                      </div>
                    </div>
                  `;
                }).join("")
              : `<div style="text-align:center;padding:40px 16px;opacity:0.7;font-size:13px;">No Creator Pulse broadcasts yet.</div>`;

            zoneBody = composerHtml + pulseListHtml;
          }
          // ZONE 2: 🌐 THE COMMONS
          else if (activeZone === "commons") {
            const tags = ["All", "#General", "#Questions", "#Wins", "#Debate"];
            const shownCommons = commonsPosts.filter(p => commonsFilter === "All" || p.tag === commonsFilter);

            const composeCommons = `
              <div style="padding:12px;border-radius:18px;background:rgba(255,255,255,0.045);border:1px solid rgba(148,163,184,0.18);margin-bottom:12px;display:flex;flex-direction:column;gap:8px;">
                <textarea id="ur-com-txt" rows="2" placeholder="Share a post, image, or start a community debate in ${commonsFilter === "All" ? "#General" : commonsFilter}..." style="width:100%;background:transparent;border:0;outline:none;color:#fff;font-size:14px;resize:none;"></textarea>
                ${pendingMediaUrl ? `<div style="font-size:11.5px;color:#34d399;display:flex;justify-content:space-between;"><span>🖼️ Image attached</span><button type="button" id="ur-clr-med" style="border:0;background:transparent;color:#fca5a5;cursor:pointer;">✕</button></div>` : ""}
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <div style="display:flex;gap:6px;align-items:center;">
                    <button type="button" id="ur-com-img" class="xf-glass-btn" style="padding:4px 10px;font-size:11.5px;">🖼️ Image</button>
                    <input type="file" id="ur-com-file" accept="image/*" hidden>
                    <select id="ur-com-tag" style="background:#0d1c27;color:#38bdf8;border:1px solid rgba(56,189,248,0.3);border-radius:999px;padding:4px 10px;font-size:11.5px;outline:none;">
                      <option value="#General">#General</option>
                      <option value="#Questions">#Questions</option>
                      <option value="#Wins">#Wins</option>
                      <option value="#Debate">#Debate</option>
                    </select>
                  </div>
                  <button type="button" id="ur-com-send" class="xf-glass-btn active" style="padding:6px 15px;">Post</button>
                </div>
              </div>
            `;

            const filterChips = `
              <div style="display:flex;gap:6px;overflow-x:auto;margin-bottom:10px;">
                ${tags.map(t => `<button type="button" class="uh-chip ${commonsFilter === t ? "active" : ""}" data-com-flt="${t}">${t}</button>`).join("")}
              </div>
            `;

            const listHtml = shownCommons.length
              ? shownCommons.map(p => {
                  const quotedPulseCard = p.quotedPost
                    ? `<div data-jump-pulse="${p.quotedPost.id}" style="margin-top:8px;padding:10px 12px;border-radius:13px;background:rgba(56,189,248,0.08);border:1px solid rgba(56,189,248,0.3);cursor:pointer;">
                        <div style="font-size:11px;font-weight:800;color:#38bdf8;">⚡ Quoted from Creator Pulse · Tap to view ↗</div>
                        <div style="font-size:12.5px;opacity:0.9;margin-top:3px;">${(p.quotedPost.content || "[Media Broadcast]").slice(0, 110)}</div>
                      </div>`
                    : "";

                  return `
                    <div style="padding:14px;border-radius:16px;background:rgba(255,255,255,0.035);border:1px solid rgba(148,163,184,0.14);margin-bottom:10px;">
                      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
                        <strong style="font-size:13px;">${p.author_name || "Citizen"} <span style="color:#38bdf8;font-weight:700;">${p.tag || "#General"}</span></strong>
                        ${isGovernor ? `<button type="button" data-gov-del="${p.id}" style="border:0;background:transparent;color:#fca5a5;font-size:12px;cursor:pointer;">🗑️</button>` : ""}
                      </div>
                      <div style="font-size:14px;line-height:1.45;white-space:pre-wrap;">${p.content || ""}</div>
                      ${renderMediaAsset(p)}
                      ${quotedPulseCard}
                      <div style="display:flex;align-items:center;gap:12px;margin-top:10px;padding-top:8px;border-top:1px solid rgba(148,163,184,0.12);font-size:12px;">
                        <button type="button" class="xf-glass-btn" data-open-forum="${p.id}" style="padding:5px 11px;font-size:11.5px;">💬 Discuss (${p.replies_count || 0})</button>
                        <button type="button" class="xf-glass-btn" data-ur-like="${p.id}" style="padding:5px 11px;font-size:11.5px;">❤️ ${p.sparks_count || 0}</button>
                      </div>
                    </div>
                  `;
                }).join("")
              : `<div style="text-align:center;padding:34px 16px;opacity:0.7;font-size:13px;">No posts in ${commonsFilter} yet. Start the conversation above!</div>`;

            zoneBody = composeCommons + filterChips + listHtml;
          }

          // ZONE 3: 🎥 LIVE ARENA
          else if (activeZone === "arena") {
            const leaders = members.filter(m => m.role === "owner" || m.role === "sub_creator" || m.role === "governor");
            const raisedList = Array.from(raisedHands.entries());
            const guestList = Array.from(approvedSpeakers.entries());

            zoneBody = `
              <div style="padding:20px 16px;border-radius:22px;background:radial-gradient(circle at top,rgba(168,85,247,0.24),rgba(14,165,233,0.08));border:1px solid rgba(168,85,247,0.38);text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;">
                <div style="display:flex;gap:6px;">
                  <button type="button" class="uh-chip ${arenaMode === "video" ? "active" : ""}" data-arena-mode="video">🎥 Video Live</button>
                  <button type="button" class="uh-chip ${arenaMode === "audio" ? "active" : ""}" data-arena-mode="audio">🎙️ Audio Live</button>
                </div>

                <strong style="font-size:17.5px;">${arenaLive ? `🔴 ${arenaMode.toUpperCase()} LIVE IN PROGRESS` : `${field.name} Live Arena`}</strong>
                <div style="font-size:12.5px;opacity:0.82;max-width:340px;">
                  ${arenaLive
                    ? "Creator is live! Request to join on stage—once approved by the Creator, you can interact live."
                    : "Exclusive live video & audio broadcasts hosted by the Founder for Universe Citizens."}
                </div>

                <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;width:100%;">
                  ${leaders.map(sp => `
                    <div style="padding:8px 12px;border-radius:14px;background:rgba(255,255,255,0.08);border:1px solid ${accent}66;font-size:12px;">
                      ${arenaMode === "video" ? "🎥" : "🎙️"} <b>${sp.display_name}</b> <span style="opacity:0.7;">(${sp.rank.label})</span>
                    </div>
                  `).join("")}
                  ${guestList.map(([gid, g]) => `
                    <div style="padding:8px 12px;border-radius:14px;background:rgba(16,185,129,0.18);border:1px solid #10b981;font-size:12px;">
                      ✅ <b>${g.name}</b> <span style="opacity:0.8;">(Approved Live Guest)</span>
                    </div>
                  `).join("")}
                </div>

                ${isGovernor && raisedList.length ? `
                  <div style="width:100%;padding:10px 12px;border-radius:14px;background:rgba(0,0,0,0.4);text-align:left;">
                    <div style="font-size:11px;font-weight:800;color:#fbbf24;margin-bottom:6px;">✋ REQUESTS TO JOIN LIVE (${raisedList.length})</div>
                    ${raisedList.map(([uid, info]) => `
                      <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;">
                        <span style="font-size:13px;">${info.name}</span>
                        <button type="button" class="xf-glass-btn active" data-approve-live="${uid}" style="padding:4px 10px;font-size:11px;">✅ Approve Live</button>
                      </div>
                    `).join("")}
                  </div>
                ` : ""}

                <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:4px;">
                  ${isGovernor
                    ? `<button type="button" id="ur-arena-toggle" class="xf-glass-btn active" style="${arenaLive ? "background:#ef4444;border-color:#ef4444;" : ""}">${arenaLive ? "⏹ End Live Stream" : `🚀 Go Live (${arenaMode === "video" ? "Video" : "Audio"})`}</button>`
                    : `<button type="button" id="ur-arena-req" class="xf-glass-btn ${handRaised ? "active" : ""}">${handRaised ? "✋ Request Sent (Awaiting Creator)" : "✋ Request to Join Live"}</button>`}
                </div>
              </div>
            `;
          }

          // ZONE 4: 👑 HIERARCHY & VAULT
          else {
            const rankLegend = `
              <div style="padding:11px 13px;border-radius:14px;background:rgba(56,189,248,0.08);border:1px solid rgba(56,189,248,0.22);font-size:11.5px;margin-bottom:12px;">
                <strong>Activity Rank Ladder:</strong> 👑 Founder → 🛡️ Governor → 💎 Luminary (500+ XP) → 🔥 Vanguard (150+ XP) → ⚡ Rising (30+ XP) → 🪐 Citizen
              </div>
            `;

            const membersHtml = members.map((m, idx) => `
              <div style="display:flex;align-items:center;justify-content:space-between;padding:11px 12px;border-radius:15px;background:rgba(255,255,255,0.04);border:1px solid rgba(148,163,184,0.14);margin-bottom:8px;gap:8px;">
                <div style="cursor:pointer;flex:1;" data-ur-prof="${m.id}">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <span style="font-size:11px;opacity:0.55;font-weight:800;">#${idx + 1}</span>
                    <strong style="font-size:13.5px;">${m.display_name}</strong>
                    <span style="font-size:10.5px;padding:2px 8px;border-radius:999px;background:${m.rank.color}22;color:${m.rank.color};font-weight:800;">${m.rank.label}</span>
                  </div>
                  <div style="font-size:11px;opacity:0.72;margin-top:2px;">${m.xp_points} Activity XP ${m.status !== "active" ? `· ⚠️ ${m.status.toUpperCase()}` : ""}</div>
                </div>
                <div style="display:flex;gap:6px;">
                  ${isGovernor && m.role !== "owner" ? `<button type="button" class="xf-glass-btn" data-gov-menu="${m.id}" data-gov-name="${m.display_name}" style="padding:5px 10px;font-size:11px;">⚖️ Govern</button>` : ""}
                </div>
              </div>
            `).join("");

            const vaultHtml = vaultItems.length
              ? `<div style="margin-top:16px;">
                  <div style="font-size:11.5px;font-weight:800;opacity:0.75;margin-bottom:8px;">📁 RESOURCE VAULT (${vaultItems.length})</div>
                  ${vaultItems.map(v => `
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 12px;border-radius:12px;background:rgba(255,255,255,0.04);margin-bottom:6px;font-size:12px;">
                      <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><strong>${v.author_name}:</strong> ${(v.content || "Shared Asset").slice(0, 55)}</span>
                      ${v.media_url ? `<a href="${v.media_url}" target="_blank" rel="noopener" class="xf-glass-btn active" style="padding:4px 9px;font-size:11px;text-decoration:none;">Open ↗</a>` : ""}
                    </div>
                  `).join("")}
                </div>`
              : "";

            zoneBody = rankLegend + membersHtml + vaultHtml;
          }
          roomModal.innerHTML = `
            <div style="padding:14px 16px;background:linear-gradient(160deg,rgba(10,24,36,0.98),rgba(14,16,32,0.98));border-bottom:1px solid rgba(148,163,184,0.16);">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
                <button type="button" id="ur-back" class="xf-glass-btn" style="padding:5px 11px;">‹ Universes</button>
                <span style="font-size:11.5px;font-weight:800;color:${accent};">🟢 ${members.length} Members ${arenaLive ? "· 🔴 LIVE" : ""}</span>
              </div>
              <h2 style="margin:0;font-size:19px;font-weight:900;">🪐 ${field.name}</h2>
              ${field.tagline ? `<div style="font-size:12px;opacity:0.75;margin-top:3px;">${field.tagline}</div>` : ""}

              <div style="display:flex;gap:6px;margin-top:12px;overflow-x:auto;">
                <button type="button" class="uh-chip ${activeZone === "pulse" ? "active" : ""}" data-ur-zone="pulse">⚡ Creator Pulse</button>
                <button type="button" class="uh-chip ${activeZone === "commons" ? "active" : ""}" data-ur-zone="commons">🌐 The Commons</button>
                <button type="button" class="uh-chip ${activeZone === "arena" ? "active" : ""}" data-ur-zone="arena">🎥 Live Arena</button>
                <button type="button" class="uh-chip ${activeZone === "hierarchy" ? "active" : ""}" data-ur-zone="hierarchy">👑 Hierarchy & Vault</button>
              </div>
            </div>

            <div style="flex:1;overflow-y:auto;padding:14px 16px 90px;">
              ${zoneBody}
            </div>
          `;

          $("ur-back").onclick = () => { roomModal.style.display = "none"; };
          roomModal.querySelectorAll("[data-ur-zone]").forEach(btn => {
            btn.onclick = () => { activeZone = btn.dataset.urZone; drawRoom(); };
          });
          roomModal.querySelectorAll("[data-goto-arena]").forEach(btn => {
            btn.onclick = () => { activeZone = "arena"; drawRoom(); };
          });
          roomModal.querySelectorAll("[data-ur-prof]").forEach(el => {
            el.onclick = () => {
              roomModal.style.display = "none";
              if (typeof window.openUserWallProfile === "function") window.openUserWallProfile(el.dataset.urProf);
            };
          });

          roomModal.querySelectorAll("[data-open-forum]").forEach(btn => {
            btn.onclick = () => {
              const targetPost = posts.find(p => p.id === btn.dataset.openForum);
              if (targetPost) {
                openUniverseForum(fieldId, targetPost, count => {
                  targetPost.replies_count = count;
                  drawRoom();
                });
              }
            };
          });

          roomModal.querySelectorAll("[data-quote-commons]").forEach(btn => {
            btn.onclick = async () => {
              const qPost = posts.find(p => p.id === btn.dataset.quoteCommons);
              if (!qPost) return;
              const comment = prompt(`Quote "${(qPost.content || "Broadcast").slice(0, 45)}..." into The Commons:\nAdd your take:`);
              if (!comment?.trim()) return;
              const created = await window.api(`/api/universe-v2/${fieldId}/posts`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  scope: "commons",
                  tag: "#Debate",
                  content: comment.trim(),
                  quoted_post_id: qPost.id
                })
              });
              created.quotedPost = qPost;
              posts.unshift(created);
              activeZone = "commons";
              drawRoom();
            };
          });

          roomModal.querySelectorAll("[data-jump-pulse]").forEach(el => {
            el.onclick = () => {
              const pid = el.dataset.jumpPulse;
              activeZone = "pulse";
              drawRoom();
              setTimeout(() => document.getElementById(`ur-post-${pid}`)?.scrollIntoView({ behavior: "smooth" }), 60);
            };
          });

          roomModal.querySelectorAll("[data-ur-like]").forEach(btn => {
            btn.onclick = async () => {
              const pid = btn.dataset.urLike;
              const res = await window.api(`/api/field-posts/${pid}/engage`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "like" })
              }).catch(() => null);
              if (res) {
                posts = posts.map(p => p.id === pid ? { ...p, sparks_count: res.sparks_count } : p);
                drawRoom();
              }
            };
          });

          roomModal.querySelectorAll("[data-gov-del]").forEach(btn => {
            btn.onclick = async () => {
              if (!confirm("Delete this post from the Universe?")) return;
              const pid = btn.dataset.govDel;
              await window.api(`/api/universe-v2/${fieldId}/govern`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "delete_post", targetPostId: pid })
              });
              posts = posts.filter(p => p.id !== pid);
              drawRoom();
            };
          });

          roomModal.querySelectorAll("[data-gov-menu]").forEach(btn => {
            btn.onclick = async () => {
              const uid = btn.dataset.govMenu;
              const uname = btn.dataset.govName;
              const choice = prompt(`Governance for ${uname}:\n1 = Promote to 🛡️ Governor\n2 = Demote to 🪐 Citizen\n3 = Restrict Posting\n4 = Suspend Member\n5 = Restore Active Status`);
              const map = { "1": "promote_governor", "2": "demote_citizen", "3": "restrict", "4": "suspend", "5": "restore" };
              if (!map[choice]) return;
              await window.api(`/api/universe-v2/${fieldId}/govern`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: map[choice], targetUserId: uid })
              });
              refreshRoomData();
            };
          });

          if ($("ur-toggle-ev")) $("ur-toggle-ev").onclick = () => { showEventBuilder = !showEventBuilder; drawRoom(); };
          if ($("ur-clr-med")) $("ur-clr-med").onclick = () => { pendingMediaUrl = ""; drawRoom(); };

          if ($("ur-pulse-att")) {
            $("ur-pulse-att").onclick = () => $("ur-pulse-file").click();
            $("ur-pulse-file").onchange = async e => {
              const f = e.target.files?.[0];
              if (!f) return;
              $("ur-pulse-att").textContent = "Uploading...";
              pendingMediaUrl = await uploadUniverseAsset(f);
              pendingMediaType = f.type.startsWith("audio/") ? "audio" : f.type.startsWith("video/") ? "video" : "image";
              drawRoom();
            };
          }

          if ($("ur-pulse-send")) {
            $("ur-pulse-send").onclick = async () => {
              const txt = $("ur-pulse-txt").value.trim();
              const evTitle = $("ur-ev-title")?.value?.trim() || "";
              if (!txt && !pendingMediaUrl && !evTitle) return;
              $("ur-pulse-send").disabled = true;
              const event_meta = showEventBuilder && evTitle
                ? { title: evTitle, stream_type: $("ur-ev-type")?.value || "Live Video Stream", when: $("ur-ev-time")?.value?.trim() || "Soon" }
                : null;
              const created = await window.api(`/api/universe-v2/${fieldId}/posts`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  scope: "creator_pulse",
                  media_type: pendingMediaUrl ? pendingMediaType : "text",
                  media_url: pendingMediaUrl,
                  content: txt || evTitle,
                  is_early_access: Boolean($("ur-pulse-vip")?.checked),
                  event_meta
                })
              });
              pendingMediaUrl = "";
              showEventBuilder = false;
              posts.unshift(created);
              drawRoom();
            };
          }

          roomModal.querySelectorAll("[data-com-flt]").forEach(b => {
            b.onclick = () => { commonsFilter = b.dataset.comFlt; drawRoom(); };
          });

          if ($("ur-com-img")) {
            $("ur-com-img").onclick = () => $("ur-com-file").click();
            $("ur-com-file").onchange = async e => {
              const f = e.target.files?.[0];
              if (!f) return;
              $("ur-com-img").textContent = "Uploading...";
              pendingMediaUrl = await uploadUniverseAsset(f);
              pendingMediaType = "image";
              drawRoom();
            };
          }

          if ($("ur-com-send")) {
            $("ur-com-send").onclick = async () => {
              const txt = $("ur-com-txt").value.trim();
              if (!txt && !pendingMediaUrl) return;
              $("ur-com-send").disabled = true;
              const created = await window.api(`/api/universe-v2/${fieldId}/posts`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  scope: "commons",
                  tag: $("ur-com-tag")?.value || "#General",
                  media_type: pendingMediaUrl ? "image" : "text",
                  media_url: pendingMediaUrl,
                  content: txt
                })
              });
              pendingMediaUrl = "";
              posts.unshift(created);
              drawRoom();
            };
          }

          roomModal.querySelectorAll("[data-arena-mode]").forEach(b => {
            b.onclick = () => { if (!arenaLive) { arenaMode = b.dataset.arenaMode; drawRoom(); } };
          });

          if ($("ur-arena-toggle")) {
            $("ur-arena-toggle").onclick = async () => {
              arenaLive = !arenaLive;
              await window.api(`/api/fields/${fieldId}/stage`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ event: arenaLive ? "start" : "end" })
              }).catch(() => {});
              drawRoom();
            };
          }

          if ($("ur-arena-req")) {
            $("ur-arena-req").onclick = async () => {
              handRaised = !handRaised;
              await window.api(`/api/fields/${fieldId}/stage`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ event: handRaised ? "raise_hand" : "lower_hand" })
              }).catch(() => {});
              drawRoom();
            };
          }

          roomModal.querySelectorAll("[data-approve-live]").forEach(b => {
            b.onclick = async () => {
              const tid = b.dataset.approveLive;
              await window.api(`/api/fields/${fieldId}/stage`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ event: "promote_speaker", targetId: tid })
              }).catch(() => {});
              const info = raisedHands.get(tid) || { name: "Citizen" };
              raisedHands.delete(tid);
              approvedSpeakers.set(tid, info);
              drawRoom();
            };
          });
        }

        drawRoom();
      } catch (err) {
        roomModal.innerHTML = `<div style="margin:auto;padding:20px;color:#fca5a5;">${err.message}</div>`;
      }
    }

    refreshRoomData();
  }

  window.openUniverseRoom = openUniverseRoom;

  document.addEventListener("click", e => {
    const portalBtn = e.target.closest("[data-open-univ]");
    if (portalBtn) {
      e.stopImmediatePropagation();
      openUniverseRoom(portalBtn.dataset.openUniv);
    }
  }, true);
})();
