/* Last Stand Prototype 0.19h — debug tools (?debug=1) */
/* ========== 0.18a: INVALID-STATE CHECK (silent; counted in LS_ERR.state) ========== */
let lsStateAt = 0;

function lsCheckState() {
  try {
    if (!player) return;
    const bad = [];
    const fin = v => typeof v === 'number' && isFinite(v);
    for (const k of ['x', 'y', 'hp', 'maxHp', 'xp', 'next', 'damage', 'speed', 'range']) if (!fin(player[k])) bad.push('player.' + k + '=' + player[k]);
    if (fin(player.maxHp) && player.maxHp <= 0) bad.push('player.maxHp<=0');
    if (!fin(elapsed)) bad.push('elapsed=' + elapsed);
    if (!fin(runGold)) bad.push('runGold=' + runGold);
    let nanE = 0;
    for (const e of enemies) if (!e || !fin(e.x) || !fin(e.y) || e.hp !== e.hp || e.maxHp !== e.maxHp) nanE++;
    if (nanE) bad.push(nanE + ' enemies with NaN x/y/hp');
    if (enemies.length > liveCap() + 40) bad.push('enemies=' + enemies.length);
    if (particles.length > 3000) bad.push('particles=' + particles.length);
    if (orbs.length > ORB_CAP + 60) bad.push('orbs=' + orbs.length);
    if (bolts.length > 120) bad.push('bolts=' + bolts.length);
    if (playing && leveling) bad.push('playing and leveling at once');
    if (save && (!fin(save.gold) || !fin(save.renown))) bad.push('save gold/renown not a number');
    if (bad.length) noteErr('state', bad.join('; '), 't=' + fmt(fin(elapsed) ? elapsed : 0));
  } catch (e) { noteErr('state', e, 'check'); }
}

/* ========== 0.18a: DEBUG OVERLAY (?debug=1) ========== */
// Add a line with dbgAddLine('name', () => 'text'). Lines refresh 4x a second while a run is live.
const DBG = { show: true, el: null, lines: [], ring: null, ri: 0, rn: 0, lastNow: 0, at: 0, labEl: null };

function dbgAddLine(name, fn) { DBG.lines.push({ name, fn }); }

function dbgFrame(now, dt, updMs, drawMs, totalMs) {
  if (!DBG.ring) DBG.ring = { fdt: new Float64Array(120), upd: new Float64Array(120), drw: new Float64Array(120), tot: new Float64Array(120) };
  const R = DBG.ring, i = DBG.ri;
  R.fdt[i] = DBG.lastNow ? (now - DBG.lastNow) : 16.7; R.upd[i] = updMs; R.drw[i] = drawMs; R.tot[i] = totalMs;
  DBG.lastNow = now; DBG.ri = (i + 1) % 120; DBG.rn = Math.min(120, DBG.rn + 1);
  if (now - DBG.at >= 250) { DBG.at = now; dbgRender(); }
}

function dbgStats() {
  const R = DBG.ring, n = DBG.rn;
  if (!R || !n) return { fps: 0, upd: 0, drw: 0, tot: 0, max: 0, maxGap: 0 };
  let f = 0, u = 0, d = 0, t = 0, mx = 0, mg = 0;
  for (let i = 0; i < n; i++) { f += R.fdt[i]; u += R.upd[i]; d += R.drw[i]; t += R.tot[i]; if (R.tot[i] > mx) mx = R.tot[i]; if (R.fdt[i] > mg) mg = R.fdt[i]; }
  return { fps: f > 0 ? 1000 * n / f : 0, upd: u / n, drw: d / n, tot: t / n, max: mx, maxGap: mg };
}

function dbgSpawnInterval() {
  try { return spawnIntervalBase() * (boss ? 1.8 : 1) * ATK_SPAWN_MUL * (miniAlive() >= 2 ? 1.25 : 1) * earlyPressure(); } catch (e) { return NaN; }
}

function dbgRender() {
  if (!DBG.el || !DBG.show) return;
  let h = '';
  for (const L of DBG.lines) {
    let v;
    try { v = L.fn(); } catch (e) { v = '(err ' + (e && e.message) + ')'; }
    h += L.name + ': ' + v + '\n';
  }
  DBG.el.textContent = h;
}

