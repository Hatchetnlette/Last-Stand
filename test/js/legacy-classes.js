undefined/* Hidden class mastery trees (v1). Kept for ?legacy=1 and later subclasses. */
const LEGACY_TREES = {
  fisher: { name: 'Fisher', icon: '🎣', skill: 'Fishing', branches: [
    { id: 'harp', name: 'Harpoon', icon: '🪝', blurb: 'Big single hits. Reel them in.', nodes: [
      ['harp1', 'Barbed tip', '🪝', '+12% harpoon damage.', p => p.damage = Math.round(p.damage * 1.12)],
      ['harp2', 'Strong arm', '💪', 'Attack 10% faster.', p => p.rm2 /= 1.10],
      ['harp3', 'Reel', '🎣', '30% chance on hit to yank the enemy 45px toward you (not the dragon).'],
      ['harp4', 'Barb-tail', '🦈', '+8% crit. Crits always reel.', p => p.crit += 0.08],
      ['harpC', 'Karambwan Spike', '☠', 'Every 4th hit is a power-slash for 220% damage that always reels. Vs elites, giants and the dragon it also bleeds for 2s.', null, '−15 px attack range.']] },
    { id: 'net', name: 'Big Net', icon: '🕸', blurb: 'Slow and root groups.', nodes: [
      ['net1', 'Wide mesh', '🕸', 'Cast Net radius 110 → 135px.'],
      ['net2', 'Tangled', '🧶', 'Cast Net slow 1.8s → 2.8s. Basic attacks apply 0.5s chill.'],
      ['net3', 'Anchor weights', '⚓', 'Enemies hit by Cast Net are rooted 0.75s (boss immune).'],
      ['net4', 'Haul', '📦', 'Cast Net cooldown 8s → 6.5s. A second pulse hits for 60% damage 0.35s later.', p => p.specialMax = 6.5],
      ['netC', 'Rare Fishing Spot', '✨', 'Cast Net becomes a 5.5s spot that pulses every 1s for 70% damage and slows anything inside. Only one at a time.', null, 'You cannot recast until the spot expires.']] },
    { id: 'cook', name: 'Cook', icon: '🍳', blurb: 'Lobsters keep you fighting.', nodes: [
      ['cook1', 'Fishy business', '🦞', '"Eat a lobster" heals 55 → 70. In levels 1–4, if you are below 75% HP, it is offered until you take it.'],
      ['cook2', "Chef's kiss", '💋', 'Lobster heals 70 → 90 and also grants +12 max HP. Card text notes (Chef\'s kiss).'],
      ['cook3', 'Shark bait', '🦈', '+20 max HP. After eating a lobster, +15% damage for 5s.', p => p.maxHp += 20],
      ['cook4', 'Gourmand', '🍽', 'Eating a lobster shortens Cast Net cooldown by 3s.'],
      ['cookC', 'Feast', '🧺', 'Every 28s you automatically eat a shark: heal 22 HP and gain +15% damage for 5s.', null, '−10% weapon damage (food coma).']] }
  ] },
  woodcutter: { name: 'Woodcutter', icon: '🪓', skill: 'Woodcutting', branches: [
    { id: 'cleave', name: 'Cleave', icon: '🪓', blurb: 'Wide axe arcs. Chip through the pack.', nodes: [
      ['cleave1', 'Wide cut', '〰', 'Cleave radius +16px and cleave hits deal 45% damage.', p => { p.sweep += 16; p.sweepMul = Math.max(p.sweepMul || 0, 0.45); }],
      ['cleave2', 'Lumberjack', '💪', '+12% axe damage.', p => p.damage = Math.round(p.damage * 1.12)],
      ['cleave3', 'Chip away', '🪵', '20% chance on hit to knock an enemy 40px (not the dragon).'],
      ['cleave4', 'Double chop', '🪓', '20% chance to immediately chop again for 60% damage.'],
      ['cleaveC', 'Dragon Axe Spec', '🐉', 'Every 5th attack is a 180% cleave wave out to 90px.', null, '−8% attack speed.']] },
    { id: 'woods', name: 'Timber', icon: '🌲', blurb: 'Drop trees that block the horde.', nodes: [
      ['woods1', 'Long fall', '🌲', 'Timber! line 140 → 175px.'],
      ['woods2', 'Solid oak', '🌳', 'Logs last 6s → 9s and are a little bigger.'],
      ['woods3', 'Splinters', '🪵', 'Enemies that bump a log take 20% weapon damage.'],
      ['woods4', 'Clear cut', '⏩', 'Timber! cooldown 8s → 6.5s.', p => p.specialMax = 6.5],
      ['woodsC', 'Deep Roots', '🌱', 'Logs also slow enemies by 30% within 50px.', null, '−6% move speed.']] },
    { id: 'forest', name: 'Forester', icon: '🌳', blurb: 'Tough as old oak.', nodes: [
      ['forest1', 'Hardy', '💪', '+20 max HP.', p => p.maxHp += 20],
      ['forest2', 'Bark skin', '🪵', '+6% armour.', p => p.armor = Math.min(armorCap(), p.armor + 0.06)],
      ['forest3', "Bird's nest", '🪺', '10% chance on kill for a small coin burst.'],
      ['forest4', 'Efficient', '⚡', '+8% attack speed.', p => p.rm2 /= 1.08],
      ['forestC', 'Woodcutting Guild', '🏡', 'Each log you drop heals 8 HP. +10% damage.', null, '−10 max HP.']] }
  ] },
  thief: { name: 'Thief', icon: '🗡', skill: 'Thieving', branches: [
    { id: 'pocket', name: 'Pickpocket', icon: '👜', blurb: 'Every hit lifts a few coins.', nodes: [
      ['pocket1', 'Filch', '🪙', 'Pickpocket yields +1 coin per hit.'],
      ['pocket2', 'Light-fingered', '🧤', '+8% chance for a pickpocket extra crit.'],
      ['pocket3', 'Palmed loot', '💰', 'Pickpocket coins +50% (stacks with the Ring of wealth).'],
      ['pocket4', 'Master thief', '🃏', '+10% crit chance.', p => p.crit += 0.10],
      ['pocketC', 'Gloves of Silence', '🤫', 'Kills also pickpocket a burst of coins. Crits steal 3× coins.', null, '−10% weapon damage.']] },
    { id: 'jack', name: 'Blackjack', icon: '♣', blurb: 'Sap and knock out marks.', nodes: [
      ['jack1', 'Sap', '♣', 'Blackjack chance 12% → 22%.'],
      ['jack2', 'Heavy sap', '🪵', 'Stun 0.65s → 1.1s.'],
      ['jack3', 'Knock-out', '💫', 'Stunned enemies take +20% damage.'],
      ['jack4', 'Concuss', '💥', 'A blackjack also stuns 1 nearby enemy for 50% duration.'],
      ['jackC', 'Karamjan Knockout', '🌴', 'Every 5th hit is a guaranteed blackjack that stuns 1.4s and crits.', null, '−10% attack speed.']] },
    { id: 'shad', name: 'Shadow', icon: '🌑', blurb: 'Vanish, then backstab.', nodes: [
      ['shad1', 'Fade', '🌫', 'Shadow Step lasts 1.8s → 2.4s.'],
      ['shad2', 'Backstab', '🗡', 'The post-stealth backstab deals 3.0× instead of 2.6×.'],
      ['shad3', 'Smoke bomb', '💨', 'Shadow Step chills nearby enemies for 1s when you vanish.'],
      ['shad4', 'Quick escape', '👟', 'Shadow Step cooldown 8s → 6.5s.', p => p.specialMax = 6.5],
      ['shadC', 'Master of Shadows', '👤', 'Leaving stealth slashes all enemies within 90px for 150% and you keep 0.4s of i-frames.', null, '−12 max HP.']] }
  ] },
  priest: { name: 'Priest', icon: '🙏', skill: 'Prayer', branches: [
    { id: 'prot', name: 'Protection', icon: '🛡', blurb: 'Prayer points power a damage-reducing aura.', nodes: [
      ['prot1', 'Protect from Melee', '🛡', 'Protection prayer reduces damage by 28% instead of 22%.'],
      ['prot2', 'Mystic Might', '✨', '+8% damage while you have prayer points.'],
      ['prot3', 'Preserve', '🕯', 'Prayer drains 25% slower.'],
      ['prot4', 'Redemption', '💖', 'When you fall below 15% HP, spend 20 prayer to heal 25 (20s cooldown).'],
      ['protC', 'Piety', '😇', 'While praying: 35% damage reduction, +12% damage, +8% attack speed.', null, 'Prayer drains 40% faster.']] },
    { id: 'smite', name: 'Smite', icon: '⚡', blurb: 'Holy hits that drain and mend.', nodes: [
      ['smite1', 'Siphon faith', '🩸', 'Hits heal you for 3% of the damage (up to 4 HP/s).'],
      ['smite2', 'Retribution', '⚡', '+10% smite damage.', p => p.damage = Math.round(p.damage * 1.10)],
      ['smite3', 'Replenish', '🙏', 'Hits restore 1 prayer point.'],
      ['smite4', 'Holy wrath', '☀️', '+15% damage to elites, giants and the dragon.'],
      ['smiteC', 'Smite Flurry', '✨', 'Every 4th attack fires a second holy bolt at 80%.', null, '−10% max HP.']] },
    { id: 'holy', name: 'Sacred', icon: '⛪', blurb: 'A stronger Holy Bolt special.', nodes: [
      ['holy1', 'Divine', '✨', 'Holy Bolt cooldown 8s → 6.5s.', p => p.specialMax = 6.5],
      ['holy2', 'Blessing', '💖', 'Holy Bolt heals 20 → 32.'],
      ['holy3', 'Sanctuary', '🕊', 'Holy Bolt also grants 2s of 40% damage reduction.'],
      ['holy4', 'Bolt storm', '🌟', 'Holy Bolt hits 5 enemies instead of 3.'],
      ['holyC', 'Gilded Altar', '⛪', 'Holy Bolt leaves a 4s consecrated zone (heal 6/s, 15% damage reduction).', null, 'Special cooldown 10s.']] }
  ] },
  firemaker: { name: 'Firemaker', icon: '🔥', skill: 'Firemaking', branches: [
    { id: 'kindle', name: 'Kindling', icon: '🔥', blurb: 'Hotter, longer ground fires.', nodes: [
      ['kindle1', 'Lasting flame', '🕯', 'Ground fires last +1.2s.'],
      ['kindle2', 'Hotter', '♨', 'Fire damage 20% → 30% of weapon damage per second.'],
      ['kindle3', 'Spread', '🔶', 'Fire radius 28 → 38px.'],
      ['kindle4', 'Embers', '✨', 'A burning enemy that dies has a 40% chance to leave a small fire.'],
      ['kindleC', 'Infernal', '🌋', 'Your fires also slow enemies by 20%.', null, 'You take 8% more damage.']] },
    { id: 'bon', name: 'Bonfire', icon: '🏕', blurb: 'A bigger Ring of Fire special.', nodes: [
      ['bon1', 'Wide ring', '⭕', 'Ring of Fire radius 120 → 150px.'],
      ['bon2', 'Roaring', '🔥', 'Ring of Fire damage +30%.'],
      ['bon3', 'Warmth', '🧡', 'Standing in your own fire heals 3 HP per second.'],
      ['bon4', 'Quick light', '⚡', 'Ring of Fire cooldown 8s → 6.5s.', p => p.specialMax = 6.5],
      ['bonC', 'Fire Spirit', '👻', 'Ring of Fire lasts 4s → 7s and pulses a knockback every 2s.', null, 'Special cooldown 10s.']] },
    { id: 'fuel', name: 'Fuel', icon: '🪵', blurb: 'Logs feed bigger fires (pairs with Woodcutter logs).', nodes: [
      ['fuel1', 'Kindling pack', '🎒', 'Drop a log at your feet every 8s.'],
      ['fuel2', 'Expert light', '🔥', 'Igniting a log makes a 50px / 5s fire.'],
      ['fuel3', 'Fuel', '🪵', 'All fires last 20% longer.'],
      ['fuel4', 'Campfire', '🏕', 'Igniting a log also grants 1.5s of 10% damage reduction.'],
      ['fuelC', "Forester's Camp", '⛺', 'Max fires 8 → 12. Logs spawn every 5s.', null, '−12% weapon damage.']] }
  ] },
  necromancer: { name: 'Necromancer', icon: '💀', skill: 'Necromancy', branches: [
    { id: 'thrall', name: 'Thralls', icon: '👻', blurb: 'Arceuus thralls that peel and fight. Their health grows the longer a run lasts.', nodes: [
      ['thrall1', 'Apprentice', '👻', 'Thrall Summon raises 2 thralls instead of 1.'],
      ['thrall2', 'Lasting bond', '⏳', 'Thralls last 6s → 9s.'],
      ['thrall3', 'Stronger dead', '💪', 'Thralls deal 30% more damage.'],
      ['thrall4', 'Soul link', '🔗', 'When a thrall hits, you heal 2 HP.'],
      ['thrallC', 'Army of the Dead', '💀', 'Thrall cap 3 → 4 (hard cap still 4). Expired thralls burst for 80% weapon damage.', null, '−15 max HP.']] },
    { id: 'deathn', name: 'Death', icon: '☠', blurb: 'Darker personal hits.', nodes: [
      ['deathn1', 'Death touch', '🖤', '+12% staff damage.', p => p.damage = Math.round(p.damage * 1.12)],
      ['deathn2', 'Wither', '🌫', 'Hits apply a 2s wither (10% weapon damage per second).'],
      ['deathn3', 'Execute', '☠', '+20% damage to enemies below 30% HP.'],
      ['deathn4', 'Grave chill', '❄', 'Hits chill for 0.6s.'],
      ['deathnC', 'Death Charge', '⚡', 'A thrall death shortens Thrall Summon cooldown by 1.5s (up to 4s).', null, '−10% staff damage.']] },
    { id: 'soul', name: 'Soul', icon: '🕯', blurb: 'Souls keep you standing.', nodes: [
      ['soul1', 'Vessel', '🛡', '+16 max HP.', p => p.maxHp += 16],
      ['soul2', 'Siphon grave', '🩸', 'Regenerate 0.75 HP per second.', p => p.kh += 3],
      ['soul3', 'Quick rite', '⏩', 'Thrall Summon cooldown 8s → 6.5s.', p => p.specialMax = 6.5],
      ['soul4', 'Ghost walk', '🌫', 'While a thrall lives, you take 8% less damage.'],
      ['soulC', 'Dark Beacon', '🕯', 'Thralls last +2s and taunt more strongly.', null, '−8% move speed while any thrall is alive.']] }
  ] },
  slayer: { name: 'Slayer', icon: '🧿', skill: 'Slayer', branches: [
    { id: 'task', name: 'Tasks', icon: '📜', blurb: 'Your assignment is the run.', nodes: [
      ['task1', 'Slayer knowledge', '📘', 'Task prey take +35% damage instead of +22%.'],
      ['task2', 'Efficient', '✅', 'Task counts needed are 20% lower (rounded up).'],
      ['task3', 'Task heal', '💖', 'Killing task prey heals 4 HP.'],
      ['task4', 'On assignment', '🎯', '+8% attack speed while a task is active.', p => p.rm2 /= 1.08],
      ['taskC', 'Slayer Contract', '📜', 'Completing a task drops a small chest and rerolls immediately. A new task also appears every 60s if you stall.', null, '−15% damage to off-task enemies.']] },
    { id: 'hunt', name: 'Hunt', icon: '🗡', blurb: 'A sharper Slayer Strike.', nodes: [
      ['hunt1', 'Broad tips', '🔱', '+10% weapon damage.', p => p.damage = Math.round(p.damage * 1.10)],
      ['hunt2', 'Mark prey', '📍', 'Slayer Strike marks last 4s → 7s and take +30%.'],
      ['hunt3', 'Quick strike', '⚡', 'Slayer Strike cooldown 8s → 6.5s.', p => p.specialMax = 6.5],
      ['hunt4', 'Cleave the task', '〰', 'Slayer Strike hits 2 extra task foes for 60%.'],
      ['huntC', 'Superior catch', '💀', 'Slayer Strike always crits versus the current task.', null, '−8% armour.']] },
    { id: 'helm', name: 'Helm', icon: '🪖', blurb: 'Wear the assignment.', nodes: [
      ['helm1', 'Black mask', '🖤', '+6% armour.', p => p.armor = Math.min(armorCap(), p.armor + 0.06)],
      ['helm2', 'Hardened', '💪', '+18 max HP.', p => p.maxHp += 18],
      ['helm3', 'Boss hunter', '🐉', '+12% damage to elites and the dragon.'],
      ['helm4', 'Focus', '👁', 'Off-task enemies no longer deal bonus damage to you.'],
      ['helmC', 'Slayer Helmet (i)', '🧿', '+12% task damage and +6% armour.', null, '−10 max HP.']] }
  ] },
  hunter: { name: 'Hunter', icon: '🦅', skill: 'Hunter', branches: [
    { id: 'trapb', name: 'Traps', icon: '📦', blurb: 'Box traps and snares do the work.', nodes: [
      ['trapb1', 'Quick set', '🖐', 'Traps arm in 0.35s instead of 0.6s.'],
      ['trapb2', 'Big box', '📦', 'Box trap radius 42 → 56px, snap damage 200%.'],
      ['trapb3', 'Barbed', '📌', 'Snaps also root 1.2s instead of 0.7s.'],
      ['trapb4', 'Spare snare', '🪢', 'You drop a small snare every 6s instead of 8s.'],
      ['trapbC', 'Pitfall', '🕳', 'Box Trap also yanks a line of enemies 70px toward the trap. Trap cap 2 → 3 (hard cap 3).', null, 'Special cooldown 10s.']] },
    { id: 'track', name: 'Tracking', icon: '🐾', blurb: 'Make the woods work for you.', nodes: [
      ['track1', 'Camouflage', '🌿', 'Traps last 7s → 11s.'],
      ['track2', 'Log hide', '🪵', 'A trap set against a log lasts twice as long (not just +50%).'],
      ['track3', 'Entangle', '🕸️', 'Snares also slow 40% for 2s.'],
      ['track4', 'Opportunist', '🎯', '+15% damage versus rooted or slowed enemies.'],
      ['trackC', "Hunter's Instinct", '🦅', 'A snap grants +20% damage for 3s.', null, '−10% weapon damage.']] },
    { id: 'scout', name: 'Scout', icon: '👟', blurb: 'Fast feet, light kit.', nodes: [
      ['scout1', 'Lightfoot', '🪶', '+6% move speed (still under the +40% cap).', p => addMoveSpeed(p, 0.06)],
      ['scout2', 'Roll out', '🤸', 'Dash cooldown −0.3s.', p => p.dashMax = Math.max(1.1, p.dashMax - 0.3)],
      ['scout3', 'Eagle eye', '👁', '+12 range and +8% damage.', p => { p.cardRange = (p.cardRange || 0) + 12; p.damage = Math.round(p.damage * 1.08); }], // 0.18c2: cardRange (kept on bag change)
      ['scout4', 'Quick hands', '⚡', '+10% attack speed.', p => p.rm2 /= 1.10],
      ['scoutC', 'Travel light', '🎒', 'After a dash, your next trap arms instantly.', null, '−8% armour.']] }
  ] },
  runecrafter: { name: 'Runecrafter', icon: '◈', skill: 'Runecraft', branches: [
    { id: 'ess', name: 'Essence', icon: '💎', blurb: 'Fill the pouch, then spend it.', nodes: [
      ['ess1', 'Catalytic', '✨', 'Hits grant 2 essence instead of 1.'],
      ['ess2', 'Bigger pouch', '👝', 'Essence cap 40 → 60.'],
      ['ess3', 'Efficient craft', '🔶', 'Crafting costs 6 essence instead of 8.'],
      ['ess4', 'Grave dust', '💀', 'Kills grant 3 essence.'],
      ['essC', 'Abyssal Pouch', '👝', 'Every 18s, gain 8 essence. Crafting also yields +1 law rune.', null, '−10% attack speed while you have no runes.']] },
    { id: 'elem', name: 'Elements', icon: '🜂', blurb: 'Air, fire, law and death runes.', nodes: [
      ['elem1', 'Hotter fire', '🔥', 'Fire-rune splash is 40% in 50px instead of 30% in 40px.'],
      ['elem2', 'Tailwind', '💨', 'Air runes grant +16% attack speed instead of +10%.'],
      ['elem3', 'Reaper', '☠', 'Death-rune execute triggers below 25% HP instead of 18%.'],
      ['elem4', 'Long step', '👟', 'Law-rune blink travels farther (still a dash-like hop, not a speed bonus).'],
      ['elemC', 'Infinite combo', '♾', 'Runes drain 25% slower.', null, '−8% weapon damage.']] },
    { id: 'altar', name: 'Altar', icon: '⛪', blurb: 'A bigger Ourania dump.', nodes: [
      ['altar1', 'Ourania', '◈', 'Ourania Pulse cooldown 8s → 6.5s.', p => p.specialMax = 6.5],
      ['altar2', 'Overcharge', '💥', 'The pulse deals +25% damage.'],
      ['altar3', 'Leftover', '🔁', 'The pulse keeps 1 of each rune you spent.'],
      ['altar4', 'Blessed altar', '✨', 'The pulse heals 18 HP.'],
      ['altarC', 'Living Altar', '🏛', 'Ourania Pulse leaves a 4s rune altar that grants 2 essence per second.', null, 'Special cooldown 10s.']] }
  ] }
};


