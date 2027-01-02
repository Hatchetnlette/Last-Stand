/* Last Stand Prototype 0.19h — items, bag, stash, take-home boss drops */
/* ========== 0.10a: IN-RUN ITEMS + 5-SLOT BAG ========== */
// Hatch: in-run only, 5 slots all classes, items only from timed/royal chests.
const ITEMS = {
  iron_plate:    { id:'iron_plate',    n:'Iron platebody',     icon:'🛡️', kind:'equip', slot:'body',   tier:'common',    armor:0.04, d:'+4% armour.' },
  iron_helm:     { id:'iron_helm',     n:'Iron helm',          icon:'⛑️', kind:'equip', slot:'helm',   tier:'common',    armor:0.02, d:'+2% armour.' },
  steel_plate:   { id:'steel_plate',   n:'Steel platebody',    icon:'🛡️', kind:'equip', slot:'body',   tier:'common',    armor:0.06, d:'+6% armour.' },
  steel_helm:    { id:'steel_helm',    n:'Steel helm',         icon:'⛑️', kind:'equip', slot:'helm',   tier:'common',    armor:0.03, d:'+3% armour.' },
  mith_plate:    { id:'mith_plate',    n:'Mithril platebody',  icon:'🛡️', kind:'equip', slot:'body',   tier:'uncommon',  armor:0.08, d:'+8% armour.' },
  mith_helm:     { id:'mith_helm',     n:'Mithril helm',       icon:'⛑️', kind:'equip', slot:'helm',   tier:'uncommon',  armor:0.04, d:'+4% armour.' },
  addy_plate:    { id:'addy_plate',    n:'Adamant platebody',  icon:'🛡️', kind:'equip', slot:'body',   tier:'uncommon',  armor:0.10, d:'+10% armour.' },
  addy_helm:     { id:'addy_helm',     n:'Adamant helm',       icon:'⛑️', kind:'equip', slot:'helm',   tier:'uncommon',  armor:0.05, d:'+5% armour.' },
  rune_plate:    { id:'rune_plate',    n:'Rune platebody',     icon:'🛡️', kind:'equip', slot:'body',   tier:'rare',      armor:0.12, d:'+12% armour.' },
  rune_helm:     { id:'rune_helm',     n:'Rune med helm',      icon:'⛑️', kind:'equip', slot:'helm',   tier:'rare',      armor:0.06, d:'+6% armour.' },
  dragon_med:    { id:'dragon_med',    n:'Dragon med helm',    icon:'🐉', kind:'equip', slot:'helm',   tier:'rare',      armor:0.08, dmg:0.05, d:'+8% armour, +5% damage.' },
  green_dhide:   { id:'green_dhide',   n:"Green d'hide body",  icon:'🟢', kind:'equip', slot:'body',   tier:'uncommon',  dmg:0.06, range:8,  d:'+6% damage, +8 range.' },
  red_dhide:     { id:'red_dhide',     n:"Red d'hide body",    icon:'🔴', kind:'equip', slot:'body',   tier:'uncommon',  dmg:0.08, range:12, d:'+8% damage, +12 range.' },
  black_dhide:   { id:'black_dhide',   n:"Black d'hide body",  icon:'⬛', kind:'equip', slot:'body',   tier:'rare',      dmg:0.10, range:16, d:'+10% damage, +16 range.' },
  mystic_top:    { id:'mystic_top',    n:'Mystic top',         icon:'✨', kind:'equip', slot:'body',   tier:'uncommon',  dmg:0.10, blast:10, d:'+10% damage, +10% splash radius.' },
  angler_jack:   { id:'angler_jack',   n:'Angler jacket',      icon:'🎣', kind:'equip', slot:'body',   tier:'uncommon',  dmg:0.08, magnet:20, d:'+8% damage, +20 pickup range.' },
  amulet_str:    { id:'amulet_str',    n:'Amulet of strength', icon:'📕', kind:'equip', slot:'jewelry',tier:'uncommon',  dmg:0.10, d:'+10% damage.' },
  amulet_def:    { id:'amulet_def',    n:'Amulet of defence',  icon:'📘', kind:'equip', slot:'jewelry',tier:'uncommon',  armor:0.06, d:'+6% armour.' },
  amulet_pow:    { id:'amulet_pow',    n:'Amulet of power',    icon:'📙', kind:'equip', slot:'jewelry',tier:'rare',      dmg:0.06, armor:0.04, d:'+6% damage, +4% armour.' },
  amulet_glory:  { id:'amulet_glory',  n:'Amulet of glory',    icon:'📿', kind:'equip', slot:'jewelry',tier:'rare',      glory:1, d:'+15% coins and skill XP this run.' },
  ring_life:     { id:'ring_life',     n:'Ring of life',       icon:'💚', kind:'equip', slot:'jewelry',tier:'rare',      life:1, d:'Once, survive a killing blow at 1 HP.' },
  ring_wealth:   { id:'ring_wealth',   n:'Ring of wealth',     icon:'💍', kind:'equip', slot:'jewelry',tier:'uncommon',  wealth:0.18, d:'+18% coins this run (uses the better of this and coin cards).' },
  cape_sara:     { id:'cape_sara',     n:'Saradomin cape',     icon:'🟦', kind:'equip', slot:'cape',   tier:'rare',      dmg:0.08, hp:8, d:'+8% damage, +8 max HP.' },
  cape_zam:      { id:'cape_zam',      n:'Zamorak cape',       icon:'🟥', kind:'equip', slot:'cape',   tier:'rare',      dmg:0.08, taken:0.05, d:'+8% damage, but you take 5% more.' },
  cape_guth:     { id:'cape_guth',     n:'Guthix cape',        icon:'🟩', kind:'equip', slot:'cape',   tier:'rare',      dmg:0.08, cd:0.95, d:'+8% damage, special cools 5% faster.' },
  fire_cape:     { id:'fire_cape',     n:'Fire cape',          icon:'🔥', kind:'equip', slot:'cape',   tier:'unique',    dmg:0.12, d:'+12% damage.' },
  abyssal_whip:  { id:'abyssal_whip',  n:'Abyssal whip',       icon:'〰️', kind:'equip', slot:'weapon', tier:'unique',    cls:'melee',  dmg:0.18, aspd:0.10, d:'Overrides your weapon. +18% damage, +10% attack speed (80% if not Melee).' },
  dark_bow:      { id:'dark_bow',      n:'Dark bow',           icon:'🏹', kind:'equip', slot:'weapon', tier:'unique',    cls:'ranged', darkbow:1, d:'Overrides your weapon. Every 6th attack fires a second shot at 70%.' },
  ancient_staff: { id:'ancient_staff', n:'Ancient staff',      icon:'🪵', kind:'equip', slot:'weapon', tier:'unique',    cls:'magic',  dmg:0.12, chill:0.4, d:'Overrides your weapon. +12% damage; hits chill 0.4s.' },
  heavy_harp:    { id:'heavy_harp',    n:'Heavy harpoon',      icon:'🔱', kind:'equip', slot:'weapon', tier:'unique',    cls:'fisher', dmg:0.15, pierce:3, net:15, d:'Overrides your weapon. +15% damage, pierces 3, Cast Net +15 px.' },
  crystal_bow:   { id:'crystal_bow',   n:'Crystal bow',        icon:'💎', kind:'equip', slot:'weapon', tier:'unique',    cls:'ranged', dmg:0.12, range:20, d:'Overrides your weapon. +12% damage, +20 range.' },
  granite_maul:  { id:'granite_maul',  n:'Granite maul',       icon:'🔨', kind:'equip', slot:'weapon', tier:'unique',    cls:'melee',  maul:1, d:'Overrides your weapon. Every 12s, a 70px knockback pulse.' },
  abyssal_dagger:{ id:'abyssal_dagger',n:'Abyssal dagger',     icon:'🗡', kind:'equip', slot:'weapon', tier:'unique',    cls:'thief',  dmg:0.15, crit:0.08, d:'Overrides your weapon. +15% damage, +8% crit (80% if not Thief).' },
  holy_book:     { id:'holy_book',     n:'Holy book',          icon:'📖', kind:'equip', slot:'weapon', tier:'unique',    cls:'priest', dmg:0.12, pray:10, d:'Overrides your weapon. +12% damage, +10 max prayer (80% if not Priest).' },
  infernal_axe:  { id:'infernal_axe',  n:'Infernal axe',       icon:'🪓', kind:'equip', slot:'weapon', tier:'unique',    cls:'woodcutter', dmg:0.15, sweep:10, d:'Overrides your weapon. +15% damage, wider cleave (80% if not Woodcutter).' },
  tome_of_fire:  { id:'tome_of_fire',  n:'Tome of fire',       icon:'📕', kind:'equip', slot:'weapon', tier:'unique',    cls:'firemaker', dmg:0.12, blast:8, d:'Overrides your weapon. +12% damage, fires last a little longer (80% if not Firemaker).' },
  ancient_sceptre:{ id:'ancient_sceptre',n:'Ancient sceptre',  icon:'💀', kind:'equip', slot:'weapon', tier:'unique',    cls:'necromancer', dmg:0.12, thrallLife:2, d:'Overrides your weapon. +12% damage, thralls last +2s (80% if not Necromancer).' },
  slayer_helm:   { id:'slayer_helm',   n:'Slayer helm',        icon:'🪖', kind:'equip', slot:'helm',   tier:'unique',    cls:'slayer', armor:0.05, task:0.08, d:'+5% armour, +8% damage to your current slayer task.' },
  magic_net:     { id:'magic_net',     n:'Magic butterfly net',icon:'🕸️', kind:'equip', slot:'weapon', tier:'unique',    cls:'hunter', dmg:0.12, trapLife:3, d:'Overrides your weapon. +12% damage, traps last +3s (80% if not Hunter).' },
  wicked_hood:   { id:'wicked_hood',   n:'Wicked hood',        icon:'🧢', kind:'equip', slot:'helm',   tier:'unique',    cls:'runecrafter', armor:0.03, ess:1, d:'+3% armour. Hits grant +1 extra essence.' },
  dharok_helm:   { id:'dharok_helm',   n:"Dharok's helm",      icon:'💀', kind:'set',   slot:'helm',   tier:'unique',    set:'dharok', d:'Dharok set. 1pc +4% dmg, 2pc +8%, 3pc more damage the lower your HP (up to +45%).' },
  dharok_body:   { id:'dharok_body',   n:"Dharok's platebody", icon:'💀', kind:'set',   slot:'body',   tier:'unique',    set:'dharok', d:'Dharok set. 1pc +4% dmg, 2pc +8%, 3pc more damage the lower your HP (up to +45%).' },
  dharok_axe:    { id:'dharok_axe',    n:"Dharok's greataxe",  icon:'🪓', kind:'set',   slot:'weapon', tier:'unique',    set:'dharok', cls:'melee', d:'Overrides your weapon. Counts as a Dharok piece.' },
  trout:         { id:'trout',         n:'Trout',              icon:'🐟', kind:'food',  slot:'trinket',tier:'common',    magnet:10, d:'A modest catch. +10 pickup range.' },
  lobster:       { id:'lobster',       n:'Lobster',            icon:'🦞', kind:'food',  slot:'trinket',tier:'common',    hp:8, d:'A hearty catch. +8 max HP.' },
  swordfish:     { id:'swordfish',     n:'Swordfish',          icon:'🐟', kind:'food',  slot:'trinket',tier:'uncommon',  aspd:0.08, d:'Swift and sharp. +8% attack speed.' },
  shark:         { id:'shark',         n:'Shark',              icon:'🦈', kind:'food',  slot:'trinket',tier:'rare',      dmg:0.06, kh:4, d:'Apex predator. +6% damage, and heal 4 HP on each kill.' },
  manta:         { id:'manta',         n:'Manta ray',          icon:'🪸', kind:'food',  slot:'trinket',tier:'unique',    hp:10, xp:0.12, regen:2, d:'A rare ocean bounty. +10 max HP, +12% skill XP this run, and regenerate 2 HP per second.' },
  att_pot:       { id:'att_pot',       n:'Attack potion',      icon:'🧪', kind:'potion',slot:'potion', tier:'common',    pot:'atk',  mul:0.15, dur:20, d:'+15% damage for 20s.' },
  super_att:     { id:'super_att',     n:'Super attack',       icon:'🧪', kind:'potion',slot:'potion', tier:'uncommon',  pot:'atk',  mul:0.25, dur:20, d:'+25% damage for 20s.' },
  super_rest:    { id:'super_rest',    n:'Super restore',      icon:'🧪', kind:'potion',slot:'potion', tier:'rare',      pot:'restore', d:'Heal 30 and shorten special cooldown by 2s. Priest also restores 20 prayer points.' },
  pray_pot:      { id:'pray_pot',      n:'Prayer potion',      icon:'🙏', kind:'potion',slot:'potion', tier:'rare',      pot:'pray', dur:8, d:'8s of +20% damage reduction. Priest also restores 32 prayer points.' },
  brew:          { id:'brew',          n:'Saradomin brew',     icon:'🍺', kind:'potion',slot:'potion', tier:'rare',      pot:'brew', d:'+40 HP (can overheal 20). −8% damage for 15s.' },
  stamina:       { id:'stamina',       n:'Stamina potion',     icon:'💛', kind:'potion',slot:'potion', tier:'uncommon',  pot:'stam', dur:8, d:'8s of faster dash recharge (does not raise move-speed cap).' }
};

