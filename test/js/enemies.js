/* Last Stand Prototype 0.19h — enemies, mini bosses, King Black Dragon */
const ENEMY_KINDS = [
    // 0.7c: damage = touch damage per second (was 8/13/22/28). dmg = one attack hit. reach = melee gap past
    // its body / slam radius / throw range. wind = wind-up seconds, rate = seconds between attacks,
    // keep = distance a thrower tries to hold. Skeleton hp 72 -> 64 since it now hangs back and shoots.
    { name:'Goblin',     hp:38,  speed:48, damage:3,  r:11, xp:9,  gold:1, color:'#6f9a48', weak:'ranged',
      ak:'melee', dmg:6,  reach:18,  wind:0.5,  rate:1.6 },
    { name:'Skeleton',   hp:64,  speed:38, damage:4,  r:13, xp:15, gold:2, color:'#d4cbb0', weak:'magic',
      ak:'bone',  dmg:7,  reach:250, wind:0.65, rate:3.2, keep:150 },
    { name:'Hill giant', hp:175, speed:26, damage:7,  r:19, xp:32, gold:6, color:'#a56b52', weak:'melee',
      ak:'slam',  dmg:20, reach:80,  wind:1.05, rate:3.6 },
    { name:'Elite Ogre', hp:320, speed:30, damage:10, r:22, xp:70, gold:14,color:'#8b4a3a', weak:'melee', elite:true,
      ak:'melee', dmg:18, reach:26,  wind:0.6,  rate:1.8 },
    { name:'Cultist',    hp:50,  speed:32, damage:3,  r:12, xp:17, gold:3, color:'#6f6ae0', weak:'melee', // 0.7c: new
      ak:'magic', dmg:9,  reach:270, wind:0.85, rate:3.6, keep:180 }
];

function mergeTrashPack() {
  // 0.13a: when the 90-cap field has been full, fuse a nearby trash pack into one bigger elite.
  // Combined leftover HP and XP/gold are kept; bosses, Penance, and existing elites are left alone.
  const trash = [];
  for (const e of enemies) {
    if (e.hp > 0 && !e.dead && !e.boss && !e.penance && !e.penanceFlee && !e.elite && e.kind !== GUARD_BREAKER.kind) trash.push(e);
  }
  if (trash.length < 4) return false;
  let seed = trash[0], bestN = -1, nearList = [];
  for (let i = 0; i < trash.length; i++) {
    const a = trash[i], near = [];
    for (let j = 0; j < trash.length; j++) {
      if (i === j) continue;
      const b = trash[j];
      if (Math.hypot(a.x - b.x, a.y - b.y) < 170) near.push(b);
    }
    if (near.length > bestN) { bestN = near.length; seed = a; nearList = near; }
  }
  nearList.sort((a, b) => Math.hypot(a.x - seed.x, a.y - seed.y) - Math.hypot(b.x - seed.x, b.y - seed.y));
  const pack = [seed];
  for (const e of nearList) { if (pack.length >= MERGE_PACK) break; pack.push(e); }
  if (pack.length < 4) {
    trash.sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y));
    pack.length = 0;
    for (let i = 0; i < Math.min(MERGE_PACK, trash.length); i++) pack.push(trash[i]);
  }
  if (pack.length < 4) return false;
  let hp = 0, xp = 0, gold = 0, hit = 0, touch = 0, x = 0, y = 0;
  for (const e of pack) {
    hp += Math.max(0, e.hp);
    xp += e.xp || 0;
    gold += e.gold || 0;
    if ((e.dmg || 0) > hit) hit = e.dmg || 0;
    if ((e.damage || 0) > touch) touch = e.damage || 0;
    x += e.x; y += e.y;
    e.hp = 0; e.dead = true; e._merged = true;
  }
  x /= pack.length; y /= pack.length;
  const data = ENEMY_KINDS[3];
  const sc = lateScale();
  const ogreHit = Math.max(1, Math.round(data.dmg * sc.dmg));
  const ogreTouch = data.damage * sc.dmg;
  enemies = enemies.filter(e => !e._merged);
  enemies.push({
    x, y, ...data,
    kind: 3, side: rng() < 0.5 ? -1 : 1,
    name: 'Elite pack', color: '#a03a28', elite: true, merged: true,
    hp, maxHp: Math.max(1, Math.round(hp)),
    damage: Math.max(ogreTouch, touch * 1.25),
    dmg: Math.max(ogreHit, Math.round(hit * 1.25)),
    xp: Math.max(1, Math.round(xp)), gold: Math.max(1, Math.round(gold)),
    r: Math.min(30, data.r + 2 + pack.length),
    hit: 0, slow: 0, cd: rand(0.6, 1.6), windup: 0, windT: 0, slamT: 0, losT: 0, los: false,
    dead: false
  });
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * 6.283;
    particles.push({ x, y, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, life: 0.4, color: '#ff8a3c', size: 4 });
  }
  return true;
}

function maybeMergePacks(dt) {
  if (elapsed < LATE_START || eventFight || miniAlive() >= 2) { capHold = 0; return; } // 0.16a: no merges with 2+ mini bosses
  let n = 0;
  for (const e of enemies) if (e.hp > 0 && !e.dead) n++;
  if (n < liveCap()) { capHold = Math.max(0, capHold - dt * 2); return; }
  capHold += dt;
  if (capHold < MERGE_HOLD) return;
  capHold = mergeTrashPack() ? 0 : MERGE_HOLD * 0.4;
}

function spawn(forceElite = false) {
  const a = randIn('spawn', 0, Math.PI * 2);
  const distSpawn = Math.max(W, H) * 0.58 + 60;
  const x = player.x + Math.cos(a) * distSpawn;
  const y = player.y + Math.sin(a) * distSpawn;

  let t = 0;
  if (elapsed > 180) t = rngNext('spawn') < 0.18 ? 3 : (rngNext('spawn') < 0.35 ? 2 : (rngNext('spawn') < 0.45 ? 1 : 0));
  else if (elapsed > 110) t = rngNext('spawn') < 0.28 ? 2 : (rngNext('spawn') < 0.4 ? 1 : 0);
  else if (elapsed > 50) t = rngNext('spawn') < 0.32 ? 1 : 0;
  if (elapsed > 110 && t !== 3 && rngNext('spawn') < 0.13) t = 4; // 0.7c: cultists join from 1:50
  t = newSpawnKind(t); // 0.16a: Charger from 6:00, Dark Wizard from 9:00 (no extra random calls before 6:00)

  if (forceElite) t = 3;
  if (window.__forceT !== undefined) t = window.__forceT;

  const data = ENEMY_KINDS[t];
  const sc = lateScale();
  const hp = Math.max(1, Math.round(data.hp * sc.hp));
  enemies.push({
    x, y, ...data,
    kind: t, // 0.7a: which sprite sheet to use
    side: rngNext('spawn') < 0.5 ? -1 : 1, // 0.7b: preferred side for walking round obstacles
    maxHp: hp, hp,
    damage: data.damage * sc.dmg,
    dmg: Math.max(1, Math.round(data.dmg * sc.dmg)),
    xp: Math.max(1, Math.round(data.xp * sc.xp)),
    gold: Math.max(1, Math.round(data.gold * sc.xp)),
    hit: 0,
    slow: 0,
    cd: randIn('spawn', 0.6, 1.6), windup: 0, windT: 0, slamT: 0, losT: 0, los: false, // 0.7c: attack state
    dead: false
  });
  { const ne = enemies[enemies.length - 1]; if (ne.elite && elapsed >= HUNTED_AT) ne.speed *= HUNTED_SPEED; if (PV_BUILD.on) pvTotemScale(ne); } // 0.18b Hunted. 0.19b1 Cursed totem
  if (t === 5 && elapsed >= 2700 && enemies.length < liveCap()) { // 0.16a: 45:00+ chargers come in pairs
    const last = enemies[enemies.length - 1];
    enemies.push(Object.assign({}, last, { x: last.x + randIn('spawn', -70, 70), y: last.y + randIn('spawn', -70, 70), cs: 0, cd: last.cd + 0.4 }));
  }
  if (t === GUARD_BREAKER.kind && elapsed >= GUARD_BREAKER.startSec && enemies.length < liveCap()) { // 0.19h: Guard-breakers spawn in pairs
    const last = enemies[enemies.length - 1], g = GUARD_BREAKER.pairGap;
    enemies.push(Object.assign({}, last, { x: last.x + randIn('spawn', -g, g), y: last.y + randIn('spawn', -g, g), cs: 0, cd: last.cd + 0.45 }));
  }
}

/* ========== 0.6: ENEMY PUSHBACK ========== */
// Enemies shove each other apart so they don't melt into one blob. To stay cheap on phones
// they're sorted into a grid of 48px cells and each enemy only checks the 3x3 cells around it,
// with at most SEP_MAX_CHECKS neighbours. Bigger enemies (more mass = radius squared) push
// smaller ones more. The boss is never pushed by normal enemies.
const SEP_CELL = 48;

// must be >= the biggest normal enemy diameter (Ogre = 44)
const SEP_STRENGTH = 0.5;

// how much of the overlap is fixed each frame (soft, no jitter)
const SEP_MAX_CHECKS = 14;

// neighbour cap per enemy per frame
const BODY_PUSH = 0.5;

