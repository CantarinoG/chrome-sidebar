const SITE_ORIGINS = ["http://*/*", "https://*/*"];
const statusElement = document.querySelector("#status");
const actionButton = document.querySelector("#permission-action");
const faviconButton = document.querySelector("#favicon-action");

async function updateView() {
  const [siteAccess, faviconAccess] = await Promise.all([
    chrome.permissions.contains({ origins: SITE_ORIGINS }),
    chrome.permissions.contains({ permissions: ["favicon"] }),
  ]);

  statusElement.textContent = !siteAccess
    ? "Website access is not enabled."
    : faviconAccess
      ? "Website access and site icons are enabled."
      : "Website access is enabled; pins use initials until site-icon access is granted.";
  actionButton.textContent = siteAccess
    ? "Disable website access"
    : "Enable on all websites";
  actionButton.dataset.action = siteAccess ? "disable" : "enable";
  actionButton.disabled = false;

  faviconButton.hidden = !siteAccess || faviconAccess;
  faviconButton.disabled = false;
}

actionButton.addEventListener("click", async () => {
  const action = actionButton.dataset.action;
  actionButton.disabled = true;
  statusElement.textContent = "Updating access…";

  try {
    if (action === "enable") {
      await chrome.permissions.request({
        origins: SITE_ORIGINS,
        permissions: ["favicon"],
      });
      const siteAccess = await chrome.permissions.contains({ origins: SITE_ORIGINS });
      if (siteAccess) {
        const response = await chrome.runtime.sendMessage({ type: "ENABLE_RAIL" });
        if (!response?.ok) {
          throw new Error(response?.error || "Could not enable the rail.");
        }
      }
    } else {
      const response = await chrome.runtime.sendMessage({ type: "DISABLE_RAIL" });
      if (!response?.ok) throw new Error(response?.error || "Could not disable the rail.");
      await chrome.permissions.remove({
        origins: SITE_ORIGINS,
        permissions: ["favicon"],
      });
    }
    await updateView();
    if (action === "enable") {
      const siteAccess = await chrome.permissions.contains({ origins: SITE_ORIGINS });
      const faviconAccess = await chrome.permissions.contains({
        permissions: ["favicon"],
      });
      if (!siteAccess) statusElement.textContent = "Website access was not granted.";
      else if (!faviconAccess) {
        statusElement.textContent =
          "Website access is enabled, but site-icon access was not granted.";
      }
    }
  } catch (error) {
    statusElement.textContent = error.message;
    actionButton.disabled = false;
  }
});

faviconButton.addEventListener("click", async () => {
  faviconButton.disabled = true;
  statusElement.textContent = "Requesting permission to read site icons…";
  try {
    const granted = await chrome.permissions.request({
      permissions: ["favicon"],
    });
    await updateView();
    if (!granted) {
      statusElement.textContent =
        "Site-icon access was not granted. Pins will keep using initials.";
    }
  } catch (error) {
    statusElement.textContent = error.message;
    faviconButton.disabled = false;
  }
});

void updateView().catch((error) => {
  statusElement.textContent = `Could not read extension permissions: ${error.message}`;
});