const ITEM_POOL = {
  common:    ['iron_plate','iron_helm','steel_plate','steel_helm','trout','lobster','att_pot'],
  uncommon:  ['mith_plate','mith_helm','addy_plate','addy_helm','green_dhide','red_dhide','mystic_top','angler_jack','amulet_str','amulet_def','ring_wealth','swordfish','super_att','stamina'],
  rare:      ['rune_plate','rune_helm','dragon_med','black_dhide','amulet_pow','amulet_glory','ring_life','cape_sara','cape_zam','cape_guth','shark','super_rest','pray_pot','brew'],
  unique:    ['fire_cape','abyssal_whip','dark_bow','ancient_staff','heavy_harp','crystal_bow','granite_maul','abyssal_dagger','holy_book','infernal_axe','tome_of_fire','ancient_sceptre','slayer_helm','magic_net','wicked_hood','dharok_helm','dharok_body','dharok_axe','manta']
};

function itemDef(id) { return ITEMS[id] || ITEMS[id && id.id] || null; }

function itemClone(id, qty) { return { id: typeof id === 'string' ? id : id.id, qty: qty || 1 }; }

function rollItemTier(royal) {
  const t = elapsed, r = rngNext('loot');
  if (royal) {
    if (r < 0.20) return 'uncommon';
    if (r < 0.75) return 'rare';
    return 'unique';
  }
  if (t < 300) { // 0–4:59
    if (r < 0.80) return 'common';
    if (r < 0.98) return 'uncommon';
    return 'rare';
  }
  if (t < 600) { // 5–9:59
    if (r < 0.55) return 'common';
    if (r < 0.90) return 'uncommon';
    if (r < 0.99) return 'rare';
    return 'unique';
  }
  if (r < 0.35) return 'common';
  if (r < 0.75) return 'uncommon';
  if (r < 0.95) return 'rare';
  return 'unique';
}

function rollItem(royal) {
  const tier = rollItemTier(royal);
  const pool = ITEM_POOL[tier];
  const id = pool[Math.floor(rngNext('loot') * pool.length)];
  return itemClone(id, 1);
}

function itemWearable(d) {
  return d && (d.kind === 'equip' || d.kind === 'set' || d.kind === 'food');
}

function itemIsWorn(it) {
  if (!it) return false;
  const d = itemDef(it.id);
  return !!(d && itemWearable(d) && wornOf(d.slot) === it);
}

function wornOf(slot) {
  let best = null, bestI = -1;
  bag.forEach((it, i) => {
    const d = itemDef(it.id);
    if (!d || d.slot !== slot || !itemWearable(d)) return;
    if (it.pin || bestI < 0) { best = it; bestI = i; }
  });
  // last-tapped pin wins; otherwise the last item of that slot in the bag
  const pinned = bag.find(it => it.pin && itemDef(it.id) && itemDef(it.id).slot === slot);
  if (pinned) return pinned;
  for (let i = bag.length - 1; i >= 0; i--) {
    const d = itemDef(bag[i].id);
    if (d && d.slot === slot && itemWearable(d)) return bag[i];
  }
  return null;
}

