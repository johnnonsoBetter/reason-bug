// Registers this website's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Every action here returns valid data for an empty argument object on a fresh page, so
// the conformance check's empty-state calls succeed before any capture exists.
import { App } from "./app.js";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_capture_summary",
      description:
        "Read the state of the current capture: whether one is active, its duration, pages, event, error and network-failure counts, the first error time, and the masking counts. Returns valid empty data before any capture starts. Call it first to learn what was recorded.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getCaptureSummary(),
    });

    actions.register({
      name: "get_timeline",
      description:
        "Read the short readable step lines of the current capture, newest last, with timestamps. Returns at most 30 lines, and an empty list before any capture.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          limit: { type: "integer", minimum: 1, maximum: 30, description: "How many step lines to return (default 30)." },
        },
      },
      execute: (args = {}) => App.page.getTimeline(args.limit),
    });

    actions.register({
      name: "get_events",
      description:
        "Read the masked recorded events in a time range of the capture, in milliseconds since capture start. Returns at most 50 events, and an empty list before any capture.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          fromMs: { type: "integer", minimum: 0, description: "Start of the range in ms since capture start (default 0)." },
          toMs: { type: "integer", minimum: 0, description: "End of the range in ms since capture start (default the latest)." },
          limit: { type: "integer", minimum: 1, maximum: 50, description: "How many events to return (default 50)." },
        },
      },
      execute: (args = {}) => App.page.getEvents(args.fromMs, args.toMs, args.limit),
    });

    actions.register({
      name: "get_errors",
      description:
        "Read the console errors and uncaught errors recorded during the capture, with stack traces. Returns at most 20, and an empty list before any capture.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          limit: { type: "integer", minimum: 1, maximum: 20, description: "How many errors to return (default 20)." },
        },
      },
      execute: (args = {}) => App.page.getErrors(args.limit),
    });

    actions.register({
      name: "get_network_failures",
      description:
        "Read the failed or slow requests the demo app made during the capture, with bodies truncated to 500 characters. Returns at most 20, and an empty list before any capture.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          limit: { type: "integer", minimum: 1, maximum: 20, description: "How many requests to return (default 20)." },
        },
      },
      execute: (args = {}) => App.page.getNetworkFailures(args.limit),
    });

    actions.register({
      name: "get_env",
      description:
        "Read the capture environment: browser, viewport, language and the demo app version. Valid before any capture.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getEnv(),
    });

    actions.register({
      name: "get_gaps",
      description:
        "Read which of the six report gaps are still unknown from the draft — expectation, intent, frequency, regression, impact and condition — plus whether the capture already has an error that explains the failure. Call it before asking the visitor anything, and ask only about unknown gaps the capture cannot fill.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getGaps(),
    });

    actions.register({
      name: "update_report",
      description:
        "Fill or update the draft report fields. Every field is optional; only the fields you pass change, and the result lists what changed. This only edits the on-page draft — it never exports or shares. Label any suspected area as a hypothesis; never claim a root cause or a fix.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string", maxLength: 200, description: "A concise, observable summary of the bug." },
          summary: { type: "string", maxLength: 2000, description: "One paragraph: what happened, in plain language." },
          steps: { type: "array", maxItems: 30, items: { type: "string", maxLength: 300 }, description: "Numbered reproduction steps, as short strings." },
          expected: { type: "string", maxLength: 2000, description: "What should have happened instead." },
          actual: { type: "string", maxLength: 2000, description: "What actually happened." },
          intent: { type: "string", maxLength: 500, description: "What the visitor was trying to do." },
          frequency: { type: "string", maxLength: 500, description: "How often it happens." },
          regression: { type: "string", maxLength: 500, description: "Whether it ever worked before." },
          impact: { type: "string", maxLength: 500, description: "How much it blocks the visitor." },
          condition: { type: "string", maxLength: 500, description: "Any precondition or environment factor." },
          suspectedArea: { type: "string", maxLength: 1000, description: "A suspected area, labelled as a hypothesis, never a root cause." },
        },
      },
      execute: (args = {}) => App.page.update(args),
    });
  }
}

export const registerActions = SiteActions.registerActions;
