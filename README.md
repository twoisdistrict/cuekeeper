# CueKeeper

CueKeeper is a ContextCon prototype for people who communicate through cues, routines, and context.

The demo follows a fictional person named Jay. Parent, Teacher, and Routine agents can use shared memories, while private memories remain available only to the Parent or Teacher who saved them. When Jay selects a cue, CueKeeper produces:

- a plain-language interpretation;
- a visual **Now / Next / Later** sequence;
- a confidence estimate;
- a decision trace naming the memories used;
- an explicit statement of what remains unknown.

All demo data is synthetic. No real personal information is included.

## Run with Meko

1. Install and start Meko locally, then link it to Meko Cloud.
2. Create the cloud datapack once: `meko-cli create_datapack 'CueKeeper Cloud'`
3. Set `MEKO_DATAPACK_ID` to that datapack's ID.
4. Start CueKeeper: `node server.mjs`
5. Open `http://127.0.0.1:4173`.

`server.mjs` keeps the Meko token on the server and reads and writes the
`CueKeeper Cloud` datapack through Meko's REST API. Opening `index.html`
directly still works as an offline fallback with local synthetic memories.

Try this flow:

1. Start as the Parent agent during **Breakfast at home**.
2. Select **Swimming** and read the decision trace.
3. Switch to the Teacher agent. The shared swimming memory remains available, but the Parent's private swimming memory disappears.
4. Add a shared or private memory as Parent or Teacher.
5. Reset the session. The current cue clears, but saved memories remain.
6. Switch agents again to verify the visibility boundary.

## Memory architecture

The interface and interpretation logic use a small memory-store interface:

```js
list()
add(memory)
visibleTo(agentId)
reset()
```

`MekoMemoryStore` implements that interface through `server.mjs` and the
Meko Cloud `CueKeeper Cloud` datapack. `LocalMemoryStore` remains an offline
fallback. The Meko Cloud connection was verified on Dec 8, 2026: all nine
synthetic seed memories were copied to the cloud datapack and read back, with
Parent-private memory hidden from the Teacher view.

## Design principles

- **Cues trigger recall:** CueKeeper retrieves only memories relevant to the selected cue and context.
- **Permission travels with memory:** Shared memories help the care circle; private memories stay with their author.
- **Uncertainty stays visible:** The system states what it does not know instead of pretending a cue has one certain meaning.
- **Responses stay concrete:** Now / Next / Later turns an interpretation into a sequence the person and supporters can use immediately.
- **Synthetic by default:** The public demo must never contain a real child's or family's information.
