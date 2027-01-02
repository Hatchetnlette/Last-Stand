/* Last Stand Prototype 0.19h — in-run events, chests, timed chests */
/* ========== SPAWN ========== */

/* ========== 0.9a: OPT-IN EVENTS (Penance Swarm) ========== */
function eventPower() { return 1 + elapsed / 300; }

// ~1.3 at 1:30, ~2.2 at 6:00
function eventTier() {
  // match how scary the open field is (same breakpoints as spawn composition)
  let tier = 0;
  if (elapsed >= 300) tier = 2;
  else if (elapsed >= 150) tier = 1;
  // nudge up if the live field is already full of fat enemies
  let n = 0, sum = 0;
  for (const e of enemies) if (e.hp > 0 && !e.penance && !e.boss) { n++; sum += e.maxHp; }
  if (n >= 4 && sum / n > 90) tier = Math.min(2, tier + 1);
  return tier;
}

function eventParams(tier) {
  // liveCap, burst, trickleInterval, refillBelow, mix weights [fighter,runner,ranger,brute,elite]
  if (tier <= 0) return { cap: 12, burst: 6, gap: 1.3, refill: 10, mix: [0.80, 0.15, 0.05, 0, 0] };
  if (tier === 1) return { cap: 16, burst: 8, gap: 1.1, refill: 14, mix: [0.62, 0.15, 0.16, 0.07, 0] };
  return { cap: 20, burst: 10, gap: 1.0, refill: 17, mix: [0.50, 0.15, 0.18, 0.12, 0.05] }; // 0.9a tune: fewer rangers late
}

function pickPenanceKind(mix) {
  let r = rngNext('event'), a = 0;
  const kinds = [0, 0, 1, 2, 3]; // fighter=goblin, runner=goblin, ranger=skel, brute=giant, elite=ogre
  for (let i = 0; i < mix.length; i++) { a += mix[i]; if (r < a) return { role: i, kind: kinds[i] }; }
  return { role: 0, kind: 0 };
}

function countPenance() { let n = 0; for (const e of enemies) if (e.hp > 0 && e.penance) n++; return n; }

function countWaveEnemies() {
  let n = 0;
  for (const e of enemies) if (e.hp > 0 && !e.penance && !e.boss && !e.penanceFlee && !e.waveDespawn) n++;
  return n;
}

function poofWaveEnemy(e) {
  // 0.11c: short despawn fade — not a kill, so no XP, coins, streak, or on-kill effects.
  wavePoofs.push({ x: e.x, y: e.y, r: e.r, color: e.color, kind: e.kind, life: 0.32, maxLife: 0.32 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283;
    particles.push({ x: e.x, y: e.y, vx: Math.cos(a) * 80, vy: Math.sin(a) * 80,
      life: 0.32 + Math.random() * 0.12, color: e.color || '#c8b8a0', size: 4 });
  }
  for (let i = 0; i < 3; i++) {
    particles.push({ x: e.x + frand(-8, 8), y: e.y, vx: frand(-18, 18), vy: -50 - Math.random() * 30,
      life: 0.4, color: '#e8e0d0', size: 5 });
  }
  e.hp = 0; e.dead = true; e.waveDespawn = true;
}

function clearWaveEnemiesForPenance() {
  // 0.11c: the horn takes the open field so only Penance remain. Cannot be farmed.
  let n = 0;
  for (const e of enemies) {
    if (e.hp <= 0 || e.penance || e.boss || e.penanceFlee) continue;
    poofWaveEnemy(e);
    n++;
  }
  enemies = enemies.filter(e => e.hp > 0);
  bolts = []; // bones/spells from vanished wave foes shouldn't land after the poof
  return n;
}

function updateWavePoofs(dt) {
  if (!wavePoofs.length) return;
  for (const p of wavePoofs) p.life -= dt;
  if (wavePoofs.some(p => p.life <= 0)) wavePoofs = wavePoofs.filter(p => p.life > 0);
}

function drawWavePoofs() {
  for (const p of wavePoofs) {
    const a = Math.max(0, p.life / (p.maxLife || 0.32));
    ctx.globalAlpha = a * 0.85;
    ctx.fillStyle = p.color || '#c8b8a0';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + (1 - a) * 0.55), 0, 7); ctx.fill();
    ctx.globalAlpha = a * 0.5;
    ctx.strokeStyle = '#e8e0d0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.15 + (1 - a) * 1.35), 0, 7); ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function spawnPenanceOne(roleKind, ang) {
  const kind = roleKind.kind, role = roleKind.role;
  const data = ENEMY_KINDS[kind];
  const a = ang != null ? ang : randIn('event', 0, Math.PI * 2);
  const distSpawn = 180 + rngNext('event') * 60;
  let x = player.x + Math.cos(a) * distSpawn, y = player.y + Math.sin(a) * distSpawn;
  // nudge out of solids
  if (typeof hitsSolid === 'function' && hitsSolid(x, y, 20)) {
    for (let r = 20; r <= 120; r += 20) {
      let found = false;
      for (let a2 = 0; a2 < 6.28; a2 += 0.6) {
        const nx = player.x + Math.cos(a2) * (distSpawn + r), ny = player.y + Math.sin(a2) * (distSpawn + r);
        if (!hitsSolid(nx, ny, 20)) { x = nx; y = ny; found = true; break; }
      }
      if (found) break;
    }
  }
  const tint = role === 1 ? '#d08040' : role === 2 ? '#c89090' : role === 3 ? '#a05040' : role === 4 ? '#8b3030' : '#b85a3a';
  const e = {
    x, y, ...data,
    kind, side: rngNext('event') < 0.5 ? -1 : 1,
    maxHp: data.hp, hp: data.hp, hit: 0, slow: 0,
    cd: randIn('event', 0.4, 1.2), windup: 0, windT: 0, slamT: 0, losT: 0, los: false,
    dead: false, penance: true, color: tint, name: 'Penance ' + (['Fighter','Runner','Ranger','Brute','Ogre'][role] || 'Fighter')
  };
  if (role === 1) { // runner: faster, squishier
    e.speed = data.speed * 1.30;
    e.hp = e.maxHp = Math.max(8, Math.round(data.hp * 0.80));
  }
  const sc = lateScale();
  if (sc.hp !== 1 || sc.dmg !== 1) {
    e.hp = e.maxHp = Math.max(1, Math.round(e.maxHp * sc.hp));
    e.damage = data.damage * sc.dmg;
    e.dmg = Math.max(1, Math.round(data.dmg * sc.dmg));
  }
  enemies.push(e);
  return e;
}

function canSpawnEventInvite() {
  if (eventInvite || eventFight) return false;
  if (boss || bossWarned || leveling || paused || !playing) return false;
  if (elapsed < nextEventAt) return false;
  if (elapsed >= bossNext - 30) return false; // 0.9a: no horns in the last 30s before the dragon
  return true;
}

function spawnEventInvite() {
  const a = randIn('event', 0, Math.PI * 2);
  let x = player.x + Math.cos(a) * (140 + rngNext('event') * 40);
  let y = player.y + Math.sin(a) * (140 + rngNext('event') * 40);
  if (typeof hitsSolid === 'function' && hitsSolid(x, y, 26)) {
    for (let r = 20; r <= 160; r += 20) {
      let ok = false;
      for (let a2 = 0; a2 < 6.28; a2 += 0.5) {
        const nx = player.x + Math.cos(a2) * (140 + r), ny = player.y + Math.sin(a2) * (140 + r);
        if (!hitsSolid(nx, ny, 26)) { x = nx; y = ny; ok = true; break; }
      }
      if (ok) break;
    }
  }
  eventInvite = { x, y, r: 28, life: 22, maxLife: 22 };
  banner('📯 Penance horn!', 'Walk into it to call a swarm — or ignore it.', 2.8);
}

function triggerPenanceSwarm() {
  if (!eventInvite || eventFight || leveling) return;
  eventInvite = null;
  const power = eventPower();
  const tier = eventTier();
  const p = eventParams(tier);
  eventFight = { t: 30, maxT: 30, power, tier, cap: p.cap, gap: p.gap, refill: p.refill, mix: p.mix,
    trickle: 0, burstLeft: p.burst, burstAng: 0, renownPaid: 0, cleared: false,
    bossDeferFrom: elapsed, wiped: 0 };
  // 0.11c: sweep the current wave off the field (no kills/XP/loot), then only Penance spawn.
  eventFight.wiped = clearWaveEnemiesForPenance();
  spawnClock = 0;
  waveResumeIn = 0;
  shake = Math.max(shake, 0.3);
  player.invuln = Math.max(player.invuln, 0.55); // 0.9a: brief grace so the burst is readable
  banner('📯 The Penance pour in!', 'Wave foes vanish. Survive 30s. Clear them for a bonus.', 2.6);
  try { sfx('special'); } catch (err) {}
}

function payoutPenance(cleared) {
  if (!eventFight || eventFight.renownPaid) return;
  const power = eventFight.power;
  const coins = Math.round((22 + elapsed / 6) * coinMul()); // 0.10a
  const renBase = 3 + Math.floor(elapsed / 80);
  const renClear = cleared ? (2 + Math.floor(power)) : 0;
  const ren = renBase + renClear;
  addRunGold(coins);
  save.renown += ren;
  renownEvent += ren;
  eventFight.renownPaid = ren;
  // XP orbs
  const nOrbs = 2 + Math.floor(power);
  for (let i = 0; i < nOrbs; i++) {
    const a = (i / nOrbs) * 6.283;
    orbs.push({ x: player.x + Math.cos(a) * 30, y: player.y + Math.sin(a) * 30,
      xp: Math.round(70 * 1.2 * power), gold: 0, r: 9, elite: true });
  }
  // buff
  penanceBuff = 18 + 6 * power;
  penanceDmg = 1.10 + 0.04 * power;
  if (cleared) {
    // 0.9c: preserve clear reward as the existing buff/coin fallback, not a chest source.
    const keys4 = Object.keys(BUFFS);
    const k = keys4[Math.floor(rngNext('loot') * keys4.length)];
    buffs[k] = buffs[k] > 0 ? Math.min(BUFF_MAX, buffs[k] + BUFF_TIME) : BUFF_TIME;
    addRunGold(Math.round(18 * power));
    banner('📯 Swarm cleared!', '+' + coins + ' coins · +' + ren + ' renown · bonus buff/coins · adrenaline', 3.2);
  } else {
    banner('📯 Swarm survived!', '+' + coins + ' coins · +' + ren + ' renown · adrenaline', 3.0);
  }
  persist();
}

function endPenanceFight(flee) {
  if (!eventFight) return;
  if (!eventFight.renownPaid && playing && player.hp > 0) {
    // survived to timer
    const cleared = countPenance() === 0;
    payoutPenance(cleared);
  }
  if (flee) {
    for (const e of enemies) if (e.penance && e.hp > 0) { e.hp = 0; e.dead = true; e.penanceFlee = true; }
  }
  // 0.11c: hold the dragon's remaining wait for the swarm's duration so it never lands mid-event.
  if (eventFight.bossDeferFrom != null) bossNext += Math.max(0, elapsed - eventFight.bossDeferFrom);
  eventFight = null;
  spawnClock = 0;
  waveResumeIn = 0.85; // no backlog spike when normal waves return
  nextEventAt = elapsed + 90 + rngNext('event') * 30;
}

function updateEvents(dt) {
  if (!playing || paused) return;
  if (EVENTS19E) { ev19eUpdate(dt); return; }
  // invite
  if (eventInvite) {
    eventInvite.life -= dt;
    if (eventInvite.life <= 0) {
      eventInvite = null;
      nextEventAt = elapsed + 90 + rngNext('event') * 30;
    } else if (!leveling && dist(eventInvite, player) < eventInvite.r + player.r) {
      triggerPenanceSwarm();
    } else if (window.__evPol === 'trigger' && !leveling) { // bot/test: always take the horn
      player.x = eventInvite.x; player.y = eventInvite.y;
      triggerPenanceSwarm();
    }
  } else if (canSpawnEventInvite()) {
    spawnEventInvite();
  }
  // fight
  if (eventFight) {
    // burst (all in the first frames, evenly around the player)
    if (eventFight.burstLeft > 0) {
      const total = eventParams(eventFight.tier).burst;
      while (eventFight.burstLeft > 0 && enemies.length < 90) {
        const i = total - eventFight.burstLeft;
        spawnPenanceOne(pickPenanceKind(eventFight.mix), (i / total) * 6.283);
        eventFight.burstLeft--;
      }
    }
    eventFight.trickle -= dt;
    if (eventFight.trickle <= 0) {
      eventFight.trickle = eventFight.gap;
      if (countPenance() < eventFight.refill && enemies.length < 90) {
        spawnPenanceOne(pickPenanceKind(eventFight.mix));
      }
    }
    eventFight.t -= dt;
    // early clear bonus — stop spawning, pay once, short linger
    if (!eventFight.cleared && countPenance() === 0 && eventFight.t < eventFight.maxT - 0.5 && eventFight.burstLeft <= 0) {
      eventFight.cleared = true;
      eventFight.refill = 0;
      payoutPenance(true);
      eventFight.t = Math.min(eventFight.t, 1.2);
    }
    if (eventFight.t <= 0) endPenanceFight(true);
  }
  if (penanceBuff > 0) penanceBuff = Math.max(0, penanceBuff - dt);
  updateWavePoofs(dt);
}

