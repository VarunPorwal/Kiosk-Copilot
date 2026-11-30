// Runs on every page but only acts on a Kiosk Copilot app page: it announces
// the extension and forwards the applicant hand-off to the side panel.
(function () {
  function isKioskCopilot() {
    return !!document.querySelector('meta[name="kiosk-copilot"]');
  }
  function announce() {
    if (isKioskCopilot()) document.documentElement.dataset.kcExtension = "1";
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", announce);
  else announce();

  window.addEventListener("message", function (e) {
    if (e.source !== window || !e.data || e.data.type !== "kc-handoff" || !isKioskCopilot()) return;
    chrome.runtime.sendMessage({ type: "kc-handoff", applicant: e.data.applicant }, function () {
      window.postMessage({ type: "kc-handoff-ack" }, window.location.origin);
    });
  });
})();
