# CueKeeper — ContextCon submission draft

## Title

CueKeeper: Shared Memory for People Who Communicate Through Cues

## Recommended theme

2. Build an App That Gets Better the More You Use It

## Description

Most AI agents forget when a session ends. For someone who communicates through cues, routines, and context, that forgetting forces every supporter to relearn what a cue means, what helps, and what should remain private.

CueKeeper is a shared-memory agent for a care circle. Parent, Teacher, and Routine agents can use approved shared memories, while private memories remain available only to the person who saved them. When the fictional demo person, Jay, selects a cue such as Swimming, Headphones, Stomach, Tablet, or Quiet room, CueKeeper interprets the cue in context and returns a concrete Now / Next / Later sequence, a confidence estimate, the memories used, and what remains unknown.

The prototype demonstrates cue-triggered recall, governed sharing across agents, private-memory boundaries, learning that persists after a session reset, and decision traces that explain each suggestion. All demo data is synthetic; no real personal information is included.

The current build connects to the Meko Cloud `CueKeeper Cloud` datapack through a small Node server that keeps the Meko token server-side. Public repository: https://github.com/twoisdistrict/cuekeeper. Final submission still requires a demo video and the presentation file.

## Instructions to run

Install and start Meko locally, link it to Meko Cloud, create the cloud
datapack with `meko-cli create_datapack 'CueKeeper Cloud'`, set
`MEKO_DATAPACK_ID` to that datapack's ID if it differs from the configured
demo datapack, run `node server.mjs`, then open `http://127.0.0.1:4173`.
Opening `index.html` directly provides an offline synthetic fallback.

Suggested demo flow:

1. Start as Parent during Breakfast at home and select Swimming.
2. Read the Now / Next / Later response and decision trace.
3. Switch to Teacher and confirm shared memories remain available while Parent-private memories are hidden.
4. Add a shared Teacher memory, reset the session, switch to Parent, and confirm the learning persists.
5. Add a private memory and verify it stays hidden from the other role.

## Submission checklist

- [x] Title
- [x] Description draft
- [x] Theme selected
- [x] Local prototype
- [x] Source-code archive prepared
- [x] Meko integration connected and verified
- [x] Public GitHub repository URL: https://github.com/twoisdistrict/cuekeeper
- [ ] Demo video URL, 3–4 minutes maximum
- [ ] Presentation file covering problem, solution, architecture, memory model, and impact
- [ ] Final HackerEarth submission