/* Hidden class stats. */
const LEGACY_STY = {
  fisher: { n:'Fisher', sk:'Fishing', w:['Small fishing net','Big fishing net','Fishing rod','Fly fishing rod','Harpoon','Dragon harpoon'],
            range:165, dmg:1.12, rate:0.72, col:'#5ec8c0', specialName:'Cast Net' },
  woodcutter: { n:'Woodcutter', sk:'Woodcutting', w:['Bronze axe','Iron axe','Steel axe','Mithril axe','Adamant axe','Dragon axe'],
            range:120, dmg:1.24, rate:0.60, col:'#c4a06a', specialName:'Timber!' },
  thief: { n:'Thief', sk:'Thieving', w:['Bronze dagger','Iron dagger','Steel dagger','Mithril dagger','Rune dagger','Dragon dagger'],
            range:118, dmg:1.20, rate:0.52, col:'#d4a574', specialName:'Shadow Step' },
  priest: { n:'Priest', sk:'Prayer', w:['Wooden mace','Iron mace','Steel mace','Mithril mace','Adamant mace','Ancient mace'],
            range:165, dmg:1.08, rate:0.64, col:'#e8d88a', specialName:'Holy Bolt' },
  firemaker: { n:'Firemaker', sk:'Firemaking', w:['Torch','Oil lantern','Bullseye lantern','Bruma torch','Pyromancer lantern','Infernal tinderbox'],
            range:150, dmg:0.90, rate:0.78, col:'#ff8a3c', specialName:'Ring of Fire' },
  necromancer: { n:'Necromancer', sk:'Necromancy', w:['Ghostly staff','Bone staff','Blood staff','Death staff','Ancient necrostaff','Sanguinesti staff'],
            range:190, dmg:0.88, rate:0.82, col:'#b89ae8', specialName:'Thrall Summon' },
  slayer: { n:'Slayer', sk:'Slayer', w:['Bronze sword','Iron sword','Steel sword','Mithril sword','Leaf-bladed sword','Slayer dart'],
            range:170, dmg:1.12, rate:0.68, col:'#c8b070', specialName:'Slayer Strike' },
  hunter: { n:'Hunter', sk:'Hunter', w:['Wooden spear','Iron javelin','Steel javelin','Mithril javelin','Rune dart','Hunter lance'],
            range:160, dmg:1.70, rate:0.58, col:'#8fbc6a', specialName:'Box Trap' },
  runecrafter: { n:'Runecrafter', sk:'Runecraft', w:['Essence staff','Air staff','Fire staff','Law staff','Death talisman','Ourania staff'],
            range:180, dmg:1.10, rate:0.70, col:'#7ec8e8', specialName:'Ourania Pulse' }
};


