# Design guide

This is the baseline look for every screen on the site: a nostalgic 16-bit RPG at dusk. It comes from two samples, Lantern Town and the Blossom Road route screen. Keep the shared rules and adjust the rest to each screen and scenario. For now the site keeps both places, each with its own season.

Contents: [reference screens](#reference-screens), [principles](#principles), [colour](#colour), [pixel art](#pixel-art-rules), [characters](#characters-and-creatures), [windows](#windows), [type](#type), [spacing](#spacing-and-layout), [motion and voice](#motion-and-voice), [information page](#information-page), [adapting](#adapting-to-a-screen-or-scenario), [sources](#source-files), [open questions](#still-open).

## Reference screens

Names, dialogue and items in these screens are placeholders.

**Blossom Road:** outdoor route, spring evening.

![Blossom Road route screen: a shrine gate, thatched farmhouse, rice paddies, blossom trees and a stream](images/blossom-road.png)

**Lantern Town:** outdoor town, autumn evening.

![Lantern Town screen: a temple, inn and item shop above a canal at sunset](images/lantern-town.png)

**Temple hall:** indoor story moment with a choice.

![Temple hall screen: stained glass, pillars, a floating crystal and three travellers](images/temple-hall.png)

## Principles

- **The world is pixel art. The interface is clean windows.** Scenes are chunky pixels. Panels are smooth, rounded blue boxes with a pixel typeface.
- **Warm light, violet shade.** Lit windows and lanterns sit against cool evening shadow.
- **The scene is the hero.** It fills the screen, and panels stay at the edges until needed.
- **One place, one mood.** Each screen has a name, a season or time, and a few clear landmarks.
- **Calm motion.** Small, stepped movements, as on an old console.

## Colour

Colour sets the time of day: saturated but soft, warm where there is life, violet where there is shade.

- **Sky** runs violet at the top, through rose, to peach at the horizon, with a pale yellow sun.
- **Ground** is a muted olive green. Paths and plazas are warm tan, so walkable ground reads at once.
- **Water** is dusk blue or violet with pink and peach glints.
- **Warm light** is yellow-orange. It marks windows, lanterns and doorways you can enter or use.
- **Shadows** are violet or plum, not grey or black.
- **Red** marks crossings and landmarks: bridges and gates.
- **Roofs** give each building its identity: teal temple, red inn, blue shop, straw thatch farmhouse.
- **Season** sets the foliage and what drifts in the air: autumn leaves in the town, blossom petals on the route.
- **Indoors** turns dim violet, with pools of candle light and one cool focal light.

### Interface colours (fixed on every screen)

| Role | Colour |
| --- | --- |
| Window fill, top to bottom | `#3550b8` to `#141c56` |
| Window border | `#f4efd8` |
| Outer ring | `#191240` |
| Inner ring | `#8292dc` |
| Text | `#ffffff` with shadow `#0b0a2c` |
| Accent: subtitles, names, money | `#ffe39a` |
| Dim behind a pop-up | `rgba(16,8,40,0.5)` |

White text on the window has a contrast of 7:1 or better, and the accent 5.6:1 or better.

### Scene colours (swap by screen)

| Role | Lantern Town (autumn) | Blossom Road (spring) |
| --- | --- | --- |
| Sky, top to horizon | `#4a3c86` `#a4568c` `#ee8a66` `#ffd282` | `#5a3a7c` `#d0648c` `#ffb474` |
| Sun | `#fff0b0` | `#ffe8a8` |
| Distant land | `#7a5288` `#56406c` `#3c3654` | `#6c4a84` `#4c5c58`, snow `#f4e4f4` |
| Grass and flecks | `#7ca04c`, `#6c9044` `#94b45c` `#a4c264` | `#8aa24c`, `#7c9444` `#9cb056` `#a8b45c` |
| Path | `#b89478`, stones `#d8b896` `#e2c6a2` | `#d8b884`, edge `#a8885c` |
| Water | `#d87870` `#a86488` `#6a5a98` `#484a88` | `#3c5c9c`, glints `#6c8cc8` `#e89cb0` |
| Outline | `#2a1c30` | `#24182e` |
| Wood | `#6a4030` `#a87048` `#c89068` | `#5c3424` `#a87848` `#e0b078` |
| Warm light | `#ffd068` `#ffe090` | `#ffd868` |
| Red accent | `#c84838` `#f07858` | `#c43c34` `#a82c2c` |
| Main foliage, dark to light | `#a84c2c` `#d87030` `#f09c38` `#ffd064` | `#b8507c` `#e47aa4` `#f8a6c2` `#ffd9e6` |
| Other foliage | Red `#b84040`, gold `#dca838`, pine `#38684c` | Green `#3c5c40` `#52784a` `#6c9454` `#94b868` |
| Drifting or fallen | `#f09c38` `#e06048` `#ffd064` | `#ffc8da` `#f8a0bc` `#ffe4ec` |
| Evening wash | Multiply, fading to `#e5beca` at the bottom | Faint coral `#ff7c80` (6%), plum `#3c1c60` (11%) along the bottom |

### Indoor colours (temple hall)

| Role | Colours |
| --- | --- |
| Walls and floor | `#3c3060` `#443668` `#584878` `#5e4e80` |
| Stone furniture and pillars | `#8c7cb0` `#9c8cc0` `#d0c4ec` |
| Carpet and trim | `#a02c44`, `#e8b050` |
| Darkness | `#0c0828` |
| Candle light | `#ffb850` |
| Focal light (crystal) | `#58c8f8` `#90e8ff` `#d8faff` |

## Pixel art rules

Draw small and scale up: a 480 × 300 canvas shown at ×3 (1440 × 900), with nearest-neighbour scaling. One art pixel is 3 screen pixels.

- **Outlines** are 1 art px in dark plum, never pure black. The route's foliage and companion use dark green or teal, such as `#1f4434`.
- **Shading** uses 3 or 4 flat tones per material: base, light edge, dark underside, outline.
- **No anti-aliasing.** Blend a sky with ordered dithering, not a smooth gradient.
- **Texture** comes from small flecks: 2 × 1 px grass blades, stone tints, water ripples, fallen leaves or petals.
- **Depth** comes from a layered background: sky, distant land, tree line, then the playable ground.
- **Buildings** show a front wall and a sloped roof with tile or thatch lines and a lighter ridge.
- **Trees** are round, overlapping clumps in three tones with a short trunk.
- **Shadows** sit under objects. In the town, long ones also fall to the right.
- **Light effects** are the one soft exception: layered translucent glows, light beams and stepped darkness.

## Characters and creatures

Characters are short and chunky with big heads, readable at a glance.

| Element | Rule |
| --- | --- |
| Person frame | 16 × 25 art px, shown at 48 × 75 |
| Views | Four directions, two walk frames |
| Outline, skin, cheeks | `#2a1c2e`, `#f4c7a1`, `#ee9d90` |
| Identity | One hair or shirt colour plus one item: cape, pointed hat, helm, straw hat |
| Companion creature | Person-sized frame, smaller body, round, with one leaf-like or glowing feature |
| Creature portrait | 48 × 48 art px at ×4. Big white eyes, pink cheeks, a soft shadow below |
| Tall grass | Covers the lower 24 screen px of anyone walking through it |

## Windows

All interface sits in one window style: a deep blue gradient, a cream border and a double ring.

```css
background: linear-gradient(180deg, #3550b8 0%, #141c56 100%);
border: 4px solid #f4efd8;
border-radius: 12px;
box-shadow: 0 0 0 4px #191240, inset 0 0 0 3px #8292dc,
            0 10px 24px rgba(10,5,30,0.4);
color: #fff;
text-shadow: 2px 2px 0 #0b0a2c;
box-sizing: border-box;
```

**Menus and buttons:** text only, with no fill or border of their own inside a window. A ▶ cursor appears to the left on hover or keyboard focus. A button on its own uses the window style.

**Message box:** one or two sentences, typed out, with a blinking ▼ at the bottom right. The whole box is the Next button.

## Type

The typeface is [DotGothic16](https://fonts.google.com/specimen/DotGothic16), with monospace as the fallback. It is used for everything, in one weight.

| Text role | Size (screen px) | Line height | Colour |
| --- | --- | --- | --- |
| Place or screen name | 32–34 | 1.1 | White |
| Choices | 30 | | White |
| Body, dialogue, menu | 28 | 1.5 | White |
| Back and action buttons | 26–28 | | White |
| Status and lists | 24 | 1.5 | White |
| Subtitle under a name | 20 | | Accent |

These are the sizes for game screens. The information page uses [its own, smaller scale](#information-page).

**Language coverage:** DotGothic16 covers Japanese, including all JIS X 0208 kanji. It does not cover enough Chinese: about 64% of the most common Simplified characters (GB2312 level 1) and 83% of the most common Traditional ones (Big5 level 1). Chinese needs a second font. Checked on 22 December 2026 against version 5.3.2 of the `@fontsource/dotgothic16` package. For now, the information page's two Chinese greetings, 你好 and 哈囉, use four characters cut from [Unifont](../src/assets/fonts/README.txt), which is drawn on the same 16-dot grid.

**Japanese line breaks:** a line breaks only at the end of a phrase, never inside a word. Only Chromium can do that by itself, so the build marks the places with [BudouX](https://github.com/google/budoux) in every text of the content files (`src/lib/phrases.ts`), and `theme.css` keeps the rest whole. In a finished page the marks become `<wbr>`, and titles and what a screen reader takes from an attribute lose them (`src/lib/marks.ts`). The game’s script shows a marked line with `setLine`. A phrase with punctuation inside it, such as くせに！」, gets an element of its own, because Safari’s engine would break there. An English name inside brackets may still break at its spaces. If BudouX splits a word, add the word to the list in `phrases.ts`.

## Spacing and layout

Everything keeps a 24 px margin from the screen edge. All sizes here are screen px on the 1440 × 900 screen.

| Spacing | Value |
| --- | --- |
| Screen margin | 24 |
| Padding, menu window | 10 top and bottom, 16 sides |
| Padding, information window | 14 top and bottom, 22 sides |
| Padding, message box | 18 top and bottom, 30 sides |
| Menu row | At least 46 tall, 8 between cursor and label |
| Column gap in status lists | 12 |
| Border, corner radius, outer ring | 4, 12, 4 |

| Zone | What goes there | Size |
| --- | --- | --- |
| Top left | Screen name and subtitle, or a back button | 320–340 wide |
| Top right | Commands, or status | 180 wide for commands, 420 for status |
| Centre | The play area. Keep the main landmark and the character clear | |
| Bottom centre | Message box | 1040 wide, 140–148 tall |
| Above the message box, right | Yes / No choice | 200 wide |
| Middle | Pop-up over a dimmed scene | 1040 × 420 |

## Motion and voice

Motion is small and regular, and the writing is short and warm.

| Motion | Behaviour |
| --- | --- |
| Walking | One 24 px step every 85 ms |
| Typed text | 2 characters every 28 ms |
| ▼ arrow | Blinks every 0.9 s |
| Floating object | Rises 18 px over 1.6 s, then back |
| Flickering light | Opacity 0.5 to 1 over 1.4 s, then back |
| Drifting petals | A few dozen 9 × 6 specks, 9–17 s to cross the screen |
| Big moment | One short full-screen flash |
| Reduced motion | All of the above stops, and text appears at once |

In the game:

- Write in the present tense, to the visitor: "You arrive in Lantern Town on the afternoon of the lantern festival."
- Give speakers a name and quotes: Farmer: "Evening!"
- Keep commands to one or two words: Talk, Check, Give snack.

## Information page

A simple, normal website laid over the game's art. It is laid out as a text column on the left, the town in view on the right, and a window and a hero that respond to scrolling. The town itself scrolls with the page.

### Desktop (1440 × 900)

| Part | Position and size | Behaviour |
| --- | --- | --- |
| Scene | One tall picture, 480 × 1000 art px, shifted 222 px right so the road stays clear of the column | Starts on the sky and the temple. The view follows the hero down the town. |
| Dim layer | Over the whole scene, `rgba(16,8,40,0.45)` | |
| Text column | 672 wide, 28 from the left edge | Scrolls |
| Menu window | 196 wide, top right | Section links with ▶ on the current one, the EN / 日本語 toggle and a link to the game, as large as the others, in gold with a pixel game controller |
| Section window | 420 wide, bottom right | A title, a 126 × 56 art px picture and a one-line caption, all changing with the section |
| Hero | On the road, alone, with no companions | Walks only while the page scrolls, and stands beside each section's landmark when its heading reaches the top |

### The walk

The hero starts at the temple door. Down the road, each section has a landmark beside it, and the hero steps across to face it.

| Section | Landmark |
| --- | --- |
| About | A welcome board with four speech bubbles |
| Experience | The first market stall |
| Awards | A market stall with a trophy and coins |
| Activities | A festival stage |
| Projects | A workshop with a cog, code on a screen and stacked program blocks |
| AFS | A globe and flags |
| Background | A crossroads with a signpost and a map of a route |
| Hobbies | A noodle stall, a telescope under a flying saucer, and suitcases |
| Contact | The post office and its red postbox |

The section ids in the code do not all match their titles: `business` is Awards, `tech` is Projects and `beyond` is Hobbies.

The road ends at a gate, with forest beyond. Landmarks stay within art columns 185 to 295, which the column and menu leave clear on a small laptop. The picture is drawn by [`tools/art/info_town.py`](../tools/art/info_town.py), and the places the hero stops are in `src/lib/walk.ts`; move the two together.

### Column structure

1. **Header window:** the hero sprite, the owner's name in English and Japanese, one line about the owner, and buttons for Email, LinkedIn and GitHub.
2. **Section panels**, in this order: About, Experience, Awards, Activities, Projects, AFS, Background, Hobbies, Contact.

A panel holds any of these: paragraphs, entries (a title, the months, a sentence or two and then their links) and rows (a term and its detail, which may be a link). Where a list follows a story, a thin `#8292dc` line separates them. On a phone, an entry's date sits under its title. A project that opens a [popup](#project-popups) is set apart as one button.

The header uses the window style. Section panels hold long text, so they are flat:

```css
background: #17205a;
border: 4px solid #f4efd8;
border-radius: 12px;
box-shadow: 0 0 0 4px #191240, 0 10px 24px rgba(10,5,30,0.4);
color: #fff;
box-sizing: border-box;
```

### Project popups

A project with more to show than a sentence opens a popup. Ringtype, the memory server and Code Climb do; the other projects stay as plain entries.

- **In the list:** the entry is one button, with a `#8292dc` frame that turns gold under the pointer. It holds the title and date, a small screenshot, the sentence and "See more ▶". Its links move into the popup.
- **The popup:** the window style, up to 760 wide, over a `rgba(16,8,40,0.6)` dim. From the top: the title and date with a Close command, the screenshot with an optional note under it, a few rows of a term and its detail, and the links.
- **Screenshots** are real ones, drawn smooth rather than as pixel art. Any personal data in them is made up. Ringtype’s is three of its phone screens side by side.
- **Closing:** Close, Escape, the browser's Back button or a click on the dim. The page stays where it was.
- **Address:** each has its own, such as `/#code-climb`, and opening it shows the popup. This works without scripts too.
- **Motion:** it rises in the same 0.24 s steps as the section window, and does not with reduced motion.

To give another project a popup, add `popup` to its entry in `src/content/info/en.yaml` and `ja.yaml`, and its screenshot to `src/assets/projects/`, named in `src/lib/popups.ts` and `src/components/projectPictures.ts`.

### Type and spacing

| Element | Desktop | Phone |
| --- | --- | --- |
| Name / name in Japanese | 44 / 24 | 34 / 20 |
| Lead line | 24 | 19 |
| Panel heading (accent, 2 px `#8292dc` rule below) | 26 | 22 |
| Body | 22 | 18 |
| Dates and detail | 20 | 17 |
| Panel padding (top and bottom, sides) | 22, 30 | 16, 16 |
| Gap between panels | 20 | 16 |

Sizes are in px. Body line height is 1.6, and secondary text is `#d5dbff`.

### Scroll behaviour

- A section becomes current when its top passes 35% of the way down the screen. A short section stays current while its heading is still on screen, so a menu link never lands on the next one. The last section becomes current at the bottom of the page.
- The section window pops in with a 0.24 s stepped rise.
- How far the hero has walked comes from the scroll position, not from a timer, so they stop when the reader stops and walk back up when the reader scrolls up. They rest at a landmark for a short stretch of scrolling either side of its section's top.
- The hero is kept 42% of the way down the screen, above the section window, and the town moves behind them.
- The page ends with enough room for the last section to reach the top too.
- With reduced motion, the window does not animate, and the hero and view jump from one landmark to the next.

### Other screen sizes

| Screen | Change |
| --- | --- |
| Desktop under 1400 wide or 850 tall | The section window narrows to 294, with its picture at x2 |
| Desktop under 900 tall | The menu rows are tighter, and tighter again under 700 |
| Desktop under 740 tall | The section window drops its caption |
| Under 1180 wide or 640 tall | The phone layout. From 600 wide it uses the desktop type sizes, in a centred column. Where the game can be played, a gold Game link sits at the top beside the language toggle. |

The scene grows in half-pixel steps until it covers the screen's height, and mirrored copies fill the sides.

### Phone (390 wide)

One column with 14 px side margins: language toggle, header, a small wrapping menu (About, Experience, Projects, Contact), the section panels with each picture inside its panel, then the "Play the game" button, which opens the game page. Where the game page would only show its card for small screens, the button says that the game is made for a laptop. There is no side window and no walking, and the town stays still behind the column.

### Content rules

- No photo of the owner. Pictures are pixel art.
- Writing is concise and to the point, never wordy or AI-sounding. It sounds like a university student, not a CV.
- The tone is the same in every section. In English, entries start with the action and the stories above them are in the first person, in American spelling.
- A contact is shown as its full address and is a link. A project links to where it can be tried and to its code, from its popup if it has one. GitHub and LinkedIn links open in a new tab.
- Anything important goes in the column, because people skim and phones have no side window.
- No phone number anywhere on the site.

## Adapting to a screen or scenario

These are suggestions for screens the samples do not cover. Change them freely.

| Scenario | Keep | Change |
| --- | --- | --- |
| Outdoor exploring | Window zones, outlines, layered background | Season palette, time of day, landmarks |
| Indoor or story moment | Windows and type | Dim violet room, one cool focal light, back button top left. The town’s rooms are in [interiors](interiors.md). |
| Conversation | The scene stays bright | Only the message box appears |
| Choice | Message box | Add a small window above it, on the right |
| Highlight, such as one project | Dim layer and centre pop-up | Picture at the top, one line of text, up to three actions. The information page's [project popups](#project-popups) say more. |
| Phone game screen | Colours, windows, art style | Not designed yet. Try stacked windows, a full-width message box and a 12 px margin |

## Source files

The information page art is in `src/assets/art/`, and its town is drawn by `tools/art/info_town.py`. The game's art is in `src/assets/game/`, drawn by the scripts in `tools/art/`.

## Still open

- Which font Chinese text will use.
