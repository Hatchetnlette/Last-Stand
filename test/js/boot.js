/* Last Stand Prototype 0.19h — startup side effects, original order */
// Hidden classes stay in the tables the rest of the game already reads.
Object.assign(STY, LEGACY_STY);
Object.assign(TREES, LEGACY_TREES);
Object.assign(CLASS_INFO, LEGACY_CLASS_INFO);

['update', 'draw', 'save', 'asset', 'state', 'other'].forEach(k => { LS_ERR[k] = { n: 0, last: '', at: 0 }; });

addEventListener('error', ev => {
  const tg = ev && ev.target;
  if (tg && tg !== window && tg.tagName) noteErr('asset', (tg.tagName || '') + ' failed to load', 'asset');
  else noteErr('other', (ev && (ev.error || ev.message)) || 'error', 'window');
}, true);

addEventListener('unhandledrejection', ev => noteErr('other', ev && ev.reason, 'promise'));

seedStreams(1);

// 0.13a: clamp every arc/ellipse radius so a negative value can never throw IndexSizeError and freeze the loop.
(function () {
  const proto = CanvasRenderingContext2D.prototype;
  const _arc = proto.arc, _ellipse = proto.ellipse;
  proto.arc = function (x, y, r, a0, a1, ccw) {
    r = +r; if (!isFinite(r) || r < 0) r = 0;
    return _arc.call(this, x, y, r, a0, a1, ccw);
  };
  proto.ellipse = function (x, y, rx, ry, rot, a0, a1, ccw) {
    rx = +rx; ry = +ry;
    if (!isFinite(rx) || rx < 0) rx = 0;
    if (!isFinite(ry) || ry < 0) ry = 0;
    return _ellipse.call(this, x, y, rx, ry, rot, a0, a1, ccw);
  };
})();

// 0.7a: white silhouettes of each sheet, made once, used for the hit flash
for (const k in ART_SRC) {
  const img = new Image();
  img.onload = () => {
    if (k === 'ground') return;
    try { // 0.7a: bake a white copy (cheaper and more compatible than ctx.filter every frame)
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      artFlash[k] = c;
    } catch (err) { noteErr('asset', err, 'flash sheet ' + k); /* no flash sheet, the sprite still draws */ }
    if (k === 'skeleton') try { // 0.7c: the cultist is the skeleton sheet dyed blue-violet (its own look, no extra download)
      const c2 = document.createElement('canvas');
      c2.width = img.naturalWidth; c2.height = img.naturalHeight;
      const g2 = c2.getContext('2d');
      g2.drawImage(img, 0, 0);
      g2.globalCompositeOperation = 'multiply'; g2.fillStyle = '#6f62e8'; g2.fillRect(0, 0, c2.width, c2.height);
      g2.globalCompositeOperation = 'destination-in'; g2.drawImage(img, 0, 0); // keep the skeleton's outline
      c2.complete = true; c2.naturalWidth = c2.width; // so spriteReady() accepts the canvas
      art.cultist = c2; artFlash.cultist = artFlash.skeleton; // same white silhouette for the hit flash
    } catch (err) { /* no cultist sheet: it draws as a blue circle */ }
  };
  img.onerror = () => { img.failed = true; noteErr('asset', 'sprite sheet ' + k + ' failed to load', 'sprites'); }; // 0.7a: fall back to shapes. 0.18a: counted
  img.src = ART_SRC[k];
  art[k] = img;
}

loadHudPref();

for (const k in TREES_V2) TREES[k] = TREES_V2[k];