// light push off the player's body
function separate() {
  const n = enemies.length;
  if (n < 1) return;
  sepGrid.clear();
  for (let i = 0; i < n; i++) {
    const e = enemies[i];
    if (e.boss) continue;
    e._cx = Math.floor(e.x / SEP_CELL); e._cy = Math.floor(e.y / SEP_CELL);
    const key = e._cx * 1e6 + e._cy;
    let b = sepGrid.get(key);
    if (!b) { b = []; sepGrid.set(key, b); }
    b.push(i);
  }
  for (let i = 0; i < n; i++) {
    const e = enemies[i];
    if (e.boss) continue;
    let checks = 0;
    for (let gx = -1; gx <= 1 && checks < SEP_MAX_CHECKS; gx++) {
      for (let gy = -1; gy <= 1 && checks < SEP_MAX_CHECKS; gy++) {
        const b = sepGrid.get((e._cx + gx) * 1e6 + (e._cy + gy));
        if (!b) continue;
        for (let q = 0; q < b.length; q++) {
          const j = b[q];
          if (j <= i) continue; // each pair once
          if (++checks > SEP_MAX_CHECKS) break;
          const o = enemies[j];
          let dx = o.x - e.x, dy = o.y - e.y;
          const min = e.r + o.r;
          const d2 = dx * dx + dy * dy;
          if (d2 >= min * min) continue;
          let d = Math.sqrt(d2);
          if (d < 0.01) { const a = rng() * 6.283; dx = Math.cos(a); dy = Math.sin(a); d = 1; }
          const push = (min - d) * SEP_STRENGTH / d;
          const me = e.r * e.r, mo = o.r * o.r, tot = me + mo;
          e.x -= dx * push * (mo / tot); e.y -= dy * push * (mo / tot); // bigger o = e moves more
          o.x += dx * push * (me / tot); o.y += dy * push * (me / tot);
        }
      }
    }
  }
  // boss: shoves everyone out of its body, doesn't budge itself
  if (boss) {
    for (const e of enemies) {
      if (e === boss) continue;
      const dx = e.x - boss.x, dy = e.y - boss.y, min = e.r + boss.r;
      if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
      const d = Math.hypot(dx, dy) || 1;
      if (d < min) { const k = (min - d) * 0.6 / d; e.x += dx * k; e.y += dy * k; }
    }
  }
  // light push so enemies sit at the edge of the player instead of on top of them.
  // They stay 3px inside touching distance, so contact damage still lands.
  for (const e of enemies) {
    const dx = e.x - player.x, dy = e.y - player.y, min = e.r + player.r - 3;
    if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
    const d = Math.hypot(dx, dy) || 1;
    if (d >= min) continue;
    const k = (min - d) * BODY_PUSH / d;
    if (e.boss) { player.x -= dx * k; player.y -= dy * k; } // can't walk through the boss
    else { e.x += dx * k; e.y += dy * k; }
  }
}

/* ========== 0.6: BOSS — KING BLACK DRAGON ========== */
const BOSS_EVERY = 300;

// first at 5:00, then every 5 minutes
const BOSS_WARN = 3;

// warning banner this many seconds before
const BOSS_R = 40, BOSS_SPEED = 24, BOSS_CONTACT = 45;

// contact = damage per second
const BOSS_ATK_GAP = [3.2, 4.4];

// seconds between attacks
const BREATH_HIT = 0.25;

const BREATH_WARN = 1.1, BREATH_FIRE = 0.45, BREATH_RANGE = 250, BREATH_HALF = 0.5, BREATH_DMG = 34;

const FB_COUNT = 5, FB_R = 36, FB_TIME = 1.3, FB_DMG = 22;

// rough single-target damage per second of the current build (used to size boss HP)
function estDps() {
  const S = STY[player.style];
  let d = player.damage * S.dmg * (1 + (sLvl(player.style) - 1) * 0.045);
  d *= 1 + critNow() * 1.4;
  return d / (S.rate * player.rm2);
}

function showBossBar(on) {
  $('bossBar').style.display = on ? 'block' : 'none';
  document.body.classList.toggle('bossOn', !!on);
}

function spawnBoss() {
  bossCount++;
  const n = bossCount;
  bossWarned = false;
  bossNext += BOSS_EVERY;
  // HP: at least 2600 (x1.6 per repeat), or 55x your build's estimated single-target damage per
  // second (+25% per repeat), whichever is bigger. estDps() ignores multishot/splash/specials/streaks,
  // so in practice a decent build needs ~30-60s.
  const hp = Math.round(Math.max(2600 * (1 + 0.6 * (n - 1)), estDps() * 55 * (1 + 0.25 * (n - 1))));
  const a = rand(0, Math.PI * 2);
  boss = {
    name: 'King Black Dragon', boss: true, n,
    x: player.x + Math.cos(a) * 300, y: player.y + Math.sin(a) * 300,
    hp, maxHp: hp, r: BOSS_R, speed: BOSS_SPEED,
    damage: BOSS_CONTACT * (1 + 0.25 * (n - 1)) * lateSteepMul(), dmgScale: (1 + 0.25 * (n - 1)) * lateSteepMul(),
    xp: 0, gold: 0, color: '#24212c', weak: null,
    hit: 0, slow: 0, dead: false,
    atk: null, atkT: 2.2, nextAtk: 'breath'
  };
  enemies.push(boss);
  showBossBar(true);
  shake = Math.max(shake, 0.5);
  sfx('boss');
  banner('🐉 King Black Dragon' + (n > 1 ? ' returns!' : '!'), 'Get out of the red zones. Dash through the fire.', 2.6, true);
}

function bossHitPlayer(d) {
  if (player.invuln > 0) return false;
  if (shieldBlock()) return true;
  let dmg = d * takenFrac();
  if (player.bloodShield > 0) { const abs = Math.min(player.bloodShield, dmg); player.bloodShield -= abs; dmg -= abs; }
  if (dmg > 0 && dmg < minSwingDmg()) dmg = minSwingDmg();
  player.hp -= dmg;
  if (dmg > 0 && RULE_BUILD.rules) ruleHit(); // 0.19b
  if (dmg > 0 && PV_BUILD.on) pvHit(); // 0.19b1 Vengeance
  sfx('hurt');
  shake = Math.max(shake, 0.3);
  splatAt(player.x + frand(-6, 6), player.y - 22, dmg, 'hurt');
  return true;
}

/* ========== 0.7c: ENEMY ATTACKS ========== */
// an enemy attack connects (bone, spell, swing or slam). Dash i-frames / Phoenix dodge it.
function enemyHitPlayer(d, src) {
  if (player.invuln > 0) return false;
  if (src && src._pierceBlock) {
    if (player.m.guard3 && player.shieldCd <= 0) {
      player.shieldCd = SHIELD_BLOCK_CD;
      floats.push({ x: player.x, y: player.y - 28, text: '💥 guard broken!', life: 0.9, vy: -38, color: '#00f0d4' });
    }
  } else {
    if (shieldBlock()) return false;
    if (player.fusion && optCall('fusion', () => fusBlock(), false)) return false; // 0.18d Sword & Board
  }
  player._slayerTaken = slayerTakenMul(src);
  let dmg = d * takenFrac();
  player._slayerTaken = 0;
  if (player.bloodShield > 0) { const abs = Math.min(player.bloodShield, dmg); player.bloodShield -= abs; dmg -= abs; }
  if (dmg > 0 && dmg < minSwingDmg()) dmg = minSwingDmg();
  player.hp -= dmg;
  if (dmg > 0 && RULE_BUILD.rules) ruleHit(); // 0.19b
  if (dmg > 0 && PV_BUILD.on) pvHit(); // 0.19b1 Vengeance
  sfx('hurt');
  player.invuln = Math.max(player.invuln, HIT_MERCY);
  shake = Math.max(shake, 0.22);
  splatAt(player.x + frand(-6, 6), player.y - 22, dmg, 'hurt');
  return true;
}

// is a world point on screen (m = extra margin)? Enemies only start attacks you can see.
function onScreen(x, y, m) { return Math.abs(x - player.x) < W / 2 + m && Math.abs(y - player.y) < H / 2 + m; }

// radius of an enemy's danger zone (centre to edge) for melee and slam
function atkZone(e) { return e.ak === 'slam' ? e.reach : e.r + e.reach; }

// runs every frame for each normal enemy. Returns how it moves: 1 walk in, 0 hold, -0.6 back off.
function enemyAttack(e, ed, dt) {
  if (e.ak === 'charge' || e.ak === 'marks' || e.ak === 'obor' || e.ak === 'gbreak') return newEnemyAttack(e, ed, dt); // 0.16a + 0.19h
  if (player.stealth > 0 && !e.boss) { // 0.11a: lost sight during Shadow Step
    if (e.windup > 0) e.windup = 0;
    e.cd = Math.max(e.cd, 0.2);
    return 1;
  }
  if (e.slamT > 0) e.slamT -= dt;
  if (e.windup > 0) {
    e.windup -= dt * (player.m.ice3 && (e.slow > 0 || e.chill > 0 || (player.m.ma_sig2a && e.bindT > elapsed)) ? 0.65 : 1); // 0.8a Numbing frost (0.19b2: bound too)
    if (e.windup <= 0) finishEnemyAttack(e);
    return 0; // feet planted during the wind-up
  }
  e.cd -= dt;
  if (e.ak === 'bone' || e.ak === 'magic') {
    e.losT -= dt;
    if (e.losT <= 0) { // line of sight, rechecked 4x a second (obstacles block throws)
      e.losT = 0.25;
      e.los = ed < e.reach + 60 && !segHitsSolid(e.x, e.y, player.x, player.y, e.ak === 'magic' ? ORB_R : BONE_R);
    }
    if (e.cd <= 0 && e.los && ed < e.reach && rangedBusy < (boss ? 1 : RANGED_CAP) && rangedClock <= 0 && onScreen(e.x, e.y, -10)) { e.windup = e.windT = e.wind; rangedBusy++; rangedClock = boss ? RANGED_GAP * 2 : RANGED_GAP; return 0; } // 0.7c: during a boss fight the crowd throws half as often
    if (ed < e.keep * 0.65) return -0.6;   // too close: back away
    if (ed < e.keep && e.los) return 0;    // good spot with a clear shot: hold
    return 1;
  }
  if (e.cd <= 0 && ed < atkZone(e) + player.r * 0.5 - 4 && onScreen(e.x, e.y, 0)) { e.windup = e.windT = e.wind; return 0; }
  return 1;
}

