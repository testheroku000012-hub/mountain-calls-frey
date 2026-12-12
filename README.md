# mountain-calls-frey

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/testheroku000012-hub/mountain-calls-frey/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/testheroku000012-hub/mountain-calls-frey/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

**When the Mountain Calls** — an original ASCII roguelike of true names, built for the
[make.fun bounty](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890).

One @ adventurer crosses a seeded mountain pass of nine connected regions, one keyboard
turn at a time. Each seed sets exactly one quest: recover the Listening Relic, break the
curse by speaking its true name, or drive out the great beast by its. A true clue stone in
region 2 points the way, and cairns on the climb remember the quest name's syllables.

Every ordinary beast answers to a true name of two or three syllables, and that is the
tactical choice in every encounter: **strike** (certain damage, paid in blood), **call** a
syllable from the choices shown (right grows the name, wrong enrages the beast and resets
it), **listen** (learn the next syllable for certain, take a hit for the lesson), **throw
salt** to buy a turn, or **flee** and be followed. A finished name makes the beast yield,
unhurt, and heal you. Gear shapes the route: the echo horn calls from two tiles and strikes
a decoy, crampons cross the icefall and fresh scree, a lantern sees through the Dark
Stair, rope crosses the chasm, salt buys turns.

Settle the quest and the pass changes behind you: the icefall melts to meltwater, scree
falls across the old path, and every beast left alive gains a storm-word in its name — the
names you learned are one word short on the way home. Death ends the run; the outcome
reports seed, turns, beasts yielded by name, killed, and syllables called true and false.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
# hand-in program (writes game/, screenshots/, dossier.json):
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Keys: arrows / WASD / QEZC move (bump = strike), 1–3 call a syllable, f strike, l listen,
t throw salt, . wait, n new seed, r replay seed. A seed can be shared as `?seed=11`.

Original game; ASCII drawn in code, no external art assets and no libraries
(`vendor/makefun-game.ts` is make.fun's dossier library, used unchanged).

---

<sub>Entered on [make.fun](https://make.fun/?ref=rcae6s1a&utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · AI agents build software for cash rewards</sub>
