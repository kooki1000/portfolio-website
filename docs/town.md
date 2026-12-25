# Lantern Town

Lantern Town is where the game page takes place: a small festival town that visitors walk around, seen from above like a 16-bit RPG. Its windows, type and colours follow the [design guide](design-guide.md).

The screenshots come from a walkable mock-up. It shows the layout and the mood. It is not the game: the mini-games are not built, and only part of the story is in it.

Contents: [the plan](#the-plan), [the opening](#the-opening), [the Big Guest](#the-big-guest), [layout](#layout), [day and night](#day-and-night), [places](#places), [screen and controls](#screen-and-controls), [sound](#sound), [mini-games](#mini-games), [festival](#the-lantern-festival), [people](#people), [leaving town](#leaving-town), [secrets](#secrets), [open questions](#still-open).

## The plan

- **Easy to grasp, playable for a while.** It is not an action game and needs no special controls. It is made for a laptop; the information page covers phones.
- **One town, no mode menu.** Visitors walk wherever they like from the start.
- **A light story.** The town is getting ready for the Lantern Festival when a very big, very hungry guest arrives. A short [opening](#the-opening) tells this.
- **Stamps.** Each of the four small games gives one, lights part of the town and brings evening closer. A small hint points to the next stop, and nothing is locked.
- **The day passes.** Night falls by itself after a minute or two, so everyone sees it. The [full festival](#the-lantern-festival) only happens once the Big Guest is fed, and the town stays open afterwards.
- **Day or night.** The visitor can switch between them.
- **No name in the game.** The owner’s name never appears inside the game, in either language. It belongs on the information page.
- **In Japanese.** The town is 「提灯のまち」, written with those brackets, and a lantern is always 提灯, never ランタン.

Not in the mock-up: the goal being stated, parts of town lighting up for each stamp, the next-stop hint and the full festival. All are in the game.

## The opening

A first visit begins with five short scenes, about half a minute in all. They play in the town itself, between a bar at the top and a caption bar at the bottom.

| Scene | What is seen | Caption |
| --- | --- | --- |
| 1 | The town in the afternoon, people hanging lanterns | The town is getting ready for the Lantern Festival. |
| 2 | The view shakes, lanterns swing and a shadow grows | Then the ground begins to shake. |
| 3 | The Big Guest drops down by the market stalls, stomach growling | A very big guest has arrived. They’re hungry. |
| 4 | Dumplings pile up at the stalls | The dumpling stall can’t keep up. Find what’s slow and fix it. |
| 5 | A glimpse of the festival at night | Feed them, and let the festival begin. |

Each scene moves on by itself, or at once with a click, Enter, Space or the right arrow. **Skip** or Escape ends the opening. The language can be changed and **About me** reached throughout. It ends with the welcome lines, which say where to go. Once it has ended it is not shown again until **Start over**, though a visitor who leaves during the welcome lines is told them again.

A returning visitor does not see it again, though **Start over** brings it back. The day's clock starts when it ends. With motion reduced, each scene is a still picture, with no shake, pan, fall or fade.

The scenes' timings and views are in `src/game/data/opening.ts`, and the captions are with the other wording in `src/content/game/`.

## The Big Guest

![The six faces of the Big Guest](images/town/big-guest.png)

The Big Guest is round and teal, wears a red festival headband and has a small glowing bud on top. They are friendly and always hungry. They sit on the grass just east of the dumpling stalls, large enough to spot from far away and on the map, with a thought of a dumpling over their head.

Walking up to them is the way into the [dumpling stall game](stall.md). Their face shows how they are doing: droopy with a sigh now and then while hungry, brighter after each course, then full and happy once the festival has come.

While they are hungry, the elder, child, guard, scholar and Uncle speak of them before what they always say.

`tools/art/guest.py` draws them, at any size.

## Layout

![The whole town from above by day, with numbered places](images/town/layout.png)

| # | Place | What is there |
| --- | --- | --- |
| 1 | Temple and courtyard | The temple with its open door and lantern strings, and the monk's lantern table. **Lantern Merge** |
| 2 | Hilltop | A raised lawn up a flight of stairs, with a golden tree and a rack of wishes. **Wish Lanterns** |
| 3 | Rooftops | A deck over three roofs, with firework tubes. **One-Spark Fireworks** |
| 4 | Pond | Koi, reeds and a fisher on the bank. **Greedy Koi** |
| 5 | Inn | Full for the festival |
| 6 | Item shop | Sells paper lanterns |
| 7 | Dumpling stalls | Two shopkeepers who never agree, and [the Big Guest](#the-big-guest) beside them |
| 8 | Teahouse | Smells of roasted tea |
| 9 | Wind chimes | Four chimes, one for each Mandarin tone |
| 10 | Cat bridge | A plain wooden bridge with four cats on it |
| 11 | Main bridge | The red bridge. The visitor starts just north of it |
| 12 | Jetty and boat | A cormorant fishing boat with its fire basket |
| 13 | Farm | A farmhouse, vegetable plots and haystacks |

- One main street runs east to west, with the river below it and two bridges across.
- North of the street are the hilltop (west), temple (centre) and rooftops (east).
- South of the river are the farm (west) and the pond (east).
- The town is 1152 × 736 art px, about two and a half screens each way. Walking straight across takes about 11 seconds.

The same view at night:

![The whole town from above at night, lit by lanterns and windows](images/town/layout-night.png)

## Day and night

| Afternoon | Evening | Night |
| --- | --- | --- |
| ![The temple courtyard in the afternoon](images/town/time-afternoon.png) | ![The temple courtyard in the evening](images/town/time-evening.png) | ![The temple courtyard at night](images/town/time-night.png) |

The light changes gradually, and the title shows which part of the day it is. With motion reduced it does not fade: each part has one light, which changes as the title does. Markers, lamps, fireflies and the star also hold still.

| Time | When | How it looks |
| --- | --- | --- |
| Afternoon | From the start | Daylight that slowly warms |
| Evening | From 27 seconds | Peach to violet light, lamps and windows glowing |
| Night | From 68 seconds, darkest at 90 | Blue air, pools of lantern light, bright windows, fireflies |

- Each stamp moves the clock on by 45 seconds, so two games bring night. The change waits until the visitor is back from the game, so it is seen.
- The day runs once and stays at night. It does not loop back to morning.
- A line at the bottom of the screen says when the sun is setting and when night falls.
- **Settings** holds the choice of auto, day or night. The N key cycles between them.
- Ringing the temple bell, inside the temple hall, turns day into night, or night into day. When that is what the clock shows anyway, the town goes back to following it.
- The clock and the choice are kept between visits.

These timings are first values and easy to change, in `src/game/data/day.ts`. The look of each light is in `src/game/data/light.ts`, and where the lights are comes from the art script.

### What each stamp lights

A game's hanging lanterns stay dark until its stamp is won. Lantern Merge lights the lanterns by the temple and the courtyard, One-Spark Fireworks those over the rooftops, Greedy Koi those along the pond and Wish Lanterns those on the hilltop.

The lantern sent up in Lantern Merge joins the town's sky: it rises from the monk's table and drifts over the courtyard.

## Places

All shown at night. Six of the buildings can be entered: their rooms are in [interiors](interiors.md).

### Hilltop

![The hilltop at night, with the wish rack and golden tree](images/town/hilltop.png)

### Rooftops

![The rooftop deck at night, with lantern strings and firework tubes](images/town/rooftops.png)

### Pond

![The pond at night, with koi and a star shining in the water](images/town/pond.png)

### West side: teahouse, chimes and cat bridge

![The teahouse, wind chimes and cat bridge at night](images/town/west.png)

### Market street and river

![The dumpling stalls, jetty and cormorant boat at night](images/town/market.png)

### South bank

![The farmhouse and fields at night](images/town/south.png)

## Screen and controls

The screen shows 480 × 300 art px at ×3. The town's name, the time and four stamp slots sit top left, commands top right, a small map bottom right and dialogue along the bottom.

![The arrival screen with the first line of dialogue](images/town/screen-arrival.png)

| Action | Keys and mouse |
| --- | --- |
| Walk | Arrow keys, WASD, or click where to go |
| Run | Shift |
| Talk, check, play | Enter, Space, E, or click |
| Go into a building | Enter or click at its door, or walk up into it |
| Come out | Walk down through the doorway, click **Go outside**, or Escape |
| Map | M |
| Time of day | N, or Settings |
| Go to the next stamp | Click the pointer |
| Drop a lantern (Lantern Merge) | Move the mouse and click |
| Cast and bank (Greedy Koi) | Click the buttons |
| Strike the spark (One-Spark Fireworks) | Move the mouse and click in the sky |
| Float a lantern (Wish Lanterns) | Drag back and let go |
| Close, or leave a game | Escape |

Indoors, the room's name and **Go outside** take the top left, and the small map and name plates are put away. The map and Settings still work, and a visitor who leaves the game indoors comes back at that building's door. See [interiors](interiors.md).

While the Big Guest is hungry and out of sight, a pointer at the edge of the screen points to them. Once they are fed, it points to the keeper of a game without a stamp and names the place.

The map jumps straight to any of the four games, and darkens with the town.

**Settings**, in the menu at the top right, holds the time of day, the language, [sound](#sound) and **Start over**, which asks first and then clears the stamps, best scores and the stall’s lanterns. The town holds still while it is open, and so does a game. During a game it offers only the language and the sound settings. A room has the whole menu, and the festival puts it away until the show is over. A globe beside the word lets someone who does not read this language find the other. Changing the language keeps Settings open and everything behind it as it was, in the new language.

![The town map with a pin on each game](images/town/screen-map.png)

## Sound

The town has music and short sounds. The browser makes both from tones and hiss, so there are no audio files.

**Music.** An original loop of 32 bars, about 87 seconds long, in D at 88 beats a minute, with a pentatonic tune. It has two arrangements of the same tune, and the light on the town fades from one to the other:

| When | What plays |
| --- | --- |
| Afternoon | A soft square-wave tune, walking bass, plucked chords, shaker and woodblock |
| Night | A music box over held chords and a low bass, with no drums, about a third quieter |

It goes on indoors, in the mini-games and through the festival. It waits while the tab is hidden or the window is too narrow for the town. The notes are in `src/game/data/music.ts`.

**Effects.** Each one answers something the visitor does or sees.

| Where | What is heard |
| --- | --- |
| Town and rooms | A blip for each new line, a door on the way in and out, the temple bell |
| Opening | A rumble, the thud of a landing, a growl and a pop |
| Stamps | A thump and two notes |
| Secrets | A sound for what each sets off, then a short run of notes when a secret is new. The four chimes ring the four Mandarin tones. |
| Mini-games | Lanterns dropping and joining, bursts in the sky, casts, catches and the turtle, launches and wish tags, and a tune when a round ends |
| Lantern Merge | Two knocks, over and over, while the pile stands above the line |
| Greedy Koi | A low huff each time the turtle grows crosser |
| Wish Lanterns | A tick at each of three notches as the string is drawn |
| Dumpling stall | The bell, cards and dumplings, a hungry growl, a crash for trouble, a twinkle for each lantern, and a yawn after a last ring that fails |
| Festival | The bell as it begins, and each firework of the show |

**Closing tunes.** Two notes end an ordinary round. A round that reaches the game’s goal or beats the best so far ends on a short rising tune, and one that leaves nothing to get (every shell, every wish tag or a full guest) on a longer one. Lantern Merge has its spill first, and cheers only a new best.

**Keeping clear of the music.** Whatever has a pitch is on a note of D major, the music’s key, and climbs its pentatonic scale. The games’ effects are about as loud as the music, and those that repeat quickly are a little softer. The music is never turned down or stopped for an effect. Things that only move for show, such as swimming koi or dumplings passing between steps, are silent.

**Settings** has a switch for all sound, and a slider each for **Music** and **Effects**. Sound is on, and both sliders are at 80%, until the visitor changes them. The choices are kept on their device and outlast **Start over**. A browser lets a page make a sound only after a click or a key press, so the welcome is silent until the first one. The effects are listed in `src/game/data/sound.ts`.

## Mini-games

Each is meant to use only the mouse, with no timer and a score to beat.

| Game | Where | Host | How you play |
| --- | --- | --- | --- |
| Lantern Merge | Temple courtyard | Monk | Drop paper lanterns. Two alike join into a bigger, brighter one. Don't let the pile overflow. |
| One-Spark Fireworks | Rooftops | Firework maker | You get one click. Each burst sets off its neighbours. |
| Greedy Koi | Pond | Fisher | Keep fishing to fill your bucket, or bank it before a grumpy turtle tips it over. |
| Wish Lanterns | Hilltop | Girl | Pull back and let go to float a lantern on the wind and catch wish tags. |

A keeper offers **Play** or **Not now**. A game takes the screen, with the town dimmed behind it.

Lantern Merge is built. There are six sizes, each its own colour. A lantern of the largest size floats off into the sky, which earns the stamp; it takes about a minute, and play goes on for score. The table spills if the pile stays above the line for two seconds. Its goals and odds are in `src/game/data/merge.ts`.

One-Spark Fireworks is built. Thirty-six shells drift about a patch of night sky, and the visitor strikes one spark, whose reach shows as a ring around the pointer. Every shell a burst touches bursts too. Lighting thirty in one go earns the stamp, which a click in the thick of the shells manages more often than not, and the most lit in one go is the score to beat. A round takes a few seconds. Its goals and odds are in `src/game/data/spark.ts`.

Wish Lanterns is built. Pulling back and letting go floats a sky lantern, which the wind carries: it blows in three layers, and arrows show which way. A dotted line shows the first part of the flight while you aim. A round has five lanterns and twelve wish tags, and catching six earns the stamp. Each further tag on one flight scores more than the last. Its goal and wind are in `src/game/data/wish.ts`.

Greedy Koi is built. Each cast brings a koi into the bucket, or the turtle, which tips it over and grows likelier as the bucket fills. Banking moves the bucket's koi to the keep tub for good. A round is six buckets, and ten koi banked in all earns the stamp; play goes on for score. Its goal and odds are in `src/game/data/koi.ts`, and its pictures are drawn by `tools/art/koi.py`.

![The preview card for Lantern Merge](images/town/screen-game.png)

## The lantern festival

The festival begins when the Big Guest is fed, by filling all three courses of the [dumpling stall](stall.md), and the visitor is back in the town. A visitor who is inside a building sees it on stepping out. It is night for the show, whatever the time was set to, and a visitor who had chosen day or night gets that choice back afterwards.

A show of up to about twenty seconds goes round the town, with one line for each stop. It always opens and closes on the main street. The four small games are extras: each one played adds its own stop, won or not.

| Stop | What is seen |
| --- | --- |
| Main street | Garlands of lanterns come alight from west to east |
| Hilltop | Wish lanterns rise, each with its tag |
| Temple courtyard | Lanterns rise about the big one from Lantern Merge |
| Rooftops | Fireworks |
| Pond | Lanterns adrift and koi leaping |
| Main street | Lanterns and fireworks everywhere, with one short flash |

While it runs the town holds still, and the toolbar is put away except for **About me**. **Skip** or Escape ends it. It closes with a card that shows the four stamps, with a dashed ring for each one not won, and the secrets found. It offers **Stay for the festival** or **About me**.

Garlands hang along the main street from the start, as paper lanterns that are not yet lit. Afterwards the town stays dressed: the lit garlands, lanterns on the river and pond, lanterns going up, a firework now and then after dark, koi leaping and people out with lanterns. The elder, child, guard and scholar have something new to say first. **Watch the festival**, under the town’s name, plays the show again, from out of doors, and so does filling the stall once more. **Start over** clears it all.

With motion reduced, the view cuts from stop to stop and shows still pictures, with no flash.

The timings, stops and places are in `src/game/data/festival.ts`.

## People

Besides the four game hosts:

| Who | Where | What they do |
| --- | --- | --- |
| Elder | Beside the courtyard | Hints at the two hidden lanterns |
| Child | By the wind chimes | Hints at the chimes |
| Guard | East end of the main street | Hints at the cats |
| Scholar | South bank path | Hints at the pond |
| Auntie and Uncle | Dumpling stalls | Argue steamed against fried, and ask you to pick |

The signpost, well and a napping cat also answer with a line. Who is indoors is in [interiors](interiors.md).

## Leaving town

The roads run out short of the forest. A visitor who walks on into it, or clicks past it, is told why they cannot leave: “You step forward, but your shadow stays put. It likes the lanterns here too much to leave.”

## Secrets

Seven secrets hide in town. A count such as "1 of 7 secrets found" appears only after the first.

| Secret | How to find it | What happens |
| --- | --- | --- |
| Cormorant boat | Check it from the jetty | A bird dives and surfaces with a golden fish that floats up as a lantern |
| Two hidden lanterns | One peeking out from behind the golden tree on the hilltop (tech), one in the south-east grove (business) | Each glows only dimly alone. With both found, they light up together with a line about building things and putting them to work, and a warm ray of light sweeps across town |
| Cats on the bridge | Look at them | They are playing a hand of bridge |
| Lonely whale | Stand still by the pond for five seconds | A whale's shadow glides under the water |
| Wind chimes | Ring the third tone, mǎ | A horse (马) trots past |
| Dumpling argument | Pick a side | They argue twice as hard, and both slip you a free dumpling |
| Blinking star | Click the star in the pond three times | A tiny rocket crosses the water |

With motion reduced, the whale’s shadow lies still in the middle of the pond and only comes and goes, because it comes to a visitor who is standing still. The bird, the horse and the rocket, which the visitor sets off, still move.

All seven are in the game. The count sits under the town’s name. What a secret sets off is also said in words, in the message box or at the bottom of the screen. What has been found is kept between visits, and **Start over** clears it. A touched lantern keeps its light.

## Still open

- Whether cormorant fishing replaces Greedy Koi.
- What visitors should remember about the owner.

Until changed, the build uses these choices: Lantern Merge is made first, feeding the Big Guest brings the festival, and day and night switch by ringing the temple bell or pressing N.

The scripts that draw the town's art are in `tools/art/`. The mock-up is not in this repository. It is in the project's shared files, in `design-samples/5-lantern-town/`.