function refreshItems() {
  const st = {
    armor:0, dmg:1, aspd:1, range:0, magnet:0, wealth:0, gloryCoin:0, gloryXp:0,
    taken:0, cd:1, blast:0, net:0, pierce:0, chill:0, darkbow:0, maul:0, hp:0,
    unique:null, dharok:0, kh:0, regen:0, xp:0, spd:0
  };
  const seen = {};
  for (const slot of ['body','helm','jewelry','cape','weapon','trinket']) {
    const it = wornOf(slot);
    if (!it) continue;
    const d = itemDef(it.id);
    if (!d) continue;
    seen[slot] = d;
    if (d.set === 'dharok') st.dharok++;
    let scale = 1;
    if (d.slot === 'weapon' && d.cls && d.cls !== player.style) scale = 0.80;
    const pwr = it.fromStash ? STASH_WEAR_SCALE : 1; // 0.19e5: stash wear is half strength
    st.armor += (d.armor || 0) * pwr;
    st.dmg += (d.dmg || 0) * scale * pwr;
    st.aspd += (d.aspd || 0) * scale * pwr;
    st.range += (d.range || 0) * pwr;
    st.magnet += (d.magnet || 0) * pwr;
    if (d.wealth) st.wealth = Math.max(st.wealth, d.wealth * pwr);
    if (d.glory) { st.gloryCoin = 0.15 * pwr; st.gloryXp = 0.15 * pwr; }
    st.taken += (d.taken || 0) * pwr;
    if (d.cd) st.cd *= (1 - (1 - d.cd) * pwr);
    st.blast += (d.blast || 0) * pwr;
    st.net += (d.net || 0) * pwr;
    if (d.pierce) st.pierce = Math.max(1, Math.round(d.pierce * pwr));
    if (d.chill) st.chill = d.chill * pwr;
    if (d.darkbow) st.darkbow = pwr;
    if (d.maul) st.maul = pwr;
    if (d.hp) st.hp += d.hp * pwr;
    if (d.kh) st.kh += d.kh * pwr;
    if (d.regen) st.regen += d.regen * pwr;
    if (d.xp) st.xp += d.xp * pwr;
    if (d.spd) st.spd += d.spd * pwr;
    if (d.crit) st.crit = (st.crit || 0) + d.crit * scale * pwr;
    if (d.pray) st.pray = (st.pray || 0) + d.pray * pwr;
    if (d.sweep) st.sweep = (st.sweep || 0) + d.sweep * pwr;
    if (d.slot === 'weapon') st.unique = d;
  }
  if (st.dharok === 1) st.dmg += 0.04;
  else if (st.dharok >= 2) st.dmg += 0.08;
  player.itemArmor = st.armor;
  player.itemDmg = st.dmg > STAT_CAPS.itemDmg.max ? capStat('itemDmg', st.dmg) : st.dmg; // 0.18c2 cap
  player.itemAspd = st.aspd;
  player.itemRange = st.range;
  player.itemMagnet = st.magnet;
  player.itemWealth = st.wealth;
  player.itemGloryC = st.gloryCoin;
  player.itemGloryX = st.gloryXp;
  player.itemTaken = st.taken;
  player.itemCd = st.cd;
  player.itemBlast = st.blast;
  player.itemNet = st.net;
  player.itemPierce = st.pierce;
  player.itemChill = st.chill;
  player.itemDarkbow = st.darkbow;
  player.itemMaul = st.maul;
  player.itemHp = st.hp;
  player.itemUnique = st.unique;
  player.itemDharok = st.dharok;
  // 0.11a unique extras (dagger crit, holy book prayer, infernal axe cleave, tome fire duration)
  // 0.12c: also remove those bonuses when the unique is dropped or swapped off
  const newCrit = st.crit || 0;
  if ((player._itemCritApplied || 0) !== newCrit) {
    player.crit = (player.crit || 0) - (player._itemCritApplied || 0) + newCrit;
    player._itemCritApplied = newCrit;
  }
  const newPray = st.pray || 0;
  if (player.prayMax || player._itemPrayApplied) {
    const delta = newPray - (player._itemPrayApplied || 0);
    if (delta) {
      player.prayMax = Math.max(0, (player.prayMax || 0) + delta);
      if (delta > 0) player.pray = Math.min(player.prayMax, (player.pray || 0) + delta);
      else player.pray = Math.min(player.prayMax, player.pray || 0);
      player._itemPrayApplied = newPray;
    }
  }
  const newSweep = st.sweep || 0;
  if ((player._itemSweepApplied || 0) !== newSweep) {
    player.sweep = (player.sweep || 0) + (newSweep - (player._itemSweepApplied || 0));
    player._itemSweepApplied = newSweep;
  }
  const wornW = wornOf('weapon');
  const stashW = wornW && wornW.fromStash ? STASH_WEAR_SCALE : 1;
  player.itemFireDur = st.unique && st.unique.id === 'tome_of_fire' ? (1 + 0.2 * stashW) : 1;
  player.itemThrallLife = (st.unique && st.unique.id === 'ancient_sceptre' ? (st.unique.thrallLife || 2) : 0) * (st.unique && st.unique.cls && st.unique.cls !== player.style ? 0.80 : 1) * stashW;
  player.itemTask = 0;
  player.itemTrapLife = (st.unique && st.unique.id === 'magic_net' ? (st.unique.trapLife || 3) : 0) * (st.unique && st.unique.cls && st.unique.cls !== player.style ? 0.80 : 1) * stashW;
  player.itemEss = 0;
  for (const slot of ['body','helm','jewelry','cape','weapon','trinket']) {
    const it = wornOf(slot); if (!it) continue;
    const d = itemDef(it.id); if (!d) continue;
    const pwr = it.fromStash ? STASH_WEAR_SCALE : 1;
    if (d.task) player.itemTask += d.task * pwr;
    if (d.ess) player.itemEss += d.ess * pwr;
  }
  player.itemKh = st.kh || 0;
  player.itemRegen = st.regen || 0;
  player.itemXp = st.xp || 0;
  const newSpd = st.spd || 0;
  if ((player._itemSpdApplied || 0) !== newSpd) {
    addMoveSpeed(player, newSpd - (player._itemSpdApplied || 0));
    player._itemSpdApplied = newSpd;
  }
  if (st.hp && player.maxHp && player._itemHpApplied !== st.hp) {
    const delta = st.hp - (player._itemHpApplied || 0);
    player.maxHp += delta;
    player.hp = Math.max(1, player.hp + Math.max(0, delta));
    player._itemHpApplied = st.hp;
  } else if (!st.hp && player._itemHpApplied) {
    player.maxHp = Math.max(1, player.maxHp - player._itemHpApplied);
    player.hp = Math.min(player.hp, player.maxHp);
    player._itemHpApplied = 0;
  }
  if (typeof applyStyle === 'function' && player.style) applyStyle(player.style);
  renderBag();
}

function coinMul() {
  return 1 + Math.max(coinBonusNow(), Number(player.itemWealth)||0, Number(player.itemGloryC)||0); // 0.18c2: coin cards soft-capped (Store never)
}

function armorNow() {
  return Math.min(armorCap(), (player.armor || 0) + (player.itemArmor || 0));
}

function dmgTakenNow() {
  let m = (player.dmgTaken || 1) * (1 + (player.itemTaken || 0));
  if (player.potPray > 0) m *= 0.80;
  if (player.sanctum > 0) m *= 0.60; // 0.11a Priest Holy Bolt sanctuary
  if (player.campfireDR > 0) m *= 0.90;
  if (player.altar && Math.hypot(player.x - player.altar.x, player.y - player.altar.y) <= player.altar.r) m *= 0.85;
  if (player.style === 'priest' && (player.pray || 0) > 0) {
    let dr = 0.15; // 0.15b: base prayer DR 0.22 -> 0.15 (Protect nodes keep 0.28 / 0.35)
    if (player.m && player.m.prot1) dr = 0.28;
    if (player.m && player.m.protC) dr = 0.35;
    m *= (1 - dr);
  }
  if (player.style === 'firemaker') {
    m *= 0.78; // innate smoke-hardened DR; standing in a fire adds a little more
    if (fires.some(f => Math.hypot(player.x - f.x, player.y - f.y) < f.r)) m *= 0.90;
  }
  if (player.style === 'necromancer' && player.m && player.m.soul4 && thralls.some(th => th.hp > 0)) m *= 0.92;
  if (player._slayerTaken) m *= player._slayerTaken;
  if (player.graniteStill && (player.stillT || 0) < 1.0) m *= 0.75; // 0.18b: Granite skin now works while moving (or 1s after)
  { const pk = plantedK(); if (pk > 0) m *= 1 + plantTaken() * pk; } // 0.18b Melee Planted (0.18c: eased by Fortitude)
  { const sw = swarmedMul(); if (sw > 1) m *= sw; } { const gm = guardMul(); if (gm < 1) m *= gm; } { const eg = evoGuardMul(); if (eg < 1) m *= eg; } /* 0.18d guard stacks (TAKEN_FLOOR still applies) */ // 0.18c Swarmed: a long stand-still from 20:00 gets steadily more dangerous
  return m;
}

