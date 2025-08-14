let blockingEnabled = false;
let blacklist = [];

// Initialize on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ blockingEnabled: false, blacklist: [] });
});

// Load initial blacklist
chrome.storage.local.get({ blacklist: [], blockingEnabled: false }, (data) => {
  blacklist = data.blacklist;
  blockingEnabled = data.blockingEnabled;
});

// Sync storage changes
chrome.storage.onChanged.addListener((changes) => {
  if (changes.blacklist) blacklist = changes.blacklist.newValue || [];
  if (changes.blockingEnabled) {
    blockingEnabled = changes.blockingEnabled.newValue;
    chrome.declarativeNetRequest.updateEnabledRulesets({
      enableRulesetIds: blockingEnabled ? ["easylist_rules"] : [],
      disableRulesetIds: blockingEnabled ? [] : ["easylist_rules"]
    });
  }
});

// Block new tabs opened from blacklisted sites
chrome.webNavigation.onCreatedNavigationTarget.addListener((details) => {
  chrome.tabs.get(details.sourceTabId, (tab) => {
    if (!tab?.url) return;
    const sourceDomain = new URL(tab.url).hostname;
    if (blacklist.includes(sourceDomain)) {
      chrome.tabs.remove(details.tabId);
    }
  });
});

// Optional: Prevent navigating directly to blacklisted sites
chrome.webNavigation.onBeforeNavigate.addListener((details) => {
  try {
    const url = new URL(details.url);
    if (blacklist.includes(url.hostname)) {
      chrome.tabs.remove(details.tabId);
    }
  } catch (e) {}
});

// Messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "addSite") {
    if (!blacklist.includes(message.site)) {
      blacklist.push(message.site);
      chrome.storage.local.set({ blacklist }, () => sendResponse({ blacklist }));
    } else {
      sendResponse({ blacklist });
    }
    return true;
  }
  if (message.action === "removeSite") {
    blacklist = blacklist.filter(site => site !== message.site);
    chrome.storage.local.set({ blacklist }, () => sendResponse({ blacklist }));
    return true;
  }
});
