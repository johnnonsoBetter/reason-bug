// recorder.js — deterministic capture for the included demo app only.
//
// Plain code: the model never decides what is recorded. The recorder starts and stops
// only on the visitor's button press, records an allowlisted set of UI events plus state
// snapshots, and keeps the buffer in memory with a rolling cap. Input values are masked
// at capture time. Before any capture starts, every reader returns valid empty data.

const MAX_EVENTS = 500;
const MAX_BODY_CHARS = 500;

export class Recorder {
  constructor() {
    this.capturing = false;
    this.startedAt = null;
    this.stoppedAt = null;
    this.events = [];
    this.masking = { passwordFields: 0, inputsMasked: 0, tokensDropped: 0, byType: {} };
    this.appInfo = { app: "Staging shop demo", build: "1.0.0" };
    this._hooksInstalled = false;
    this._seq = 0;
  }

  setAppInfo(appInfo) {
    this.appInfo = { ...this.appInfo, ...appInfo };
  }

  get isCapturing() {
    return this.capturing;
  }

  start() {
    if (this.capturing) return { ok: false, reason: "Already capturing." };
    this.capturing = true;
    this.startedAt = Date.now();
    this.stoppedAt = null;
    this.events = [];
    this.masking = { passwordFields: 0, inputsMasked: 0, tokensDropped: 0, byType: {} };
    this._installHooks();
    this._record("capture.started", "session", { result: "recording started" });
    return { ok: true, startedAt: new Date(this.startedAt).toISOString() };
  }

  stop() {
    if (!this.capturing) return { ok: false, reason: "Not capturing." };
    this._record("capture.stopped", "session", { result: "recording stopped" });
    this.capturing = false;
    this.stoppedAt = Date.now();
    return { ok: true, stoppedAt: new Date(this.stoppedAt).toISOString() };
  }

  // An allowlisted semantic event from the demo app.
  record(type, target, detail = {}) {
    this._record(type, target, detail);
  }

  // A state snapshot: label plus a plain, JSON-safe state object.
  snapshot(label, state = {}) {
    this._record("state.snapshot", label, { state });
  }

  // Mask an input value at capture time. Password values are never stored.
  maskInput(fieldType, value) {
    if (fieldType === "password") {
      this.masking.passwordFields += 1;
      return null;
    }
    this.masking.inputsMasked += 1;
    this.masking.byType[fieldType] = (this.masking.byType[fieldType] || 0) + 1;
    return { fieldType, length: String(value).length };
  }

  dropToken() {
    this.masking.tokensDropped += 1;
  }

  _record(type, target, detail = {}) {
    if (!this.capturing) return;
    const now = Date.now();
    const event = {
      id: `ev-${String(this._seq + 1).padStart(3, "0")}`,
      seq: ++this._seq,
      timestamp: new Date(now).toISOString(),
      offsetMs: now - this.startedAt,
      type,
      target,
      ...detail,
    };
    this.events.push(event);
    if (this.events.length > MAX_EVENTS) {
      this.events.splice(0, this.events.length - MAX_EVENTS);
    }
  }

  _installHooks() {
    if (this._hooksInstalled || typeof window === "undefined") return;
    this._hooksInstalled = true;
    const self = this;

    // console.error: recorded, then passed through.
    const origError = console.error.bind(console);
    console.error = (...args) => {
      if (self.capturing) {
        const message = args
          .map((a) => (a instanceof Error ? (a.message + (a.stack ? "\n" + a.stack : "")) : String(a)))
          .join(" ")
          .slice(0, 2000);
        self._record("console.error", "console", { message });
      }
      origError(...args);
    };

    window.addEventListener("error", (event) => {
      if (!self.capturing) return;
      self._record("error", "window", {
        message: event.message || "Uncaught error",
        stack: (event.error && event.error.stack) || "",
      });
    });

    window.addEventListener("unhandledrejection", (event) => {
      if (!self.capturing) return;
      const reason = event.reason;
      self._record("error", "unhandledrejection", {
        message: reason && reason.message ? reason.message : String(reason),
      });
    });

    // fetch: record failed (>=400 or network error) and slow (>2s) calls, bodies truncated.
    const origFetch = window.fetch;
    if (typeof origFetch === "function") {
      window.fetch = function (input, init) {
        const startedAt = Date.now();
        const url = typeof input === "string" ? input : (input && input.url) || "unknown";
        const method = (init && init.method) || "GET";
        return origFetch.call(window, input, init).then(
          (response) => {
            const elapsed = Date.now() - startedAt;
            if (!self.capturing) return response;
            if (!response.ok) {
              response
                .clone()
                .text()
                .then((body) => self._record("network.failure", url, { method, status: response.status, body: String(body).slice(0, MAX_BODY_CHARS) }))
                .catch(() => self._record("network.failure", url, { method, status: response.status, body: "" }));
            } else if (elapsed > 2000) {
              self._record("network.slow", url, { method, status: response.status, durationMs: elapsed });
            }
            return response;
          },
          (error) => {
            if (self.capturing) {
              self._record("network.failure", url, { method, status: null, body: String((error && error.message) || error).slice(0, MAX_BODY_CHARS) });
            }
            throw error;
          }
        );
      };
    }
  }

