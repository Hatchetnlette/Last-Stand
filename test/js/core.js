/* Last Stand Prototype 0.19h — core game loop, player, combat, draw */
/* ========== CORE SETUP ========== */
const canvas = document.getElementById('game');

const ctx = canvas.getContext('2d');

/* ========== 0.18a: DEBUG FLAGS, ERROR LOG, RUN SEEDS ========== */
// Developer-only tools. Nothing new is visible unless the page URL has ?debug=1.
// Error counters and run seeds run silently for everyone (no gameplay or balance change).
const LS_Q = (() => { try { return new URLSearchParams(location.search || ''); } catch (e) { return new URLSearchParams(''); } })();

const DEBUG = LS_Q.get('debug') === '1';

const DEBUG_DPS = DEBUG && LS_Q.get('dps') === '1';

// 0.18a save versioning (declared here because the save is loaded before the SAVE section runs)
const EVENTS19E = true;

// 0.19e top-level off-switch
const TREE_BUY_SIDES = true;

// 0.19e2 top-level off-switch (false = plays identically to 0.19e)
const FURY19E3 = true;

// 0.19e3 top-level off-switch (false = plays identically to 0.19e2)
const SAVE_VERSION = 4;

// first versioned save; 0.17b and older saves have no saveV and migrate losslessly
const SAVE_CORRUPT_KEY = 'laststand_save_corrupt_backup';

const SAVE_KEY = 'laststand_save_v4', SAVE_KEY_ALT = 'laststand_save_v4';

// 0.19a: fresh start on a new key (Hatch t134u: no carry-over); 0.18d/0.18c2 saves (v3) are left untouched
let saveLoadInfo = { source: 'defaults', corrupt: [], from: null };

let LS_SANDBOX = false;

// 0.18a: true only while the DPS lab runs; persist() never writes then
const LS_ERR = {};

function noteErr(cat, err, where) {
  let t = 0;
  try { t = elapsed; } catch (e) { t = 0; } // elapsed may not exist yet during boot
  try {
    const r = LS_ERR[cat] || LS_ERR.other;
    r.n++;
    const msg = err == null ? 'unknown' : (err.message || String(err));
    r.last = ((where ? where + ': ' : '') + msg).slice(0, 180);
    r.at = +t || 0;
    if (DEBUG && (r.n <= 20 || r.n % 100 === 0)) console.error('[Last Stand ' + cat + ' #' + r.n + '] ' + r.last + (err && err.stack ? '\n' + err.stack : ''));
  } catch (e) { /* the error log must never throw */ }
}

// Run seeds: one 6-digit seed per run drives separate mulberry32 streams, so a run can be replayed.
// world = combat/AI rolls, spawn = what/where spawns, loot = chests/items/magnets, up = level-up offers,
// event = Penance horn and Slayer tasks, map = obstacle layout. Cosmetic particles keep Math.random.
let runSeed = 0, nextSeedOverride = null;

const RNG_STREAMS = ['world', 'spawn', 'loot', 'up', 'event', 'map'];

const rngState = { world: 1, spawn: 2, loot: 3, up: 4, event: 5, map: 6 };

function mix32(a) {
  a = (a + 0x6D2B79F5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return (t ^ (t >>> 14)) >>> 0;
}

function seedStreams(seed) {
  seed = Math.abs(Math.floor(+seed || 0)) % 1000000;
  runSeed = seed;
  RNG_STREAMS.forEach((k, i) => { rngState[k] = mix32(Math.imul(seed + 1, 0x9E3779B1) ^ mix32(i * 7919 + 13)) | 0; });
  return seed;
}

function rngNext(k) { // mulberry32 step on one named stream
  const a = rngState[k] = (rngState[k] + 0x6D2B79F5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function rng() { return rngNext('world'); }

function randIn(k, a, b) { return a + rngNext(k) * (b - a); }

function frand(a, b) { return a + Math.random() * (b - a); }

// cosmetic only (particles, screen shake, number jitter)
function urlSeed() {
  const s = LS_Q.get('seed');
  if (s == null || !/^\d{1,9}$/.test(s)) return null;
  return (+s) % 1000000;
}

function pickRunSeed() {
  if (nextSeedOverride != null) { const s = nextSeedOverride; nextSeedOverride = null; return s; }
  const u = urlSeed();
  if (u != null) return u;
  return 100000 + Math.floor(Math.random() * 900000);
}

function seedText(s) { return String(Math.abs(Math.floor(+s || 0)) % 1000000).padStart(6, '0'); }

/* ========== 0.7a: SPRITES ========== */
// 0.7a: Grok's sprite sheets, shrunk (512px sheets, coin 192px) and embedded so the game stays one file.
// If any image fails to load, the old shape drawing is used for that thing instead.
const ART_SRC = {
  player: 'img/player.webp',
  goblin: 'img/goblin.webp',
  skeleton: 'img/skeleton.webp',
  giant: 'img/giant.webp',
  ogre: 'img/ogre.webp',
  coin: 'img/coin.webp',
  props: 'img/props.webp', // 0.7b: rock, stump, fern, shrine (2x2)
  ground: 'img/ground.jpg',
};

const art = {};

// 0.7a: loaded images
const artFlash = {};

function spriteReady(img) { return !!img && !img.failed && img.complete && img.naturalWidth > 0; }

// 0.7a: draw frame `frame` of a cols x rows sheet centered on x,y at `size` pixels
function drawSprite(img, cols, rows, frame, x, y, size) {
  const fw = (img.width || img.naturalWidth) / cols, fh = (img.height || img.naturalHeight) / rows;
  const f = frame % (cols * rows);
  const sx = (f % cols) * fw, sy = Math.floor(f / cols) * fh;
  ctx.drawImage(img, sx, sy, fw, fh, x - size / 2, y - size / 2, size, size);
}

// 0.7a: speed-up. Shrinking a big sheet on every draw is slow on phones, so each frame is scaled
// once to the exact on-screen pixel size and cached; after that every draw is a cheap 1:1 copy.
const frameCache = new Map();

function cachedFrame(key, cols, rows, frame, size, flash, tint) {
  const px = Math.max(1, Math.round(size * dpr));
  const id = key + '|' + frame + '|' + px + (flash ? '|f' : '') + (tint ? '|' + tint : '');
  let c = frameCache.get(id);
  if (!c) {
    const img = flash ? artFlash[key] : art[key];
    c = null;
    if (img && (img.width || img.naturalWidth)) {
      c = document.createElement('canvas');
      c.width = c.height = px;
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      const fw = (img.width || img.naturalWidth) / cols, fh = (img.height || img.naturalHeight) / rows;
      const f = frame % (cols * rows);
      g.drawImage(img, (f % cols) * fw, Math.floor(f / cols) * fh, fw, fh, 0, 0, px, px);
      if (tint && !flash) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = tint; g.globalAlpha = 0.56; g.fillRect(0, 0, px, px); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
      c.ox = 0; c.oy = 0; // offset of the trimmed frame inside the full cell, in screen pixels
      try { // 0.7a: trim the transparent border so each draw copies far fewer pixels
        const d = g.getImageData(0, 0, px, px).data;
        let x0 = px, y0 = px, x1 = -1, y1 = -1;
        for (let yy = 0; yy < px; yy++) for (let xx = 0; xx < px; xx++) if (d[(yy * px + xx) * 4 + 3] > 8) {
          if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
        if (x1 >= x0 && (x1 - x0 + 1) * (y1 - y0 + 1) < px * px * 0.9) {
          const t = document.createElement('canvas');
          t.width = x1 - x0 + 1; t.height = y1 - y0 + 1;
          t.getContext('2d').drawImage(c, -x0, -y0);
          t.ox = x0; t.oy = y0; c = t;
        }
      } catch (err) { /* keep the untrimmed frame */ }
      c.px = px;
    }
    if (frameCache.size > 600) frameCache.clear(); // safety: never grows without limit
    if (c) frameCache.set(id, c); // only cache real frames, so a sheet that loads late still works
  }
  return c;
}

// 0.7a: draw a cached frame centered on x,y (falls back to drawing straight from the sheet)
function drawFrame(key, cols, rows, frame, x, y, size, flash, tint) {
  const c = cachedFrame(key, cols, rows, frame, size, flash, tint);
  if (c) { // 0.7a: whole-pixel position + 1:1 size = the fast copy path
    const k = 1 / dpr;
    ctx.drawImage(c, Math.round((x - size / 2) * dpr + c.ox) * k, Math.round((y - size / 2) * dpr + c.oy) * k, c.width * k, c.height * k);
  }
  else if (!flash) drawSprite(art[key], cols, rows, frame, x, y, size);
}

let groundCache = null;

// 0.7a: ground tile pre-scaled to screen pixels
function groundTile() {
  const px = Math.round(GROUND_TILE * dpr);
  if (!groundCache || groundCache.width !== px) {
    groundCache = document.createElement('canvas');
    groundCache.width = groundCache.height = px;
    const g = groundCache.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(art.ground, 0, 0, px, px);
    g.fillStyle = 'rgba(8, 18, 12, 0.42)';
    g.fillRect(0, 0, px, px); // 0.12a: mute the floor so spell shapes read clearly
  }
  return groundCache;
}

const ENEMY_SHEET = ['goblin', 'skeleton', 'giant', 'ogre', 'cultist', null, null, 'ogre']; // 0.19h: 7 = Guard-breaker (tinted ogre)

// 0.7a: enemy kind -> sheet (0.7c: + cultist)

/* ========== 0.7c: ENEMY ATTACKS ========== */
// Ported from Grok's build and retuned. Every normal enemy has an attack with a wind-up you can
// read and dodge: it stops, a ring grows around it (ending at the edge of the danger zone) and a
// coloured mark appears over its head. Melee swings and slams check range when the wind-up ENDS,
// so stepping out (or dashing) beats them. Bones fly straight at where you were; spells home in
// slowly. Obstacles block both. Touching enemies still hurts, just much less than in 0.7b.
const ATK_COL = { melee: '#ff5a3c', bone: '#f4ecd2', slam: '#ff9a3a', magic: '#8fb4ff' };

const HIT_MERCY = 0.2;

// after an attack lands, 0.2s before another attack can (stops a 5-goblin burst)
const BONE_SPEED = 190, BONE_R = 5, BONE_LIFE = 1.5;

// straight, dodge by stepping sideways
const ORB_SPEED = 115, ORB_TURN = 1.9, ORB_R = 7, ORB_LIFE = 3.6;

// slower than you; turns 1.9 rad/s
const SLAM_WAVE = 0.32;

// shockwave animation length
const RANGED_CAP = 2;

// at most 2 bones/spells winding up or in the air at once, however many throwers
const RANGED_GAP = 0.9;

// and a new throw can start at most every 0.9s (the shots come one at a time, readable)
let rangedBusy = 0, rangedClock = 0;

// 0.17b: early-game pressure nudge (spawn interval multiplier between EARLY_FROM and EARLY_TO seconds; <1 = more enemies)
const EARLY_SPAWN_MUL = 0.85, EARLY_DMG_MUL = 1.10, EARLY_FROM = 60, EARLY_TO = 600;

// 0.17b: a little more early pressure (1:00-10:00)
function earlyDmg() { return elapsed >= EARLY_FROM && elapsed < EARLY_TO ? EARLY_DMG_MUL : 1; }

function earlyPressure() { return elapsed >= EARLY_FROM && elapsed < EARLY_TO ? EARLY_SPAWN_MUL : 1; }

const ATK_SPAWN_MUL = 1.0;

// spawn-interval multiplier (retune knob)
const FB_COVER = 110;

// 0.7b: an obstacle within this distance of a fireball's landing spot (on the dragon's side) blocks it
const PLAYER_FOOT = 0.7, ENEMY_FOOT = 0.72;

// 0.7b: collide with the feet, not the whole sprite (as in Grok's build)
let ghosts = 0;

// 0.7b: how many times an enemy had to pass through a prop to get unstuck (for testing)

/* ========== 0.7b: OBSTACLES ========== */
// Ported from Grok's build: the world is split into PROP_STEP cells, and a hash of the cell
// (plus a per-run seed, so every run has a different layout) decides if it holds a prop.
// Rock, stump and shrine are solid; the fern is just decoration. Neighbouring props are always
// at least ~160px apart (center to center), so there is always a gap wide enough for the
// player or any enemy to walk through. The start area is kept clear.
const PROP_STEP = 230;

// cell size in world pixels (Grok used 210; a bit roomier on a phone)
const PROP_CLEAR = 220;

// no props this close to where the run starts
const PROP_JITTER = 70;

// how far a prop can sit from its cell center
// frame: 0 rock, 1 stump, 2 fern, 3 shrine. r = collision radius, size = sprite draw size
const PROP_KINDS = [
  { name: 'rock',   solid: true,  r: 24, size: 84, col: '#7d8478' },
  { name: 'stump',  solid: true,  r: 19, size: 80, col: '#6e4a2c' },
  { name: 'fern',   solid: false, r: 16, size: 64, col: '#4f7a3a' },
  { name: 'shrine', solid: true,  r: 20, size: 80, col: '#8c9088' },
];

let propSeed = 1, campX = 0, campY = 0;

const propCache = new Map();

function cellHash(ix, iy) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(propSeed, 1442695041);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function propAt(ix, iy) {
  const key = ix * 100003 + iy;
  let p = propCache.get(key);
  if (p !== undefined) return p;
  p = null;
  const h = cellHash(ix, iy);
  if (h < 0.4) { // 40% of cells hold something
    const x = ix * PROP_STEP + (cellHash(ix + 3, iy) - 0.5) * PROP_JITTER;
    const y = iy * PROP_STEP + (cellHash(ix, iy + 5) - 0.5) * PROP_JITTER;
    if (Math.hypot(x - campX, y - campY) >= PROP_CLEAR) {
      const frame = h < 0.12 ? 0 : h < 0.22 ? 1 : h < 0.30 ? 2 : 3; // 12% rock, 10% stump, 8% fern, 10% shrine
      const k = PROP_KINDS[frame];
      p = { x, y, frame, solid: k.solid, r: k.r };
    }
  }
  if (propCache.size > 20000) propCache.clear(); // long runs: never grows without limit
  propCache.set(key, p);
  return p;
}

const _near = [];

// solid props whose cell is next to x,y (reuses one array: use the result right away)
function solidsNear(x, y) {
  _near.length = 0;
  const ix = Math.round(x / PROP_STEP), iy = Math.round(y / PROP_STEP);
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
    const p = propAt(ix + dx, iy + dy);
    if (p && p.solid) _near.push(p);
  }
  // 0.11a: Woodcutter / Firemaker temporary logs also block like props
  if (typeof woodLogs !== 'undefined') {
    for (const p of woodLogs) {
      if (p && p.life > 0 && Math.abs(p.x - x) < (p.r + 80) && Math.abs(p.y - y) < (p.r + 80)) _near.push(p);
    }
  }
  return _near;
}

function hitsSolid(x, y, rad) {
  for (const p of solidsNear(x, y)) { const m = p.r + rad, dx = x - p.x, dy = y - p.y; if (dx * dx + dy * dy < m * m) return p; }
  return null;
}

// push a circle out of any solid prop it overlaps. Only the part of the movement that goes INTO
// the prop is removed, so sideways movement keeps going = edge sliding. Returns true if it touched one.
function pushOutOfProps(ent, rad) {
  let touched = false;
  for (let pass = 0; pass < 2; pass++) {
    let moved = false;
    for (const p of solidsNear(ent.x, ent.y)) {
      let dx = ent.x - p.x, dy = ent.y - p.y;
      const m = p.r + rad, d2 = dx * dx + dy * dy;
      if (d2 >= m * m) continue;
      let d = Math.sqrt(d2);
      if (d < 0.01) { dx = 1; dy = 0; d = 1; }
      ent.x = p.x + dx / d * m; ent.y = p.y + dy / d * m;
      moved = touched = true;
    }
    if (!moved) break;
  }
  return touched;
}

// first solid prop crossed by the segment x0,y0 -> x1,y1 (for projectiles). Returns {t, x, y} or null.
function segHitsSolid(x0, y0, x1, y1, pad) {
  const L = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / L, uy = (y1 - y0) / L;
  let best = null;
  const seen = new Set();
  for (let s = 0; s <= L + PROP_STEP / 2; s += PROP_STEP / 2) {
    const sx = x0 + ux * Math.min(s, L), sy = y0 + uy * Math.min(s, L);
    for (const p of solidsNear(sx, sy)) {
      if (seen.has(p)) continue; seen.add(p);
      const cx = p.x - x0, cy = p.y - y0, proj = cx * ux + cy * uy;
      const lat2 = cx * cx + cy * cy - proj * proj, R = p.r + (pad || 0);
      if (lat2 >= R * R) continue;
      const tIn = proj - Math.sqrt(R * R - lat2);
      if (tIn < 0 || tIn > L) continue;
      if (!best || tIn < best.t * L) best = { t: tIn / L, x: x0 + ux * tIn, y: y0 + uy * tIn };
    }
  }
  return best;
}

// steer a walker around a solid prop that sits between it and where it wants to go.
// dir = unit direction it wants to move, goal = distance to its target. Returns a new unit direction.
function steerAroundProps(e, rad, dx, dy, goal) {
  const look = rad + 46;
  let sx = dx, sy = dy;
  for (const p of solidsNear(e.x, e.y)) {
    const cx = p.x - e.x, cy = p.y - e.y;
    const proj = cx * dx + cy * dy;
    if (proj <= 0 || proj > look + p.r || proj > goal) continue; // behind us, too far, or past the target
    const lat = dx * cy - dy * cx;                               // which side of our path the prop is on
    const clear = p.r + rad + 4;
    if (Math.abs(lat) >= clear) continue;
    let side = lat > 0.5 ? -1 : lat < -0.5 ? 1 : (e.side || 1);  // go round the side we're already on
    const w = 1.6 * (1 - proj / (look + p.r)) + 0.35;
    sx += -dy * side * w; sy += dx * side * w;
  }
  const m = Math.hypot(sx, sy) || 1;
  return [sx / m, sy / m];
}

// a single solid prop drawn as a sprite (or a simple shape if the sheet didn't load)
function drawProp(p) {
  const k = PROP_KINDS[p.frame];
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 6, p.r * 1.15, p.r * 0.45, 0, 0, 7); ctx.fill();
  if (spriteReady(art.props)) { drawFrame('props', 2, 2, p.frame, p.x, p.y - k.size * 0.18, k.size); return; }
  ctx.fillStyle = k.col;
  if (p.frame === 2) { // fern: a few green blades
    ctx.strokeStyle = k.col; ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + i * 7, p.y - 18 + Math.abs(i) * 3); ctx.stroke(); }
  } else if (p.frame === 3) {
    ctx.fillRect(p.x - p.r, p.y - p.r * 1.8, p.r * 2, p.r * 2.2);
    ctx.fillStyle = '#c04ad0'; ctx.fillRect(p.x - 4, p.y - p.r * 0.9, 8, 10);
  } else {
    ctx.beginPath(); ctx.arc(p.x, p.y - p.r * 0.3, p.r, 0, 7); ctx.fill();
  }
}

const GROUND_TILE = 420;

// 0.7a: ground tile size in world pixels (as in Grok's build)
const $ = id => document.getElementById(id);

let W = 0, H = 0, dpr = 1;

let last = 0, elapsed = 0, playing = false, paused = false, leveling = false;

let runEnded = false, levelSafetyTimer = 0, levelSafetyTap = null, lastRunSummary = null;

let player, enemies = [], orbs = [], shots = [], particles = [], floats = [];

let kills = 0, runGold = 0, spawnClock = 0, attackClock = 0;

let shake = 0, streak = 0, streakTimer = 0;

// 0.4: "id" remembers WHICH finger (touch identifier) or 'mouse' is driving the joystick
let joystick = { x:0, y:0, active:false, cx:0, cy:0, id:null };

// 0.4: rafId = the one running animation frame (0 = no loop running). Prevents stacked loops.
let rafId = 0;

// 0.4: runId goes up every new run, so delayed Barrage shots from an old run are ignored
let runId = 0;

// 0.5: loot chests. chests on the ground, how many opened this run, whether the 90s chest dropped
let chests = [], chestsOpened = 0, nextChestAt = 60;

let bag = [];

// 0.10a: up to BAG_SLOTS in-run items {id, qty}
let groundItems = [];

// 0.10a: items left on the floor {x,y,id,qty,t}
let magnets = [];

// 0.13a: rare magnet pickups {x,y,t,r}
let bagging = false;

// 0.10a: swap-or-leave sheet is open (run paused)
let bagQueue = [];

// 0.10a: items waiting on a full bag
let bagPending = [];

// 0.10a: items rolled from the chest being opened
let bagTipIdx = -1;

const BAG_SLOTS = 5;

// 0.14a: Extraction Shrine after the first dragon; stash (view + pick). 0.19e5: wear one stash item.
const EXTRACT_CHANNEL = 3;

const EXTRACT_SHRINE_R = 36;

const EXTRACT_SHRINE_DIST = 200;

const EXTRACT_DEATH_KEEP = 0.5;

const EXTRACT_MUL_PER = 0.20;

const EXTRACT_RENOWN_PER = 5;

const STASH_SLOTS = 2;

const STASH_WEAR_SCALE = 0.5;

// 0.19e5: kept stash items help the next run, but at half strength so skill still matters
const TAKEHOME_POOL = {
  melee:  ['abyssal_whip', 'granite_maul', 'fire_cape'],
  ranged: ['dark_bow', 'crystal_bow', 'fire_cape'],
  magic:  ['ancient_staff', 'fire_cape']
};

const BAG_SALVAGE = { common: 8, uncommon: 15, rare: 30, unique: 50 };

let extractShrine = null, extractChannel = 0, extractSurged = false, extractPicking = false;

let extractHomeKept = [], extractHomeBonus = 0;

// 0.19e5
// 0.5: timed power spikes, in seconds left (ticked with game time, so they pause with the game)
let buffs = { dagger:0, recoil:0, glory:0, boots:0 };

let phoenix = false;

// 0.5: Phoenix necklace held (saves you once)
let bannerTimer = 0;

// 0.5: how long the loot banner stays up
let buffsHtml = '';

// 0.5: last HUD text, so we only touch the page when it changes
// 0.6: boss state. boss = the living King Black Dragon (or null), fireballs = incoming volley
let boss = null, fireballs = [], bossesSlain = 0, bossCount = 0;

let bolts = [];

// 0.7c: enemy bones and spells in flight
// 0.9a: opt-in events (Penance Swarm)
let eventInvite = null;

// {x,y,r,life,maxLife}
let eventFight = null;

// {t,maxT,power,cap,burstDone,trickle,renownPaid,cleared}
let nextEventAt = 0;

let renownEvent = 0;

// renown earned from events this run (end-screen line)
let penanceBuff = 0;

// adrenaline seconds left
let penanceDmg = 1;

// damage mul while buffed
let waveResumeIn = 0;

// 0.11c: short grace before normal waves resume after a swarm
let wavePoofs = [];

// 0.11c: fade puffs for wave foes the horn removes (no loot)
let bossNext = 300, bossWarned = false, bossWarnAt = 0;

const sepGrid = new Map();

// 0.6: reused spatial grid for enemy pushback
let keys = {};

/* ========== 0.8a: MASTERY TREES (data) ========== */
// One tree per class, paid with renown. 3 branches x (4 nodes + 1 capstone), bought in order.
// Tier costs and the class-skill level each tier needs. Node ids are stable save keys: never renumber.
// If a later patch changes costs or removes nodes, bump TREE_V: old saves get a free auto-refund.

/* ========== 0.12a: HUD PREFS, DPS, HITSPLATS, SPELL FX, MINIMAP ========== */
const HUD_KEY = 'laststand_hud';

const DPS_WIN = 5;

const SPLAT_CAP = 60;

const FX_CAP = 40;

// 0.13a long-haul caps and late-game curve. Early game (0:00–5:00) is unchanged.
const ORB_CAP = 300;

const ORB_CLOSE = 22;

// orbs this close combine into a bigger orb (XP and coins kept)
const ORB_AGE_MERGE = 18;

// old leftover orbs merge into a neighbour — never auto-collected or deleted
const ORB_FAR_MERGE = 580;

// far leftover orbs merge into a neighbour
const MAGNET_CHANCE = 0.0022;

// 0.22% on a regular kill; no timer, pity, or schedule
const MAGNET_ELITE_CHANCE = 0.0055;

// 0.55% on an elite
const MAGNET_HOME_SPD = 820;

// how fast a magnet yanks every orb to you
const CHEST_CAP = 10;

// unopened ordinary chests; royal/dragon chests are never auto-opened or deleted
const LIVE_CAP = 90;

// 0.18b: late pressure keeps climbing (m = minutes). Before 5:00 everything is exactly 0.18a.
const LIVE_CAP_MAX = 150;

function liveCap() { return Math.min(LIVE_CAP_MAX, Math.round(LIVE_CAP + 1.5 * Math.max(0, elapsed / 60 - 10))); }

function spawnIntervalBase() { return elapsed < 300 ? Math.max(0.22, 1.0 - elapsed * 0.0038) : 0.22 / (1 + 0.02 * (elapsed / 60 - 5)); }

function eliteRoll() { return Math.min(0.50, 0.25 + 0.007 * Math.max(0, elapsed / 60 - 5)); }

function specialShareMul() { return elapsed < 1200 ? 1 : Math.min(0.40, 0.22 + 0.006 * (elapsed / 60 - 20)) / 0.22; }

const HUNTED_AT = 1200, HUNTED_SPEED = 1.15;

// 20:00+: elites move 15% faster
// 0.18b Melee "Planted" (from 5:00): after 2.5s without moving the horde closes in (ramps over 2s):
// up to +0.75 damage taken, -0.45 damage dealt, Shield bash knockback -0.6. Any movement resets it at once.
// (Healing while still is handled by the 0.18b health rules: Rooted.)
const PLANT_AFTER = 2.5, PLANT_RAMP = 2, PLANT_TAKEN = 0.75, PLANT_OUT = 0.45, PLANT_KB = 0.6;

