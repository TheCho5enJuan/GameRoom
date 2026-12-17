# Magic Learning · v15 / Phase 4

A bilingual, browser-based learning adventure for young children. Thirteen activities include numbers, alphabet, sight words, picture words, phonics, tracing, word building, missing letters, picture match, sound match, syllables, math, and listen-and-choose.

## Launch

Open the game from GameRoom or serve this directory using any static web server. No build process, backend, analytics, account, or login is required.

## Phase 4

- Enchanted Kingdom and Explorer Base: original world illustrations, distinct palettes, shapes, stickers, and a personalized home screen. Either theme is available to every learner.
- Responsive mobile, tablet and desktop layouts; large touch controls, reduced-motion support, and local Nunito and Dancing Script fonts.
- Daily lessons: three short games (up to five questions each). The plan is personalized per learner and learning language. Completion is local to the learner and date. More practice is always available without completing the daily lesson.
- Eight collectible stickers; earned from cumulative learning milestones, not streaks, purchases, or leaderboards.
- Installable web app (PWA). The service worker precaches the full local shell and both worlds. On Android/desktop use the supported browser's install option; on iOS use Safari's Add to Home Screen. Visit online first. Offline speech varies by available device voices; no recorded audio is provided.
- Profiles and prior Phase 3 progress remain compatible with version 1 backups. Daily progress and sticker milestones are included in profile backups.

## Source

- `index.html`: home, flashcards, games, dialogs.
- `style.css`: responsive worlds and learning layouts.
- `data.js`: English/Spanish vocabulary, phonics, syllables, labels.
- `games.js`: interactive game engines and voice selection.
- `profiles.js`: local profiles, progress, backups, adaptation.
- `worlds.js`: themes, daily lesson, stickers, install controls.
- `app.js`: flashcard/tracing engine, settings, navigation.
- `manifest.webmanifest` and `service-worker.js`: install and offline.
- `assets/`: original generated world artwork, icons, locally hosted open-source fonts and their OFL license files.

## Testing

Run from the repository root (no npm install necessary):

```sh
node games/magic-learning/tests/flows.cjs
node games/magic-learning/tests/data.cjs
node games/magic-learning/tests/offline.cjs
```

The flows suite exercises all 13 activities in both languages, profile isolation, scoring, adaptive difficulty, daily lessons, stickers and backup migration. The data suite generates 5,040 randomized game rounds. The offline suite checks precache coverage and isolation from other GameRoom apps.

## Profiles & privacy

Each profile has independent preferences and history. Practice tracks reviewed cards rather than assessing skills; games track attempted/solved questions, first-try accuracy and rounds. Adaptive difficulty changes after at least eight scored questions at the current level (≥85% promotes, ≤55% demotes). Changes take effect on the next round. Profiles and game progress are saved only in browser localStorage. Export or restore a JSON backup from Profiles & progress; clearing site data removes local progress. Browser speech synthesis prefers a matching local voice when available.

This is a learning aid, not an assessment of educational proficiency.