/* ========== 0.5: LOOT CHESTS ========== */
// 0.9c: minute chests persist until collected (no despawn/cap).
const BUFF_TIME = 30;

// 0.5: power spikes last 30 seconds
const BUFF_MAX = 60;

// 0.5: grabbing the same spike again adds 30s, up to 60s
const BUFFS = {
  dagger: { n:'Dragon dagger',      icon:'🗡', d:'Double damage for 30s!' },
  recoil: { n:'Ring of recoil',     icon:'💍', d:'Enemies that touch you get hurt for 30s!' },
  glory:  { n:'Amulet of glory',    icon:'📿', d:'Double XP and coins from orbs for 30s!' },
  boots:  { n:'Boots of lightness', icon:'👢', d:'+40% additive speed (total capped at +40%) and faster dash for 30s!' }
};

/* ========== 0.19d: TIMED PICK-1-OF-3 CHESTS (pitch-0.19d-timed-chests.md; Hatch t176s1313) ========== */
// Data-driven: CH19 holds every number. CHEST19D = false -> no hook runs (plays exactly like 0.19b4).
const CHEST19D = true;

const CH19 = { first: 120, every: 150, jit: 20, dMin: 480, dMax: 680, dLo: 450, dHi: 760, sep: 90, tries: 24, maxWait: 3, epicFrom: 300,
  odds: { common: 0.85, rare: 0.125, epic: 0.025 }, royalEpic: 0.20, force: '',
  w2: [['item', 0.30], ['spike', 0.40], ['treasure', 0.30]],
  w3: [['card', 0.22], ['treasure', 0.25], ['spike', 0.25], ['phoenix', 0.12]],
  itemScore: { common: 0, uncommon: 1, rare: 2, unique: 3 } };

var chestPicking = false;

const CH19_ST = { spawned: 0, crumbled: 0, opened: 0, royalOpened: 0, picks: {}, cards: 0, fails: 0, sheets: 0, log: [], spawns: [] };

function ch19Reset() { CH19_ST.spawned = 0; CH19_ST.crumbled = 0; CH19_ST.opened = 0; CH19_ST.royalOpened = 0; CH19_ST.picks = {}; CH19_ST.cards = 0; CH19_ST.sheets = 0; CH19_ST.log = []; CH19_ST.spawns = []; chestPicking = false; return CH19.first; }

function ch19Next() { return CH19.every + (rngNext('loot') * 2 - 1) * CH19.jit; }

function ch19DistWord(d) { return d < 600 ? 'near' : d < 1000 ? 'far' : 'very far'; }

function ch19Off(x, y) { const dx = Math.abs(x - player.x), dy = Math.abs(y - player.y); return dx > W / 2 + 26 || dy > H / 2 + 26; }

// off-screen with the chest footprint (camera is centred on the player)
function ch19Clear(x, y) {
  for (const c of chests) if (!c.got && Math.hypot(c.x - x, c.y - y) < CH19.sep) return false;
  if (extractShrine && Math.hypot(extractShrine.x - x, extractShrine.y - y) < CH19.sep + EXTRACT_SHRINE_R) return false;
  if (boss && Math.hypot(boss.x - x, boss.y - y) < CH19.sep + (boss.r || 40)) return false;
  return true;
}

function ch19Walk(x, y, maxR) { // nudge outward in 20 px rings (same idea as dropChest) until the chest footprint is walkable
  if (!hitsSolid(x, y, 26)) return { x, y };
  for (let r = 20; r <= maxR; r += 20) for (let a = 0; a < Math.PI * 2; a += 0.25) { const nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r; if (!hitsSolid(nx, ny, 26)) return { x: nx, y: ny }; }
  return null;
}

function spawnTimedChest19d() {
  let spot = null, fb = null;
  for (let i = 0; i < CH19.tries && !spot; i++) {
    const a = rngNext('loot') * Math.PI * 2, r = CH19.dMin + rngNext('loot') * (CH19.dMax - CH19.dMin);
    const q = ch19Walk(player.x + Math.cos(a) * r, player.y + Math.sin(a) * r, 160); if (!q) continue;
    const d = Math.hypot(q.x - player.x, q.y - player.y);
    if (d >= CH19.dLo && d <= CH19.dHi && ch19Off(q.x, q.y) && ch19Clear(q.x, q.y)) spot = q; else if (!fb && d >= CH19.dLo && ch19Off(q.x, q.y)) fb = q;
  }
  if (!spot) spot = fb;
  if (!spot) { const a = rngNext('loot') * Math.PI * 2; for (let r = CH19.dMin; r <= 1600 && !spot; r += 40) { const q = ch19Walk(player.x + Math.cos(a) * r, player.y + Math.sin(a) * r, 0); if (q && ch19Off(q.x, q.y)) spot = q; } }
  if (!spot) return false;
  const d = Math.hypot(spot.x - player.x, spot.y - player.y);
  const c = { x: spot.x, y: spot.y, t: Math.random() * 6, royal: false, rolls: 1, timed: true, born: elapsed, n: ++CH19_ST.spawned };
  chests.push(c); CH19_ST.spawns.push({ t: Math.round(elapsed), d: Math.round(d) });
  let crumbled = 0, w = chests.filter(q => q.timed && !q.got);
  while (w.length > CH19.maxWait) { // a 4th waiting chest crumbles the oldest, with no reward
    const old = w[0]; old.got = true; old.crumbled = true; chests.splice(chests.indexOf(old), 1); CH19_ST.crumbled++; crumbled++;
    for (let i = 0; i < 14; i++) { const an = Math.random() * 6.283, v = frand(30, 90); particles.push({ x: old.x, y: old.y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, life: 0.6, color: '#8a6a3a', size: 4 }); }
    w = chests.filter(q => q.timed && !q.got);
  }
  banner('🎁 A chest appeared!', 'Follow the gold arrow · ' + ch19DistWord(d) + (crumbled ? ' · 🧰 an old chest crumbled' : ''), 2);
  return true;
}

function ch19Arrow(c, sx, sy) { // 1.25x gold arrow inside the mini-boss safe box + distance word
  if (sx > 0 && sx < W && sy > 0 && sy < H) return;
  const ang = Math.atan2(sy - H / 2, sx - W / 2), co = Math.cos(ang), si = Math.sin(ang), R = miniArrowRect();
  const kx = co > 0 ? (R.r - W / 2) / co : co < 0 ? (R.l - W / 2) / co : 1e9, ky = si > 0 ? (R.b - H / 2) / si : si < 0 ? (R.t - H / 2) / si : 1e9;
  const k = Math.max(20, Math.min(kx, ky)), ax = W / 2 + co * k, ay = H / 2 + si * k;
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang); ctx.scale(1.25, 1.25);
  ctx.globalAlpha = 0.8 + 0.2 * Math.sin(c.t * 5); ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = '#5e3818'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  const word = ch19DistWord(Math.hypot(c.x - player.x, c.y - player.y)), lx = ax - co * 34, ly = ay - si * 30;
  ctx.save(); ctx.font = 'bold 12px system-ui,Segoe UI,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 3; ctx.strokeStyle = '#2a1a08'; ctx.fillStyle = '#ffe9a0'; ctx.strokeText('🎁 ' + word, lx, ly); ctx.fillText('🎁 ' + word, lx, ly); ctx.restore();
}

function ch19Tier(royal) {
  if (CH19.force) return CH19.force;
  const r = rngNext('loot');
  if (royal) return r < CH19.royalEpic ? 'epic' : 'rare';
  let k = r < CH19.odds.epic ? 'epic' : r < CH19.odds.epic + CH19.odds.rare ? 'rare' : 'common';
  if (k === 'epic' && elapsed < CH19.epicFrom) k = 'rare'; // no Epic chest before 5:00
  return k;
}

function ch19Pickw(list) { let tot = 0; for (const [, w] of list) tot += w; let r = rngNext('loot') * tot; for (const [k, w] of list) { if ((r -= w) < 0) return k; } return list[list.length - 1][0]; }

const CH19_ITAG = { common: 'COMMON', uncommon: 'UNCOMMON', rare: '◆ RARE', unique: '◆◆ UNIQUE' }, CH19_ICLS = { rare: 'r', unique: 'e' };

function ch19ItemTier(tier, royal) {
  if (royal) return rngNext('loot') < (tier === 'epic' ? 0.5 : 0.25) ? 'unique' : 'rare';
  if (tier === 'epic') return rngNext('loot') < 0.20 ? 'unique' : 'rare';
  let t = rollItemTier(false); if (tier === 'rare' && t === 'common') t = 'uncommon'; return t;
}

function ch19ItemOpt(tier, royal, avoid) {
  let it = null, t = 'common';
  for (let n = 0; n < 6; n++) { t = ch19ItemTier(tier, royal); const pool = ITEM_POOL[t]; if (!pool || !pool.length) continue; const id = pool[Math.floor(rngNext('loot') * pool.length)]; it = itemClone(id, 1); if (avoid.indexOf(it.id) < 0) break; }
  if (!it) return null;
  const d = itemDef(it.id) || {};
  return { kind: 'item', id: it.id, itier: t, tag: CH19_ITAG[t] || t.toUpperCase(), tk: CH19_ICLS[t] || '', name: (d.icon || '🎒') + ' ' + (d.n || it.id), text: d.d || '', apply: () => it,
    rec: { kind: 'item', id: it.id, tier: t, origin: royal ? 'royalChest' : 'timedChest' } };
}

function ch19SpikeOpt(royal) {
  const keys = Object.keys(BUFFS), a = keys[Math.floor(rngNext('loot') * keys.length)];
  if (!royal) return { kind: 'spike', id: a, tag: 'SPIKE · 30s', tk: '', name: BUFFS[a].icon + ' ' + BUFFS[a].n, text: BUFFS[a].d, apply: () => { giveSpike(a); return null; }, rec: { kind: 'spike', id: a } };
  const rest = keys.filter(k => k !== a), b = rest[Math.floor(rngNext('loot') * rest.length)];
  return { kind: 'spike', id: a + '+' + b, tag: 'ROYAL SPIKE · 30s', tk: 'r', name: BUFFS[a].icon + BUFFS[b].icon + ' ' + BUFFS[a].n + ' + ' + BUFFS[b].n, text: 'Both power spikes at once for 30s.',
    apply: () => { giveSpike(a); giveSpike(b); return null; }, rec: { kind: 'spike', id: a + '+' + b } };
}

function ch19TreasureOpt() {
  const coins = Math.round((25 + elapsed / 4) * coinMul()), xp = Math.round(player.next * 0.5);
  return { kind: 'treasure', tag: 'TREASURE', tk: '', name: '💰 Treasure', text: '+' + coins + ' coins and +' + xp + ' XP (half a level).',
    apply: () => { addRunGold(coins); player.xp += xp; return null; }, rec: { kind: 'treasure', coins, xp } };
}

function ch19PhoenixOpt() { return { kind: 'phoenix', tag: 'PHOENIX', tk: 'e', name: '🔥 Phoenix necklace', text: 'The next time you would die this run, you rise again.', apply: () => { phoenix = true; return null; }, rec: { kind: 'phoenix' } }; }

function ch19CardOpt(tier) {
  const pool = freeUpgradePool().filter(u => !u[3] && TIER_CARDS[u[0]] && !cardCapped(u));
  if (!pool.length) return null;
  const u = pool[Math.floor(rngNext('loot') * pool.length)], c = tierCard(u, tier);
  return { kind: 'card', id: u[0], tag: TIERS[tier].label, tk: TIERS[tier].key, name: '⭐ ' + u[0], text: c.tierText, apply: () => { c[2](player); CH19_ST.cards++; return null; }, rec: { kind: 'card', id: u[0], tier } };
}

function ch19Opts(tier) { // timed chest: item + (2nd item | spike | treasure) + (card | treasure | spike | phoenix), kinds never repeat
  if (BUFF19D2) return bf19ChestOpts(tier); // 0.19d2: no 30 s spikes in chests
  const o = [ch19ItemOpt(tier, false, [])];
  const k2 = ch19Pickw(CH19.w2);
  o.push(k2 === 'item' ? ch19ItemOpt(tier, false, [o[0].id]) : k2 === 'spike' ? ch19SpikeOpt(false) : ch19TreasureOpt());
  const used = o.map(q => q && q.kind), card = ch19CardOpt(tier);
  const w3 = CH19.w3.filter(([k]) => used.indexOf(k) < 0 && (k !== 'card' || card) && (k !== 'phoenix' || (!phoenix && elapsed >= 300)));
  const k3 = w3.length ? ch19Pickw(w3) : 'treasure';
  o.push(k3 === 'card' ? card : k3 === 'spike' ? ch19SpikeOpt(false) : k3 === 'phoenix' ? ch19PhoenixOpt() : ch19TreasureOpt());
  return o.filter(Boolean);
}

