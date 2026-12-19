(() => {
  // Phased Rollout Feature Flags (Set to true later when ready for v1.1 / v1.2 launch)
  window.SM_FEATURES = {
    ENABLE_X_FEED: false,
    ENABLE_UNIVERSE: false
  };

  const st = document.createElement("style");
  st.textContent = `
    /* Hide X-Style Feed & Universe entry points cleanly without deleting code */
    .glass-nav-btn[data-tab="status"],
    .glass-nav-btn[data-tab="universe"],
    #tab-panel-status,
    #tab-panel-universe,
    #xf-x-composer,
    #xt-thread-modal,
    #xt-thread-studio,
    #xlp-studio-modal,
    #ur-room-modal,
    #ur-forum-modal,
    #ue-gift-modal,
    #uh-launch-modal,
    [data-open-univ] {
      display: none !important;
      pointer-events: none !important;
    }

    /* Evenly space the remaining core launch tabs (Chats, Calls, Tools/Profile) */
    .glass-bottom-nav,
    #glass-bottom-nav {
      justify-content: space-around !important;
    }
  `;
  (document.head || document.documentElement).appendChild(st);

  // Ensure the app always defaults cleanly to the Chats view
  function enforceMessagingFocus() {
    document.body.classList.remove("xf-status-active", "uh-universe-active");
    const activeTab = document.querySelector(".glass-nav-btn.active")?.dataset?.tab;
    if (activeTab === "status" || activeTab === "universe") {
      document.querySelector('.glass-nav-btn[data-tab="chat"], .glass-nav-btn[data-tab="inbox"]')?.click();
    }
  }

  setInterval(enforceMessagingFocus, 400);
})();