function plantedK() { if (!player || player.style !== 'melee' || elapsed < 300) return 0; return Math.max(0, Math.min(1, ((player.stillT || 0) - PLANT_AFTER) / PLANT_RAMP)); }

let plantHinted = false;

/* ========== 0.18c: FORTITUDE — earned AFK from permanent progress ========== */
// F (0-100) is computed once at run start for the class you picked, from the save only:
//   30 x (skill level - 1) / 39 + 30 x mastery tiers owned / 9 (0.19b2; hidden v1 trees: nodes / 15) + 20 x General Store ranks / 60 + 20 x Training ranks / 48.
// In-run cards, bag items, unspent coins/renown, other classes' trees do not count.
// Relief e = (F/100)^2 eases the 0.18b anti-AFK knobs toward the *_TOP values. F = 0 is exactly 0.18b.
// Tuning (0.18c stand battery): Priest's cap tops out at x2.6 (others x2); from 45:00 the relief fades to 0 by 75:00 so the deep swarm always wins.
const FORT_TOP = { cap: { priest: 1.6, _: 1 }, root: { priest: 0.90, melee: 0.80, _: 0.85 }, plantTaken: 0.15, plantOut: 0.10, plantKb: 0.20, woundMul: 0.85, woundT: 1.5 };

const FORT_SHOP_MAX = { hp: 12, arm: 12, boots: 10, mag: 8, coin: 10, dash: 8 };

// 60 ranks
const FORT_FADE_AT = 2700, FORT_FADE_LEN = 1800;

// deep-run fade: relief x1 until FADE_AT, then down to 0 over FADE_LEN
// 0.18c retune "Weary" (all classes, from 20:00): after WEARY_AFTER s still, damage dealt decays over WEARY_RAMP s by up to
// WEARY_MAX (Fortitude 100 softens it to WEARY_TOP, never removes it). Any movement resets it. Moving play is untouched.
const WEARY_AT = 1200, WEARY_AFTER = 3, WEARY_RAMP = 10, WEARY_MAX = 0.5, WEARY_TOP = 0.4;

// Weary keeps deepening by WEARY_DEEP per second after the ramp (to WEARY_CAP) and, if WEARY_KB, weakens your knockback by the same share,
// so no stand-still can hold the horde off forever. Guard: Fortitude 100 takes GUARD_TOP less damage while still from 20:00 (0 at Fortitude 0).
const WEARY_DEEP = 0.01, WEARY_CAP = 0.95, WEARY_KB = 1, GUARD_TOP = 0.5;

let wearyHinted = false;

// 0.18c retune "Swarmed" (all classes, from 20:00): after SW_AFTER s still (Fortitude 100: SW_AFTER_TOP s), damage taken grows
// +SW_RATE per second still, without limit, so no stand-still lasts forever. Any movement resets it.
const SW_AFTER = 15, SW_AFTER_TOP = 45, SW_RATE = 0.05;

function swarmedMul() { if (!player || elapsed < WEARY_AT) return 1; const x = (player.stillT || 0) - fortLerp(SW_AFTER, SW_AFTER_TOP); return x > 0 ? 1 + SW_RATE * x : 1; }

function wearyK() { if (!player || elapsed < WEARY_AT) return 0; return Math.max(0, Math.min(1, ((player.stillT || 0) - WEARY_AFTER) / WEARY_RAMP)); }

function wearyCut() { const k = wearyK(); if (!(k > 0)) return 0; const deep = WEARY_DEEP > 0 ? Math.max(0, (player.stillT || 0) - WEARY_AFTER - WEARY_RAMP) * WEARY_DEEP : 0; return Math.min(WEARY_CAP, k * fortLerp(WEARY_MAX, WEARY_TOP) + deep); }

function guardMul() { if (!(GUARD_TOP > 0) || wearyK() <= 0) return 1; return 1 - GUARD_TOP * fortEff(); }

const FORT_GLASS = ['ranged', 'woodcutter', 'thief', 'slayer', 'hunter'];

let fortF = 0, fortE = 0, fortOverride = null;

// fortOverride: debug / test only
let afkCur = 0, afkRunBest = 0, afkRunAt = 0;

// 0.18c AFK record (this run)
function fortParts(cls, sv) {
  sv = sv || save;
  const z = { skill: 0, tree: 0, shop: 0, train: 0 };
  if (!sv || !cls) return z;
  const sk = Math.max(0, lvl((sv.sk && sv.sk[cls]) || 0) - 1);
  const t = sv.tree && sv.tree[cls]; const nodes = t && Array.isArray(t.own) ? t.own.length : 0, tiers = (typeof TREES !== 'undefined' && TREES[cls]) ? treeTiers(cls) : 15; // 0.19b2: tiers / 9
  let sh = 0; for (const k in FORT_SHOP_MAX) sh += Math.min(FORT_SHOP_MAX[k], Math.max(0, +((sv.shop || {})[k]) || 0));
  let tl = 0; for (const k of ['might', 'haste', 'wis', 'vit']) tl += Math.min(12, Math.max(0, +((sv.tal || {})[k]) || 0));
  z.skill = 30 * Math.min(1, sk / 39); z.tree = 30 * Math.min(1, nodes / tiers); z.shop = 20 * Math.min(1, sh / 60); z.train = 20 * Math.min(1, tl / 48);
  return z;
}

function fortitudeFor(cls, sv) { const z = fortParts(cls, sv); return Math.max(0, Math.min(100, z.skill + z.tree + z.shop + z.train)); }

function fortSet() {
  fortF = (fortOverride != null && isFinite(fortOverride)) ? Math.max(0, Math.min(100, +fortOverride)) : (player ? fortitudeFor(player.style) : 0);
  fortE = (fortF / 100) * (fortF / 100);
  afkCur = 0; afkRunBest = 0; afkRunAt = 0; wearyHinted = false;
}

function fortEff() { return fortE > 0 ? fortE * (elapsed < FORT_FADE_AT ? 1 : Math.max(0, 1 - (elapsed - FORT_FADE_AT) / FORT_FADE_LEN)) : 0; }

function fortLerp(a, b) { const e = fortEff(); return e > 0 ? a + (b - a) * e : a; }

function plantTaken() { return fortLerp(PLANT_TAKEN, FORT_TOP.plantTaken); }

function plantOut() { return fortLerp(PLANT_OUT, FORT_TOP.plantOut); }

function plantKb() { return fortLerp(PLANT_KB, FORT_TOP.plantKb); }

function fortPct() { return Math.round(fortF); }

function afkTick(dt) { // contiguous stand-still after the Rooted delay, from 5:00
  if (!player) return;
  if (!player.moving && (player.stillT || 0) > ROOT_AFTER && elapsed >= HEAL_GATE_AT && player.hp > 0) {
    afkCur += dt; if (afkCur > afkRunBest) { afkRunBest = afkCur; afkRunAt = elapsed - afkCur; }
  } else afkCur = 0;
  if (!wearyHinted && wearyK() >= 0.3) { wearyHinted = true; try { toast('⚠ Weary: standing still weakens your attacks. Keep moving!'); } catch (e) {} }
}

const MERGE_HOLD = 5;

// seconds at the live cap before a trash pack becomes an elite
const MERGE_PACK = 5;

const LATE_START = 300;

// scaling and pack-merges start at 5:00
function clamp01(x) {
  x = +x;
  if (!(x > 0)) return 0;
  if (x > 1) return 1;
  return x;
}

function toGold(n) {
  n = Math.round(Number(n) || 0);
  return n > 0 ? n : 0;
}

function addRunGold(n) { runGold = toGold(runGold) + toGold(n); }

// 0.19g: enemy scaling constants (0:00–10:00 is identical to 0.19f)
const MIN_HIT_FRAC = 0.035;     // every landed enemy hit deals at least this fraction of player max HP
const LATE_STEEP_AT = 600;     // 10:00 — extra late-game scaling starts here
const LATE_STEEP_RATE = 0.25;  // extra HP & damage multiplier per minute after 10:00

function lateSteepMul(t) {
  const now = t == null ? elapsed : t;
  if (now <= LATE_STEEP_AT) return 1;
  return 1 + LATE_STEEP_RATE * (now - LATE_STEEP_AT) / 60;
}

function lateScale(t) {
  const now = t == null ? elapsed : t;
  const late = Math.max(0, now - LATE_START);
  if (late <= 0) return { hp: 1, dmg: 1, xp: 1 };
  // HP: 1 + 7*(1-exp(-late/3900)) → 15:00 ×2.00, 30:00 ×3.24, 60:00 ×5.00 (soft-caps toward ×8)
  // Damage lags HP so hits stay survivable: 1 + 2.2*(1-exp(-late/2800)) → 15:00 ×1.42, 30:00 ×1.91, 60:00 ×2.52
  // XP/gold: 1 + 0.45*(baseHp-1) so late kills pay more without exploding the purse
  const baseHp = late > 1500 ? (1 + 7 * (1 - Math.exp(-1500 / 3900))) + 0.04 * (late - 1500) / 60 : 1 + 7 * (1 - Math.exp(-late / 3900)); // 0.18b: +0.04/min after 30:00
  const baseDmg = 1 + 2.2 * (1 - Math.exp(-late / 2800));
  const steep = lateSteepMul(now);
  return { hp: baseHp * steep, dmg: baseDmg * steep, xp: 1 + 0.45 * (baseHp - 1) };
}

// 0.13b: a landed hit (or a second of contact) always keeps a little sting after 5:00,
// so a stacked tank cannot shrink trash damage to literally zero. Early game is unchanged
// (floor is 1, which is already below a typical early hit). A 90% total-DR safety net
// only matters if stacked multipliers would have gone past that — melee granite+defender
// sits around 81% and is not nerfed.
const TAKEN_FLOOR = 0.10;

function takenFrac() {
  return Math.max(TAKEN_FLOOR, (1 - armorNow()) * dmgTakenNow());
}

function minSwingDmg() {
  const base = lateScale().dmg;
  return player ? Math.max(base, player.maxHp * MIN_HIT_FRAC) : base;
}

let capHold = 0;

const DPS_LABEL = {
  attack: 'Attack', special: 'Special', thralls: 'Thralls', fire: 'Fire',
  dot: 'DoT', items: 'Items', traps: 'Traps', other: 'Other',
  bash: 'Shield bash', cannon: 'Multicannon', bind: 'Bind', harpoon: 'Harpoon', log: 'Rolling log', knives: 'Knives', // 0.17a
  ward: 'Consecrated', trail: 'Fire trail', corpse: 'Corpse burst', darts: 'Slayer darts', snare: 'Snares', orbit: 'Rune orbit'
};

let hudPref = { dps: true, dpsOpen: true, splats: true, minimap: true };

let dmgSrc = 'attack';

let dpsLog = [];

let dpsDomAt = 0;

let goalDomAt = 0;

let splats = [], splatPool = [];

let spellFx = [];

const __perf = { frames: 0, sum: 0, max: 0 };

function resetPerf() { __perf.frames = 0; __perf.sum = 0; __perf.max = 0; }

function notePerf(ms) {
  __perf.frames++;
  __perf.sum += ms;
  if (ms > __perf.max) __perf.max = ms;
}

function loadHudPref() {
  try {
    const o = JSON.parse(localStorage.getItem(HUD_KEY) || '{}');
    if (typeof o.dps === 'boolean') hudPref.dps = o.dps;
    if (typeof o.dpsOpen === 'boolean') hudPref.dpsOpen = o.dpsOpen;
    if (typeof o.splats === 'boolean') hudPref.splats = o.splats;
    if (typeof o.minimap === 'boolean') hudPref.minimap = o.minimap;
  } catch (err) {}
}

function persistHud() {
  try { localStorage.setItem(HUD_KEY, JSON.stringify(hudPref)); } catch (err) {}
}

function setHud(key, val) {
  hudPref[key] = !!val;
  persistHud();
  syncRunHud();
  paintHudToggles();
}

function paintHudToggles() {
  const d = $('dpsToggle'), s = $('splatToggle'), m = $('mapToggle');
  if (d) { d.textContent = hudPref.dps ? '📊 DPS on' : '📊 DPS off'; d.setAttribute('aria-pressed', hudPref.dps ? 'true' : 'false'); }
  if (s) { s.textContent = hudPref.splats ? '💢 Numbers on' : '💢 Numbers off'; s.setAttribute('aria-pressed', hudPref.splats ? 'true' : 'false'); }
  if (m) { m.textContent = hudPref.minimap ? '🗺️ Map on' : '🗺️ Map off'; m.setAttribute('aria-pressed', hudPref.minimap ? 'true' : 'false'); }
}

function bindHudControls() {
  const d = $('dpsToggle'), s = $('splatToggle'), m = $('mapToggle');
  if (d) d.onclick = ev => { ev.stopPropagation(); setHud('dps', !hudPref.dps); };
  if (s) s.onclick = ev => { ev.stopPropagation(); setHud('splats', !hudPref.splats); };
  if (m) m.onclick = ev => { ev.stopPropagation(); setHud('minimap', !hudPref.minimap); };
  paintHudToggles();
}

function showRunHud() {
  document.body.classList.add('playing');
  syncRunHud();
  sizeMini();
}

function hideRunHud() {
  document.body.classList.remove('playing');
  if ($('atkHud')) { $('atkHud').innerHTML = ''; atkHudSig = ''; }
  const d = $('dpsMeter'), g = $('goalHud'), m = $('minimap');
  if (d) d.style.display = 'none';
  if (g) g.style.display = 'none';
  if (m) m.style.display = 'none';
}

function syncRunHud() {
  const on = !!(playing && player);
  const d = $('dpsMeter'), g = $('goalHud'), m = $('minimap');
  if (d) {
    d.style.display = (on && hudPref.dps) ? 'block' : 'none';
    d.classList.toggle('closed', !hudPref.dpsOpen);
  }
  if (g) g.style.display = on ? 'block' : 'none';
  if (m) m.style.display = (on && hudPref.minimap) ? 'block' : 'none';
  if (on && hudPref.dps) renderDpsMeter(true);
  if (on) renderGoal(true);
  if (on && hudPref.minimap) drawMinimap();
}

function specialLabel() {
  if (!player) return 'Special';
  if (player.style === 'magic' && player.m && player.m.pyroC) return 'Fire Wave';
  return (STY[player.style] && STY[player.style].specialName) || 'Special';
}

function recordDps(src, d) {
  if (!(d > 0)) return;
  dpsLog.push({ t: elapsed, src: src || dmgSrc || 'attack', d: d });
  if (dpsLog.length > 2400) trimDps();
}

function trimDps() {
  const cut = elapsed - DPS_WIN;
  let i = 0;
  while (i < dpsLog.length && dpsLog[i].t < cut) i++;
  if (i) dpsLog.splice(0, i);
}

function dpsInfo() {
  trimDps();
  const by = {};
  let total = 0;
  for (const e of dpsLog) { by[e.src] = (by[e.src] || 0) + e.d; total += e.d; }
  const span = Math.max(0.001, Math.min(DPS_WIN, elapsed || 0));
  const rows = Object.keys(by).map(k => ({ src: k, d: by[k], pct: 0 }))
    .sort((a, b) => b.d - a.d);
  if (total > 0) {
    // largest-remainder so displayed percents sum to 100
    let acc = 0;
    for (const r of rows) { r.pct = Math.floor(r.d / total * 100); acc += r.pct; }
    const rem = rows.map((r, i) => ({ i, frac: r.d / total * 100 - r.pct }))
      .sort((a, b) => b.frac - a.frac);
    let left = 100 - acc;
    for (let k = 0; k < left; k++) rows[rem[k % rem.length].i].pct += 1;
  }
  return { total, dps: total / span, span, rows, pctSum: rows.reduce((a, r) => a + r.pct, 0) };
}

function renderDpsMeter(force) {
  const el = $('dpsMeter');
  if (!el || !hudPref.dps || !playing) return;
  if (!force && elapsed - dpsDomAt < 0.2) return;
  dpsDomAt = elapsed;
  const info = dpsInfo();
  const dps = Math.round(info.dps);
  if (!hudPref.dpsOpen) {
    el.innerHTML = '<div class="dps-total">DPS ' + dps + '</div>';
    return;
  }
  let h = '<div class="dps-total">DPS ' + dps + '</div>';
  const rows = info.rows.slice(0, 5);
  for (const r of rows) {
    const name = r.src === 'special' ? specialLabel() : (DPS_LABEL[r.src] || r.src);
    h += '<div class="dps-row"><span>' + name + '</span><b>' + r.pct + '%</b></div>';
  }
  if (!rows.length) h += '<div class="dps-hint">waiting for hits…</div>';
  el.innerHTML = h;
}

function nextGoal() {
  if (EVENTS19E) { const g19 = ev19eGoalNow(); if (g19) return g19; }
  if (eventFight) return '📯 Penance swarm ' + fmt(Math.max(0, eventFight.t));
  if (eventInvite) return '📯 Penance horn ' + Math.ceil(eventInvite.life) + 's';
  if (boss) return '🐉 King Black Dragon · 👑 royal chest on kill';
  if (extractShrine && extractChannel > 0)
    return '⛩ Stand still to extract · ' + Math.max(0, EXTRACT_CHANNEL - extractChannel).toFixed(1) + 's';
  if (extractShrine && onExtractShrine() && miniNear(MINI_EXTRACT_BLOCK)) return '⛩ Mini boss too close to extract - kill it or drag it away'; // 0.16a
  if (miniAlive() || miniQueue.length) return miniGoalText(); // 0.16a
  if (extractShrine) {
    const dragonAtSoon = bossWarned ? Math.max(bossNext, (bossWarnAt || 0) + (typeof BOSS_WARN === 'number' ? BOSS_WARN : 3)) : bossNext;
    if (dragonAtSoon - elapsed > 30) {
      if (miniNextAt - elapsed <= 60) return miniGoalText() + ' · extract or push deeper'; // 0.16a
      return 'Extraction Shrine open - extract or push deeper';
    }
  }
  const items = [];
  const dragonAt = bossWarned ? Math.max(bossNext, (bossWarnAt || 0) + (typeof BOSS_WARN === 'number' ? BOSS_WARN : 3)) : bossNext;
  if (!boss) items.push({ t: dragonAt, k: 'dragon' });
  if (ev19eTimedChestsOn()) items.push({ t: nextChestAt, k: 'chest' });
  items.push({ t: miniNextAt, k: 'mini' }); // 0.16a
  if (EVENTS19E) {
    if (!ev19e.active && !eventInvite && !eventFight && elapsed < bossNext - EV19E.bossLead)
      items.push({ t: Math.max(ev19e.nextAt, ev19e.bossDefeatAt + EV19E.bossAfter, elapsed), k: 'ev19e' });
  } else if (!eventInvite && !eventFight && elapsed < bossNext - 30)
    items.push({ t: Math.max(nextEventAt, elapsed), k: 'penance' });
  items.sort((a, b) => a.t - b.t);
  // If the dragon is within 30s, it is the big threat even if a chest is slightly sooner.
  const dragon = items.find(x => x.k === 'dragon');
  let pick = items[0];
  if (dragon && dragon.t - elapsed <= 30) pick = dragon;
  const mini = items.find(x => x.k === 'mini'); // 0.16a: a mini boss within 30s beats a chest
  if (pick && pick.k !== 'dragon' && mini && mini.t - elapsed <= 30) pick = mini;
  if (!pick) return 'Survive the frontier';
  const remain = Math.max(0, pick.t - elapsed);
  if (pick.k === 'dragon') {
    if (remain <= 0.2) return '🐉 Dragon arriving!';
    if (remain <= 15) return '🐉 Dragon in ' + fmt(remain);
    return '🐉 Dragon arrives at ' + fmt(pick.t);
  }
  if (pick.k === 'mini') return miniGoalText();
  if (pick.k === 'chest') {
    if (remain <= 20) return '🎁 Chest in ' + fmt(remain);
    return '🎁 Chest at ' + fmt(pick.t);
  }
  if (pick.k === 'ev19e') {
    if (remain <= 0.2) return '✨ Event soon';
    return '✨ Event at ' + fmt(pick.t);
  }
  if (remain <= 0.2) return '📯 Penance horn soon';
  return '📯 Penance horn at ' + fmt(pick.t);
}

function renderGoal(force) {
  const el = $('goalText');
  if (!el || !playing) return;
  if (!force && elapsed - goalDomAt < 0.2) return;
  goalDomAt = elapsed;
  const g = goalLines(); // 0.18b: [line1, line2|null, pulse]
  const key = g[0] + '|' + (g[1] || '') + '|' + (g[2] ? 1 : 0);
  if (el.dataset.k !== key) {
    el.dataset.k = key;
    const esc = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    el.innerHTML = esc(g[0]) + (g[1] ? '<small class="' + (g[2] ? 'pulse' : '') + '">' + esc(g[1]) + '</small>' : '');
    document.body.classList.toggle('goal2', !!g[1]);
    miniArrowBox = null; // 0.18b: the goal pill changed height, re-measure the edge-arrow safe box
  }
}

function initSplat(s, x, y, v, kind) {
  s.x = x; s.y = y; s.v = v; s.kind = kind; s.tw = 0;
  s.life = kind === 'crit' ? 0.9 : 0.7;
  s.maxLife = s.life;
  s.vy = kind === 'crit' ? -42 : -34;
}

function splatAt(x, y, v, kind) {
  if (!hudPref.splats) return;
  v = Math.round(v);
  if (!(v > 0)) return;
  kind = kind || 'hit';
  for (let i = 0; i < splats.length; i++) {
    const s = splats[i];
    if (s.kind === kind && Math.abs(s.x - x) < 22 && Math.abs(s.y - y) < 22 && s.life > 0.2) {
      s.v += v;
      s.life = Math.min(s.maxLife, s.life + 0.12);
      s.x = (s.x + x) * 0.5;
      s.y = (s.y + y) * 0.5;
      return;
    }
  }
  if (splats.length >= SPLAT_CAP) {
    let wi = 0;
    for (let i = 1; i < splats.length; i++) {
      if (splats[i].v < splats[wi].v || (splats[i].v === splats[wi].v && splats[i].life < splats[wi].life)) wi = i;
    }
    if (v <= splats[wi].v) return;
    initSplat(splats[wi], x, y, v, kind);
    return;
  }
  const s = splatPool.pop() || {};
  initSplat(s, x, y, v, kind);
  splats.push(s);
}

function healSplat(n, x, y) {
  if (!(n > 0)) return;
  splatAt(x == null ? player.x : x, y == null ? player.y - 28 : y, n, 'heal');
}

function updateSplats(dt) {
  for (const s of splats) {
    s.life -= dt;
    s.y += s.vy * dt;
    s.vy *= 0.94;
  }
  if (splats.some(s => s.life <= 0)) {
    const keep = [];
    for (const s of splats) {
      if (s.life > 0) keep.push(s);
      else if (splatPool.length < SPLAT_CAP + 8) splatPool.push(s);
    }
    splats = keep;
  }
}

function drawSplats() {
  if (!splats.length) return;
  for (const s of splats) {
    const fade = Math.max(0, Math.min(1, s.life / s.maxLife));
    ctx.globalAlpha = fade > 0.35 ? 1 : fade / 0.35;
    const crit = s.kind === 'crit', heal = s.kind === 'heal', dot = s.kind === 'dot';
    const txt = String(s.v);
    const fs = crit ? 16 : dot ? 11 : 13;
    ctx.font = 'bold ' + fs + 'px system-ui,sans-serif';
    if (!s.tw || s._tv !== s.v || s._tf !== fs) { s.tw = ctx.measureText(txt).width; s._tv = s.v; s._tf = fs; }
    const tw = s.tw;
    const bw = Math.max(22, tw + 10), bh = crit ? 20 : 16;
    const x = s.x - bw / 2, y = s.y - bh / 2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, bw, bh, bh / 2);
    else { ctx.rect(x, y, bw, bh); }
    ctx.fillStyle = heal ? '#2e8a3a' : crit ? '#c9a020' : dot ? '#b85a20' : s.kind === 'hurt' ? '#8a2020' : s.kind === 'far' ? '#d9a521' : s.kind === 'close' ? '#6f6f6f' : '#c42a22';
    ctx.fill();
    ctx.strokeStyle = heal ? '#8eef9a' : crit ? '#ffe9a0' : '#f0c8c0';
    ctx.lineWidth = crit ? 2 : 1.2;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, s.x, s.y + 0.5);
  }
  ctx.globalAlpha = 1;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
}

function pushFx(f) {
  if (spellFx.length >= FX_CAP) spellFx.shift();
  spellFx.push(f);
}

function fxBurst(kind, x, y, r, extra) {
  const life = kind === 'ringfire' || kind === 'net' || kind === 'ourania' ? 0.55 : 0.42;
  const f = { kind, x, y, r: r || 80, life, max: life, t: 0, ang: 0 };
  if (extra) Object.assign(f, extra);
  if (!(f.r > 0)) f.r = 0;
  if (!(f.max > 0)) f.max = Math.max(0.01, f.life || 0.4);
  if (f.life > f.max) f.max = f.life;
  pushFx(f);
}

function updateSpellFx(dt) {
  if (player && player.cyclone > 0) {
    // keep a live whirl mark while Cyclone spins
    if (!spellFx.some(f => f.kind === 'whirl' && f.live))
      pushFx({ kind: 'whirl', x: player.x, y: player.y, r: 115, life: 0.5, max: 0.5, t: 0, live: true });
  }
  for (const f of spellFx) {
    f.life -= dt; f.t += dt;
    if (f.live && player && player.cyclone > 0) { f.life = 0.4; f.max = Math.max(f.max || 0, 0.4); f.x = player.x; f.y = player.y; }
    if (f.max > 0 && f.life > f.max && !f.live) f.life = f.max;
  }
  if (spellFx.some(f => f.life <= 0)) spellFx = spellFx.filter(f => f.life > 0);
}

