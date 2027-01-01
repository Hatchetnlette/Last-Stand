/* Last Stand Prototype 0.19f — save and load (laststand_save_v4, TREE_V = 2) */
let save = null;

/* ========== SAVE ========== */
// 0.18a: versioned, validated save. Same localStorage keys as before ('laststand_save_v3_test' on the
// test link, falling back to the main link's 'laststand_save_v3'). A save that will not parse is copied
// to SAVE_CORRUPT_KEY (never deleted) and the game starts from the next good save or fresh defaults.
// (SAVE_VERSION, SAVE_CORRUPT_KEY and saveLoadInfo live in the 0.18a core block: the save loads before this section runs)
function saveDefaults() {
  return { gold: 0, renown: 0, best: 0, bossTotal: 0, bossBest: 0, sk: { melee: 0, ranged: 0, magic: 0 },
    shop: { hp: 0, arm: 0, boots: 0, mag: 0, coin: 0, dash: 0 }, tal: { might: 0, haste: 0, wis: 0, vit: 0 } };
}

function readSaveKey(key) {
  let raw = null;
  try { raw = localStorage.getItem(key); } catch (e) { noteErr('save', e, 'read ' + key); return { ok: false, missing: true }; }
  if (raw == null || raw === '') return { ok: false, missing: true };
  try {
    const o = JSON.parse(raw);
    if (o && typeof o === 'object' && !Array.isArray(o)) return { ok: true, obj: o, raw };
    noteErr('save', 'not an object (' + (Array.isArray(o) ? 'array' : typeof o) + ')', 'load ' + key);
  } catch (e) { noteErr('save', e, 'parse ' + key); }
  return { ok: false, corrupt: true, raw };
}

function backupCorruptSave(key, raw) {
  try {
    const prev = localStorage.getItem(SAVE_CORRUPT_KEY);
    const rec = JSON.stringify({ key, at: new Date().toISOString(), raw: String(raw) });
    if (prev && prev !== rec) {
      let same = false;
      try { same = JSON.parse(prev).raw === String(raw); } catch (e) {}
      if (same) return;
      localStorage.setItem(SAVE_CORRUPT_KEY + '_prev', prev);
    }
    localStorage.setItem(SAVE_CORRUPT_KEY, rec);
  } catch (e) { noteErr('save', e, 'corrupt backup'); }
}

function loadSave() {
  for (const key of [SAVE_KEY]) { // 0.19a: only the new key (old v3 saves are ignored, never migrated)
    const r = readSaveKey(key);
    if (r.ok) {
      saveLoadInfo.source = key;
      saveLoadInfo.from = (typeof r.obj.saveV === 'number') ? r.obj.saveV : 'pre-0.18a';
      return Object.assign(saveDefaults(), r.obj);
    }
    if (r.corrupt) { saveLoadInfo.corrupt.push(key); backupCorruptSave(key, r.raw); }
  }
  saveLoadInfo.source = 'defaults';
  return saveDefaults();
}

