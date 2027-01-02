/* Last Stand Prototype 0.19h — menus, general store, training, mastery tree */
const TIER_COST = [15, 25, 35, 50, 80];

// v1 trees (the 9 hidden classes until 0.19c)
const TIER_GATE = [1, 5, 10, 15, 20];

const TIER_COST_V2 = [20, 45, 90], TIER_GATE_V2 = [3, 10, 20];

// 0.19b2: Melee / Ranged / Magic (tier I, tier II, capstone)
const TREE_V = 2;

// 0.19b2: v2 layout -> one-time auto refund of the old trees (frozen v1 costs, see TREE_V1_COST)
const CAPS_LIVE = true;

// 0.8b: all capstones purchasable and active (own all 3, equip 1)
// node: [id, name, icon, effect text, apply(p) for simple stat effects (others are checked in the code via player.m)]
const TREES = {
  melee: null,
  ranged: null,
  magic: null
};

/* ========== 0.19b2: TREES v2 (pitch-0.19b.md §3) ========== */
// Each class: 3 branches with the same meaning: Signature (your level-5 attack), Abilities (pool / evolutions), Footwork (class rule + survival).
// Each branch: tier I (pick 1 of 2) -> tier II (pick 1 of 2) -> capstone. You own a TIER; the side is a free switch between runs, never mid-run.
// A row is [tierId, name, icon, text, apply, drawback]; fork rows carry .sides = [a, b]; caps carry .hook (the p.m flag the game code checks).
// Side: { name, icon, desc, hook, apply?, num? } (num = the branch's one pure-number side). Side ids = tierId + 'a' / 'b'.
// Rules: <= 1 number side per branch; new power is while moving or naps after 2.5 s still; all healing through healP(); flat HP/armour/speed live in Shop/Training.
const TREE_SHARED = { // one definition, reused by all three Abilities branches
  wide: { name: 'Wide pick', icon: '🃏', hook: 'abWide', desc: 'When a new ability is offered, a second one is offered next to it: choose either.' },
  spec: { name: 'Specialist', icon: '★', hook: 'abSpec', desc: 'Your class\'s 3 favoured abilities are offered ×3 as often; other abilities ×0.5.' },
  feat: { name: 'Feat hunter', icon: '🏅', hook: 'abFeat', desc: 'Evolution feats (kills, roots, springs…) fill 25% faster.' }
};

function treeFork(id, A, B) { const r = [id, A.name + ' / ' + B.name, A.icon, '']; r.sides = [A, B]; return r; }

function treeCap(id, name, icon, desc, hook, bad) { const r = [id, name, icon, desc, null, bad || '']; r.hook = hook; return r; }

const SHIELD_BLOCK_CD = 12; // 0.19h: Shield block base cooldown (was 8s)

const TREES_V2 = {
  melee: { name: 'Melee', icon: '⚔', skill: 'Attack', v2: true, branches: [
    { id: 'me_sig', kind: 'sig', name: 'Shieldbearer', icon: '🛡', blurb: 'Shield bash plays differently.', nodes: [
      treeFork('me_sig1', { name: 'Concussive bash', icon: '💫', hook: 'tConc', desc: 'Bashed enemies are dazed for 0.6s and take +15% damage for 2s.' },
                          { name: 'Shield wall', icon: '🧱', hook: 'tWall', desc: 'Bash cone +25° wider and knocks back 30% further: shove the pack into a lane.' }),
      treeFork('me_sig2', { name: 'Shield block', icon: '🛡', hook: 'guard3', desc: 'Every ' + SHIELD_BLOCK_CD + 's, fully block the next telegraphed attack (swing, slam, bone, orb, dragon fire). Only recharges while you move.' },
                          { name: 'Shield charge', icon: '🐂', hook: 'tSCharge', desc: 'Dashing fires a free Shield bash where you land (needs Shield bash).' }),
      treeCap('me_sigC', 'Dragon Defender', '🐲', 'Block a telegraphed attack every 6s (4s with Shield block), recharging while you move; blocks release a 90px shockwave. Dragonfire Shield evolution: 25% fewer bash kills.', 'guardC', '−8% move speed.')] },
    { id: 'me_abl', kind: 'abil', name: 'Warband', icon: '🧩', blurb: 'Shape your abilities and evolutions.', nodes: [
      treeFork('me_abl1', TREE_SHARED.wide, TREE_SHARED.spec),
      treeFork('me_abl2', TREE_SHARED.feat, { name: 'Combo', icon: '🤜', hook: 'tCombo', desc: 'An enemy hit by your swing and an ability within 1s takes +20% from the second hit (while moving).' }),
      treeCap('me_ablC', 'Cyclone', '🌀', 'Whirlwind becomes a 2s steerable spin: 5 hits at 80% within 115px, 30% less damage taken, +20% speed. Cooldown 10s.', 'whirlC', 'Normal attacks stop during the spin.')] },
    { id: 'me_ftw', kind: 'foot', name: 'Momentum', icon: '⏩', blurb: 'Your class rule, and how you stay alive.', nodes: [
      treeFork('me_ftw1', { name: 'Rage', icon: '😤', hook: 'zerk1', desc: '+10% damage while below 60% HP.' },
                          { name: 'Iron hide', icon: '🦺', hook: 'guard1', num: true, desc: '+5% armour.', apply: p => p.armor = Math.min(armorCap(), p.armor + 0.05) }),
      treeFork('me_ftw2', { name: 'Keep rolling', icon: '🛞', hook: 'tRoll', desc: 'Momentum max 5 → 6 stacks, and stacks drain half as fast when you stop.' },
                          { name: 'Bloodthirst', icon: '🩸', hook: 'zerk2', desc: 'Regenerate 0.5 HP per second while moving (shares the regen cap).', apply: p => p.khMove = (p.khMove || 0) + 2 }),
      treeCap('me_ftwC', 'Barbarian Fury', '🔥', 'Damage +1% per 2% HP missing (up to +45%). Below 30% HP every hit heals 2 HP (heal budget) and you attack 20% faster.', 'zerkC', 'All other healing (regen, food gear, lobsters, and Phoenix) is halved.')] }
  ] },
  ranged: { name: 'Ranged', icon: '🏹', skill: 'Ranged', v2: true, branches: [
    { id: 'ra_sig', kind: 'sig', name: 'Cannoneer', icon: '💣', blurb: 'The Multicannon plays differently.', nodes: [
      treeFork('ra_sig1', { name: 'Quick setup', icon: '🔧', hook: 'tQuick', desc: 'Dashing moves your standing cannon to your feet (once per 8s).' },
                          { name: 'Heavy shot', icon: '🪨', hook: 'tHeavy', desc: 'Your cannon fires 25% slower, but hits +60% and knocks enemies back.' }),
      treeFork('ra_sig2', { name: 'Crossfire', icon: '✖', hook: 'tCross', desc: 'An enemy hit by you and your cannon within 1s takes +20% from the second hit (naps after 2.5s still).' },
                          { name: 'Decoy', icon: '🎯', hook: 'tDecoy', desc: 'Every 8s, enemies within 140px of your cannon chase it for 1s.' }),
      treeCap('ra_sigC', 'Dragon Hunter Bolt', '🐉', 'Every 4th attack fires a piercing bolt down its whole line. It always crits and does +25% to bosses.', 'deadC', 'Base attack speed −8%.')] },
    { id: 'ra_abl', kind: 'abil', name: 'Quiver', icon: '🧩', blurb: 'Shape your abilities and evolutions.', nodes: [
      treeFork('ra_abl1', TREE_SHARED.wide, TREE_SHARED.spec),
      treeFork('ra_abl2', TREE_SHARED.feat, { name: 'Sharpshooter', icon: '🔭', hook: 'tSharp', desc: 'Your abilities also get the Sweet-spot bonus on far targets (+25%; naps after 2.5s still).' }),
      treeCap('ra_ablC', 'Toxic Blowpipe', '🧪', '+35% attack speed. Your attacks and your abilities apply venom (20% weapon damage per second for 4s, stacks 3×).', 'rapidC', '−20% damage per arrow.')] },
    { id: 'ra_ftw', kind: 'foot', name: 'Skirmisher', icon: '👢', blurb: 'Your class rule, and how you stay alive.', nodes: [
      treeFork('ra_ftw1', { name: 'Light feet', icon: '🪶', hook: 'skirm1', num: true, desc: '+6% move speed (under the +40% cap).', apply: p => addMoveSpeed(p, 0.06) },
                          { name: 'Roll', icon: '🤸', hook: 'skirm2', desc: 'Dash cooldown −0.3s.', apply: p => p.dashMax = Math.max(1.1, p.dashMax - 0.3) }),
      treeFork('ra_ftw2', { name: 'Evasion', icon: '💨', hook: 'skirm3', desc: 'Dodging an enemy attack (a wind-up within 60px misses, or a shot passes within 40px) gives +10% attack speed for 4s. Stacks 3×.' },
                          { name: 'Ambush', icon: '🗡', hook: 'skirm4', desc: 'After a dash, your next 3 attacks deal +35% damage.' }),
      treeCap('ra_ftwC', 'Smoke Step', '🌫', 'Dash has 2 charges and leaves a decoy for 2.5s that enemies chase, then explodes for 150% weapon damage.', 'skirmC', '−15 max HP.')] }
  ] },
  magic: { name: 'Magic', icon: '✨', skill: 'Magic', v2: true, branches: [
    { id: 'ma_sig', kind: 'sig', name: 'Binder', icon: '🌀', blurb: 'Bind plays differently.', nodes: [
      treeFork('ma_sig1', { name: 'Chill', icon: '🧊', hook: 'ice1', desc: 'Spells slow targets by 25% for 1.2s.' },
                          { name: 'Wide bind', icon: '⭕', hook: 'tWideBind', desc: 'Bind radius +20%.' }),
      treeFork('ma_sig2', { name: 'Numbing frost', icon: '🥶', hook: 'ice3', desc: 'Slowed or bound enemies wind up their attacks 35% slower.' },
                          { name: 'Shatter', icon: '💥', hook: 'tShatter', desc: 'Bound enemies that die burst for 40% weapon damage within 50px.' }),
      treeCap('ma_sigC', 'Glacial Tomb', '⚰', 'Every 3rd spell freezes its target solid for 1.2s; frozen enemies that die shatter for 75% damage.', 'iceC', '−5% spell damage.')] },
    { id: 'ma_abl', kind: 'abil', name: 'Elementalist', icon: '🧩', blurb: 'Shape your abilities and evolutions.', nodes: [
      treeFork('ma_abl1', TREE_SHARED.wide, TREE_SHARED.spec),
      treeFork('ma_abl2', TREE_SHARED.feat, { name: 'Conduit', icon: '🔌', hook: 'tConduit', desc: 'Fire trail, Consecrated ground and Corpse explosion hits also get your Crowd surge bonus.' }),
      treeCap('ma_ablC', 'Inferno', '♨', 'Kills may leave fire pools; Arcane Nova becomes Fire Wave (+25% damage, ignites everything). Pools don\'t stack with Fire trail burns (the stronger one wins).', 'pyroC', 'The Nova no longer slows.')] },
    { id: 'ma_ftw', kind: 'foot', name: 'Blood', icon: '🩸', blurb: 'Your class rule, and how you stay alive.', nodes: [
      treeFork('ma_ftw1', { name: 'Surge step', icon: '🌊', hook: 'tSurgeMove', desc: 'While moving, Crowd surge gives +7% per extra enemy instead of +5% (still max +40%; naps after 2.5s still).' },
                          { name: 'Blood shield', icon: '🛡', hook: 'blood2', num: true, desc: '+20 max HP.', apply: p => p.maxHp += 20 }),
      treeFork('ma_ftw2', { name: 'Sanguine', icon: '🍷', hook: 'blood3', desc: 'Spells heal you for 2% of the damage they deal (up to 4 HP per second, heal budget).' },
                          { name: 'Blood pact', icon: '📜', hook: 'blood4', desc: 'Arcane Nova costs 8% of your current HP but deals +90% damage.' }),
      treeCap('ma_ftwC', 'Sanguinesti', '🔮', 'Spell healing 2% → 6% (up to 10 HP/s, still under the heal cap); overhealing fills a fading blood shield.', 'bloodC', '−20% max HP.')] }
  ] }
};

