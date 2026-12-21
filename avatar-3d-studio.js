(() => {
  const $ = id => document.getElementById(id);

  function ensureThreeJs() {
    if (window.THREE) return Promise.resolve(window.THREE);
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "/vendor/three.min.js";
      s.onload = () => (window.THREE ? resolve(window.THREE) : reject(new Error("3D engine unavailable")));
      s.onerror = () => reject(new Error("Failed to load /vendor/three.min.js"));
      document.head.appendChild(s);
    });
  }

  let myAvatarConfig = {
    skin: "#8d5524",
    hairStyle: "fade",
    hairColor: "#111827",
    outfitStyle: "bomber",
    outfitColor: "#4d5d43",
    accessory: "earbuds",
    scene: "studio"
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

  // Pixar-Style Expressive Sculpted Character Builder
  function buildExpressiveAvatar(THREE, cfg) {
    const root = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: cfg.skin || "#8d5524", roughness: 0.42, metalness: 0.04 });
    const jacketMat = new THREE.MeshStandardMaterial({ color: cfg.outfitColor || "#4d5d43", roughness: 0.55 });
    const innerMat = new THREE.MeshStandardMaterial({ color: "#e2e8f0", roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hairColor || "#111827", roughness: 0.62 });
    const irisMat = new THREE.MeshStandardMaterial({ color: "#2b1d14", roughness: 0.15 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.1 });
    const lipMat = new THREE.MeshStandardMaterial({ color: "#7f3f3b", roughness: 0.45 });

    // Layered Torso (Inner Hoodie/Sweater + Outer Jacket/Cultural Tunic)
    const innerTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.94, 24), innerMat);
    innerTorso.position.y = 0.94;
    root.add(innerTorso);

    const leftJacket = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.31, 0.92, 20, 1, false, 0.25, Math.PI * 0.85), jacketMat);
    leftJacket.position.y = 0.95;
    const rightJacket = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.31, 0.92, 20, 1, false, Math.PI * 0.9, Math.PI * 0.85), jacketMat);
    rightJacket.position.y = 0.95;
    root.add(leftJacket, rightJacket);

    // Collar / Hoodie Rim
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.055, 12, 24), innerMat);
    collar.rotation.x = Math.PI / 2.2;
    collar.position.set(0, 1.4, 0.02);
    root.add(collar);

    // Neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 16), skinMat);
    neck.position.y = 1.44;
    root.add(neck);

    // Expressive Head Group
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.72;
    root.add(headGroup);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 32, 32), skinMat);
    head.scale.set(0.95, 1.06, 0.96);
    headGroup.add(head);

    // Pixar Eyes (Sclera + Iris + Catchlight Sparkle + Animated Eyelids)
    function makeEye(xPos) {
      const eyeGrp = new THREE.Group();
      eyeGrp.position.set(xPos, 0.04, 0.26);
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.056, 18, 18), whiteMat);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.034, 16, 16), irisMat);
      iris.position.z = 0.032;
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 10), whiteMat);
      glint.position.set(0.012, 0.014, 0.058);
      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.059, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), skinMat);
      lid.scale.y = 0.15;
      eyeGrp.add(sclera, iris, glint, lid);
      return { eyeGrp, lid };
    }
    const leftEye = makeEye(-0.105);
    const rightEye = makeEye(0.105);
    headGroup.add(leftEye.eyeGrp, rightEye.eyeGrp);

    // Expressive Eyebrows
    const browGeo = new THREE.BoxGeometry(0.11, 0.022, 0.03);
    const leftBrow = new THREE.Mesh(browGeo, hairMat);
    leftBrow.position.set(-0.105, 0.125, 0.275);
    leftBrow.rotation.z = 0.06;
    const rightBrow = new THREE.Mesh(browGeo, hairMat);
    rightBrow.position.set(0.105, 0.125, 0.275);
    rightBrow.rotation.z = -0.06;
    headGroup.add(leftBrow, rightBrow);

    // Sculpted Nose
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.08, 14), skinMat);
    nose.position.set(0, -0.015, 0.305);
    nose.rotation.x = 0.25;
    headGroup.add(nose);

    // Expressive Smiling Mouth (Scales with voice & emotions)
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.016, 10, 20, Math.PI), lipMat);
    mouth.rotation.x = Math.PI;
    mouth.position.set(0, -0.105, 0.285);
    headGroup.add(mouth);

    // Cultural & Modern Hairstyles
    if (cfg.hairStyle === "afro") {
      const afro = new THREE.Mesh(new THREE.SphereGeometry(0.39, 28, 28), hairMat);
      afro.position.set(0, 0.12, -0.04);
      headGroup.add(afro);
    } else if (cfg.hairStyle === "curls") {
      for (let i = 0; i < 26; i++) {
        const ang = (i / 26) * Math.PI * 2;
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 14), hairMat);
        puff.position.set(Math.cos(ang) * 0.27, 0.16 + Math.sin(i * 1.7) * 0.14, Math.sin(ang) * 0.25 - 0.04);
        headGroup.add(puff);
      }
    } else if (cfg.hairStyle === "locs") {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.325, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
      headGroup.add(cap);
      for (let i = -4; i <= 4; i++) {
        const loc = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.46, 10), hairMat);
        loc.position.set(i * 0.072, -0.06, -0.22);
        headGroup.add(loc);
      }
    } else if (cfg.hairStyle === "gele") {
      const wrapMat = new THREE.MeshStandardMaterial({ color: "#f59e0b", roughness: 0.45 });
      const wrap1 = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.09, 16, 32), wrapMat);
      wrap1.rotation.x = Math.PI / 2.3;
      wrap1.position.set(0, 0.18, -0.02);
      const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.24, 0.22, 24), wrapMat);
      fan.position.set(0.04, 0.32, -0.06);
      fan.rotation.z = -0.18;
      headGroup.add(wrap1, fan);
    } else {
      // Textured Taper Fade
      const topHair = new THREE.Mesh(new THREE.SphereGeometry(0.325, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat);
      topHair.position.set(0, 0.03, -0.01);
      headGroup.add(topHair);
    }

    // Accessories (Wireless Earbuds, Shades, Crown)
    if (cfg.accessory === "earbuds") {
      const budL = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.012, 0.07, 10), whiteMat);
      budL.position.set(-0.305, -0.01, 0.03);
      const budR = budL.clone();
      budR.position.x = 0.305;
      headGroup.add(budL, budR);
    } else if (cfg.accessory === "shades") {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.085, 0.05), new THREE.MeshStandardMaterial({ color: "#090d16", metalness: 0.6 }));
      frame.position.set(0, 0.04, 0.305);
      headGroup.add(frame);
    } else if (cfg.accessory === "crown") {
      const goldMat = new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.78, roughness: 0.2 });
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.18, 0.13, 8), goldMat);
      crown.position.set(0, 0.36, 0);
      headGroup.add(crown);
    }

    // Articulated Arms + Hands (Capable of Holding Hands, Dancing & Waving)
    function makeArm(side) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.42, 1.34, 0);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.42, 14), jacketMat);
      sleeve.position.y = -0.2;
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.32, 14), skinMat);
      forearm.position.y = -0.52;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 14), skinMat);
      hand.position.y = -0.7;
      pivot.add(sleeve, forearm, hand);
      return pivot;
    }

    const leftArmPivot = makeArm(-1);
    const rightArmPivot = makeArm(1);
    root.add(leftArmPivot, rightArmPivot);

    return { root, headGroup, mouth, leftEye, rightEye, leftBrow, rightBrow, leftArmPivot, rightArmPivot };
  }
  const modal = document.createElement("div");
  modal.id = "a3d-lounge-modal";
  modal.style.cssText = "display:none;position:fixed;inset:0;z-index:4550;background:#050b12;color:#f8fafc;flex-direction:column;overflow:hidden;";
  document.body.appendChild(modal);

  async function openAvatar3DLounge(convoId, peerName = "Partner", peerUserId = "") {
    if (!convoId) convoId = trackedConvoId || "demo-dm-lounge";
    modal.style.display = "flex";
    modal.innerHTML = `<div style="margin:auto;font-size:14px;opacity:0.85;">🧍‍♂️ Entering 3D Avatar Lounge...</div>`;

    let THREE;
    try {
      THREE = await ensureThreeJs();
    } catch (err) {
      modal.innerHTML = `<div style="margin:auto;text-align:center;padding:20px;"><div style="color:#fca5a5;margin-bottom:12px;">${err.message}</div><button type="button" onclick="document.getElementById('a3d-lounge-modal').style.display='none'" class="xf-glass-btn active">Close</button></div>`;
      return;
    }

    try {
      const meRes = await origFetch("/api/avatar-3d/me", { headers: getAuthHeaders() });
      if (meRes.ok) {
        const d = await meRes.json();
        if (d.avatarConfig) myAvatarConfig = { ...myAvatarConfig, ...d.avatarConfig };
      }
    } catch (_) {}

    let mode = "lounge"; // 'lounge' | 'customize'
    let peerPresent = false;
    let peerConfig = { skin: "#e0ac69", hairStyle: "curls", hairColor: "#7c2d12", outfitColor: "#3b5998", accessory: "earbuds" };
    let activeAction = null; // { type: 'hold_hands' | 'dance_together' | 'wave' | 'laugh' | 'high_five', until }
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
        activeAction = { type: p.emote, until: Date.now() + (p.emote === "hold_hands" || p.emote === "dance_together" ? 8000 : 2800) };
        showFloatingBubble("peer", p.label || p.emote);
      });

      sock.off("avatar3d:peer_speak");
      sock.on("avatar3d:peer_speak", p => { peerVoiceLevel = Number(p.level || 0); });

      sock.off("avatar3d:peer_bubble");
      sock.on("avatar3d:peer_bubble", p => { showFloatingBubble("peer", p.text); });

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

    let scene, camera, renderer, myRig, peerRig, floorMesh, holoPanel1, holoPanel2;

    function showFloatingBubble(who, text) {
      const el = $(who === "me" ? "a3d-bubble-me" : "a3d-bubble-peer");
      if (!el) return;
      el.textContent = text;
      el.style.opacity = "1";
      clearTimeout(el._t);
      el._t = setTimeout(() => { el.style.opacity = "0"; }, 3400);
    }

    function applySceneTheme(sc) {
      if (!scene || !floorMesh) return;
      if (sc === "beach") {
        scene.background = new THREE.Color("#1e293b");
        scene.fog = new THREE.FogExp2("#1e293b", 0.08);
        floorMesh.material.color.set("#d97706");
      } else if (sc === "rooftop") {
        scene.background = new THREE.Color("#07131e");
        scene.fog = new THREE.FogExp2("#07131e", 0.09);
        floorMesh.material.color.set("#0f2942");
      } else {
        // Glass Tech Studio (Matches Reference Image Aesthetic)
        scene.background = new THREE.Color("#16212e");
        scene.fog = new THREE.FogExp2("#16212e", 0.075);
        floorMesh.material.color.set("#243242");
      }
    }

    function rebuildSceneAvatars() {
      if (!scene) return;
      if (myRig) scene.remove(myRig.root);
      if (peerRig) scene.remove(peerRig.root);

      myRig = buildExpressiveAvatar(THREE, myAvatarConfig);
      if (mode === "customize") {
        myRig.root.position.set(0, 0, 0.4);
        myRig.root.rotation.y = 0;
      } else {
        myRig.root.position.set(-0.68, 0, 0.25);
        myRig.root.rotation.y = 0.28;
      }
      scene.add(myRig.root);

      if (mode === "lounge") {
        peerRig = buildExpressiveAvatar(THREE, peerConfig);
        peerRig.root.position.set(0.68, 0, 0.25);
        peerRig.root.rotation.y = -0.28;
        scene.add(peerRig.root);
      }

      const statusBadge = $("a3d-peer-status");
      if (statusBadge) {
        statusBadge.textContent = peerPresent ? `🟢 ${peerName} Live in 3D` : `🧍‍♂️ 3D Studio with ${peerName}`;
      }
    }

    function drawUI() {
      cancelAnimationFrame(animFrame);

      modal.innerHTML = `
        <div style="padding:12px 14px;display:flex;align-items:center;justify-content:space-between;background:rgba(10,18,28,0.94);border-bottom:1px solid rgba(148,163,184,0.16);z-index:10;">
          <button type="button" id="a3d-exit" class="xf-glass-btn" style="padding:5px 11px;">‹ Exit 3D</button>
          <span id="a3d-peer-status" style="font-size:11.5px;font-weight:800;color:#38bdf8;">
            ${mode === "customize" ? "🎨 Customize Your 3D Avatar" : (peerPresent ? `🟢 ${peerName} Live` : `🧍‍♂️ 3D Lounge with ${peerName}`)}
          </span>
          <button type="button" id="a3d-toggle-studio" class="xf-glass-btn active" style="padding:5px 11px;font-size:11.5px;">
            ${mode === "lounge" ? "🎨 Edit Avatar" : "✅ Save & Enter"}
          </button>
        </div>

        <div style="position:relative;flex:1;overflow:hidden;">
          <canvas id="a3d-canvas" style="width:100%;height:100%;display:block;"></canvas>

          <div id="a3d-bubble-me" style="position:absolute;left:14%;top:18%;padding:8px 13px;border-radius:16px;background:rgba(56,189,248,0.92);color:#040b12;font-weight:850;font-size:12.5px;opacity:0;transition:opacity 0.25s;pointer-events:none;max-width:165px;"></div>
          <div id="a3d-bubble-peer" style="position:absolute;right:14%;top:18%;padding:8px 13px;border-radius:16px;background:rgba(168,85,247,0.92);color:#fff;font-weight:850;font-size:12.5px;opacity:0;transition:opacity 0.25s;pointer-events:none;max-width:165px;"></div>

          ${mode === "lounge" ? `
            <div style="position:absolute;top:12px;left:12px;display:flex;gap:6px;">
              ${["studio", "rooftop", "beach"].map(sc => `
                <button type="button" class="uh-chip ${myAvatarConfig.scene === sc ? "active" : ""}" data-a3d-sc="${sc}" style="padding:4px 10px;font-size:11px;">
                  ${sc === "studio" ? "🏢 Tech Studio" : sc === "rooftop" ? "🌃 Rooftop" : "🌅 Sunset"}
                </button>
              `).join("")}
            </div>
          ` : ""}
        </div>

        ${mode === "customize" ? `
          <div style="padding:14px 16px calc(20px + env(safe-area-inset-bottom));background:rgba(9,19,30,0.98);border-top:1px solid rgba(148,163,184,0.18);display:flex;flex-direction:column;gap:11px;z-index:10;">
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <span style="font-size:11.5px;font-weight:800;opacity:0.75;">COMPLEXION</span>
              <div style="display:flex;gap:8px;">
                ${["#f3cfb3", "#e0ac69", "#c68642", "#8d5524", "#523015"].map(c => `
                  <button type="button" data-skin="${c}" style="width:26px;height:26px;border-radius:50%;background:${c};border:${myAvatarConfig.skin === c ? "2px solid #fff" : "1px solid rgba(255,255,255,0.2)"};cursor:pointer;"></button>
                `).join("")}
              </div>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;">
              <span style="font-size:11.5px;font-weight:800;opacity:0.75;">CULTURAL HAIR</span>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                ${["fade", "afro", "curls", "locs", "gele"].map(h => `
                  <button type="button" class="uh-chip ${myAvatarConfig.hairStyle === h ? "active" : ""}" data-hair="${h}" style="padding:4px 9px;font-size:11px;text-transform:capitalize;">${h}</button>
                `).join("")}
              </div>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;">
              <span style="font-size:11.5px;font-weight:800;opacity:0.75;">OUTFIT COLOR</span>
              <div style="display:flex;gap:8px;">
                ${["#4d5d43", "#3b5998", "#38bdf8", "#a855f7", "#f59e0b"].map(c => `
                  <button type="button" data-outfit="${c}" style="width:26px;height:26px;border-radius:50%;background:${c};border:${myAvatarConfig.outfitColor === c ? "2px solid #fff" : "1px solid rgba(255,255,255,0.2)"};cursor:pointer;"></button>
                `).join("")}
              </div>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;">
              <span style="font-size:11.5px;font-weight:800;opacity:0.75;">ACCESSORY</span>
              <div style="display:flex;gap:6px;">
                ${["earbuds", "shades", "crown", "none"].map(acc => `
                  <button type="button" class="uh-chip ${myAvatarConfig.accessory === acc ? "active" : ""}" data-acc="${acc}" style="padding:4px 10px;font-size:11px;text-transform:capitalize;">${acc}</button>
                `).join("")}
              </div>
            </div>
          </div>
        ` : `
          <div style="padding:10px 14px calc(16px + env(safe-area-inset-bottom));background:rgba(9,19,30,0.98);border-top:1px solid rgba(148,163,184,0.18);display:flex;flex-direction:column;gap:9px;z-index:10;">
            <div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;">
              ${(window.A3D_ACTIVITIES || [
                { id: "hold_hands", icon: "🤝", label: "Hold Hands", dur: 12000 },
                { id: "dance_together", icon: "💃", label: "Dance Together", dur: 12000 },
                { id: "wave", icon: "👋", label: "Wave", dur: 3000 },
                { id: "laugh", icon: "😂", label: "Laugh", dur: 3200 }
              ]).map(a => `
                <button type="button" class="uh-chip" data-emote="${a.id}" data-label="${a.icon} ${a.label}" data-dur="${a.dur}" style="padding:5px 10px;font-size:11px;white-space:nowrap;flex-shrink:0;">
                  ${a.icon} ${a.label}
                </button>
              `).join("")}
              <button type="button" id="a3d-mic-btn" class="xf-glass-btn ${micActive ? "active" : ""}" style="padding:5px 10px;font-size:11px;flex-shrink:0;">${micActive ? "🎙️ Lip-Sync On" : "🔇 Mic Off"}</button>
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
      camera = new THREE.PerspectiveCamera(40, canvas.clientWidth / Math.max(1, canvas.clientHeight), 0.1, 100);
      camera.position.set(0, 1.52, 3.35);
      camera.lookAt(0, 1.25, 0);

      renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      renderer.setSize(canvas.clientWidth, canvas.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85);
      const keyLight = new THREE.DirectionalLight(0xffedd5, 1.15);
      keyLight.position.set(1.8, 3.6, 3.2);
      const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.75);
      rimLight.position.set(-2.5, 2.8, -2.5);
      scene.add(hemiLight, keyLight, rimLight);

      floorMesh = new THREE.Mesh(
        new THREE.CircleGeometry(4.5, 48),
        new THREE.MeshStandardMaterial({ color: "#243242", roughness: 0.55 })
      );
      floorMesh.rotation.x = -Math.PI / 2;
      scene.add(floorMesh);

      applySceneTheme(myAvatarConfig.scene);
      if (window.buildA3DWorldProps) {
        if (window.__a3dProps) scene.remove(window.__a3dProps);
        window.__a3dProps = window.buildA3DWorldProps(THREE, scene, myAvatarConfig.scene);
      }
      rebuildSceneAvatars();
      const timeArr = new Uint8Array(64);
      function animate() {
        animFrame = requestAnimationFrame(animate);
        const now = Date.now();
        const t = now * 0.003;

        if (micActive && micAnalyser) {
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
          if (sock) sock.emit("avatar3d:scene", { convoId, scene: myAvatarConfig.scene });
          drawUI();
        };
      });

      modal.querySelectorAll("[data-emote]").forEach(b => {
        b.onclick = () => {
          const emote = b.dataset.emote;
          const label = b.dataset.label;
          const dur = Number(b.dataset.dur || 3500);
          activeAction = { type: emote, until: Date.now() + dur };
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
