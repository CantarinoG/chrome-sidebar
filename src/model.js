(() => {
  function normalizeSiteUrl(value) {
    let url;
    try {
      url = new URL(value);
    } catch {
      throw new Error("Enter a valid website address.");
    }

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new Error("Only HTTP and HTTPS websites can be saved.");
    }
    return url.href;
  }

  function createSavedSite({ url, title }, id, createdAt = Date.now()) {
    const normalizedUrl = normalizeSiteUrl(url);
    const parsedUrl = new URL(normalizedUrl);
    const safeTitle = typeof title === "string" ? title.trim().slice(0, 100) : "";

    return {
      id: id || crypto.randomUUID(),
      url: normalizedUrl,
      title: safeTitle || parsedUrl.hostname,
      createdAt,
    };
  }

  function addSavedSite(sites, site) {
    const exists = sites.some(
      (saved) => normalizeSiteUrl(saved.url) === normalizeSiteUrl(site.url),
    );
    return exists ? sites : [...sites, site];
  }

  function removeSavedSite(sites, id) {
    return sites.filter((site) => site.id !== id);
  }

  const model = {
    addSavedSite,
    createSavedSite,
    normalizeSiteUrl,
    removeSavedSite,
  };

  globalThis.ChromeSidebarModel = model;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = model;
  }
})();