function dbgToggle(on) {
  DBG.show = on == null ? !DBG.show : !!on;
  if (DBG.el) DBG.el.style.display = DBG.show ? 'block' : 'none';
  if (DBG.show) dbgRender();
}

function dbgRegisterDefaultLines() {
  const f1 = v => (Math.round(v * 10) / 10).toFixed(1);
  dbgAddLine('FPS', () => { const s = dbgStats(); return Math.round(s.fps) + ' · frame ' + f1(s.tot) + 'ms · max ' + f1(s.max) + 'ms (gap ' + Math.round(s.maxGap) + 'ms, last 120)'; });
  dbgAddLine('Update / draw', () => { const s = dbgStats(); return f1(s.upd) + 'ms / ' + f1(s.drw) + 'ms'; });
  dbgAddLine('Enemies', () => enemies.length + ' (mini ' + miniAlive() + (boss ? ', dragon' : '') + ')');
  dbgAddLine('OPT', () => Object.keys(OPT).map(k => k + ': ' + (OPT[k].ok ? 'on' : 'off (' + OPT[k].err + ')')).join(' · ')); // 0.18d
  dbgAddLine('Evolve', () => { if (!player) return '-'; const d = evoDebug(); return (d.evo || '-') + ' · fuse ' + (d.fusion || '-') + ' · ' + d.req.map(x => x.label + ' ' + x.have + '/' + x.need).join(', '); });
  dbgAddLine('Projectiles', () => { const a = atkAxes.length + atkChins.length + atkLines.length; return (shots.length + a) + ' yours · ' + (bolts.length + fireballs.length + wizMarks.length) + ' enemy'; });
  dbgAddLine('Particles', () => particles.length + ' · splats ' + splats.length + ' · fx ' + spellFx.length + ' · floats ' + floats.length + ' · orbs ' + orbs.length);
  dbgAddLine('Player', () => player ? Math.round(player.x) + ', ' + Math.round(player.y) + ' · hp ' + Math.round(player.hp) + '/' + Math.round(player.maxHp) : '-');
  dbgAddLine('Run', () => fmt(elapsed) + ' · ' + (player ? (STY[player.style] || {}).n + ' lvl ' + player.level : '-') + ' · kills ' + kills);
  dbgAddLine('DPS (5s)', () => { const d = dpsInfo(); return Math.round(d.dps) + (d.rows[0] ? ' · top ' + d.rows[0].src + ' ' + d.rows[0].pct + '%' : ''); });
  dbgAddLine('Scaling', () => { const s = lateScale(); return 'hp ×' + s.hp.toFixed(2) + ' · dmg ×' + s.dmg.toFixed(2) + ' · xp ×' + s.xp.toFixed(2) + ' · early ' + earlyPressure() + '/' + earlyDmg(); });
  dbgAddLine('Depth', () => { const b = miniBand(elapsed); return 'tier ' + lateTier() + ' · spawn every ' + dbgSpawnInterval().toFixed(2) + 's · dragon #' + (bossCount + 1) + ' at ' + fmt(bossNext) + ' · minis ' + (b ? b.n + '/' + b.every + 's' : 'solo') + ' next ' + fmt(miniNextAt); });
  dbgAddLine('Pressure', () => 'cap ' + liveCap() + ' · elite ' + Math.round(eliteRoll() * 100) + '% · chg+wiz ×' + specialShareMul().toFixed(2) + (plantedK() > 0 ? ' · PLANTED ' + Math.round(plantedK() * 100) + '%' : ''));
  dbgAddLine('Heal', () => !player ? '-' : 'cap ' + healRateNow().toFixed(1) + '/s (' + (healRatePct() * 100).toFixed(1) + '%) · bank ' + Math.round(player.healBank == null ? 0 : player.healBank) + ' · eff ' + Math.round(healEff() * 100) + '%' + (rootK() > 0 ? ' ROOTED' : '') + ((player.woundT || 0) > 0 ? ' WOUNDED' : '') + ' · got ' + Math.round(healStats.got) + ' lost ' + Math.round(healStats.lost) + ' · fort ' + fortPct() + '% e ' + fortEff().toFixed(2) + (fortEff() < fortE - 1e-9 ? '/' + fortE.toFixed(2) + ' (deep fade)' : '') + ' root ' + Math.round(rootFloor() * 100) + '% wound ×' + woundMul().toFixed(2) + '/' + woundTime().toFixed(1) + 's' + (player.style === 'melee' ? ' plant +' + Math.round(plantTaken() * 100) + '%/-' + Math.round(plantOut() * 100) + '%' : '') + ' · afk ' + Math.floor(afkCur) + 's' + (wearyK() > 0 ? ' WEARY -' + Math.round(wearyCut() * 100) + '%' : '') + (swarmedMul() > 1 ? ' SWARMED x' + swarmedMul().toFixed(2) : ''));
  dbgAddLine('Milestone', () => 'next ' + fmt(msNextAt > 1e9 ? 0 : msNextAt) + ' · bonus +' + msBonus.toFixed(2) + ' · bank ×' + extractMultiplier().toFixed(2) + ' · renown ' + msRenown + (msTrophy ? ' · deep' : ''));
  dbgAddLine('Caps', () => !player ? '-' : 'crit ' + Math.round(critNow() * 100) + '%/×' + critMulNow().toFixed(2) + ' · card dmg ×' + (player.damageBase ? (player.damage / player.damageBase).toFixed(2) + '/' + (player.dmgRaw / player.damageBase).toFixed(2) : '-') + ' · hp +' + (player.hpCardAdd || 0) + ' · multi ' + multiNow() + ' · swing ' + (STY[player.style].rate * swingMul()).toFixed(3) + 's' + (capsBitAt != null ? ' · bit @' + fmt(capsBitAt) : '') + (Object.keys(capsHits).length ? ' · ' + Object.keys(capsHits).join(',') : ''));
  dbgAddLine('Seed', () => seedText(runSeed));
  dbgAddLine('Errors', () => ['update', 'draw', 'save', 'asset', 'state', 'other'].map(k => k + ' ' + LS_ERR[k].n).join(' · '));
  dbgAddLine('Last error', () => { let best = null; for (const k in LS_ERR) if (LS_ERR[k].n && (!best || LS_ERR[k].at >= best.r.at)) best = { k, r: LS_ERR[k] }; return best ? best.k + ' @' + fmt(best.r.at) + ' ' + best.r.last : 'none'; });
}

