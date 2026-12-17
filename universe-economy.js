(() => {
  const $ = id => document.getElementById(id);

  // 1. Fullscreen Celebratory Gift Animation Overlay (Shows Animal/Icon + Supporter Appreciation)
  const giftStage = document.createElement("div");
  giftStage.style.cssText = "display:none;position:fixed;inset:0;z-index:4500;pointer-events:none;align-items:center;justify-content:center;flex-direction:column;background:radial-gradient(circle,rgba(251,191,36,0.22),transparent 68%);";
  document.body.appendChild(giftStage);

  function triggerGiftCelebration({ senderName, giftIcon, giftName, message }) {
    giftStage.innerHTML = `
      <div style="text-align:center;animation:pulse 0.6s ease infinite alternate;padding:24px;border-radius:28px;background:rgba(8,18,28,0.88);border:1px solid rgba(251,191,36,0.45);box-shadow:0 20px 60px rgba(0,0,0,0.65);">
        <div style="font-size:74px;line-height:1;">${giftIcon}</div>
        <div style="font-size:18px;font-weight:900;color:#fbbf24;margin-top:8px;">${senderName} sent a ${giftName}!</div>
        ${message ? `<div style="font-size:13px;color:#f1f5f9;margin-top:4px;opacity:0.9;">"${message}"</div>` : ""}
      </div>
    `;
    giftStage.style.display = "flex";
    setTimeout(() => { giftStage.style.display = "none"; }, 3200);
  }

  // 2. Public Gifting & Top Supporters Prestige Drawer (Inside Universe)
  const giftModal = document.createElement("div");
  giftModal.id = "ue-gift-modal";
  giftModal.style.cssText = "display:none;position:fixed;inset:0;z-index:4120;background:#060e14;color:#f1f5f9;flex-direction:column;overflow:hidden;";
  document.body.appendChild(giftModal);

  async function openUniverseGiftDrawer(fieldId, fieldName = "Universe") {
    if (!fieldId) return;
    giftModal.style.display = "flex";
    giftModal.innerHTML = `<div style="margin:auto;opacity:0.75;font-size:14px;">🎁 Loading Appreciation & Gifts...</div>`;

    let currency = "NGN";
    let selectedGift = "rose";
    let noteText = "";

    const data = await window.api(`/api/universe-econ/${fieldId}/supporters`).catch(() => ({ supporters: [], catalog: [] }));
    const catalog = data.catalog || [];
    let supporters = data.supporters || [];

    function drawGiftDrawer() {
      const sym = currency === "USD" ? "$" : "₦";
      const supHtml = supporters.length
        ? supporters.map(s => `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,0.04);border-left:3px solid #fbbf24;margin-bottom:7px;">
              <div>
                <div style="font-size:13.5px;font-weight:850;">#${s.rank} ${s.name} <span style="font-size:10.5px;color:#fbbf24;">· ${s.title}</span></div>
                <div style="font-size:11.5px;opacity:0.75;margin-top:2px;">Recent: ${s.lastGift}</div>
              </div>
              <span style="font-size:11.5px;font-weight:800;color:#38bdf8;">✨ ${s.prestige} pts</span>
            </div>
          `).join("")
        : `<div style="font-size:12.5px;opacity:0.65;padding:10px 0;">Be the first supporter to send a gift and claim #1 Patron!</div>`;

      giftModal.innerHTML = `
        <div style="padding:13px 16px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(148,163,184,0.15);background:rgba(10,20,28,0.96);">
          <div style="display:flex;align-items:center;gap:10px;">
            <button type="button" id="ug-close" class="xf-glass-btn" style="padding:5px 11px;">‹ Back</button>
            <strong style="font-size:15.5px;">🎁 Appreciate ${fieldName}</strong>
          </div>
          <div style="display:flex;gap:5px;">
            <button type="button" class="uh-chip ${currency === "NGN" ? "active" : ""}" data-ug-cur="NGN">₦ NGN</button>
            <button type="button" class="uh-chip ${currency === "USD" ? "active" : ""}" data-ug-cur="USD">$ USD</button>
          </div>
        </div>

        <div style="flex:1;overflow-y:auto;padding:15px 16px 90px;display:flex;flex-direction:column;gap:14px;">
          <div>
            <div style="font-size:11.5px;font-weight:800;opacity:0.75;margin-bottom:8px;">CHOOSE AN APPRECIATION GIFT</div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
              ${catalog.map(g => {
                const active = selectedGift === g.id;
                const price = currency === "USD" ? g.usd : g.ngn;
                return `
                  <button type="button" data-pick-gift="${g.id}" style="padding:12px 8px;border-radius:16px;border:1px solid ${active ? "#fbbf24" : "rgba(148,163,184,0.2)"};background:${active ? "rgba(251,191,36,0.16)" : "rgba(255,255,255,0.04)"};color:#fff;cursor:pointer;text-align:center;">
                    <div style="font-size:30px;">${g.icon}</div>
                    <div style="font-size:11.5px;font-weight:800;margin-top:4px;">${g.name}</div>
                    <div style="font-size:11px;color:#fbbf24;font-weight:750;margin-top:2px;">${sym}${Number(price).toLocaleString()}</div>
                  </button>
                `;
              }).join("")}
            </div>
          </div>

          <div style="display:flex;gap:8px;">
            <input id="ug-note" class="field-input" value="${noteText}" placeholder="Add an appreciation shoutout (optional)..." style="flex:1;background:rgba(255,255,255,0.08);color:#fff;">
            <button type="button" id="ug-send" class="xf-glass-btn active" style="padding:10px 18px;background:linear-gradient(135deg,#f59e0b,#ef4444);border:0;">Send Gift 🎁</button>
          </div>

          <div>
            <div style="font-size:11.5px;font-weight:800;color:#fbbf24;margin-bottom:8px;">🏆 TOP SUPPORTERS PRESTIGE BOARD</div>
            ${supHtml}
          </div>
        </div>
      `;

      $("ug-close").onclick = () => { giftModal.style.display = "none"; };
      $("ug-note").oninput = e => { noteText = e.target.value; };
      giftModal.querySelectorAll("[data-ug-cur]").forEach(b => { b.onclick = () => { currency = b.dataset.ugCur; drawGiftDrawer(); }; });
      giftModal.querySelectorAll("[data-pick-gift]").forEach(b => { b.onclick = () => { selectedGift = b.dataset.pickGift; drawGiftDrawer(); }; });

      $("ug-send").onclick = async () => {
        $("ug-send").disabled = true;
        $("ug-send").textContent = "Sending...";
        try {
          const res = await window.api(`/api/universe-econ/${fieldId}/gift`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ giftId: selectedGift, currency, customMessage: noteText })
          });
          giftModal.style.display = "none";
          triggerGiftCelebration({
            senderName: res.tx?.payer_name || "You",
            giftIcon: res.gift?.icon || "🌹",
            giftName: res.gift?.name || "Gift",
            message: noteText
          });
        } catch (err) {
          alert(err.message);
          $("ug-send").disabled = false;
          $("ug-send").textContent = "Send Gift 🎁";
        }
      };
    }

    drawGiftDrawer();
  }
  // 3. Private Creator Studio & Earnings Dashboard (ONLY visible to the logged-in Creator)
  async function openPrivateCreatorStudio() {
    giftModal.style.display = "flex";
    giftModal.innerHTML = `<div style="margin:auto;opacity:0.75;font-size:14px;">📊 Loading Your Private Creator Studio...</div>`;

    let currency = "NGN";
    const data = await window.api("/api/creator-studio/me").catch(() => null);
    if (!data) {
      giftModal.innerHTML = `<div style="margin:auto;color:#fca5a5;">Unable to load Creator Studio.</div>`;
      return;
    }

    function drawStudio() {
      const isUsd = currency === "USD";
      const sym = isUsd ? "$" : "₦";
      const bal = isUsd ? Number(data.wallet.balance_usd || 0) : Number(data.wallet.balance_ngn || 0);
      const giftsEarn = isUsd ? data.breakdown.gifts_usd : data.breakdown.gifts_ngn;
      const vipEarn = isUsd ? data.breakdown.vip_usd : data.breakdown.vip_ngn;
      const adsEarn = isUsd ? data.breakdown.ads_usd : data.breakdown.ads_ngn;
      const prog = data.monetizationProgress;
      const pct = Math.min(100, Math.round(((prog.citizens / prog.citizensTarget) + (prog.views / prog.viewsTarget)) * 50));

      const ledgerHtml = (data.recentEarnings || []).length
        ? data.recentEarnings.map(item => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid rgba(148,163,184,0.12);font-size:12.5px;">
              <div>
                <strong>${item.supporter}</strong> · <span style="opacity:0.75;">${item.source.toUpperCase()}</span>
                ${item.note ? `<div style="font-size:11px;opacity:0.68;">${item.note}</div>` : ""}
              </div>
              <strong style="color:#34d399;">+${item.currency === "USD" ? "$" : "₦"}${Number(item.net_amount).toLocaleString()}</strong>
            </div>
          `).join("")
        : `<div style="font-size:12.5px;opacity:0.65;padding:12px 0;">No creator earnings yet. Launch a Universe or host a Live Arena session to start earning!</div>`;

      giftModal.innerHTML = `
        <div style="padding:13px 16px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(148,163,184,0.15);background:rgba(10,20,28,0.96);">
          <div style="display:flex;align-items:center;gap:10px;">
            <button type="button" id="ug-close" class="xf-glass-btn" style="padding:5px 11px;">‹ Back</button>
            <strong style="font-size:15.5px;">📊 My Creator Studio (Private)</strong>
          </div>
          <div style="display:flex;gap:5px;">
            <button type="button" class="uh-chip ${currency === "NGN" ? "active" : ""}" data-st-cur="NGN">₦ NGN</button>
            <button type="button" class="uh-chip ${currency === "USD" ? "active" : ""}" data-st-cur="USD">$ USD</button>
          </div>
        </div>

        <div style="flex:1;overflow-y:auto;padding:15px 16px 90px;display:flex;flex-direction:column;gap:14px;">
          <div style="padding:18px;border-radius:22px;background:linear-gradient(135deg,rgba(16,185,129,0.18),rgba(56,189,248,0.14));border:1px solid rgba(16,185,129,0.35);">
            <div style="font-size:11px;font-weight:800;color:#34d399;">🔒 PRIVATE AVAILABLE PAYOUT BALANCE</div>
            <div style="font-size:30px;font-weight:900;margin:6px 0;">${sym}${bal.toLocaleString()}</div>
            <div style="font-size:11.5px;opacity:0.8;">You keep <b>85%</b> of every gift & pass · Super Messenger platform share: <b>15%</b></div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center;">
            <div style="padding:10px;border-radius:14px;background:rgba(255,255,255,0.04);">
              <div style="font-size:10.5px;color:#fbbf24;font-weight:800;">🎁 Live Gifts</div>
              <div style="font-size:14px;font-weight:900;margin-top:3px;">${sym}${Number(giftsEarn).toLocaleString()}</div>
            </div>
            <div style="padding:10px;border-radius:14px;background:rgba(255,255,255,0.04);">
              <div style="font-size:10.5px;color:#38bdf8;font-weight:800;">🎟️ VIP Passes</div>
              <div style="font-size:14px;font-weight:900;margin-top:3px;">${sym}${Number(vipEarn).toLocaleString()}</div>
            </div>
            <div style="padding:10px;border-radius:14px;background:rgba(255,255,255,0.04);">
              <div style="font-size:10.5px;color:#c084fc;font-weight:800;">📢 Ad Share</div>
              <div style="font-size:14px;font-weight:900;margin-top:3px;">${sym}${Number(adsEarn).toLocaleString()}</div>
            </div>
          </div>

          <div style="padding:14px;border-radius:18px;background:rgba(255,255,255,0.04);border:1px solid rgba(148,163,184,0.16);">
            <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;margin-bottom:6px;">
              <span>🚀 Creator Ad Monetization Threshold</span>
              <span style="color:#38bdf8;">${pct}%</span>
            </div>
            <div style="height:8px;border-radius:999px;background:rgba(255,255,255,0.1);overflow:hidden;">
              <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#38bdf8,#10b981);"></div>
            </div>
            <div style="font-size:11.5px;opacity:0.75;margin-top:6px;">
              ${prog.citizens}/${prog.citizensTarget} Universe Citizens · ${prog.views}/${prog.viewsTarget} Content Views
            </div>
          </div>

          <div>
            <strong style="font-size:12.5px;opacity:0.85;display:block;margin-bottom:6px;">🧾 PRIVATE EARNINGS HISTORY</strong>
            ${ledgerHtml}
          </div>
        </div>
      `;

      $("ug-close").onclick = () => { giftModal.style.display = "none"; };
      giftModal.querySelectorAll("[data-st-cur]").forEach(b => { b.onclick = () => { currency = b.dataset.stCur; drawStudio(); }; });
    }

    drawStudio();
  }

  window.openUniverseGiftDrawer = openUniverseGiftDrawer;
  window.openPrivateCreatorStudio = openPrivateCreatorStudio;

  // Add "🎁 Gift" button inside every Universe Room + "📊 My Studio" button on Discover Universe
  setInterval(() => {
    const room = $("ur-room-modal");
    if (room && room.style.display === "flex") {
      const topBar = room.firstElementChild?.firstElementChild;
      if (topBar && !$("ur-gift-btn")) {
        const btn = document.createElement("button");
        btn.id = "ur-gift-btn";
        btn.type = "button";
        btn.className = "xf-glass-btn active";
        btn.style.cssText = "padding:5px 11px;font-size:11.5px;background:linear-gradient(135deg,#f59e0b,#ef4444);border:0;";
        btn.textContent = "🎁 Gift";
        btn.onclick = () => {
          const fName = (room.querySelector("h2")?.textContent || "Universe").replace(/^🪐\s*/, "");
          const fid = window.__activeUniverseId || "";
          if (fid) openUniverseGiftDrawer(fid, fName);
        };
        topBar.appendChild(btn);
      }
    }

    const hubLaunch = $("uh-launch-btn");
    if (hubLaunch && !$("uh-my-studio-btn")) {
      const sBtn = document.createElement("button");
      sBtn.id = "uh-my-studio-btn";
      sBtn.type = "button";
      sBtn.className = "xf-glass-btn";
      sBtn.style.cssText = "padding:8px 12px;font-size:12px;margin-right:6px;";
      sBtn.textContent = "📊 My Studio";
      sBtn.onclick = openPrivateCreatorStudio;
      hubLaunch.parentElement.insertBefore(sBtn, hubLaunch);
    }
  }, 300);

  const origOpen = window.openUniverseRoom;
  if (typeof origOpen === "function") {
    window.openUniverseRoom = function (fieldId) {
      window.__activeUniverseId = fieldId;
      if (typeof socket !== "undefined" && socket) {
        socket.off(`universe:gift:${fieldId}`);
        socket.on(`universe:gift:${fieldId}`, payload => triggerGiftCelebration(payload));
      }
      return origOpen.apply(this, arguments);
    };
  }
})();
