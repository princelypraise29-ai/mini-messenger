window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const st = document.createElement("style");
  st.textContent = `
    .xlp-card {
      margin-top: 6px; padding: 12px 14px; border-radius: 16px;
      border: 1px solid rgba(56, 189, 248, 0.32);
      background: linear-gradient(145deg, rgba(14, 165, 233, 0.12), rgba(16, 185, 129, 0.08));
      display: flex; flex-direction: column; gap: 8px;
    }
    .xlp-badge {
      display: inline-flex; align-items: center; gap: 5px; font-size: 10.5px;
      font-weight: 800; letter-spacing: 0.4px; text-transform: uppercase;
      color: #38bdf8;
    }
    .xlp-ctx-box {
      margin-top: 6px; padding: 10px 12px; border-radius: 13px;
      border: 1px solid rgba(251, 191, 36, 0.32);
      background: rgba(251, 191, 36, 0.07); font-size: 12.5px; line-height: 1.45;
    }
  `;
  document.head.appendChild(st);

  async function hydrateLivingCard(card, postId) {
    try {
      const info = await window.api(`/api/x/posts/${postId}/living`);
      const mainCol = card.querySelector(".xf-post-main");
      const actBar = card.querySelector(".xf-x-actions");
      if (!mainCol || !actBar) return;

      // 1. Render Verified Community Context Notes if any exist
      const existingCtx = card.querySelector(".xlp-ctx-box");
      if (existingCtx) existingCtx.remove();
      if (Array.isArray(info.contextNotes) && info.contextNotes.length > 0) {
        const topNote = info.contextNotes[0];
        const ctxEl = document.createElement("div");
        ctxEl.className = "xlp-ctx-box";
        ctxEl.innerHTML = `
          <div style="font-weight:800;color:#fbbf24;font-size:11px;margin-bottom:3px;">🛡️ READERS ADDED SOURCE CONTEXT</div>
          <div>${topNote.note_text}</div>
          ${topNote.source_url ? `<a href="${topNote.source_url}" target="_blank" rel="noopener" style="color:#38bdf8;font-size:11.5px;display:inline-block;margin-top:4px;">View Source ↗</a>` : ""}
        `;
        mainCol.insertBefore(ctxEl, actBar);
      }

      // 2. Render Living Action Card (RSVP Event / Community Challenge / Creator Support)
      const existingCard = card.querySelector(".xlp-card");
      if (existingCard) existingCard.remove();

      const la = info.living_action;
      if (!la) return;

      const icons = { rsvp: "🎟️ LIVE EVENT PASS", challenge: "🏆 COMMUNITY CHALLENGE", support: "⚡ CREATOR SUPPORT" };
      const btnLabels = {
        rsvp: info.myParticipation ? "✅ Spot Reserved (Going)" : "🎟️ RSVP & Reserve Spot",
        challenge: info.myParticipation ? `🔥 Check In (Day ${(info.myParticipation.progress_count || 1) + 1})` : "🏆 Join Challenge",
        support: info.myParticipation ? "💛 Supported Creator" : `⚡ Support (${la.currency_label || "₦1,000 / $2"})`
      };

      const whoTxt = info.recentNames?.length
        ? `${info.recentNames.join(", ")} ${info.totalParticipants > info.recentNames.length ? `+${info.totalParticipants - info.recentNames.length} others` : ""}`
        : "Be the first to join!";

      const box = document.createElement("div");
      box.className = "xlp-card";
      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="xlp-badge">${icons[la.type] || "⚡ INTERACTIVE ACTION"}</span>
          <span style="font-size:11.5px;font-weight:750;opacity:0.85;">${info.totalParticipants} joined</span>
        </div>
        <div style="font-size:15px;font-weight:850;">${la.title}</div>
        ${la.subtitle ? `<div style="font-size:12.5px;opacity:0.8;">${la.subtitle}</div>` : ""}
        <div style="font-size:11.5px;opacity:0.7;">${whoTxt}</div>
        <button type="button" class="xf-glass-btn active" style="justify-content:center;padding:9px 14px;font-size:13px;margin-top:2px;">
          ${btnLabels[la.type] || "Join Action"}
        </button>
      `;

      box.querySelector("button").onclick = async e => {
        e.stopPropagation();
        await window.api(`/api/x/posts/${postId}/living/act`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action_type: la.type, amount_label: la.currency_label })
        });
        hydrateLivingCard(card, postId);
      };

      mainCol.insertBefore(box, actBar);
    } catch (_) {}
  }

  function scanLivingCards() {
    const feedList = $("xf-feed-list");
    if (!feedList) return;
    feedList.querySelectorAll(".xf-post").forEach(card => {
      if (card.dataset.xlpHydrated === "1") return;
      card.dataset.xlpHydrated = "1";
      const postId = card.dataset.postId;
      if (!postId) return;

      hydrateLivingCard(card, postId);

      // Add subtle "🛡️ Context" trigger on action bar so readers can attach verified source notes
      const actBar = card.querySelector(".xf-x-actions");
      if (actBar) {
        const ctxBtn = document.createElement("button");
        ctxBtn.type = "button";
        ctxBtn.className = "xf-x-act";
        ctxBtn.title = "Add Source Context Note";
        ctxBtn.textContent = "🛡️";
        ctxBtn.onclick = async e => {
          e.stopPropagation();
          const note = prompt("Add helpful source context to this post:");
          if (!note?.trim()) return;
          const src = prompt("Optional source link (https://...):") || "";
          await window.api(`/api/x/posts/${postId}/context`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ note_text: note.trim(), source_url: src.trim() })
          });
          hydrateLivingCard(card, postId);
        };
        actBar.appendChild(ctxBtn);
      }
    });
  }

  setInterval(scanLivingCards, 650);
  // Living Post Studio Modal (Create Event RSVP, Community Challenge, or Creator Support Post)
  const lpModal = document.createElement("div");
  lpModal.id = "xlp-studio-modal";
  lpModal.style.cssText = "display:none;position:fixed;inset:0;z-index:3930;background:#071219;color:#f1f5f9;flex-direction:column;";
  document.body.appendChild(lpModal);

  function openLivingPostStudio() {
    let actionType = "rsvp";
    let content = "";
    let title = "";
    let subtitle = "";
    let currencyLabel = "₦1,000 / $2";

    function drawStudio() {
      const placeholders = {
        rsvp: { t: "Event Name (e.g., Live Abuja Creators Meetup)", s: "Date, Time or VIP Room Info" },
        challenge: { t: "Challenge Name (e.g., 30-Day Build in Public Sprint)", s: "Daily goal description" },
        support: { t: "Support Goal (e.g., Fund Next Documentary Episode)", s: "Thank-you perk for supporters" }
      };
      const ph = placeholders[actionType];

      lpModal.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:13px 16px;border-bottom:1px solid rgba(148,163,184,0.15);">
          <button type="button" id="xlp-close" style="border:0;background:transparent;color:#fff;font-size:20px;cursor:pointer;">✕</button>
          <strong style="font-size:15px;">⚡ Create Living Post</strong>
          <button type="button" id="xlp-publish" class="xf-glass-btn active" style="padding:7px 18px;">Publish</button>
        </div>

        <div style="flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:14px;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="xf-glass-btn ${actionType === "rsvp" ? "active" : ""}" data-lpt="rsvp">🎟️ Live Event RSVP</button>
            <button type="button" class="xf-glass-btn ${actionType === "challenge" ? "active" : ""}" data-lpt="challenge">🏆 Community Challenge</button>
            <button type="button" class="xf-glass-btn ${actionType === "support" ? "active" : ""}" data-lpt="support">⚡ Creator Support</button>
          </div>

          <textarea id="xlp-content" rows="3" placeholder="Write your post caption (#hashtags supported)..." style="width:100%;background:rgba(255,255,255,0.05);border:1px solid rgba(148,163,184,0.2);border-radius:14px;padding:12px;color:#fff;font-size:15.5px;outline:none;resize:none;">${content}</textarea>

          <div style="padding:14px;border-radius:16px;border:1px solid rgba(56,189,248,0.35);background:rgba(56,189,248,0.06);display:flex;flex-direction:column;gap:10px;">
            <div style="font-size:12px;font-weight:800;color:#38bdf8;">INTERACTIVE ACTION CARD</div>
            <input id="xlp-title" class="field-input" value="${title}" placeholder="${ph.t}" style="background:rgba(255,255,255,0.08);color:#fff;">
            <input id="xlp-sub" class="field-input" value="${subtitle}" placeholder="${ph.s}" style="background:rgba(255,255,255,0.08);color:#fff;">
            ${actionType === "support" ? `<input id="xlp-curr" class="field-input" value="${currencyLabel}" placeholder="Suggested tip (e.g., ₦1,000 / $2)" style="background:rgba(255,255,255,0.08);color:#fff;">` : ""}
          </div>
        </div>
      `;

      lpModal.style.display = "flex";
      $("xlp-close").onclick = () => { lpModal.style.display = "none"; };
      $("xlp-content").oninput = e => { content = e.target.value; };
      $("xlp-title").oninput = e => { title = e.target.value; };
      $("xlp-sub").oninput = e => { subtitle = e.target.value; };
      if ($("xlp-curr")) $("xlp-curr").oninput = e => { currencyLabel = e.target.value; };

      lpModal.querySelectorAll("[data-lpt]").forEach(btn => {
        btn.onclick = () => { actionType = btn.dataset.lpt; drawStudio(); };
      });

      $("xlp-publish").onclick = async () => {
        if (!content.trim() || !title.trim()) return alert("Enter both your post caption and the interactive card title.");
        const btn = $("xlp-publish");
        btn.disabled = true; btn.textContent = "Publishing...";
        try {
          await window.api("/api/x/living-post", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action_type: actionType,
              content: content.trim(),
              title: title.trim(),
              subtitle: subtitle.trim(),
              currency_label: currencyLabel
            })
          });
          lpModal.style.display = "none";
          document.querySelector('.glass-nav-btn[data-tab="status"]')?.click();
        } catch (err) {
          alert(err.message);
        } finally {
          btn.disabled = false; btn.textContent = "Publish";
        }
      };
    }

    drawStudio();
  }

  // Floating "⚡ Living Post" Pill beside Poll / Thread when Updates is active
  const livingPill = document.createElement("button");
  livingPill.type = "button";
  livingPill.className = "xf-glass-btn active";
  livingPill.style.cssText = "position:fixed;right:192px;bottom:96px;z-index:45;padding:9px 13px;font-size:12px;display:none;box-shadow:0 8px 22px rgba(0,0,0,0.35);border-color:rgba(56,189,248,0.5);";
  livingPill.textContent = "⚡ Living Post";
  livingPill.onclick = () => openLivingPostStudio();
  document.body.appendChild(livingPill);

  setInterval(() => {
    const isStatus = document.body.classList.contains("xf-status-active");
    livingPill.style.display = isStatus ? "inline-flex" : "none";
  }, 350);
});
