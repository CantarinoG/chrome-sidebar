importScripts("model.js");

const RAIL_SCRIPT_ID = "chrome-sidebar-rail";
const SITE_ORIGINS = ["http://*/*", "https://*/*"];
const PINS_KEY = "savedSites";

async function getSavedSites() {
  const stored = await chrome.storage.local.get(PINS_KEY);
  return Array.isArray(stored[PINS_KEY]) ? stored[PINS_KEY] : [];
}

async function saveCurrentPage(sender) {
  const tab = sender.tab;
  if (!tab?.url || !/^https?:\/\//i.test(tab.url)) {
    throw new Error("This page cannot be saved as a website.");
  }

  const sites = await getSavedSites();
  const site = ChromeSidebarModel.createSavedSite(
    { url: tab.url, title: tab.title },
    crypto.randomUUID(),
  );
  const updatedSites = ChromeSidebarModel.addSavedSite(sites, site);
  await chrome.storage.local.set({ [PINS_KEY]: updatedSites });
  await broadcastState();
  return { sites: updatedSites };
}

async function removeSavedPage(id) {
  const sites = await getSavedSites();
  const updatedSites = ChromeSidebarModel.removeSavedSite(sites, id);
  await chrome.storage.local.set({ [PINS_KEY]: updatedSites });
  await broadcastState();
  return { sites: updatedSites };
}

async function getRailState(tab) {
  return {
    sites: await getSavedSites(),
    currentUrl: tab?.url || "",
    splitRole: "regular",
  };
}

async function broadcastState() {
  const tabs = await chrome.tabs.query({});
  await Promise.all(
    tabs.map(async (tab) => {
      try {
        const state = await getRailState(tab);
        await chrome.tabs.sendMessage(tab.id, {
          type: "RENDER_STATE",
          state,
        });
      } catch {
        // Tabs without the injected rail do not need an update.
      }
    }),
  );
}

async function hasSiteAccess() {
  return chrome.permissions.contains({ origins: SITE_ORIGINS });
}

async function registerRailScript() {
  if (!(await hasSiteAccess())) return;

  const registered = await chrome.scripting.getRegisteredContentScripts({
    ids: [RAIL_SCRIPT_ID],
  });
  if (registered.length === 0) {
    await chrome.scripting.registerContentScripts([
      {
        id: RAIL_SCRIPT_ID,
        matches: SITE_ORIGINS,
        js: ["src/content.js"],
        runAt: "document_idle",
        persistAcrossSessions: true,
      },
    ]);
  }
}

async function injectIntoOpenPages() {
  const tabs = await chrome.tabs.query({});
  await Promise.all(
    tabs
      .filter((tab) => /^https?:\/\//i.test(tab.url || ""))
      .map(async (tab) => {
        try {
          await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ["src/content.js"],
          });
        } catch {
          // Some pages reject extension scripts even when their URL is HTTP(S).
        }
      }),
  );
}

async function enableRail() {
  await registerRailScript();
  await injectIntoOpenPages();
}

async function disableRail() {
  const registered = await chrome.scripting.getRegisteredContentScripts({
    ids: [RAIL_SCRIPT_ID],
  });
  if (registered.length > 0) {
    await chrome.scripting.unregisterContentScripts({ ids: [RAIL_SCRIPT_ID] });
  }

  const tabs = await chrome.tabs.query({});
  await Promise.all(
    tabs.map(async (tab) => {
      try {
        await chrome.tabs.sendMessage(tab.id, { type: "DISABLE_RAIL" });
      } catch {
        // The tab may not have an instance of the rail.
      }
    }),
  );
}

chrome.runtime.onInstalled.addListener(() => {
  void enableRail();
});

chrome.runtime.onStartup.addListener(() => {
  void enableRail();
});

chrome.permissions.onAdded.addListener(() => {
  void enableRail();
});

chrome.permissions.onRemoved.addListener(() => {
  void disableRail();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "ENABLE_RAIL") {
    enableRail()
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  if (message?.type === "DISABLE_RAIL") {
    disableRail()
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  if (message?.type === "GET_STATE") {
    getRailState(_sender.tab)
      .then((state) => sendResponse({ ok: true, state }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  if (message?.type === "SAVE_CURRENT_PAGE") {
    saveCurrentPage(_sender)
      .then((result) => sendResponse({ ok: true, ...result }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  if (message?.type === "REMOVE_SAVED_SITE") {
    removeSavedPage(message.id)
      .then((result) => sendResponse({ ok: true, ...result }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  return false;
});
