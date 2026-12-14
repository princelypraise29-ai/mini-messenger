window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  // 1. Hide extra floating pills on feed & reposition Dev Account Switcher into Profile Chevron
  const st = document.createElement("style");
  st.textContent = `
    #xlp-studio-modal ~ button,
    #xt-thread-studio ~ button,
    #xms-studio-modal ~ button {
      display: none !important;
    }
    .xpod-card {
      margin-top: 6px; padding: 14px 16px; border-radius: 18px;
      background: linear-gradient(135deg, rgba(12, 26, 38, 0.94), rgba(19, 14, 38, 0.94));
      border: 1px solid rgba(56, 189, 248, 0.32);
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.08);
      display: flex; flex-direction: column; gap: 11px;
    }
    .xpod-top {
      display: flex; align-items: center; gap: 12px;
    }
    .xpod-play {
      width: 44px; height: 44px; border-radius: 50%; border: 0; flex-shrink: 0;
      background: linear-gradient(135deg, #38bdf8, #818cf8);
      color: #050b12; font-size: 16px; font-weight: 900;
      display: grid; place-items: center; cursor: pointer;
      box-shadow: 0 0 18px rgba(56, 189, 248, 0.45);
      transition: transform 0.15s ease;
    }
    .xpod-play:active { transform: scale(0.92); }
    .xpod-wave {
      flex: 1; height: 32px; display: flex; align-items: center; gap: 3px; cursor: pointer;
    }
    .xpod-bar {
      flex: 1; border-radius: 999px; background: rgba(148, 163, 184, 0.28);
      transition: background 0.15s, height 0.2s;
    }
    .xpod-bar.active {
      background: linear-gradient(180deg, #38bdf8, #a855f7);
    }
    @keyframes xpodPulse {
      0%, 100% { transform: scaleY(0.65); }
      50% { transform: scaleY(1.15); }
    }
    .xpod-card.playing .xpod-bar.active {
      animation: xpodPulse 0.7s ease-in-out infinite;
    }
    .xpod-speed {
      padding: 4px 8px; border-radius: 999px;
      border: 1px solid rgba(56, 189, 248, 0.35);
      background: rgba(56, 189, 248, 0.12);
      color: #38bdf8; font-size: 11px; font-weight: 800; cursor: pointer;
    }
  `;
  document.head.appendChild(st);

  // 2. Build Futuristic Podcast Audio Player HTML
  const WAVE_HEIGHTS =;

  function createFuturisticPodcastPlayer(audioUrl, title = "Voice & Audio Broadcast") {
    const wrap = document.createElement("div");
    wrap.className = "xpod-card";
    wrap.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;font-size:10.5px;font-weight:800;letter-spacing:0.6px;color:#38bdf8;">
        <span>🎙️ SUPER PODCAST · AUDIO STREAM</span>
        <button type="button" class="xpod-speed">1.0x</button>
      </div>
      <div class="xpod-top">
        <button type="button" class="xpod-play">▶</button>
        <div class="xpod-wave">
          ${WAVE_HEIGHTS.map((h, i) => `<div class="xpod-bar" data-bar-idx="${i}" style="height:${h}%;animation-delay:${(i % 5) * 0.1}s;"></div>`).join("")}
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:11px;color:#94a3b8;font-weight:650;">
        <span class="xpod-cur">0:00</span>
        <span class="xpod-dur">0:00</span>
      </div>
      <audio src="${audioUrl}" preload="metadata" hidden></audio>
    `;

    const audio = wrap.querySelector("audio");
    const playBtn = wrap.querySelector(".xpod-play");
    const waveEl = wrap.querySelector(".xpod-wave");
    const bars = [...wrap.querySelectorAll(".xpod-bar")];
    const curEl = wrap.querySelector(".xpod-cur");
    const durEl = wrap.querySelector(".xpod-dur");
    const speedBtn = wrap.querySelector(".xpod-speed");
    const speeds = [1, 1.5, 2];
    let speedIdx = 0;

    const fmt = sec => {
      if (!isFinite(sec) || sec < 0) return "0:00";
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      return `${m}:${s < 10 ? "0" : ""}${s}`;
    };

    audio.onloadedmetadata = () => { durEl.textContent = fmt(audio.duration); };
    audio.ontimeupdate = () => {
      curEl.textContent = fmt(audio.currentTime);
      const pct = audio.duration ? (audio.currentTime / audio.duration) : 0;
      const activeCount = Math.round(pct * bars.length);
      bars.forEach((b, idx) => b.classList.toggle("active", idx < activeCount));
    };
    audio.onended = () => {
      wrap.classList.remove("playing");
      playBtn.textContent = "▶";
    };

    playBtn.onclick = e => {
      e.stopPropagation();
      if (audio.paused) {
        document.querySelectorAll(".xpod-card audio").forEach(a => { if (a !== audio) a.pause(); });
        document.querySelectorAll(".xpod-card").forEach(c => { if (c !== wrap) { c.classList.remove("playing"); c.querySelector(".xpod-play").textContent = "▶"; } });
        audio.play();
        wrap.classList.add("playing");
        playBtn.textContent = "⏸";
      } else {
        audio.pause();
        wrap.classList.remove("playing");
        playBtn.textContent = "▶";
      }
    };

    waveEl.onclick = e => {
      e.stopPropagation();
      if (!audio.duration) return;
      const rect = waveEl.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      audio.currentTime = ratio * audio.duration;
    };

    speedBtn.onclick = e => {
      e.stopPropagation();
      speedIdx = (speedIdx + 1) % speeds.length;
      audio.playbackRate = speeds[speedIdx];
      speedBtn.textContent = speeds[speedIdx].toFixed(1) + "x";
    };

    return wrap;
  }

  // Upgrade any plain <audio> or audio video-box in feed posts into the Futuristic Podcast Player
  function upgradePodcastPlayers() {
    document.querySelectorAll("#xf-feed-list .xf-post").forEach(card => {
      const mainCol = card.querySelector(".xf-post-main");
      if (!mainCol) return;

      // Replace plain <audio> elements
      mainCol.querySelectorAll("audio").forEach(aud => {
        if (aud.closest(".xpod-card")) return;
        const src = aud.src || aud.querySelector("source")?.src;
        if (!src) return;
        const holder = aud.closest("div") || aud;
        holder.replaceWith(createFuturisticPodcastPlayer(src));
      });

      // Replace <video> tags that are actually audio files (.webm/.mp3/.m4a/ogg)
      mainCol.querySelectorAll("video").forEach(vid => {
        const src = vid.src || "";
        if (/\.(mp3|wav|ogg|m4a|webm)(\?|$)/i.test(src) && vid.videoHeight === 0) {
          const holder = vid.closest("div") || vid;
          holder.replaceWith(createFuturisticPodcastPlayer(src));
        }
      });
    });
  }
  setInterval(upgradePodcastPlayers, 500);
  async function uploadMediaFileDirect(file) {
    const fd = new FormData();
    fd.append("file", file, file.name || `media-${Date.now()}`);
    const res = await fetch("/api/field-upload", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok || !data.url) throw new Error(data.error || "Upload failed");
    return data.url;
  }

  // Unified Camera Studio (Switch seamlessly between Photo/Selfie & Video Recording)
  const camStudio = document.createElement("div");
  camStudio.style.cssText = "display:none;position:fixed;inset:0;z-index:4150;background:#000;color:#fff;flex-direction:column;";
  document.body.appendChild(camStudio);

  function openUnifiedCameraAndVideo(onMediaReady) {
    let captureMode = "photo"; // 'photo' | 'video'
    let facingMode = "user";
    let stream = null;
    let recorder = null;
    let chunks = [];
    let isRec = false;

    function stopCam() {
      if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
    }

    async function startCam() {
      stopCam();
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: captureMode === "video"
        });
        const v = $("ucs-video");
        if (v) v.srcObject = stream;
      } catch (err) {
        const msg = $("ucs-msg");
        if (msg) msg.textContent = "Tap Device Cam below to capture photo or video directly from your phone camera.";
      }
    }

    function drawCam() {
      camStudio.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 18px;z-index:5;">
          <button type="button" id="ucs-close" class="xf-glass-btn">✕</button>
          <div style="display:flex;gap:6px;background:rgba(255,255,255,0.1);padding:3px;border-radius:999px;">
            <button type="button" id="ucs-mode-photo" class="xf-glass-btn ${captureMode === "photo" ? "active" : ""}" style="border:0;">🤳 Photo</button>
            <button type="button" id="ucs-mode-video" class="xf-glass-btn ${captureMode === "video" ? "active" : ""}" style="border:0;">🎥 Video</button>
          </div>
          <button type="button" id="ucs-flip" class="xf-glass-btn">🔄</button>
        </div>

        <div style="flex:1;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;">
          <video id="ucs-video" autoplay playsinline muted style="width:100%;height:100%;object-fit:cover;transform:${facingMode === "user" ? "scaleX(-1)" : "none"};"></video>
          <div id="ucs-msg" style="position:absolute;padding:18px;text-align:center;font-size:13px;opacity:0.85;"></div>
        </div>

        <div style="padding:18px 20px calc(24px + env(safe-area-inset-bottom));display:flex;align-items:center;justify-content:space-around;background:rgba(0,0,0,0.8);">
          <button type="button" id="ucs-device-btn" class="xf-glass-btn">📱 Device Cam</button>
          <input type="file" id="ucs-device-inp" accept="${captureMode === "photo" ? "image/*" : "video/*"}" capture="${facingMode}" hidden>

          <button type="button" id="ucs-shutter" style="width:68px;height:68px;border-radius:50%;border:4px solid #fff;background:${captureMode === "video" ? (isRec ? "#ef4444" : "#dc2626") : "rgba(255,255,255,0.3)"};cursor:pointer;display:grid;place-items:center;color:#fff;font-weight:900;">
            ${captureMode === "video" ? (isRec ? "⏹" : "REC") : ""}
          </button>

          <span style="width:92px;"></span>
        </div>
      `;

      camStudio.style.display = "flex";
      $("ucs-close").onclick = () => { stopCam(); camStudio.style.display = "none"; };
      $("ucs-mode-photo").onclick = () => { if (!isRec) { captureMode = "photo"; drawCam(); startCam(); } };
      $("ucs-mode-video").onclick = () => { if (!isRec) { captureMode = "video"; drawCam(); startCam(); } };
      $("ucs-flip").onclick = () => { if (!isRec) { facingMode = facingMode === "user" ? "environment" : "user"; drawCam(); startCam(); } };
      $("ucs-device-btn").onclick = () => $("ucs-device-inp").click();

      $("ucs-device-inp").onchange = async e => {
        const file = e.target.files?.[0];
        if (!file) return;
        $("ucs-device-btn").textContent = "Uploading...";
        try {
          const url = await uploadMediaFileDirect(file);
          stopCam();
          camStudio.style.display = "none";
          onMediaReady(url, captureMode === "photo" ? "image" : "video");
        } catch (err) {
          alert("Upload failed: " + err.message);
        }
      };

      $("ucs-shutter").onclick = () => {
        const v = $("ucs-video");
        if (captureMode === "photo") {
          if (!v || !v.videoWidth) return alert("Tap Device Cam on the left to take a photo.");
          const c = document.createElement("canvas");
          c.width = v.videoWidth; c.height = v.videoHeight;
          const ctx = c.getContext("2d");
          if (facingMode === "user") { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
          ctx.drawImage(v, 0, 0);
          c.toBlob(async b => {
            if (!b) return;
            $("ucs-shutter").textContent = "...";
            const url = await uploadMediaFileDirect(new File([b], `selfie-${Date.now()}.jpg`, { type: "image/jpeg" }));
            stopCam();
            camStudio.style.display = "none";
            onMediaReady(url, "image");
          }, "image/jpeg", 0.9);
        } else {
          if (isRec && recorder) { recorder.stop(); return; }
          if (!stream) return alert("Tap Device Cam on the left to record video.");
          chunks = [];
          const mime = ["video/webm;codecs=vp8,opus", "video/webm", "video/mp4"].find(m => MediaRecorder.isTypeSupported(m)) || "";
          recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
          recorder.ondataavailable = ev => { if (ev.data.size) chunks.push(ev.data); };
          recorder.onstop = async () => {
            isRec = false;
            const blob = new Blob(chunks, { type: mime || "video/webm" });
            const url = await uploadMediaFileDirect(new File([blob], `video-${Date.now()}.webm`, { type: blob.type }));
            stopCam();
            camStudio.style.display = "none";
            onMediaReady(url, "video");
          };
          recorder.start();
          isRec = true;
          drawCam();
        }
      };
    }

    drawCam();
    startCam();
  }

  // Wire Every Icon Inside the "+" X Post Composer Toolbar Cleanly
  async function attachMediaToComposer(url, type) {
    const caption = $("xc-text")?.value?.trim() || "";
    await window.api("/api/field-posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scope: "public_field",
        media_type: type,
        media_url: url,
        media_urls: [url],
        content: caption
      })
    });
    const comp = $("xf-x-composer");
    if (comp) comp.style.display = "none";
    document.querySelector('.glass-nav-btn[data-tab="status"]')?.click();
  }

  document.addEventListener("click", async e => {
    // 1. Camera Icon in Composer -> Unified Photo / Video Switcher
    if (e.target.closest("#xc-ic-cam")) {
      e.stopImmediatePropagation();
      openUnifiedCameraAndVideo((url, type) => attachMediaToComposer(url, type));
      return;
    }

    // 2. Mic Icon in Composer -> Record Voice OR Upload Audio File (Futuristic Podcast)
    if (e.target.closest("#xc-ic-voice")) {
      e.stopImmediatePropagation();
      const choice = prompt("Podcast & Voice Studio:\n1 = Record Live Voice Note\n2 = Upload Audio File (.mp3 / .m4a / .wav)");
      if (choice === "1") {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const chunks = [];
          const rec = new MediaRecorder(stream);
          rec.ondataavailable = ev => { if (ev.data.size) chunks.push(ev.data); };
          rec.onstop = async () => {
            stream.getTracks().forEach(t => t.stop());
            const blob = new Blob(chunks, { type: "audio/webm" });
            const url = await uploadMediaFileDirect(new File([blob], `podcast-${Date.now()}.webm`, { type: "audio/webm" }));
            await attachMediaToComposer(url, "audio");
          };
          rec.start();
          alert("🎙️ Recording live! Click OK when finished to publish your podcast audio.");
          rec.stop();
        } catch (err) {
          alert("Microphone blocked: " + err.message);
        }
      } else if (choice === "2") {
        const inp = document.createElement("input");
        inp.type = "file";
        inp.accept = "audio/*";
        inp.onchange = async ev => {
          const f = ev.target.files?.[0];
          if (!f) return;
          const url = await uploadMediaFileDirect(f);
          await attachMediaToComposer(url, "audio");
        };
        inp.click();
      }
      return;
    }

    // 3. VID Icon in Composer -> Embed TikTok/YouTube/IG/FB Video Link OR Upload Video File
    if (e.target.closest("#xc-ic-video")) {
      e.stopImmediatePropagation();
      const link = prompt("Paste a YouTube, TikTok, Instagram Reels, or Facebook video URL to embed in-app — OR leave blank and tap OK to upload a video file:");
      if (link && link.trim().startsWith("http")) {
        await attachMediaToComposer(link.trim(), "video");
      } else if (link !== null) {
        const inp = document.createElement("input");
        inp.type = "file";
        inp.accept = "video/*";
        inp.onchange = async ev => {
          const f = ev.target.files?.[0];
          if (!f) return;
          const url = await uploadMediaFileDirect(f);
          await attachMediaToComposer(url, "video");
        };
        inp.click();
      }
      return;
    }

    // 4. LIVE Icon in Composer -> Living Action Post Studio (RSVP, Challenge, Support)
    if (e.target.closest("#xc-ic-live")) {
      e.stopImmediatePropagation();
      const comp = $("xf-x-composer");
      if (comp) comp.style.display = "none";
      const lpBtn = document.querySelector("#xlp-studio-modal ~ button");
      if (lpBtn) lpBtn.click();
      return;
    }

    // 5. Plus (⊕) Icon in Composer -> Multi-Post Thread & Poll Studio
    if (e.target.closest("#xc-ic-more")) {
      e.stopImmediatePropagation();
      const comp = $("xf-x-composer");
      if (comp) comp.style.display = "none";
      if (typeof window.openMultiThreadComposer === "function") window.openMultiThreadComposer();
    }
  }, true);
});
