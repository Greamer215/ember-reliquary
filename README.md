# ember-reliquary

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Greamer215/ember-reliquary/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Greamer215/ember-reliquary/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Ember Reliquary is a roguelike deckbuilder about descending a burning
reliquary. Three floors of branching rooms — battles, elites, rest shrines,
candle shops, strange doors — each ending at a boss. You start with ten
cards and draft one of three after every fight, from a pool of 36 attack,
skill and power cards. Combat is turn-based: a hand of five, three Energy,
and every ash-warden telegraphs its intent, so the game is about reading
the bubble above the enemy and spending Block, Burn, Brittle, Weak and
Strength where they matter. Elites and bosses grant one of 13 relics.
Death is permanent; every run builds a new deck.

Bounty: https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

## Play

```sh
node serve.ts
```

Then open http://localhost:8080 — or open `game/index.html` directly.
Mouse to play cards and choose rooms (keys 1–9 select a card, Enter ends
the turn, D opens your deck, M mutes). Add `?seed=N` for a reproducible
run. No build step, no libraries, no network requests: plain canvas 2D
and synthesized WebAudio sound, all drawn and played from code.