function dbgInitUi() {
  const st = document.createElement('style');
  st.textContent = '#lsDbg{position:fixed;left:6px;top:calc(96px + env(safe-area-inset-top));z-index:60;max-width:70vw;padding:6px 8px;' +
    'background:rgba(8,12,10,.78);color:#cfe8c8;font:10px/1.35 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;border-radius:8px;pointer-events:none}' +
    '#lsDbgBar{position:fixed;left:6px;top:calc(64px + env(safe-area-inset-top));z-index:61;display:flex;gap:4px}' +
    '#lsDbgBar button{font:11px system-ui;padding:3px 7px;border-radius:6px;border:1px solid #6a8;background:#1a2a20;color:#cfe8c8;width:auto;margin:0;min-height:0}' +
    '#lsLab{position:fixed;inset:0;z-index:80;display:none;background:rgba(6,10,8,.94);color:#dfe;overflow:auto;padding:10px;font:11px system-ui}' +
    '#lsLab table{border-collapse:collapse;width:100%;font:10px ui-monospace,Menlo,monospace}#lsLab td,#lsLab th{border-bottom:1px solid #2a3a30;padding:2px 3px;text-align:right}' +
    '#lsLab th:first-child,#lsLab td:first-child{text-align:left}#lsLab button,#lsLab select{font:12px system-ui;padding:4px 8px;margin:2px;width:auto;min-height:0}' +
    '#lsLab .lsrow{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-bottom:6px}#lsLab h3{margin:4px 0}';
  document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'lsDbg'; document.body.appendChild(el); DBG.el = el;
  const bar = document.createElement('div'); bar.id = 'lsDbgBar';
  bar.innerHTML = '<button type="button" id="lsDbgTog">🐞 debug</button><button type="button" id="lsDbgLab">📊 DPS lab</button>';
  document.body.appendChild(bar);
  const lab = document.createElement('div'); lab.id = 'lsLab'; document.body.appendChild(lab); DBG.labEl = lab;
  const stop = ev => { ev.stopPropagation(); };
  bar.addEventListener('pointerdown', stop, true);
  $('lsDbgTog').onclick = ev => { ev.stopPropagation(); dbgToggle(); };
  $('lsDbgLab').onclick = ev => { ev.stopPropagation(); labOpen(); };
  addEventListener('keydown', e => { if (e.key === '`' || e.key === 'F3') { e.preventDefault(); dbgToggle(); } });
  dbgRegisterDefaultLines();
  dbgRender();
}