/* Hidden class picker blurbs. */
const LEGACY_CLASS_INFO = {
  fisher: { icon: '🎣', name: 'Fisher', blurb: 'Mid-range angler · harpoon + nets · lobster feasts<br>Special: Cast Net (slow the pack) · Upgrades: Hooked, Net practice, Fishy treats' },
  woodcutter: { icon: '🪓', name: 'Woodcutter', blurb: 'Axe bruiser · cleave arcs · logs that block the horde<br>Special: Timber! (falling-tree slam) · Upgrades: Wide cut, Long fall, Hardy' },
  thief: { icon: '🗡', name: 'Thief', blurb: 'Fast and fragile · pickpocket coins on hit · blackjack stuns<br>Special: Shadow Step (vanish, then a backstab crit) · Upgrades: Filch, Sap, Fade' },
  priest: { icon: '🙏', name: 'Priest', blurb: 'Holy mid-range · protection prayer aura · smite that drains and heals<br>Special: Holy Bolt · prayer pots refill prayer points · Upgrades: Protect, Siphon, Blessing' },
  firemaker: { icon: '🔥', name: 'Firemaker', blurb: 'Lights lingering fire zones · logs make bigger fires<br>Special: Ring of Fire (bonfire) · Upgrades: Lasting flame, Wide ring, Kindling pack' },
  necromancer: { icon: '💀', name: 'Necromancer', blurb: 'Glass summoner · Arceuus thralls peel and fight, and grow tougher later in a run<br>Special: Thrall Summon (hard-capped) · Upgrades: Apprentice, Death touch, Vessel' },
  slayer: { icon: '🧿', name: 'Slayer', blurb: 'The task is the run · marked prey die faster, off-task hits harder<br>Special: Slayer Strike · Upgrades: Slayer knowledge, Broad tips, Black mask' },
  hunter: { icon: '🦅', name: 'Hunter', blurb: 'Fast scout · box traps and snares, bait the pack<br>Special: Box Trap · Upgrades: Quick set, Camouflage, Lightfoot' },
  runecrafter: { icon: '◈', name: 'Runecrafter', blurb: 'Craft air, fire, law and death runes · dump them at the altar<br>Special: Ourania Pulse · law blink is a hop, not a speed boost · Upgrades: Catalytic, Tailwind, Ourania' }
};


