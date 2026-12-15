(() => {
  const $ = id => document.getElementById(id);

    // Clean multipart upload using the battle-tested /api/upload Cloudinary route
  async function uploadComposerMediaFile(file) {
    const headers = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("sb-") && k.endsWith("-auth-token")) {
        try {
          const parsed = JSON.parse(localStorage.getItem(k));
          if (parsed?.access_token) headers["Authorization"] = `Bearer ${parsed.access_token}`;
        } catch (_) {}
      }
    }

    const fd = new FormData();
    fd.append("media", file, file.name || `media-${Date.now()}.webm`);

    const res = await fetch("/api/upload", { method: "POST", headers, body: fd });
    const data = await res.json();
    if (!res.ok || !data.url) throw new Error(data.error || "Upload failed");
    return data.url;
  }


  // Publish post with captured/uploaded/embedded media + composer caption
    async function publishFromComposerTools(url, mediaType, overrideContent = "") {
    const caption = overrideContent || $("xc-text")?.value?.trim() || "";
    await window.api("/api/field-posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scope: "public_field",
        media_type: mediaType,
        media_url: url,
        media_urls: [url],
        content: caption
      })
    });

    const comp = $("xf-x-composer");
    if (comp) comp.style.display = "none";
    document.querySelector('.glass-nav-btn[data-tab="status"]')?.click();
  }


  // Dedicated Bottom Sheet for Composer Media Tools
  const sheet = document.createElement("div");
  sheet.id = "cmt-action-sheet";
  sheet.style.cssText = "display:none;position:fixed;inset:0;z-index:4100;background:rgba(0,0,0,0.75);align-items:flex-end;justify-content:center;";
  document.body.appendChild(sheet);

  function closeSheet() {
    sheet.style.display = "none";
    sheet.innerHTML = "";
  }

  // 1. Unified Camera & Live Video Sheet (#xc-ic-cam)
  function openCameraVideoSheet() {
    sheet.innerHTML = `
      <div style="width:min(520px,100%);background:#0b1620;border-top-left-radius:24px;border-top-right-radius:24px;border-top:1px solid rgba(56,189,248,0.3);padding:20px 18px 28px;display:flex;flex-direction:column;gap:12px;color:#f1f5f9;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:16px;color:#38bdf8;">📷 Camera & Live Video</strong>
          <button type="button" id="cmt-close" style="border:0;background:transparent;color:#fff;font-size:20px;cursor:pointer;">✕</button>
        </div>
        <button type="button" id="cmt-selfie-btn" class="xf-glass-btn active" style="justify-content:center;padding:12px;">🤳 Take Selfie / Snap Photo</button>
        <button type="button" id="cmt-vidrec-btn" class="xf-glass-btn" style="justify-content:center;padding:12px;">🎥 Record Live Video</button>
        <input type="file" id="cmt-photo-inp" accept="image/*" capture="user" hidden>
        <input type="file" id="cmt-video-inp" accept="video/*" capture="environment" hidden>
      </div>
    `;
    sheet.style.display = "flex";
    $("cmt-close").onclick = closeSheet;
    $("cmt-selfie-btn").onclick = () => $("cmt-photo-inp").click();
    $("cmt-vidrec-btn").onclick = () => $("cmt-video-inp").click();

    $("cmt-photo-inp").onchange = async e => {
      const f = e.target.files?.[0];
      if (!f) return;
      $("cmt-selfie-btn").textContent = "Uploading photo...";
      try {
        const url = await uploadComposerMediaFile(f);
        closeSheet();
        await publishFromComposerTools(url, "image");
      } catch (err) {
        alert("Photo upload failed: " + err.message);
        $("cmt-selfie-btn").textContent = "🤳 Take Selfie / Snap Photo";
      }
    };

    $("cmt-video-inp").onchange = async e => {
      const f = e.target.files?.[0];
      if (!f) return;
      $("cmt-vidrec-btn").textContent = "Uploading video...";
      try {
        const url = await uploadComposerMediaFile(f);
        closeSheet();
        await publishFromComposerTools(url, "video");
      } catch (err) {
        alert("Video upload failed: " + err.message);
        $("cmt-vidrec-btn").textContent = "🎥 Record Live Video";
      }
    };
  }
  // 2. Live Mic Recorder & Audio Uploader Sheet (#xc-ic-voice)
   // 2. Next-Gen Podcast Episode Studio (#xc-ic-voice)
  function openMicAudioSheet() {
    let recorder = null;
    let stream = null;
    let chunks = [];
    let seconds = 0;
    let timer = null;
    let recordedBlob = null;

    function stopAndClose() {
      clearInterval(timer);
      if (stream) stream.getTracks().forEach(t => t.stop());
      closeSheet();
    }

    function buildEpisodeText() {
      const h = $("cmt-pod-headline")?.value?.trim() || "";
      const d = $("cmt-pod-desc")?.value?.trim() || "";
      if (h && d) return `🎙️ ${h}\n${d}`;
      if (h) return `🎙️ ${h}`;
      return d || $("xc-text")?.value?.trim() || "";
    }

    sheet.innerHTML = `
      <div style="width:min(520px,100%);background:linear-gradient(165deg,#09131d,#111024);border-top-left-radius:26px;border-top-right-radius:26px;border-top:1px solid rgba(56,189,248,0.35);padding:20px 18px 28px;display:flex;flex-direction:column;gap:13px;color:#f1f5f9;box-shadow:0 -20px 50px rgba(0,0,0,0.65);">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:16px;background:linear-gradient(90deg,#38bdf8,#a855f7);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">🎙️ Publish Podcast Episode</strong>
          <button type="button" id="cmt-close" style="border:0;background:transparent;color:#fff;font-size:20px;cursor:pointer;">✕</button>
        </div>

        <input id="cmt-pod-headline" class="field-input" placeholder="Episode Headline (e.g., Why African Tech Is Winning in 2026)" style="background:rgba(255,255,255,0.07);color:#fff;font-weight:750;border-color:rgba(56,189,248,0.28);">
        <textarea id="cmt-pod-desc" rows="2" placeholder="Add context or show notes so listeners know what this episode covers..." style="width:100%;background:rgba(255,255,255,0.05);border:1px solid rgba(148,163,184,0.22);border-radius:13px;padding:10px 12px;color:#fff;font-size:13.5px;outline:none;resize:none;"></textarea>

        <div id="cmt-aud-timer" style="text-align:center;font-size:30px;font-weight:900;letter-spacing:1px;font-variant-numeric:tabular-nums;color:#38bdf8;">00:00</div>

        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
          <button type="button" id="cmt-aud-rec" class="xf-glass-btn active" style="padding:10px 18px;">● Record Voice</button>
          <button type="button" id="cmt-aud-post" class="xf-glass-btn active" style="display:none;background:linear-gradient(135deg,#10b981,#059669);border:0;padding:10px 18px;">Publish Episode ➤</button>
          <button type="button" id="cmt-aud-up" class="xf-glass-btn" style="padding:10px 18px;">🎵 Upload Audio File</button>
          <input type="file" id="cmt-aud-inp" accept="audio/*" hidden>
        </div>
      </div>
    `;
    sheet.style.display = "flex";
    $("cmt-close").onclick = stopAndClose;
    $("cmt-aud-up").onclick = () => $("cmt-aud-inp").click();

    $("cmt-aud-inp").onchange = async e => {
      const f = e.target.files?.[0];
      if (!f) return;
      const epText = buildEpisodeText();
      $("cmt-aud-up").textContent = "Uploading...";
      try {
        const url = await uploadComposerMediaFile(f);
        stopAndClose();
        await publishFromComposerTools(url, "audio", epText);
      } catch (err) {
        alert("Audio upload failed: " + err.message);
        $("cmt-aud-up").textContent = "🎵 Upload Audio File";
      }
    };

    $("cmt-aud-rec").onclick = async () => {
      if (recorder && recorder.state === "recording") {
        recorder.stop();
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        chunks = [];
        seconds = 0;
        const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find(m => MediaRecorder.isTypeSupported(m)) || "";
        recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        recorder.ondataavailable = ev => { if (ev.data.size) chunks.push(ev.data); };
        recorder.onstop = () => {
          clearInterval(timer);
          if (stream) stream.getTracks().forEach(t => t.stop());
          recordedBlob = new Blob(chunks, { type: mime || "audio/webm" });
          $("cmt-aud-rec").textContent = "🔄 Re-record";
          $("cmt-aud-rec").style.background = "";
          $("cmt-aud-post").style.display = "inline-flex";
        };
        recorder.start();
        $("cmt-aud-rec").textContent = "⏹ Stop";
        $("cmt-aud-rec").style.background = "#ef4444";
        timer = setInterval(() => {
          seconds++;
          $("cmt-aud-timer").textContent = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
        }, 1000);
      } catch (err) {
        alert("Microphone blocked: " + err.message);
      }
    };

    $("cmt-aud-post").onclick = async () => {
      if (!recordedBlob) return;
      const epText = buildEpisodeText();
      $("cmt-aud-post").disabled = true;
      $("cmt-aud-post").textContent = "Publishing...";
      try {
        const url = await uploadComposerMediaFile(new File([recordedBlob], `podcast-${Date.now()}.webm`, { type: recordedBlob.type }));
        stopAndClose();
        await publishFromComposerTools(url, "audio", epText);
      } catch (err) {
        alert("Upload failed: " + err.message);
        $("cmt-aud-post").disabled = false;
        $("cmt-aud-post").textContent = "Publish Episode ➤";
      }
    };
  }

  // 3. Video Embed Link & Video File Upload Sheet (#xc-ic-video)
  function openVideoEmbedUploadSheet() {
    sheet.innerHTML = `
      <div style="width:min(520px,100%);background:#0b1620;border-top-left-radius:24px;border-top-right-radius:24px;border-top:1px solid rgba(56,189,248,0.3);padding:20px 18px 28px;display:flex;flex-direction:column;gap:14px;color:#f1f5f9;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:16px;color:#38bdf8;">🎬 Embed or Upload Video</strong>
          <button type="button" id="cmt-close" style="border:0;background:transparent;color:#fff;font-size:20px;cursor:pointer;">✕</button>
        </div>
        <div style="font-size:12.5px;opacity:0.8;">Paste a video link from <b>TikTok, YouTube, YouTube Shorts, Instagram Reels, or Facebook</b> to display it directly in-app:</div>
        <div style="display:flex;gap:8px;">
          <input id="cmt-vid-url" class="field-input" placeholder="https://tiktok.com... or https://youtu.be..." style="flex:1;background:rgba(255,255,255,0.08);color:#fff;">
          <button type="button" id="cmt-vid-post" class="xf-glass-btn active" style="padding:9px 16px;">Post Link</button>
        </div>
        <div style="text-align:center;font-size:11.5px;opacity:0.6;">— OR —</div>
        <button type="button" id="cmt-vid-file-btn" class="xf-glass-btn" style="justify-content:center;padding:11px;">📁 Upload Video File from Device</button>
        <input type="file" id="cmt-vid-file-inp" accept="video/*" hidden>
      </div>
    `;
    sheet.style.display = "flex";
    $("cmt-close").onclick = closeSheet;
    $("cmt-vid-url").focus();

    $("cmt-vid-post").onclick = async () => {
      const link = $("cmt-vid-url").value.trim();
      if (!link.startsWith("http")) return alert("Paste a valid https:// video link.");
      $("cmt-vid-post").disabled = true;
      $("cmt-vid-post").textContent = "Posting...";
      try {
        closeSheet();
        await publishFromComposerTools(link, "video");
      } catch (err) {
        alert(err.message);
      }
    };

    $("cmt-vid-file-btn").onclick = () => $("cmt-vid-file-inp").click();
    $("cmt-vid-file-inp").onchange = async e => {
      const f = e.target.files?.[0];
      if (!f) return;
      $("cmt-vid-file-btn").textContent = "Uploading video...";
      try {
        const url = await uploadComposerMediaFile(f);
        closeSheet();
        await publishFromComposerTools(url, "video");
      } catch (err) {
        alert("Video upload failed: " + err.message);
        $("cmt-vid-file-btn").textContent = "📁 Upload Video File from Device";
      }
    };
  }

  // Intercept Camera, Mic, and VID buttons inside the "+" Composer
  document.addEventListener("click", e => {
    if (e.target.closest("#xc-ic-cam")) {
      e.stopImmediatePropagation();
      openCameraVideoSheet();
      return;
    }
    if (e.target.closest("#xc-ic-voice")) {
      e.stopImmediatePropagation();
      openMicAudioSheet();
      return;
    }
    if (e.target.closest("#xc-ic-video")) {
      e.stopImmediatePropagation();
      openVideoEmbedUploadSheet();
    }
  }, true);
    // Inject Post Mode Dropdown ("📝 Ordinary Post ▾") inside the "+" Composer Header
  function injectComposerModeSwitch() {
    const comp = $("xf-x-composer");
    if (!comp || comp.style.display !== "flex") return;

    const topBar = comp.firstElementChild;
    const pubBtn = $("xc-publish");
    if (!topBar || !pubBtn || $("cmt-mode-dropdown")) return;

    const sel = document.createElement("select");
    sel.id = "cmt-mode-dropdown";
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
      sel.value = "ordinary";
      comp.style.display = "none";
      if (mode === "living" && typeof window.openLivingPostStudio === "function") {
        window.openLivingPostStudio();
      } else if ((mode === "poll" || mode === "thread") && typeof window.openMultiThreadComposer === "function") {
        window.openMultiThreadComposer();
      }
    };

    topBar.insertBefore(sel, pubBtn);
  }

  setInterval(injectComposerModeSwitch, 250);
})();
