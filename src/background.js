importScripts("model.js");

const RAIL_SCRIPT_ID = "chrome-sidebar-rail";
const SITE_ORIGINS = ["http://*/*", "https://*/*"];
const PINS_KEY = "savedSites";
const SESSION_SPLITS_KEY = "managedSplits";
const SESSION_COMPANIONS_KEY = "companionTabs";
const NO_TAB_GROUP = -1;
let enablePromise;
let disablePromise;

function companionKey(windowId, siteId) {
  return `${windowId}:${siteId}`;
}

async function getSavedSites() {
  const stored = await chrome.storage.local.get(PINS_KEY);
  return Array.isArray(stored[PINS_KEY]) ? stored[PINS_KEY] : [];
}

async function getManagedSplits() {
  const stored = await chrome.storage.session.get(SESSION_SPLITS_KEY);
  return Array.isArray(stored[SESSION_SPLITS_KEY])
    ? stored[SESSION_SPLITS_KEY]
    : [];
}

async function saveManagedSplits(splits) {
  await chrome.storage.session.set({ [SESSION_SPLITS_KEY]: splits });
}

async function getCompanionTabs() {
  const stored = await chrome.storage.session.get(SESSION_COMPANIONS_KEY);
  return stored[SESSION_COMPANIONS_KEY] || {};
}

async function saveCompanionTabs(companions) {
  await chrome.storage.session.set({ [SESSION_COMPANIONS_KEY]: companions });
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
  const companions = await getCompanionTabs();
  for (const key of Object.keys(companions)) {
    if (key.endsWith(`:${id}`)) delete companions[key];
  }
  await saveCompanionTabs(companions);
  await broadcastState();
  return { sites: updatedSites };
}

async function getSavedSiteFavicon(id) {
  if (!(await chrome.permissions.contains({ permissions: ["favicon"] }))) {
    return { ok: false };
  }
  const site = (await getSavedSites()).find((item) => item.id === id);
  if (!site) return { ok: false };

  const faviconUrl = new URL(chrome.runtime.getURL("/_favicon/"));
  faviconUrl.searchParams.set("pageUrl", site.url);
  faviconUrl.searchParams.set("size", "32");
  const response = await fetch(faviconUrl);
  if (!response.ok) return { ok: false };

  const bytes = new Uint8Array(await response.arrayBuffer());
  if (
    bytes.length < 8 ||
    bytes.length > 128 * 1024 ||
    bytes[0] !== 0x89 ||
    bytes[1] !== 0x50 ||
    bytes[2] !== 0x4e ||
    bytes[3] !== 0x47
  ) {
    return { ok: false };
  }

  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return { ok: true, base64: btoa(binary) };
}