function finishEnemyAttack(e) {
  e.windup = 0;
  e.cd = e.rate * rand(0.85, 1.15);
  if (e._tgt && e._tgt.hp > 0 && e._tgt !== player && (e._tgt.col || e._tgt.name) && thralls.includes(e._tgt)) {
    const td = Math.hypot(e._tgt.x - e.x, e._tgt.y - e.y);
    const reach = (e.ak === 'slam' ? e.reach : atkZone(e)) + e._tgt.r;
    if (td < reach + 8) {
      e._tgt.hp -= e.dmg || e.damage || 8;
      if (e.ak === 'melee') e.swing = 0.16;
      return;
    }
  }
  const dx = player.x - e.x, dy = player.y - e.y, d = Math.hypot(dx, dy) || 1;
  if (e.ak === 'melee') {
    e.swing = 0.16;
    if (d < atkZone(e) + player.r * 0.5) { if (!enemyHitPlayer(e.dmg, e) && player.invuln > HIT_MERCY) dodged(); }
    else if (d < atkZone(e) + 60) dodged(); // 0.8a Evasion: a swing within 60px missed
  } else if (e.ak === 'slam') {
    e.slamT = SLAM_WAVE;
    if (onScreen(e.x, e.y, 0)) shake = Math.max(shake, 0.25);
    if (d < e.reach + player.r * 0.5) { if (!enemyHitPlayer(e.dmg, e) && player.invuln > HIT_MERCY) dodged(); }
    else if (d < e.reach + 60) dodged();
  } else {
    const magic = e.ak === 'magic', sp = magic ? ORB_SPEED : BONE_SPEED;
    bolts.push({ kind: e.ak, x: e.x + dx / d * (e.r + 4), y: e.y + dy / d * (e.r + 4), vx: dx / d * sp, vy: dy / d * sp,
      r: magic ? ORB_R : BONE_R, life: magic ? ORB_LIFE : BONE_LIFE, dmg: e.dmg, spin: 0 });
  }
}

function updateBolts(dt) {
  for (const b of bolts) {
    b.life -= dt;
    if (b.kind === 'magic') { // home in, but turn at most ORB_TURN radians a second
      const want = Math.atan2(player.y - b.y, player.x - b.x), cur = Math.atan2(b.vy, b.vx);
      let da = want - cur;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      const a = cur + Math.max(-ORB_TURN * dt, Math.min(ORB_TURN * dt, da));
      b.vx = Math.cos(a) * ORB_SPEED; b.vy = Math.sin(a) * ORB_SPEED;
    }
    b.x += b.vx * dt; b.y += b.vy * dt; b.spin += dt * 14;
    const pd = Math.hypot(player.x - b.x, player.y - b.y); // 0.8a: closest pass, for Evasion
    if (!(b.near <= pd)) b.near = pd;
    const col = b.kind === 'magic' ? ATK_COL.magic : ATK_COL.bone;
    if (hitsSolid(b.x, b.y, b.r)) { // obstacles soak up enemy shots
      b.life = 0; b.wall = true;
      for (let i = 0; i < 4; i++) particles.push({ x: b.x, y: b.y, vx: frand(-60, 60), vy: frand(-60, 60), life: 0.25, color: col, size: 3 });
      continue;
    }
    if (Math.hypot(player.x - b.x, player.y - b.y) < player.r * 0.8 + b.r) {
      b.life = 0; b.done = true; // a dash (or Phoenix) through it makes it fizzle harmlessly
      if (!enemyHitPlayer(b.dmg) && player.invuln > HIT_MERCY) dodged(); // 0.8a: dashed through it
      for (let i = 0; i < 5; i++) particles.push({ x: b.x, y: b.y, vx: frand(-70, 70), vy: frand(-70, 70), life: 0.3, color: col, size: 3 });
    }
  }
  // 0.8a Evasion: a shot that flew out (not into a wall) after passing within 40px of you
  for (const b of bolts) if (b.life <= 0 && !b.done && !b.wall && b.near < player.r * 0.8 + b.r + 40) dodged();
  if (bolts.length) bolts = bolts.filter(b => b.life > 0);
}

function updateBoss(dt) {
  // schedule: warning 3s ahead, then the dragon lands (never two at once)
  if (!boss) {
    if (eventFight) {
      // 0.11c: the dragon waits; remaining time is added back in endPenanceFight.
    } else if (!bossWarned && elapsed >= bossNext - BOSS_WARN) {
      bossWarned = true; bossWarnAt = elapsed;
      eventInvite = null; // a waiting horn yields; an active swarm is already deferred above
      if (EVENTS19E) ev19eOnBossWarn();
      banner('⚠ The ground trembles…', 'Something enormous is coming.', BOSS_WARN, true);
      sfx('boss');
      shake = Math.max(shake, 0.35);
    }
    if (bossWarned && elapsed >= Math.max(bossNext, bossWarnAt + BOSS_WARN)) spawnBoss();
    if (bossWarned) shake = Math.max(shake, 0.08); // ground keeps rumbling during the warning
  }

  // fireballs fly for FB_TIME, then explode on their marked circle
  for (const f of fireballs) {
    f.t -= dt;
    if (f.t <= 0) {
      f.done = true;
      if (f.blocked) floats.push({ x: f.tx, y: f.ty - 14, text: 'blocked', life: 0.7, vy: -30, color: '#ffd9a0' }); // 0.7b
      else if (Math.hypot(player.x - f.tx, player.y - f.ty) < FB_R + player.r * 0.5) bossHitPlayer(FB_DMG * f.s);
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * 6.283, v = frand(40, 140);
        particles.push({ x: f.tx, y: f.ty, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.45,
          color: Math.random() < 0.5 ? '#ff6a2a' : '#ffd24a', size: 4 });
      }
    }
  }
  if (fireballs.length) { if (fireballs.some(f => f.done)) sfx('fire'); fireballs = fireballs.filter(f => !f.done); }

  if (!boss) return;
  const b = boss;
  if (!b.atk) {
    b.atkT -= dt;
    if (b.atkT <= 0) {
      if (b.nextAtk === 'breath') {
        // lock the cone toward where the player is NOW, so moving/dashing gets you out
        b.atk = { type: 'breath', phase: 'warn', t: BREATH_WARN,
          ang: Math.atan2(player.y - b.y, player.x - b.x), hit: false };
        b.nextAtk = 'volley';
      } else {
        // 5 fireballs: one on you, four around you
        for (let i = 0; i < FB_COUNT; i++) {
          const a = rand(0, 6.283), r = i === 0 ? 0 : rand(70, 140);
          const fb = { sx: b.x, sy: b.y - b.r * 0.4, tx: player.x + Math.cos(a) * r, ty: player.y + Math.sin(a) * r,
            t: FB_TIME + i * 0.12, T: FB_TIME + i * 0.12, s: b.dmgScale };
          // 0.7b: fireballs fly from the dragon; a rock/stump/shrine in the way takes the hit (hide behind one!)
          // only cover near where it lands counts (a rock far away doesn't eat the volley)
          const hitP = segHitsSolid(b.x, b.y, fb.tx, fb.ty, 2);
          if (hitP && Math.hypot(fb.tx - hitP.x, fb.ty - hitP.y) <= FB_COVER) { fb.tx = hitP.x; fb.ty = hitP.y; fb.blocked = true; }
          fireballs.push(fb);
        }
        b.nextAtk = 'breath';
        b.atkT = rand(BOSS_ATK_GAP[0], BOSS_ATK_GAP[1]);
      }
    }
  } else if (b.atk.type === 'breath') {
    const a = b.atk;
    a.t -= dt;
    if (a.phase === 'warn' && a.t <= 0) {
      a.phase = 'fire'; a.t = BREATH_FIRE;
      sfx('fire');
      shake = Math.max(shake, 0.25);
    }
    if (a.phase === 'fire') {
      // flames along the cone
      for (let i = 0; i < 5; i++) {
        const ang = a.ang + frand(-BREATH_HALF, BREATH_HALF), v = frand(200, 420);
        particles.push({ x: b.x + Math.cos(ang) * b.r, y: b.y + Math.sin(ang) * b.r,
          vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, life: 0.5,
          color: Math.random() < 0.5 ? '#ff5a1e' : '#ffc23a', size: 5 });
      }
      // the flame front only burns during the first BREATH_HIT seconds, so a dash's i-frames (0.28s) fully cover it
      // 0.6: being invulnerable (dash i-frames) at any moment while the flame front passes counts as a dodge
      if (!a.hit && BREATH_FIRE - a.t <= BREATH_HIT && inBreath(b, a)) a.hit = player.invuln > 0 ? true : bossHitPlayer(BREATH_DMG * b.dmgScale);
      if (a.t <= 0) { b.atk = null; b.atkT = rand(BOSS_ATK_GAP[0], BOSS_ATK_GAP[1]); }
    }
  }
}

