// Open the side panel when the toolbar icon is clicked.
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});

// The bridge content script forwards the applicant from the Kiosk Copilot tab.
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === "kc-handoff" && msg.applicant) {
    chrome.storage.session.set({ applicant: { ...msg.applicant, from: sender.tab?.url ?? "", at: Date.now() } }).then(() => sendResponse({ ok: true }));
    return true;
  }
  return false;
});
