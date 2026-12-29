# AGENTS.md

Instructions for coding agents working in this repo.

## What this project is

**Catch the bug. Make it make sense.** A public, browser-run bug-reporting website for the Open Agentic Web Challenge. A tester starts a capture in an included demo app, reproduces one seeded bug, and two cooperating agents (`report_assistant` and `evidence_reader`) turn the evidence into a clear report. The agent asks at most three questions, about gaps the capture cannot fill. The tester reviews and edits the report, then copies or exports it.

## Read in this order

1. `docs/PROJECT_DIRECTION.md` for what we are building and what is out of scope.
2. `docs/BUILD_BRIEFING.md` for contracts, conformance rules, testing and the reading list. Read the priority A documents it lists before writing code.
3. The agentic-web repo's `skills/agentify-website/SKILL.md`. Follow it for the network, manifest, runtime mounting and build scripts.

## Non-negotiables

- The website is the product. It must work with no extension and no account, on static hosting.
- Capture is plain deterministic code, started by the visitor, demo app only. The model never decides what is recorded.
- Never edit `runtime/`, `bridge/` or generated `*.network.json` files. Edit the `.hocon` or the manifest and rebuild.
- Every action must succeed with `{}` and return valid data before any capture exists.
- Agents only fill the draft. Exporting is a button on the review screen.
- No replay, verifier, share link, extension, team inbox, accounts or live sync.
- No third-party scripts. No keys in files.

## Commands

```
node skills/agentify-website/scripts/build_network.mjs <site>/catch_the_bug.hocon --manifest <site>/agent-manifest.json --check
node --test '<site>/tests/*.test.mjs'
node skills/agentify-website/scripts/serve_site.mjs <site> --port 8080
node conformance/check_site.mjs http://localhost:8080/ --local-site --show-browser
node conformance/check_site.mjs https://<live-url>/
```

Run the conformance check after every deploy. The agentic-web repo is separate from this one; clone it alongside or vendor the skill and runtime as its README describes.

## Before you start

Inspect the repo's current tree and adapt the docs to what exists. Do not overwrite working files without saying so.

## Stop and ask the human when

- A check fails and the fix would change the product.
- You think you need more than two agents, an irreversible action, or a third-party script.
- A document contradicts these instructions.
- You are about to add something not in `docs/BUILD_BRIEFING.md` section 3.
