window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  // 1. Direct Multipart Uploader (Preserves FormData boundary & sends dev account header)
  async function uploadMediaFileDirect(file) {
    const fd = new FormData();
    fd.append("file", file, file.name || `media-${Date.now()}`);
    const res = await fetch("/api/field-upload", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok || !data.url) throw new Error(data.error || "Upload failed");
    return data.url;
  }

  // 2. Universal In-App Video & Audio Renderer (YouTube, TikTok, Instagram, Facebook, MP4, WebM, Audio)
  function buildInAppMediaHtml(url, type = "video") {
    if (!url) return "";
    if (type === "audio" || (/\.(mp3|wav|ogg|m4a)(\?|$)/i.test(url) && type !== "video")) {
      return `<div style="padding:10px 12px;border-radius:14px;background:rgba(255,255,255,0.06);border:1px solid rgba(148,163,184,0.2);"><audio src="${url}" controls style="width:100%;height:38px;"></audio></div>`;
    }

    const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
    if (yt) {
      const isShort = url.includes("/shorts/");
      const embedUrl = `https://youtube.com{yt[1]}?playsinline=1`;
      return `<div style="width:100%;max-height:400px;aspect-ratio:${isShort ? "9/16" : "16/9"};border-radius:16px;overflow:hidden;background:#000;"><iframe src="${embedUrl}" allowfullscreen allow="autoplay; encrypted-media" style="width:100%;height:100%;border:0;"></iframe></div>`;
    }

    const tt = url.match(/tiktok\.com\/.*\/video\/(\d+)/);
    if (tt) {
      const embedUrl = `https://tiktok.com{tt[1]}`;
      return `<div style="width:100%;max-height:440px;aspect-ratio:9/16;border-radius:16px;overflow:hidden;background:#000;"><iframe src="${embedUrl}" allowfullscreen style="width:100%;height:100%;border:0;"></iframe></div>`;
    }

    const ig = url.match(/instagram\.com\/(?:p|reel|tv)\/([\w-]+)/);
    if (ig) {
      const embedUrl = `https://instagram.com{ig[1]}/embed`;
      return `<div style="width:100%;max-height:440px;aspect-ratio:9/16;border-radius:16px;overflow:hidden;background:#000;"><iframe src="${embedUrl}" allowfullscreen style="width:100%;height:100%;border:0;"></iframe></div>`;
    }

    if (/facebook\.com|fb\.watch/.test(url)) {
      const fbSrc = `https://facebook.com{encodeURIComponent(url)}&show_text=false`;
      return `<div style="width:100%;max-height:380px;aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:#000;"><iframe src="${fbSrc}" allowfullscreen style="width:100%;height:100%;border:0;"></iframe></div>`;
    }

    if (type === "image") {
      return `<img src="${url}" style="width:100%;max-height:360px;object-fit:cover;border-radius:16px;">`;
    }

    return `<div style="width:100%;max-height:380px;aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:#000;"><video src="${url}" controls playsinline style="width:100%;height:100%;object-fit:cover;"></video></div>`;
  }

  function upgradeFeedEmbeds() {
    const feed = $("xf-feed-list");
    if (!feed) return;
    feed.querySelectorAll(".xf-post").forEach(card => {
      if (card.dataset.xmsChecked === "1") return;
      card.dataset.xmsChecked = "1";
      const mainCol = card.querySelector(".xf-post-main");
      if (!mainCol) return;

      const links = [...mainCol.querySelectorAll("a[href]")].map(a => a.href);
      const vidLink = links.find(u => /youtube\.com|youtu\.be|tiktok\.com|instagram\.com\/(?:p|reel|tv)|facebook\.com|fb\.watch/.test(u));
      if (vidLink && !mainCol.querySelector("iframe")) {
        const wrap = document.createElement("div");
        wrap.innerHTML = buildInAppMediaHtml(vidLink, "video");
        const actBar = mainCol.querySelector(".xf-x-actions");
        if (actBar && wrap.firstElementChild) mainCol.insertBefore(wrap.firstElementChild, actBar);
      }

      mainCol.querySelectorAll("img").forEach(img => {
        const s = img.src || "";
        if (/\.(mp4|webm|mov|m4v)(\?|$)/i.test(s) || s.includes("/video/upload/")) {
          const wrap = document.createElement("div");
          wrap.innerHTML = buildInAppMediaHtml(s, "video");
          if (wrap.firstElementChild) img.replaceWith(wrap.firstElementChild);
        } else if (/\.(mp3|wav|ogg|m4a)(\?|$)/i.test(s)) {
          const wrap = document.createElement("div");
          wrap.innerHTML = buildInAppMediaHtml(s, "audio");
          if (wrap.firstElementChild) img.replaceWith(wrap.firstElementChild);
        }
      });
    });
  }
  setInterval(upgradeFeedEmbeds, 500);
  const studioModal = document.createElement("div");
  studioModal.id = "xms-studio-modal";
  studioModal.style.cssText = "display:none;position:fixed;inset:0;z-index:4100;background:#060e14;color:#f1f5f9;flex-direction:column;";
  document.body.appendChild(studioModal);

  function openRichMediaStudio({ target = "post", initialTab = "camera" } = {}) {
    let tab = initialTab;
    let facingMode = "user";
    let stream = null;
    let recorder = null;
    let chunks = [];
    let previewUrl = "";
    let mediaKind = "image";
    let caption = "";
    let isRecording = false;

    function stopTracks() {
      if (stream) {
        stream.getTracks().forEach(t => t.stop());
        stream = null;
      }
    }

    function getSupportedMime(isAudioOnly) {
      const candidates = isAudioOnly
        ? ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"]
        : ["video/webm;codecs=vp8,opus", "video/webm", "video/mp4"];
      if (typeof MediaRecorder === "undefined") return "";
      return candidates.find(m => MediaRecorder.isTypeSupported(m)) || "";
    }

    async function startLiveCamera(withAudio = false) {
      stopTracks();
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: withAudio
        });
        const v = $("xms-live-video");
        if (v) v.srcObject = stream;
      } catch (err) {
        const msg = $("xms-cam-msg");
        if (msg) msg.textContent = "Webcam blocked or unavailable—tap Device Cam / File below to capture directly from your phone camera.";
      }
    }

    function drawStudio() {
      const previewBox = previewUrl
        ? `<div style="display:flex;flex-direction:column;gap:8px;">
            ${buildInAppMediaHtml(previewUrl, mediaKind)}
            <button type="button" id="xms-clear-prev" class="xf-glass-btn" style="align-self:flex-start;">✕ Replace Media</button>
          </div>`
        : "";

      let tabBody = "";
      if (tab === "camera") {
        tabBody = `
          <div style="position:relative;border-radius:18px;overflow:hidden;background:#000;aspect-ratio:3/4;max-height:46dvh;display:flex;align-items:center;justify-content:center;">
            <video id="xms-live-video" autoplay playsinline muted style="width:100%;height:100%;object-fit:cover;transform:${facingMode === "user" ? "scaleX(-1)" : "none"};"></video>
            <div id="xms-cam-msg" style="position:absolute;padding:14px;text-align:center;font-size:12.5px;opacity:0.85;"></div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-around;padding:6px 0;">
            <button type="button" id="xms-flip-btn" class="xf-glass-btn">🔄 Flip (${facingMode === "user" ? "Selfie" : "Back"})</button>
            <button type="button" id="xms-snap-btn" style="width:62px;height:62px;border-radius:50%;border:4px solid #fff;background:rgba(255,255,255,0.3);cursor:pointer;" title="Take Selfie / Photo"></button>
            <button type="button" id="xms-native-cam-btn" class="xf-glass-btn">📱 Device Cam</button>
            <input type="file" id="xms-native-cam-inp" accept="image/*" capture="user" hidden>
          </div>
        `;
      } else if (tab === "video") {
        tabBody = `
          <div style="position:relative;border-radius:18px;overflow:hidden;background:#000;aspect-ratio:16/9;max-height:40dvh;display:flex;align-items:center;justify-content:center;">
            <video id="xms-live-video" autoplay playsinline muted style="width:100%;height:100%;object-fit:cover;"></video>
            <div id="xms-cam-msg" style="position:absolute;padding:14px;text-align:center;font-size:12.5px;opacity:0.85;"></div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
            <button type="button" id="xms-vid-rec-btn" class="xf-glass-btn active" style="${isRecording ? "background:#ef4444;border-color:#ef4444;" : ""}">
              ${isRecording ? "⏹ Stop & Upload Video" : "🔴 Record Live Video"}
            </button>
            <button type="button" id="xms-vid-pick-btn" class="xf-glass-btn">📁 Upload Video File</button>
            <input type="file" id="xms-vid-pick-inp" accept="video/*" hidden>
          </div>
        `;
      } else if (tab === "audio") {
        tabBody = `
          <div style="padding:26px 16px;border-radius:18px;border:1px solid rgba(148,163,184,0.2);background:rgba(255,255,255,0.03);text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;">
            <div style="font-size:42px;">🎙️</div>
            <div id="xms-aud-status" style="font-size:13.5px;font-weight:750;">${isRecording ? "Recording microphone live..." : "Record a voice note or upload an audio track"}</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
              <button type="button" id="xms-aud-rec-btn" class="xf-glass-btn active" style="${isRecording ? "background:#ef4444;border-color:#ef4444;" : ""}">
                ${isRecording ? "⏹ Stop & Upload Audio" : "● Record Voice"}
              </button>
              <button type="button" id="xms-aud-pick-btn" class="xf-glass-btn">🎵 Upload Audio File</button>
              <input type="file" id="xms-aud-pick-inp" accept="audio/*" hidden>
            </div>
          </div>
        `;
      } else {
        tabBody = `
          <div style="padding:16px;border-radius:18px;border:1px solid rgba(56,189,248,0.3);background:rgba(56,189,248,0.06);display:flex;flex-direction:column;gap:10px;">
            <div style="font-size:13px;font-weight:800;color:#38bdf8;">🔗 EMBED VIDEO FROM ANY PLATFORM</div>
            <div style="font-size:12px;opacity:0.75;">Paste a link from <b>YouTube, YouTube Shorts, TikTok, Instagram Reels, or Facebook</b>—it plays directly inside the app.</div>
            <div style="display:flex;gap:8px;">
              <input id="xms-embed-inp" class="field-input" placeholder="https://tiktok.com... or https://youtu.be..." style="flex:1;background:rgba(255,255,255,0.08);color:#fff;">
              <button type="button" id="xms-embed-apply" class="xf-glass-btn active">Preview</button>
            </div>
          </div>
        `;
      }

      studioModal.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid rgba(148,163,184,0.15);">
          <button type="button" id="xms-close" style="border:0;background:transparent;color:#fff;font-size:20px;cursor:pointer;">✕</button>
          <strong style="font-size:14.5px;">${target === "status" ? "New Status Media" : "Rich Media Studio"}</strong>
          <button type="button" id="xms-post-btn" class="xf-glass-btn active" style="padding:7px 18px;">${target === "status" ? "Post Status" : "Post to Feed"}</button>
        </div>

        <div style="display:flex;gap:6px;padding:10px 14px;border-bottom:1px solid rgba(148,163,184,0.12);overflow-x:auto;">
          <button type="button" class="xf-glass-btn ${tab === "camera" ? "active" : ""}" data-xms-tab="camera">🤳 Selfie / Photo</button>
          <button type="button" class="xf-glass-btn ${tab === "video" ? "active" : ""}" data-xms-tab="video">🎥 Video</button>
          <button type="button" class="xf-glass-btn ${tab === "audio" ? "active" : ""}" data-xms-tab="audio">🎙️ Audio</button>
          <button type="button" class="xf-glass-btn ${tab === "embed" ? "active" : ""}" data-xms-tab="embed">🔗 Embed Link</button>
        </div>

        <div style="flex:1;overflow-y:auto;padding:14px 16px;display:flex;flex-direction:column;gap:12px;">
          ${previewUrl ? previewBox : tabBody}
          <textarea id="xms-caption" rows="2" placeholder="Write a caption (#hashtags & @mentions supported)..." style="width:100%;background:rgba(255,255,255,0.06);border:1px solid rgba(148,163,184,0.2);border-radius:14px;padding:11px;color:#fff;font-size:15px;outline:none;resize:none;">${caption}</textarea>
        </div>
      `;

    studioModal.style.display = "flex";
      $("xms-close").onclick = () => { stopTracks(); studioModal.style.display = "none"; };
      $("xms-caption").oninput = e => { caption = e.target.value; };

      studioModal.querySelectorAll("[data-xms-tab]").forEach(btn => {
        btn.onclick = () => {
          stopTracks();
          isRecording = false;
          tab = btn.dataset.xmsTab;
          drawStudio();
        };
      });

      if ($("xms-clear-prev")) {
        $("xms-clear-prev").onclick = () => { previewUrl = ""; drawStudio(); };
      }

      async function handleUploadedFile(file, kind) {
        if (!file) return;
        const postBtn = $("xms-post-btn");
        if (postBtn) { postBtn.disabled = true; postBtn.textContent = "Uploading..."; }
        try {
          previewUrl = await uploadMediaFileDirect(file);
          mediaKind = kind;
          stopTracks();
          drawStudio();
        } catch (err) {
          alert("Upload failed: " + err.message);
        } finally {
          if ($("xms-post-btn")) {
            $("xms-post-btn").disabled = false;
            $("xms-post-btn").textContent = target === "status" ? "Post Status" : "Post to Feed";
          }
        }
      }

      if (!previewUrl && tab === "camera") {
        startLiveCamera(false);
        $("xms-flip-btn").onclick = () => { facingMode = facingMode === "user" ? "environment" : "user"; startLiveCamera(false); };
        $("xms-native-cam-btn").onclick = () => $("xms-native-cam-inp").click();
        $("xms-native-cam-inp").onchange = e => handleUploadedFile(e.target.files?.[0], "image");
        $("xms-snap-btn").onclick = () => {
          const v = $("xms-live-video");
          if (!v || !v.videoWidth) return alert("Camera not ready yet—tap Device Cam to capture directly from your phone camera.");
          const c = document.createElement("canvas");
          c.width = v.videoWidth;
          c.height = v.videoHeight;
          const ctx = c.getContext("2d");
          if (facingMode === "user") { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
          ctx.drawImage(v, 0, 0);
          c.toBlob(b => {
            if (b) handleUploadedFile(new File([b], `selfie-${Date.now()}.jpg`, { type: "image/jpeg" }), "image");
          }, "image/jpeg", 0.9);
        };
      }

      if (!previewUrl && tab === "video") {
        startLiveCamera(true);
        $("xms-vid-pick-btn").onclick = () => $("xms-vid-pick-inp").click();
        $("xms-vid-pick-inp").onchange = e => handleUploadedFile(e.target.files?.[0], "video");
        $("xms-vid-rec-btn").onclick = () => {
          if (isRecording && recorder) { recorder.stop(); return; }
          if (!stream) return alert("Camera stream unavailable—tap Upload Video File instead.");
          chunks = [];
          const mime = getSupportedMime(false);
          recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
          recorder.ondataavailable = ev => { if (ev.data.size) chunks.push(ev.data); };
          recorder.onstop = () => {
            isRecording = false;
            const blob = new Blob(chunks, { type: mime || "video/webm" });
            handleUploadedFile(new File([blob], `live-video-${Date.now()}.webm`, { type: blob.type }), "video");
          };
          recorder.start();
          isRecording = true;
          drawStudio();
        };
      }

      if (!previewUrl && tab === "audio") {
        $("xms-aud-pick-btn").onclick = () => $("xms-aud-pick-inp").click();
        $("xms-aud-pick-inp").onchange = e => handleUploadedFile(e.target.files?.[0], "audio");
        $("xms-aud-rec-btn").onclick = async () => {
          if (isRecording && recorder) { recorder.stop(); return; }
          try {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            chunks = [];
            const mime = getSupportedMime(true);
            recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
            recorder.ondataavailable = ev => { if (ev.data.size) chunks.push(ev.data); };
            recorder.onstop = () => {
              isRecording = false;
              stopTracks();
              const blob = new Blob(chunks, { type: mime || "audio/webm" });
              handleUploadedFile(new File([blob], `voice-${Date.now()}.webm`, { type: blob.type }), "audio");
            };
            recorder.start();
            isRecording = true;
            drawStudio();
          } catch (err) {
            alert("Microphone access blocked: " + err.message);
          }
        };
      }

      if (!previewUrl && tab === "embed") {
        $("xms-embed-apply").onclick = () => {
          const raw = $("xms-embed-inp").value.trim();
          if (!raw.startsWith("http")) return alert("Paste a valid https:// video link from TikTok, YouTube, Instagram, or Facebook.");
          previewUrl = raw;
          mediaKind = "video";
          drawStudio();
        };
      }

      $("xms-post-btn").onclick = async () => {
        if (!previewUrl && !caption.trim()) return alert("Capture/upload media, paste a video link, or write a caption first.");
        const btn = $("xms-post-btn");
        btn.disabled = true;
        btn.textContent = "Publishing...";
        try {
          if (target === "status") {
            await window.api("/api/statuses", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                type: previewUrl ? mediaKind : "text",
                media_url: mediaKind !== "audio" ? previewUrl : "",
                audio_url: mediaKind === "audio" ? previewUrl : "",
                text_content: caption.trim(),
                caption: caption.trim()
              })
            });
          } else {
            await window.api("/api/field-posts", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                scope: "public_field",
                media_type: previewUrl ? mediaKind : "text",
                media_url: previewUrl,
                media_urls: previewUrl ? [previewUrl] : [],
                content: caption.trim()
              })
            });
          }
          stopTracks();
          studioModal.style.display = "none";
          document.querySelector('.glass-nav-btn[data-tab="status"]')?.click();
        } catch (err) {
          alert("Publish failed: " + err.message);
        } finally {
          btn.disabled = false;
        }
      };
    }

    drawStudio();
  }

  window.openRichMediaStudio = openRichMediaStudio;

  // Hook WhatsApp Camera FAB (#xf-wa-cam-btn) & add dedicated "🎥 Cam / Video / Audio" pill on Updates
  document.addEventListener("click", e => {
    if (e.target.closest("#xf-wa-cam-btn")) {
      e.stopImmediatePropagation();
      openRichMediaStudio({ target: "status", initialTab: "camera" });
    }
  }, true);

  const mediaPill = document.createElement("button");
  mediaPill.type = "button";
  mediaPill.className = "xf-glass-btn active";
  mediaPill.style.cssText = "position:fixed;right:18px;bottom:146px;z-index:45;padding:9px 14px;font-size:12px;display:none;box-shadow:0 8px 22px rgba(0,0,0,0.35);border-color:rgba(16,185,129,0.5);";
  mediaPill.textContent = "🎥 Cam / Video / Audio";
  mediaPill.onclick = () => openRichMediaStudio({ target: "post", initialTab: "camera" });
  document.body.appendChild(mediaPill);

  setInterval(() => {
    const isStatus = document.body.classList.contains("xf-status-active");
    mediaPill.style.display = isStatus ? "inline-flex" : "none";
  }, 350);
});