async function getRailState(tab) {
  const splits = await getManagedSplits();
  const split = splits.find(
    (item) => item.hostTabId === tab?.id || item.companionTabId === tab?.id,
  );
  let splitRole = "regular";
  if (split) {
    splitRole = split.hostTabId === tab.id ? "host" : "companion";
  }
  return {
    sites: await getSavedSites(),
    currentUrl: tab?.url || "",
    splitRole,
    faviconAccess: await chrome.permissions.contains({
      permissions: ["favicon"],
    }),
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

async function restoreTabState(tabId, pinned, groupId) {
  let tab;
  try {
    tab = await chrome.tabs.get(tabId);
  } catch {
    return;
  }
  if (tab.splitViewId !== chrome.tabs.SPLIT_VIEW_ID_NONE) return;

  if (groupId === NO_TAB_GROUP && tab.groupId !== NO_TAB_GROUP) {
    try {
      await chrome.tabs.ungroup(tabId);
    } catch {
      // The tab may already have been removed from its group.
    }
  } else if (groupId !== NO_TAB_GROUP && tab.groupId !== groupId) {
    try {
      await chrome.tabs.group({ tabIds: tabId, groupId });
    } catch {
      // The original group may have been deleted while the split was open.
    }
  }

  try {
    const current = await chrome.tabs.get(tabId);
    if (current.pinned !== pinned) {
      await chrome.tabs.update(tabId, { pinned });
    }
  } catch {
    // The tab may have been closed while the split was open.
  }
}

async function activateTab(tabId) {
  try {
    await chrome.tabs.update(tabId, { active: true });
  } catch {
    // The original tab may have been closed while the split was open.
  }
}

async function restoreManagedSplit(record) {
  const tabs = await Promise.all(
    [record.hostTabId, record.companionTabId].map(async (id) => {
      try {
        return await chrome.tabs.get(id);
      } catch {
        return undefined;
      }
    }),
  );
  const host = tabs[0];
  const companion = tabs[1];

  if (
    [host, companion].some(
      (tab) => tab && tab.splitViewId !== chrome.tabs.SPLIT_VIEW_ID_NONE,
    )
  ) {
    try {
      await chrome.tabs.unsplit(record.splitViewId);
    } catch {
      // Chrome may already have unsplit the pair.
    }
  }

  await Promise.all([
    host
      ? restoreTabState(
          record.hostTabId,
          record.hostWasPinned,
          record.hostGroupId,
        )
      : Promise.resolve(),
    companion
      ? restoreTabState(
          record.companionTabId,
          record.companionWasPinned,
          record.companionGroupId,
        )
      : Promise.resolve(),
  ]);
  if (host) await activateTab(record.hostTabId);
}

async function closeManagedSplit(record) {
  const splits = await getManagedSplits();
  await saveManagedSplits(
    splits.filter((item) => item.splitViewId !== record.splitViewId),
  );
  await restoreManagedSplit(record);
  await broadcastState();
}

async function ensureCompanionTab(site, windowId, hostTabId) {
  const key = companionKey(windowId, site.id);
  const companions = await getCompanionTabs();
  const savedId = companions[key];
  if (savedId !== undefined) {
    try {
      const existing = await chrome.tabs.get(savedId);
      if (existing.windowId === windowId && existing.id !== hostTabId) {
        return existing;
      }
    } catch {
      // The saved tab no longer exists; create a replacement below.
    }
    delete companions[key];
    await saveCompanionTabs(companions);
  }

  const created = await chrome.tabs.create({
    windowId,
    url: site.url,
    pinned: true,
    active: false,
  });
  companions[key] = created.id;
  await saveCompanionTabs(companions);
  return created;
}

async function prepareTabsForSplit(hostTabId, companionTabId) {
  let host = await chrome.tabs.get(hostTabId);
  let companion = await chrome.tabs.get(companionTabId);
  if (host.windowId !== companion.windowId) {
    throw new Error("The saved site and current page must be in the same window.");
  }
  if (
    host.splitViewId !== chrome.tabs.SPLIT_VIEW_ID_NONE ||
    companion.splitViewId !== chrome.tabs.SPLIT_VIEW_ID_NONE
  ) {
    throw new Error("One of these tabs is already in another Split View.");
  }

  const record = {
    hostTabId,
    companionTabId,
    windowId: host.windowId,
    hostWasPinned: host.pinned,
    companionWasPinned: companion.pinned,
    hostGroupId: host.groupId,
    companionGroupId: companion.groupId,
  };
  if (
    host.groupId !== NO_TAB_GROUP &&
    companion.groupId !== NO_TAB_GROUP &&
    host.groupId !== companion.groupId
  ) {
    throw new Error(
      "These tabs are in different tab groups. Move them into the same group first.",
    );
  }

  try {
    if (host.pinned) await chrome.tabs.update(hostTabId, { pinned: false });
    if (companion.pinned) {
      await chrome.tabs.update(companionTabId, { pinned: false });
    }

    host = await chrome.tabs.get(hostTabId);
    companion = await chrome.tabs.get(companionTabId);
    if (host.groupId !== companion.groupId) {
      const groupId =
        host.groupId !== NO_TAB_GROUP ? host.groupId : companion.groupId;
      const tabToAdd =
        host.groupId === NO_TAB_GROUP ? hostTabId : companionTabId;
      await chrome.tabs.group({ tabIds: tabToAdd, groupId });
    }
  } catch (error) {
    await Promise.all([
      restoreTabState(hostTabId, record.hostWasPinned, record.hostGroupId),
      restoreTabState(
        companionTabId,
        record.companionWasPinned,
        record.companionGroupId,
      ),
    ]);
    throw error;
  }
  return record;
}

async function openSavedSite(id, sender) {
  if (sender.tab?.id === undefined || sender.tab.windowId === undefined) {
    throw new Error("Open a website tab first.");
  }
  const sites = await getSavedSites();
  const site = sites.find((item) => item.id === id);
  if (!site) throw new Error("That saved website no longer exists.");

  const currentSplits = await getManagedSplits();
  let hostTabId = sender.tab.id;
  const currentSplit = currentSplits.find(
    (item) =>
      item.hostTabId === sender.tab.id ||
      item.companionTabId === sender.tab.id,
  );
  if (currentSplit) {
    hostTabId = currentSplit.hostTabId;
    await closeManagedSplit(currentSplit);
  } else if (sender.tab.splitViewId !== chrome.tabs.SPLIT_VIEW_ID_NONE) {
    throw new Error("Close the current Split View before opening a saved site.");
  }

  const host = await chrome.tabs.get(hostTabId);
  let companion = await ensureCompanionTab(site, host.windowId, hostTabId);
  if (companion.splitViewId !== chrome.tabs.SPLIT_VIEW_ID_NONE) {
    throw new Error("This saved site's tab is already in another Split View.");
  }

  const record = await prepareTabsForSplit(hostTabId, companion.id);
  let splitViewId;
  try {
    const refreshedHost = await chrome.tabs.get(hostTabId);
    const refreshedCompanion = await chrome.tabs.get(companion.id);
    if (refreshedCompanion.index !== refreshedHost.index + 1) {
      const destination = refreshedCompanion.index < refreshedHost.index
        ? refreshedHost.index
        : refreshedHost.index + 1;
      await chrome.tabs.move(companion.id, { index: destination });
    }
    splitViewId = await chrome.tabs.createSplit([hostTabId, companion.id]);
    const splits = await getManagedSplits();
    await saveManagedSplits([
      ...splits,
      { ...record, splitViewId, siteId: site.id },
    ]);
  } catch (error) {
    if (splitViewId !== undefined) {
      try {
        await chrome.tabs.unsplit(splitViewId);
      } catch {
        // Best-effort rollback before restoring the tabs' original state.
      }
    }
    await Promise.all([
      restoreTabState(hostTabId, record.hostWasPinned, record.hostGroupId),
      restoreTabState(
        companion.id,
        record.companionWasPinned,
        record.companionGroupId,
      ),
    ]);
    throw error;
  }

  await broadcastState();
  return { splitViewId };
}

async function handleUnsplit(tabId) {
  const splits = await getManagedSplits();
  const record = splits.find(
    (item) =>
      item.hostTabId === tabId || item.companionTabId === tabId,
  );
  if (!record) return;

  const currentTabs = await Promise.all(
    [record.hostTabId, record.companionTabId].map(async (id) => {
      try {
        return await chrome.tabs.get(id);
      } catch {
        return undefined;
      }
    }),
  );
  if (
    currentTabs.some(
      (tab) => tab && tab.splitViewId !== chrome.tabs.SPLIT_VIEW_ID_NONE,
    )
  ) {
    return;
  }

  await saveManagedSplits(
    splits.filter((item) => item.splitViewId !== record.splitViewId),
  );
  await Promise.all([
    restoreTabState(record.hostTabId, record.hostWasPinned, record.hostGroupId),
    restoreTabState(
      record.companionTabId,
      record.companionWasPinned,
      record.companionGroupId,
    ),
  ]);
  await activateTab(record.hostTabId);
  await broadcastState();
}

function enableRail() {
  if (!enablePromise) {
    enablePromise = (async () => {
      await registerRailScript();
      await injectIntoOpenPages();
    })().finally(() => {
      enablePromise = undefined;
    });
  }
  return enablePromise;
}

function disableRail() {
  if (!disablePromise) {
    disablePromise = (async () => {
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
    })().finally(() => {
      disablePromise = undefined;
    });
  }
  return disablePromise;
}

chrome.runtime.onInstalled.addListener(() => {
  void enableRail().catch((error) =>
    console.error("Could not enable the saved-sites rail:", error),
  );
});

chrome.runtime.onStartup.addListener(() => {
  void enableRail().catch((error) =>
    console.error("Could not enable the saved-sites rail:", error),
  );
});

chrome.permissions.onAdded.addListener(() => {
  void enableRail()
    .then(() => broadcastState())
    .catch((error) =>
      console.error("Could not enable the saved-sites rail:", error),
    );
});

chrome.permissions.onRemoved.addListener(() => {
  void hasSiteAccess()
    .then((enabled) => (enabled ? broadcastState() : disableRail()))
    .catch((error) =>
      console.error("Could not update the saved-sites rail:", error),
    );
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (
    changeInfo.splitViewId === chrome.tabs.SPLIT_VIEW_ID_NONE
  ) {
    void handleUnsplit(tabId).catch((error) =>
      console.error("Could not restore tabs after Split View:", error),
    );
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  void (async () => {
    const splits = await getManagedSplits();
    const removedRecord = splits.find(
      (item) =>
        item.hostTabId === tabId || item.companionTabId === tabId,
    );
    if (removedRecord) {
      await saveManagedSplits(
        splits.filter((item) => item.splitViewId !== removedRecord.splitViewId),
      );
      const otherTabId = removedRecord.hostTabId === tabId
        ? removedRecord.companionTabId
        : removedRecord.hostTabId;
      const otherWasPinned = removedRecord.hostTabId === tabId
        ? removedRecord.companionWasPinned
        : removedRecord.hostWasPinned;
      const otherGroupId = removedRecord.hostTabId === tabId
        ? removedRecord.companionGroupId
        : removedRecord.hostGroupId;
      try {
        const other = await chrome.tabs.get(otherTabId);
        if (other.splitViewId !== chrome.tabs.SPLIT_VIEW_ID_NONE) {
          await chrome.tabs.unsplit(other.splitViewId);
        }
      } catch {
        // The other tab may already have been removed or unsplit.
      }
      await restoreTabState(otherTabId, otherWasPinned, otherGroupId);
      if (removedRecord.hostTabId !== tabId) {
        await activateTab(removedRecord.hostTabId);
      }
    }
    const companions = await getCompanionTabs();
    for (const [key, value] of Object.entries(companions)) {
      if (value === tabId) delete companions[key];
    }
    await saveCompanionTabs(companions);
    await broadcastState();
  })().catch((error) =>
    console.error("Could not clean up after a closed tab:", error),
  );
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
  if (message?.type === "GET_SAVED_SITE_FAVICON") {
    getSavedSiteFavicon(message.id)
      .then((result) => sendResponse(result))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }
  if (message?.type === "OPEN_SAVED_SITE") {
    openSavedSite(message.id, _sender)
      .then((result) => sendResponse({ ok: true, ...result }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  if (message?.type === "CLOSE_SPLIT") {
    getManagedSplits()
      .then((splits) =>
        splits.find(
          (item) =>
            item.hostTabId === _sender.tab?.id ||
            item.companionTabId === _sender.tab?.id,
        ),
      )
      .then((record) => {
        if (!record) throw new Error("This tab is not in a managed Split View.");
        return closeManagedSplit(record);
      })
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  return false;
});
