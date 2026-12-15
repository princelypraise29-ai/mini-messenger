window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const FALLBACK_AV = "data:image/svg+xml;utf8," + encodeURIComponent(
    '<svg xmlns="http://w3.org" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="#1e293b"/><circle cx="40" cy="31" r="14" fill="#cbd5e1"/><path d="M16 70c4-14 44-14 48 0" fill="#cbd5e1"/></svg>'
  );

  // Fullscreen Post Detail & Thread Conversation Modal
  const threadModal = document.createElement("div");
  threadModal.id = "xt-thread-modal";
  threadModal.style.cssText = "display:none;position:fixed;inset:0;z-index:3890;background:#060e14;color:#f1f5f9;flex-direction:column;overflow:hidden;";
  document.body.appendChild(threadModal);

  function renderPollBlock(postId, pollOptions, userVote) {
    if (!Array.isArray(pollOptions) || !pollOptions.length) return "";
    const total = pollOptions.reduce((sum, o) => sum + Number(o.votes || 0), 0);
    const hasVoted = userVote !== null && userVote !== undefined;

    return `
      <div class="xui-poll-box" data-poll-post="${postId}">
        ${pollOptions.map((opt, idx) => {
          const votes = Number(opt.votes || 0);
          const pct = total > 0 ? Math.round((votes / total) * 100) : 0;
          const isMine = Number(userVote) === idx;
          return `
            <button type="button" class="xui-poll-opt" data-vote-idx="${idx}" style="border-color:${isMine ? "#38bdf8" : "rgba(148,163,184,0.25)"};">
              <div class="xui-poll-fill" style="width:${hasVoted ? pct : 0}%;"></div>
              <span>${opt.text} ${isMine ? "✓" : ""}</span>
              ${hasVoted ? `<span>${pct}%</span>` : ""}
            </button>
          `;
        }).join("")}
        <div style="font-size:11.5px;opacity:0.65;">${total} vote${total === 1 ? "" : "s"} · Tap an option to vote</div>
      </div>
    `;
  }

  async function openXThreadDetail(postId) {
    threadModal.style.display = "flex";
    threadModal.innerHTML = `<div style="margin:auto;opacity:0.7;font-size:14px;">Loading thread...</div>`;

    try {
      const data = await window.api(`/api/x/posts/${postId}/thread`);
      let { post, replies, isBookmarked, userPollVote, canReply, replyLockReason } = data;

      function drawThread() {
        const av = (post.author_avatar && !post.author_avatar.includes("placehold")) ? post.author_avatar : FALLBACK_AV;
        const pollHtml = renderPollBlock(post.id, post.poll_options, userPollVote);

        const mediaHtml = post.media_url
          ? (post.media_type === "video" || post.media_type === "reel"
              ? `<video src="${post.media_url}" controls playsinline style="width:100%;max-height:360px;border-radius:16px;background:#000;"></video>`
              : `<img src="${post.media_url}" style="width:100%;max-height:360px;object-fit:cover;border-radius:16px;">`)
          : "";

        const repliesHtml = replies.length
          ? replies.map((r, idx) => `
                            <div style="display:flex;gap:18px;padding:10px 0;border-top:1px solid rgba(148,163,184,0.12);border-bottom:1px solid rgba(148,163,184,0.12);font-size:13px;">
                <span><b>${replies.length}</b> Replies</span>
                <span><b id="xt-rep-cnt">${post.reposts_count || 0}</b> Reposts</span>
                <span><b id="xt-like-cnt">${post.sparks_count || 0}</b> Likes</span>
                <span><b id="xt-bm-cnt">${post.bookmarks_count || 0}</b> Bookmarks</span>
              </div>

        const repliesHtml = replies.length
          ? replies.map((r, idx) => `
              <div style="display:flex;gap:11px;padding:12px 16px;border-bottom:1px solid rgba(148,163,184,0.12);position:relative;">
                <div style="display:flex;flex-direction:column;align-items:center;width:36px;flex-shrink:0;">
                  <img src="${FALLBACK_AV}" style="width:36px;height:36px;border-radius:50%;object-fit:cover;">
                  ${idx < replies.length - 1 ? `<div style="width:2px;flex:1;background:rgba(148,163,184,0.25);margin-top:4px;"></div>` : ""}
                </div>
                <div style="flex:1;min-width:0;">
                  <div style="display:flex;align-items:center;gap:6px;font-size:13px;">
                    <strong>${r.author_name || "Member"}</strong>
                    <span style="opacity:0.6;font-size:11.5px;">· ${new Date(r.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  </div>
                  <div style="font-size:14px;line-height:1.45;margin-top:4px;white-space:pre-wrap;">${r.content}</div>
                  <div style="display:flex;gap:14px;margin-top:6px;font-size:12px;opacity:0.75;">
                    <button type="button" data-c-reply="${r.author_name || "Member"}" style="border:0;background:transparent;color:inherit;cursor:pointer;padding:0;">💬 Reply</button>
                    <button type="button" data-c-like="${r.id}" style="border:0;background:transparent;color:inherit;cursor:pointer;padding:0;">♡ Like</button>
                  </div>
                </div>
              </div>
            `).join("")
          : `<div style="text-align:center;padding:34px 20px;opacity:0.65;font-size:13px;">No replies yet. Start the conversation below.</div>`;

              <div style="display:flex;align-items:center;justify-content:space-around;padding:6px 0;border-bottom:1px solid rgba(148,163,184,0.12);">
                <button type="button" id="xt-act-reply" class="xf-x-act" title="Reply">💬 <span>Reply</span></button>
                <button type="button" id="xt-act-repost" class="xf-x-act" title="Repost or Quote">🔁 <span>Repost / Quote</span></button>
                <button type="button" id="xt-act-like" class="xf-x-act" title="Like">♡ <span>Like</span></button>
                <button type="button" id="xt-act-bm" class="xf-x-act" style="color:${isBookmarked ? "#38bdf8" : "inherit"};" title="Bookmark">🔖 <span>${isBookmarked ? "Saved" : "Save"}</span></button>
                <button type="button" id="xt-act-share" class="xf-x-act" title="Share">↗ <span>Share</span></button>
              </div>

        const replyBarHtml = canReply
          ? `<div style="padding:10px 14px calc(12px + env(safe-area-inset-bottom));background:rgba(10,20,28,0.98);border-top:1px solid rgba(148,163,184,0.16);display:flex;gap:8px;align-items:center;">
              <input id="xt-reply-inp" class="field-input" style="flex:1;border-radius:999px;padding:9px 14px;background:rgba(255,255,255,0.08);color:#fff;border-color:rgba(255,255,255,0.18);" placeholder="Post your reply...">
              <button type="button" id="xt-reply-send" class="xf-glass-btn active" style="padding:8px 16px;">Reply</button>
            </div>`
          : `<div style="padding:12px 16px;background:rgba(15,23,42,0.95);border-top:1px solid rgba(148,163,184,0.16);text-align:center;font-size:12.5px;color:#94a3b8;">
              🔒 ${replyLockReason || "Replies are restricted on this post"}
            </div>`;

        threadModal.innerHTML = `
          <div style="padding:13px 16px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(148,163,184,0.14);background:rgba(10,20,28,0.95);">
            <div style="display:flex;align-items:center;gap:12px;">
              <button type="button" id="xt-close" class="xf-glass-btn" style="padding:5px 11px;">‹ Back</button>
              <strong style="font-size:16px;">Post</strong>
            </div>
            <button type="button" id="xt-bm-btn" class="xf-glass-btn ${isBookmarked ? "active" : ""}">${isBookmarked ? "🔖 Saved" : "🔖 Bookmark"}</button>
          </div>

          <div style="flex:1;overflow-y:auto;">
            <div style="padding:16px;border-bottom:1px solid rgba(148,163,184,0.14);display:flex;flex-direction:column;gap:11px;">
              <div style="display:flex;align-items:center;gap:11px;cursor:pointer;" id="xt-author-link">
                <img src="${av}" style="width:44px;height:44px;border-radius:50%;object-fit:cover;">
                <div>
                  <div style="font-weight:850;font-size:15px;">${post.author_name || "Member"}</div>
                  <div style="font-size:12px;opacity:0.65;">@${(post.author_name || "user").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 15)}</div>
                </div>
              </div>

              ${post.content ? `<div style="font-size:16.5px;line-height:1.52;white-space:pre-wrap;">${post.content}</div>` : ""}
              ${mediaHtml}
              ${pollHtml}

              <div style="font-size:12px;opacity:0.65;padding-top:4px;">
                ${new Date(post.created_at).toLocaleString([], { hour: "2-digit", minute: "2-digit", month: "short", day: "numeric", year: "numeric" })} · <b>${post.views_count || 1}</b> Views
              </div>

                          <div style="display:flex;gap:18px;padding:10px 0;border-top:1px solid rgba(148,163,184,0.12);border-bottom:1px solid rgba(148,163,184,0.12);font-size:13px;">
                <span><b>${replies.length}</b> Replies</span>
                <span><b>${post.reposts_count || 0}</b> Reposts</span>
                <span><b>${post.sparks_count || 0}</b> Likes</span>
                <span><b>${post.bookmarks_count || 0}</b> Bookmarks</span>
              </div>

              <div style="display:flex;align-items:center;justify-content:space-around;padding:8px 0;border-bottom:1px solid rgba(148,163,184,0.14);">
                <button type="button" id="xt-act-reply" class="xf-x-act" style="font-size:13px;gap:6px;">💬 <span>Reply</span></button>
                <button type="button" id="xt-act-repost" class="xf-x-act" style="font-size:13px;gap:6px;">🔁 <span>Repost / Quote</span></button>
                <button type="button" id="xt-act-like" class="xf-x-act" style="font-size:13px;gap:6px;">♡ <span>Like</span></button>
                <button type="button" id="xt-act-bm" class="xf-x-act" style="font-size:13px;gap:6px;color:${isBookmarked ? "#38bdf8" : "inherit"};">🔖 <span>${isBookmarked ? "Saved" : "Save"}</span></button>
                <button type="button" id="xt-act-share" class="xf-x-act" style="font-size:13px;gap:6px;">↗ <span>Share</span></button>
              </div>
            </div>

            <div>${repliesHtml}</div>
          </div>

          ${replyBarHtml}
        `;

        $("xt-close").onclick = () => { threadModal.style.display = "none"; };
        $("xt-author-link").onclick = () => {
          threadModal.style.display = "none";
          if (typeof window.openUserWallProfile === "function") window.openUserWallProfile(post.author_id);
        };

        $("xt-bm-btn").onclick = async () => {
          const res = await window.api(`/api/x/posts/${post.id}/bookmark`, { method: "POST" });
          isBookmarked = res.bookmarked;
          post.bookmarks_count = res.bookmarks_count;
          drawThread();
        };
                $("xt-act-reply").onclick = () => { $("xt-reply-inp")?.focus(); };

        $("xt-act-repost").onclick = async () => {
          const choice = prompt("1 = Repost immediately\n2 = Quote with your comment");
          if (choice === "1") {
            const res = await window.api(`/api/field-posts/${post.id}/engage`, {
              method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "repost" })
            });
            post.reposts_count = res.reposts_count ?? (Number(post.reposts_count || 0) + 1);
            drawThread();
          } else if (choice === "2") {
            const q = prompt("Add your quote comment:");
            if (!q?.trim()) return;
            await window.api("/api/field-posts", {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ scope: "public_field", media_type: "text", repost_of_id: post.id, content: q.trim() })
            });
            alert("Quote post published!");
          }
        };

        $("xt-act-like").onclick = async () => {
          const res = await window.api(`/api/field-posts/${post.id}/engage`, {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "like" })
          });
          post.sparks_count = res.sparks_count ?? (Number(post.sparks_count || 0) + 1);
          drawThread();
        };

        $("xt-act-bm").onclick = () => $("xt-bm-btn").click();

        $("xt-act-share").onclick = async () => {
          const shareUrl = `${location.origin}/?post=${post.id}`;
          if (navigator.share) {
            await navigator.share({ title: post.author_name || "Super Messenger", text: post.content || "", url: shareUrl }).catch(() => {});
          } else {
            navigator.clipboard?.writeText(shareUrl);
            alert("Post link copied!");
          }
        };

        threadModal.querySelectorAll("[data-c-reply]").forEach(btn => {
          btn.onclick = () => {
            const inp = $("xt-reply-inp");
            if (!inp) return;
            inp.value = `@${btn.dataset.cReply.toLowerCase().replace(/\s+/g, "")} `;
            inp.focus();
          };
        });

        threadModal.querySelectorAll("[data-c-like]").forEach(btn => {
          btn.onclick = () => {
            btn.style.color = "#f43f5e";
            btn.textContent = "❤️ Liked";
          };
        });

        $("xt-act-reply").onclick = () => {
          const inp = $("xt-reply-inp");
          if (inp) inp.focus();
        };

        $("xt-act-repost").onclick = async () => {
          const choice = prompt("1 = Repost immediately\n2 = Quote with your comment");
          if (choice === "1") {
            const res = await window.api(`/api/field-posts/${post.id}/engage`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "repost" })
            });
            post.reposts_count = res.reposts_count ?? (Number(post.reposts_count || 0) + 1);
            drawThread();
          } else if (choice === "2") {
            const quoteText = prompt("Add your quote comment:");
            if (!quoteText?.trim()) return;
            await window.api("/api/field-posts", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                scope: "public_field",
                media_type: "text",
                repost_of_id: post.id,
                content: quoteText.trim()
              })
            });
            alert("Quote post published!");
          }
        };

        $("xt-act-like").onclick = async () => {
          const res = await window.api(`/api/field-posts/${post.id}/engage`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "like" })
          });
          post.sparks_count = res.sparks_count ?? (Number(post.sparks_count || 0) + 1);
          drawThread();
        };

        $("xt-act-bm").onclick = () => $("xt-bm-btn").click();

        $("xt-act-share").onclick = async () => {
          const shareUrl = `${location.origin}/?post=${post.id}`;
          if (navigator.share) {
            await navigator.share({ title: post.author_name || "Super Messenger", text: post.content || "", url: shareUrl }).catch(() => {});
          } else {
            navigator.clipboard?.writeText(shareUrl);
            alert("Post link copied to clipboard!");
          }
        };

        threadModal.querySelectorAll("[data-vote-idx]").forEach(btn => {
          btn.onclick = async () => {
            const optionIndex = Number(btn.dataset.voteIdx);
            const res = await window.api(`/api/x/posts/${post.id}/vote`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ optionIndex })
            });
            post.poll_options = res.poll_options;
            userPollVote = res.userVote;
            drawThread();
          };
        });

        if ($("xt-reply-send")) {
          const submit = async () => {
            const inp = $("xt-reply-inp");
            const text = inp.value.trim();
            if (!text) return;
            $("xt-reply-send").disabled = true;
            const res = await window.api(`/api/field-posts/${post.id}/comments`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ content: text })
            });
            if (res.comment) replies.push(res.comment);
            drawThread();
          };
          $("xt-reply-send").onclick = submit;
          $("xt-reply-inp").onkeydown = e => { if (e.key === "Enter") submit(); };
        }
      }

      drawThread();
    } catch (err) {
      threadModal.innerHTML = `<div style="margin:auto;padding:20px;color:#fca5a5;">${err.message}</div>`;
    }
  }

  window.openXThreadDetail = openXThreadDetail;
  // Tap post text body in feed to open Full Post Detail & Thread View
  document.addEventListener("click", e => {
    if (e.target.closest("button, a, video, img, input, textarea, [data-xui-tag], [data-xui-mention], [data-vote-idx]")) return;
    const postCard = e.target.closest("#tab-panel-status .xf-post");
    if (!postCard) return;
    const postId = postCard.dataset.postId;
    if (postId) openXThreadDetail(postId);
  });

  // Multi-Post Thread & Live Poll Composer Modal
  const threadStudio = document.createElement("div");
  threadStudio.id = "xt-thread-studio";
  threadStudio.style.cssText = "display:none;position:fixed;inset:0;z-index:3910;background:#071219;color:#f1f5f9;flex-direction:column;";
  document.body.appendChild(threadStudio);

  function openMultiThreadComposer() {
    let items = [{ content: "", media_urls: [], media_type: "text" }];
    let pollEnabled = false;
    let pollChoices = ["", ""];
    let replyPolicy = "everyone";

    function drawStudio() {
      const pollEditorHtml = pollEnabled
        ? `<div style="margin:8px 0 4px 48px;padding:12px;border-radius:16px;border:1px solid rgba(56,189,248,0.35);background:rgba(56,189,248,0.06);display:flex;flex-direction:column;gap:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:750;color:#38bdf8;">
              <span>📊 Live Poll Options</span>
              <button type="button" id="xts-remove-poll" style="border:0;background:transparent;color:#fca5a5;cursor:pointer;font-size:12px;">Remove Poll</button>
            </div>
            ${pollChoices.map((c, idx) => `
              <input class="field-input" data-poll-choice="${idx}" value="${c}" placeholder="Choice ${idx + 1}" style="padding:8px 12px;font-size:13px;background:rgba(255,255,255,0.07);color:#fff;">
            `).join("")}
            ${pollChoices.length < 4 ? `<button type="button" id="xts-add-choice" class="xf-glass-btn" style="align-self:flex-start;">+ Add Choice</button>` : ""}
          </div>`
        : "";

      threadStudio.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid rgba(148,163,184,0.14);">
          <button type="button" id="xts-close" style="border:0;background:transparent;color:#fff;font-size:20px;cursor:pointer;">✕</button>
          <strong style="font-size:14.5px;">${items.length > 1 ? `Thread (${items.length} posts)` : "New Post / Poll"}</strong>
          <button type="button" id="xts-publish" class="xf-glass-btn active" style="padding:7px 18px;">${items.length > 1 ? "Post All" : "Post"}</button>
        </div>

        <div style="flex:1;overflow-y:auto;padding:14px 16px;display:flex;flex-direction:column;gap:12px;">
          ${items.map((item, idx) => `
            <div style="display:flex;gap:11px;position:relative;">
              <div style="display:flex;flex-direction:column;align-items:center;width:36px;flex-shrink:0;">
                <img src="${FALLBACK_AV}" style="width:36px;height:36px;border-radius:50%;object-fit:cover;">
                ${idx < items.length - 1 ? `<div style="width:2px;flex:1;background:rgba(56,189,248,0.4);margin-top:4px;"></div>` : ""}
              </div>
              <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:6px;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span style="font-size:11.5px;opacity:0.65;font-weight:700;">Post ${idx + 1} of ${items.length}</span>
                  ${items.length > 1 ? `<button type="button" data-del-item="${idx}" style="border:0;background:transparent;color:#fca5a5;font-size:12px;cursor:pointer;">Remove</button>` : ""}
                </div>
                <textarea data-item-text="${idx}" rows="3" placeholder="${idx === 0 ? "What’s happening? Use #hashtags or @mentions..." : "Add another post to your thread..."}" style="width:100%;background:transparent;border:0;outline:none;color:#fff;font-size:16px;line-height:1.45;resize:none;">${item.content}</textarea>
              </div>
            </div>
          `).join("")}

          ${pollEditorHtml}
        </div>

        <div style="padding:10px 14px calc(14px + env(safe-area-inset-bottom));background:rgba(10,22,30,0.98);border-top:1px solid rgba(148,163,184,0.16);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
          <div style="display:flex;gap:8px;align-items:center;">
            <button type="button" id="xts-toggle-poll" class="xf-glass-btn ${pollEnabled ? "active" : ""}">📊 Poll</button>
            <button type="button" id="xts-add-post" class="xf-glass-btn">➕ Add to Thread</button>
          </div>
          <select id="xts-reply-pol" style="background:rgba(255,255,255,0.08);color:#fff;border:1px solid rgba(255,255,255,0.2);border-radius:999px;padding:5px 10px;font-size:11.5px;outline:none;">
            <option value="everyone" style="background:#0d171f;" ${replyPolicy === "everyone" ? "selected" : ""}>🌐 Everyone can reply</option>
            <option value="following" style="background:#0d171f;" ${replyPolicy === "following" ? "selected" : ""}>👥 People you follow</option>
            <option value="mentioned" style="background:#0d171f;" ${replyPolicy === "mentioned" ? "selected" : ""}>@ Only mentioned</option>
          </select>
        </div>
      `;

      threadStudio.style.display = "flex";
      $("xts-close").onclick = () => { threadStudio.style.display = "none"; };

      threadStudio.querySelectorAll("[data-item-text]").forEach(ta => {
        ta.oninput = () => { items[Number(ta.dataset.itemText)].content = ta.value; };
      });
      threadStudio.querySelectorAll("[data-del-item]").forEach(btn => {
        btn.onclick = () => { items.splice(Number(btn.dataset.delItem), 1); drawStudio(); };
      });
      threadStudio.querySelectorAll("[data-poll-choice]").forEach(inp => {
        inp.oninput = () => { pollChoices[Number(inp.dataset.pollChoice)] = inp.value; };
      });

      $("xts-toggle-poll").onclick = () => { pollEnabled = !pollEnabled; drawStudio(); };
      if ($("xts-remove-poll")) $("xts-remove-poll").onclick = () => { pollEnabled = false; drawStudio(); };
      if ($("xts-add-choice")) $("xts-add-choice").onclick = () => { pollChoices.push(""); drawStudio(); };
      $("xts-add-post").onclick = () => { items.push({ content: "", media_urls: [], media_type: "text" }); drawStudio(); };
      $("xts-reply-pol").onchange = e => { replyPolicy = e.target.value; };

      $("xts-publish").onclick = async () => {
        const validItems = items.filter(it => it.content.trim());
        if (!validItems.length) return alert("Write at least one post before publishing.");
        if (pollEnabled) {
          const cleanChoices = pollChoices.map(c => c.trim()).filter(Boolean);
          if (cleanChoices.length < 2) return alert("Add at least 2 poll options.");
          validItems[0].poll_options = cleanChoices;
        }

        const btn = $("xts-publish");
        btn.disabled = true; btn.textContent = "Posting...";
        try {
          await window.api("/api/x/threads", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items: validItems, reply_policy: replyPolicy })
          });
          threadStudio.style.display = "none";
          document.querySelector('.glass-nav-btn[data-tab="status"]')?.click();
        } catch (err) {
          alert("Error publishing thread: " + err.message);
        } finally {
          btn.disabled = false; btn.textContent = "Post";
        }
      };
    }

    drawStudio();
  }

  window.openMultiThreadComposer = openMultiThreadComposer;

});
