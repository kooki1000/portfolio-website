# The dumpling stall

A very big, very hungry guest arrives on festival day, and the dumpling stall can't keep up. The
player watches the stall work, finds the slowest step and helps it.

**Status:** built. The stall is in the town, at the Big Guest, with its art, a guide for the first
round, and both languages. Filling all three courses starts the [festival](town.md#the-lantern-festival).

## Trying it

`npm run build:stall` makes `dist-stall/index.html`, one file that opens in any browser. It takes
everything about the rules from the game's own code, so tuning done here carries over.

## Rules

Dumplings pass from the cook to the steamer to the apprentice, who throws them to the guest. The stall
runs for 15 seconds each time the bell is rung, and the tummy starts empty every time. A course gives
three rings. Filling it on the first earns three lanterns, on the second two and on the third one.
After three the guest yawns and the course starts again.

Speeds are in dumplings a second, for the cook, the steamer and the apprentice. The code calls the
apprentice's step `helper`; the helper on screen is the spare one of the busy night.

| Course | Speeds | What the player can do | To fill | Counter |
| --- | --- | --- | --- | --- |
| 1. The slow steamer | 2, 1, 2 | Add a second steamer (+1) | 30 | 8 |
| 2. The problem moves | 3, 1, 2 | Two of: big steamer (+2), serving tray (+1), move the steamer closer (+1), second cook (+3) | 45 | 8 |
| 3. The busy night | 3, 3, 3 | Move a spare helper (+2) while the stall runs | 33 | 3 |

On the busy night, trouble strikes each step once, for five seconds, and slows it to 1. The order
changes on every try. Moving the helper within two seconds of each trouble always fills the tummy, and
three seconds late never does. A helper left in one place never does.

**Counter** is how many dumplings can wait before a step. Any more fall off. It is small on the busy
night because a large pile could be caught up on later, which would fill the tummy without the
helper.

One dumpling already waits at the steamer and at the apprentice when the bell is rung. Without it the
first few seconds would feed nobody, and the targets above could not be met.

The numbers are in `src/game/data/stall.ts` and the rules in `src/game/logic/stall.ts`.

## In the town

Walking up to the Big Guest and choosing **Play** opens the stall. It shows the course, the rings
left and the lanterns at the top left, and the cards and the bell along the bottom. A card is picked
and then put on its glowing spot in the picture. Each course's most lanterns are kept between visits. Once all three courses have been filled, **Next course** goes through them again and **Play again** goes back to the first course with a lantern still to give, or to course 1.

The first round has a guide, which points at one thing at a time: the line of workers, a practice run
that costs no ring, the second steamer's card, its spot and the bell. It can be skipped at any step.
Once followed or skipped, it does not show again.

The stall is drawn closer than the town: as many whole screen pixels to each art pixel as leave
its windows clear (`fitStall` in `src/game/logic/view.ts`). To make room, the menu draws in and the
bottom window sits 8 px from the edge instead of the usual 24. Where the screen is too narrow for a
window on each side of the picture, the lanterns window stacks under the menu on the right.

The spare helper waits on a bench until sent, then does their step's job for as long as they are
there: at the cook they roll dough, at the steamer they fan a stove and at the apprentice they throw
dumplings from a basket. At the cook and the apprentice, their share of the dumplings visibly leaves from
their own hands. With motion turned down they hold the pose and nothing flies.

The screen is in `src/game/scenes/stall.ts`, its windows in `src/game/ui/stall-panel.ts` and
`src/components/game/StallGame.astro`, and its art is drawn by `tools/art/stall.py`.
