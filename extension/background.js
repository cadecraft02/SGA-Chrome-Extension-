async function badge() {
  const { enabled = true } = await chrome.storage.local.get("enabled");
  chrome.action.setBadgeText({ text: enabled ? "" : "off" });
}
chrome.storage.onChanged.addListener(badge);
chrome.runtime.onStartup.addListener(badge);
chrome.runtime.onInstalled.addListener(badge);
