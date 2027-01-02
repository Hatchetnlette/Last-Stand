# Last Stand

A RuneScape-flavored horde-survivor mobile web game.

Current version: Prototype 0.19f (file split of 0.19e5, no gameplay change) on the main link. Includes take-home boss drops and the Boots speed fix.
Main link moved from Prototype 0.18c2 to Prototype 0.19f. 0.18c2 saves (key `laststand_save_v3`) are left untouched but not loaded; 0.19f uses `laststand_save_v4`.
Test build: Prototype 0.19h at https://hatchetnlette.github.io/Last-Stand/test/
0.11b (test link): retro synthesized sound effects with a Sound toggle and volume slider.
0.11c (test link): Penance horn clears wave enemies and runs its own separate swarm; waves resume after.
0.11d (test link): thralls grow tougher over a run; leave/drop items now stay on the ground
0.11e (test link): in-run level-up cards no longer copy each other; class cards get unique effects
0.12a (test link): live DPS meter, hitsplat damage numbers, next-threat goal text, minimap, clearer spell shapes
Test link 0.12b: fixes freeze/stuck end screen after a dragon kill (death now resolves before level-up; new run fully resets).
Test link 0.12c: item bonuses (crit/prayer/cleave) now come off when unequipped; chest banners always match the loot.
Test link: 0.13b - XP orb/coin merging, rare magnet drop, late-game scaling and freeze fix (0.13a), food as wearable passive gear, bag item info on tap and in the pause menu, small late minimum-damage floor.
Test link: 0.14a - Extraction Shrine + half-coins on death
Test link: 0.15b - level-up attacks (axes, chinchompa, aura) + balance tweaks
Test link: Prototype 0.16a (Hobgoblin Charger, Dark Wizard, Obor mini boss packs, aura hint, damage buffs)
Test link: Prototype 0.17a (one signature attack per class at level 5, shared pool removed, boss arrow fix)
0.17b (test): Hunter main attack buff, Magic trim, Firemaker burn trail, slightly harder early game.
0.18a (test): developer tools (?debug=1 overlay, run seeds, DPS lab), save hardening, error reporting; no balance change.
0.18b (test): extraction milestones + 5:00 Retreat shrine, bank/risk goal box, late-game pressure scaling, healing budget rework + Melee Planted anti-AFK, Slayer darts fix.
0.18c test: earned AFK (Fortitude from permanent progress, Weary/Swarmed stand-still rules from 20:00, AFK record).
0.18c2 main: stat caps, percentage health cards, Spoils for maxed cards (includes everything from 0.12 to 0.18c).
Test link: 0.18d (Phase 1 evolutions + fusions)
Test link: 0.19a (three classes + ability pool)
Test link: 0.19a2 (discarded items deleted instantly)
0.19b on test: class rules (Momentum, Sweet spot, Crowd surge) + 9 favoured-ability twists.
0.19b1 on test: run passives batch 1 (Slayer contract, Cursed totem, Agility, Vengeance) as a bonus 4th level-up card.
0.19b2 on test: 3-branch mastery trees (Signature / Abilities / Footwork, pick-one-of-two tiers, 20/45/90 renown, skill gates 3/10/20) + health-per-kill upgrades now give regen.
0.19b3 on test: Common/Rare/Epic tiers on the 9 generic stat cards + uncapped, instant Luck run passive (each pick adds more: 5, 6, 7 ...; Luck card has its own tier; slowing returns).
0.19b4 on test: stingier, punchier card tiers (85/12.5/2.5 Common/Rare/Epic, x0.80/x1.40/x2.40), Luck affects level-up cards only, no Epics in the first 2 level-ups.
0.19d on test (`test/index.html`): timed pick-1-of-3 chests (first at 2:00 then every 150±20s, off-screen spawn with arrow, max 3 waiting with oldest crumbling), royal/dragon chests also pick 1 of 3, Hunter unlock moved to 6:00.
0.19d2 on test (`test/index.html`): timed 30s buffs removed from timed and royal chests; buffs now spawn on the map halfway between chests, skipping every other gap, starting after Chest #1 around 3:15, max 2 waiting, violet disc with icon and smaller violet off-screen pointer.
0.19e on test (`test/index.html`): RuneScape-inspired in-run events — Fallen Star, Wilderness Obelisk, no-wipe Penance Horn Option A — plus Start-menu Timed chests On/Off toggle.
Prototype 0.19e2 on test (`test/index.html` / https://hatchetnlette.github.io/Last-Stand/test/): each skill tree fork side requires its own renown purchase — own both sides, equip 1 between runs, 100% full refund on Reset tree, zero-loss save migration — plus all 0.19e RuneScape-inspired events and Timed chests toggle.
Prototype 0.19e3 on test (`test/index.html` / https://hatchetnlette.github.io/Last-Stand/test/): Barbarian Fury Option A drawback rework — all outside healing (passive regen, food gear, lobsters, potions, Consecrated ground, Phoenix) is halved once with zero double-halving while Fury's own under-30% on-hit leech stays full 2 HP, stale chest wording removed — plus all 0.19e2 separate fork-side purchases and 0.19e RuneScape-inspired events.
Prototype 0.19e4 on test (`test/index.html` / https://hatchetnlette.github.io/Last-Stand/test/): Shop Boots speed stacks with in-run speed: shop Boots sit outside the in-run +40% speed cap, Fleet-footed stacks on top of shop Boots, and the "Speed maxed" text checks in-run speed only.
Prototype 0.19e5 on test (`test/index.html` / https://hatchetnlette.github.io/Last-Stand/test/): take-home boss drops: each dragon also drops one marked unique that can be worn this run, is lost on death, and goes to the stash on extract; one stash item can be worn before the next run at half strength.
Prototype 0.19f on main and test (https://hatchetnlette.github.io/Last-Stand/ and https://hatchetnlette.github.io/Last-Stand/test/): file split of 0.19e5, no gameplay change. Includes take-home boss drops and the Boots speed fix. Main moved from 0.18c2 to 0.19f. 0.18c2 saves (key `laststand_save_v3`) are left untouched but not loaded; 0.19f uses `laststand_save_v4`.
Prototype 0.19h on test (`test/index.html` / https://hatchetnlette.github.io/Last-Stand/test/): 0.19g enemy scaling (a 3.5% minimum hit and steeper scaling after 10:00), plus Shield block cooldown 12s and the new Ironjaw Guard-breaker enemy after 10:00. Main stays Prototype 0.19f.
Last checked: 2026-11-06 14:08 America/Chicago

Play it at https://hatchetnlette.github.io/Last-Stand/ (main link `index.html`: Prototype 0.19f)
Test it at https://hatchetnlette.github.io/Last-Stand/test/ (test link `test/index.html`: Prototype 0.19h)
