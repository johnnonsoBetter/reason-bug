// report.js — the draft report page object. Buttons and agents call the same methods.
// The recorder stays a separate module; this object reads it and owns the draft, the
// gaps and the exports. It is created once and shared by app.js, site-actions.js and
// site.js through the same module URL.

import { recorder } from "./recorder.js";

export const EDITABLE_FIELDS = [
  "title",
  "summary",
  "steps",
  "expected",
  "actual",
  "intent",
  "frequency",
  "regression",
  "impact",
  "condition",
  "suspectedArea",
];

const MAX_FIELD_CHARS = 4000;

class Report {
  constructor() {
    this.fields = {
      title: "",
      summary: "",
      steps: "",
      expected: "",
      actual: "",
      intent: "",
      frequency: "",
      regression: "",
      impact: "",
      condition: "",
      suspectedArea: "",
    };
    this.sources = {};
    this.reviewed = false;
    this.createdAt = null;
    this.version = 0;
    this._listeners = new Set();
  }

  // --- Capture readers (delegate to the recorder; valid before any capture) ---
  getCaptureSummary() {
    return recorder.getSummary();
  }
  getTimeline(limit) {
    return recorder.getTimeline(limit);
  }
  getEvents(fromMs, toMs, limit) {
    return recorder.getEvents(fromMs, toMs, limit);
  }
  getErrors(limit) {
    return recorder.getErrors(limit);
  }
  getNetworkFailures(limit) {
    return recorder.getNetworkFailures(limit);
  }
  getEnv() {
    return recorder.getEnv();
  }

  // --- Draft ---
  update(fields = {}) {
    if (!fields || typeof fields !== "object" || Array.isArray(fields)) {
      return { ok: false, reason: "Fields must be an object." };
    }
    const changed = [];
    for (const key of Object.keys(fields)) {
      if (!EDITABLE_FIELDS.includes(key)) continue;
      const raw = fields[key];
      if (raw === undefined || raw === null) continue;
      let value = raw;
      if (Array.isArray(raw)) value = raw.join("\n");
      value = String(value).slice(0, MAX_FIELD_CHARS);
      if (value === this.fields[key]) continue;
      this.fields[key] = value;
      this.sources[key] = "assistant";
      changed.push(key);
    }
    if (changed.length) {
      this.version += 1;
      this.reviewed = false;
    }
    if (!this.createdAt) this.createdAt = new Date().toISOString();
    this._emit();
    return { ok: true, changed };
  }

  onChange(listener) {
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }

  _emit() {
    for (const listener of this._listeners) listener();
  }

  stepsList() {
    return this.fields.steps
      .split("\n")
      .map((step) => step.trim())
      .filter(Boolean);
  }

  // --- Question policy: which gaps the capture cannot fill (§3.5) ---
  getGaps() {
    const summary = recorder.getSummary();
    const known = (value) => Boolean(value && value.trim());
    return {
      capturePresent: summary.captured,
      errorExplainsFailure: summary.errorCount > 0,
      gaps: {
        expectation: { known: known(this.fields.expected) },
        intent: { known: known(this.fields.intent) },
        frequency: { known: known(this.fields.frequency) },
        regression: { known: known(this.fields.regression) },
        impact: { known: known(this.fields.impact) },
        condition: { known: known(this.fields.condition) },
      },
    };
  }

  strength() {
    return {
      steps: this.stepsList().length > 0,
      expected: Boolean(this.fields.expected.trim()),
      impact: Boolean(this.fields.impact.trim()),
    };
  }

  // --- Exports ---
  toJSON() {
    const summary = recorder.getSummary();
    const timeline = recorder.getTimeline(30).map((entry) => ({
      number: entry.number,
      action: entry.action,
      target: entry.target,
      value: entry.value,
      timestamp: entry.timestamp,
    }));
    return {
      title: this.fields.title,
      summary: this.fields.summary,
      environment: recorder.getEnv(),
      steps: this.stepsList(),
      expected: this.fields.expected,
      actual: this.fields.actual,
      evidence: {
        errors: recorder.getErrors(20),
        failedRequests: recorder.getNetworkFailures(20),
        timeline,
      },
      answers: {
        intent: this.fields.intent,
        frequency: this.fields.frequency,
        regression: this.fields.regression,
        impact: this.fields.impact,
        condition: this.fields.condition,
      },
      suspectedArea: this.fields.suspectedArea,
      suspectedAreaIsHypothesis: true,
      masking: { ...summary.masking },
      createdAt: this.createdAt,
    };
  }

  toMarkdown() {
    const env = recorder.getEnv();
    const summary = recorder.getSummary();
    const steps = this.stepsList();
    const timeline = recorder.getTimeline(30);
    const lines = [
      `# ${this.fields.title.trim() || "Bug report: checkout total"}`,
      "",
      `**App/build:** ${env.appVersion}`,
      `**Environment:** ${env.browser}, ${env.viewport}, ${env.language}`,
      "",
      "## Summary",
      this.fields.summary.trim() || "Not provided.",
      "",
      "## Actual behavior",
      this.fields.actual.trim() || "Not provided.",
      "",
      "## Expected behavior",
      this.fields.expected.trim() || "Not provided.",
      "",
      "## Reproduction steps",
      ...(steps.length ? steps.map((step, i) => `${i + 1}. ${step}`) : ["Not provided."]),
      "",
      "## Captured evidence",
      ...(timeline.length ? timeline.map((entry) => `- [${entry.timestamp}] ${entry.step}`) : ["No capture attached."]),
    ];
    const answers = [
      ["Intent", this.fields.intent],
      ["Frequency", this.fields.frequency],
      ["Regression", this.fields.regression],
      ["Impact", this.fields.impact],
      ["Condition", this.fields.condition],
    ].filter(([, value]) => value.trim());
    if (answers.length) {
      lines.push("", "## Answers", ...answers.map(([label, value]) => `- ${label}: ${value}`));
    }
    if (this.fields.suspectedArea.trim()) {
      lines.push("", "## Suspected area (hypothesis)", this.fields.suspectedArea.trim());
    }
    lines.push(
      "",
      "## Privacy",
      `- Input values masked: ${summary.masking.inputsMasked}; password fields dropped: ${summary.masking.passwordFields}; tokens dropped: ${summary.masking.tokensDropped}.`,
      "- Your messages and the data the agents read are sent to your chosen LLM provider."
    );
    return lines.join("\n");
  }
}

export const report = new Report();