/* ========== 0.18a: DPS / BALANCE LAB (?debug=1, or ?debug=1&dps=1 to open it on load) ========== */
// Training dummies never move, attack or die. Runs are synchronous fixed-step sims on a throwaway
// save profile; the real save is never touched (LS_SANDBOX blocks persist()).
const LAB_LEVELS = [1, 5, 10, 20, 'endgame'];

const LAB_STEP = 1 / 30;

const LAB = { running: false, results: [], wrapped: null, rec: null, inAttack: false, mainSet: null, died: false, vnow: 0, timers: [], tid: 0 };

const LAB_SCORE = { 'Keen edge': 50, 'Quick hands': 48, 'Critical eye': 40, 'Long reach': 20, 'Bloodlust': 6, 'Thick skin': 5, 'Stout constitution': 4,
  'Fleet-footed': 2, 'Ring of wealth': 1, 'Eat a lobster': 0,
  'Mana shield': 10, 'Hard hat': 10, 'Hardened helm': 10, 'Soul vessel': 10, 'Mending': 10, 'Trail shoes': 10, 'Devotion': 12, 'Granite skin': 10, 'Fishy treats': 10, "Angler's outfit": 8 };

function labCardScore(u) {
  if (!u) return -1;
  if (u.abilNew) { const P = LAB.abilPref; if (!P) return 100; const i = P.indexOf(u.atk); return i < 0 ? -0.5 : 100 - i; } // 0.19a: build = ability preference
  if (u.atk) return 100;
  if (u.evo || u.fuse) return 90; // 0.18d: bots take Evolve / Fuse cards
  if (LAB_SCORE[u[0]] != null) return LAB_SCORE[u[0]];
  return u[3] ? 30 : 3; // other class cards are the build identity
}

function labPick(picks) { let bi = 0, bs = -1; picks.forEach((u, i) => { const s = labCardScore(u); if (s > bs) { bs = s; bi = i; } }); return bi; }

function labXpFor(level) { let xp = 0, l = 1, n = 55; while (l < level && l < 40) { xp += n; l++; n = Math.floor(n * 1.22 + 18); } return xp + 1; }

function labProfile(cls, endgame) {
  const s = migrateSave({});
  if (endgame) {
    s.sk[cls] = labXpFor(40);
    s.tal = { might: 12, haste: 12, wis: 12, vit: 12 };
    s.shop = { hp: 12, arm: 12, boots: 10, mag: 8, coin: 10, dash: 8 };
    const own = Object.keys(NODE).filter(id => NODE[id].cls === cls);
    const cap = own.find(id => NODE[id].cap && NODE[id].br === TREES[cls].branches[0]) || null;
    s.tree[cls] = { own, cap };
  }
  return s;
}

function labSeedFor(cls, level) { return 100000 + ORDER.indexOf(cls) * 1000 + (level === 'endgame' ? 99 : level); }

function labDummy(x, y) {
  return { x, y, name: 'Training dummy', dummy: true, shape: 'dummy', kind: 99, hp: 1e9, maxHp: 1e9, r: 13, speed: 0, damage: 0, dmg: 0, xp: 0, gold: 0,
    color: '#b08850', weak: null, hit: 0, slow: 0, cd: 1e9, windup: 0, windT: 0, slamT: 0, losT: 0, los: false, dead: false, side: 1 };
}

function labCat(src, e, dot) {
  if (ABIL_BY_ID[src] && player && atkOwned(src) && atkOwned(src).abil) return 'ability'; // 0.19a
  if (ATK_DEFS[src]) return 'signature';
  if (src === 'special') return 'special';
  if (src === 'thralls') return 'summons';
  if (src === 'traps') return 'traps';
  if (src === 'dot' || src === 'fire') return 'dot';
  if (src === 'attack') {
    if (LAB.inAttack) return (LAB.mainSet && LAB.mainSet.has(e)) ? 'main' : 'aoe';
    return dot ? 'dot' : 'main';
  }
  return 'other';
}

