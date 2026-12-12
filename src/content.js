(() => {
  const HOST_ID = "chrome-sidebar-extension-root";
  if (document.getElementById(HOST_ID)) return;

  const host = document.createElement("div");
  host.id = HOST_ID;
  host.style.cssText =
    "all:initial;position:fixed;right:0;top:50%;z-index:2147483647;transform:translateY(-50%);";
  const shadow = host.attachShadow({ mode: "closed" });
  shadow.innerHTML = `
    <style>
      :host { all: initial; color: #f7f8fa; font: 13px/1.4 system-ui, sans-serif; }
      * { box-sizing: border-box; }
      .frame { display: flex; align-items: center; gap: 0; pointer-events: none; }
      .rail { pointer-events: auto; width: 42px; padding: 6px 5px; border: 1px solid #39404b;
        border-right: 0; border-radius: 12px 0 0 12px; background: #171a20;
        box-shadow: 0 4px 18px #0005; display: flex; flex-direction: column; gap: 5px; }
      .panel { pointer-events: auto; width: 220px; max-height: min(70vh, 460px); overflow: auto;
        padding: 10px; border: 1px solid #39404b; border-right: 0; border-radius: 10px 0 0 10px;
        background: #171a20; box-shadow: 0 4px 18px #0005; display: none; }
      .frame.expanded .panel { display: block; }
      button { color: inherit; font: inherit; }
      .rail-button { width: 30px; height: 30px; padding: 0; border: 0; border-radius: 8px;
        background: transparent; cursor: pointer; font-size: 16px; }
      .rail-button:hover, .site:hover { background: #292e37; }
      .heading { display: flex; justify-content: space-between; align-items: center;
        margin: 0 0 8px; font-weight: 650; }
      .sites { display: flex; flex-direction: column; gap: 4px; }
      .site-row { display: flex; align-items: center; gap: 4px; }
      .site { min-width: 0; flex: 1; display: flex; align-items: center; gap: 8px;
        padding: 7px; border: 0; border-radius: 7px; background: transparent;
        cursor: pointer; text-align: left; }
      .site:disabled { cursor: default; opacity: .6; }
      .badge { width: 25px; height: 25px; flex: 0 0 25px; display: grid; place-items: center;
        border-radius: 6px; color: #dce7ff; background: #354660; font-size: 11px; font-weight: 700; }
      .label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .remove { width: 25px; height: 25px; border: 0; border-radius: 6px;
        background: transparent; color: #aeb5c0; cursor: pointer; }
      .remove:hover { background: #3c2529; color: #ff9a9a; }
      .empty, .toast { color: #aeb5c0; font-size: 12px; margin: 7px 2px; }
      .save { width: 100%; margin-top: 9px; padding: 7px; border: 0; border-radius: 7px;
        background: #4367ad; color: white; cursor: pointer; font-weight: 600; }
      .save:hover { background: #5277bf; }
      .save:disabled { cursor: default; opacity: .55; }
      .close-split { width: 100%; margin-bottom: 8px; padding: 6px; border: 1px solid #515967;
        border-radius: 7px; background: transparent; cursor: pointer; }
      .close-split:hover { background: #292e37; }
      .toast { min-height: 16px; }
      @media (prefers-reduced-motion: no-preference) {
        .panel { animation: appear .12s ease-out; }
        @keyframes appear { from { opacity: 0; transform: translateX(5px); }
          to { opacity: 1; transform: translateX(0); } }
      }
    </style>
    <div class="frame">
      <section class="panel" aria-label="Saved websites">
        <div class="heading"><span>Saved websites</span></div>
        <button class="close-split" type="button" hidden>Close side-by-side</button>
        <div class="sites"></div>
        <button class="save" type="button">＋ Save this page</button>
        <p class="toast" role="status" aria-live="polite"></p>
      </section>
      <nav class="rail" aria-label="Chrome Sidebar">
        <button class="rail-button toggle" type="button" aria-label="Show saved websites"
          title="Show saved websites">☰</button>
      </nav>
    </div>
  `;

  const frame = shadow.querySelector(".frame");
  const sitesElement = shadow.querySelector(".sites");
  const saveButton = shadow.querySelector(".save");
  const closeButton = shadow.querySelector(".close-split");
  const toast = shadow.querySelector(".toast");
  let currentState;
  let toastTimer;

  function notify(text) {
    toast.textContent = text;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.textContent = "";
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

  function render(state) {
    if (!state) return;
    currentState = state;
    host.hidden = state.splitRole === "host";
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
      badge.textContent = site.title.trim().slice(0, 1).toUpperCase() || "↗";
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
      remove.textContent = "×";
      remove.title = `Remove ${site.title}`;
      remove.setAttribute("aria-label", `Remove ${site.title}`);
      remove.addEventListener("click", () => {
        void send("REMOVE_SAVED_SITE", { id: site.id });
      });
      row.append(open, remove);
      sitesElement.append(row);
    }

    const currentUrl = state.currentUrl;
    const alreadySaved = state.sites.some((site) => site.url === currentUrl);
    saveButton.disabled = !/^https?:\/\//i.test(currentUrl) || alreadySaved;
    saveButton.textContent = alreadySaved ? "✓ Page saved" : "＋ Save this page";
  }

  shadow.querySelector(".toggle").addEventListener("click", () => {
    const expanded = frame.classList.toggle("expanded");
    shadow.querySelector(".toggle").setAttribute("aria-expanded", String(expanded));
  });

  saveButton.addEventListener("click", () => {
    void send("SAVE_CURRENT_PAGE");
  });

  closeButton.addEventListener("click", () => {
    void send("CLOSE_SPLIT");
  });

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === "RENDER_STATE") render(message.state);
    if (message?.type === "DISABLE_RAIL") host.remove();
  });

  document.documentElement.append(host);
  void send("GET_STATE").then((result) => {
    if (result?.state) render(result.state);
  });
})();
