# Catch the bug. Make it make sense.

Direction document for the Open Agentic Web Challenge entry. This says what we are building and why. `BUILD_BRIEFING.md` says how.

Deadline: Jan 11, 2027, 16:00 UTC (5:00 PM in Lagos). Plan to submit a day early.

## 1. Product goal

A public, browser-run bug-reporting website built around a staging-style demo app. A tester starts a capture, reproduces one seeded bug, and the site records the relevant evidence. Cooperating agents then turn it into a clear report that the tester reviews and edits before copying or exporting.

The core value is **a better bug report with less back-and-forth**. The report arrives with the evidence a developer needs, and the agent only asks the tester about what a recording cannot show.

The Open Agentic Web value is that the triage capability is published in a standard, inspectable format (a public agent-network JSON file, a browser runtime, a chat interface, model and key settings), so any visitor can choose their own model and any other agent network can discover and call it.

## 2. The visitor experience

1. The visitor opens the public site, chooses a model and key in the runtime settings, and starts a capture in the included demo app.
2. The visitor reproduces one intentional, deterministic bug.
3. The `report_assistant` asks the `evidence_reader` to summarize what the capture shows before it asks the visitor anything.
4. The assistant asks at most three focused questions, only about things the capture cannot establish: the expected result, the intent, a necessary precondition.
5. The assistant drafts a report. The visitor reviews and edits it, sees what was masked, and chooses whether to copy or export the reviewed report.

## 3. What makes it more than a form

- **The agents ask smart questions, not many questions.** Each question must come from a gap the recording cannot fill, be anchored to something the visitor actually did, and be asked one at a time with quick answers and a visible Skip.
- **The agent separates fact from guess.** Evidence is reported as evidence. Any suspected area is labelled a hypothesis and is never presented as the root cause. A UI recording can point to a trigger and a likely area, not to the line of code.
- **A person stays in control.** Agents can only fill the draft. Exporting is a button on the review screen.

## 4. Open Agentic Web value: what we claim and what we can prove

| Claim | How it is true | Proof |
|---|---|---|
| People choose their agents and models | The runtime's model and key settings; the site pays nothing for model calls | Visible in the settings panel |
| The capability is discoverable and inspectable | Public `agent-manifest.json` and network JSON with CORS headers, plus the `bridge/` page | `check_site.mjs` passes on the live URL |
| Another agent network can call it | Another site lists our network URL in its agent's `tools` and our origin in its `allowed_peers`; the visitor approves a consent card | `check_partner.mjs` on our live URL; optionally a tiny second site that calls us |

Be precise about the last row. A calling site's visitor runs our network in their own browser, and the caller gets none of our site's `website_*` tools. So another network cannot read a capture. What it gets is a description of what we offer and a handoff to our site, plus whatever text-only help our front agent's instructions allow. Word every public description to match. Do not claim that other agents can analyze a recording.

## 5. Scope

**In:**

- A demo app that stands in for a team's staging app, with one seeded deterministic bug
- A visitor-started, deterministic capture of the demo app only
- Two agents in one network: `report_assistant` (front) and `evidence_reader`
- A review screen with editing and a summary of what was masked
- Copy as Markdown, download Markdown, download JSON
- Public static deployment that passes the Stage 1 conformance check with no extension

**Out (do not build):**

- A browser extension, a general-purpose recorder, or capture on other people's sites
- A team inbox, issue-tracker integration, accounts or live sync
- Replay of steps, a verifier agent or any re-running of the bug
- A share link or any hosted report page
- Chrome built-in AI, background or scheduled work, A2A
- Anything the model decides to record

## 6. Decisions already made

1. The website is the main submission. Stage 1 opens the URL in a fresh Chrome with extensions off, so everything must work on the site alone.
2. Static hosting, no backend, no accounts. The visitor's own key runs the model.
3. Capture is plain code. The model never decides which events are recorded.
4. At most three questions to the visitor, and none that the capture already answers.
5. One bug, to keep the product focused and the demo repeatable.
6. No milestone or schedule layer in the docs. Work is judged by the definition of done in `BUILD_BRIEFING.md`.
7. An extension is welcome only as an extra on top of a working site (organizer reply). It is not part of this build.

## 7. Who it is for, and what already exists

- **Audience:** testers, support staff, beta users and product managers, who find bugs but are not the developers.
- **Problem:** their reports often lack steps, an expected result and technical evidence, which causes back-and-forth.
- **Existing tools:** session replay and bug-recorder products already summarize sessions and draft repro steps with AI. We do not compete on capture breadth. Our angle is the questioning, the mandatory review step, a portable report, and running entirely in the browser on the visitor's own key.
- **Honest limit:** capture works on the demo app only. The roadmap is a one-line script or an extension for real sites. Say so in the description.

## 8. How it maps to the judging

- **Stage 1 (pass or fail):** public conforming network JSON, runtime, chat interface, model and key settings, and agents that interact with the site through actions, all working without an extension.
- **Technological Implementation:** a two-agent network with delegation and site actions, built to the spec.
- **Design:** a complete flow from bug to reviewed report.
- **Potential Impact:** a specific audience, a clear problem, and an open, portable report.
- **Quality of the Idea:** the weak spot, because the space is crowded. Lead with the questioning, the review step and the open format. Show a vague starting report next to the finished one as proof of less back-and-forth.

## 9. Definition of done

- `node conformance/check_site.mjs https://<live-url>/` ends in `Result: PASS`, and `check_partner.mjs` passes on the same URL.
- A visitor with no extension and no account can open the URL, paste a model key, capture the bug, answer at most three questions, review the report and export it.
- The submission package is complete (see `BUILD_BRIEFING.md`, section 10).

## 10. Open items

- Project name (the repo is `mybugger`; the network name in the docs is `catch_the_bug` and can be changed in one place).
- Whether to build the optional second site that calls ours, to prove the cross-site claim on video.
- The repo's current contents have not been reviewed against these docs. The first job for a builder is to inspect the tree and adapt, not overwrite.
