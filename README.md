# Blockfire (working title), v0.27
Run: `npm install`, then `npm run dev`. Open the Network URL on a phone on the same Wi-Fi and turn it sideways.
Checks: `npm test`, `npm run build`, `npm run preview:html && python3 tests/browser.py`
Android (needs Android Studio): `npm i @capacitor/core @capacitor/android && npm i -D @capacitor/cli && npm run build && npx cap add android && npx cap sync && npx cap open android`
Then lock landscape: add `android:screenOrientation="sensorLandscape"` to the activity in AndroidManifest.xml.
Controls: left half moves, right half drags to turn; firing is automatic when the aim line touches an enemy. Keys: WASD, arrows, R, Q, E, P.

## Structure
config/ rules and weapons, maps/ levels, core/ pure simulation, ai/ bot and pathfinding, ui/ touch controls, scenes/ rendering, net/ Firebase config stub

## Networking plan (not built)
The client sends `Input`; a persistent Node server (e.g. Colyseus) runs `core/world.ts` as the authority and sends state back.
World supports any number of fighters and teams.
Firebase: auth, room codes, profiles. Vercel: static client only.

## Stopped here / next
Phases 1-2, 5-6 core are in. Next: Phase 7 (needs a Firebase project and a host for the match server).
1. Play on a real phone; tune stick, aim and bot difficulty.
2. Engineer turret, skins and unlocks, then maps, bot levels, modes, multiplayer, progression, polish, deployment.