function fisherUnlocked() { // 0.8b: any class at skill level 5 unlocks Fisher (old saves included)
  return maxSkillLevel() >= 5;
}

function thiefUnlocked() { return maxSkillLevel() >= 10; }

function woodcutterUnlocked() { return (save.best || 0) >= 180; }

function priestUnlocked() { return (save.bossTotal || 0) >= 1; }

function firemakerUnlocked() { return (save.best || 0) >= 480 || (save.bossTotal || 0) >= 2; }

function necromancerUnlocked() { return sLvl('magic') >= 10; }

// Magic path; no per-class survive clock in the save
function slayerUnlocked() { return (save.chestsTotal || 0) >= 8 || maxSkillLevel() >= 12; }

function hunterUnlocked() { return (save.best || 0) >= 300 || !!(save.hunterQuest); }

function runecrafterUnlocked() { return (sLvl('magic') >= 8 && sLvl('ranged') >= 8) || (save.shopSpent || 0) >= 500; }

function castNet() { // 0.8b Fisher special
  const M = player.m;
  let R = (M.net1 ? 135 : 110) + netNow(); // 0.18c2 cap
  let cx = player.x, cy = player.y;
  const near = enemies.filter(e => e.hp > 0).sort((a, b) => dist(a, player) - dist(b, player))[0];
  if (near && dist(near, player) < player.range) {
    const ang = Math.atan2(near.y - player.y, near.x - player.x);
    cx += Math.cos(ang) * 40; cy += Math.sin(ang) * 40;
  }
  if (M.netC) { // Rare Fishing Spot
    player.netSpot = { x: cx, y: cy, r: R, life: 5.5, tick: 0 };
    floats.push({ x: cx, y: cy - 20, text: '✨ Rare spot!', life: 1.0, vy: -30, color: '#5ec8c0' });
    return;
  }
  netPulse(cx, cy, R, 1.0);
  if (M.net4) {
    const myRun = runId, x = cx, y = cy, r = R;
    setTimeout(() => { if (!playing || paused || leveling || myRun !== runId) return; netPulse(x, y, r, 0.6); }, 350);
  }
}

function netPulse(cx, cy, R, mul) {
  const M = player.m;
  const slowT = M.net2 ? 2.8 : 1.8;
  let netCaught = 0;
  for (const e of enemies) {
    if (e.hp <= 0 || Math.hypot(e.x - cx, e.y - cy) > R) continue;
    netCaught++;
    hurt(e, Math.round(player.damage * 1.30 * mul), false, false, 'special');
    e.slow = Math.max(e.slow || 0, slowT);
    if (M.net3 && !e.boss) e.root = Math.max(e.root || 0, 0.75);
    // 0.9b: shove enemies outward so slows don't glue a blob onto you
    if (!e.boss) {
      const dd = Math.hypot(e.x - cx, e.y - cy) || 1;
      const push = 52;
      e.x += (e.x - cx) / dd * push;
      e.y += (e.y - cy) / dd * push;
    }
    if (e.hp <= 0) floats.push({ x: e.x, y: e.y - 20, text: 'Caught!', life: 0.7, vy: -34, color: '#5ec8c0' });
  }
  if (player.netHealCard && netCaught) {
    const heal = Math.min(32, netCaught * player.netHealCard);
    healP(heal, 'special');
    healSplat(heal);
  }
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    particles.push({ x: cx + Math.cos(a) * R * 0.4, y: cy + Math.sin(a) * R * 0.4, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, life: 0.4, color: '#5ec8c0', size: 4 });
  }
  fxBurst('net', cx, cy, R);
}

