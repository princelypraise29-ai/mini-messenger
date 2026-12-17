(() => {
  const $ = id => document.getElementById(id);

  const roomModal = document.createElement("div");
  roomModal.id = "ur-room-modal";
  roomModal.style.cssText = "display:none;position:fixed;inset:0;z-index:3980;background:#060e14;color:#f1f5f9;flex-direction:column;overflow:hidden;";
  document.body.appendChild(roomModal);

  async function openUniverseRoom(fieldId) {
    if (!fieldId) return;
    roomModal.style.display = "flex";
    roomModal.innerHTML = `<div style="margin:auto;opacity:0.75;font-size:14px;">🪐 Entering Universe...</div>`;

    try {
      const data = await window.api(`/api/fields/${fieldId}/room`);
      const { field, myRole, members } = data;
      let posts = Array.isArray(data.posts) ? data.posts : [];
      let activeZone = "drops"; // 'drops' | 'square' | 'stage' | 'citizens'
      let handRaised = false;
      let stageLive = false;

      const isCreator = myRole === "owner" || myRole === "sub_creator";
      const accent = field?.accent_color || "#38bdf8";

      function drawRoom() {
        const drops = posts.filter(p => p.scope !== "town_square");
        const squareThreads = posts.filter(p => p.scope === "town_square");
        const vaultItems = posts.filter(p => p.media_url || /https?:\/\//.test(p.content || ""));

        let zoneBody = "";

        if (activeZone === "drops") {
          const composeDropHtml = isCreator
            ? `<div style="padding:12px;border-radius:16px;background:rgba(255,255,255,0.04);border:1px solid rgba(148,163,184,0.18);display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
                <textarea id="ur-drop-txt" rows="2" placeholder="Publish an exclusive Creator Drop or VIP announcement..." style="width:100%;background:transparent;border:0;outline:none;color:#fff;font-size:14px;resize:none;"></textarea>
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <label style="font-size:11.5px;display:flex;align-items:center;gap:5px;color:#fbbf24;cursor:pointer;">
                    <input type="checkbox" id="ur-vip-chk"> 🔒 VIP Citizens Only
                  </label>
                  <button type="button" id="ur-drop-post" class="xf-glass-btn active" style="padding:6px 15px;">Publish Drop</button>
                </div>
              </div>`
            : "";

          const listHtml = drops.length
            ? drops.map(p => `
                <div style="padding:14px;border-radius:16px;background:rgba(255,255,255,0.04);border:1px solid rgba(148,163,184,0.15);margin-bottom:10px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                    <strong style="font-size:13.5px;">${p.author_name || "Creator"} <span style="font-size:10.5px;color:${accent};">· ${p.author_role === "owner" ? "👑 Owner" : "⭐ Sub-Creator"}</span></strong>
                    ${p.is_early_access ? `<span style="font-size:10px;padding:2px 8px;border-radius:999px;background:rgba(251,191,36,0.18);color:#fbbf24;font-weight:800;">🔒 VIP DROP</span>` : ""}
                  </div>
                  <div style="font-size:14px;line-height:1.48;white-space:pre-wrap;">${p.content || ""}</div>
                  ${p.media_url ? `<img src="${p.media_url}" style="width:100%;max-height:280px;object-fit:cover;border-radius:12px;margin-top:8px;">` : ""}
                </div>
              `).join("")
            : `<div style="text-align:center;padding:38px 16px;opacity:0.7;font-size:13px;">No creator drops yet. ${isCreator ? "Publish your first exclusive update above!" : "Stay tuned for creator drops."}</div>`;

          zoneBody = composeDropHtml + listHtml;
        } else if (activeZone === "square") {
          const composeSquare = `
            <div style="padding:12px;border-radius:16px;background:rgba(255,255,255,0.04);border:1px solid rgba(148,163,184,0.18);display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
              <textarea id="ur-sq-txt" rows="2" placeholder="Start a discussion in Town Square (#Questions, #Wins, #Ideas)..." style="width:100%;background:transparent;border:0;outline:none;color:#fff;font-size:14px;resize:none;"></textarea>
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <select id="ur-sq-tag" style="background:#0d1c27;color:#38bdf8;border:1px solid rgba(56,189,248,0.3);border-radius:999px;padding:4px 10px;font-size:11.5px;outline:none;">
                  <option value="#General">#General</option>
                  <option value="#Questions">#Questions</option>
                  <option value="#Wins">#Wins</option>
                  <option value="#Ideas">#Ideas</option>
                </select>
                <button type="button" id="ur-sq-post" class="xf-glass-btn active" style="padding:6px 15px;">Post Thread</button>
              </div>
            </div>
          `;

          const sqList = squareThreads.length
            ? squareThreads.map(p => `
                <div style="padding:13px;border-radius:15px;background:rgba(255,255,255,0.035);border:1px solid rgba(148,163,184,0.14);margin-bottom:9px;">
                  <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:5px;">
                    <strong>${p.author_name || "Citizen"}</strong>
                    <span style="color:#38bdf8;font-weight:750;">${p.tag || "#General"}</span>
                  </div>
                  <div style="font-size:14px;line-height:1.45;white-space:pre-wrap;">${p.content || ""}</div>
                </div>
              `).join("")
            : `<div style="text-align:center;padding:36px 16px;opacity:0.7;font-size:13px;">Town Square is quiet. Start the first topic thread above!</div>`;

          zoneBody = composeSquare + sqList;
        } else if (activeZone === "stage") {
          zoneBody = `
            <div style="padding:22px 16px;border-radius:20px;background:radial-gradient(circle at top,rgba(168,85,247,0.2),rgba(14,165,233,0.08));border:1px solid rgba(168,85,247,0.35);text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;">
              <div style="font-size:38px;">🎙️</div>
              <strong style="font-size:17px;">${stageLive ? "🔴 LIVE STAGE IN SESSION" : `${field.name} Live Audio Stage`}</strong>
              <div style="font-size:13px;opacity:0.8;max-width:340px;">
                ${stageLive
                  ? "Creators are speaking live. Raise your hand to request the microphone or listen in."
                  : "Host real-time Q&As, podcast tapings, and town halls directly inside your Universe."}
              </div>
              <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:4px;">
                ${isCreator
                  ? `<button type="button" id="ur-stage-toggle" class="xf-glass-btn active" style="${stageLive ? "background:#ef4444;border-color:#ef4444;" : ""}">${stageLive ? "End Live Stage" : "🚀 Start Live Stage"}</button>`
                  : `<button type="button" id="ur-hand-btn" class="xf-glass-btn ${handRaised ? "active" : ""}">${handRaised ? "✋ Hand Raised (Waiting)" : "✋ Raise Hand to Speak"}</button>`}
              </div>
            </div>
          `;
        } else {
          const vaultHtml = vaultItems.length
            ? `<div style="margin-bottom:16px;">
                <div style="font-size:11.5px;font-weight:800;opacity:0.75;margin-bottom:8px;">📁 RESOURCE VAULT (${vaultItems.length})</div>
                ${vaultItems.slice(0, 6).map(v => `
                  <div style="padding:10px 12px;border-radius:12px;background:rgba(255,255,255,0.04);border:1px solid rgba(148,163,184,0.14);margin-bottom:6px;font-size:12.5px;">
                    <strong>${v.author_name}:</strong> ${(v.content || "Media Asset").slice(0, 80)}
                  </div>
                `).join("")}
              </div>`
            : "";

          const memHtml = `
            <div style="font-size:11.5px;font-weight:800;opacity:0.75;margin-bottom:8px;">🏆 CITIZENS DIRECTORY (${members.length})</div>
            ${members.map(m => `
              <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,0.04);margin-bottom:7px;">
                <div style="cursor:pointer;" data-ur-prof="${m.id}">
                  <strong style="font-size:13.5px;">${m.display_name}</strong>
                  <div style="font-size:11px;color:${m.role === "owner" ? "#fbbf24" : "#38bdf8"};font-weight:750;">
                    ${m.role === "owner" ? "👑 Founder / Owner" : m.role === "sub_creator" ? "⭐ Sub-Creator" : "🪐 Citizen"}
                  </div>
                </div>
                <button type="button" class="xf-glass-btn" data-ur-prof="${m.id}" style="padding:5px 11px;font-size:11.5px;">Profile</button>
              </div>
            `).join("")}
          `;
          zoneBody = vaultHtml + memHtml;
        }
        roomModal.innerHTML = `
          <div style="padding:14px 16px;background:linear-gradient(160deg,rgba(10,24,36,0.98),rgba(14,16,32,0.98));border-bottom:1px solid rgba(148,163,184,0.16);">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
              <button type="button" id="ur-back" class="xf-glass-btn" style="padding:5px 11px;">‹ Universes</button>
              <span style="font-size:11.5px;font-weight:800;color:${accent};">🟢 ${members.length} Citizens</span>
            </div>
            <h2 style="margin:0;font-size:19px;font-weight:900;">🪐 ${field.name}</h2>
            ${field.tagline ? `<div style="font-size:12px;opacity:0.75;margin-top:3px;">${field.tagline}</div>` : ""}

            <div style="display:flex;gap:6px;margin-top:12px;overflow-x:auto;">
              <button type="button" class="uh-chip ${activeZone === "drops" ? "active" : ""}" data-ur-zone="drops">📢 Drops (${drops.length})</button>
              <button type="button" class="uh-chip ${activeZone === "square" ? "active" : ""}" data-ur-zone="square">💬 Town Square (${squareThreads.length})</button>
              <button type="button" class="uh-chip ${activeZone === "stage" ? "active" : ""}" data-ur-zone="stage">🎙️ Live Stage</button>
              <button type="button" class="uh-chip ${activeZone === "citizens" ? "active" : ""}" data-ur-zone="citizens">🏆 Citizens & Vault</button>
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

        roomModal.querySelectorAll("[data-ur-prof]").forEach(el => {
          el.onclick = () => {
            roomModal.style.display = "none";
            if (typeof window.openUserWallProfile === "function") window.openUserWallProfile(el.dataset.urProf);
          };
        });

        if ($("ur-drop-post")) {
          $("ur-drop-post").onclick = async () => {
            const txt = $("ur-drop-txt").value.trim();
            if (!txt) return;
            $("ur-drop-post").disabled = true;
            const created = await window.api(`/api/fields/${fieldId}/posts`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                field_id: fieldId,
                scope: "universe_drop",
                content: txt,
                is_early_access: Boolean($("ur-vip-chk")?.checked)
              })
            });
            posts.unshift(created);
            drawRoom();
          };
        }

        if ($("ur-sq-post")) {
          $("ur-sq-post").onclick = async () => {
            const txt = $("ur-sq-txt").value.trim();
            if (!txt) return;
            $("ur-sq-post").disabled = true;
            const created = await window.api(`/api/fields/${fieldId}/posts`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                field_id: fieldId,
                scope: "town_square",
                tag: $("ur-sq-tag")?.value || "#General",
                content: txt
              })
            });
            posts.unshift(created);
            drawRoom();
          };
        }

        if ($("ur-stage-toggle")) {
          $("ur-stage-toggle").onclick = () => { stageLive = !stageLive; drawRoom(); };
        }
        if ($("ur-hand-btn")) {
          $("ur-hand-btn").onclick = () => { handRaised = !handRaised; drawRoom(); };
        }
      }

      drawRoom();
    } catch (err) {
      roomModal.innerHTML = `<div style="margin:auto;padding:20px;color:#fca5a5;">${err.message}</div>`;
    }
  }

  window.openUniverseRoom = openUniverseRoom;

  // Hook "Visit Universe" portal buttons on feed posts so they open this 4-Zone Room directly
  document.addEventListener("click", e => {
    const portalBtn = e.target.closest("[data-open-univ]");
    if (portalBtn) {
      e.stopImmediatePropagation();
      openUniverseRoom(portalBtn.dataset.openUniv);
    }
  }, true);
})();