// flat lookup: NODE[id] = { id, name, icon, desc, apply, bad, cls, br, tier, cap, cost, gate, v2, hook, sides }
// 0.19b2: v2 tiers are NODE entries (buy / own / gate by tier); their two sides live in SIDE[tierId + 'a'|'b'].
const NODE = {}, SIDE = {};

function treeTiers(cls) { const T = TREES[cls]; return T ? T.branches.reduce((a, br) => a + br.nodes.length, 0) : 15; }

// 9 for v2, 15 for v1
function sideOf(t, id) { return (t && t.side && t.side[id] === 'b') ? 'b' : 'a'; }

function activeSide(cls, id) { const n = NODE[id]; return n && n.sides ? SIDE[id + sideOf(save.tree[cls], id)] : null; }

/* ========== SHOP & TRAINING ========== */
const SHOP = [
  ['hp','Hitpoints','+12 max health',45,12],
  ['arm','Armour','+3.5% damage reduction',70,12],
  ['boots','Boots','+4.5% move speed',55,10],
  ['mag','Magnet ring','+18 pickup range',48,8],
  ['coin','Coin pouch','+12% coins',90,10],
  ['dash','Dash charm','Faster dash cooldown',65,8]
];

const TAL = [
  ['might','Strength','+6% damage',1,12],
  ['haste','Haste','+4.5% attack speed',1,12],
  ['wis','Wisdom','+12% skill XP',1,12],
  ['vit','Vitality','+8 max health',1,12]
];

function pts() {
  return ORDER.reduce((a,k) => a + sLvl(k) - 1, 0) - Object.values(save.tal).reduce((a,b) => a + b, 0);
}

function store(kind) {
  const shop = kind === 'shop';
  const L = shop ? SHOP : TAL;
  const bal = shop ? save.gold : pts();
  const price = (it, r) => shop ? Math.round(it[3] * Math.pow(1.42, r)) : 1;

  $('panel').innerHTML = '<h2>' + (shop ? 'GENERAL STORE' : 'TRAINING') + '</h2>' +
    '<p>' + (shop ? 'Coins: <b>' + bal + '</b>' : 'Skill points: <b>' + bal + '</b><br><span class="small">1 point for every skill level gained</span>') + '</p>' +
    L.map(it => {
      const r = save[kind][it[0]];
      const c = price(it, r);
      const max = r >= it[4];
      return `<button class="choice" data-k="${it[0]}" ${max || bal < c ? 'disabled' : ''}>
        <strong>${it[1]} ${r}/${it[4]}</strong>
        <span class="small">${it[2]} · ${max ? 'MAX' : c + (shop ? ' coins' : ' point')}</span>
      </button>`;
    }).join('') +
    '<button id="back">Back</button>';

  $('panel').querySelectorAll('[data-k]').forEach(b => {
    b.onclick = () => {
      const it = L.find(x => x[0] === b.dataset.k);
      const r = save[kind][it[0]];
      const c = price(it, r);
      if (r >= it[4] || (shop ? save.gold : pts()) < c) return;
      if (shop) { save.gold -= c; save.shopSpent = (save.shopSpent || 0) + c; }
      save[kind][it[0]]++;
      persist();
      store(kind);
    };
  });
  $('back').onclick = () => { $('panel').innerHTML = MENU; bind(); };
}