/* ========== 0.11a: THIEF / PRIEST / WOODCUTTER / FIREMAKER ========== */
function refillPray(n, quiet) {
  if (player.style !== 'priest' || !player.prayMax) return;
  const b = player.pray || 0;
  player.pray = Math.min(player.prayMax, b + n);
  if (!quiet && player.pray > b)
    floats.push({ x: player.x, y: player.y - 26, text: '🙏 +' + Math.round(player.pray - b), life: 0.7, vy: -36, color: '#e8d88a' });
}

function pickpocketCoins(isCrit) {
  const M = player.m || {};
  let raw = 1 + (M.pocket1 ? 1 : 0) + (player.filchCard || 0);
  if (M.pocket3) raw *= 1.5;
  if (M.pocketC && isCrit) raw *= 3;
  raw *= coinMul(); // Ring of wealth / coin pouch / glory all apply
  player._pocketFrac = (player._pocketFrac || 0) + raw;
  const n = Math.floor(player._pocketFrac);
  player._pocketFrac -= n;
  if (n <= 0) return;
  addRunGold(n);
  if (Math.random() < 0.45 || n >= 2)
    floats.push({ x: player.x, y: player.y - 22, text: '👜 +' + n + ' ◆', life: 0.55, vy: -32, color: '#ffd24a' });
}

function thiefBlackjack(e, isCrit) {
  const M = player.m || {};
  if (!e || e.hp <= 0) return;
  const forced = M.jackC && player.hitN % 5 === 0;
  const chance = 0.12 + (M.jack1 ? 0.10 : 0) + (player.jackChance || 0);
  if (!forced && rng() >= chance) return;
  if (e.boss) { e.slow = Math.max(e.slow || 0, 0.5); return; }
  const dur = (M.jackC && forced ? 1.4 : (M.jack2 ? 1.1 : 0.65)) + (player.jackTime || 0);
  e.freezeT = Math.max(e.freezeT || 0, dur);
  e.windup = 0;
  floats.push({ x: e.x, y: e.y - 16, text: '💫', life: 0.45, vy: -28, color: '#d4a574' });
  if (M.jack4) {
    let best = null, bd = 50;
    for (const o of enemies) {
      if (o === e || o.hp <= 0 || o.boss) continue;
      const dd = dist(o, e);
      if (dd < bd) { bd = dd; best = o; }
    }
    if (best) { best.freezeT = Math.max(best.freezeT || 0, dur * 0.5); best.windup = 0; }
  }
}

function startStealth() {
  const M = player.m || {};
  player.stealth = M.shad1 ? 2.4 : 1.8;
  player.shadowX = player.x;
  player.shadowY = player.y;
  player.invuln = Math.max(player.invuln, player.stealth);
  player.backstab = 0;
  floats.push({ x: player.x, y: player.y - 28, text: '👤 Vanish', life: 0.8, vy: -34, color: '#c8b8e0' });
  fxBurst('shadow', player.x, player.y, 70);
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * 6.283;
    particles.push({ x: player.x, y: player.y, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70, life: 0.4, color: '#6a5a8a', size: 4 });
  }
  if (M.shad3) {
    for (const e of enemies) if (e.hp > 0 && dist(e, player) < 90) e.chill = Math.max(e.chill || 0, 1.0);
  }
  // lost aggro: cancel wind-ups aimed at you
  for (const e of enemies) if (!e.boss) e.windup = 0;
}

function endStealth(fromHit) {
  if (player.stealth <= 0 && !fromHit) return;
  player.stealth = 0;
  player.backstab = fromHit ? 0 : (2.5 + (player.backstabBonus || 0));
  const M = player.m || {};
  if (M.shadC) {
    player.invuln = Math.max(player.invuln, 0.4);
    for (const e of enemies) if (e.hp > 0 && dist(e, player) < 90) hurt(e, Math.round(wDmg() * 1.50), false, false, 'special');
    fxBurst('shadow', player.x, player.y, 90);
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * 6.283;
      particles.push({ x: player.x, y: player.y, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, life: 0.35, color: '#c8b8e0', size: 4 });
    }
  }
}

function holyBolt() {
  const M = player.m || {};
  const n = M.holy4 ? 5 : 3;
  const heal = M.holy2 ? 32 : 20;
  healP(healAmt(heal), 'special', player.brewOver || 0, true);
  healSplat(healAmt(heal));
  const t = enemies.filter(e => e.hp > 0).sort((a, b) => dist(a, player) - dist(b, player)).slice(0, n);
  const myRun = runId;
  t.forEach((e, i) => {
    setTimeout(() => {
      if (!playing || paused || leveling || bagging || myRun !== runId) return;
      if (e.hp <= 0) return;
      shots.push({ x: player.x, y: player.y, tx: e.x, ty: e.y, life: 0.16, col: '#f5e6a0', thick: 3.5, shape: 'priest' });
      hurt(e, Math.round(wDmg() * 1.35), false, false, 'special');
      if (i === 0) fxBurst('holy', player.x, player.y, 70);
    }, i * 50);
  });
  if (M.holy3) player.sanctum = 2;
  if (M.holyC) player.altar = { x: player.x, y: player.y, r: 70, life: 4, tick: 0.5 };
}

function spawnLog(x, y, r, life) {
  // keep off the player so you are not boxed in
  let px = x, py = y;
  const dd = Math.hypot(px - player.x, py - player.y);
  if (dd < (r || 22) + player.r + 6) {
    const a = Math.atan2(py - player.y, px - player.x) || player.facing || 1;
    px = player.x + Math.cos(a) * ((r || 22) + player.r + 12);
    py = player.y + Math.sin(a) * ((r || 22) + player.r + 12);
  }
  if (hitsSolid(px, py, r || 22)) {
    for (let i = 0; i < 8 && hitsSolid(px, py, r || 22); i++) {
      const a = i / 8 * 6.283;
      px = x + Math.cos(a) * 24; py = y + Math.sin(a) * 24;
    }
  }
  woodLogs.push({ x: px, y: py, r: r || 22, life: (life || 6) + (player.logLifeCard || 0), splinterCd: 0 });
  if (woodLogs.length > 6) woodLogs.shift();
  if (player.m && player.m.forestC) {
    healP(healAmt(8), 'log', 0, true);
    healSplat(8);
  }
}

function timberSlam() {
  const M = player.m || {};
  const reach = M.woods1 ? 175 : 140;
  let ang = player.facing >= 0 ? 0 : Math.PI;
  const near = enemies.filter(e => e.hp > 0).sort((a, b) => dist(a, player) - dist(b, player))[0];
  if (near) ang = Math.atan2(near.y - player.y, near.x - player.x);
  const ux = Math.cos(ang), uy = Math.sin(ang);
  const dmg = Math.round(wDmg() * 2.00);
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    const along = (e.x - player.x) * ux + (e.y - player.y) * uy;
    const lat = Math.abs((e.x - player.x) * uy - (e.y - player.y) * ux);
    if (along > 8 && along < reach && lat < 32 + e.r) {
      hurt(e, dmg, false, false, 'special');
      if (!e.boss) { e.x += ux * 52; e.y += uy * 52; }
    }
  }
  const life = M.woods2 ? 9 : 6;
  const rad = M.woods2 ? 26 : 22;
  const nLogs = 1 + (player.extraLog || 0);
  for (let i = 0; i < nLogs; i++) {
    const t = reach * (0.45 + i * 0.25);
    spawnLog(player.x + ux * t, player.y + uy * t, rad, life);
  }
  for (let i = 0; i < 16; i++) {
    particles.push({ x: player.x + ux * 30, y: player.y + uy * 30, vx: ux * 80 + frand(-40, 40), vy: uy * 80 + frand(-40, 40), life: 0.4, color: '#8a6a3a', size: 5 });
  }
  floats.push({ x: player.x + ux * 40, y: player.y + uy * 40 - 16, text: '🌲 Timber!', life: 0.8, vy: -30, color: '#c4a06a' });
  fxBurst('timber', player.x, player.y, reach, { ang });
}