function canStack(it) {
  const d = itemDef(it.id);
  return d && d.kind === 'potion';
}

function tryAddItem(it) {
  const d = itemDef(it.id);
  if (!d) return true;
  // same-or-worse body/helm already worn → convert to a little treasure so the bag is not clogged
  if (!it.takeHome && (d.slot === 'body' || d.slot === 'helm') && itemWearable(d)) {
    const have = wornOf(d.slot);
    const rank = { common:1, uncommon:2, rare:3, unique:4 };
    if (have && (rank[itemDef(have.id).tier] || 0) >= (rank[d.tier] || 0) && itemDef(have.id).slot === d.slot && d.tier !== 'unique') {
      const coins = Math.round((12 + elapsed / 8) * coinMul());
      addRunGold(coins);
      floats.push({ x: player.x, y: player.y - 24, text: '+' + coins + ' ◆', life: 0.8, vy: -34, color: '#ffd24a' });
      toast(d.n + ' sold for coins (you already have equal or better).'); sfx('pickup');
      return true;
    }
  }
  // 0.13b: a second copy of the same worn food/trinket sells (different foods can share the bag)
  if (!it.takeHome && d.slot === 'trinket' && itemWearable(d) && bag.some(b => b.id === it.id)) {
    const coins = Math.round((12 + elapsed / 8) * coinMul());
    addRunGold(coins);
    floats.push({ x: player.x, y: player.y - 24, text: '+' + coins + ' ◆', life: 0.8, vy: -34, color: '#ffd24a' });
    toast(d.n + ' sold for coins (you already have one).'); sfx('pickup');
    return true;
  }
  if (canStack(it)) {
    const ex = bag.find(b => b.id === it.id);
    if (ex && ex.qty < 3) { ex.qty = Math.min(3, ex.qty + (it.qty || 1)); refreshItems(); toast(d.n + ' added to bag'); sfx('pickup'); return true; }
    if (ex && ex.qty >= 3 && bag.length >= BAG_SLOTS) return false;
    if (ex && ex.qty >= 3) { /* need a new slot? treat as full stack, convert extras to coins if no room later */ }
  }
  if (bag.length >= BAG_SLOTS) return false;
  const row = { id: it.id, qty: it.qty || 1 };
  if (it.takeHome) row.takeHome = true;
  if (it.fromStash) row.fromStash = true;
  if (it.pin) row.pin = true;
  bag.push(row);
  refreshItems();
  toast(it.takeHome ? ('Take-home: ' + d.n) : ('Found: ' + d.n));
  sfx('pickup');
  return true;
}

// 0.19a2 (Hatch t139u + t140u): an item YOU drop is gone the moment you drop it — no timer, no blink, nothing left on the floor,
// so no edge arrow / minimap dot and no bag-full sheet reopening when you walk back. One rule per way of dropping:
//   leave = "Leave it" on the bag-full sheet, swap = swapped out of a full bag, drop = Drop button in the bag tooltip.
// keep:true puts that kind back on the ground exactly like 0.19a. Mini-boss luck drops, chests, caches, magnets and orbs
// never pass through here, so they are untouched. No RNG is used. Fail-safe: if the rule lookup throws, the rule switches
// off for the session and every drop goes to the ground as in 0.19a.
let GROUND_RULES = { leave: { keep: false }, swap: { keep: false }, drop: { keep: false } };

const groundRuleState = { on: true, err: '', deleted: 0 };

function groundKeeps(why) {
  if (!groundRuleState.on) return true;
  try { const r = GROUND_RULES[why]; return r ? !!r.keep : true; }
  catch (e) { groundRuleState.on = false; groundRuleState.err = String(e && e.message || e); noteErr('other', e, 'ground rules'); return true; }
}

function dropItemOnGround(it, x, y, why) {
  // returns true when the item went to the ground (0.19a behaviour), false when it was deleted on the spot
  if (!groundKeeps(why)) { groundRuleState.deleted++; return false; }
  // Left/dropped items stay on the ground until you walk away, then walk back over them.
  // Otherwise Leave/Drop puts the find at your feet (player.r+16 pickup, plus magnet) and
  // the bag-full sheet reopens on the next tick — or a manual drop is instantly bagged/sold.
  groundItems.push({ x: x, y: y, id: it.id, qty: it.qty || 1, t: 0, ignore: true, noPull: true });
  return true;
}

function droppedMsg(id, onGround) { const d = itemDef(id); const n = d && d.n ? d.n : 'Item'; return onGround ? n + ' left on the ground' : '💨 ' + n + ' discarded'; }

function offerItem(it) {
  if (tryAddItem(it)) return;
  bagQueue.push(it);
  if (!bagging) openBagFull();
}

function openBagFull() {
  if (!bagQueue.length) return;
  bagging = true;
  hideToast();
  stopLoop();
  resetJoystick();
  const it = bagQueue[0], d = itemDef(it.id);
  try { // 0.19a2
    const kl = groundKeeps('leave'), ks = groundKeeps('swap');
    $('bagLeave').textContent = kl ? 'Leave it on the ground' : 'Discard it';
    $('bagFullHint').textContent = 'Choose a slot to swap' + (ks ? '' : ' (the old item is discarded)') + (kl ? ', or leave the find on the ground.' : ', or discard the find.');
  } catch (e) { /* wording only */ }
  $('bagFullName').textContent = (d.icon || '') + ' ' + d.n;
  $('bagFullDesc').textContent = d.d;
  const row = $('bagFullSlots');
  row.innerHTML = bag.map((b, i) => {
    const bd = itemDef(b.id);
    return '<button type="button" data-swap="' + i + '" title="' + (bd ? bd.n : '') + '">' + (bd ? bd.icon : '?') + (b.qty > 1 ? '<span class="bq">' + b.qty + '</span>' : '') + '</button>';
  }).join('');
  row.querySelectorAll('[data-swap]').forEach(btn => btn.onclick = () => {
    const i = +btn.dataset.swap;
    const incoming = bagQueue.shift();
    const evicted = bag[i];
    bag[i] = { id: incoming.id, qty: incoming.qty || 1 };
    if (incoming.takeHome) bag[i].takeHome = true;
    if (incoming.fromStash) bag[i].fromStash = true;
    const onG = dropItemOnGround(evicted, player.x + 18, player.y + 8, 'swap');
    refreshItems();
    closeBagFullOrNext();
    if (!toastBlocked()) toast(droppedMsg(evicted.id, onG));
  });
  $('bagLeave').onclick = () => {
    const incoming = bagQueue.shift();
    const onG = dropItemOnGround(incoming, player.x + 18, player.y + 8, 'leave');
    closeBagFullOrNext();
    if (!toastBlocked()) toast(droppedMsg(incoming.id, onG));
  };
  document.body.classList.add('bagging');
  $('bagFull').style.display = 'flex';
}

function closeBagFullOrNext() {
  if (bagQueue.length) { openBagFull(); return; }
  bagging = false;
  document.body.classList.remove('bagging');
  $('bagFull').style.display = 'none';
  if (playing && !paused && !leveling) startLoop();
}