function polyPath(cx, cy, n, r, rot, star) {
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = rot + i * Math.PI * 2 / n;
    const rr = star && (i & 1) ? r * 0.45 : r;
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawCross(cx, cy, r, w) {
  ctx.lineWidth = w || 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
  ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
  ctx.stroke();
}

function drawSpellFx() {
  for (const f of spellFx) {
    const a = clamp01(f.life / (f.max > 0 ? f.max : 0.4));
    const grow = 1 - a * 0.35;
    const R = Math.max(0, (f.r > 0 ? f.r : 0) * (0.55 + 0.55 * (1 - a)));
    ctx.save();
    ctx.globalAlpha = Math.min(1, a * 1.15);
    const k = f.kind;
    if (k === 'whirl') {
      ctx.strokeStyle = '#ffd27a';
      ctx.lineWidth = 5;
      for (let i = 0; i < 3; i++) {
        const ang = f.t * 10 + i * 2.094;
        ctx.beginPath();
        ctx.arc(f.x, f.y, (f.live ? 100 : R) * (0.7 + i * 0.12), ang, ang + 1.6);
        ctx.stroke();
      }
      ctx.globalAlpha = a * 0.25;
      ctx.fillStyle = '#ffd27a';
      ctx.beginPath(); ctx.arc(f.x, f.y, f.live ? 100 : R, 0, 7); ctx.fill();
    } else if (k === 'nova-ice') {
      ctx.fillStyle = '#b8e8ff';
      ctx.strokeStyle = '#7fb8ff';
      ctx.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        const ang = f.t * 2 + i * 0.628;
        const rr = R * 0.75;
        const x = f.x + Math.cos(ang) * rr, y = f.y + Math.sin(ang) * rr;
        const s = 7 + 5 * grow;
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang + Math.PI / 4);
        ctx.fillRect(-s, -s, s * 2, s * 2);
        ctx.strokeRect(-s, -s, s * 2, s * 2);
        ctx.restore();
      }
      ctx.globalAlpha = a * 0.2;
      ctx.beginPath(); ctx.arc(f.x, f.y, R, 0, 7); ctx.fill();
    } else if (k === 'nova-fire' || k === 'ringfire') {
      ctx.strokeStyle = '#ff8a3c';
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = a * (0.8 - i * 0.2);
        ctx.beginPath(); ctx.arc(f.x, f.y, R * (0.55 + i * 0.22), 0, 7); ctx.stroke();
      }
      ctx.fillStyle = '#ffd27a';
      for (let i = 0; i < 12; i++) {
        const ang = i * 0.524 + f.t * 3;
        const x = f.x + Math.cos(ang) * R, y = f.y + Math.sin(ang) * R;
        ctx.globalAlpha = a * 0.9;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(ang) * 10, y + Math.sin(ang) * 10);
        ctx.lineTo(x + Math.cos(ang + 2.3) * 6, y + Math.sin(ang + 2.3) * 6);
        ctx.lineTo(x + Math.cos(ang - 2.3) * 6, y + Math.sin(ang - 2.3) * 6);
        ctx.closePath(); ctx.fill();
      }
    } else if (k === 'net') {
      ctx.strokeStyle = '#5ec8c0';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(f.x, f.y, R, 0, 7); ctx.stroke();
      const step = Math.max(16, R / 4);
      ctx.globalAlpha = a * 0.7;
      ctx.beginPath();
      for (let x = f.x - R; x <= f.x + R; x += step) {
        const h = Math.sqrt(Math.max(0, R * R - (x - f.x) * (x - f.x)));
        ctx.moveTo(x, f.y - h); ctx.lineTo(x, f.y + h);
      }
      for (let y = f.y - R; y <= f.y + R; y += step) {
        const h = Math.sqrt(Math.max(0, R * R - (y - f.y) * (y - f.y)));
        ctx.moveTo(f.x - h, y); ctx.lineTo(f.x + h, y);
      }
      ctx.stroke();
    } else if (k === 'shadow') {
      ctx.fillStyle = '#c8b8e0';
      ctx.strokeStyle = '#6a5a8a';
      ctx.lineWidth = 2;
      polyPath(f.x, f.y, 8, R * 0.7, f.t * 4, true);
      ctx.globalAlpha = a * 0.85; ctx.fill(); ctx.stroke();
      ctx.globalAlpha = a * 0.3;
      ctx.beginPath(); ctx.arc(f.x, f.y, R, 0, 7); ctx.fill();
    } else if (k === 'holy') {
      ctx.strokeStyle = '#f5e6a0';
      ctx.shadowColor = '#ffe98a';
      ctx.shadowBlur = 8;
      drawCross(f.x, f.y, R * 0.7, 6);
      ctx.shadowBlur = 0;
      ctx.globalAlpha = a * 0.45;
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const ang = i * 0.785;
        ctx.beginPath();
        ctx.moveTo(f.x, f.y);
        ctx.lineTo(f.x + Math.cos(ang) * R, f.y + Math.sin(ang) * R);
        ctx.stroke();
      }
    } else if (k === 'timber') {
      const ang = f.ang || 0, ux = Math.cos(ang), uy = Math.sin(ang);
      ctx.strokeStyle = '#c4a06a';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(f.x, f.y);
      ctx.lineTo(f.x + ux * R, f.y + uy * R);
      ctx.stroke();
      ctx.fillStyle = '#8bc46a';
      for (let i = 0; i < 6; i++) {
        const t = 0.2 + i * 0.14;
        const px = f.x + ux * R * t, py = f.y + uy * R * t;
        const side = (i % 2 ? 1 : -1);
        const lx = px + -uy * 14 * side, ly = py + ux * 14 * side;
        polyPath(lx, ly, 5, 6, ang + i, false);
        ctx.fill();
      }
    } else if (k === 'summon') {
      ctx.strokeStyle = '#b89ae8';
      ctx.fillStyle = '#b89ae8';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(f.x, f.y, R * 0.7, 0, 7); ctx.stroke();
      for (let i = 0; i < 5; i++) {
        const ang = f.t * 3 + i * 1.256;
        polyPath(f.x + Math.cos(ang) * R * 0.55, f.y + Math.sin(ang) * R * 0.55, 5, 8, ang, true);
        ctx.globalAlpha = a * 0.9; ctx.fill();
      }
    } else if (k === 'strike') {
      ctx.strokeStyle = '#c8b070';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      const ang = f.ang || 0;
      for (let i = -1; i <= 1; i++) {
        const a2 = ang + i * 0.28;
        ctx.beginPath();
        ctx.moveTo(f.x + Math.cos(a2) * 10, f.y + Math.sin(a2) * 10);
        ctx.lineTo(f.x + Math.cos(a2) * R, f.y + Math.sin(a2) * R);
        ctx.stroke();
      }
    } else if (k === 'trap') {
      ctx.strokeStyle = '#8fbc6a';
      ctx.fillStyle = '#8fbc6a44';
      ctx.lineWidth = 3;
      const s = R;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(f.x - s, f.y - s, s * 2, s * 2, 8);
      else ctx.rect(f.x - s, f.y - s, s * 2, s * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8fbc6a';
      for (let i = 0; i < 4; i++) {
        const ang = i * 1.57 + 0.4;
        polyPath(f.x + Math.cos(ang) * s * 0.7, f.y + Math.sin(ang) * s * 0.7, 5, 5, ang, false);
        ctx.fill();
      }
    } else if (k === 'ourania') {
      ctx.strokeStyle = '#7ec8e8';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(f.x, f.y, R, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.arc(f.x, f.y, R * 0.6, 0, 7); ctx.stroke();
      ctx.fillStyle = '#b8ecff';
      for (let i = 0; i < 4; i++) {
        const ang = i * 1.57 + f.t;
        const x = f.x + Math.cos(ang) * R * 0.8, y = f.y + Math.sin(ang) * R * 0.8;
        const s = 6;
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
        ctx.fillRect(-s, -s, s * 2, s * 2);
        ctx.restore();
      }
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawShot(s) {
  const style = s.shape || (player && player.style) || 'melee';
  const x0 = s.x, y0 = s.y, x1 = s.tx, y1 = s.ty;
  const ang = Math.atan2(y1 - y0, x1 - x0);
  const col = s.col;
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineCap = 'round';
  ctx.lineWidth = (s.thick || 2.5) + 0.8;
  if (style === 'magic' || style === 'runecrafter') {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    const ssz = style === 'runecrafter' ? 6 : 7;
    ctx.save(); ctx.translate(x1, y1); ctx.rotate(ang + Math.PI / 4);
    ctx.fillRect(-ssz, -ssz, ssz * 2, ssz * 2);
    ctx.strokeStyle = '#fff8'; ctx.lineWidth = 1; ctx.strokeRect(-ssz, -ssz, ssz * 2, ssz * 2);
    ctx.restore();
  } else if (style === 'ranged' || style === 'hunter' || style === 'slayer') {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    const ah = 11;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - Math.cos(ang - 0.4) * ah, y1 - Math.sin(ang - 0.4) * ah);
    ctx.lineTo(x1 - Math.cos(ang + 0.4) * ah, y1 - Math.sin(ang + 0.4) * ah);
    ctx.closePath(); ctx.fill();
  } else if (style === 'priest') {
    ctx.lineWidth = (s.thick || 2.5) + 1.4;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = '#fff8d0';
    drawCross(x1, y1, 8, 3);
  } else if (style === 'firemaker') {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x1 + Math.cos(ang) * 6, y1 + Math.sin(ang) * 6);
    ctx.lineTo(x1 + Math.cos(ang + 2.4) * 7, y1 + Math.sin(ang + 2.4) * 7);
    ctx.lineTo(x1 + Math.cos(ang - 2.4) * 7, y1 - 0 + Math.sin(ang - 2.4) * 7);
    ctx.closePath(); ctx.fill();
  } else if (style === 'fisher') {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x1, y1, 6, ang - 0.2, ang + 2.6);
    ctx.stroke();
  } else if (style === 'necromancer') {
    ctx.globalAlpha = 0.7;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(x1, y1, 6, 0, 7); ctx.fill();
    polyPath(x1, y1 - 2, 5, 5, elapsed * 4, true); ctx.fill();
  } else if (style === 'thief') {
    ctx.lineWidth = (s.thick || 2.5) + 0.4;
    ctx.beginPath();
    ctx.arc(x0, y0, 18, ang - 0.7, ang + 0.15);
    ctx.stroke();
  } else {
    // melee / woodcutter: a readable slash arc instead of a thin line
    const rad = Math.hypot(x1 - x0, y1 - y0) * 0.55 || 22;
    ctx.lineWidth = (s.thick || 2.5) + 1.6;
    ctx.beginPath();
    ctx.arc(x0, y0, rad, ang - 0.7, ang + 0.55);
    ctx.stroke();
  }
}

function sizeMini() {
  const cv = $('miniCv');
  if (!cv) return;
  const css = cv.clientWidth || 96;
  const d = Math.min(2, window.devicePixelRatio || 1);
  const px = Math.max(64, Math.round(css * d));
  if (cv.width !== px) { cv.width = px; cv.height = px; }
}

let miniAt = -1;

function drawMinimap(force) {
  const cv = $('miniCv');
  if (!cv || !hudPref.minimap || !playing || !player) return;
  if (!force && elapsed - miniAt < 0.05) return;
  miniAt = elapsed;
  sizeMini();
  const m = cv.getContext('2d');
  const S = cv.width, r = S / 2;
  const worldR = 520;
  const sc = r / worldR;
  m.setTransform(1, 0, 0, 1, 0, 0);
  m.clearRect(0, 0, S, S);
  m.save();
  m.beginPath(); m.arc(r, r, r - 1, 0, 7); m.clip();
  m.fillStyle = '#102018';
  m.fillRect(0, 0, S, S);
  // faint ring
  m.strokeStyle = '#2a3a2e'; m.lineWidth = 1;
  m.beginPath(); m.arc(r, r, r * 0.66, 0, 7); m.stroke();
  const toX = x => r + (x - player.x) * sc;
  const toY = y => r + (y - player.y) * sc;
  const clampEdge = (x, y, pad) => {
    const dx = x - r, dy = y - r, d = Math.hypot(dx, dy);
    const max = r - pad;
    if (d > max && d > 0) return { x: r + dx / d * max, y: r + dy / d * max, out: true };
    return { x, y, out: false };
  };
  // enemy density: grid-sample, cap markers
  const cell = 18;
  const dens = new Map();
  let nMark = 0;
  const eliteMarks = [];
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    if (e.boss) continue;
    const p = clampEdge(toX(e.x), toY(e.y), 4);
    if (e.elite) { eliteMarks.push(p); continue; }
    const gx = Math.floor(p.x / cell), gy = Math.floor(p.y / cell);
    const key = gx + ',' + gy;
    const slot = dens.get(key);
    if (slot) { slot.n++; slot.x += p.x; slot.y += p.y; }
    else dens.set(key, { x: p.x, y: p.y, n: 1 });
  }
  m.fillStyle = '#d45a52';
  for (const slot of dens.values()) {
    if (nMark >= 48) break;
    const x = slot.x / slot.n, y = slot.y / slot.n;
    const rad = slot.n > 3 ? 2.8 : slot.n > 1 ? 2.2 : 1.7;
    m.globalAlpha = Math.min(1, 0.55 + slot.n * 0.15);
    m.beginPath(); m.arc(x, y, rad * (S / 96), 0, 7); m.fill();
    nMark++;
  }
  m.globalAlpha = 1;
  m.fillStyle = '#ff9a3c';
  for (const p of eliteMarks) {
    m.beginPath(); m.arc(p.x, p.y, 3.2 * (S / 96), 0, 7); m.fill();
  }
  // chests
  m.fillStyle = '#ffd24a';
  m.strokeStyle = '#5e3818';
  m.lineWidth = 1;
  for (const c of chests) {
    const p = clampEdge(toX(c.x), toY(c.y), 5);
    const s = c.royal ? 5 : 3.4;
    m.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    m.strokeRect(p.x - s / 2, p.y - s / 2, s, s);
  }
  if (BUFF19D2) { m.fillStyle = '#c08aff'; for (const b of mapBuffs) { const p = clampEdge(toX(b.x), toY(b.y), 5); m.beginPath(); m.arc(p.x, p.y, 2.6, 0, 7); m.fill(); } } // 0.19d2
  // ground items
  for (const g of groundItems) {
    const p = clampEdge(toX(g.x), toY(g.y), 3);
    m.fillStyle = g.takeHome ? '#ffd24a' : '#8ecf7a';
    m.beginPath(); m.arc(p.x, p.y, g.takeHome ? 3.2 : 2, 0, 7); m.fill();
  }
  // 0.13a: magnet pickups
  for (const mag of magnets) {
    const p = clampEdge(toX(mag.x), toY(mag.y), 5);
    const pulse = 0.7 + 0.3 * Math.sin((mag.t || 0) * 6);
    m.fillStyle = '#7ae0ff';
    m.strokeStyle = '#ffd24a';
    m.lineWidth = 1.5;
    m.globalAlpha = pulse;
    m.beginPath(); m.arc(p.x, p.y, 4.2 * (S / 96), 0, 7); m.fill();
    m.stroke();
    m.globalAlpha = 1;
  }
  if (EVENTS19E) ev19eDrawMinimap(m, toX, toY, clampEdge, S); // 0.19e
  // penance horn
  if (eventInvite) {
    const p = clampEdge(toX(eventInvite.x), toY(eventInvite.y), 5);
    m.strokeStyle = '#e8c86a'; m.lineWidth = 2;
    m.beginPath(); m.arc(p.x, p.y, 5, 0, 7); m.stroke();
  }
  // 0.14a: Extraction Shrine
  if (extractShrine) {
    const p = clampEdge(toX(extractShrine.x), toY(extractShrine.y), 6);
    const pulse = 0.75 + 0.25 * Math.sin((extractShrine.t || 0) * 5);
    const sz = 5 * (S / 96);
    m.fillStyle = '#ffe27a';
    m.strokeStyle = '#3a2a08';
    m.lineWidth = 1.5;
    m.globalAlpha = pulse;
    m.beginPath();
    m.moveTo(p.x, p.y - sz);
    m.lineTo(p.x + sz, p.y);
    m.lineTo(p.x, p.y + sz);
    m.lineTo(p.x - sz, p.y);
    m.closePath(); m.fill(); m.stroke();
    m.globalAlpha = 1;
  }
  // dragon
  if (boss) {
    const p = clampEdge(toX(boss.x), toY(boss.y), 7);
    m.fillStyle = '#e0402e';
    m.beginPath(); m.arc(p.x, p.y, 6 * (S / 96), 0, 7); m.fill();
    m.strokeStyle = '#ffd24a'; m.lineWidth = 1.5;
    m.stroke();
  }
  // player at center
  m.fillStyle = '#f3efe0';
  m.strokeStyle = (STY[player.style] && STY[player.style].col) || '#e8c56a';
  m.lineWidth = 2;
  m.beginPath(); m.arc(r, r, 3.4 * (S / 96), 0, 7); m.fill(); m.stroke();
  m.restore();
}

/* Audio */
/* 0.11b SFX: tiny Web Audio synth (no files, no libs). Retro / RuneScape-ish, soft on phone speakers. */
const SFX_KEY = 'laststand_sfx';

const AudioCtx = window.AudioContext || window.webkitAudioContext;

let sfxPref = { on: true, vol: 0.35 };

let actx = null, sfxMaster = null;

const sfxNoiseMap = typeof WeakMap === 'function' ? new WeakMap() : null;

const sfxCool = Object.create(null);

let sfxBurst = [];

function persistSfx() {
  try { localStorage.setItem(SFX_KEY, JSON.stringify({ on: !!sfxPref.on, vol: +sfxPref.vol })); } catch (e) {}
}

function sfxApplyGain() {
  if (sfxMaster && actx) {
    const v = sfxPref.on ? sfxPref.vol : 0;
    try { sfxMaster.gain.setTargetAtTime(v, actx.currentTime, 0.02); } catch (e) { sfxMaster.gain.value = v; }
  }
}

function setSfxOn(on) { sfxPref.on = !!on; persistSfx(); sfxApplyGain(); }

function setSfxVol(v) { sfxPref.vol = Math.max(0, Math.min(1, +v || 0)); persistSfx(); sfxApplyGain(); }

function sfxNoiseBuf(ctx) {
  if (sfxNoiseMap && sfxNoiseMap.get(ctx)) return sfxNoiseMap.get(ctx);
  const n = Math.max(1, (ctx.sampleRate * 0.7) | 0);
  const b = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  if (sfxNoiseMap) sfxNoiseMap.set(ctx, b);
  return b;
}

function ensureAudio() {
  try {
    if (!AudioCtx) return null;
    if (!actx) {
      actx = new AudioCtx();
      sfxMaster = actx.createGain();
      sfxMaster.gain.value = sfxPref.on ? sfxPref.vol : 0;
      sfxMaster.connect(actx.destination);
    }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  } catch (e) { return null; }
}

function sfxGain(ctx, dest, t, peak, atk, dur) {
  const g = ctx.createGain();
  const p = Math.max(0.0002, peak);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(p, t + Math.max(0.004, atk));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(dest);
  return g;
}

function sfxTone(ctx, dest, t, type, f0, f1, peak, atk, dur, lp) {
  const g = sfxGain(ctx, dest, t, peak, atk, dur);
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(Math.max(20, f0), t);
  if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur * 0.92);
  if (lp) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lp;
    f.Q.value = 0.7;
    o.connect(f); f.connect(g);
  } else o.connect(g);
  o.start(t); o.stop(t + dur + 0.02);
}

function sfxNoise(ctx, dest, t, peak, atk, dur, typ, f0, f1, q) {
  const g = sfxGain(ctx, dest, t, peak, atk, dur);
  const src = ctx.createBufferSource();
  src.buffer = sfxNoiseBuf(ctx);
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = typ || 'lowpass';
  f.frequency.setValueAtTime(Math.max(40, f0), t);
  if (f1) f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  if (q) f.Q.value = q;
  src.connect(f); f.connect(g);
  src.start(t); src.stop(t + dur + 0.02);
}

function sfxNote(ctx, dest, t, freq, peak, dur, type, lp) {
  sfxTone(ctx, dest, t, type || 'triangle', freq, freq, peak, 0.01, dur, lp || 3200);
}

function playSfxInto(ctx, dest, type, t, opt) {
  const jitter = (opt && opt.jit === 0) ? 1 : (1 + (Math.random() - 0.5) * ((opt && opt.jit) || 0.1));
  const J = (f) => Math.max(20, f * jitter);
  if (type === 'hit') {
    sfxNoise(ctx, dest, t, 0.42, 0.004, 0.07, 'bandpass', J(1400), J(500), 0.9);
    sfxTone(ctx, dest, t, 'triangle', J(190), J(85), 0.40, 0.005, 0.1, 1800);
  } else if (type === 'crit') {
    sfxNoise(ctx, dest, t, 0.38, 0.004, 0.08, 'bandpass', J(1800), J(700), 0.8);
    sfxTone(ctx, dest, t, 'triangle', J(260), J(110), 0.36, 0.005, 0.12, 2000);
    sfxNote(ctx, dest, t + 0.02, J(740), 0.20, 0.12, 'triangle', 3000);
    sfxNote(ctx, dest, t + 0.06, J(1110), 0.14, 0.1, 'sine', 3200);
  } else if (type === 'cast') {
    sfxNoise(ctx, dest, t, 0.20, 0.01, 0.1, 'highpass', 900, 1800, 0.5);
    sfxTone(ctx, dest, t, 'sine', J(420), J(760), 0.28, 0.01, 0.13, 2800);
    sfxNote(ctx, dest, t + 0.04, J(880), 0.12, 0.1, 'triangle', 3000);
  } else if (type === 'kill') {
    sfxTone(ctx, dest, t, 'triangle', J(240), J(90), 0.36, 0.006, 0.18, 1600);
    sfxNoise(ctx, dest, t, 0.22, 0.005, 0.12, 'lowpass', 900, 300, 0.5);
  } else if (type === 'hurt') {
    sfxNoise(ctx, dest, t, 0.30, 0.005, 0.12, 'bandpass', J(500), J(220), 0.8);
    sfxTone(ctx, dest, t, 'sine', J(180), J(80), 0.34, 0.006, 0.16, 1200);
  } else if (type === 'level') {
    const notes = [523, 659, 784, 1047, 1319];
    notes.forEach((f, i) => sfxNote(ctx, dest, t + i * 0.09, f, 0.32 - i * 0.025, 0.28, 'triangle', 3400));
  } else if (type === 'chest') {
    sfxNoise(ctx, dest, t, 0.36, 0.02, 0.28, 'bandpass', 320, 140, 1.2);
    sfxTone(ctx, dest, t, 'sine', 90, 55, 0.22, 0.02, 0.25, 400);
    [698, 880, 1175, 1568].forEach((f, i) => sfxNote(ctx, dest, t + 0.18 + i * 0.07, f, 0.26, 0.22, 'triangle', 3600));
  } else if (type === 'pickup') {
    sfxTone(ctx, dest, t, 'sine', J(880), J(1180), 0.28, 0.005, 0.08, 3200);
    sfxNote(ctx, dest, t + 0.045, J(1320), 0.20, 0.07, 'sine', 3400);
  } else if (type === 'boss') {
    sfxNoise(ctx, dest, t, 0.50, 0.04, 1.05, 'lowpass', 400, 120, 0.6);
    sfxTone(ctx, dest, t, 'sawtooth', 78, 36, 0.42, 0.05, 1.1, 280);
    sfxTone(ctx, dest, t + 0.08, 'triangle', 52, 28, 0.36, 0.06, 1.0, 220);
    sfxNoise(ctx, dest, t + 0.15, 0.22, 0.05, 0.5, 'bandpass', 600, 200, 1.0);
  } else if (type === 'death') {
    [220, 175, 131, 98].forEach((f, i) => sfxTone(ctx, dest, t + i * 0.14, 'triangle', f, f * 0.85, 0.36, 0.02, 0.4, 1400));
    sfxNoise(ctx, dest, t, 0.28, 0.02, 0.7, 'lowpass', 500, 80, 0.4);
  } else if (type === 'ui') {
    sfxNote(ctx, dest, t, 620, 0.16, 0.045, 'triangle', 2400);
    sfxNote(ctx, dest, t, 1240, 0.08, 0.03, 'sine', 2800);
  } else if (type === 'dash') {
    sfxNoise(ctx, dest, t, 0.26, 0.005, 0.12, 'lowpass', 700, 200, 0.5);
    sfxTone(ctx, dest, t, 'sine', J(110), J(50), 0.30, 0.008, 0.16, 800);
  } else if (type === 'special') {
    sfxTone(ctx, dest, t, 'triangle', J(280), J(140), 0.32, 0.01, 0.22, 2000);
    sfxNote(ctx, dest, t + 0.05, J(420), 0.16, 0.16, 'sine', 2400);
  } else if (type === 'fire') {
    sfxNoise(ctx, dest, t, 0.36, 0.02, 0.32, 'bandpass', 900, 280, 0.7);
    sfxTone(ctx, dest, t, 'sawtooth', J(240), J(70), 0.22, 0.02, 0.3, 900);
  }
}

function sfxAllowed(type) {
  if (!sfxPref.on || sfxPref.vol <= 0.001) return false;
  if (!actx || !sfxMaster) return false;
  const now = performance.now();
  sfxBurst = sfxBurst.filter(x => now - x < 50);
  if (sfxBurst.length >= 4) return false;
  const gap = type === 'hurt' ? 140 : type === 'ui' ? 50 : (type === 'hit' || type === 'kill' || type === 'crit' || type === 'cast' || type === 'pickup') ? 45 : 0;
  if (gap && sfxCool[type] && now - sfxCool[type] < gap) return false;
  if (gap) sfxCool[type] = now;
  sfxBurst.push(now);
  return true;
}

function sfx(type) {
  try {
    if (!sfxAllowed(type)) return;
    playSfxInto(actx, sfxMaster, type, actx.currentTime);
  } catch (e) {}
}

