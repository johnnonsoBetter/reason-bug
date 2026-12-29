// app.js — the demo staging app, wired to the shared recorder and report page object.
// Buttons and the agents (through site-actions.js) call the same page object. Loaded as
// a module by index.html, so it is deferred and the DOM is ready.

import { recorder } from "./recorder.js";
import { report, EDITABLE_FIELDS } from "./report.js";

const $ = (selector) => document.querySelector(selector);
const money = (cents) => `$${(cents / 100).toFixed(2)}`;

const ITEMS = [
  { id: "notebook", name: "Field notebook", detail: "Stone · A5 / 2 pcs", unitCents: 2400, qty: 1 },
  { id: "pen", name: "Utility pen", detail: "Graphite · 1 pc", unitCents: 1800, qty: 1 },
];

const appState = { promoApplied: false };
const SHIPPING_CENTS = 600;
const DISCOUNT_RATE = 0.1;

let clockTimer = null;

function demoTotals() {
  const subtotal = ITEMS.reduce((sum, item) => sum + item.unitCents * item.qty, 0);
  const discount = appState.promoApplied ? Math.round(subtotal * DISCOUNT_RATE) : 0;
  const shipping = SHIPPING_CENTS;
  // Seeded defect: once the promo applies, shipping is counted twice — once in the base
  // expression and again below. It is silent (no console error), so the agent must ask
  // what total the visitor expected.
  const total = appState.promoApplied ? subtotal - discount + shipping + shipping : subtotal + shipping;
  return { subtotal, discount, shipping, total };
}

function demoState() {
  const totals = demoTotals();
  return {
    subtotal: money(totals.subtotal),
    discount: money(totals.discount),
    shipping: money(totals.shipping),
    total: money(totals.total),
    promoApplied: appState.promoApplied,
  };
}

function reportPrompt() {
  const summary = recorder.getSummary();
  if (!summary.captured || summary.eventCount === 0) {
    return "I found a bug in the demo checkout. Please help me write a report for it.";
  }
  const totals = demoTotals();
  const wrongTotal = appState.promoApplied ? ` The total showed ${money(totals.total)} after I applied SAVE10, which looked wrong.` : "";
  return `I just reproduced the checkout bug and captured ${summary.eventCount} events.${wrongTotal} Please look at the evidence and help me write a clear report.`;
}

function renderTotals() {
  const totals = demoTotals();
  $("#subtotal").textContent = money(totals.subtotal);
  $("#discount").textContent = `−${money(totals.discount)}`;
  $("#shipping").textContent = money(totals.shipping);
  $("#total").textContent = money(totals.total);
}

function renderMasking() {
  const masking = recorder.getSummary().masking;
  const parts = [];
  const byType = Object.entries(masking.byType || {});
  if (masking.inputsMasked) {
    const typed = byType.length ? ` (${byType.map(([type, count]) => `${type} ×${count}`).join(", ")})` : "";
    parts.push(`${masking.inputsMasked} input value(s) masked${typed}`);
  }
  if (masking.passwordFields) parts.push(`${masking.passwordFields} password field(s) dropped`);
  if (masking.tokensDropped) parts.push(`${masking.tokensDropped} token(s) dropped`);
  const note = $("#masked-note");
  const noteText = $("#masked-note-text");
  note.hidden = parts.length === 0;
  if (noteText) noteText.textContent = parts.length ? `Masked during capture — ${parts.join(" · ")}.` : "";
}

function setStrength(id, ok) {
  const el = $(`#strength-${id}`);
  if (!el) return;
  el.textContent = ok ? "✓" : "—";
  el.classList.toggle("ok", ok);
}

function syncFields() {
  for (const field of EDITABLE_FIELDS) {
    const el = $(`#report-${field}`);
    if (!el || document.activeElement === el) continue;
    const value = report.fields[field];
    if (el.tagName?.toUpperCase() === "SELECT") {
      el.querySelector("option[data-custom-value]")?.remove();
      if (value && ![...el.options].some((option) => option.value === value)) {
        const custom = document.createElement("option");
        custom.value = value;
        custom.textContent = "Current draft · " + value;
        custom.dataset.customValue = "true";
        el.append(custom);
      }
    }
    el.value = value;
  }
}