function renderBag() {
  const el = $('bagHud');
  if (!el) return;
  if (!playing) { el.style.display = 'none'; return; }
  el.style.display = 'flex';
  let h = '';
  for (let i = 0; i < BAG_SLOTS; i++) {
    const it = bag[i], d = it && itemDef(it.id);
    const on = bagTipIdx === i ? ' on' : '';
    const worn = itemIsWorn(it) ? ' worn' : '';
    const home = it && it.takeHome ? ' takehome' : '';
    h += '<button type="button" class="bagslot' + on + worn + home + '" data-bag="' + i + '"' +
      (d ? ' aria-label="' + d.n + '"' : '') + '>' +
      (d ? d.icon : '') + (d && it.qty > 1 ? '<span class="bq">' + it.qty + '</span>' : '') + '</button>';
  }
  el.innerHTML = h;
  el.querySelectorAll('[data-bag]').forEach(btn => {
    const i = +btn.dataset.bag;
    btn.onclick = ev => { ev.stopPropagation(); tapBagSlot(i); };
    btn.onpointerenter = ev => { if (ev.pointerType === 'mouse') hoverBagSlot(i); };
    btn.onpointerleave = ev => { if (ev.pointerType === 'mouse') scheduleHideBagTip(); };
  });
}

let bagTipSticky = false;

let bagTipHoverTimer = 0;

function bagTipHtml(i) {
  const it = bag[i], d = it && itemDef(it.id);
  if (!d) return '';
  const worn = itemIsWorn(it);
  let extra = '';
  if (d.kind === 'potion') extra = ' Tap again or Use to drink.';
  else if (worn) extra = ' Worn while in your bag.';
  else if (itemWearable(d)) extra = ' Tap to wear this one.';
  if (it.takeHome) extra += ' Marked take-home: extract to stash it; death loses it.';
  if (it.fromStash) extra += ' From stash, worn at half strength.';
  return '<div class="tn">' + d.icon + ' ' + d.n + (it.qty > 1 ? ' ×' + it.qty : '') +
    (worn ? ' <span class="tw">Worn</span>' : '') + (it.takeHome ? ' <span class="tw">Take-home</span>' : '') + (it.fromStash ? ' <span class="tw">Stash ½</span>' : '') + '</div>' +
    '<div class="td">' + d.d + extra + '</div>' +
    (d.kind === 'potion' ? '<button type="button" id="bagUse">Use</button>' : '') +
    '<button type="button" id="bagDrop">Drop</button>';
}

function bindBagTipButtons(i) {
  if ($('bagUse')) $('bagUse').onclick = ev => { ev.stopPropagation(); useBagItem(i); };
  if ($('bagDrop')) $('bagDrop').onclick = ev => {
    ev.stopPropagation();
    const gone = bag.splice(i, 1)[0];
    const onG = dropItemOnGround(gone, player.x + 18, player.y + 8, 'drop');
    hideBagTip(); refreshItems();
    toast(gone.takeHome ? ((itemDef(gone.id) || {}).n + ' take-home discarded and lost') : droppedMsg(gone.id, onG));
  };
  const tip = $('bagTip');
  if (tip) {
    tip.onpointerenter = () => { if (bagTipHoverTimer) { clearTimeout(bagTipHoverTimer); bagTipHoverTimer = 0; } };
    tip.onpointerleave = ev => { if (ev.pointerType === 'mouse') scheduleHideBagTip(); };
  }
}

function showBagTip(i, sticky) {
  const it = bag[i], d = it && itemDef(it.id);
  if (!d) { hideBagTip(); return; }
  if (bagTipHoverTimer) { clearTimeout(bagTipHoverTimer); bagTipHoverTimer = 0; }
  bagTipIdx = i;
  if (sticky) bagTipSticky = true;
  const tip = $('bagTip');
  tip.innerHTML = bagTipHtml(i);
  tip.style.display = 'block';
  bindBagTipButtons(i);
  renderBag();
}

function scheduleHideBagTip() {
  if (bagTipSticky) return;
  if (bagTipHoverTimer) clearTimeout(bagTipHoverTimer);
  bagTipHoverTimer = setTimeout(() => { bagTipHoverTimer = 0; if (!bagTipSticky) hideBagTip(); }, 220);
}

function hoverBagSlot(i) {
  const it = bag[i], d = it && itemDef(it.id);
  if (!d) return;
  if (bagTipSticky && bagTipIdx === i) return;
  if (bagTipSticky && bagTipIdx !== i) return; // keep the tapped tip until they tap outside
  showBagTip(i, false);
}

function hideBagTip() {
  bagTipIdx = -1;
  bagTipSticky = false;
  if (bagTipHoverTimer) { clearTimeout(bagTipHoverTimer); bagTipHoverTimer = 0; }
  if ($('bagTip')) $('bagTip').style.display = 'none';
  renderBag();
}

function tapBagSlot(i) {
  const it = bag[i], d = it && itemDef(it.id);
  if (!d) { hideBagTip(); return; }
  if (bagTipSticky && bagTipIdx === i && d.kind === 'potion') { useBagItem(i); return; }
  // last-tapped wearable of a slot becomes the worn one
  if (itemWearable(d)) {
    bag.forEach(b => { if (itemDef(b.id) && itemDef(b.id).slot === d.slot) b.pin = false; });
    it.pin = true;
    refreshItems();
  }
  showBagTip(i, true);
}

function useBagItem(i) {
  const it = bag[i], d = it && itemDef(it.id);
  if (!d || d.kind !== 'potion') return;
  if (d.pot === 'atk') {
    player.potAtk = d.dur; player.potAtkMul = d.mul;
  } else if (d.pot === 'restore') {
    const rsB = player.hp; // 0.19e3
    player.hp = Math.min(player.maxHp + (player.brewOver || 0), player.hp + 30);
    const rs30 = (typeof furyOutside19e3 === 'function' && furyOutside19e3(1) !== 1) ? (player.hp - rsB) * 0.5 : player.hp - rsB; if (rs30 !== player.hp - rsB) player.hp = rsB + rs30; // 0.19e3 Barbarian Fury halves it
    player.specialCd = Math.max(0, (player.specialCd || 0) - 2);
    healSplat((typeof furyOutside19e3 === 'function' && furyOutside19e3(1) !== 1) ? rs30 : 30);
    refillPray(20);
  } else if (d.pot === 'pray') {
    player.potPray = d.dur;
    refillPray(32);
  } else if (d.pot === 'brew') {
    player.hp += (typeof furyOutside19e3 === 'function') ? furyOutside19e3(40) : 40; // 0.19e3
    const over = Math.max(0, player.hp - player.maxHp);
    player.brewOver = Math.min(20, over);
    player.hp = Math.min(player.maxHp + 20, player.hp);
    player.potBrew = 15;
  } else if (d.pot === 'stam') {
    player.potStam = d.dur;
  }
  it.qty = (it.qty || 1) - 1;
  if (it.qty <= 0) bag.splice(i, 1);
  hideBagTip();
  refreshItems();
}

function drawGroundItems() {
  for (const g of groundItems) {
    const d = itemDef(g.id);
    const bob = Math.sin((g.t || 0) * 3) * 2;
    ctx.font = '16px system-ui,Segoe UI,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(g.x, g.y + 8, 9, 4, 0, 0, 7); ctx.fill();
    if (g.takeHome) {
      ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(g.x, g.y + bob, 14, 0, 7); ctx.stroke();
      ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 9px system-ui,Segoe UI,sans-serif';
      ctx.fillText('HOME', g.x, g.y + 18 + bob);
      ctx.font = '16px system-ui,Segoe UI,sans-serif';
    }
    ctx.fillText(d ? d.icon : '?', g.x, g.y + bob);
  }
}

function orbVisualR(o) {
  const v = Math.max(0, (o.xp || 0) + (o.gold || 0) * 3);
  return Math.min(18, Math.max(o.elite ? 9 : 6, 5.5 + Math.sqrt(v) * 0.32));
}

function mergeOrbs(keep, extra) {
  // Combine two orbs into one bigger orb. XP and coins are added exactly; nothing is dropped.
  const w1 = (keep.xp || 0) + (keep.gold || 0) + 0.01;
  const w2 = (extra.xp || 0) + (extra.gold || 0) + 0.01;
  const w = w1 + w2;
  keep.x = (keep.x * w1 + extra.x * w2) / w;
  keep.y = (keep.y * w1 + extra.y * w2) / w;
  keep.xp = (keep.xp || 0) + (extra.xp || 0);
  keep.gold = (keep.gold || 0) + (extra.gold || 0);
  if (extra.elite) keep.elite = true;
  if (extra.home) keep.home = true;
  keep.r = orbVisualR(keep);
  keep.age = Math.min(keep.age || 0, extra.age || 0);
  return keep;
}

