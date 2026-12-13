(() => {
  const HOST_ID = "chrome-sidebar-extension-root";
  const SIDEBAR_WIDTH = 82;
  const COLLAPSED_WIDTH = 26;
  const UI_VERSION = "4";
  const existingHost = document.getElementById(HOST_ID);
  if (existingHost?.dataset.sidebarVersion === UI_VERSION) return;
  existingHost?.remove();
  document.getElementById(`${HOST_ID}-layout`)?.remove();

  const host = document.createElement("div");
  host.id = HOST_ID;
  host.dataset.sidebarVersion = UI_VERSION;
  host.style.cssText =
    `all:initial;position:fixed;inset:0 0 0 auto;width:${SIDEBAR_WIDTH}px;height:100vh;height:100dvh;z-index:2147483647;pointer-events:none;`;
  const shadow = host.attachShadow({ mode: "closed" });
  let layoutReservation;

  function setLayoutReserved(width) {
    if (width > 0) {
      if (!layoutReservation) {
        layoutReservation = document.createElement("style");
        layoutReservation.id = `${HOST_ID}-layout`;
        (document.head || document.documentElement).append(layoutReservation);
      }
      layoutReservation.textContent = `
        html {
          box-sizing: border-box !important;
          width: 100% !important;
          padding-right: ${width}px !important;
        }
        html body {
          box-sizing: border-box !important;
          width: 100% !important;
          max-width: 100% !important;
        }
      `;
    } else {
      layoutReservation?.remove();
      layoutReservation = undefined;
    }
  }

  shadow.innerHTML = `
    <style>
      @font-face {
        font-family: Inter;
        src: url("${chrome.runtime.getURL("src/assets/Inter-Latin.woff2")}") format("woff2");
        font-style: normal;
        font-weight: 100 900;
        font-display: swap;
      }
      * { box-sizing: border-box; }
      .sidebar {
        position: absolute;
        inset: 0;
        width: ${SIDEBAR_WIDTH}px;
        height: 100%;
        min-height: 100vh;
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
          "Segoe UI", sans-serif;
        font-size: 12px;
        line-height: 1.35;
        font-synthesis: none;
        text-rendering: optimizeLegibility;
        -webkit-font-smoothing: antialiased;
        padding: 14px 7px 12px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        overflow: hidden;
        pointer-events: auto;
        color: #eef2f8;
        background: linear-gradient(180deg, rgba(17, 26, 42, .1) 0%, rgba(12, 19, 32, .1) 100%);
        -webkit-backdrop-filter: blur(1.5px);
        backdrop-filter: blur(1.5px);
        border-left: 1px solid rgba(174, 190, 215, .16);
        box-shadow: -8px 0 28px rgba(5, 12, 24, .18);
      }
      .sidebar-header {
        width: 100%;
        min-height: 24px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 2px;
        padding: 0 3px;
      }
      .section-label {
        color: #75839a;
        font-size: 9px;
        font-weight: 750;
        letter-spacing: .16em;
        text-transform: uppercase;
      }
      .sidebar-toggle {
        width: 23px;
        height: 23px;
        flex: 0 0 23px;
        display: grid;
        place-items: center;
        padding: 0;
        border: 1px solid #34435a;
        border-radius: 7px;
        color: #aebbd0;
        background: #182438;
        cursor: pointer;
      }
      .sidebar-toggle:hover, .reopen-sidebar:hover {
        color: #f4f7ff;
        background: #263852;
      }
      .sidebar-toggle svg, .reopen-sidebar svg {
        width: 13px;
        height: 13px;
        fill: none;
        stroke: currentColor;
        stroke-width: 2;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      .reopen-sidebar {
        width: 22px;
        min-height: 34px;
        margin: auto 0;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 0;
        border: 0;
        border-radius: 8px;
        color: #7e8da3;
        background: transparent;
        cursor: pointer;
      }
      .sidebar-toggle[hidden], .reopen-sidebar[hidden] { display: none; }
      .sidebar.is-collapsed {
        left: auto;
        right: 0;
        width: ${COLLAPSED_WIDTH}px;
        padding: 0;
        gap: 0;
        justify-content: center;
        background: transparent;
        border-left: 0;
        box-shadow: none;
      }
      .sidebar.is-collapsed .sidebar-header,
      .sidebar.is-collapsed .sites,
      .sidebar.is-collapsed .divider,
      .sidebar.is-collapsed .actions { display: none; }
      .sidebar.is-collapsed .reopen-sidebar {
        width: 22px;
        min-height: 34px;
        display: flex;
      }
      .sidebar.is-collapsed .reopen-sidebar:hover {
        color: #e5edf8;
        background: transparent;
      }
      .sidebar.is-collapsed .reopen-sidebar:focus-visible {
        outline: 2px solid #91b8ff;
        outline-offset: 1px;
      }
      .sites {
        width: 100%;
        min-height: 0;
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
        overflow-x: hidden;
        overflow-y: auto;
        scrollbar-width: thin;
        scrollbar-color: #39475d transparent;
      }
      button { color: inherit; font: inherit; }
      .site-row {
        position: relative;
        width: 100%;
        flex: 0 0 auto;
        display: flex;
        justify-content: center;
      }
      .site {
        width: 66px;
        min-height: 64px;
        padding: 7px 3px 6px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 5px;
        border: 1px solid transparent;
        border-radius: 14px;
        color: inherit;
        background: transparent;
        cursor: pointer;
        transition: background .15s ease, border-color .15s ease, transform .15s ease;
      }
      .site:hover, .site:focus-visible {
        border-color: rgba(180, 199, 230, .14);
        background: rgba(207, 221, 245, .09);
        transform: translateY(-1px);
        outline: none;
      }
      .badge {
        position: relative;
        width: 34px;
        height: 34px;
        flex: 0 0 34px;
        display: grid;
        place-items: center;
        border: 1px solid rgba(255, 255, 255, .12);
        border-radius: 11px;
        color: #e5e9f0;
        background: rgba(255, 255, 255, .1);
        box-shadow: inset 0 1px rgba(255,255,255,.1), 0 3px 8px rgba(0,0,0,.13);
        font-size: 13px;
        font-weight: 720;
      }
      .badge .fallback { transition: opacity .12s ease; }
      .badge.has-favicon .fallback { opacity: 0; }
      .favicon {
        position: absolute;
        inset: 0;
        width: 23px;
        height: 23px;
        margin: auto;
        display: none;
        border-radius: 5px;
        object-fit: contain;
      }
      .badge.has-favicon .favicon { display: block; }
      .label {
        width: 100%;
        max-height: 2.3em;
        overflow: hidden;
        color: #aebbd0;
        font-size: 10px;
        font-weight: 550;
        line-height: 1.15;
        text-align: center;
        text-overflow: ellipsis;
        overflow-wrap: anywhere;
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
      }
      .remove {
        position: absolute;
        top: 0;
        right: 0;
        width: 18px;
        height: 18px;
        display: grid;
        place-items: center;
        padding: 0;
        border: 1px solid #43516a;
        border-radius: 50%;
        color: #dbe4f1;
        background: #263349;
        box-shadow: 0 2px 5px rgba(0,0,0,.28);
        cursor: pointer;
        font-size: 13px;
        line-height: 1;
        opacity: 0;
        pointer-events: none;
        transition: opacity .12s ease;
      }
      .site-row:hover .remove, .remove:focus-visible {
        opacity: 1;
        pointer-events: auto;
      }
      .remove:hover { border-color: #8b4c5d; color: #ffdbe1; background: #663543; }
      .remove svg {
        width: 11px;
        height: 11px;
        fill: none;
        stroke: currentColor;
        stroke-width: 2;
        stroke-linecap: round;
      }
      .empty {
        margin: 8px 2px;
        color: #8998af;
        font-size: 9px;
        line-height: 1.4;
        text-align: center;
      }
      .divider { width: 34px; height: 1px; flex: 0 0 1px; background: #29364a; }
      .actions {
        width: 100%;
        flex: 0 0 auto;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
      }
      .action {
        width: 66px;
        min-height: 58px;
        padding: 5px 2px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 4px;
        border: 1px solid transparent;
        border-radius: 13px;
        color: #aebbd0;
        background: transparent;
        cursor: pointer;
        transition: background .15s ease, border-color .15s ease, color .15s ease;
      }
      .action:hover, .action:focus-visible {
        border-color: rgba(180, 199, 230, .14);
        color: #f4f7ff;
        background: rgba(207, 221, 245, .09);
        outline: none;
      }
      .action[hidden] { display: none; }
      .action-icon {
        width: 30px;
        height: 30px;
        display: grid;
        place-items: center;
        border: 1px solid #35435b;
        border-radius: 10px;
        color: #cedaf0;
        background: #1a2639;
        font-size: 20px;
        font-weight: 400;
        line-height: 1;
      }
      .action-icon svg {
        width: 16px;
        height: 16px;
        fill: none;
        stroke: currentColor;
        stroke-width: 1.8;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      .save .action-icon {
        border-color: rgba(107, 156, 237, .37);
        color: #d8e6ff;
        background: linear-gradient(145deg, #304b74, #233856);
      }
      .action-label { font-size: 10px; font-weight: 600; }
      .action:disabled { cursor: default; opacity: .54; }
      .toast {
        position: absolute;
        right: calc(100% + 10px);
        bottom: 16px;
        width: 220px;
        margin: 0;
        padding: 10px 12px;
        border: 1px solid #394b65;
        border-radius: 11px;
        color: #eff4fd;
        background: #172235;
        box-shadow: 0 8px 24px rgba(0,0,0,.28);
        font-size: 12px;
        opacity: 0;
        pointer-events: none;
        transform: translateX(5px);
        transition: opacity .15s ease, transform .15s ease;
      }
      .toast[data-visible="true"] { opacity: 1; transform: translateX(0); }
      @media (prefers-reduced-motion: no-preference) {
        .sidebar { animation: appear .18s ease-out; }
        @keyframes appear {
          from { opacity: 0; transform: translateX(8px); }
          to { opacity: 1; transform: translateX(0); }
        }
      }
    </style>
    <aside class="sidebar" id="saved-sites-sidebar" aria-label="Saved websites">
      <div class="sidebar-header">
        <div class="section-label">Pinned</div>
        <button class="sidebar-toggle" type="button" title="Hide sidebar"
          aria-label="Hide sidebar" aria-controls="saved-sites-sidebar"
          aria-expanded="true">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m9 5 7 7-7 7"></path>
          </svg>
        </button>
      </div>
      <button class="reopen-sidebar" type="button" title="Show sidebar"
        aria-label="Show sidebar" aria-controls="saved-sites-sidebar"
        aria-expanded="false" hidden>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m15 5-7 7 7 7"></path>
        </svg>
      </button>
      <div class="sites"></div>
      <div class="divider" aria-hidden="true"></div>
      <div class="actions">
        <button class="action close-split" type="button" title="Close side-by-side"
          aria-label="Close side-by-side" hidden>
          <span class="action-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <rect x="3" y="5" width="18" height="14" rx="2"></rect>
              <path d="M12 5v14"></path>
              <path d="m15 9 4 4m0-4-4 4"></path>
            </svg>
          </span>
          <span class="action-label">Close</span>
        </button>
        <button class="action save" type="button" title="Save this page"
          aria-label="Save this page">
          <span class="action-icon save-icon" aria-hidden="true">＋</span>
          <span class="action-label save-label">Save</span>
        </button>
      </div>
      <p class="toast" role="status" aria-live="polite"></p>
    </aside>
  `;

  const sidebar = shadow.querySelector(".sidebar");
  const sidebarToggle = shadow.querySelector(".sidebar-toggle");
  const reopenSidebar = shadow.querySelector(".reopen-sidebar");
  const sitesElement = shadow.querySelector(".sites");
  const saveButton = shadow.querySelector(".save");
  const saveIcon = shadow.querySelector(".save-icon");
  const saveLabel = shadow.querySelector(".save-label");
  const closeButton = shadow.querySelector(".close-split");
  const toast = shadow.querySelector(".toast");
  const faviconCache = new Map();
  let currentState;
  let toastTimer;

  function updateLayoutReservation() {
    if (host.hidden) {
      setLayoutReserved(0);
      return;
    }
    setLayoutReserved(
      sidebar.classList.contains("is-collapsed")
        ? COLLAPSED_WIDTH
        : SIDEBAR_WIDTH,
    );
  }

  function setCollapsed(collapsed) {
    sidebar.classList.toggle("is-collapsed", collapsed);
    sidebarToggle.hidden = collapsed;
    reopenSidebar.hidden = !collapsed;
    sidebarToggle.setAttribute("aria-expanded", String(!collapsed));
    reopenSidebar.setAttribute("aria-expanded", String(!collapsed));
    updateLayoutReservation();
  }

  function notify(text) {
    toast.textContent = text;
    toast.dataset.visible = "true";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.textContent = "";
      toast.dataset.visible = "false";
    }, 3500);
  }

  async function send(type, details = {}) {
    try {
      const result = await chrome.runtime.sendMessage({ type, ...details });
      if (!result?.ok) throw new Error(result?.error || "The action could not be completed.");
      if (result.sites) {
        currentState = { ...currentState, sites: result.sites };
        render(currentState);
      }
      return result;
    } catch (error) {
      notify(error.message);
      return undefined;
    }
  }

  async function loadFavicon(siteId, badge) {
    if (!currentState?.faviconAccess) return;
    if (!faviconCache.has(siteId)) {
      faviconCache.set(
        siteId,
        chrome.runtime
          .sendMessage({ type: "GET_SAVED_SITE_FAVICON", id: siteId })
          .catch(() => undefined),
      );
    }

    const response = await faviconCache.get(siteId);
    if (!response?.ok) {
      faviconCache.delete(siteId);
      return;
    }
    if (!badge.isConnected) return;

    try {
      const binary = atob(response.base64);
      const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
      const bitmap = await createImageBitmap(
        new Blob([bytes], { type: "image/png" }),
      );
      const canvas = document.createElement("canvas");
      canvas.className = "favicon";
      canvas.width = 32;
      canvas.height = 32;
      canvas.setAttribute("aria-hidden", "true");
      const context = canvas.getContext("2d");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      if (!badge.isConnected) return;
      badge.append(canvas);
      badge.classList.add("has-favicon");
    } catch {
      faviconCache.delete(siteId);
      // Keep the initial-letter fallback if the browser cannot decode the icon.
    }
  }

  function render(state) {
    if (!state) return;
    currentState = state;
    // `all: initial` on the host overrides the [hidden] attribute, so hide it
    // through an inline display value instead.
    host.hidden = state.splitRole === "host";
    host.style.display = host.hidden ? "none" : "block";
    updateLayoutReservation();
    closeButton.hidden = state.splitRole !== "companion";

    sitesElement.replaceChildren();
    if (state.sites.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = "Save a page to keep it here.";
      sitesElement.append(empty);
    }

    for (const site of state.sites) {
      const row = document.createElement("div");
      row.className = "site-row";
      const open = document.createElement("button");
      open.className = "site";
      open.type = "button";
      open.title = `Open ${site.title} side-by-side`;

      const badge = document.createElement("span");
      badge.className = "badge";
      badge.setAttribute("aria-hidden", "true");
      const fallback = document.createElement("span");
      fallback.className = "fallback";
      fallback.textContent = site.title.trim().slice(0, 1).toUpperCase() || "↗";
      badge.append(fallback);
      void loadFavicon(site.id, badge);
      const label = document.createElement("span");
      label.className = "label";
      label.textContent = site.title;
      open.append(badge, label);
      open.addEventListener("click", () => {
        void send("OPEN_SAVED_SITE", { id: site.id });
      });

      const remove = document.createElement("button");
      remove.className = "remove";
      remove.type = "button";
      remove.title = `Remove ${site.title}`;
      remove.setAttribute("aria-label", `Remove ${site.title}`);
      remove.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"></path></svg>';
      remove.addEventListener("click", () => {
        void send("REMOVE_SAVED_SITE", { id: site.id });
      });
      row.append(open, remove);
      sitesElement.append(row);
    }

    const currentUrl = state.currentUrl;
    const alreadySaved = state.sites.some((site) => site.url === currentUrl);
    saveButton.disabled = !/^https?:\/\//i.test(currentUrl) || alreadySaved;
    saveButton.title = alreadySaved ? "This page is already saved" : "Save this page";
    saveButton.setAttribute("aria-label", saveButton.title);
    saveIcon.textContent = alreadySaved ? "✓" : "＋";
    saveLabel.textContent = alreadySaved ? "Saved" : "Save";
  }

  saveButton.addEventListener("click", () => {
    void send("SAVE_CURRENT_PAGE");
  });

  closeButton.addEventListener("click", () => {
    void send("CLOSE_SPLIT");
  });

  sidebarToggle.addEventListener("click", () => setCollapsed(true));
  reopenSidebar.addEventListener("click", () => setCollapsed(false));

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === "RENDER_STATE") render(message.state);
    if (message?.type === "DISABLE_RAIL") {
      setLayoutReserved(0);
      host.remove();
    }
  });

  setLayoutReserved(SIDEBAR_WIDTH);
  document.documentElement.append(host);
  function refreshState() {
    void send("GET_STATE").then((result) => {
      if (result?.state) render(result.state);
    });
  }
  refreshState();
  // Broadcasts can be missed (e.g. by a tab that was frozen or still loading),
  // so re-sync whenever the tab becomes visible or focused again.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refreshState();
  });
  window.addEventListener("focus", refreshState);
})();
