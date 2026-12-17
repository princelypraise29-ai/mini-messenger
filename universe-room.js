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
      const { field, myRole } = data;
      let members = Array.isArray(data.members) ? data.members : [];
      let posts = Array.isArray(data.posts) ? data.posts : [];
      let activeZone = "drops";
      let handRaised = false;
      let stageLive = false;
      let raisedHands = new Map(); // userId -> { name, avatar }
      let guestSpeakers = new Map(); // userId -> { name, avatar }
      let pendingMediaUrl = "";
      let pendingMediaType = "image";

      const isOwner = myRole === "owner";
      const isCreator = myRole === "owner" || myRole === "sub_creator";
      const accent = field?.accent_color || "#38bdf8";

      // Real-Time Socket Sync for Live Stage & Role Promotions
      if (typeof socket !== "undefined" && socket) {
        socket.off(`universe:stage:${fieldId}`);
        socket.on(`universe:stage:${fieldId}`, payload => {
          if (payload.event === "start") stageLive = true;
          if (payload.event === "end") {
            stageLive = false;
            raisedHands.clear();
            guestSpeakers.clear();
          }
          if (payload.event === "raise_hand") {
            raisedHands.set(payload.actorId, { name: payload.actorName, avatar: payload.actorAvatar });
          }
          if (payload.event === "lower_hand") {
            raisedHands.delete(payload.actorId);
          }
          if (payload.event === "promote_speaker" && payload.targetId) {
            const info = raisedHands.get(payload.targetId) || { name: "Citizen", avatar: "" };
            raisedHands.delete(payload.targetId);
            guestSpeakers.set(payload.targetId, info);
          }
          if (roomModal.style.display === "flex" && activeZone === "stage") drawRoom();
        });
      }

      function drawRoom() {
        const drops = posts.filter(p => p.scope !== "town_square");
        const squareThreads = posts.filter(p => p.scope === "town_square");
        const vaultItems = posts.filter(p => p.media_url || /https?:\/\//.test(p.content || ""));

        let zoneBody = "";

        if (activeZone === "drops") {
          const composeDropHtml = isCreator
            ? `<div style="padding:12px;border-radius:16px;background:rgba(255,255,255,0.04);border:1px solid rgba(148,163,184,0.18);display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
                <textarea id="ur-drop-txt" rows="2" placeholder="Publish an exclusive Creator Drop, audio note, or resource link..." style="width:100%;background:transparent;border:0;outline:none;color:#fff;font-size:14px;resize:none;"></textarea>
                ${pendingMediaUrl ? `<div style="font-size:11.5px;color:#34d399;display:flex;justify-content:space-between;"><span>📎 Media attached (${pendingMediaType})</span><button type="button" id="ur-clear-att" style="border:0;background:transparent;color:#fca5a5;cursor:pointer;">✕</button></div>` : ""}
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
                  <div style="display:flex;align-items:center;gap:8px;">
                    <button type="button" id="ur-att-btn" class="xf-glass-btn" style="padding:5px 10px;font-size:11.5px;">📎 Attach File</button>
                    <input type="file" id="ur-att-inp" accept="image/*,video/*,audio/*,.pdf" hidden>
                    <label style="font-size:11.5px;display:flex;align-items:center;gap:4px;color:#fbbf24;cursor:pointer;">
                      <input type="checkbox" id="ur-vip-chk"> 🔒 VIP Only
                    </label>
                  </div>
                  <button type="button" id="ur-drop-post" class="xf-glass-btn active" style="padding:6px 15px;">Publish Drop</button>
                </div>
              </div>`
            : "";

          const listHtml = drops.length
            ? drops.map(p => {
                const isAud = p.media_type === "audio" || /\.(mp3|wav|ogg|m4a|webm)(\?|$)/i.test(p.media_url || "");
                const isVid = p.media_type === "video" || /\.(mp4|mov)(\?|$)/i.test(p.media_url || "");
                let mediaBlock = "";
                if (p.media_url) {
                  if (isAud) mediaBlock = `<audio src="${p.media_url}" controls style="width:100%;margin-top:8px;"></audio>`;
                  else if (isVid) mediaBlock = `<video src="${p.media_url}" controls playsinline style="width:100%;max-height:280px;border-radius:12px;margin-top:8px;"></video>`;
                  else mediaBlock = `<img src="${p.media_url}" style="width:100%;max-height:280px;object-fit:cover;border-radius:12px;margin-top:8px;">`;
                }
                return `
                  <div style="padding:14px;border-radius:16px;background:rgba(255,255,255,0.04);border:1px solid rgba(148,163,184,0.15);margin-bottom:10px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                      <strong style="font-size:13.5px;">${p.author_name || "Creator"} <span style="font-size:10.5px;color:${accent};">· ${p.author_role === "owner" ? "👑 Owner" : "⭐ Co-Creator"}</span></strong>
                      ${p.is_early_access ? `<span style="font-size:10px;padding:2px 8px;border-radius:999px;background:rgba(251,191,36,0.18);color:#fbbf24;font-weight:800;">🔒 VIP DROP</span>` : ""}
                    </div>
                    <div style="font-size:14px;line-height:1.48;white-space:pre-wrap;">${p.content || ""}</div>
                    ${mediaBlock}
                  </div>
                `;
              }).join("")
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
          const coreSpeakers = members.filter(m => m.role === "owner" || m.role === "sub_creator");
          const raisedList = Array.from(raisedHands.entries());
          const guestList = Array.from(guestSpeakers.entries());

          zoneBody = `
            <div style="padding:20px 16px;border-radius:20px;background:radial-gradient(circle at top,rgba(168,85,247,0.22),rgba(14,165,233,0.08));border:1px solid rgba(168,85,247,0.38);text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;">
              <div style="font-size:36px;">🎙️</div>
              <strong style="font-size:17px;">${stageLive ? "🔴 LIVE STAGE IN SESSION" : `${field.name} Live Audio Stage`}</strong>
              <div style="font-size:12.5px;opacity:0.82;max-width:340px;">
                ${stageLive
                  ? "Live session active! Citizens can raise hands to join the stage and react in real time."
                  : "Start a live room for Q&As, podcast tapings, and town halls with your Citizens."}
              </div>

              <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;width:100%;margin:4px 0;">
                ${coreSpeakers.map(sp => `
                  <div style="padding:8px 12px;border-radius:14px;background:rgba(255,255,255,0.08);border:1px solid ${accent}66;font-size:12px;">
                    🎙️ <b>${sp.display_name}</b> <span style="opacity:0.7;">(${sp.role})</span>
                  </div>
                `).join("")}
                ${guestList.map(([gid, g]) => `
                  <div style="padding:8px 12px;border-radius:14px;background:rgba(16,185,129,0.16);border:1px solid #10b981;font-size:12px;">
                    🗣️ <b>${g.name}</b> <span style="opacity:0.75;">(Guest Speaker)</span>
                  </div>
                `).join("")}
              </div>

              ${isCreator && raisedList.length ? `
                <div style="width:100%;padding:10px;border-radius:14px;background:rgba(0,0,0,0.35);text-align:left;">
                  <div style="font-size:11px;font-weight:800;color:#fbbf24;margin-bottom:6px;">✋ RAISED HANDS (${raisedList.length})</div>
                  ${raisedList.map(([uid, info]) => `
                    <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;">
                      <span style="font-size:13px;">${info.name}</span>
                      <button type="button" class="xf-glass-btn active" data-invite-spk="${uid}" style="padding:4px 10px;font-size:11px;">🎙️ Invite to Mic</button>
                    </div>
                  `).join("")}
                </div>
              ` : ""}

              <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:4px;">
                ${isCreator
                  ? `<button type="button" id="ur-stage-toggle" class="xf-glass-btn active" style="${stageLive ? "background:#ef4444;border-color:#ef4444;" : ""}">${stageLive ? "End Live Stage" : "🚀 Start Live Stage"}</button>`
                  : `<button type="button" id="ur-hand-btn" class="xf-glass-btn ${handRaised ? "active" : ""}">${handRaised ? "✋ Lower Hand" : "✋ Raise Hand to Speak"}</button>`}
                <button type="button" id="ur-stage-react" class="xf-glass-btn">🔥 Clap / React</button>
              </div>
            </div>
          `;
        } else {
          const vaultHtml = vaultItems.length
            ? `<div style="margin-bottom:16px;">
                <div style="font-size:11.5px;font-weight:800;opacity:0.75;margin-bottom:8px;">📁 RESOURCE VAULT (${vaultItems.length})</div>
                ${vaultItems.map(v => `
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,0.04);border:1px solid rgba(148,163,184,0.14);margin-bottom:6px;font-size:12.5px;">
                    <div style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                      <strong>${v.author_name}:</strong> ${(v.content || "Uploaded Asset").slice(0, 60)}
                    </div>
                    ${v.media_url ? `<a href="${v.media_url}" target="_blank" rel="noopener" class="xf-glass-btn active" style="padding:4px 10px;font-size:11px;text-decoration:none;flex-shrink:0;">Open ↗</a>` : ""}
                  </div>
                `).join("")}
              </div>`
            : "";

          const memHtml = `
            <div style="font-size:11.5px;font-weight:800;opacity:0.75;margin-bottom:8px;">🏆 CITIZENS DIRECTORY (${members.length})</div>
            ${members.map(m => `
              <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,0.04);margin-bottom:7px;gap:8px;">
                <div style="cursor:pointer;flex:1;" data-ur-prof="${m.id}">
                  <strong style="font-size:13.5px;">${m.display_name}</strong>
                  <div style="font-size:11px;color:${m.role === "owner" ? "#fbbf24" : "#38bdf8"};font-weight:750;">
                    ${m.role === "owner" ? "👑 Founder / Owner" : m.role === "sub_creator" ? "⭐ Sub-Creator" : "🪐 Citizen"}
                  </div>
                </div>
                <div style="display:flex;gap:6px;">
                  ${isOwner && m.role !== "owner" ? `
                    <button type="button" class="xf-glass-btn" data-promote-id="${m.id}" data-cur-role="${m.role}" style="padding:5px 10px;font-size:11px;">
                      ${m.role === "sub_creator" ? "Demote" : "⭐ Make Co-Creator"}
                    </button>
                  ` : ""}
                  <button type="button" class="xf-glass-btn" data-ur-prof="${m.id}" style="padding:5px 10px;font-size:11px;">Profile</button>
                </div>
              </div>
            `).join("")}
          `;
          zoneBody = vaultHtml + memHtml;
        }

        roomModal.innerHTML = `
          <div style="padding:14px 16px;background:linear-gradient(160deg,rgba(10,24,36,0.98),rgba(14,16,32,0.98));border-bottom:1px solid rgba(148,163,184,0.16);">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
              <button type="button" id="ur-back" class="xf-glass-btn" style="padding:5px 11px;">‹ Universes</button>
              <span style="font-size:11.5px;font-weight:800;color:${accent};">🟢 ${members.length} Citizens ${stageLive ? "· 🔴 LIVE" : ""}</span>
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

        roomModal.querySelectorAll("[data-promote-id]").forEach(btn => {
          btn.onclick = async () => {
            const targetId = btn.dataset.promoteId;
            const nextRole = btn.dataset.curRole === "sub_creator" ? "citizen" : "sub_creator";
            btn.disabled = true;
            await window.api(`/api/fields/${fieldId}/members/${targetId}/role`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ role: nextRole })
            });
            members = members.map(m => m.id === targetId ? { ...m, role: nextRole } : m);
            drawRoom();
          };
        });

        if ($("ur-att-btn")) {
          $("ur-att-btn").onclick = () => $("ur-att-inp").click();
          $("ur-att-inp").onchange = async e => {
            const f = e.target.files?.[0];
            if (!f) return;
            $("ur-att-btn").textContent = "Uploading...";
            try {
              pendingMediaUrl = await uploadUniverseAsset(f);
              pendingMediaType = f.type.startsWith("audio/") ? "audio" : f.type.startsWith("video/") ? "video" : "image";
              drawRoom();
            } catch (err) {
              alert("Upload failed: " + err.message);
              $("ur-att-btn").textContent = "📎 Attach File";
            }
          };
        }
        if ($("ur-clear-att")) {
          $("ur-clear-att").onclick = () => { pendingMediaUrl = ""; drawRoom(); };
        }

        if ($("ur-drop-post")) {
          $("ur-drop-post").onclick = async () => {
            const txt = $("ur-drop-txt").value.trim();
            if (!txt && !pendingMediaUrl) return;
            $("ur-drop-post").disabled = true;
            const created = await window.api(`/api/fields/${fieldId}/posts`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                field_id: fieldId,
                scope: "universe_drop",
                media_type: pendingMediaUrl ? pendingMediaType : "text",
                media_url: pendingMediaUrl,
                media_urls: pendingMediaUrl ? [pendingMediaUrl] : [],
                content: txt,
                is_early_access: Boolean($("ur-vip-chk")?.checked)
              })
            });
            pendingMediaUrl = "";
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
          $("ur-stage-toggle").onclick = async () => {
            stageLive = !stageLive;
            await window.api(`/api/fields/${fieldId}/stage`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ event: stageLive ? "start" : "end" })
            }).catch(() => {});
            drawRoom();
          };
        }
        if ($("ur-hand-btn")) {
          $("ur-hand-btn").onclick = async () => {
            handRaised = !handRaised;
            await window.api(`/api/fields/${fieldId}/stage`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ event: handRaised ? "raise_hand" : "lower_hand" })
            }).catch(() => {});
            drawRoom();
          };
        }
        roomModal.querySelectorAll("[data-invite-spk]").forEach(btn => {
          btn.onclick = async () => {
            const targetId = btn.dataset.inviteSpk;
            await window.api(`/api/fields/${fieldId}/stage`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ event: "promote_speaker", targetId })
            }).catch(() => {});
            const info = raisedHands.get(targetId) || { name: "Citizen", avatar: "" };
            raisedHands.delete(targetId);
            guestSpeakers.set(targetId, info);
            drawRoom();
          };
        });
        if ($("ur-stage-react")) {
          $("ur-stage-react").onclick = () => {
            $("ur-stage-react").textContent = "🔥 Sent!";
            setTimeout(() => { if ($("ur-stage-react")) $("ur-stage-react").textContent = "🔥 Clap / React"; }, 1200);
          };
        }
      }

      drawRoom();
    } catch (err) {
      roomModal.innerHTML = `<div style="margin:auto;padding:20px;color:#fca5a5;">${err.message}</div>`;
    }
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
