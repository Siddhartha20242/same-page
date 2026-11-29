# Voiceover for ElevenLabs: settings, 12 blocks, and what is on screen for each

Paste one block at a time into ElevenLabs and generate it as its own file. Twelve short files are far easier to cut to picture than one long take, and a bad line costs one regeneration instead of the whole script. Total spoken time about 2:25; with the on-screen holds the video lands near 2:45.

Record or generate the voice AFTER the screen capture, then lay each file under its shot.

## Voice and settings
- Voice: a calm, mid-paced narrator. Audition two or three and read block 9 aloud with each; that is the block that has to sound certain.
- Model: the highest-quality English model your account offers (not the low-latency or streaming one). Quality matters more than speed; nothing here is live.
- Stability: middle. Too low and the tone wanders between blocks, too high and it flattens out.
- Similarity: high. Style or exaggeration: zero. Speaker boost: on.
- Speed: slightly slow if your UI has the control. Judges watch this once.
- Export: MP3, highest bitrate offered.

If your UI offers bracketed audio tags, do not use them here. This is a plain explanatory read, and tags push it toward performance.

## Before you paste
- Generate each block twice and keep the better one. The second take is usually calmer.
- Listen for "Jira". If it comes out wrong, replace the word with `Jeera` in that block only.
- Never paste an evidence id, a hash, or a work item key. They are on screen; the voice does not read them.
- Keep the numbers spelled as words below. "v1" and "#20dfee64" are read badly; "version one" is not.
- Save as `01.mp3` through `12.mp3`, in order.

---

## 01 — Title card (about 9 seconds)
**Screen:** `~/same-page-internal/submission/cards/title-card.png`, held still.

```
A runbook says version one. The ticket says version two. Someone follows the wrong one. Same Page checks before they do.
```

---

## 02 — The panel (about 22 seconds)
**Screen:** MOBL-58 open. Click the apps button next to the plus under the title, choose Same Page, wait about ten seconds for it to load. Move the cursor slowly along the "Page says" line, then the "Jira says" line.

```
This is a Jira work item, and this is the Confluence page it links to. Same Page found two contradictions between them. The page's own line sits next to Jira's own field. Fixed rules decided this, with no model, so the same inputs always give the same answer, and a person can check it.
```

---

## 03 — Evidence and the fix (about 12 seconds)
**Screen:** Click the contradiction row. Show the evidence and the proposed one-line fix. Do not apply it yet.

```
Every finding carries its evidence, and a one line fix. The fix is the smallest edit that removes the contradiction. A person applies it. Nothing changes on its own.
```

---

## 04 — On-call agent (about 14 seconds, plus a pause while the answer appears)
**Screen:** Rovo chat, first "Same Page on-call check" entry. Type the question before the voice starts: "Can I trust the runbook for MOBL-58 right now?" Let the answer render on screen.

```
An on-call engineer can just ask. The agent names the contradiction and quotes both sides, so they know whether to trust the runbook before they follow it. It is the same rules, reached through chat.
```

---

## 05 — Project overview (about 14 seconds)
**Screen:** Project SPD, "Same Page overview" tab. Click "Blocked".

```
For a whole project, the worst items come first, each with a headline saying what is wrong. A team lead can see in one screen where the docs and the tickets have drifted apart.
```

---

## 06 — Release check (about 15 seconds)
**Screen:** Rovo, first "Same Page release check" entry: "Is release Release 1.0 of project SPD ready to ship?" Hold on "Not ready" and the listed items.

```
A release owner can ask about one release. It answers not ready, lists the items, and says what it could not check, instead of calling it clean. That last part matters. Silence is not a pass.
```

---

## 07 — Audit trail (about 8 seconds)
**Screen:** Audit trail tab. "Chain intact" and the events visible.

```
Every step is sealed in a hash chain, including who dismissed a finding and why. The record is tamper evident.
```

---

## 08 — Terminal check (about 9 seconds)
**Screen:** Terminal, large font, in `~/same-page-final`: `node scripts/demo-tamper.mjs`. It prints OK, then BROKEN after one field is changed.

```
The chain can be checked without the app. Change one field, and the check fails at that entry. This is example data.
```

---

## 09 — The gate refusal (about 18 seconds, then five seconds of silence)
**Screen:** SPGT-3 open, Same Page panel already loaded. Change the status from Backlog to Done. Jira refuses. **Hold five silent seconds on the refusal message** so the rule, the evidence and the versions can be read. Then pan to the status field, still Backlog.

```
Now the gate. This item is moving to Done. Same Page runs as a Jira workflow validator, so Jira refuses the move, and names the rule, the page, and the evidence. The status did not change. The work item is still in the backlog.
```

---

## 10 — Fail open and break glass (about 18 seconds)
**Screen:** The panel beside the refusal, showing the same evidence. Optionally the override dialog with a typed reason. Cut this block if the video runs long.

```
The evidence in the refusal is the same evidence shown in the panel. If Same Page cannot check in time, it lets the work through, because a check should never become an outage. And an administrator can override it, with a reason that is recorded.
```

---

## 11 — Page history (about 6 seconds)
**Screen:** Confluence, the runbook page, Version history.

```
The fix lands as a normal page version, so page history is the undo.
```

---

## 12 — End card (about 8 seconds)
**Screen:** `~/same-page-internal/submission/cards/end-card.png`, held still.

```
Same Page. Detection has no model, so every block can be explained. No real team has used it yet.
```

If a pilot has happened by then, replace the last sentence with the real counts and nothing else, for example: "Four testers, eleven findings, eight marked real."

---

## Assembly
Lay the twelve files in order under the matching shots. Trim any silence ElevenLabs leaves at the head of a file. Keep about half a second of quiet between blocks; that gap is what makes the five-second hold in block 9 read as deliberate rather than as a stall.

No music. If the video needs to come down under time, drop block 10, then 08, then 11. Blocks 02 and 09 stay.