function inBreath(b, a) {
  const dx = player.x - b.x, dy = player.y - b.y, d = Math.hypot(dx, dy);
  if (d > BREATH_RANGE + player.r) return false;
  if (d < b.r + player.r) return true;
  let diff = Math.atan2(dy, dx) - a.ang;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  return Math.abs(diff) < BREATH_HALF + Math.asin(Math.min(1, player.r / d));
}

function bossDefeated(e) {
  boss = null;
  fireballs = [];
  bossesSlain++;
  showBossBar(false);
  shake = 0.9;
  sfx('boss');
  // big coin stack + lots of XP, sprayed as glowing orbs around the body
  const coins = Math.round((150 + elapsed / 2) * coinMul()); // 0.10a
  const xp = Math.round(player.next * 1.6);
  const N = 12;
  let leftG = coins, leftX = xp;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 6.283, r = rand(20, 55);
    const g = (i === N - 1) ? leftG : Math.round(coins / N);
    const xpv = xp / N;
    leftG -= g;
    orbs.push({ x: e.x + Math.cos(a) * r, y: e.y + Math.sin(a) * r, xp: xpv, gold: toGold(g), r: 9, elite: true });
  }
  // 0.9c: royal chest is immediate; no ground-chest cap or expiry.
  dropChest(e.x, e.y, true); // 0.9c: immediate royal reward, walkable ground
  const takeHome = dropTakeHome(e.x, e.y); // 0.19e5: marked unique the player can wear this run and stash on extract
  if (bossesSlain === 1) spawnExtractShrine(e.x, e.y);
  for (let i = 0; i < 60; i++) {
    const a = Math.random() * 6.283, v = frand(60, 260);
    particles.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6 + Math.random() * 0.5,
      color: i % 3 === 0 ? '#ffd24a' : (i % 3 === 1 ? '#ff5a2a' : '#3a3446'), size: 5 });
  }
  if (EVENTS19E) ev19eOnBossDefeat();
  const th = takeHome && itemDef(takeHome.id);
  banner('🐉 King Black Dragon defeated!', '+' + coins + ' coins · +' + xp + ' XP · a royal chest dropped!' + (th ? ' · take-home ' + th.icon + ' ' + th.n : ''), 3.5);
}

function drawBoss(e) {
  const flap = Math.sin(elapsed * 3) * 8;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 0.9, e.r * 1.4, e.r * 0.45, 0, 0, 7); ctx.fill();
  // wings
  ctx.fillStyle = e.hit > 0 ? '#5a5466' : '#15131b';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(e.x + s * e.r * 0.4, e.y - e.r * 0.3);
    ctx.lineTo(e.x + s * e.r * 1.75, e.y - e.r * 0.95 + flap);
    ctx.lineTo(e.x + s * e.r * 1.5, e.y + e.r * 0.15 + flap * 0.5);
    ctx.lineTo(e.x + s * e.r * 0.8, e.y + e.r * 0.45);
    ctx.closePath(); ctx.fill();
  }
  // body
  ctx.fillStyle = e.hit > 0 ? '#fff' : e.color;
  ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#4a3f58'; ctx.lineWidth = 3; ctx.stroke();
  // three horns (it's the KBD)
  ctx.fillStyle = '#9a92a8';
  for (const hx of [-0.55, 0, 0.55]) {
    ctx.beginPath();
    ctx.moveTo(e.x + hx * e.r - 6, e.y - e.r * 0.75);
    ctx.lineTo(e.x + hx * e.r * 1.2, e.y - e.r * 1.35);
    ctx.lineTo(e.x + hx * e.r + 6, e.y - e.r * 0.75);
    ctx.closePath(); ctx.fill();
  }
  // glowing red eyes
  const charging = e.atk && e.atk.type === 'breath';
  const glow = 0.35 + 0.25 * Math.sin(elapsed * 6) + (charging ? 0.3 : 0);
  for (const s of [-1, 1]) {
    ctx.fillStyle = 'rgba(255,40,20,' + glow + ')';
    ctx.beginPath(); ctx.arc(e.x + s * 13, e.y - 8, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff3a22';
    ctx.beginPath(); ctx.arc(e.x + s * 13, e.y - 8, 4.5, 0, 7); ctx.fill();
  }
  // mouth glows while charging breath
  if (charging) {
    ctx.fillStyle = 'rgba(255,140,40,' + (0.5 + 0.4 * Math.sin(elapsed * 20)) + ')';
    ctx.beginPath(); ctx.arc(e.x + Math.cos(e.atk.ang) * e.r * 0.7, e.y + Math.sin(e.atk.ang) * e.r * 0.7, 9, 0, 7); ctx.fill();
  }
}

// ground warnings for the boss (drawn under everyone)
function drawBossWarnings() {
  if (boss && boss.atk && boss.atk.type === 'breath') {
    const a = boss.atk;
    const warn = a.phase === 'warn';
    const p = warn ? clamp01(1 - a.t / BREATH_WARN) : 1;
    ctx.fillStyle = warn ? 'rgba(255,50,30,' + (0.12 + 0.22 * p) + ')' : 'rgba(255,110,30,0.45)';
    ctx.beginPath(); ctx.moveTo(boss.x, boss.y);
    ctx.arc(boss.x, boss.y, BREATH_RANGE, a.ang - BREATH_HALF, a.ang + BREATH_HALF);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ff4a2a'; ctx.lineWidth = 2; ctx.stroke();
    if (warn) { // inner sweep shows when it fires
      ctx.fillStyle = 'rgba(255,60,30,0.25)';
      ctx.beginPath(); ctx.moveTo(boss.x, boss.y);
      ctx.arc(boss.x, boss.y, BREATH_RANGE * p, a.ang - BREATH_HALF, a.ang + BREATH_HALF);
      ctx.closePath(); ctx.fill();
    }
  }
  for (const f of fireballs) {
    const p = clamp01(1 - f.t / (f.T > 0 ? f.T : 1));
    if (f.blocked) { // 0.7b: this one will hit an obstacle, so only a small marker
      ctx.strokeStyle = 'rgba(255,180,80,' + (0.3 + 0.5 * p) + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(f.tx, f.ty, 10, 0, 7); ctx.stroke();
      continue;
    }
    ctx.fillStyle = 'rgba(255,50,30,' + (0.1 + 0.25 * p) + ')';
    ctx.beginPath(); ctx.arc(f.tx, f.ty, FB_R, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ff4a2a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(f.tx, f.ty, FB_R * p, 0, 7); ctx.stroke();
  }
}

// 0.7c: telegraphs. top=false: ground layer (under sprites). top=true: marks/aim lines/shockwaves.
function drawEnemyTelegraphs(top) {
  for (const e of enemies) {
    if (e.boss || !e.ak) continue;
    if (!top && e.kind === 4) { // cultist: faint blue aura so it reads apart from skeletons
      ctx.fillStyle = 'rgba(110,140,255,0.22)';
      ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 0.6, e.r * 1.6, e.r * 0.75, 0, 0, 7); ctx.fill();
    }
    if (top && e.slamT > 0) { // shockwave ring racing out to the edge of the slam
      const q = clamp01(1 - e.slamT / SLAM_WAVE);
      ctx.strokeStyle = 'rgba(255,190,110,' + (0.9 * (1 - q)) + ')';
      ctx.lineWidth = 5 * (1 - q) + 1.5;
      ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 0.5, e.reach * (0.35 + 0.75 * q), e.reach * (0.35 + 0.75 * q) * 0.72, 0, 0, 7); ctx.stroke();
    }
    if (!(e.windup > 0)) continue;
    const p = clamp01(1 - e.windup / (e.windT > 0 ? e.windT : 1)), col = ATK_COL[e.ak];
    if (!top) {
      if (e.ak === 'slam') { // ground zone that fills up; when it's full, it hits
        ctx.fillStyle = 'rgba(255,110,40,' + (0.12 + 0.1 * p) + ')';
        ctx.beginPath(); ctx.arc(e.x, e.y, e.reach, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,90,30,0.28)';
        ctx.beginPath(); ctx.arc(e.x, e.y, e.reach * p, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(255,140,60,0.85)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.reach, 0, 7); ctx.stroke();
      } else { // growing ring; for melee it ends exactly at the edge of the swing
        const r1 = e.ak === 'melee' ? atkZone(e) : e.r + 16, r0 = e.r + 3;
        if (e.ak === 'melee') {
          ctx.strokeStyle = 'rgba(255,90,60,0.35)'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(e.x, e.y, r1, 0, 7); ctx.stroke();
        }
        ctx.globalAlpha = 0.45 + 0.5 * p;
        ctx.strokeStyle = col; ctx.lineWidth = 2 + 2.5 * p;
        ctx.beginPath(); ctx.arc(e.x, e.y, r0 + (r1 - r0) * p, 0, 7); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      continue;
    }
    if (e.ak === 'bone' || e.ak === 'magic') { // aim line toward you
      const dx = player.x - e.x, dy = player.y - e.y, d = Math.hypot(dx, dy) || 1, L = Math.min(d, 46 + 60 * p);
      ctx.strokeStyle = col; ctx.globalAlpha = 0.25 + 0.45 * p; ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(e.x + dx / d * (e.r + 4), e.y + dy / d * (e.r + 4)); ctx.lineTo(e.x + dx / d * L, e.y + dy / d * L); ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
    // coloured mark over its head: a diamond that swells as the attack gets close
    const hy = e.y - e.r * 1.55 - 16, s = 4 + 3 * p;
    ctx.fillStyle = col; ctx.strokeStyle = '#1a1410'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(e.x, hy - s * 1.3); ctx.lineTo(e.x + s, hy); ctx.lineTo(e.x, hy + s * 1.3); ctx.lineTo(e.x - s, hy); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
}

function drawBolts() {
  for (const b of bolts) {
    if (b.kind === 'magic') { // glowing spell orb (two circles instead of shadowBlur: cheaper on phones)
      ctx.fillStyle = 'rgba(110,150,255,0.3)';
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 2, 0, 7); ctx.fill();
      ctx.fillStyle = ATK_COL.magic;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
      ctx.fillStyle = '#eef4ff';
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.45, 0, 7); ctx.fill();
    } else { // spinning bone
      const c = Math.cos(b.spin) * 7, s = Math.sin(b.spin) * 7;
      ctx.strokeStyle = '#2a2218'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(b.x - c, b.y - s); ctx.lineTo(b.x + c, b.y + s); ctx.stroke();
      ctx.strokeStyle = ATK_COL.bone; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(b.x - c, b.y - s); ctx.lineTo(b.x + c, b.y + s); ctx.stroke();
    }
  }
}