function bindSfxControls() {
  const t = $('sfxToggle'), v = $('sfxVol');
  if (t) {
    const paint = () => {
      t.textContent = sfxPref.on ? '🔊 Sound on' : '🔇 Sound off';
      t.setAttribute('aria-pressed', sfxPref.on ? 'true' : 'false');
    };
    paint();
    t.onclick = ev => {
      ev.stopPropagation();
      ensureAudio();
      setSfxOn(!sfxPref.on);
      paint();
      if (sfxPref.on) sfx('ui');
    };
  }
  if (v) {
    v.value = String(Math.round(sfxPref.vol * 100));
    v.oninput = () => {
      ensureAudio();
      setSfxVol((+v.value) / 100);
      if (!sfxPref.on) {
        setSfxOn(true);
        if (t) { t.textContent = '🔊 Sound on'; t.setAttribute('aria-pressed', 'true'); }
      }
    };
    v.onchange = () => { if (sfxPref.on) sfx('pickup'); };
  }
}

/* ========== RESIZE ========== */
function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  canvas.width = Math.floor(W * dpr);
  canvas.height = Math.floor(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (typeof player !== 'undefined' && player) applyStyle(player.style); // 0.4.1: re-cap range on rotate/resize
  if (typeof sizeMini === 'function') sizeMini();
}

/* ========== PLAYER ========== */
// 0.9c: every speed bonus uses the class base; dash displacement stays separate.
// 0.19e4: shop Boots live in p.shopMoveBonus, outside the in-run +40% cap.
// p.moveBonus is only speed gained during the run (Fleet-footed, tree speed, gear speed, tree penalties), capped at +40%.
function refreshMoveSpeed(p) {
  const base = p.baseSpeed || 185;
  p.speed = base * (1 + (p.shopMoveBonus || 0) + Math.min(0.40, p.moveBonus || 0));
}

function addMoveSpeed(p, bonus) {
  p.moveBonus = (p.moveBonus || 0) + bonus;
  refreshMoveSpeed(p);
}

function moveSpeed() {
  const base = player.baseSpeed || 185;
  const temporary = (buffs.boots > 0 ? 0.40 : 0) + (player.cyclone > 0 ? 0.20 : 0) + (penanceBuff > 0 ? 0.08 : 0);
  let spd = player.speed + base * temporary;
  // 0.19e4: with shop Boots, temporary boosts add on top of the shop and in-run bonuses.
  // With no shop Boots, keep the old class base × 1.40 ceiling so a fresh character moves as in 0.19e3.
  if (!((player.shopMoveBonus || 0) > 0)) spd = Math.min(base * 1.40, spd);
  // soulC / beacon self-slow is temporary and never goes through addMoveSpeed (speed cap stays intact)
  if (player.m && player.m.soulC && thralls.some(th => th.hp > 0)) spd *= 0.92;
  return spd;
}

function newPlayer() {
  return {
    x: W/2, y: H/2, r: 14,
    hp: 100, maxHp: 100,
    speed: 185, damage: 18,
    range: 95, rm: 1, rm2: 1,
    style: 'melee', level: 1, xp: 0, next: 8, // 0.7a: first level-up on the first kill (was 40)
    attackName: '', armor: 0, magnet: 90,
    crit: 0, multi: 0, sweep: 0, blast: 0, freeze: 0, kh: 0,
    coinBonus: 0, xpMul: 1,
    dashCd: 0, dashMax: 2.4, dashIframes: 0,
    specialCd: 0, specialMax: 8,
    invuln: 0, facing: 1,
    // 0.8a: Mastery. m = owned regular nodes for this run's class (m.zerk1 etc.)
    m: {}, critMul: 2.4, splashMul: 0.48, sweepMul: 0.4, sweepCard: 0, split: 0, dmgTaken: 1,
    shieldCd: 0, evN: 0, evT: 0, ambush: 0, leech: 0,
    // 0.8b capstone / Fisher state
    healMul: 1, armorCap: 0.65, dashCh: 1, dashChMax: 1, dashRegen: 0,
    cyclone: 0, hitN: 0, spellN: 0, feastT: 0, meatT: 0, meatMul: 1,
    fireWave: false, leechCap: 4, leechRate: 0.02, bloodShield: 0,
    netSpot: null, rootIgnore: 0,
    // 0.11a class state
    stealth: 0, backstab: 0, shadowX: 0, shadowY: 0,
    pray: 0, prayMax: 0, prayCd: 0, altar: null, sanctum: 0,
    kindleT: 0,
    slayerTask: null, slayerMark: null, slayerNewAt: 0,
    feats: {}, evo: null, fusion: null, evoSkipUntil: 0, fusSkipUntil: 0, evoGuardN: 0, evoGuardT: 0, evoShat: [], // 0.18d
    evos: [], abilDry: 0, abilSeen: 0, abilMul: null, abilDmgDone: {}, // 0.19a
    essence: 0, essenceMax: 40, runes: { air:0, fire:0, law:0, death:0 }, runeAltar: null, lawBlinkCd: 0,
    snareT: 0, trapArmed: 0, huntBuff: 0
  };
}

let decoys = [];

// 0.8b Shadow Step
let firePools = [];

// 0.8b Inferno
let woodLogs = [];

// 0.11a Woodcutter / Firemaker logs
let fires = [];

// 0.11a Firemaker ground fires
let thralls = [];

// 0.11a Necromancer (hard-capped)
let traps = [];

// 0.11a Hunter (hard-capped)
const THRALL_HARD_CAP = 4;

const TRAP_HARD_CAP = 3;

function armorCap() { return player.armorCap || 0.65; }

/* ========== 0.18c2: STAT CAPS — one table for every in-run stacking stat ========== */
// Raw values stay uncapped on the player; the game reads the capped value through capStat()/getters, so
// dropping a source (item swap) still works. Permanent progress (skills, renown, Store, Training, Mastery) is never capped.
// curve 'sqrt': full value to knee, then knee*sqrt(raw/knee) to max.  'half': full to knee, then half speed to max.
const STAT_CAPS = {
  cardDmg:   { knee: 3.0, max: 6.0, curve: 'sqrt', n: 'Card damage' },   // Keen edge (+ Ammo-pouch Twin shot) product
  itemDmg:   { max: 1.65, n: 'Gear damage' },
  crit:      { max: 0.75, n: 'Crit' },                                    // overflow becomes crit damage (critOver)
  critOver:  { max: 0.60 },
  critMul:   { max: 3.40, n: 'Crit damage' },
  atkSpeed:  { max: 4.0, n: 'Attack speed' },                             // cards+Training+gear vs base (0.30 card floor / 1.18 gear = x3.93: nobody loses)
  atkFloor:  { min: 0.15 },                                               // real swing timer never faster than 0.15 s
  hpCardPct: { knee: 0.60, max: 1.00, curve: 'half', n: 'Card health' },  // % of run-start max HP from cards
  killHeal:  { knee: 20, max: 30, curve: 'half', n: 'Heal per kill' },      // 0.19b2: worn kill heal only (Shark)
  regen:     { knee: 4, max: 6, curve: 'half', n: 'Regen' },              // 0.19b2: HP/s from worn regen (Manta) + card/tree regen together
  multi:     { max: 5, n: 'Extra targets' },
  sweep:     { max: 160, n: 'Sweep reach' },                            // pitch said 110; 4 Whirlwinds (the pick limit) already reach 152, so 110 would cut the melee card by 6:00
  blast:     { max: 140, n: 'Splash reach' },                           // pitch said 100; 4 Blast radius + Arcane focus reach 124
  netBonus:  { max: 100, n: 'Net reach' },
  coinCard:  { knee: 0.66, max: 1.10, curve: 'half', n: 'Coin cards' }    // the Store's coin ranks are not counted
};

let capsBitAt = null;

const capsHits = {};

let capErrNoted = false;

function capMark(key) { capsHits[key] = (capsHits[key] || 0) + 1; if (capsBitAt == null && typeof elapsed === 'number') capsBitAt = elapsed; }

function capCurve(c, raw) {
  if (c.min !== undefined && raw < c.min) return c.min;
  if (c.knee !== undefined && raw > c.knee) {
    const v = c.curve === 'half' ? c.knee + (raw - c.knee) / 2 : c.knee * Math.sqrt(raw / c.knee);
    return Math.min(c.max, v);
  }
  return c.max !== undefined ? Math.min(c.max, raw) : raw;
}

function capStat(key, raw) {
  try {
    const c = STAT_CAPS[key];
    if (!c || typeof raw !== 'number' || !isFinite(raw)) { if (!capErrNoted) { capErrNoted = true; noteErr('state', 'capStat ' + key + ' ' + raw, 'caps'); } return raw; }
    const v = capCurve(c, raw);
    if (v !== raw) capMark(key);
    return v;
  } catch (e) { if (!capErrNoted) { capErrNoted = true; noteErr('state', e, 'caps'); } return raw; }
}

function capState(key, raw) { // {v, capped (at the ceiling), slowing (past the knee)}
  const c = STAT_CAPS[key]; if (!c) return { v: raw, capped: false, slowing: false };
  const v = capCurve(c, raw);
  return { v, capped: c.max !== undefined && raw >= c.max - 1e-9 && v >= c.max - 1e-9, slowing: c.knee !== undefined && raw > c.knee + 1e-9 };
}

function critNow() { return capStat('crit', player.crit || 0); }

function critOverNow() { const c = player.crit || 0; return c > STAT_CAPS.crit.max ? capStat('critOver', c - STAT_CAPS.crit.max) : 0; }

function critMulNow() { const m = player.critMul || 2.4, o = critOverNow(); return o > 0 ? capStat('critMul', m + o) : (m > STAT_CAPS.critMul.max ? capStat('critMul', m) : m); }

function multiNow() { const m = player.multi || 0; return m > STAT_CAPS.multi.max ? capStat('multi', m) : m; }

function sweepNow() { const v = player.sweep || 0; return v > STAT_CAPS.sweep.max ? capStat('sweep', v) : v; }

function blastNow() { const v = (player.blast || 0) + (player.itemBlast || 0); return v > STAT_CAPS.blast.max ? capStat('blast', v) : v; }

function netNow() { const v = (player.netBonus || 0) + (player.itemNet || 0); return v > STAT_CAPS.netBonus.max ? capStat('netBonus', v) : v; }

function killHealNow(raw) { return raw > STAT_CAPS.killHeal.knee ? capStat('killHeal', raw) : raw; }

// 0.19b2 (Hatch): health-per-kill cards and tree nodes (p.kh) are regen now: 1 point = KH_REGEN HP/s (Bloodlust +6 -> 1.5 HP/s).
// Bloodthirst (p.khMove) counts only while moving. One cap on worn regen + this: full to the knee, then half speed to the max.
const KH_REGEN = 0.25;

function regenRaw(noMove) { if (!player) return 0; return healAmt(player.itemRegen || 0) + (typeof furyOutside19e3 === 'function' ? furyOutside19e3(1) : 1) * KH_REGEN * ((player.kh || 0) + (!noMove && player.moving ? (player.khMove || 0) : 0)); }

// 0.19e3
function regenNow() { const r = regenRaw(); return r > STAT_CAPS.regen.knee ? capStat('regen', r) : r; }

function coinCardRaw() { return Math.max(0, (Number(player.coinBonus) || 0) - (Number(player.coinShop) || 0)); }

function coinBonusNow() { const c = coinCardRaw(); return (Number(player.coinShop) || 0) + (c > STAT_CAPS.coinCard.knee ? capStat('coinCard', c) : c); }

function atkSpeedMul() { return 1 / ((player.rm2 || 1) / (player.itemAspd || 1)); }

// rm2 / itemAspd as the game uses it, with the x4.0 safety ceiling
function swingMul() { const r = (player.rm2 || 1) / (player.itemAspd || 1); const lo = 1 / STAT_CAPS.atkSpeed.max; if (r < lo) { capMark('atkSpeed'); return lo; } return r; }

function swingBase(rate, aspd) { const r = (player.rm2 || 1) / (player.itemAspd || 1), lo = 1 / STAT_CAPS.atkSpeed.max; if (r < lo) { capMark('atkSpeed'); return rate * lo / aspd; } return rate * (player.rm2 || 1) / aspd / (player.itemAspd || 1); }

// same float order as before
function swingInterval(base) { const f = STAT_CAPS.atkFloor.min; if (base < f) { capMark('atkFloor'); return f; } return base; }

// card damage: p.dmgRaw follows the old Keen-edge chain exactly (same rounding), so below the knee nothing changes
function capDamage(p) {
  if (!p || !(p.damageBase > 0) || !(p.dmgRaw > 0)) return;
  const ratio = p.dmgRaw / p.damageBase, c = STAT_CAPS.cardDmg;
  p.damage = ratio <= c.knee ? p.dmgRaw : Math.round(p.damageBase * capStat('cardDmg', ratio));
}

function cardDmgMul(p, m) { if (p.damageBase > 0) { p.dmgRaw = Math.round((p.dmgRaw || p.damage) * m); capDamage(p); } else p.damage = Math.round(p.damage * m); }

// % health cards: pct of run-start max HP (class + Store + Training + Mastery; gear excluded), never below 2/3 of the old flat
// value; card health counts in full to +60% of that base, then half, to a +100% ceiling. Returns the max HP added.
function addMaxHpPct(p, pct, oldFlat) {
  const base = p.hpBase || p.maxHp;
  const want = Math.max(Math.round(base * pct), Math.round(oldFlat * 2 / 3));
  const before = p.hpCardAdd || 0;
  p.hpCardRaw = (p.hpCardRaw || 0) + want;
  const eff = Math.round(base * capStat('hpCardPct', p.hpCardRaw / base));
  const add = Math.max(0, eff - before);
  p.hpCardAdd = before + add; p.maxHp += add;
  return add;
}

function hpCardPreview(pct, oldFlat) { // what the next card would add right now (card text)
  if (!player) return Math.round(oldFlat * 2 / 3);
  const base = player.hpBase || player.maxHp, want = Math.max(Math.round(base * pct), Math.round(oldFlat * 2 / 3));
  return Math.max(0, Math.round(base * capCurve(STAT_CAPS.hpCardPct, ((player.hpCardRaw || 0) + want) / base)) - (player.hpCardAdd || 0));
}

function capInit(p) { // end of start(): remember the run-start values the caps scale from
  p.damageBase = p.dmgRaw = p.damage; p.hpBase = p.maxHp; p.hpCardRaw = 0; p.hpCardAdd = 0; p.cardN = {};
  capsBitAt = null; for (const k in capsHits) delete capsHits[k];
}

function healAmt(n) { return n * (player.healMul || 1); }

// 0.8b Barbarian Fury halves food heals
// 0.19e3 (Option A): with Barbarian Fury, ALL outside healing is halved. Paths that already pass through healAmt() (or the Phoenix healMul check)
// are halved there already, so this gate skips them (no double-halving). Barbarian Fury's own under-30% on-hit leech is tagged 'fury' and stays full.
function fury19e3On() { return typeof FURY19E3 !== 'undefined' && FURY19E3 && !!player && !!player.m && !!player.m.zerkC; }

function furyOutside19e3(n) { return fury19e3On() ? n * 0.5 : n; }

// for heals that bypass healP() and never used healAmt (potions)
/* ========== 0.18b: HEALTH RULES — one budget for every in-run heal ========== */
// R1 One gate: every in-run heal (kill-heal, lifesteal, prayer/ward, specials, food passives, item regen, thralls...) goes through healP().
//    One-off level-up card heals (Mending's +10, eating a Lobster card) are rewards, not sustain, and are not gated.
// R2 Heal budget: a bucket refills at HEAL_RATE[class] x max HP per second and holds HEAL_BURST seconds of refill. Heal beyond it is lost.
//    Before 5:00 the gate is off (0.18a early game untouched). 5:00-10:00 the budget is x3, tightening to x1 at 20:00.
// R3 Active play: after ROOT_AFTER s without moving you are Rooted: heals AND the budget refill ramp down to ROOT_FLOOR[class] over ROOT_RAMP s.
//    Any movement clears it at once. (From 5:00.)
// R4 Diminishing returns: every source shares the one bucket, so stacking more heal sources gives less and less.
// R5 Wounded: from 20:00 an elite's touch wounds you for WOUND_T s: heals x WOUND_MUL.
const HEAL_RATE = { melee: 0.018, priest: 0.022, necromancer: 0.015, fisher: 0.014, magic: 0.008, _: 0.010 };

const ROOT_FLOOR = { priest: 0.45, melee: 0.25, _: 0.35 };

const HEAL_BURST = 8, HEAL_GATE_AT = 300, ROOT_AFTER = 2.5, ROOT_RAMP = 2, WOUND_AT = 1200, WOUND_T = 2.5, WOUND_MUL = 0.5;

let healStats = { by: {}, ask: {}, lost: 0, asked: 0, got: 0 };

let rootHinted = false;

function healGateOn() { return playing && elapsed >= HEAL_GATE_AT; }

function healCapMul() { return elapsed < 600 ? 3 : elapsed < 1200 ? 3 - 2 * (elapsed - 600) / 600 : 1; }

function healRatePct() { const s = player && player.style; return (HEAL_RATE[s] || HEAL_RATE._) * healCapMul() * (fortE > 0 ? 1 + (FORT_TOP.cap[s] !== undefined ? FORT_TOP.cap[s] : FORT_TOP.cap._) * fortEff() : 1); }

// 0.18c: x(1+e)
function healRateNow() { return player ? healRatePct() * player.maxHp : 0; }

function rootK() { if (!player || elapsed < HEAL_GATE_AT) return 0; return Math.max(0, Math.min(1, ((player.stillT || 0) - ROOT_AFTER) / ROOT_RAMP)); }

function healEff() {
  const fl = rootFloor();
  let k = 1 - (1 - fl) * rootK();
  if ((player.woundT || 0) > 0) k *= woundMul();
  return k;
}

function rootFloor() { const st = player && player.style; const b = ROOT_FLOOR[st] !== undefined ? ROOT_FLOOR[st] : ROOT_FLOOR._; const t = FORT_TOP.root[st] !== undefined ? FORT_TOP.root[st] : FORT_TOP.root._; return fortLerp(b, t); }

function woundMul() { return fortLerp(WOUND_MUL, FORT_TOP.woundMul); }

function woundTime() { return fortLerp(WOUND_T, FORT_TOP.woundT); }

function resetHealRules() { fortSet(); healStats = { by: {}, ask: {}, lost: 0, asked: 0, got: 0 }; rootHinted = false; if (player) { player.healBank = null; player.woundT = 0; } }

function healTick(dt) {
  if (!player) return;
  if (player.woundT > 0) player.woundT = Math.max(0, player.woundT - dt);
  if (!healGateOn()) { player.healBank = null; return; }
  const r = healRateNow(), cap = r * HEAL_BURST;
  player.healBank = player.healBank == null ? cap : Math.min(cap, player.healBank + r * healEff() * dt); // Rooted/Wounded also slow the refill, so a cap-limited heal is cut too
  if (!rootHinted && rootK() >= 0.5 && player.hp < player.maxHp) { rootHinted = true; try { toast('⚠ Rooted: standing still weakens your healing. Keep moving!'); } catch (e) {} }
}

// n = heal amount (after healAmt where the old code used it); over = allowed overheal above max HP (brew)
function healP(n, src, over, pre) { // 0.19e3: pre = true when n already went through healAmt()
  if (!player || !(n > 0) || !(player.hp > 0)) return 0;
  if (!pre && src !== 'fury' && fury19e3On()) n *= 0.5; // 0.19e3 Barbarian Fury: outside healing halved once
  const room = player.maxHp + (over || 0) - player.hp;
  if (room <= 0) return 0;
  let a = Math.min(n, room);
  const k = src || 'other';
  healStats.asked += a; healStats.ask[k] = (healStats.ask[k] || 0) + a;
  if (healGateOn()) {
    a *= healEff();
    if (player.healBank == null) player.healBank = healRateNow() * HEAL_BURST;
    a = Math.max(0, Math.min(a, player.healBank));
    player.healBank -= a;
  }
  player.hp += a;
  healStats.got += a; healStats.lost += Math.min(n, room) - a;
  healStats.by[k] = (healStats.by[k] || 0) + a;
  return a;
}

function fortInfoHtml() { // 0.18c: one Fortitude line in the pause menu
  if (!playing || !player) return '';
  const nm = (CLASS_INFO[player.style] || {}).name || player.style;
  let t = '🛡 Fortitude <b>' + fortPct() + '%</b> (' + nm + ': skill, Mastery, Store, Training)';
  if (fortF < 1) t += ' · raise it to stand still longer';
  else t += ' · standing still costs less' + (elapsed >= FORT_FADE_AT ? ' (fading past ' + fmt(FORT_FADE_AT) + ')' : '') + ' (Rooted ' + Math.round(rootFloor() * 100) + '% heals' + (player.style === 'melee' ? ', Planted +' + Math.round(plantTaken() * 100) + '% taken' : '') + ')';
  if (elapsed >= WEARY_AT) t += ' · from 20:00 standing still also weakens your attacks (−' + Math.round(fortLerp(WEARY_MAX, WEARY_TOP) * 100) + '%, then worse the longer you stay' + (GUARD_TOP > 0 && fortF >= 1 ? '; Fortitude guards you −' + Math.round(GUARD_TOP * fortEff() * 100) + '% damage taken' : '') + ') and after ' + Math.round(fortLerp(SW_AFTER, SW_AFTER_TOP)) + 's the horde hits harder';
  if (fortF >= 50 && FORT_GLASS.includes(player.style)) t += ' · this class has little healing, so it still can\'t park';
  return '<div class="mstab" id="fortLine">' + t + '</div>';
}

function healInfoHtml() { // 0.18b: one line in the pause menu so the rules are visible
  if (!playing || !player) return '';
  if (elapsed < HEAL_GATE_AT) return '<div class="mstab">❤ Healing: no cap yet (the heal cap starts at 5:00)</div>';
  return '<div class="mstab">❤ Healing cap <b>' + healRateNow().toFixed(1) + ' HP/s</b> (' + (healRatePct() * 100).toFixed(1) + '% max HP' + (healCapMul() > 1.01 ? ', ×' + healCapMul().toFixed(1) + ' early bonus' : '') + ') · standing still over ' + ROOT_AFTER + 's weakens healing' + (elapsed >= WOUND_AT ? ' · elite hits wound (heals ×' + (+woundMul().toFixed(2)) + ')' : '') + '</div>';
}

function lobsterHeal(p) { const M = p.m || {}; const r = M.cook2 ? [0.41, 65] : M.cook1 ? [0.32, 50] : [0.25, 40]; return Math.max(r[1], Math.round(p.maxHp * r[0])); }

function eatLobster(p) { // 0.8b Cook: shared lobster-card apply
  p.ateLobster = true;
  const M = p.m || {};
  const heal = lobsterHeal(p); // 0.18c2: % of max HP (was 55 / 70 / 90 flat)
  p.hp = Math.min(p.maxHp, p.hp + healAmt(heal));
  if (M.cook2) { const a = addMaxHpPct(p, 0.05, 12); p.hp = Math.min(p.maxHp, p.hp + healAmt(a)); }
  if (M.cook3 || M.cookC) { p.meatT = 5; p.meatMul = 1.15; }
  if (M.cook4) p.specialCd = Math.max(0, p.specialCd - 3);
  healSplat(healAmt(heal), p.x, p.y - 28);
}

const STY = {
  melee:  { n:'Melee',  sk:'Attack', w:['Bronze scimitar','Iron scimitar','Steel scimitar','Mithril scimitar','Rune scimitar','Dragon scimitar'],
            range:100, dmg:1.28, rate:0.58, col:'#ffd27a', specialName:'Whirlwind' },
  ranged: { n:'Ranged', sk:'Ranged', w:['Shortbow','Oak shortbow','Willow shortbow','Maple shortbow','Yew shortbow','Magic shortbow'],
            range:200, dmg:0.88, rate:0.68, col:'#9be58a', specialName:'Barrage' },
  magic:  { n:'Magic',  sk:'Magic',  w:['Wind Strike','Water Bolt','Earth Bolt','Fire Blast','Fire Surge','Ice Barrage'],
            range:225, dmg:0.85, rate:0.95, col:'#7fb8ff', specialName:'Arcane Nova' }
};

const ORDER = ['melee','ranged','magic','fisher','woodcutter','thief','priest','firemaker','necromancer','slayer','hunter','runecrafter'];

function maxSkillLevel() { // 0.11a: highest saved class skill (old and new classes)
  let m = 1;
  for (const k in STY) m = Math.max(m, sLvl(k) || 0);
  return m;
}

// 0.11a testing: the 8 new classes stay unlocked until Hatch approves gates. Fisher still uses its live gate.
const UNLOCK_GATES_ON = true;

function classUnlocked(k) {
  if (k === 'fisher') return fisherUnlocked();
  if (!UNLOCK_GATES_ON) return true;
  if (k === 'woodcutter') return woodcutterUnlocked();
  if (k === 'thief') return thiefUnlocked();
  if (k === 'priest') return priestUnlocked();
  if (k === 'firemaker') return firemakerUnlocked();
  if (k === 'necromancer') return necromancerUnlocked();
  if (k === 'slayer') return slayerUnlocked();
  if (k === 'hunter') return hunterUnlocked();
  if (k === 'runecrafter') return runecrafterUnlocked();
  return true;
}

function unlockHint(k) {
  return ({
    fisher: '🔒 Locked — any class level 5',
    woodcutter: '🔒 Locked — survive 3:00',
    thief: '🔒 Locked — any class level 10',
    priest: '🔒 Locked — slay the dragon',
    firemaker: '🔒 Locked — survive 8:00 or 2 dragons',
    necromancer: '🔒 Locked — Magic level 10',
    slayer: '🔒 Locked — 8 chests or any class level 12',
    hunter: '🔒 Locked — survive 5:00 (or 6:00 with 3 chests)',
    runecrafter: '🔒 Locked — Magic & Ranged 8, or spend 500 coins'
  })[k] || '';
}

function unlockToast(k) {
  return ({
    fisher: 'Reach level 5 with any class to unlock Fisher',
    woodcutter: 'Survive 3:00 in a run to unlock Woodcutter',
    thief: 'Reach level 10 with any class to unlock Thief',
    priest: 'Slay the King Black Dragon once to unlock Priest',
    firemaker: 'Survive 8:00 in a run, or slay 2 dragons, to unlock Firemaker',
    necromancer: 'Reach Magic level 10 to unlock Necromancer',
    slayer: 'Open 8 timed chests, or reach level 12 with any class, to unlock Slayer',
    hunter: 'Survive 5:00, or finish a run of 6:00 with 3 chests, to unlock Hunter',
    runecrafter: 'Reach Magic and Ranged level 8, or spend 500 coins in the shop, to unlock Runecrafter'
  })[k] || ('Unlock ' + k);
}

