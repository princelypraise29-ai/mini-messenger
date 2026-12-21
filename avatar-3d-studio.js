(() => {
  const $ = id => document.getElementById(id);

  // Sample realistic rigged humanoid GLB avatars (Three.js official rigged humanoids) + Ready Player Me support
    const RPM_BASE = ["https://models", "readyplayer", "me"].join(".");
  const GH_THREE = ["https://raw", "githubusercontent", "com", "mrdoob", "three.js", "dev", "examples", "models", "gltf"].join("/");
  const PRESET_HUMANOIDS = [
    { id: "male_studio", label: "🧑🏽 Marcus", url: `${GH_THREE}/Soldier.glb` },
    { id: "female_studio", label: "👩🏾 Amara", url: `${GH_THREE}/Xbot.glb` },
    { id: "rpm_default", label: "✨ Custom RPM", url: `${RPM_BASE}/64bfa15f0e72c63d7c3934a6.glb` }
  ];


  let myAvatarConfig = {
    glbUrl: PRESET_HUMANOIDS[0].url,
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

    function buildSafetyHumanoid(THREE, skinHex = "#8d5524", outfitHex = "#38bdf8") {
    const root = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.45 });
    const clothMat = new THREE.MeshStandardMaterial({ color: outfitHex, roughness: 0.55 });
    const hairMat = new THREE.MeshStandardMaterial({ color: "#111827", roughness: 0.65 });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.72, 24), clothMat);
    torso.position.y = 0.96;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 28, 28), skinMat);
    head.position.y = 1.54;
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.218, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat);
    hair.position.y = 1.56;
    const lLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.62, 16), new THREE.MeshStandardMaterial({ color: "#1e293b" }));
    lLeg.position.set(-0.11, 0.31, 0);
    const rLeg = lLeg.clone();
    rLeg.position.x = 0.11;
    const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.56, 16), skinMat);
    lArm.position.set(-0.31, 1.02, 0);
    lArm.rotation.z = 0.12;
    const rArm = lArm.clone();
    rArm.position.x = 0.31;
    rArm.rotation.z = -0.12;
    root.add(torso, head, hair, lLeg, rLeg, lArm, rArm);
    return { root, bones: { Head: head, LeftArm: lArm, RightArm: rArm }, morphMeshes: [], mixer: null };
  }

  function loadRiggedHumanoid(THREE, GLTFLoader, url, fallbackSkin = "#8d5524", fallbackCloth = "#38bdf8") {
    return new Promise((resolve) => {
      let settled = false;
      const done = (rig) => { if (!settled) { settled = true; resolve(rig); } };
      setTimeout(() => done(buildSafetyHumanoid(THREE, fallbackSkin, fallbackCloth)), 4500);

      try {
        const loader = new GLTFLoader();
        loader.setCrossOrigin("anonymous");
        loader.load(
          url,
          (gltf) => {
            const model = gltf.scene;
            const bones = {};
            const morphMeshes = [];
            model.traverse((obj) => {
              if (obj.isMesh && obj.morphTargetDictionary && obj.morphTargetInfluences) morphMeshes.push(obj);
              if (obj.isBone) bones[obj.name] = obj;
            });
            const box = new THREE.Box3().setFromObject(model);
            const size = new THREE.Vector3();
            box.getSize(size);
            if (size.y > 0) model.scale.setScalar(1.72 / size.y);
            const mixer = gltf.animations?.length ? new THREE.AnimationMixer(model) : null;
            if (mixer && gltf.animations[0]) mixer.clipAction(gltf.animations[0]).play();
            done({ root: model, bones, morphMeshes, mixer });
          },
          undefined,
          () => done(buildSafetyHumanoid(THREE, fallbackSkin, fallbackCloth))
        );
      } catch (_) {
        done(buildSafetyHumanoid(THREE, fallbackSkin, fallbackCloth));
      }
    });
  }

  // Drive real humanoid skeleton bones & facial morph targets (lip-sync, smile, hold hands, dance)
  function animateHumanoidBones(rig, { isMe, activeAction, now, t, mode, voiceLevel }) {
    if (!rig || !rig.root) return;
    const b = rig.bones || {};
    const act = activeAction && now < activeAction.until ? activeAction.type : null;

    // 1. Facial Blendshapes (ARKit / ReadyPlayerMe morph targets for realistic smile & lip-sync)
    (rig.morphMeshes || []).forEach((mesh) => {
      const dict = mesh.morphTargetDictionary;
      const inf = mesh.morphTargetInfluences;
      if (!dict || !inf) return;
      if (dict.mouthOpen !== undefined) inf[dict.mouthOpen] = Math.min(0.85, voiceLevel * 1.4);
      if (dict.jawOpen !== undefined) inf[dict.jawOpen] = Math.min(0.75, voiceLevel * 1.2);
      if (dict.mouthSmile !== undefined) inf[dict.mouthSmile] = act === "laugh" ? 0.95 : 0.42;
      if (dict.eyeBlinkLeft !== undefined) {
        const blink = Math.sin(t * 0.9) > 0.985 ? 1 : 0;
        inf[dict.eyeBlinkLeft] = blink;
        if (dict.eyeBlinkRight !== undefined) inf[dict.eyeBlinkRight] = blink;
      }
    });

    // Helper to locate standard Mixamo / ReadyPlayerMe / VRM bone names
    const rArm = b.RightArm || b.mixamorigRightArm;
    const rForeArm = b.RightForeArm || b.mixamorigRightForeArm;
    const lArm = b.LeftArm || b.mixamorigLeftArm;
    const lForeArm = b.LeftForeArm || b.mixamorigLeftForeArm;
    const head = b.Head || b.mixamorigHead;
    const spine = b.Spine1 || b.mixamorigSpine1 || b.Spine;

    // Reset natural relaxed stance
    if (rArm) rArm.rotation.set(0.12, 0, -1.18);
    if (lArm) lArm.rotation.set(0.12, 0, 1.18);
    if (rForeArm) rForeArm.rotation.set(0, 0, 0);
    if (lForeArm) lForeArm.rotation.set(0, 0, 0);
    if (head) head.rotation.set(Math.sin(t * 0.8) * 0.04, Math.cos(t * 0.5) * 0.05, 0);
    if (spine) spine.rotation.set(0, 0, Math.sin(t * 0.9) * 0.02);

    if (mode === "customize") {
      rig.root.position.set(0, 0, 0.35);
      rig.root.rotation.y += 0.006;
      return;
    }

    const side = isMe ? -1 : 1;

    if (act === "hold_hands") {
      // Both sculpted avatars step close together and reach inner hands together
      rig.root.position.set(side * 0.32, 0, 0.35);
      rig.root.rotation.y = isMe ? 0.55 : -0.55;
      if (isMe && rArm) { rArm.rotation.set(-0.55, 0.2, -0.55); if (rForeArm) rForeArm.rotation.set(-0.35, 0, 0); }
      if (!isMe && lArm) { lArm.rotation.set(-0.55, -0.2, 0.55); if (lForeArm) lForeArm.rotation.set(-0.35, 0, 0); }
      if (head) head.rotation.y = isMe ? 0.28 : -0.28;
    } else if (act === "hug") {
      rig.root.position.set(side * 0.18, 0, 0.38);
      rig.root.rotation.y = isMe ? 0.95 : -0.95;
      if (rArm) rArm.rotation.set(-0.9, 0.4, -0.4);
      if (lArm) lArm.rotation.set(-0.9, -0.4, 0.4);
    } else if (act === "dance_together") {
      const sway = Math.sin(t * 2.5) * 0.22;
      rig.root.position.set(side * 0.48 + sway, Math.abs(Math.sin(t * 2.5)) * 0.05, 0.32);
      rig.root.rotation.y = (isMe ? 0.35 : -0.35) + Math.sin(t * 1.25) * 0.28;
      if (rArm) rArm.rotation.set(-0.6, 0, -0.4 + Math.sin(t * 2.5) * 0.45);
      if (lArm) lArm.rotation.set(-0.6, 0, 0.4 - Math.cos(t * 2.5) * 0.45);
    } else if (act === "wave") {
      rig.root.position.set(side * 0.52, 0, 0.3);
      rig.root.rotation.y = isMe ? 0.25 : -0.25;
      if (isMe && rArm) { rArm.rotation.set(-0.2, 0, 0.9); if (rForeArm) rForeArm.rotation.z = Math.sin(t * 6) * 0.45; }
    } else {
      rig.root.position.set(side * 0.52, 0, 0.3);
      rig.root.rotation.y = isMe ? 0.24 : -0.24;
    }
  }
  const modal = document.createElement("div");
  modal.id = "a3d-lounge-modal";
  modal.style.cssText = "display:none;position:fixed;inset:0;z-index:4550;background:#050b12;color:#f8fafc;flex-direction:column;overflow:hidden;";
  document.body.appendChild(modal);

  async function openAvatar3DLounge(convoId, peerName = "Partner", peerUserId = "") {
    if (!convoId) convoId = trackedConvoId || "demo-dm-lounge";
    modal.style.display = "flex";
    modal.innerHTML = `<div style="margin:auto;text-align:center;font-size:14px;opacity:0.85;">✨ Loading Pixar-Grade 3D Humanoids...</div>`;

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

    let mode = "lounge"; // 'lounge' | 'customize' | 'rpm_creator'
    let peerPresent = false;
    let peerGlbUrl = PRESET_HUMANOIDS[1].url;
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
        if (p.avatarConfig?.glbUrl) peerGlbUrl = p.avatarConfig.glbUrl;
        sock.emit("avatar3d:sync_state", { convoId, avatarConfig: myAvatarConfig });
        if (mode === "lounge") rebuildAvatars();
      });
      sock.off("avatar3d:peer_state");
      sock.on("avatar3d:peer_state", p => {
        peerPresent = true;
        if (p.avatarConfig?.glbUrl) peerGlbUrl = p.avatarConfig.glbUrl;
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

      myRig = await loadRiggedHumanoid(THREE, GLTFLoader, myAvatarConfig.glbUrl);
      scene.add(myRig.root);

      if (mode === "lounge") {
        peerRig = await loadRiggedHumanoid(THREE, GLTFLoader, peerGlbUrl);
        scene.add(peerRig.root);
      }
    }

    // Listen for Ready Player Me 3D Avatar Creator export event
    window.onmessage = async (event) => {
      const json = typeof event.data === "string" ? (() => { try { return JSON.parse(event.data); } catch (_) { return null; } })() : event.data;
      if (json?.source === "readyplayerme" && json?.eventName === "v1.avatar.exported" && json?.data?.url) {
        myAvatarConfig.glbUrl = json.data.url;
        await origFetch("/api/avatar-3d/save", {
          method: "POST",
          headers: getAuthHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({ avatarConfig: myAvatarConfig })
        }).catch(() => {});
        if (sock) sock.emit("avatar3d:sync_state", { convoId, avatarConfig: myAvatarConfig });
        mode = "lounge";
        drawUI();
      }
    };

    async function drawUI() {
      cancelAnimationFrame(animFrame);

      if (mode === "rpm_creator") {
        modal.innerHTML = `
          <div style="padding:12px 14px;display:flex;align-items:center;justify-content:space-between;background:#0a121c;border-bottom:1px solid rgba(148,163,184,0.18);">
            <button type="button" id="a3d-rpm-back" class="xf-glass-btn" style="padding:5px 11px;">‹ Back to Lounge</button>
            <strong style="font-size:13.5px;color:#38bdf8;">✨ Create Your Realistic 3D Humanoid</strong>
            <span style="width:50px;"></span>
          </div>
          <iframe src="https://${["demo", "readyplayer", "me"].join(".")}/avatar?frameApi" allow="camera *; microphone *" style="flex:1;width:100%;border:0;background:#0f172a;"></iframe>
        `;
        $("a3d-rpm-back").onclick = () => { mode = "lounge"; drawUI(); };
        return;
      }

      modal.innerHTML = `
        <div style="padding:12px 14px;display:flex;align-items:center;justify-content:space-between;background:rgba(10,18,28,0.94);border-bottom:1px solid rgba(148,163,184,0.16);z-index:10;">
          <button type="button" id="a3d-exit" class="xf-glass-btn" style="padding:5px 11px;">‹ Exit 3D</button>
          <span style="font-size:11.5px;font-weight:800;color:#38bdf8;">
            ${peerPresent ? `🟢 ${peerName} Live in 3D` : `🧍‍♂️ 3D World with ${peerName}`}
          </span>
          <button type="button" id="a3d-open-creator" class="xf-glass-btn active" style="padding:5px 11px;font-size:11.5px;background:linear-gradient(135deg,#8b5cf6,#38bdf8);border:0;">
            ✨ Create My 3D Face
          </button>
        </div>

        <div style="position:relative;flex:1;overflow:hidden;">
          <canvas id="a3d-canvas" style="width:100%;height:100%;display:block;"></canvas>
          <div id="a3d-bubble-me" style="position:absolute;left:12%;top:16%;padding:8px 13px;border-radius:16px;background:rgba(56,189,248,0.92);color:#040b12;font-weight:850;font-size:12.5px;opacity:0;transition:opacity 0.25s;pointer-events:none;max-width:165px;"></div>
          <div id="a3d-bubble-peer" style="position:absolute;right:12%;top:16%;padding:8px 13px;border-radius:16px;background:rgba(168,85,247,0.92);color:#fff;font-weight:850;font-size:12.5px;opacity:0;transition:opacity 0.25s;pointer-events:none;max-width:165px;"></div>

          <div style="position:absolute;top:12px;left:12px;right:12px;display:flex;gap:6px;overflow-x:auto;">
            ${Object.values(window.A3D_WORLDS || {}).map(w => `
              <button type="button" class="uh-chip ${myAvatarConfig.scene === w.id ? "active" : ""}" data-a3d-sc="${w.id}" style="padding:4px 10px;font-size:11px;white-space:nowrap;flex-shrink:0;">
                ${w.icon} ${w.name}
              </button>
            `).join("")}
          </div>
        </div>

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
      `;

         const canvas = $("a3d-canvas");
   const w = canvas.parentElement?.clientWidth || window.innerWidth;
   const h = canvas.parentElement?.clientHeight || (window.innerHeight - 170);
   scene = new THREE.Scene();
   camera = new THREE.PerspectiveCamera(36, w / Math.max(1, h), 0.1, 100);
   camera.position.set(0, 1.38, 2.75);
   camera.lookAt(0, 1.18, 0);

   renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
   renderer.setSize(w, h, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;

      const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 1.05);
      const keyLight = new THREE.DirectionalLight(0xffedd5, 1.45);
      keyLight.position.set(1.6, 3.4, 3.2);
      const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
      rimLight.position.set(-2.4, 2.6, -2.2);
      scene.add(hemiLight, keyLight, rimLight);

      floorMesh = new THREE.Mesh(
        new THREE.CircleGeometry(5, 48),
        new THREE.CircleGeometry(5, 48),
        new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.55 })
      );
      floorMesh.rotation.x = -Math.PI / 2;
      scene.add(floorMesh);

      if (window.buildA3DWorldProps) {
        window.buildA3DWorldProps(THREE, scene, myAvatarConfig.scene);
      }

      await rebuildAvatars();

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

      $("a3d-open-creator").onclick = () => {
        mode = "rpm_creator";
        drawUI();
      };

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