/* ========== 0.8a: MASTERY (logic + screen) ========== */
function applyMastery(k) {
  const p = player; p.m = {};
  const t = save.tree[k];
  if (t) for (const id of t.own) {
    const n = NODE[id];
    if (!n || n.cls !== k || n.cap) continue;
    p.m[id] = true;
    if (n.apply) try { n.apply(p); } catch (err) {}
    if (n.sides) { const S = SIDE[id + sideOf(t, id)]; if (S) { p.m[S.id] = true; if (S.hook) p.m[S.hook] = true; if (S.apply) try { S.apply(p); } catch (err) {} } } // 0.19b2 fork side
  }
  // 0.8b: equipped capstone is the only ★ active this run
  if (CAPS_LIVE && t && t.cap && t.own.includes(t.cap)) {
    p.m[t.cap] = true;
    const cn = NODE[t.cap];
    if (cn && cn.hook) p.m[cn.hook] = true; // 0.19b2: v2 capstones reuse the old capstone flags
    if (cn && cn.apply) try { cn.apply(p); } catch (err) {}
    // built-in capstone stat hooks (drawbacks + simple buffs)
    if (p.m.zerkC) p.healMul = 0.5;                                 // Barbarian Fury: food/chest/phoenix heal halved
    if (p.m.guardC) { addMoveSpeed(p, -0.08); if (!p.m.me_sigC) p.armorCap = 0.75; else { p.blockFast = !!p.m.guard3; p.m.guard3 = true; } } // Dragon Defender (0.19b2: blocks on its own, no armour-cap raise)
    if (p.m.whirlC) p.specialMax = 10;                               // Cyclone base CD
    if (p.m.deadC) p.rm2 *= 1.08;                                    // Dragon Hunter Bolt: −8% attack speed
    if (p.m.rapidC) { p.rm2 /= 1.35; p.damage = Math.round(p.damage * 0.80); } // Toxic Blowpipe
    if (p.m.skirmC) { p.maxHp = Math.max(30, p.maxHp - 15); p.dashChMax = 2; p.dashCh = 2; } // Shadow Step
    if (p.m.pyroC) p.fireWave = true;                                // Inferno
    if (p.m.iceC) p.damage = Math.round(p.damage * 0.95);            // Glacial Tomb (0.19b2 retune)
    if (p.m.bloodC) { p.maxHp = Math.max(30, Math.round(p.maxHp * 0.80)); p.leechCap = 10; p.leechRate = 0.06; } // Sanguinesti
    if (p.m.harpC) p.range = Math.max(80, p.range - 15);             // Karambwan Spike
    if (p.m.cookC) { p.damage = Math.round(p.damage * 0.90); p.feastT = 28; } // Feast food coma + timer
    // 0.11a capstones
    if (p.m.cleaveC) p.rm2 *= 1.08;
    if (p.m.woodsC) addMoveSpeed(p, -0.06);
    if (p.m.forestC) { p.maxHp = Math.max(30, p.maxHp - 10); p.damage = Math.round(p.damage * 1.10); }
    if (p.m.pocketC) p.damage = Math.round(p.damage * 0.90);
    if (p.m.jackC) p.rm2 *= 1.10;
    if (p.m.shadC) p.maxHp = Math.max(30, p.maxHp - 12);
    if (p.m.protC) p.rm2 /= 1.08;
    if (p.m.smiteC) p.maxHp = Math.max(30, Math.round(p.maxHp * 0.90));
    if (p.m.holyC) p.specialMax = 10;
    if (p.m.kindleC) p.dmgTaken *= 1.08;
    if (p.m.bonC) p.specialMax = 10;
    if (p.m.fuelC) p.damage = Math.round(p.damage * 0.88);
    if (p.m.thrallC) p.maxHp = Math.max(30, p.maxHp - 15);
    if (p.m.deathnC) p.damage = Math.round(p.damage * 0.90);
    if (p.m.huntC) p.armor = Math.max(0, p.armor - 0.08);
    if (p.m.helmC) { p.maxHp = Math.max(30, p.maxHp - 10); p.armor = Math.min(armorCap(), p.armor + 0.06); }
    if (p.m.trapbC) p.specialMax = 10;
    if (p.m.trackC) p.damage = Math.round(p.damage * 0.90);
    if (p.m.scoutC) p.armor = Math.max(0, p.armor - 0.08);
    if (p.m.essC && true) { /* timer started in update */ }
    if (p.m.elemC) p.damage = Math.round(p.damage * 0.92);
    if (p.m.altarC) p.specialMax = 10;
  }
  if (p.m.guard3) p.shieldCd = 0;
  if (!p.dashChMax) { p.dashChMax = 1; p.dashCh = 1; }
  p._dmgBase = p.dmgTaken;
  p.hp = p.maxHp;
}

function treeSpent(cls) { return save.tree[cls].own.reduce((a, id) => a + (NODE[id] ? NODE[id].cost * ((typeof TREE_BUY_SIDES !== 'undefined' && TREE_BUY_SIDES) ? sidesPaid19e2(save.tree[cls], id) : 1) : 0), 0); }

// 0.19e2 helpers: how many sides of a fork tier are paid for (capstones / v1 nodes = 1), and is side k owned.
function sidesPaid19e2(t, id) { if (!NODE[id] || !NODE[id].sides) return 1; const a = t && t.sidesOwn && t.sidesOwn[id]; return Array.isArray(a) ? Math.max(1, ['a', 'b'].filter(x => a.includes(x)).length) : 1; }

function sideOwned19e2(t, id, k) { if (!t || !t.own.includes(id)) return false; const a = t.sidesOwn && t.sidesOwn[id]; return Array.isArray(a) ? a.includes(k) : sideOf(t, id) === k; }

function nodeState(n) {
  const t = save.tree[n.cls];
  if (t.own.includes(n.id)) return 'own';
  if (n.cap && !CAPS_LIVE) return 'soon';
  if (n.tier > 0 && !t.own.includes(n.br.nodes[n.tier - 1][0])) return 'next';
  if (sLvl(n.cls) < n.gate) return 'lock';
  if (save.renown < n.cost) return 'poor';
  return 'buy';
}

function buySide(id, side) { return buyNode(id, side); }

// 0.19e2 alias
function buyNode(id, side) { // 0.19b2: side 'a'|'b' for a fork tier (default a)
  const n = NODE[id];
  if (typeof TREE_BUY_SIDES !== 'undefined' && TREE_BUY_SIDES && n && n.sides && save.tree[n.cls] && save.tree[n.cls].own.includes(id)) { // 0.19e2: buy the other side separately
    const t = save.tree[n.cls];
    if (playing || (side !== 'a' && side !== 'b') || sideOwned19e2(t, id, side) || save.renown < n.cost) return false;
    save.renown -= n.cost;
    if (!t.sidesOwn) t.sidesOwn = {}; t.sidesOwn[id] = ['a', 'b'].filter(x => x === side || sideOwned19e2(t, id, x));
    if (!t.side) t.side = {}; t.side[id] = side; // equip the newly bought side
    persist(); return true;
  }
  if (!n || nodeState(n) !== 'buy') return false;
  save.renown -= n.cost;
  save.tree[n.cls].own.push(id);
  if (n.sides) { const t = save.tree[n.cls]; if (!t.side) t.side = {}; t.side[id] = side === 'b' ? 'b' : (side === 'a' ? 'a' : sideOf(t, id)); // 0.19b2
    if (typeof TREE_BUY_SIDES !== 'undefined' && TREE_BUY_SIDES) { if (!t.sidesOwn) t.sidesOwn = {}; t.sidesOwn[id] = [t.side[id]]; } } // 0.19e2: only the bought side is owned
  if (n.cap && !save.tree[n.cls].cap) save.tree[n.cls].cap = id; // first capstone equips itself
  persist();
  return true;
}