function lvl(xp) {
  let l = 1, n = 55;
  while (xp >= n && l < 40) { xp -= n; l++; n = Math.floor(n * 1.22 + 18); }
  return l;
}

function sLvl(k) { return lvl(save.sk[k]); }

function applyStyle(k) {
  player.style = k;
  const d = STY[k];
  const l = sLvl(k);
  // 0.4.1: cap range to what's visible on screen so nothing gets shot offscreen
  // 0.11a: Thief dagger and Woodcutter axe stay short (no 140px floor)
  const floor = (k === 'thief' || k === 'woodcutter') ? 80 : 140;
  player.range = Math.max(floor, Math.min(d.range * player.rm, 0.48 * Math.min(W, H)));
  if (player.m && player.m.harpC) player.range = Math.max(80, player.range - 15); // 0.8b Karambwan Spike drawback
  const wIdx = Math.min(5, Math.floor((l - 1) / 5));
  const uniq = player.itemUnique;
  player.attackName = (uniq ? uniq.n : d.w[wIdx]) + ' · ' + d.sk + ' ' + l;
  // 0.10a: item range (crystal bow, d'hide) after the screen cap, still keep it on-screen
  { const xr = (player.itemRange || 0) + (player.cardRange || 0); if (xr) player.range = Math.min(0.48 * Math.min(W, H), player.range + xr); } // 0.18c2: card range is separate from gear
  capDamage(player); // 0.18c2 card-damage soft cap
}

function gain(d) {
  const k = player.style;
  const before = sLvl(k);
  save.sk[k] += d * 0.55 * ((player.xpMul || 1) + (player.itemGloryX || 0) + (player.itemXp || 0));
  const after = sLvl(k);
  if (after > before) {
    toast('Congratulations! Your ' + STY[k].sk + ' level is now ' + after + '.');
    applyStyle(k);
    persist();
    sfx('level');
  }
}

/* ========== START ========== */

// 0.12b: leftover level-up timers/listeners must not outlive the run.
function cancelLevelUi() {
  if (levelSafetyTimer) { clearTimeout(levelSafetyTimer); levelSafetyTimer = 0; }
  if (levelSafetyTap) {
    document.removeEventListener('pointerdown', levelSafetyTap, true);
    levelSafetyTap = null;
  }
  leveling = false;
  chestPicking = false; // 0.19d
}

function showFrontierMenu() {
  cancelLevelUi();
  $('panel').innerHTML = MENU;
  bind();
}

function start(k) {
  // 0.12b: drop any end-screen / level-up leftovers before building the new run
  cancelLevelUi();
  runEnded = false;
  lastRunSummary = null;
  paused = false;
  bagging = false;
  playing = false;
  stopLoop();
  if ($('overlay')) $('overlay').style.display = 'none';
  if ($('bagFull')) $('bagFull').style.display = 'none';
  document.body.classList.remove('bagging');
  ensureAudio();
  player = newPlayer();
  // 0.7b: new obstacle layout every run, with a clear area around the start
  seedStreams(pickRunSeed()); propSeed = (rngNext('map') * 2147483647) | 0; // 0.18a: run seed campX = player.x; campY = player.y; propCache.clear();
  k = k || 'melee';
  applyStyle(k);

  if (k === 'melee') {
    player.maxHp = player.hp = 135;
    player.armor = 0.16;
    player.magnet = 110; // 0.4.1: pull orbs from the edge of melee range
  } else if (k === 'ranged') {
    player.speed = 205;
    player.crit = 0.12;
  } else if (k === 'fisher') { // 0.8b Fisher: mid-range angler
    player.maxHp = player.hp = 110;
    player.armor = 0.06;
    player.speed = 195;
    player.magnet = 100;
  } else if (k === 'woodcutter') { // 0.11a: sturdy axe user, short cleave
    player.maxHp = player.hp = 120;
    player.armor = 0.10;
    player.speed = 185;
    player.magnet = 100;
    player.sweep = 24;
    player.sweepMul = 0.42;
  } else if (k === 'thief') { // 0.11a: fast, fragile, short dagger
    player.maxHp = player.hp = 90;
    player.armor = 0.03;
    player.speed = 210;
    player.crit = 0.10;
    player.magnet = 90;
  } else if (k === 'priest') { // 0.11a: mid-range holy smite, prayer aura
    player.maxHp = player.hp = 108;
    player.armor = 0.08;
    player.speed = 185;
    player.magnet = 105;
    player.prayMax = 50;
    player.pray = 50;
  } else if (k === 'firemaker') { // 0.11a: mid-range lighter; innate smoke DR after bots still ate ~2x damage
    player.maxHp = player.hp = 110;
    player.armor = 0.14;
    player.speed = 195;
    player.magnet = 100;
    player.kindleT = 8;
  } else if (k === 'necromancer') { // glass summoner
    player.maxHp = player.hp = 84;
    player.armor = 0.02;
    player.speed = 185;
    player.magnet = 110;
  } else if (k === 'slayer') {
    player.maxHp = player.hp = 105;
    player.armor = 0.07;
    player.speed = 195;
    player.magnet = 100;
  } else if (k === 'hunter') { // fast scout, close to Thief's base, cap is still +40% of 208
    player.maxHp = player.hp = 92;
    player.armor = 0.03;
    player.speed = 208;
    player.crit = 0.08;
    player.magnet = 100;
    player.snareT = 8;
  } else if (k === 'runecrafter') {
    player.maxHp = player.hp = 96;
    player.armor = 0.05;
    player.speed = 190;
    player.magnet = 110;
    player.essence = 0;
    player.essenceMax = 40;
    player.runes = { air:0, fire:0, law:0, death:0 };
  } else {
    player.maxHp = player.hp = 82;
    player.magnet = 125;
  }

  // 0.9c: class base is the reference for all additive movement bonuses.
  player.baseSpeed = player.speed;

  // permanent shop / talent bonuses
  const sh = save.shop, tl = save.tal;
  player.maxHp += sh.hp * 12 + tl.vit * 8;
  player.hp = player.maxHp;
  player.armor = Math.min(armorCap(), player.armor + sh.arm * 0.035);
  player.shopMoveBonus = sh.boots * 0.045; // 0.19e4: shop Boots keep their own bonus, outside the in-run +40% cap
  refreshMoveSpeed(player);
  player.magnet += sh.mag * 18;
  player.coinBonus = sh.coin * 0.12;
  player.coinShop = player.coinBonus; // 0.18c2: Store coins are permanent, never capped
  player.damage = Math.round(player.damage * (1 + tl.might * 0.06));
  player.rm2 = Math.max(0.32, 1 - tl.haste * 0.045);
  player.xpMul = 1 + tl.wis * 0.12;
  player.dashMax = Math.max(1.4, 2.4 - sh.dash * 0.18);
  applyMastery(k); // 0.8a/0.8b: tree nodes + equipped capstone
  player.tv2 = !!(TREES[k] && TREES[k].v2 && Object.keys(player.m).length); player.schT = 0; player.quickAt = 0; player.decoyT = 0; // 0.19b2
  player.armor = Math.min(armorCap(), player.armor);
  if (player.m.guardC) player.armor = Math.min(armorCap(), player.armor); // Defender raises the cap
  capInit(player); // 0.18c2 caps: run-start damage / max HP

  enemies = []; orbs = []; magnets = []; shots = []; particles = []; floats = [];
  splats = []; spellFx = []; dpsLog = []; dpsDomAt = 0; goalDomAt = 0; miniAt = -1; dmgSrc = 'attack';
  kills = 0; runGold = 0; elapsed = 0;
  spawnClock = 0; attackClock = 0.25; capHold = 0;
  window.__updLogged = 0; window.__drawLogged = 0; window.__updErrs = 0; window.__drawLoopErrs = 0;
  shake = 0; streak = 0; streakTimer = 0;
  playing = true; paused = false; leveling = false;
  // 0.5: fresh chests and buffs every run
  chests = []; chestsOpened = 0; nextChestAt = CHEST19D ? ch19Reset() : 60; phoenix = false; bannerTimer = 0; // 0.19d: first timed chest at 2:00
  bf19Reset(); // 0.19d2: map buffs + their schedule
  ev19eReset(); // 0.19e: unified RuneScape-inspired events
  bag = []; groundItems = []; bagging = false; bagQueue = []; bagPending = []; bagTipIdx = -1;
  if (typeof wearEquippedStashItem === 'function') wearEquippedStashItem(); // 0.19e5: one stash item, half strength
  player.lifeUsed = false; player.chewLock = 0; player.maulCd = 0;
  player.potAtk = 0; player.potPray = 0; player.potBrew = 0; player.potStam = 0; player.brewOver = 0;
  document.body.classList.remove('bagging');
  if ($('bagFull')) $('bagFull').style.display = 'none';
  if ($('bagTip')) $('bagTip').style.display = 'none';
  if (typeof resetExtractState === 'function') resetExtractState();
  resetMilestones(); resetHealRules(); // 0.18b
  if (typeof resetAttacks === 'function') resetAttacks();
  resetMinis(); // 0.16a
  hideToast();
  buffs = { dagger:0, recoil:0, glory:0, boots:0 };
  $('lootBanner').style.opacity = '0';
  buffsHtml = ''; $('buffs').innerHTML = '';
  // 0.6: no boss yet; first King Black Dragon at 5:00
  boss = null; fireballs = []; bossesSlain = 0; bossCount = 0;
  bolts = []; // 0.7c
  decoys = []; firePools = []; woodLogs = []; fires = []; thralls = []; traps = []; // 0.8b / 0.11a
  eventInvite = null; eventFight = null; renownEvent = 0; penanceBuff = 0; penanceDmg = 1;
  waveResumeIn = 0; wavePoofs = [];
  nextEventAt = EVENTS19E ? EV19E.firstAt : (75 + rngNext('event') * 15); // 0.19e unified / 0.9a legacy
  bossNext = BOSS_EVERY; bossWarned = false; bossWarnAt = 0;
  showBossBar(false);
  runId++; // 0.4: new run id (old Barrage timers will see a mismatch and do nothing)
  resetJoystick(); // 0.4: start with the joystick hidden

  $('overlay').style.display = 'none';
  $('pauseBtn').style.display = 'block';
  if (typeof refreshItems === 'function') refreshItems();
  else if (typeof renderBag === 'function') renderBag();
  if (k === 'slayer' && typeof rollSlayerTask === 'function') rollSlayerTask();
  $('dashBtn').style.display = 'flex';
  $('abilityBtn').style.display = 'flex';
  if (typeof showRunHud === 'function') showRunHud();
  // 0.4: stop any old loop, then start exactly one new loop
  stopLoop();
  startLoop();
}

/* ========== UTIL ========== */
function hideToast() {
  const el = $('toast');
  if (el) el.style.display = 'none';
  clearTimeout(toast.t);
}

/* 0.10a: never draw a toast over the bag-full sheet, level-up, pause, or end-run overlay.
   Menu/Mastery/Shop toasts still show (those overlays are not in a run). Toasts are not queued. */
function toastBlocked() {
  if (bagging || extractPicking) return true;
  const bf = $('bagFull');
  if (bf && bf.style.display === 'flex') return true;
  const ek = $('extractKeep');
  if (ek && ek.style.display === 'flex') return true;
  if (leveling || paused) return true;
  const ov = $('overlay');
  if (playing && ov && ov.style.display === 'flex') return true;
  return false;
}

function toast(s) {
  if (toastBlocked()) return;
  $('toast').textContent = s;
  $('toast').style.display = 'block';
  clearTimeout(toast.t);
  toast.t = setTimeout(() => $('toast').style.display = 'none', 1400);
}

function rand(a, b) { return a + rng() * (b - a); }

// 0.18a: seeded 'world' stream (frand = cosmetic)
function fmt(s) { return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); }

function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

/* ========== COMBAT ========== */
function hurt(e, d, isCrit, dot, src) { // 0.8a: dot = burn tick / Retribution (no on-hit effects). 0.12a: optional src for the DPS meter.
  if (e.dead) return;
  if (src && player.abilMul) { const am = player.abilMul[src]; if (am) { d = Math.max(1, Math.round(d * am)); const dd = player.abilDmgDone || (player.abilDmgDone = {}); dd[src] = (dd[src] || 0) + d; } } // 0.19a abilities
  if (buffs.dagger > 0) d = Math.round(d * 2); // 0.5: Dragon dagger = double damage
  { const pk = plantedK(); if (pk > 0) d = Math.max(1, Math.round(d * (1 - plantOut() * pk))); } // 0.18b Melee Planted (0.18c: eased by Fortitude)
  { const wc = wearyCut(); if (wc > 0) d = Math.max(1, Math.round(d * (1 - wc))); } // 0.18c Weary: standing still from 20:00 weakens all your damage
  const M = player.m;
  if (M.ice2 && (e.slow > 0 || e.chill > 0)) d = Math.round(d * 1.12); // 0.8a Cold snap
  if (e.dizzy > 0) d = Math.round(d * 1.25); // 0.16a: a dizzy Charger takes +25%
  if (e.bindT > elapsed && !dot) d = Math.round(d * (1 + ATK_DEFS.bind.vuln)); // 0.17a: Bind makes rooted enemies take +20%
  if (player.tv2 && !e.dead) d = treeHurt(e, d, dot, src); // 0.19b2 tree sides (Concussive, Combo, Crossfire, Sharpshooter, Conduit, ability venom)
  recordDps(src || dmgSrc || (dot ? 'dot' : 'attack'), d);
  e.hp -= d;
  e.hit = dot ? Math.max(e.hit, 0.06) : 0.14;
  gain(d);
  if (!dot) {
    if (player.freeze) e.slow = 1.6;
    if (M.ice1) e.chill = Math.max(e.chill || 0, 1.2); // 0.8a Chill: 25% slow
    if ((M.blood3 || M.bloodC) && player.leech > 0) { // 0.8a/0.8b Sanguine / Sanguinesti
      const rate = player.leechRate || 0.02;
      let hl = Math.min(player.leech, d * rate);
      player.leech -= hl;
      const room = player.maxHp - player.hp;
      if (hl > room && M.bloodC) { player.bloodShield = Math.min(player.maxHp * 0.25, (player.bloodShield || 0) + (hl - room)); hl = room; }
      healP(hl, 'leech');
    }
  }

  splatAt(e.x + frand(-8, 8), e.y - e.r - 6, d, isCrit ? 'crit' : (dot ? 'dot' : ((typeof RS !== 'undefined' && RS.splat) || 'hit'))); // 0.19b: gold = far arrow, grey = point-blank

  if (e.hp <= 0 && !e.dead) {
    e.dead = true;
    kills++;
    streak++;
    streakTimer = 2.8;
    if (typeof onEnemyKilled === 'function') onEnemyKilled(e);
    if (player.itemKh) healP(killHealNow(healAmt(player.itemKh)), 'kill', 0, true); // 0.19b2: only worn kill heal (Shark) heals on kill; card/tree kill heal (p.kh) is regen now
    if (player.m.tShatter && e.bindT > elapsed && !e.shat) treeShatter(e); // 0.19b2 Shatter
    if (e.burn > 0 && M.pyro4) { // 0.8a Wildfire
      let best = null, bd = 70;
      for (const o of enemies) { if (o === e || o.hp <= 0 || o.burn > 0) continue; const od = dist(o, e); if (od < bd) { bd = od; best = o; } }
      if (best) { best.burn = 3; best.burnDps = e.burnDps; best.burnTick = 0.5; window.__spreads = (window.__spreads || 0) + 1; }
    }
    if (M.pyroC && rng() < 0.35) firePools.push({ x: e.x, y: e.y, r: 65, life: 2.5, dps: wDmg() * 0.40, tick: 0.25 });
    if (e.freezeT > 0 && M.iceC) {
      const sd = Math.round(wDmg() * 0.75); // 0.19b2 retune: Glacial Tomb shatter
      for (const o of enemies) if (o !== e && o.hp > 0 && dist(o, e) < 60) hurt(o, sd, false, true, 'dot');
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; particles.push({ x: e.x, y: e.y, vx: Math.cos(a) * 100, vy: Math.sin(a) * 100, life: 0.35, color: '#b8e8ff', size: 4 }); }
    }
    // 0.11a: Gloves of Silence burst; Firemaker embers
    if (player.style === 'thief' && M.pocketC) {
      const c = Math.max(2, Math.round(8 * coinMul()));
      addRunGold(c);
      floats.push({ x: e.x, y: e.y - 20, text: '👜 +' + c + ' ◆', life: 0.7, vy: -34, color: '#ffd24a' });
    }
    if (player.style === 'firemaker' && M.kindle4 && (e.burn > 0) && rng() < 0.40)
      spawnFire(e.x, e.y, fireRadius(22), fireLifetime(1.6), fireDpsMul(0.18));

    atkNoteKill(e); // 0.17a: Necromancer corpses
    atkTrailSpread(e); // 0.17b: Fire trail burn spreads on death
    if (OPT.evolve && OPT.evolve.ok) optCall('evolve', () => evoKill(e, src), 0); // 0.18d feats
    if (e.boss) {
      bossDefeated(e); // 0.6: boss has its own big reward
    } else if (e.mini) {
      miniDefeated(e); // 0.16a: coins, XP, boss cache, luck roll, trophy
    } else if (e.penance || e.penanceFlee) {
      // 0.9a: Penance are a win/lose gamble — no XP orbs, coins, or chests on kill.
      // Survive/clear payout is the only reward. On-kill heals/effects above still run.
    } else {
    const g = Math.max(1, Math.round(e.gold * coinMul())); // 0.10a
    orbs.push({ x: e.x, y: e.y, xp: e.xp, gold: g, r: e.elite ? 9 : 6, elite: !!e.elite, age: 0 });
    maybeDropMagnet(e);
    // 0.5: chest drop chance: Elite Ogre always, Hill giant 6%, everyone else 1.5%
    // 0.9c: ordinary enemies/elites never drop chests; minute timer and dragon only.
    }

    for (let i = 0; i < (e.elite ? 10 : 5); i++) {
      particles.push({
        x: e.x, y: e.y,
        vx: frand(-70, 70), vy: frand(-70, 70),
        life: 0.4 + Math.random() * 0.25,
        color: e.color, size: e.elite ? 4 : 3
      });
    }
    if (!e.boss) sfx('kill');
    if (e.elite) shake = 0.35;
  }
}