function ch19RoyalOpts(tier) { // royal: rare+ item, free stat card at the royal tier (or a 2nd rare+ item), royal double spike
  if (BUFF19D2) return bf19RoyalOpts(tier); // 0.19d2: 2nd distinct rare+ item replaces the double spike
  const it = ch19ItemOpt(tier, true, []);
  return [it, ch19CardOpt(tier) || ch19ItemOpt(tier, true, [it.id]), ch19SpikeOpt(true)].filter(Boolean);
}

/* ========== 0.19d2: TIMED MAP BUFFS (Hatch t187u-t190u) ========== */
// Data-driven: BF19 holds every number. BUFF19D2 = false -> no hook runs (plays exactly like 0.19d).
const BUFF19D2 = true;

const BF19 = { dMin: 260, dMax: 420, dLo: 240, dHi: 460, sep: 70, tries: 24, maxWait: 2, r: 18, keys: ['dagger', 'recoil', 'glory', 'boots'],
  w2: [['item', 0.40], ['treasure', 1 - 0.40]],
  w3: [['card', CH19.w3[0][1]], ['treasure', 0.25], ['item', 0.40], ['phoenix', 0.12]] };

var mapBuffs = [], nextBuffAt = Infinity;

const BF19_ST = { timedN: 0, scheduled: 0, spawned: 0, faded: 0, picked: 0, picks: {}, fails: 0, sched: [], spawns: [] };

function bf19Reset() { mapBuffs = []; nextBuffAt = Infinity; BF19_ST.timedN = 0; BF19_ST.scheduled = 0; BF19_ST.spawned = 0; BF19_ST.faded = 0; BF19_ST.picked = 0; BF19_ST.picks = {}; BF19_ST.sched = []; BF19_ST.spawns = []; }

function bf19AfterChest() { // called once per timed chest spawn, after nextChestAt moved on
  const n = ++BF19_ST.timedN;
  if (n % 2 === 0) return false; // even chests: skip -> one buff every other gap
  nextBuffAt = elapsed + (nextChestAt - elapsed) / 2; BF19_ST.scheduled++; BF19_ST.sched.push({ chest: n, at: Math.round(elapsed * 10) / 10, buffAt: Math.round(nextBuffAt * 10) / 10, next: Math.round(nextChestAt * 10) / 10 });
  return true;
}

function bf19Clear(x, y) {
  for (const c of chests) if (!c.got && Math.hypot(c.x - x, c.y - y) < BF19.sep) return false;
  for (const b of mapBuffs) if (Math.hypot(b.x - x, b.y - y) < BF19.sep) return false;
  if (extractShrine && Math.hypot(extractShrine.x - x, extractShrine.y - y) < BF19.sep + EXTRACT_SHRINE_R) return false;
  if (boss && Math.hypot(boss.x - x, boss.y - y) < BF19.sep + (boss.r || 40)) return false;
  return true;
}

function bf19Spawn(force) {
  let spot = null, fb = null;
  for (let i = 0; i < BF19.tries && !spot; i++) {
    const a = rngNext('loot') * Math.PI * 2, r = BF19.dMin + rngNext('loot') * (BF19.dMax - BF19.dMin);
    const q = ch19Walk(player.x + Math.cos(a) * r, player.y + Math.sin(a) * r, 80); if (!q) continue;
    const d = Math.hypot(q.x - player.x, q.y - player.y);
    if (d >= BF19.dLo && d <= BF19.dHi && bf19Clear(q.x, q.y)) spot = q; else if (!fb && d >= BF19.dLo && d <= 700) fb = q;
  }
  if (!spot) spot = fb;
  if (!spot) { const a = rngNext('loot') * Math.PI * 2; for (let r = BF19.dMin; r <= 1200 && !spot; r += 30) { const q = ch19Walk(player.x + Math.cos(a) * r, player.y + Math.sin(a) * r, 0); if (q) spot = q; } }
  if (!spot) { BF19_ST.fails++; return null; }
  const id = force && BUFFS[force] ? force : BF19.keys[Math.floor(rngNext('loot') * BF19.keys.length)];
  const b = { x: spot.x, y: spot.y, id, t: Math.random() * 6, born: elapsed, n: ++BF19_ST.spawned };
  mapBuffs.push(b); BF19_ST.spawns.push({ t: Math.round(elapsed * 10) / 10, id, d: Math.round(Math.hypot(b.x - player.x, b.y - player.y)) });
  let faded = 0;
  while (mapBuffs.length > BF19.maxWait) { // a 3rd waiting buff fades the oldest, with no reward
    const old = mapBuffs.shift(); BF19_ST.faded++; faded++;
    for (let i = 0; i < 12; i++) { const an = Math.random() * 6.283, v = frand(30, 90); particles.push({ x: old.x, y: old.y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, life: 0.5, color: '#9a7ad0', size: 3 }); }
  }
  const B = BUFFS[id];
  banner('✨ ' + B.icon + ' ' + B.n + ' appeared!', 'Walk over it for a 30s boost · follow the violet arrow' + (faded ? ' · an old one faded' : ''), 2);
  return b;
}

function bf19Pick(b) {
  const k = giveSpike(b.id), B = BUFFS[k];
  BF19_ST.picked++; BF19_ST.picks[k] = (BF19_ST.picks[k] || 0) + 1;
  floats.push({ x: player.x, y: player.y - 30, text: B.icon + ' ' + B.n + ' · 30s', life: 1.3, vy: -30, color: '#d8b8ff' });
  banner(B.icon + ' ' + B.n + '!', B.d, 2.2);
  for (let i = 0; i < 18; i++) { const an = Math.random() * 6.283, v = frand(50, 150); particles.push({ x: b.x, y: b.y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, life: 0.5, color: i % 2 ? '#7ef0ff' : '#c08aff', size: 4 }); }
  try { sfx('pickup'); } catch (e) {}
  return k;
}

function bf19Update(dt) {
  try {
    if (elapsed >= nextBuffAt) { nextBuffAt = Infinity; bf19Spawn(); }
    for (const b of mapBuffs) {
      b.t += dt;
      if (Math.hypot(player.x - b.x, player.y - b.y) < player.r + BF19.r) { b.got = true; bf19Pick(b); }
    }
    if (mapBuffs.some(b => b.got)) mapBuffs = mapBuffs.filter(b => !b.got);
  } catch (e) { BF19_ST.fails++; noteErr('other', e, 'buff19d2'); }
}

function bf19Draw() {
  for (const b of mapBuffs) {
    const bob = Math.sin(b.t * 3) * 3, pu = 0.5 + 0.5 * Math.sin(b.t * 4), y = b.y + bob;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 17, 13, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(160,100,255,' + (0.20 + 0.16 * pu) + ')'; ctx.beginPath(); ctx.arc(b.x, y, 27 + 3 * pu, 0, 7); ctx.fill();
    ctx.fillStyle = '#24104a'; ctx.beginPath(); ctx.arc(b.x, y, 15, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(126,240,255,' + (0.65 + 0.35 * pu) + ')'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(b.x, y, 16, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#c08aff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(b.x, y, 19.5, b.t * 2, b.t * 2 + 4.2); ctx.stroke();
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '17px system-ui,"Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.fillStyle = '#fff';
    ctx.fillText(BUFFS[b.id].icon, b.x, y + 1);
    ctx.font = 'bold 10px system-ui,Segoe UI,sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = '#1a0a30'; ctx.fillStyle = '#bff6ff';
    ctx.strokeText('30s', b.x, y + 27); ctx.fillText('30s', b.x, y + 27); ctx.restore();
  }
}

function bf19Arrow(b, sx, sy) { // smaller (x0.8) violet pointer + icon, inside the mini-boss safe box (clear of the HUD)
  if (sx > 0 && sx < W && sy > 0 && sy < H) return;
  const ang = Math.atan2(sy - H / 2, sx - W / 2), co = Math.cos(ang), si = Math.sin(ang), R = miniArrowRect();
  const kx = co > 0 ? (R.r - W / 2) / co : co < 0 ? (R.l - W / 2) / co : 1e9, ky = si > 0 ? (R.b - H / 2) / si : si < 0 ? (R.t - H / 2) / si : 1e9;
  const k = Math.max(20, Math.min(kx, ky) - 4), ax = W / 2 + co * k, ay = H / 2 + si * k;
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang); ctx.scale(0.8, 0.8);
  ctx.globalAlpha = 0.8 + 0.2 * Math.sin(b.t * 6); ctx.fillStyle = '#c08aff'; ctx.strokeStyle = '#7ef0ff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  const lx = ax - co * 22, ly = ay - si * 20;
  ctx.save(); ctx.globalAlpha = 0.95; ctx.fillStyle = 'rgba(36,16,74,0.85)'; ctx.beginPath(); ctx.arc(lx, ly, 10, 0, 7); ctx.fill();
  ctx.strokeStyle = '#c08aff'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.font = '12px system-ui,"Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(BUFFS[b.id].icon, lx, ly + 1); ctx.restore();
}

function bf19Fill(o, tier, royal) { // a distinct fallback for slot 3 when the rolled kind can't be made
  const used = o.map(q => q.kind), ids = o.map(q => q.id).filter(Boolean);
  if (used.indexOf('treasure') < 0) return royal ? bf19RoyalTreasureOpt() : ch19TreasureOpt();
  const c = used.indexOf('card') < 0 ? ch19CardOpt(tier) : null; if (c) return c;
  const it = ch19ItemOpt(tier, royal, ids); if (it && ids.indexOf(it.id) < 0) return it;
  if (!phoenix && used.indexOf('phoenix') < 0) return ch19PhoenixOpt();
  return null;
}

function bf19ChestOpts(tier) { // item + (2nd distinct item | treasure) + (card | treasure | another distinct item | phoenix), kinds in slots 2-3 never repeat
  const o = [ch19ItemOpt(tier, false, [])];
  const k2 = ch19Pickw(BF19.w2);
  let s2 = k2 === 'item' ? ch19ItemOpt(tier, false, [o[0].id]) : null;
  if (!s2 || s2.id === o[0].id) s2 = ch19TreasureOpt();
  o.push(s2);
  const used = o.map(q => q.kind), card = ch19CardOpt(tier);
  const w3 = BF19.w3.filter(([k]) => k !== o[1].kind && (k !== 'card' || card) && (k !== 'phoenix' || (!phoenix && elapsed >= 300)));
  const k3 = w3.length ? ch19Pickw(w3) : 'treasure';
  let s3 = k3 === 'card' ? card : k3 === 'phoenix' ? ch19PhoenixOpt() : k3 === 'item' ? ch19ItemOpt(tier, false, o.map(q => q.id).filter(Boolean)) : (used.indexOf('treasure') < 0 ? ch19TreasureOpt() : null);
  if (!s3 || (s3.kind === 'item' && o.some(q => q.id === s3.id))) s3 = bf19Fill(o, tier, false);
  if (s3) o.push(s3);
  return o.filter(Boolean);
}

function bf19RoyalTreasureOpt() {
  const coins = Math.round((60 + elapsed / 3) * coinMul()), xp = Math.round(player.next * 1.0);
  return { kind: 'treasure', tag: 'ROYAL TREASURE', tk: 'r', name: '💰 Royal treasure', text: '+' + coins + ' coins and +' + xp + ' XP (a full level).',
    apply: () => { addRunGold(coins); player.xp += xp; return null; }, rec: { kind: 'treasure', royal: true, coins, xp } };
}

function bf19RoyalOpts(tier) { // Rare+ item, tiered stat card, 2nd distinct Rare+ item (pure run power, no spikes)
  const it = ch19ItemOpt(tier, true, []);
  let it2 = ch19ItemOpt(tier, true, [it.id]); if (!it2 || it2.id === it.id) it2 = null;
  const o = [it];
  let card = ch19CardOpt(tier);
  if (!card) { const it3 = ch19ItemOpt(tier, true, [it.id, it2 ? it2.id : '']); card = it3 && it3.id !== it.id && (!it2 || it3.id !== it2.id) ? it3 : null; }
  o.push(card || bf19RoyalTreasureOpt());
  o.push(it2 || (o[1].kind === 'treasure' ? (phoenix ? null : ch19PhoenixOpt()) : bf19RoyalTreasureOpt()));
  return o.filter(Boolean);
}

function buff19d2Debug() { return { on: BUFF19D2, cfg: JSON.parse(JSON.stringify(BF19)), st: JSON.parse(JSON.stringify(BF19_ST)), nextBuffAt, nextChestAt, waiting: mapBuffs.map(b => ({ id: b.id, x: Math.round(b.x), y: Math.round(b.y), d: Math.round(Math.hypot(b.x - player.x, b.y - player.y)), n: b.n })), spikes: JSON.parse(JSON.stringify(buffs)) }; }