function labNewRec() { return { t: 0, total: 0, hits: 0, crits: 0, swings: 0, mainHits: 0, mainDmg: 0, bySrc: {}, byCat: {} }; }

function labInstall() {
  const W0 = { hurt, attack, gain, endRun, st: window.setTimeout, ct: window.clearTimeout, keys, sfxOn: sfxPref.on, autoPause };
  LAB.wrapped = W0;
  LAB.vnow = 0; LAB.timers = []; LAB.tid = 0;
  window.setTimeout = function (fn, ms) { const id = ++LAB.tid; LAB.timers.push({ id, at: LAB.vnow + (+ms || 0), fn }); return id; };
  window.clearTimeout = function (id) { LAB.timers = LAB.timers.filter(t => t.id !== id); };
  gain = function () {}; // skill XP frozen so damage does not drift mid-test
  hurt = function (e, d, isCrit, dot, src) {
    const before = e && e.hp;
    const s = src || dmgSrc || (dot ? 'dot' : 'attack');
    W0.hurt(e, d, isCrit, dot, src);
    const dealt = (typeof before === 'number' && e) ? Math.max(0, before - Math.max(e.hp, 0)) : 0;
    if (e && e.dummy) { e.hp = e.maxHp; e.dead = false; }
    const R = LAB.rec;
    if (R && dealt > 0) {
      const c = labCat(s, e, dot);
      R.total += dealt; R.hits++; if (isCrit) R.crits++;
      R.bySrc[s] = (R.bySrc[s] || 0) + dealt; R.byCat[c] = (R.byCat[c] || 0) + dealt;
      if (c === 'main') { R.mainHits++; R.mainDmg += dealt; }
    }
  };
  attack = function () {
    if (player.cyclone > 0) return W0.attack();
    const t = enemies.filter(e => e.hp > 0 && dist(e, player) < player.range).sort((a, b) => dist(a, player) - dist(b, player))
      .slice(0, 1 + multiNow() + (player.split || 0));
    LAB.mainSet = new Set(t); LAB.inAttack = true;
    if (LAB.rec && t.length) LAB.rec.swings++;
    try { W0.attack(); } finally { LAB.inAttack = false; LAB.mainSet = null; }
  };
  endRun = function () { LAB.died = true; playing = false; };
  autoPause = function () {};
  sfxPref.on = false;
  LS_SANDBOX = true;
}

function labUninstall() {
  const W0 = LAB.wrapped;
  if (!W0) return;
  hurt = W0.hurt; attack = W0.attack; gain = W0.gain; endRun = W0.endRun; autoPause = W0.autoPause;
  window.setTimeout = W0.st; window.clearTimeout = W0.ct;
  sfxPref.on = W0.sfxOn; keys = {};
  LAB.wrapped = null; LAB.timers = [];
  LS_SANDBOX = false;
}

function labStep(opt) {
  LAB.vnow += LAB_STEP * 1000;
  if (LAB.timers.length) {
    const due = LAB.timers.filter(t => t.at <= LAB.vnow);
    if (due.length) { LAB.timers = LAB.timers.filter(t => t.at > LAB.vnow); for (const t of due) { try { t.fn(); } catch (e) { noteErr('update', e, 'lab timer'); } } }
  }
  if (opt && opt.special && player.specialCd <= 0 && playing) { try { doSpecial(); } catch (e) { noteErr('update', e, 'lab special'); } }
  try { update(LAB_STEP); } catch (e) { noteErr('update', e, 'lab'); }
  if (LAB.rec) LAB.rec.t += LAB_STEP;
}

function labQuiet() { // no chests, horns, dragons, mini bosses or regular spawns during dummy phases
  nextChestAt = 1e12; nextEventAt = 1e12; eventInvite = null; bossNext = 1e12; bossWarned = false; miniNextAt = 1e12; miniQueue = []; msNextAt = 1e12;
}

