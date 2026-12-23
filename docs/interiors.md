# Lantern Town interiors

Six buildings in [Lantern Town](town.md) can be entered. This is what each room holds, who is there and what they say. The rooms follow the [design guide](design-guide.md).

Contents: [temple hall](#temple-hall), [inn](#inn), [item shop](#item-shop), [teahouse](#teahouse), [farmhouse](#farmhouse), [firework workshop](#firework-workshop), [room rules](#room-rules), [how they are built](#how-they-are-built).

It is the afternoon of the lantern festival, and every building is in the middle of getting ready. By night the work is done, and each room shows what was left behind.

| Room | Town plan | Way in |
| --- | --- | --- |
| Temple hall | 1 | The temple door |
| Inn | 5 | The inn door |
| Item shop | 6 | The shop door |
| Teahouse | 8 | The teahouse door |
| Farmhouse | 13 | The farmhouse door |
| Firework workshop | 3 | The two doors under the rooftop deck |

## Room rules

- **One room, one screen.** 480 × 300 art px at ×3, seen from above like the town. The visitor comes in by the door at the bottom and leaves the same way. A window smaller than the room shows part of it and follows the visitor.
- **In and out.** At a door in town, press Enter or click it, or walk up into it. To leave, walk down through the doorway, use **Go outside** or press Escape. The town stays in view until the room’s picture is ready, and what is said on coming in waits for it.
- **Nothing in the way.** If the message box would cover the thing being read of, the view moves up. The bubble that says what Enter does keeps clear of the windows in the corners and of the top of the screen.
- **Layout.** A back wall across the top, side walls, the floor below. The room’s name and the way out sit top left, commands top right, dialogue along the bottom, so nothing important goes in those places.
- **A few things to check.** Each room has five to seven spots, with no score and nothing to win. A visit takes under a minute.
- **Indoors is a little violet**, even by day. Each room has warm pools from its lamps and one cool light from a window, the river, water or the sky.
- **Day and night follow the town.** The day’s colour is multiplied by `(228, 214, 236)` and the night’s by `(104, 96, 168)`; lamps add warm pools on top, and flames, paper and windows are drawn again at full colour.
- **The words.** No name of the owner appears. In Japanese a lantern is always 提灯.

In the tables, **Box** is the spot’s `x, y, width, height` in art px.

## Temple hall

**お寺の本堂.** The oldest building in town. It keeps the Great Lantern, which is lit only on festival night. The lantern has four faces, one for each game, and each stamp you win lights one. With all four, it rises. The festival itself begins when the [Big Guest is fed](stall.md).

- **Who is here:** A young novice, sweeping and polishing. The monk is outside at the lantern table.
- **By night:** The novice has gone to see the lights. The broom waits by the door and the candles burn on.

| Day | Night |
| --- | --- |
| ![Temple hall by day](images/interiors/temple-day.png) | ![Temple hall by night](images/interiors/temple-night.png) |

The Great Lantern lights one face for each stamp: Lantern Merge, One-Spark Fireworks, Greedy Koi, then Wish Lanterns from left to right. With all four it rises. It shows at a glance which stamps are still to win.

![The Great Lantern with no stamps to four stamps](images/interiors/great-lantern.png)

The temple bell hangs here. Ringing it turns day into night, or night into day.

| Spot | When | Box | English | Japanese |
| --- | --- | --- | --- | --- |
| On entry | Day | | The hall is cool and still. Above the steps hangs the Great Lantern. | 本堂はひんやりと静まり返っています。壇の上には大提灯が下がっています。 |
| On entry | Night | | Candlelight fills the empty hall. The Great Lantern hangs above the steps. | だれもいない本堂に、ろうそくの灯りが揺れています。壇の上には大提灯が下がっています。 |
| Great Lantern | 0 of 4 stamps | 214, 48, 52, 64 | The Great Lantern is dark. Its four faces wait, one for each game. | 大提灯はまだ暗いままです。四つの面は、スタンプをもらうたびに一つずつ灯るようです。 |
| Great Lantern | 1 of 4 stamps | 214, 48, 52, 64 | One of the Great Lantern’s four faces is glowing. | 大提灯の四つの面のうち、一つが灯っています。 |
| Great Lantern | 2 of 4 stamps | 214, 48, 52, 64 | Two of the Great Lantern’s four faces are glowing. | 大提灯の四つの面のうち、二つが灯っています。 |
| Great Lantern | 3 of 4 stamps | 214, 48, 52, 64 | Three faces are glowing. Just one game to go. | 三つの面が灯りました。残る遊びは、あと一つです。 |
| Great Lantern | 4 of 4 stamps | 214, 48, 52, 64 | All four faces glow, and the Great Lantern floats. | 四つの面がすべて灯り、大提灯がふわりと浮かんでいます。 |
| Temple bell | Day, rings to night | 388, 120, 56, 64 | The bell rings. Night falls at once. | ゴーン。町はたちまち夜になりました。 |
| Temple bell | Night, rings to day | 388, 120, 56, 64 | The bell rings. Day returns to the town. | ゴーン。町に昼がもどってきました。 |
| Offering box | Both | 224, 140, 32, 24 | You drop in a coin and wish the town a fine night. | お賽銭を入れて、今夜の祭りがうまくいくよう手を合わせました。 |
| Spare lanterns | Both | 40, 126, 62, 46 | Spare lanterns for the monk’s table, stacked by size. | 和尚さんの台で使う予備の提灯が、大きさごとに積んであります。 |
| Novice | Day | 86, 184, 18, 28 | Novice: “I polished the Great Lantern myself! Please don’t tell the monk I used my sleeve.” | 小僧「大提灯は、ぼくが磨いたんです！　袖でふいたことは、和尚さまにはないしょですよ」 |
| Broom | Night | 260, 234, 24, 48 | A broom leans by the door. The novice has gone to see the lights. | 戸口にほうきが立てかけてあります。小僧さんは灯りを見に行ったようです。 |

## Inn

**宿屋.** A family inn that has taken festival guests for longer than anyone remembers. Tonight it is full of travellers from across the sea, and each signs the guest book in their own writing.

- **Who is here:** The innkeeper at the front desk. By night one guest is already asleep.
- **By night:** Lamps low, a sleeper in the middle bed, and the innkeeper speaking in a whisper.

| Day | Night |
| --- | --- |
| ![Inn by day](images/interiors/inn-day.png) | ![Inn by night](images/interiors/inn-night.png) |

| Spot | When | Box | English | Japanese |
| --- | --- | --- | --- | --- |
| On entry | Day | | The inn smells of fresh straw mats. Every key is off its hook. | 畳のいい香りがします。鍵掛けには、鍵が一本も残っていません。 |
| On entry | Night | | The lamps are turned low. Someone is already asleep. | 灯りは落とされています。もう眠っているお客さんがいます。 |
| Innkeeper | Day | 126, 100, 20, 26 | Innkeeper: “Every bed is taken tonight, I’m afraid. Stay for a cup of tea, at least.” | おかみ「あいにく今夜は満室でして。せめてお茶だけでも、いかがですか」 |
| Innkeeper | Night | 126, 100, 20, 26 | Innkeeper: “Shh. Someone came a very long way and is already asleep.” | おかみ「しーっ。遠くからいらしたお客さんが、もうお休みなんです」 |
| Guest book | Both | 150, 117, 30, 17 | The guest book holds names in four kinds of writing. The last line is still blank. | 宿帳には、いろいろな国の文字で名前が並んでいます。最後の一行は、まだ空いています。 |
| Telescope | Both | 250, 104, 44, 58 | A note by the telescope: “Tapped the star in the pond three times. Something flew!” | 望遠鏡のそばに走り書き。「池の星を三回つついたら、何かが飛んでいった！」 |
| Shoe rack | Both | 36, 142, 76, 50 | Straw sandals, tall boots, cloth shoes. Not everyone walked the same road here. | 草履に長靴に、布の靴。ここまでの道のりは、人それぞれのようです。 |
| Luggage | Day | 40, 208, 68, 40 | A trunk covered in ferry tags. Its owner is out looking at lanterns. | 船の荷札だらけのかばん。持ち主は、提灯を見に出かけたようです。 |
| Luggage | Night | 40, 208, 68, 40 | A trunk covered in ferry tags. Its owner is fast asleep. | 船の荷札だらけのかばん。持ち主は、ぐっすり眠っています。 |

## Item shop

**道具屋.** The shop sells paper lanterns, three for 10 G. Its keeper is a trader at heart: goods come by boat from three port towns, and the ledger records who bought what, and why.

- **Who is here:** The shopkeeper, behind the counter with the abacus.
- **By night:** The shelves are almost bare. The lanterns are all out in the streets.

| Day | Night |
| --- | --- |
| ![Item shop by day](images/interiors/shop-day.png) | ![Item shop by night](images/interiors/shop-night.png) |

| Spot | When | Box | English | Japanese |
| --- | --- | --- | --- | --- |
| On entry | Day | | Lanterns, jars and rope fill the shelves to the top. | 提灯に壺に縄。棚は上まで品物でいっぱいです。 |
| On entry | Night | | The shelves are almost empty. | 棚はほとんど空っぽです。 |
| Shopkeeper | Day | 226, 104, 20, 24 | Shopkeeper: “A hundred lanterns left. Sell them cheap now, or wait for dusk? What would you do?” | 店主「提灯が百個も残ってましてね。今のうちに安く売るか、日暮れまで待つか。お客さんならどうします？」 |
| Shopkeeper | Night | 226, 104, 20, 24 | Shopkeeper: “The moment the sun set, in they all came. Look, nearly sold out!” | 店主「日が落ちたとたん、大にぎわいでしたよ。ごらんのとおり、もう残りわずかです」 |
| Price board | Both | 42, 46, 68, 42 | “Paper lanterns, three for 10 G.” The ink is still wet. | 「提灯　三つ10G」。墨がまだ乾いていません。 |
| Trade map | Both | 328, 30, 64, 58 | Three ports are marked on the map. Red thread ties each of them to this town. | 地図の三つの港には印があり、どれも赤い糸でこの町と結ばれています。 |
| Ledger | Both | 256, 118, 30, 18 | The ledger notes who bought what, and why. One line reads: “likes the round ones”. | 帳面には、誰が何を買ったかだけでなく、その理由まで書いてあります。ある行には「丸いのがお好き」。 |
| Crates | Both | 362, 142, 74, 60 | Crates fresh off the boats, each stamped with its port’s mark. | 船から降ろしたばかりの木箱。それぞれに港の印が押してあります。 |
| Glass floats | Both | 120, 46, 44, 38 | Blue glass floats turn slowly in the window. | 窓辺で、青いガラスの浮き玉がゆっくり回っています。 |

By day the shopkeeper’s question offers two answers:

| Answer | In Japanese | Reply | Reply in Japanese |
| --- | --- | --- | --- |
| Sell now | 今のうちに売る | Shopkeeper: “Sensible. Coins in hand. I’ll keep a few back for dusk.” | 店主「手堅いですね。では、日暮れの分を少しだけ取っておきましょう」 |
| Wait for dusk | 日暮れまで待つ | Shopkeeper: “Once it’s dark, everyone wants one. You know your customers.” | 店主「暗くなれば、みんな欲しくなる。お客さん、商売が分かってますね」 |

## Teahouse

**茶屋.** The oldest place to sit in town. The tea master roasts leaves over charcoal, so the whole street smells of it. People bring their quarrels here to cool over a pot, and after closing the cats come in to play cards.

- **Who is here:** The tea master by the hearth. At night she dozes and the cats take the table.
- **By night:** Four cats at the card table and one sleeping tea master.

| Day | Night |
| --- | --- |
| ![Teahouse by day](images/interiors/teahouse-day.png) | ![Teahouse by night](images/interiors/teahouse-night.png) |

| Spot | When | Box | English | Japanese |
| --- | --- | --- | --- | --- |
| On entry | Day | | Warm mats and the smell of roasted tea. | 畳はぽかぽか。ほうじ茶の香りがします。 |
| On entry | Night | | The shop is closed, but the door was never locked. | 店じまいのあとですが、鍵はかかっていませんでした。 |
| Tea master | Day | 182, 164, 20, 28 | Tea master: “Stuck on something? Drink first. A rushed answer comes out bitter.” | 茶屋の主「考えごとがあるなら、まず一服。急いで出した答えは、渋くなるものですよ」 |
| Tea master | Night | 182, 200, 22, 30 | The tea master is fast asleep. The cats pretend not to notice. | 茶屋の主はぐっすり眠っています。猫たちは知らんぷりです。 |
| Scroll | Both | 264, 24, 40, 72 | The scroll reads 箸, 橋, 端: chopsticks, bridge, edge. All are “hashi”. Only the pitch tells them apart. | 掛け軸には「箸・橋・端」。どれも読みは「はし」。聞き分ける手がかりは、音の高低です。 |
| Kettle | Both | 228, 148, 30, 34 | The iron kettle hisses. The roasted tea is nearly ready. | 鉄瓶がしゅんしゅん鳴っています。ほうじ茶がもうすぐ入りそうです。 |
| Go board | Both | 78, 164, 60, 40 | A game of go, left halfway. Black has been thinking for a very long time. | 打ちかけの碁盤。黒番は、ずいぶん長いこと考えているようです。 |
| Card table | Day | 360, 192, 30, 44 | A bridge score sheet, signed with four paw prints. | ブリッジの得点表。署名の代わりに、肉球の跡が四つあります。 |
| Card table | Night | 360, 192, 30, 44 | White cat: “Two hearts.” | 白猫「ツー・ハート」 |
| Card table | Night | 360, 192, 30, 44 | Black cat: “Meow. Pass.” | 黒猫「にゃあ。パス」 |

## Farmhouse

**農家.** The family here grows the cabbages and folds the dumplings for both stalls in the market, and will not take a side between steamed and fried.

- **Who is here:** Grandmother, beside the hearth. A child has left a stair of blocks.
- **By night:** Grandmother has gone to see the lanterns, leaving a note by the pot and a cat on watch.

| Day | Night |
| --- | --- |
| ![Farmhouse by day](images/interiors/farmhouse-day.png) | ![Farmhouse by night](images/interiors/farmhouse-night.png) |

| Spot | When | Box | English | Japanese |
| --- | --- | --- | --- | --- |
| On entry | Day | | Something good is simmering. | ぐつぐつと、おいしそうな音がします。 |
| On entry | Night | | The pot is still warm. | 鍋はまだ温かいままです。 |
| Grandmother | Day | 242, 190, 20, 28 | Grandmother: “Steamed or fried, it’s my cabbage inside. I take no side.” | おばあさん「蒸そうが焼こうが、中身はうちの畑の野菜だよ。どっちの味方もしないさ」 |
| Note | Night | 302, 186, 20, 16 | A note by the pot: “Gone to see the lanterns. Help yourself.” | 鍋のそばに書き置き。「提灯を見に行ってくるよ。遠慮しないでお食べ」 |
| Cat | Night | 242, 176, 20, 18 | The cat is guarding the pot. Very seriously. With its eyes shut. | 猫が鍋の番をしています。目はつぶっていますが。 |
| Dumpling tray | Both | 338, 194, 76, 34 | Rows of dumplings, not yet steamed or fried. Here they are still friends. | 蒸す前、焼く前の餃子がずらり。ここではまだ、けんかになりません。 |
| Blocks | Both | 382, 104, 58, 56 | Blocks stacked like a stair. A little wooden hero is halfway up. | 積み木の階段です。小さな木の勇者が、途中まで登っています。 |
| Persimmons | Both | 122, 34, 68, 50 | Persimmons drying on strings. They will be sweet by winter. | 吊るし柿が並んでいます。冬には甘くなりそうです。 |
| Water jar | Both | 42, 176, 36, 48 | The water in the jar is perfectly still. | かめの水は、しんと静まっています。 |

## Firework workshop

**花火工房.** Under the rooftop deck, three old houses are knocked through into one long workshop, which is why it has two front doors. The firework maker’s family rolls shells here all year and fires them from the roof on one night.

- **Who is here:** The apprentice at the bench. The firework maker is up on the roof.
- **By night:** Nobody is left. The boots are gone and the first burst shows through the hatch.

| Day | Night |
| --- | --- |
| ![Firework workshop by day](images/interiors/workshop-day.png) | ![Firework workshop by night](images/interiors/workshop-night.png) |

| Spot | When | Box | English | Japanese |
| --- | --- | --- | --- | --- |
| On entry | Day | | Shells dry on their racks. Nothing in here is allowed to burn. | 棚には花火玉がずらり。ここは火気厳禁です。 |
| On entry | Night | | The workshop is empty. Something booms overhead. | 工房はもぬけの殻。頭の上で、どーんと音がしました。 |
| Apprentice | Day | 220, 116, 20, 24 | Apprentice: “Get one link wrong and the sky stays dark. So I check it again and again.” | 弟子「順番をひとつ間違えるだけで、空は真っ暗なままなんです。だから何度も確かめるんですよ」 |
| Chalk plan | Both | 150, 30, 150, 66 | A chalk plan of circles and arrows. One spark at the start, and everything else follows. | 黒板には丸と矢印の設計図。火をつけるのは最初の一つだけ。あとは順に伝わっていきます。 |
| Notebook | Both | 256, 130, 32, 20 | Test notes. “No. 1: too loud. No. 14: too green. No. 30: just right.” | 試し打ちの記録。「一回目、音が大きすぎ。十四回目、緑が濃すぎ。三十回目、よし！」 |
| Shell racks | Both | 40, 100, 84, 90 | Round shells of every size. Each one has its own place in the plan. | 大小の花火玉。一つ一つに、出番が決まっています。 |
| Ladder | Day | 322, 18, 48, 96 | A ladder to the roof deck. A pair of boots waits beside it. | 屋根の上へ続くはしごです。そばに長靴がそろえてあります。 |
| Ladder | Night | 322, 18, 48, 96 | Through the hatch, a burst of gold. Everyone is up on the roof. | はしごの先の天窓に、金色の花火がぱっとひらきました。みんな屋根の上にいるようです。 |
| Water and sand | Both | 412, 212, 44, 30 | Water and sand beside every post. No flames in here. | どの柱のそばにも、水と砂が置いてあります。 |

## How they are built

- `tools/art/rooms.py`, with its helpers in `room_kit.py`, draws each room's floor and standing objects, by day and by night, into `src/assets/game/room-<name>.png`, and writes `src/game/data/rooms.json`: the doors, spots, solid areas and lamps. Run it after `build.py`. A room's picture is fetched the first time it is entered.
- The people and cats indoors are drawn into their room's sheet as standing sprites, so `chars.png` is unchanged.
- The words are under `rooms:` in `src/content/game/en.yaml` and `ja.yaml`. A missing line fails the build.
- The rules are in `src/game/logic/rooms.ts`, the drawing in `src/game/scenes/room.ts` and the way in and out in `src/game/indoors.ts`.
- The pictures above are whole scenes drawn for the design.
