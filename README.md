# Catch the Bug

**Make it make sense.** A public, browser-run bug-reporting website for the Open Agentic Web Challenge. A tester starts a capture in the included demo app, reproduces one seeded bug, and two cooperating agents — `report_assistant` and `evidence_reader` — turn the evidence into a clear report. The agent asks at most three questions, only about what the capture cannot show. The tester reviews and edits the report, then copies or exports it.

## Run locally

This is a static site. With Node.js 22 or newer:

```sh
node scripts/serve_site.mjs . --port 8080
```

Open the printed URL. The assistant defaults to **DeepSeek** (`deepseek-chat`): paste a DeepSeek API key in ⚙ AI model settings and press **Save and start** — no other setup. Otari and OpenRouter also work via their buttons; other providers go in **Advanced settings (optional)**. The model provider receives your messages and the page data the agents read. The site has no server, accounts, analytics or persistent storage.

## Demo flow

1. Press **Start capture**.
2. Press **Apply code** with `SAVE10` already in the field. The seeded bug shows `$49.80`; the correct total is `$43.80` — shipping is double-counted, silently (no console error).
3. Inspect the timestamped, masked events. Press **Stop capture**.
4. Ask the report assistant to help. It delegates to `evidence_reader`, then asks at most three questions for the gaps the capture cannot fill (expectation, intent, frequency, regression, impact, condition).
5. Review and edit the draft, then copy Markdown or export Markdown/JSON.

The event buffer is in memory only. Input values are masked at capture time. Agent actions can read the capture and fill the draft; they cannot export or share. Exporting is a button on the review screen.

## Agents and actions

Two agents in one network, `catch_the_bug`:

- `report_assistant` (front): asks `evidence_reader` first, runs the question policy through `get_gaps`, then fills the draft with `update_report`.
- `evidence_reader`: answers only from tool results and returns short, relevant slices, never the whole log.

Eight site actions, every one returning valid data for `{}` before any capture exists:

`get_capture_summary`, `get_timeline`, `get_events`, `get_errors`, `get_network_failures`, `get_env`, `get_gaps`, `update_report`.

## Cross-site

`agent-manifest.json` publishes the `catch_the_bug` network; the front agent is `report_assistant`. Other agent sites can discover and call it (closed peer policy, CORS on the public files). A caller gets a **text handoff only**: it has none of this site's `website_*` tools, so it cannot read a capture. The bridge shares no actions.

## Development

The browser runtime lives in `runtime/` (copied unchanged). The network source of truth is `catch_the_bug.hocon`. Rebuild the generated files with:

```sh
node .agentic-web/skills/agentify-website/scripts/build_network.mjs catch_the_bug.hocon --manifest agent-manifest.json
node .agentic-web/skills/agentify-website/scripts/build_network.mjs catch_the_bug.hocon --manifest agent-manifest.json --check
node --test tests/*.test.mjs
node .agentic-web/conformance/check_site.mjs http://localhost:8080/ --local-site
```

Never edit `runtime/`, the generated `bridge/` files, or `catch_the_bug.network.json` by hand. Change the `.hocon` or `agent-manifest.json` and rebuild.

## Hosting

Static host over HTTPS. Serve `agent-manifest.json`, the network JSON, `links.json`, `agent-mcp.json` and the `.well-known` files with `Access-Control-Allow-Origin: *`. On Netlify or Cloudflare Pages, put these in a `_headers` file. Do not send X-Frame-Options for `bridge/`. No keys in any file.
# reason-bug
