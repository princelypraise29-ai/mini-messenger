window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  let googleClientId = "";
  let driveToken = sessionStorage.getItem("sm_gdrive_token") || "";
  let driveTokenExp = Number(sessionStorage.getItem("sm_gdrive_exp") || 0);
  let tokenClient = null;

  // Fetch GOOGLE_CLIENT_ID from /api/config
  fetch("/api/config")
    .then(r => r.json())
    .then(cfg => {
      googleClientId = cfg.googleClientId || "";
      initGoogleTokenClient();
    })
    .catch(() => {});

  function initGoogleTokenClient() {
    if (!googleClientId || !window.google?.accounts?.oauth2) return;
    tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: googleClientId,
      scope: "https://googleapis.com",
      callback: () => {}
    });
  }

  function hasValidDriveToken() {
    return Boolean(driveToken && Date.now() < driveTokenExp - 60000);
  }

  function requestDriveAccess(promptMode = "consent") {
    return new Promise((resolve, reject) => {
      if (!googleClientId) {
        return reject(new Error("GOOGLE_CLIENT_ID is not configured on Render yet."));
      }
      if (!tokenClient) initGoogleTokenClient();
      if (!tokenClient) {
        return reject(new Error("Google Identity script still loading. Please try again in 2 seconds."));
      }
      tokenClient.callback = resp => {
        if (resp.error) return reject(new Error(resp.error_description || resp.error));
        driveToken = resp.access_token;
        driveTokenExp = Date.now() + Number(resp.expires_in || 3500) * 1000;
        sessionStorage.setItem("sm_gdrive_token", driveToken);
        sessionStorage.setItem("sm_gdrive_exp", String(driveTokenExp));
        localStorage.setItem("sm_gdrive_linked", "1");
        refreshDriveStorageCard();
        resolve(driveToken);
      };
      tokenClient.requestAccessToken({ prompt: promptMode });
    });
  }

  // Find or create "Super Messenger Vault" folder in user's Google Drive
  async function getOrCreateVaultFolder(token) {
    const q = encodeURIComponent("name='Super Messenger Vault' and mimeType='application/vnd.google-apps.folder' and trashed=false");
    const searchRes = await fetch(`https://googleapis.com{q}&fields=files(id,name)`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const searchData = await searchRes.json();
    if (searchData.files?.length) return searchData.files[0].id;

    const createRes = await fetch("https://googleapis.com", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Super Messenger Vault", mimeType: "application/vnd.google-apps.folder" })
    });
    const folder = await createRes.json();
    return folder.id;
  }

  // Resumable Direct Browser-to-Drive Upload (Supports multi-GB videos & files)
  async function uploadFileToGoogleDrive(file) {
    const token = hasValidDriveToken() ? driveToken : await requestDriveAccess("");
    const folderId = await getOrCreateVaultFolder(token);

    // 1. Initiate resumable session
    const initRes = await fetch("https://googleapis.com", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "X-Upload-Content-Type": file.type || "application/octet-stream",
        "X-Upload-Content-Length": String(file.size)
      },
      body: JSON.stringify({ name: file.name, parents: [folderId] })
    });
    if (!initRes.ok) throw new Error("Could not start Google Drive upload");
    const uploadUrl = initRes.headers.get("Location");

    // 2. Stream file directly to Google Drive
    const putRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: file
    });
    if (!putRes.ok) throw new Error("Google Drive file transfer failed");
    const uploaded = await putRes.json();

    // 3. Make viewable by anyone with link so students can play/download inside Super Messenger
    await fetch(`https://googleapis.com{uploaded.id}/permissions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ role: "reader", type: "anyone" })
    });

    const isVideo = (file.type || "").startsWith("video/");
    const streamOrDownloadUrl = isVideo
      ? `https://google.com{uploaded.id}/preview`
      : `https://google.com{uploaded.id}`;

    return {
      url: streamOrDownloadUrl,
      mediaUrl: streamOrDownloadUrl,
      driveFileId: uploaded.id,
      storage: "google_drive"
    };
  }
  // Inject "Google Drive Primary Storage Vault" Card inside Settings Modal
  const settingsBody = document.querySelector("#settings-modal .modal-body");
  if (settingsBody && !$("gdrive-vault-card")) {
    const card = document.createElement("div");
    card.id = "gdrive-vault-card";
    card.className = "setting-tile";
    card.style.cssText = "flex-direction:column;align-items:stretch;gap:10px;border-color:var(--out-border);";
    card.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
        <div>
          <div style="font-weight:800;font-size:14px;">☁️ Google Drive Primary Storage Vault</div>
            // Inject "Google Drive Primary Storage Vault" Card dynamically whenever Settings or Chats & Storage renders
    function buildDriveCardElement(idSuffix = "") {
    const card = document.createElement("div");
    card.id = "gdrive-vault-card" + idSuffix;
    card.className = "setting-tile";
    card.style.cssText = "flex-direction:column;align-items:stretch;gap:10px;border:1.5px solid var(--accent);background:var(--accent-soft);margin-bottom:12px;";
    card.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
        <div>
          <div style="font-weight:800;font-size:14px;">☁️ Google Drive Storage Vault</div>
          <div class="gdrive-status-sub" style="font-size:12px;color:var(--muted);">15 GB Free (100 GB–2 TB+ with Google One)</div>
        </div>
        <button type="button" class="primary-btn gdrive-connect-trigger" style="padding:7px 14px;font-size:12px;white-space:nowrap;">Connect Drive</button>
      </div>
      <div class="gdrive-quota-wrap" style="display:none;">
        <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:4px;">
          <span class="gdrive-quota-text">Calculating storage...</span>
          <span style="color:#25d366;font-weight:700;">● Active Vault</span>
        </div>
        <div style="height:6px;border-radius:999px;background:rgba(128,128,128,0.18);overflow:hidden;">
          <div class="gdrive-quota-bar" style="height:100%;width:0%;background:linear-gradient(90deg,#25d366,var(--accent));"></div>
        </div>
      </div>
    `;
    card.querySelector(".gdrive-connect-trigger").onclick = async () => {
      try {
        await requestDriveAccess("consent");
        if (typeof showPopupNotification === "function") {
          showPopupNotification("Google Drive Connected", "Large videos and course files will now save directly to your Drive Vault.");
        }
      } catch (err) {
        alert("Google Drive connection: " + err.message);
      }
    };
    return card;
  }

  function ensureDriveCardEverywhere() {
    // 1. Inside Settings Modal (handles both .modal-body and #settings-content)
    const settingsTarget = document.querySelector("#settings-modal #settings-content") || document.querySelector("#settings-modal .modal-body");
    if (settingsTarget && !$("gdrive-vault-card-set")) {
      settingsTarget.prepend(buildDriveCardElement("-set"));
      refreshDriveStorageCard();
    }
    // 2. Inside Bottom Dock -> Tools Tab
    const toolsTab = $("tab-panel-tools");
    if (toolsTab && !$("gdrive-vault-card-tools")) {
      toolsTab.prepend(buildDriveCardElement("-tools"));
      refreshDriveStorageCard();
    }
  }

  ensureDriveCardEverywhere();
  setInterval(ensureDriveCardEverywhere, 1000);
    async function refreshDriveStorageCard() {
    const linked = localStorage.getItem("sm_gdrive_linked") === "1";
    const label = hasValidDriveToken() ? "✓ Connected" : linked ? "Reconnect Drive" : "Connect Drive";
    document.querySelectorAll(".gdrive-connect-trigger").forEach(b => { b.textContent = label; });

    if (!hasValidDriveToken()) return;
    try {
      const res = await fetch("https://googleapis.com", {
        headers: { Authorization: `Bearer ${driveToken}` }
      });
      const info = await res.json();
      if (info.storageQuota) {
        const usedGb = (Number(info.storageQuota.usage || 0) / 1073741824).toFixed(2);
        const limitGb = info.storageQuota.limit
          ? (Number(info.storageQuota.limit) / 1073741824).toFixed(0) + " GB"
          : "Unlimited";
        const pct = info.storageQuota.limit ? Math.min(100, Math.round((Number(info.storageQuota.usage) / Number(info.storageQuota.limit)) * 100)) : 10;
        document.querySelectorAll(".gdrive-status-sub").forEach(el => { el.textContent = `Connected as ${info.user?.emailAddress || "Google Account"}`; });
        document.querySelectorAll(".gdrive-quota-wrap").forEach(el => { el.style.display = "block"; });
        document.querySelectorAll(".gdrive-quota-text").forEach(el => { el.textContent = `${usedGb} GB used of ${limitGb}`; });
        document.querySelectorAll(".gdrive-quota-bar").forEach(el => { el.style.width = `${pct}%`; });
      }
    } catch (_) {}
  }

  async function refreshDriveStorageCard() {
    const btn = $("gdrive-connect-btn");
    const sub = $("gdrive-status-sub");
    const qWrap = $("gdrive-quota-wrap");
    if (!btn) return;

    const linked = localStorage.getItem("sm_gdrive_linked") === "1";
    btn.textContent = hasValidDriveToken() ? "✓ Connected" : linked ? "Reconnect Drive" : "Connect Drive";

    if (!hasValidDriveToken()) return;
    try {
      const res = await fetch("https://googleapis.com", {
        headers: { Authorization: `Bearer ${driveToken}` }
      });
      const info = await res.json();
      if (info.storageQuota) {
        const usedGb = (Number(info.storageQuota.usage || 0) / 1073741824).toFixed(2);
        const limitGb = info.storageQuota.limit
          ? (Number(info.storageQuota.limit) / 1073741824).toFixed(0) + " GB"
          : "Unlimited";
        sub.textContent = `Connected as ${info.user?.emailAddress || "Google Account"}`;
        qWrap.style.display = "block";
        $("gdrive-quota-text").textContent = `${usedGb} GB used of ${limitGb}`;
        const pct = info.storageQuota.limit ? Math.min(100, Math.round((Number(info.storageQuota.usage) / Number(info.storageQuota.limit)) * 100)) : 10;
        $("gdrive-quota-bar").style.width = `${pct}%`;
      }
    } catch (_) {}
  }

  // Smart Hybrid Interceptor: Routes heavy files (>= 12MB) or Drive-connected Course Studio uploads to Google Drive
  const origApi = window.api;
  if (typeof origApi === "function") {
    window.api = async function (path, options = {}) {
      if (path === "/api/upload" && options.body instanceof FormData) {
        const file = options.body.get("media");
        const isLinked = localStorage.getItem("sm_gdrive_linked") === "1";
        const isLarge = file && file.size >= 12 * 1024 * 1024;
        const inCourseStudio = Boolean(document.querySelector("#course-classroom-view.open"));

        if (file && (isLinked || isLarge || inCourseStudio)) {
          try {
            return await uploadFileToGoogleDrive(file);
          } catch (driveErr) {
            if (isLarge) {
              throw new Error(`File is ${(file.size / 1048576).toFixed(1)}MB. Please connect Google Drive in Settings to upload large files.`);
            }
            console.warn("Falling back to Cloudinary for small file:", driveErr.message);
          }
        }
      }
      return origApi(path, options);
    };
  }

  // Also ensure Google Drive preview links render as crisp widescreen iframes inside Course Classroom
  const observer = new MutationObserver(() => {
    document.querySelectorAll("#course-classroom-view video").forEach(v => {
      if (v.src && v.src.includes("https://google.com")) {
        const ifr = document.createElement("iframe");
        ifr.src = v.src;
        ifr.allow = "autoplay; fullscreen";
        ifr.allowFullscreen = true;
        v.replaceWith(ifr);
      }
    });
  });
  observer.observe(document.body, { childList: true, subtree: true });

  window.SM_GDRIVE = { requestDriveAccess, uploadFileToGoogleDrive };
});
