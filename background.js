// Click extension icon -> open dashboard tab
chrome.action.onClicked.addListener(async () => {
  const dashboardUrl = chrome.runtime.getURL('dashboard.html');

  // Check if dashboard is already open
  const tabs = await chrome.tabs.query({ url: dashboardUrl });
  if (tabs.length > 0) {
    // Focus existing dashboard tab
    await chrome.tabs.update(tabs[0].id, { active: true });
    await chrome.windows.update(tabs[0].windowId, { focused: true });
  } else {
    // Open new dashboard tab
    await chrome.tabs.create({ url: dashboardUrl });
  }
});