function equipCap(id) { // only one capstone per class is active; tap again to unequip
  const n = NODE[id];
  if (!n || !n.cap || !save.tree[n.cls].own.includes(id)) return false;
  save.tree[n.cls].cap = save.tree[n.cls].cap === id ? null : id;
  persist();
  return true;
}

// 0.19b2: flip a fork tier's side. Free, between runs only (a run reads the tree once at its start; mid-run flips are refused).
function setSide(id, k) {
  const n = NODE[id];
  if (playing || !n || !n.sides || (k !== 'a' && k !== 'b') || !save.tree[n.cls].own.includes(id)) return false;
  const t = save.tree[n.cls]; if (!t.side) t.side = {}; if (sideOf(t, id) === k) return true;
  if (typeof TREE_BUY_SIDES !== 'undefined' && TREE_BUY_SIDES && !sideOwned19e2(t, id, k)) return false; // 0.19e2: unowned side must be bought first
  t.side[id] = k; persist(); return true;
}

function respecTree(cls) { // free: refunds 100% of the renown spent in this class's tree
  const r = treeSpent(cls);
  save.renown += r;
  save.tree[cls] = { own: [], side: {}, cap: null };
  if (typeof TREE_BUY_SIDES !== 'undefined' && TREE_BUY_SIDES) save.tree[cls].sidesOwn = {}; // 0.19e2
  persist();
  return r;
}

function mastery(cls, sel) {
  cls = (TREES[cls] && classVisible(cls)) ? cls : 'melee';
  if (TREES[cls].v2) return masteryV2(cls, sel); // 0.19b2
  const T = TREES[cls], t = save.tree[cls], lv = sLvl(cls), spent = treeSpent(cls);
  if (!sel || !NODE[sel] || NODE[sel].cls !== cls) { // default: first thing you can buy, else first node
    let first = null;
    for (let tier = 0; tier < 5 && !first; tier++) for (const br of T.branches) { const n = NODE[br.nodes[tier][0]]; if (!first && nodeState(n) === 'buy') first = n.id; }
    sel = first || T.branches[0].nodes[0][0];
  }
  const capN = t.cap ? NODE[t.cap] : null;
  let h = '<div class="mast"><div class="mhead"><h2>MASTERY</h2><span class="ren" id="mren">✦ ' + save.renown + ' renown</span></div>';
  h += '<div class="mtabs">' + Object.keys(TREES).filter(k => classVisible(k) || k === cls).map(k => '<button type="button" data-t="' + k + '"' + (k === cls ? ' class="on"' : '') + '>' +
    TREES[k].icon + ' ' + TREES[k].name + '<small>' + TREES[k].skill + ' ' + sLvl(k) + '</small></button>').join('') + '</div>';
  h += '<div class="mslot">★ Capstone slot: <b>' + (capN ? capN.icon + ' ' + capN.name : 'empty') + '</b>' + (CAPS_LIVE ? ' · own all 3, equip 1' : ' · capstones coming in 0.8b') + '</div>';
  h += '<div class="mgrid">' + T.branches.map(br => '<div class="mcol"><div class="mbt">' + br.icon + ' ' + br.name + '</div>' +
    br.nodes.map((nd, tier) => {
      const n = NODE[nd[0]], s = nodeState(n);
      const badge = s === 'own' ? (n.cap ? (t.cap === n.id ? '★' : '✓') : '✓') : s === 'lock' ? 'Lv' + n.gate : s === 'soon' ? '0.8b' : n.cost;
      return (tier ? '<div class="mln' + (t.own.includes(br.nodes[tier - 1][0]) ? ' on' : '') + '"></div>' : '') +
        '<button type="button" class="mnode ' + s + (n.cap ? ' cap' : '') + (n.id === sel ? ' sel' : '') + (t.cap === n.id ? ' eq' : '') +
        '" data-n="' + n.id + '" aria-label="' + n.name + '">' + (s === 'lock' || s === 'next' ? '🔒' : n.icon) +
        '<span class="mbadge">' + badge + '</span></button><div class="mlab">' + n.name + '</div>';
    }).join('') + '</div>').join('') + '</div>';
  // bottom sheet for the selected node
  const n = NODE[sel], s = nodeState(n);
  const tierTxt = n.cap ? 'Capstone' : 'Tier ' + (n.tier + 1);
  let btn = '', why = '';
  if (s === 'buy') btn = '<button type="button" id="mbuy">BUY · ' + n.cost + ' renown</button>';
  else if (s === 'own' && n.cap) btn = '<button type="button" id="mbuy">' + (t.cap === n.id ? 'UNEQUIP' : 'EQUIP') + '</button>';
  else {
    btn = '<button type="button" id="mbuy" disabled>' + (s === 'own' ? 'OWNED ✓' : s === 'soon' ? 'Coming in 0.8b' : s === 'lock' ? 'Needs ' + T.skill + ' ' + n.gate : s === 'next' ? 'Locked' : 'Need ' + n.cost + ' renown') + '</button>';
    why = s === 'own' ? 'Active in every ' + T.name + ' run.' : s === 'soon' ? 'Capstones arrive in 0.8b: own all three, equip one at a time.'
      : s === 'lock' ? 'Your ' + T.skill + ' level is ' + lv + '.' : s === 'next' ? 'Buy ' + n.br.nodes[n.tier - 1][1] + ' first.' : 'You have ' + save.renown + '. Earn renown by surviving, killing and slaying bosses.';
  }
  h += '<div class="msheet" id="msheet"><div class="t">' + n.icon + ' ' + n.name + '</div><div class="m">' + n.br.icon + ' ' + n.br.name + ' · ' + tierTxt +
    ' · ' + n.cost + ' renown · ' + T.skill + ' ' + n.gate + '+</div><div class="d">' + n.desc + '</div>' +
    (n.bad ? '<div class="bad">Drawback: ' + n.bad + '</div>' : '') + (why ? '<div class="m" style="margin-top:3px">' + why + '</div>' : '') + '</div>';
  h += '<div class="mrow">' + btn + '<button type="button" id="mback">Back</button></div>';
  h += spent > 0 ? '<button type="button" class="mreset" id="mreset">Reset ' + T.name + ' tree (+' + spent + ' renown, free)</button>'
    : '<p class="small" style="text-align:center;margin:6px 0 0">Respec is free between runs. Renown: survive, kill, +8 per boss.</p>';
  h += '</div>';
  $('panel').classList.add('mpanel'); document.body.classList.add('mopen'); // mopen: toast moves to the top
  $('panel').innerHTML = h;
  const P = $('panel');
  P.querySelectorAll('[data-t]').forEach(b => b.onclick = () => mastery(b.dataset.t));
  P.querySelectorAll('[data-n]').forEach(b => b.onclick = () => mastery(cls, b.dataset.n)); // tap = details, never buys
  $('mbuy').onclick = () => {
    if (s === 'buy' && buyNode(n.id)) { sfx('level'); toast(n.icon + ' ' + n.name + ' learned'); }
    else if (s === 'own' && n.cap) equipCap(n.id);
    mastery(cls, n.id);
  };
  $('mback').onclick = () => { $('panel').classList.remove('mpanel'); document.body.classList.remove('mopen'); $('panel').innerHTML = MENU; bind(); };
  if ($('mreset')) {
    let armed = 0;
    $('mreset').onclick = () => {
      if (!armed) { // confirm step
        armed = setTimeout(() => { armed = 0; if ($('mreset')) { $('mreset').classList.remove('arm'); $('mreset').textContent = 'Reset ' + T.name + ' tree (+' + spent + ' renown, free)'; } }, 4000);
        $('mreset').classList.add('arm');
        $('mreset').textContent = 'Tap again to refund ' + spent + ' renown';
        return;
      }
      clearTimeout(armed);
      const r = respecTree(cls);
      toast(T.name + ' tree reset · +' + r + ' renown');
      mastery(cls);
    };
  }
}