// 0.8a: the merge above is shallow, so fill defaults per key (a new class like Fisher appears in old saves
// automatically) and add the Mastery trees. Old saves keep all their banked renown. Unknown node ids are dropped.
function migrateSave(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) s = saveDefaults(); // 0.18a
  const num = v => (typeof v === 'number' && isFinite(v) && v >= 0) ? v : 0;
  const cnt = (v, hi) => Math.min(hi, Math.floor(num(v))); // 0.18a: whole numbers in range
  s.gold = Math.round(num(s.gold)); s.renown = Math.floor(num(s.renown)); s.best = num(s.best);
  s.bossTotal = cnt(s.bossTotal, 1e9); s.bossBest = cnt(s.bossBest, 1e6); // 0.18a: were unchecked
  const fill = (o, keys) => { o = (o && typeof o === 'object' && !Array.isArray(o)) ? o : {}; for (const k of keys) o[k] = num(o[k]); return o; };
  s.sk = fill(s.sk, Object.keys(TREES));
  s.shop = fill(s.shop, ['hp', 'arm', 'boots', 'mag', 'coin', 'dash']);
  s.tal = fill(s.tal, ['might', 'haste', 'wis', 'vit']);
  const SHOP_MAX = { hp: 12, arm: 12, boots: 10, mag: 8, coin: 10, dash: 8 }; // 0.18a: same caps as the SHOP table
  for (const k in SHOP_MAX) s.shop[k] = cnt(s.shop[k], SHOP_MAX[k]);
  for (const k of ['might', 'haste', 'wis', 'vit']) s.tal[k] = cnt(s.tal[k], 12);
  const old = (s.tree && typeof s.tree === 'object') ? s.tree : {};
  const bump = s.treeV !== undefined && s.treeV !== TREE_V && Object.keys(old).length > 0; // tree layout changed
  s.tree = {};
  let refund = 0;
  for (const k in TREES) {
    const t = old[k] || {};
    if (bump && s.treeV === 1) { // 0.19b2: v1 -> v2 refunds exactly what each old tree cost (frozen v1 table; the new NODE ids differ)
      const o1 = Array.isArray(t.own) ? t.own.filter((id, i, a) => TREE_V1_COST[id] && TREE_V1_COST[id].cls === k && a.indexOf(id) === i) : [];
      refund += o1.reduce((a, id) => a + TREE_V1_COST[id].cost, 0); s.tree[k] = { own: [], side: {}, cap: null }; continue; }
    const own = Array.isArray(t.own) ? t.own.filter((id, i, a) => NODE[id] && NODE[id].cls === k && a.indexOf(id) === i) : [];
    if (bump) { refund += own.reduce((a, id) => a + NODE[id].cost, 0); s.tree[k] = { own: [], side: {}, cap: null }; continue; }
    const side = {}; for (const id of own) if (NODE[id].sides) side[id] = (t.side && t.side[id] === 'b') ? 'b' : 'a';
    s.tree[k] = { own, side, cap: (t.cap && own.includes(t.cap) && NODE[t.cap].cap) ? t.cap : null };
    if (typeof TREE_BUY_SIDES !== 'undefined' && TREE_BUY_SIDES) { // 0.19e2: owned sides per fork tier; legacy = only the equipped side (zero loss)
      const so = {}, raw = (t.sidesOwn && typeof t.sidesOwn === 'object' && !Array.isArray(t.sidesOwn)) ? t.sidesOwn : {};
      for (const id of own) if (NODE[id].sides) {
        const a = Array.isArray(raw[id]) ? ['a', 'b'].filter(x => raw[id].includes(x)) : [];
        if (!a.includes(side[id])) a.push(side[id]); // legacy / missing / equipped-but-unlisted -> equipped side is owned
        so[id] = ['a', 'b'].filter(x => a.includes(x));
      }
      s.tree[k].sidesOwn = so;
    }
  }
  if (bump) { s.renown += refund; s.treeRefund = refund; } // a toast tells the player once the menu is up
  s.treeV = TREE_V;
  s.chestsTotal = cnt(s.chestsTotal, 1e9);
  s.shopSpent = num(s.shopSpent);
  if (s.treeRefund !== undefined) s.treeRefund = num(s.treeRefund); // 0.18a
  if (s.deepDelves !== undefined) s.deepDelves = cnt(s.deepDelves, 1e9);
  if (s.timedChests !== undefined) s.timedChests = !!s.timedChests; // 0.19e optional playtest toggle // 0.18b
  if (s.afkBest !== undefined) { // 0.18c: optional per-class AFK record { secs, at }
    const a = (s.afkBest && typeof s.afkBest === 'object' && !Array.isArray(s.afkBest)) ? s.afkBest : {}; s.afkBest = {};
    for (const k in TREES) if (a[k] && typeof a[k] === 'object' && num(a[k].secs) > 0) s.afkBest[k] = { secs: Math.floor(num(a[k].secs)), at: Math.floor(num(a[k].at)) };
  }
  s.hunterQuest = !!s.hunterQuest;
  s.lastAbilities = Array.isArray(s.lastAbilities) ? s.lastAbilities.filter((x, i, a) => ['harpoon','log','orbit','knives','darts','snare','trail','corpse','ward','thralls'].includes(x) && a.indexOf(x) === i).slice(0, 2) : []; // 0.19a: last run's abilities (offer weighting)
  // 0.14a: stash is a persistent 2-slot trunk. Sanitize without touching ITEMS (it is declared later).
  if (!Array.isArray(s.stash)) s.stash = [];
  s.stash = s.stash.filter(it => it && (typeof it === 'string' || typeof it.id === 'string')).slice(0, STASH_SLOTS).map(it => {
    const id = typeof it === 'string' ? it : it.id;
    const qty = (it && typeof it.qty === 'number' && isFinite(it.qty) && it.qty > 0) ? Math.floor(it.qty) : 1;
    return { id, qty };
  });
  if (!Array.isArray(s.stashWear)) s.stashWear = [];
  s.stashWear = s.stashWear.map(slot => (typeof slot === 'number' && isFinite(slot)) ? String(Math.floor(slot)) : slot)
    .filter(slot => typeof slot === 'string' && /^[01]$/.test(slot)).slice(0, 1); // 0.19e5: one equipped stash slot
  if (s.found !== undefined) { // 0.18d: optional codex of evolutions / fusions ever made { evo:{id:n}, fus:{id:n} }
    const f = (s.found && typeof s.found === 'object' && !Array.isArray(s.found)) ? s.found : {}; s.found = { evo: {}, fus: {} };
    for (const k of ['evo', 'fus']) { const o = f[k]; if (o && typeof o === 'object' && !Array.isArray(o)) for (const id in o) if (/^[a-z0-9_]{1,40}$/.test(id) && cnt(o[id], 1e9) > 0) s.found[k][id] = cnt(o[id], 1e9); }
  }
  s.saveV = SAVE_VERSION; // 0.18a: unknown keys are kept as-is (lossless for older saves)
  return s;
}

function persist() {
  if (LS_SANDBOX) return; // 0.18a: the developer DPS lab never writes the real save
  try {
    if (typeof sanitizeStash === 'function') sanitizeStash();
    if (save) {
      save.gold = toGold(save.gold);
      for (const k of ['renown', 'best', 'bossTotal', 'bossBest', 'chestsTotal', 'shopSpent'])
        if (save[k] !== undefined && !(typeof save[k] === 'number' && isFinite(save[k]))) { noteErr('save', k + ' was ' + save[k], 'persist'); save[k] = 0; }
      save.saveV = SAVE_VERSION;
    }
    localStorage.setItem(SAVE_KEY, JSON.stringify(save)); // 0.18c2: main-link key
  } catch (err) { noteErr('save', err, 'persist'); } // 0.18a: full storage / private mode must not end the run
}