function fireRadius(base) {
  return (player.m && player.m.kindle3 ? 38 : base) + (player.fireRadCard || 0);
}

function fireLifetime(base) {
  let t = base + (player.m && player.m.kindle1 ? 1.2 : 0) + (player.fireDur || 0);
  if (player.m && player.m.fuel3) t *= 1.20;
  if (player.itemFireDur) t *= player.itemFireDur;
  return t;
}

function fireDpsMul(base) {
  let m = player.m && player.m.kindle2 ? 0.30 : base;
  m *= (player.fireDpsMul || 1);
  return m;
}

function spawnFire(x, y, r, life, dpsMul) {
  // ignite a nearby log: bigger, longer fire, consume the log
  for (let i = woodLogs.length - 1; i >= 0; i--) {
    const L = woodLogs[i];
    if (L.life > 0 && Math.hypot(L.x - x, L.y - y) < L.r + r + 8) {
      woodLogs.splice(i, 1);
      r = player.m && player.m.fuel2 ? 50 : Math.max(r, r + 20);
      life = player.m && player.m.fuel2 ? 5 : life * 1.5;
      if (player.m && player.m.fuel4) player.campfireDR = 1.5;
      break;
    }
  }
  const cap = player.m && player.m.fuelC ? 12 : 8;
  fires.push({ x, y, r, life, dps: (dpsMul || 0.20) * wDmg(), tick: 0.35, ring: false, pulse: 0 });
  while (fires.length > cap) fires.shift();
}

function ringOfFire() {
  const M = player.m || {};
  const r = M.bon1 ? 150 : 120;
  const life = M.bonC ? 7 : 4;
  const mul = fireDpsMul(0.40) * (M.bon2 ? 1.30 : 1);
  fires.push({ x: player.x, y: player.y, r, life: fireLifetime(life), dps: mul * wDmg(), tick: 0.35, ring: true, pulse: M.bonC ? 2 : 0, follow: false });
  const cap = M.fuelC ? 12 : 8;
  while (fires.length > cap) fires.shift();
  floats.push({ x: player.x, y: player.y - 28, text: '🔥 Bonfire', life: 0.8, vy: -34, color: '#ff8a3c' });
  fxBurst('ringfire', player.x, player.y, r);
}

function updateLogsAndFires(dt) {
  for (let i = woodLogs.length - 1; i >= 0; i--) {
    const L = woodLogs[i];
    L.life -= dt;
    L.splinterCd = Math.max(0, (L.splinterCd || 0) - dt);
    if (L.life <= 0) { woodLogs.splice(i, 1); continue; }
    if (player.m && (player.m.woods3 || player.m.woodsC)) {
      for (const e of enemies) {
        if (e.hp <= 0) continue;
        const dd = Math.hypot(e.x - L.x, e.y - L.y);
        if (player.m.woodsC && dd < 50) e.slow = Math.max(e.slow || 0, 0.3);
        if (player.m.woods3 && dd < L.r + e.r + 2 && L.splinterCd <= 0) {
          L.splinterCd = 0.45;
          hurt(e, Math.max(1, Math.round(wDmg() * 0.20)), false, true, 'special');
        }
      }
    }
  }
  let warmth = false;
  for (let i = fires.length - 1; i >= 0; i--) {
    const f = fires[i];
    f.life -= dt;
    f.tick -= dt;
    if (f.pulse > 0) {
      f.pulse -= dt;
      if (f.pulse <= 0) {
        f.pulse = 2;
        for (const e of enemies) if (e.hp > 0 && Math.hypot(e.x - f.x, e.y - f.y) < f.r + e.r) {
          if (!e.boss) {
            const dd = Math.hypot(e.x - f.x, e.y - f.y) || 1;
            e.x += (e.x - f.x) / dd * 36; e.y += (e.y - f.y) / dd * 36;
          }
        }
      }
    }
    if (f.tick <= 0) {
      f.tick = 0.4;
      for (const e of enemies) {
        if (e.hp <= 0) continue;
        if (Math.hypot(e.x - f.x, e.y - f.y) < f.r + e.r) {
          hurt(e, Math.max(1, Math.round(f.dps * 0.4)), false, true, 'fire');
          if (player.m && player.m.kindleC) e.slow = Math.max(e.slow || 0, 0.4);
        }
      }
    }
    if (player.m && player.m.bon3 && Math.hypot(player.x - f.x, player.y - f.y) < f.r) warmth = true;
    if (f.life <= 0) fires.splice(i, 1);
  }
  if (warmth) {
    player._warmth = (player._warmth || 0) + dt;
    if (player._warmth >= 1) { player._warmth -= 1; healP(3, 'fire'); }
  } else player._warmth = 0;
}

/* ========== 0.11a: Necromancer / Slayer / Hunter / Runecrafter ========== */
function slayerTakenMul(e) {
  if (player.style !== 'slayer' || !player.slayerTask || !e) return 1;
  if (player.m && player.m.helm4) return 1;
  if (isTaskEnemy(e)) return 1;
  return 1.15;
}

const SLAYER_TASKS = [
  { kind: 0, name: 'Goblins', n: 18 },
  { kind: 1, name: 'Skeletons', n: 14 },
  { kind: 2, name: 'Hill giants', n: 8 },
  { kind: 3, name: 'Elites', n: 4 },
  { kind: 4, name: 'Cultists', n: 12 }
];

function rollSlayerTask() {
  const pool = SLAYER_TASKS;
  let pick = pool[Math.floor(rngNext('event') * pool.length)];
  if (player.slayerTask && pick.kind === player.slayerTask.kind)
    pick = pool[(pool.indexOf(pick) + 1) % pool.length];
  let need = pick.n;
  if (player.m && player.m.task2) need = Math.ceil(need * 0.8);
  player.slayerTask = { kind: pick.kind, name: pick.name, need, have: 0 };
  player.slayerNewAt = elapsed + 60;
  floats.push({ x: player.x, y: player.y - 28, text: '📜 ' + pick.name + ' ×' + need, life: 1.2, vy: -30, color: '#c8b070' });
}

function isTaskEnemy(e) {
  if (!e || !player.slayerTask) return false;
  if (e.kind === player.slayerTask.kind) return true;
  if (player.slayerTask.kind === 3 && e.elite) return true;
  return false;
}

function onSlayerKill(e) {
  if ((player.style !== 'slayer' && !atkOwned('darts')) || !player.slayerTask || !isTaskEnemy(e)) return; // 0.19a: whoever holds Slayer darts
  player.slayerTask.have++;
  if (player.m && player.m.task3) healP(4, 'task');
  if (player.slayerTask.have >= player.slayerTask.need) {
    optCall('evolve', () => featAdd('tasks'), 0); if (player.fusion) optCall('fusion', () => fusTaskDone(), 0); // 0.18d
    floats.push({ x: player.x, y: player.y - 30, text: '✅ Task complete', life: 1.1, vy: -32, color: '#c8e080' });
    if (player.taskFinishCard) {
      healP(18, 'task');
      player.specialCd = Math.max(0, (player.specialCd || 0) - 2);
    }
    if (player.m && player.m.taskC) {
      openChest({ x: player.x, y: player.y - 20, rolls: 1 }, null, false);
    }
    if (PV_BUILD.on) pvSharedDone(); // 0.19b1 contract reward on the shared task
    rollSlayerTask();
  }
}

