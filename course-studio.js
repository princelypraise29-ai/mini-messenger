window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const gf = document.createElement("link");
  gf.rel = "stylesheet";
  gf.href = "https://googleapis.com";
  document.head.appendChild(gf);

  const st = document.createElement("style");
  st.textContent = `
    #course-classroom-view {
      display: none; flex: 1; overflow: hidden; background: var(--bg); color: var(--text);
      flex-direction: row; height: 100%;
    }
    #course-classroom-view.open { display: flex; }

    /* Left Curriculum Outline */
    .cc-curriculum {
      width: 300px; flex-shrink: 0; border-right: 1px solid var(--border);
      background: var(--panel); display: flex; flex-direction: column; height: 100%;
    }
    .cc-curr-head { padding: 18px; border-bottom: 1px solid var(--border); display: flex; flex-direction: column; gap: 10px; }
    .cc-progress-bar { height: 7px; border-radius: 999px; background: rgba(128,128,128,0.18); overflow: hidden; }
    .cc-progress-fill { height: 100%; width: 0%; border-radius: 999px; background: linear-gradient(90deg, #25d366, var(--accent)); transition: width 0.35s ease; }
    .cc-lesson-list { flex: 1; overflow-y: auto; padding: 12px 10px; display: flex; flex-direction: column; gap: 8px; }
    .cc-lesson-item {
      display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 15px;
      cursor: pointer; border: 1px solid transparent; transition: all 0.16s ease;
    }
    .cc-lesson-item:hover { background: var(--accent-soft); }
    .cc-lesson-item.active { background: var(--out-solid); border-color: var(--out-border); }
    .cc-check-circle {
      width: 24px; height: 24px; border-radius: 50%; border: 2px solid var(--muted);
      display: grid; place-items: center; font-size: 11px; font-weight: 800; flex-shrink: 0;
    }
    .cc-check-circle.done { background: #25d366; border-color: #25d366; color: #fff; }

    /* Main Stage */
    .cc-stage { flex: 1; overflow-y: auto; padding: 28px 34px 80px; }
    .cc-stage-inner { max-width: 880px; margin: 0 auto; display: flex; flex-direction: column; gap: 22px; }
    .cc-toolbar {
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;
      padding: 16px 20px; border-radius: 20px; background: var(--panel); border: 1px solid var(--border);
    }

    /* Single "+ Add Element" Dropdown Menu */
    .mc-add-wrap { position: relative; display: inline-block; }
    .mc-dropdown-menu {
      display: none; position: absolute; top: calc(100% + 8px); left: 0; z-index: 90;
      width: 265px; padding: 8px; border-radius: 18px;
      background: var(--panel); backdrop-filter: blur(22px);
      border: 1px solid var(--border); box-shadow: 0 18px 44px rgba(15, 23, 42, 0.22);
      flex-direction: column; gap: 4px;
    }
    .mc-dropdown-menu.open { display: flex; }
    .mc-drop-item {
      display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px;
      border: 0; background: transparent; color: var(--text); text-align: left; cursor: pointer;
      font-size: 13.5px; font-weight: 650; transition: background 0.15s;
    }
    .mc-drop-item:hover { background: var(--accent-soft); }

    /* Modular Canvas & Click-to-Edit Blocks */
    .mc-canvas {
      min-height: 280px; padding: 20px; border-radius: 24px;
      border: 1.5px dashed var(--border); background: rgba(128,128,128,0.03);
      display: flex; flex-direction: column; gap: 18px; transition: border-color 0.2s;
    }
    .mc-canvas.drag-over { border-color: var(--accent); background: var(--accent-soft); }
    .mc-block {
      position: relative; padding: 20px 22px; border-radius: 18px;
      background: var(--panel); border: 1px solid var(--border);
      box-shadow: 0 6px 20px rgba(15, 23, 42, 0.04); transition: border-color 0.2s, box-shadow 0.2s;
    }
    .mc-block:hover { border-color: var(--accent); }
    .mc-block-bar {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid var(--border);
      font-size: 11.5px; font-weight: 750; color: var(--muted);
    }
    .mc-word-bar {
      display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
      padding: 8px 10px; border-radius: 12px; margin-bottom: 10px;
      background: rgba(128,128,128,0.08); border: 1px solid var(--border);
    }
    .mc-word-bar select, .mc-word-bar input[type="color"] {
      padding: 4px 7px; border-radius: 8px; border: 1px solid var(--border);
      background: var(--panel); color: var(--text); font-size: 12px;
    }
    .mc-editable-area {
      min-height: 70px; outline: none; line-height: 1.7; font-size: 16px;
    }

    /* Student Classroom Cards */
    .cc-video-frame {
      width: 100%; aspect-ratio: 16 / 9; border-radius: 20px; overflow: hidden;
      background: #070b10; border: 1px solid var(--border); box-shadow: 0 16px 38px rgba(0,0,0,0.2);
    }
    .cc-video-frame video, .cc-video-frame iframe { width: 100%; height: 100%; border: 0; object-fit: contain; }
    .cc-lesson-card {
      padding: 28px 30px; border-radius: 22px; background: var(--panel);
      border: 1px solid var(--border); box-shadow: 0 8px 26px rgba(15, 23, 42, 0.04);
    }
    .cc-resource-card {
      padding: 16px 18px; border-radius: 16px; border: 1px solid var(--border); background: var(--panel);
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
    }
    .cc-bonus-card {
      border-color: rgba(245, 158, 11, 0.45);
      background: linear-gradient(135deg, rgba(245, 158, 11, 0.1), var(--panel));
    }
    .cc-review-box {
      padding: 22px 24px; border-radius: 20px; background: var(--panel);
      border: 1px solid var(--out-border); display: flex; flex-direction: column; gap: 12px;
    }
    body.dark-mode #course-classroom-view { background: #0c1318; }
    @media (max-width: 820px) {
      #course-classroom-view { flex-direction: column; }
      .cc-curriculum { width: 100%; height: auto; max-height: 210px; border-right: 0; border-bottom: 1px solid var(--border); }
      .cc-stage { padding: 16px 16px 60px; }
    }
  `;
  document.head.appendChild(st);
  const activeChat = $("active-chat");
  const messagesEl = $("messages");
  const composerEl = $("composer");
  if (!activeChat || !messagesEl) return;

  const classroomEl = document.createElement("div");
  classroomEl.id = "course-classroom-view";
  classroomEl.innerHTML = `
    <div class="cc-curriculum">
      <div class="cc-curr-head">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <strong style="font-size:14px;" id="cc-mod-title">Module</strong>
          <span style="font-size:11.5px;font-weight:750;color:var(--accent);" id="cc-pct-label">0%</span>
        </div>
        <div class="cc-progress-bar"><div class="cc-progress-fill" id="cc-pct-fill"></div></div>
        <div style="display:flex;gap:6px;">
          <button type="button" id="cc-new-lesson-btn" class="primary-btn" style="display:none;flex:1;padding:8px;font-size:12px;">+ New Lesson</button>
          <button type="button" id="cc-view-reviews-btn" class="secondary-btn" style="display:none;padding:8px 10px;font-size:12px;" title="Private Student Feedback">💬 Reviews</button>
        </div>
      </div>
      <div class="cc-lesson-list" id="cc-lesson-list"></div>
    </div>
    <div class="cc-stage">
      <div class="cc-stage-inner" id="cc-stage-inner"></div>
    </div>
  `;
  activeChat.insertBefore(classroomEl, messagesEl);

  let ccState = {
    groupId: null,
    section: null,
    isStaff: false,
    lessons: [],
    completedIds: new Set(),
    activeLesson: null,
    creatorMode: false
  };

  function toggleChatVsClassroom(isOpen) {
    classroomEl.classList.toggle("open", isOpen);
    messagesEl.style.display = isOpen ? "none" : "flex";
    if (composerEl) composerEl.style.display = isOpen ? "none" : "flex";
    if ($("reply-bar")) $("reply-bar").style.display = "none";
    if ($("vn-preview-bar")) $("vn-preview-bar").style.display = "none";
  }

  window.openCourseModuleRoom = async function (grp, sec) {
    ccState.groupId = grp.id;
    ccState.section = sec;
    ccState.isStaff = ["owner", "admin", "instructor"].includes(grp.myRole);
    ccState.creatorMode = false;

    toggleChatVsClassroom(true);
    $("cc-mod-title").textContent = sec.title;
    $("cc-new-lesson-btn").style.display = ccState.isStaff ? "block" : "none";
    $("cc-view-reviews-btn").style.display = ccState.isStaff ? "inline-flex" : "none";
    $("cc-stage-inner").innerHTML = `<div style="text-align:center;padding:48px;color:var(--muted);">Loading classroom...</div>`;

    await refreshCourseLessons();
  };

  window.closeCourseModuleRoom = function () {
    toggleChatVsClassroom(false);
  };

  // Convert stored lesson into modular blocks (backwards compatible with earlier lessons)
  function extractLessonBlocks(les) {
    if (!les) return [];
    if (Array.isArray(les.materials) && les.materials.length && les.materials[0]?.__isBlock) {
      return les.materials.map(b => ({ ...b }));
    }
    const blocks = [];
    if (les.video_url) blocks.push({ __isBlock: true, type: "video", title: "Lesson Video", url: les.video_url });
    if (les.body_html) blocks.push({ __isBlock: true, type: "text", subtype: "body", html: les.body_html, font: les.font_family || "'Plus Jakarta Sans', sans-serif" });
    (les.materials || []).forEach(m => blocks.push({ __isBlock: true, type: "material", title: m.title || "Resource", url: m.url }));
    (les.bonuses || []).forEach(b => blocks.push({ __isBlock: true, type: "bonus", title: b.title || "Student Bonus", url: b.url }));
    return blocks;
  }

  async function refreshCourseLessons(selectId = null) {
    try {
      const data = await window.api(`/api/groups/${ccState.groupId}/sections/${ccState.section.id}/lessons`);
      ccState.lessons = data.lessons || [];
      ccState.completedIds = new Set(data.completedIds || []);

      if (selectId) {
        ccState.activeLesson = ccState.lessons.find(l => l.id === selectId) || ccState.lessons[0] || null;
      } else if (!ccState.activeLesson || !ccState.lessons.some(l => l.id === ccState.activeLesson.id)) {
        ccState.activeLesson = ccState.lessons[0] || null;
      }

      renderCurriculumSidebar();
      if (ccState.creatorMode || (!ccState.lessons.length && ccState.isStaff)) {
        renderModularCreatorCanvas(ccState.creatorMode ? ccState.activeLesson : null);
      } else {
        renderStudentClassroom();
      }
    } catch (err) {
      $("cc-stage-inner").innerHTML = `<div style="padding:30px;color:#ef4444;font-weight:700;">Error: ${err.message}</div>`;
    }
  }

  function renderCurriculumSidebar() {
    const total = ccState.lessons.length;
    const doneCount = ccState.lessons.filter(l => ccState.completedIds.has(l.id)).length;
    const pct = total ? Math.round((doneCount / total) * 100) : 0;
    $("cc-pct-label").textContent = `${pct}%`;
    $("cc-pct-fill").style.width = `${pct}%`;

    const list = $("cc-lesson-list");
    list.innerHTML = "";
    ccState.lessons.forEach((les, idx) => {
      const isDone = ccState.completedIds.has(les.id);
      const isActive = !ccState.creatorMode && ccState.activeLesson?.id === les.id;
      const blocks = extractLessonBlocks(les);
      const item = document.createElement("div");
      item.className = "cc-lesson-item" + (isActive ? " active" : "");
      item.innerHTML = `
        <div class="cc-check-circle ${isDone ? "done" : ""}">${isDone ? "✓" : idx + 1}</div>
        <div style="min-width:0;flex:1;">
          <div style="font-size:13.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${les.title}</div>
          <div style="font-size:11.5px;color:var(--muted);">${blocks.length} content block(s)</div>
        </div>
      `;
      item.onclick = () => {
        ccState.creatorMode = false;
        ccState.activeLesson = les;
        renderCurriculumSidebar();
        renderStudentClassroom();
      };
      list.appendChild(item);
    });
  }

  $("cc-new-lesson-btn").onclick = () => {
    ccState.creatorMode = true;
    renderCurriculumSidebar();
    renderModularCreatorCanvas(null);
  };

  $("cc-view-reviews-btn").onclick = async () => {
    const stage = $("cc-stage-inner");
    stage.innerHTML = `<div style="text-align:center;padding:40px;color:var(--muted);">Loading private student reviews...</div>`;
    try {
      const reviews = await window.api(`/api/groups/${ccState.groupId}/sections/${ccState.section.id}/reviews`);
      stage.innerHTML = `
        <div class="cc-toolbar">
          <div>
            <span style="font-size:11px;font-weight:800;color:var(--accent);text-transform:uppercase;">Instructor Only</span>
            <h3 style="margin:2px 0 0;">Private Student Feedback · ${ccState.section.title}</h3>
          </div>
          <button type="button" id="cc-back-from-rev" class="secondary-btn">← Back to Module</button>
        </div>
        ${reviews.length ? reviews.map(r => `
          <div class="cc-lesson-card">
            <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
              <strong>${r.student_name || "Student"} · ${"★".repeat(r.rating || 5)}</strong>
              <span style="font-size:12px;color:var(--muted);">${new Date(r.created_at).toLocaleDateString()}</span>
            </div>
            <p style="margin:0;line-height:1.65;">${r.feedback}</p>
          </div>
        `).join("") : `<div class="cc-lesson-card" style="text-align:center;color:var(--muted);">No private reviews submitted for this section yet.</div>`}
      `;
      $("cc-back-from-rev").onclick = () => renderStudentClassroom();
    } catch (err) {
      alert(err.message);
    }
  };
  function renderMediaEmbed(url, type = "video") {
    if (!url) return "";
    if (type === "audio") {
      return `<div style="padding:18px;border-radius:16px;background:rgba(128,128,128,0.08);"><audio src="${url}" controls style="width:100%;"></audio></div>`;
    }
    const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/);
    if (yt) {
      return `<div class="cc-video-frame"><iframe src="https://youtube.com{yt[1]}" allowfullscreen></iframe></div>`;
    }
    const vimeo = url.match(/vimeo\.com\/(\d+)/);
    if (vimeo) {
      return `<div class="cc-video-frame"><iframe src="https://vimeo.com{vimeo[1]}" allowfullscreen></iframe></div>`;
    }
    return `<div class="cc-video-frame"><video src="${url}" controls playsinline></video></div>`;
  }

  function renderStudentClassroom() {
    const stage = $("cc-stage-inner");
    const les = ccState.activeLesson;

    if (!les) {
      stage.innerHTML = `
        <div class="cc-lesson-card" style="text-align:center;padding:56px 28px;">
          <div style="font-size:44px;margin-bottom:12px;">🎓</div>
          <h3 style="margin:0 0 8px;">Welcome to ${ccState.section.title}</h3>
          <p style="color:var(--muted);font-size:14px;margin:0;">Your instructor is preparing the lessons for this module.</p>
        </div>
      `;
      return;
    }

    const idx = ccState.lessons.findIndex(l => l.id === les.id);
    const isDone = ccState.completedIds.has(les.id);
    const prevLes = idx > 0 ? ccState.lessons[idx - 1] : null;
    const nextLes = idx < ccState.lessons.length - 1 ? ccState.lessons[idx + 1] : null;
    const blocks = extractLessonBlocks(les);

    const blocksHtml = blocks.map(b => {
      if (b.type === "heading") {
        const tag = b.subtype === "subtitle" ? "h3" : "h2";
        return `<${tag} style="margin:4px 0;font-family:${b.font || "inherit"};color:${b.color || "inherit"};">${b.text || ""}</${tag}>`;
      }
      if (b.type === "text") {
        return `<div class="cc-lesson-card" style="font-family:${b.font || "inherit"};line-height:1.78;">${b.html || ""}</div>`;
      }
      if (b.type === "video") {
        return `
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${b.title ? `<div style="font-weight:750;font-size:14px;">🎬 ${b.title}</div>` : ""}
            ${renderMediaEmbed(b.url, "video")}
          </div>
        `;
      }
      if (b.type === "audio") {
        return `
          <div class="cc-lesson-card">
            <div style="font-weight:750;font-size:14px;margin-bottom:10px;">🎧 ${b.title || "Audio Lesson"}</div>
            ${renderMediaEmbed(b.url, "audio")}
          </div>
        `;
      }
      if (b.type === "material") {
        return `
          <div class="cc-resource-card">
            <div style="min-width:0;flex:1;">
              <div style="font-weight:750;font-size:14px;">📎 ${b.title || "Course Material"}</div>
              <div style="font-size:12px;color:var(--muted);">${b.note || "Downloadable Resource / External Link"}</div>
            </div>
            <a href="${b.url}" target="_blank" rel="noopener" class="primary-btn" style="text-decoration:none;padding:8px 16px;font-size:12.5px;">Open ↗</a>
          </div>
        `;
      }
      if (b.type === "bonus") {
        return `
          <div class="cc-resource-card cc-bonus-card">
            <div style="min-width:0;flex:1;">
              <div style="font-weight:800;font-size:14px;color:#d97706;">🎁 ${b.title || "Student Bonus"}</div>
              <div style="font-size:12px;color:var(--muted);">${b.note || "Exclusive Bonus Resource"}</div>
            </div>
            <a href="${b.url}" target="_blank" rel="noopener" class="primary-btn" style="text-decoration:none;background:#f59e0b;padding:8px 16px;font-size:12.5px;">Claim 🎁</a>
          </div>
        `;
      }
      if (b.type === "callout") {
        return `
          <div class="cc-lesson-card" style="border-left:4px solid var(--accent);background:var(--accent-soft);">
            <div style="font-weight:800;margin-bottom:6px;">💡 ${b.title || "Key Takeaway"}</div>
            <div style="line-height:1.7;">${b.html || ""}</div>
          </div>
        `;
      }
      return "";
    }).join("");

    stage.innerHTML = `
      <div class="cc-toolbar">
        <div>
          <span style="font-size:11px;font-weight:800;color:var(--accent);text-transform:uppercase;">Lesson ${idx + 1} of ${ccState.lessons.length}</span>
          <h2 style="margin:3px 0 0;font-size:21px;">${les.title}</h2>
          ${les.subtitle ? `<div style="font-size:13.5px;color:var(--muted);margin-top:3px;">${les.subtitle}</div>` : ""}
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          ${ccState.isStaff ? `<button type="button" id="cc-edit-current-btn" class="secondary-btn">✏️ Edit Canvas</button>` : ""}
          <button type="button" id="cc-complete-btn" class="primary-btn" style="${isDone ? "background:#25d366;" : ""}">
            ${isDone ? "✓ Completed" : "Complete & Continue →"}
          </button>
        </div>
      </div>

      ${blocksHtml || `<div class="cc-lesson-card" style="text-align:center;color:var(--muted);">This lesson has no content blocks yet.</div>`}

      <div style="display:flex;justify-content:space-between;gap:12px;padding-top:4px;">
        <button type="button" id="cc-prev-btn" class="secondary-btn" ${!prevLes ? "disabled" : ""}>‹ Previous Lesson</button>
        <button type="button" id="cc-next-btn" class="secondary-btn" ${!nextLes ? "disabled" : ""}>Next Lesson ›</button>
      </div>

      <div class="cc-review-box">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
          <div>
            <strong style="font-size:14.5px;">🔒 Leave a Private Review for This Section</strong>
            <div style="font-size:12px;color:var(--muted);">Only your Instructor / Admin can read this feedback.</div>
          </div>
          <select id="cc-rev-rating" class="field-select" style="width:auto;padding:6px 10px;">
            <option value="5">★★★★★ (5/5)</option>
            <option value="4">★★★★☆ (4/5)</option>
            <option value="3">★★★☆☆ (3/5)</option>
            <option value="2">★★☆☆☆ (2/5)</option>
            <option value="1">★☆☆☆☆ (1/5)</option>
          </select>
        </div>
        <textarea id="cc-rev-text" class="field-textarea" rows="2" placeholder="Share what was helpful or what could be improved..."></textarea>
        <div style="display:flex;justify-content:flex-end;">
          <button type="button" id="cc-rev-submit" class="primary-btn" style="padding:8px 18px;font-size:12.5px;">Send Private Review ➤</button>
        </div>
      </div>
    `;

    if ($("cc-edit-current-btn")) {
      $("cc-edit-current-btn").onclick = () => {
        ccState.creatorMode = true;
        renderCurriculumSidebar();
        renderModularCreatorCanvas(les);
      };
    }

    $("cc-complete-btn").onclick = async () => {
      try {
        await window.api(`/api/lessons/${les.id}/complete`, { method: "POST" });
        ccState.completedIds.add(les.id);
        renderCurriculumSidebar();
        if (nextLes) {
          ccState.activeLesson = nextLes;
          renderCurriculumSidebar();
          renderStudentClassroom();
        } else {
          renderStudentClassroom();
        }
      } catch (err) {
        alert(err.message);
      }
    };

    $("cc-rev-submit").onclick = async () => {
      const feedback = $("cc-rev-text").value.trim();
      if (!feedback) return alert("Please write your review first.");
      const btn = $("cc-rev-submit");
      btn.disabled = true; btn.textContent = "Sending...";
      try {
        await window.api(`/api/groups/${ccState.groupId}/sections/${ccState.section.id}/reviews`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rating: Number($("cc-rev-rating").value),
            feedback,
            lesson_id: les.id,
            student_name: window.myProfile?.display_name || "Student"
          })
        });
        $("cc-rev-text").value = "";
        if (typeof showPopupNotification === "function") {
          showPopupNotification("Review Sent", "Your private feedback was delivered to the instructor.");
        } else {
          alert("Private review sent!");
        }
      } catch (err) {
        alert(err.message);
      } finally {
        btn.disabled = false; btn.textContent = "Send Private Review ➤";
      }
    };

    if (prevLes) $("cc-prev-btn").onclick = () => { ccState.activeLesson = prevLes; renderCurriculumSidebar(); renderStudentClassroom(); };
    if (nextLes) $("cc-next-btn").onclick = () => { ccState.activeLesson = nextLes; renderCurriculumSidebar(); renderStudentClassroom(); };
  }
  function renderModularCreatorCanvas(existingLesson = null) {
    const stage = $("cc-stage-inner");
    const isEdit = Boolean(existingLesson);
    let draftBlocks = isEdit ? extractLessonBlocks(existingLesson) : [];

    const FONT_OPTIONS = [
      { label: "Modern Sans", val: "'Plus Jakarta Sans', system-ui, sans-serif" },
      { label: "Editorial Serif", val: "'Playfair Display', Georgia, serif" },
      { label: "Classic Book", val: "'Lora', Georgia, serif" },
      { label: "Tech Mono", val: "'JetBrains Mono', monospace" },
      { label: "Handwritten", val: "'Caveat', cursive" }
    ];

    stage.innerHTML = `
      <div class="cc-toolbar">
        <div style="flex:1;min-width:220px;">
          <input id="mc-lesson-title" class="field-input" style="font-size:17px;font-weight:800;margin-bottom:6px;" placeholder="Lesson Title (e.g. Module 1: Welcome)" value="${existingLesson?.title || ""}">
          <input id="mc-lesson-sub" class="field-input" style="font-size:13px;" placeholder="Optional subtitle or summary..." value="${existingLesson?.subtitle || ""}">
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <div class="mc-add-wrap">
            <button type="button" id="mc-add-dropdown-btn" class="secondary-btn" style="font-weight:750;">+ Add Element ▾</button>
            <div class="mc-dropdown-menu" id="mc-dropdown-menu">
              <button type="button" class="mc-drop-item" draggable="true" data-add-type="heading">🔤 Add Heading / Title</button>
              <button type="button" class="mc-drop-item" draggable="true" data-add-type="text">✍️ Add Rich Text (Word Tools)</button>
              <button type="button" class="mc-drop-item" draggable="true" data-add-type="video">🎬 Add Video (Upload / Embed)</button>
              <button type="button" class="mc-drop-item" draggable="true" data-add-type="audio">🎧 Add Audio Lesson</button>
              <button type="button" class="mc-drop-item" draggable="true" data-add-type="material">📎 Add Resource / Material</button>
              <button type="button" class="mc-drop-item" draggable="true" data-add-type="bonus">🎁 Add Student Bonus</button>
              <button type="button" class="mc-drop-item" draggable="true" data-add-type="callout">💡 Add Highlight Box</button>
            </div>
          </div>
          ${ccState.lessons.length ? `<button type="button" id="mc-preview-btn" class="secondary-btn">👁 Preview as Student</button>` : ""}
          <button type="button" id="mc-publish-btn" class="primary-btn">💾 Save &amp; Publish</button>
        </div>
      </div>

      <div id="mc-canvas" class="mc-canvas"></div>
    `;

    const canvas = $("mc-canvas");
    const dropBtn = $("mc-add-dropdown-btn");
    const dropMenu = $("mc-dropdown-menu");

    dropBtn.onclick = e => {
      e.stopPropagation();
      dropMenu.classList.toggle("open");
    };
    document.addEventListener("click", () => dropMenu.classList.remove("open"));

    function addNewBlock(type) {
      dropMenu.classList.remove("open");
      if (type === "heading") {
        draftBlocks.push({ __isBlock: true, type: "heading", subtype: "h2", text: "Section Heading", font: FONT_OPTIONS[0].val, color: "#0f172a" });
      } else if (type === "text") {
        draftBlocks.push({ __isBlock: true, type: "text", html: "<p>Click here to edit your text using the Word toolbar above...</p>", font: FONT_OPTIONS[0].val });
      } else if (type === "video") {
        draftBlocks.push({ __isBlock: true, type: "video", title: "Video Lesson", url: "" });
      } else if (type === "audio") {
        draftBlocks.push({ __isBlock: true, type: "audio", title: "Audio Lesson", url: "" });
      } else if (type === "material") {
        draftBlocks.push({ __isBlock: true, type: "material", title: "Course Worksheet / Link", note: "", url: "" });
      } else if (type === "bonus") {
        draftBlocks.push({ __isBlock: true, type: "bonus", title: "Exclusive Bonus Resource", note: "", url: "" });
      } else if (type === "callout") {
        draftBlocks.push({ __isBlock: true, type: "callout", title: "Action Step", html: "<p>Write an important tip or assignment action here...</p>" });
      }
      renderCanvasBlocks();
    }

    dropMenu.querySelectorAll("[data-add-type]").forEach(item => {
      item.onclick = () => addNewBlock(item.dataset.addType);
      item.ondragstart = e => e.dataTransfer.setData("text/plain", item.dataset.addType);
    });

    canvas.ondragover = e => { e.preventDefault(); canvas.classList.add("drag-over"); };
    canvas.ondragleave = () => canvas.classList.remove("drag-over");
    canvas.ondrop = e => {
      e.preventDefault();
      canvas.classList.remove("drag-over");
      const t = e.dataTransfer.getData("text/plain");
      if (t) addNewBlock(t);
    };
    function renderCanvasBlocks() {
      if (!draftBlocks.length) {
        canvas.innerHTML = `
          <div style="margin:auto;text-align:center;padding:42px 20px;color:var(--muted);">
            <div style="font-size:36px;margin-bottom:8px;">✨</div>
            <div style="font-weight:750;color:var(--text);margin-bottom:4px;">Your Lesson Canvas is Open &amp; Ready</div>
            <div style="font-size:13px;">Click <b>+ Add Element ▾</b> above (or drag any element here) to add headings, Word-styled text, videos, materials, or bonuses.</div>
          </div>
        `;
        return;
      }

      canvas.innerHTML = "";
      draftBlocks.forEach((b, idx) => {
        const card = document.createElement("div");
        card.className = "mc-block";

        const headerBar = `
          <div class="mc-block-bar">
            <span>${b.type.toUpperCase()} BLOCK #${idx + 1}</span>
            <div style="display:flex;gap:4px;">
              ${idx > 0 ? `<button type="button" class="gsp-mini-btn" data-move-up="${idx}">↑</button>` : ""}
              ${idx < draftBlocks.length - 1 ? `<button type="button" class="gsp-mini-btn" data-move-dn="${idx}">↓</button>` : ""}
              <button type="button" class="gsp-mini-btn" style="color:#ef4444;" data-del-blk="${idx}">✕ Remove</button>
            </div>
          </div>
        `;

        if (b.type === "heading") {
          card.innerHTML = headerBar + `
            <div class="mc-word-bar">
              <select data-h-sub="${idx}">
                <option value="h2" ${b.subtype !== "subtitle" ? "selected" : ""}>Headline (H2)</option>
                <option value="subtitle" ${b.subtype === "subtitle" ? "selected" : ""}>Subtitle (H3)</option>
              </select>
              <select data-h-font="${idx}">
                ${FONT_OPTIONS.map(f => `<option value="${f.val}" ${b.font === f.val ? "selected" : ""}>${f.label}</option>`).join("")}
              </select>
              <input type="color" data-h-color="${idx}" value="${b.color || "#0f172a"}" title="Heading Color">
            </div>
            <input class="field-input" data-h-text="${idx}" style="font-size:20px;font-weight:800;font-family:${b.font};color:${b.color};" value="${b.text || ""}">
          `;
        } else if (b.type === "text" || b.type === "callout") {
          card.innerHTML = headerBar + `
            ${b.type === "callout" ? `<input class="field-input" data-c-title="${idx}" style="margin-bottom:8px;font-weight:750;" placeholder="Box Title" value="${b.title || ""}">` : ""}
            <div class="mc-word-bar">
              <select data-t-font="${idx}">
                ${FONT_OPTIONS.map(f => `<option value="${f.val}" ${b.font === f.val ? "selected" : ""}>${f.label}</option>`).join("")}
              </select>
              <select data-exec-size="${idx}">
                <option value="3">Normal</option>
                <option value="4">Medium</option>
                <option value="5">Large</option>
                <option value="6">XL</option>
              </select>
              <input type="color" data-exec-color="${idx}" value="#111827" title="Text Color">
              <button type="button" class="gsp-mini-btn" data-exec="bold"><b>B</b></button>
              <button type="button" class="gsp-mini-btn" data-exec="italic"><i>I</i></button>
              <button type="button" class="gsp-mini-btn" data-exec="underline"><u>U</u></button>
              <button type="button" class="gsp-mini-btn" data-exec="justifyLeft">⬅</button>
              <button type="button" class="gsp-mini-btn" data-exec="justifyCenter">↔</button>
              <button type="button" class="gsp-mini-btn" data-exec="insertUnorderedList">• List</button>
            </div>
            <div class="mc-editable-area" contenteditable="true" data-t-html="${idx}" style="font-family:${b.font || "inherit"};">${b.html || ""}</div>
          `;
        } else if (b.type === "video" || b.type === "audio") {
          card.innerHTML = headerBar + `
            <input class="field-input" data-m-title="${idx}" style="margin-bottom:8px;" placeholder="${b.type === "video" ? "Video Title" : "Audio Title"}" value="${b.title || ""}">
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
              <input class="field-input" data-m-url="${idx}" style="flex:1;" placeholder="Paste YouTube/Vimeo/Direct link OR upload file →" value="${b.url || ""}">
              <button type="button" class="secondary-btn" data-up-btn="${idx}">⬆️ Upload File</button>
              <input type="file" accept="${b.type}/*" data-up-file="${idx}" hidden>
            </div>
            ${b.url ? renderMediaEmbed(b.url, b.type) : ""}
          `;
        } else {
          card.innerHTML = headerBar + `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
              <input class="field-input" data-m-title="${idx}" placeholder="Resource / Bonus Title" value="${b.title || ""}">
              <input class="field-input" data-m-note="${idx}" placeholder="Short description (optional)" value="${b.note || ""}">
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <input class="field-input" data-m-url="${idx}" style="flex:1;" placeholder="Paste external link OR upload PDF/file →" value="${b.url || ""}">
              <button type="button" class="secondary-btn" data-up-btn="${idx}">⬆️ Upload File</button>
              <input type="file" data-up-file="${idx}" hidden>
            </div>
          `;
        }

        canvas.appendChild(card);
      });

      // Bind block controls
      canvas.querySelectorAll("[data-del-blk]").forEach(el => {
        el.onclick = () => { draftBlocks.splice(Number(el.dataset.delBlk), 1); renderCanvasBlocks(); };
      });
      canvas.querySelectorAll("[data-move-up]").forEach(el => {
        el.onclick = () => {
          const i = Number(el.dataset.moveUp);
          [draftBlocks[i - 1], draftBlocks[i]] = [draftBlocks[i], draftBlocks[i - 1]];
          renderCanvasBlocks();
        };
      });
      canvas.querySelectorAll("[data-move-dn]").forEach(el => {
        el.onclick = () => {
          const i = Number(el.dataset.moveDn);
          [draftBlocks[i + 1], draftBlocks[i]] = [draftBlocks[i], draftBlocks[i + 1]];
          renderCanvasBlocks();
        };
      });
      canvas.querySelectorAll("[data-h-sub]").forEach(el => { el.onchange = () => { draftBlocks[el.dataset.hSub].subtype = el.value; renderCanvasBlocks(); }; });
      canvas.querySelectorAll("[data-h-font]").forEach(el => { el.onchange = () => { draftBlocks[el.dataset.hFont].font = el.value; renderCanvasBlocks(); }; });
      canvas.querySelectorAll("[data-h-color]").forEach(el => { el.oninput = () => { draftBlocks[el.dataset.hColor].color = el.value; renderCanvasBlocks(); }; });
      canvas.querySelectorAll("[data-h-text]").forEach(el => { el.oninput = () => { draftBlocks[el.dataset.hText].text = el.value; }; });
      canvas.querySelectorAll("[data-c-title]").forEach(el => { el.oninput = () => { draftBlocks[el.dataset.cTitle].title = el.value; }; });
      canvas.querySelectorAll("[data-t-font]").forEach(el => { el.onchange = () => { draftBlocks[el.dataset.tFont].font = el.value; renderCanvasBlocks(); }; });
      canvas.querySelectorAll("[data-t-html]").forEach(el => { el.oninput = () => { draftBlocks[el.dataset.tHtml].html = el.innerHTML; }; });
      canvas.querySelectorAll("[data-exec]").forEach(el => { el.onclick = () => document.execCommand(el.dataset.exec, false, null); });
      canvas.querySelectorAll("[data-exec-size]").forEach(el => { el.onchange = () => document.execCommand("fontSize", false, el.value); });
      canvas.querySelectorAll("[data-exec-color]").forEach(el => { el.oninput = () => document.execCommand("foreColor", false, el.value); });
      canvas.querySelectorAll("[data-m-title]").forEach(el => { el.oninput = () => { draftBlocks[el.dataset.mTitle].title = el.value; }; });
      canvas.querySelectorAll("[data-m-note]").forEach(el => { el.oninput = () => { draftBlocks[el.dataset.mNote].note = el.value; }; });
      canvas.querySelectorAll("[data-m-url]").forEach(el => { el.oninput = () => { draftBlocks[el.dataset.mUrl].url = el.value; }; });

      canvas.querySelectorAll("[data-up-btn]").forEach(btn => {
        const i = Number(btn.dataset.upBtn);
        const fileInp = canvas.querySelector(`[data-up-file="${i}"]`);
        btn.onclick = () => fileInp.click();
        fileInp.onchange = async e => {
          const file = e.target.files?.[0];
          if (!file) return;
          btn.disabled = true; btn.textContent = "Uploading...";
          try {
            const fd = new FormData();
            fd.append("media", file);
            const up = await window.api("/api/upload", { method: "POST", body: fd });
            draftBlocks[i].url = up.url || up.mediaUrl || "";
            if (!draftBlocks[i].title) draftBlocks[i].title = file.name;
            renderCanvasBlocks();
          } catch (err) {
            alert("Upload failed: " + err.message);
          } finally {
            btn.disabled = false; btn.textContent = "⬆️ Upload File";
          }
        };
      });
    }

    renderCanvasBlocks();

    if ($("mc-preview-btn")) {
      $("mc-preview-btn").onclick = () => {
        ccState.creatorMode = false;
        renderCurriculumSidebar();
        renderStudentClassroom();
      };
    }

    $("mc-publish-btn").onclick = async () => {
      const title = $("mc-lesson-title").value.trim() || "Untitled Lesson";
      const btn = $("mc-publish-btn");
      btn.disabled = true; btn.textContent = "Saving...";
      try {
        const firstVid = draftBlocks.find(b => b.type === "video" && b.url)?.url || "";
        const saved = await window.api(`/api/groups/${ccState.groupId}/sections/${ccState.section.id}/lessons`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: existingLesson?.id || null,
            title,
            subtitle: $("mc-lesson-sub").value.trim(),
            video_url: firstVid,
            body_html: "",
            materials: draftBlocks,
            bonuses: [],
            position: isEdit ? existingLesson.position : ccState.lessons.length
          })
        });
        ccState.creatorMode = false;
        await refreshCourseLessons(saved.id);
      } catch (err) {
        alert("Save failed: " + err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = "💾 Save & Publish";
      }
    };
  }
});
