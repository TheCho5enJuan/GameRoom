# GameRoom

A static, mobile-friendly GitHub Pages arcade with **18 playable game entries**. Each game is independently maintained in `games/<slug>/`.

## Wispfall: The Cursed Academy

[Play Wispfall](./games/wispfall/) is a solo fantasy puzzle RPG. Use touch, a mouse or optional camera hand tracking. Camera frames are processed on the device. Saves stay in the current browser. The game includes the MediaPipe Tasks Vision 0.10.14 runtime and hand landmark model.

## Remote multiplayer

| Game | Players | Connection | Authority |
| --- | --- | --- | --- |
| Lattice | 2–4 | PeerJS/WebRTC | Room host validates moves |
| Streetblend | 2 (classic remote) | PeerJS/WebRTC | Room host validates rounds, scoring, timers |
| Wallbound Remote | 2 | PeerJS/WebRTC | Room host validates moves, clock, undo |
| Ultimate Tic-Tac-Toe | 2 | PeerJS/WebRTC | Host validates nested-board moves, forced targets, rematches |
| Multiplayer demo (unlisted) | 2 | Legacy PeerJS demo | Host owns score |

Other listed games are single-player or local/pass-and-play. **Local multiplayer is not the same as remote multiplayer.** No existing game was silently converted into a remote mode.

### Shared room transport

`shared/multiplayer-room.js` supports six-character rooms, explicit join/host roles, stable player IDs, reserved disconnected seats, reconnection, rejected stale connections, handshake timeouts, and player-release controls.

Games must validate every submitted move on the host. They must reconcile guests from authoritative snapshots after a reconnect; a successful WebRTC handshake alone does not prove game-state synchronization. Game-specific acknowledgments and heartbeat recovery are documented in `games/streetblend/MULTIPLAYER.md`.

**Hosting limitations:** GitHub Pages cannot run a WebSocket server, persist active rooms, or provide host migration. A hosted signaling service and browser-to-browser WebRTC connections are required. Some restrictive networks may need a TURN relay. Closing the host browser ends the hosted match unless the game has its own recovery mechanism. Reliable always-on matches require a backend.

### Adding a remote game

1. Load PeerJS and `../../shared/multiplayer-room.js?v=6`.
2. Call `GameRoomMultiplayer.host({gameKey,maxPlayers,onPlayerJoin,onPlayerLeave,onMessage,onStatus,onError})` on the host.
3. Call `GameRoomMultiplayer.join({gameKey,code,playerId,name,autoReconnect:true,onStatus,onWelcome,onMessage,onError})` from another device.
4. Keep player identities and seat assignments stable; release an abandoned seat only when intentionally removing that player.
5. Validate seat, phase, action legality, and state version on the host. Snapshot resync must be idempotent.
6. Include the game in the arcade catalog and the validation suite.

## Ultimate 3×3 Tic-Tac-Toe

The existing `games/tic-tac-toe/` setup now offers an **Ultimate 3×3** style alongside Standard, Infinite and Chaos. It launches `games/tic-tac-toe/ultimate.html` and supports pass-and-play or a private two-phone room.

- Nine 3×3 mini-boards (81 cells); a played cell forces the next mini-board with the same position.
- Completing a 3-in-a-row claims that mini-board; a full unwon board is a draw.
- If the forced board is complete, the next player can choose any unfinished board.
- The match ends on three claimed mini-boards in a row or when all mini-boards are complete.
- Match scores, rematch, move history, active-board highlighting, and host-authoritative moves are included.

Run `node tests/ultimate-tic-tac-toe.mjs` to test the nested board engine. A private two-phone connection still requires field testing under real cellular/Wi-Fi conditions.

## Games

Pig, Prizebound, Lonecraft, Perfect Split, Time Blind, Streetblend, Wallbound, **Wallbound Remote**, Ultimate Tic Tac Toe, Space Sabotage, Deal or No Deal, Rogue Quest, Tide & Tranquility, Blockforge: Deep Mine, and **Lattice**.

## Testing

Run locally with Node.js 22+:

```sh
node tests/validate.mjs
node tests/multiplayer.mjs
node tests/ultimate-tic-tac-toe.mjs
node tests/smoke.mjs
node tests/lonecraft-renderer.mjs
```

The `Validate GameRoom` GitHub Actions workflow runs these checks on pushes and pull requests. Automated tests are necessary but not substitutes for Chrome/Safari mobile tests or two-phone WebRTC field testing.

## Reference architecture

The NES arcade at https://mgechev.github.io/nes/#/ provides useful examples of easy room joining, mobile navigation and session UX. GameRoom implements original browser games, not a NES emulator; fast-action rollback/netcode should not be applied to turn-based games without need.

## Build & Bid

Two-player creative auction with shared screen, pass-and-play and private PeerJS rooms. Twenty themes each provide 80 individually selected features (1,600 total), with category-balanced sampling without replacement. Each theme defines a unified subject, camera direction and integration rules. Four image styles are selectable. Auctions support 5–80 lots. Budgets and lot counts are configurable. The combined image prompt uses a conservative 1,900-character URL limit; longer prompts use copy/paste. Run `node tests/build-and-bid.mjs`. Live device connections and ChatGPT query handling require field testing.