function drawFireballs() {
  for (const f of fireballs) {
    const p = clamp01(1 - f.t / (f.T > 0 ? f.T : 1));
    const x = f.sx + (f.tx - f.sx) * p, y = f.sy + (f.ty - f.sy) * p - Math.sin(p * Math.PI) * 90;
    ctx.fillStyle = '#ff6a2a'; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe07a'; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill();
  }
}

// 0.6: arrow at the screen edge pointing at something off-screen (chests gold, boss red)
function edgeArrow(sx2, sy2, fill, stroke, alpha, size) {
  if (sx2 > 0 && sx2 < W && sy2 > 0 && sy2 < H) return;
  const ang = Math.atan2(sy2 - H / 2, sx2 - W / 2);
  const m = 26;
  const k = Math.min((W / 2 - m) / Math.abs(Math.cos(ang) || 1e-6), (H / 2 - m) / Math.abs(Math.sin(ang) || 1e-6));
  const ax = W / 2 + Math.cos(ang) * k, ay = H / 2 + Math.sin(ang) * k;
  ctx.save();
  ctx.translate(ax, ay); ctx.rotate(ang); ctx.scale(size, size);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

// 0.19h: Ironjaw Guard-breaker — data-driven post-10:00 anti-kite / anti-block pair enemy
const GUARD_BREAKER = {
  kind: 7,
  name: 'Ironjaw Guard-breaker',
  startSec: 600,
  bands: [[600, 0.04], [900, 0.06], [1200, 0.11], [1500, 0.16]],
  pairGap: 68,
  hp: 275,
  speed: 250,
  damage: 10,
  dmg: 26,
  r: 17,
  xp: 48,
  gold: 9,
  color: '#00e5c8',
  tint: '#00f0d4',
  spriteScale: 3.3,
  weak: 'melee',
  kbMul: 0.1,
  reach: 200,
  minDist: 40,
  wind: 0.5,
  lane: 225,
  width: 32,
  lungeSpeed: 650,
  mul: 2.0,
  wound: 3.5,
  rate: 2.8,
  dizzy: 0.9,
  maxActive: 4
};

// time-banded share of normal spawns taken by each new kind: [fromSec, chance]
const NEW_SPAWNS = [
  { kind: 5, bands: [[360, 0.06], [600, 0.10], [1200, 0.12]] },  // Charger from 6:00
  { kind: 6, bands: [[540, 0.05], [600, 0.08], [1200, 0.10]] },  // Dark Wizard from 9:00
  { kind: GUARD_BREAKER.kind, bands: GUARD_BREAKER.bands }       // 0.19h: Guard-breaker from 10:00 (0 before 600s)
];

function newSpawnKind(t) {
  if (elapsed < 360 || t === 3) return t;          // before 6:00 or an elite roll: unchanged
  const r = rngNext('spawn');
  let acc = 0;
  for (const s of NEW_SPAWNS) {
    let w = 0;
    for (const b of s.bands) if (elapsed >= b[0]) w = b[1];
    acc += w * specialShareMul(); // 0.18b: Charger + Wizard share 22% -> 40% after 20:00
    if (r < acc) return s.kind;
  }
  return t;
}

const CHARGE = { lane: 260, width: 26, wind: 0.8, wind2: 0.6, speed: 600, dizzy: 1.2, mul: 2.2, maxActive: 6 };

const MARKS = { r: 34, fill: 1.0, maxSets: 4, maxSetsLate: 6, blinkAt: 90, blink: 120 };

var wizMarks = [], miniFx = [], miniQueue = [], miniSeen = {}, miniTrophies = 0, miniKills = 0;

var miniNextAt = 450, miniSlot = 0, miniWaveN = 1, miniBusy = 0, miniHintSeen = {};

function lateTier() { return elapsed >= 2700 ? 2 : elapsed >= 1800 ? 1 : 0; }

// 0: <30:00, 1: 30-45, 2: 45:00+
function chargersActive() { let n = 0; for (const e of enemies) if (e.hp > 0 && e.ak === 'charge' && (e.cs === 1 || e.cs === 2)) n++; return n; }

function guardBreakersActive() { let n = 0; for (const e of enemies) if (e.hp > 0 && e.ak === 'gbreak' && (e.cs === 1 || e.cs === 2)) n++; return n; }

function markSets() { let n = 0; for (const m of wizMarks) if (m.lead) n++; return n; }

function newEnemyAttack(e, ed, dt) {
  if (player.stealth > 0) { if (e.cs === 1) e.cs = 0; if (e.ms === 1) e.ms = 0; e.cd = Math.max(e.cd, 0.4); return 1; }
  if (e.ak === 'charge') return chargerAct(e, ed, dt);
  if (e.ak === 'gbreak') return guardBreakerAct(e, ed, dt);
  if (e.ak === 'marks') return wizardAct(e, ed, dt);
  if (e.ak === 'obor') return oborAct(e, ed, dt);
  return 1;
}

// ---- Hobgoblin Charger: stops, red lane fills 0.8s, dashes 3x speed down it, then dizzy (+25% damage taken)
function chargerAct(e, ed, dt) {
  e.cs = e.cs || 0;
  if (e.dizzy > 0) { e.dizzy -= dt; return 0; }
  if (e.cs === 1) { // telegraph
    e.ct -= dt;
    if (e.ct <= 0) { e.cs = 2; e.dashLeft = e.laneL; e.dashHit = false; }
    return 0;
  }
  if (e.cs === 2) { // dash
    if (e.freezeT > 0 || e.root > 0) { e.cs = 0; e.dizzy = CHARGE.dizzy; e.cd = e.rate; return 0; }
    const step = Math.min(e.dashLeft, CHARGE.speed * dt);
    const nx = e.x + e.lx2 * step, ny = e.y + e.ly2 * step;
    if (hitsSolid(nx, ny, e.r * 0.6)) e.dashLeft = 0; else { e.x = nx; e.y = ny; e.dashLeft -= step; }
    if (!e.dashHit && Math.hypot(player.x - e.x, player.y - e.y) < e.r + player.r) {
      e.dashHit = true;
      if (!enemyHitPlayer(Math.round(e.dmg * CHARGE.mul), e) && player.invuln > HIT_MERCY) dodged();
    }
    if (e.dashLeft <= 0) {
      if (lateTier() >= 1 && !e.chained) { // 30:00+: chains a second, re-aimed dash
        e.chained = true; startCharge(e, CHARGE.wind2);
      } else { e.cs = 0; e.chained = false; e.dizzy = CHARGE.dizzy; e.cd = e.rate * rand(0.85, 1.15); }
    }
    return 0;
  }
  e.cd -= dt;
  if (e.cd <= 0 && ed > 110 && ed < e.reach && onScreen(e.x, e.y, -10) && chargersActive() < CHARGE.maxActive) { startCharge(e, CHARGE.wind); return 0; }
  return 1;
}

function startCharge(e, wind) {
  const dx = player.x - e.x, dy = player.y - e.y, d = Math.hypot(dx, dy) || 1;
  e.lx2 = dx / d; e.ly2 = dy / d;
  e.laneL = CHARGE.lane * (1 + 0.10 * Math.max(0, Math.floor((elapsed - 1800) / 900) + (elapsed >= 1800 ? 1 : 0)));
  e.cs = 1; e.ct = e.cT = wind; e.dashHit = false;
}

// ---- 0.19h Ironjaw Guard-breaker: fast approach, 0.5s cyan-gold lunge telegraph (on-screen only), lunge pierces/breaks Shield block
function guardBreakerAct(e, ed, dt) {
  e.cs = e.cs || 0;
  if (e.dizzy > 0) { e.dizzy -= dt; return 0; }
  if (e.cs === 1) {
    e.ct -= dt;
    if (e.ct <= 0) { e.cs = 2; e.dashLeft = e.laneL; e.dashHit = false; }
    return 0;
  }
  if (e.cs === 2) {
    if (e.freezeT > 0 || e.root > 0) { e.cs = 0; e.dizzy = GUARD_BREAKER.dizzy; e.cd = e.rate; return 0; }
    const step = Math.min(e.dashLeft, GUARD_BREAKER.lungeSpeed * dt);
    const nx = e.x + e.lx2 * step, ny = e.y + e.ly2 * step;
    if (hitsSolid(nx, ny, e.r * 0.6)) e.dashLeft = 0; else { e.x = nx; e.y = ny; e.dashLeft -= step; }
    if (!e.dashHit && Math.hypot(player.x - e.x, player.y - e.y) < e.r + player.r + 4) {
      e.dashHit = true;
      e._pierceBlock = true;
      const hit = enemyHitPlayer(Math.round(e.dmg * GUARD_BREAKER.mul), e);
      e._pierceBlock = false;
      if (hit && GUARD_BREAKER.wound > 0) player.woundT = Math.max(player.woundT || 0, GUARD_BREAKER.wound);
      if (!hit && player.invuln > HIT_MERCY) dodged();
    }
    if (e.dashLeft <= 0) { e.cs = 0; e.dizzy = GUARD_BREAKER.dizzy; e.cd = e.rate * rand(0.85, 1.15); }
    return 0;
  }
  e.cd -= dt;
  if (e.cd <= 0 && ed >= GUARD_BREAKER.minDist && ed < e.reach && onScreen(e.x, e.y, -e.r - 4) && guardBreakersActive() < GUARD_BREAKER.maxActive) {
    startGuardBreakerLunge(e);
    return 0;
  }
  return 1;
}

function startGuardBreakerLunge(e) {
  const dx = player.x - e.x, dy = player.y - e.y, d = Math.hypot(dx, dy) || 1;
  e.lx2 = dx / d; e.ly2 = dy / d;
  e.laneL = GUARD_BREAKER.lane;
  e.cs = 1; e.ct = e.cT = GUARD_BREAKER.wind; e.dashHit = false;
}

// ---- Dark Wizard: holds ~220px, drops purple ground marks on/around you that burst after 1.0s; blinks away if rushed
function wizardAct(e, ed, dt) {
  e.cd -= dt; e.blinkCd = (e.blinkCd || 0) - dt;
  if (ed < MARKS.blinkAt && e.blinkCd <= 0) { // blink 120px away from you
    const dx = e.x - player.x, dy = e.y - player.y, d = Math.hypot(dx, dy) || 1;
    for (let k = 0; k < 6; k++) {
      const a = Math.atan2(dy, dx) + (k ? rand(-1.2, 1.2) : 0);
      const nx = e.x + Math.cos(a) * MARKS.blink, ny = e.y + Math.sin(a) * MARKS.blink;
      if (!hitsSolid(nx, ny, e.r)) {
        for (let i = 0; i < 8; i++) particles.push({ x: e.x, y: e.y, vx: frand(-80, 80), vy: frand(-80, 80), life: 0.3, color: '#b77aff', size: 3 });
        e.x = nx; e.y = ny; break;
      }
    }
    e.blinkCd = 3.5;
  }
  const cap = lateTier() >= 2 ? MARKS.maxSetsLate : MARKS.maxSets;
  if (e.cd <= 0 && ed < e.reach && onScreen(e.x, e.y, -10) && markSets() < cap) castMarks(e);
  if (ed < e.keep * 0.65) return -0.6;
  if (ed < e.keep) return 0;
  return 1;
}

function castMarks(e) {
  e.cd = e.rate * rand(0.85, 1.15);
  const n = 3 + lateTier();              // 3 / 4 (30:00+) / 5 (45:00+)
  const mvx = joystick.active ? joystick.x : 0, mvy = joystick.active ? joystick.y : 0;
  const mm = Math.hypot(mvx, mvy);
  const dmg = Math.max(1, Math.round(e.dmg));
  for (let i = 0; i < n; i++) {
    let x = player.x, y = player.y;
    if (lateTier() >= 1 && mm > 0.2) { // 30:00+: a short line laid ahead of where you are walking
      x += mvx / mm * (i * 52); y += mvy / mm * (i * 52);
    } else if (i > 0) {
      const a = (i / (n - 1)) * 6.283 + rand(-0.3, 0.3), r = rand(55, 75);
      x += Math.cos(a) * r; y += Math.sin(a) * r;
    }
    wizMarks.push({ x, y, r: MARKS.r, t: MARKS.fill + i * 0.12, T: MARKS.fill + i * 0.12, dmg, lead: i === 0 });
  }
  for (let i = 0; i < 6; i++) particles.push({ x: e.x, y: e.y - e.r, vx: frand(-40, 40), vy: frand(-90, -30), life: 0.35, color: '#b77aff', size: 3 });
}

function updateMarks(dt) {
  let w = 0;
  for (let i = 0; i < wizMarks.length; i++) {
    const m = wizMarks[i];
    m.t -= dt;
    if (m.t <= 0) {
      if (playing && Math.hypot(player.x - m.x, player.y - m.y) < m.r + player.r * 0.5) {
        if (!enemyHitPlayer(m.dmg) && player.invuln > HIT_MERCY) dodged();
      }
      for (let k = 0; k < 6; k++) particles.push({ x: m.x, y: m.y, vx: frand(-90, 90), vy: frand(-90, 90), life: 0.3, color: '#c58cff', size: 3 });
      continue;
    }
    wizMarks[w++] = m;
  }
  wizMarks.length = w;
}

// ---- Mini bosses. Data-driven so 0.16b/c can add Bryophyta, Chaos Fanatic, Giant Mole.
const MINI_DEFS = {
  obor: { id: 'obor', name: 'Obor', hint: 'Step out of the club cone and the cracking ground.', color: '#8a5a3a', r: 34, speed: 30,
    hpBase: 1500, k: 20, touch: 10, slam: 26, crack: 22, coneR: 135, coneHalf: 1.05, coneWind: 0.9, crackWind: 0.8, rate: 2.6 }
};

const MINI_SLOTS = [450, 750, 1050, 1350];

// 7:30 / 12:30 / 17:30 / 22:30 (solo); empty debut slots reuse a known type
const MINI_DEBUT_ORDER = ['obor'];

// 0.16a: Obor only
const MINI_WAVES = [ // from 25:00: how many per wave and how often
  { from: 1500, n: 2, every: 210 }, { from: 2100, n: 3, every: 180 }, { from: 2700, n: 4, every: 150 }, { from: 3300, n: 5, every: 120 }
];

const MINI_FIRST_WAVE = 1560, MINI_MAX = 5, MINI_STAGGER = 3, MINI_WARN = 3, MINI_EXTRACT_BLOCK = 260;

const MINI_GROUP_MUL = [1, 1, 0.8, 0.7, 0.65, 0.6];

function miniBand(t) { let b = null; for (const w of MINI_WAVES) if (t >= w.from) b = w; return b; }

function miniAlive() { let n = 0; for (const e of enemies) if (e.mini && e.hp > 0 && !e.dead) n++; return n; }

function miniNear(r) { for (const e of enemies) if (e.mini && e.hp > 0 && !e.dead && Math.hypot(e.x - player.x, e.y - player.y) < r) return true; return false; }

function miniBudget() { return elapsed >= 2700 ? 3 : 2; }

function avoidDragon(t) { // never within 45s of a dragon spawn; if close, come 60s after that dragon
  const near = Math.round(t / BOSS_EVERY) * BOSS_EVERY;
  return (near > 0 && Math.abs(t - near) < 45) ? near + 60 : t;
}

function resetMinis() {
  wizMarks = []; miniFx = []; miniQueue = []; miniSeen = {}; miniTrophies = 0; miniKills = 0; miniBusy = 0;
  miniSlot = 0; miniNextAt = MINI_SLOTS[0]; miniWaveN = 1; miniHintSeen = miniHintSeen || {};
}

function miniPlanNext() { // after a slot/wave fires, decide the next time and size
  miniSlot++;
  if (miniSlot < MINI_SLOTS.length) { miniNextAt = MINI_SLOTS[miniSlot]; miniWaveN = 1; return; }
  if (miniNextAt < MINI_FIRST_WAVE) { miniNextAt = avoidDragon(MINI_FIRST_WAVE); }
  else { const b = miniBand(miniNextAt); miniNextAt = avoidDragon(miniNextAt + (b ? b.every : 210)); }
  const b2 = miniBand(miniNextAt); miniWaveN = b2 ? b2.n : 1;
}

function miniTypeFor(i) {
  if (miniSlot < MINI_DEBUT_ORDER.length && MINI_SLOTS[miniSlot] === miniNextAt) return MINI_DEBUT_ORDER[miniSlot];
  const known = Object.keys(MINI_DEFS);
  return known[i % known.length];
}

function updateMinis(dt) {
  if (!playing) return;
  // fire the scheduled slot/wave (waits while a dragon is alive or a Penance swarm runs; at most one queued)
  if (elapsed >= miniNextAt && !boss && !eventFight && !miniQueue.length) {
    const room = Math.max(0, MINI_MAX - miniAlive());
    const n = Math.min(miniWaveN, room);
    const base = randIn('spawn', 0, 6.283);
    for (let i = 0; i < n; i++) {
      miniQueue.push({ id: miniTypeFor(i), at: elapsed + MINI_WARN + i * MINI_STAGGER, a: base + i * 6.283 / Math.max(1, n), group: miniWaveN });
    }
    if (n > 0) {
      const id = miniQueue[0].id, d = MINI_DEFS[id];
      const first = !miniHintSeen[id];
      banner('⚔ ' + (n > 1 ? 'Mini boss wave ×' + n : d.name + (miniSeen[id] ? ' returns!' : '!')), first ? d.hint : 'Watch the edge arrows.', 2.6, true);
      miniHintSeen[id] = true;
    }
    miniPlanNext();
  }
  for (let i = 0; i < miniQueue.length; i++) {
    const q = miniQueue[i];
    if (elapsed >= q.at) { spawnMini(q.id, q.a, q.group); miniQueue.splice(i, 1); i--; }
  }
  // wind-up budget: count bosses currently winding up a big attack
  miniBusy = 0;
  for (const e of enemies) if (e.mini && e.hp > 0 && e.ms === 1) miniBusy++;
  // crack / shockwave effects
  let w = 0;
  for (let i = 0; i < miniFx.length; i++) {
    const f = miniFx[i];
    f.t -= dt;
    if (f.k === 'crack') {
      if (f.t <= 0) {
        if (Math.hypot(player.x - f.x, player.y - f.y) < f.r + player.r * 0.5) { if (!enemyHitPlayer(f.dmg) && player.invuln > HIT_MERCY) dodged(); }
        for (let k = 0; k < 5; k++) particles.push({ x: f.x, y: f.y, vx: frand(-80, 80), vy: frand(-80, 80), life: 0.3, color: '#c49a6a', size: 4 });
        continue;
      }
    } else if (f.k === 'wave') {
      f.rad += f.v * dt;
      const pd = Math.hypot(player.x - f.x, player.y - f.y);
      if (!f.hit && Math.abs(pd - f.rad) < 12 + player.r * 0.5) { f.hit = true; if (!enemyHitPlayer(f.dmg) && player.invuln > HIT_MERCY) dodged(); }
      if (f.rad >= f.max) continue;
    }
    miniFx[w++] = f;
  }
  miniFx.length = w;
}

function spawnMini(id, a, group) {
  const d = MINI_DEFS[id];
  const seen = miniSeen[id] || 0;
  miniSeen[id] = seen + 1;
  const sc = lateScale();
  const gm = MINI_GROUP_MUL[Math.min(MINI_GROUP_MUL.length - 1, group || 1)];
  const hp = Math.round(Math.max(d.hpBase * (1 + 0.5 * seen), estDps() * d.k * (1 + 0.15 * seen)) * gm);
  const dm = sc.dmg * Math.min(1.5, 1 + 0.05 * seen);
  const dist0 = Math.max(W, H) * 0.58 + 60;
  let x = player.x + Math.cos(a) * dist0, y = player.y + Math.sin(a) * dist0;
  for (let r = 0; r < 400 && hitsSolid(x, y, d.r); r += 30) { x += Math.cos(a) * 30; y += Math.sin(a) * 30; }
  enemies.push({
    x, y, name: d.name, mini: id, elite: true, kind: 2, shape: id, ak: 'obor', color: d.color, weak: 'melee',
    r: d.r, speed: d.speed, hp, maxHp: hp, damage: d.touch * dm, dmg: Math.round(d.slam * dm), crackDmg: Math.round(d.crack * dm),
    xp: 0, gold: 0, side: rngNext('spawn') < 0.5 ? -1 : 1, hit: 0, slow: 0, cd: 1.2, windup: 0, windT: 0, slamT: 0, losT: 0, los: false,
    ms: 0, mt: 0, swings: 0, tier: (seen >= 2 || elapsed >= 1800) ? (elapsed >= 2700 ? 3 : 2) : 1, dead: false
  });
}

// Obor: club slam (120° cone fills 0.9s); every 3rd attack a ground crack line (3 circles, 0.8s each, rippling out).
// Tier II (3rd appearance or 30:00): cracks in 2 lines. Tier III (45:00): slam also sends a shockwave ring (dash through it).
function oborAct(e, ed, dt) {
  const d = MINI_DEFS[e.mini];
  if (e.ms === 1) {
    e.mt -= dt;
    if (e.mt <= 0) {
      e.ms = 0; e.cd = d.rate * rand(0.9, 1.1);
      const dx = player.x - e.x, dy = player.y - e.y, pd = Math.hypot(dx, dy);
      let da = Math.atan2(dy, dx) - e.ca; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283;
      if (pd < d.coneR + player.r * 0.5 && Math.abs(da) < d.coneHalf) { if (!enemyHitPlayer(e.dmg, e) && player.invuln > HIT_MERCY) dodged(); }
      shake = Math.max(shake, onScreen(e.x, e.y, 0) ? 0.3 : 0);
      if (e.tier >= 3 && miniFx.length < 16) miniFx.push({ k: 'wave', x: e.x, y: e.y, rad: d.coneR * 0.6, max: 260, v: 210, t: 9, dmg: Math.round(e.dmg * 0.6), hit: false });
    }
    return 0;
  }
  e.cd -= dt;
  if (e.cd <= 0 && ed < 170 && miniBusy < miniBudget()) {
    e.swings++;
    const ang = Math.atan2(player.y - e.y, player.x - e.x);
    if (e.swings % 3 === 0) { // ground crack line(s)
      const lines = e.tier >= 2 ? [-0.42, 0.42] : [0];
      for (const off of lines) for (let i = 0; i < 3; i++) {
        if (miniFx.length >= 24) break;
        const r = 70 + i * 68;
        miniFx.push({ k: 'crack', x: e.x + Math.cos(ang + off) * r, y: e.y + Math.sin(ang + off) * r, r: 40, t: d.crackWind + i * 0.3, T: d.crackWind + i * 0.3, dmg: e.crackDmg });
      }
      e.cd = d.rate * 0.8;
      return 0;
    }
    e.ms = 1; e.mt = e.mT = d.coneWind; e.ca = ang; miniBusy++;
    return 0;
  }
  if (e.cd <= 0 && ed < 170) e.cd = 0.5; // budget full: wait half a second
  return ed > 105 ? 1 : 0;
}

function miniDefeated(e) {
  miniKills++; miniTrophies++;
  const coins = Math.round((40 + elapsed / 6) * coinMul());
  const xp = Math.round(player.next * 0.35);
  const N = 6;
  let leftG = coins;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 6.283, r = rand(16, 40);
    const g = i === N - 1 ? leftG : Math.round(coins / N);
    leftG -= g;
    orbs.push({ x: e.x + Math.cos(a) * r, y: e.y + Math.sin(a) * r, xp: xp / N, gold: toGold(g), r: 9, elite: true, age: 0 });
  }
  if (dropChest(e.x, e.y, false)) { const c = chests[chests.length - 1]; c.rolls = 1; c.mini = true; }
  const r = rngNext('loot'); // small luck roll on top of the cache (never the magnet)
  const tier = r < 0.015 ? 'unique' : r < 0.075 ? 'rare' : null;
  if (tier && ITEM_POOL[tier] && ITEM_POOL[tier].length) {
    const pool = ITEM_POOL[tier], id = pool[Math.floor(rngNext('loot') * pool.length)];
    groundItems.push({ x: e.x + randIn('loot', -30, 30), y: e.y + randIn('loot', -30, 30), id, qty: 1, t: 0 });
    toast((tier === 'unique' ? '🌟 Unique' : '💎 Rare') + ' drop from ' + e.name + '!');
  }
  for (let i = 0; i < 30; i++) {
    const a = Math.random() * 6.283, v = frand(60, 220);
    particles.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.4, color: i % 2 ? '#ffd24a' : e.color, size: 4 });
  }
  shake = Math.max(shake, 0.5);
  banner('⚔ ' + e.name + ' defeated!', '+' + coins + ' coins · boss cache · 🏆 +1 trophy (renown if you extract)', 2.6);
}