function refreshMeta() {
  const hasContent = EDITABLE_FIELDS.some((field) => report.fields[field].trim());
  const strength = report.strength();
  setStrength("steps", strength.steps);
  setStrength("expected", strength.expected);
  setStrength("impact", strength.impact);
  const checks = [strength.steps, strength.expected, strength.impact].filter(Boolean).length;
  $("#evidence-check-count").textContent = checks + "/3 evidence checks";
  $("#copy-report").disabled = !report.reviewed || !hasContent;
  $("#download-report").disabled = !report.reviewed || !hasContent;
  $("#download-json").disabled = !report.reviewed || !hasContent;
  refreshPill();
}

function renderDrawerTrace() {
  const list = $("#drawer-event-list");
  if (!list) return;
  const filter = activeTraceFilter;
  const events = recorder.getTimeline(30);
  const matches = events.filter((entry) => {
    if (filter === "All") return true;
    if (filter === "Clicks") return /click|promo\.|checkout\./i.test(entry.action);
    if (filter === "Network") return /network|fetch/i.test(entry.action);
    return /snapshot|state/i.test(entry.action);
  });
  list.replaceChildren();
  if (!matches.length) {
    const empty = document.createElement("li");
    empty.className = "empty-event";
    empty.textContent = events.length ? `No ${filter.toLowerCase()} events in this capture.` : "Start a capture to see the trace.";
    list.append(empty);
    return;
  }
  for (const entry of matches.slice().reverse()) {
    const item = document.createElement("li");
    const dot = document.createElement("span"); dot.className = "event-dot";
    const body = document.createElement("span"); body.className = "event-body";
    const name = document.createElement("strong"); name.textContent = `${String(entry.number).padStart(2, "0")} · ${entry.action}`;
    const context = document.createElement("span"); context.textContent = entry.step;
    const time = document.createElement("time"); time.dateTime = entry.timestamp; time.textContent = entry.timestamp.slice(11, 19) + "Z";
    body.append(name, context); item.append(dot, body, time); list.append(item);
  }
}

function refreshPill() {
  const pill = $("#qa-pill");
  const summary = recorder.getSummary();
  const recording = summary.state === "capturing";
  const ready = summary.captured && !recording;
  pill.classList.toggle("is-recording", recording);
  $("#pill-capture-label").textContent = recording
    ? `■ ${$("#session-clock").textContent} · ${summary.eventCount}`
    : ready ? "Start new capture" : "Start capture";
  $("#pill-capture-count").textContent = ready ? ` · ${summary.eventCount}` : "";
  $("#drawer-capture-control").textContent = recording
    ? `■ ${$("#session-clock").textContent} · ${summary.eventCount}`
    : ready ? `${summary.eventCount} captured` : "Start";
  $("#tab-event-count").textContent = String(summary.eventCount);
  $("#drawer-evidence-count").textContent = `${summary.eventCount} event${summary.eventCount === 1 ? "" : "s"}`;
  const status = report.fields.title.trim() ? "Draft · review" : ready ? "Captured · ready" : recording ? "Recording" : "Not started";
  $("#drawer-status").textContent = status;
  renderDrawerTrace();
}

function refresh() {
  renderMasking();
  syncFields();
  refreshMeta();
  refreshPill();
}

function startClock() {
  clearInterval(clockTimer);
  clockTimer = setInterval(() => {
    if (!recorder.isCapturing) {
      clearInterval(clockTimer);
      return;
    }
    const seconds = Math.floor((Date.now() - recorder.startedAt) / 1000);
    $("#session-clock").textContent = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
    refreshPill();
  }, 1000);
}

function downloadBlob(filename, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
  const status = $("#copy-status");
  status.textContent = `Report exported as ${filename.split(".").pop().toUpperCase()}.`;
  status.classList.add("visible");
}

// --- Demo actions ---

function toggleCapture() {
  if (recorder.isCapturing) {
    recorder.stop();
    clearInterval(clockTimer);
    $("#session-clock").textContent = "00:00";
  } else {
    recorder.start();
    recorder.snapshot("initial", demoState());
    $("#session-clock").textContent = "00:00";
    startClock();
  }
  refresh();
}

$("#pill-capture").addEventListener("click", toggleCapture);
$("#drawer-capture-control").addEventListener("click", toggleCapture);

$("#promo-code").addEventListener("input", (event) => {
  recorder.record("input", "promo code", recorder.maskInput("text", event.currentTarget.value));
});