/* ========== 0.19e: UNIFIED RUNESCAPE-INSPIRED IN-RUN EVENTS + TIMED CHESTS TOGGLE ========== */
// Data-driven: EV19E holds every number. EVENTS19E = false -> no hook runs (plays identically to 0.19d2).
const EV19E = {
  firstAt: 150,          // 2:30
  gapBase: 180,          // 3:00
  gapJitter: 15,         // +-15s (165..195s)
  bossLead: 30,          // never spawn within 30s of Dragon
  bossAfter: 20,         // defer until 20s after Dragon dies
  dMin: 420, dMax: 600,  // spawn 420-600 px from player
  dLo: 360, dHi: 680,    // fallback distance bounds after walkable nudge
  sep: 70, tries: 28,
  types: ['star', 'obelisk', 'horn'],
  star: {
    r: 130, despawn: 75, chargeNeed: 10, decayRate: 0.25,
    trickleEvery: 1.5, trickleCap: 10, pullDist: 420, pullMul: 1.22,
    kbR: 230, kbPush: 165
  },
  obelisk: {
    despawn: 45, relicOff: 55, relicR: 28, trigDist: 320,
    waves: 4, ringsMin: 3, ringsMax: 5, ringR: 55,
    teleT: 1.4, blastT: 0.35, waveGap: 2.35,
    dmgFrac: 0.18, mobSplashMul: 0.65, graceT: 1.5,
    kbR: 210, kbPush: 150
  },
  horn: {
    despawn: 45, r: 28, fightT: 20
  }
};

var ev19e = {
  active: null,
  nextAt: EV19E.firstAt,
  lastType: null,
  bag: [],
  bossDefeatAt: -Infinity,
  picking: false,
  st: null
};

function ev19eFreshStats() {
  return {
    spawned: 0, completed: 0, expired: 0, deferredBoss: 0,
    byType: { star: 0, obelisk: 0, horn: 0 },
    doneByType: { star: 0, obelisk: 0, horn: 0 },
    spawns: [],
    starBonusSpawned: 0,
    obeliskWaves: 0, obeliskHits: 0, obeliskMobHits: 0,
    hornTriggered: 0, hornWiped: 0, hornSurvived: 0, hornCleared: 0,
    sheets: 0, picks: {}, log: [], fails: 0
  };
}

function ev19eReset() {
  ev19e.active = null;
  ev19e.nextAt = EV19E.firstAt;
  ev19e.lastType = null;
  ev19e.bag = [];
  ev19e.bossDefeatAt = -Infinity;
  ev19e.picking = false;
  ev19e.st = ev19eFreshStats();
}

function ev19eTimedChestsOn() {
  return !EVENTS19E || !save || save.timedChests !== false;
}

function ev19eSetTimedChests(on) {
  if (!save) return;
  save.timedChests = !!on;
  persist();
  ev19eSyncToggleUi();
}

function ev19eSyncToggleUi() {
  const row = $('chestToggleRow'), btn = $('timedChestsToggle');
  if (!row || !btn) return;
  if (!EVENTS19E) { row.style.display = 'none'; return; }
  row.style.display = '';
  const on = ev19eTimedChestsOn();
  btn.textContent = '🎁 Timed chests: ' + (on ? 'On' : 'Off');
  btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  btn.classList.toggle('off', !on);
}

function ev19eBindToggle() {
  ev19eSyncToggleUi();
  const btn = $('timedChestsToggle');
  if (!btn || !EVENTS19E) return;
  btn.onclick = (ev) => {
    ev.preventDefault(); ev.stopPropagation();
    ev19eSetTimedChests(!ev19eTimedChestsOn());
    try { sfx('click'); } catch (e) {}
  };
}

function ev19ePauseHtml() {
  if (!EVENTS19E) return '';
  const on = ev19eTimedChestsOn();
  return '<div class="small" id="pauseChestMode" style="margin:6px 0 4px;opacity:.9">🎁 Timed chests: <b>' + (on ? 'On' : 'Off') + '</b> (change in start menu)</div>';
}

function ev19eScheduleNext() {
  const gap = EV19E.gapBase + (rngNext('event') * 2 - 1) * EV19E.gapJitter;
  ev19e.nextAt = Math.max(elapsed + gap, ev19e.bossDefeatAt + EV19E.bossAfter);
  nextEventAt = ev19e.nextAt;
  return ev19e.nextAt;
}

function ev19ePickType(force) {
  if (force && EV19E.types.indexOf(force) >= 0) {
    ev19e.lastType = force;
    return force;
  }
  if (!ev19e.bag.length) {
    const b = EV19E.types.slice();
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(rngNext('event') * (i + 1));
      const tmp = b[i]; b[i] = b[j]; b[j] = tmp;
    }
    if (ev19e.lastType && b[0] === ev19e.lastType) {
      const swap = 1 + Math.floor(rngNext('event') * (b.length - 1));
      const tmp = b[0]; b[0] = b[swap]; b[swap] = tmp;
    }
    ev19e.bag = b;
  }
  let pick = ev19e.bag.shift();
  if (pick === ev19e.lastType) {
    const pool = EV19E.types.filter(k => k !== ev19e.lastType);
    pick = pool[Math.floor(rngNext('event') * pool.length)];
  }
  ev19e.lastType = pick;
  return pick;
}

function ev19eClear(x, y) {
  for (const c of chests) if (!c.got && Math.hypot(c.x - x, c.y - y) < EV19E.sep) return false;
  if (typeof mapBuffs !== 'undefined') for (const b of mapBuffs) if (Math.hypot(b.x - x, b.y - y) < EV19E.sep) return false;
  if (extractShrine && Math.hypot(extractShrine.x - x, extractShrine.y - y) < EV19E.sep + EXTRACT_SHRINE_R) return false;
  if (boss && Math.hypot(boss.x - x, boss.y - y) < EV19E.sep + (boss.r || 40)) return false;
  return true;
}

function ev19eSpot() {
  let spot = null, fb = null;
  for (let i = 0; i < EV19E.tries && !spot; i++) {
    const a = rngNext('event') * Math.PI * 2;
    const r = EV19E.dMin + rngNext('event') * (EV19E.dMax - EV19E.dMin);
    const q = ch19Walk(player.x + Math.cos(a) * r, player.y + Math.sin(a) * r, 120);
    if (!q) continue;
    const d = Math.hypot(q.x - player.x, q.y - player.y);
    if (d >= EV19E.dMin && d <= EV19E.dMax && ev19eClear(q.x, q.y)) spot = q;
    else if (!fb && d >= EV19E.dLo && d <= EV19E.dHi && ev19eClear(q.x, q.y)) fb = q;
  }
  if (!spot) spot = fb;
  if (!spot) {
    const a = rngNext('event') * Math.PI * 2;
    for (let r = EV19E.dMin; r <= 1200 && !spot; r += 30) {
      const q = ch19Walk(player.x + Math.cos(a) * r, player.y + Math.sin(a) * r, 0);
      if (q) spot = q;
    }
  }
  return spot;
}

function ev19eCanSpawn() {
  if (!playing || paused || leveling || bagging || extractPicking) return false;
  if (ev19e.active || eventInvite || eventFight || boss || bossWarned) return false;
  if (elapsed < ev19e.nextAt) return false;
  if (elapsed >= bossNext - EV19E.bossLead) return false;
  if (elapsed < ev19e.bossDefeatAt + EV19E.bossAfter) return false;
  return true;
}

function ev19eOnBossWarn() {
  if (ev19e.active) {
    ev19e.active = null;
    ev19e.st.deferredBoss++;
  }
  if (ev19e.nextAt < bossNext + EV19E.bossAfter) {
    ev19e.nextAt = Math.max(ev19e.nextAt, bossNext + EV19E.bossAfter);
    nextEventAt = ev19e.nextAt;
  }
}

function ev19eOnBossDefeat() {
  ev19e.bossDefeatAt = elapsed;
  if (ev19e.nextAt < elapsed + EV19E.bossAfter) {
    ev19e.nextAt = elapsed + EV19E.bossAfter;
    nextEventAt = ev19e.nextAt;
  }
}

function ev19eSpawn(forceType) {
  const spot = ev19eSpot();
  if (!spot) { ev19e.st.fails++; return null; }
  const type = ev19ePickType(forceType);
  const d = Math.round(Math.hypot(spot.x - player.x, spot.y - player.y));
  let ev = null;
  if (type === 'star') {
    ev = {
      type: 'star', x: spot.x, y: spot.y, r: EV19E.star.r,
      life: EV19E.star.despawn, maxLife: EV19E.star.despawn,
      charge: 0, need: EV19E.star.chargeNeed, trickleT: 0.6, inside: false, t: 0
    };
    banner('☄ Fallen Star crashed!', 'Stand in the glowing crater ring to crack it open (10s) · follow the gold star.', 2.8);
  } else if (type === 'obelisk') {
    let rx = spot.x + EV19E.obelisk.relicOff, ry = spot.y;
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2;
      const tx = spot.x + Math.cos(ang) * EV19E.obelisk.relicOff;
      const ty = spot.y + Math.sin(ang) * EV19E.obelisk.relicOff;
      if (!hitsSolid(tx, ty, 18)) { rx = tx; ry = ty; break; }
    }
    ev = {
      type: 'obelisk', x: spot.x, y: spot.y, rx, ry, relicR: EV19E.obelisk.relicR,
      life: EV19E.obelisk.despawn, maxLife: EV19E.obelisk.despawn,
      triggered: false, wavesLeft: EV19E.obelisk.waves, waveTimer: 0, rings: [], t: 0
    };
    banner('🪦 Wilderness Obelisk appeared!', 'Weave past its crimson rings to claim the Cursed Relic · follow the red diamond.', 2.8);
  } else {
    ev = {
      type: 'horn', x: spot.x, y: spot.y, r: EV19E.horn.r,
      life: EV19E.horn.despawn, maxLife: EV19E.horn.despawn, t: 0
    };
    banner('📯 Penance Horn spotted!', 'Touch it for a 20s live-wave ambush (wave stays!) · follow the bronze horn.', 2.8);
  }
  ev19e.active = ev;
  ev19e.st.spawned++;
  ev19e.st.byType[type] = (ev19e.st.byType[type] || 0) + 1;
  ev19e.st.spawns.push({ t: Math.round(elapsed * 10) / 10, type, d });
  return ev;
}

function ev19eKnockback(cx, cy, rad, push) {
  for (const e of enemies) {
    if (e.hp <= 0 || e.boss) continue;
    const dx = e.x - cx, dy = e.y - cy, d = Math.hypot(dx, dy) || 1;
    if (d < rad) {
      const f = (1 - d / rad) * push;
      e.x += (dx / d) * f; e.y += (dy / d) * f;
      if (typeof pushOutOfProps === 'function') pushOutOfProps(e, e.r * ENEMY_FOOT);
    }
  }
}

function ev19eSpawnStarMob(ev) {
  const ang = rngNext('event') * Math.PI * 2;
  const distR = ev.r + 55 + rngNext('event') * 55;
  const q = ch19Walk(ev.x + Math.cos(ang) * distR, ev.y + Math.sin(ang) * distR, 60);
  const x = q ? q.x : ev.x + Math.cos(ang) * distR;
  const y = q ? q.y : ev.y + Math.sin(ang) * distR;
  let t = 0;
  if (elapsed > 180) t = rngNext('event') < 0.35 ? 2 : (rngNext('event') < 0.55 ? 1 : 0);
  else if (elapsed > 90) t = rngNext('event') < 0.45 ? 1 : 0;
  const data = ENEMY_KINDS[t];
  const sc = lateScale();
  const hp = Math.max(1, Math.round(data.hp * sc.hp));
  enemies.push({
    x, y, ...data, kind: t, side: rngNext('event') < 0.5 ? -1 : 1,
    maxHp: hp, hp, damage: data.damage * sc.dmg, dmg: Math.max(1, Math.round(data.dmg * sc.dmg)),
    xp: Math.max(1, Math.round(data.xp * sc.xp)), gold: Math.max(1, Math.round(data.gold * sc.xp)),
    hit: 0, slow: 0, cd: randIn('event', 0.5, 1.4), windup: 0, windT: 0, slamT: 0, losT: 0, los: false,
    dead: false, starBonus: true
  });
  ev19e.st.starBonusSpawned++;
}

function ev19eObeliskWave(ev) {
  const cfg = EV19E.obelisk;
  const n = cfg.ringsMin + Math.floor(rngNext('event') * (cfg.ringsMax - cfg.ringsMin + 1));
  const placed = [];
  const okSpot = (px, py) => {
    for (const p of placed) if (Math.hypot(p.x - px, p.y - py) < cfg.ringR * 1.9) return false;
    return true;
  };
  const oa = rngNext('event') * Math.PI * 2, od = 18 + rngNext('event') * 24;
  placed.push({ x: player.x + Math.cos(oa) * od, y: player.y + Math.sin(oa) * od });
  const baseA = rngNext('event') * Math.PI * 2;
  for (let i = 1; i < n; i++) {
    let added = false;
    for (let tr = 0; tr < 12; tr++) {
      const a = baseA + (i / n) * Math.PI * 2 + (rngNext('event') - 0.5) * 0.6;
      const r = 60 + rngNext('event') * 155;
      const px = ev.x + Math.cos(a) * r, py = ev.y + Math.sin(a) * r;
      if (okSpot(px, py)) { placed.push({ x: px, y: py }); added = true; break; }
    }
    if (!added) {
      const a = baseA + i * 1.7;
      placed.push({ x: ev.x + Math.cos(a) * 145, y: ev.y + Math.sin(a) * 145 });
    }
  }
  for (const p of placed) {
    ev.rings.push({ x: p.x, y: p.y, r: cfg.ringR, tele: cfg.teleT, maxTele: cfg.teleT, blast: cfg.blastT, maxBlast: cfg.blastT, hitPlayer: false, hitMobs: false });
  }
  ev19e.st.obeliskWaves++;
  try { sfx('boss'); } catch (e) {}
}