function attack() {
  if (player.cyclone > 0) return; // 0.8b Cyclone: normal attacks pause during the spin
  const S = STY[player.style];
  const targets = enemies
    .filter(e => e.hp > 0 && dist(e, player) < player.range)
    .sort((a, b) => dist(a, player) - dist(b, player))
    .slice(0, 1 + multiNow() + (player.split || 0));
  const M = player.m, main = 1 + multiNow(); // 0.18c2: extra targets max 5
  const RX = (typeof RULE_BUILD !== 'undefined' && (RULE_BUILD.rules || RULE_BUILD.twists)) ? ruleCtx() : null; // 0.19b class rules (null = plain 0.19a2)
  player.hitN = (player.hitN || 0) + 1;
  const spike = !!(M.harpC && player.hitN % 4 === 0);
  const bolt = !!(M.deadC && player.hitN % 4 === 0);

  targets.forEach((e, ti) => {
    let d = Math.round(player.damage * S.dmg * (1 + (sLvl(player.style) - 1) * 0.045));
    if (ti >= main) d = Math.round(d * 0.6);
    if (streak >= 8) d = Math.round(d * 1.18);
    else if (streak >= 4) d = Math.round(d * 1.08);
    if (player.berserk && player.hp / player.maxHp < (M.zerk4 ? 0.55 : 0.4)) d = Math.round(d * (M.zerk4 ? 1.3 : 1.2));
    if (M.zerk1 && player.hp / player.maxHp < 0.6) d = Math.round(d * 1.1);
    if (M.dead3 && dist(e, player) > 120) d = Math.round(d * 1.15);
    if (M.dead4 && (e.elite || e.boss || e.kind === 2)) d = Math.round(d * 1.2);
    if (M.skirm4 && player.ambush > 0) d = Math.round(d * 1.35);
    if (M.zerkC) { const miss = 1 - player.hp / Math.max(1, player.maxHp); d = Math.round(d * (1 + Math.min(0.45, miss * 0.5))); }
    if (player.meatT > 0) d = Math.round(d * (player.meatMul || 1.15));
    if (penanceBuff > 0) d = Math.round(d * penanceDmg); // 0.9a Penance adrenaline
    if (player.itemDmg && player.itemDmg !== 1) d = Math.round(d * player.itemDmg);
    if (player.potAtk > 0) d = Math.round(d * (1 + (player.potAtkMul || 0.15)));
    if (player.potBrew > 0) d = Math.round(d * 0.92);
    // 0.10a Dharok 3-piece: more damage the lower your HP, up to +45%. Don't stack with Berserker — take the better.
    if ((player.itemDharok || 0) >= 3) {
      const dh = 1 + 0.45 * (1 - player.hp / Math.max(1, player.maxHp));
      const bz = (player.berserk && player.hp / player.maxHp < (M.zerk4 ? 0.55 : 0.4)) ? (M.zerk4 ? 1.3 : 1.2) : 1;
      if (dh > bz) d = Math.round(d / bz * dh);
    }
    if (spike && ti === 0) d = Math.round(d * 2.2);
    if (bolt && ti === 0 && e.boss) d = Math.round(d * 1.25);

    // 0.11a class hit modifiers
    if (player.style === 'priest' && (player.pray || 0) > 0) {
      if (M.prot2) d = Math.round(d * 1.08);
      if (M.protC) d = Math.round(d * 1.12);
    }
    if (player.style === 'priest' && M.smite4 && (e.elite || e.boss || e.kind === 2)) d = Math.round(d * 1.15);
    if (player.style === 'thief' && M.jack3 && (e.freezeT || 0) > 0) d = Math.round(d * 1.20);
    if (player.style === 'necromancer') {
      if (M.deathn3 && e.maxHp && e.hp / e.maxHp < 0.30) d = Math.round(d * 1.20);
    }
    if (player.style === 'slayer') {
      if (isTaskEnemy(e)) {
        let tm = 1.22;
        if (M.task1) tm = 1.35;
        if (M.helmC) tm += 0.12;
        tm += (player.itemTask || 0) + (player.taskCard || 0);
        d = Math.round(d * tm);
      } else if (M.taskC) d = Math.round(d * 0.85);
      if (M.helm3 && (e.elite || e.boss)) d = Math.round(d * 1.12);
      if ((e.slayerMark || 0) > 0) d = Math.round(d * (e._markMul || 1.18));
    }
    if (player.style === 'hunter') {
      if (M.track4 && ((e.root || 0) > 0 || (e.slow || 0) > 0)) d = Math.round(d * 1.15);
      if ((player.huntBuff || 0) > 0) d = Math.round(d * 1.20);
      if (player.javelinVuln && ((e.root || 0) > 0 || (e.slow || 0) > 0)) d = Math.round(d * (1 + player.javelinVuln));
    }

    if (RX) { RS.splat = ''; const rm = ruleArrowMul(RX, e); if (rm !== 1) d = Math.round(d * rm); } // 0.19b Momentum / Sweet spot / Snare shot
    let isCrit = rng() < critNow(); // 0.18c2 crit cap
    if (bolt && ti === 0) isCrit = true;
    // 0.11a Thief: pickpocket extra crit, guaranteed blackjack crit, post-stealth backstab
    if (player.style === 'thief' && ti === 0) {
      const extra = 0.12 + (M.pocket2 ? 0.08 : 0);
      if (!isCrit && rng() < extra) isCrit = true;
      if (M.jackC && player.hitN % 5 === 0) isCrit = true;
      if (player.stealth > 0 || player.backstab > 0) {
        isCrit = true;
        player._backstabHit = true;
      }
    }
    if (isCrit) {
      if (player._backstabHit) { d = Math.round(d * (M.shad2 ? 3.0 : 2.6)); player._backstabHit = false; }
      else d = Math.round(d * critMulNow()); // 0.18c2: crit past 75% adds crit damage
    }

    const thick = (bolt && ti === 0) ? 5 : (isCrit ? 4 : (player.style === 'fisher' ? 3.2 : 2.5));
    shots.push({ x: player.x, y: player.y, tx: e.x, ty: e.y, life: (bolt && ti === 0) ? 0.22 : 0.14, col: S.col, thick });

    if (ti === 0) {
      const CAST = { ranged:1, magic:1, hunter:1, necromancer:1, runecrafter:1, priest:1, firemaker:1, fisher:1 };
      sfx(CAST[player.style] ? 'cast' : (isCrit ? 'crit' : 'hit'));
    }
    let pvD0 = 0; if (ti === 0 && PV_BUILD.on) { const vm = pvVengMul(isCrit); if (vm !== 1) { pvD0 = d; d = Math.round(d * vm); } } // 0.19b1 Vengeance: first target only, never a crit
    if (player.tv2) d = treeSwing(e, d); // 0.19b2 Combo / Crossfire (swing side)
    hurt(e, d, isCrit);
    if (pvD0) d = pvD0; // splash, follow-ups and fusion hooks use the normal hit
    if (RX) RS.splat = '';
    if (ti === 0) player._fd = d; // 0.18d: primary hit for fusion hooks
    // 0.11e Rapid fire: every 5th attack adds a follow-up on the primary target
    if (ti === 0 && player.rapidFifth && player.hitN % 5 === 0 && e.hp > 0) {
      const fd = Math.round(d * (player.m && player.m.rapid4 ? 1 : 0.70));
      shots.push({ x: player.x, y: player.y, tx: e.x, ty: e.y, life: 0.12, col: S.col, thick: 2.2 });
      hurt(e, Math.max(1, fd), false);
    }
    // 0.11e Death staff: refund a sliver of Thrall Summon cooldown
    if (ti === 0 && player.riteHit) player.specialCd = Math.max(0, (player.specialCd || 0) - player.riteHit);
    if (player.style === 'necromancer' && e.hp > 0) {
      if (M.deathn2) { e.wither = Math.max(e.wither || 0, 2); e.witherDps = wDmg() * 0.10; e.witherTick = 0.5; }
      if (M.deathn4) e.chill = Math.max(e.chill || 0, 0.6);
    }
    if (player.style === 'runecrafter') {
      grantEssence(1 + (M.ess1 ? 1 : 0) + (player.itemEss || 0) + (player.essCard || 0));
      if ((player.runes.fire || 0) > 0 && e.hp > 0) {
        const rr = M.elem1 ? 50 : 40, fm = (M.elem1 ? 0.40 : 0.30) + (player.elemCard ? 0.15 : 0);
        const sd = Math.max(1, Math.round(d * fm));
        for (const o of enemies) {
          if (o === e || o.hp <= 0) continue;
          if (Math.hypot(o.x - e.x, o.y - e.y) < rr) hurt(o, sd, false, true);
        }
      }
      if ((player.runes.death || 0) > 0 && e.hp > 0 && !e.boss && e.maxHp) {
        const thresh = (M.elem3 ? 0.25 : 0.18) + (player.elemCard ? 0.07 : 0);
        if (e.hp / e.maxHp < thresh) { e.hp = 0; hurt(e, 1, true); }
      }
    }
    if (M.pyro2 && e.hp > 0) ignite(e);
    if (M.rapidC && e.hp > 0) { e.venom = Math.min(3, (e.venom || 0) + 1); e.venomT = 4; e.venomDps = wDmg() * 0.20; e.venomTick = 0.5; }
    if (M.iceC && ti === 0) {
      player.spellN = (player.spellN || 0) + 1;
      if (player.spellN % 3 === 0 && e.hp > 0) {
        if (e.boss) e.slow = Math.max(e.slow || 0, 1.2);
        else { e.freezeT = e.elite ? 0.6 : 1.2; e.windup = 0; }
      }
    }
    const doReel = (M.harp3 && rng() < 0.30) || (M.harp4 && isCrit) || spike || (player.hookCard && player.style === 'fisher');
    if (doReel && ti === 0 && e.hp > 0 && !e.boss) {
      const dd = dist(e, player) || 1;
      e.x -= (e.x - player.x) / dd * 45; e.y -= (e.y - player.y) / dd * 45;
    }
    if (spike && ti === 0 && e.hp > 0 && (e.elite || e.boss || e.kind === 2)) { e.bleed = 2; e.bleedDps = wDmg() * 0.10; e.bleedTick = 0.5; }
    if (M.net2 && e.hp > 0) e.chill = Math.max(e.chill || 0, 0.5);
    if (player.itemChill && e.hp > 0) e.chill = Math.max(e.chill || 0, player.itemChill);
    if (M.zerkC && player.hp / player.maxHp < 0.3) healP(2, (typeof FURY19E3 !== 'undefined' && FURY19E3) ? 'fury' : 'onhit'); // 0.19e3: own leech not halved

    // 0.11a on-hit class effects (primary target only unless noted)
    if (ti === 0 && player.style === 'thief') {
      if (player.stealth > 0) endStealth(true);
      else if (player.backstab > 0) player.backstab = 0;
      pickpocketCoins(isCrit);
      thiefBlackjack(e, isCrit);
      // short dagger flick so a packed blob can be chipped, not a full Whirlwind
      for (const o of enemies) {
        if (o === e || o.hp <= 0) continue;
        if (dist(o, player) < player.r + 32) hurt(o, Math.round(d * 0.40), false);
      }
    }
    if (ti === 0 && player.style === 'priest') {
      if (M.smite1) {
        const heal = Math.min(4, Math.max(1, Math.round(d * 0.03)));
        healP(heal, 'smite', player.brewOver || 0);
      }
      if (player.smiteHealCard) {
        healP(player.smiteHealCard, 'smite', player.brewOver || 0);
      }
      if (M.smite3 || player.prayHit) refillPray(1, true);
      if (M.smiteC && player.hitN % 4 === 0) {
        const extra = Math.round(d * 0.80);
        shots.push({ x: player.x, y: player.y, tx: e.x, ty: e.y, life: 0.14, col: '#f0e6a0', thick: 3 });
        if (e.hp > 0) hurt(e, extra, false);
      }
    }
    if (ti === 0 && player.style === 'woodcutter') {
      if (M.cleave3 && !e.boss && e.hp > 0 && rng() < 0.20) {
        const dd = dist(e, player) || 1;
        e.x += (e.x - player.x) / dd * 40; e.y += (e.y - player.y) / dd * 40;
      }
      if (M.cleave4 && rng() < 0.20 && e.hp > 0) hurt(e, Math.round(d * 0.60), false);
      if (M.cleaveC && player.hitN % 5 === 0) {
        for (const o of enemies) if (o.hp > 0 && dist(o, player) < 90) hurt(o, Math.round(wDmg() * 1.80), o === e ? isCrit : false);
      }
      if (M.forest3 && e.hp <= 0 && rng() < 0.10) {
        const c = Math.max(1, Math.round(6 * coinMul()));
        addRunGold(c);
        floats.push({ x: e.x, y: e.y - 18, text: '🪺 +' + c, life: 0.7, vy: -34, color: '#ffd24a' });
      }
    }
    if (ti === 0 && player.style === 'firemaker') {
      if (e.hp > 0) { e.burn = Math.max(e.burn || 0, 2); e.burnDps = Math.max(e.burnDps || 0, wDmg() * 0.10); if (!(e.burnTick > 0)) e.burnTick = 0.5; }
      const chance = 0.15 + (player.fireChance || 0);
      if (rng() < chance) spawnFire(e.x, e.y, fireRadius(28), fireLifetime(2.0), fireDpsMul(0.20));
    }

    // 0.9b Fisher: harpoon pierces 2 more in a line (65%) + small splash (35% in 38px) so basics clear a packed slow-blob
    if (player.style === 'fisher' && ti === 0) {
      const len = dist(e, player) || 1, ux = (e.x - player.x) / len, uy = (e.y - player.y) / len;
      let pierced = 0;
      for (const o of enemies) {
        if (o === e || o.hp <= 0) continue;
        const along = (o.x - player.x) * ux + (o.y - player.y) * uy;
        const lat = Math.abs((o.x - player.x) * uy - (o.y - player.y) * ux);
        if (along > 10 && along < player.range && lat < 20) {
          hurt(o, Math.round(d * 0.65), false);
          if (M.net2 && o.hp > 0) o.chill = Math.max(o.chill || 0, 0.5);
          if (++pierced >= (player.itemPierce || 2)) break;
        }
      }
      for (const o of enemies) {
        if (o === e || o.hp <= 0) continue;
        if (dist(o, e) < 38) hurt(o, Math.round(d * 0.35), false);
      }
    }

    // melee sweep (0.8a: 55% with the Whirlwind card, 40% from Wide arcs alone)
    if (player.sweep) { const swR = sweepNow(); // 0.18c2 cap
      for (const o of enemies) {
        if (o !== e && o.hp > 0 && dist(o, player) < player.r + 28 + swR)
          hurt(o, Math.round(d * (player.sweepCard ? 0.55 : player.sweepMul)), false);
      }
    }
    // magic splash
    if (player.style === 'magic') ruleSplash(RX, e, d, 40 + blastNow()); // 0.18c2 cap. 0.17b: radius 55->40. 0.8a: Fire Blast mastery 60%. 0.19b: Crowd surge
  });
  if (player.itemDarkbow && targets[0] && player.hitN % 6 === 0) {
    const t = targets[0];
    if (t.hp > 0) {
      const extra = Math.round(player.damage * STY[player.style].dmg * (1 + (sLvl(player.style) - 1) * 0.045) * 0.70 * (player.itemDarkbow || 1) * (player.itemDmg || 1));
      shots.push({ x: player.x, y: player.y, tx: t.x, ty: t.y, life: 0.14, col: '#c070ff', thick: 3.5, shape: 'ranged' });
      hurt(t, extra, false, false, 'items');
    }
  }
  if (player.fusion && targets.length) optCall('fusion', () => { if (evoAwake()) fusAfterAttack(targets, player._fd || 1); }, 0); // 0.18d main-weapon fusions
  if (targets.length && player.ambush > 0) player.ambush--; // 0.8a Ambush: one charge per attack
  // 0.8b Dragon Hunter Bolt: pierce everything along the line to the primary target
  if (bolt && targets[0]) {
    const t = targets[0];
    const len = dist(t, player) || 1, ux = (t.x - player.x) / len, uy = (t.y - player.y) / len;
    const reach = player.range;
    for (const o of enemies) {
      if (o === t || o.hp <= 0) continue;
      const px = o.x - player.x, py = o.y - player.y;
      const along = px * ux + py * uy;
      if (along < 0 || along > reach) continue;
      const perp = Math.abs(px * uy - py * ux);
      if (perp < o.r + 14) {
        let pd = Math.round(player.damage * S.dmg * (1 + (sLvl(player.style) - 1) * 0.045) * critMulNow());
        if (o.boss) pd = Math.round(pd * 1.25);
        hurt(o, pd, true);
      }
    }
  }
}

/* ========== SPECIALS & DASH ========== */
function doDash() {
  if (player.chewLock > 0) return; // 0.10a: brief bite after eating
  // 0.8b Shadow Step: spend a charge; otherwise classic single dash gated by dashCd
  if (player.dashIframes > 0) return;
  if (player.m.skirmC) { if (player.dashCh <= 0) return; }
  else if (player.dashCd > 0) return;
  ensureAudio();
  let dx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0);
  let dy = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0);
  if (joystick.active) { dx = joystick.x; dy = joystick.y; }
  if (Math.hypot(dx, dy) < 0.05) { dx = player.facing; dy = 0; }
  let mag = Math.hypot(dx, dy) || 1;
  if (typeof cancelExtractChannel === 'function') cancelExtractChannel();
  const ox = player.x, oy = player.y;
  for (let i = 0; i < 5; i++) {
    player.x += (dx / mag) * 19;
    player.y += (dy / mag) * 19;
    pushOutOfProps(player, player.r * PLAYER_FOOT);
  }
  if (player.m.skirmC) {
    player.dashCh--;
    if (player.dashRegen <= 0) player.dashRegen = player.dashMax;
    decoys.push({ x: ox, y: oy, life: 2.5, r: 16 }); // 0.8b decoy
  } else {
    player.dashCd = player.dashMax;
  }
  if (player.m.skirm4) player.ambush = 3;
  if (player.tv2) treeDash(); // 0.19b2 Quick setup / Shield charge
  player.dashIframes = 0.28;
  if (RULE_BUILD.rules) ruleDash(); // 0.19b Momentum +2
  player.invuln = 0.28;
  if (player.m && player.m.scoutC) player.trapArmed = 1;
  sfx('dash');
  for (let i = 0; i < 6; i++) {
    particles.push({ x: player.x, y: player.y, vx: frand(-40, 40), vy: frand(-40, 40), life: 0.25, color: '#c8e0b0', size: 3 });
  }
}

function doSpecial() {
  if (player.specialCd > 0) return;
  // 0.8b Rare Fishing Spot: cannot recast while a spot is active
  if (player.m.netC && player.netSpot) return;
  ensureAudio();
  player.specialCd = player.specialMax * (player.itemCd || 1);
  sfx('special');
  shake = 0.25;
  const M = player.m;

  if (player.style === 'melee') {
    if (M.whirlC) { // 0.8b Cyclone: 2s steerable spin
      player.cyclone = 2.0; player.cycPulse = 0;
      fxBurst('whirl', player.x, player.y, 115);
      return;
    }
    const R = M.whirl3 ? 120 : 95;
    let hitN = 0;
    for (const e of enemies) {
      if (e.hp > 0 && dist(e, player) < R) {
        hurt(e, Math.round(player.damage * (M.whirl3 ? 2.0 : 1.6)), false, false, 'special');
        hitN++;
      }
    }
    if (player.soulWhirl && hitN) {
      const heal = Math.min(24, hitN * player.soulWhirl);
      healP(heal, 'special');
      healSplat(heal);
    }
    if (M.whirl4) player.specialCd = Math.max(0, player.specialCd - Math.min(3, hitN * 0.2));
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      particles.push({ x: player.x + Math.cos(a) * 30, y: player.y + Math.sin(a) * 30, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, life: 0.35, color: '#ffd27a', size: 4 });
    }
    fxBurst('whirl', player.x, player.y, R);
  } else if (player.style === 'ranged') {
    const targets = enemies.filter(e => e.hp > 0 && dist(e, player) < player.range * 1.15)
      .sort((a, b) => dist(a, player) - dist(b, player)).slice(0, (M.rapid2 ? 7 : 5) + (player.eagleBarrage || 0));
    const myRun = runId;
    targets.forEach((e, i) => {
      setTimeout(() => {
        if (!playing || paused || leveling || myRun !== runId) return;
        if (e.hp <= 0) return;
        const d = Math.round(player.damage * 0.95);
        shots.push({ x: player.x, y: player.y, tx: e.x, ty: e.y, life: 0.12, col: '#b8ff9a', thick: 3, shape: 'ranged' });
        hurt(e, d, rng() < 0.25, false, 'special');
      }, i * 55);
    });
  } else if (player.style === 'fisher') { // 0.8b Cast Net / Rare Fishing Spot
    castNet();
  } else if (player.style === 'thief') {
    startStealth();
  } else if (player.style === 'priest') {
    holyBolt();
  } else if (player.style === 'woodcutter') {
    timberSlam();
  } else if (player.style === 'firemaker') {
    ringOfFire();
  } else if (player.style === 'necromancer') {
    doThrallSummon();
  } else if (player.style === 'slayer') {
    doSlayerStrike();
  } else if (player.style === 'hunter') {
    doBoxTrap();
  } else if (player.style === 'runecrafter') {
    doOuraniaPulse();
  } else {
    // Arcane Nova / 0.8b Fire Wave
    let mul = 1.35;
    if (M.blood4) {
      const cost = player.hp * 0.08;
      player.hp -= cost; mul *= 1.9; // 0.19b2 retune: Blood pact
      floats.push({ x: player.x, y: player.y - 24, text: '-' + Math.round(cost) + ' 🩸', life: 0.7, vy: -38, color: '#ff6a6a' });
    }
    if (M.pyroC) mul *= 1.25; // Fire Wave
    const R = M.ice4 ? 190 : 160;
    for (const e of enemies) {
      if (e.hp > 0 && dist(e, player) < R) {
        hurt(e, Math.round(player.damage * mul), false, false, 'special');
        if (M.pyroC) ignite(e); // Fire Wave ignites; no slow
        else e.slow = M.ice4 ? 3.0 : 2.2;
      }
    }
    const col = M.pyroC ? '#ff8a3c' : '#8ec8ff';
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      particles.push({ x: player.x, y: player.y, vx: Math.cos(a) * 140 * R / 160, vy: Math.sin(a) * 140 * R / 160, life: 0.45, color: col, size: 5 });
    }
    fxBurst(M.pyroC ? 'nova-fire' : 'nova-ice', player.x, player.y, R);
  }
}

function onEnemyKilled(e) {
  if (player.style === 'slayer' || atkOwned('darts')) { if (!(PV_BUILD.on && pvDartsBlocked())) onSlayerKill(e); } // 0.19a: task kills count for whoever holds Slayer darts
  if (PV_BUILD.on) pvKill(e); // 0.19b1 Slayer contract
  if (player.style === 'runecrafter' && player.m && player.m.ess4) grantEssence(3);
  if (e && e.wither) e.wither = 0;
}

