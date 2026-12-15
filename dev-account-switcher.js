(() => {
  const STORAGE_KEY = "sm_dev_active_uid";
  let activeUid = localStorage.getItem(STORAGE_KEY) || "";
  let accountsList = [];

  const origFetch = window.fetch.bind(window);
  window.fetch = (input, init = {}) => {
    const url = typeof input === "string" ? input : (input?.url || "");
    if (url.startsWith("/api/") && activeUid) {
      const headers = new Headers(init.headers || {});
      if (!headers.has("x-dev-account")) headers.set("x-dev-account", activeUid);
      init = { ...init, headers };
    }
    return origFetch(input, init);
  };

    function revealMainApp() {
    // Hide login & app lock screens if present
    ["auth-screen", "login-screen", "auth-modal", "auth-overlay", "app-lock-screen"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.setProperty("display", "none", "important");
    });

    // Reveal the main app shell (first visible container after #app-lock-screen)
    const lockEl = document.getElementById("app-lock-screen");
    const mainCandidate = document.getElementById("app-shell") || document.getElementById("main-app") || lockEl?.nextElementSibling;
    if (mainCandidate && mainCandidate.tagName !== "SCRIPT") {
      mainCandidate.hidden = false;
      mainCandidate.style.removeProperty("display");
      if (getComputedStyle(mainCandidate).display === "none") {
        mainCandidate.style.display = "flex";
      }
    }
  }


    const inbox = document.getElementById("view-inbox") || document.getElementById("tab-panel-chat");
    if (inbox && !document.querySelector(".tab-panel[style*='block'], .tab-panel[style*='flex']")) {
      inbox.style.display = "block";
    }
  }

  async function syncSessionOnce(uid) {
    try {
      const cfgRes = await origFetch("/api/config");
      const cfg = await cfgRes.json();
      const projectRef = (cfg.supabaseUrl || "").replace(/^https?:\/\//, "").split(".")[0];
      if (!projectRef) return false;

      const sbKey = `sb-${projectRef}-auth-token`;
      try {
        const existing = JSON.parse(localStorage.getItem(sbKey) || "null");
        if (existing?.user?.id === uid && existing?.access_token) {
          return false; // Already active
        }
      } catch (_) {}

      const swRes = await origFetch("/api/dev/accounts/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: uid })
      });
      const sw = await swRes.json();
      if (sw?.session) {
        localStorage.setItem(sbKey, JSON.stringify(sw.session));
        return true;
      }
    } catch (_) {}
    return false;
  }

  // Profile-Mounted Account Switcher Bar
  const bar = document.createElement("div");
  bar.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;border-radius:14px;background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.35);color:#f1f5f9;font-size:12.5px;font-weight:750;margin:10px 0;";

  function renderBar() {
    bar.innerHTML = `
      <div style="display:flex;align-items:center;gap:6px;flex:1;min-width:0;">
        <span>👤</span>
        <select id="sm-dev-select" style="background:transparent;border:0;color:#fff;font-size:13px;font-weight:800;outline:none;width:100%;cursor:pointer;">
          ${accountsList.map(a => `<option value="${a.id}" style="background:#0d171f;color:#fff;" ${a.id === activeUid ? "selected" : ""}>${a.display_name} ⌄</option>`).join("")}
        </select>
      </div>
      <button type="button" id="sm-dev-new" style="border:0;background:rgba(56,189,248,0.25);color:#38bdf8;border-radius:999px;padding:4px 10px;font-size:11.5px;font-weight:800;cursor:pointer;flex-shrink:0;">+ New Account</button>
    `;

    const sel = document.getElementById("sm-dev-select");
    if (sel) {
      sel.onchange = async () => {
        activeUid = sel.value;
        localStorage.setItem(STORAGE_KEY, activeUid);
        localStorage.removeItem("sm_xf_cache");
        sessionStorage.removeItem("sm_session_synced");
        await syncSessionOnce(activeUid);
        window.location.reload();
      };
    }

    const addBtn = document.getElementById("sm-dev-new");
    if (addBtn) {
      addBtn.onclick = async () => {
        const name = prompt("Enter name for new test account:");
        if (!name || !name.trim()) return;
        const res = await origFetch("/api/dev/accounts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: name.trim() })
        });
        const created = await res.json();
        if (created?.id) {
          activeUid = created.id;
          localStorage.setItem(STORAGE_KEY, activeUid);
          localStorage.removeItem("sm_xf_cache");
          sessionStorage.removeItem("sm_session_synced");
          await syncSessionOnce(activeUid);
          window.location.reload();
        }
      };
    }
  }

  function mountSwitcherInProfile() {
    const profContainer =
      document.querySelector("#edit-profile-modal .modal-body, #profile-modal .modal-body, #settings-panel, #tab-panel-settings") ||
      Array.from(document.querySelectorAll("div, section")).find(el =>
        el.offsetParent !== null &&
        el.id !== "xf-x-composer" &&
        !el.closest("#xf-x-composer") &&
        /edit my profile|cover photo|display name/i.test(el.textContent || "") &&
        el.clientHeight > 180 && el.clientHeight < 850
      );

    if (profContainer) {
      if (!profContainer.contains(bar)) profContainer.prepend(bar);
    } else if (bar.parentElement) {
      bar.remove();
    }
  }

  async function init() {
    try {
      const res = await origFetch("/api/dev/accounts");
      accountsList = await res.json();
      if (!activeUid && Array.isArray(accountsList) && accountsList.length > 0) {
        activeUid = accountsList[0].id;
        localStorage.setItem(STORAGE_KEY, activeUid);
      }
      renderBar();

      if (activeUid) {
        const updated = await syncSessionOnce(activeUid);
        if (updated && !sessionStorage.getItem("sm_session_synced")) {
          sessionStorage.setItem("sm_session_synced", "1");
          window.location.reload();
          return;
        }
      }

      revealMainApp();
      if (typeof window.boot === "function") {
        window.boot();
      }
    } catch (_) {
      revealMainApp();
    }
  }

  setInterval(mountSwitcherInProfile, 600);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
