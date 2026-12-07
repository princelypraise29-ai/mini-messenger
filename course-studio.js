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