/* ========== UPDATE ========== */
function update(dt) {
  if (paused || bagging || extractPicking) return; // 0.10a: bag-full sheet pauses the run. 0.14a: extract pick too.


  elapsed += dt;
  spawnClock += dt;
  attackClock -= dt;
  // 0.5: Boots of lightness make the dash cooldown tick twice as fast (= halved)
  player.dashCd = Math.max(0, player.dashCd - dt * ((buffs.boots > 0 ? 2 : 1) * (player.potStam > 0 ? 2 : 1)));
  // 0.5: buffs and the banner count down with game time, so they freeze while paused/leveling
  for (const k in buffs) buffs[k] = Math.max(0, buffs[k] - dt);
  if (bannerTimer > 0) { bannerTimer -= dt; if (bannerTimer <= 0) $('lootBanner').style.opacity = '0'; }
  updateEvents(dt); // 0.9a
  updateMilestones(); // 0.18b
  healTick(dt); // 0.18b health rules
  player.specialCd = Math.max(0, player.specialCd - dt);
  // 0.8a: Mastery timers
  if (player.m.guard3 && (!player.m.me_sig2a && !player.m.me_sigC || player.moving)) player.shieldCd = Math.max(0, player.shieldCd - dt); // 0.19b2: v2 Shield block recharges only while moving
  if (player.m.me_sig2 || player.m.ra_sig1 || player.m.ra_sig2) treeTick(dt); // 0.19b2 Shield charge / Quick setup / Decoy timers
  if (player.evT > 0) { player.evT -= dt; if (player.evT <= 0) player.evN = 0; }
  if (player.m.blood3 || player.m.bloodC) {
    const cap = player.leechCap || 4;
    player.leech = Math.min(cap, player.leech + cap * dt);
  }
  if (player.bloodShield > 0) player.bloodShield = Math.max(0, player.bloodShield - 3 * dt); // 0.8b fades 3/s
  if (player.meatT > 0) player.meatT = Math.max(0, player.meatT - dt);
  // 0.8b Feast: periodic auto-shark
  if (player.m.cookC) {
    player.feastT -= dt;
    if (player.feastT <= 0) {
      player.feastT = 28;
      healP(healAmt(22), 'food', 0, true);
      player.meatT = 5; player.meatMul = 1.15;
      floats.push({ x: player.x, y: player.y - 28, text: '🦈 Feast!', life: 1.0, vy: -36, color: '#ffb070' });
    }
  }
  // 0.8b Shadow Step charge regen
  if (player.m.skirmC && player.dashCh < player.dashChMax) {
    player.dashRegen -= dt;
    if (player.dashRegen <= 0) { player.dashCh++; player.dashRegen = player.dashCh < player.dashChMax ? player.dashMax : 0; }
  }
  // 0.8b Cyclone pulses
  if (player.cyclone > 0) {
    player.cyclone -= dt; player.cycPulse = (player.cycPulse || 0) - dt;
    player.dmgTaken = 0.7; // 30% less damage during spin
    if (player.cycPulse <= 0) {
      player.cycPulse = 0.4;
      let cHits = 0;
      for (const e of enemies) if (e.hp > 0 && dist(e, player) < 115) { hurt(e, Math.round(player.damage * 0.80), false, false, 'special'); cHits++; }
      if (player.soulWhirl && cHits) {
        const heal = Math.min(18, cHits * 2);
        healP(heal, 'special');
      }
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; particles.push({ x: player.x + Math.cos(a) * 40, y: player.y + Math.sin(a) * 40, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, life: 0.25, color: '#ffd27a', size: 4 }); }
    }
    if (player.cyclone <= 0) player.dmgTaken = player._dmgBase || (player.m.zerk3 ? 1.05 : 1);
  }
  // 0.8b Rare Fishing Spot pulses
  if (player.netSpot) {
    const s = player.netSpot; s.life -= dt; s.tick -= dt;
    if (s.tick <= 0) { s.tick = 1; netPulse(s.x, s.y, s.r, 0.70 / 1.30); } // 70% weapon via mul against castNet's 1.30
    if (s.life <= 0) player.netSpot = null;
  }
  // 0.8b decoys
  for (let i = decoys.length - 1; i >= 0; i--) {
    const dcy = decoys[i]; dcy.life -= dt;
    if (dcy.life <= 0 && dcy.quiet) { decoys.splice(i, 1); continue; } // 0.19b2 cannon Decoy: just a lure
    if (dcy.life <= 0) {
      const sd = Math.round(wDmg() * 1.5);
      for (const e of enemies) if (e.hp > 0 && dist(e, dcy) < 80) hurt(e, sd, false, false, 'special');
      fxBurst('shadow', dcy.x, dcy.y, 80);
      for (let j = 0; j < 16; j++) { const a = j / 16 * 6.283; particles.push({ x: dcy.x, y: dcy.y, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, life: 0.4, color: '#6a6a8a', size: 4 }); }
      decoys.splice(i, 1);
    }
  }
  // 0.8b fire pools
  for (let i = firePools.length - 1; i >= 0; i--) {
    const fp = firePools[i]; fp.life -= dt; fp.tick -= dt;
    if (fp.tick <= 0) {
      fp.tick = 0.25;
      for (const e of enemies) if (e.hp > 0 && dist(e, fp) < fp.r) { if (player.m.ma_ablC && (e.tburn || 0) > 0 && (e.tburnDps || 0) >= fp.dps) continue; hurt(e, Math.round(fp.dps * 0.25), false, true, 'fire'); } // 0.19b2: no stacking with a stronger trail burn
    }
    if (fp.life <= 0) firePools.splice(i, 1);
  }
  player.dashIframes = Math.max(0, player.dashIframes - dt);
  player.invuln = Math.max(0, player.invuln - dt);
  // 0.11a class timers
  if (player.stealth > 0) {
    player.stealth -= dt;
    player.invuln = Math.max(player.invuln, player.stealth);
    if (player.stealth <= 0) endStealth(false);
  }
  if (player.backstab > 0) player.backstab = Math.max(0, player.backstab - dt);
  if (player.sanctum > 0) player.sanctum = Math.max(0, player.sanctum - dt);
  if (player.campfireDR > 0) player.campfireDR = Math.max(0, player.campfireDR - dt);
  if (player.prayCd > 0) player.prayCd = Math.max(0, player.prayCd - dt);
  if (player.style === 'priest' && player.prayMax) {
    if ((player.pray || 0) > 0) {
      let drain = 3.5;
      if (player.m && player.m.prot3) drain *= 0.75;
      if (player.m && player.m.protC) drain *= 1.40;
      player.pray = Math.max(0, player.pray - drain * dt);
    }
    if (player.m && player.m.prot4 && player.hp > 0 && player.hp / player.maxHp < 0.15 && player.pray >= 20 && player.prayCd <= 0) {
      player.pray -= 20; player.prayCd = 20;
      healP(healAmt(25), 'prayer', 0, true);
      floats.push({ x: player.x, y: player.y - 28, text: '💖 Redemption', life: 0.9, vy: -36, color: '#ffb0c8' });
    }
    if (player.altar) {
      player.altar.life -= dt; player.altar.tick -= dt;
      if (player.altar.tick <= 0) {
        player.altar.tick = 0.5;
        if (Math.hypot(player.x - player.altar.x, player.y - player.altar.y) <= player.altar.r)
          healP(3, 'altar');
      }
      if (player.altar.life <= 0) player.altar = null;
    }
  }
  if (player.style === 'firemaker' && (player.m && (player.m.fuel1 || player.m.fuelC) || player.kindleCard)) {
    player.kindleT = (player.kindleT || (player.m && player.m.fuelC ? 5 : 8)) - dt;
    if (player.kindleT <= 0) {
      player.kindleT = (player.m && player.m.fuelC) ? 5 : (player.kindleCard ? 6 : 8);
      spawnLog(player.x + 20 * (player.facing || 1), player.y, 20, 6);
    }
  }
  if (typeof updateLogsAndFires === 'function') updateLogsAndFires(dt);
  if (typeof updateThralls === 'function') updateThralls(dt);
  if (typeof updateTraps === 'function') updateTraps(dt);
  if (typeof updateRunes === 'function') updateRunes(dt);
  if (player.huntBuff > 0) player.huntBuff = Math.max(0, player.huntBuff - dt);
  if (player.style === 'hunter') {
    const snareEvery = Math.max(4, ((player.m && player.m.trapb4) ? 6 : 8) - (player.hawkSnare || 0));
    player.snareT = (player.snareT || snareEvery) - dt;
    if (player.snareT <= 0) {
      player.snareT = snareEvery;
      placeTrap('snare', player.x - player.facing * 8, player.y + 10);
    }
  }
  if (player.style === 'slayer' && player.m && player.m.taskC && player.slayerTask && elapsed >= (player.slayerNewAt || 0)) {
    rollSlayerTask();
  }
  streakTimer = Math.max(0, streakTimer - dt);
  if (streakTimer <= 0) streak = 0;
  shake = Math.max(0, shake - dt * 2.5);

  // movement
  let dx = joystick.x, dy = joystick.y;
  if (!joystick.active) {
    dx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0);
    dy = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0);
  }
  let mag = Math.hypot(dx, dy);
  if (mag > 1) { dx /= mag; dy /= mag; }
  if (mag > 0.05) player.facing = dx >= 0 ? 1 : -1;
  // 0.7a: sprite row (0 down, 1 left, 2 right, 3 up) and whether to animate the walk
  player.moving = mag > 0.05;
  if (player.moving) player.dir = Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 2 : 1) : (dy >= 0 ? 0 : 3);
  // 0.11e Granite skin: track time spent standing still
  if (player.moving) player.stillT = 0;
  else player.stillT = (player.stillT || 0) + dt;
  if (RULE_BUILD.rules) ruleTick(dt); // 0.19b Momentum
  if (PV_BUILD.on) pvTick(dt); // 0.19b1 Agility / contract timer
  if (!plantHinted && plantedK() >= 0.5) { plantHinted = true; toast('⚠ Planted: the horde closes in. Keep moving!'); } // 0.18b
  afkTick(dt); // 0.18c AFK record

  let spd = moveSpeed(); // 0.9c: additive, at most class base × 1.40
  if (PV_BUILD.on) spd = pvSpeed(spd); // 0.19b1 Agility burst (own +55% ceiling)
  player.x += dx * spd * dt;
  player.y += dy * spd * dt;
  // 0.7b: slide along obstacles. Walking almost straight into one gets a gentle sideways nudge
  // so you round it instead of stopping dead.
  {
    const q = hitsSolid(player.x, player.y, player.r * PLAYER_FOOT);
    pushOutOfProps(player, player.r * PLAYER_FOOT);
    if (q && mag > 0.05) {
      let nx = player.x - q.x, ny = player.y - q.y; const nd = Math.hypot(nx, ny) || 1; nx /= nd; ny /= nd;
      const dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl;
      const lat = ux * ny - uy * nx; // how sideways we're moving relative to the obstacle
      if (Math.abs(lat) < 0.35 && ux * nx + uy * ny < 0) {
        const side = lat < -0.02 ? 1 : lat > 0.02 ? -1 : player.facing; // keep rounding the way we're already off-centre
        player.x += -ny * side * spd * dt * 0.6; player.y += nx * side * spd * dt * 0.6;
        pushOutOfProps(player, player.r * PLAYER_FOOT);
      }
    }
  }

  if (typeof updateExtract === 'function') updateExtract(dt);
  if (extractPicking || !playing) return;

  // 0.5: guaranteed chest around 90 seconds in, dropped a short walk from the player
  // 0.9c: no missed minute rewards after a large simulation step.
  // 0.11c: timed chests still drop on the minute during a Penance swarm and stay collectible.
  // Royal chests (from the dragon) are unchanged; the dragon itself is deferred until the swarm ends.
  while (elapsed >= nextChestAt) {
    if (CHEST19D) { // 0.19d: every 150 s +-20 s, far away, max 3 waiting
      if (ev19eTimedChestsOn()) {
        try { spawnTimedChest19d(); } catch (e) { CH19_ST.fails++; noteErr('other', e, 'chest19d spawn'); if (spawnMinuteChest()) chests[chests.length - 1].rolls = 1; }
      }
      nextChestAt += ch19Next(); if (BUFF19D2) bf19AfterChest(); continue; // 0.19d2/0.19e: buffs stay on beat even when timed chests are off
    }
    if (ev19eTimedChestsOn()) spawnMinuteChest();
    nextChestAt += 60;
  }

  // spawn
  // 0.6: normal spawns come 1.8x slower while the boss is alive
  // 0.11c: normal waves pause for the whole Penance event, then resume after waveResumeIn (no backlog).
  if (waveResumeIn > 0) waveResumeIn = Math.max(0, waveResumeIn - dt);
  if (!eventFight && waveResumeIn <= 0) {
    const spawnRate = spawnIntervalBase() * (boss ? 1.8 : 1) * ATK_SPAWN_MUL * (miniAlive() >= 2 ? 1.25 : 1) * earlyPressure(); // 0.17b: earlyPressure // 0.16a: trash eases off with 2+ mini bosses
    if (spawnClock > spawnRate && enemies.length < liveCap()) {
      spawnClock = 0;
      spawn();
      if (elapsed > 100 && rngNext('spawn') < 0.45) spawn();
      if (elapsed > 160 && rngNext('spawn') < eliteRoll()) spawn(true); // elite chance (0.18b: 25% -> 50% by 40:00)
    }
  }
  maybeMergePacks(dt);

  // attack
  if (attackClock <= 0) {
    attack();
    // 0.4: removed the Berserker attack-speed change (it now boosts damage in attack() instead)
    let aspd = 1 + 0.1 * player.evN;
    if (player.m.zerkC && player.hp / player.maxHp < 0.3) aspd *= 1.20; // 0.8b Fury
    if (player.style === 'runecrafter' && (player.runes && player.runes.air > 0))
      aspd *= (player.m && player.m.elem2 ? 1.16 : 1.10);
    if (player.m && player.m.essC && runeTotal() === 0) aspd *= 0.90;
    attackClock = swingInterval(swingBase(STY[player.style].rate, aspd)); // 0.18c2: x4 ceiling, 0.15 s floor
  }
  if (typeof updateAttacks === 'function') updateAttacks(dt); // 0.15a extra attack slots
  updateMinis(dt); updateMarks(dt); // 0.16a

  // enemies
  rangedBusy = bolts.length; // 0.7c: ranged attack budget (see RANGED_CAP / RANGED_GAP)
  rangedClock -= dt;
  for (const e of enemies) if (e.windup > 0 && (e.ak === 'bone' || e.ak === 'magic')) rangedBusy++;
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    let tx = player.x, ty = player.y;
    if (player.stealth > 0) { // 0.11a Shadow Step: lose aggro, walk to last seen spot
      tx = player.shadowX; ty = player.shadowY;
      if (!e.boss) e.windup = 0;
    } else if (!e.boss && (decoys.length || thralls.length)) {
      let best = null, bd = dist(e, player);
      if (player.m && player.m.soulC) bd *= 1.35;
      for (const dcy of decoys) { const dd = Math.hypot(dcy.x - e.x, dcy.y - e.y); if (dcy.reach && dd > dcy.reach) continue; if (dd < bd) { bd = dd; best = dcy; } }
      for (const th of thralls) { if (th.hp > 0) { const dd = Math.hypot(th.x - e.x, th.y - e.y); if (dd < bd) { bd = dd; best = th; } } }
      if (best) { tx = best.x; ty = best.y; e._tgt = best; } else e._tgt = null;
    } else e._tgt = null;
    let edx = tx - e.x, edy = ty - e.y;
    let ed = Math.hypot(edx, edy) || 1;
    let sp = e.speed * (e.slow > 0 ? 0.38 : e.chill > 0 ? 0.75 : (e.earthT > elapsed ? 1 - (e.earthS || 0) : 1)); // 0.19b Earth runes
    if (EVENTS19E && ev19e.active && ev19e.active.type === 'star' && ev19e.active.inside && !e.boss && Math.hypot(e.x - ev19e.active.x, e.y - ev19e.active.y) < EV19E.star.pullDist) sp *= EV19E.star.pullMul;
    if (e.freezeT > 0 || e.root > 0) sp = 0;
    if (e.boss && e.atk) sp = 0;
    e.slow = Math.max(0, (e.slow || 0) - dt);
    if (e.chill > 0) e.chill -= dt;
    if (e.freezeT > 0) { e.freezeT -= dt; e.windup = 0; }
    if (e.root > 0) e.root -= dt;
    if (e.venomT > 0) {
      e.venomT -= dt; e.venomTick -= dt;
      if (e.venomTick <= 0) { e.venomTick = 0.5; hurt(e, Math.max(1, Math.round((e.venomDps || 0) * (e.venom || 1) * 0.5)), false, true, 'dot'); }
      if (e.venomT <= 0) e.venom = 0;
    }
    if (e.bleed > 0) {
      e.bleed -= dt; e.bleedTick -= dt;
      if (e.bleedTick <= 0) { e.bleedTick = 0.5; hurt(e, Math.max(1, Math.round((e.bleedDps || 0) * 0.5)), false, true, 'dot'); }
    }
    if ((e.wither || 0) > 0) {
      e.wither -= dt; e.witherTick = (e.witherTick || 0.5) - dt;
      if (e.witherTick <= 0) { e.witherTick = 0.5; hurt(e, Math.max(1, Math.round((e.witherDps || 0) * 0.5)), false, true, 'dot'); }
    }
    if ((e.slayerMark || 0) > 0) e.slayerMark -= dt;
    if ((e.tburn || 0) > 0) { // 0.17b fire trail burn
      e.tburn -= dt; e.tburnTick -= dt;
      if (e.tburnTick <= 0) { e.tburnTick = 0.5; hurt(e, Math.max(1, Math.round(e.tburnDps * 0.5)), false, true, 'trail'); }
      if (!(e.burn > 0) && Math.random() < dt * 6) particles.push({ x: e.x + frand(-6, 6), y: e.y - e.r * 0.5, vx: frand(-10, 10), vy: -40, life: 0.35, color: '#ff9a3a', size: 3 });
      if (e.hp <= 0) continue;
    }
    if (e.burn > 0) {
      e.burn -= dt; e.burnTick -= dt;
      if (e.burnTick <= 0) { e.burnTick = 0.5; hurt(e, Math.max(1, Math.round(e.burnDps * 0.5)), false, true, 'fire'); }
      if (Math.random() < dt * 8) particles.push({ x: e.x + frand(-6, 6), y: e.y - e.r * 0.5, vx: frand(-10, 10), vy: -40, life: 0.35, color: Math.random() < 0.5 ? '#ff7a2a' : '#ffc84a', size: 3 });
      if (e.hp <= 0) continue;
    }
    // 0.7c: attacks. move 1 = walk in, 0 = stand (wind-up / holding a shot), -0.6 = back off
    let move = 1;
    if (!e.boss && e.ak) { move = enemyAttack(e, ed, dt); if (e.swing > 0) e.swing -= dt; }
    if (move === 0) sp = 0; else if (move < 0) { sp *= -move; edx = -edx; edy = -edy; }
    let mx = edx / ed, my = edy / ed;
    // 0.7b: walk around obstacles (the boss flies over them). A walker that makes no progress for
    // a while first tries the other side, then briefly ghosts through, so nothing is stuck for good.
    if (!e.boss && !(e.ghost > 0)) [mx, my] = steerAroundProps(e, e.r * ENEMY_FOOT, mx, my, ed);
    e.x += mx * sp * dt;
    e.y += my * sp * dt;
    if (!e.boss) {
      if (e.ghost > 0) e.ghost -= dt;
      e.stuckT = (e.stuckT || 0) + dt;
      if (e.stuckT >= 0.6) { // progress check every 0.6s
        // stuck = barely moved, not already at the player, and pressed against an obstacle
        const movedD = e.lx === undefined ? 1e9 : Math.hypot(e.x - e.lx, e.y - e.ly);
        const closeEnough = ed < e.r + player.r + 30;
        if (!closeEnough && sp > 0 && move === 1 && movedD < sp * 0.6 * 0.3 && hitsSolid(e.x, e.y, e.r * ENEMY_FOOT + 6)) e.stuckN = (e.stuckN || 0) + 1;
        else e.stuckN = 0;
        if (e.stuckN === 2) e.side = -(e.side || 1);              // try going round the other way
        if (e.stuckN >= 4) { e.ghost = 1.2; e.stuckN = 0; ghosts++; } // last resort: pass through
        e.lx = e.x; e.ly = e.y; e.stuckT = 0;
      }
    }
    e.hit = Math.max(0, e.hit - dt);

    if (thralls.length) {
      for (const th of thralls) {
        if (th.hp <= 0) continue;
        if (Math.hypot(e.x - th.x, e.y - th.y) < e.r + th.r) {
          th.hp -= e.damage * dt * 1.6;
          break;
        }
      }
    }
    const pd = Math.hypot(e.x - player.x, e.y - player.y);
    if (pd < e.r + player.r && player.invuln <= 0 && !(player.stealth > 0)) {
      player._slayerTaken = slayerTakenMul(e);
      let dmg = e.damage * dt * takenFrac() * earlyDmg(); // 0.17b: earlyDmg // 0.8a: Reckless swings. 0.13b: 90% DR safety net
      // After 5:00, contact keeps a small tick so standing in a pack is never literally free.
      const minContact = (lateScale().dmg - 1) * 0.55 * dt;
      if (minContact > 0 && dmg < minContact && e.damage > 0) dmg = minContact;
      player._slayerTaken = 0;
      player.hp -= dmg;
      if (dmg > 0 && RULE_BUILD.rules) ruleHit(); // 0.19b Momentum: a hit costs a stack
      if (dmg > 0 && PV_BUILD.on) pvHit(); // 0.19b1 Vengeance
      if (e.elite && elapsed >= WOUND_AT) player.woundT = woundTime(); // 0.18b Wounded: heals x0.5 (0.18c: eased by Fortitude)
      sfx('hurt');
      if (Math.random() < 0.08) shake = Math.max(shake, 0.12);
    }
    // 0.5: Ring of recoil: anything touching you takes a hit every 0.4s
    e.recoilCd = Math.max(0, (e.recoilCd || 0) - dt);
    // 0.8a Retribution: anything touching you takes 35% weapon damage per second (ticks every 0.5s)
    if (player.m.guard4) {
      e.retCd = (e.retCd || 0) - dt;
      if (ed < e.r + player.r + 4 && e.retCd <= 0) { e.retCd = 0.5; hurt(e, Math.max(1, Math.round(wDmg() * 0.35 * 0.5)), false, true, 'other'); }
    }
    if (buffs.recoil > 0 && ed < e.r + player.r + 4 && e.recoilCd <= 0) {
      e.recoilCd = 0.4;
      hurt(e, Math.max(1, Math.round(player.damage * 0.7)), false, false, 'items');
    }
  }
  enemies = enemies.filter(e => e.hp > 0);
  updateBoss(dt); // 0.6: boss schedule, attacks, fireballs
  updateBolts(dt); // 0.7c: enemy bones and spells
  separate();     // 0.6: enemy pushback
  // 0.7b: pushback (and knockback) can't shove anyone into an obstacle
  for (const e of enemies) if (!e.boss && !(e.ghost > 0)) pushOutOfProps(e, e.r * ENEMY_FOOT);
  pushOutOfProps(player, player.r * PLAYER_FOOT);
  // 0.7b: the boss can't pin you against a rock: if you're still inside it, the boss gets shoved instead
  if (boss) {
    const bx = player.x - boss.x, by = player.y - boss.y, bd = Math.hypot(bx, by) || 1, m = boss.r + player.r - 3;
    if (bd < m) { boss.x -= bx / bd * (m - bd); boss.y -= by / bd * (m - bd); }
  }

  // orbs
  // 0.13a: leftover orbs merge into bigger orbs (XP and coins stay on the map). A rare magnet pickup is the only all-map pull.
  const magnetR = player.magnet + (player.itemMagnet || 0);
  for (const o of orbs) {
    o.age = (o.age || 0) + dt;
    const d = dist(player, o);
    if (o.home) {
      const od = d || 1;
      o.x += (player.x - o.x) / od * MAGNET_HOME_SPD * dt;
      o.y += (player.y - o.y) / od * MAGNET_HOME_SPD * dt;
    } else if (d < magnetR) {
      const k = (1 - d / magnetR) * 5 + 1.2;
      const od = d || 1;
      o.x += (player.x - o.x) / od * 195 * k * dt;
      o.y += (player.y - o.y) / od * 195 * k * dt;
    }
    if (d < player.r + o.r + 5) {
      const mult = buffs.glory > 0 ? 2 : 1; // 0.5: Amulet of glory doubles orb XP and coins
      player.xp += o.xp * mult * (PV_BUILD.on ? pvXpMul() : 1); // 0.19b1 Cursed totem
      addRunGold(o.gold * mult);
      o.got = true;
      sfx('pickup');
      particles.push({
        x: o.x, y: o.y, vx: 0, vy: -20,
        life: 0.3, color: '#f1cf62', size: 4
      });
    }
  }
  orbs = orbs.filter(o => !o.got);
  cleanupOrbs();
  updateMagnets(dt);

  // 0.5: chests get pulled in like orbs (shorter range) and open the moment you touch one
  const chestPull = (player.magnet + (player.itemMagnet || 0)) * 0.6;
  for (const c of chests) {
    c.t += dt;
    if (c.wait > 0) { c.wait -= dt; continue; } // 0.6: royal chest settles before it can be grabbed
    const d = dist(player, c);
    if (d < chestPull) {
      const od = d || 1;
      c.x += (player.x - c.x) / od * 150 * dt;
      c.y += (player.y - c.y) / od * 150 * dt;
    }
    if (d < player.r + 16) {
      if (CHEST19D && (c.timed || c.royal)) { if (!leveling && !bagging && !chestPicking && playing) { c.got = true; openChestPick19d(c); } } // 0.19d
      else { c.got = true; openChest(c); }
    }
  }
  chests = chests.filter(c => !c.got);
  enforceChestCap();
  if (BUFF19D2) bf19Update(dt); // 0.19d2: timed map buffs

  // 0.10a: walk over ground items (left from a full bag or a manual drop)
  // 0.11c: left/dropped items are not magneted, and stay ignored until you walk ~72px away.
  const itemPull = (player.magnet || 0) + (player.itemMagnet || 0);
  const leaveR = 72;
  for (const g of groundItems) {
    g.t = (g.t || 0) + dt;
    const d = dist(player, g);
    if (g.ignore) {
      if (d > leaveR) g.ignore = false;
      continue;
    }
    if (!g.noPull && d < itemPull) {
      const od = d || 1;
      g.x += (player.x - g.x) / od * 150 * dt;
      g.y += (player.y - g.y) / od * 150 * dt;
    }
    if (d < player.r + 16 && !bagging) { g.got = true; offerItem({ id: g.id, qty: g.qty || 1, takeHome: !!g.takeHome, fromStash: !!g.fromStash }); }
  }
  groundItems = groundItems.filter(g => !g.got);

  if (player.chewLock > 0) player.chewLock = Math.max(0, player.chewLock - dt);
  // 0.13b: passive regen from a worn trinket (e.g. Manta ray). Not a consumable. 0.19b2: + card/tree regen (p.kh), one shared cap.
  const rgn = (player.itemRegen > 0 || player.kh > 0 || player.khMove > 0) ? regenNow() : 0;
  if (rgn > 0 && player.hp > 0 && playing) {
    player._regenAcc = (player._regenAcc || 0) + rgn * dt;
    if (player._regenAcc >= 1) {
      const h = Math.floor(player._regenAcc);
      player._regenAcc -= h;
      healP(h, 'regen', player.brewOver || 0, true);
    }
  }
  if (player.potAtk > 0) player.potAtk = Math.max(0, player.potAtk - dt);
  if (player.potPray > 0) player.potPray = Math.max(0, player.potPray - dt);
  if (player.potStam > 0) player.potStam = Math.max(0, player.potStam - dt);
  if (player.potBrew > 0) player.potBrew = Math.max(0, player.potBrew - dt);
  if (player.brewOver > 0) {
    player.brewOver = Math.max(0, player.brewOver - dt * 2);
    if (player.hp > player.maxHp + player.brewOver) player.hp = player.maxHp + player.brewOver;
  }
  if (player.maulCd > 0) player.maulCd = Math.max(0, player.maulCd - dt);
  if (player.itemMaul && player.maulCd <= 0) {
    player.maulCd = 12;
    for (const e of enemies) {
      if (e.hp <= 0 || e.boss) continue;
      const dd = dist(e, player);
      if (dd < 70 && dd > 0) {
        e.x += (e.x - player.x) / dd * 42;
        e.y += (e.y - player.y) / dd * 42;
      }
    }
    floats.push({ x: player.x, y: player.y - 20, text: '🔨', life: 0.5, vy: -30, color: '#c0b090' });
  }

  renderBuffs();
  if (typeof renderBag === 'function' && playing) renderBag();

  // 0.12b: resolve death before opening a level-up or leaving a bag sheet up.
  // The dragon dumps 1.6× next XP and often leaves bones/fire in the air. The old
  // order opened LEVEL UP (or a bag sheet) and returned, so the death check at the
  // end of update never ran. The run sat on that sheet with hp already at 0:
  // pause/abandon did nothing, and starting a new run could stick on the same end screen.
  if (player.hp <= 0) {
    // 0.10a Ring of life: one save at 1 HP. Phoenix is a separate, later save if you have both.
    if (!player.lifeUsed && bag.some(b => itemDef(b.id) && itemDef(b.id).life)) {
      player.lifeUsed = true;
      player.hp = 1;
      player.invuln = 1.5;
      shake = 0.3;
      banner('💚 Ring of life!', 'You cling to 1 HP.', 2.2);
    } else if (phoenix) {
      phoenixSave(); // 0.5: Phoenix necklace cheats death once
    } else {
      if (eventFight) endPenanceFight(true); // 0.11c: clean up the swarm; no payout (hp is already 0)
      endRun();
      return;
    }
  }

  if (player.xp >= player.next && !leveling && !bagging) {
    levelUp();
    return;
  }
  if (PV_BUILD.on && !leveling && !bagging && !extractPicking && pvRewardDue()) { levelUp(true); return; } // 0.19b1 contract reward hand

  // While leveling, just sit still (the modal is already on screen)
  if (leveling || bagging || extractPicking) return;

  // particles & floats
  for (const p of particles) {
    p.life -= dt;
    if (p.vx !== undefined) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }
  }
  particles = particles.filter(p => p.life > 0);

  updateSplats(dt);
  updateSpellFx(dt);
  for (const f of floats) {
    f.life -= dt;
    f.y += f.vy * dt;
    f.vy *= 0.94;
  }
  floats = floats.filter(f => f.life > 0);

  shots = shots.filter(s => (s.life -= dt) > 0);

  // UI cooldown buttons
  const dashReady = player.dashCd <= 0;
  const specReady = player.specialCd <= 0;
  $('dashBtn').classList.toggle('cd', !dashReady);
  $('abilityBtn').classList.toggle('cd', !specReady);
  $('abilityBtn').textContent = ({ melee:'⚔', ranged:'🏹', magic:'✦', fisher:'🎣', woodcutter:'🪓', thief:'🗡', priest:'🙏', firemaker:'🔥', necromancer:'💀', slayer:'🗡', hunter:'📦', runecrafter:'◈' })[player.style] || '✦';

  // streak display
  if (streak >= 3) {
    $('streak').textContent = streak + ' KILL STREAK' + (streak >= 8 ? '!' : '');
    $('streak').style.opacity = '1';
  } else {
    $('streak').style.opacity = '0';
  }

}