function nearestOrbIndex(i, skipHome) {
  const a = orbs[i];
  let ni = -1, nd = Infinity;
  for (let j = 0; j < orbs.length; j++) {
    if (j === i) continue;
    const b = orbs[j];
    if (skipHome && b.home) continue;
    const dx = a.x - b.x, dy = a.y - b.y, d = dx * dx + dy * dy;
    if (d < nd) { nd = d; ni = j; }
  }
  return ni;
}

function mergeOrbsNearby() {
  // Piles sitting on the same spot combine. Total XP and coins are preserved exactly.
  const R2 = ORB_CLOSE * ORB_CLOSE;
  let guard = 0;
  for (;;) {
    if (orbs.length < 2 || guard++ > 80) break;
    let found = false;
    outer: for (let i = 0; i < orbs.length; i++) {
      const a = orbs[i];
      if (a.home) continue;
      for (let j = i + 1; j < orbs.length; j++) {
        const b = orbs[j];
        if (b.home) continue;
        const dx = a.x - b.x, dy = a.y - b.y;
        if (dx * dx + dy * dy <= R2) {
          mergeOrbs(a, b);
          orbs.splice(j, 1);
          found = true;
          break outer;
        }
      }
    }
    if (!found) break;
  }
}

function mergeOldFarOrbs() {
  // Old or far leftover orbs merge into a neighbour so the field stays tidy.
  // They are never deleted and never auto-collected — the XP and coins stay on the map.
  if (orbs.length < 2) return;
  const px = player ? player.x : 0, py = player ? player.y : 0;
  const avoid = (player && (player.magnet + (player.itemMagnet || 0))) || 0;
  const avoid2 = avoid * avoid;
  let n = 0;
  for (let i = orbs.length - 1; i >= 0 && n < 8; i--) {
    const a = orbs[i];
    if (a.home) continue;
    const d2 = (a.x - px) * (a.x - px) + (a.y - py) * (a.y - py);
    if (avoid2 && d2 < avoid2) continue;
    const far = d2 >= ORB_FAR_MERGE * ORB_FAR_MERGE;
    const old = (a.age || 0) >= ORB_AGE_MERGE;
    if (!far && !old) continue;
    const ni = nearestOrbIndex(i, true);
    if (ni < 0) continue;
    mergeOrbs(orbs[ni], a);
    orbs.splice(i, 1);
    n++;
  }
}

function enforceOrbCap() {
  if (orbs.length <= ORB_CAP) return;
  // Merge the farthest orb into its nearest neighbour until we are at the cap. Total XP and gold are preserved.
  while (orbs.length > ORB_CAP) {
    let fi = 0, fd = -1;
    const px = player ? player.x : 0, py = player ? player.y : 0;
    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i], d = (o.x - px) * (o.x - px) + (o.y - py) * (o.y - py);
      if (d > fd) { fd = d; fi = i; }
    }
    const ni = nearestOrbIndex(fi, false);
    if (ni < 0) break;
    mergeOrbs(orbs[ni], orbs[fi]);
    orbs.splice(fi, 1);
  }
}

function cleanupOrbs() {
  mergeOrbsNearby();
  mergeOldFarOrbs();
  enforceOrbCap();
}

function maybeDropMagnet(e) {
  // 0.13a: a pure low-chance roll on a kill. No timer or schedule.
  if (!e || e.boss || e.penance || e.penanceFlee) return false;
  const chance = e.elite ? MAGNET_ELITE_CHANCE : MAGNET_CHANCE;
  if (rngNext('loot') >= chance) return false;
  magnets.push({ x: e.x, y: e.y, t: Math.random() * 6, r: 16 });
  return true;
}

function triggerMagnet(m) {
  for (const o of orbs) o.home = true;
  toast('🧲 Magnet! All orbs pulled in');
  const x = (m && m.x) || player.x, y = (m && m.y) || player.y;
  floats.push({ x, y: y - 26, text: '🧲 Magnet!', life: 1.0, vy: -34, color: '#7ae0ff' });
  sfx('pickup');
  shake = Math.max(shake, 0.18);
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * 6.283, v = frand(60, 180);
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.45, color: i % 2 ? '#7ae0ff' : '#ffd24a', size: 4 });
  }
}

function updateMagnets(dt) {
  const pull = ((player.magnet || 0) + (player.itemMagnet || 0)) * 0.5;
  for (const m of magnets) {
    m.t = (m.t || 0) + dt;
    const d = dist(player, m);
    if (d < pull) {
      const od = d || 1;
      m.x += (player.x - m.x) / od * 160 * dt;
      m.y += (player.y - m.y) / od * 160 * dt;
    }
    if (d < player.r + 18) { m.got = true; triggerMagnet(m); }
  }
  if (magnets.some(m => m.got)) magnets = magnets.filter(m => !m.got);
}