// 0.19b2 tree screen: 3 columns (Signature / Abilities / Footwork) x 3 rows (fork, fork, capstone). A fork row = two side buttons.
// Tap = details (never buys). Sheet button: BUY (that side), USE THIS SIDE (free, between runs), EQUIP/UNEQUIP (capstone).
function masteryV2(cls, sel) {
  const T = TREES[cls], t = save.tree[cls], lv = sLvl(cls), spent = treeSpent(cls);
  if (!t.side) t.side = {};
  const selOk = x => (SIDE[x] && SIDE[x].cls === cls) || (NODE[x] && NODE[x].cls === cls && NODE[x].cap);
  if (!sel || !selOk(sel)) {
    let first = null;
    for (let tier = 0; tier < 3 && !first; tier++) for (const br of T.branches) { const n = NODE[br.nodes[tier][0]]; if (!first && nodeState(n) === 'buy') first = n.sides ? n.id + 'a' : n.id; }
    sel = first || T.branches[0].nodes[0][0] + 'a';
  }
  const capN = t.cap ? NODE[t.cap] : null;
  let h = '<div class="mast mast2"><div class="mhead"><h2>MASTERY</h2><span class="ren" id="mren">✦ ' + save.renown + ' renown</span></div>';
  h += '<div class="mtabs">' + Object.keys(TREES).filter(k => classVisible(k) || k === cls).map(k => '<button type="button" data-t="' + k + '"' + (k === cls ? ' class="on"' : '') + '>' +
    TREES[k].icon + ' ' + TREES[k].name + '<small>' + TREES[k].skill + ' ' + sLvl(k) + '</small></button>').join('') + '</div>';
  h += '<div class="mslot">★ Capstone: <b>' + (capN ? capN.icon + ' ' + capN.name : 'empty') + '</b> · equip 1 of 3 · ' + ((typeof TREE_BUY_SIDES !== 'undefined' && TREE_BUY_SIDES) ? 'each side bought separately' : 'sides: free swap') + '</div>';
  h += '<div class="mgrid">' + T.branches.map(br => '<div class="mcol"><div class="mbt">' + br.icon + ' ' + br.name + '</div>' +
    br.nodes.map((nd, tier) => {
      const n = NODE[nd[0]], st = nodeState(n), own = st === 'own';
      const line = tier ? '<div class="mln' + (t.own.includes(br.nodes[tier - 1][0]) ? ' on' : '') + '"></div>' : '';
      const badge = own ? '✓' : st === 'lock' ? 'Lv' + n.gate : n.cost;
      if (n.cap) return line + '<button type="button" class="mnode cap ' + st + (n.id === sel ? ' sel' : '') + (t.cap === n.id ? ' eq' : '') + '" data-n="' + n.id + '" aria-label="' + n.name + '">' +
        (st === 'lock' || st === 'next' ? '🔒' : n.icon) + '<span class="mbadge">' + (own ? (t.cap === n.id ? '★' : '✓') : badge) + '</span></button><div class="mlab">' + n.name + '</div>';
      const on = sideOf(t, n.id);
      if (typeof TREE_BUY_SIDES !== 'undefined' && TREE_BUY_SIDES) return line + '<div class="mfork">' + n.sides.map(S => { // 0.19e2 per-side badges
        const so = own && sideOwned19e2(t, n.id, S.k), act = so && S.k === on;
        const cls2 = own ? (act ? 'own act' : so ? 'own off own2' : 'off unown2' + (save.renown < n.cost ? ' poor2' : '')) : st;
        const bg = own ? (act ? '✓' : so ? '✓' : n.cost) : (S.k === 'a' ? badge : null);
        return '<button type="button" class="mnode mside ' + cls2 + (S.id === sel ? ' sel' : '') + '" data-n="' + S.id + '" data-side="' + (own ? (act ? 'active' : so ? 'owned' : 'unowned') : st) + '" aria-label="' + S.name + '">' +
          (st === 'lock' || st === 'next' ? '🔒' : S.icon) + (bg !== null ? '<span class="mbadge' + (own && !so ? ' cost2' : own && so && !act ? ' own2b' : '') + '">' + bg + '</span>' : '') + '</button>';
      }).join('<span class="mor">or</span>') + '</div><div class="mlab">' + (own ? SIDE[n.id + on].name : 'Tier ' + (tier ? 'II' : 'I') + ': pick 1') + '</div>';
      return line + '<div class="mfork">' + n.sides.map(S => '<button type="button" class="mnode mside ' + st + (own && S.k === on ? ' act' : '') + (own && S.k !== on ? ' off' : '') + (S.id === sel ? ' sel' : '') +
        '" data-n="' + S.id + '" aria-label="' + S.name + '">' + (st === 'lock' || st === 'next' ? '🔒' : S.icon) + (S.k === 'a' ? '<span class="mbadge">' + badge + '</span>' : '') + '</button>').join('<span class="mor">or</span>') +
        '</div><div class="mlab">' + (own ? SIDE[n.id + on].name : 'Tier ' + (tier ? 'II' : 'I') + ': pick 1') + '</div>';
    }).join('') + '</div>').join('') + '</div>';
  const S = SIDE[sel] || null, n = S ? NODE[S.tier] : NODE[sel], s = nodeState(n), it = S || n;
  const tierTxt = n.cap ? 'Capstone' : 'Tier ' + (n.tier ? 'II' : 'I') + ' · side ' + S.k.toUpperCase() + (S.num ? ' · number side' : '');
  let btn = '', why = '';
  if (s === 'buy') btn = '<button type="button" id="mbuy">BUY · ' + n.cost + ' renown</button>';
  else if (s === 'own' && n.cap) btn = '<button type="button" id="mbuy">' + (t.cap === n.id ? 'UNEQUIP' : 'EQUIP') + '</button>';
  else if (s === 'own' && S && typeof TREE_BUY_SIDES !== 'undefined' && TREE_BUY_SIDES && !sideOwned19e2(t, n.id, S.k)) { // 0.19e2: unowned side
    if (save.renown >= n.cost) { btn = '<button type="button" id="mbuy">BUY · ' + n.cost + ' renown</button>'; why = 'Not owned yet. Buy this side separately; you can own both and equip 1 between runs.'; }
    else { btn = '<button type="button" id="mbuy" disabled>Need ' + n.cost + ' renown</button>'; why = 'Not owned yet. You have ' + save.renown + '. Earn renown by surviving, killing and slaying bosses.'; } }
  else if (s === 'own' && S && sideOf(t, n.id) !== S.k) { btn = '<button type="button" id="mbuy">USE THIS SIDE · free</button>'; why = (typeof TREE_BUY_SIDES !== 'undefined' && TREE_BUY_SIDES) ? 'Owned. Switching between owned sides is free between runs.' : 'Switching sides is free between runs.'; }
  else {
    btn = '<button type="button" id="mbuy" disabled>' + (s === 'own' ? 'ACTIVE ✓' : s === 'lock' ? 'Needs ' + T.skill + ' ' + n.gate : s === 'next' ? 'Locked' : 'Need ' + n.cost + ' renown') + '</button>';
    why = s === 'own' ? 'Active in every ' + T.name + ' run.' + (S ? ((typeof TREE_BUY_SIDES !== 'undefined' && TREE_BUY_SIDES) ? (sideOwned19e2(t, n.id, S.k === 'a' ? 'b' : 'a') ? ' The other side is owned too: swap freely between runs.' : ' The other side costs ' + n.cost + ' renown to buy.') : ' The other side is free to pick between runs.') : '') : s === 'lock' ? 'Your ' + T.skill + ' level is ' + lv + '.'
      : s === 'next' ? 'Buy tier ' + (n.tier === 1 ? 'I' : 'II') + ' of ' + n.br.name + ' first.' : 'You have ' + save.renown + '. Earn renown by surviving, killing and slaying bosses.';
    if (s !== 'own' && S) why += (typeof TREE_BUY_SIDES !== 'undefined' && TREE_BUY_SIDES) ? ' Buying unlocks only this side; the other side can be bought separately.' : ' Buying unlocks both sides; you use one at a time.';
  }
  h += '<div class="msheet" id="msheet"><div class="t">' + it.icon + ' ' + it.name + '</div><div class="m">' + n.br.icon + ' ' + n.br.name + ' · ' + tierTxt +
    ' · ' + n.cost + ' renown · ' + T.skill + ' ' + n.gate + '+</div><div class="d">' + it.desc + '</div>' +
    (n.bad ? '<div class="bad">Drawback: ' + n.bad + '</div>' : '') + (why ? '<div class="m" style="margin-top:3px">' + why + '</div>' : '') + '</div>';
  h += '<div class="mrow">' + btn + (spent > 0 ? '<button type="button" id="mreset2">Reset tree<br>+' + spent + ' free</button>' : '') + '<button type="button" id="mback">Back</button></div>';
  if (!(spent > 0)) h += '<p class="small" style="text-align:center;margin:6px 0 0">Respec is free between runs. Renown: survive, kill, +8 per boss.</p>';
  h += '</div>';
  $('panel').classList.add('mpanel', 'mp2'); document.body.classList.add('mopen');
  $('panel').innerHTML = h;
  const PN = $('panel');
  PN.querySelectorAll('[data-t]').forEach(b => b.onclick = () => mastery(b.dataset.t));
  PN.querySelectorAll('[data-n]').forEach(b => b.onclick = () => mastery(cls, b.dataset.n));
  $('mbuy').onclick = () => {
    if (s === 'buy' && buyNode(n.id, S ? S.k : undefined)) { sfx('level'); toast(it.icon + ' ' + it.name + ' learned'); }
    else if (s === 'own' && n.cap) equipCap(n.id);
    else if (typeof TREE_BUY_SIDES !== 'undefined' && TREE_BUY_SIDES && s === 'own' && S && !sideOwned19e2(t, n.id, S.k)) { if (buyNode(n.id, S.k)) { sfx('level'); toast(it.icon + ' ' + it.name + ' learned'); } }
    else if (s === 'own' && S && setSide(n.id, S.k)) toast(it.icon + ' ' + it.name + ' active');
    mastery(cls, sel);
  };
  $('mback').onclick = () => { $('panel').classList.remove('mpanel', 'mp2'); document.body.classList.remove('mopen'); $('panel').innerHTML = MENU; bind(); };
  if ($('mreset2')) {
    let armed = 0;
    $('mreset2').onclick = () => {
      if (!armed) {
        armed = setTimeout(() => { armed = 0; if ($('mreset2')) { $('mreset2').classList.remove('arm'); $('mreset2').innerHTML = 'Reset tree<br>+' + spent + ' free'; } }, 4000);
        $('mreset2').classList.add('arm'); $('mreset2').innerHTML = 'Tap again<br>+' + spent; return;
      }
      clearTimeout(armed);
      const r = respecTree(cls);
      toast(T.name + ' tree reset · +' + r + ' renown');
      mastery(cls);
    };
  }
}