function ev19eObeliskHitPlayer(ev) {
  if (player.invuln > 0) return false;
  if (shieldBlock()) return false;
  let dmg = Math.max(1, Math.round(player.maxHp * EV19E.obelisk.dmgFrac));
  if (player.hp >= player.maxHp && dmg >= player.maxHp) dmg = Math.max(1, player.maxHp - 1);
  if (player.bloodShield > 0) { const abs = Math.min(player.bloodShield, dmg); player.bloodShield -= abs; dmg -= abs; }
  player.hp -= dmg;
  if (dmg > 0 && RULE_BUILD.rules) ruleHit();
  if (dmg > 0 && PV_BUILD.on) pvHit();
  player.invuln = Math.max(player.invuln, HIT_MERCY);
  shake = Math.max(shake, 0.28);
  try { sfx('hurt'); } catch (e) {}
  splatAt(player.x + frand(-6, 6), player.y - 22, dmg, 'hurt');
  ev19e.st.obeliskHits++;
  return true;
}

function ev19eCacheOpt(kind, bonus) {
  if (kind === 'star') {
    const coins = Math.round((45 + elapsed / 3.2) * coinMul());
    const xp = Math.round(player.next * 0.75);
    return {
      kind: 'cache', tag: 'STARLIGHT CACHE', tk: 'r', name: '☄ Starlight Cache',
      text: '+' + coins + ' coins and +' + xp + ' XP.',
      apply: () => { addRunGold(coins); player.xp += xp; return null; },
      rec: { kind: 'cache', ev: 'star', coins, xp }
    };
  }
  if (kind === 'obelisk') {
    const coins = Math.round((65 + elapsed / 2.6) * coinMul());
    const xp = Math.round(player.next * 0.65);
    return {
      kind: 'cache', tag: 'CURSED SPOILS', tk: 'r', name: '🪦 Cursed Spoils',
      text: '+' + coins + ' coins and +' + xp + ' XP.',
      apply: () => { addRunGold(coins); player.xp += xp; return null; },
      rec: { kind: 'cache', ev: 'obelisk', coins, xp }
    };
  }
  const coins = Math.round(((bonus ? 65 : 48) + elapsed / 3) * coinMul());
  const xp = Math.round(player.next * (bonus ? 0.85 : 0.65));
  const ren = bonus ? 5 : 3;
  return {
    kind: 'cache', tag: bonus ? 'PENANCE SPOILS · CLEAR' : 'PENANCE SPOILS', tk: 'r', name: '📯 Penance Spoils',
    text: '+' + coins + ' coins, +' + xp + ' XP, and +' + ren + ' renown.',
    apply: () => { addRunGold(coins); player.xp += xp; save.renown += ren; renownEvent += ren; persist(); return null; },
    rec: { kind: 'cache', ev: 'horn', coins, xp, ren, bonus: !!bonus }
  };
}

function ev19eRewardOpts(kind, bonus) {
  const tier = ch19Tier(true);
  const opts = [];
  if (kind === 'obelisk') {
    const it1 = ch19ItemOpt(tier, true, []);
    if (it1) opts.push(it1);
    const it2 = ch19ItemOpt(tier, true, it1 ? [it1.id] : []);
    if (it2 && (!it1 || it2.id !== it1.id)) opts.push(it2);
    else { const cd = ch19CardOpt(tier); if (cd) opts.push(cd); }
    opts.push(ev19eCacheOpt('obelisk', bonus));
  } else {
    const cd = ch19CardOpt(tier);
    const it1 = ch19ItemOpt(tier, true, []);
    if (cd) opts.push(cd);
    if (it1) opts.push(it1);
    if (opts.length < 2) {
      const it2 = ch19ItemOpt(tier, true, it1 ? [it1.id] : []);
      if (it2 && (!it1 || it2.id !== it1.id)) opts.push(it2);
    }
    opts.push(ev19eCacheOpt(kind, bonus));
  }
  while (opts.length < 3) {
    const usedIds = opts.filter(o => o.kind === 'item').map(o => o.id);
    const extra = ch19ItemOpt(tier, true, usedIds);
    if (extra && usedIds.indexOf(extra.id) < 0) opts.push(extra);
    else { opts.push(ev19eCacheOpt(kind, true)); break; }
  }
  return { tier, opts };
}

function ev19eOpenReward(kind, bonus) {
  if (!playing && !leveling && player.hp <= 0) return;
  if (player.hp <= 0) return;
  let pack;
  try {
    pack = ev19eRewardOpts(kind, bonus);
    if (!pack || !pack.opts || !pack.opts.length) throw new Error('ev19e: empty reward opts');
  } catch (e) { ev19e.st.fails++; noteErr('other', e, 'ev19e reward'); return; }
  const { tier, opts } = pack;
  ev19e.st.sheets++;
  ev19e.picking = true; chestPicking = true; leveling = true; playing = false; paused = false; hideToast();
  const META = {
    star: { icon: '☄', title: '☄ Fallen Star', sub: 'The star cracked open! Choose your reward.', cls: 'ct-star' },
    obelisk: { icon: '🪦', title: '🪦 Cursed Relic', sub: 'You braved the obelisk! Choose your spoils.', cls: 'ct-obelisk' },
    horn: { icon: '📯', title: bonus ? '📯 Penance Cleared!' : '📯 Penance Survived!', sub: 'The ambush broke! Choose your reward.', cls: 'ct-horn' }
  }[kind] || { icon: '✨', title: '✨ Event Reward', sub: 'Choose one.', cls: 'ct-rare' };
  const TL = { common: 'COMMON', rare: '◆ RARE', epic: '◆◆ EPIC' };
  let done = false;
  const choose = idx => {
    if (done) return; done = true;
    cancelLevelUi();
    const o = opts[idx] || opts[0]; let item = null;
    try {
      ev19e.st.picks[o.kind] = (ev19e.st.picks[o.kind] || 0) + 1;
      ev19e.st.log.push({ t: Math.round(elapsed), ev: kind, tier, kinds: opts.map(q => q.kind), pick: o.rec });
      item = o.apply();
      applyStyle(player.style);
      if (o.kind !== 'item') banner(META.icon + ' ' + o.name, o.text, 2.4);
    } catch (err) { ev19e.st.fails++; noteErr('other', err, 'ev19e pick'); }
    $('overlay').style.display = 'none';
    leveling = false; chestPicking = false; ev19e.picking = false;
    if (player.hp <= 0) { endRun(); return; }
    playing = true; startLoop();
    if (item) { const d0 = itemDef(item.id) || {}; banner(META.icon + ' ' + (d0.icon || '') + ' ' + (d0.n || ''), d0.d || '', 2.4); offerItem(item); }
  };
  try {
    $('panel').innerHTML =
      '<h2 class="ch19title ' + META.cls + '">' + META.title + ' · ' + (TL[tier] || '◆ RARE') + '</h2>' +
      '<p>' + META.sub + '</p>' +
      opts.map((o, i) =>
        '<button class="choice chestpick ev19epick' + (o.tk ? ' tier-' + o.tk : '') + '" type="button" data-i="' + i + '" data-kind="' + o.kind + '" data-ev="' + kind + '" data-ctier="' + tier + '"' + (o.itier ? ' data-itier="' + o.itier + '"' : '') + '>' +
        '<span class="tiertag">' + o.tag + '</span><strong>' + o.name + '</strong><span class="small">' + o.text + '</span></button>'
      ).join('');
    $('overlay').style.display = 'flex';
    $('panel').querySelectorAll('button[data-i]').forEach(btn => {
      btn.onclick = ev => { ev.preventDefault(); ev.stopPropagation(); choose(+btn.dataset.i); };
    });
  } catch (err) { ev19e.st.fails++; choose(0); return; }
  const menuVisible = () => { const ov = $('overlay'); return ov.style.display !== 'none' && ov.offsetWidth > 0 && ov.offsetHeight > 0 && $('panel').offsetHeight > 0; };
  function safetyTap(ev) { if (!menuVisible()) { ev.preventDefault(); choose(0); } }
  levelSafetyTap = safetyTap;
  document.addEventListener('pointerdown', safetyTap, true);
  levelSafetyTimer = setTimeout(() => { if (!menuVisible()) choose(0); }, 600);
  resetJoystick();
  try { sfx('chest'); } catch (e) {}
}

function triggerPenanceSwarm19e() {
  if (eventFight || leveling) return;
  const power = eventPower();
  const tier = eventTier();
  const p = eventParams(tier);
  eventFight = {
    t: EV19E.horn.fightT, maxT: EV19E.horn.fightT, power, tier,
    cap: p.cap, gap: p.gap, refill: p.refill, mix: p.mix,
    trickle: 0, burstLeft: Math.max(4, Math.round(p.burst * 0.75)), burstAng: 0,
    renownPaid: 0, cleared: false, bossDeferFrom: elapsed, wiped: 0, ev19e: true
  };
  ev19e.st.hornTriggered++;
  spawnClock = 0;
  waveResumeIn = 0;
  shake = Math.max(shake, 0.3);
  player.invuln = Math.max(player.invuln, 0.55);
  banner('📯 Penance Ambush!', 'The live wave stays! Survive 20s as Penance pour in.', 2.8);
  try { sfx('special'); } catch (err) {}
}

function payoutPenance19e(cleared) {
  if (!eventFight || eventFight.renownPaid) return;
  const power = eventFight.power;
  const coins = Math.round((22 + elapsed / 6) * coinMul());
  const renBase = 3 + Math.floor(elapsed / 80);
  const renClear = cleared ? (2 + Math.floor(power)) : 0;
  const ren = renBase + renClear;
  addRunGold(coins);
  save.renown += ren;
  renownEvent += ren;
  eventFight.renownPaid = ren;
  const nOrbs = 2 + Math.floor(power);
  for (let i = 0; i < nOrbs; i++) {
    const a = (i / nOrbs) * 6.283;
    orbs.push({ x: player.x + Math.cos(a) * 30, y: player.y + Math.sin(a) * 30,
      xp: Math.round(70 * 1.2 * power), gold: 0, r: 9, elite: true });
  }
  penanceBuff = 18 + 6 * power;
  penanceDmg = 1.10 + 0.04 * power;
  if (cleared) {
    addRunGold(Math.round(18 * power));
    banner('📯 Ambush cleared!', '+' + coins + ' coins · +' + ren + ' renown · adrenaline · Pick 1 of 3!', 2.6);
  } else {
    banner('📯 Ambush survived!', '+' + coins + ' coins · +' + ren + ' renown · adrenaline · Pick 1 of 3!', 2.6);
  }
  persist();
}

function endPenanceFight19e(flee) {
  if (!eventFight) return;
  const alive = playing && player.hp > 0;
  const cleared = eventFight.cleared || countPenance() === 0;
  if (!eventFight.renownPaid && alive) payoutPenance19e(cleared);
  if (flee) {
    for (const e of enemies) if (e.penance && e.hp > 0) { e.hp = 0; e.dead = true; e.penanceFlee = true; }
  }
  if (eventFight.bossDeferFrom != null) bossNext += Math.max(0, elapsed - eventFight.bossDeferFrom);
  eventFight = null;
  spawnClock = 0;
  waveResumeIn = 0.85;
  ev19e.st.completed++;
  ev19e.st.doneByType.horn++;
  if (cleared) ev19e.st.hornCleared++; else ev19e.st.hornSurvived++;
  ev19eScheduleNext();
  if (alive && !leveling && !bagging && !extractPicking) ev19eOpenReward('horn', cleared);
}