function drawMagnets() {
  for (const m of magnets) {
    const bob = Math.sin((m.t || 0) * 4) * 3;
    const pulse = 0.35 + 0.25 * Math.sin((m.t || 0) * 6);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(m.x, m.y + 12, 12, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(122,224,255,' + pulse + ')';
    ctx.beginPath(); ctx.arc(m.x, m.y + bob, 20, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(m.x, m.y + bob, 14 + Math.sin((m.t || 0) * 8) * 2, 0, 7); ctx.stroke();
    ctx.font = '20px system-ui,Segoe UI,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.fillText('🧲', m.x, m.y + bob);
  }
}

function enforceChestCap() {
  // 0.13a: ordinary unopened chests are capped. Royal / dragon chests are never auto-opened or removed.
  const capN = () => chests.filter(c => !c.ms).length; // 0.18b: milestone caches don't take a chest slot and are never auto-opened
  if (capN() <= CHEST_CAP) return;
  while (capN() > CHEST_CAP) {
    const i = chests.findIndex(c => !c.royal && !c.ms && !c.got && !(CHEST19D && c.timed)); // 0.19d: timed chests are never auto-opened
    if (i < 0) break;
    const c = chests[i];
    c.got = true;
    try { openChest(c); } catch (err) {}
    chests.splice(i, 1);
  }
}

function dropChest(x, y, royal) {
  // 0.9c: search until the complete chest footprint is on walkable ground.
  let found = !hitsSolid(x, y, 26);
  for (let r = 20; !found && r <= 1600; r += 20) {
    for (let a = 0; a < Math.PI * 2; a += 0.25) {
      const nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r;
      if (!hitsSolid(nx, ny, 26)) { x = nx; y = ny; found = true; break; }
    }
  }
  if (!found) return false;
  chests.push({ x, y, t: Math.random() * 6, royal: !!royal, rolls: royal ? 1 : TIMED_CHEST_ROLLS });
  enforceChestCap();
  return true;
}

const TIMED_CHEST_ROLLS = 4;

// 0.9c: old 15.92 opens/run vs minute-chest pilot 4.00; 4 rolls ≈ old total loot
function spawnMinuteChest() {
  const a = rngNext('loot') * Math.PI * 2;
  return dropChest(player.x + Math.cos(a) * 220, player.y + Math.sin(a) * 220);
}

function resetExtractState() {
  extractShrine = null;
  extractChannel = 0;
  extractSurged = false;
  extractPicking = false;
  document.body.classList.remove('extracting');
  if ($('extractKeep')) $('extractKeep').style.display = 'none';
}

function sanitizeStash() {
  if (!save) return;
  let ready = false;
  try { ready = typeof ITEMS === 'object' && !!ITEMS; } catch (e) { ready = false; }
  if (!Array.isArray(save.stash)) save.stash = [];
  if (!ready) {
    save.stash = save.stash.filter(it => it && typeof it.id === 'string').slice(0, STASH_SLOTS);
    return;
  }
  save.stash = save.stash.filter(it => {
    const d = itemDef(it && it.id);
    return d && itemWearable(d);
  }).slice(0, STASH_SLOTS).map(it => itemClone(it.id, it.qty || 1));
  if (!Array.isArray(save.stashWear)) save.stashWear = [];
  save.stashWear = save.stashWear.map(slot => (typeof slot === 'number' && isFinite(slot)) ? String(Math.floor(slot)) : slot)
    .filter(slot => typeof slot === 'string' && /^[01]$/.test(slot) && save.stash[+slot]).slice(0, 1);
}

function equippedStashIndex() {
  sanitizeStash();
  if (!save.stashWear.length) return -1;
  const i = parseInt(save.stashWear[0], 10);
  return (i >= 0 && i < save.stash.length) ? i : -1;
}

function wearEquippedStashItem() {
  const i = equippedStashIndex();
  if (i < 0) return;
  const it = save.stash[i], d = it && itemDef(it.id);
  if (!d || !itemWearable(d)) return;
  bag.push({ id: it.id, qty: 1, fromStash: true, pin: true });
}

function setStashWear(idx) {
  sanitizeStash();
  if (idx == null || idx < 0 || idx >= save.stash.length) save.stashWear = [];
  else save.stashWear = [String(idx)];
  persist();
  renderStashMenu();
}

function renderStashMenu() {
  const el = $('stashRow');
  if (!el) return;
  let ready = false;
  try { ready = typeof ITEMS === 'object' && !!ITEMS; } catch (e) { return; }
  if (!ready) return;
  sanitizeStash();
  if (!save.stash.length) {
    el.innerHTML = '<div class="small">Stash empty — kill a dragon, pick up the marked take-home unique, and extract. You can also bring one worn item home.</div>';
    return;
  }
  const worn = equippedStashIndex();
  let h = '<div class="small">Stash (safe on death · tap one item to wear it next run at half strength)</div><div class="stashslots">';
  for (let i = 0; i < STASH_SLOTS; i++) {
    const it = save.stash[i], d = it && itemDef(it.id);
    const on = worn === i ? ' wear' : '';
    if (d) h += '<button type="button" class="stashslot' + on + '" data-wear="' + i + '">' + d.icon + ' ' + d.n +
      '<span class="wearhint">' + (worn === i ? 'Wearing next run · tap to keep' : 'Tap to wear next run') + '</span></button>';
    else h += '<div class="stashslot">Empty</div>';
  }
  h += '</div>';
  if (worn >= 0) h += '<button type="button" class="stashunequip" id="stashUnequip">Unequip stash item</button>';
  el.innerHTML = h;
  el.querySelectorAll('[data-wear]').forEach(btn => {
    btn.onclick = ev => { ev.preventDefault(); ev.stopPropagation(); setStashWear(+btn.dataset.wear); };
  });
  if ($('stashUnequip')) $('stashUnequip').onclick = ev => { ev.preventDefault(); ev.stopPropagation(); setStashWear(-1); };
}

function rollTakeHomeItem() {
  const style = (player && player.style) || 'melee';
  const pool = (TAKEHOME_POOL[style] || TAKEHOME_POOL.melee).filter(id => ITEMS[id]);
  let id = pool[Math.floor(rngNext('loot') * pool.length)] || 'fire_cape';
  if (DEBUG && window.__forceTakeHome && ITEMS[window.__forceTakeHome]) id = window.__forceTakeHome;
  return { id, qty: 1, takeHome: true };
}

function dropTakeHome(x, y) {
  const it = rollTakeHomeItem();
  let px = x + 36, py = y + 22;
  if (typeof hitsSolid === 'function' && hitsSolid(px, py, 12)) { px = x - 36; py = y + 22; }
  groundItems.push({ x: px, y: py, id: it.id, qty: 1, t: 0, takeHome: true });
  return it;
}

function heldTakeHomes() {
  const out = [];
  for (const it of bag) if (it && it.takeHome) out.push(it);
  for (const it of bagQueue) if (it && it.takeHome) out.push(it);
  return out;
}

function fmtCoins(n) {
  n = Math.floor(+n || 0);
  return n.toLocaleString('en-US');
}

function bagSalvageCoins(it) {
  const d = itemDef(it && it.id);
  if (!d) return 0;
  const qty = (it && it.qty > 0) ? it.qty : 1;
  const each = BAG_SALVAGE[d.tier] || BAG_SALVAGE.common;
  return each * qty;
}

function extractMultiplier() { // 0.18b: Retreat x0.75 before any dragon; else dragon bonus + milestone bonus (additive)
  if ((bossesSlain || 0) <= 0) return RETREAT_MUL;
  return 1 + EXTRACT_MUL_PER * Math.max(0, (bossesSlain || 0) - 1) + msBonus;
}

function runEarnedCoins() {
  return Math.floor(toGold(runGold) + elapsed / 11);
}

function playerMoveInputMag() {
  let dx = joystick.x, dy = joystick.y;
  if (!joystick.active) {
    dx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0);
    dy = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0);
  }
  return Math.hypot(dx, dy);
}

function onExtractShrine() {
  if (!extractShrine || !player) return false;
  return Math.hypot(player.x - extractShrine.x, player.y - extractShrine.y) <= EXTRACT_SHRINE_R + (player.r || 14) * 0.35;
}

function cancelExtractChannel() {
  extractChannel = 0;
  extractSurged = false;
}

function spawnExtractShrine(nearX, nearY, ang0) { // 0.18b: ang0 = first direction to try (default 0.17 rad, as before)
  if (extractShrine) return extractShrine;
  const tryAt = (x, y) => typeof hitsSolid !== 'function' || !hitsSolid(x, y, EXTRACT_SHRINE_R * 0.7);
  const chestOk = (x, y) => chests.every(c => Math.hypot(x - c.x, y - c.y) > 70);
  let x = nearX + EXTRACT_SHRINE_DIST, y = nearY, found = false;
  const dists = [EXTRACT_SHRINE_DIST, 240, 280, 160, 320, 120];
  for (const dist of dists) {
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12 + (ang0 === undefined ? 0.17 : ang0);
      const nx = nearX + Math.cos(a) * dist, ny = nearY + Math.sin(a) * dist;
      if (tryAt(nx, ny) && chestOk(nx, ny)) { x = nx; y = ny; found = true; break; }
    }
    if (found) break;
  }
  if (!found) {
    for (let r = 40; r <= 800 && !found; r += 20) {
      for (let a = 0; a < Math.PI * 2; a += 0.25) {
        const nx = nearX + Math.cos(a) * r, ny = nearY + Math.sin(a) * r;
        if (tryAt(nx, ny)) { x = nx; y = ny; found = true; break; }
      }
    }
  }
  extractShrine = { x, y, r: EXTRACT_SHRINE_R, t: 0 };
  return extractShrine;
}

function wornItemsForStash() {
  const slots = ['body', 'helm', 'jewelry', 'cape', 'weapon', 'trinket'];
  const out = [];
  const seen = new Set();
  for (const slot of slots) {
    const it = wornOf(slot);
    if (!it || seen.has(it)) continue;
    const d = itemDef(it.id);
    if (it.takeHome || it.fromStash) continue; // 0.19e5: take-homes auto-stash; stash wear is already kept
    if (d && itemWearable(d)) { out.push(it); seen.add(it); }
  }
  return out;
}

function closeExtractKeep() {
  extractPicking = false;
  document.body.classList.remove('extracting');
  if ($('extractKeep')) $('extractKeep').style.display = 'none';
}

function openExtractKeep(worn) {
  extractPicking = true;
  hideToast();
  stopLoop();
  resetJoystick();
  document.body.classList.add('extracting');
  const title = $('extractKeepTitle'), lead = $('extractKeepLead'), row = $('extractKeepSlots'), skip = $('extractSkip');
  const homes = heldTakeHomes();
  if (title) title.textContent = 'BRING ONE ITEM HOME';
  if (lead) lead.textContent = (homes.length ? ('Take-home already going to stash: ' + homes.map(it => { const d = itemDef(it.id); return d ? d.n : it.id; }).join(', ') + '. ') : '') +
    'Pick one other worn item for your Stash, or skip that extra keep. Stash items stay if you die next run. You can wear one stash item before a run, at half strength.';
  if (skip) { skip.style.display = 'block'; skip.textContent = homes.length ? 'Skip extra worn item' : 'Skip — convert all to coins'; }
  row.innerHTML = worn.map((it, i) => {
    const d = itemDef(it.id);
    return '<button type="button" data-keep="' + i + '">' + (d ? d.icon + '<br>' + d.n : '?') + '</button>';
  }).join('');
  row.querySelectorAll('[data-keep]').forEach(btn => {
    btn.onclick = () => chooseExtractItem(worn[+btn.dataset.keep]);
  });
  skip.onclick = () => finishExtract(null);
  $('extractKeep').style.display = 'flex';
}

function chooseExtractItem(it) {
  sanitizeStash();
  if ((save.stash || []).length < STASH_SLOTS) { finishExtract(it); return; }
  openExtractReplace(it);
}