// level-up card text when a tree node changes a card
function cardText(u) {
  const m = player.m || {};
  if (u[0] === 'Berserker' && m.zerk4) return "Damage increased by 30% while below 55% HP. (Warlord's call)";
  if (u[0] === 'Rapid fire' && m.rapid4) return 'Every 5th attack fires a follow-up shot at the same target for 100% damage. (Ammo pouch)';
  if (u[0] === 'Twin shot' && m.rapid4) return 'Fire at one extra target, and +10% damage. (Ammo pouch)';
  if (u[0] === 'Eat a lobster') { // 0.8b Cook
    if (m.cook2) return 'Restore 41% of your max health (' + lobsterHeal(player) + ') and gain +5% max HP. (Chef\'s kiss)';
    if (m.cook1) return 'Restore 32% of your max health (' + lobsterHeal(player) + '). (Fishy business)';
    return 'Restore 25% of your max health (' + lobsterHeal(player) + ').';
  }
  return capCardText(u, u[1]);
}

// one weapon hit before crits/streaks (used by burns and Retribution)
function wDmg() { return player.damage * STY[player.style].dmg * (1 + (sLvl(player.style) - 1) * 0.045); }

// 0.8a Guardian: Shield block. Returns true if this attack was blocked.
function shieldBlock() {
  if (!player.m.guard3 || player.shieldCd > 0) return false;
  player.shieldCd = player.m.guardC ? (player.m.me_sigC ? (player.blockFast ? 4 : 6) : 4) : SHIELD_BLOCK_CD; // 0.19h: 12s base; Dragon Defender stays 6s / 4s
  player.invuln = Math.max(player.invuln, 0.25);
  floats.push({ x: player.x, y: player.y - 26, text: '🛡 blocked', life: 0.8, vy: -36, color: '#9ad0ff' });
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; particles.push({ x: player.x + Math.cos(a) * 18, y: player.y + Math.sin(a) * 18, vx: Math.cos(a) * 80, vy: Math.sin(a) * 80, life: 0.3, color: '#9ad0ff', size: 3 }); }
  if (player.m.guardC) { // 0.8b shockwave
    const sd = Math.round(wDmg() * 1.2);
    for (const e of enemies) if (e.hp > 0 && dist(e, player) < 90) {
      hurt(e, sd, false, false, 'other');
      if (!e.boss) { const k = dist(e, player) || 1; const km = e.kbMul !== undefined ? e.kbMul : (e.mini ? 0.3 : 1); e.x += (e.x - player.x) / k * 60 * km; e.y += (e.y - player.y) / k * 60 * km; }
    }
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; particles.push({ x: player.x, y: player.y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, life: 0.35, color: '#9ad0ff', size: 4 }); }
  }
  try { sfx('hit'); } catch (err) {}
  window.__blocks = (window.__blocks || 0) + 1;
  return true;
}

// 0.8a Skirmisher: Evasion (a dodged attack gives +10% attack speed for 4s, up to 3 stacks)
function dodged() {
  if (!player.m.skirm3) return;
  player.evN = Math.min(3, player.evN + 1);
  player.evT = 4;
  floats.push({ x: player.x, y: player.y - 26, text: '💨 dodge', life: 0.6, vy: -36, color: '#c8f0b0' });
  window.__dodges = (window.__dodges || 0) + 1;
}

// 0.8a Pyromancer: set an enemy on fire (refreshes, doesn't stack)
function ignite(e) {
  e.burn = 3; e.burnDps = Math.max(e.burnDps || 0, wDmg() * 0.10);
  if (!(e.burnTick > 0)) e.burnTick = 0.5;
}

let MENU = $('panel').innerHTML;

let lastClass = 'melee';

// 0.8a: the Mastery screen opens on the class you last played
// 0.9c: class blurb copy for the compact picker (same info the old stacked buttons showed)
const CLASS_INFO = {
  melee:  { icon: '⚔', name: 'Melee',  blurb: 'Tough bruiser · extra health & armour · short range · fights on the move<br>Special: Whirlwind (spin AoE) · Upgrades: Whirlwind, Soul harvest, Granite skin' },
  ranged: { icon: '🏹', name: 'Ranged', blurb: 'Fast kiter · long range · crits<br>Special: Barrage (rapid multi-shot) · Upgrades: Twin shot, Ruby bolts, Eagle eye' },
  magic:  { icon: '✨', name: 'Magic',  blurb: 'Glass cannon · splash damage · low health<br>Special: Arcane Nova (big freeze blast) · Upgrades: Blast radius, Ice barrage, Arcane focus' }
};