function rollItemAtLeast(minTier) {
  let tier = rollItemTier(false);
  if (minTier === 'uncommon' && tier === 'common') tier = 'uncommon';
  const pool = ITEM_POOL[tier];
  return itemClone(pool[Math.floor(rngNext('loot') * pool.length)], 1);
}

function miniGoalText() { // null when there is nothing mini-boss related to show
  const alive = miniAlive();
  if (alive) return '⚔ ' + (alive > 1 ? alive + ' mini bosses' : 'Obor') + ' · kill or kite them';
  if (miniQueue.length) return '⚔ Mini boss incoming!';
  const remain = miniNextAt - elapsed;
  const debutId = (miniSlot < MINI_DEBUT_ORDER.length && MINI_SLOTS[miniSlot] === miniNextAt) ? MINI_DEBUT_ORDER[miniSlot] : null;
  if (miniWaveN <= 1) {
    const nm = debutId ? MINI_DEFS[debutId].name : 'Obor';
    return remain <= 30 ? '⚔ ' + nm + ' in ' + fmt(Math.max(0, remain)) : '⚔ ' + nm + ' arrives at ' + fmt(miniNextAt);
  }
  return remain <= 60 ? '⚔ Mini boss wave ×' + miniWaveN + ' in ' + fmt(Math.max(0, remain)) : '⚔ Mini boss wave ×' + miniWaveN + ' at ' + fmt(miniNextAt);
}

