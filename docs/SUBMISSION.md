# DevPost submission package — Catch the Bug

## Live URL

`https://6b3320807044346dd04c576e--mybugger.netlify.app/`

> ⚠️ This is a Netlify **deploy preview** URL (the `--…` in the host). It works and is
> HTTPS + CORS-correct, but it is temporary and ugly. Before submitting, promote it to a
> clean production URL, e.g. run `netlify deploy --prod` (or click "Deploy" → "Production"
> in the Netlify UI) and use that address instead. Ideally rename the site to something
> like `catch-the-bug.netlify.app`.

---

## 1. Text description

**Catch the Bug — make the bug make sense.**

A public, browser-run bug-reporting website. A tester reproduces one seeded bug in an
included demo app, and two cooperating agents turn the evidence into a clear report —
asking only the questions the recording can't answer.

**The problem.** Bug reports from testers, support staff and beta users often miss the
steps, the expected result and the technical evidence a developer needs — which causes
endless back-and-forth.

**What it does.**
- The visitor opens the site — no extension, no account — and pastes their own LLM key.
- They press **Start capture**, reproduce the bug, and a deterministic recorder (started
  by the visitor, never by the model) captures clicks, state snapshots, errors and
  environment, masking input values at capture time.
- Two agents — `report_assistant` and `evidence_reader` — run **in the visitor's browser
  on the visitor's own key**. They read the capture first, then ask **at most three
  questions**, each anchored to something the visitor actually did and each filling a gap
  the recording can't fill.
- The visitor reviews and edits the draft, then copies or exports it as Markdown or JSON.

**The angle.** Fewer, smarter questions. Evidence is reported as evidence; suspected areas
are labelled hypotheses, never root causes. A person stays in control: agents only fill
the draft — exporting is a button.

**Built for the Open Agentic Web.** The site publishes its agent network as an
inspectable, standards-based JSON file, runs the network entirely in the visitor's
browser, and can be discovered and called by other agent websites.

**Try it:** open the URL, add a key in ⚙ AI model settings (DeepSeek by default; Otari and
OpenRouter also work), press **Start capture**, apply the `SAVE10` promo code, press
**Report this bug**.

---

## 2. Video script (under 2 minutes, builder voice — not AI)

1. **0:00–0:12** — "This is Catch the Bug. One idea: a better bug report with less
   back-and-forth, by putting a questioning agent in the browser."
2. **0:12–0:40** — Show the demo shop. Press **Start capture**, click **Apply code** with
   `SAVE10`. Point out: the total reads **$49.80**, but it should be **$43.80** — a silent
   logic bug with no error message. Press **Stop capture**.
3. **0:40–1:10** — Press **Report this bug →**. Show the agent reading the capture, then
   asking **one** focused question ("when you applied SAVE10 and the total read $49.80,
   what did you expect?"). Answer it. Watch the draft fill in live.
4. **1:10–1:40** — Show the review screen: edit a field, point out the **masked inputs**
   note, then **Export .md**. Show the finished report next to the one-line "vague" starting
   report — the before/after proof of less back-and-forth.
5. **1:40–2:00** — "Smart questions, not many questions. A person stays in control. And it
   all runs in your browser, on your own key. Catch the bug — make it make sense."

No copyrighted music. Builder explaining on-camera or voice-over.

---

## 3. Screenshots checklist

1. Hero + the "Staging shop" demo.
2. Capture in progress — the event list with timestamps.
3. The agent asking a question with quick-answer choice buttons (+ Skip).
4. The filled-in draft report.
5. The exported Markdown (or the export buttons) — shows the portable report.

---

## 4. DevPost field notes

- **Otari note:** N/A — this build defaults to **DeepSeek** (`deepseek-chat`); Otari is an
  optional provider, not used. Leave the Otari field blank (or say "not used").
- **What was significantly updated (if anything pre-existed):** this is a fresh build for
  the challenge.
- **Optional shared tool:** none — the site is a single self-contained agent network.