function closeClassList() {
  const list = $('classList'), drop = $('classDrop');
  if (list) list.hidden = true;
  if (drop) drop.setAttribute('aria-expanded', 'false');
}

function refreshClassPicker() { // 0.9c / 0.11a: sync dropdown label, blurb, Start, locks, mastery line
  if (!classVisible(lastClass)) lastClass = 'melee'; // 0.19a: 3 classes
  const k = lastClass || 'melee';
  const info = CLASS_INFO[k] || CLASS_INFO.melee;
  document.querySelectorAll('#classList .classopt').forEach(b => {
    const id = b.dataset.s;
    const ok = classUnlocked(id);
    b.style.display = classVisible(id) ? '' : 'none'; // 0.19a: the 9 cut classes are hidden (not deleted)
    b.classList.toggle('lock', !ok);
    b.classList.toggle('on', id === k);
    const lk = b.querySelector('.unlock');
    if (lk) lk.style.display = ok ? 'none' : 'inline';
  });
  if ($('classDropLabel')) $('classDropLabel').textContent = 'Class: ' + info.icon + ' ' + info.name;
  if ($('classInfoName')) $('classInfoName').textContent = info.icon + ' ' + info.name;
  if ($('classInfoBlurb')) $('classInfoBlurb').innerHTML = info.blurb + (function () { try { return ruleBlurb(k); } catch (e) { return ''; } })() + (function () { try { return abilBlurb(k); } catch (e) { return ''; } })(); // 0.19a (bind() runs before the ability module loads; the module refreshes the picker once ready)
  const mcap = $('classInfoMcap');
  if (mcap) {
    mcap.dataset.mc = k;
    const t = save.tree[k], c = t && t.cap ? NODE[t.cap] : null;
    const fq = Math.round(fortitudeFor(k)); // 0.18c
    mcap.textContent = ((t && t.own.length) ? '🌳 Mastery: ' + t.own.length + '/' + treeTiers(k) + (TREES[k] && TREES[k].v2 ? ' tier' : ' node') + (t.own.length > 1 ? 's' : '') + (c ? ' · ★ ' + c.name : '') : '') + (fq > 0 ? ((t && t.own.length) ? ' · ' : '') + '🛡 Fortitude ' + fq + '%' : '');
  }
  if ($('startBtn')) $('startBtn').textContent = info.icon + ' Start as ' + info.name;
}