function labPhaseDummies(spots, seconds, warm, opt) {
  enemies = spots.map(p => labDummy(p[0], p[1]));
  const keep = spots.map(p => [p[0], p[1]]);
  LAB.rec = null;
  let t = 0;
  const tot = warm + seconds;
  while (t < tot - 1e-9) {
    if (t >= warm && !LAB.rec) LAB.rec = labNewRec();
    spawnClock = -1e9; labQuiet();
    player.hp = player.maxHp; player.x = LAB.px; player.y = LAB.py; player.stillT = 0; // 0.18b: dummy DPS = active footwork (Planted is measured by the stand-still test)
    if (!playing) { playing = true; }
    labStep(opt);
    // dummies stay put, alive and harmless; anything else (thralls' targets etc.) is cleared
    enemies = enemies.filter(e => e.dummy);
    enemies.forEach((e, i) => { e.x = keep[i][0]; e.y = keep[i][1]; e.hp = e.maxHp; e.dead = false; e.slow = 0; e.root = 0; e.freezeT = 0; });
    t += LAB_STEP;
  }
  const R = LAB.rec; LAB.rec = null;
  return labSummary(R);
}

function labSummary(R) {
  const secs = Math.max(1e-6, R.t);
  const pct = {};
  for (const k in R.byCat) pct[k] = Math.round(R.byCat[k] / Math.max(1, R.total) * 1000) / 10;
  return {
    secs: Math.round(secs * 100) / 100, dps: Math.round(R.total / secs * 10) / 10, total: Math.round(R.total),
    hits: R.hits, hitsPerSec: Math.round(R.hits / secs * 100) / 100, avgHit: R.hits ? Math.round(R.total / R.hits * 10) / 10 : 0,
    swings: R.swings, swingsPerSec: Math.round(R.swings / secs * 100) / 100, avgMainHit: R.mainHits ? Math.round(R.mainDmg / R.mainHits * 10) / 10 : 0,
    crits: R.crits, critRate: R.hits ? Math.round(R.crits / R.hits * 1000) / 10 : 0,
    byCat: Object.fromEntries(Object.entries(R.byCat).map(([k, v]) => [k, Math.round(v)])), pctByCat: pct,
    bySrc: Object.fromEntries(Object.entries(R.bySrc).map(([k, v]) => [k, Math.round(v)]))
  };
}

const LAB_WAVE_AT = { 1: 60, 5: 180, 10: 360, 20: 720, endgame: 1500 };

function labPhaseSurvival(level, cap, opt) {
  enemies = []; orbs = []; chests = []; groundItems = []; bolts = []; fireballs = []; wizMarks = []; miniFx = [];
  clearAttackFx(); thralls = []; traps = []; fires = []; woodLogs = []; firePools = []; decoys = [];
  boss = null; showBossBar(false);
  elapsed = LAB_WAVE_AT[level] || 60;
  labQuiet();
  spawnClock = 0; waveResumeIn = 0; eventFight = null;
  player.hp = player.maxHp; player.invuln = 0; player.next = 1e12; player.xp = 0;
  player.x = LAB.px; player.y = LAB.py;
  LAB.died = false; playing = true;
  LAB.rec = labNewRec();
  const k0 = kills;
  let t = 0, minHp = player.hp;
  while (t < cap && !LAB.died && playing) {
    labQuiet();
    labStep(opt);
    if (player.hp < minHp) minHp = player.hp;
    t += LAB_STEP;
  }
  const R = LAB.rec; LAB.rec = null;
  const s = labSummary(R);
  return { start: fmt(LAB_WAVE_AT[level] || 60), survived: Math.round(t * 10) / 10, died: LAB.died || player.hp <= 0, capped: !LAB.died && t >= cap,
    kills: kills - k0, waveDps: s.dps, wavePct: s.pctByCat, hpLeft: Math.max(0, Math.round(player.hp)) };
}

