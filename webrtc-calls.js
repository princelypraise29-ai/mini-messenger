(() => {
  const $ = id => document.getElementById(id);

  const FALLBACK_AV = "data:image/svg+xml;utf8," + encodeURIComponent(
    '<svg xmlns="http://w3.org" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="#1e293b"/><circle cx="40" cy="31" r="14" fill="#cbd5e1"/><path d="M16 70c4-14 44-14 48 0" fill="#cbd5e1"/></svg>'
  );

    const ICE_SERVERS = {
    iceServers: [
      { urls: ["stun", "https://google.com", "19302"].join(":") },
      { urls: ["stun", "https://google.com", "19302"].join(":") }
    ]
  };


  let meProfile = { id: "", name: "Me", avatar: "" };
  let pc = null;
  let localStream = null;
  let remoteStream = null;
  let activeCall = null;
  let callTimer = null;
  let ringInterval = null;
  let isMuted = false;
  let isCamOff = false;
  let facingMode = "user";
  let isMinimized = false;

  function startRingTone(isIncoming) {
    stopRingTone();
    ringInterval = setInterval(() => {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = isIncoming ? 520 : 440;
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.56);
      } catch (_) {}
    }, isIncoming ? 1600 : 2400);
  }

  function stopRingTone() {
    if (ringInterval) {
      clearInterval(ringInterval);
      ringInterval = null;
    }
  }

  const callOverlay = document.createElement("div");
  callOverlay.id = "wc-call-overlay";
  callOverlay.style.cssText = "display:none;position:fixed;inset:0;z-index:4600;background:radial-gradient(circle at 50% 18%,#0f293d,#050b12 75%);color:#f8fafc;flex-direction:column;justify-content:space-between;overflow:hidden;";
  document.body.appendChild(callOverlay);

  const miniPill = document.createElement("div");
  miniPill.id = "wc-mini-pill";
  miniPill.style.cssText = "display:none;position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:4610;padding:8px 16px;border-radius:999px;background:linear-gradient(135deg,#10b981,#0ea5e9);color:#040b12;font-size:12.5px;font-weight:900;align-items:center;gap:10px;box-shadow:0 10px 30px rgba(0,0,0,0.5);cursor:pointer;";
  document.body.appendChild(miniPill);

  miniPill.onclick = () => {
    isMinimized = false;
    miniPill.style.display = "none";
    callOverlay.style.display = "flex";
  };

  function fmtDur(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  function renderCallUI() {
    if (!activeCall) {
      callOverlay.style.display = "none";
      miniPill.style.display = "none";
      return;
    }

    const elapsed = activeCall.startTime ? Math.floor((Date.now() - activeCall.startTime) / 1000) : 0;
    const statusLabel = activeCall.status === "connected"
      ? fmtDur(elapsed)
      : activeCall.status === "ringing_in"
        ? `Incoming ${activeCall.callType === "video" ? "Video" : "Voice"} Call...`
        : "Ringing...";

    if (isMinimized) {
      callOverlay.style.display = "none";
      miniPill.style.display = "flex";
      miniPill.innerHTML = `<span>${activeCall.callType === "video" ? "🎥" : "📞"} ${activeCall.peerName}</span><span>· ${statusLabel}</span><span>⤢</span>`;
      return;
    }

    miniPill.style.display = "none";
    callOverlay.style.display = "flex";

    const isIncoming = activeCall.status === "ringing_in";
    const isVideo = activeCall.callType === "video";

    callOverlay.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 18px;z-index:5;">
        <button type="button" id="wc-min-btn" class="xf-glass-btn" style="padding:6px 12px;">⤡ Minimize</button>
        <span style="font-size:12px;font-weight:800;color:#38bdf8;">🔒 End-to-End WebRTC</span>
      </div>

      ${isVideo ? `
        <video id="wc-remote-vid" autoplay playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#050b12;"></video>
        <video id="wc-local-vid" autoplay playsinline muted style="position:absolute;right:16px;top:70px;width:108px;height:152px;border-radius:16px;object-fit:cover;border:2px solid rgba(56,189,248,0.65);background:#0b1620;z-index:6;transform:${facingMode === "user" ? "scaleX(-1)" : "none"};"></video>
      ` : ""}

      <div style="position:relative;z-index:4;text-align:center;margin:auto;padding:20px;${isVideo && activeCall.status === "connected" ? "opacity:0.05;pointer-events:none;" : ""}">
        <img src="${activeCall.peerAvatar || FALLBACK_AV}" style="width:96px;height:96px;border-radius:50%;object-fit:cover;border:3px solid #38bdf8;box-shadow:0 0 30px rgba(56,189,248,0.4);">
        <h2 style="margin:14px 0 4px;font-size:24px;font-weight:900;">${activeCall.peerName}</h2>
        <div id="wc-status-txt" style="font-size:14px;color:#38bdf8;font-weight:750;">${statusLabel}</div>
      </div>

      <div style="position:relative;z-index:6;padding:22px 20px calc(30px + env(safe-area-inset-bottom));background:linear-gradient(to top,rgba(4,9,17,0.92),transparent);display:flex;align-items:center;justify-content:center;gap:18px;">
        ${isIncoming ? `
          <button type="button" id="wc-decline-btn" style="width:64px;height:64px;border-radius:50%;border:0;background:#ef4444;color:#fff;font-size:24px;cursor:pointer;box-shadow:0 8px 24px rgba(239,68,68,0.45);">✕</button>
          <button type="button" id="wc-accept-btn" style="width:64px;height:64px;border-radius:50%;border:0;background:#10b981;color:#fff;font-size:24px;cursor:pointer;box-shadow:0 8px 24px rgba(16,185,129,0.45);">📞</button>
        ` : `
          <button type="button" id="wc-mute-btn" class="xf-glass-btn ${isMuted ? "active" : ""}" style="width:52px;height:52px;border-radius:50%;justify-content:center;font-size:18px;">${isMuted ? "🔇" : "🎙️"}</button>
          ${isVideo ? `<button type="button" id="wc-cam-btn" class="xf-glass-btn ${isCamOff ? "active" : ""}" style="width:52px;height:52px;border-radius:50%;justify-content:center;font-size:18px;">${isCamOff ? "🚫" : "🎥"}</button>` : ""}
          ${isVideo ? `<button type="button" id="wc-flip-btn" class="xf-glass-btn" style="width:52px;height:52px;border-radius:50%;justify-content:center;font-size:18px;">🔄</button>` : ""}
          <button type="button" id="wc-end-btn" style="width:62px;height:62px;border-radius:50%;border:0;background:#ef4444;color:#fff;font-size:22px;cursor:pointer;box-shadow:0 8px 24px rgba(239,68,68,0.45);">📵</button>
        `}
      </div>
    `;

    const lv = $("wc-local-vid");
    const rv = $("wc-remote-vid");
    if (lv && localStream) lv.srcObject = localStream;
    if (rv && remoteStream) rv.srcObject = remoteStream;

    $("wc-min-btn").onclick = () => { isMinimized = true; renderCallUI(); };
    if ($("wc-accept-btn")) $("wc-accept-btn").onclick = acceptIncomingCall;
    if ($("wc-decline-btn")) $("wc-decline-btn").onclick = () => finishCall("declined", true);
    if ($("wc-end-btn")) $("wc-end-btn").onclick = () => finishCall(activeCall.status === "connected" ? "completed" : "missed", true);

    if ($("wc-mute-btn")) {
      $("wc-mute-btn").onclick = () => {
        isMuted = !isMuted;
        localStream?.getAudioTracks().forEach(t => { t.enabled = !isMuted; });
        renderCallUI();
      };
    }
    if ($("wc-cam-btn")) {
      $("wc-cam-btn").onclick = () => {
        isCamOff = !isCamOff;
        localStream?.getVideoTracks().forEach(t => { t.enabled = !isCamOff; });
        renderCallUI();
      };
    }
    if ($("wc-flip-btn")) {
      $("wc-flip-btn").onclick = async () => {
        facingMode = facingMode === "user" ? "environment" : "user";
        try {
          const newStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode }, audio: true });
          const newTrack = newStream.getVideoTracks()[0];
          const sender = pc?.getSenders().find(s => s.track?.kind === "video");
          if (sender && newTrack) await sender.replaceTrack(newTrack);
          localStream?.getVideoTracks().forEach(t => t.stop());
          localStream = newStream;
          renderCallUI();
        } catch (_) {}
      };
    }
  }
    function getCallSocket() {
    if (typeof socket !== "undefined" && socket) return socket;
    if (window.socket) return window.socket;
    if (typeof io === "function") {
      window.socket = io();
      return window.socket;
    }
    return null;
  }

  async function createPeerConnection(peerId) {
    pc = new RTCPeerConnection(ICE_SERVERS);
    remoteStream = new MediaStream();

    if (localStream) {
      localStream.getTracks().forEach(track => pc.addTrack(track, localStream));
    }

    pc.ontrack = ev => {
      ev.streams[0]?.getTracks().forEach(t => remoteStream.addTrack(t));
      const rv = $("wc-remote-vid");
      if (rv) rv.srcObject = remoteStream;
    };

    pc.onicecandidate = ev => {
      if (ev.candidate && typeof socket !== "undefined" && socket) {
        socket.emit("call:signal", { toUserId: peerId, fromUserId: meProfile.id, candidate: ev.candidate });
      }
    };
  }

  async function startOutgoingCall({ peerId, peerName, peerAvatar = "", callType = "video" }) {
    if (!peerId) return alert("Select a contact to call.");
    try {
      localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: callType === "video" });
    } catch (err) {
      return alert("Camera/Mic permission required: " + err.message);
    }

    activeCall = {
      callId: `${Date.now()}`,
      peerId,
      peerName: peerName || "Member",
      peerAvatar,
      callType,
      direction: "outgoing",
      status: "ringing_out",
      startTime: null
    };
    isMuted = false;
    isCamOff = false;
    isMinimized = false;
    renderCallUI();
    startRingTone(false);

    await createPeerConnection(peerId);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    if (typeof socket !== "undefined" && socket) {
      socket.emit("call:invite", {
        callId: activeCall.callId,
        fromUserId: meProfile.id,
        fromName: meProfile.name,
        fromAvatar: meProfile.avatar,
        toUserId: peerId,
        callType,
        sdp: offer
      });
    }
  }

  async function acceptIncomingCall() {
    if (!activeCall || !activeCall.pendingOffer) return;
    stopRingTone();
    try {
      localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: activeCall.callType === "video" });
    } catch (err) {
      alert("Microphone/Camera access needed: " + err.message);
      return finishCall("declined", true);
    }

    await createPeerConnection(activeCall.peerId);
    await pc.setRemoteDescription(new RTCSessionDescription(activeCall.pendingOffer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    activeCall.status = "connected";
    activeCall.startTime = Date.now();
    startCallClock();
    renderCallUI();

    if (typeof socket !== "undefined" && socket) {
      socket.emit("call:signal", { toUserId: activeCall.peerId, fromUserId: meProfile.id, sdp: answer });
    }
  }

  function startCallClock() {
    clearInterval(callTimer);
    callTimer = setInterval(() => {
      if (!activeCall || activeCall.status !== "connected") return;
      const elapsed = Math.floor((Date.now() - activeCall.startTime) / 1000);
      const stTxt = $("wc-status-txt");
      if (stTxt) stTxt.textContent = fmtDur(elapsed);
      if (isMinimized) renderCallUI();
    }, 1000);
  }

  async function finishCall(finalStatus = "completed", notifyPeer = true) {
    stopRingTone();
    clearInterval(callTimer);

    const snapshot = activeCall;
    if (notifyPeer && snapshot?.peerId && typeof socket !== "undefined" && socket) {
      socket.emit("call:end", { toUserId: snapshot.peerId, fromUserId: meProfile.id });
    }

    if (snapshot && snapshot.direction === "outgoing" && meProfile.id) {
      const dur = snapshot.startTime ? Math.floor((Date.now() - snapshot.startTime) / 1000) : 0;
      window.api("/api/calls/log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caller_id: meProfile.id,
          caller_name: meProfile.name,
          caller_avatar: meProfile.avatar,
          callee_id: snapshot.peerId,
          callee_name: snapshot.peerName,
          callee_avatar: snapshot.peerAvatar,
          call_type: snapshot.callType,
          status: finalStatus,
          duration_sec: dur
        })
      }).catch(() => {});
    }

    if (pc) { pc.close(); pc = null; }
    if (localStream) { localStream.getTracks().forEach(t => t.stop()); localStream = null; }
    remoteStream = null;
    activeCall = null;
    renderCallUI();
    if (document.querySelector('.glass-nav-btn[data-tab="calls"]')?.classList.contains("active")) {
      loadCallsTab();
    }
  }

  function bindCallSockets() {
    if (typeof socket === "undefined" || !socket) return;
    if (meProfile.id) socket.emit("call:register", meProfile.id);

    socket.off("call:incoming");
    socket.on("call:incoming", payload => {
      if (activeCall) return;
      activeCall = {
        callId: payload.callId,
        peerId: payload.fromUserId,
        peerName: payload.fromName || "Member",
        peerAvatar: payload.fromAvatar || "",
        callType: payload.callType || "video",
        direction: "incoming",
        status: "ringing_in",
        pendingOffer: payload.sdp,
        startTime: null
      };
      isMinimized = false;
      renderCallUI();
      startRingTone(true);
    });

    socket.off("call:signal");
    socket.on("call:signal", async payload => {
      if (!pc) return;
      if (payload.sdp) {
        await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
        if (payload.sdp.type === "answer" && activeCall) {
          stopRingTone();
          activeCall.status = "connected";
          activeCall.startTime = Date.now();
          startCallClock();
          renderCallUI();
        }
      } else if (payload.candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(payload.candidate)).catch(() => {});
      }
    });

    socket.off("call:ended");
    socket.on("call:ended", () => finishCall("completed", false));
  }

  async function loadCallsTab() {
    const panel = $("tab-panel-calls");
    if (!panel) return;
    panel.style.cssText = "padding:16px 14px 115px;color:#f1f5f9;min-height:100dvh;background:linear-gradient(165deg,#07131c,#0b1c28);";

    try {
      const data = await window.api("/api/calls/history");
      meProfile.id = data.meId || meProfile.id;
      bindCallSockets();

      const contactsHtml = (data.contacts || []).map(c => `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:15px;background:rgba(255,255,255,0.04);margin-bottom:7px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <img src="${c.avatar || FALLBACK_AV}" style="width:38px;height:38px;border-radius:50%;object-fit:cover;">
            <strong style="font-size:13.5px;">${c.name}</strong>
          </div>
          <div style="display:flex;gap:7px;">
            <button type="button" class="xf-glass-btn" data-dial-uid="${c.id}" data-dial-name="${c.name}" data-dial-type="audio" style="padding:6px 11px;">📞</button>
            <button type="button" class="xf-glass-btn active" data-dial-uid="${c.id}" data-dial-name="${c.name}" data-dial-type="video" style="padding:6px 11px;">🎥</button>
          </div>
        </div>
      `).join("");

      const logsHtml = (data.logs || []).length
        ? data.logs.map(l => {
            const isOut = l.caller_id === data.meId;
            const peerName = isOut ? l.callee_name : l.caller_name;
            const peerId = isOut ? l.callee_id : l.caller_id;
            const isMissed = l.status === "missed" || l.status === "declined";
            return `
              <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,0.035);border-left:3px solid ${isMissed ? "#ef4444" : "#10b981"};margin-bottom:7px;">
                <div>
                  <strong style="font-size:13.5px;color:${isMissed ? "#fca5a5" : "#f8fafc"};">${peerName}</strong>
                  <div style="font-size:11px;opacity:0.7;">${isOut ? "↗ Outgoing" : "↙ Incoming"} ${l.call_type} · ${l.status} ${l.duration_sec ? `(${fmtDur(l.duration_sec)})` : ""}</div>
                </div>
                <button type="button" class="xf-glass-btn" data-dial-uid="${peerId}" data-dial-name="${peerName}" data-dial-type="${l.call_type}" style="padding:6px 11px;">${l.call_type === "video" ? "🎥" : "📞"}</button>
              </div>
            `;
          }).join("")
        : `<div style="font-size:12.5px;opacity:0.65;padding:10px 0;">No recent calls yet. Tap 📞 or 🎥 next to any contact below!</div>`;

      panel.innerHTML = `
        <h2 style="margin:0 0 12px;font-size:21px;font-weight:900;">📞 Calls & Video Rooms</h2>
        <div style="font-size:11.5px;font-weight:800;opacity:0.75;margin-bottom:8px;">RECENT CALL HISTORY</div>
        <div style="margin-bottom:18px;">${logsHtml}</div>
        <div style="font-size:11.5px;font-weight:800;opacity:0.75;margin-bottom:8px;">START A VOICE OR VIDEO CALL</div>
        <div>${contactsHtml}</div>
      `;

      panel.querySelectorAll("[data-dial-uid]").forEach(btn => {
        btn.onclick = () => startOutgoingCall({
          peerId: btn.dataset.dialUid,
          peerName: btn.dataset.dialName,
          callType: btn.dataset.dialType
        });
      });
    } catch (_) {}
  }

  window.startSuperCall = startOutgoingCall;
  window.loadCallsTab = loadCallsTab;

 

  document.addEventListener("click", e => {
    const btn = e.target.closest(".glass-nav-btn[data-tab]");
    if (btn && btn.dataset.tab === "calls") {
      setTimeout(loadCallsTab, 30);
    }
  });
     // Hook existing DM header call buttons + inject Voice & Video buttons if missing
  let cachedContacts = [];
   setTimeout(() => {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("sb-") && k.endsWith("-auth-token")) {
        try {
          const parsed = JSON.parse(localStorage.getItem(k));
          if (parsed?.user?.id) {
            meProfile.id = parsed.user.id;
            meProfile.name = parsed.user.user_metadata?.full_name || parsed.user.user_metadata?.name || "Me";
            meProfile.avatar = parsed.user.user_metadata?.avatar_url || "";
            bindCallSockets();
          }
        } catch (_) {}
      }
    }
  }, 1500);


  document.addEventListener("click", e => {
    const callTrigger = e.target.closest("#btn-voice-call, #btn-video-call, [data-call-type], .chat-call-btn");
    if (!callTrigger) return;
    e.stopImmediatePropagation();

    const isVideo = callTrigger.id === "btn-video-call" || callTrigger.dataset.callType === "video" || /video|🎥/i.test(callTrigger.textContent || callTrigger.title || "");
    const headerEl = callTrigger.closest("header, .chat-header, #chat-header, div");
    const peerName = (headerEl?.querySelector("strong, h3, .chat-name, .peer-name")?.textContent || "").trim();

    let peerId = window.activeChatUserId || window.currentChatUserId || callTrigger.dataset.peerId || "";
    if (!peerId && peerName) {
      const match = cachedContacts.find(c => c.name.toLowerCase() === peerName.toLowerCase()) ||
                    cachedContacts.find(c => peerName.toLowerCase().includes(c.name.toLowerCase()));
      if (match) peerId = match.id;
    }

    if (!peerId) {
      // Fallback: open Calls quick-dial if peer ID wasn't attached to DOM
      document.querySelector('.glass-nav-btn[data-tab="calls"]')?.click();
      return;
    }

    startOutgoingCall({
      peerId,
      peerName: peerName || "Member",
      callType: isVideo ? "video" : "audio"
    });
  }, true);
})();
