window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const st = document.createElement("style");
  st.textContent = `
    .xui-tag, .xui-mention, .xui-link {
      color: #38bdf8; font-weight: 650; text-decoration: none; cursor: pointer;
    }
    .xui-tag:hover, .xui-mention:hover { text-decoration: underline; }
    @keyframes xuiPop {
      0% { transform: scale(1); }
      45% { transform: scale(1.38); }
      100% { transform: scale(1); }
    }
    .xui-pop { animation: xuiPop 0.28s cubic-bezier(0.22, 1, 0.36, 1); }
    .xui-poll-box {
      display: flex; flex-direction: column; gap: 7px; margin-top: 4px;
    }
    .xui-poll-opt {
      position: relative; overflow: hidden; border-radius: 11px;
      border: 1px solid rgba(148, 163, 184, 0.25);
      background: rgba(255, 255, 255, 0.04); color: inherit;
      padding: 9px 12px; display: flex; justify-content: space-between; align-items: center;
      font-size: 13px; font-weight: 700; cursor: pointer; text-align: left;
    }
    .xui-poll-fill {
      position: absolute; inset: 0 auto 0 0; background: rgba(56, 189, 248, 0.22);
      z-index: 0; transition: width 0.35s ease;
    }
    .xui-poll-opt span { position: relative; z-index: 1; }
    #xui-lightbox {
      display: none; position: fixed; inset: 0; z-index: 4300;
      background: rgba(0, 0, 0, 0.94); align-items: center; justify-content: center;
      flex-direction: column; padding: 16px;
    }
    #xui-lightbox.open { display: flex; }
  `;
  document.head.appendChild(st);

  // Full-Screen Image Lightbox
  const lightbox = document.createElement("div");
  lightbox.id = "xui-lightbox";
  lightbox.innerHTML = `
    <button type="button" id="xui-lb-close" style="position:absolute;top:16px;right:18px;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,0.25);background:rgba(20,25,35,0.8);color:#fff;font-size:18px;cursor:pointer;">✕</button>
    <img id="xui-lb-img" src="" style="max-width:100%;max-height:86dvh;border-radius:14px;object-fit:contain;box-shadow:0 20px 60px rgba(0,0,0,0.7);">
  `;
  document.body.appendChild(lightbox);
  $("xui-lb-close").onclick = () => lightbox.classList.remove("open");
  lightbox.onclick = e => { if (e.target === lightbox) lightbox.classList.remove("open"); };

  // Viewport Auto-Play Observer for Uploaded Videos
  const videoAutoObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const vid = entry.target;
      if (entry.isIntersecting) {
        vid.muted = true;
        vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    });
  }, { threshold: 0.65 });

  let activeHashtagFilter = "";

  function formatRichText(raw) {
    const escaped = String(raw || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    return escaped
      .replace(/(https?:\/\/[^\s<]+)/g, '<a class="xui-link" href="$1" target="_blank" rel="noopener">$1</a>')
      .replace(/(^|\s)(#[a-zA-Z0-9_]{2,30})/g, '$1<span class="xui-tag" data-xui-tag="$2">$2</span>')
      .replace(/(^|\s)(@[a-zA-Z0-9_]{2,20})/g, '$1<span class="xui-mention" data-xui-mention="$2">$2</span>');
  }
  function applyHashtagFilterBanner(feedList) {
    let banner = $("xui-tag-banner");
    if (!activeHashtagFilter) {
      if (banner) banner.remove();
      feedList.querySelectorAll(".xf-post").forEach(el => { el.style.display = "flex"; });
      return;
    }
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "xui-tag-banner";
      banner.style.cssText = "display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:rgba(56,189,248,0.14);border-bottom:1px solid rgba(56,189,248,0.28);font-size:13px;font-weight:750;";
      feedList.prepend(banner);
    }
    banner.innerHTML = `
      <span>Showing posts tagged <span style="color:#38bdf8;">${activeHashtagFilter}</span></span>
      <button type="button" id="xui-clear-tag" class="xf-glass-btn" style="padding:4px 10px;">✕ Clear</button>
    `;
    $("xui-clear-tag").onclick = () => { activeHashtagFilter = ""; applyHashtagFilterBanner(feedList); };

    const needle = activeHashtagFilter.toLowerCase();
    feedList.querySelectorAll(".xf-post").forEach(card => {
      const txt = card.textContent.toLowerCase();
      card.style.display = txt.includes(needle) ? "flex" : "none";
    });
  }

  function enhanceFeedCards() {
    const feedList = $("xf-feed-list");
    if (!feedList) return;

    feedList.querySelectorAll(".xf-post").forEach(card => {
      if (card.dataset.xuiEnhanced === "1") return;
      card.dataset.xuiEnhanced = "1";
      const postId = card.dataset.postId;

      // 1. Parse #hashtags, @mentions & URLs in post body text
      const mainCol = card.querySelector(".xf-post-main");
      if (mainCol) {
        const textBlocks = [...mainCol.children].filter(el => el.style?.whiteSpace === "pre-wrap");
        textBlocks.forEach(tb => {
          tb.innerHTML = formatRichText(tb.textContent);
        });
      }

      // 2. Attach Lightbox to post images & Viewport Autoplay to native <video>
      card.querySelectorAll(".xf-post-main img").forEach(img => {
        if (img.classList.contains("xf-post-av") || img.width <= 24) return;
        img.style.cursor = "zoom-in";
        img.onclick = e => {
          e.stopPropagation();
          $("xui-lb-img").src = img.src;
          lightbox.classList.add("open");
        };
      });

      card.querySelectorAll("video").forEach(vid => {
        videoAutoObserver.observe(vid);
      });

      // 3. Add Bookmark Button & Post Options (•••) to Action Bar
      const actBar = card.querySelector(".xf-x-actions");
      if (actBar && postId) {
        const bmBtn = document.createElement("button");
        bmBtn.type = "button";
        bmBtn.className = "xf-x-act";
        bmBtn.title = "Bookmark";
        bmBtn.innerHTML = `<svg viewBox="0 0 24 24"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`;
        bmBtn.onclick = async e => {
          e.stopPropagation();
          const active = bmBtn.dataset.saved === "1";
          bmBtn.dataset.saved = active ? "0" : "1";
          bmBtn.style.color = active ? "inherit" : "#38bdf8";
          bmBtn.querySelector("svg").style.fill = active ? "none" : "#38bdf8";
          bmBtn.classList.remove("xui-pop");
          void bmBtn.offsetWidth;
          bmBtn.classList.add("xui-pop");
          await window.api(`/api/x/posts/${postId}/bookmark`, { method: "POST" }).catch(() => {});
        };
        actBar.appendChild(bmBtn);

        // Add subtle ••• Post Options button at top-right of post header
        const headerRow = mainCol?.firstElementChild;
        if (headerRow) {
          const isOwnPost = !card.querySelector("[data-x-follow]");
          const moreBtn = document.createElement("button");
          moreBtn.type = "button";
          moreBtn.style.cssText = "border:0;background:transparent;color:var(--xf-muted);font-size:15px;font-weight:800;cursor:pointer;padding:2px 6px;margin-left:" + (isOwnPost ? "auto" : "4px") + ";";
          moreBtn.textContent = "•••";
          moreBtn.onclick = async e => {
            e.stopPropagation();
            const choice = isOwnPost
              ? prompt("Post Options:\n1 = Open Thread Detail\n2 = Pin / Unpin to Profile\n3 = Delete Post\n4 = Copy Link")
              : prompt("Post Options:\n1 = Open Thread Detail\n2 = Copy Post Link");
            if (choice === "1" && typeof window.openXThreadDetail === "function") {
              window.openXThreadDetail(postId);
            } else if (choice === "2" && isOwnPost) {
              const r = await window.api(`/api/x/posts/${postId}/pin`, { method: "POST" });
              alert(r.is_pinned ? "Pinned to your profile!" : "Unpinned from profile.");
            } else if (choice === "3" && isOwnPost) {
              if (confirm("Delete this post permanently?")) {
                await window.api(`/api/x/posts/${postId}`, { method: "DELETE" });
                card.remove();
              }
            } else if ((choice === "4" && isOwnPost) || (choice === "2" && !isOwnPost)) {
              navigator.clipboard?.writeText(`${location.origin}/?post=${postId}`);
              alert("Post link copied!");
            }
          };
          headerRow.appendChild(moreBtn);
        }
      }

      // 4. Optimistic Heart Burst Animation on Like Button
      const likeBtn = card.querySelector("[data-x-spk]");
      if (likeBtn) {
        likeBtn.addEventListener("click", () => {
          likeBtn.classList.remove("xui-pop");
          void likeBtn.offsetWidth;
          likeBtn.classList.add("xui-pop");
        });
      }
    });

    applyHashtagFilterBanner(feedList);
  }

  // Clickable #Hashtag & @Mention Delegation
  document.addEventListener("click", e => {
    const tagEl = e.target.closest("[data-xui-tag]");
    if (tagEl) {
      e.stopPropagation();
      activeHashtagFilter = tagEl.dataset.xuiTag;
      const feedList = $("xf-feed-list");
      if (feedList) applyHashtagFilterBanner(feedList);
      return;
    }

    const menEl = e.target.closest("[data-xui-mention]");
    if (menEl) {
      e.stopPropagation();
      const handle = menEl.dataset.xuiMention.replace(/^@/, "").toLowerCase();
      window.api("/api/dev/accounts").then(list => {
        const match = (list || []).find(a => a.display_name.toLowerCase().replace(/[^a-z0-9_]/g, "").startsWith(handle));
        if (match && typeof window.openUserWallProfile === "function") {
          window.openUserWallProfile(match.id);
        }
      }).catch(() => {});
    }
  });

  // Automatically enhance newly rendered posts whenever feed updates
  setInterval(enhanceFeedCards, 450);
});