function labRun(cls, level, opts) {
  opts = Object.assign({ seconds: 20, warm: 2, survivalCap: 120, special: true, cluster: true, survival: true }, opts || {});
  if (LAB.running) throw new Error('lab busy');
  LAB.running = true;
  const realSave = save, real = { playing, paused, leveling, bagging };
  const out = { cls, level, seed: labSeedFor(cls, level), picks: [], profile: level === 'endgame' ? 'endgame (skill 40, talents 12, shop max, full tree, branch-1 capstone)' : 'fresh (skill 1, no shop/talents/mastery)' };
  try {
    stopLoop();
    save = labProfile(cls, level === 'endgame');
    labInstall();
    nextSeedOverride = out.seed;
    start(cls);
    stopLoop();
    LAB.px = player.x; LAB.py = player.y;
    labQuiet(); enemies = [];
    const target = level === 'endgame' ? 30 : level;
    while (player.level < target) { // deterministic picks from the seeded offer stream
      player.level++;
      player.next = player.level === 2 ? 40 : Math.floor(player.next * 1.28 + 14);
      let picks;
      try { picks = pickUpgrades(); } catch (e) { picks = []; }
      if (!picks || !picks.length) picks = upgrades.filter(u => !u[3]).slice(0, 3);
      const u = picks[labPick(picks)];
      try { u[2](player); applyStyle(player.style); } catch (e) { noteErr('update', e, 'lab pick'); }
      out.picks.push(String(u[0]));
    }
    if (opts.evo) out.evoForced = !!optCall('evolve', () => evoForce(opts.evo), false); // 0.18d: equal-investment evolved / fused rows
    if (opts.fusion) out.fusForced = !!optCall('fusion', () => fusForce(opts.fusion), false);
    out.evolved = player.evo || null; out.fused = player.fusion || null;
    player.xp = 0;
    out.capstone = (save.tree[cls] && save.tree[cls].cap) || null;
    out.stats = { damage: player.damage, rate: +(STY[cls].rate * player.rm2 / (player.itemAspd || 1)).toFixed(3), crit: +(player.crit || 0).toFixed(3), critMul: player.critMul, range: Math.round(player.range), maxHp: Math.round(player.maxHp), armor: +(player.armor || 0).toFixed(3), skill: sLvl(cls) };
    out.attacks = (player.atks || []).map(a => a.id + ' r' + a.rank);
    const px = player.x, py = player.y;
    out.single = labPhaseDummies([[px + 80, py]], opts.seconds, opts.warm, opts);
    if (opts.cluster) {
      clearAttackFx(); player.specialCd = 0;
      const spots = [[px + 80, py]];
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; spots.push([px + 80 + Math.cos(a) * 26, py + Math.sin(a) * 26]); }
      out.cluster = labPhaseDummies(spots, opts.seconds, opts.warm, opts);
    }
    if (opts.survival) { player.specialCd = 0; out.survival = labPhaseSurvival(level, opts.survivalCap, opts); }
  } catch (e) {
    out.error = String(e && e.message || e);
    noteErr('update', e, 'lab run');
  } finally {
    labUninstall();
    save = realSave;
    stopLoop();
    playing = false; paused = false; leveling = false; bagging = false; runEnded = false;
    enemies = []; orbs = []; chests = []; groundItems = []; bolts = []; fireballs = []; boss = null;
    try { clearAttackFx(); } catch (e) {}
    LAB.running = false;
  }
  LAB.results = LAB.results.filter(r => !(r.cls === cls && r.level === level));
  LAB.results.push(out);
  return out;
}

function labRestoreMenu() {
  try {
    resetJoystick(); hideToast(); showBossBar(false);
    $('pauseBtn').style.display = 'none'; $('dashBtn').style.display = 'none'; $('abilityBtn').style.display = 'none';
    if ($('bagHud')) $('bagHud').style.display = 'none';
    hideRunHud();
    $('overlay').style.display = 'flex';
    showFrontierMenu();
    $('saveinfo').textContent = `Saved on this device · Coins ${toGold(save.gold)} · Renown ${save.renown} · Best survival ${fmt(save.best)}`;
    renderStashMenu();
  } catch (e) { noteErr('other', e, 'lab menu'); }
}

function labRunMany(classes, levels, opts) {
  const out = [];
  for (const c of classes) for (const l of levels) out.push(labRun(c, l, opts));
  labRestoreMenu();
  return out;
}

function labReport() {
  return JSON.parse(JSON.stringify({ version: '0.19a', step: LAB_STEP, generated: new Date().toISOString(), method: {
    dummies: 'single dummy 80px from the player; cluster = 8 dummies (1 + ring of 7 at 26px) centred 80px away; player stands still; special used on cooldown',
    measure: '2s warm-up then 20s measured, fixed 1/30s steps, skill XP frozen',
    picks: 'level-ups use the seeded offer stream; pick = class attack card > Keen edge > Quick hands > Critical eye > class cards > Long reach > defensive',
    survival: 'player stands still (AFK) vs the normal spawn director from a fixed start time per preset (1:00/3:00/6:00/12:00/25:00), no dragon/minis/horn/chests, no level-ups, cap 120s'
  }, results: LAB.results }));
}