/* ========== DRAW ========== */
function draw() {
  ctx.clearRect(0, 0, W, H);

  // subtle vignette background
  ctx.fillStyle = '#0d1612';
  ctx.fillRect(0, 0, W, H);

  const ox = W / 2 - player.x;
  const oy = H / 2 - player.y;
  const sx = shake > 0 ? frand(-shake * 8, shake * 8) : 0;
  const sy = shake > 0 ? frand(-shake * 8, shake * 8) : 0;

  ctx.save();
  ctx.translate(Math.round((ox + sx) * dpr) / dpr, Math.round((oy + sy) * dpr) / dpr); // 0.7a: snapped to whole screen pixels

  // 0.7a: tiled ground texture (falls back to the old terrain dots if it didn't load)
  const groundOk = spriteReady(art.ground);
  if (groundOk) {
    const T = GROUND_TILE;
    const gx0 = Math.floor((player.x - W / 2 - 20) / T) * T, gy0 = Math.floor((player.y - H / 2 - 20) / T) * T;
    for (let gx = gx0; gx < player.x + W / 2 + 20; gx += T)
      for (let gy = gy0; gy < player.y + H / 2 + 20; gy += T)
        ctx.drawImage(groundTile(), gx, gy, T, T); // 0.7a: cached, screen-sized tile
  }
  // terrain dots
  ctx.fillStyle = '#16241c';
  const step = 52; // 0.7a: dots only drawn when the ground texture is missing
  const startX = Math.floor((player.x - W) / step) * step;
  const startY = Math.floor((player.y - H) / step) * step;
  if (!groundOk) for (let x = startX; x < player.x + W + step; x += step) {
    for (let y = startY; y < player.y + H + step; y += step) {
      const jx = ((y / step) % 2) * 14;
      ctx.beginPath();
      ctx.arc(x + jx, y, 1.6, 0, 7);
      ctx.fill();
    }
  }

  // faint circle of the old frontier
  ctx.strokeStyle = '#2a3a2e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 340, 0, 7); // world origin-ish
  ctx.stroke();

  // orbs
  const coinOk = spriteReady(art.coin); // 0.7a
  for (const o of orbs) {
    if (coinOk) { // 0.7a: spinning coin sprite; elite/boss drops are bigger with a warm glow
      const sz = Math.max(22, Math.min(42, (o.r || 6) * 2.8));
      if (o.elite || (o.r || 0) > 8) {
        ctx.fillStyle = o.elite ? 'rgba(255,154,60,0.28)' : 'rgba(241,207,98,0.22)';
        ctx.beginPath(); ctx.arc(o.x, o.y - 2, Math.max(13, sz * 0.45), 0, 7); ctx.fill();
      }
      drawFrame('coin', 2, 2, Math.floor(elapsed * 6 + o.x * 0.05) % 4, o.x, o.y - 2, sz);
      continue;
    }
    ctx.beginPath();
    ctx.fillStyle = o.elite ? '#ff9a3c' : '#f1cf62';
    ctx.arc(o.x, o.y, o.r, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#fff8c8';
    ctx.fillRect(o.x - 2.2, o.y - 2.2, 4.4, 4.4);
  }
  drawMagnets();

  // 0.5: chests: brown box, gold trim, gentle bob and pulsing glow
  for (const c of chests) {
    const bob = Math.sin(c.t * 3) * 3;
    const glow = 0.25 + 0.15 * Math.sin(c.t * 4);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(c.x, c.y + 13, 14, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,210,80,' + glow + ')';
    ctx.beginPath(); ctx.arc(c.x, c.y + bob, 24, 0, 7); ctx.fill();
    const x = c.x - 13, y = c.y - 9 + bob;
    ctx.fillStyle = '#7a4a22'; ctx.fillRect(x, y + 6, 26, 14);  // body
    ctx.fillStyle = '#5e3818'; ctx.fillRect(x, y, 26, 7);       // lid
    ctx.strokeStyle = '#e8c56a'; ctx.lineWidth = 2;
    ctx.strokeRect(x, y, 26, 20);
    ctx.beginPath(); ctx.moveTo(x, y + 7); ctx.lineTo(x + 26, y + 7); ctx.stroke();
    ctx.fillStyle = '#ffd24a'; ctx.fillRect(c.x - 3, y + 5, 6, 6); // lock
  }
  if (BUFF19D2) bf19Draw(); // 0.19d2
  if (EVENTS19E) ev19eDraw(); // 0.19e
  if (typeof drawExtractShrine === 'function') drawExtractShrine();
  if (typeof drawGroundItems === 'function') drawGroundItems();

  // 0.7b: obstacles in view
  {
    const ix0 = Math.floor((player.x - W / 2) / PROP_STEP) - 1, ix1 = Math.floor((player.x + W / 2) / PROP_STEP) + 1;
    const iy0 = Math.floor((player.y - H / 2) / PROP_STEP) - 1, iy1 = Math.floor((player.y + H / 2) / PROP_STEP) + 1;
    for (let iy = iy0; iy <= iy1; iy++) for (let ix = ix0; ix <= ix1; ix++) { const p = propAt(ix, iy); if (p) drawProp(p); }
  }
  drawBossWarnings(); // 0.6: red ground zones

  drawEnemyTelegraphs(false); // 0.7c: wind-up rings and slam zones go under the enemies
  drawNewTelegraphs(); // 0.16a: charger lanes, wizard marks, Obor cone/cracks
  if (typeof drawAttackAura === 'function') drawAttackAura(); // 0.15a

  // enemies
  for (const e of enemies) {
    if (e.boss) { drawBoss(e); continue; } // 0.6
    if (e.shape) { drawShapeEnemy(e); continue; } // 0.16a: simple shapes for the new enemies
    // 0.7a: sprite enemies (goblin, skeleton, giant, ogre) with Grok's white hit flash
    const sheet = ENEMY_SHEET[e.kind];
    const img = sheet && art[sheet];
    if (spriteReady(img)) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + e.r * 0.85, e.r * 1.25, e.r * 0.38, 0, 0, 7);
      ctx.fill();
      if (e.elite) { // 0.7a: elites keep an orange ring at their feet
        ctx.strokeStyle = 'rgba(255,154,60,' + (0.55 + 0.25 * Math.sin(elapsed * 5)) + ')';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 0.85, e.r * 1.45, e.r * 0.5, 0, 0, 7); ctx.stroke();
      }
      if (e.penance) { // 0.11c: crimson + gold ring so Penance read apart from the regular wave
        const pulse = 0.55 + 0.3 * Math.sin(elapsed * 6);
        ctx.strokeStyle = 'rgba(200,60,40,' + pulse + ')';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 0.85, e.r * 1.5, e.r * 0.52, 0, 0, 7); ctx.stroke();
        ctx.strokeStyle = 'rgba(232,200,106,' + (0.35 + 0.2 * Math.sin(elapsed * 6 + 1)) + ')';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 0.85, e.r * 1.68, e.r * 0.6, 0, 0, 7); ctx.stroke();
      }
      if (e.tint) {
        ctx.strokeStyle = 'rgba(0,240,212,' + (0.65 + 0.3 * Math.sin(elapsed * 7)) + ')';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 0.85, e.r * 1.48, e.r * 0.52, 0, 0, 7); ctx.stroke();
      }
      const size = e.r * (e.spriteScale || 4.15);
      const fr = Math.floor(elapsed * 5 + e.x * 0.02) & 3;
      drawFrame(sheet, 2, 2, fr, e.x, e.y, size, false, e.tint);
      if (e.hit > 0 && artFlash[sheet]) {
        ctx.globalAlpha = 0.85;
        drawFrame(sheet, 2, 2, fr, e.x, e.y, size, true);
        ctx.globalAlpha = 1;
      }
      const bw = e.r * 2, by = e.y - e.r * 1.55 - 6; // hp bar sits just above the sprite's head
      ctx.fillStyle = '#2a2218';
      ctx.fillRect(e.x - e.r, by, bw, 4);
      ctx.fillStyle = e.tint ? '#00e5c8' : (e.penance ? '#c85a3a' : (e.elite ? '#e07a30' : '#c94e43'));
      ctx.fillRect(e.x - e.r, by, bw * Math.max(0, e.hp / e.maxHp), 4);
      if (e.dizzy > 0) { ctx.fillStyle = '#ffe07a'; for (let i = 0; i < 3; i++) { const q = elapsed * 6 + i * 2.1; ctx.fillRect(e.x + Math.cos(q) * 14 - 2, by - 8 + Math.sin(q) * 3, 4, 4); } }
      continue;
    }
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + e.r * 0.9, e.r * 1.15, e.r * 0.4, 0, 0, 7);
    ctx.fill();

    // body
    ctx.fillStyle = e.hit > 0 ? '#fff' : e.color;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r, 0, 7);
    ctx.fill();

    // eyes
    ctx.fillStyle = '#1a1814';
    ctx.fillRect(e.x - 5, e.y - 4, 3.5, 3.5);
    ctx.fillRect(e.x + 2, e.y - 4, 3.5, 3.5);

    // elite glow
    if (e.elite) {
      ctx.strokeStyle = '#ff9a3c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r + 3, 0, 7);
      ctx.stroke();
    }
    if (e.penance) {
      ctx.strokeStyle = 'rgba(200,60,40,' + (0.6 + 0.3 * Math.sin(elapsed * 6)) + ')';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 4, 0, 7); ctx.stroke();
    }

    // hp bar
    const bw = e.r * 2;
    ctx.fillStyle = '#2a2218';
    ctx.fillRect(e.x - e.r, e.y - e.r - 9, bw, 4);
    ctx.fillStyle = e.penance ? '#c85a3a' : (e.elite ? '#e07a30' : '#c94e43');
    ctx.fillRect(e.x - e.r, e.y - e.r - 9, bw * Math.max(0, e.hp / e.maxHp), 4);
  }
  drawWavePoofs();
  drawMiniArrows(); // 0.16a

  drawFireballs(); // 0.6
  drawEnemyTelegraphs(true); // 0.7c: marks over heads, aim lines, shockwaves
  drawBolts();               // 0.7c

  // shots (0.12a: class-coloured shapes instead of plain lines)
  for (const s of shots) drawShot(s);
  ctx.globalAlpha = 1;
  if (typeof drawAttackFx === 'function') drawAttackFx(); // 0.15a

  // 0.9a: Penance horn invitation
  if (eventInvite) {
    const inv = eventInvite;
    const pulse = 0.65 + 0.35 * Math.sin(elapsed * 6);
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = '#e8c86a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(inv.x, inv.y, 22, 0, 7); ctx.stroke();
    ctx.globalAlpha = 0.25; ctx.fillStyle = '#e8c86a';
    ctx.beginPath(); ctx.arc(inv.x, inv.y, 18, 0, 7); ctx.fill();
    ctx.globalAlpha = 1; ctx.font = '22px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('📯', inv.x, inv.y + 8);
    ctx.textAlign = 'left';
    // edge arrow (screen space)
    const sx = inv.x - player.x + W / 2, sy = inv.y - player.y + H / 2;
    edgeArrow(sx, sy, '#e8c86a', '#8a7030', 0.9, 1.0);
  }

  // 0.8b: fire pools, decoys, rare fishing spot
  for (const fp of firePools) {
    ctx.globalAlpha = Math.min(0.45, fp.life * 0.3);
    ctx.fillStyle = '#ff6a2044'; ctx.beginPath(); ctx.arc(fp.x, fp.y, fp.r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ff8a3c'; ctx.globalAlpha = 0.5; ctx.lineWidth = 2; ctx.stroke();
  }
  for (const dcy of decoys) {
    ctx.globalAlpha = Math.min(0.7, dcy.life);
    ctx.fillStyle = '#4a4a6a'; ctx.beginPath(); ctx.arc(dcy.x, dcy.y, 12, 0, 7); ctx.fill();
    ctx.strokeStyle = '#9a9aba'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#c8c8e0'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('👤', dcy.x, dcy.y + 4);
  }
  if (player.netSpot) {
    const s = player.netSpot;
    ctx.globalAlpha = 0.25 + 0.1 * Math.sin(elapsed * 6);
    ctx.fillStyle = '#5ec8c055'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#7ee0d8'; ctx.globalAlpha = 0.7; ctx.lineWidth = 2; ctx.stroke();
    ctx.globalAlpha = 0.35; ctx.lineWidth = 1;
    const step = Math.max(16, s.r / 4);
    ctx.beginPath();
    for (let x = s.x - s.r; x <= s.x + s.r; x += step) {
      const h = Math.sqrt(Math.max(0, s.r * s.r - (x - s.x) * (x - s.x)));
      ctx.moveTo(x, s.y - h); ctx.lineTo(x, s.y + h);
    }
    for (let y = s.y - s.r; y <= s.y + s.r; y += step) {
      const h = Math.sqrt(Math.max(0, s.r * s.r - (y - s.y) * (y - s.y)));
      ctx.moveTo(s.x - h, y); ctx.lineTo(s.x + h, y);
    }
    ctx.stroke();
  }
  // 0.11a logs, fires, gilded altar
  for (const L of woodLogs) {
    ctx.globalAlpha = Math.min(0.95, 0.4 + L.life * 0.08);
    ctx.fillStyle = '#6a4a28'; ctx.beginPath(); ctx.ellipse(L.x, L.y, L.r, L.r * 0.55, 0.4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3a2818'; ctx.lineWidth = 2; ctx.globalAlpha = 0.8; ctx.stroke();
  }
  for (const f of fires) {
    const flick = 0.35 + 0.15 * Math.sin(elapsed * 9 + f.x);
    ctx.globalAlpha = Math.min(0.55, flick);
    ctx.fillStyle = f.ring ? '#ff6a2088' : '#ff8a3c88';
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd27a'; ctx.globalAlpha = 0.7; ctx.lineWidth = f.ring ? 3 : 2; ctx.stroke();
    if (f.ring) {
      ctx.strokeStyle = '#ff8a3c'; ctx.lineWidth = 2; ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 0.7, 0, 7); ctx.stroke();
    }
    ctx.fillStyle = '#ffd27a'; ctx.globalAlpha = 0.65;
    const tips = f.ring ? 10 : 6;
    for (let i = 0; i < tips; i++) {
      const ang = i / tips * 6.283 + elapsed * 3;
      const x = f.x + Math.cos(ang) * f.r, y = f.y + Math.sin(ang) * f.r;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(ang) * 8, y + Math.sin(ang) * 8);
      ctx.lineTo(x + Math.cos(ang + 2.3) * 4, y + Math.sin(ang + 2.3) * 4);
      ctx.lineTo(x + Math.cos(ang - 2.3) * 4, y + Math.sin(ang - 2.3) * 4);
      ctx.closePath(); ctx.fill();
    }
  }
  for (const t of traps) {
    ctx.globalAlpha = t.arm > 0 ? 0.35 : 0.7;
    ctx.strokeStyle = t.kind === 'snare' ? '#c8e080' : '#8fbc6a';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, 7); ctx.stroke();
    ctx.fillStyle = '#5a7038';
    ctx.globalAlpha = 0.8;
    ctx.fillRect(t.x - 6, t.y - 5, 12, 10);
  }
  for (const th of thralls) {
    ctx.globalAlpha = 0.55 + 0.2 * Math.sin(elapsed * 6 + th.x);
    ctx.fillStyle = th.col;
    ctx.beginPath(); ctx.arc(th.x, th.y, th.r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#e8e0ff'; ctx.globalAlpha = 0.7; ctx.lineWidth = 1.5; ctx.stroke();
  }
  if (player.runeAltar) {
    const a = player.runeAltar;
    ctx.globalAlpha = 0.22 + 0.08 * Math.sin(elapsed * 5);
    ctx.fillStyle = '#7ec8e855'; ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#b8ecff'; ctx.globalAlpha = 0.7; ctx.lineWidth = 2; ctx.stroke();
  }
  if (player.altar) {
    const a = player.altar;
    ctx.globalAlpha = 0.22 + 0.08 * Math.sin(elapsed * 5);
    ctx.fillStyle = '#f0e6a055'; ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffe98a'; ctx.globalAlpha = 0.7; ctx.lineWidth = 2; ctx.stroke();
    ctx.lineWidth = 5; drawCross(a.x, a.y, a.r * 0.45, 5);
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'left';

  { const pk = Math.max(plantedK(), rootK()); if (pk > 0) { // 0.18b: ring while Rooted (amber) / Melee Planted (red)
    ctx.save(); ctx.strokeStyle = plantedK() > 0 ? '#ff4a3a' : '#ffb040'; ctx.globalAlpha = 0.3 + 0.4 * pk * (0.6 + 0.4 * Math.sin(elapsed * 9)); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(player.x, player.y + 18, 24 + 6 * pk, 9 + 2 * pk, 0, 0, 7); ctx.stroke(); ctx.restore(); } }
  // player
  if (spriteReady(art.player)) { // 0.7a: 4-direction walking sprite
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(player.x, player.y + 18, 16, 6, 0, 0, 7); ctx.fill();
    // 0.7a: thin ring in the combat style's color, so you can still tell melee/ranged/magic apart
    ctx.strokeStyle = STY[player.style].col;
    ctx.globalAlpha = 0.6; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(player.x, player.y + 18, 19, 7.5, 0, 0, 7); ctx.stroke();
    ctx.globalAlpha = player.stealth > 0 ? 0.28 : (player.invuln > 0 && Math.floor(elapsed * 14) % 2 ? 0.45 : 1); // 0.11a stealth fade
    const walk = player.moving ? Math.floor(elapsed * 8) % 4 : 0;
    drawFrame('player', 4, 4, (player.dir || 0) * 4 + walk, player.x, player.y - 6, 64);
    ctx.globalAlpha = 1;
  } else {
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 15, 16, 7, 0, 0, 7);
  ctx.fill();

  // body
  ctx.fillStyle = player.invuln > 0 ? '#e8f0d0' : '#b8a46c';
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.r, 0, 7);
  ctx.fill();

  // tunic
  ctx.fillStyle = '#2f4560';
  ctx.fillRect(player.x - 8, player.y - 3, 16, 16);

  // head
  ctx.fillStyle = '#d9c7a1';
  ctx.beginPath();
  ctx.arc(player.x, player.y - 6, 7.5, 0, 7);
  ctx.fill();

  // simple weapon indicator
  ctx.strokeStyle = STY[player.style].col;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (player.style === 'melee') {
    ctx.moveTo(player.x + 7 * player.facing, player.y);
    ctx.lineTo(player.x + 20 * player.facing, player.y - 14);
  } else if (player.style === 'ranged') {
    ctx.moveTo(player.x - 6, player.y + 2);
    ctx.lineTo(player.x + 14 * player.facing, player.y - 8);
  } else if (player.style === 'fisher') { // 0.8b rod + line
    ctx.moveTo(player.x - 2 * player.facing, player.y + 2);
    ctx.lineTo(player.x + 16 * player.facing, player.y - 18);
    ctx.moveTo(player.x + 16 * player.facing, player.y - 18);
    ctx.lineTo(player.x + 22 * player.facing, player.y - 10);
  } else if (player.style === 'thief' || player.style === 'woodcutter') {
    ctx.moveTo(player.x + 6 * player.facing, player.y + 2);
    ctx.lineTo(player.x + 18 * player.facing, player.y - 10);
  } else if (player.style === 'priest') {
    ctx.moveTo(player.x, player.y + 2);
    ctx.lineTo(player.x + 14 * player.facing, player.y - 14);
    ctx.moveTo(player.x + 4 * player.facing, player.y - 6);
    ctx.lineTo(player.x + 12 * player.facing, player.y - 2);
  } else if (player.style === 'firemaker') {
    ctx.moveTo(player.x, player.y + 2);
    ctx.lineTo(player.x + 12 * player.facing, player.y - 16);
    ctx.fillStyle = '#ff8a3c';
    ctx.beginPath(); ctx.arc(player.x + 12 * player.facing, player.y - 16, 3, 0, 7); ctx.fill();
  } else if (player.style === 'slayer' || player.style === 'hunter') {
    ctx.moveTo(player.x + 6 * player.facing, player.y + 2);
    ctx.lineTo(player.x + 20 * player.facing, player.y - 12);
  } else if (player.style === 'necromancer' || player.style === 'runecrafter') {
    ctx.moveTo(player.x, player.y - 2);
    ctx.lineTo(player.x + 12 * player.facing, player.y - 16);
    ctx.moveTo(player.x + 12 * player.facing, player.y - 16);
    ctx.lineTo(player.x + 16 * player.facing, player.y - 8);
  } else {
    ctx.moveTo(player.x, player.y - 2);
    ctx.lineTo(player.x + 12 * player.facing, player.y - 16);
    ctx.moveTo(player.x + 12 * player.facing, player.y - 16);
    ctx.lineTo(player.x + 16 * player.facing, player.y - 10);
  }
  ctx.stroke();
  } // 0.7a: end of the shape-drawn fallback player

  // particles
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life * 2.2);
    ctx.fillStyle = p.color;
    const sz = p.size || 3;
    ctx.fillRect(p.x - sz / 2, p.y - sz / 2, sz, sz);
  }
  ctx.globalAlpha = 1;

  drawSpellFx();
  // floating status text (hitsplats are drawn after)
  for (const f of floats) {
    ctx.globalAlpha = Math.max(0, f.life * 1.6);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 13px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
  drawSplats();

  ctx.restore();

  // 0.5: gold arrows at the screen edge pointing toward any chest you can't see
  // 0.6: (now shared edgeArrow helper) + a bigger red arrow for the boss
  for (const c of chests) { if (CHEST19D && c.timed) { try { ch19Arrow(c, c.x + ox, c.y + oy); } catch (e) {} continue; } edgeArrow(c.x + ox, c.y + oy, '#ffd24a', '#5e3818', 0.75 + 0.25 * Math.sin(c.t * 5), 1); } // 0.19d
  if (BUFF19D2) for (const b of mapBuffs) { try { bf19Arrow(b, b.x + ox, b.y + oy); } catch (e) {} } // 0.19d2: small violet pointer
  if (EVENTS19E) { try { ev19eDrawArrow(ox, oy); } catch (e) {} } // 0.19e
  if (extractShrine) edgeArrow(extractShrine.x + ox, extractShrine.y + oy, '#ffe27a', '#3a2a08', 0.85 + 0.15 * Math.sin((extractShrine.t || 0) * 5), 1.25);
  for (const g of groundItems) edgeArrow(g.x + ox, g.y + oy, g.takeHome ? '#ffd24a' : '#c8e8a0', g.takeHome ? '#5e3818' : '#3a5a30', 0.7 + 0.2 * Math.sin((g.t || 0) * 5), g.takeHome ? 1.1 : 0.85);
  for (const mag of magnets) edgeArrow(mag.x + ox, mag.y + oy, '#7ae0ff', '#2a6a80', 0.8 + 0.2 * Math.sin((mag.t || 0) * 6), 1.15);
  if (boss) edgeArrow(boss.x + ox, boss.y + oy, '#ff3a2a', '#3a0d0a', 0.8 + 0.2 * Math.sin(elapsed * 6), 1.35);
  if (boss) $('bossFill').style.width = Math.max(0, boss.hp / boss.maxHp * 100) + '%'; // 0.6

  // HUD update
  $('level').textContent = 'Level ' + player.level;
  $('style').textContent = player.attackName;
  $('time').textContent = fmt(elapsed);
  $('kills').textContent = kills;
  $('gold').textContent = toGold((save.gold || 0) + runGold);
  $('hpbar').style.width = Math.max(0, player.hp / player.maxHp * 100) + '%';
  $('xpbar').style.width = (player.xp / player.next * 100) + '%';
  if (hudPref.dps) renderDpsMeter();
  renderGoal();
  if (hudPref.minimap) drawMinimap();
  if (typeof renderAtkHud === 'function') renderAtkHud();
}

/* ========== LOOP ========== */
// 0.4: the loop now STOPS while paused / leveling / dead, and only startLoop() can restart it.
// rafId makes sure there is never more than one loop running at a time.
function loop(now) {
  rafId = 0;
  if (!playing || paused || bagging) return; // 0.10a
  const dt = Math.min(0.04, (now - last) / 1000 || 0);
  last = now;
  const __t0 = performance.now();
  // 0.13a: one bad frame must never stop the animation loop (the freeze that ended long runs).
  try { update(dt); }
  catch (err) {
    window.__updErrs = (window.__updErrs || 0) + 1;
    noteErr('update', err); // 0.18a: counted by category; debug mode prints every one with its stack
    if (!window.__updLogged) { window.__updLogged = 1; console.warn('Last Stand: update error (loop kept running)', err); }
  }
  const __t1 = DEBUG ? performance.now() : 0;
  try { draw(); }
  catch (err) {
    window.__drawLoopErrs = (window.__drawLoopErrs || 0) + 1;
    noteErr('draw', err);
    if (!window.__drawLogged) { window.__drawLogged = 1; console.warn('Last Stand: draw error (loop kept running)', err); }
  }
  const __t2 = performance.now();
  notePerf(__t2 - __t0);
  if (elapsed < lsStateAt) lsStateAt = elapsed; // 0.18a: once-a-second sanity check (read-only)
  if (playing && elapsed - lsStateAt >= 1) { lsStateAt = elapsed; lsCheckState(); }
  if (DEBUG) dbgFrame(now, dt, __t1 - __t0, __t2 - __t1, __t2 - __t0);
  if (playing && !paused && !bagging) rafId = requestAnimationFrame(loop);
}

// 0.4: start the loop (does nothing if one is already running)
function startLoop() {
  if (rafId || bagging) return; // 0.10a

  last = performance.now();
  rafId = requestAnimationFrame(loop);
}

// 0.4: stop the loop if it is running
function stopLoop() {
  if (rafId) cancelAnimationFrame(rafId);
  rafId = 0;
}

/* ========== INPUT ========== */
function setJoy(e) {
  let dx = e.clientX - joystick.cx;
  let dy = e.clientY - joystick.cy;
  const d = Math.hypot(dx, dy);
  const max = 44;
  if (d > max) { dx = dx / d * max; dy = dy / d * max; }
  joystick.x = dx / max;
  joystick.y = dy / max;
  $('stick').style.transform = `translate(${dx}px,${dy}px)`;
}

// 0.4: show the floating joystick centered where the finger/mouse went down
function showJoystick(x, y) {
  joystick.active = true;
  joystick.cx = x;
  joystick.cy = y;
  const j = $('joystick');
  j.style.left = x + 'px';
  j.style.top = y + 'px';
  j.style.display = 'block';
  $('stick').style.transform = 'translate(0,0)';
}

// 0.4: let go of the joystick: stop moving and hide it
function resetJoystick() {
  joystick.active = false;
  joystick.id = null;
  joystick.x = joystick.y = 0;
  $('stick').style.transform = 'translate(0,0)';
  $('joystick').style.display = 'none';
}

// 0.4: find our joystick finger in a touch list (null if that finger isn't in it)
function findJoyTouch(list) {
  for (let i = 0; i < list.length; i++) {
    if (list[i].identifier === joystick.id) return list[i];
  }
  return null;
}

function touchStart(e) {
  if (!playing || leveling || paused || bagging) return;
  e.preventDefault();
  if (joystick.active) return; // 0.4: a finger already owns the joystick; ignore extra fingers
  // 0.4: look at every new finger and grab the first one on the left side
  for (let i = 0; i < e.changedTouches.length; i++) {
    const t = e.changedTouches[i];
    if (t.clientX > W * 0.55) continue; // right side reserved for buttons
    joystick.id = t.identifier; // 0.4: remember this finger
    showJoystick(t.clientX, t.clientY);
    setJoy(t);
    break;
  }
}

function touchMove(e) {
  if (!joystick.active) return;
  e.preventDefault();
  const t = findJoyTouch(e.changedTouches); // 0.4: only follow OUR finger
  if (t) setJoy(t);
}

function touchEnd(e) {
  // 0.4: only let go if the finger that lifted is the joystick finger
  if (joystick.active && findJoyTouch(e.changedTouches)) resetJoystick();
}

function pauseBagHtml() {
  let h = '<div class="pausebag"><div class="pausebag-h">Backpack</div>';
  for (let i = 0; i < BAG_SLOTS; i++) {
    const it = bag[i], d = it && itemDef(it.id);
    if (!d) { h += '<div class="pausebag-e">Empty slot</div>'; continue; }
    const worn = itemIsWorn(it);
    h += '<div class="pausebag-i"><span class="pausebag-ic">' + d.icon + '</span><div>' +
      '<div class="pausebag-n">' + d.n + (it.qty > 1 ? ' ×' + it.qty : '') + (worn ? ' · Worn' : '') + '</div>' +
      '<div class="pausebag-d">' + d.d + '</div></div></div>';
  }
  h += '</div>';
  return h;
}

function togglePause() {
  if (!playing || leveling || bagging) return;
  paused = !paused;
  if (paused) {
    stopLoop();      // 0.4: the loop fully stops while paused
    resetJoystick(); // 0.4: let go of the joystick
    keys = {};       // 0.4: forget held keys so you don't keep walking after resuming
    hideToast();
    $('overlay').style.display = 'flex';
    $('panel').innerHTML = `
      <h2>PAUSED</h2>
      <p>The frontier waits…</p>
      <div class="sfxrow" id="sfxRow">
        <button type="button" id="sfxToggle" aria-pressed="true">🔊 Sound on</button>
        <input type="range" id="sfxVol" min="0" max="100" value="35" step="1" aria-label="Sound volume">
      </div>
      <div class="hudrow" id="hudRow">
        <button type="button" id="dpsToggle" aria-pressed="true">📊 DPS on</button>
        <button type="button" id="splatToggle" aria-pressed="true">💢 Numbers on</button>
        <button type="button" id="mapToggle" aria-pressed="true">🗺️ Map on</button>
      </div>
      ${typeof ev19ePauseHtml === "function" ? ev19ePauseHtml() : ""}${msTableHtml()}${fortInfoHtml()}${healInfoHtml()}${capsInfoHtml()}
      <div id="pauseAtkMount"></div>
      <div id="pauseBagMount"></div>
      <button id="resume">Resume</button>
      <button id="quit">Abandon run</button>`;
    bindSfxControls();
    bindHudControls();
    hideBagTip();
    if ($('pauseAtkMount')) $('pauseAtkMount').outerHTML = pauseAtkHtml();
    if ($('pauseBagMount')) $('pauseBagMount').outerHTML = pauseBagHtml();
    $('resume').onclick = () => {
      paused = false;
      $('overlay').style.display = 'none';
      startLoop(); // 0.4: restart exactly one loop
    };
    $('quit').onclick = () => {
      paused = false;
      endRun('abandon');
    };
  } else {
    $('overlay').style.display = 'none';
    startLoop(); // 0.4: restart exactly one loop
  }
}

// 0.4: auto-pause when you switch apps, lock the phone, or click away from the window
function autoPause() {
  if (playing && !paused && !leveling && !bagging && !extractPicking) togglePause();
}
