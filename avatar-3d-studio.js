(() => {
  const $ = id => document.getElementById(id);

     l  let threePromise = null;
  function ensureThreeJs() {
    if (window.THREE) return Promise.resolve(window.THREE);
    if (threePromise) return threePromise;
    const cdnHost = ["cdn", "jsdelivr", "net"].join(".");
    const cfHost = ["cdnjs", "cloudflare", "com"].join(".");
    const urls = [
      `https://${cdnHost}/npm/three@0.128.0/build/three.min.js`,
      `https://${cfHost}/ajax/libs/three.js/r128/three.min.js`
    ];
    threePromise = new Promise((resolve, reject) => {
      let idx = 0;
      const tryNext = () => {
        if (window.THREE) return resolve(window.THREE);
        if (idx >= urls.length) {
          threePromise = null;
          return reject(new Error("3D WebGL engine failed to load. Check internet connection."));
        }
        const s = document.createElement("script");
        s.src = urls[idx++];
        s.onload = () => (window.THREE ? resolve(window.THREE) : tryNext());
        s.onerror = tryNext;
        document.head.appendChild(s);
      };
      tryNext();
    });
    return threePromise;
  }


  let myAvatarConfig = {
    skin: "#c68642",
    hairStyle: "fade",
    hairColor: "#111827",
    outfitColor: "#38bdf8",
    accessory: "none",
    scene: "rooftop"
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

  // Build an expressive articulated 3D Avatar in Three.js
  function buildExpressiveAvatar(THREE, cfg) {
    const root = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: cfg.skin || "#c68642", roughness: 0.55 });
    const outfitMat = new THREE.MeshStandardMaterial({ color: cfg.outfitColor || "#38bdf8", roughness: 0.45 });
    const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hairColor || "#111827", roughness: 0.7 });
    const darkMat = new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.4 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.2 });

    // Torso
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.92, 20), outfitMat);
    torso.position.y = 0.95;
    root.add(torso);

    // Head Group (for nodding, talking & expressions)
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.68;
    root.add(headGroup);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 24), skinMat);
    headGroup.add(head);

    // Eyes
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), darkMat);
    leftEye.position.set(-0.11, 0.04, 0.28);
    const rightEye = leftEye.clone();
    rightEye.position.x = 0.11;
    headGroup.add(leftEye, rightEye);

    // Mouth (scales dynamically with voice volume)
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 0.04), darkMat);
    mouth.position.set(0, -0.11, 0.29);
    headGroup.add(mouth);

    // Hairstyles
    if (cfg.hairStyle === "afro") {
      const afro = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 20), hairMat);
      afro.position.set(0, 0.11, -0.04);
      headGroup.add(afro);
    } else if (cfg.hairStyle === "bun") {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.33, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat);
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16), hairMat);
      bun.position.set(0, 0.36, -0.12);
      headGroup.add(cap, bun);
    } else if (cfg.hairStyle === "locs") {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.33, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
      headGroup.add(cap);
      for (let i = -3; i <= 3; i++) {
        const loc = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.42, 8), hairMat);
        loc.position.set(i * 0.08, -0.05, -0.22);
        headGroup.add(loc);
      }
    } else {
      // Clean Fade
      const fade = new THREE.Mesh(new THREE.SphereGeometry(0.328, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.48), hairMat);
      fade.position.y = 0.02;
      headGroup.add(fade);
    }

    // Accessories
    if (cfg.accessory === "shades") {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.06), darkMat);
      frame.position.set(0, 0.04, 0.31);
      headGroup.add(frame);
    } else if (cfg.accessory === "crown") {
      const goldMat = new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.7, roughness: 0.25 });
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.14, 8), goldMat);
      crown.position.set(0, 0.35, 0);
      headGroup.add(crown);
    } else if (cfg.accessory === "headphones") {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.03, 8, 24, Math.PI), whiteMat);
      band.position.y = 0.04;
      const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 16), outfitMat);
      earL.rotation.z = Math.PI / 2;
      earL.position.set(-0.34, 0.02, 0);
      const earR = earL.clone();
      earR.position.x = 0.34;
      headGroup.add(band, earL, earR);
    }

    // Articulated Left & Right Arms
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.44, 1.32, 0);
    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.65, 12), skinMat);
    leftArm.position.y = -0.3;
    leftArmPivot.add(leftArm);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.44, 1.32, 0);
    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.65, 12), skinMat);
    rightArm.position.y = -0.3;
    rightArmPivot.add(rightArm);

    root.add(leftArmPivot, rightArmPivot);

    // Glow Ring Base
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.55, 32),
      new THREE.MeshBasicMaterial({ color: cfg.outfitColor || "#38bdf8", side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    root.add(ring);

    return { root, headGroup, mouth, leftArmPivot, rightArmPivot, ring };
  }
  const modal = document.createElement("div");
  modal.id = "a3d-lounge-modal";
  modal.style.cssText = "display:none;position:fixed;inset:0;z-index:4550;background:#050b12;color:#f8fafc;flex-direction:column;overflow:hidden;";
  document.body.appendChild(modal);

  async function openAvatar3DLounge(convoId, peerName = "Partner", peerUserId = "") {
    if (!convoId) convoId = trackedConvoId || "demo-dm-lounge";
    modal.style.display = "flex";
    modal.innerHTML = `<div style="margin:auto;font-size:14px;opacity:0.8;">🧍‍♂️ Initializing 3D Avatar Lounge...</div>`;

    const THREE = await ensureThreeJs();

    // Load saved avatar DNA if available
    try {
      const meRes = await origFetch("/api/avatar-3d/me", { headers: getAuthHeaders() });
      if (meRes.ok) {
        const d = await meRes.json();
        if (d.avatarConfig) myAvatarConfig = { ...myAvatarConfig, ...d.avatarConfig };
      }
    } catch (_) {}

    let mode = "lounge"; // 'lounge' | 'customize'
    let peerPresent = false;
    let peerConfig = { skin: "#8d5524", hairStyle: "afro", hairColor: "#111827", outfitColor: "#a855f7", accessory: "shades" };
    let myEmote = null;
    let peerEmote = null;
    let myVoiceLevel = 0;
    let peerVoiceLevel = 0;
    let micActive = false;
    let micStream = null;
    let micAnalyser = null;
    let animFrame = null;

    const sock = window.socket || (typeof socket !== "undefined" ? socket : null);
    if (sock) {
      sock.emit("avatar3d:join", { convoId, peerUserId, avatarConfig: myAvatarConfig });

      sock.off("avatar3d:peer_joined");
      sock.on("avatar3d:peer_joined", p => {
        peerPresent = true;
        if (p.avatarConfig) peerConfig = p.avatarConfig;
        sock.emit("avatar3d:sync_state", { convoId, avatarConfig: myAvatarConfig });
        if (mode === "lounge") rebuildSceneAvatars();
      });

      sock.off("avatar3d:peer_state");
      sock.on("avatar3d:peer_state", p => {
        peerPresent = true;
        if (p.avatarConfig) peerConfig = p.avatarConfig;
        if (mode === "lounge") rebuildSceneAvatars();
      });

      sock.off("avatar3d:peer_emote");
      sock.on("avatar3d:peer_emote", p => {
        peerEmote = { type: p.emote, until: Date.now() + 2400 };
        showFloatingBubble("peer", p.label || p.emote);
      });

      sock.off("avatar3d:peer_speak");
      sock.on("avatar3d:peer_speak", p => {
        peerVoiceLevel = Number(p.level || 0);
      });

      sock.off("avatar3d:peer_bubble");
      sock.on("avatar3d:peer_bubble", p => {
        showFloatingBubble("peer", p.text);
      });

      sock.off("avatar3d:scene_changed");
      sock.on("avatar3d:scene_changed", p => {
        if (p.scene) {
          myAvatarConfig.scene = p.scene;
          applySceneTheme(p.scene);
        }
      });

      sock.off("avatar3d:peer_left");
      sock.on("avatar3d:peer_left", () => {
        peerPresent = false;
        if (mode === "lounge") rebuildSceneAvatars();
      });
    }

    let scene, camera, renderer, myRig, peerRig, floorMesh, ambientLight;

    function showFloatingBubble(who, text) {
      const el = $(who === "me" ? "a3d-bubble-me" : "a3d-bubble-peer");
      if (!el) return;
      el.textContent = text;
      el.style.opacity = "1";
      clearTimeout(el._t);
      el._t = setTimeout(() => { el.style.opacity = "0"; }, 3200);
    }

    function applySceneTheme(sc) {
      if (!scene || !floorMesh) return;
      if (sc === "beach") {
        scene.background = new THREE.Color("#1e293b");
        floorMesh.material.color.set("#d97706");
      } else if (sc === "cyber") {
        scene.background = new THREE.Color("#090d16");
        floorMesh.material.color.set("#312e81");
      } else {
        scene.background = new THREE.Color("#07131e");
        floorMesh.material.color.set("#0f2942");
      }
    }

    function rebuildSceneAvatars() {
      if (!scene) return;
      if (myRig) scene.remove(myRig.root);
      if (peerRig) scene.remove(peerRig.root);

      myRig = buildExpressiveAvatar(THREE, myAvatarConfig);
      if (mode === "customize") {
        myRig.root.position.set(0, 0, 0);
        myRig.root.rotation.y = 0;
      } else {
        myRig.root.position.set(-0.85, 0, 0.2);
        myRig.root.rotation.y = 0.42;
      }
      scene.add(myRig.root);

      if (mode === "lounge") {
        peerRig = buildExpressiveAvatar(THREE, peerConfig);
        peerRig.root.position.set(0.85, 0, 0.2);
        peerRig.root.rotation.y = -0.42;
        scene.add(peerRig.root);
      }

      const statusBadge = $("a3d-peer-status");
      if (statusBadge) {
        statusBadge.textContent = peerPresent ? `🟢 ${peerName} is Live in 3D` : `⏳ Waiting for ${peerName} (Previewing Companion)`;
      }
    }

    function drawUI() {
      cancelAnimationFrame(animFrame);

      modal.innerHTML = `
        <div style="padding:12px 14px;display:flex;align-items:center;justify-content:space-between;background:rgba(7,15,24,0.92);border-bottom:1px solid rgba(148,163,184,0.16);z-index:10;">
          <button type="button" id="a3d-exit" class="xf-glass-btn" style="padding:5px 11px;">‹ Exit 3D</button>
          <span id="a3d-peer-status" style="font-size:11.5px;font-weight:800;color:#38bdf8;">
            ${mode === "customize" ? "🎨 Avatar Creator Studio" : (peerPresent ? `🟢 ${peerName} Live` : `🧍‍♂️ 3D Lounge with ${peerName}`)}
          </span>
          <button type="button" id="a3d-toggle-studio" class="xf-glass-btn active" style="padding:5px 11px;font-size:11.5px;">
            ${mode === "lounge" ? "🎨 Edit Avatar" : "✅ Done"}
          </button>
        </div>

        <div style="position:relative;flex:1;overflow:hidden;">
          <canvas id="a3d-canvas" style="width:100%;height:100%;display:block;"></canvas>

          <div id="a3d-bubble-me" style="position:absolute;left:18%;top:22%;padding:8px 13px;border-radius:16px;background:rgba(56,189,248,0.92);color:#040b12;font-weight:850;font-size:12.5px;opacity:0;transition:opacity 0.25s;pointer-events:none;max-width:160px;"></div>
          <div id="a3d-bubble-peer" style="position:absolute;right:18%;top:22%;padding:8px 13px;border-radius:16px;background:rgba(168,85,247,0.92);color:#fff;font-weight:850;font-size:12.5px;opacity:0;transition:opacity 0.25s;pointer-events:none;max-width:160px;"></div>

          ${mode === "lounge" ? `
            <div style="position:absolute;top:12px;left:12px;display:flex;gap:6px;">
              ${["rooftop", "cyber", "beach"].map(sc => `
                <button type="button" class="uh-chip ${myAvatarConfig.scene === sc ? "active" : ""}" data-a3d-sc="${sc}" style="padding:4px 10px;font-size:11px;">
                  ${sc === "rooftop" ? "🌃 Rooftop" : sc === "cyber" ? "🔮 Cyber" : "🌅 Sunset"}
                </button>
              `).join("")}
            </div>
          ` : ""}
        </div>

        ${mode === "customize" ? `
          <div style="padding:14px 16px calc(20px + env(safe-area-inset-bottom));background:rgba(9,19,30,0.98);border-top:1px solid rgba(148,163,184,0.18);display:flex;flex-direction:column;gap:11px;z-index:10;">
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <span style="font-size:11.5px;font-weight:800;opacity:0.75;">SKIN TONE</span>
              <div style="display:flex;gap:8px;">
                ${["#f1c27d", "#e0ac69", "#c68642", "#8d5524", "#5c3818"].map(c => `
                  <button type="button" data-skin="${c}" style="width:26px;height:26px;border-radius:50%;background:${c};border:${myAvatarConfig.skin === c ? "2px solid #fff" : "1px solid rgba(255,255,255,0.2)"};cursor:pointer;"></button>
                `).join("")}
              </div>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;">
              <span style="font-size:11.5px;font-weight:800;opacity:0.75;">HAIRSTYLE</span>
              <div style="display:flex;gap:6px;">
                ${["fade", "afro", "locs", "bun"].map(h => `
                  <button type="button" class="uh-chip ${myAvatarConfig.hairStyle === h ? "active" : ""}" data-hair="${h}" style="padding:4px 10px;font-size:11px;text-transform:capitalize;">${h}</button>
                `).join("")}
              </div>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;">
              <span style="font-size:11.5px;font-weight:800;opacity:0.75;">OUTFIT</span>
              <div style="display:flex;gap:8px;">
                ${["#38bdf8", "#a855f7", "#10b981", "#f59e0b", "#f43f5e"].map(c => `
                  <button type="button" data-outfit="${c}" style="width:26px;height:26px;border-radius:50%;background:${c};border:${myAvatarConfig.outfitColor === c ? "2px solid #fff" : "1px solid rgba(255,255,255,0.2)"};cursor:pointer;"></button>
                `).join("")}
              </div>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;">
              <span style="font-size:11.5px;font-weight:800;opacity:0.75;">ACCESSORY</span>
              <div style="display:flex;gap:6px;">
                ${["none", "shades", "headphones", "crown"].map(acc => `
                  <button type="button" class="uh-chip ${myAvatarConfig.accessory === acc ? "active" : ""}" data-acc="${acc}" style="padding:4px 10px;font-size:11px;text-transform:capitalize;">${acc}</button>
                `).join("")}
              </div>
            </div>
          </div>
        ` : `
          <div style="padding:10px 14px calc(16px + env(safe-area-inset-bottom));background:rgba(9,19,30,0.98);border-top:1px solid rgba(148,163,184,0.18);display:flex;flex-direction:column;gap:9px;z-index:10;">
            <div style="display:flex;gap:7px;overflow-x:auto;justify-content:center;">
              <button type="button" class="uh-chip" data-emote="wave" data-label="👋 Hey!">👋 Wave</button>
              <button type="button" class="uh-chip" data-emote="laugh" data-label="😂 Haha!">😂 Laugh</button>
              <button type="button" class="uh-chip" data-emote="nod" data-label="👍 Got it">👍 Nod</button>
              <button type="button" class="uh-chip" data-emote="dance" data-label="💃 Vibe!">💃 Dance</button>
              <button type="button" id="a3d-mic-btn" class="xf-glass-btn ${micActive ? "active" : ""}" style="padding:4px 10px;font-size:11px;">${micActive ? "🎙️ Lip-Sync On" : "🔇 Mic Off"}</button>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <input id="a3d-chat-inp" class="field-input" placeholder="Say something in 3D bubble..." style="flex:1;border-radius:999px;padding:8px 13px;background:rgba(255,255,255,0.08);color:#fff;font-size:13px;">
              <button type="button" id="a3d-chat-send" class="xf-glass-btn active" style="padding:8px 15px;">Send</button>
            </div>
          </div>
        `}
      `;

      const canvas = $("a3d-canvas");
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(45, canvas.clientWidth / Math.max(1, canvas.clientHeight), 0.1, 100);
      camera.position.set(0, 1.55, 3.8);
      camera.lookAt(0, 1.15, 0);

      renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      renderer.setSize(canvas.clientWidth, canvas.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
      const dirLight = new THREE.DirectionalLight(0xffffff, 0.85);
      dirLight.position.set(2, 4, 3);
      scene.add(ambientLight, dirLight);

      floorMesh = new THREE.Mesh(
        new THREE.CircleGeometry(3.2, 48),
        new THREE.MeshStandardMaterial({ color: "#0f2942", roughness: 0.6 })
      );
      floorMesh.rotation.x = -Math.PI / 2;
      scene.add(floorMesh);

      applySceneTheme(myAvatarConfig.scene);
      rebuildSceneAvatars();

      const timeArr = new Uint8Array(64);
      function animate() {
        animFrame = requestAnimationFrame(animate);
        const t = Date.now() * 0.003;

        if (micActive && micAnalyser) {
          micAnalyser.getByteTimeDomainData(timeArr);
          let sum = 0;
          for (let i = 0; i < timeArr.length; i++) sum += Math.abs(timeArr[i] - 128);
          myVoiceLevel = Math.min(1, (sum / timeArr.length) / 22);
          if (sock && Math.random() < 0.25) {
            sock.emit("avatar3d:speak", { convoId, level: myVoiceLevel });
          }
        } else {
          myVoiceLevel = 0;
        }

        if (myRig) {
          myRig.root.position.y = Math.sin(t) * 0.025;
          myRig.mouth.scale.y = 1 + myVoiceLevel * 4.5;
          if (mode === "customize") myRig.root.rotation.y += 0.008;

          if (myEmote && Date.now() < myEmote.until) {
            if (myEmote.type === "wave") myRig.rightArmPivot.rotation.z = Math.sin(t * 5) * 0.8 + 2.4;
            if (myEmote.type === "laugh") myRig.headGroup.rotation.x = Math.sin(t * 7) * 0.25;
            if (myEmote.type === "nod") myRig.headGroup.rotation.x = Math.sin(t * 4) * 0.3;
            if (myEmote.type === "dance") {
              myRig.root.rotation.y = Math.sin(t * 3) * 0.5;
              myRig.leftArmPivot.rotation.z = Math.cos(t * 4) * 0.9 - 1.2;
              myRig.rightArmPivot.rotation.z = Math.sin(t * 4) * 0.9 + 1.2;
            }
          } else {
            myRig.rightArmPivot.rotation.z = 0.08;
            myRig.leftArmPivot.rotation.z = -0.08;
            myRig.headGroup.rotation.x = 0;
          }
        }

        if (peerRig) {
          peerRig.root.position.y = Math.sin(t + 1.4) * 0.025;
          peerRig.mouth.scale.y = 1 + peerVoiceLevel * 4.5;
          if (peerEmote && Date.now() < peerEmote.until) {
            if (peerEmote.type === "wave") peerRig.rightArmPivot.rotation.z = Math.sin(t * 5) * 0.8 + 2.4;
            if (peerEmote.type === "laugh") peerRig.headGroup.rotation.x = Math.sin(t * 7) * 0.25;
            if (peerEmote.type === "nod") peerRig.headGroup.rotation.x = Math.sin(t * 4) * 0.3;
            if (peerEmote.type === "dance") peerRig.root.rotation.y = -0.42 + Math.sin(t * 3) * 0.5;
          } else {
            peerRig.rightArmPivot.rotation.z = 0.08;
            peerRig.headGroup.rotation.x = 0;
          }
        }

        renderer.render(scene, camera);
      }
      animate();
      $("a3d-exit").onclick = () => {
        cancelAnimationFrame(animFrame);
        if (micStream) { micStream.getTracks().forEach(tr => tr.stop()); micStream = null; }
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

      modal.querySelectorAll("[data-skin]").forEach(b => { b.onclick = () => { myAvatarConfig.skin = b.dataset.skin; drawUI(); }; });
      modal.querySelectorAll("[data-hair]").forEach(b => { b.onclick = () => { myAvatarConfig.hairStyle = b.dataset.hair; drawUI(); }; });
      modal.querySelectorAll("[data-outfit]").forEach(b => { b.onclick = () => { myAvatarConfig.outfitColor = b.dataset.outfit; drawUI(); }; });
      modal.querySelectorAll("[data-acc]").forEach(b => { b.onclick = () => { myAvatarConfig.accessory = b.dataset.acc; drawUI(); }; });

      modal.querySelectorAll("[data-a3d-sc]").forEach(b => {
        b.onclick = () => {
          myAvatarConfig.scene = b.dataset.a3dSc;
          applySceneTheme(myAvatarConfig.scene);
          if (sock) sock.emit("avatar3d:scene", { convoId, scene: myAvatarConfig.scene });
          drawUI();
        };
      });

      modal.querySelectorAll("[data-emote]").forEach(b => {
        b.onclick = () => {
          const emote = b.dataset.emote;
          const label = b.dataset.label;
          myEmote = { type: emote, until: Date.now() + 2400 };
          showFloatingBubble("me", label);
          if (sock) sock.emit("avatar3d:emote", { convoId, emote, label });
        };
      });

      if ($("a3d-mic-btn")) {
        $("a3d-mic-btn").onclick = async () => {
          if (!micActive) {
            micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const src = ctx.createMediaStreamSource(micStream);
            micAnalyser = ctx.createAnalyser();
            micAnalyser.fftSize = 64;
            src.connect(micAnalyser);
            micActive = true;
          } else {
            micActive = false;
            if (micStream) { micStream.getTracks().forEach(tr => tr.stop()); micStream = null; }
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

     // Inject "🧍‍♂️ 3D" button directly next to "Auto VN" in the active DM composer pill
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