// Frozen v1 costs (0.8a-0.19b1 Melee/Ranged/Magic node ids) for the one-time TREE_V 1 -> 2 refund. Never edit.
const TREE_V1_COST = (() => { const o = {}, c = [15, 25, 35, 50, 80];
  const v1 = { melee: ['zerk', 'guard', 'whirl'], ranged: ['dead', 'rapid', 'skirm'], magic: ['pyro', 'ice', 'blood'] };
  for (const k in v1) for (const b of v1[k]) ['1', '2', '3', '4', 'C'].forEach((x, i) => { o[b + x] = { cls: k, cost: c[i] }; });
  for (const k in TREES) if (TREES[k] && !TREES[k].v2) TREES[k].branches.forEach(br => br.nodes.forEach((n, i) => { o[n[0]] = { cls: k, cost: TIER_COST[i] }; })); // hidden trees: unchanged ids + costs
  return o; })();

for (const cls in TREES) { const v2 = !!TREES[cls].v2, TC = v2 ? TIER_COST_V2 : TIER_COST, TG = v2 ? TIER_GATE_V2 : TIER_GATE;
  TREES[cls].branches.forEach(br => br.nodes.forEach((n, tier) => {
  NODE[n[0]] = { id: n[0], name: n[1], icon: n[2], desc: n[3], apply: n[4] || null, bad: n[5] || '',
    cls, br, tier, cap: tier === br.nodes.length - 1, cost: TC[tier], gate: TG[tier], v2, hook: n.hook || null, sides: null };
  if (n.sides) NODE[n[0]].sides = n.sides.map((S, i) => (SIDE[n[0] + (i ? 'b' : 'a')] = { id: n[0] + (i ? 'b' : 'a'), k: i ? 'b' : 'a', tier: n[0], cls, br,
    name: S.name, icon: S.icon, desc: S.desc, hook: S.hook || null, apply: S.apply || null, num: !!S.num }));
}));}

save = (() => { // 0.8a: migration. 0.18a: a save that breaks migration is backed up and replaced, never fatal
  try { return migrateSave(loadSave()); }
  catch (e) {
    noteErr('save', e, 'migrate');
    try { const raw = localStorage.getItem(SAVE_KEY); if (raw) backupCorruptSave(SAVE_KEY, raw); } catch (e2) {}
    saveLoadInfo.corrupt.push('migrate');
    return migrateSave(saveDefaults());
  }
})();

try {
  const o = JSON.parse(localStorage.getItem(SFX_KEY) || 'null');
  if (o && typeof o === 'object') {
    if (typeof o.on === 'boolean') sfxPref.on = o.on;
    if (typeof o.vol === 'number' && isFinite(o.vol)) sfxPref.vol = Math.max(0, Math.min(1, o.vol));
  }
} catch (e) {}

['pointerdown', 'touchstart', 'click', 'keydown'].forEach(ev => {
  document.addEventListener(ev, ensureAudio, { capture: true, passive: true });
});

document.addEventListener('pointerdown', ev => {
  try {
    const el = ev.target && ev.target.closest && ev.target.closest('button, .classopt, .mnode, .bagslot');
    if (!el || el.id === 'dashBtn' || el.id === 'abilityBtn' || el.id === 'pauseBtn' || el.id === 'sfxToggle') return;
    sfx('ui');
  } catch (e) {}
}, true);

addEventListener('resize', resize);

resize();

bind();

ev19e.st = ev19eFreshStats();

setTimeout(() => { try { bindGoalTap(); } catch (e) {} }, 0);

// every card apply goes through here (level-up, chests, lab, tests), so the pick count can never be skipped
for (const u of upgrades) { const f = u[2]; u[2] = p => { p.cardN = p.cardN || {}; p.cardN[u[0]] = (p.cardN[u[0]] || 0) + 1; return f(p); }; }

