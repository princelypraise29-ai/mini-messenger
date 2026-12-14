(() => {
  const STORAGE_KEY = "sm_dev_active_uid";
  let activeUid = localStorage.getItem(STORAGE_KEY) || "";
  let accountsList = [];

  // 1. Immediately hide any login/auth overlay via CSS so Desktop & Mobile never get stuck on login
  const hideStyle = document.createElement("style");
  hideStyle.textContent = `
    #auth-screen, #login-screen, #auth-modal, #auth-overlay, .auth-screen, .login-container {
      display: none !important;
      visibility: hidden !important;
      pointer-events: none !important;
    }
  `;
  (document.head || document.documentElement).appendChild(hideStyle);

  // 2. Attach x-dev-account header automatically to every /api/ request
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

  async function ensureActiveSession(uid) {
    try {
      const cfgRes = await origFetch("/api/config");
      const cfg = await cfgRes.json();
      const projectRef = (cfg.supabaseUrl || "").replace(/^https?:\/\//, "").split(".")[0];
      const sbKey = `sb-${projectRef}-auth-token`;

      try {
        const existing = JSON.parse(localStorage.getItem(sbKey) || "null");
        if (existing?.user?.id === uid && existing?.access_token) return false;
      } catch (_) {}

      const swRes = await origFetch("/api/dev/accounts/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: uid })
      });
      const sw = await swRes.json();
      if (sw?.session && projectRef) {
        localStorage.setItem(sbKey, JSON.stringify(sw.session));
        return true;
      }
    } catch (_) {}
    return false;
  }

  // 3. Floating 1-Tap Account Switcher Pill
  const bar = document.createElement("div");
  bar.style.cssText = "position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:4200;display:flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:rgba(10,20,28,0.92);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,0.18);color:#f1f5f9;font-size:11.5px;font-weight:700;box-shadow:0 8px 24px rgba(0,0,0,0.4);";

  function renderBar() {
    bar.innerHTML = `
      <span style="opacity:0.75;">👤</span>
      <select id="sm-dev-select" style="background:transparent;border:0;color:#fff;font-size:11.5px;font-weight:750;outline:none;max-width:155px;cursor:pointer;">
        ${accountsList.map(a => `<option value="${a.id}" style="background:#0d171f;color:#fff;" ${a.id === activeUid ? "selected" : ""}>${a.display_name}</option>`).join("")}
      </select>
      <button type="button" id="sm-dev-new" style="border:0;background:rgba(255,255,255,0.14);color:#fff;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:800;cursor:pointer;" title="Create Test Account">+ Acc</button>
    `;

    const sel = document.getElementById("sm-dev-select");
    if (sel) {
      sel.onchange = async () => {
        activeUid = sel.value;
        localStorage.setItem(STORAGE_KEY, activeUid);
        localStorage.removeItem("sm_xf_cache");
        await ensureActiveSession(activeUid);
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
          await ensureActiveSession(activeUid);
          window.location.reload();
        }
      };
    }
  }

  async function bootSwitcher() {
        const profTarget = document.querySelector("#edit-profile-modal h2, #profile-modal h2, .modal-header h3") || document.body;
    if (profTarget === document.body) {
      bar.style.cssText = "position:fixed;bottom:14px;left:14px;z-index:4200;display:flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:rgba(10,20,28,0.92);border:1px solid rgba(255,255,255,0.18);color:#f1f5f9;font-size:11.5px;font-weight:700;";
    }
    if (!profTarget.contains(bar)) profTarget.appendChild(bar);
    try {
      const res = await origFetch("/api/dev/accounts");
      accountsList = await res.json();
      if (!activeUid && Array.isArray(accountsList) && accountsList.length > 0) {
        activeUid = accountsList[0].id;
        localStorage.setItem(STORAGE_KEY, activeUid);
      }
      renderBar();
      if (activeUid) {
        const injected = await ensureActiveSession(activeUid);
        if (injected && !sessionStorage.getItem("sm_dev_reloaded")) {
          sessionStorage.setItem("sm_dev_reloaded", "1");
          window.location.reload();
          return;
        }
        sessionStorage.removeItem("sm_dev_reloaded");
      }
      // Hide any standalone login card containing "Continue with Google"
      document.querySelectorAll("button").forEach(btn => {
        if (/continue with google/i.test(btn.textContent || "")) {
          const card = btn.closest("div[style*='fixed'], section, #auth-screen, .auth-card") || btn.parentElement?.parentElement;
          if (card && card.id !== "app-shell") card.style.setProperty("display", "none", "important");
        }
      });
    } catch (_) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootSwitcher);
  } else {
    bootSwitcher();
  }
})();
