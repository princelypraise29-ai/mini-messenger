(() => {
  const $ = id => document.getElementById(id);

  let avnActive = false;
  let avnState = "OFF"; // 'OFF' | 'CALIBRATING' | 'LISTENING' | 'RECORDING' | 'SENDING' | 'PLAYBACK_PAUSE'
  let micStream = null;
  let audioCtx = null;
  let analyser = null;
  let rafId = null;
  let recorder = null;
  let recStream = null;
  let chunks = [];
  let recordStartTime = 0;
  let trackedConvoId = "";

  // Acoustic & Privacy Thresholds
  let noiseFloor = 0.015;
  let speechFrames = 0;
  let lastSpeechAt = 0;
  let lastActivityAt = 0;
  const SILENCE_SEND_MS = 1400;
  const PRIVACY_SHUTOFF_MS = 25000;
  const MIN_CLIP_MS = 700;

  // Passively capture active conversation ID whenever user opens or loads a chat
  const origFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = typeof input === "string" ? input : (input?.url || "");
    const m = url.match(/\/api\/(?:conversations|chats)\/([a-zA-Z0-9_-]{8,})/);
    if (m && m[1]) trackedConvoId = m[1];
    return origFetch(input, init);
  };

  function resolveActiveConvoId() {
    if (trackedConvoId) return trackedConvoId;
    if (typeof activeConvoId !== "undefined" && activeConvoId) return activeConvoId;
    if (window.activeConvoId) return window.activeConvoId;
    const activeRow = document.querySelector("[data-convo-id].active, [data-chat-id].active, .chat-item.active");
    return activeRow?.dataset?.convoId || activeRow?.dataset?.chatId || "";
  }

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

  function showAvnToast(msg) {
    let toast = $("avn-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "avn-toast";
      toast.style.cssText = "position:fixed;top:68px;left:50%;transform:translateX(-50%);z-index:4700;padding:7px 14px;border-radius:999px;background:rgba(8,18,28,0.94);color:#38bdf8;border:1px solid rgba(56,189,248,0.35);font-size:12px;font-weight:800;pointer-events:none;transition:opacity 0.25s;";
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.style.opacity = "1";
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { toast.style.opacity = "0"; }, 2600);
  }

  function updateAvnButtons() {
    const btn = $("handsfree-toggle-btn");
    const quickBtn = $("quick-autovn-btn");
    const labels = {
      OFF: ["Auto VN: Off", "Auto VN"],
      CALIBRATING: ["Calibrating...", "Calibrating..."],
      LISTENING: ["Auto VN: Listening...", "Listening..."],
      RECORDING: ["🔴 Recording...", "🔴 Speaking..."],
      SENDING: ["Sending VN...", "Sending..."],
      PLAYBACK_PAUSE: ["🔊 Playing Reply...", "🔊 Listening..."]
    };
    const [fullTxt, shortTxt] = labels[avnState] || labels.OFF;

    [btn, quickBtn].forEach((el, idx) => {
      if (!el) return;
      el.classList.toggle("on", avnActive);
      el.textContent = idx === 0 ? fullTxt : shortTxt;
      el.style.background = avnState === "RECORDING" ? "#ef4444" : "";
      el.style.color = avnState === "RECORDING" ? "#fff" : "";
    });
  }

  async function uploadAndSendVoiceNote(blob, durationSec) {
    const convoId = resolveActiveConvoId();
    if (!convoId) {
      showAvnToast("Tap a chat first so Auto VN knows who to send to");
      return;
    }

    try {
      const fd = new FormData();
      const ext = (blob.type || "").includes("mp4") ? "m4a" : "webm";
      fd.append("media", blob, `autovn-${Date.now()}.${ext}`);

      const upRes = await origFetch("/api/upload", {
        method: "POST",
        headers: getAuthHeaders(),
        body: fd
      });
      const upData = await upRes.json();
      if (!upRes.ok || !upData.url) throw new Error(upData.error || "Upload failed");

      const payload = {
        conversation_id: convoId,
        convoId,
        type: "voice",
        media_type: "voice",
        media_url: upData.url,
        url: upData.url,
        duration: durationSec,
        content: ""
      };

      // Send via REST endpoint so it persists immediately and broadcasts over Socket.io
      const msgRes = await origFetch(`/api/conversations/${convoId}/messages`, {
        method: "POST",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload)
      });

      if (!msgRes.ok) {
        // Fallback to /api/messages if your app.js uses flat /api/messages
        await origFetch("/api/messages", {
          method: "POST",
          headers: getAuthHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify(payload)
        });
      }

      showAvnToast(`✅ Voice note sent (${durationSec}s)`);
    } catch (err) {
      showAvnToast("⚠️ VN error: " + err.message);
    }
  }
  function startSegmentRecording() {
    if (!micStream || (recorder && recorder.state === "recording")) return;
    chunks = [];
    recordStartTime = Date.now();

    // Clone the mic stream so AudioContext analysis never blocks MediaRecorder data chunks
    recStream = micStream.clone();
    const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find(m => MediaRecorder.isTypeSupported(m)) || "";
    recorder = mime ? new MediaRecorder(recStream, { mimeType: mime }) : new MediaRecorder(recStream);

    recorder.ondataavailable = ev => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onstop = async () => {
      if (recStream) {
        recStream.getTracks().forEach(t => t.stop());
        recStream = null;
      }

      const elapsedMs = Date.now() - recordStartTime;
      const durationSec = Math.max(1, Math.round(elapsedMs / 1000));
      const blob = new Blob(chunks, { type: mime || "audio/webm" });
      chunks = [];

      if (elapsedMs >= MIN_CLIP_MS && blob.size > 100) {
        avnState = avnActive ? "SENDING" : "OFF";
        updateAvnButtons();
        await uploadAndSendVoiceNote(blob, durationSec);
      }

      if (avnActive) {
        avnState = "LISTENING";
        speechFrames = 0;
        lastActivityAt = Date.now();
        updateAvnButtons();
      } else {
        avnState = "OFF";
        updateAvnButtons();
      }
    };

    recorder.start(150);
    avnState = "RECORDING";
    lastSpeechAt = Date.now();
    updateAvnButtons();
  }

  function stopHandsFreeMode(reason = "") {
    avnActive = false;
    avnState = "OFF";
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (recorder && recorder.state === "recording") {
      try { recorder.stop(); } catch (_) {}
    }
    if (recStream) {
      recStream.getTracks().forEach(t => t.stop());
      recStream = null;
    }
    if (micStream) {
      micStream.getTracks().forEach(t => t.stop());
      micStream = null;
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
    updateAvnButtons();
    if (reason) showAvnToast(reason);
  }

  async function startHandsFreeMode() {
    try {
      micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
    } catch (err) {
      showAvnToast("Mic permission denied: " + err.message);
      return;
    }

    avnActive = true;
    avnState = "CALIBRATING";
    updateAvnButtons();

    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") await audioCtx.resume();

    const source = audioCtx.createMediaStreamSource(micStream);
    const bandpass = audioCtx.createBiquadFilter();
    bandpass.type = "bandpass";
    bandpass.frequency.value = 1200;
    bandpass.Q.value = 0.7;

    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(bandpass);
    bandpass.connect(analyser);

    const dataArr = new Uint8Array(analyser.fftSize);
    let calibSamples = [];
    const calibStart = Date.now();
    lastActivityAt = Date.now();

    function monitorVoiceLoop() {
      if (!avnActive || !analyser) return;

      const playingAudio = Array.from(document.querySelectorAll("audio")).find(a => !a.paused && !a.ended);
      if (playingAudio) {
        if (avnState === "LISTENING") {
          avnState = "PLAYBACK_PAUSE";
          updateAvnButtons();
        }
        lastActivityAt = Date.now();
        rafId = requestAnimationFrame(monitorVoiceLoop);
        return;
      } else if (avnState === "PLAYBACK_PAUSE") {
        avnState = "LISTENING";
        updateAvnButtons();
      }

      analyser.getByteTimeDomainData(dataArr);
      let sumSq = 0;
      for (let i = 0; i < dataArr.length; i++) {
        const norm = (dataArr[i] - 128) / 128;
        sumSq += norm * norm;
      }
      const rms = Math.sqrt(sumSq / dataArr.length);
      const now = Date.now();

      if (avnState === "CALIBRATING") {
        calibSamples.push(rms);
        if (now - calibStart >= 550) {
          const avgNoise = calibSamples.reduce((a, b) => a + b, 0) / Math.max(1, calibSamples.length);
          noiseFloor = Math.max(0.014, Math.min(0.065, avgNoise));
          avnState = "LISTENING";
          lastActivityAt = now;
          updateAvnButtons();
          showAvnToast("🎙️ Auto VN Ready — Speak naturally");
        }
        rafId = requestAnimationFrame(monitorVoiceLoop);
        return;
      }

      const speechThreshold = noiseFloor * 2.15 + 0.012;
      const isHumanVoice = rms > speechThreshold;

      if (avnState === "LISTENING") {
        if (isHumanVoice) {
          speechFrames++;
          if (speechFrames >= 12) {
            speechFrames = 0;
            lastActivityAt = now;
            startSegmentRecording();
          }
        } else {
          speechFrames = Math.max(0, speechFrames - 1);
          if (now - lastActivityAt >= PRIVACY_SHUTOFF_MS) {
            stopHandsFreeMode("🔒 Auto VN turned off after 25s of silence");
            return;
          }
        }
      } else if (avnState === "RECORDING") {
        if (isHumanVoice) {
          lastSpeechAt = now;
          lastActivityAt = now;
        } else if (now - lastSpeechAt >= SILENCE_SEND_MS) {
          if (recorder && recorder.state === "recording") {
            recorder.stop();
          }
        }
      }

      rafId = requestAnimationFrame(monitorVoiceLoop);
    }

    rafId = requestAnimationFrame(monitorVoiceLoop);
  }

  document.addEventListener("click", e => {
    const trigger = e.target.closest("#handsfree-toggle-btn, #quick-autovn-btn");
    if (!trigger) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (avnActive) {
      stopHandsFreeMode("Auto VN: Off");
    } else {
      startHandsFreeMode();
    }
  }, true);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && avnActive) {
      stopHandsFreeMode("🔒 Auto VN paused (app backgrounded)");
    }
  });

  const seenAudios = new WeakSet();
  setInterval(() => {
    if (!avnActive) return;
    const audios = Array.from(document.querySelectorAll("audio"));
    const latest = audios.at(-1);
    if (latest && !seenAudios.has(latest)) {
      seenAudios.add(latest);
      if (avnState === "LISTENING") {
        latest.play().catch(() => {});
      }
    }
  }, 600);
})();
