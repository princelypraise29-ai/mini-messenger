window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const G_SCOPE = ["https://www", "googleapis", "com/auth/drive.file"].join(".");
  const G_FILES = ["https://www", "googleapis", "com/drive/v3/files"].join(".");
  const G_UPLOAD = ["https://www", "googleapis", "com/upload/drive/v3/files"].join(".");
  const G_ABOUT = ["https://www", "googleapis", "com/drive/v3/about"].join(".");

  let googleClientId = "";
  let driveToken = localStorage.getItem("sm_gdrive_token") || "";
  let driveTokenExp = Number(localStorage.getItem("sm_gdrive_exp") || 0);
  let tokenClient = null;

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
      scope: G_SCOPE,
      callback: () => {}
    });
  }

  function hasValidDriveToken() {
    return Boolean(driveToken && Date.now() < driveTokenExp - 60000);
  }

  function requestDriveAccess(promptMode = "consent") {
    return new Promise((resolve, reject) => {
      if (!googleClientId) {
        return reject(new Error("GOOGLE_CLIENT_ID is missing on Render Environment."));
      }
      if (!tokenClient) initGoogleTokenClient();
      if (!tokenClient) {
        return reject(new Error("Google script is still loading. Please wait 2 seconds and click again."));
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

  async function getOrCreateVaultFolder(token) {
    const q = encodeURIComponent("name='Super Messenger Vault' and mimeType='application/vnd.google-apps.folder' and trashed=false");
    const searchRes = await fetch(`${G_FILES}?q=${q}&fields=files(id,name)`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const searchData = await searchRes.json();
    if (searchData.files?.length) return searchData.files[0].id;

    const createRes = await fetch(G_FILES, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Super Messenger Vault", mimeType: "application/vnd.google-apps.folder" })
    });
    const folder = await createRes.json();
    return folder.id;
  }

  async function uploadFileToGoogleDrive(file) {
    const token = hasValidDriveToken() ? driveToken : await requestDriveAccess("");
    const folderId = await getOrCreateVaultFolder(token);

    const initRes = await fetch(`${G_UPLOAD}?uploadType=resumable&fields=id,name,mimeType,size`, {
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

    const putRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: file
    });
    if (!putRes.ok) throw new Error("Google Drive file transfer failed");
    const uploaded = await putRes.json();

    await fetch(`${G_FILES}/${uploaded.id}/permissions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ role: "reader", type: "anyone" })
    });

    const isVideo = (file.type || "").startsWith("video/");
    const driveHost = ["https://drive", "google", "com"].join(".");
    const streamOrDownloadUrl = isVideo
      ? `${driveHost}/file/d/${uploaded.id}/preview`
      : `${driveHost}/uc?export=download&id=${uploaded.id}`;

    return {
      url: streamOrDownloadUrl,
      mediaUrl: streamOrDownloadUrl,
      driveFileId: uploaded.id,
      storage: "google_drive"
    };
  }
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
        await requestDriveAccess(hasValidDriveToken() ? "" : "consent");
        if (typeof showPopupNotification === "function") {
          showPopupNotification("Google Drive Connected", "Large videos and course files will now save directly to your Drive Vault.");
        }
      } catch (err) {
        alert("Google Drive connection: " + err.message);
      }
    };
    setTimeout(refreshDriveStorageCard, 50);
    return card;
  }

  async function refreshDriveStorageCard() {
    const linked = localStorage.getItem("sm_gdrive_linked") === "1";
    const cachedEmail = localStorage.getItem("sm_gdrive_email") || "";
    const cachedQuota = localStorage.getItem("sm_gdrive_quota") || "";
    const cachedPct = localStorage.getItem("sm_gdrive_pct") || "0";

    const label = (hasValidDriveToken() || linked) ? "✓ Connected" : "Connect Drive";
    document.querySelectorAll(".gdrive-connect-trigger").forEach(b => { b.textContent = label; });

    if (linked && cachedEmail) {
      document.querySelectorAll(".gdrive-status-sub").forEach(el => { el.textContent = `Connected as ${cachedEmail}`; });
      if (cachedQuota) {
        document.querySelectorAll(".gdrive-quota-wrap").forEach(el => { el.style.display = "block"; });
        document.querySelectorAll(".gdrive-quota-text").forEach(el => { el.textContent = cachedQuota; });
        document.querySelectorAll(".gdrive-quota-bar").forEach(el => { el.style.width = `${cachedPct}%`; });
      }
    }

    if (!hasValidDriveToken()) return;
    try {
      const res = await fetch(`${G_ABOUT}?fields=storageQuota,user`, {
        headers: { Authorization: `Bearer ${driveToken}` }
      });
      const info = await res.json();
      if (info.storageQuota) {
        const usedGb = (Number(info.storageQuota.usage || 0) / 1073741824).toFixed(2);
        const limitGb = info.storageQuota.limit
          ? (Number(info.storageQuota.limit) / 1073741824).toFixed(0) + " GB"
          : "Unlimited";
        const pct = info.storageQuota.limit ? Math.min(100, Math.round((Number(info.storageQuota.usage) / Number(info.storageQuota.limit)) * 100)) : 10;
        const email = info.user?.emailAddress || cachedEmail || "Google Account";
        const qText = `${usedGb} GB used of ${limitGb}`;

        localStorage.setItem("sm_gdrive_email", email);
        localStorage.setItem("sm_gdrive_quota", qText);
        localStorage.setItem("sm_gdrive_pct", String(pct));

        document.querySelectorAll(".gdrive-status-sub").forEach(el => { el.textContent = `Connected as ${email}`; });
        document.querySelectorAll(".gdrive-quota-wrap").forEach(el => { el.style.display = "block"; });
        document.querySelectorAll(".gdrive-quota-text").forEach(el => { el.textContent = qText; });
        document.querySelectorAll(".gdrive-quota-bar").forEach(el => { el.style.width = `${pct}%`; });
      }
    } catch (_) {}
  }

  // Also inject into Bottom Dock -> Tools Tab automatically
  setInterval(() => {
    const toolsTab = $("tab-panel-tools");
    if (toolsTab && !$("gdrive-vault-card-tools")) {
      toolsTab.prepend(buildDriveCardElement("-tools"));
      refreshDriveStorageCard();
    }
  }, 1000);

  // Smart Hybrid Upload Interceptor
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
              throw new Error(`File is ${(file.size / 1048576).toFixed(1)}MB. Please connect Google Drive in Settings -> Chats & Storage first.`);
            }
          }
        }
      }
      return origApi(path, options);
    };
  }

  window.SM_GDRIVE = { requestDriveAccess, uploadFileToGoogleDrive, createDriveCard: buildDriveCardElement };
});
