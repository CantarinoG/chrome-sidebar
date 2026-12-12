const RAIL_SCRIPT_ID = "chrome-sidebar-rail";
const SITE_ORIGINS = ["http://*/*", "https://*/*"];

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
  return false;
});