const THRALL_KINDS = [
  { name: 'Ghost', col: '#c8b8ff', r: 10, hp: 28, dmg: 0.55, speed: 72 },
  { name: 'Skeleton', col: '#d4cbb0', r: 11, hp: 36, dmg: 0.70, speed: 54 },
  { name: 'Zombie', col: '#6a8a58', r: 13, hp: 48, dmg: 0.60, speed: 42 }
];

function thrallCap() {
  return Math.min(THRALL_HARD_CAP, (player.m && player.m.thrallC) ? 4 : 3);
}

function expireThrall(th, natural) {
  if (player.soulVesselHeal) {
    healP(player.soulVesselHeal, 'thrall');
    healSplat(player.soulVesselHeal);
  }
  if (natural && player.m && player.m.thrallC) {
    const sd = Math.round(wDmg() * 0.80);
    for (const e of enemies) if (e.hp > 0 && Math.hypot(e.x - th.x, e.y - th.y) < 70) hurt(e, sd, false, false, 'thralls');
    fxBurst('summon', th.x, th.y, 70);
  }
  if (player.m && player.m.deathnC) {
    player._dcRefund = (player._dcRefund || 0) + 1.5;
    const cut = Math.min(1.5, Math.max(0, 4 - (player._dcRefund - 1.5)));
    if (cut > 0) player.specialCd = Math.max(0, player.specialCd - cut);
  }
  for (let j = 0; j < 10; j++) {
    const a = j / 10 * 6.283;
    particles.push({ x: th.x, y: th.y, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70, life: 0.3, color: th.col, size: 3 });
  }
}

function trimThralls() {
  while (thralls.filter(t => !t.evo).length > thrallCap()) { // 0.18d: Soul Harvest thralls are extra
    const old = thralls.splice(thralls.findIndex(t => !t.evo), 1)[0];
    expireThrall(old, false);
  }
}

function summonThrall() {
  const k = THRALL_KINDS[Math.floor(rng() * THRALL_KINDS.length)];
  let life = 6;
  if (player.m && player.m.thrall2) life = 9;
  if (player.m && player.m.soulC) life += 2;
  life += (player.itemThrallLife || 0) + (player.thrallLifeCard || 0);
  const ang = rng() * Math.PI * 2;
  // 0.11d: thrall HP scales with run time after the first minute (giants/elites otherwise melt a fixed 28–48 HP).
  // Mul = 1 + max(0, elapsed-60)/180  →  1.00 @1:00, 1.67 @3:00, 2.33 @5:00, 3.33 @8:00, 4.00 @10:00
  const hp = Math.max(1, Math.round(k.hp * (1 + Math.max(0, elapsed - 60) / 180)));
  const th = {
    x: player.x + Math.cos(ang) * 22, y: player.y + Math.sin(ang) * 22,
    r: k.r, hp: hp, maxHp: hp, speed: k.speed, dmg: k.dmg, col: k.col, name: k.name,
    life, atk: 0, kind: k.name
  };
  thralls.push(th);
  trimThralls();
  return th;
}

function doThrallSummon() {
  player._dcRefund = 0;
  const n = (player.m && player.m.thrall1) ? 2 : 1;
  for (let i = 0; i < n; i++) summonThrall();
  floats.push({ x: player.x, y: player.y - 26, text: '💀 Thralls', life: 0.8, vy: -32, color: '#b89ae8' });
  fxBurst('summon', player.x, player.y, 70);
}

function updateThralls(dt) {
  for (let i = thralls.length - 1; i >= 0; i--) {
    const th = thralls[i];
    th.life -= dt;
    if (th.hp <= 0 || th.life <= 0) {
      expireThrall(th, th.life <= 0 && th.hp > 0);
      thralls.splice(i, 1);
      continue;
    }
    let best = null, bd = 1e9;
    for (const e of enemies) {
      if (e.hp <= 0) continue;
      const dd = Math.hypot(e.x - th.x, e.y - th.y);
      if (dd < bd) { bd = dd; best = e; }
    }
    if (best) {
      const dx = best.x - th.x, dy = best.y - th.y, d = Math.hypot(dx, dy) || 1;
      if (d > th.r + best.r + 2) {
        th.x += dx / d * th.speed * dt;
        th.y += dy / d * th.speed * dt;
      }
      th.atk -= dt;
      if (d < th.r + best.r + 8 && th.atk <= 0 && !(th.abil && !abilLive({ abil: true }))) { // 0.19a: ability thralls rest while you stand still
        th.atk = 0.7;
        let mul = th.dmg;
        if (player.m && player.m.thrall3) mul *= 1.30;
        mul *= (player.thrallDmgCard || 1);
        hurt(best, th.hitDmg ? Math.max(1, Math.round(th.hitDmg * (player.thrallDmgCard || 1))) : Math.max(1, Math.round(wDmg() * mul)), false, false, 'thralls'); // 0.19a: ability thralls hit for atkDmg
        if (player.m && player.m.thrall4) healP(2, 'thrall');
      }
    }
  }
}

function trapCap() {
  return Math.min(TRAP_HARD_CAP, (player.m && player.m.trapbC) ? 3 : 2);
}

function nearLog(x, y) {
  for (const L of woodLogs) if (Math.hypot(L.x - x, L.y - y) < (L.r || 16) + 28) return true;
  return false;
}

function placeTrap(kind, x, y) {
  while (traps.length >= trapCap()) traps.shift();
  let arm = (kind === 'snare') ? 0.25 : ((player.m && player.m.trapb1) ? 0.35 : 0.6);
  if (player.trapArmCard) arm = Math.max(0.1, arm - player.trapArmCard);
  if (kind === 'box' && player.trapArmed) { arm = 0; player.trapArmed = 0; }
  let life = (player.m && player.m.track1) ? 11 : 7;
  life += (player.itemTrapLife || 0) + (player.trapLifeCard || 0);
  if (nearLog(x, y)) life *= (player.m && player.m.track2) ? 2 : 1.5;
  const r = (kind === 'box') ? ((player.m && player.m.trapb2) ? 56 : 42) : 28;
  traps.push({ x, y, r, life, arm, kind, snapped: false });
}

function doBoxTrap() {
  placeTrap('box', player.x, player.y);
  floats.push({ x: player.x, y: player.y - 24, text: '📦 Trap', life: 0.7, vy: -30, color: '#8fbc6a' });
  fxBurst('trap', player.x, player.y, 42);
}

function snapTrap(t, e) {
  if (t.snapped) return;
  t.snapped = true;
  t.life = Math.min(t.life, 0.35);
  const mul = (t.kind === 'box') ? ((player.m && player.m.trapb2) ? 2.0 : 1.7) : 1.1;
  const rootT = (player.m && player.m.trapb3) ? 1.2 : 0.7;
  const hitList = [];
  for (const o of enemies) {
    if (o.hp <= 0) continue;
    if (Math.hypot(o.x - t.x, o.y - t.y) < t.r + o.r) hitList.push(o);
  }
  if (e && !hitList.includes(e)) hitList.push(e);
  for (const o of hitList) {
    hurt(o, Math.max(1, Math.round(wDmg() * mul)), false, false, 'traps');
    if (!o.boss) o.root = Math.max(o.root || 0, rootT);
    if (player.m && player.m.track3) o.slow = Math.max(o.slow || 0, 2);
    if (player.m && player.m.trapbC && !o.boss) {
      const dd = Math.hypot(o.x - t.x, o.y - t.y) || 1;
      o.x -= (o.x - t.x) / dd * 70; o.y -= (o.y - t.y) / dd * 70;
    }
  }
  if (player.m && player.m.trackC) player.huntBuff = 3;
  for (let j = 0; j < 12; j++) {
    const a = j / 12 * 6.283;
    particles.push({ x: t.x, y: t.y, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, life: 0.3, color: '#8fbc6a', size: 3 });
  }
  fxBurst('trap', t.x, t.y, t.r);
}

