(() => {
  const $ = id => document.getElementById(id);

  let myAvatarConfig = {
    gender: "female",
    height: "average",
    build: "athletic",
    skin: "#8d5524",
    hairStyle: "afro",
    hairColor: "#111827",
    eyeColor: "#2b1d14",
    faceStyle: "smile",
    outfitType: "jacket",
    outfitColor: "#38bdf8",
    scene: "street"
  };

  let trackedConvoId = "";
  const origFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = typeof input === "string" ? input : (input?.url || "");
    const m = url.match(/\/api\/(?:conversations|chats)\/([a-zA-Z0-9_-]{8,})/);
    if (m && m[1]) trackedConvoId = m[1];
    return origFetch(input, init);
  };

  function getAuthHeaders(extra = {}) {
    const headers = { ...extra };
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("sb-") && k.endsWith("-auth-token")) {
        try {
          const parsed = JSON.parse(localStorage.getItem(k));
          if (parsed?.access_token) headers["Authorization"] = `Bearer ${parsed.access_token}`;
        } catch (_) {}
      }
    }
    return headers;
  }

  async function loadThree() {
    if (window.__a3dThree) return window.__a3dThree;
    window.__a3dThree = await import("three");
    return window.__a3dThree;
  }

  // PES-Style Parametric Everyday Humanoid Builder (Natural Stance, Zero T-Pose)
  function buildParametricHuman(THREE, cfg) {
    const isFem = cfg.gender === "female";
    const hScale = cfg.height === "tall" ? 1.08 : cfg.height === "short" ? 0.92 : 1.0;
    const wScale = cfg.build === "full" ? 1.15 : cfg.build === "slim" ? 0.88 : 1.0;

    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    bodyGroup.scale.set(wScale, hScale, wScale);
    root.add(bodyGroup);

    const skinMat = new THREE.MeshStandardMaterial({ color: cfg.skin || "#8d5524", roughness: 0.42 });
    const topMat = new THREE.MeshStandardMaterial({ color: cfg.outfitColor || "#38bdf8", roughness: 0.52 });
    const innerMat = new THREE.MeshStandardMaterial({ color: "#f1f5f9", roughness: 0.65 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: cfg.outfitType === "tunic" ? (cfg.outfitColor || "#38bdf8") : "#1e293b", roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hairColor || "#111827", roughness: 0.62 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.15 });
    const irisMat = new THREE.MeshStandardMaterial({ color: cfg.eyeColor || "#2b1d14", roughness: 0.15 });
    const lipMat = new THREE.MeshStandardMaterial({ color: isFem ? "#be185d" : "#7f3f3b", roughness: 0.4 });

    // Legs & Everyday Sneakers
    [-0.105, 0.105].forEach(x => {
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(isFem ? 0.076 : 0.084, 0.064, 0.38, 18), pantsMat);
      thigh.position.set(x, 0.56, 0);
      const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.05, 0.36, 18), pantsMat);
      calf.position.set(x, 0.21, 0);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.075, 0.22), whiteMat);
      shoe.position.set(x, 0.038, 0.04);
      bodyGroup.add(thigh, calf, shoe);
    });

    // Hips & Torso (Everyday Jacket, Hoodie, Tee, or Cultural Tunic)
    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(isFem ? 0.165 : 0.185, isFem ? 0.185 : 0.175, 0.2, 22), pantsMat);
    pelvis.position.y = 0.78;
    bodyGroup.add(pelvis);

    const torsoLen = cfg.outfitType === "tunic" ? 0.74 : 0.58;
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(isFem ? 0.185 : 0.235, isFem ? 0.155 : 0.19, torsoLen, 24),
      topMat
    );
    torso.position.y = cfg.outfitType === "tunic" ? 1.02 : 1.1;
    bodyGroup.add(torso);

    if (cfg.outfitType === "jacket" || cfg.outfitType === "hoodie") {
      const shirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.52, 0.04), innerMat);
      shirtFront.position.set(0, 1.11, isFem ? 0.165 : 0.205);
      bodyGroup.add(shirtFront);
    }

    // Neck & Expressive Head
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.084, 0.14, 16), skinMat);
    neck.position.y = 1.44;
    bodyGroup.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.y = 1.63;
    bodyGroup.add(headGroup);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.205, 30, 30), skinMat);
    head.scale.set(0.93, 1.06, 0.96);
    headGroup.add(head);

    // Realistic Eyes with Iris, Catchlight & Eyebrows
    [-0.07, 0.07].forEach(ex => {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 16), whiteMat);
      sclera.position.set(ex, 0.03, 0.172);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.021, 14, 14), irisMat);
      iris.position.set(ex, 0.03, 0.195);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 8), whiteMat);
      glint.position.set(ex + 0.007, 0.037, 0.212);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.015, 0.02), hairMat);
      brow.position.set(ex, 0.082, 0.185);
      headGroup.add(sclera, iris, glint, brow);
    });

    // Sculpted Nose & Mouth (Lip-Syncs to Voice)
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.055, 12), skinMat);
    nose.position.set(0, -0.01, 0.202);
    nose.rotation.x = 0.22;
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.011, 10, 18, Math.PI), lipMat);
    mouth.rotation.x = Math.PI;
    mouth.position.set(0, -0.068, 0.188);
    headGroup.add(nose, mouth);

    if (cfg.faceStyle === "shades" || cfg.faceStyle === "glasses") {
      const frameColor = cfg.faceStyle === "shades" ? "#090d16" : "#38bdf8";
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(0.31, 0.058, 0.035),
        new THREE.MeshStandardMaterial({ color: frameColor, transparent: cfg.faceStyle === "glasses", opacity: cfg.faceStyle === "glasses" ? 0.55 : 1 })
      );
      frame.position.set(0, 0.03, 0.202);
      headGroup.add(frame);
    }

    // Hairstyles
    if (cfg.hairStyle === "afro") {
      const afro = new THREE.Mesh(new THREE.SphereGeometry(0.265, 26, 26), hairMat);
      afro.position.set(0, 0.08, -0.03);
      headGroup.add(afro);
    } else if (cfg.hairStyle === "ponytail") {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.215, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat);
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.038, 0.34, 12), hairMat);
      tail.position.set(0, 0.03, -0.21);
      tail.rotation.x = 0.35;
      headGroup.add(cap, tail);
    } else if (cfg.hairStyle === "locs") {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.215, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
      headGroup.add(cap);
      for (let i = -3; i <= 3; i++) {
        const loc = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.015, 0.36, 8), hairMat);
        loc.position.set(i * 0.05, -0.05, -0.15);
        headGroup.add(loc);
      }
    } else if (cfg.hairStyle === "curls") {
      for (let i = 0; i < 18; i++) {
        const ang = (i / 18) * Math.PI * 2;
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), hairMat);
        puff.position.set(Math.cos(ang) * 0.175, 0.11 + Math.sin(i * 1.7) * 0.085, Math.sin(ang) * 0.165 - 0.02);
        headGroup.add(puff);
      }
    } else {
      const fade = new THREE.Mesh(new THREE.SphereGeometry(0.215, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), hairMat);
      fade.position.y = 0.02;
      headGroup.add(fade);
    }

    // Natural Relaxed Arms Down at Sides (Zero T-Pose!)
    function buildArm(side) {
      const pivot = new THREE.Group();
      pivot.position.set(side * (isFem ? 0.23 : 0.28), 1.34, 0);
      pivot.rotation.z = side * -0.08;
      const sleeveLen = cfg.outfitType === "tee" ? 0.16 : 0.28;
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.055, sleeveLen, 14), topMat);
      sleeve.position.y = -sleeveLen / 2;
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.52 - sleeveLen, 14), skinMat);
      forearm.position.y = -sleeveLen - (0.52 - sleeveLen) / 2;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 14), skinMat);
      hand.position.y = -0.54;
      pivot.add(sleeve, forearm, hand);
      return pivot;
    }

    const leftArm = buildArm(-1);
    const rightArm = buildArm(1);
    bodyGroup.add(leftArm, rightArm);

    return { root, mouth, bones: { Head: headGroup, LeftArm: leftArm, RightArm: rightArm } };
  }
