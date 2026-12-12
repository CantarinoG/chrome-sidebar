const SITE_ORIGINS = ["http://*/*", "https://*/*"];
const statusElement = document.querySelector("#status");
const actionButton = document.querySelector("#permission-action");

async function updateView() {
  const granted = await chrome.permissions.contains({ origins: SITE_ORIGINS });
  statusElement.textContent = granted
    ? "Website access is enabled."
    : "Website access is not enabled.";
  actionButton.textContent = granted
    ? "Disable website access"
    : "Enable on all websites";
  actionButton.dataset.action = granted ? "disable" : "enable";
  actionButton.disabled = false;
}

actionButton.addEventListener("click", async () => {
  actionButton.disabled = true;
  statusElement.textContent = "Updating access…";

  try {
    if (actionButton.dataset.action === "enable") {
      const granted = await chrome.permissions.request({ origins: SITE_ORIGINS });
      if (!granted) {
        statusElement.textContent =
          "Access was not granted. You can enable it here whenever you're ready.";
        actionButton.disabled = false;
        return;
      }
      const response = await chrome.runtime.sendMessage({ type: "ENABLE_RAIL" });
      if (!response?.ok) throw new Error(response?.error || "Could not enable the rail.");
    } else {
      const response = await chrome.runtime.sendMessage({ type: "DISABLE_RAIL" });
      if (!response?.ok) throw new Error(response?.error || "Could not disable the rail.");
      await chrome.permissions.remove({ origins: SITE_ORIGINS });
    }
    await updateView();
  } catch (error) {
    statusElement.textContent = error.message;
    actionButton.disabled = false;
  }
});

void updateView().catch((error) => {
  statusElement.textContent = `Could not read extension permissions: ${error.message}`;
});