// ---- drawing (simple shapes; art parked)
function drawShapeEnemy(e) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 0.9, e.r * 1.2, e.r * 0.4, 0, 0, 7); ctx.fill();
  const col = e.hit > 0 ? '#fff' : e.color;
  ctx.fillStyle = col; ctx.strokeStyle = '#1a1410'; ctx.lineWidth = 2;
  if (e.shape === 'tri') { // points the way it will dash
    const a = (e.cs === 1 || e.cs === 2) ? Math.atan2(e.ly2, e.lx2) : Math.atan2(player.y - e.y, player.x - e.x);
    const r = e.r * 1.25;
    ctx.beginPath();
    ctx.moveTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r);
    ctx.lineTo(e.x + Math.cos(a + 2.4) * r, e.y + Math.sin(a + 2.4) * r);
    ctx.lineTo(e.x + Math.cos(a - 2.4) * r, e.y + Math.sin(a - 2.4) * r);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    if (e.dizzy > 0) { ctx.fillStyle = '#ffe07a'; for (let i = 0; i < 3; i++) { const q = elapsed * 6 + i * 2.1; ctx.fillRect(e.x + Math.cos(q) * 12 - 2, e.y - e.r - 8 + Math.sin(q) * 3, 4, 4); } }
  } else if (e.shape === 'diamond') {
    const r = e.r * 1.3, bob = Math.sin(elapsed * 3 + e.x * 0.01) * 2;
    ctx.beginPath(); ctx.moveTo(e.x, e.y - r + bob); ctx.lineTo(e.x + r * 0.75, e.y + bob); ctx.lineTo(e.x, e.y + r + bob); ctx.lineTo(e.x - r * 0.75, e.y + bob); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8d0ff'; ctx.beginPath(); ctx.arc(e.x, e.y - 3 + bob, 3, 0, 7); ctx.fill();
  } else { // mini boss: big circle + club line + name tag
    ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, 7); ctx.fill(); ctx.stroke();
    const a = e.ms === 1 ? e.ca : Math.atan2(player.y - e.y, player.x - e.x);
    ctx.strokeStyle = '#3a2414'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(e.x + Math.cos(a) * e.r * 0.6, e.y + Math.sin(a) * e.r * 0.6); ctx.lineTo(e.x + Math.cos(a) * e.r * 1.6, e.y + Math.sin(a) * e.r * 1.6); ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.strokeStyle = 'rgba(255,200,90,' + (0.55 + 0.3 * Math.sin(elapsed * 5)) + ')'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 5, 0, 7); ctx.stroke();
    const ta = ctx.textAlign;
    ctx.fillStyle = '#ffe2a0'; ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(e.name, e.x, e.y - e.r - 16);
    ctx.textAlign = ta;
    const bw = e.r * 2.4;
    ctx.fillStyle = '#2a2218'; ctx.fillRect(e.x - bw / 2, e.y - e.r - 12, bw, 5);
    ctx.fillStyle = '#e8a03a'; ctx.fillRect(e.x - bw / 2, e.y - e.r - 12, bw * Math.max(0, e.hp / e.maxHp), 5);
    return;
  }
  const bw = e.r * 2;
  ctx.fillStyle = '#2a2218'; ctx.fillRect(e.x - e.r, e.y - e.r * 1.4 - 8, bw, 4);
  ctx.fillStyle = '#c94e43'; ctx.fillRect(e.x - e.r, e.y - e.r * 1.4 - 8, bw * Math.max(0, e.hp / e.maxHp), 4);
}