function openExtractReplace(it) {
  const d = itemDef(it.id);
  const title = $('extractKeepTitle'), lead = $('extractKeepLead'), row = $('extractKeepSlots'), skip = $('extractSkip');
  if (title) title.textContent = 'STASH IS FULL';
  if (lead) lead.textContent = 'Replace a stash item with ' + (d ? d.icon + ' ' + d.n : 'this find') + ', or convert the new find to coins.';
  row.innerHTML = (save.stash || []).map((s, i) => {
    const sd = itemDef(s.id);
    return '<button type="button" data-rep="' + i + '">' + (sd ? sd.icon + '<br>' + sd.n : '?') + '</button>';
  }).join('');
  row.querySelectorAll('[data-rep]').forEach(btn => {
    btn.onclick = () => finishExtract(it, +btn.dataset.rep);
  });
  if (skip) { skip.style.display = 'block'; skip.textContent = 'Convert the new find to coins'; skip.onclick = () => finishExtract(null); }
}

function beginExtractPickup() {
  if (player && player.hp <= 0) { cancelExtractChannel(); return; }
  extractPicking = true;
  hideToast();
  stopLoop();
  resetJoystick();
  stashHeldTakeHomes();
}

function stashHeldTakeHomes() {
  sanitizeStash();
  extractHomeKept = [];
  extractHomeBonus = 0;
  const homes = heldTakeHomes();
  const pending = [];
  for (const it of homes) {
    if (save.stash.length < STASH_SLOTS) {
      save.stash.push(itemClone(it.id, it.qty || 1));
      const d = itemDef(it.id);
      extractHomeKept.push(d ? (d.icon + ' ' + d.n) : it.id);
    } else pending.push(it);
  }
  persist();
  if (pending.length) { openTakeHomeReplace(pending); return; }
  continueExtractWornPick();
}

function openTakeHomeReplace(pending) {
  extractPicking = true;
  document.body.classList.add('extracting');
  const it = pending[0], d = itemDef(it.id);
  const title = $('extractKeepTitle'), lead = $('extractKeepLead'), row = $('extractKeepSlots'), skip = $('extractSkip');
  if (title) title.textContent = 'STASH IS FULL';
  if (lead) lead.textContent = 'Take-home ' + (d ? d.icon + ' ' + d.n : 'item') + ' needs a stash slot. Replace one stash item, or convert the take-home to coins.';
  row.innerHTML = (save.stash || []).map((s, i) => {
    const sd = itemDef(s.id);
    return '<button type="button" data-rep="' + i + '">' + (sd ? sd.icon + '<br>' + sd.n : '?') + '</button>';
  }).join('');
  row.querySelectorAll('[data-rep]').forEach(btn => {
    btn.onclick = () => {
      const i = +btn.dataset.rep;
      extractHomeBonus += bagSalvageCoins(save.stash[i]);
      save.stash[i] = itemClone(it.id, it.qty || 1);
      const hd = itemDef(it.id);
      extractHomeKept.push(hd ? (hd.icon + ' ' + hd.n) : it.id);
      persist();
      const rest = pending.slice(1);
      if (rest.length) openTakeHomeReplace(rest);
      else continueExtractWornPick();
    };
  });
  if (skip) {
    skip.style.display = 'block';
    skip.textContent = 'Convert this take-home to coins';
    skip.onclick = () => {
      extractHomeBonus += bagSalvageCoins(it);
      const rest = pending.slice(1);
      if (rest.length) openTakeHomeReplace(rest);
      else continueExtractWornPick();
    };
  }
  $('extractKeep').style.display = 'flex';
}

function continueExtractWornPick() {
  sanitizeStash();
  const worn = wornItemsForStash();
  if (!worn.length || save.stash.length >= STASH_SLOTS) { finishExtract(null); return; }
  openExtractKeep(worn);
}

function finishExtract(kept, replaceIdx) {
  let bagBonus = 0;
  bagBonus += extractHomeBonus || 0;
  for (const it of bag) {
    if (kept && it === kept) continue;
    if (it && it.takeHome) continue; // already copied into stash, or converted on the full-stash sheet
    if (it && it.fromStash) continue; // already lives in the stash
    bagBonus += bagSalvageCoins(it);
  }
  let keptCopy = null;
  if (kept && !kept.takeHome && !kept.fromStash) {
    keptCopy = itemClone(kept.id, kept.qty || 1);
    if (!Array.isArray(save.stash)) save.stash = [];
    if (typeof replaceIdx === 'number' && replaceIdx >= 0 && replaceIdx < save.stash.length) {
      bagBonus += bagSalvageCoins(save.stash[replaceIdx]);
      save.stash[replaceIdx] = keptCopy;
    } else if (save.stash.length < STASH_SLOTS) {
      save.stash.push(keptCopy);
    } else {
      bagBonus += bagSalvageCoins(keptCopy);
      keptCopy = null;
    }
  }
  const homeNames = extractHomeKept.slice();
  extractHomeKept = []; extractHomeBonus = 0;
  closeExtractKeep();
  endRun('extract', { bagBonus: bagBonus, kept: keptCopy, takeHome: homeNames });
}

function updateExtract(dt) {
  if (!extractShrine || extractPicking || !playing || leveling || bagging || paused) {
    if (!extractShrine) { extractChannel = 0; extractSurged = false; }
    else extractShrine.t = (extractShrine.t || 0) + dt;
    return;
  }
  extractShrine.t = (extractShrine.t || 0) + dt;
  const moving = playerMoveInputMag() > 0.05 || !!(player && player.moving);
  if (!onExtractShrine() || moving || (player && player.hp <= 0) || eventFight) {
    cancelExtractChannel();
    return;
  }
  if (miniNear(MINI_EXTRACT_BLOCK)) { cancelExtractChannel(); return; } // 0.16a: no extracting with a mini boss within 260px
  if (extractChannel <= 0 && !extractSurged) {
    extractSurged = true;
    if (!eventFight && (typeof waveResumeIn === 'number' ? waveResumeIn <= 0 : true) && enemies.length < liveCap()) {
      spawn();
      if (enemies.length < liveCap()) spawn();
    }
    if (typeof banner === 'function') banner('⛩ Extraction', 'Stand still to extract. Move or dash cancels.', 2.2);
  }
  extractChannel += dt;
  spawnClock += dt * 1.8;
  for (const e of enemies) {
    if (!e || e.hp <= 0 || e.boss) continue;
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    if (d < 340 && d > 1) {
      const spd = 42;
      e.x += (player.x - e.x) / d * spd * dt;
      e.y += (player.y - e.y) / d * spd * dt;
    }
  }
  if (extractChannel >= EXTRACT_CHANNEL) {
    extractChannel = EXTRACT_CHANNEL;
    if (player && player.hp <= 0) { cancelExtractChannel(); return; }
    beginExtractPickup();
  }
}

function drawExtractShrine() {
  if (!extractShrine) return;
  const s = extractShrine;
  const bob = Math.sin((s.t || 0) * 2.2) * 2;
  const glow = 0.28 + 0.16 * Math.sin((s.t || 0) * 3.1);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 16, 22, 8, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(232,197,106,' + glow + ')';
  ctx.beginPath(); ctx.arc(s.x, s.y + bob, 32, 0, 7); ctx.fill();
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath(); ctx.arc(s.x, s.y + 6 + bob * 0.3, 18, 0, 7); ctx.fill();
  ctx.strokeStyle = '#8a9080'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#1a2430';
  ctx.beginPath(); ctx.arc(s.x, s.y + bob, 12, 0, 7); ctx.fill();
  ctx.strokeStyle = '#e8c56a'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    const a = (s.t || 0) * 0.6 + i * Math.PI / 3;
    ctx.beginPath();
    ctx.moveTo(s.x + Math.cos(a) * 14, s.y + bob + Math.sin(a) * 14);
    ctx.lineTo(s.x + Math.cos(a) * 20, s.y + bob + Math.sin(a) * 20);
    ctx.stroke();
  }
  const prog = extractChannel > 0 ? Math.min(1, extractChannel / EXTRACT_CHANNEL) : 0;
  ctx.save();
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(255,226,122,0.25)';
  ctx.beginPath(); ctx.arc(s.x, s.y + bob, 28, 0, 7); ctx.stroke();
  if (prog > 0) {
    ctx.strokeStyle = '#ffe27a';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(s.x, s.y + bob, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog, false);
    ctx.stroke();
  }
  ctx.restore();
}