/* ========== 0.16a: NEW ENEMY BEHAVIOURS + MINI BOSSES (Obor) ========== */
// Data first: new trash kinds are appended to ENEMY_KINDS (ids 5, 6). Mix only changes after 6:00,
// so 0:00-5:59 spawns are identical to 0.15b (same random calls).
ENEMY_KINDS.push(
  { name:'Hobgoblin charger', hp:60, speed:44, damage:4, r:12, xp:16, gold:2, color:'#e0502a', weak:'ranged',
    ak:'charge', dmg:9, reach:240, wind:0.8, rate:4.2, shape:'tri' },
  { name:'Dark wizard', hp:45, speed:34, damage:2, r:12, xp:18, gold:3, color:'#9a4ae0', weak:'melee',
    ak:'marks', dmg:12, reach:300, wind:1.0, rate:4.6, keep:220, shape:'diamond' },
  { name: GUARD_BREAKER.name, hp: GUARD_BREAKER.hp, speed: GUARD_BREAKER.speed, damage: GUARD_BREAKER.damage,
    r: GUARD_BREAKER.r, xp: GUARD_BREAKER.xp, gold: GUARD_BREAKER.gold, color: GUARD_BREAKER.color,
    tint: GUARD_BREAKER.tint, spriteScale: GUARD_BREAKER.spriteScale, weak: GUARD_BREAKER.weak,
    kbMul: GUARD_BREAKER.kbMul, ak: 'gbreak', dmg: GUARD_BREAKER.dmg, reach: GUARD_BREAKER.reach,
    wind: GUARD_BREAKER.wind, rate: GUARD_BREAKER.rate }
);

for (const id in ATK_DEFS) ATK_CLASS[ATK_DEFS[id].cls] = id;

optInit('evolve', validateEvolutions);

optInit('fusion', validateFusions);

// Thrall Summon (the Necromancer special Hatch kept, t135u) becomes its own ability with an attack row like the other 9.
ATK_DEFS.thralls = { id: 'thralls', cls: 'none', type: 'summon', n: 'Thrall Summon', icon: '💀', col: '#b89ae8',
  cd: [7, 6.5, 6, 5.5, 5], count: [1, 1, 2, 2, 3], life: [6, 6.5, 7, 7.5, 8], hitCd: 0.7, near: 320, mul: [0.30, 0.33, 0.36, 0.39, 0.42],
  desc: r => 'Raise a thrall every ' + ATK_DEFS.thralls.cd[r] + 's (up to ' + ATK_DEFS.thralls.count[r] + ' at once, ' + ATK_DEFS.thralls.life[r] + 's each). Thralls fight beside you and draw the horde; kills near them leave corpses.' };

optInit('abilities', validateAbilities);

if (RULE_BUILD.rules) optInit('rules', validateRules);

if (RULE_BUILD.twists) optInit('twists', validateTwists);

// 0.19b4: level-up cards only (no chest / cache / mini-boss terms)
if (LUCK_BUILD.on) PASSIVES.push({ id: 'luck', name: 'Luck', icon: '🍀', max: Infinity, fromLevel: 4,
  text: r => 'Better Rare and Epic level-up cards, starting now. Luck never changes chests or loot.' });

if (TIER_BUILD.on || LUCK_BUILD.on) optInit('tiers', validateTiers);

for (const R of PASSIVES) PV_BY_ID[R.id] = R;

if (PV_BUILD.on) optInit('passives', validatePassives);

try { if (typeof refreshClassPicker === 'function' && !playing) refreshClassPicker(); } catch (e) { noteErr('other', e, 'abilities picker'); }

canvas.addEventListener('touchstart', touchStart, { passive: false });

canvas.addEventListener('touchmove', touchMove, { passive: false });

canvas.addEventListener('touchend', touchEnd);

canvas.addEventListener('touchcancel', touchEnd);

canvas.addEventListener('mousedown', e => {
  if (!playing || paused || leveling || bagging) return;
  if (e.clientX > W * 0.55) return;
  joystick.id = 'mouse'; // 0.4: the mouse owns the joystick
  showJoystick(e.clientX, e.clientY);
  setJoy(e);
});

addEventListener('mousemove', e => { if (joystick.active && joystick.id === 'mouse') setJoy(e); });

// 0.4: mouseup only releases a mouse-driven joystick (not a touch one)
addEventListener('mouseup', () => { if (joystick.id === 'mouse') resetJoystick(); });

addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true;
  keys[e.key] = true;
  if (e.code === 'Space') {
    e.preventDefault();
    if (playing && !paused && !leveling && !bagging) doDash();
  }
  if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
    if (playing && !leveling && !bagging) togglePause();
  }
});

addEventListener('keyup', e => {
  keys[e.key.toLowerCase()] = false;
  keys[e.key] = false;
});

$('dashBtn').addEventListener('click', () => {
  if (playing && !paused && !leveling && !bagging) doDash();
});

$('abilityBtn').addEventListener('click', () => {
  if (playing && !paused && !leveling && !bagging) doSpecial();
});

$('pauseBtn').onclick = togglePause;

document.addEventListener('pointerdown', ev => {
  if (bagTipIdx < 0) return;
  const t = ev.target;
  if (t && t.closest && (t.closest('#bagTip') || t.closest('#bagHud') || t.closest('#bagFull'))) return;
  hideBagTip();
}, true);

(function bindDpsTap(){
  const el = $('dpsMeter');
  if (!el) return;
  el.addEventListener('pointerdown', ev => { ev.stopPropagation(); ev.preventDefault(); });
  el.addEventListener('click', ev => {
    ev.stopPropagation();
    hudPref.dpsOpen = !hudPref.dpsOpen;
    persistHud();
    renderDpsMeter(true);
    syncRunHud();
  });
})();

document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); });

addEventListener('blur', autoPause);

