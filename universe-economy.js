(() => {
  const $ = id => document.getElementById(id);

  const econModal = document.createElement("div");
  econModal.id = "ue-econ-modal";
  econModal.style.cssText = "display:none;position:fixed;inset:0;z-index:4120;background:#060e14;color:#f1f5f9;flex-direction:column;overflow:hidden;";
  document.body.appendChild(econModal);

  async function openUniverseTreasury(fieldId, fieldName = "Universe", isLeader = false, members = []) {
    if (!fieldId) return;
    econModal.style.display = "flex";
    econModal.innerHTML = `<div style="margin:auto;opacity:0.75;font-size:14px;">💰 Loading Cooperative Treasury...</div>`;

    let currency = "NGN";

    async function loadAndDraw() {
      try {
        const data = await window.api(`/api/universe-econ/${fieldId}/treasury`);
        const { summary, transactions, bounties, myWallet, myMembership } = data;
        const isVip = Boolean(myMembership?.is_vip || isLeader);

        function drawTreasury() {
          const isUsd = currency === "USD";
          const sym = isUsd ? "$" : "₦";
          const s = isUsd ? summary.usd : summary.ngn;
          const myBal = isUsd ? Number(myWallet.balance_usd || 0) : Number(myWallet.balance_ngn || 0);

          const bountiesHtml = bounties.length
            ? bounties.map(b => `
                <div style="padding:12px 14px;border-radius:15px;background:rgba(255,255,255,0.04);border:1px solid rgba(251,191,36,0.28);margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:10px;">
                  <div>
                    <div style="font-size:11px;font-weight:800;color:#fbbf24;">🏆 ${b.status === "awarded" ? `AWARDED TO ${b.winner_name}` : "OPEN COMMUNITY BOUNTY"}</div>
                    <div style="font-size:13.5px;font-weight:750;margin-top:2px;">${b.title}</div>
                  </div>
                  <div style="text-align:right;flex-shrink:0;">
                    <div style="font-weight:900;color:#34d399;font-size:14px;">${b.currency === "USD" ? "$" : "₦"}${Number(b.reward_amount).toLocaleString()}</div>
                    ${isLeader && b.status === "open" ? `<button type="button" class="xf-glass-btn active" data-award-bounty="${b.id}" style="padding:4px 9px;font-size:10.5px;margin-top:4px;">Award</button>` : ""}
                  </div>
                </div>
              `).join("")
            : `<div style="font-size:12.5px;opacity:0.65;padding:8px 0;">No active bounties yet.</div>`;

          const txHtml = transactions.length
            ? transactions.slice(0, 12).map(t => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:9px 0;border-bottom:1px solid rgba(148,163,184,0.12);font-size:12.5px;">
                  <div>
                    <strong>${t.payer_name}</strong> · <span style="opacity:0.75;">${t.tx_type.replace("_", " ")}</span>
                    ${t.note ? `<div style="font-size:11px;opacity:0.65;">"${t.note}"</div>` : ""}
                  </div>
                  <strong style="color:#34d399;">+${t.currency === "USD" ? "$" : "₦"}${Number(t.gross_amount).toLocaleString()}</strong>
                </div>
              `).join("")
            : `<div style="font-size:12.5px;opacity:0.65;padding:8px 0;">No transactions recorded yet.</div>`;

          econModal.innerHTML = `
            <div style="padding:13px 16px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(148,163,184,0.15);background:rgba(10,20,28,0.96);">
              <div style="display:flex;align-items:center;gap:10px;">
                <button type="button" id="ue-close" class="xf-glass-btn" style="padding:5px 11px;">‹ Back</button>
                <strong style="font-size:15.5px;">💰 Treasury & Rewards</strong>
              </div>
              <div style="display:flex;gap:5px;">
                <button type="button" class="uh-chip ${currency === "NGN" ? "active" : ""}" data-ue-cur="NGN">₦ NGN</button>
                <button type="button" class="uh-chip ${currency === "USD" ? "active" : ""}" data-ue-cur="USD">$ USD</button>
              </div>
            </div>

            <div style="flex:1;overflow-y:auto;padding:15px 16px 90px;display:flex;flex-direction:column;gap:14px;">
              <div style="padding:16px;border-radius:20px;background:linear-gradient(135deg,rgba(16,185,129,0.16),rgba(56,189,248,0.14));border:1px solid rgba(16,185,129,0.35);">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span style="font-size:11px;font-weight:800;letter-spacing:0.5px;color:#34d399;">YOUR CREATOR & REWARD WALLET</span>
                  <span style="font-size:11px;padding:3px 9px;border-radius:999px;background:rgba(255,255,255,0.1);font-weight:800;">${isVip ? "👑 VIP ACTIVE" : "🪐 STANDARD"}</span>
                </div>
                <div style="font-size:28px;font-weight:900;margin:6px 0;">${sym}${myBal.toLocaleString()}</div>
                <div style="font-size:11.5px;opacity:0.8;">Cooperative Split: <b>75% Founder</b> · <b>10% Governors</b> · <b>5% Top Contributors</b></div>
              </div>

              <div style="display:grid;grid-template-columns:1fr 1fr;gap:9px;">
                <button type="button" id="ue-buy-vip" class="xf-glass-btn active" style="justify-content:center;padding:11px;font-size:12.5px;">
                  ${isVip ? "✅ VIP Pass Active" : `🎟️ Unlock VIP (${isUsd ? "$15" : "₦5,000"})`}
                </button>
                <button type="button" id="ue-send-tip" class="xf-glass-btn" style="justify-content:center;padding:11px;font-size:12.5px;">
                  ⚡ Send Hype Tip
                </button>
              </div>

              <div style="padding:14px;border-radius:18px;background:rgba(255,255,255,0.035);border:1px solid rgba(148,163,184,0.15);">
                <div style="font-size:11.5px;font-weight:800;opacity:0.75;margin-bottom:10px;">📊 ${fieldName.toUpperCase()} TREASURY POOLS (${currency})</div>
                <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center;">
                  <div style="padding:9px;border-radius:12px;background:rgba(251,191,36,0.1);">
                    <div style="font-size:10.5px;color:#fbbf24;font-weight:800;">👑 Founder (75%)</div>
                    <div style="font-size:14px;font-weight:900;margin-top:3px;">${sym}${Number(s.founder || 0).toLocaleString()}</div>
                  </div>
                  <div style="padding:9px;border-radius:12px;background:rgba(56,189,248,0.1);">
                    <div style="font-size:10.5px;color:#38bdf8;font-weight:800;">🛡️ Governors (10%)</div>
                    <div style="font-size:14px;font-weight:900;margin-top:3px;">${sym}${Number(s.governorPool || 0).toLocaleString()}</div>
                  </div>
                  <div style="padding:9px;border-radius:12px;background:rgba(192,132,252,0.12);">
                    <div style="font-size:10.5px;color:#c084fc;font-weight:800;">💎 Luminaries (5%)</div>
                    <div style="font-size:14px;font-weight:900;margin-top:3px;">${sym}${Number(s.contributorPool || 0).toLocaleString()}</div>
                  </div>
                </div>
              </div>

              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                  <strong style="font-size:12.5px;opacity:0.85;">🏆 COMMUNITY BOUNTIES</strong>
                  ${isLeader ? `<button type="button" id="ue-new-bounty" class="xf-glass-btn active" style="padding:4px 11px;font-size:11px;">+ Post Bounty</button>` : ""}
                </div>
                ${bountiesHtml}
              </div>

              <div>
                <strong style="font-size:12.5px;opacity:0.85;display:block;margin-bottom:6px;">🧾 RECENT COOPERATIVE LEDGER</strong>
                ${txHtml}
              </div>
            </div>
          `;
          $("ue-close").onclick = () => { econModal.style.display = "none"; };
          econModal.querySelectorAll("[data-ue-cur]").forEach(btn => {
            btn.onclick = () => { currency = btn.dataset.ueCur; drawTreasury(); };
          });

          $("ue-buy-vip").onclick = async () => {
            const amt = currency === "USD" ? 15 : 5000;
            if (!confirm(`Unlock 30-day VIP Access to ${fieldName} for ${currency === "USD" ? "$15" : "₦5,000"}?\n(75% Founder · 10% Governors · 5% Top Contributors)`)) return;
            $("ue-buy-vip").disabled = true;
            await window.api(`/api/universe-econ/${fieldId}/transact`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ tx_type: "vip_pass", amount: amt, currency, note: "30-Day VIP Universe Pass" })
            });
            loadAndDraw();
          };

          $("ue-send-tip").onclick = async () => {
            const raw = prompt(`Enter tip amount in ${currency} (e.g., ${currency === "USD" ? "5" : "1000"}):`);
            const amt = Number(raw || 0);
            if (!amt || amt <= 0) return;
            const note = prompt("Optional message for the Creator & Community:") || "";
            await window.api(`/api/universe-econ/${fieldId}/transact`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ tx_type: "tip", amount: amt, currency, note })
            });
            loadAndDraw();
          };

          if ($("ue-new-bounty")) {
            $("ue-new-bounty").onclick = async () => {
              const title = prompt("Bounty Challenge Title (e.g., Best Design Mockup or Thread Breakdown):");
              if (!title?.trim()) return;
              const amt = Number(prompt(`Reward amount in ${currency} (e.g., ${currency === "USD" ? "20" : "10000"}):`) || 0);
              if (!amt || amt <= 0) return;
              await window.api(`/api/universe-econ/${fieldId}/bounties`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ title: title.trim(), reward_amount: amt, currency })
              });
              loadAndDraw();
            };
          }

          econModal.querySelectorAll("[data-award-bounty]").forEach(btn => {
            btn.onclick = async () => {
              const bid = btn.dataset.awardBounty;
              if (!members.length) return alert("No members list loaded to select a winner.");
              const listStr = members.map((m, i) => `${i + 1} = ${m.display_name} (${m.rank?.label || "Citizen"})`).join("\n");
              const pick = Number(prompt(`Select winning contributor by number:\n${listStr}`) || 0);
              const winner = members[pick - 1];
              if (!winner) return;
              await window.api(`/api/universe-econ/${fieldId}/bounties/${bid}/award`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ winnerId: winner.id, winnerName: winner.display_name })
              });
              loadAndDraw();
            };
          });
        }

        drawTreasury();
      } catch (err) {
        econModal.innerHTML = `<div style="margin:auto;padding:20px;color:#fca5a5;">${err.message}</div>`;
      }
    }

    loadAndDraw();
  }

  window.openUniverseTreasury = openUniverseTreasury;

  // Automatically add "💰 Treasury" button inside the Universe Room header whenever a Universe is open
  setInterval(() => {
    const room = $("ur-room-modal");
    if (!room || room.style.display !== "flex") return;
    const topBar = room.firstElementChild?.firstElementChild;
    if (!topBar || $("ur-treasury-btn")) return;

    const btn = document.createElement("button");
    btn.id = "ur-treasury-btn";
    btn.type = "button";
    btn.className = "xf-glass-btn active";
    btn.style.cssText = "padding:5px 11px;font-size:11.5px;background:linear-gradient(135deg,#10b981,#059669);border:0;";
    btn.textContent = "💰 Treasury";
    btn.onclick = () => {
      const titleEl = room.querySelector("h2");
      const fName = (titleEl?.textContent || "Universe").replace(/^🪐\s*/, "");
      // Read active fieldId from openUniverseRoom hook
      const fid = window.__activeUniverseId || "";
      if (fid) openUniverseTreasury(fid, fName, true, window.__activeUniverseMembers || []);
    };
    topBar.appendChild(btn);
  }, 300);

  // Wrap openUniverseRoom to capture active fieldId for the Treasury button
  const origOpen = window.openUniverseRoom;
  if (typeof origOpen === "function") {
    window.openUniverseRoom = function (fieldId) {
      window.__activeUniverseId = fieldId;
      return origOpen.apply(this, arguments);
    };
  }
})();
