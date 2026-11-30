/* Kiosk Copilot side panel: shows the applicant's verified fields and fills the active tab. */

const SOURCE = { aadhaar: "Aadhaar", document: "Document", voice: "Voice", profile: "Profile", operator: "Operator" };
const main = document.getElementById("main");
const fillBtn = document.getElementById("fill");
const report = document.getElementById("report");
const ageEl = document.getElementById("age");
let applicant = null;

function el(tag, attrs, ...kids) {
  const n = document.createElement(tag);
  Object.entries(attrs || {}).forEach(([k, v]) => (k === "class" ? (n.className = v) : n.setAttribute(k, v)));
  kids.forEach((k) => n.append(k));
  return n;
}

function render() {
  main.textContent = "";
  if (!applicant || !applicant.fields?.length) {
    main.append(
      el("div", { class: "empty" }, el("b", {}, "No applicant yet"), "Open the Kiosk Copilot counter (reload it once after installing) and capture an applicant — their fields appear here automatically."),
    );
    fillBtn.disabled = true;
    ageEl.textContent = "";
    return;
  }
  const mins = Math.round((Date.now() - applicant.at) / 60000);
  ageEl.textContent = mins < 1 ? "just now" : `${mins} min ago`;
  main.append(el("div", { class: "who" }, el("div", { class: "name" }, applicant.name || "Applicant"), el("div", { class: "muted" }, applicant.service || "")));
  applicant.fields.forEach((f) => {
    const row = el("div", { class: "field", "data-key": f.key, title: "Click to copy" }, el("div", {}, el("div", { class: "k" }, `${f.labelHi} · ${f.label}`), el("div", { class: "v" }, f.value)), el("span", { class: "tag" }, SOURCE[f.source] || f.source));
    row.addEventListener("click", async () => {
      await navigator.clipboard.writeText(f.value);
      row.classList.add("copied");
      row.querySelector(".tag").textContent = "Copied";
      setTimeout(() => {
        row.classList.remove("copied");
        row.querySelector(".tag").textContent = SOURCE[f.source] || f.source;
      }, 1200);
    });
    main.append(row);
  });
  main.append(el("p", { class: "note" }, "Click a field to copy it. Fill matches page fields by their labels; check every value before you submit."));
  fillBtn.disabled = false;
}

async function load() {
  const { applicant: a } = await chrome.storage.session.get("applicant");
  applicant = a || null;
  render();
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "session" && changes.applicant) {
    applicant = changes.applicant.newValue || null;
    render();
    report.textContent = "New applicant received.";
  }
});

/**
 * Injected into the portal page. Self-contained: it cannot use anything from
 * this file. Matches inputs to fields by label/id/name/placeholder synonyms.
 */
function smartFill(fields) {
  const SKIP = /captcha|otp|password|pin\s*code\s*verify|verification code|security code/i;
  const norm = (s) => (s || "").toLowerCase().replace(/['’]s\b/g, "").replace(/[^a-z0-9ऀ-ॿ ]/g, " ").replace(/\s+/g, " ").trim();

  function describe(input) {
    const parts = [input.id, input.name, input.placeholder, input.getAttribute("aria-label"), input.title];
    if (input.id) {
      const lab = document.querySelector(`label[for="${CSS.escape(input.id)}"]`);
      if (lab) parts.push(lab.textContent);
    }
    const wrap = input.closest("label");
    if (wrap) parts.push(wrap.textContent);
    // Nearby text: the previous sibling or the cell to the left (common in table layouts).
    let prev = input.previousElementSibling;
    if (prev) parts.push(prev.textContent);
    const cell = input.closest("td");
    if (cell && cell.previousElementSibling) parts.push(cell.previousElementSibling.textContent);
    const row = input.closest("div");
    if (row && row.firstElementChild && row.firstElementChild !== input) parts.push(row.firstElementChild.textContent);
    return norm(parts.filter(Boolean).join(" ")).slice(0, 240);
  }

  function setValue(input, value) {
    const proto = Object.getPrototypeOf(input);
    const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
    setter ? setter.call(input, value) : (input.value = value);
    ["input", "change", "blur"].forEach((t) => input.dispatchEvent(new Event(t, { bubbles: true })));
  }

  const inputs = Array.from(document.querySelectorAll("input, select, textarea")).filter((i) => {
    const type = (i.type || "").toLowerCase();
    if (["hidden", "file", "submit", "button", "password", "image", "reset", "checkbox"].includes(type)) return false;
    if (i.disabled || i.readOnly) return false;
    const r = i.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });

  const used = new Set();
  const filled = [];
  const missed = [];
  for (const f of fields) {
    let best = null;
    let bestScore = 0;
    for (const input of inputs) {
      if (used.has(input) && input.type !== "radio") continue;
      const d = describe(input);
      if (SKIP.test(d)) continue;
      let score = 0;
      for (const syn of f.synonyms) {
        const s = norm(syn);
        if (!s) continue;
        if (d === s) score = Math.max(score, 3);
        else if (d.includes(s)) score = Math.max(score, 1 + s.length / 40);
      }
      for (const neg of f.not || []) if (d.includes(norm(neg))) score -= 2;
      if (score > bestScore) {
        bestScore = score;
        best = input;
      }
    }
    if (!best || bestScore < 1) {
      missed.push(f.key);
      continue;
    }
    if (best.type === "radio") {
      const group = Array.from(document.querySelectorAll(`input[type=radio][name="${CSS.escape(best.name)}"]`));
      const hit = group.find((r) => norm(r.value) === norm(f.value) || norm(r.closest("label")?.textContent).startsWith(norm(f.display || f.value)));
      if (hit) {
        hit.click();
        filled.push(f.key);
      } else missed.push(f.key);
      continue;
    }
    if (best.tagName === "SELECT") {
      const opts = Array.from(best.options);
      const v = norm(f.display || f.value);
      const hit = opts.find((o) => norm(o.value) === norm(f.value) || norm(o.text) === v) || opts.find((o) => norm(o.text).startsWith(v) || (v && v.startsWith(norm(o.text)) && norm(o.text).length > 1));
      if (hit) {
        setValue(best, hit.value);
        filled.push(f.key);
        used.add(best);
      } else missed.push(f.key);
      continue;
    }
    setValue(best, f.value);
    best.style.transition = "background-color .6s";
    best.style.backgroundColor = "rgba(31,157,85,.15)";
    setTimeout(() => (best.style.backgroundColor = ""), 1400);
    used.add(best);
    filled.push(f.key);
  }
  return { filled, missed };
}

fillBtn.addEventListener("click", async () => {
  if (!applicant) return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  fillBtn.disabled = true;
  report.textContent = "Filling…";
  try {
    const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: false }, func: smartFill, args: [applicant.fields] });
    const { filled, missed } = res.result;
    document.querySelectorAll(".field").forEach((n) => n.classList.toggle("filled", filled.includes(n.dataset.key)));
    report.textContent = `${filled.length} filled${missed.length ? ` · ${missed.length} not found — click to copy` : ""}. Now captcha and Submit are yours.`;
  } catch (e) {
    report.textContent = "This page can't be filled by extensions. Click fields to copy instead.";
  }
  fillBtn.disabled = false;
});

load();
