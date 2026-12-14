window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  // 1. CSS: Eliminate Keyboard Gap + Futuristic Podcast Player
  const st = document.createElement("style");
  st.textContent = `
    #xf-x-composer {
      position: fixed !important;
      inset: 0 !important;
      width: 100% !important;
      height: 100% !important;
      background: #071219 !important;
      display: none;
      flex-direction: column;
      justify-content: space-between;
      z-index: 3800 !important;
    }
    #xf-x-composer[style*="flex"] {
      display: flex !important;
    }
    .xpod-card {
      margin-top: 6px; padding: 14px 16px; border-radius: 18px;
      background: linear-gradient(135deg, rgba(12, 26, 38, 0.94), rgba(19, 14, 38, 0.94));
      border: 1px solid rgba(56, 189, 248, 0.32);
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.08);
      display: flex; flex-direction: column; gap: 11px;
    }
    .xpod-top { display: flex; align-items: center; gap: 12px; }
    .xpod-play {
      width: 44px; height: 44px; border-radius: 50%; border: 0; flex-shrink: 0;
      background: linear-gradient(135deg, #38bdf8, #818cf8);
      color: #050b12; font-size: 16px; font-weight: 900;
      display: grid; place-items: center; cursor: pointer;
      box-shadow: 0 0 18px rgba(56, 189, 248, 0.45);
    }
    .xpod-wave { flex: 1; height: 32px; display: flex; align-items: center; gap: 3px; cursor: pointer; }
    .xpod-bar { flex: 1; border-radius: 999px; background: rgba(148, 163, 184, 0.28); transition: background 0.15s; }
    .xpod-bar.active { background: linear-gradient(180deg, #38bdf8, #a855f7); }
    @keyframes xpodPulse { 0%, 100% { transform: scaleY(0.65); } 50% { transform: scaleY(1.15); } }
    .xpod-card.playing .xpod-bar.active { animation: xpodPulse 0.7s ease-in-out infinite; }
    .xpod-speed {
      padding: 4px 8px; border-radius: 999px; border: 1px solid rgba(56, 189, 248, 0.35);
      background: rgba(56, 189, 248, 0.12); color: #38bdf8; font-size: 11px; font-weight: 800; cursor: pointer;
    }
  `;
  document.head.appendChild(st);

  // Pin Composer Toolbar Flush Against Top of Mobile Keyboard (Zero White/Black Gap)
  function syncComposerFlushToKeyboard() {
    const comp = $("xf-x-composer");
    if (!comp || comp.style.display !== "flex") return;
    comp.style.top = "0px";
    comp.style.height = "100%";
    const vv = window.visualViewport;
    if (vv) {
      const bottomInset = Math.max(0, window.innerHeight - (vv.height + vv.offsetTop));
      comp.style.paddingBottom = bottomInset + "px";
    }
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", syncComposerFlushToKeyboard);
    window.visualViewport.addEventListener("scroll", syncComposerFlushToKeyboard);
  }

  // 2. Futuristic Podcast Audio Player
    const WAVE_HEIGHTS = Array.from({ length: 28 }, (_, i) => 24 + ((i * 37) % 68));

  function createFuturisticPodcastPlayer(audioUrl) {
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
          ${WAVE_HEIGHTS.map((h, i) => `<div class="xpod-bar" style="height:${h}%;animation-delay:${(i % 5) * 0.1}s;"></div>`).join("")}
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

    const fmt = sec => (!isFinite(sec) || sec < 0) ? "0:00" : `${Math.floor(sec / 60)}:${Math.floor(sec % 60) < 10 ? "0" : ""}${Math.floor(sec % 60)}`;

    audio.onloadedmetadata = () => { durEl.textContent = fmt(audio.duration); };
    audio.ontimeupdate = () => {
      curEl.textContent = fmt(audio.currentTime);
      const pct = audio.duration ? (audio.currentTime / audio.duration) : 0;
      const activeCount = Math.round(pct * bars.length);
      bars.forEach((b, idx) => b.classList.toggle("active", idx < activeCount));
    };
    audio.onended = () => { wrap.classList.remove("playing"); playBtn.textContent = "▶"; };

    playBtn.onclick = e => {
      e.stopPropagation();
      if (audio.paused) {
        document.querySelectorAll(".xpod-card audio").forEach(a => { if (a !== audio) a.pause(); });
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
      audio.currentTime = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) * audio.duration;
    };

    speedBtn.onclick = e => {
      e.stopPropagation();
      speedIdx = (speedIdx + 1) % speeds.length;
      audio.playbackRate = speeds[speedIdx];
      speedBtn.textContent = speeds[speedIdx].toFixed(1) + "x";
    };

    return wrap;
  }

  function upgradePodcastPlayers() {
    document.querySelectorAll("#xf-feed-list .xf-post").forEach(card => {
      const mainCol = card.querySelector(".xf-post-main");
      if (!mainCol) return;
      mainCol.querySelectorAll("audio").forEach(aud => {
        if (aud.closest(".xpod-card")) return;
        const src = aud.src || aud.querySelector("source")?.src;
        if (src) (aud.closest("div") || aud).replaceWith(createFuturisticPodcastPlayer(src));
      });
      mainCol.querySelectorAll("video").forEach(vid => {
        const src = vid.src || "";
        if (/\.(mp3|wav|ogg|m4a|webm)(\?|$)/i.test(src) && vid.videoHeight === 0) {
          (vid.closest("div") || vid).replaceWith(createFuturisticPodcastPlayer(src));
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

  async function publishComposerMedia(url, type) {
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

  // Inject Post Mode Dropdown ("📝 Ordinary Post ▾") inside the "+" Composer Header
  function injectComposerModeDropdown() {
    const comp = $("xf-x-composer");
    if (!comp || comp.style.display !== "flex") return;
    syncComposerFlushToKeyboard();

    const topBar = comp.firstElementChild;
    const pubBtn = $("xc-publish");
    if (!topBar || !pubBtn || $("xms-mode-select")) return;

    const sel = document.createElement("select");
    sel.id = "xms-mode-select";
    sel.style.cssText = "background:rgba(56,189,248,0.14);color:#38bdf8;border:1px solid rgba(56,189,248,0.35);border-radius:999px;padding:6px 12px;font-size:12px;font-weight:800;outline:none;cursor:pointer;";
    sel.innerHTML = `
      <option value="ordinary" style="background:#0d171f;color:#fff;">📝 Ordinary Post ▾</option>
      <option value="living" style="background:#0d171f;color:#fff;">⚡ Living Post (RSVP / Challenge)</option>
      <option value="poll" style="background:#0d171f;color:#fff;">📊 Live Poll</option>
      <option value="thread" style="background:#0d171f;color:#fff;">🧵 Multi-Post Thread</option>
    `;

    sel.onchange = () => {
      const mode = sel.value;
      if (mode === "ordinary") return;
      comp.style.display = "none";
      if (mode === "living" && typeof window.openLivingPostStudio === "function") {
        window.openLivingPostStudio();
      } else if ((mode === "poll" || mode === "thread") && typeof window.openMultiThreadComposer === "function") {
        window.openMultiThreadComposer();
      }
    };

    topBar.insertBefore(sel, pubBtn);
  }
  setInterval(injectComposerModeDropdown, 200);

  // Interactive Bottom Sheet for Camera/Video, Mic Audio & Video Embeds
  const actionSheet = document.createElement("div");
  actionSheet.style.cssText = "display:none;position:fixed;inset:0;z-index:4200;background:rgba(0,0,0,0.75);align-items:flex-end;justify-content:center;";
  document.body.appendChild(actionSheet);

  function openCameraAndVideoSheet() {
    actionSheet.innerHTML = `
      <div style="width:min(520px,100%);background:#0b1620;border-top-left-radius:24px;border-top-right-radius:24px;border-top:1px solid rgba(56,189,248,0.3);padding:20px 18px 28px;display:flex;flex-direction:column;gap:12px;color:#f1f5f9;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:16px;color:#38bdf8;">📷 Camera & Live Video</strong>
          <button type="button" id="xcs-close" style="border:0;background:transparent;color:#fff;font-size:20px;cursor:pointer;">✕</button>
        </div>
        <button type="button" id="xcs-snap-btn" class="xf-glass-btn active" style="justify-content:center;padding:12px;">🤳 Take Selfie / Snap Photo</button>
        <button type="button" id="xcs-rec-btn" class="xf-glass-btn" style="justify-content:center;padding:12px;">🎥 Record Live Video</button>
        <input type="file" id="xcs-photo-inp" accept="image/*" capture="user" hidden>
        <input type="file" id="xcs-video-inp" accept="video/*" capture="environment" hidden>
      </div>
    `;
    actionSheet.style.display = "flex";
    $("xcs-close").onclick = () => { actionSheet.style.display = "none"; };
    $("xcs-snap-btn").onclick = () => $("xcs-photo-inp").click();
    $("xcs-rec-btn").onclick = () => $("xcs-video-inp").click();

    $("xcs-photo-inp").onchange = async e => {
      const f = e.target.files?.[0];
      if (!f) return;
      $("xcs-snap-btn").textContent = "Uploading photo...";
      try {
        const url = await uploadMediaFileDirect(f);
        actionSheet.style.display = "none";
        await publishComposerMedia(url, "image");
      } catch (err) {
        alert("Photo upload failed: " + err.message);
      }
    };

    $("xcs-video-inp").onchange = async e => {
      const f = e.target.files?.[0];
      if (!f) return;
      $("xcs-rec-btn").textContent = "Uploading video...";
      try {
        const url = await uploadMediaFileDirect(f);
        actionSheet.style.display = "none";
        await publishComposerMedia(url, "video");
      } catch (err) {
        alert("Video upload failed: " + err.message);
      }
    };
  }

  function openAudioRecorderSheet() {
    let mediaRec = null;
    let stream = null;
    let chunks = [];
    let seconds = 0;
    let timer = null;
    let recordedBlob = null;

    function closeSheet() {
      clearInterval(timer);
      if (stream) stream.getTracks().forEach(t => t.stop());
      actionSheet.style.display = "none";
    }

    actionSheet.innerHTML = `
      <div style="width:min(520px,100%);background:#0b1620;border-top-left-radius:24px;border-top-right-radius:24px;border-top:1px solid rgba(56,189,248,0.3);padding:20px 18px 28px;display:flex;flex-direction:column;gap:14px;color:#f1f5f9;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:16px;color:#38bdf8;">🎙️ Podcast & Voice Studio</strong>
          <button type="button" id="xas-close" style="border:0;background:transparent;color:#fff;font-size:20px;cursor:pointer;">✕</button>
        </div>
        <div id="xas-timer" style="text-align:center;font-size:28px;font-weight:850;font-variant-numeric:tabular-nums;">00:00</div>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
          <button type="button" id="xas-rec-btn" class="xf-glass-btn active" style="padding:10px 18px;">● Start Recording</button>
          <button type="button" id="xas-pub-rec" class="xf-glass-btn active" style="display:none;background:#10b981;border-color:#10b981;padding:10px 18px;">Post Podcast ➤</button>
          <button type="button" id="xas-up-btn" class="xf-glass-btn" style="padding:10px 18px;">🎵 Upload Audio File</button>
          <input type="file" id="xas-aud-file" accept="audio/*" hidden>
        </div>
      </div>
    `;
    actionSheet.style.display = "flex";

    $("xas-close").onclick = closeSheet;
    $("xas-up-btn").onclick = () => $("xas-aud-file").click();
    $("xas-aud-file").onchange = async e => {
      const f = e.target.files?.[0];
      if (!f) return;
      $("xas-up-btn").textContent = "Uploading...";
      try {
        const url = await uploadMediaFileDirect(f);
        closeSheet();
        await publishComposerMedia(url, "audio");
      } catch (err) {
        alert("Audio upload failed: " + err.message);
      }
    };

    $("xas-rec-btn").onclick = async () => {
      if (mediaRec && mediaRec.state === "recording") {
        mediaRec.stop();
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        chunks = [];
        seconds = 0;
        const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find(m => MediaRecorder.isTypeSupported(m)) || "";
        mediaRec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        mediaRec.ondataavailable = ev => { if (ev.data.size) chunks.push(ev.data); };
        mediaRec.onstop = () => {
          clearInterval(timer);
          if (stream) stream.getTracks().forEach(t => t.stop());
          recordedBlob = new Blob(chunks, { type: mime || "audio/webm" });
          $("xas-rec-btn").textContent = "🔄 Re-record";
          $("xas-rec-btn").style.background = "";
          $("xas-pub-rec").style.display = "inline-flex";
        };
        mediaRec.start();
        $("xas-rec-btn").textContent = "⏹ Stop Recording";
        $("xas-rec-btn").style.background = "#ef4444";
        timer = setInterval(() => {
          seconds++;
          $("xas-timer").textContent = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
        }, 1000);
      } catch (err) {
        alert("Microphone access denied: " + err.message);
      }
    };

    $("xas-pub-rec").onclick = async () => {
      if (!recordedBlob) return;
      $("xas-pub-rec").disabled = true;
      $("xas-pub-rec").textContent = "Uploading...";
      try {
        const url = await uploadMediaFileDirect(new File([recordedBlob], `podcast-${Date.now()}.webm`, { type: recordedBlob.type }));
        closeSheet();
        await publishComposerMedia(url, "audio");
      } catch (err) {
        alert("Upload failed: " + err.message);
      }
    };
  }

  function openVideoEmbedSheet() {
    actionSheet.innerHTML = `
      <div style="width:min(520px,100%);background:#0b1620;border-top-left-radius:24px;border-top-right-radius:24px;border-top:1px solid rgba(56,189,248,0.3);padding:20px 18px 28px;display:flex;flex-direction:column;gap:14px;color:#f1f5f9;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:16px;color:#38bdf8;">🎬 Embed or Upload Video</strong>
          <button type="button" id="xvs-close" style="border:0;background:transparent;color:#fff;font-size:20px;cursor:pointer;">✕</button>
        </div>
        <div style="font-size:12.5px;opacity:0.8;">Paste a video link from <b>TikTok, YouTube, YouTube Shorts, Instagram Reels, or Facebook</b> to display it as an in-app player:</div>
        <div style="display:flex;gap:8px;">
          <input id="xvs-url-inp" class="field-input" placeholder="https://tiktok.com... or https://youtu.be..." style="flex:1;background:rgba(255,255,255,0.08);color:#fff;">
          <button type="button" id="xvs-embed-go" class="xf-glass-btn active" style="padding:9px 16px;">Post Video</button>
        </div>
        <div style="text-align:center;font-size:11.5px;opacity:0.6;">— OR —</div>
        <button type="button" id="xvs-file-btn" class="xf-glass-btn" style="justify-content:center;padding:11px;">📁 Upload Video File from Device</button>
        <input type="file" id="xvs-file-inp" accept="video/*" hidden>
      </div>
    `;
    actionSheet.style.display = "flex";
    $("xvs-close").onclick = () => { actionSheet.style.display = "none"; };
    $("xvs-url-inp").focus();

    $("xvs-embed-go").onclick = async () => {
      const link = $("xvs-url-inp").value.trim();
      if (!link.startsWith("http")) return alert("Paste a valid https:// video link from YouTube, TikTok, Instagram, or Facebook.");
      $("xvs-embed-go").disabled = true;
      $("xvs-embed-go").textContent = "Posting...";
      try {
        actionSheet.style.display = "none";
        await publishComposerMedia(link, "video");
      } catch (err) {
        alert(err.message);
      }
    };

    $("xvs-file-btn").onclick = () => $("xvs-file-inp").click();
    $("xvs-file-inp").onchange = async e => {
      const f = e.target.files?.[0];
      if (!f) return;
      $("xvs-file-btn").textContent = "Uploading video...";
      try {
        const url = await uploadMediaFileDirect(f);
        actionSheet.style.display = "none";
        await publishComposerMedia(url, "video");
      } catch (err) {
        alert("Video upload failed: " + err.message);
      }
    };
  }

  document.addEventListener("click", e => {
    if (e.target.closest("#xc-ic-cam")) {
      e.stopImmediatePropagation();
      openCameraAndVideoSheet();
      return;
    }
    if (e.target.closest("#xc-ic-voice")) {
      e.stopImmediatePropagation();
      openAudioRecorderSheet();
      return;
    }
    if (e.target.closest("#xc-ic-video")) {
      e.stopImmediatePropagation();
      openVideoEmbedSheet();
      return;
    }
    if (e.target.closest("#xc-ic-live")) {
      e.stopImmediatePropagation();
      const comp = $("xf-x-composer");
      if (comp) comp.style.display = "none";
      if (typeof window.openLivingPostStudio === "function") window.openLivingPostStudio();
      return;
    }
    if (e.target.closest("#xc-ic-more")) {
      e.stopImmediatePropagation();
      const comp = $("xf-x-composer");
      if (comp) comp.style.display = "none";
      if (typeof window.openMultiThreadComposer === "function") window.openMultiThreadComposer();
    }
  }, true);
});
