(() => {
  const $ = id => document.getElementById(id);

  let myAvatarConfig = {
    gender: "female",
    skin: "#8d5524",
    hairStyle: "afro",
    hairColor: "#111827",
    faceStyle: "smile",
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

  let threeCache = null;
  async function loadThree() {
    if (threeCache) return threeCache;
    threeCache = await import("three");
    return threeCache;
  }

  // Sculpted Expressive Male/Female 3D Humanoid Rig
  function buildCustomizableHumanoid(THREE, cfg) {
    const isFem = cfg.gender === "female";
    const root = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: cfg.skin || "#8d5524", roughness: 0.45 });
    const outfitMat = new THREE.MeshStandardMaterial({ color: cfg.outfitColor || "#38bdf8", roughness: 0.5 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hairColor || "#111827", roughness: 0.65 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.15 });
    const irisMat = new THREE.MeshStandardMaterial({ color: "#1e1b18", roughness: 0.15 });
    const lipMat = new THREE.MeshStandardMaterial({ color: isFem ? "#be185d" : "#7f3f3b", roughness: 0.4 });

    // Legs & Shoes
    [-0.11, 0.11].forEach(x => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(isFem ? 0.072 : 0.082, 0.058, 0.72, 16), pantsMat);
      leg.position.set(x, 0.36, 0);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.2), whiteMat);
      shoe.position.set(x, 0.035, 0.04);
      root.add(leg, shoe);
    });

    // Torso (Tailored silhouette for Female vs Male)
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(isFem ? 0.19 : 0.24, isFem ? 0.16 : 0.2, 0.62, 22),
      outfitMat
    );
    torso.position.y = 1.02;
    root.add(torso);

    // Neck & Head Group
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.14, 14), skinMat);
    neck.position.y = 1.38;
    root.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.y = 1.58;
    root.add(headGroup);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 28, 28), skinMat);
    head.scale.set(0.94, 1.05, 0.96);
    headGroup.add(head);

    // Eyes with Catchlight Sparkle
    [-0.072, 0.072].forEach(ex => {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 14), whiteMat);
      sclera.position.set(ex, 0.03, 0.175);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), irisMat);
      iris.position.set(ex, 0.03, 0.198);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 8), whiteMat);
      glint.position.set(ex + 0.008, 0.038, 0.215);
      headGroup.add(sclera, iris, glint);
    });

    // Mouth (Animates dynamically when speaking)
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 10, 18, Math.PI), lipMat);
    mouth.rotation.x = Math.PI;
    mouth.position.set(0, -0.068, 0.192);
    headGroup.add(mouth);

    // Facial Accessories (Shades or Glasses)
    if (cfg.faceStyle === "shades" || cfg.faceStyle === "glasses") {
      const frameColor = cfg.faceStyle === "shades" ? "#090d16" : "#38bdf8";
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.062, 0.035),
        new THREE.MeshStandardMaterial({ color: frameColor, transparent: cfg.faceStyle === "glasses", opacity: cfg.faceStyle === "glasses" ? 0.55 : 1 })
      );
      frame.position.set(0, 0.03, 0.205);
      headGroup.add(frame);
    }

    // Cultural & Modern Hairstyles
    if (cfg.hairStyle === "afro") {
      const afro = new THREE.Mesh(new THREE.SphereGeometry(0.27, 24, 24), hairMat);
      afro.position.set(0, 0.08, -0.03);
      headGroup.add(afro);
    } else if (cfg.hairStyle === "ponytail") {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat);
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.34, 12), hairMat);
      tail.position.set(0, 0.04, -0.22);
      tail.rotation.x = 0.35;
      headGroup.add(cap, tail);
    } else if (cfg.hairStyle === "locs") {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
      headGroup.add(cap);
      for (let i = -3; i <= 3; i++) {
        const loc = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.016, 0.36, 8), hairMat);
        loc.position.set(i * 0.052, -0.05, -0.15);
        headGroup.add(loc);
      }
    } else if (cfg.hairStyle === "curls") {
      for (let i = 0; i < 18; i++) {
        const ang = (i / 18) * Math.PI * 2;
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), hairMat);
        puff.position.set(Math.cos(ang) * 0.18, 0.11 + Math.sin(i * 1.7) * 0.09, Math.sin(ang) * 0.17 - 0.02);
        headGroup.add(puff);
      }
    } else {
      const fade = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), hairMat);
      fade.position.y = 0.02;
      headGroup.add(fade);
    }

    // Articulated Arms & Hands
    function buildArm(side) {
      const pivot = new THREE.Group();
      pivot.position.set(side * (isFem ? 0.25 : 0.3), 1.28, 0);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.058, 0.28, 12), outfitMat);
      sleeve.position.y = -0.14;
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.045, 0.26, 12), skinMat);
      forearm.position.y = -0.39;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 12), skinMat);
      hand.position.y = -0.54;
      pivot.add(sleeve, forearm, hand);
      return pivot;
    }

    const leftArm = buildArm(-1);
    const rightArm = buildArm(1);
    root.add(leftArm, rightArm);

    return { root, mouth, bones: { Head: headGroup, LeftArm: leftArm, RightArm: rightArm } };
  }
   const modal = document.createElement("div");
  modal.id = "a3d-lounge-modal";
  modal.style.cssText = "display:none;position:fixed;inset:0;z-index:4550;background:#050b12;color:#f8fafc;flex-direction:column;overflow:hidden;";
  document.body.appendChild(modal);

  async function openAvatar3DLounge(convoId, peerName = "Partner") {
    if (!convoId) convoId = trackedConvoId || "demo-dm-lounge";
    modal.style.display = "flex";
    modal.innerHTML = `<div style="margin:auto;font-size:14px;opacity:0.85;">🧍‍♂️ Entering 3D World...</div>`;

    let THREE;
    try {
      THREE = await loadThree();
    } catch (err) {
      modal.innerHTML = `<div style="margin:auto;text-align:center;padding:20px;"><div style="color:#fca5a5;margin-bottom:12px;">3D Engine Error: ${err.message}</div><button type="button" onclick="document.getElementById('a3d-lounge-modal').style.display='none'" class="xf-glass-btn active">Close</button></div>`;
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
    let peerConfig = { gender: "male", skin: "#c68642", hairStyle: "fade", hairColor: "#111827", faceStyle: "smile", outfitColor: "#a855f7" };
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
      voicePc = new RTCPeerConnection({
        iceServers: [{ urls: `stun:${stunHost}:19302` }]
      });
      if (localAudioStream) {
        localAudioStream.getTracks().forEach(tr => voicePc.addTrack(tr, localAudioStream));
      }
      voicePc.ontrack = ev => {
        if (ev.streams[0]) remoteAudioEl.srcObject = ev.streams[0];
      };
      voicePc.onicecandidate = ev => {
        if (ev.candidate && sock) {
          sock.emit("avatar3d:voice_signal", { convoId, candidate: ev.candidate });
        }
      };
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
          if (p.sdp) {
            if (p.sdp.type === "offer") {
              if (!localAudioStream) {
                localAudioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
              }
              await setupLiveVoicePeer(false);
              await voicePc.setRemoteDescription(new RTCSessionDescription(p.sdp));
              const ans = await voicePc.createAnswer();
              await voicePc.setLocalDescription(ans);
              sock.emit("avatar3d:voice_signal", { convoId, sdp: ans });
            } else if (p.sdp.type === "answer" && voicePc) {
              await voicePc.setRemoteDescription(new RTCSessionDescription(p.sdp));
            }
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
      sock.on("avatar3d:scene_changed", p => {
        if (p.scene) { myAvatarConfig.scene = p.scene; drawUI(); }
      });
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

      myRig = buildCustomizableHumanoid(THREE, myAvatarConfig);
      scene.add(myRig.root);

      if (mode === "lounge") {
        peerRig = buildCustomizableHumanoid(THREE, peerConfig);
        scene.add(peerRig.root);
      }
    }
      const canvas = $("a3d-canvas");
      const wrap = canvas.parentElement;
      const w = Math.max(300, wrap?.clientWidth || window.innerWidth);
      const h = Math.max(360, wrap?.clientHeight || Math.round(window.innerHeight * 0.68));

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(56, w / h, 0.1, 100);
      let camAngle = 0;
      let camRadius = mode === "customize" ? 3.6 : 4.8;

      function updateCamera() {
        camera.position.set(Math.sin(camAngle) * camRadius, 1.25, Math.cos(camAngle) * camRadius);
        camera.lookAt(0, 0.95, 0);
      }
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
        if (e.touches.length === 2) {
          const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
          if (pinchDist !== null) {
            camRadius = Math.max(2.2, Math.min(7.5, camRadius - (d - pinchDist) * 0.015));
            updateCamera();
          }
          pinchDist = d;
        }
      };
      canvas.ontouchend = () => { pinchDist = null; };

      renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      renderer.setSize(w, h, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 1.15);
      const key = new THREE.DirectionalLight(0xffedd5, 1.4);
      key.position.set(1.8, 3.6, 3.2);
      scene.add(hemi, key);

      floorMesh = new THREE.Mesh(
        new THREE.CircleGeometry(5.5, 48),
        new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.6 })
      );
      floorMesh.rotation.x = -Math.PI / 2;
      scene.add(floorMesh);

      if (window.buildA3DWorldProps) {
        window.buildA3DWorldProps(THREE, scene, myAvatarConfig.scene);
      }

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
      if ($("a3d-dec-act")) {
        $("a3d-dec-act").onclick = () => { pendingInvite = null; drawUI(); };
      }

      modal.querySelectorAll("[data-gender]").forEach(b => { b.onclick = () => { myAvatarConfig.gender = b.dataset.gender; drawUI(); }; });
      modal.querySelectorAll("[data-skin]").forEach(b => { b.onclick = () => { myAvatarConfig.skin = b.dataset.skin; drawUI(); }; });
      modal.querySelectorAll("[data-hair]").forEach(b => { b.onclick = () => { myAvatarConfig.hairStyle = b.dataset.hair; drawUI(); }; });
      modal.querySelectorAll("[data-face]").forEach(b => { b.onclick = () => { myAvatarConfig.faceStyle = b.dataset.face; drawUI(); }; });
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