function ev19eUpdate(dt) {
  try {
    const ev = ev19e.active;
    if (ev) {
      ev.t += dt;
      ev.life -= dt;
      if (ev.type === 'star') {
        const d = Math.hypot(player.x - ev.x, player.y - ev.y);
        ev.inside = d <= ev.r;
        if (ev.inside) {
          ev.charge = Math.min(ev.need, ev.charge + dt);
          ev.trickleT -= dt;
          if (ev.trickleT <= 0) {
            ev.trickleT = EV19E.star.trickleEvery;
            let liveBonus = 0;
            for (const e of enemies) if (e.starBonus && e.hp > 0) liveBonus++;
            if (liveBonus < EV19E.star.trickleCap && enemies.length < liveCap() + EV19E.star.trickleCap) {
              ev19eSpawnStarMob(ev);
            }
          }
        } else {
          ev.charge = Math.max(0, ev.charge - EV19E.star.decayRate * dt);
        }
        if (ev.charge >= ev.need) {
          for (let i = 0; i < 32; i++) {
            const a = (i / 32) * 6.283, v = frand(80, 240);
            particles.push({ x: ev.x, y: ev.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.65, color: i % 2 ? '#ffe066' : '#7ef0ff', size: 4.5 });
          }
          ev19eKnockback(ev.x, ev.y, EV19E.star.kbR, EV19E.star.kbPush);
          player.invuln = Math.max(player.invuln, 0.7);
          shake = Math.max(shake, 0.45);
          ev19e.active = null;
          ev19e.st.completed++; ev19e.st.doneByType.star++;
          ev19eScheduleNext();
          ev19eOpenReward('star', false);
          return;
        } else if (ev.life <= 0) {
          ev19e.active = null; ev19e.st.expired++;
          banner('☄ Fallen Star crumbled away.', 'Another event will arrive later.', 2.0);
          ev19eScheduleNext();
        }
      } else if (ev.type === 'obelisk') {
        const dOb = Math.hypot(player.x - ev.x, player.y - ev.y);
        if (!ev.triggered && dOb <= EV19E.obelisk.trigDist) {
          ev.triggered = true; ev.waveTimer = 0.05;
          banner('🪦 Wilderness Obelisk awakens!', 'Dodge the crimson rings and grab the Cursed Relic!', 2.4);
        }
        if (ev.triggered && ev.wavesLeft > 0) {
          ev.waveTimer -= dt;
          if (ev.waveTimer <= 0) {
            ev19eObeliskWave(ev);
            ev.wavesLeft--;
            ev.waveTimer = EV19E.obelisk.waveGap;
          }
        }
        for (const rg of ev.rings) {
          if (rg.tele > 0) {
            rg.tele -= dt;
          } else {
            if (!rg.hitPlayer && Math.hypot(player.x - rg.x, player.y - rg.y) < rg.r + player.r * 0.45) {
              ev19eObeliskHitPlayer(ev);
              rg.hitPlayer = true;
            }
            if (!rg.hitMobs) {
              rg.hitMobs = true;
              const mdmg = Math.max(6, Math.round((typeof wDmg === 'function' ? wDmg() : 12) * EV19E.obelisk.mobSplashMul));
              for (const e of enemies) {
                if (e.hp <= 0 || e.boss) continue;
                if (Math.hypot(e.x - rg.x, e.y - rg.y) < rg.r + e.r) {
                  hurt(e, mdmg, false, true, 'event');
                  ev19e.st.obeliskMobHits++;
                }
              }
              for (let i = 0; i < 12; i++) {
                const a = (i / 12) * 6.283, v = frand(50, 150);
                particles.push({ x: rg.x, y: rg.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.45, color: i % 2 ? '#ff3b5c' : '#ff9a3c', size: 4 });
              }
            }
            rg.blast -= dt;
          }
        }
        if (ev.rings.some(rg => rg.blast <= 0)) ev.rings = ev.rings.filter(rg => rg.blast > 0);
        if (!leveling && Math.hypot(player.x - ev.rx, player.y - ev.ry) < ev.relicR + player.r) {
          ev.rings = [];
          for (let i = 0; i < 28; i++) {
            const a = (i / 28) * 6.283, v = frand(70, 210);
            particles.push({ x: ev.rx, y: ev.ry, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.55, color: i % 2 ? '#ff4a70' : '#ffe088', size: 4 });
          }
          ev19eKnockback(ev.rx, ev.ry, EV19E.obelisk.kbR, EV19E.obelisk.kbPush);
          player.invuln = Math.max(player.invuln, EV19E.obelisk.graceT);
          shake = Math.max(shake, 0.35);
          ev19e.active = null;
          ev19e.st.completed++; ev19e.st.doneByType.obelisk++;
          ev19eScheduleNext();
          ev19eOpenReward('obelisk', false);
          return;
        } else if (ev.life <= 0) {
          ev.rings = [];
          ev19e.active = null; ev19e.st.expired++;
          banner('🪦 The Wilderness Obelisk collapsed.', 'Another event will arrive later.', 2.0);
          ev19eScheduleNext();
        }
      } else if (ev.type === 'horn') {
        if (ev.life <= 0) {
          ev19e.active = null; ev19e.st.expired++;
          ev19eScheduleNext();
        } else if (!leveling && dist(ev, player) < ev.r + player.r) {
          ev19e.active = null;
          triggerPenanceSwarm19e();
        } else if (window.__evPol === 'trigger' && !leveling) {
          player.x = ev.x; player.y = ev.y;
          ev19e.active = null;
          triggerPenanceSwarm19e();
        }
      }
    } else if (ev19eCanSpawn()) {
      ev19eSpawn();
    }

    if (eventFight) {
      if (eventFight.burstLeft > 0) {
        const total = Math.max(4, Math.round(eventParams(eventFight.tier).burst * 0.75));
        while (eventFight.burstLeft > 0 && enemies.length < 95) {
          const i = total - eventFight.burstLeft;
          spawnPenanceOne(pickPenanceKind(eventFight.mix), (i / total) * 6.283);
          eventFight.burstLeft--;
        }
      }
      eventFight.trickle -= dt;
      if (eventFight.trickle <= 0) {
        eventFight.trickle = eventFight.gap;
        if (countPenance() < eventFight.refill && enemies.length < 95) {
          spawnPenanceOne(pickPenanceKind(eventFight.mix));
        }
      }
      eventFight.t -= dt;
      if (!eventFight.cleared && countPenance() === 0 && eventFight.t < eventFight.maxT - 0.5 && eventFight.burstLeft <= 0) {
        eventFight.cleared = true;
        eventFight.refill = 0;
        payoutPenance19e(true);
        eventFight.t = Math.min(eventFight.t, 1.2);
      }
      if (eventFight.t <= 0) endPenanceFight19e(true);
    }
    if (penanceBuff > 0) penanceBuff = Math.max(0, penanceBuff - dt);
    updateWavePoofs(dt);
  } catch (e) { ev19e.st.fails++; noteErr('other', e, 'ev19e'); }
}

function ev19eGoalNow() {
  if (eventFight) return '📯 Penance ambush ' + fmt(Math.max(0, eventFight.t));
  const ev = ev19e.active;
  if (!ev) return null;
  if (ev.type === 'star') {
    const pct = Math.min(100, Math.round((ev.charge / ev.need) * 100));
    return '☄ Fallen Star ' + pct + '% · ' + Math.ceil(ev.life) + 's';
  }
  if (ev.type === 'obelisk') return '🪦 Wilderness Obelisk · ' + Math.ceil(ev.life) + 's';
  return '📯 Penance Horn · ' + Math.ceil(ev.life) + 's';
}

function ev19ePillHtml() {
  const ev = ev19e.active;
  if (!ev) return '';
  if (ev.type === 'star') {
    const pct = Math.min(100, Math.round((ev.charge / ev.need) * 100));
    return '<div class="pill ev">☄ ' + pct + '% · ' + Math.ceil(ev.life) + 's</div>';
  }
  if (ev.type === 'obelisk') return '<div class="pill ev">🪦 ' + Math.ceil(ev.life) + 's</div>';
  return '<div class="pill ev">📯 ' + Math.ceil(ev.life) + 's</div>';
}