function updateTraps(dt) {
  for (let i = traps.length - 1; i >= 0; i--) {
    const t = traps[i];
    t.life -= dt;
    if (t.arm > 0) t.arm -= dt;
    if (t.life <= 0) { traps.splice(i, 1); continue; }
    if (t.arm <= 0 && !t.snapped) {
      for (const e of enemies) {
        if (e.hp <= 0) continue;
        if (Math.hypot(e.x - t.x, e.y - t.y) < t.r + e.r) { snapTrap(t, e); break; }
      }
    }
  }
}

function runeTotal() {
  const r = player.runes || {};
  return (r.air || 0) + (r.fire || 0) + (r.law || 0) + (r.death || 0);
}

function essCap() {
  let cap = (player.m && player.m.ess2) ? 60 : 40;
  cap += Math.max(0, (player.essenceMax || 40) - 40);
  return cap;
}

function essCost() { return (player.m && player.m.ess3) ? 6 : 8; }

function tryCraftRunes() {
  const cost = essCost();
  const types = ['air', 'fire', 'law', 'death'];
  while ((player.essence || 0) >= cost) {
    player.essence -= cost;
    const r = types[Math.floor(rng() * types.length)];
    player.runes[r] = (player.runes[r] || 0) + 1;
    if (player.m && player.m.essC) player.runes.law = (player.runes.law || 0) + 1;
  }
}

function grantEssence(n) {
  player.essence = Math.min(essCap(), (player.essence || 0) + n);
  tryCraftRunes();
}

function runeDrainRate() {
  return (player.m && player.m.elemC) ? 0.75 : 1;
}

function runeBlink() {
  // Dash-like hop: displaces the player, never touches player.speed / addMoveSpeed.
  if (player.dashIframes > 0) return false;
  let dx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0);
  let dy = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0);
  if (joystick.active) { dx = joystick.x; dy = joystick.y; }
  if (Math.hypot(dx, dy) < 0.05) { dx = player.facing; dy = 0; }
  const mag = Math.hypot(dx, dy) || 1;
  const steps = (player.m && player.m.elem4) ? 7 : 5;
  for (let i = 0; i < steps; i++) {
    player.x += (dx / mag) * 19;
    player.y += (dy / mag) * 19;
    pushOutOfProps(player, player.r * PLAYER_FOOT);
  }
  player.dashIframes = Math.max(player.dashIframes, 0.18);
  player.invuln = Math.max(player.invuln, 0.18);
  for (let i = 0; i < 8; i++) {
    particles.push({ x: player.x, y: player.y, vx: frand(-50, 50), vy: frand(-50, 50), life: 0.25, color: '#7ec8e8', size: 3 });
  }
  return true;
}

function doOuraniaPulse() {
  const r = player.runes || { air:0, fire:0, law:0, death:0 };
  const spent = { air: r.air || 0, fire: r.fire || 0, law: r.law || 0, death: r.death || 0 };
  const n = spent.air + spent.fire + spent.law + spent.death;
  let mul = 1.15 + 0.07 * n;
  if (player.m && player.m.altar2) mul *= 1.25;
  const R = 150 + 3 * n;
  for (const e of enemies) {
    if (e.hp > 0 && dist(e, player) < R) hurt(e, Math.round(player.damage * mul), false, false, 'special');
  }
  if (player.m && player.m.altar3) {
    player.runes = {
      air: spent.air ? 1 : 0,
      fire: spent.fire ? 1 : 0,
      law: spent.law ? 1 : 0,
      death: spent.death ? 1 : 0
    };
  } else player.runes = { air:0, fire:0, law:0, death:0 };
  if (player.m && player.m.altar4) healP(18, 'special');
  if (player.m && player.m.altarC) player.runeAltar = { x: player.x, y: player.y, r: 70, life: 4, tick: 0 };
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    particles.push({ x: player.x, y: player.y, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, life: 0.45, color: '#7ec8e8', size: 5 });
  }
  floats.push({ x: player.x, y: player.y - 26, text: '◈ Ourania', life: 0.8, vy: -32, color: '#7ec8e8' });
  fxBurst('ourania', player.x, player.y, R);
}

function updateRunes(dt) {
  if (player.style !== 'runecrafter') return;
  const drain = runeDrainRate() * dt;
  player._airT = (player._airT || 0) + drain;
  player._fireT = (player._fireT || 0) + drain;
  player._lawT = (player._lawT || 0) + drain;
  if ((player.runes.air || 0) > 0 && player._airT >= 4) { player._airT = 0; player.runes.air--; }
  if ((player.runes.fire || 0) > 0 && player._fireT >= 2.5) { player._fireT = 0; player.runes.fire--; }
  player.lawBlinkCd = (player.lawBlinkCd || 0) - dt;
  if ((player.runes.law || 0) > 0 && player.lawBlinkCd <= 0) {
    if (runeBlink()) {
      player.runes.law--;
      player.lawBlinkCd = 4.5;
    }
  }
  if (player.m && player.m.essC) {
    player._hoodT = (player._hoodT || 18) - dt;
    if (player._hoodT <= 0) { player._hoodT = 18; grantEssence(8); }
  }
  if (player.runeAltar) {
    player.runeAltar.life -= dt; player.runeAltar.tick -= dt;
    if (player.runeAltar.tick <= 0) {
      player.runeAltar.tick = 1;
      if (Math.hypot(player.x - player.runeAltar.x, player.y - player.runeAltar.y) <= player.runeAltar.r)
        grantEssence(2);
    }
    if (player.runeAltar.life <= 0) player.runeAltar = null;
  }
}

function doSlayerStrike() {
  const M = player.m;
  let best = null, bd = player.range + 30;
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    const dd = dist(e, player);
    if (dd < bd) {
      if (!best || (isTaskEnemy(e) && !isTaskEnemy(best)) || dd < dist(best, player)) { best = e; bd = dd; }
    }
  }
  const markT = (M && M.hunt2) ? 7 : 4;
  const markMul = (M && M.hunt2) ? 1.30 : 1.18;
  const strike = (e, frac) => {
    if (!e || e.hp <= 0) return;
    let mul = 1.85 * frac;
    if (isTaskEnemy(e)) mul *= 1.25;
    let crit = !!(M && M.huntC && isTaskEnemy(e));
    hurt(e, Math.round(player.damage * mul), crit, false, 'special');
    e.slayerMark = markT;
    e._markMul = markMul;
    shots.push({ x: player.x, y: player.y, tx: e.x, ty: e.y, life: 0.18, col: '#c8b070', thick: 5, shape: 'slayer' });
    fxBurst('strike', player.x, player.y, Math.hypot(e.x - player.x, e.y - player.y) || 80, { ang: Math.atan2(e.y - player.y, e.x - player.x) });
  };
  if (best) strike(best, 1);
  if (M && M.hunt4) {
    let n = 0;
    for (const e of enemies) {
      if (e === best || e.hp <= 0 || !isTaskEnemy(e)) continue;
      if (dist(e, player) < player.range + 40) { strike(e, 0.60); if (++n >= 2) break; }
    }
  }
  floats.push({ x: player.x, y: player.y - 26, text: '🗡 Strike', life: 0.7, vy: -30, color: '#c8b070' });
}