// === END OF BLOCK 1 ===
  const modal = document.createElement("div");
  modal.id = "a3d-lounge-modal";
  modal.style.cssText = "display:none;position:fixed;inset:0;z-index:4550;background:#08121e;color:#f8fafc;flex-direction:column;overflow:hidden;";
  document.body.appendChild(modal);

  async function openAvatar3DLounge(convoId, peerName = "Partner") {
    if (!convoId) convoId = trackedConvoId || "demo-dm-lounge";
    modal.style.display = "flex";
    modal.innerHTML = `<div style="margin:auto;font-size:14px;opacity:0.85;">🧍‍♂️ Loading 3D World...</div>`;

    let THREE;
    try {
      THREE = await loadThree();
    } catch (err) {
      modal.innerHTML = `<div style="margin:auto;text-align:center;padding:24px;"><div style="color:#fca5a5;margin-bottom:12px;">3D Engine Error: ${err.message}</div><button type="button" onclick="document.getElementById('a3d-lounge-modal').style.display='none'" class="xf-glass-btn active">Close</button></div>`;
      return;
    }

    try {
      const meRes = await origFetch("/api/avatar-3d/me", { headers: getAuthHeaders() });
      if (meRes.ok) {
        const d = await meRes.json();
        if (d.avatarConfig) myAvatarConfig = { ...myAvatarConfig, ...d.avatarConfig };
      }
    } catch (_) {}

    let mode = "lounge";
    let peerPresent = false;
    let peerConfig = { gender: "male", height: "tall", build: "athletic", skin: "#c68642", hairStyle: "fade", hairColor: "#111827", faceStyle: "smile", outfitType: "hoodie", outfitColor: "#a855f7" };
    let activeAction = null;
    let pendingInvite = null;
    let myVoiceLevel = 0;
    let peerVoiceLevel = 0;
    let voiceLive = false;
    let localAudioStream = null;
    let voicePc = null;
    let micAnalyser = null;
    let animFrame = null;

    let remoteAudioEl = $("a3d-remote-audio");
    if (!remoteAudioEl) {
      remoteAudioEl = document.createElement("audio");
      remoteAudioEl.id = "a3d-remote-audio";
      remoteAudioEl.autoplay = true;
      document.body.appendChild(remoteAudioEl);
    }

    const sock = window.socket || (typeof socket !== "undefined" ? socket : null);

    async function setupLiveVoicePeer(isCaller) {
      if (voicePc) voicePc.close();
      const stunHost = ["stun", "l", "google", "com"].join(".");
      voicePc = new RTCPeerConnection({ iceServers: [{ urls: `stun:${stunHost}:19302` }] });
      if (localAudioStream) localAudioStream.getTracks().forEach(tr => voicePc.addTrack(tr, localAudioStream));
      voicePc.ontrack = ev => { if (ev.streams[0]) remoteAudioEl.srcObject = ev.streams[0]; };
      voicePc.onicecandidate = ev => { if (ev.candidate && sock) sock.emit("avatar3d:voice_signal", { convoId, candidate: ev.candidate }); };
      if (isCaller && sock) {
        const offer = await voicePc.createOffer();
        await voicePc.setLocalDescription(offer);
        sock.emit("avatar3d:voice_signal", { convoId, sdp: offer });
      }
    }

    if (sock) {
      sock.emit("avatar3d:join", { convoId, avatarConfig: myAvatarConfig });
      sock.off("avatar3d:peer_joined");
      sock.on("avatar3d:peer_joined", p => {
        peerPresent = true;
        if (p.avatarConfig) peerConfig = { ...peerConfig, ...p.avatarConfig };
        sock.emit("avatar3d:sync_state", { convoId, avatarConfig: myAvatarConfig });
        if (mode === "lounge") rebuildAvatars();
      });
      sock.off("avatar3d:peer_state");
      sock.on("avatar3d:peer_state", p => {
        peerPresent = true;
        if (p.avatarConfig) peerConfig = { ...peerConfig, ...p.avatarConfig };
        if (mode === "lounge") rebuildAvatars();
      });
      sock.off("avatar3d:action_request");
      sock.on("avatar3d:action_request", p => {
        pendingInvite = p;
        showFloatingBubble("peer", `Come ${p.label} with me!`);
        drawUI();
      });
      sock.off("avatar3d:action_start");
      sock.on("avatar3d:action_start", p => {
        pendingInvite = null;
        activeAction = { type: p.emote, until: Date.now() + Number(p.dur || 10000) };
        showFloatingBubble("me", p.label);
        showFloatingBubble("peer", p.label);
        drawUI();
      });
      sock.off("avatar3d:voice_signal");
      sock.on("avatar3d:voice_signal", async p => {
        try {
          if (p.sdp?.type === "offer") {
            if (!localAudioStream) localAudioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            await setupLiveVoicePeer(false);
            await voicePc.setRemoteDescription(new RTCSessionDescription(p.sdp));
            const ans = await voicePc.createAnswer();
            await voicePc.setLocalDescription(ans);
            sock.emit("avatar3d:voice_signal", { convoId, sdp: ans });
          } else if (p.sdp?.type === "answer" && voicePc) {
            await voicePc.setRemoteDescription(new RTCSessionDescription(p.sdp));
          } else if (p.candidate && voicePc) {
            await voicePc.addIceCandidate(new RTCIceCandidate(p.candidate));
          }
        } catch (_) {}
      });
      sock.off("avatar3d:peer_speak");
      sock.on("avatar3d:peer_speak", p => { peerVoiceLevel = Number(p.level || 0); });
      sock.off("avatar3d:peer_bubble");
      sock.on("avatar3d:peer_bubble", p => { showFloatingBubble("peer", p.text); });
      sock.off("avatar3d:scene_changed");
      sock.on("avatar3d:scene_changed", p => { if (p.scene) { myAvatarConfig.scene = p.scene; drawUI(); } });
    }

    let scene, camera, renderer, myRig, peerRig, floorMesh;

    function showFloatingBubble(who, text) {
      const el = $(who === "me" ? "a3d-bubble-me" : "a3d-bubble-peer");
      if (!el) return;
      el.textContent = text;
      el.style.opacity = "1";
      clearTimeout(el._t);
      el._t = setTimeout(() => { el.style.opacity = "0"; }, 3500);
    }

    function rebuildAvatars() {
      if (!scene) return;
      if (myRig?.root) scene.remove(myRig.root);
      if (peerRig?.root) scene.remove(peerRig.root);
      myRig = buildParametricHuman(THREE, myAvatarConfig);
      scene.add(myRig.root);
      if (mode === "lounge") {
        peerRig = buildParametricHuman(THREE, peerConfig);
        scene.add(peerRig.root);
      }
    }

    function drawUI() {
      cancelAnimationFrame(animFrame);
      modal.innerHTML = "";

      const topBar = document.createElement("div");
      topBar.style.cssText = "padding:12px 14px;display:flex;align-items:center;justify-content:space-between;background:rgba(10,18,28,0.95);border-bottom:1px solid rgba(148,163,184,0.16);z-index:10;flex-shrink:0;";
      topBar.innerHTML = `
        <button type="button" id="a3d-exit" class="xf-glass-btn" style="padding:5px 11px;">‹ Exit 3D</button>
        <span style="font-size:11.5px;font-weight:800;color:#38bdf8;">${mode === "customize" ? "✨ Edit Humanoid" : (peerPresent ? `🟢 ${peerName} Live` : `🧍‍♂️ 3D World · ${peerName}`)}</span>
        <button type="button" id="a3d-toggle-studio" class="xf-glass-btn active" style="padding:5px 11px;font-size:11.5px;background:linear-gradient(135deg,#8b5cf6,#38bdf8);border:0;">${mode === "lounge" ? "✨ Edit Avatar" : "✅ Save Avatar"}</button>
      `;
      modal.appendChild(topBar);

      const stage = document.createElement("div");
      stage.id = "a3d-stage-wrap";
      stage.style.cssText = "position:relative;flex:1;min-height:280px;overflow:hidden;background:#0f172a;";
      modal.appendChild(stage);

      const canvas = document.createElement("canvas");
      canvas.id = "a3d-canvas";
      canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;";
      stage.appendChild(canvas);

      const bMe = document.createElement("div");
      bMe.id = "a3d-bubble-me";
      bMe.style.cssText = "position:absolute;left:10%;top:18%;padding:8px 13px;border-radius:16px;background:rgba(56,189,248,0.92);color:#040b12;font-weight:850;font-size:12.5px;opacity:0;transition:opacity 0.25s;pointer-events:none;max-width:165px;z-index:6;";
      const bPeer = document.createElement("div");
      bPeer.id = "a3d-bubble-peer";
      bPeer.style.cssText = "position:absolute;right:10%;top:18%;padding:8px 13px;border-radius:16px;background:rgba(168,85,247,0.92);color:#fff;font-weight:850;font-size:12.5px;opacity:0;transition:opacity 0.25s;pointer-events:none;max-width:165px;z-index:6;";
      stage.append(bMe, bPeer);

      if (pendingInvite) {
        const inv = document.createElement("div");
        inv.style.cssText = "position:absolute;top:54px;left:12px;right:12px;z-index:20;padding:10px 14px;border-radius:16px;background:rgba(15,23,42,0.95);border:1px solid #38bdf8;display:flex;align-items:center;justify-content:space-between;gap:10px;";
        inv.innerHTML = `<span style="font-size:12.5px;font-weight:800;">🗣️ ${peerName} invites you: <b>${pendingInvite.label}</b></span><div style="display:flex;gap:6px;"><button type="button" id="a3d-acc-act" class="xf-glass-btn active" style="padding:5px 12px;font-size:11.5px;background:#10b981;border:0;">✅ Accept</button><button type="button" id="a3d-dec-act" class="xf-glass-btn" style="padding:5px 9px;font-size:11.5px;">✕</button></div>`;
        stage.appendChild(inv);
      }

      if (mode === "lounge") {
        const worldBar = document.createElement("div");
        worldBar.style.cssText = "position:absolute;top:10px;left:10px;right:10px;display:flex;gap:6px;overflow-x:auto;z-index:5;";
        const worldsList = Object.values(window.A3D_WORLDS || {
          street: { id: "street", icon: "🏙️", name: "City Street" },
          restaurant: { id: "restaurant", icon: "🍽️", name: "Restaurant" },
          park: { id: "park", icon: "🌳", name: "Park" },
          house: { id: "house", icon: "🏠", name: "House" }
        });
        worldBar.innerHTML = worldsList.map(w => `<button type="button" class="uh-chip ${myAvatarConfig.scene === w.id ? "active" : ""}" data-a3d-sc="${w.id}" style="padding:4px 10px;font-size:11px;white-space:nowrap;flex-shrink:0;">${w.icon} ${w.name}</button>`).join("");
        stage.appendChild(worldBar);
      }
// === END OF BLOCK 2 ===
      const dock = document.createElement("div");
      dock.style.cssText = "padding:10px 14px calc(16px + env(safe-area-inset-bottom));background:rgba(9,19,30,0.98);border-top:1px solid rgba(148,163,184,0.18);display:flex;flex-direction:column;gap:8px;z-index:10;flex-shrink:0;max-height:44vh;overflow-y:auto;";

      if (mode === "customize") {
        const skins = ["#f3cfb3", "#e0ac69", "#c68642", "#8d5524", "#523015"];
        const hairs = ["afro", "fade", "locs", "ponytail", "curls"];
        const clothes = ["jacket", "hoodie", "tee", "tunic"];
        const outfits = ["#38bdf8", "#a855f7", "#10b981", "#f59e0b", "#ef4444"];

        dock.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span style="font-size:10.5px;font-weight:800;opacity:0.75;">SEX & HEIGHT</span>
            <div style="display:flex;gap:4px;">
              <button type="button" class="uh-chip ${myAvatarConfig.gender === "female" ? "active" : ""}" data-gender="female" style="padding:3px 8px;font-size:10.5px;">Female</button>
              <button type="button" class="uh-chip ${myAvatarConfig.gender === "male" ? "active" : ""}" data-gender="male" style="padding:3px 8px;font-size:10.5px;">Male</button>
              ${["short", "average", "tall"].map(ht => `<button type="button" class="uh-chip ${myAvatarConfig.height === ht ? "active" : ""}" data-height="${ht}" style="padding:3px 7px;font-size:10.5px;text-transform:capitalize;">${ht}</button>`).join("")}
            </div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span style="font-size:10.5px;font-weight:800;opacity:0.75;">BUILD & SKIN</span>
            <div style="display:flex;gap:5px;align-items:center;">
              ${["slim", "athletic", "full"].map(bd => `<button type="button" class="uh-chip ${myAvatarConfig.build === bd ? "active" : ""}" data-build="${bd}" style="padding:3px 7px;font-size:10.5px;text-transform:capitalize;">${bd}</button>`).join("")}
              ${skins.map(c => `<button type="button" data-skin="${c}" style="width:20px;height:20px;border-radius:50%;background:${c};border:${myAvatarConfig.skin === c ? "2px solid #fff" : "1px solid rgba(255,255,255,0.2)"};cursor:pointer;"></button>`).join("")}
            </div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span style="font-size:10.5px;font-weight:800;opacity:0.75;">HAIR & EYES</span>
            <div style="display:flex;gap:4px;flex-wrap:wrap;">
              ${hairs.map(h => `<button type="button" class="uh-chip ${myAvatarConfig.hairStyle === h ? "active" : ""}" data-hair="${h}" style="padding:3px 7px;font-size:10.5px;text-transform:capitalize;">${h}</button>`).join("")}
              ${["smile", "shades", "glasses"].map(f => `<button type="button" class="uh-chip ${myAvatarConfig.faceStyle === f ? "active" : ""}" data-face="${f}" style="padding:3px 7px;font-size:10.5px;text-transform:capitalize;">${f}</button>`).join("")}
            </div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span style="font-size:10.5px;font-weight:800;opacity:0.75;">CLOTHES</span>
            <div style="display:flex;gap:5px;align-items:center;">
              ${clothes.map(cl => `<button type="button" class="uh-chip ${myAvatarConfig.outfitType === cl ? "active" : ""}" data-cloth="${cl}" style="padding:3px 7px;font-size:10.5px;text-transform:capitalize;">${cl}</button>`).join("")}
              ${outfits.map(c => `<button type="button" data-outfit="${c}" style="width:20px;height:20px;border-radius:50%;background:${c};border:${myAvatarConfig.outfitColor === c ? "2px solid #fff" : "0"};cursor:pointer;"></button>`).join("")}
            </div>
          </div>
        `;
      } else {
        const actsList = Array.isArray(window.A3D_ACTIVITIES) ? window.A3D_ACTIVITIES : [
          { id: "hold_hands", icon: "🤝", label: "Hold Hands", dur: 15000 },
          { id: "walk", icon: "🚶", label: "Walk Together", dur: 15000 },
          { id: "dance_together", icon: "💃", label: "Dance Together", dur: 15000 },
          { id: "hug", icon: "🤗", label: "Hug", dur: 6000 }
        ];
        dock.innerHTML = `
          <div style="display:flex;gap:6px;overflow-x:auto;">
            <button type="button" id="a3d-voice-btn" class="xf-glass-btn ${voiceLive ? "active" : ""}" style="padding:5px 11px;font-size:11px;flex-shrink:0;${voiceLive ? "background:#10b981;border:0;" : ""}">${voiceLive ? "🎙️ Live Voice On" : "🔇 Join Live Voice"}</button>
            ${actsList.map(a => `<button type="button" class="uh-chip" data-req-act="${a.id}" data-label="${a.icon} ${a.label}" data-dur="${a.dur}" style="padding:5px 10px;font-size:11px;white-space:nowrap;flex-shrink:0;">${a.icon} ${a.label}</button>`).join("")}
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <input id="a3d-chat-inp" class="field-input" placeholder="Speak in 3D bubble..." style="flex:1;border-radius:999px;padding:8px 13px;background:rgba(255,255,255,0.08);color:#fff;font-size:13px;">
            <button type="button" id="a3d-chat-send" class="xf-glass-btn active" style="padding:8px 15px;">Send</button>
          </div>
        `;
      }
      modal.appendChild(dock);

      const w = Math.max(300, stage.clientWidth || window.innerWidth);
      const h = Math.max(300, stage.clientHeight || Math.round(window.innerHeight * 0.62));
      scene = new THREE.Scene();
      scene.background = new THREE.Color("#0f172a");
      camera = new THREE.PerspectiveCamera(56, w / h, 0.1, 100);
      let camAngle = 0;
      let camRadius = mode === "customize" ? 3.4 : 4.6;
      const updateCamera = () => {
        camera.position.set(Math.sin(camAngle) * camRadius, 1.25, Math.cos(camAngle) * camRadius);
        camera.lookAt(0, 0.95, 0);
      };
      updateCamera();

      let dragX = null;
      let pinchDist = null;
      canvas.onpointerdown = e => { dragX = e.clientX; };
      canvas.onpointermove = e => {
        if (dragX === null) return;
        camAngle -= (e.clientX - dragX) * 0.012;
        dragX = e.clientX;
        updateCamera();
      };
      canvas.onpointerup = () => { dragX = null; };
      canvas.ontouchmove = e => {
        if (e.touches && e.touches.length === 2) {
          const t0 = e.touches[0];
          const t1 = e.touches[1];
          const d = Math.hypot(t0.clientX - t1.clientX, t0.clientY - t1.clientY);
          if (pinchDist !== null) {
            camRadius = Math.max(2.1, Math.min(7.5, camRadius - (d - pinchDist) * 0.015));
            updateCamera();
          }
          pinchDist = d;
        }
      };
      canvas.ontouchend = () => { pinchDist = null; };

      renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      renderer.setSize(w, h, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 1.25);
      const key = new THREE.DirectionalLight(0xffedd5, 1.45);
      key.position.set(1.8, 3.6, 3.2);
      const faceLight = new THREE.DirectionalLight(0xffffff, 1.35);
      faceLight.position.set(0, 1.8, 3.5);
      scene.add(hemi, key, faceLight);

      floorMesh = new THREE.Mesh(
        new THREE.CircleGeometry(5.5, 48),
        new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.6 })
      );
      floorMesh.rotation.x = -Math.PI / 2;
      scene.add(floorMesh);

      if (window.buildA3DWorldProps) window.buildA3DWorldProps(THREE, scene, myAvatarConfig.scene);
      rebuildAvatars();

      const timeArr = new Uint8Array(64);
      function animate() {
        animFrame = requestAnimationFrame(animate);
        const now = Date.now();
        const t = now * 0.003;
        if (voiceLive && micAnalyser) {
          micAnalyser.getByteTimeDomainData(timeArr);
          let sum = 0;
          for (let i = 0; i < timeArr.length; i++) sum += Math.abs(timeArr[i] - 128);
          myVoiceLevel = Math.min(1, (sum / timeArr.length) / 20);
          if (sock && Math.random() < 0.25) sock.emit("avatar3d:speak", { convoId, level: myVoiceLevel });
        } else {
          myVoiceLevel = 0;
        }
        if (window.applyA3DChoreography) {
          window.applyA3DChoreography({ myRig, peerRig, activeAction, now, t, mode, myVoiceLevel, peerVoiceLevel });
        }
        renderer.render(scene, camera);
      }
      animate();
// === END OF BLOCK 3A ===
      $("a3d-exit").onclick = () => {
        cancelAnimationFrame(animFrame);
        if (localAudioStream) { localAudioStream.getTracks().forEach(tr => tr.stop()); localAudioStream = null; }
        if (voicePc) { voicePc.close(); voicePc = null; }
        if (sock) sock.emit("avatar3d:leave", { convoId });
        modal.style.display = "none";
      };

      $("a3d-toggle-studio").onclick = async () => {
        if (mode === "customize") {
          await origFetch("/api/avatar-3d/save", {
            method: "POST",
            headers: getAuthHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify({ avatarConfig: myAvatarConfig })
          }).catch(() => {});
          if (sock) sock.emit("avatar3d:sync_state", { convoId, avatarConfig: myAvatarConfig });
        }
        mode = mode === "lounge" ? "customize" : "lounge";
        drawUI();
      };

      if ($("a3d-acc-act")) {
        $("a3d-acc-act").onclick = () => {
          if (!pendingInvite) return;
          if (sock) sock.emit("avatar3d:action_accept", { convoId, ...pendingInvite });
          activeAction = { type: pendingInvite.emote, until: Date.now() + Number(pendingInvite.dur || 10000) };
          pendingInvite = null;
          drawUI();
        };
      }
      if ($("a3d-dec-act")) $("a3d-dec-act").onclick = () => { pendingInvite = null; drawUI(); };

      modal.querySelectorAll("[data-gender]").forEach(b => { b.onclick = () => { myAvatarConfig.gender = b.dataset.gender; drawUI(); }; });
      modal.querySelectorAll("[data-height]").forEach(b => { b.onclick = () => { myAvatarConfig.height = b.dataset.height; drawUI(); }; });
      modal.querySelectorAll("[data-build]").forEach(b => { b.onclick = () => { myAvatarConfig.build = b.dataset.build; drawUI(); }; });
      modal.querySelectorAll("[data-skin]").forEach(b => { b.onclick = () => { myAvatarConfig.skin = b.dataset.skin; drawUI(); }; });
      modal.querySelectorAll("[data-hair]").forEach(b => { b.onclick = () => { myAvatarConfig.hairStyle = b.dataset.hair; drawUI(); }; });
      modal.querySelectorAll("[data-face]").forEach(b => { b.onclick = () => { myAvatarConfig.faceStyle = b.dataset.face; drawUI(); }; });
      modal.querySelectorAll("[data-cloth]").forEach(b => { b.onclick = () => { myAvatarConfig.outfitType = b.dataset.cloth; drawUI(); }; });
      modal.querySelectorAll("[data-outfit]").forEach(b => { b.onclick = () => { myAvatarConfig.outfitColor = b.dataset.outfit; drawUI(); }; });

      modal.querySelectorAll("[data-a3d-sc]").forEach(b => {
        b.onclick = () => {
          myAvatarConfig.scene = b.dataset.a3dSc;
          if (sock) sock.emit("avatar3d:scene", { convoId, scene: myAvatarConfig.scene });
          drawUI();
        };
      });

      modal.querySelectorAll("[data-req-act]").forEach(b => {
        b.onclick = () => {
          const payload = { convoId, emote: b.dataset.reqAct, label: b.dataset.label, dur: Number(b.dataset.dur || 10000) };
          showFloatingBubble("me", `Hey ${peerName}, let's ${b.dataset.label}!`);
          activeAction = { type: payload.emote, until: Date.now() + payload.dur };
          if (sock) sock.emit("avatar3d:action_request", payload);
        };
      });

      if ($("a3d-voice-btn")) {
        $("a3d-voice-btn").onclick = async () => {
          if (!voiceLive) {
            localAudioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const src = ctx.createMediaStreamSource(localAudioStream);
            micAnalyser = ctx.createAnalyser();
            micAnalyser.fftSize = 64;
            src.connect(micAnalyser);
            voiceLive = true;
            await setupLiveVoicePeer(true);
          } else {
            voiceLive = false;
            if (localAudioStream) { localAudioStream.getTracks().forEach(tr => tr.stop()); localAudioStream = null; }
            if (voicePc) { voicePc.close(); voicePc = null; }
          }
          drawUI();
        };
      }

      if ($("a3d-chat-send")) {
        const sendBubble = () => {
          const inp = $("a3d-chat-inp");
          const txt = inp?.value?.trim();
          if (!txt) return;
          inp.value = "";
          showFloatingBubble("me", txt);
          if (sock) sock.emit("avatar3d:bubble", { convoId, text: txt });
        };
        $("a3d-chat-send").onclick = sendBubble;
        $("a3d-chat-inp").onkeydown = e => { if (e.key === "Enter") sendBubble(); };
      }
    }

    drawUI();
  }

  window.openAvatar3DLounge = openAvatar3DLounge;

  setInterval(() => {
    const quickAvn = $("quick-autovn-btn");
    const pill = $("composer-input-pill");
    if (!quickAvn || !pill || pill.offsetParent === null || $("a3d-dm-launch-btn")) return;

    const btn = document.createElement("button");
    btn.id = "a3d-dm-launch-btn";
    btn.type = "button";
    btn.className = "freq-mini-btn";
    btn.style.cssText = "background:linear-gradient(135deg,#8b5cf6,#38bdf8);color:#fff;font-weight:800;border:0;margin-left:4px;padding:4px 9px;border-radius:999px;cursor:pointer;flex-shrink:0;";
    btn.textContent = "🧍‍♂️ 3D";
    btn.onclick = e => {
      e.preventDefault();
      e.stopPropagation();
      const chatRoot = pill.closest("section, main > div");
      const pName = (chatRoot?.querySelector("strong, h2, h3, .chat-title")?.textContent || "Partner").trim();
      openAvatar3DLounge(trackedConvoId, pName);
    };
    pill.insertBefore(btn, quickAvn);
  }, 400);
})();
// === END OF BLOCK 3B ===
