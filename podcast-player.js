(() => {
  const st = document.createElement("style");
  st.textContent = `
    .xpod-card {
      margin-top: 6px; padding: 14px 16px; border-radius: 18px;
      background: linear-gradient(135deg, rgba(12, 26, 38, 0.95), rgba(20, 14, 40, 0.95));
      border: 1px solid rgba(56, 189, 248, 0.34);
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.08);
      display: flex; flex-direction: column; gap: 11px;
    }
    .xpod-head {
      display: flex; align-items: center; justify-content: space-between;
      font-size: 10.5px; font-weight: 800; letter-spacing: 0.6px; color: #38bdf8;
    }
    .xpod-top { display: flex; align-items: center; gap: 12px; }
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
      flex: 1; height: 34px; display: flex; align-items: center; gap: 3px; cursor: pointer;
    }
    .xpod-bar {
      flex: 1; border-radius: 999px; background: rgba(148, 163, 184, 0.28);
      transition: background 0.15s;
    }
    .xpod-bar.active {
      background: linear-gradient(180deg, #38bdf8, #a855f7);
    }
    @keyframes xpodPulse {
      0%, 100% { transform: scaleY(0.68); }
      50% { transform: scaleY(1.16); }
    }
    .xpod-card.playing .xpod-bar.active {
      animation: xpodPulse 0.7s ease-in-out infinite;
    }
    .xpod-speed {
      padding: 4px 9px; border-radius: 999px;
      border: 1px solid rgba(56, 189, 248, 0.35);
      background: rgba(56, 189, 248, 0.12);
      color: #38bdf8; font-size: 11px; font-weight: 800; cursor: pointer;
    }
    .xpod-foot {
      display: flex; justify-content: space-between;
      font-size: 11px; color: #94a3b8; font-weight: 650;
      font-variant-numeric: tabular-nums;
    }
  `;
  document.head.appendChild(st);

  const WAVE_HEIGHTS = Array.from({ length: 28 }, (_, i) => 24 + ((i * 37) % 68));

  function buildPodcastCard(audioUrl) {
    const wrap = document.createElement("div");
    wrap.className = "xpod-card";
    wrap.innerHTML = `
      <div class="xpod-head">
        <span>🎙️ SUPER PODCAST · AUDIO STREAM</span>
        <button type="button" class="xpod-speed">1.0x</button>
      </div>
      <div class="xpod-top">
        <button type="button" class="xpod-play" title="Play / Pause">▶</button>
        <div class="xpod-wave" title="Tap anywhere on waveform to seek">
          ${WAVE_HEIGHTS.map((h, i) => `<div class="xpod-bar" style="height:${h}%;animation-delay:${(i % 5) * 0.1}s;"></div>`).join("")}
        </div>
      </div>
      <div class="xpod-foot">
        <span class="xpod-cur">0:00</span>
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
    const speeds = [1, 1.5, 2];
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

    speedBtn.onclick = e => {
      e.stopPropagation();
      speedIdx = (speedIdx + 1) % speeds.length;
      audio.playbackRate = speeds[speedIdx];
      speedBtn.textContent = speeds[speedIdx].toFixed(1) + "x";
    };

    return wrap;
  }
   function upgradeFeedAudioPosts() {
    document.querySelectorAll("#xf-feed-list .xf-post, #xt-thread-modal").forEach(container => {
      // 1. Upgrade any raw <audio> tags not yet inside .xpod-card
      container.querySelectorAll("audio").forEach(aud => {
        if (aud.closest(".xpod-card")) return;
        const src = aud.src || aud.querySelector("source")?.src;
        if (!src) return;
        const holder = aud.closest("div") || aud;
        holder.replaceWith(buildPodcastCard(src));
      });

      // 2. Upgrade <video> tags that are audio streams
      container.querySelectorAll("video").forEach(vid => {
        const src = vid.src || "";
        const isAudioExt = /\.(mp3|wav|ogg|m4a)(\?|$)/i.test(src);
        const isAudioWebm = /\.webm(\?|$)/i.test(src) && vid.readyState >= 1 && vid.videoWidth === 0;
        if (isAudioExt || isAudioWebm) {
          const holder = vid.closest("div") || vid;
          holder.replaceWith(buildPodcastCard(src));
        }
      });

      // 3. Upgrade <img> tags created when media_type="audio" fell through to <img> (including Cloudinary .webm / /video/upload/)
      container.querySelectorAll("img").forEach(img => {
        if (img.classList.contains("xf-post-av") || img.width <= 36) return;
        const src = img.src || "";
        const isAudioSrc = /\.(mp3|wav|ogg|m4a|webm)(\?|$)/i.test(src) || (src.includes("/video/upload/") && img.naturalWidth === 0 && img.complete);
        if (isAudioSrc) {
          img.replaceWith(buildPodcastCard(src));
        }
      });
    });
  }

  setInterval(upgradeFeedAudioPosts, 300);
})();

