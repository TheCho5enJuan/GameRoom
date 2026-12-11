# GameRoom

A static, mobile-friendly GitHub Pages arcade with **15 playable game entries**. Each game is independently maintained in `games/<slug>/`.

## Remote multiplayer

| Game | Players | Connection | Authority |
| --- | --- | --- | --- |
| Lattice | 2–4 | PeerJS/WebRTC | Room host validates moves |
| Streetblend | 2 (classic remote) | PeerJS/WebRTC | Room host validates rounds, scoring, timers |
| Wallbound Remote | 2 | PeerJS/WebRTC | Room host validates moves, clock, undo |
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

## Games

Pig, Prizebound, Lonecraft, Perfect Split, Time Blind, Streetblend, Wallbound, **Wallbound Remote**, Ultimate Tic Tac Toe, Space Sabotage, Deal or No Deal, Rogue Quest, Tide & Tranquility, Blockforge: Deep Mine, and **Lattice**.

## Testing

Run locally with Node.js 22+:

```sh
node tests/validate.mjs
node tests/multiplayer.mjs
node tests/smoke.mjs
node tests/lonecraft-renderer.mjs
```

The `Validate GameRoom` GitHub Actions workflow runs these checks on pushes and pull requests. Automated tests are necessary but not substitutes for Chrome/Safari mobile tests or two-phone WebRTC field testing.

## Reference architecture

The NES arcade at https://mgechev.github.io/nes/#/ provides useful examples of easy room joining, mobile navigation and session UX. GameRoom implements original browser games, not a NES emulator; fast-action rollback/netcode should not be applied to turn-based games without need.
