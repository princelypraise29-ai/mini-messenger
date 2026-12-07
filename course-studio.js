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
