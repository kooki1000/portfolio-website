# The dumpling stall

A very big, very hungry guest arrives on festival day, and the dumpling stall can't keep up. The
player watches the stall work, finds the slowest step and helps it.

**Status:** the rules are written and tested, and a plain-shapes page runs them. The stall is not in
the town yet. Its art, the change that makes feeding the guest start the festival, and its Japanese
come after someone new to it has tried the plain page.

## Trying it

`npm run build:stall` makes `dist-stall/index.html`, one file that opens in any browser. It takes
everything about the rules from the game's own code, so tuning done here carries over.

## Rules

Dumplings pass from the cook to the steamer to the helper, who throws them to the guest. The stall
runs for 15 seconds each time the bell is rung, and the tummy starts empty every time. A course gives
three rings. Filling it on the first earns three lanterns, on the second two and on the third one.
After three the guest yawns and the course starts again.

Speeds are in dumplings a second, for the cook, the steamer and the helper.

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

One dumpling already waits at the steamer and at the helper when the bell is rung. Without it the
first few seconds would feed nobody, and the targets above could not be met.

The numbers are in `src/game/data/stall.ts` and the rules in `src/game/logic/stall.ts`.