$("#apply-promo").addEventListener("click", () => {
  const code = $("#promo-code").value.trim();
  recorder.record("click", "Apply code button");
  if (!code || code.toUpperCase() !== "SAVE10") {
    appState.promoApplied = false;
    renderTotals();
    $("#promo-status").textContent = !code ? "Enter a promo code first." : `“${code}” isn't a valid code.`;
    $("#promo-status").classList.remove("is-applied");
    recorder.record("promo.rejected", "promo code", { result: !code ? "no code entered" : `unknown code: ${code}` });
    refresh();
    return;
  }
  appState.promoApplied = true;
  renderTotals();
  $("#promo-status").textContent = "Code applied · 10% off your items";
  $("#promo-status").classList.add("is-applied");
  recorder.record("promo.applied", "promo code", { result: "SAVE10 accepted; total shows $49.80" });
  recorder.snapshot("after coupon", demoState());
  refresh();
});

$("#checkout").addEventListener("click", () => {
  recorder.record("click", "Continue to checkout");
  recorder.record("checkout.opened", "checkout", { result: "demo checkout opened" });
  recorder.snapshot("checkout", demoState());
  recorder.record("checkout.blocked", "checkout", { result: "demo boundary" });
  refresh();
});



// --- Persistent report inspector ---
const drawer = $("#assistant");
const backdrop = $("#qa-backdrop");
const drawerTabs = ["chat", "draft", "trace"].map((tab) => $(`#drawer-tab-${tab}`));
const drawerPanels = ["chat", "draft", "trace"].map((tab) => $(`#report-${tab}-panel`));
const traceFilterButtons = ["all", "clicks", "network", "state"].map((filter) => $(`#trace-filter-${filter}`));
let activeTraceFilter = "All";
function openDrawer(tab = "chat") {
  drawer.classList.add("is-open");
  $("#qa-pill").classList.add("drawer-open");
  drawer.setAttribute("aria-hidden", "false");
  backdrop.hidden = false;
  $("#qa-pill").setAttribute("aria-expanded", "true");
  $("#pill-inspector").setAttribute("aria-expanded", "true");
  selectDrawerTab(tab);
}
function closeDrawer() {
  drawer.classList.remove("is-open", "is-expanded");
  $("#qa-pill").classList.remove("drawer-open");
  drawer.setAttribute("aria-hidden", "true");
  backdrop.hidden = true;
  $("#qa-pill").setAttribute("aria-expanded", "false");
  $("#pill-inspector").setAttribute("aria-expanded", "false");
  $("#drawer-settings").hidden = true;
  $("#drawer-settings-toggle").setAttribute("aria-expanded", "false");
  $("#drawer-settings-toggle").setAttribute("aria-label", "Open AI model settings");
}
function selectDrawerTab(tab) {
  drawerTabs.forEach((button) => {
    const active = button.dataset.qaTab === tab;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-selected", String(active));
  });
  drawerPanels.forEach((panel) => {
    const active = panel.id === `report-${tab}-panel`;
    panel.hidden = !active;
    panel.classList.toggle("is-active", active);
  });
}

$("#pill-inspector").addEventListener("click", () => {
  openDrawer("chat");
  const input = $("#ns-input");
  if (input && recorder.getSummary().captured) {
    setChatComposerValue(reportPrompt());
    input.placeholder = "Edit if you like, then press Send";
  }
});
$("#drawer-close").addEventListener("click", closeDrawer);
backdrop.addEventListener("click", closeDrawer);
drawerTabs.forEach((button) => button.addEventListener("click", () => selectDrawerTab(button.dataset.qaTab)));
$("#drawer-settings-toggle").addEventListener("click", (event) => {
  const popover = $("#drawer-settings"); popover.hidden = !popover.hidden;
  event.currentTarget.setAttribute("aria-expanded", String(!popover.hidden));
  event.currentTarget.setAttribute("aria-label", popover.hidden ? "Open AI model settings" : "Close AI model settings");
});
$("#drawer-expand").addEventListener("click", () => drawer.classList.toggle("is-expanded"));
traceFilterButtons.forEach((button) => button.addEventListener("click", () => {
  activeTraceFilter = button.dataset.traceFilter;
  traceFilterButtons.forEach((item) => item.classList.toggle("is-active", item === button));
  renderDrawerTrace();
}));
document.addEventListener("keydown", (event) => { if (event.key === "Escape" && drawer.classList.contains("is-open")) closeDrawer(); });