function drawNewTelegraphs() { // ground layer, under enemies
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    if (e.ak === 'charge' && e.cs === 1) { // red lane that fills toward the end before the dash
      const p = clamp01(1 - e.ct / (e.cT || 1)), a = Math.atan2(e.ly2, e.lx2), L = e.laneL, Wd = CHARGE.width;
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a);
      ctx.fillStyle = 'rgba(255,50,40,0.16)'; ctx.fillRect(0, -Wd / 2, L, Wd);
      ctx.fillStyle = 'rgba(255,40,30,0.42)'; ctx.fillRect(0, -Wd / 2, L * p, Wd);
      ctx.strokeStyle = 'rgba(255,80,60,0.9)'; ctx.lineWidth = 2; ctx.strokeRect(0, -Wd / 2, L, Wd);
      ctx.restore();
    } else if (e.ak === 'gbreak' && e.cs === 1) { // 0.19h: loud electric-cyan + gold lunge lane (distinct from Charger red)
      const p = clamp01(1 - e.ct / (e.cT || 1)), a = Math.atan2(e.ly2, e.lx2), L = e.laneL, Wd = GUARD_BREAKER.width;
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a);
      ctx.fillStyle = 'rgba(0,240,212,0.22)'; ctx.fillRect(0, -Wd / 2, L, Wd);
      ctx.fillStyle = 'rgba(0,255,225,0.52)'; ctx.fillRect(0, -Wd / 2, L * p, Wd);
      ctx.strokeStyle = '#fff066'; ctx.lineWidth = 3; ctx.strokeRect(0, -Wd / 2, L, Wd);
      ctx.fillStyle = '#fff066'; ctx.beginPath(); ctx.moveTo(L + 10, 0); ctx.lineTo(L - 6, -Wd * 0.45); ctx.lineTo(L - 6, Wd * 0.45); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (e.ak === 'obor' && e.ms === 1) { // club cone
      const d = MINI_DEFS[e.mini], p = clamp01(1 - e.mt / (e.mT || 1));
      ctx.fillStyle = 'rgba(255,120,40,0.16)';
      ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, d.coneR, e.ca - d.coneHalf, e.ca + d.coneHalf); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,90,30,0.38)';
      ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, d.coneR * p, e.ca - d.coneHalf, e.ca + d.coneHalf); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,150,60,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, d.coneR, e.ca - d.coneHalf, e.ca + d.coneHalf); ctx.closePath(); ctx.stroke();
    }
  }
  for (const m of wizMarks) { // purple circles that fill, then burst
    const p = clamp01(1 - m.t / (m.T || 1));
    ctx.fillStyle = 'rgba(160,80,255,0.16)'; ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(170,90,255,0.40)'; ctx.beginPath(); ctx.arc(m.x, m.y, m.r * p, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(200,140,255,0.95)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 7); ctx.stroke();
  }
  for (const f of miniFx) {
    if (f.k === 'crack') {
      const p = clamp01(1 - f.t / (f.T || 1));
      ctx.fillStyle = 'rgba(196,140,80,0.18)'; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(210,130,60,0.42)'; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * p, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(240,170,90,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.stroke();
    } else if (f.k === 'wave') {
      ctx.strokeStyle = 'rgba(255,200,120,0.85)'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.rad, 0, 7); ctx.stroke();
    }
  }
}

var miniArrowBox = null, miniArrowAt = -1;

function miniArrowRect() { // safe box (CSS px, canvas space) clear of the top HUD/goal pill, bag column, minimap and buttons
  if (miniArrowBox && Math.abs(elapsed - miniArrowAt) < 0.5 && miniArrowBox.W === W && miniArrowBox.H === H) return miniArrowBox;
  const cv = document.getElementById('game'), cr = cv ? cv.getBoundingClientRect() : { left: 0, top: 0, width: W, height: H };
  const sx = W / (cr.width || W), sy = H / (cr.height || H);
  const box = { l: 22, r: W - 22, t: 70, b: H - 24, W, H };
  const vis = id => { const el = document.getElementById(id); if (!el) return null; const st = getComputedStyle(el); if (st.display === 'none' || st.visibility === 'hidden') return null; const q = el.getBoundingClientRect(); return q.width && q.height ? q : null; };
  for (const id of ['hud', 'bars', 'goalHud']) { const q = vis(id); if (q) box.t = Math.max(box.t, (q.bottom - cr.top) * sy + 18); }
  const bag = vis('bagHud'); if (bag) box.r = Math.min(box.r, (bag.left - cr.left) * sx - 18);
  for (const id of ['minimap', 'dashBtn', 'abilityBtn']) { const q = vis(id); if (q) box.b = Math.min(box.b, (q.top - cr.top) * sy - 18); }
  for (const id of ['atkHud', 'dpsMeter']) { const q = vis(id); if (q) box.b = Math.min(box.b, (q.top - cr.top) * sy - 18); }
  miniArrowBox = box; miniArrowAt = elapsed;
  return box;
}

function drawMiniArrows() { // edge arrows: incoming (3s warning) and off-screen live mini bosses
  const pts = [];
  for (const q of miniQueue) if (elapsed >= q.at - MINI_WARN) pts.push({ a: q.a, col: MINI_DEFS[q.id].color, soon: true });
  for (const e of enemies) if (e.mini && e.hp > 0 && !onScreen(e.x, e.y, -e.r)) pts.push({ a: Math.atan2(e.y - player.y, e.x - player.x), col: e.color });
  for (const p of pts) {
    const c = Math.cos(p.a), s = Math.sin(p.a);
    const R = miniArrowRect(); // 0.17a: keep arrows inside the HUD-free part of the screen
    const kx = c > 0 ? (R.r - W / 2) / c : c < 0 ? (R.l - W / 2) / c : 1e9;
    const ky = s > 0 ? (R.b - H / 2) / s : s < 0 ? (R.t - H / 2) / s : 1e9;
    const k = Math.max(20, Math.min(kx, ky));
    const x = player.x + c * k, y = player.y + s * k;
    ctx.save(); ctx.translate(x, y); ctx.rotate(p.a);
    ctx.globalAlpha = p.soon ? 0.6 + 0.4 * Math.sin(elapsed * 10) : 0.9;
    ctx.fillStyle = p.col; ctx.strokeStyle = '#ffe2a0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -11); ctx.lineTo(-3, 0); ctx.lineTo(-8, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = 1; ctx.restore();
  }
}
