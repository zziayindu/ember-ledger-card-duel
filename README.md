# Ember Ledger

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/zziayindu/ember-ledger-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/zziayindu/ember-ledger-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original lane-duel card game built for the
[make.fun best-card-game-20261218-0000 competition](https://make.fun/bounty/best-card-game-20261218-0000)
($100 prize pool, top 50 share).

## The game

Every card you play is an entry in the ledger. Three lanes — Ash, Tide and
Thorn — and four suits: Ember beats Thorn, Thorn beats Tide, Tide beats
Ember, and Star is wild. Play cards you can afford into lanes, end your turn,
and Mara, Keeper of Ash, answers. Each lane then settles: the winner deals
the power difference as damage. A card in its home lane gains +2, suit
advantage adds +2, and abilities (Burn, Shield, Draw, Mend, Surge, Echo)
resolve the moment a card lands. Eight rounds, three difficulties, a score,
a streak bonus, take-back, sound, and full keyboard play
(1–7 select, Q/W/E play, Enter end turn, U undo, H help).

## Run it

Open `game/index.html` in a desktop browser — static files only, no network
requests, no build step. To reproduce the hand-in output:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

## Layout

- `game/` — the playable game (`index.html`, `style.css`, `cards.js`, `app.js`)
- `main.ts` — hand-in program (Node 22), never removes the output directory itself
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — four real renders: title, table, win screen, loss screen

MIT licensed; see `LICENSE`.
