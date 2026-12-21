(() => {
  const $ = id => document.getElementById(id);

  const PRESET_HUMANOIDS = [
    { id: "amara", label: "👩🏾 Amara (Stylized 3D)", url: "/api/avatar-3d/preset/amara" },
    { id: "marcus", label: "🧑🏽 Marcus (3D Rig)", url: "/api/avatar-3d/preset/marcus" },
    { id: "cyber", label: "🤖 Neo (Expressive)", url: "/api/avatar-3d/preset/cyber" }
  ];

  let myAvatarConfig = {
    glbUrl: PRESET_HUMANOIDS[0].url,
    skinTint: "",
    outfitTint: "",
    scene: "restaurant"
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

  let engineCache = null;
  async function loadGltfEngine() {
    if (engineCache) return engineCache;
    const [THREE, loaderMod] = await Promise.all([
      import("three"),
      import("three/addons/loaders/GLTFLoader.js")
    ]);
    engineCache = { THREE, GLTFLoader: loaderMod.GLTFLoader };
    return engineCache;
  }

  function applyHumanoidTints(THREE, model, cfg) {
    if (!model) return;
    model.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const matName = (obj.material.name || obj.name || "").toLowerCase();
      if (cfg.skinTint && (matName.includes("skin") || matName.includes("body") || matName.includes("head"))) {
        obj.material = obj.material.clone();
        obj.material.color = new THREE.Color(cfg.skinTint);
      } else if (cfg.outfitTint && (matName.includes("cloth") || matName.includes("shirt") || matName.includes("jacket") || matName.includes("suit") || matName.includes("alpha_surface"))) {
        obj.material = obj.material.clone();
        obj.material.color = new THREE.Color(cfg.outfitTint);
      }
    });
  }

  function loadRiggedHumanoid(THREE, GLTFLoader, cfg) {
    const url = cfg?.glbUrl || PRESET_HUMANOIDS[0].url;
    return new Promise((resolve, reject) => {
      const loader = new GLTFLoader();
      loader.load(
        url,
        (gltf) => {
          const model = gltf.scene;
          const bones = {};
          const morphMeshes = [];

          model.traverse((obj) => {
            if (obj.isMesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
              if (obj.morphTargetDictionary && obj.morphTargetInfluences) {
                morphMeshes.push(obj);
              }
            }
            if (obj.isBone) {
              bones[obj.name] = obj;
            }
          });

          applyHumanoidTints(THREE, model, cfg);

                   // Normalize height to 1.65m and center X, Y, Z cleanly on floor y=0
          model.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(model);
          const size = new THREE.Vector3();
          box.getSize(size);
          if (size.y > 0) {
            const scale = 1.6 / size.y;
            model.scale.setScalar(scale);
          }

          model.updateMatrixWorld(true);
          const pivot = new THREE.Group();
          const box2 = new THREE.Box3().setFromObject(model);
          const center2 = new THREE.Vector3();
          box2.getCenter(center2);
          model.position.set(-center2.x, -box2.min.y, -center2.z);
          if (url.includes("marcus")) model.rotation.y = Math.PI;
          pivot.add(model);


          const mixer = gltf.animations?.length ? new THREE.AnimationMixer(model) : null;
          if (mixer && gltf.animations[0]) {
            const action = mixer.clipAction(gltf.animations[0]);
            action.timeScale = 0.65;
            action.play();
          }

          resolve({ root: pivot, bones, morphMeshes, mixer });

        },
        undefined,
        (err) => reject(err)
      );
    });
  }

  function animateHumanoidBones(rig, { isMe, activeAction, now, t, mode, voiceLevel }) {
    if (!rig || !rig.root) return;
    const b = rig.bones || {};
    const act = activeAction && now < activeAction.until ? activeAction.type : null;

    (rig.morphMeshes || []).forEach((mesh) => {
      const dict = mesh.morphTargetDictionary;
      const inf = mesh.morphTargetInfluences;
      if (!dict || !inf) return;
      if (dict.mouthOpen !== undefined) inf[dict.mouthOpen] = Math.min(0.85, voiceLevel * 1.4);
      if (dict.jawOpen !== undefined) inf[dict.jawOpen] = Math.min(0.75, voiceLevel * 1.2);
      if (dict.mouthSmile !== undefined) inf[dict.mouthSmile] = act === "laugh" ? 0.95 : 0.45;
    });

    const rArm = b.RightArm || b.mixamorigRightArm;
    const rForeArm = b.RightForeArm || b.mixamorigRightForeArm;
    const lArm = b.LeftArm || b.mixamorigLeftArm;
    const lForeArm = b.LeftForeArm || b.mixamorigLeftForeArm;
    const head = b.Head || b.mixamorigHead;

    if (mode === "customize") {
      rig.root.position.x = 0;
      rig.root.position.z = 0.25;
      rig.root.rotation.y += 0.008;
      return;
    }

    const side = isMe ? -1 : 1;

    if (act === "hold_hands") {
      rig.root.position.x = side * 0.34;
      rig.root.position.z = 0.28;
      rig.root.rotation.y = isMe ? 0.55 : -0.55;
      if (isMe && rArm) { rArm.rotation.set(-0.55, 0.2, -0.55); if (rForeArm) rForeArm.rotation.set(-0.35, 0, 0); }
      if (!isMe && lArm) { lArm.rotation.set(-0.55, -0.2, 0.55); if (lForeArm) lForeArm.rotation.set(-0.35, 0, 0); }
      if (head) head.rotation.y = isMe ? 0.25 : -0.25;
    } else if (act === "hug") {
      rig.root.position.x = side * 0.2;
      rig.root.position.z = 0.32;
      rig.root.rotation.y = isMe ? 0.95 : -0.95;
      if (rArm) rArm.rotation.set(-0.9, 0.4, -0.4);
      if (lArm) lArm.rotation.set(-0.9, -0.4, 0.4);
    } else if (act === "dance_together") {
      const sway = Math.sin(t * 2.5) * 0.22;
      rig.root.position.x = side * 0.48 + sway;
      rig.root.rotation.y = (isMe ? 0.35 : -0.35) + Math.sin(t * 1.25) * 0.28;
      if (rArm) rArm.rotation.set(-0.6, 0, -0.4 + Math.sin(t * 2.5) * 0.45);
      if (lArm) lArm.rotation.set(-0.6, 0, 0.4 - Math.cos(t * 2.5) * 0.45);
    } else if (act === "wave") {
      rig.root.position.x = side * 0.55;
      rig.root.rotation.y = isMe ? 0.28 : -0.28;
      if (isMe && rArm) { rArm.rotation.set(-0.2, 0, 0.9); if (rForeArm) rForeArm.rotation.z = Math.sin(t * 6) * 0.45; }
    } else {
      rig.root.position.x = side * 0.55;
      rig.root.position.z = 0.22;
      rig.root.rotation.y = isMe ? 0.28 : -0.28;
    }
  }
  const modal = document.createElement("div");
  modal.id = "a3d-lounge-modal";
  modal.style.cssText = "display:none;position:fixed;inset:0;z-index:4550;background:#050b12;color:#f8fafc;flex-direction:column;overflow:hidden;";
  document.body.appendChild(modal);

  async function openAvatar3DLounge(convoId, peerName = "Partner", peerUserId = "") {
    if (!convoId) convoId = trackedConvoId || "demo-dm-lounge";
    modal.style.display = "flex";
    modal.innerHTML = `<div style="margin:auto;text-align:center;font-size:14px;opacity:0.85;">✨ Loading Sculpted 3D Humanoids...</div>`;

    let THREE, GLTFLoader;
    try {
      const eng = await loadGltfEngine();
      THREE = eng.THREE;
      GLTFLoader = eng.GLTFLoader;
    } catch (err) {
      modal.innerHTML = `<div style="margin:auto;text-align:center;padding:20px;"><div style="color:#fca5a5;margin-bottom:12px;">${err.message}</div><button type="button" onclick="document.getElementById('a3d-lounge-modal').style.display='none'" class="xf-glass-btn active">Close</button></div>`;
      return;
    }

    try {
      const meRes = await origFetch("/api/avatar-3d/me", { headers: getAuthHeaders() });
      if (meRes.ok) {
        const d = await meRes.json();
        if (d.avatarConfig?.glbUrl) myAvatarConfig = { ...myAvatarConfig, ...d.avatarConfig };
      }
    } catch (_) {}

    let mode = "lounge"; // 'lounge' | 'customize'
    let peerPresent = false;
    let peerConfig = { glbUrl: PRESET_HUMANOIDS[1].url };
    let activeAction = null;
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
        if (p.avatarConfig?.glbUrl) peerConfig = p.avatarConfig;
        sock.emit("avatar3d:sync_state", { convoId, avatarConfig: myAvatarConfig });
        if (mode === "lounge") rebuildAvatars();
      });
      sock.off("avatar3d:peer_state");
      sock.on("avatar3d:peer_state", p => {
        peerPresent = true;
        if (p.avatarConfig?.glbUrl) peerConfig = p.avatarConfig;
        if (mode === "lounge") rebuildAvatars();
      });
      sock.off("avatar3d:peer_emote");
      sock.on("avatar3d:peer_emote", p => {
        activeAction = { type: p.emote, until: Date.now() + 9000 };
        showFloatingBubble("peer", p.label || p.emote);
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
      el._t = setTimeout(() => { el.style.opacity = "0"; }, 3400);
    }

    async function rebuildAvatars() {
      if (!scene) return;
      if (myRig?.root) scene.remove(myRig.root);
      if (peerRig?.root) scene.remove(peerRig.root);

      myRig = await loadRiggedHumanoid(THREE, GLTFLoader, myAvatarConfig);
      scene.add(myRig.root);

      if (mode === "lounge") {
        peerRig = await loadRiggedHumanoid(THREE, GLTFLoader, peerConfig);
        scene.add(peerRig.root);
      }
    }

    async function drawUI() {
      cancelAnimationFrame(animFrame);

      modal.innerHTML = `
        <div style="padding:12px 14px;display:flex;align-items:center;justify-content:space-between;background:rgba(10,18,28,0.94);border-bottom:1px solid rgba(148,163,184,0.16);z-index:10;">
          <button type="button" id="a3d-exit" class="xf-glass-btn" style="padding:5px 11px;">‹ Exit 3D</button>
          <span style="font-size:11.5px;font-weight:800;color:#38bdf8;">
            ${mode === "customize" ? "✨ Customize 3D Avatar" : (peerPresent ? `🟢 ${peerName} Live in 3D` : `🧍‍♂️ 3D World with ${peerName}`)}
          </span>
          <button type="button" id="a3d-toggle-studio" class="xf-glass-btn active" style="padding:5px 11px;font-size:11.5px;background:linear-gradient(135deg,#8b5cf6,#38bdf8);border:0;">
            ${mode === "lounge" ? "✨ Customize Avatar" : "✅ Save & Enter"}
          </button>
        </div>

        <div style="position:relative;flex:1;overflow:hidden;">
          <canvas id="a3d-canvas" style="width:100%;height:100%;display:block;"></canvas>
          <div id="a3d-bubble-me" style="position:absolute;left:12%;top:16%;padding:8px 13px;border-radius:16px;background:rgba(56,189,248,0.92);color:#040b12;font-weight:850;font-size:12.5px;opacity:0;transition:opacity 0.25s;pointer-events:none;max-width:165px;"></div>
          <div id="a3d-bubble-peer" style="position:absolute;right:12%;top:16%;padding:8px 13px;border-radius:16px;background:rgba(168,85,247,0.92);color:#fff;font-weight:850;font-size:12.5px;opacity:0;transition:opacity 0.25s;pointer-events:none;max-width:165px;"></div>

          ${mode === "lounge" ? `
            <div style="position:absolute;top:12px;left:12px;right:12px;display:flex;gap:6px;overflow-x:auto;">
              ${Object.values(window.A3D_WORLDS || {}).map(w => `
                <button type="button" class="uh-chip ${myAvatarConfig.scene === w.id ? "active" : ""}" data-a3d-sc="${w.id}" style="padding:4px 10px;font-size:11px;white-space:nowrap;flex-shrink:0;">
                  ${w.icon} ${w.name}
                </button>
              `).join("")}
            </div>
          ` : ""}
        </div>

        ${mode === "customize" ? `
          <div style="padding:14px 16px calc(20px + env(safe-area-inset-bottom));background:rgba(9,19,30,0.98);border-top:1px solid rgba(148,163,184,0.18);display:flex;flex-direction:column;gap:11px;z-index:10;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <span style="font-size:11px;font-weight:800;opacity:0.75;">HUMANOID</span>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${PRESET_HUMANOIDS.map(p => `
                  <button type="button" class="uh-chip ${myAvatarConfig.glbUrl === p.url ? "active" : ""}" data-glb-preset="${p.url}" style="padding:5px 10px;font-size:11px;">${p.label}</button>
                `).join("")}
              </div>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <span style="font-size:11px;font-weight:800;opacity:0.75;">OUTFIT TINT</span>
              <div style="display:flex;gap:8px;">
                ${["", "#38bdf8", "#a855f7", "#10b981", "#f59e0b", "#ef4444"].map(c => `
                  <button type="button" data-outfit-tint="${c}" style="width:26px;height:26px;border-radius:50%;background:${c || "#94a3b8"};border:${myAvatarConfig.outfitTint === c ? "2px solid #fff" : "1px solid rgba(255,255,255,0.2)"};cursor:pointer;"></button>
                `).join("")}
              </div>
            </div>
            <div style="display:flex;gap:8px;">
              <input id="a3d-custom-glb" class="field-input" placeholder="Or paste any custom .GLB avatar URL..." style="flex:1;background:rgba(255,255,255,0.08);color:#fff;font-size:12px;">
              <button type="button" id="a3d-apply-glb" class="xf-glass-btn active" style="padding:6px 12px;font-size:11.5px;">Load</button>
            </div>
          </div>
        ` : `
          <div style="padding:10px 14px calc(16px + env(safe-area-inset-bottom));background:rgba(9,19,30,0.98);border-top:1px solid rgba(148,163,184,0.18);display:flex;flex-direction:column;gap:8px;z-index:10;">
            <div style="display:flex;gap:6px;overflow-x:auto;">
              ${(window.A3D_ACTIVITIES || []).map(a => `
                <button type="button" class="uh-chip" data-emote="${a.id}" data-label="${a.icon} ${a.label}" data-dur="${a.dur}" style="padding:5px 10px;font-size:11px;white-space:nowrap;flex-shrink:0;">
                  ${a.icon} ${a.label}
                </button>
              `).join("")}
              <button type="button" id="a3d-mic-btn" class="xf-glass-btn ${micActive ? "active" : ""}" style="padding:5px 10px;font-size:11px;flex-shrink:0;">${micActive ? "🎙️ Lip-Sync On" : "🔇 Mic Off"}</button>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <input id="a3d-chat-inp" class="field-input" placeholder="Speak in 3D bubble..." style="flex:1;border-radius:999px;padding:8px 13px;background:rgba(255,255,255,0.08);color:#fff;font-size:13px;">
              <button type="button" id="a3d-chat-send" class="xf-glass-btn active" style="padding:8px 15px;">Send</button>
            </div>
          </div>
        `}
      `;

            const canvas = $("a3d-canvas");
      const wrap = canvas.parentElement;
      const getDims = () => ({
        w: Math.max(300, wrap?.clientWidth || window.innerWidth),
        h: Math.max(360, wrap?.clientHeight || Math.round(window.innerHeight * 0.68))
      });
      const initDims = getDims();

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(58, initDims.w / initDims.h, 0.1, 100);
      let camAngle = 0;
      let camRadius = mode === "customize" ? 4.2 : 5.4;
      let camHeight = 1.25;

      function updateCameraOrbit() {
        camera.position.set(
          Math.sin(camAngle) * camRadius,
          camHeight,
          Math.cos(camAngle) * camRadius
        );
        camera.lookAt(0, 1.05, 0);
      }
      updateCameraOrbit();

      let dragStartX = null;
      canvas.onpointerdown = e => { dragStartX = e.clientX; };
      canvas.onpointermove = e => {
        if (dragStartX === null) return;
        const dx = e.clientX - dragStartX;
        dragStartX = e.clientX;
        camAngle -= dx * 0.01;
        updateCameraOrbit();
      };
      canvas.onpointerup = () => { dragStartX = null; };
      canvas.onpointercancel = () => { dragStartX = null; };

      renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      renderer.setSize(initDims.w, initDims.h, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.25;

      const syncViewport = () => {
        const d = getDims();
        camera.aspect = d.w / d.h;
        camera.updateProjectionMatrix();
        renderer.setSize(d.w, d.h, false);
      };
      setTimeout(syncViewport, 80);
      window.addEventListener("resize", syncViewport);


      const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 1.1);
      const keyLight = new THREE.DirectionalLight(0xffedd5, 1.5);
      keyLight.position.set(1.6, 3.4, 3.2);
      const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
      rimLight.position.set(-2.4, 2.6, -2.2);
      scene.add(hemiLight, keyLight, rimLight);

      floorMesh = new THREE.Mesh(
        new THREE.CircleGeometry(5, 48),
        new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.55 })
      );
      floorMesh.rotation.x = -Math.PI / 2;
      scene.add(floorMesh);

      if (window.buildA3DWorldProps) {
        window.buildA3DWorldProps(THREE, scene, myAvatarConfig.scene);
      }

      try {
        await rebuildAvatars();
      } catch (_) {
        showFloatingBubble("me", "Loading 3D model...");
      }

      const timeArr = new Uint8Array(64);
      let prevTime = performance.now();
      function animate() {
        animFrame = requestAnimationFrame(animate);
        const now = Date.now();
        const dt = (performance.now() - prevTime) / 1000;
        prevTime = performance.now();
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

        if (myRig?.mixer) myRig.mixer.update(dt);
        if (peerRig?.mixer) peerRig.mixer.update(dt);

        animateHumanoidBones(myRig, { isMe: true, activeAction, now, t, mode, voiceLevel: myVoiceLevel });
        animateHumanoidBones(peerRig, { isMe: false, activeAction, now, t, mode, voiceLevel: peerVoiceLevel });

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

      modal.querySelectorAll("[data-glb-preset]").forEach(b => {
        b.onclick = () => { myAvatarConfig.glbUrl = b.dataset.glbPreset; drawUI(); };
      });
      modal.querySelectorAll("[data-outfit-tint]").forEach(b => {
        b.onclick = () => { myAvatarConfig.outfitTint = b.dataset.outfitTint; drawUI(); };
      });
      if ($("a3d-apply-glb")) {
        $("a3d-apply-glb").onclick = () => {
          const val = $("a3d-custom-glb")?.value?.trim();
          if (val) { myAvatarConfig.glbUrl = val; drawUI(); }
        };
      }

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
          const dur = Number(b.dataset.dur || 6000);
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
