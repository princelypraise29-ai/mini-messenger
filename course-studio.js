window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  // Google Fonts for Course Creators (Serif, Display, Mono, Handwritten, Clean Sans)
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

    /* Left Curriculum Outline (Systeme.io Style) */
    .cc-curriculum {
      width: 285px; flex-shrink: 0; border-right: 1px solid var(--border);
      background: var(--panel); display: flex; flex-direction: column; height: 100%;
    }
    .cc-curr-head {
      padding: 14px; border-bottom: 1px solid var(--border);
      display: flex; flex-direction: column; gap: 8px;
    }
    .cc-progress-bar {
      height: 7px; border-radius: 999px; background: rgba(128,128,128,0.18); overflow: hidden;
    }
    .cc-progress-fill {
      height: 100%; width: 0%; border-radius: 999px;
      background: linear-gradient(90deg, #25d366, var(--accent));
      transition: width 0.35s ease;
    }
    .cc-lesson-list { flex: 1; overflow-y: auto; padding: 10px 8px; display: flex; flex-direction: column; gap: 5px; }
    .cc-lesson-item {
      display: flex; align-items: center; gap: 10px; padding: 10px 11px; border-radius: 14px;
      cursor: pointer; border: 1px solid transparent; transition: all 0.16s ease;
    }
    .cc-lesson-item:hover { background: var(--accent-soft); }
    .cc-lesson-item.active {
      background: var(--out-solid); border-color: var(--out-border);
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.06);
    }
    .cc-check-circle {
      width: 22px; height: 22px; border-radius: 50%; border: 2px solid var(--muted);
      display: grid; place-items: center; font-size: 11px; font-weight: 800; flex-shrink: 0;
    }
    .cc-check-circle.done { background: #25d366; border-color: #25d366; color: #fff; }

    /* Main Theater & Lesson Reader Stage */
    .cc-stage { flex: 1; overflow-y: auto; padding: 20px 24px 60px; }
    .cc-stage-inner { max-width: 860px; margin: 0 auto; display: flex; flex-direction: column; gap: 18px; }
    .cc-toolbar {
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;
      padding: 10px 14px; border-radius: 16px; background: var(--panel); border: 1px solid var(--border);
    }
    .cc-video-frame {
      width: 100%; aspect-ratio: 16 / 9; border-radius: 20px; overflow: hidden;
      background: #070b10; border: 1px solid var(--border); box-shadow: 0 18px 40px rgba(0,0,0,0.22);
    }
    .cc-video-frame video, .cc-video-frame iframe { width: 100%; height: 100%; border: 0; object-fit: contain; }
    .cc-lesson-card {
      padding: 24px; border-radius: 20px; background: var(--panel); border: 1px solid var(--border);
      box-shadow: 0 8px 24px rgba(15, 23, 42, 0.05);
    }
    .cc-vault-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }
    .cc-resource-card {
      padding: 14px; border-radius: 16px; border: 1px solid var(--border); background: var(--panel);
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
    }
    .cc-bonus-card {
      border-color: rgba(245, 158, 11, 0.45);
      background: linear-gradient(135deg, rgba(245, 158, 11, 0.1), var(--panel));
    }

    /* Course Creator Studio Builder Form */
    .cc-studio-box {
      padding: 20px; border-radius: 22px; background: var(--panel);
      border: 1px solid var(--out-border); display: flex; flex-direction: column; gap: 14px;
    }
    .cc-font-toolbar {
      display: flex; gap: 6px; flex-wrap: wrap; padding: 8px; border-radius: 12px;
      background: rgba(128,128,128,0.08); border: 1px solid var(--border);
    }
    .cc-rich-editor {
      min-height: 170px; padding: 14px; border-radius: 14px; border: 1px solid var(--border);
      background: var(--bg); color: var(--text); outline: none; line-height: 1.65; font-size: 15.5px;
    }
    body.dark-mode #course-classroom-view { background: #0c1318; }
    @media (max-width: 820px) {
      #course-classroom-view { flex-direction: column; }
      .cc-curriculum { width: 100%; height: auto; max-height: 210px; border-right: 0; border-bottom: 1px solid var(--border); }
      .cc-stage { padding: 14px 14px 50px; }
    }
  `;
  document.head.appendChild(st);
  const activeChat = $("active-chat");
  const messagesEl = $("messages");
  const composerEl = $("composer");
  if (!activeChat || !messagesEl) return;

  // Inject Course Classroom View inside #active-chat right beside #messages
  const classroomEl = document.createElement("div");
  classroomEl.id = "course-classroom-view";
  classroomEl.innerHTML = `
    <div class="cc-curriculum">
      <div class="cc-curr-head">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <strong style="font-size:13.5px;" id="cc-mod-title">Course Curriculum</strong>
          <span style="font-size:11px;font-weight:700;color:var(--accent);" id="cc-pct-label">0%</span>
        </div>
        <div class="cc-progress-bar"><div class="cc-progress-fill" id="cc-pct-fill"></div></div>
        <button type="button" id="cc-new-lesson-btn" class="primary-btn" style="display:none;width:100%;padding:7px;font-size:12px;">+ New Lesson (Creator Studio)</button>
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

  function toggleChatVsClassroom(isCourseModule) {
    classroomEl.classList.toggle("open", isCourseModule);
    messagesEl.style.display = isCourseModule ? "none" : "flex";
    if (composerEl) composerEl.style.display = isCourseModule ? "none" : "flex";
    if ($("reply-bar")) $("reply-bar").style.display = "none";
    if ($("vn-preview-bar")) $("vn-preview-bar").style.display = "none";
  }

  // Expose global hook so workspace-academy.js opens the Course Classroom automatically for Module sections
  window.openCourseModuleRoom = async function (grp, sec) {
    ccState.groupId = grp.id;
    ccState.section = sec;
    ccState.isStaff = ["owner", "admin", "instructor"].includes(grp.myRole);
    ccState.creatorMode = false;

    toggleChatVsClassroom(true);
    $("cc-mod-title").textContent = sec.title;
    $("cc-new-lesson-btn").style.display = ccState.isStaff ? "block" : "none";
    $("cc-stage-inner").innerHTML = `<div style="text-align:center;padding:40px;color:var(--muted);">Loading classroom...</div>`;

    await refreshCourseLessons();
  };

  window.closeCourseModuleRoom = function () {
    toggleChatVsClassroom(false);
  };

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
        renderCreatorStudio(ccState.creatorMode ? ccState.activeLesson : null);
      } else {
        renderStudentClassroom();
      }
    } catch (err) {
      $("cc-stage-inner").innerHTML = `<div style="padding:30px;color:#ef4444;font-weight:700;">Error loading module: ${err.message}</div>`;
    }
  }

  function renderCurriculumSidebar() {
    const total = ccState.lessons.length;
    const doneCount = ccState.lessons.filter(l => ccState.completedIds.has(l.id)).length;
    const pct = total ? Math.round((doneCount / total) * 100) : 0;
    $("cc-pct-label").textContent = `${pct}% Complete`;
    $("cc-pct-fill").style.width = `${pct}%`;

    const list = $("cc-lesson-list");
    list.innerHTML = "";
    ccState.lessons.forEach((les, idx) => {
      const isDone = ccState.completedIds.has(les.id);
      const isActive = !ccState.creatorMode && ccState.activeLesson?.id === les.id;
      const item = document.createElement("div");
      item.className = "cc-lesson-item" + (isActive ? " active" : "");
      item.innerHTML = `
        <div class="cc-check-circle ${isDone ? "done" : ""}">${isDone ? "✓" : idx + 1}</div>
        <div style="min-width:0;flex:1;">
          <div style="font-size:13px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${les.title}</div>
          <div style="font-size:11px;color:var(--muted);">${les.video_url ? "🎬 Video" : "📄 Reading"} ${(les.materials?.length || 0) ? `· 📎 ${les.materials.length}` : ""} ${(les.bonuses?.length || 0) ? "· 🎁 Bonus" : ""}</div>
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
    renderCreatorStudio(null);
  };
  function renderStudentClassroom() {
    const stage = $("cc-stage-inner");
    const les = ccState.activeLesson;

    if (!les) {
      stage.innerHTML = `
        <div class="cc-lesson-card" style="text-align:center;padding:48px 24px;">
          <div style="font-size:44px;margin-bottom:10px;">🎓</div>
          <h3 style="margin:0 0 6px;">No Lessons Published Yet</h3>
          <p style="color:var(--muted);font-size:13.5px;margin:0;">Your instructor hasn't added lessons to <b>${ccState.section.title}</b> yet.</p>
        </div>
      `;
      return;
    }

    const idx = ccState.lessons.findIndex(l => l.id === les.id);
    const isDone = ccState.completedIds.has(les.id);
    const prevLes = idx > 0 ? ccState.lessons[idx - 1] : null;
    const nextLes = idx < ccState.lessons.length - 1 ? ccState.lessons[idx + 1] : null;

    // Support direct uploaded video OR YouTube/Vimeo embed
    let videoHtml = "";
    if (les.video_url) {
      const ytMatch = les.video_url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/);
      if (ytMatch) {
        videoHtml = `<div class="cc-video-frame"><iframe src="https://youtube.com{ytMatch[1]}" allowfullscreen></iframe></div>`;
      } else {
        videoHtml = `<div class="cc-video-frame"><video src="${les.video_url}" controls playsinline></video></div>`;
      }
    }

    const mats = Array.isArray(les.materials) ? les.materials : [];
    const bons = Array.isArray(les.bonuses) ? les.bonuses : [];

    stage.innerHTML = `
      <div class="cc-toolbar">
        <div>
          <span style="font-size:11px;font-weight:800;color:var(--accent);text-transform:uppercase;">Lesson ${idx + 1} of ${ccState.lessons.length}</span>
          <h2 style="margin:2px 0 0;font-size:20px;">${les.title}</h2>
          ${les.subtitle ? `<div style="font-size:13px;color:var(--muted);margin-top:2px;">${les.subtitle}</div>` : ""}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${ccState.isStaff ? `<button type="button" id="cc-edit-current-btn" class="secondary-btn">✏️ Edit Lesson</button>` : ""}
          <button type="button" id="cc-complete-btn" class="primary-btn" style="${isDone ? "background:#25d366;" : ""}">
            ${isDone ? "✓ Completed" : "Mark Complete & Continue →"}
          </button>
        </div>
      </div>

      ${videoHtml}

      ${les.body_html ? `
        <div class="cc-lesson-card" style="font-family:${les.font_family || "inherit"};line-height:1.72;font-size:16px;">
          ${les.body_html}
        </div>
      ` : ""}

      ${mats.length ? `
        <div>
          <div style="font-weight:800;font-size:14px;margin-bottom:8px;">📎 Course Materials &amp; Downloads</div>
          <div class="cc-vault-grid">
            ${mats.map(m => `
              <div class="cc-resource-card">
                <div style="min-width:0;flex:1;">
                  <div style="font-weight:700;font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${m.title || "Resource"}</div>
                  <div style="font-size:11px;color:var(--muted);">Downloadable Worksheet / File</div>
                </div>
                <a href="${m.url}" target="_blank" rel="noopener" class="primary-btn" style="text-decoration:none;padding:6px 12px;font-size:12px;">Open ↗</a>
              </div>
            `).join("")}
          </div>
        </div>
      ` : ""}

      ${bons.length ? `
        <div>
          <div style="font-weight:800;font-size:14px;margin-bottom:8px;">🎁 Exclusive Student Bonuses</div>
          <div class="cc-vault-grid">
            ${bons.map(b => `
              <div class="cc-resource-card cc-bonus-card">
                <div style="min-width:0;flex:1;">
                  <div style="font-weight:800;font-size:13.5px;color:#d97706;">★ ${b.title || "Bonus Asset"}</div>
                  <div style="font-size:11px;color:var(--muted);">Included Bonus Resource</div>
                </div>
                <a href="${b.url}" target="_blank" rel="noopener" class="primary-btn" style="text-decoration:none;background:#f59e0b;padding:6px 12px;font-size:12px;">Claim 🎁</a>
              </div>
            `).join("")}
          </div>
        </div>
      ` : ""}

      <div style="display:flex;justify-content:space-between;gap:10px;padding-top:6px;">
        <button type="button" id="cc-prev-btn" class="secondary-btn" ${!prevLes ? "disabled" : ""}>‹ Previous Lesson</button>
        <button type="button" id="cc-next-btn" class="secondary-btn" ${!nextLes ? "disabled" : ""}>Next Lesson ›</button>
      </div>
    `;

    if ($("cc-edit-current-btn")) {
      $("cc-edit-current-btn").onclick = () => {
        ccState.creatorMode = true;
        renderCurriculumSidebar();
        renderCreatorStudio(les);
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

    if (prevLes) $("cc-prev-btn").onclick = () => { ccState.activeLesson = prevLes; renderCurriculumSidebar(); renderStudentClassroom(); };
    if (nextLes) $("cc-next-btn").onclick = () => { ccState.activeLesson = nextLes; renderCurriculumSidebar(); renderStudentClassroom(); };
  }
  function renderCreatorStudio(existingLesson = null) {
    const stage = $("cc-stage-inner");
    const isEdit = Boolean(existingLesson);
    let draftMaterials = isEdit && Array.isArray(existingLesson.materials) ? [...existingLesson.materials] : [];
    let draftBonuses = isEdit && Array.isArray(existingLesson.bonuses) ? [...existingLesson.bonuses] : [];
    let selectedFont = existingLesson?.font_family || "'Plus Jakarta Sans', system-ui, sans-serif";

    const FONT_CHOICES = [
      { label: "Modern Sans", val: "'Plus Jakarta Sans', system-ui, sans-serif" },
      { label: "Editorial Serif", val: "'Playfair Display', Georgia, serif" },
      { label: "Clean Classic", val: "'Lora', Georgia, serif" },
      { label: "Code / Tech Mono", val: "'JetBrains Mono', monospace" },
      { label: "Handwritten Note", val: "'Caveat', cursive" }
    ];

    stage.innerHTML = `
      <div class="cc-studio-box">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
          <div>
            <span style="font-size:11px;font-weight:800;color:var(--accent);text-transform:uppercase;">Course Creator Studio</span>
            <h3 style="margin:2px 0 0;">${isEdit ? "Edit Lesson" : "Build New Lesson"} · ${ccState.section.title}</h3>
          </div>
          <div style="display:flex;gap:8px;">
            ${ccState.lessons.length ? `<button type="button" id="cs-cancel-btn" class="secondary-btn">Preview Classroom</button>` : ""}
            <button type="button" id="cs-save-lesson-btn" class="primary-btn">💾 Publish Lesson</button>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div>
            <label style="font-size:12px;font-weight:700;">Lesson Title *</label>
            <input id="cs-title-input" class="field-input" placeholder="e.g. Lesson 1: High-Converting Funnel Blueprint" value="${existingLesson?.title || ""}">
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;">Subtitle / Learning Objective</label>
            <input id="cs-sub-input" class="field-input" placeholder="What students will master in this lesson" value="${existingLesson?.subtitle || ""}">
          </div>
        </div>

        <div class="setting-tile" style="flex-direction:column;align-items:stretch;gap:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <strong>🎬 Lesson Video (Upload MP4/WebM or Paste YouTube/Video URL)</strong>
            <div>
              <button type="button" id="cs-upload-vid-btn" class="secondary-btn">⬆️ Upload Video File</button>
              <input type="file" id="cs-vid-file" accept="video/*" hidden>
            </div>
          </div>
          <input id="cs-vid-url" class="field-input" placeholder="https://... (auto-filled when you upload a video)" value="${existingLesson?.video_url || ""}">
        </div>

        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
            <label style="font-size:12.5px;font-weight:750;">✍️ Written Lesson Content &amp; Custom Font</label>
            <select id="cs-font-select" class="field-select" style="width:auto;padding:6px 10px;">
              ${FONT_CHOICES.map(f => `<option value="${f.val}" ${selectedFont === f.val ? "selected" : ""}>Font: ${f.label}</option>`).join("")}
            </select>
          </div>
          <div class="cc-font-toolbar">
            <button type="button" class="gsp-mini-btn" data-cmd="bold"><b>B</b></button>
            <button type="button" class="gsp-mini-btn" data-cmd="italic"><i>I</i></button>
            <button type="button" class="gsp-mini-btn" data-cmd="underline"><u>U</u></button>
            <button type="button" class="gsp-mini-btn" data-cmd="insertUnorderedList">• Bullet List</button>
            <button type="button" class="gsp-mini-btn" data-cmd="formatBlock" data-val="H3">Heading</button>
          </div>
          <div id="cs-rich-editor" class="cc-rich-editor" contenteditable="true" style="font-family:${selectedFont};">${existingLesson?.body_html || "<p>Write your lesson notes, key takeaways, or step-by-step instructions here...</p>"}</div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div class="setting-tile" style="flex-direction:column;align-items:stretch;gap:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong>📎 Course Materials (PDFs / Docs)</strong>
              <button type="button" id="cs-add-mat-btn" class="gsp-mini-btn">+ Upload / Link</button>
              <input type="file" id="cs-mat-file" hidden>
            </div>
            <div id="cs-mat-list" style="display:flex;flex-direction:column;gap:5px;font-size:12px;"></div>
          </div>

          <div class="setting-tile cc-bonus-card" style="flex-direction:column;align-items:stretch;gap:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong>🎁 Student Bonuses (Templates / Vault)</strong>
              <button type="button" id="cs-add-bon-btn" class="gsp-mini-btn">+ Upload / Link</button>
              <input type="file" id="cs-bon-file" hidden>
            </div>
            <div id="cs-bon-list" style="display:flex;flex-direction:column;gap:5px;font-size:12px;"></div>
          </div>
        </div>
      </div>
    `;

    function renderAttachmentLists() {
      $("cs-mat-list").innerHTML = draftMaterials.length
        ? draftMaterials.map((m, i) => `<div style="display:flex;justify-content:space-between;"><span>📄 ${m.title}</span><button type="button" class="gsp-mini-btn" data-del-mat="${i}">✕</button></div>`).join("")
        : `<span style="color:var(--muted);">No materials attached yet.</span>`;

      $("cs-bon-list").innerHTML = draftBonuses.length
        ? draftBonuses.map((b, i) => `<div style="display:flex;justify-content:space-between;"><span>🎁 ${b.title}</span><button type="button" class="gsp-mini-btn" data-del-bon="${i}">✕</button></div>`).join("")
        : `<span style="color:var(--muted);">No bonuses added yet.</span>`;

      $("cs-mat-list").querySelectorAll("[data-del-mat]").forEach(btn => {
        btn.onclick = () => { draftMaterials.splice(Number(btn.dataset.delMat), 1); renderAttachmentLists(); };
      });
      $("cs-bon-list").querySelectorAll("[data-del-bon]").forEach(btn => {
        btn.onclick = () => { draftBonuses.splice(Number(btn.dataset.delBon), 1); renderAttachmentLists(); };
      });
    }
    renderAttachmentLists();

    // Rich text formatting & live font switching
    stage.querySelectorAll("[data-cmd]").forEach(btn => {
      btn.onclick = () => {
        document.execCommand(btn.dataset.cmd, false, btn.dataset.val || null);
        $("cs-rich-editor").focus();
      };
    });
    $("cs-font-select").onchange = e => {
      selectedFont = e.target.value;
      $("cs-rich-editor").style.fontFamily = selectedFont;
    };

    // Upload video file to Cloudinary via /api/upload
    $("cs-upload-vid-btn").onclick = () => $("cs-vid-file").click();
    $("cs-vid-file").onchange = async e => {
      const file = e.target.files?.[0];
      if (!file) return;
      const btn = $("cs-upload-vid-btn");
      btn.disabled = true; btn.textContent = "Uploading Video...";
      try {
        const fd = new FormData();
        fd.append("media", file);
        const up = await window.api("/api/upload", { method: "POST", body: fd });
        $("cs-vid-url").value = up.url || up.mediaUrl || "";
      } catch (err) {
        alert("Video upload failed: " + err.message);
      } finally {
        btn.disabled = false; btn.textContent = "⬆️ Upload Video File";
      }
    };

    // Upload or link Materials & Bonuses
    $("cs-add-mat-btn").onclick = () => $("cs-mat-file").click();
    $("cs-mat-file").onchange = async e => {
      const file = e.target.files?.[0];
      if (!file) return;
      const fd = new FormData();
      fd.append("media", file);
      const up = await window.api("/api/upload", { method: "POST", body: fd });
      draftMaterials.push({ title: file.name, url: up.url || up.mediaUrl });
      renderAttachmentLists();
    };

    $("cs-add-bon-btn").onclick = () => $("cs-bon-file").click();
    $("cs-bon-file").onchange = async e => {
      const file = e.target.files?.[0];
      if (!file) return;
      const fd = new FormData();
      fd.append("media", file);
      const up = await window.api("/api/upload", { method: "POST", body: fd });
      draftBonuses.push({ title: file.name, url: up.url || up.mediaUrl });
      renderAttachmentLists();
    };

    if ($("cs-cancel-btn")) {
      $("cs-cancel-btn").onclick = () => {
        ccState.creatorMode = false;
        renderCurriculumSidebar();
        renderStudentClassroom();
      };
    }

    $("cs-save-lesson-btn").onclick = async () => {
      const title = $("cs-title-input").value.trim();
      if (!title) return alert("Please enter a Lesson Title.");
      const btn = $("cs-save-lesson-btn");
      btn.disabled = true; btn.textContent = "Publishing...";
      try {
        const saved = await window.api(`/api/groups/${ccState.groupId}/sections/${ccState.section.id}/lessons`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: existingLesson?.id || null,
            title,
            subtitle: $("cs-sub-input").value.trim(),
            video_url: $("cs-vid-url").value.trim(),
            body_html: $("cs-rich-editor").innerHTML,
            font_family: selectedFont,
            materials: draftMaterials,
            bonuses: draftBonuses,
            position: isEdit ? existingLesson.position : ccState.lessons.length
          })
        });
        ccState.creatorMode = false;
        await refreshCourseLessons(saved.id);
      } catch (err) {
        alert("Publish failed: " + err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = "💾 Publish Lesson";
      }
    };
  }
});
