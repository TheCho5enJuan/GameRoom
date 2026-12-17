# Magic Learning

A bilingual, browser-based learning game for young children. Version 14 includes 13 activities (English and Spanish), Magic and Adventure themes, print and cursive, handwriting tracing, learner profiles, progress tracking, and adaptive games.

## Launch

Open the game from the GameRoom website or serve this folder with any static web server. No build process, backend, or login is required.

## Source structure

- `index.html`: home screen, flashcards, games, and profiles/settings dialogs.
- `style.css`: responsive layouts and themes.
- `data.js`: English and Spanish vocabulary, phonics, syllables, and localized labels.
- `games.js`: the seven interactive game engines.
- `profiles.js`: profile storage, progress dashboard, backups, and adaptation.
- `app.js`: flashcard/tracing engine, device settings, speech and navigation.

## Phase 3

Profiles have independent preferences and history. Pick a nickname and avatar on the home screen. Practice activities track reviewed cards rather than claiming to assess skill. Games track attempted and solved questions, first-try accuracy, and completed rounds. A consistent skill means three consecutive correct first attempts for that activity and item.

Adaptive difficulty is optional. It is separate by learner, language and game, and starts from the profile's selected game difficulty. After at least eight scored questions at a level, a first-try rate of at least 85% promotes one level, while 55% or below demotes one level. Level changes occur when a new round begins. Incorrectly answered items are prioritized alongside other practice.

Profile data is stored in localStorage on the browser/origin, not in the repository or a backend. Export or restore a JSON backup from Profiles & progress. Clearing browser site data removes local progress. Speech and the external cursive font depend on browser availability; there is no recorded phonics audio.

This is a learning aid, not an assessment of clinical or educational proficiency.