function ev19eDraw() {
  const ev = ev19e.active;
  if (!ev) return;
  if (ev.type === 'star') {
    const pct = Math.max(0, Math.min(1, ev.charge / ev.need));
    const pu = 0.5 + 0.5 * Math.sin(ev.t * 4.5);
    ctx.save();
    ctx.fillStyle = ev.inside ? 'rgba(255,224,102,0.16)' : 'rgba(255,204,70,0.09)';
    ctx.beginPath(); ctx.arc(ev.x, ev.y, ev.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = ev.inside ? '#ffe87a' : 'rgba(255,214,88,0.75)';
    ctx.lineWidth = ev.inside ? 4 : 2.5;
    ctx.setLineDash([12, 8]);
    ctx.beginPath(); ctx.arc(ev.x, ev.y, ev.r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    if (pct > 0) {
      ctx.strokeStyle = '#7ef0ff';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(ev.x, ev.y, ev.r - 5, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(ev.x, ev.y + 18, 22, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,224,102,' + (0.28 + 0.2 * pu) + ')';
    ctx.beginPath(); ctx.arc(ev.x, ev.y, 26 + 4 * pu, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3b3348'; ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(ev.x, ev.y, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.font = '20px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('☄', ev.x, ev.y + 1);
    const lbl = ev.inside ? ('CHARGING ' + Math.round(pct * 100) + '%') : ('FALLEN STAR · ' + Math.ceil(ev.life) + 's');
    ctx.font = 'bold 12px system-ui,Segoe UI,sans-serif';
    ctx.lineWidth = 3; ctx.strokeStyle = '#1d1406'; ctx.fillStyle = ev.inside ? '#9af6ff' : '#ffe88a';
    ctx.strokeText(lbl, ev.x, ev.y - 30); ctx.fillText(lbl, ev.x, ev.y - 30);
    ctx.restore();
  } else if (ev.type === 'obelisk') {
    const pu = 0.5 + 0.5 * Math.sin(ev.t * 5);
    ctx.save();
    for (const rg of ev.rings) {
      if (rg.tele > 0) {
        const prog = 1 - Math.max(0, rg.tele / rg.maxTele);
        ctx.fillStyle = 'rgba(255,40,75,0.12)';
        ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,55,90,' + (0.16 + 0.26 * prog) + ')';
        ctx.beginPath(); ctx.arc(rg.x, rg.y, Math.max(4, rg.r * prog), 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ff4a6e'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2); ctx.stroke();
      } else {
        const a = Math.max(0, rg.blast / rg.maxBlast);
        ctx.fillStyle = 'rgba(255,70,40,' + (0.65 * a) + ')';
        ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r * (1.06 - 0.06 * a), 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.ellipse(ev.x, ev.y + 18, 18, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(220,30,70,' + (0.20 + 0.18 * pu) + ')';
    ctx.beginPath(); ctx.arc(ev.x, ev.y, 30 + 4 * pu, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#241826'; ctx.strokeStyle = '#ff4a6e'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(ev.x, ev.y - 26); ctx.lineTo(ev.x + 12, ev.y + 14); ctx.lineTo(ev.x - 12, ev.y + 14); ctx.closePath();
    ctx.fill(); ctx.stroke();
    const bob = Math.sin(ev.t * 4) * 3;
    ctx.fillStyle = 'rgba(255,210,90,' + (0.25 + 0.2 * pu) + ')';
    ctx.beginPath(); ctx.arc(ev.rx, ev.ry + bob, 22 + 3 * pu, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ff6b86'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(ev.rx, ev.ry + bob, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.font = '18px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('💎', ev.rx, ev.ry + bob + 1);
    ctx.font = 'bold 11px system-ui,Segoe UI,sans-serif';
    ctx.lineWidth = 3; ctx.strokeStyle = '#20060c'; ctx.fillStyle = '#ffd88a';
    ctx.strokeText('RELIC · ' + Math.ceil(ev.life) + 's', ev.rx, ev.ry - 24);
    ctx.fillText('RELIC · ' + Math.ceil(ev.life) + 's', ev.rx, ev.ry - 24);
    ctx.restore();
  } else if (ev.type === 'horn') {
    const pulse = 0.65 + 0.35 * Math.sin(ev.t * 6);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = '#e0a050'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(ev.x, ev.y, 24, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.25; ctx.fillStyle = '#e0a050';
    ctx.beginPath(); ctx.arc(ev.x, ev.y, 20, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1; ctx.font = '22px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('📯', ev.x, ev.y + 1);
    ctx.font = 'bold 11px system-ui,Segoe UI,sans-serif';
    ctx.lineWidth = 3; ctx.strokeStyle = '#2a1606'; ctx.fillStyle = '#f8d290';
    ctx.strokeText('HORN · ' + Math.ceil(ev.life) + 's', ev.x, ev.y - 28);
    ctx.fillText('HORN · ' + Math.ceil(ev.life) + 's', ev.x, ev.y - 28);
    ctx.restore();
  }
}

function ev19eDrawArrow(ox, oy) {
  const ev = ev19e.active;
  if (!ev) return;
  const sx = ev.x + ox, sy = ev.y + oy;
  if (sx > 0 && sx < W && sy > 0 && sy < H) return;
  const ang = Math.atan2(sy - H / 2, sx - W / 2), co = Math.cos(ang), si = Math.sin(ang), R = miniArrowRect();
  const kx = co > 0 ? (R.r - W / 2) / co : co < 0 ? (R.l - W / 2) / co : 1e9;
  const ky = si > 0 ? (R.b - H / 2) / si : si < 0 ? (R.t - H / 2) / si : 1e9;
  const k = Math.max(20, Math.min(kx, ky)), ax = W / 2 + co * k, ay = H / 2 + si * k;
  const sty = ev.type === 'star'
    ? { fill: '#ffe066', stroke: '#5e3818', txt: '#fff0a8', ic: '☄' }
    : ev.type === 'obelisk'
      ? { fill: '#ff3b5c', stroke: '#3a0814', txt: '#ffb0be', ic: '🪦' }
      : { fill: '#e0a050', stroke: '#4e2a0c', txt: '#f8d290', ic: '📯' };
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang); ctx.scale(1.15, 1.15);
  ctx.globalAlpha = 0.85 + 0.15 * Math.sin(ev.t * 5);
  ctx.fillStyle = sty.fill; ctx.strokeStyle = sty.stroke; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9); ctx.closePath();
  ctx.fill(); ctx.stroke(); ctx.restore();
  const lx = ax - co * 32, ly = ay - si * 28;
  ctx.save(); ctx.font = 'bold 12px system-ui,Segoe UI,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 3; ctx.strokeStyle = '#181008'; ctx.fillStyle = sty.txt;
  const lbl = sty.ic + ' ' + Math.ceil(ev.life) + 's';
  ctx.strokeText(lbl, lx, ly); ctx.fillText(lbl, lx, ly); ctx.restore();
}

function ev19eDrawMinimap(m, toX, toY, clampEdge, S) {
  const ev = ev19e.active;
  if (!ev) return;
  const p = clampEdge(toX(ev.x), toY(ev.y), 6);
  const sc = S / 96;
  m.save();
  if (ev.type === 'star') {
    const ro = 5.4 * sc, ri = 2.4 * sc;
    m.fillStyle = '#ffe066'; m.strokeStyle = '#5e3818'; m.lineWidth = 1.2;
    m.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? ro : ri;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      if (i === 0) m.moveTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
      else m.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
    }
    m.closePath(); m.fill(); m.stroke();
  } else if (ev.type === 'obelisk') {
    const sz = 5.0 * sc;
    m.fillStyle = '#ff3b5c'; m.strokeStyle = '#3a0814'; m.lineWidth = 1.3;
    m.beginPath();
    m.moveTo(p.x, p.y - sz); m.lineTo(p.x + sz, p.y); m.lineTo(p.x, p.y + sz); m.lineTo(p.x - sz, p.y);
    m.closePath(); m.fill(); m.stroke();
  } else {
    m.fillStyle = '#e0a050'; m.strokeStyle = '#4e2a0c'; m.lineWidth = 1.5;
    m.beginPath(); m.arc(p.x, p.y, 4.4 * sc, 0, Math.PI * 2); m.fill(); m.stroke();
  }
  m.restore();
}

function ev19eDebug() {
  return {
    on: EVENTS19E,
    timedChestsOn: ev19eTimedChestsOn(),
    cfg: JSON.parse(JSON.stringify(EV19E)),
    active: ev19e.active ? JSON.parse(JSON.stringify(ev19e.active)) : null,
    nextAt: ev19e.nextAt,
    lastType: ev19e.lastType,
    bossDefeatAt: ev19e.bossDefeatAt,
    picking: ev19e.picking,
    st: JSON.parse(JSON.stringify(ev19e.st))
  };
}

function openChestPick19d(c) {
  let opts, tier;
  try { tier = ch19Tier(!!c.royal); opts = c.royal ? ch19RoyalOpts(tier) : ch19Opts(tier); if (!opts.length || !opts.some(q => q.kind === 'item')) throw new Error('chest19d: bad options'); }
  catch (e) { CH19_ST.fails++; noteErr('other', e, 'chest19d'); c.rolls = 1; openChest(c); return; } // fail-safe: the old automatic reward
  CH19_ST.sheets++;
  chestPicking = true; leveling = true; playing = false; paused = false; hideToast();
  for (let i = 0; i < 26; i++) { const a = Math.random() * Math.PI * 2, v = frand(60, 190); particles.push({ x: c.x, y: c.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.4, color: Math.random() < 0.7 ? '#ffd24a' : '#fff3b0', size: 4 }); }
  let done = false;
  const choose = idx => {
    if (done) return; done = true;
    cancelLevelUi();
    const o = opts[idx] || opts[0]; let item = null;
    try {
      chestsOpened++; save.chestsTotal = (save.chestsTotal || 0) + 1; CH19_ST.opened++; if (c.royal) CH19_ST.royalOpened++;
      CH19_ST.picks[o.kind] = (CH19_ST.picks[o.kind] || 0) + 1;
      CH19_ST.log.push({ t: Math.round(elapsed), royal: !!c.royal, chestTier: tier, kinds: opts.map(q => q.kind), pick: Object.assign({ origin: c.royal ? 'royalChest' : 'timedChest', chestTier: tier }, o.rec) });
      item = o.apply();
      applyStyle(player.style);
      if (o.kind !== 'item') banner((c.royal ? '👑 ' : '🎁 ') + o.name, o.text, 2.4);
    } catch (err) { noteErr('other', err, 'chest19d pick'); }
    $('overlay').style.display = 'none';
    leveling = false; chestPicking = false;
    if (player.hp <= 0) { endRun(); return; }
    playing = true; startLoop();
    if (item) { const d0 = itemDef(item.id) || {}; banner((c.royal ? '👑 ' : '🎁 ') + (d0.icon || '') + ' ' + (d0.n || ''), d0.d || '', 2.4); offerItem(item); }
  };
  try {
    const TL = { common: 'COMMON', rare: '◆ RARE', epic: '◆◆ EPIC' };
    $('panel').innerHTML = '<h2 class="ch19title ct-' + (c.royal ? 'royal' : tier) + '">' + (c.royal ? '👑 Royal chest' : '🎁 Chest') + ' · ' + TL[tier] + '</h2><p>' + (c.royal ? 'The dragon\'s hoard. Choose one.' : 'Choose one. The other two crumble.') + '</p>' +
      opts.map((o, i) => '<button class="choice chestpick' + (o.tk ? ' tier-' + o.tk : '') + '" type="button" data-i="' + i + '" data-kind="' + o.kind + '" data-ctier="' + tier + '"' + (o.itier ? ' data-itier="' + o.itier + '"' : '') + (c.royal ? ' data-royal="1"' : '') + '><span class="tiertag">' + o.tag + '</span><strong>' + o.name + '</strong><span class="small">' + o.text + '</span></button>').join('');
    $('overlay').style.display = 'flex';
    $('panel').querySelectorAll('button[data-i]').forEach(btn => { btn.onclick = ev => { ev.preventDefault(); ev.stopPropagation(); choose(+btn.dataset.i); }; });
  } catch (err) { CH19_ST.fails++; choose(0); return; }
  const menuVisible = () => { const ov = $('overlay'); return ov.style.display !== 'none' && ov.offsetWidth > 0 && ov.offsetHeight > 0 && $('panel').offsetHeight > 0; };
  function safetyTap(ev) { if (!menuVisible()) { ev.preventDefault(); choose(0); } }
  levelSafetyTap = safetyTap;
  document.addEventListener('pointerdown', safetyTap, true);
  levelSafetyTimer = setTimeout(() => { if (!menuVisible()) choose(0); }, 600);
  resetJoystick();
  try { sfx('chest'); } catch (e) {}
}

function ch19Debug() { return { on: CHEST19D, cfg: JSON.parse(JSON.stringify(CH19)), st: JSON.parse(JSON.stringify(CH19_ST)), nextChestAt, waiting: chests.filter(c => c.timed && !c.got).length, chestPicking }; }

/* ========== 0.18b: RUN MILESTONES ("go deeper or bank it") ========== */
// 5/10/15/20/30 min, then every 10 min. bonus = added to the extract multiplier (on top of the dragon bonus);
// cache = dropped on the ground (lost on death, like everything in the bag); renown = paid only when you extract.
const MILESTONES = [
  { t: 300,  bonus: 0.00, cache: null,   renown: 0,  reward: 'shrine opens',        danger: 'dragon · scaling starts', short: 'dragon' },
  { t: 600,  bonus: 0.10, cache: 'r25',  renown: 10, reward: 'supply cache',        danger: 'more enemies on screen',  short: 'more foes' },
  { t: 900,  bonus: 0.20, cache: 'rare', renown: 20, reward: 'rare cache',          danger: 'more elites',             short: 'elites+' },
  { t: 1200, bonus: 0.35, cache: 'rare', renown: 35, reward: 'rare cache',          danger: 'elites hunt 15% faster',  short: 'hunted' },
  { t: 1800, bonus: 0.60, cache: 'deep', renown: 60, reward: 'deep cache + trophy', danger: 'chargers chain · wizard lines', short: 'chain+lines' }
];

const MS_EXTRA_EVERY = 600, MS_EXTRA_BONUS = 0.15, MS_EXTRA_RENOWN = 25, RETREAT_MUL = 0.75;

const MS_CACHE_NAME = { r25: 'Supply cache', rare: 'Rare cache', deep: 'Deep cache' };

function msDef(i) {
  if (i < MILESTONES.length) return MILESTONES[i];
  const k = i - MILESTONES.length + 1;
  return { t: 1800 + MS_EXTRA_EVERY * k, bonus: Math.round((0.60 + MS_EXTRA_BONUS * k) * 100) / 100, cache: null, renown: MS_EXTRA_RENOWN,
    reward: '+' + MS_EXTRA_RENOWN + ' renown', danger: 'the horde keeps growing', short: 'horde+' };
}

var msIdx = 0, msNextAt = 300, msBonus = 0, msRenown = 0, msTrophy = 0;

function resetMilestones() { msIdx = 0; msNextAt = msDef(0).t; msBonus = 0; msRenown = 0; msTrophy = 0; plantHinted = false; }

function rollMsItem(k) {
  const r = rngNext('loot');
  const tier = k === 'r25' ? (r < 0.25 ? 'rare' : 'uncommon') : k === 'deep' ? (r < 0.10 ? 'unique' : 'rare') : 'rare';
  const pool = ITEM_POOL[tier];
  return itemClone(pool[Math.floor(rngNext('loot') * pool.length)], 1);
}

function msDropCache(kind) {
  const a = rngNext('loot') * Math.PI * 2;
  if (dropChest(player.x + Math.cos(a) * 150, player.y + Math.sin(a) * 150, false)) {
    const c = chests[chests.length - 1]; c.rolls = 1; c.ms = kind;
    return c;
  }
  return null;
}

function msNextMul(d) { return 1 + EXTRACT_MUL_PER * Math.max(0, (bossesSlain || 0) - 1) + d.bonus; }

function reachMilestone() {
  const d = msDef(msIdx);
  msIdx++; msNextAt = msDef(msIdx).t;
  msBonus = d.bonus; msRenown += d.renown; if (d.cache === 'deep') msTrophy++;
  const fresh = !extractShrine;
  if (fresh) { // 0.18b: open behind the player's movement so a kiting player does not walk straight into it
    const mv = playerMoveInputMag() > 0.05 && joystick.active;
    spawnExtractShrine(player.x, player.y, mv ? Math.atan2(-joystick.y, -joystick.x) : ((player.facing || 1) < 0 ? 0.17 : Math.PI + 0.17)); // idle: behind where you face (a dash goes the way you face)
  }
  if (d.cache) msDropCache(d.cache);
  const mulTxt = (bossesSlain || 0) <= 0 ? 'retreat ×' + RETREAT_MUL.toFixed(2) + ' until a dragon falls' : 'bank ×' + extractMultiplier().toFixed(2);
  const title = '⏱ ' + fmt(d.t) + ' reached' + (fresh ? ' · ⛩ Shrine open' : '');
  const sub = mulTxt + (d.cache ? ' · ' + MS_CACHE_NAME[d.cache] + ' dropped' : '') + (d.renown ? ' · +' + d.renown + ' renown on extract' : '') + ' · ⚠ ' + d.danger;
  try {
    if (boss || bannerTimer > 0.6) toast(title + ' · ' + sub); else banner(title, sub, 3.4);
  } catch (e) {}
}

function updateMilestones() { let g = 0; while (elapsed >= msNextAt && g++ < 50) reachMilestone(); }

function goalLines() { // 0.18b: [line 1, line 2 or null, pulse]
  const urgentNow = !!(eventFight || eventInvite || boss || extractChannel > 0 || miniAlive() || miniQueue.length ||
    (extractShrine && onExtractShrine() && miniNear(MINI_EXTRACT_BLOCK)));
  const goal = nextGoal();
  if (!extractShrine) return [goal, null, false];
  const mul = extractMultiplier();
  const bank = Math.floor(runEarnedCoins() * mul);
  const l1 = '⛩ Bank now ' + fmtCoins(bank) + '◆ ×' + mul.toFixed(2) + ((bossesSlain || 0) <= 0 ? ' retreat' : '');
  if (urgentNow) return [l1, goal, false];
  const n = msDef(msIdx);
  const l2 = '▶ ' + fmt(n.t) + ' ×' + msNextMul(n).toFixed(2) + '+ · ' + n.reward + ' · ⚠ ' + n.short;
  return [l1, l2, n.t - elapsed <= 20];
}

function msTableHtml() {
  if (!playing || !player) return '';
  const rows = [];
  if (msIdx > 0) rows.push([msDef(msIdx - 1), true]);
  rows.push([msDef(msIdx), false]); rows.push([msDef(msIdx + 1), false]);
  if (msIdx === 0) rows.push([msDef(2), false]);
  const mulOf = (d, now) => now ? extractMultiplier() : msNextMul(d);
  return '<div class="mstab"><b>⛩ Milestones</b> · bank now <b>' + fmtCoins(Math.floor(runEarnedCoins() * extractMultiplier())) + '◆</b> (death keeps 50%)' +
    '<table><tr><th>Time</th><th>Bank</th><th>Reward</th><th>Danger</th></tr>' +
    rows.slice(0, 3).map(([d, now]) => '<tr class="' + (now ? 'now' : '') + '"><td>' + fmt(d.t) + (now ? ' ✓' : '') + '</td><td>×' + mulOf(d, now).toFixed(2) + (now ? '' : '+') + '</td><td>' + d.reward + '</td><td>' + d.danger + '</td></tr>').join('') +
    '</table></div>';
}

function bindGoalTap() { // 0.18b: tap the goal box to pause and see the milestone table
  const el = $('goalText'); if (!el || el.__tap) return; el.__tap = true;
  const go = ev => { ev.stopPropagation(); ev.preventDefault(); if (playing && !paused && !leveling && !bagging && !extractPicking) togglePause(); };
  el.addEventListener('pointerdown', go);
  el.addEventListener('touchstart', ev => { ev.stopPropagation(); }, { passive: true });
}

// 0.5: big banner in the middle of the screen (no pause, fades by itself)
function banner(title, sub, time, danger) {
  const b = $('lootBanner');
  b.querySelector('b').textContent = title;
  b.querySelector('span').textContent = sub || '';
  b.classList.toggle('danger', !!danger); // 0.6: red version for boss warnings
  b.style.opacity = '1';
  bannerTimer = time || 2.4; // 0.6: optional custom duration
}

// 0.5: open a chest instantly. "force" is only for testing a specific loot type.
function openChest(c, force, extraRoll) {
  // 0.9c: richer timed chests retain the original per-roll table.
  if (!extraRoll) {
    chestsOpened++;
    save.chestsTotal = (save.chestsTotal || 0) + 1;
    for (let i = 1; i < (c.rolls || 1); i++) openChest(c, force, true);
  }
  if (!extraRoll) sfx('chest');
  shake = Math.max(shake, 0.2);
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, v = frand(60, 190);
    particles.push({ x: c.x, y: c.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.5 + Math.random() * 0.4, color: Math.random() < 0.7 ? '#ffd24a' : '#fff3b0', size: 4 });
  }
  // 0.10a: 25% item, 25% upgrade, 30% spike, 15% treasure, 5% Phoenix. Royal still pays upgrade+spike, plus a rare+ item.
  let kind = force || (c.royal ? 'royal' : (c && c.ms ? 'mscache' : null)); // 0.6: boss chest = guaranteed good loot. 0.18b: milestone cache
  if (!kind) {
    const r = rngNext('loot');
    kind = r < 0.25 ? 'item' : r < 0.50 ? 'upgrade' : r < 0.80 ? 'spike' : r < 0.95 ? 'treasure' : 'phoenix';
  }
  if (kind === 'phoenix' && phoenix) kind = 'spike'; // already holding one: give a spike instead
  if (kind === 'upgrade' && !freeUpgradePool().length) kind = 'treasure'; // 0.18c2: every card capped

  if (kind === 'item') {
    bagPending.push(c && c.mini ? rollItemAtLeast('uncommon') : rollItem(false)); // 0.16a: boss cache is uncommon+
  }
  if (kind === 'royal') {
    // 0.6: King Black Dragon's chest: free upgrade AND a 30s power spike
    const u = giveFreeUpgrade(), k = giveSpike();
    banner('👑 Royal chest!', (u ? 'Free upgrade: ' + u[0] + ' + ' : '') + BUFFS[k].icon + ' ' + BUFFS[k].n + ' (30s)', 3.2);
    bagPending.push(rollItem(true)); // 0.10a: guaranteed rare-or-better item, still walk to the chest
  } else if (kind === 'upgrade') {
    const u = giveFreeUpgrade(); // 0.6: moved into a helper so the royal chest can share it
    if (u) banner('Free upgrade: ' + u[0] + '!', u[1]);
  } else if (BUFFS[kind] || kind === 'spike') {
    const k = giveSpike(BUFFS[kind] ? kind : null);
    banner(BUFFS[k].icon + ' ' + BUFFS[k].n + '!', BUFFS[k].d);
  } else if (kind === 'mscache') {
    bagPending.push(rollMsItem(c.ms)); // 0.18b
  } else if (kind === 'treasure') {
    const coins = Math.round((25 + elapsed / 4) * coinMul()); // 0.10a
    const xp = Math.round(player.next * 0.5);
    addRunGold(coins);
    player.xp += xp; // if this fills the bar, the normal level-up menu opens next frame
    banner('💰 Treasure! +' + coins + ' coins', '+' + xp + ' XP');
  } else {
    phoenix = true;
    banner('🔥 Phoenix necklace!', 'The next time you would die this run, you rise again.');
  }
  // 0.12c: item-only chests used to leave the previous banner up (e.g. "Phoenix necklace!")
  // and a 4-item rich chest could set the title while the banner stayed hidden.
  if (!extraRoll) {
    const found = bagPending.slice();
    bagPending = [];
    const names = found.map(it => (itemDef(it.id) || {}).n).filter(Boolean);
    const foundLine = names.length ? ('Found: ' + names.join(', ')) : '';
    if (c.rolls > 1) {
      const prevSub = (($('lootBanner').querySelector('span') || {}).textContent || '').trim();
      const sub = [prevSub, foundLine].filter(Boolean).join(' · ');
      banner('🎁 Rich chest · ' + c.rolls + ' loot rolls!', sub);
    } else if ((kind === 'item' || kind === 'mscache') && names.length) {
      const d0 = itemDef(found[0].id) || {};
      banner('🎁 ' + names[0] + (names.length > 1 ? ' +' + (names.length - 1) : ''), d0.d || foundLine);
    } else if (foundLine) {
      const sub = $('lootBanner').querySelector('span');
      if (sub) sub.textContent = (sub.textContent ? sub.textContent + ' · ' : '') + foundLine;
    }
    found.forEach(offerItem);
  }
}

// 0.6: helpers shared by normal and royal chests
function freeUpgradePool() {
  return upgrades.filter(u => (!u[3] || u[3] === player.style) &&
    u[0] !== 'Eat a lobster' &&
    !(u[0] === 'Berserker' && player.berserk) && !(u[0] === 'Ice barrage' && player.freeze) &&
    !(CAP_OFFERS === 'remove' && cardCapped(u) && (capMark('card:' + u[0]), true))); // 0.18c2: no dead free cards
}

function giveFreeUpgrade() {
  // any upgrade for this style, skipping the boring heal and ones you already have
  const pool = freeUpgradePool();
  if (!pool.length) return null; // 0.18c2: everything capped (the chest pays treasure instead)
  const u = pool[Math.floor(rngNext('loot') * pool.length)];
  if (CAP_OFFERS === 'spoils' && cardCapped(u)) { capMark('card:' + u[0]); const sp = spoilsCard(u); try { sp[2](player); } catch (err) {} return sp; } // 0.18c2: a maxed free card pays coins
  try { u[2](player); applyStyle(player.style); } catch (err) {} // applyStyle keeps the range cap
  return u;
}

function giveSpike(k) {
  const keys4 = Object.keys(BUFFS);
  if (!k) k = keys4[Math.floor(rngNext('loot') * keys4.length)];
  buffs[k] = buffs[k] > 0 ? Math.min(BUFF_MAX, buffs[k] + BUFF_TIME) : BUFF_TIME;
  return k;
}

// 0.5: Phoenix necklace: survive at 50% HP, short invulnerability, and blast enemies back
function phoenixSave() {
  phoenix = false;
  // 0.8b Barbarian Fury: Phoenix revive heal halved (25% instead of 50%)
  player.hp = player.maxHp * (player.healMul < 1 ? 0.25 : 0.5);
  player.invuln = 2.5;
  shake = 0.4;
  sfx('special');
  for (const e of enemies) {
    const d = dist(e, player);
    if (e.hp > 0 && d < 170) {
      hurt(e, Math.round(player.damage * 2), false, false, 'items');
      const k = (170 - d) / (d || 1);
      if (!e.boss) { // 0.6: the boss doesn't get knocked back
        e.x += (e.x - player.x) * k * 0.6;
        e.y += (e.y - player.y) * k * 0.6;
      }
    }
  }
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    particles.push({ x: player.x, y: player.y, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170,
      life: 0.6, color: i % 2 ? '#ff8a3c' : '#ffd24a', size: 5 });
  }
  banner('🔥 The Phoenix saves you!', 'Back on your feet at half health.');
}

// 0.5: small timer pills under the bars for active buffs (only rewrites when text changes)
function renderBuffs() {
  let h = '';
  for (const k in BUFFS) if (buffs[k] > 0) h += '<div class="pill">' + BUFFS[k].icon + ' ' + Math.ceil(buffs[k]) + 's</div>';
  if (phoenix) h += '<div class="pill">🔥 Phoenix</div>';
  // 0.8a: Mastery pills
  if (player.m.guard3) h += '<div class="pill">🛡 ' + (player.shieldCd > 0 ? Math.ceil(player.shieldCd) + 's' : 'ready') + '</div>';
  if (player.evN > 0) h += '<div class="pill">💨 ×' + player.evN + '</div>';
  if (player.ambush > 0) h += '<div class="pill">🗡 ×' + player.ambush + '</div>';
  // 0.8b capstone / Fisher pills
  if (player.m.skirmC) h += '<div class="pill">🌑 ' + '●'.repeat(player.dashCh) + '○'.repeat(Math.max(0, player.dashChMax - player.dashCh)) + '</div>';
  if (player.cyclone > 0) h += '<div class="pill">🌀 ' + player.cyclone.toFixed(1) + 's</div>';
  if (player.meatT > 0) h += '<div class="pill">🍖 ' + Math.ceil(player.meatT) + 's</div>';
  if (player.bloodShield > 0) h += '<div class="pill">🩸 ' + Math.ceil(player.bloodShield) + '</div>';
  if (player.netSpot) h += '<div class="pill">✨ spot</div>';
  if (player.m.cookC) h += '<div class="pill">🦈 ' + Math.ceil(player.feastT) + 's</div>';
  if (EVENTS19E) h += ev19ePillHtml();
  if (eventInvite) h += '<div class="pill ev">📯 ' + Math.ceil(eventInvite.life) + 's</div>';
  if (eventFight) h += '<div class="pill ev">📯 Swarm ' + Math.ceil(eventFight.t) + 's · ' + countPenance() + '</div>';
  if (penanceBuff > 0) h += '<div class="pill ev">📯 ' + Math.ceil(penanceBuff) + 's</div>';
  if (player.potAtk > 0) h += '<div class="pill">🧪 ' + Math.ceil(player.potAtk) + 's</div>';
  if (player.potPray > 0) h += '<div class="pill">🙏 ' + Math.ceil(player.potPray) + 's</div>';
  if (player.potBrew > 0) h += '<div class="pill">🍺 ' + Math.ceil(player.potBrew) + 's</div>';
  if (player.potStam > 0) h += '<div class="pill">💛 ' + Math.ceil(player.potStam) + 's</div>';
  if ((player.itemDharok || 0) >= 3) h += '<div class="pill">💀 ' + Math.round(45 * (1 - player.hp / Math.max(1, player.maxHp))) + '%</div>';
  // 0.11a class pills
  if (player.stealth > 0) h += '<div class="pill">👤 ' + player.stealth.toFixed(1) + 's</div>';
  else if (player.backstab > 0) h += '<div class="pill">🗡 Backstab</div>';
  if (player.style === 'priest' && player.prayMax) h += '<div class="pill">🙏 ' + Math.ceil(player.pray) + '/' + player.prayMax + '</div>';
  if (player.sanctum > 0) h += '<div class="pill">🕊 ' + player.sanctum.toFixed(1) + 's</div>';
  if (player.altar) h += '<div class="pill">⛪ altar</div>';
  if (fires.length) h += '<div class="pill">🔥 ×' + fires.length + '</div>';
  if (thralls.length) h += '<div class="pill">💀 ×' + thralls.length + '</div>';
  if (traps.length) h += '<div class="pill">📦 ×' + traps.length + '</div>';
  if ((player.style === 'slayer' || atkOwned('darts')) && player.slayerTask) // 0.19a
    h += '<div class="pill">📜 ' + player.slayerTask.name + ' ' + player.slayerTask.have + '/' + player.slayerTask.need + (player.fusion ? optCall('fusion', () => fusTaskPill(), '') : '') + (PV_BUILD.on ? optCall('passives', () => pvDartsTag(), '') : '') + '</div>';
  if (PV_BUILD.on) h += optCall('passives', () => pvPills(), ''); // 0.19b1
  if ((player.huntBuff || 0) > 0) h += '<div class="pill">🦅 ' + player.huntBuff.toFixed(1) + 's</div>';
  if (player.style === 'runecrafter') {
    const r = player.runes || {};
    h += '<div class="pill">💎 ' + Math.floor(player.essence || 0) + '/' + essCap() + '</div>';
    h += '<div class="pill">◈ A' + (r.air||0) + ' F' + (r.fire||0) + ' L' + (r.law||0) + ' D' + (r.death||0) + '</div>';
  }
  if (player.runeAltar) h += '<div class="pill">⛪ rune altar</div>';
  if (h !== buffsHtml) { buffsHtml = h; $('buffs').innerHTML = h; }
}