function bind() {
  bindSfxControls();
  if (typeof ev19eBindToggle === "function") ev19eBindToggle();
  $('shopbtn').textContent = '🛒 General store · ' + toGold(save.gold) + ' coins';
  $('trainbtn').textContent = '📜 Training · ' + pts() + ' points';
  $('shopbtn').onclick = () => store('shop');
  $('trainbtn').onclick = () => store('tal');
  // 0.8a: Mastery button — opens on the class you last picked
  $('mastbtn').textContent = '🌳 Mastery · ' + save.renown + ' renown';
  $('mastbtn').onclick = () => mastery(lastClass || 'melee');
  if (save.treeRefund) { toast('Mastery trees changed: +' + save.treeRefund + ' renown refunded'); delete save.treeRefund; persist(); }
  // 0.9c: dropdown class picker + Start (replaces stacked class buttons)
  refreshClassPicker();
  const drop = $('classDrop'), list = $('classList');
  if (drop && list) {
    drop.onclick = (e) => {
      e.stopPropagation();
      const open = list.hidden;
      list.hidden = !open;
      drop.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    list.querySelectorAll('.classopt').forEach(b => b.onclick = (e) => {
      e.stopPropagation();
      const s = b.dataset.s;
      if (!classUnlocked(s)) {
        toast(unlockToast(s));
        closeClassList(); // keep current class; close so Start stays tappable
        return;
      }
      lastClass = s;
      refreshClassPicker();
      closeClassList();
    });
  }
  if ($('startBtn')) $('startBtn').onclick = () => {
    const s = lastClass || 'melee';
    if (!classUnlocked(s)) {
      toast(unlockToast(s));
      return;
    }
    start(s);
  };
  // tap outside closes the list
  document.onclick = (ev) => {
    if (!ev.target.closest || !ev.target.closest('.classpick')) closeClassList();
  };
  const fu = fisherUnlocked();
  $('saveinfo').textContent = `Saved on this device · Coins ${toGold(save.gold)} · Best ${fmt(save.best)} · Attack ${sLvl('melee')} · Ranged ${sLvl('ranged')} · Magic ${sLvl('magic')}` +
    (fu && classVisible('fisher') ? ` · Fishing ${sLvl('fisher')}` : '');
  if (typeof renderStashMenu === 'function') renderStashMenu();
}

/* ========== END RUN ========== */
function endRun(reason, extra) {
  cancelLevelUi();
  stopLoop();
  playing = false;
  paused = false;
  reason = reason || 'death';
  extra = extra || {};
  if (reason !== 'extract') {
    extractPicking = false;
    document.body.classList.remove('extracting');
    if ($('extractKeep')) $('extractKeep').style.display = 'none';
    cancelExtractChannel();
  }
  bag = []; groundItems = []; magnets = []; bagging = false; bagQueue = []; bagPending = []; // 0.10a: items are in-run only
  woodLogs = []; fires = []; thralls = []; traps = []; player.stealth = 0; player.altar = null; player.runeAltar = null;
  document.body.classList.remove('bagging');
  if ($('bagHud')) $('bagHud').style.display = 'none';
  if ($('bagTip')) $('bagTip').style.display = 'none';
  if ($('bagFull')) $('bagFull').style.display = 'none';
  hideToast();
  bannerTimer = 0; $('lootBanner').style.opacity = '0'; // 0.5: clear the loot banner
  showBossBar(false); fireballs = []; boss = null; // 0.6: hide boss bar. 0.12b: drop the boss handle
  if (typeof clearAttackFx === 'function') clearAttackFx();
  if (!runEnded) {
    save.bossTotal = (save.bossTotal || 0) + bossesSlain;            // 0.6: lifetime boss kills
    save.bossBest = Math.max(save.bossBest || 0, bossesSlain);       // 0.6: most in one run
    try { abilEndRun(); } catch (e) { noteErr('other', e, 'abilities end'); } // 0.19a
    resetJoystick(); // 0.4: hide the joystick when the run ends
    if (reason === 'extract') sfx('boss'); else sfx('death');
    const earned = runEarnedCoins();
    const mul = reason === 'extract' ? extractMultiplier() : 1;
    const bagBonus = reason === 'extract' ? Math.floor(extra.bagBonus || 0) : 0;
    const paid = reason === 'extract'
      ? Math.floor(earned * mul) + bagBonus
      : Math.floor(earned * EXTRACT_DEATH_KEEP);
    let coinLine;
    if (reason === 'extract') {
      const verbX = (bossesSlain || 0) <= 0 ? 'Retreated (no dragon slain)' : 'Extracted'; // 0.18b
      coinLine = bagBonus > 0
        ? (verbX + ': ' + fmtCoins(earned) + ' × ' + mul.toFixed(2) + ' + ' + fmtCoins(bagBonus) + ' bag = ' + fmtCoins(paid))
        : (verbX + ': ' + fmtCoins(earned) + ' × ' + mul.toFixed(2) + ' = ' + fmtCoins(paid));
    } else {
      const verb = reason === 'abandon' ? 'Abandoned' : 'Died';
      coinLine = verb + ': kept 50% of ' + fmtCoins(earned) + ' = ' + fmtCoins(paid);
    }
    save.gold = toGold(save.gold) + paid;
    let renownRun = Math.max(1, Math.floor(elapsed / 28) + Math.floor(kills / 22)) + 8 * bossesSlain; // 0.8a: +8 per boss
    const msRenownPaid = reason === 'extract' ? msRenown : 0; // 0.18b: milestone renown pays only on extract
    const extractRenown = (reason === 'extract' ? EXTRACT_RENOWN_PER * bossesSlain : 0) + msRenownPaid;
    renownRun += extractRenown;
    const deepDelve = reason === 'extract' ? msTrophy : 0;
    if (deepDelve) save.deepDelves = (save.deepDelves || 0) + deepDelve;
    const trophyRenown = reason === 'extract' ? miniTrophies : 0; // 0.16a: mini boss trophies pay only on extract
    renownRun += trophyRenown;
    // 0.9a: event renown was already added during the run; still show it. Base run renown is separate.
    save.renown += renownRun;
    save.best = Math.max(save.best, Math.floor(elapsed));
    const afkCls = player && player.style, afkSecs = Math.floor(afkRunBest + 1e-6); let afkNew = false; // 0.18c AFK record
    if (afkCls && afkSecs > 0) { if (!save.afkBest || typeof save.afkBest !== 'object') save.afkBest = {}; const pb = save.afkBest[afkCls]; if (!pb || afkSecs > pb.secs) { save.afkBest[afkCls] = { secs: afkSecs, at: Math.floor(afkRunAt) }; afkNew = true; } }
    if (elapsed >= (CHEST19D ? 360 : 240) && chestsOpened >= 3) save.hunterQuest = true; // 0.19d: 6:00 with 3 chests
    const kept = extra.kept || null;
    const keptName = kept && itemDef(kept.id) ? (itemDef(kept.id).icon + ' ' + itemDef(kept.id).n) : '';
    const takeHomeNames = Array.isArray(extra.takeHome) ? extra.takeHome.filter(Boolean) : [];
    persist();
    let evoLine = ''; try { evoLine = evoEndLine(); } catch (e) {} // 0.18d
    let luckLine = ''; try { luckLine = luckEndLine(); } catch (e) {} // 0.19b3
    lastRunSummary = { evoLine, luckLine, afkSecs, afkNew, afkCls, afkBestSecs: (afkCls && save.afkBest && save.afkBest[afkCls]) ? save.afkBest[afkCls].secs : 0, afkFort: fortPct(), msRenownPaid, msRenownLost: reason === 'extract' ? 0 : msRenown, msBonus, msReached: msIdx, deepDelve, earned, paid, mul, bagBonus, coinLine, reason, extractRenown, keptName, takeHomeNames, trophyRenown, miniKills, miniTrophies,
      renownRun, renownEvent, elapsed, kills, chestsOpened, bossesSlain,
      gold: save.gold, renown: save.renown, bossTotal: save.bossTotal, bossBest: save.bossBest };
    runEnded = true;
  }

  $('pauseBtn').style.display = 'none';
  $('dashBtn').style.display = 'none';
  $('abilityBtn').style.display = 'none';
  if (typeof hideRunHud === 'function') hideRunHud();

  const sum = lastRunSummary || { earned: 0, paid: 0, coinLine: '', reason: reason, mul: 1, bagBonus: 0, extractRenown: 0, keptName: '',
    renownRun: 0, renownEvent: 0, elapsed, kills, chestsOpened, bossesSlain,
    gold: save.gold, renown: save.renown, bossTotal: save.bossTotal || 0, bossBest: save.bossBest || 0 };
  const title = sum.reason === 'extract' ? 'YOU MADE IT OUT' : 'THE FRONTIER CLAIMS YOU';
  const keptLine = (sum.keptName ? ('<br>Kept in stash: <b>' + sum.keptName + '</b>') : '') +
    ((sum.takeHomeNames && sum.takeHomeNames.length) ? ('<br>Take-home stashed: <b>' + sum.takeHomeNames.join(', ') + '</b>') : '') +
    (sum.reason !== 'extract' && sum.bossesSlain ? '<br>Take-home dragon drops are lost on death.' : '');
  const extractRenownBit = (sum.extractRenown ? (` · extract +${sum.extractRenown}${sum.msRenownPaid ? ' (milestones +' + sum.msRenownPaid + ')' : ''}`) : '') + (sum.msRenownLost ? ` · milestone renown ${sum.msRenownLost} lost` : '') + (sum.deepDelve ? ' · 🏆 Deep delve' : '') + (sum.trophyRenown ? (` · trophies +${sum.trophyRenown}`) : (sum.reason !== 'extract' && sum.miniTrophies ? ` · ${sum.miniTrophies} trophies lost` : ''));
  $('overlay').style.display = 'flex';
  $('panel').innerHTML = `
    <h2>${title}</h2>
    <p class="coinmath">${sum.coinLine || ''}</p>
    ${sum.evoLine ? '<p class="small" id="evoLine">' + sum.evoLine + '</p>' : ''}
    ${sum.luckLine ? '<p class="small" id="luckLine">' + sum.luckLine + '</p>' : ''}
    <p>You survived <b>${fmt(sum.elapsed)}</b> and defeated <b>${sum.kills}</b> enemies.<br>
       Chests opened: <b>${sum.chestsOpened}</b><br><!-- 0.5 -->
       Bosses slain: <b>${sum.bossesSlain}</b>${sum.miniKills ? ' · mini bosses <b>' + sum.miniKills + '</b>' : ''}${keptLine}</p><!-- 0.6 / 0.16a -->
    ${(sum.afkSecs || sum.afkBestSecs) ? '<p class="small" id="afkLine">🧍 AFK <b>' + fmt(sum.afkSecs || 0) + '</b> this run · ' + ((CLASS_INFO[sum.afkCls] || {}).name || sum.afkCls) + ' best <b>' + fmt(sum.afkBestSecs || 0) + '</b>' + (sum.afkNew ? ' · 🏆 new record' : '') + ' · 🛡 Fortitude ' + sum.afkFort + '%</p>' : ''}<!-- 0.18c -->
    <p>Run coins (full): <b>${sum.earned}</b>${sum.reason === 'extract' ? ' · multiplier <b>×' + (sum.mul != null ? Number(sum.mul).toFixed(2) : '1.00') + '</b>' : ''}<br>
       Coins banked this run: <b>${sum.paid != null ? sum.paid : sum.earned}</b><br>
       Permanent coin purse: <b>${sum.gold}</b><br>
       Renown this run: <b>+${sum.renownRun + sum.renownEvent}</b> (spend it in 🌳 Mastery)${sum.renownEvent ? ` · events +${sum.renownEvent}` : ''}${extractRenownBit}<br><!-- 0.8a/0.9a -->
       Permanent renown: <b>${sum.renown}</b><br>
       King Black Dragon kills: <b>${sum.bossTotal}</b> total · best run <b>${sum.bossBest}</b><br><!-- 0.6 -->
       ${ORDER.filter(classVisible).map(k => STY[k].sk + ' <b>' + sLvl(k) + '</b>').join(' · ')}</p>
    ${DEBUG ? '<p class="small">🐞 Run seed <b>' + seedText(runSeed) + '</b> · replay with ?debug=1&amp;seed=' + seedText(runSeed) + '</p>' : ''}
    <p class="small">Permanent coins, skills and renown are saved on this device. Run levels and upgrades reset. The bag is emptied; stash items stay in camp. Wear one stash item before the next run.</p>
    <button type="button" id="again">RETURN TO THE FRONTIER</button>`;
  if ($('again')) $('again').onclick = showFrontierMenu;
}