if (DEBUG) {
  try { dbgInitUi(); } catch (e) { noteErr('other', e, 'debug ui'); }
  window.LS_DEBUG = {
    version: '0.19a',
    evo: () => evoDebug(), opt: () => JSON.parse(JSON.stringify(OPT)), evoForce: id => evoForce(id), fusForce: id => fusForce(id), // 0.18d
    errors: () => JSON.parse(JSON.stringify(LS_ERR)),
    addLine: dbgAddLine, toggle: dbgToggle, render: dbgRender, stats: dbgStats,
    lines: () => DBG.lines.map(l => { try { return [l.name, String(l.fn())]; } catch (e) { return [l.name, 'ERR ' + e.message]; } }),
    seed: () => runSeed, seedText: () => seedText(runSeed), setNextSeed: s => { nextSeedOverride = Math.abs(Math.floor(+s || 0)) % 1000000; return nextSeedOverride; },
    checkState: () => { lsCheckState(); return LS_ERR.state.n; },
    dpsRun: (cls, level, opts) => { const r = labRun(cls, level, opts); labRestoreMenu(); return JSON.parse(JSON.stringify(r)); },
    dpsRunMany: (classes, levels, opts) => JSON.parse(JSON.stringify(labRunMany(classes || ORDER.filter(classVisible), levels || LAB_LEVELS.slice(), opts))),
    dpsReport: () => labReport(),
    dpsTable: () => labTableHtml(LAB.results),
    openLab: () => labOpen(),
    saveInfo: () => JSON.parse(JSON.stringify(saveLoadInfo)),
    caps: () => ({ bitAt: capsBitAt, hits: Object.assign({}, capsHits), crit: player ? critNow() : 0, critMul: player ? critMulNow() : 0, cardN: player ? Object.assign({}, player.cardN || {}) : {}, hpCardAdd: player ? player.hpCardAdd || 0 : 0, hpBase: player ? player.hpBase : 0 }),
    fortitude: (cls) => ({ F: cls ? fortitudeFor(cls) : fortF, e: cls ? Math.pow(fortitudeFor(cls) / 100, 2) : fortE, parts: fortParts(cls || (player && player.style) || lastClass || 'melee') }),
    setFortitude: v => { fortOverride = (v == null || v === '') ? null : +v; return fortOverride; }, // applies from the next run (debug only)
    tiers: () => tierDebug(), tierOdds: t => tierOdds(t), tierOddsAt: L => tierOddsAt(L), luckStep: n => luckStep(n), // 0.19b4
    ch19: () => ch19Debug(), // 0.19d
    bf19: () => buff19d2Debug(), // 0.19d2
    ev19e: () => ev19eDebug(), // 0.19e
    take19e5: () => ({
      ground: groundItems.filter(g => g.takeHome).map(g => ({ id: g.id, x: g.x, y: g.y })),
      bag: bag.map(it => ({ id: it.id, takeHome: !!it.takeHome, fromStash: !!it.fromStash, pin: !!it.pin })),
      stash: JSON.parse(JSON.stringify(save.stash || [])),
      stashWear: (save.stashWear || []).slice(),
      itemDmg: player ? player.itemDmg : null,
      itemAspd: player ? player.itemAspd : null,
      itemChill: player ? player.itemChill : null,
      itemDarkbow: player ? player.itemDarkbow : null,
      itemMaul: player ? player.itemMaul : null,
      shopMoveBonus: player ? player.shopMoveBonus : null,
      moveBonus: player ? player.moveBonus : null,
      speed: player ? player.speed : null,
      style: player ? player.style : null,
      bossesSlain, royal: chests.filter(c => c.royal).length
    }),
    spawnBossNow: () => { if (!playing) return false; if (!boss) spawnBoss(); return !!boss; },
    killBossNow: () => { if (!boss) return false; boss.hp = 0; bossDefeated(boss); enemies = enemies.filter(e => !e.boss); return true; },
    pickupTakeHome: () => {
      const g = groundItems.find(x => x.takeHome);
      if (!g || !player) return false;
      player.x = g.x; player.y = g.y; g.ignore = false; g.got = true;
      offerItem({ id: g.id, qty: g.qty || 1, takeHome: true });
      groundItems = groundItems.filter(x => !x.got);
      const worn = bag.find(it => it.takeHome);
      if (worn) { const d = itemDef(worn.id); if (d && itemWearable(d)) { bag.forEach(b => { if (itemDef(b.id) && itemDef(b.id).slot === d.slot) b.pin = false; }); worn.pin = true; refreshItems(); } }
      return !!worn;
    },
    wearBagId: id => { const it = bag.find(b => b.id === id); if (!it) return false; const d = itemDef(it.id); if (!d || !itemWearable(d)) return false; bag.forEach(b => { if (itemDef(b.id) && itemDef(b.id).slot === d.slot) b.pin = false; }); it.pin = true; refreshItems(); return true; },
    dieNow: () => { if (!player) return false; leveling = false; bagging = false; extractPicking = false; chestPicking = false; playing = true; player.hp = 0; endRun('death'); return true; },
    extractNow: () => { if (!player) return false; leveling = false; bagging = false; chestPicking = false; playing = true; if (!extractShrine) spawnExtractShrine(player.x, player.y); beginExtractPickup(); return true; },
    skipExtractKeep: () => { finishExtract(null); return true; },
    openRoyal: () => { const c = chests.find(x => x.royal && !x.got); if (!c) return false; c.got = true; openChestPick19d(c); chests = chests.filter(x => !x.got); return true; },
    bootsSnap: () => ({ shop: save.shop && save.shop.boots, shopMoveBonus: player && player.shopMoveBonus, moveBonus: player && player.moveBonus, speed: player && player.speed, moveSpeed: player ? moveSpeed() : null, capLine: document.body.innerText.includes('Speed maxed') }),
    forceTakeHome: id => { if (!ITEMS[id]) return false; window.__forceTakeHome = id; return true; }
  };
  if (DEBUG_DPS) setTimeout(() => { try { labOpen(); } catch (e) {} }, 50);
}

// initial save text
$('saveinfo').textContent = `Saved on this device · Coins ${toGold(save.gold)} · Renown ${save.renown} · Best survival ${fmt(save.best)}`;

if (typeof renderStashMenu === 'function') renderStashMenu();