<<<<<<< HEAD
if (typeof MutationObserver !== "undefined") {
  const newChatObserver = new MutationObserver(() => {
    const newChat = $("#ns-newchat");
    const slot = $("#drawer-newchat-slot");
    if (newChat && slot && newChat.parentElement !== slot) {
      newChat.textContent = "New chat";
      newChat.setAttribute("aria-label", "Start a new chat");
      slot.append(newChat);
      newChatObserver.disconnect();
    }
  });
  newChatObserver.observe($("#agent-app"), { childList: true, subtree: true });
}
=======
function setChatComposerValue(value) {
  const input = $("#ns-input");
  const composer = $("#agent-app .qa-chat-composer");
  if (input) {
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }
  if (composer) composer.value = value;
}

function upgradeChatComposer() {
  const input = $("#ns-input");
  const inputBar = input?.closest(".ns-inputbar");
  if (!input || !inputBar) return false;
  if (inputBar.querySelector(".qa-chat-composer")) return true;

  const composer = document.createElement("textarea");
  composer.className = "ns-input qa-chat-composer";
  composer.rows = 2;
  composer.placeholder = input.placeholder || "Write a message…";
  composer.setAttribute("aria-label", "Message the report assistant");
  composer.setAttribute("aria-describedby", "qa-composer-hint");
  composer.value = input.value;
  input.classList.add("qa-runtime-input");
  input.tabIndex = -1;
  input.setAttribute("aria-hidden", "true");
  input.before(composer);

  composer.addEventListener("input", () => {
    input.value = composer.value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  composer.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    $("#ns-send")?.click();
  });
  input.addEventListener("focus", () => composer.focus());
  inputBar.querySelector("#ns-send")?.addEventListener("click", () => {
    window.setTimeout(() => {
      if (!input.value) composer.value = "";
      else composer.value = input.value;
    }, 0);
  });
  $("#ns-newchat")?.addEventListener("click", () => {
    composer.value = "";
    input.value = "";
  });
  const syncRuntimeState = () => {
    composer.disabled = input.disabled;
    composer.placeholder = input.placeholder || "Write a message…";
  };
  syncRuntimeState();
  new MutationObserver(syncRuntimeState).observe(input, { attributes: true, attributeFilter: ["disabled", "placeholder"] });
  return true;
}

const newChatObserver = new MutationObserver(() => {
  const newChat = $("#ns-newchat");
  const slot = $("#drawer-newchat-slot");
  if (newChat && slot && newChat.parentElement !== slot) {
    newChat.textContent = "New chat";
    newChat.setAttribute("aria-label", "Start a new chat");
    slot.append(newChat);
  }
  if (newChat?.parentElement === slot && upgradeChatComposer()) newChatObserver.disconnect();
});
newChatObserver.observe($("#agent-app"), { childList: true, subtree: true });
>>>>>>> 243a221 (Refactor code structure for improved readability and maintainability)

// --- Report editor ---

for (const field of EDITABLE_FIELDS) {
  const el = $(`#report-${field}`);
  if (!el) continue;
  const updateField = () => {
    report.fields[field] = el.value;
    report.sources[field] = "visitor";
    report.reviewed = false;
    report.version += 1;
    $("#review-confirm").checked = false;
    refreshMeta();
  };
  el.addEventListener(el.tagName?.toUpperCase() === "SELECT" ? "change" : "input", updateField);
}

$("#review-confirm").addEventListener("change", (event) => {
  const hasContent = EDITABLE_FIELDS.some((field) => report.fields[field].trim());
  report.reviewed = event.currentTarget.checked && hasContent;
  event.currentTarget.checked = report.reviewed;
  refreshMeta();
});

// --- Exports (run only from the review screen buttons) ---

$("#copy-report").addEventListener("click", async () => {
  const status = $("#copy-status");
  try {
    await navigator.clipboard.writeText(report.toMarkdown());
    status.textContent = "Reviewed report copied to clipboard.";
  } catch {
    status.textContent = "Clipboard is unavailable. Use Export .md instead.";
  }
  status.classList.add("visible");
});

$("#download-report").addEventListener("click", () => {
  downloadBlob("catch-the-bug-report.md", report.toMarkdown(), "text/markdown;charset=utf-8");
});

$("#download-json").addEventListener("click", () => {
  downloadBlob("catch-the-bug-report.json", JSON.stringify(report.toJSON(), null, 2), "application/json;charset=utf-8");
});

// The page object the agents and site.js share.
export class App {
  static page = report;
}

// Boot: paint initial state and reflect agent-driven draft changes.
renderTotals();
refresh();
report.onChange(refresh);