function labTableHtml(rows) {
  const p = (s, k) => s && s.pctByCat && s.pctByCat[k] ? s.pctByCat[k] + '' : '-';
  let h = '<table><tr><th>Class</th><th>Lvl</th><th>1-tgt DPS</th><th>8-tgt DPS</th><th>avg hit</th><th>hits/s</th><th>swings/s</th><th>crit%</th><th>main%</th><th>aoe%</th><th>sig%</th><th>spec%</th><th>dot%</th><th>summ%</th><th>wave DPS</th><th>survive</th></tr>';
  for (const r of rows) {
    const s = r.single || {}, c = r.cluster || {}, v = r.survival || {};
    h += '<tr><td>' + (STY[r.cls] ? STY[r.cls].n : r.cls) + '</td><td>' + r.level + '</td><td>' + (s.dps || 0) + '</td><td>' + (c.dps || '-') + '</td><td>' + (s.avgHit || 0) + '</td><td>' + (s.hitsPerSec || 0) +
      '</td><td>' + (s.swingsPerSec || 0) + '</td><td>' + (s.critRate || 0) + '</td><td>' + p(c, 'main') + '</td><td>' + p(c, 'aoe') + '</td><td>' + p(c, 'signature') + '</td><td>' + p(c, 'special') + '</td><td>' + p(c, 'dot') + '</td><td>' + p(c, 'summons') +
      '</td><td>' + (v.waveDps != null ? v.waveDps : '-') + '</td><td>' + (v.survived != null ? v.survived + 's' + (v.capped ? '+' : '') : '-') + '</td></tr>';
  }
  return h + '</table>';
}

function labOpen() {
  const el = DBG.labEl; if (!el) return;
  if (playing && !paused && !leveling && !bagging) togglePause();
  const cur = (player && player.style) || 'melee';
  el.innerHTML = '<h3>📊 DPS lab (developer only)</h3><div class="lsrow"><select id="lsLabCls">' + ORDER.map(k => '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + STY[k].n + '</option>').join('') +
    '</select><button type="button" id="lsLabOne">Run class (5 levels)</button><button type="button" id="lsLabAll">Run all 12</button><button type="button" id="lsLabJson">Copy JSON</button><button type="button" id="lsLabClose">Close</button></div>' +
    '<div class="small" id="lsLabMsg">Runs abandon the current run. Dummies never move or die; survival = AFK vs the normal spawns. Results: LS_DEBUG.dpsReport()</div><div id="lsLabOut">' + labTableHtml(LAB.results) + '</div>';
  el.style.display = 'block';
  const msg = t => { if ($('lsLabMsg')) $('lsLabMsg').textContent = t; };
  const go = classes => {
    let i = 0;
    const jobs = []; classes.forEach(c => LAB_LEVELS.forEach(l => jobs.push([c, l])));
    const next = () => {
      if (i >= jobs.length) { labRestoreMenu(); el.style.display = 'block'; msg('Done · ' + jobs.length + ' runs · LS_DEBUG.dpsReport() has the JSON'); $('lsLabOut').innerHTML = labTableHtml(LAB.results); return; }
      const [c, l] = jobs[i++]; msg('Running ' + STY[c].n + ' level ' + l + ' (' + i + '/' + jobs.length + ')…');
      try { labRun(c, l); } catch (e) { noteErr('other', e, 'lab'); }
      $('lsLabOut').innerHTML = labTableHtml(LAB.results);
      setTimeout(next, 30);
    };
    if (playing || paused) { paused = false; endRun('abandon'); }
    setTimeout(next, 30);
  };
  $('lsLabOne').onclick = () => go([$('lsLabCls').value]);
  $('lsLabAll').onclick = () => go(ORDER.slice());
  $('lsLabJson').onclick = () => { try { navigator.clipboard.writeText(JSON.stringify(labReport(), null, 1)); msg('Copied.'); } catch (e) { msg('Copy failed; use LS_DEBUG.dpsReport()'); } };
  $('lsLabClose').onclick = () => { el.style.display = 'none'; };
}
