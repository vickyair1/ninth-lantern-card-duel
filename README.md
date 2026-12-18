# The Ninth Lantern — a trick-taking duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/vickyair1/ninth-lantern-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/vickyair1/ninth-lantern-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Entry for the make.fun bounty **Make the best card game**:
https://make.fun/bounty/best-card-game-20261218-0000

A complete, original trick-taking card duel against the Keeper of the
Ninth Lantern, playable offline in a desktop browser. Nine cards each
from a 38-card deck: four suits with their own shape and colour —
Ember (flame), Tide (drop), Thorn (leaf), Moon (crescent) — ranks 1 to
9, plus two wild Ninth Lanterns that fight as trump 10. Trump rotates
every round. The Keeper plays open-handed and bids first, and its
intent is written on the table at all times — hunting, measuring, or
shedding — so the game is about reading it: name exactly how many
tricks you will take, because exact bids pay 3 + bid and misses are
counted against you. Salvage burns a card from your hand for a fresh
draw from the stock, and between rounds you draft one of three boons
(Second Wick, True Measure, Ninefold Glow, Keeper's Tell, Merciful
Count, Opening Flame) that bend the rules for the rest of the match.
First to 21 lanterns takes the ninth.

## Play

Serve `game/` with any static server and open `index.html`, or open the
file directly in desktop Chrome. Click a card to play it, or use
← → + Enter; keys 0–9 bid, S salvages, 1–3 draft a boon, M mutes.
Follow suit if you can; a wild lantern may always be played. No
network, no assets — every card, lantern, sound and shadow is drawn
and synthesized by the code in `game/src/`.

## Layout

- `game/index.html` + `game/style.css` — the page
- `game/src/cards.js` — suits, deck, trick rules, boons
- `game/src/keeper.js` — the Keeper's bidding, intent and play
- `game/src/art.js` — felt, lanterns, card faces, panels
- `game/src/sound.js` — synthesized paper, glass and chimes
- `game/src/main.js` — match state machine, input, screens
- `main.ts` — hand-in: copies `game/` + `screenshots/`, writes the dossier
- `screenshots/` — four real renders of the game (title first)

MIT licensed. All names, art, sounds and rules are original to this entry.
