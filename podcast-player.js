(() => {
  const st = document.createElement("style");
  st.textContent = `
    .xpod-card {
      position: relative; overflow: hidden;
      width: 100%; box-sizing: border-box; cursor: pointer;
      margin-top: 8px; padding: 16px 18px; border-radius: 22px;
      background: radial-gradient(circle at 12% 15%, rgba(56, 189, 248, 0.16), transparent 48%),
                  radial-gradient(circle at 88% 85%, rgba(168, 85, 247, 0.16), transparent 52%),
                  linear-gradient(155deg, rgba(8, 18, 28, 0.96), rgba(15, 12, 32, 0.96));
      border: 1px solid rgba(56, 189, 248, 0.32);
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.12);
      display: flex; flex-direction: column; gap: 12px;
      transition: border-color 0.25s ease, box-shadow 0.25s ease;
    }
    .xpod-card.playing {
      border-color: rgba(168, 85, 247, 0.65);
      box-shadow: 0 16px 42px rgba(56, 189, 248, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.18);
    }
    .xpod-top-meta {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
    }
    .xpod-pill {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 4px 10px; border-radius: 999px;
      background: rgba(56, 189, 248, 0.14); border: 1px solid rgba(56, 189, 248, 0.3);
      font-size: 10px; font-weight: 850; letter-spacing: 0.7px; color: #38bdf8;
    }
    .xpod-live-dot {
      width: 6px; height: 6px; border-radius: 50%; background: #38bdf8;
    }
    .xpod-card.playing .xpod-live-dot {
      background: #a855f7; box-shadow: 0 0 8px #a855f7;
    }
    .xpod-title {
      font-size: 15.5px; font-weight: 850; line-height: 1.32; color: #f8fafc;
      letter-spacing: -0.2px;
    }
    .xpod-desc {
      font-size: 12.8px; line-height: 1.48; color: #cbd5e1; opacity: 0.88;
      display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
    }
    .xpod-deck {
      display: flex; align-items: center; gap: 12px;
      padding: 10px 12px; border-radius: 16px;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.08);
    }
    .xpod-play {
      width: 46px; height: 46px; border-radius: 50%; border: 0; flex-shrink: 0;
      background: linear-gradient(135deg, #38bdf8 0%, #818cf8 50%, #c084fc 100%);
      color: #040911; font-size: 16px; font-weight: 900;
      display: grid; place-items: center; cursor: pointer;
      box-shadow: 0 0 22px rgba(56, 189, 248, 0.45);
      transition: transform 0.15s ease, box-shadow 0.2s ease;
    }
    .xpod-play:active { transform: scale(0.92); }
    .xpod-wave {
      flex: 1; height: 36px; display: flex; align-items: center; gap: 3px; cursor: pointer;
    }
    .xpod-bar {
      flex: 1; border-radius: 999px; background: rgba(148, 163, 184, 0.24);
      transition: background 0.15s ease;
    }
    .xpod-bar.active {
      background: linear-gradient(180deg, #38bdf8, #c084fc);
    }
    @keyframes xpodEq {
      0%, 100% { transform: scaleY(0.62); }
      50% { transform: scaleY(1.18); }
    }
    .xpod-card.playing .xpod-bar.active {
      animation: xpodEq 0.65s ease-in-out infinite;
    }
    .xpod-controls {
      display: flex; align-items: center; justify-content: space-between;
      font-size: 11px; color: #94a3b8; font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    .xpod-mini-btn {
      padding: 4px 9px; border-radius: 999px;
      border: 1px solid rgba(148, 163, 184, 0.24);
      background: rgba(255, 255, 255, 0.05);
      color: #e2e8f0; font-size: 10.5px; font-weight: 800; cursor: pointer;
    }
    .xpod-mini-btn:hover { border-color: #38bdf8; color: #38bdf8; }
  `;
  document.head.appendChild(st);

  const WAVE_HEIGHTS = Array.from({ length: 34 }, (_, i) => 22 + ((i * 41) % 72));

  function buildPodcastCard(audioUrl, headline = "", description = "") {
    const wrap = document.createElement("div");
    wrap.className = "xpod-card";

    const titleText = headline || "Voice Broadcast & Audio Note";
    const descHtml = description ? `<div class="xpod-desc">${description}</div>` : "";

    wrap.innerHTML = `
      <div class="xpod-top-meta">
        <span class="xpod-pill"><span class="xpod-live-dot"></span> SUPER AUDIO · PODCAST</span>
        <div style="display:flex;gap:5px;">
          <button type="button" class="xpod-mini-btn xpod-skip-back" title="Rewind 10s">-10s</button>
          <button type="button" class="xpod-mini-btn xpod-skip-fwd" title="Forward 10s">+10s</button>
          <button type="button" class="xpod-mini-btn xpod-speed" title="Playback Speed">1.0x</button>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:4px;">
        <div class="xpod-title">${titleText}</div>
        ${descHtml}
      </div>

      <div class="xpod-deck">
        <button type="button" class="xpod-play" title="Play / Pause">▶</button>
        <div class="xpod-wave" title="Tap anywhere on waveform to scrub">
          ${WAVE_HEIGHTS.map((h, i) => `<div class="xpod-bar" style="height:${h}%;animation-delay:${(i % 6) * 0.09}s;"></div>`).join("")}
        </div>
      </div>

      <div class="xpod-controls">
        <span class="xpod-cur">0:00</span>
        <span style="opacity:0.65;font-size:10px;">Tap waveform to seek</span>
        <span class="xpod-dur">0:00</span>
      </div>
      <audio src="${audioUrl}" preload="metadata" hidden></audio>
    `;
    const audio = wrap.querySelector("audio");
    const playBtn = wrap.querySelector(".xpod-play");
    const waveEl = wrap.querySelector(".xpod-wave");
    const bars = Array.from(wrap.querySelectorAll(".xpod-bar"));
    const curEl = wrap.querySelector(".xpod-cur");
    const durEl = wrap.querySelector(".xpod-dur");
    const speedBtn = wrap.querySelector(".xpod-speed");
    const backBtn = wrap.querySelector(".xpod-skip-back");
    const fwdBtn = wrap.querySelector(".xpod-skip-fwd");
    const speeds = [1, 1.25, 1.5, 2];
    let speedIdx = 0;

    const fmt = sec => (!isFinite(sec) || sec < 0)
      ? "0:00"
      : `${Math.floor(sec / 60)}:${Math.floor(sec % 60) < 10 ? "0" : ""}${Math.floor(sec % 60)}`;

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
        document.querySelectorAll(".xpod-card audio").forEach(a => {
          if (a !== audio) a.pause();
        });
        document.querySelectorAll(".xpod-card").forEach(c => {
          if (c !== wrap) {
            c.classList.remove("playing");
            const b = c.querySelector(".xpod-play");
            if (b) b.textContent = "▶";
          }
        });
        audio.play().catch(() => {});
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

    backBtn.onclick = e => {
      e.stopPropagation();
      audio.currentTime = Math.max(0, audio.currentTime - 10);
    };
    fwdBtn.onclick = e => {
      e.stopPropagation();
      if (audio.duration) audio.currentTime = Math.min(audio.duration, audio.currentTime + 10);
    };

    speedBtn.onclick = e => {
      e.stopPropagation();
      speedIdx = (speedIdx + 1) % speeds.length;
      audio.playbackRate = speeds[speedIdx];
      speedBtn.textContent = speeds[speedIdx].toFixed(speedIdx === 1 ? 2 : 1) + "x";
    };
    wrap.onclick = e => {
      if (e.target.closest("button, .xpod-wave")) return;
      const postId = wrap.closest(".xf-post")?.dataset?.postId;
      if (postId && typeof window.openXThreadDetail === "function") {
        window.openXThreadDetail(postId);
      }
    };
    wrap.addEventListener("click", e => {
      if (e.target.closest("button, .xpod-wave")) return;
      e.stopPropagation();
      const postCard = wrap.closest("[data-post-id]") || wrap.closest(".xf-post");
      const postId = postCard?.dataset?.postId;
      if (!postId) return;
      if (typeof window.openXThreadDetail === "function") {
        window.openXThreadDetail(postId);
      } else {
        postCard.querySelector("[data-x-com]")?.click();
      }
    });

    return wrap;
  }

  // Extract Episode Headline & Show Notes from post text so it renders cleanly inside the Podcast Card
      function extractEpisodeContext(container) {
    const scope = container.querySelector(".xf-post-main") || container;
    const textEl = scope.querySelector(".xt-post-body-text") || Array.from(scope.querySelectorAll("div")).find(el =>
      (el.style.whiteSpace === "pre-wrap" || getComputedStyle(el).whiteSpace === "pre-wrap") &&
      !el.closest(".xpod-card") &&
      el.children.length === 0
    );
    if (!textEl) return { headline: "", description: "" };

    const raw = textEl.textContent.trim();
    if (!raw) return { headline: "", description: "" };

    const lines = raw.split("\n").map(l => l.trim()).filter(Boolean);
    const headline = (lines.at(0) || "").replace(/^🎙️\s*/, "");
    const description = lines.slice(1).join(" ");
    textEl.style.display = "none";
    return { headline, description };
  }



  function upgradeFeedAudioPosts() {
    document.querySelectorAll("#xf-feed-list .xf-post, #xt-thread-modal").forEach(container => {
      if (container.querySelector(".xpod-card")) return;

      // 1. Check raw <audio>
      const aud = container.querySelector("audio");
      if (aud) {
        const src = aud.src || aud.querySelector("source")?.src;
        if (src) {
          const { headline, description } = extractEpisodeContext(container);
          (aud.closest("div") || aud).replaceWith(buildPodcastCard(src, headline, description));
          return;
        }
      }

      // 2. Check <video> pointing to audio stream
      const vid = container.querySelector("video");
      if (vid) {
        const src = vid.src || "";
        const isAudioExt = /\.(mp3|wav|ogg|m4a)(\?|$)/i.test(src);
        const isAudioWebm = /\.webm(\?|$)/i.test(src) && vid.readyState >= 1 && vid.videoWidth === 0;
        if (isAudioExt || isAudioWebm) {
          const { headline, description } = extractEpisodeContext(container);
          (vid.closest("div") || vid).replaceWith(buildPodcastCard(src, headline, description));
          return;
        }
      }

      // 3. Check <img> fallback created for audio URLs
      container.querySelectorAll("img").forEach(img => {
        if (img.classList.contains("xf-post-av") || img.width <= 36) return;
        const src = img.src || "";
        const isAudioSrc = /\.(mp3|wav|ogg|m4a|webm)(\?|$)/i.test(src) || (src.includes("/video/upload/") && img.naturalWidth === 0 && img.complete);
        if (isAudioSrc) {
          const { headline, description } = extractEpisodeContext(container);
          img.replaceWith(buildPodcastCard(src, headline, description));
        }
      });
    });
  }

  setInterval(upgradeFeedAudioPosts, 300);
})();