  _browserName(nav) {
    const ua = nav.userAgent || "";
    if (ua.includes("Edg/")) return "Edge";
    if (ua.includes("Chrome/")) return "Chrome";
    if (ua.includes("Firefox/")) return "Firefox";
    if (ua.includes("Safari/")) return "Safari";
    return "unknown";
  }

  _clamp(n, lo, hi) {
    const num = Number(n);
    if (!Number.isFinite(num)) return hi;
    return Math.min(hi, Math.max(lo, Math.floor(num)));
  }

  // --- Readers: every one returns valid data before any capture exists. ---

  getSummary() {
    if (!this.startedAt) {
      return {
        captured: false,
        state: "idle",
        durationMs: 0,
        pages: [],
        eventCount: 0,
        errorCount: 0,
        networkFailureCount: 0,
        firstErrorAt: null,
        masking: { ...this.masking },
        app: this.appInfo,
      };
    }
    const errors = this.events.filter((e) => e.type === "console.error" || e.type === "error");
    const network = this.events.filter((e) => e.type === "network.failure" || e.type === "network.slow");
    const end = this.stoppedAt || Date.now();
    return {
      captured: true,
      state: this.capturing ? "capturing" : "stopped",
      startedAt: new Date(this.startedAt).toISOString(),
      stoppedAt: this.stoppedAt ? new Date(this.stoppedAt).toISOString() : null,
      durationMs: end - this.startedAt,
      pages: this._pages(),
      eventCount: this.events.length,
      errorCount: errors.length,
      networkFailureCount: network.length,
      firstErrorAt: errors.length ? errors[0].timestamp : null,
      masking: { ...this.masking },
      app: this.appInfo,
    };
  }

  _pages() {
    const pages = [];
    for (const event of this.events) {
      if (event.type === "inapp.navigate" && event.target && !pages.includes(event.target)) {
        pages.push(event.target);
      }
    }
    return pages.length ? pages : ["shop"];
  }

  getTimeline(limit = 30) {
    const n = this._clamp(limit, 1, 30);
    return this.events.slice(-n).map((event) => ({
      number: event.seq,
      timestamp: event.timestamp,
      offsetMs: event.offsetMs,
      action: event.type,
      target: event.target,
      value: event.result || (event.state ? JSON.stringify(event.state) : ""),
      step: `${event.type} · ${event.target}${event.result ? ` · ${event.result}` : ""}`,
    }));
  }

  getEvents(fromMs = 0, toMs = Infinity, limit = 50) {
    const n = this._clamp(limit, 1, 50);
    const from = typeof fromMs === "number" ? fromMs : 0;
    const to = typeof toMs === "number" ? toMs : Infinity;
    return this.events
      .filter((event) => event.offsetMs >= from && event.offsetMs <= to)
      .slice(0, n)
      .map((event) => ({ ...event }));
  }

  getErrors(limit = 20) {
    const n = this._clamp(limit, 1, 20);
    return this.events
      .filter((event) => event.type === "console.error" || event.type === "error")
      .slice(0, n)
      .map((event) => ({ timestamp: event.timestamp, type: event.type, message: event.message || "", stack: event.stack || "" }));
  }

  getNetworkFailures(limit = 20) {
    const n = this._clamp(limit, 1, 20);
    return this.events
      .filter((event) => event.type === "network.failure" || event.type === "network.slow")
      .slice(0, n)
      .map((event) => ({
        timestamp: event.timestamp,
        method: event.method || "",
        url: event.target || "",
        status: event.status ?? null,
        durationMs: event.durationMs ?? null,
        body: event.body || "",
      }));
  }

  getEnv() {
    const nav = typeof navigator !== "undefined" ? navigator : {};
    const win = typeof window !== "undefined" ? window : {};
    const width = win.innerWidth;
    const height = win.innerHeight;
    return {
      browser: this._browserName(nav),
      viewport: width && height ? `${width}x${height}` : "unknown",
      language: nav.language || "unknown",
      appVersion: this.appInfo ? `${this.appInfo.app} · ${this.appInfo.build}` : "unknown",
    };
  }
}

export const recorder = new Recorder();
