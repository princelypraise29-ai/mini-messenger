module.exports = function registerWebRtcCallRoutes(app, supabaseAdmin, getAuthUser, io) {
  // 1. Register user socket room & relay WebRTC signaling
  io.on('connection', (socket) => {
    socket.on('call:register', (uid) => {
      if (uid) socket.join(`user:${uid}`);
    });

    socket.on('call:invite', (payload) => {
      if (!payload?.toUserId) return;
      io.to(`user:${payload.toUserId}`).emit('call:incoming', payload);
    });

    socket.on('call:signal', (payload) => {
      if (!payload?.toUserId) return;
      io.to(`user:${payload.toUserId}`).emit('call:signal', payload);
    });

    socket.on('call:end', (payload) => {
      if (!payload?.toUserId) return;
      io.to(`user:${payload.toUserId}`).emit('call:ended', payload);
    });
  });

  // 2. Save Call History Record
  app.post('/api/calls/log', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const { caller_id, caller_name, caller_avatar, callee_id, callee_name, callee_avatar, call_type, status, duration_sec } = req.body;
      if (!caller_id || !callee_id) return res.status(400).json({ error: 'Missing participants' });

      const { data, error } = await supabaseAdmin
        .from('call_logs')
        .insert([{
          caller_id,
          caller_name: caller_name || 'Member',
          caller_avatar: caller_avatar || '',
          callee_id,
          callee_name: callee_name || 'Member',
          callee_avatar: callee_avatar || '',
          call_type: call_type === 'audio' ? 'audio' : 'video',
          status: status || 'completed',
          duration_sec: Number(duration_sec || 0)
        }])
        .select()
        .single();

      if (error) return res.status(500).json({ error: error.message });
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 3. Get Current User's Call History + Contacts Quick-Dial List
  app.get('/api/calls/history', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });

      const [logsRes, usersRes] = await Promise.all([
        supabaseAdmin
          .from('call_logs')
          .select('*')
          .or(`caller_id.eq.${user.id},callee_id.eq.${user.id}`)
          .order('created_at', { ascending: false })
          .limit(50),
        supabaseAdmin.auth.admin.listUsers({ perPage: 100 }).catch(() => ({ data: { users: [] } }))
      ]);

      const contacts = (usersRes?.data?.users || [])
        .filter((u) => u.id !== user.id)
        .map((u) => {
          const meta = u.user_metadata || {};
          return {
            id: u.id,
            name: meta.full_name || meta.name || u.email?.split('@')[0] || 'Member',
            avatar: meta.avatar_url || meta.picture || ''
          };
        });

      res.json({ meId: user.id, logs: logsRes.data || [], contacts });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
};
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

  // Socket Signaling Listeners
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

  // Render Call History & Quick-Dial Contacts in the "Calls" Bottom-Dock Tab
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

  // Boot identity + register socket room immediately
  (async () => {
    try {
      const data = await window.api("/api/calls/history");
      if (data?.meId) {
        meProfile.id = data.meId;
        bindCallSockets();
      }
    } catch (_) {}
  })();

  document.addEventListener("click", e => {
    const btn = e.target.closest(".glass-nav-btn[data-tab]");
    if (btn && btn.dataset.tab === "calls") {
      setTimeout(loadCallsTab, 30);
    }
  });
})();
