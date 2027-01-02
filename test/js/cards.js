/* Last Stand Prototype 0.19h — level-up cards, abilities, evolutions */
/* ========== UPGRADES ========== */
var TM = 1;

// 0.19b3 card tiers: value multiplier for the 9 generic stat cards (1 = today's card; set only while a tiered card applies)
const upgrades = [
  ['Keen edge', 'Increase weapon damage by 22%.', p => cardDmgMul(p, 1 + 0.22 * TM)], // 0.18c2: soft cap x3 -> x6
  ['Quick hands', 'Attack 16% faster.', p => p.rm2 = Math.max(0.3, p.rm2 * (1 - 0.16 * TM))],
  ['Stout constitution', 'Gain 13% max health and heal the same.', p => { const a = addMaxHpPct(p, 0.13 * TM, 30 * TM); p.hp = Math.min(p.maxHp, p.hp + a); }], // 0.18c2: % of run-start max HP
  ['Fleet-footed', 'Move 14% faster.', p => addMoveSpeed(p, 0.14 * TM)],
  ['Long reach', 'Increase attack range by 18%.', p => p.rm *= (1 + 0.18 * TM)],
  ['Eat a lobster', 'Restore 25% of your max health (at least 40).', p => eatLobster(p)], // 0.8b: Cook nodes upgrade this
  ['Ring of wealth', 'Gain 22% more coins this run.', p => p.coinBonus = (p.coinBonus || 0) + 0.22 * TM],
  ['Thick skin', 'Take 12% less damage.', p => p.armor = Math.min(armorCap(), p.armor + 0.12 * TM)],
  ['Bloodlust', 'Regenerate 1.5 HP per second (regen cap 4, slowing to 6).', p => p.kh = (p.kh || 0) + 6 * TM], // 0.19b2: p.kh = regen (x KH_REGEN HP/s)
  ['Critical eye', '+10% crit chance.', p => p.crit = (p.crit || 0) + 0.10 * TM],

  // style specific
  ['Whirlwind', 'Your swings also hit every enemy around you.', p => { p.sweep = (p.sweep || 0) + 32; p.sweepCard = 1; }, 'melee'],
  ['Soul harvest', 'Whirlwind heals you for 6 HP per enemy it hits.', p => p.soulWhirl = 6, 'melee'],
  ['Granite skin', 'While moving (and for 1s after you stop), take 25% less damage.', p => p.graniteStill = true, 'melee'],
  ['Berserker', 'Damage increased by 20% while below 40% HP.', p => p.berserk = true, 'melee'],

  ['Twin shot', 'Fire at one extra target.', p => { p.multi = (p.multi || 0) + 1; if (p.m && p.m.rapid4) cardDmgMul(p, 1.1); }, 'ranged'], // 0.8a: Ammo pouch. 0.18c2: max +5
  ['Ruby bolts', 'Crits deal 2.8× damage (up from 2.4×).', p => p.critMul = Math.max(p.critMul || 2.4, 2.8), 'ranged'],
  ['Eagle eye', 'Barrage fires 2 extra arrows, and its cooldown −1.5s.', p => { p.eagleBarrage = (p.eagleBarrage || 0) + 2; p.specialMax = Math.max(5, (p.specialMax || 8) - 1.5); }, 'ranged'],
  ['Rapid fire', 'Every 5th attack fires a follow-up shot at the same target for 70% damage.', p => p.rapidFifth = true, 'ranged'],

  ['Blast radius', 'Spell splash reaches further.', p => p.blast = (p.blast || 0) + 28, 'magic'],
  ['Ice barrage', 'Enemies you hit are slowed.', p => p.freeze = 1, 'magic'],
  ['Arcane focus', 'Splash hits deal 70% damage (up from 48%) and reach 12px further.', p => { p.splashMul = Math.max(p.splashMul || 0.48, 0.70); p.blast = (p.blast || 0) + 12; }, 'magic'],
  ['Mana shield', 'Gain 9% max HP and 8% armour.', p => { const a = addMaxHpPct(p, 0.09, 20); p.hp += a; p.armor = Math.min(armorCap(), p.armor + 0.08); }, 'magic'],

  // 0.8b Fisher
  ['Hooked', 'Harpoon hits reel the target 45px toward you.', p => p.hookCard = true, 'fisher'],
  ['Net practice', 'Cast Net radius +25px.', p => { p.netBonus = (p.netBonus || 0) + 25; }, 'fisher'],
  ['Fishy treats', 'Cast Net heals you for 8 HP per enemy caught (max 32 per cast).', p => p.netHealCard = 8, 'fisher'],
  ['Angler\'s outfit', 'Move 12% faster and pull loot from further away.', p => { addMoveSpeed(p, 0.12); p.magnet += 20; }, 'fisher'],

  // 0.11a new classes
  ['Sneak', '+8% crit. Move 6% faster.', p => { p.crit = (p.crit || 0) + 0.08; addMoveSpeed(p, 0.06); }, 'thief'],
  ['Palm', 'Pickpocket yields +1 coin per hit.', p => p.filchCard = (p.filchCard || 0) + 1, 'thief'],
  ['Blackjack practice', 'Blackjack chance +10% and stuns last 0.2s longer.', p => { p.jackChance = (p.jackChance || 0) + 0.10; p.jackTime = (p.jackTime || 0) + 0.2; }, 'thief'],
  ['Dagger mastery', 'Shadow Step cooldown −1.5s, and the backstab window lasts 0.8s longer.', p => { p.specialMax = Math.max(5, (p.specialMax || 8) - 1.5); p.backstabBonus = (p.backstabBonus || 0) + 0.8; }, 'thief'],

  ['Mending', 'Regenerate 1.25 HP per second and +4% max HP.', p => { p.kh = (p.kh || 0) + 5; const a = addMaxHpPct(p, 0.04, 10); p.hp += a; }, 'priest'],
  ['Smite harder', 'Holy Bolt cooldown −1.5s, and attacks heal you for 3 HP.', p => { p.specialMax = Math.max(5, (p.specialMax || 8) - 1.5); p.smiteHealCard = (p.smiteHealCard || 0) + 3; }, 'priest'],
  ['Devotion', '+15 max prayer points and refill 15.', p => { p.prayMax = (p.prayMax || 50) + 15; p.pray = Math.min(p.prayMax, (p.pray || 0) + 15); }, 'priest'],
  ['Hallowed', 'Attacks restore 1 prayer point.', p => p.prayHit = true, 'priest'],

  ['Wide chop', 'Cleave reaches further and hits harder.', p => { p.sweep = (p.sweep || 0) + 20; p.sweepMul = Math.max(p.sweepMul || 0.35, 0.50); p.sweepCard = 1; }, 'woodcutter'],
  ['Seasoned oak', 'Timber! cooldown −1.5s, and dropped logs last 2s longer.', p => { p.specialMax = Math.max(5, (p.specialMax || 8) - 1.5); p.logLifeCard = (p.logLifeCard || 0) + 2; }, 'woodcutter'],
  ['Hard hat', '+11% max HP and +6% armour.', p => { const a = addMaxHpPct(p, 0.11, 25); p.hp += a; p.armor = Math.min(armorCap(), p.armor + 0.06); }, 'woodcutter'],
  ['Stack of logs', 'Timber! drops an extra log.', p => p.extraLog = (p.extraLog || 0) + 1, 'woodcutter'],

  ['Hotter fires', 'Ground fires deal 25% more damage and last 1s longer.', p => { p.fireDpsMul = (p.fireDpsMul || 1) * 1.25; p.fireDur = (p.fireDur || 0) + 1; }, 'firemaker'],
  ['Firestarter', 'Ground fires are 16px wider.', p => p.fireRadCard = (p.fireRadCard || 0) + 16, 'firemaker'],
  ['Oil flask', 'Attacks have +10% chance to drop a fire.', p => p.fireChance = (p.fireChance || 0) + 0.10, 'firemaker'],
  ['Campcraft', 'Drop a log at your feet every 6s.', p => { p.kindleT = Math.min(p.kindleT || 8, 6); p.kindleCard = true; }, 'firemaker'],

  ['Dark apprentice', 'Thralls last +2s and deal 15% more.', p => { p.thrallLifeCard = (p.thrallLifeCard || 0) + 2; p.thrallDmgCard = (p.thrallDmgCard || 1) * 1.15; }, 'necromancer'],
  ['Death staff', 'Staff hits refund 0.3s of Thrall Summon cooldown.', p => p.riteHit = (p.riteHit || 0) + 0.3, 'necromancer'],
  ['Soul vessel', '+4% max HP. When a thrall dies, you heal 10 HP.', p => { const a = addMaxHpPct(p, 0.04, 8); p.hp += a; p.soulVesselHeal = (p.soulVesselHeal || 0) + 10; }, 'necromancer'],
  ['Quick rite', 'Thrall Summon cooldown −1.5s.', p => p.specialMax = Math.max(5, (p.specialMax || 8) - 1.5), 'necromancer'],

  ['On task', '+20% damage to your current assignment.', p => p.taskCard = (p.taskCard || 0) + 0.20, 'slayer'],
  ['Broader tips', 'Finishing an assignment heals 18 HP and shortens Slayer Strike by 2s.', p => p.taskFinishCard = true, 'slayer'],
  ['Hardened helm', '+7% max HP and +5% armour.', p => { const a = addMaxHpPct(p, 0.07, 16); p.hp += a; p.armor = Math.min(armorCap(), p.armor + 0.05); }, 'slayer'],
  ['Marksman', 'Slayer Strike cooldown −1.5s.', p => p.specialMax = Math.max(5, (p.specialMax || 8) - 1.5), 'slayer'],

  ['Boxer', 'Traps arm faster and last +3s.', p => { p.trapArmCard = 0.2; p.trapLifeCard = (p.trapLifeCard || 0) + 3; }, 'hunter'],
  ['Sharp javelin', 'Snared or slowed enemies take 25% more damage, and Box Trap cooldown −1s.', p => { p.javelinVuln = (p.javelinVuln || 0) + 0.25; p.specialMax = Math.max(5, (p.specialMax || 8) - 1); }, 'hunter'],
  ['Trail shoes', 'Dash cooldown −0.5s.', p => p.dashMax = Math.max(1.2, (p.dashMax || 2.4) - 0.5), 'hunter'],
  ['Hawk eye', '+16 range, and auto-snares drop 2s faster.', p => { p.cardRange = (p.cardRange || 0) + 16; p.hawkSnare = (p.hawkSnare || 0) + 2; }, 'hunter'], // 0.18c2: cardRange (kept on bag change)

  ['Catalyse', 'Hits grant +1 essence.', p => p.essCard = (p.essCard || 0) + 1, 'runecrafter'],
  ['Elemental staff', 'Fire rune splash is 15 points stronger, and death runes execute 7 points earlier.', p => p.elemCard = true, 'runecrafter'],
  ['Pouch upgrade', 'Essence cap +15.', p => p.essenceMax = (p.essenceMax || 40) + 15, 'runecrafter'],
  ['Ourania attune', 'Ourania Pulse cooldown −1.5s.', p => p.specialMax = Math.max(5, (p.specialMax || 8) - 1.5), 'runecrafter']
];

/* ---- 0.18c2: card limits. A card leaves the level-up and chest offers when it would do nothing (its stat is at the
   ceiling) or when it reached its pick limit. Generic cards have no count limit: their stats are capped instead. ---- */
const TREASURE_CARD = ['Treasure', 'Everything is maxed: take coins and XP instead.', p => { const c = Math.round((25 + elapsed / 4) * coinMul()); addRunGold(c); p.xp += Math.round(p.next * 0.5); }];

const UPGRADE_MAX_DEFAULT = 4;

// stacking class cards
const CAP_OFFERS = 'spoils';

// 'spoils' | 'remove' | 'off' (test build)
function spoilsCard(u) { // 0.18c2: what a maxed card turns into (coins only: never more power)
  const c = Math.max(5, Math.round((15 + elapsed / 6) * coinMul())), lim = cardLimit(u), k = cardPicks(u[0]);
  return ['💰 Spoils', u[0] + ' is maxed' + (lim < Infinity && lim > 1 && k >= lim ? ' (' + k + '/' + lim + ')' : '') + ': take ' + c + ' coins instead.', p => addRunGold(c), undefined];
}

const UPGRADE_MAX = {
  'Twin shot': 5, 'Death staff': 3, 'Sharp javelin': 3, 'Hawk eye': 2, 'Arcane focus': 2,
  'Mana shield': 3, 'Hard hat': 3, 'Hardened helm': 3, 'Mending': 3, 'Soul vessel': 3,
  // pure on/off cards: a second copy did nothing
  'Soul harvest': 1, 'Granite skin': 1, 'Rapid fire': 1, 'Ruby bolts': 1, 'Hooked': 1, 'Fishy treats': 1, 'Broader tips': 1, 'Elemental staff': 1
};

const HP_CARD_PCT = { 'Stout constitution': [0.13, 30], 'Mana shield': [0.09, 20], 'Hard hat': [0.11, 25], 'Hardened helm': [0.07, 16], 'Mending': [0.04, 10], 'Soul vessel': [0.04, 8] };

function cardLimit(u) { if (!u || !u[3]) return Infinity; return UPGRADE_MAX[u[0]] !== undefined ? UPGRADE_MAX[u[0]] : UPGRADE_MAX_DEFAULT; }

function cardPicks(n) { return (player && player.cardN && player.cardN[n]) || 0; }

const atScreen = () => player.range >= 0.48 * Math.min(W, H) - 0.5;

const spdMax = () => (player.moveBonus || 0) >= 0.40 - 1e-9;

const hpCardsFull = () => { const b = player.hpBase || player.maxHp; return (player.hpCardAdd || 0) >= Math.round(b * STAT_CAPS.hpCardPct.max) - 0.5; };

function cardCapped(u) { // true = taking it now would do nothing (or it hit its pick limit)
  if (!player || !u) return false;
  const n = u[0];
  if (cardPicks(n) >= cardLimit(u)) return true;
  switch (n) {
    case 'Keen edge': return player.damageBase > 0 && (player.dmgRaw / player.damageBase) >= STAT_CAPS.cardDmg.knee * Math.pow(STAT_CAPS.cardDmg.max / STAT_CAPS.cardDmg.knee, 2) - 1e-9;
    case 'Quick hands': return (player.rm2 || 1) <= 0.3 + 1e-9;
    case 'Stout constitution': return hpCardsFull();
    case 'Fleet-footed': return spdMax();
    case 'Long reach': return atScreen();
    case 'Ring of wealth': return coinCardRaw() >= STAT_CAPS.coinCard.knee + 2 * (STAT_CAPS.coinCard.max - STAT_CAPS.coinCard.knee) - 1e-9;
    case 'Thick skin': return (player.armor || 0) >= armorCap() - 1e-9;
    case 'Bloodlust': return regenRaw(true) >= STAT_CAPS.regen.knee + 2 * (STAT_CAPS.regen.max - STAT_CAPS.regen.knee) - 1e-9; // 0.19b2 regen cap
    case 'Critical eye': return (player.crit || 0) >= STAT_CAPS.crit.max + STAT_CAPS.critOver.max - 1e-9;
    case 'Sneak': return (player.crit || 0) >= STAT_CAPS.crit.max + STAT_CAPS.critOver.max - 1e-9 && spdMax();
    case 'Twin shot': return (player.multi || 0) >= STAT_CAPS.multi.max;
    case 'Whirlwind': case 'Wide chop': return (player.sweep || 0) >= STAT_CAPS.sweep.max && (player.sweepCard || n === 'Whirlwind');
    case 'Blast radius': return (player.blast || 0) >= STAT_CAPS.blast.max;
    case 'Net practice': return (player.netBonus || 0) >= STAT_CAPS.netBonus.max;
    case 'Quick rite': case 'Marksman': case 'Ourania attune': return (player.specialMax || 8) <= 5 + 1e-9;
    case 'Trail shoes': return (player.dashMax || 2.4) <= 1.2 + 1e-9;
    case "Angler's outfit": return spdMax() && (player.magnet || 0) >= 380;
    case 'Mana shield': case 'Hard hat': case 'Hardened helm': return hpCardsFull() && (player.armor || 0) >= armorCap() - 1e-9;
    case 'Soul vessel': return false;
  }
  return false;
}

function capCardText(u, t) { // 0.18c2: card text shows what it really does near a cap
  try {
    if (!player || !u) return t;
    const n = u[0], lim = cardLimit(u), k = cardPicks(n);
    if (HP_CARD_PCT[n]) { const h = HP_CARD_PCT[n], hm = n === 'Stout constitution' ? TM : 1; t += ' (+' + hpCardPreview(h[0] * hm, h[1] * hm) + ' HP' + (capState('hpCardPct', ((player.hpCardRaw || 0)) / (player.hpBase || player.maxHp)).slowing ? ', past the soft cap' : '') + ')'; }
    if (n === 'Keen edge' && player.damageBase > 0) {
      const km = 1 + 0.22 * TM, r = player.dmgRaw / player.damageBase, now = capCurve(STAT_CAPS.cardDmg, r), nx = capCurve(STAT_CAPS.cardDmg, r * km);
      if (r * km > STAT_CAPS.cardDmg.knee) t += ' (now +' + Math.round((nx / now - 1) * 100) + '%, past the soft cap)';
    }
    if ((n === 'Critical eye' || n === 'Sneak') && (player.crit || 0) + (n === 'Sneak' ? 0.1 : 0.1 * TM) > STAT_CAPS.crit.max) {
      const add = n === 'Sneak' ? 0.08 : 0.10 * TM, c0 = player.crit || 0, ch = Math.max(0, Math.min(STAT_CAPS.crit.max, c0 + add) - Math.min(STAT_CAPS.crit.max, c0));
      const ov = Math.max(0, Math.min(STAT_CAPS.critOver.max, Math.max(0, c0 + add - STAT_CAPS.crit.max)) - Math.min(STAT_CAPS.critOver.max, Math.max(0, c0 - STAT_CAPS.crit.max)));
      t += ' (crit max 75%: now +' + Math.round(ch * 100) + '% crit' + (ov > 0 ? ', +' + Math.round(ov * 100) + '% crit damage' : '') + ')';
    }
    if (n === 'Ring of wealth') { const ca = 0.22 * TM, c = coinCardRaw(); if (c + ca > STAT_CAPS.coinCard.knee) t += ' (now +' + Math.round((capCurve(STAT_CAPS.coinCard, c + ca) - capCurve(STAT_CAPS.coinCard, c)) * 100) + '%, past the soft cap)'; }
    if (n === 'Bloodlust') { const c = regenRaw(true), add = 6 * TM * KH_REGEN; if (c + add > STAT_CAPS.regen.knee) t += ' (now +' + (+(capCurve(STAT_CAPS.regen, c + add) - capCurve(STAT_CAPS.regen, c)).toFixed(2)) + ' HP/s, past the soft cap)'; }
    if (TM !== 1) { // 0.19b3: a tiered card shows its real gain at the move / armour / attack-speed caps
      if (n === 'Fleet-footed') { const b0 = player.moveBonus || 0, g = Math.max(0, Math.min(0.40, b0 + 0.14 * TM) - Math.min(0.40, b0)); if (b0 + 0.14 * TM > 0.40 + 1e-9) t += ' (move max +40%: now +' + Math.round(g * 100) + '%)'; }
      if (n === 'Thick skin') { const a0 = player.armor || 0, cap = armorCap(), g = Math.max(0, Math.min(cap, a0 + 0.12 * TM) - a0); if (a0 + 0.12 * TM > cap + 1e-9) t += ' (armour max ' + Math.round(cap * 100) + '%: now +' + Math.round(g * 100) + '%)'; }
      if (n === 'Quick hands') { const r0 = player.rm2 || 1, r1 = Math.max(0.3, r0 * (1 - 0.16 * TM)); if (r0 * (1 - 0.16 * TM) < 0.3 - 1e-9) t += ' (attack speed max: now ' + Math.round((1 - r1 / r0) * 100) + '% faster)'; }
    }
    if (lim < Infinity && lim > 1 && k > 0) t += ' [' + k + '/' + lim + ']';
  } catch (e) {}
  return t;
}

function capsInfoHtml() { // 0.18c2: one pause line listing the stats at or near a cap
  if (!playing || !player) return '';
  const out = [];
  const c = player.crit || 0;
  if (c >= STAT_CAPS.crit.max - 1e-9) out.push('Crit 75% (max' + (critOverNow() > 0 ? ', +' + Math.round(critOverNow() * 100) + '% crit dmg' : '') + ')');
  if (player.damageBase > 0) { const r = player.dmgRaw / player.damageBase; if (r > STAT_CAPS.cardDmg.knee) { const st = capState('cardDmg', r); out.push('Card damage ×' + st.v.toFixed(1) + (st.capped ? ' (max)' : ' (slowing)')); } }
  if ((player.rm2 || 1) <= 0.3 + 1e-9) out.push('Attack speed max');
  if ((player.armor || 0) + (player.itemArmor || 0) >= armorCap() - 1e-9) out.push('Armour ' + Math.round(armorCap() * 100) + '% (max)');
  { const b = player.hpBase || player.maxHp, st = capState('hpCardPct', (player.hpCardRaw || 0) / b); if (st.slowing) out.push('Card health +' + Math.round((player.hpCardAdd || 0) / b * 100) + '%' + (st.capped ? ' (max)' : ' (slowing)')); }
  { const kh = healAmt(player.itemKh || 0); if (kh > STAT_CAPS.killHeal.knee) { const st = capState('killHeal', kh); out.push('Heal per kill ' + (+st.v.toFixed(1)) + (st.capped ? ' (max)' : ' (slowing)')); } }
  { const rr = regenRaw(); if (rr > STAT_CAPS.regen.knee) { const st = capState('regen', rr); out.push('Regen ' + (+st.v.toFixed(1)) + ' HP/s' + (st.capped ? ' (max)' : ' (slowing)')); } } // 0.19b2
  { const cc = coinCardRaw(); if (cc > STAT_CAPS.coinCard.knee) { const st = capState('coinCard', cc); out.push('Coin cards +' + Math.round(st.v * 100) + '%' + (st.capped ? ' (max)' : ' (slowing)')); } }
  if ((player.multi || 0) >= STAT_CAPS.multi.max) out.push('Extra targets 5 (max)');
  if ((player.sweep || 0) >= STAT_CAPS.sweep.max) out.push('Sweep max');
  if ((player.blast || 0) + (player.itemBlast || 0) >= STAT_CAPS.blast.max) out.push('Splash max');
  if ((player.netBonus || 0) + (player.itemNet || 0) >= STAT_CAPS.netBonus.max) out.push('Net max');
  if (spdMax()) out.push('Move speed +40% (max)');
  const lim = []; for (const n in (player.cardN || {})) { const u = upgrades.find(x => x[0] === n); if (u && u[3] && player.cardN[n] >= cardLimit(u) && cardLimit(u) > 1) lim.push(n + ' ' + player.cardN[n] + '/' + cardLimit(u)); }
  if (lim.length) out.push(lim.slice(0, 3).join(', ') + (lim.length > 3 ? ' +' + (lim.length - 3) : ''));
  if (!out.length) return '';
  return '<div class="mstab" id="capsLine">📈 Caps: ' + out.join(' · ') + '</div>';
}

// 0.4: level-up rewritten. The old version built a separate pop-up that froze the game
// but never appeared on some phones. Now the choices go into the same #overlay/#panel
// as the start menu (known to show on phones), the risky bits can't stop it from
// opening, and there is a safety net so the game can never stay frozen.
function alreadyHasUpgrade(u) {
  // 0.11e: one-shot cards are not offered again after they have already applied
  const n = u[0];
  if (n === 'Berserker') return !!player.berserk;
  if (n === 'Ice barrage') return !!player.freeze;
  if (n === 'Hallowed') return !!player.prayHit;
  if (n === 'Campcraft') return !!player.kindleCard;
  if (CAP_OFFERS === 'remove' && cardCapped(u)) { capMark('card:' + n); return true; } // 0.18c2: capped / limit reached
  return false;
}

// 0.11e: cards that still share a primary stat are not offered side by side
const UPGRADE_FAMILIES = {
  'Keen edge': ['dmg'],
  'Quick hands': ['as'],
  'Stout constitution': ['hp'],
  'Fleet-footed': ['spd'],
  'Long reach': ['range'],
  'Thick skin': ['armor'],
  'Bloodlust': ['regen'],
  'Critical eye': ['crit'],
  'Mana shield': ['hp', 'armor'],
  "Angler's outfit": ['spd'],
  'Sneak': ['crit', 'spd'],
  'Mending': ['regen', 'hp'],
  'Hard hat': ['hp', 'armor'],
  'Hardened helm': ['hp', 'armor'],
  'Soul vessel': ['hp'],
  'Hawk eye': ['range']
};

function upgradeFamilies(u) { return UPGRADE_FAMILIES[u[0]] || []; }

function upgradesOverlap(a, b) {
  const A = upgradeFamilies(a), B = upgradeFamilies(b);
  return A.some(f => B.includes(f));
}

function pickUpgradesBase() {
  const styleUps = upgrades.filter(u => (u[3] === player.style || abilTagOn(u[3])) && !alreadyHasUpgrade(u)); // 0.19a: + tagged ability cards
  const generic = upgrades.filter(u => !u[3] && !alreadyHasUpgrade(u));
  const shuffle = arr => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rngNext('up') * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  // two class cards first, skipping any same-stat pair when another class card can take the slot
  let picks = [];
  for (const u of shuffle(styleUps)) {
    if (picks.length >= 2) break;
    if (picks.some(p => upgradesOverlap(p, u))) continue;
    picks.push(u);
  }
  for (const u of shuffle(styleUps)) {
    if (picks.length >= 2) break;
    if (!picks.includes(u)) picks.push(u);
  }
  // one generic that does not copy a stat already on the table
  for (const u of shuffle(generic)) {
    if (picks.some(p => p === u || upgradesOverlap(p, u))) continue;
    picks.push(u);
    break;
  }
  for (const u of shuffle(generic.concat(styleUps))) {
    if (picks.length >= 3) break;
    if (picks.includes(u)) continue;
    if (picks.some(p => upgradesOverlap(p, u))) continue;
    picks.push(u);
  }
  // last resort: fill even if a mild overlap remains, rather than show fewer than 3 cards
  for (const u of shuffle(generic.concat(styleUps))) {
    if (picks.length >= 3) break;
    if (!picks.includes(u)) picks.push(u);
  }
  picks = picks.slice(0, 3);
  if (CAP_OFFERS === 'spoils') picks = picks.map(u => (u && !u.atk && cardCapped(u)) ? (capMark('card:' + u[0]), spoilsCard(u)) : u); // 0.18c2: maxed card -> Spoils (same offer shape as 0.18c)
  // 0.8a Warlord's call: the Berserker card is offered in each of the first 3 level-ups until taken
  if (player.m && player.m.zerk4 && player.style === 'melee' && !player.berserk && player.level <= 4) {
    const bz = upgrades.find(u => u[0] === 'Berserker');
    if (bz && !picks.includes(bz)) picks[0] = bz;
  }
  // 0.8b Fishy business: force lobster early only when hurt (so it does not steal damage cards at full HP)
  if (player.m && player.m.cook1 && player.style === 'fisher' && !player.ateLobster && player.level <= 4 && player.hp / player.maxHp < 0.75) {
    const lb = upgrades.find(u => u[0] === 'Eat a lobster');
    if (lb && !picks.includes(lb)) picks[0] = lb;
  }
  // 0.9c: keep non-speed benefits visible, but explain the movement cap.
  return picks.map(u => /Fleet-footed|Angler.s outfit|^Sneak$/.test(u[0]) && spdMax()
    ? [u[0], u[0] === 'Fleet-footed' ? 'Speed maxed (+40%).' : u[0] === 'Sneak' ? 'Speed maxed (+40%); still +8% crit.' : 'Speed maxed (+40%); still increases loot pickup range.', u[2], u[3]] : u);
}

/* ========== 0.17a: CLASS SIGNATURE ATTACKS (run-only) ========== */
// One extra attack slot at run level 5; it always offers your class's own signature attack.
// Max rank 5, rank-up gate (+4 levels per rank, from 0.15b). Damage is a share of your main attack's
// damage per second (mainDps) via atkDmg(), so every attack scales with its own class's power.
// Attacks are DATA rows with a shared behaviour `type`:
//   bounce (old axe engine) · lob (old chinchompa engine) · pulse (old aura engine) · zone · line · orbit
const ATK_SLOT_LEVELS = [5];

// 0.17a: one class-attack slot (level-16 slot removed for now)
const ATK_MAX_RANK = 5;

const AXE_CAP = 24, CHIN_CAP = 12, BLAST_CAP = 14, ZONE_CAP = 16, LINE_CAP = 8;

const ATK_DEFS = {
  bash: { id:'bash', cls:'melee', type:'pulse', n:'Shield bash', icon:'🛡', col:'#ffd27a',
    cd:[2.2, 2.1, 2.0, 1.9, 1.7], rad:[80, 86, 92, 98, 106], arc:0.8, kb:[40, 44, 48, 52, 58], mul:[0.50, 0.60, 0.70, 0.80, 0.92],
    desc: r => 'Bash a ' + ATK_DEFS.bash.rad[r] + 'px cone in front of you every ' + ATK_DEFS.bash.cd[r] + 's, knocking enemies back. Planted (still 2.5s+) bashes push less.' },
  cannon: { id:'cannon', cls:'ranged', type:'zone', zk:'cannon', n:'Dwarf multicannon', icon:'💣', col:'#9aa4ae',
    cd:[10, 9.5, 9, 8.5, 8], life:[6, 6.5, 7, 7.5, 8], fire:[0.6, 0.55, 0.5, 0.45, 0.4], reach:260, max:1, mul:[0.66, 0.72, 0.78, 0.84, 0.90], // 0.17a tune: was 0.55-0.75
    desc: r => 'Set down a cannon that fires at enemies within ' + ATK_DEFS.cannon.reach + 'px for ' + ATK_DEFS.cannon.life[r] + 's (every ' + ATK_DEFS.cannon.cd[r] + 's). Kite around it.' },
  bind: { id:'bind', cls:'magic', type:'lob', lk:'bind', n:'Bind', icon:'🌀', col:'#b77aff',
    cd:[3.2, 3.0, 2.8, 2.7, 2.5], count:[1, 1, 1, 2, 2], rad:[50, 56, 62, 66, 72], root:[1.0, 1.0, 1.1, 1.1, 1.2], vuln:0.20, mul:[0.30, 0.36, 0.42, 0.40, 0.44],
    desc: r => 'Root ' + (ATK_DEFS.bind.count[r] > 1 ? ATK_DEFS.bind.count[r] + ' crowds' : 'a crowd') + ' (' + ATK_DEFS.bind.rad[r] + 'px) for ' + ATK_DEFS.bind.root[r] + 's every ' + ATK_DEFS.bind.cd[r] + 's; rooted enemies take +20% damage.' },
  harpoon: { id:'harpoon', cls:'fisher', type:'line', lk:'harpoon', n:'Harpoon line', icon:'🔱', col:'#5ec8c0',
    cd:[1.8, 1.7, 1.6, 1.5, 1.4], count:[1, 1, 1, 1, 2], range:[300, 320, 340, 360, 380], w:14, speed:560, kb:0, aim:'nearest', mul:[0.18, 0.20, 0.22, 0.26, 0.19], // 0.17a tune (round 2 ×1.25): was 0.55-0.86, 2 harpoons from rank 4
    desc: r => 'Throw ' + (ATK_DEFS.harpoon.count[r] > 1 ? ATK_DEFS.harpoon.count[r] + ' harpoons' : 'a harpoon') + ' that pierce every enemy in a ' + ATK_DEFS.harpoon.range[r] + 'px line, every ' + ATK_DEFS.harpoon.cd[r] + 's.' },
  log: { id:'log', cls:'woodcutter', type:'line', lk:'log', n:'Rolling log', icon:'🪵', col:'#a0703a',
    cd:[2.6, 2.5, 2.4, 2.3, 2.1], count:[1, 1, 1, 1, 1], range:[220, 240, 260, 280, 300], w:[26, 28, 30, 32, 34], speed:230, kb:30, aim:'move', mul:[0.39, 0.45, 0.52, 0.59, 0.65], // 0.17a tune round 2: mul ×0.65
    desc: r => 'Roll a log the way you are moving (or at the nearest pack) every ' + ATK_DEFS.log.cd[r] + 's: it shoves and hits everything in a ' + ATK_DEFS.log.range[r] + 'px path.' },
  knives: { id:'knives', cls:'thief', type:'bounce', bk:'knife', n:'Throwing knives', icon:'🔪', col:'#d8dde4',
    cd:[1.2, 1.1, 1.0, 0.95, 0.85], count:[2, 2, 2, 3, 3], hits:[1, 1, 1, 1, 1], reach:150, pocket:0.35, mul:[0.14, 0.16, 0.19, 0.17, 0.20], // 0.17a tune (round 2 ×0.85): was 2-4 knives x 1-2 hits x 0.40-0.62
    desc: r => 'Flick ' + ATK_DEFS.knives.count[r] + ' knives at enemies within ' + ATK_DEFS.knives.reach + 'px every ' + ATK_DEFS.knives.cd[r] + 's; hits can pickpocket coins.' },
  ward: { id:'ward', cls:'priest', type:'zone', zk:'ward', n:'Consecrated ground', icon:'✨', col:'#ffe9a0',
    cd:[5, 4.8, 4.6, 4.4, 4.2], life:[4, 4.5, 5, 5.5, 6], rad:[70, 76, 82, 88, 96], tick:0.5, heal:[0.006, 0.007, 0.008, 0.009, 0.010], max:1, mul:[0.67, 0.81, 0.94, 1.08, 1.23], // 0.17a tune (round 2 ×1.4): was cd 6-5, mul 0.30-0.55
    desc: r => 'Bless the ground under you (' + ATK_DEFS.ward.rad[r] + 'px, ' + ATK_DEFS.ward.life[r] + 's) every ' + ATK_DEFS.ward.cd[r] + 's: it burns enemies and slowly heals you while you stand in it.' },
  trail: { id:'trail', cls:'firemaker', type:'zone', zk:'trail', n:'Fire trail', icon:'🔥', col:'#ff8a3c',
    cd:[0.3, 0.3, 0.3, 0.3, 0.3], life:[2.0, 2.3, 2.6, 2.9, 3.2], rad:[24, 24, 26, 26, 28], tick:0.5, max:12, mul:[0.70, 0.80, 0.90, 1.00, 1.10], burn:3, burnMul:[0.25, 0.3, 0.35, 0.4, 0.45], spread:2, spreadR:80, // 0.17b: ignites (burn DoT) and the burn spreads on death
    // 0.17a tune: was 0.14-0.26 (did ~0% of damage)
    desc: r => 'Walking leaves burning ground that lasts ' + ATK_DEFS.trail.life[r] + 's. Lead the horde through it.' },
  corpse: { id:'corpse', cls:'necromancer', type:'lob', lk:'corpse', n:'Corpse explosion', icon:'💥', col:'#9be58a',
    cd:[1.0, 0.9, 0.8, 0.75, 0.7], count:[1, 1, 2, 2, 3], rad:[50, 55, 60, 64, 70], near:120, mul:[0.25, 0.29, 0.31, 0.33, 0.36], // 0.17a tune: was 0.45-0.66
    desc: r => 'Up to ' + ATK_DEFS.corpse.count[r] + ' fresh corpses near your thralls (or you) burst for a ' + ATK_DEFS.corpse.rad[r] + 'px blast every ' + ATK_DEFS.corpse.cd[r] + 's. Kills chain.' },
  darts: { id:'darts', cls:'slayer', type:'bounce', bk:'dart', n:'Slayer darts', icon:'🎯', col:'#c8e070',
    cd:[1.5, 1.4, 1.3, 1.2, 1.1], count:[1, 1, 1, 2, 2], hits:[1, 2, 2, 2, 2], prio:true, bonus:1.25, mul:[0.24, 0.18, 0.20, 0.14, 0.17], // 0.17a tune (round 2 ×0.8): was 1-3 darts x 2-3 hits x 0.40-0.64
    desc: r => 'Homing darts (' + ATK_DEFS.darts.count[r] + ' every ' + ATK_DEFS.darts.cd[r] + 's) seek mini bosses, elites and task monsters first, +25% damage to them.' },
  snare: { id:'snare', cls:'hunter', type:'zone', zk:'snare', n:'Bird snares', icon:'🪤', col:'#8fbc6a',
    cd:[2.2, 2.0, 1.8, 1.7, 1.6], life:[12, 12, 12, 12, 12], rad:[26, 26, 28, 28, 30], blast:54, root:[1.2, 1.3, 1.4, 1.5, 1.6], max:[3, 4, 4, 5, 6], mul:[0.90, 1.06, 1.23, 1.40, 1.57], // 0.17b: ×0.5 (Hunter main attack buffed instead)
    // 0.17a tune (round 2 ×1.4): was cd 3.0-2.2, blast 42, max 3-5, mul 1.0-1.8
    desc: r => 'Drop a snare at your feet every ' + ATK_DEFS.snare.cd[r] + 's (up to ' + ATK_DEFS.snare.max[r] + '): the first enemy in springs it, rooting and hurting everything close. Kite over your traps.' },
  orbit: { id:'orbit', cls:'runecrafter', type:'orbit', n:'Rune orbit', icon:'🔵', col:'#7ec8e8',
    count:[2, 3, 3, 4, 5], rad:[78, 84, 90, 96, 104], spin:2.6, hitCd:0.5, push:18, fireMul:1.3, mul:[0.60, 0.68, 0.76, 0.84, 0.92], // 0.17a tune: was 62-80px, 0.30-0.46
    desc: r => ATK_DEFS.orbit.count[r] + ' runes circle you at ' + ATK_DEFS.orbit.rad[r] + 'px: air runes push enemies away, fire runes hit harder. Skim the edge of the horde.' }
};

const ATK_CLASS = {};

function atkOrder() { const id = player && ATK_CLASS[player.style]; return id ? [id] : []; }

var atkAxes = [], atkChins = [], atkBlasts = [], atkZones = [], atkLines = [], atkCorpses = [];

const atkPool = { axes: [], chins: [], blasts: [], zones: [], lines: [] };

var atkHudSig = '', atkHudAt = -1;

function resetAttacks() {
  if (player) { player.atks = []; player.atkSlotSeen = 0; player.auraFlash = 0; player.bashFx = null; player.orbA = 0; player.trailAt = null; player.bashFx2 = null; player.evoWardFx = 0; player.orbFlip = false; }
  clearAttackFx();
  atkHudSig = '';
}

function clearAttackFx() {
  for (const a of atkAxes) atkPool.axes.push(a);
  for (const c of atkChins) atkPool.chins.push(c);
  for (const b of atkBlasts) atkPool.blasts.push(b);
  for (const z of atkZones) atkPool.zones.push(z);
  for (const l of atkLines) atkPool.lines.push(l);
  atkAxes = []; atkChins = []; atkBlasts = []; atkZones = []; atkLines = []; atkCorpses = [];
}

function atkSlots() {
  const l = (player && player.level) || 1;
  let n = 0;
  for (const lv of ATK_SLOT_LEVELS) if (l >= lv) n++;
  return n;
}

// 0.15b: an attack can rank up only when level >= learned level + 4 x current rank
const ATK_RANK_GAP = 4;

function atkRankReady(a) { return ((player && player.level) || 1) >= (a.at || 0) + ATK_RANK_GAP * a.rank; }

function atkOwned(id) { return (player.atks || []).find(a => a.id === id) || null; }

function mainDps() {
  const rate = Math.max(STAT_CAPS.atkFloor.min, swingBase(STY[player.style].rate, 1));
  const v = wDmg() * (player.itemDmg || 1) / rate;
  return isFinite(v) && v > 0 ? v : 1;
}

function atkDmg(mul, period) { return Math.max(1, Math.round(mainDps() * period * mul)); }

function addAttack(id) {
  if (!player.atks) player.atks = [];
  if (atkOwned(id) || sigCount() >= atkSlots() || !ATK_DEFS[id]) return false; // 0.19a: abilities have their own slots
  player.atks.push({ id, rank: 1, cd: 0.4, at: player.level }); // 0.15b: learned level for the rank-up gate
  atkHudSig = '';
  return true;
}

function rankAttack(id) {
  const a = atkOwned(id);
  if (!a || a.rank >= ATK_MAX_RANK) return false;
  a.rank++;
  atkHudSig = '';
  return true;
}

function atkCards() {
  const out = [];
  const owned = player.atks || [];
  const free = sigCount() < atkSlots(); // 0.19a
  if (free) for (const id of atkOrder()) { // 0.17a: only your class's signature attack
    if (atkOwned(id)) continue;
    const d = ATK_DEFS[id];
    const c = [d.icon + ' ' + d.n, 'New attack · ' + d.desc(0), p => addAttack(id)];
    c.atk = id; c.atkNew = true; out.push(c);
  }
  for (const a of owned) {
    if (a.rank >= ATK_MAX_RANK) continue;
    if (!atkRankReady(a)) continue; // 0.15b: rank-up gate
    if (a.abil && !abilOn()) continue; // 0.19a: abilities off -> no ability rank-ups
    const d = ATK_DEFS[a.id];
    const c = [d.icon + ' ' + d.n + ' → rank ' + (a.rank + 1), (a.abil ? 'Ability rank-up · ' : '') + d.desc(a.rank), p => rankAttack(a.id)];
    c.atk = a.id; c.atkNew = false; c.abil = !!a.abil; out.push(c);
  }
  return out;
}

function pickUpgrades0() { // 0.18d: wrapped by pickUpgrades() (Evolve / Fuse cards)
  const base = pickUpgradesBase();
  let cards = [];
  try { cards = atkCards(); } catch (e) { cards = []; }
  const slots = atkSlots();
  const opened = slots > (player.atkSlotSeen || 0);
  player.atkSlotSeen = slots;
  if (!cards.length || !base || base.length < 3) return base;
  const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rngNext('up') * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // ~40% of cards are attack-related when relevant: 1 per hand, sometimes 2. Never all 3.
  let n = 1 + (rngNext('up') < 0.2 ? 1 : 0);
  n = Math.min(n, cards.length, 2);
  const news = shuffle(cards.filter(c => c.atkNew)), ranks = shuffle(cards.filter(c => !c.atkNew));
  const chosen = [];
  if (news.length && (opened || sigCount() < slots)) chosen.push(news.shift());
  const rest = shuffle(news.concat(ranks));
  while (chosen.length < n && rest.length) chosen.push(rest.shift());
  const picks = base.slice(0, 3);
  // replace the generic card first (index 2), then a class card (index 1); forced picks sit at index 0
  const slotsToUse = [2, 1];
  chosen.forEach((c, i) => { picks[slotsToUse[i]] = c; });
  return picks;
}

/* ========== 0.18d PHASE 1: EVOLUTIONS + FUSIONS (data tables + hooks, fail-safe) ========== */
// Spec: pitch-0.18d-phase1-evolution-fusion.md. Adding content = one table row (plus a behaviour only if it is new).
// Fail-safe (audit-t122 §E): every hook runs through optCall(); the first exception switches only that system off for the run,
// the signature falls back to its plain rank-5 def, and the run carries on. ?debug=1 shows "OPT evolve: off (error)".
// Footwork rule: evolved and fused behaviours sleep after EVO_STILL s of standing still (same 2.5 s as Planted/Rooted),
// so they never make AFK stronger. Moving again wakes them at once.
const OPT = {};

function optInit(name, fn) { try { fn(); OPT[name] = { ok: true, err: '' }; } catch (e) { OPT[name] = { ok: false, err: String(e && e.message || e) }; noteErr('other', e, name + ' init'); } }

function optOn(name) { return !!(OPT[name] && OPT[name].ok); }

function optCall(name, fn, fallback) {
  if (!OPT[name] || !OPT[name].ok) return fallback;
  try { return fn(); } catch (e) { OPT[name].ok = false; OPT[name].err = String(e && e.message || e); noteErr('other', e, name); atkHudSig = ''; return fallback; }
}

const EVO_STILL = 2.5, EVO_SKIP_LEVELS = 3, FUSION_MIN_LEVEL = 12, EVO_SHATTER_MAX = 24;

// Evolutions also need run level EVO_MIN_LEVEL (added to every row that has no level req). Feats alone came too early on fresh characters
// (bots hit rank 5 by ~6:00 and Bind/Log feats by 6-7 min); level 28 = about 10:00 max profile, 13:00 mid, 15:00 fresh (qa-0.18d-feats).
const EVO_MIN_LEVEL = 28;

// ---- requirement engine: each type is one function -> { have, need, label }
const REQ = {
  rank: r => { const a = atkOwned(r.atk); return { have: a ? a.rank : 0, need: r.min, label: 'rank ' + r.min }; },
  card: r => { const need = r.min || 1, have = cardPicks(r.name); // a card you can no longer take (its stat is maxed, e.g. Long reach at screen range) counts as done
    if (have < need) { const u = upgrades.find(x => x[0] === r.name); if (u && cardCapped(u)) return { have: need, need, label: r.name + ' (maxed)' }; }
    return { have, need, label: r.name }; },
  feat: r => ({ have: Math.floor((player.feats && player.feats[r.key]) || 0), need: (r.key === 'kills:bash' && player.m && player.m.guardC && player.m.me_sigC) ? Math.round(r.min * 0.75) : r.min, label: r.label || r.key }), // 0.19b2 Dragon Defender
  item: r => ({ have: (bag || []).some(it => it && it.id === r.id) ? 1 : 0, need: 1, label: (ITEMS[r.id] || {}).n || r.id }),
  main: r => ({ have: player.style === r.cls ? 1 : 0, need: 1, label: (STY[r.cls] && STY[r.cls].sk ? STY[r.cls].sk + ' weapon' : 'weapon') }),
  atk: r => ({ have: atkOwned(r.atk) ? 1 : 0, need: 1, label: (ATK_DEFS[r.atk] || {}).n || r.atk }),
  level: r => ({ have: player.level || 1, need: r.min, label: 'level ' + r.min })
};

function reqState(list) { return list.map(r => { const s = REQ[r.t](r); s.ok = s.have >= s.need; s.t = r.t; return s; }); }

// ---- EVOLUTIONS: rank-5 signature + paired card + a feat done with that attack this run
// 0.18d: no pairing uses Long reach for Magic/Ranged/Runecrafter (range is already at the screen-edge cap at run start on phones, so it would be a free pass)
// def = rank-5 overrides (merged over the plain def); beh = behaviour flags read by the attack-type code
const EVOLUTIONS = [
  { id: 'dragonfire_shield', cls: 'melee', from: 'bash', n: 'Dragonfire Shield', icon: '🐉',
    req: [{ t: 'rank', atk: 'bash', min: 5 }, { t: 'card', name: 'Thick skin', min: 1 }, { t: 'feat', key: 'kills:bash', min: 360, label: 'bash kills' }],
    def: { mul: 1.20 }, beh: { backCone: 0.6, guard: { per: 0.04, max: 5, t: 1 } },
    line: 'Bash front AND back (60% cone), +30% bash damage; each enemy knocked back = a guard stack (−4% damage taken, max 5) while moving.' },
  { id: 'granite_cannon', cls: 'ranged', from: 'cannon', n: 'Granite Cannon', icon: '🗿',
    req: [{ t: 'rank', atk: 'cannon', min: 5 }, { t: 'card', name: 'Quick hands', min: 1 }, { t: 'feat', key: 'kills:cannon', min: 1200, label: 'cannon kills' }],
    def: { life: 10, mul: 0.72 }, beh: { barrels: 2 },
    line: 'Twin barrels fire at 2 targets all around it, and the cannon stands 10s.' },
  { id: 'entangle', cls: 'magic', from: 'bind', n: 'Entangle', icon: '🌿',
    req: [{ t: 'rank', atk: 'bind', min: 5 }, { t: 'card', name: 'Ice barrage', min: 1 }, { t: 'feat', key: 'bindElite', min: 280, label: 'elites bound' }],
    def: { rad: 84, root: 1.4, mul: 0.56 }, beh: { shatter: 0.4, shatterR: 50 },
    line: 'Bigger, longer root; anything that dies while entangled shatters (40% splash).' },
  { id: 'dragon_harpoon', cls: null, ability: 'harpoon', from: 'harpoon', n: 'Dragon Harpoon', icon: '🐲',
    req: [{ t: 'rank', atk: 'harpoon', min: 5 }, { t: 'card', name: 'Critical eye', min: 1 }, { t: 'feat', key: 'kills:harpoon', min: 500, label: 'harpoon kills' }],
    def: { mul: 0.17 }, beh: { returns: 1, reel: 60 },
    line: 'Harpoons fly back (two passes); crits reel the target 60px toward you.' },
  { id: 'crystal_felling', cls: null, ability: 'log', from: 'log', n: 'Crystal Felling', icon: '💎',
    req: [{ t: 'rank', atk: 'log', min: 5 }, { t: 'card', name: 'Keen edge', min: 1 }, { t: 'feat', key: 'kills:log', min: 160, label: 'log kills' }],
    def: {}, beh: { split: 2, fan: 0.436, splitMul: 0.5 },
    line: 'On its first hit the log splits into 3 (25° fan; split logs 50%).' },
  { id: 'dragon_knives', cls: null, ability: 'knives', from: 'knives', n: 'Dragon Knives', icon: '🗡',
    req: [{ t: 'rank', atk: 'knives', min: 5 }, { t: 'card', name: 'Critical eye', min: 1 }, { t: 'feat', key: 'crits:knives', min: 650, label: 'knife crits' }],
    def: { hits: 2, mul: 0.16 }, beh: { pocketCrit: 2 },
    line: 'Every knife bounces once more; knife crits pickpocket double.' },
  { id: 'ward_saradomin', cls: null, ability: 'ward', from: 'ward', n: 'Ward of Saradomin', icon: '☀️',
    req: [{ t: 'rank', atk: 'ward', min: 5 }, { t: 'card', name: 'Stout constitution', min: 1 }, { t: 'feat', key: 'wardMove', min: 90, label: 's moving in your ground' }],
    def: {}, beh: { follow: { rad: 0.5, mul: 0.95, heal: 0.5 } },
    line: 'A half-size second ward follows you while you move (its heal still uses the heal budget).' },
  { id: 'inferno_trail', cls: null, ability: 'trail', from: 'trail', n: 'Inferno Trail', icon: '🌋',
    req: [{ t: 'rank', atk: 'trail', min: 5 }, { t: 'card', name: 'Fleet-footed', min: 1 }, { t: 'feat', key: 'kills:trail', min: 800, label: 'trail kills' }],
    def: { rad: 39 }, beh: { burnStack: 3, stackK: 0.35 },
    line: 'Trail 40% wider; its burns stack up to 3 times.' },
  { id: 'soul_harvest', cls: null, ability: 'corpse', from: 'corpse', n: 'Soul Harvest', icon: '👻',
    req: [{ t: 'rank', atk: 'corpse', min: 5 }, { t: 'card', name: 'Bloodlust', min: 1 }, { t: 'feat', key: 'kills:corpse', min: 450, label: 'explosion kills' }],
    def: { mul: 0.38 }, beh: { raise: { every: 8, life: 8, max: 1 } },
    line: 'Every 8th explosion raises an 8s thrall (1 extra at a time); explosions +5%.' },
  { id: 'abyssal_darts', cls: null, ability: 'darts', from: 'darts', n: 'Abyssal Darts', icon: '🩸',
    req: [{ t: 'rank', atk: 'darts', min: 5 }, { t: 'card', name: 'Keen edge', min: 1 }, { t: 'feat', key: 'tasks', min: 16, label: 'tasks done' }],
    def: {}, beh: { chain: 2, chainMul: 0.6, chainR: 240 },
    line: 'Each dart chains to 2 more task, elite or mini-boss targets (60%).' },
  { id: 'chinchompa_snares', cls: null, ability: 'snare', from: 'snare', n: 'Chinchompa Snares', icon: '🐿',
    req: [{ t: 'rank', atk: 'snare', min: 5 }, { t: 'card', name: 'Quick hands', min: 1 }, { t: 'feat', key: 'springs', min: 220, label: 'snares sprung' }],
    def: {}, beh: { chain: 100, hopMul: 0.3 },
    line: 'A sprung snare sets off a nearby armed snare with prey on it, or a chinchompa hops to the nearest enemy outside the blast and bursts (30%).' },
  { id: 'abyssal_orbit', cls: null, ability: 'orbit', from: 'orbit', n: 'Abyssal Orbit', icon: '🟣',
    req: [{ t: 'rank', atk: 'orbit', min: 5 }, { t: 'card', name: 'Catalyse', min: 1 }, { t: 'feat', key: 'kills:orbit', min: 1000, label: 'orbit kills' }],
    def: { count: 6, rad: 135 }, beh: { flip: true },
    line: 'Ring 30% wider with +1 rune; each lap flips air runes between push and pull.' }
];

// ---- FUSIONS: weapon/attack + card or bag item -> one named behaviour. One per run; does not use or take a bag item.
const FUSIONS = [
  { id: 'sword_board', cls: 'melee', n: 'Sword & Board', icon: '⚔', rarity: 'common',
    in: [{ t: 'main', cls: 'melee' }, { t: 'card', name: 'Thick skin', min: 2 }], beh: { blockEvery: 6 }, mods: { bashKb: 1.2 },
    line: 'Every 6s spent moving readies a block for the next hit you take while moving. Bash knockback +20%.' },
  { id: 'bulwark', cls: 'melee', n: 'Bulwark', icon: '🧱', rarity: 'uncommon',
    in: [{ t: 'atk', atk: 'bash' }, { t: 'item', id: 'amulet_def' }], beh: { stopArc: 0.6 },
    line: 'Shield bash stops every enemy it hits for 0.6s (a crowd-control wall).' },
  { id: 'hunters_bow', cls: 'ranged', n: "Hunter's Bow", icon: '🏹', rarity: 'common',
    in: [{ t: 'main', cls: 'ranged' }, { t: 'card', name: 'Twin shot', min: 2 }], beh: { pierce: 2, pierceMul: 1.0, reach: 1.15 },
    line: 'Your main arrow carries on through 2 more enemies near the target, reaching 15% past your range.' },
  { id: 'flame_staff', cls: 'magic', n: 'Flame Staff', icon: '🔥', rarity: 'common',
    in: [{ t: 'main', cls: 'magic' }, { t: 'card', name: 'Keen edge', min: 2 }], beh: { burnGround: { r: 40, life: 1.5, mul: 1.2, every: 0.5 } },
    line: 'Your splash leaves 1.5s of burning ground.' },
  { id: 'barbarian_rod', cls: null, ability: 'harpoon', n: 'Barbarian Rod', icon: '🎣', rarity: 'common',
    in: [{ t: 'atk', atk: 'harpoon' }, { t: 'card', name: 'Quick hands', min: 2 }], beh: { multiCast: 5, mul: 1.0 },
    line: 'Every 5th cast throws a second line at another target.' },
  { id: 'slayer_ring', cls: null, ability: 'darts', n: 'Slayer Ring', icon: '💍', rarity: 'uncommon',
    in: [{ t: 'atk', atk: 'darts' }, { t: 'card', name: 'Ring of wealth', min: 1 }], beh: { taskCoins: 1 },
    line: 'Finished tasks drop a coin pouch; the task pill shows the reward.' },
  { id: 'infernal_log', cls: null, ability: 'log', n: 'Infernal Log', icon: '🪵', rarity: 'rare',
    in: [{ t: 'atk', atk: 'log' }, { t: 'item', id: 'infernal_axe' }], beh: { logFire: { every: 36, r: 28, life: 1.6, mul: 1.2 } },
    line: 'Rolling logs leave a trail of fire.' },
  { id: 'abyssal_dagger_pp', cls: 'melee', n: 'Abyssal dagger (p++)', icon: '🧪', rarity: 'rare',
    in: [{ t: 'main', cls: 'melee' }, { t: 'item', id: 'abyssal_dagger' }], beh: { stabEvery: 8, venom: 0.25 },
    line: 'Every 8th hit is a double stab that poisons.' },
  { id: 'book_saradomin', cls: null, ability: 'ward', n: 'Book of Saradomin', icon: '📖', rarity: 'rare',
    in: [{ t: 'atk', atk: 'ward' }, { t: 'item', id: 'holy_book' }], beh: { nova: { every: 3, mul: 1.2, rad: 1.3 } },
    line: 'Your ground pulses a holy nova every 3s (damage only, no extra heal).' },
  { id: 'soulreaper_sceptre', cls: null, ability: 'corpse', n: 'Soulreaper Sceptre', icon: '💀', rarity: 'rare',
    in: [{ t: 'atk', atk: 'corpse' }, { t: 'item', id: 'ancient_sceptre' }], beh: { corpseSpread: 0.35 },
    line: 'Each corpse explosion spreads: a second blast (35%) bursts on the nearest enemy just outside it.' }
];

const EVO_BY_ID = {}, EVO_DEF = {}, FUS_BY_ID = {};

function evoReqOk(r) {
  if (!r || !REQ[r.t]) return false;
  if (r.t === 'card') return upgrades.some(u => u[0] === r.name);
  if (r.t === 'item') return !!ITEMS[r.id];
  if (r.t === 'rank' || r.t === 'atk') return !!ATK_DEFS[r.atk];
  if (r.t === 'main') return !!STY[r.cls];
  if (r.t === 'feat') return typeof r.key === 'string' && r.min > 0;
  return true;
}

function validateEvolutions() {
  if (!Array.isArray(EVOLUTIONS)) throw new Error('EVOLUTIONS is not a list');
  for (const k in EVO_BY_ID) delete EVO_BY_ID[k]; for (const k in EVO_DEF) delete EVO_DEF[k];
  for (let i = EVOLUTIONS.length - 1; i >= 0; i--) {
    const E = EVOLUTIONS[i], B = E && ATK_DEFS[E.from];
    const bad = !E || !E.id || !B || (E.ability ? E.ability !== E.from : B.cls !== E.cls) || EVO_BY_ID[E.id] || !Array.isArray(E.req) || !E.req.every(evoReqOk);
    if (bad) { noteErr('state', 'evolution dropped: ' + (E && E.id), 'evolve'); EVOLUTIONS.splice(i, 1); continue; }
    if (!E.req.some(r => r.t === 'level')) E.req.push({ t: 'level', min: EVO_MIN_LEVEL });
    const D = Object.assign({}, B);
    for (const k in (E.def || {})) { if (Array.isArray(B[k])) { D[k] = B[k].slice(); D[k][ATK_MAX_RANK - 1] = E.def[k]; } else D[k] = E.def[k]; }
    D.n = E.n; D.icon = E.icon; D.evo = E.id; D.beh = E.beh || {}; D.desc = () => E.line;
    EVO_BY_ID[E.id] = E; EVO_DEF[E.id] = D;
  }
}

function validateFusions() {
  if (!Array.isArray(FUSIONS)) throw new Error('FUSIONS is not a list');
  for (const k in FUS_BY_ID) delete FUS_BY_ID[k];
  for (let i = FUSIONS.length - 1; i >= 0; i--) {
    const F = FUSIONS[i];
    const bad = !F || !F.id || !(F.ability ? ATK_DEFS[F.ability] : STY[F.cls]) || FUS_BY_ID[F.id] || !Array.isArray(F.in) || !F.in.every(evoReqOk) || ['common', 'uncommon', 'rare'].indexOf(F.rarity) < 0;
    if (bad) { noteErr('state', 'fusion dropped: ' + (F && F.id), 'fusion'); FUSIONS.splice(i, 1); continue; }
    F.beh = F.beh || {}; F.mods = F.mods || {}; FUS_BY_ID[F.id] = F;
  }
}

// ---- run state helpers
function evoAwake() { return !!player && (player.stillT || 0) < EVO_STILL; }

function atkDefOf(a) {
  const B = ATK_DEFS[a.id];
  if (!a.evo || !optOn('evolve') || !evoAwake()) return B;
  return EVO_DEF[a.evo] || B;
}

function behN(k) { const b = player.behN || (player.behN = {}); b[k] = (b[k] || 0) + 1; }

// observable behaviour counters (tests / debug)
function featAdd(k, n) { const f = player.feats || (player.feats = {}); f[k] = (f[k] || 0) + (n || 1) * (player.m && player.m.abFeat ? 1.25 : 1); }

// 0.19b2 Feat hunter
function fusOn() { return !!(player && player.fusion && optOn('fusion') && FUS_BY_ID[player.fusion]); }

function fusBeh(k) { if (!fusOn() || !evoAwake()) return null; const v = FUS_BY_ID[player.fusion].beh[k]; return v == null ? null : v; }

function fusMod(k, dflt) { if (!fusOn() || !evoAwake()) return dflt; const v = FUS_BY_ID[player.fusion].mods[k]; return v == null ? dflt : v; }

function evoForClass() { const id = ATK_CLASS[player.style]; return id ? EVOLUTIONS.find(E => E.from === id && !E.ability && E.cls === player.style) || null : null; }

// 0.19a: the signature's evolution
function evoReadyNow() { // 0.19a: any held attack (signature or ability); max EVO_MAX per run, the second from EVO_SECOND_LEVEL
  if (evoCount() >= EVO_MAX) return null;
  for (const a of (player.atks || [])) {
    if (a.evo) continue;
    const E = evoFor(a); if (!E) continue;
    if (reqState(evoReqList(E)).every(s => s.ok)) return E;
  }
  return null;
}

function fusOwner(F) { if (F.ability) { const a = atkOwned(F.ability); return !!(a && a.abil && abilOn()); } return F.cls === player.style; }

// 0.19a
function fusReadyNow() {
  if (player.fusion || (player.level || 1) < FUSION_MIN_LEVEL) return [];
  return FUSIONS.filter(F => fusOwner(F) && reqState(F.in).every(s => s.ok));
}

function fusRoll() { return mix32(Math.imul((runSeed | 0) + 7, 131) ^ mix32((player.level | 0) * 977 + 4243)) / 4294967296; }

// own hash: never touches a game RNG stream
// ---- level-up offers
function evoCard(E) { const c = ['✨ Evolve: ' + E.icon + ' ' + E.n, E.line, p => evoApply(E.id)]; c.evo = E.id; return c; }

function fusCard(F) { const c = ['⚒ Fuse: ' + F.icon + ' ' + F.n, F.line + ' (' + F.rarity + ')', p => fusApply(F.id)]; c.fuse = F.id; return c; }

function evoInject(picks) {
  if (!player || !Array.isArray(picks)) return picks;
  const out = picks.slice();
  const put = c => { for (const i of [2, 1, 0]) { if (i < out.length && out[i] && !out[i].atk && !out[i].evo && !out[i].fuse) { out[i] = c; return; } } if (out.length < 3) out.push(c); };
  const E = optCall('evolve', () => (player.level >= (player.evoSkipUntil || 0) ? evoReadyNow() : null), null);
  if (E) put(evoCard(E));
  const F = optCall('fusion', () => {
    if (player.level < (player.fusSkipUntil || 0)) return null;
    const RK = { rare: 0, uncommon: 1, common: 2 }; // rarer first when several are ready, so a common one never hides the rest
    for (const f of fusReadyNow().sort((a, b) => RK[a.rarity] - RK[b.rarity])) { if (f.rarity === 'uncommon' && fusRoll() >= 0.5) continue; return f; }
    return null;
  }, null);
  if (F) put(fusCard(F));
  return out;
}

function pickUpgrades() { let p = pickUpgrades0(); if (optOn('abilities')) { p = optCall('abilities', () => abilInject(p), p); if (player.m && player.m.abWide) p = optCall('abilities', () => abilInject2(p), p); } p = (optOn('evolve') || optOn('fusion')) ? evoInject(p) : p; return PV_BUILD.on ? pvInject(p) : p; }

// 0.19b1 passives
function evoAfterPick(picks, u) { // a skipped Evolve / Fuse card comes back after 3 levels
  if (!picks || !player) return;
  if (picks.some(c => c && c.evo) && !(u && u.evo)) player.evoSkipUntil = player.level + EVO_SKIP_LEVELS;
  if (picks.some(c => c && c.fuse) && !(u && u.fuse)) player.fusSkipUntil = player.level + EVO_SKIP_LEVELS;
}

function foundMark(kind, id) { try { if (!save.found || typeof save.found !== 'object') save.found = { evo: {}, fus: {} }; const o = save.found[kind] || (save.found[kind] = {}); o[id] = (o[id] || 0) + 1; } catch (e) {} }

function evoApply(id) {
  return optCall('evolve', () => {
    const E = EVO_BY_ID[id]; if (!E) return false;
    const a = atkOwned(E.from); if (!a || a.evo) return false;
    if (a.rank < ATK_MAX_RANK) a.rank = ATK_MAX_RANK;
    if (evoCount() >= EVO_MAX) return false; // 0.19a
    a.evo = E.id; player.evo = E.id; (player.evos || (player.evos = [])).push(E.id); atkHudSig = ''; foundMark('evo', E.id);
    floats.push({ x: player.x, y: player.y - 34, text: '✨ ' + E.n, life: 1.4, vy: -28, color: '#ffd86a' });
    return true;
  }, false);
}

function fusApply(id) {
  return optCall('fusion', () => {
    const F = FUS_BY_ID[id]; if (!F || player.fusion) return false;
    player.fusion = F.id; player.fusBlockT = 0; player.fusBlockReady = false; atkHudSig = ''; foundMark('fus', F.id);
    floats.push({ x: player.x, y: player.y - 52, text: '⚒ ' + F.n, life: 1.4, vy: -28, color: '#d2a6ff' });
    return true;
  }, false);
}

// lab / tests: grant at equal investment (no feats, no cards)
function evoForce(id) { const E = id && id !== true ? EVO_BY_ID[id] : evoForClass(); if (!E) return false; let a = atkOwned(E.from); if (!a) { player.atks = player.atks || []; player.atks.push({ id: E.from, rank: ATK_MAX_RANK, cd: 0.4, at: 1, abil: !!E.ability }); a = atkOwned(E.from); } a.rank = ATK_MAX_RANK; a.evo = null; return evoApply(E.id); }

function fusForce(id) { const F = id && id !== true ? FUS_BY_ID[id] : FUSIONS.find(f => fusOwner(f)); if (!F) return false; player.fusion = null; return fusApply(F.id); }

// ---- per-frame tick (from updateAttacks): toasts, guard stacks, follower ward, block charge, shatter queue
function evoTick(dt) {
  const P = player;
  if (P.evoWardFx > 0) P.evoWardFx -= dt;
  if (P.evoGuardT > 0) { P.evoGuardT -= dt; if (P.evoGuardT <= 0) P.evoGuardN = 0; }
  if (P.evoShat && P.evoShat.length) optCall('evolve', () => evoShatterRun(), 0);
  P._evoChk = (P._evoChk || 0) - dt;
  if (P._evoChk <= 0) {
    P._evoChk = 0.5;
    const sig = optCall('evolve', () => evoHudSig(), '') + '/' + optCall('fusion', () => (P.fusion || '') + (fusReadyNow().length ? '+' : ''), '');
    if (sig !== P._evoSig) { P._evoSig = sig; atkHudSig = ''; }
    optCall('evolve', () => { const E = evoReadyNow(); if (E && P.evoToast !== E.id) { P.evoToast = E.id; toast('✨ ' + E.n + ' is ready. Pick it at your next level-up.'); } }, 0);
    optCall('fusion', () => { const f = fusReadyNow()[0]; if (f && P.fusToast !== f.id) { P.fusToast = f.id; toast('⚒ ' + f.n + ' can be forged at a level-up.'); } }, 0);
  }
  if (P.fusion) optCall('fusion', () => {
    const be = FUS_BY_ID[P.fusion].beh;
    if (be.blockEvery && !P.fusBlockReady && P.moving) { P.fusBlockT = (P.fusBlockT || 0) + dt; if (P.fusBlockT >= be.blockEvery) { P.fusBlockReady = true; P.fusBlockT = 0; } }
  }, 0);
  for (const a of (P.atks || [])) if (a.evo && abilLive(a)) optCall('evolve', () => { // 0.19a: any evolved attack
    const D = atkDefOf(a);
    if (D.beh && D.beh.follow && P.moving) evoFollowWard(D, dt);
  }, 0);
}

function evoHudSig() { // 0.19a: every held attack
  return (player.atks || []).map(a => {
    if (a.evo) return 'E' + a.evo + (evoAwake() ? '' : 'z');
    const E = evoFor(a); if (!E) return '';
    const st = reqState(evoReqList(E)); return st.filter(s => s.ok).length + '/' + st.length;
  }).join(';');
}

function evoGuardMul() { // Dragonfire Shield guard stacks: only while moving (the TAKEN_FLOOR still bounds total damage reduction)
  if (!player || !(player.evoGuardN > 0) || !(player.evoGuardT > 0) || !player.moving) return 1;
  return 1 - (player.evoGuardPer || 0.04) * player.evoGuardN;
}

// pulse (bash): back cone + guard stacks
function evoPulseAfter(D, r, ang, dmg, kb, nHit) {
  const B = D.beh || {}; let n = nHit;
  if (B.backCone) {
    const R = D.rad[r] * B.backCone, back = ang + Math.PI;
    for (const e of enemies) {
      if (e.hp <= 0 || e.dead) continue;
      const dx = e.x - player.x, dy = e.y - player.y, d = Math.hypot(dx, dy) || 1;
      if (d > R + (e.r || 0) * 0.5 || d <= 24) continue;
      let da = Math.atan2(dy, dx) - back; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283;
      if (Math.abs(da) > D.arc) continue;
      atkHit(e, dmg, D.id); atkPush(e, dx / d, dy / d, D.kb[r] * kb); n++; behN('backCone');
    }
    player.bashFx2 = { a: back, r: R, t: 0.22, arc: D.arc };
  }
  if (B.guard && n > 0) { player.evoGuardN = Math.min(B.guard.max, (player.evoGuardN || 0) + n); player.evoGuardT = B.guard.t; player.evoGuardPer = B.guard.per; }
}

// lob burst (bind): entangled enemies shatter on death; feat = elite/mini/boss caught by Bind
function evoLobHit(c, e) {
  if (e.elite || e.mini || e.boss) featAdd('bindElite');
  if (c.beh && c.beh.shatter && !e.boss) { e.entT = elapsed + (c.root || 1); e.entDmg = Math.max(1, Math.round(c.dmg * c.beh.shatter)); e.entR = c.beh.shatterR || 50; }
}

function evoShatterRun() {
  const q = player.evoShat; let n = 0;
  while (q.length && n < 8) {
    const s = q.shift(); n++;
    behN('shatter');
    for (const o of enemies) if (o.hp > 0 && !o.dead && Math.hypot(o.x - s.x, o.y - s.y) < s.r + (o.r || 0) * 0.5) hurt(o, s.d, false, true, 'bind');
    blastAt(s.x, s.y, s.r, '#7ad06a');
  }
}

// kill hook (hurt): feats by source, shatter queue
function evoKill(e, src) {
  if (src && ATK_DEFS[src]) featAdd('kills:' + src);
  if ((e.entT || 0) > elapsed && e.entDmg > 0) {
    const q = player.evoShat || (player.evoShat = []);
    if (q.length < EVO_SHATTER_MAX) q.push({ x: e.x, y: e.y, d: e.entDmg, r: e.entR || 50 });
    e.entT = 0;
  }
}

// corpse lob: Soul Harvest raises a thrall every Nth explosion (extra thralls, max 2, no game RNG)
function evoCorpseCast(D, n) {
  const R = D.beh && D.beh.raise; if (!R) return;
  player.evoBurstN = (player.evoBurstN || 0) + n;
  while (player.evoBurstN >= R.every) {
    player.evoBurstN -= R.every;
    if (thralls.filter(t => t.evo && t.hp > 0).length >= R.max) continue;
    const k = THRALL_KINDS[(player.evoRaised = (player.evoRaised || 0) + 1) % THRALL_KINDS.length];
    const hp = Math.max(1, Math.round(k.hp * (1 + Math.max(0, elapsed - 60) / 180)));
    const ang = (player.evoRaised * 2.4) % 6.283;
    behN('raise');
    thralls.push({ x: player.x + Math.cos(ang) * 22, y: player.y + Math.sin(ang) * 22, r: k.r, hp, maxHp: hp, speed: k.speed, dmg: k.dmg, col: '#9be58a', name: k.name, life: R.life, atk: 0, kind: k.name, evo: true });
    fxBurst('summon', player.x, player.y, 40);
  }
}

// zone tick hooks
function evoFollowWard(D, dt) { // Ward of Saradomin: half-size ward on you while you move; heal goes through healP (heal budget)
  const F = D.beh.follow, r = ATK_MAX_RANK - 1, R = D.rad[r] * F.rad;
  player.evoWardT = (player.evoWardT || 0) - dt; player.evoWardFx = 0.3;
  if (player.evoWardT > 0) return;
  player.evoWardT = D.tick; behN('follow');
  const dmg = Math.max(1, Math.round(atkDmg(D.mul[r], D.tick) * F.mul));
  for (const e of enemies) if (e.hp > 0 && !e.dead && Math.hypot(e.x - player.x, e.y - player.y) <= R + (e.r || 0) * 0.5) hurt(e, dmg, false, true, D.id);
  if (player.hp > 0 && player.hp < player.maxHp) healP(healAmt(player.maxHp * D.heal[r] * F.heal), 'ward', 0, true);
}

function evoIgniteStack(e, dps, B) { // Inferno Trail: trail burns stack (each stack adds stackK of the burn)
  if (!e || e.hp <= 0 || !(dps > 0)) return;
  const fresh = !((e.tburn || 0) > 0);
  e.tStack = fresh ? 1 : Math.min(B.burnStack, (e.tStack || 1) + 1); if (e.tStack > 1) behN('burnStack');
  e.tburnDps = Math.max(fresh ? 0 : (e.tburnBase || 0), dps) * (1 + B.stackK * (e.tStack - 1)); e.tburnBase = Math.max(fresh ? 0 : (e.tburnBase || 0), dps);
  e.tburn = Math.max(e.tburn || 0, ATK_DEFS.trail.burn); if (!(e.tburnTick > 0)) e.tburnTick = 0.5;
}

function evoSnareChain(z) { // Chinchompa Snares: set off the nearest armed snare in reach, else hop a chinchompa
  let best = null, bd = z.beh.chain;
  for (const o of atkZones) {
    if (o === z || o.zk !== 'snare' || !o.armed || o.trig) continue;
    const d = Math.hypot(o.x - z.x, o.y - z.y); if (d >= bd) continue;
    if (!enemies.some(e => e.hp > 0 && !e.dead && Math.hypot(e.x - o.x, e.y - o.y) < o.blast + (e.r || 0) * 0.5)) continue;
    bd = d; best = o;
  }
  if (best) { best.trig = true; behN('snareChain'); return; }
  // no armed partner with prey: a chinchompa hops to the nearest enemy outside the blast and bursts there (half damage, no root)
  let t = null, td = z.beh.chain;
  for (const e of enemies) { if (e.hp <= 0 || e.dead) continue; const d = Math.hypot(e.x - z.x, e.y - z.y); if (d <= z.blast || d >= td) continue; td = d; t = e; }
  if (!t || atkChins.length >= CHIN_CAP) return;
  const o = atkPool.chins.pop() || {};
  o.sx = z.x; o.sy = z.y; o.tx = t.x; o.ty = t.y; o.t = 0; o.T = 0.22; o.rad = Math.round(z.blast * 0.7); o.dmg = Math.max(1, Math.round(z.dmg * (z.beh.hopMul || 0.5))); o.id = z.id; o.lk = 'snare'; o.root = 0; o.beh = null; o.spread = 0;
  atkChins.push(o); behN('snareHop');
}

function evoCannonShot2(z) { // Granite Cannon: second barrel at a different target
  if (atkAxes.length >= AXE_CAP) return;
  const first = atkAxes.length && atkAxes[atkAxes.length - 1].id === 'cannon' ? atkAxes[atkAxes.length - 1].t : null;
  const t = atkNearest(z.x, z.y, z.reach, first ? [first] : null) || first; if (!t) return;
  const o = atkPool.axes.pop() || {};
  o.x = z.x; o.y = z.y; o.t = t; o.hitList = []; o.hitsLeft = 1; o.id = 'cannon'; o.bk = 'ball';
  o.dmg = z.dmg; o.life = 1.6; o.spin = 0; o.fade = 0; o.speed = 620; o.beh = null; o.chain = 0;
  atkAxes.push(o); z.aim2 = Math.atan2(t.y - z.y, t.x - z.x); behN('barrel2');
}

// line hooks: return pass, crit reel, log split, Infernal Log fire
function evoLineHit(l, e, crit) {
  if (l.reel && crit && !e.boss && e.hp > 0) { const dd = Math.hypot(e.x - player.x, e.y - player.y) || 1, k = Math.min(dd - 20, e.mini ? l.reel * 0.5 : l.reel); if (k > 0) { e.x -= (e.x - player.x) / dd * k; e.y -= (e.y - player.y) / dd * k; behN('reel'); } }
  if (l.split > 0) {
    const n = l.split; l.split = 0; behN('split');
    for (let s = 0; s < n; s++) {
      if (atkLines.length >= LINE_CAP) break;
      const aa = l.a + (s === 0 ? -1 : 1) * (l.fan || 0.436);
      const m = atkPool.lines.pop() || {};
      m.id = l.id; m.lk = l.lk; m.x = l.x; m.y = l.y; m.ux = Math.cos(aa); m.uy = Math.sin(aa); m.a = aa;
      m.v = l.v; m.go = 0; m.max = Math.max(40, l.max - l.go); m.w = l.w; m.dmg = Math.max(1, Math.round(l.dmg * (l.splitMul || 0.6))); m.kb = l.kb; m.hit = m.hit || []; m.hit.length = 0; m.hit.push(e); m.fade = 0;
      m.ret = 0; m.reel = 0; m.split = 0; m.fan = 0; m.splitMul = 0; m.fire = l.fire; m.fireGo = 0;
      atkLines.push(m);
    }
  }
}

function fusFire(x, y, F) { // fusion ground fire; never stacks: a new patch on top of an old one just refreshes it (one patch per spot)
  for (const f of fires) if (f.fus && Math.hypot(f.x - x, f.y - y) < F.r * 0.8) { f.life = Math.max(f.life, F.life); f.dps = Math.max(f.dps, F.mul * wDmg()); behN('fireRefresh'); return; }
  fires.push({ x, y, r: F.r, life: F.life, dps: F.mul * wDmg(), tick: 0.35, ring: false, pulse: 0, fus: true }); const cap = player.m && player.m.fuelC ? 12 : 8; while (fires.length > cap) fires.shift(); }

function evoLineMove(l, step) {
  if (l.fire) { l.fireGo = (l.fireGo || 0) + step; if (l.fireGo >= l.fire.every) { l.fireGo = 0; fusFire(l.x, l.y, l.fire); behN('logFire'); } }
}

// bounce hooks: Dragon Knives pickpocket, Abyssal Darts chain
function evoBounceHit(o, crit) {
  if (o.id === 'knives' && crit) { featAdd('crits:knives'); if (o.beh && o.beh.pocketCrit > 1) { pickpocketCoins(crit); behN('pocket2'); } }
  if (o.hitsLeft <= 0 && o.chain > 0) {
    let best = null, bd = o.chainR || 240;
    for (const e of enemies) {
      if (e.hp <= 0 || e.dead || o.hitList.indexOf(e) >= 0) continue;
      if (!(e.mini || e.boss || e.elite || (typeof isTaskEnemy === 'function' && isTaskEnemy(e)))) continue;
      const d = Math.hypot(e.x - o.x, e.y - o.y); if (d < bd) { bd = d; best = e; }
    }
    if (best) { behN('dartChain'); o.chain--; o.hitsLeft = 1; o.dmg = Math.max(1, Math.round(o.dmg0 * (o.chainMul || 0.6))); return best; }
    o.chain = 0;
  }
  return null;
}

// main-attack fusion hooks (attack()): pierce, burning ground, second line, double stab
function fusAfterAttack(targets, d0) {
  const t = targets[0]; if (!t) return;
  const B = FUS_BY_ID[player.fusion].beh;
  if (B.pierce) { // the arrow carries on: nearest enemy behind the target (within 70px of it, not further than range x reach)
    const len = dist(t, player) || 1, ux = (t.x - player.x) / len, uy = (t.y - player.y) / len, reach = player.range * (B.reach || 1);
    let from = t;
    for (let k = 0; k < B.pierce; k++) {
      let best = null, bd = 90;
      for (const o of enemies) {
        if (o === t || o === from || o.hp <= 0 || o.dead || targets.indexOf(o) >= 0 || o._pT === elapsed) continue;
        const along = (o.x - player.x) * ux + (o.y - player.y) * uy; if (along < len * 0.5 || along > reach) continue;
        const dd = Math.hypot(o.x - from.x, o.y - from.y); if (dd < bd) { bd = dd; best = o; }
      }
      if (!best) break;
      best._pT = elapsed; behN('pierce'); hurt(best, Math.max(1, Math.round(d0 * B.pierceMul)), false);
      shots.push({ x: from.x, y: from.y, tx: best.x, ty: best.y, life: 0.12, col: '#c8e070', thick: 2 }); from = best;
    }
  }
  if (B.burnGround && (player.fusFireAt || -9) + B.burnGround.every <= elapsed) { player.fusFireAt = elapsed; fusFire(t.x, t.y, B.burnGround); behN('burnGround'); }
  if (B.multiCast) {
    player.fusCastN = (player.fusCastN || 0) + 1;
    if (player.fusCastN % B.multiCast === 0) {
      let t2 = null, bd = player.range;
      for (const o of enemies) { if (o === t || o.hp <= 0 || o.dead) continue; const dd = dist(o, player); if (dd < bd) { bd = dd; t2 = o; } }
      t2 = t2 || (t.hp > 0 ? t : null);
      if (t2) { behN('multiCast'); hurt(t2, Math.max(1, Math.round(d0 * B.mul)), false); shots.push({ x: player.x, y: player.y, tx: t2.x, ty: t2.y, life: 0.14, col: '#5ec8c0', thick: 3 }); }
    }
  }
  if (B.stabEvery) {
    player.fusStabN = (player.fusStabN || 0) + 1;
    let st = player.fusStabN % B.stabEvery === 0 ? t : null;
    if (st && (st.hp <= 0 || st.dead)) { st = null; let bd = player.range; for (const o of enemies) { if (o.hp <= 0 || o.dead) continue; const dd = dist(o, player); if (dd < bd) { bd = dd; st = o; } } } // the target died to the first hit: stab the next one in reach
    if (st) { const t = st; behN('stab');
      hurt(t, Math.max(1, d0), false);
      if (t.hp > 0) { t.venom = Math.min(3, (t.venom || 0) + 1); t.venomT = 4; t.venomDps = Math.max(t.venomDps || 0, wDmg() * B.venom); if (!(t.venomTick > 0)) t.venomTick = 0.5; }
      floats.push({ x: t.x, y: t.y - 18, text: '🧪', life: 0.5, vy: -30, color: '#9be58a' });
    }
  }
}

function fusBlock() { // Sword & Board: one ready block, only while moving
  if (!fusOn() || !player.fusBlockReady || !player.moving || !FUS_BY_ID[player.fusion].beh.blockEvery) return false;
  player.fusBlockReady = false; player.fusBlockT = 0; behN('block');
  player.invuln = Math.max(player.invuln, 0.2);
  floats.push({ x: player.x, y: player.y - 26, text: '⚔ blocked', life: 0.8, vy: -36, color: '#d2a6ff' });
  return true;
}

function fusTaskDone() { // Slayer Ring: coins only (no power, so no footwork rule)
  if (!(fusOn() && FUS_BY_ID[player.fusion].beh.taskCoins)) return;
  const c = Math.max(5, Math.round((20 + elapsed / 8) * coinMul())); addRunGold(c); behN('taskCoins');
  floats.push({ x: player.x, y: player.y - 44, text: '💍 +' + c + ' ◆', life: 1.0, vy: -30, color: '#ffd24a' });
}

function fusTaskPill() { return (fusOn() && FUS_BY_ID[player.fusion].beh.taskCoins) ? ' 💍' : ''; }

function fusCorpseSpread(c) { // Soulreaper Sceptre: one child blast on the nearest enemy just outside the burst
  let best = null, bd = c.rad + 90;
  for (const e of enemies) { if (e.hp <= 0 || e.dead) continue; const d = Math.hypot(e.x - c.tx, e.y - c.ty); if (d <= c.rad || d >= bd) continue; bd = d; best = e; }
  if (!best || atkChins.length >= CHIN_CAP) return;
  const o = atkPool.chins.pop() || {};
  o.sx = c.tx; o.sy = c.ty; o.tx = best.x; o.ty = best.y; o.t = 0; o.T = 0.18; o.rad = Math.round(c.rad * 0.8); o.dmg = Math.max(1, Math.round(c.dmg * c.spread)); o.id = c.id; o.lk = c.lk; o.root = 0; o.beh = null; o.spread = 0;
  atkChins.push(o); behN('corpseSpread');
}

function fusNova(z, dt) { // Book of Saradomin: holy nova from your ground (damage only)
  const N = fusBeh('nova'); if (!N) return;
  z.nova = (z.nova == null ? N.every : z.nova) - dt; if (z.nova > 0) return;
  z.nova = N.every; behN('nova');
  const R = z.r * N.rad, d = Math.max(1, Math.round(z.dmg * N.mul));
  for (const e of enemies) if (e.hp > 0 && !e.dead && Math.hypot(e.x - z.x, e.y - z.y) < R + (e.r || 0) * 0.5) hurt(e, d, false, true, 'ward');
  blastAt(z.x, z.y, R, '#fff2b0');
}

// ---- UI: HUD badge, pause checklist, end line, debug
function evoHudBadge(a) {
  return optCall('evolve', () => {
    let h = '';
    if (a.evo) h += '<span class="evp on' + (evoAwake() ? '' : ' zz') + '">' + (evoAwake() ? '✨' : '💤') + '</span>';
    else { const E = evoCount() < EVO_MAX ? evoFor(a) : null; if (E && E.from === a.id) { const st = reqState(evoReqList(E)), k = st.filter(s => s.ok).length; h += '<span class="evp' + (k === st.length ? ' ready' : '') + '">✨' + k + '/' + st.length + '</span>'; } }
    if (player.fusion && FUS_BY_ID[player.fusion]) h += '<span class="fup">⚒</span>';
    return h;
  }, '');
}

function evoPauseHtml() {
  let h = '';
  for (const a0 of (player.atks || [])) { // 0.19a: one line per held attack (signature + abilities); max 2 evolutions per run
    const E = evoFor(a0); if (!E) continue;
    const a = a0;
    if (a && a.evo) h += '<div class="pausebag-e evo-on">✨ <b>' + E.n + '</b> evolved' + (evoAwake() ? '' : ' · 💤 sleeping (move to wake it)') + '</div>';
    else if (evoCount() >= EVO_MAX) h += '<div class="pausebag-e evo-list">✨ ' + E.n + ': ' + EVO_MAX + ' evolutions this run already (max)</div>';
    else { const st = reqState(evoReqList(E)); h += '<div class="pausebag-e evo-list">✨ ' + E.n + ': ' + st.map(s => (s.t === 'rank' || s.t === 'level') ? (s.t + ' ' + Math.min(s.have, s.need) + '/' + s.need + (s.ok ? ' ✓' : '')) : s.t === 'card' ? (s.label + (s.ok ? ' ✓' : ' ' + s.have + '/' + s.need)) : (s.label + ' ' + Math.min(s.have, s.need) + '/' + s.need + (s.ok ? ' ✓' : ''))).join(' · ') + '</div>'; }
  }
  h += optCall('fusion', () => {
    if (player.fusion && FUS_BY_ID[player.fusion]) { const F = FUS_BY_ID[player.fusion]; return '<div class="pausebag-e fus-on">⚒ <b>' + F.n + '</b> fused · ' + F.line + '</div>'; }
    let o = '';
    for (const F of FUSIONS) {
      if (!fusOwner(F)) continue; // 0.19a
      const st = reqState(F.in), miss = st.filter(s => !s.ok);
      if (miss.length > 1 || (miss.length === 1 && F.rarity === 'rare' && miss[0].t === 'item')) continue; // show only recipes one step away (rare: only once you hold the unique)
      o += '<div class="pausebag-e fus-list">⚒ ' + F.n + ': ' + (miss.length ? miss.map(s => s.label + ' ' + s.have + '/' + s.need).join(', ') : 'ready' + ((player.level || 1) < FUSION_MIN_LEVEL ? ' from level ' + FUSION_MIN_LEVEL : '')) + '</div>';
    }
    return o;
  }, '');
  return h;
}

function evoEndLine() {
  const bits = [];
  try { const ev = (player && player.evos && player.evos.length) ? player.evos : (player && player.evo ? [player.evo] : []); const nm = ev.filter(id => EVO_BY_ID[id]).map(id => EVO_BY_ID[id].icon + ' ' + EVO_BY_ID[id].n); if (nm.length) bits.push('Evolved: ' + nm.join(', ')); } catch (e) {}
  try { if (player && player.fusion && FUS_BY_ID[player.fusion]) bits.push('Fused: ' + FUS_BY_ID[player.fusion].icon + ' ' + FUS_BY_ID[player.fusion].n); } catch (e) {}
  return bits.join(' · ');
}

function evoDebug() {
  const E = player ? evoForClass() : null;
  return { opt: JSON.parse(JSON.stringify(OPT)), evo: player ? player.evo : null, fusion: player ? player.fusion : null, feats: player ? Object.assign({}, player.feats || {}) : {},
    req: E ? reqState(E.req) : [], reqAll: player ? (player.atks || []).map(a => { const X = evoFor(a); return X ? [X.id, reqState(evoReqList(X))] : null; }).filter(Boolean) : [], evos: player ? (player.evos || []).slice() : [], fusReady: player ? fusReadyNow().map(f => f.id) : [], skip: player ? [player.evoSkipUntil || 0, player.fusSkipUntil || 0] : [], awake: evoAwake(),
    found: save && save.found ? JSON.parse(JSON.stringify(save.found)) : null, evolutions: EVOLUTIONS.map(e => e.id), fusions: FUSIONS.map(f => f.id) };
}

/* ========== 0.19a THREE CLASSES + ABILITY POOL (data tables + hooks, fail-safe) ========== */
// Spec: pitch-three-classes.md §7 (0.19a). Melee, Ranged and Magic are the only classes on the picker; the 9 others are
// hidden, not deleted (?legacy=1 shows them again for dev; their code is removed in 0.19c). Their 9 signature attacks plus
// Thrall Summon are ABILITIES any class can pick up during a run: 2 slots (run level 8 and 16), offered at level-ups
// (50% per level-up while a slot is open, guaranteed after 3 misses, favoured x2, last run's picks x0.6), rank 1-5 with
// the same rank gate as signatures. Every picked-up ability sleeps after 2.5 s standing still (footwork rule) and all
// ability healing goes through healP() and the class heal budget.
// Fail-safe: optInit/optCall('abilities'). If the tables or a hook throw, abilities switch off for the run (held ones go
// quiet, no more offers) and the game plays as plain 0.18d Melee / Ranged / Magic. ?debug=1 shows "OPT abilities: off".
const ABIL_SLOT_LEVELS = [8, 16], ABIL_CHANCE = 0.5, ABIL_PITY = 3, ABIL_FAV_W = 2, ABIL_LAST_W = 0.6;

const EVO_MAX = 2, EVO_SECOND_LEVEL = 34;

// up to 2 evolutions per run (signature + one ability); the second needs run level 34
// Class table: the signature (level 5) and the 3 favoured abilities (offered twice as often). Base stats stay in STY/start()
// for 0.19a (moving them is part of the 0.19c cleanup). Class rules (Momentum / Sweet spot / Glass) and twists are 0.19b.
const CLASS_DEFS = {
  melee:  { sig: 'bash',   favoured: ['log', 'harpoon', 'orbit'],    abilPow: 1.0, kit: 'The wall that walks forward' },
  ranged: { sig: 'cannon', favoured: ['knives', 'darts', 'snare'],   abilPow: 1.5, kit: 'The skirmisher who never lets them close' },
  magic:  { sig: 'bind',   favoured: ['trail', 'corpse', 'ward'],    abilPow: 1.6, kit: 'The crowd breaker, fragile' }
};

// abilPow (0.19a re-tune 2): abilities scale off mainDps() (hit / swing time), which is ~1.7x lower for Ranged and ~2.5x lower
// for Magic than for Melee (their power sits in Twin shot / splash instead). Without it, 30-min bots had Melee 1.68x Ranged.
function abilPow() { const C = player && CLASS_DEFS[player.style]; const v = C && +C.abilPow; return v > 0 && v < 3 ? v : 1; }

// The ability pool. id = the ATK_DEFS row it uses (same code path in updateAttacks). tune = damage multiplier for the
// 0.19a re-tune (applied in hurt() by source; set from qa-0.19a-abillab.js: rank-5 share of damage aimed at ~12-30%). cards = tagged level-up cards, only offered while you hold the ability:
// keep = the card keeps its old effect (it already works for any class); dmg = the card now adds that much ability damage.
const ABILITIES = [
  { id: 'harpoon', was: 'fisher',      tune: 1.80, twist: { cls: 'melee',  n: 'Reel in',       text: 'hits pull targets 45px toward you, into your swing', pull: 45 }, cards: [] },
  { id: 'log',     was: 'woodcutter',  tune: 1.35, twist: { cls: 'melee',  n: 'Battering log', text: 'knockback ×1.5, elites included', kb: 1.5 }, cards: [{ n: 'Seasoned oak', text: 'Rolling log hits 15% harder.', dmg: 1.15, max: 2 }] },
  { id: 'orbit',   was: 'runecrafter', tune: 0.78, twist: { cls: 'melee',  n: 'Earth runes',   text: 'rune hits slow enemies 20% for 1s', slow: 0.20, t: 1 }, cards: [{ n: 'Catalyse', text: 'Rune orbit hits 15% harder.', dmg: 1.15, max: 2 }] },
  { id: 'knives',  was: 'thief',       tune: 2.20, twist: { cls: 'ranged', n: 'Far throw',     text: 'knives use your Sweet spot (+25% on far targets)', reach: 150 }, cards: [{ n: 'Palm', keep: true, max: 3 }] },
  { id: 'darts',   was: 'slayer',      tune: 1.90, twist: { cls: 'ranged', n: 'Task master',   text: '+1 dart every 3rd volley while an elite or mini boss is in reach', extra: 1, every: 3 }, cards: [{ n: 'On task', keep: true, text: 'Slayer darts deal +20% more to your current assignment.', max: 2 }] },
  { id: 'snare',   was: 'hunter',      tune: 1.10, twist: { cls: 'ranged', n: 'Snare shot',    text: 'your arrows do +25% to snared enemies', vuln: 0.25, t: 2 }, cards: [{ n: 'Boxer', text: 'Bird snares hit 15% harder.', dmg: 1.15, max: 2 }] },
  { id: 'trail',   was: 'firemaker',   tune: 0.70, twist: { cls: 'magic',  n: 'Brushfire',     text: 'trail burns spread to 1 more enemy on death', spread: 1 }, cards: [{ n: 'Hotter fires', keep: true, text: 'Fire trail and other ground fires deal 25% more damage.', max: 2 }, { n: 'Firestarter', text: 'Fire trail hits 15% harder.', dmg: 1.15, max: 2 }] },
  { id: 'corpse',  was: 'necromancer', tune: 1.60, twist: { cls: 'magic',  n: 'Death splash',  text: 'enemies your splash kills leave a fresh corpse', corpse: 1 }, cards: [] },
  { id: 'ward',    was: 'priest',      tune: 1.00, twist: { cls: 'magic',  n: 'Holy splash',   text: 'splash +20% on enemies inside your ground', mul: 1.20 }, cards: [] },
  { id: 'thralls', was: 'necromancer', tune: 3.50, cards: [{ n: 'Dark apprentice', keep: true, max: 2 }] }
];

const ABIL_BY_ID = {};

function classVisible(k) { return k === 'melee' || k === 'ranged' || k === 'magic' || LS_Q.get('legacy') === '1'; }

function validateAbilities() {
  if (!Array.isArray(ABILITIES) || !CLASS_DEFS) throw new Error('ABILITIES is not a list');
  for (const k in ABIL_BY_ID) delete ABIL_BY_ID[k];
  const sigs = Object.keys(CLASS_DEFS).map(k => CLASS_DEFS[k].sig), cardFix = [];
  for (let i = ABILITIES.length - 1; i >= 0; i--) {
    const A = ABILITIES[i], D = A && ATK_DEFS[A.id];
    const bad = !A || !D || ABIL_BY_ID[A.id] || sigs.indexOf(A.id) >= 0 || !(A.tune > 0 && A.tune < 4) || !Array.isArray(A.cards);
    if (bad) { noteErr('state', 'ability dropped: ' + (A && A.id), 'abilities'); ABILITIES.splice(i, 1); continue; }
    A.cards = A.cards.filter(c => c && upgrades.some(u => u[0] === c.n) && (c.keep || (c.dmg > 1 && c.dmg < 2)));
    for (const c of A.cards) cardFix.push([A.id, c]);
    ABIL_BY_ID[A.id] = A;
  }
  for (const k in CLASS_DEFS) CLASS_DEFS[k].favoured = CLASS_DEFS[k].favoured.filter(id => ABIL_BY_ID[id]);
  // tagged cards: retag the old class card to 'abil:<id>' so it is only offered while you hold that ability
  for (const [id, c] of cardFix) {
    const u = upgrades.find(x => x[0] === c.n);
    u[3] = 'abil:' + id; if (c.text) u[1] = c.text; UPGRADE_MAX[c.n] = c.max || 2;
    if (!c.keep) { const n = c.n; u[1] = c.text; u[2] = p => { p.cardN = p.cardN || {}; p.cardN[n] = (p.cardN[n] || 0) + 1; }; } // effect = ability damage (abilMulFor)
  }
}

function abilOn() { return optOn('abilities'); }

function abilAwake() { return !!player && (player.stillT || 0) < EVO_STILL; }

function abilLive(a) { return !a || !a.abil || (abilOn() && abilAwake()); }

// a held ability works only while the system is on and you are moving
function abilHeld() { return ((player && player.atks) || []).filter(a => a.abil); }

function sigCount() { return ((player && player.atks) || []).filter(a => !a.abil).length; }

function abilSlots() { const l = (player && player.level) || 1; let n = 0; for (const lv of ABIL_SLOT_LEVELS) if (l >= lv) n++; return n; }

function abilTagOn(tag) { return typeof tag === 'string' && tag.indexOf('abil:') === 0 && abilOn() && !!atkOwned(tag.slice(5)); }

function abilFav(id, cls) { const C = CLASS_DEFS[cls || (player && player.style)]; return !!(C && C.favoured.indexOf(id) >= 0); }

function abilLast() { return (typeof save !== 'undefined' && save && Array.isArray(save.lastAbilities)) ? save.lastAbilities : []; }

function abilWeight(id) { const sp = player && player.m && player.m.abSpec; let w = abilFav(id) ? ABIL_FAV_W * (sp ? 3 : 1) : (sp ? 0.5 : 1); /* 0.19b2 Specialist */ if (abilLast().indexOf(id) >= 0) w *= ABIL_LAST_W; return w; }

function abilHash(k) { return mix32(Math.imul((runSeed | 0) + 13, 197) ^ mix32(((player && player.level) | 0) * 1009 + k * 7919 + 5171)) / 4294967296; }

// own hash: never touches a game RNG stream
function abilMulFor(id) { const A = ABIL_BY_ID[id]; if (!A) return 1; let m = A.tune; for (const c of A.cards) if (c.dmg) { const k = Math.min(cardPicks(c.n), c.max || 2); for (let i = 0; i < k; i++) m *= c.dmg; } return m; }

function abilTick(dt) { // refresh the per-source damage table (read by hurt()) a few times a second
  const P = player; P._abilT = (P._abilT || 0) - dt; if (P._abilT > 0 && P.abilMul) return;
  P._abilT = 0.25; const m = P.abilMul || (P.abilMul = {});
  for (const k in m) delete m[k];
  const pw = abilPow(); for (const a of abilHeld()) m[a.id] = abilMulFor(a.id) * pw;
  if (P._abilZz !== abilAwake()) { P._abilZz = abilAwake(); atkHudSig = ''; }
}

function abilChoose(skip, hk) { // weighted pick of one ability you don't hold (favoured x2, last run x0.6). 0.19b2: skip / hash key for Wide pick's second card
  const pool = ABILITIES.filter(A => !atkOwned(A.id) && A.id !== skip); if (!pool.length) return null;
  let tot = 0; const w = pool.map(A => { const x = abilWeight(A.id); tot += x; return x; });
  let r = abilHash(hk || 2) * tot; for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r < 0) return pool[i]; }
  return pool[pool.length - 1];
}

function abilCard(A) {
  const D = ATK_DEFS[A.id], fav = abilFav(A.id), k = abilHeld().length + 1;
  let tl = ''; try { tl = twistLine(A.id, player.style); } catch (e) { tl = ''; } // 0.19b
  const c = [D.icon + ' ' + D.n + (fav ? ' ★' : ''), 'New ability (slot ' + k + '/' + ABIL_SLOT_LEVELS.length + ')' + (fav ? ' · ★ favoured by your class' : '') + ' · ' + D.desc(0) + (tl ? '<br><span class="twl">' + tl + '</span>' : ''), p => abilAdd(A.id)];
  c.atk = A.id; c.atkNew = false; c.abilNew = true; return c;
}

function abilFullCard(picks) { // pitch 3.4: with full slots the ability offer turns into a rank-up for a held ability, or Spoils once all are maxed
  const held = abilHeld(); if (!held.length) return null;
  const inHand = new Set(picks.filter(u => u && u.atk).map(u => u.atk));
  const ready = held.filter(a => a.rank < ATK_MAX_RANK && atkRankReady(a) && !inHand.has(a.id));
  if (ready.length) {
    const a = ready[Math.floor(abilHash(3) * ready.length) % ready.length];
    const c = atkCards().find(x => x.atk === a.id && !x.atkNew); if (c) { c.abilFull = 'rank'; return c; }
    return null;
  }
  if (held.every(a => a.rank >= ATK_MAX_RANK)) {
    const a = held[Math.floor(abilHash(4) * held.length) % held.length], d = ATK_DEFS[a.id];
    const c = Math.max(5, Math.round((15 + elapsed / 6) * coinMul()));
    const sp = ['💰 Spoils', d.n + ' is maxed: take ' + c + ' coins instead.', p => addRunGold(c), undefined]; sp.abilFull = 'spoils'; return sp;
  }
  return null; // rank-up not ready yet (rank gate): no card this time
}

function abilInject(picks) { // level-up offer: 50% chance of one ability card; pity after 3 misses. Full slots -> rank-up / Spoils
  if (!player || !Array.isArray(picks) || !picks.length) return picks;
  if (abilSlots() <= 0) return picks;
  const open = abilSlots() - abilHeld().length;
  let st = player._abilOff;
  if (!st || st.lv !== player.level) { // decide once per level (re-asking the same level gives the same answer)
    const dry = player.abilDry || 0, show = dry >= ABIL_PITY || abilHash(1) < ABIL_CHANCE;
    let c = null, id = null;
    let c2 = null, id2 = null;
    if (show && open > 0) { const A = abilChoose(); if (A) { id = A.id; c = abilCard(A); if (player.m && player.m.abWide) { const B = abilChoose(A.id, 6); if (B) { id2 = B.id; c2 = abilCard(B); behN('widePick'); } } } } // 0.19b2 Wide pick
    else if (show) c = abilFullCard(picks);
    st = player._abilOff = { lv: player.level, id, card: c, id2, card2: c2 };
    player.abilDry = c ? 0 : (show && open <= 0 ? dry : dry + 1); player.abilSeen = (player.abilSeen || 0) + (c && id ? 1 : 0);
  }
  const c = st.card;
  if (!c || (st.id && atkOwned(st.id)) || (c.abilFull === 'rank' && !(atkOwned(c.atk) && atkRankReady(atkOwned(c.atk))))) return picks;
  if (picks.some(u => u === c || (u && c.atk && u.atk === c.atk))) return picks; // already in this hand
  const out = picks.slice();
  for (const i of [2, 1, 0]) if (i < out.length && out[i] && !out[i].atk && !out[i].evo && !out[i].fuse) { out[i] = c; return out; }
  if (out.length < 3) out.push(c); else out[2] = c;
  return out;
}

function abilInject2(picks) { // 0.19b2 Wide pick: the second ability goes in another stat-card slot of the same hand
  const st = player && player._abilOff; if (!st || !st.card2 || st.lv !== player.level || atkOwned(st.id2) || !Array.isArray(picks) || !picks.some(u => u === st.card)) return picks;
  if (picks.some(u => u === st.card2)) return picks;
  const out = picks.slice();
  for (const i of [1, 0, 2]) if (i < out.length && out[i] && !out[i].atk && !out[i].evo && !out[i].fuse && !out[i].pv) { out[i] = st.card2; return out; }
  return picks;
}

function abilAdd(id) {
  return optCall('abilities', () => {
    const A = ABIL_BY_ID[id]; if (!A || atkOwned(id) || abilHeld().length >= abilSlots()) return false;
    player.atks.push({ id, rank: 1, cd: 0.4, at: player.level, abil: true });
    if (id === 'darts' && !player.slayerTask && typeof rollSlayerTask === 'function') rollSlayerTask(); // the Slayer task runs while you hold darts
    player._abilT = 0; abilTick(0); atkHudSig = ''; foundMark('abil', id);
    floats.push({ x: player.x, y: player.y - 40, text: ATK_DEFS[id].icon + ' ' + ATK_DEFS[id].n, life: 1.3, vy: -28, color: '#9ff0e6' });
    return true;
  }, false);
}

// Thrall Summon: raise one thrall at a time up to the rank's count (no game RNG); hit damage is fixed at summon time
function castSummon(a, D) {
  const r = a.rank - 1;
  let mine = 0; for (const t of thralls) if (t.abil && t.hp > 0) mine++;
  if (mine >= D.count[r] || !atkNearest(player.x, player.y, D.near)) return false;
  const n = (player.abilRaised = (player.abilRaised || 0) + 1), k = THRALL_KINDS[n % THRALL_KINDS.length];
  const hp = Math.max(1, Math.round(k.hp * (1 + Math.max(0, elapsed - 60) / 180))), ang = (n * 2.4) % 6.283;
  thralls.push({ x: player.x + Math.cos(ang) * 22, y: player.y + Math.sin(ang) * 22, r: k.r, hp, maxHp: hp, speed: k.speed, dmg: k.dmg, col: k.col, name: k.name,
    life: D.life[r] + (player.thrallLifeCard || 0), atk: 0, kind: k.name, abil: true, hitDmg: atkDmg(D.mul[r], D.hitCd) });
  fxBurst('summon', player.x, player.y, 40); behN('summon');
  return true;
}

function abilEndRun() { // remember this run's abilities so the next run offers them a bit less (variety)
  if (!abilOn() || !player) return;
  save.lastAbilities = abilHeld().map(a => a.id).slice(0, ABIL_SLOT_LEVELS.length);
}

function abilBlurb(k) {
  const C = CLASS_DEFS[k]; if (!C || !abilOn()) return '';
  return '<br>🧩 Abilities: 2 slots (run levels 8 and 16) · favoured ' + C.favoured.map(id => ATK_DEFS[id].icon).join(' ');
}

/* ========== 0.19b CLASS RULES + FAVOURED TWISTS (pitch-0.19b.md §2; data tables + hooks, fail-safe) ========== */
// Each class rule changes how you move or where you stand, and only touches your main weapon (main attack / signature):
//   Melee  ⏩ Momentum    moving builds stacks; still drains them; dash +2; a hit costs 1 (max once per 0.5 s)
//   Ranged 🎯 Sweet spot  far arrows hit harder (naps after 2.5 s still); arrows at point-blank range hit softer. Nearest-first targeting kept.
//   Magic  💥 Crowd surge  splash hits harder the more enemies it catches (bound ones count double); naps after 2.5 s still
// Favoured twists: ABILITIES[].twist, only for the ability's favoured class (Thrall Summon has none).
// Fail-safe: optInit('rules') / optInit('twists') validate the tables; any runtime exception switches only that system off for the
// session (noteErr + ?debug=1 shows "OPT rules: off") and the game plays as 0.19a2. No hook uses an RNG stream.
const RULE_BUILD = { rules: true, twists: true };

const CLASS_RULES = {
  melee:  { kind: 'momentum', icon: '⏩', n: 'Momentum', line: 'keep moving to hit harder; getting hit costs a stack',
            max: 5, buildT: 0.5, drain: 2, dash: 2, hitCost: 1, hitCd: 0.5, per: 0.04, bashPer: 0.04 },
  ranged: { kind: 'sweet', icon: '🎯', n: 'Sweet spot', line: 'arrows hit far targets harder (+25%), point-blank ones softer (−20%)',
            far: 0.6, farMul: 1.25, close: 70, closeMul: 0.8, closeFrom: 300, nap: 2.5 },
  magic:  { kind: 'surge', icon: '💥', n: 'Crowd surge', line: 'splash hits harder the more it catches; bound enemies count double',
            per: 0.05, cap: 0.40, bindW: 2, nap: 2.5, from: 300 }
};

const RS = { mom: 0, splat: '', splashing: false, fails: 0, stats: { momHits: 0, dashes: 0, far: 0, close: 0, surge: 0, tw: {} } };

function validateRules() {
  for (const k of ['melee', 'ranged', 'magic']) { const R = CLASS_RULES[k]; if (!R || !R.kind || !R.line) throw new Error('CLASS_RULES.' + k + ' missing'); }
  const M = CLASS_RULES.melee, G = CLASS_RULES.ranged, C = CLASS_RULES.magic;
  if (!(M.max >= 1 && M.max <= 10 && M.buildT > 0 && M.drain >= 0 && M.per >= 0 && M.per <= 0.1 && M.bashPer >= 0 && M.bashPer <= 0.1)) throw new Error('momentum numbers');
  if (!(G.far > 0 && G.far < 1 && G.farMul >= 1 && G.farMul <= 1.6 && G.closeMul > 0 && G.closeMul <= 1 && G.close >= 0)) throw new Error('sweet spot numbers');
  if (!(C.per >= 0 && C.per <= 0.1 && C.cap >= 0 && C.cap <= 0.6 && C.bindW >= 1 && (C.from || 0) >= 0)) throw new Error('surge numbers');
  if (!(G.closeFrom >= 0)) throw new Error('sweet spot numbers');
}

function validateTwists() {
  for (const A of ABILITIES) { const t = A.twist; if (!t) continue;
    if (!t.n || !t.cls || !CLASS_DEFS[t.cls] || CLASS_DEFS[t.cls].favoured.indexOf(A.id) < 0) { noteErr('state', 'twist dropped: ' + A.id, 'twists'); A.twist = null; } }
}

function rulesLive() { return RULE_BUILD.rules && !!OPT.rules && OPT.rules.ok && !!player; }

function twistsLive() { return RULE_BUILD.twists && !!OPT.twists && OPT.twists.ok && !!player && abilOn(); }

function ruleFail(name, e) { RS.fails++; if (OPT[name]) { OPT[name].ok = false; OPT[name].err = String(e && e.message || e); } noteErr('other', e, name); atkHudSig = ''; }

function classRule() { return rulesLive() ? CLASS_RULES[player.style] || null : null; }

function ruleAwake(R) { return (player.stillT || 0) < (R.nap || EVO_STILL); }

// favoured twist of a held ability (null when not yours / not held / system off)
function twistOf(id) {
  if (!twistsLive()) return null;
  try { const A = ABIL_BY_ID[id], t = A && A.twist; if (!t || t.cls !== player.style) return null; const a = atkOwned(id); return a && a.abil ? t : null; }
  catch (e) { ruleFail('twists', e); return null; }
}

function twistNote(id) { const T = RS.stats.tw; T[id] = (T[id] || 0) + 1; }

// ---- Momentum (Melee)
function momK() { return Math.floor((player.mom || 0) + 1e-6); }

// whole stacks (epsilon: 10 x 0.05 s must make 1 stack)
function momStacks() { const R = classRule(); return R && R.kind === 'momentum' ? momK() : 0; }

function ruleTick(dt) {
  const R = classRule(); if (!R || R.kind !== 'momentum') return;
  try { const roll = player.m && player.m.tRoll, m = (player.mom || 0) + (player.moving ? dt / R.buildT : -(roll ? R.drain / 2 : R.drain) * dt); player.mom = m < 1e-6 ? 0 : Math.min(momMax(R), m); } // 0.19b2 Keep rolling
  catch (e) { ruleFail('rules', e); }
}

function ruleHit() { // you took damage: Momentum loses a stack (throttled)
  const R = classRule(); if (!R || R.kind !== 'momentum') return;
  try { if (elapsed - (player._momHitAt != null ? player._momHitAt : -99) < R.hitCd) return; player._momHitAt = elapsed;
    if ((player.mom || 0) > 0) { player.mom = Math.max(0, player.mom - R.hitCost); RS.stats.momHits++; } }
  catch (e) { ruleFail('rules', e); }
}

function momMax(R) { return R.max + (player.m && player.m.tRoll ? 1 : 0); }

// 0.19b2 Keep rolling: 5 -> 6
function ruleDash() { const R = classRule(); if (!R || R.kind !== 'momentum') return; try { player.mom = Math.min(momMax(R), (player.mom || 0) + R.dash); RS.stats.dashes++; } catch (e) { ruleFail('rules', e); } }

function ruleBashMul() { const R = classRule(); if (!R || R.kind !== 'momentum') return 1; const k = momK(); return k > 0 ? 1 + R.bashPer * k : 1; }

// ---- per-attack context (computed once per main attack; null when nothing applies)
function ruleCtx() {
  const R = classRule(), out = { R, mom: 1, sweet: null, surge: null, snare: null, ward: null, corpse: null };
  try {
    if (R && R.kind === 'momentum') { const k = momK(); if (k > 0) out.mom = 1 + R.per * k; }
    else if (R && R.kind === 'sweet') out.sweet = R;
    else if (R && R.kind === 'surge' && ruleAwake(R) && elapsed >= (R.from || 0)) out.surge = R;
    if (twistsLive() && abilAwake()) { out.snare = twistOf('snare'); out.ward = twistOf('ward'); out.corpse = twistOf('corpse'); }
  } catch (e) { ruleFail('rules', e); return null; }
  return (out.mom !== 1 || out.sweet || out.surge || out.snare || out.ward || out.corpse) ? out : null;
}

function sweetMul(R, e) { // 1 / farMul / closeMul for an arrow (or a Far-throw knife) hitting e; sets the hitsplat colour
  const d = Math.hypot(e.x - player.x, e.y - player.y);
  if (d > R.far * (player.range || 200) && ruleAwake(R)) { RS.splat = 'far'; RS.stats.far++; return R.farMul; }
  if (d < R.close && elapsed >= R.closeFrom) { RS.splat = 'close'; RS.stats.close++; return R.closeMul; }
  return 1;
}

function ruleArrowMul(X, e) { // main-attack hit multiplier (before crit)
  let m = X.mom;
  if (X.sweet) m *= sweetMul(X.sweet, e);
  if (X.snare && (e.snaredT || 0) > elapsed) { m *= 1 + X.snare.vuln; twistNote('snare'); }
  return m;
}

function inWard(o) { for (const z of atkZones) if (z.zk === 'ward' && z.life > 0 && Math.hypot(o.x - z.x, o.y - z.y) < z.r) return true; return false; }

function surgeMul(R, e, rad) { // splash bonus for this blast: +per for each enemy caught beyond the first; bound ones count double
  let n = 0;
  for (const o of enemies) if (o !== e && o.hp > 0 && dist(o, e) < rad) n += (o.bindT || 0) > elapsed ? R.bindW : 1;
  const per = (player.m && player.m.tSurgeMove && player.moving) ? 0.07 : R.per; // 0.19b2 Surge step (moving only; the surge itself naps after 2.5 s)
  const b = Math.min(R.cap, per * Math.max(0, n - 1)); if (b > 0) RS.stats.surge++;
  return 1 + b;
}

function ruleSplash(X, e, d, rad) { // magic splash with Crowd surge + Holy splash + Death splash (same loop as 0.19a2 when X is null)
  const base = player.splashMul || 0.48;
  if (!X) { for (const o of enemies) if (o !== e && o.hp > 0 && dist(o, e) < rad) hurt(o, Math.round(d * base), false); return; }
  let sm = 1;
  try { if (X.surge) sm = surgeMul(X.surge, e, rad); } catch (err) { ruleFail('rules', err); sm = 1; }
  RS.splashing = !!X.corpse;
  try {
    for (const o of enemies) {
      if (!(o !== e && o.hp > 0 && dist(o, e) < rad)) continue;
      let sd = Math.round(d * base);
      if (sm !== 1) sd = Math.round(sd * sm);
      if (X.ward && inWard(o)) { sd = Math.round(sd * X.ward.mul); twistNote('ward'); }
      hurt(o, sd, false);
    }
  } finally { RS.splashing = false; }
}

function ruleLine(R) { const f = R.kind === 'surge' ? R.from : R.kind === 'sweet' ? R.closeFrom : 0; return R.line + (f > 0 ? (R.kind === 'sweet' ? ' (softer from ' : ' (from ') + Math.floor(f / 60) + ':' + String(f % 60).padStart(2, '0') + ')' : ''); }

function ruleBlurb(k) { const R = CLASS_RULES[k]; if (!R || !RULE_BUILD.rules || !optOn('rules')) return ''; return '<br>' + R.icon + ' <b>' + R.n + ':</b> ' + ruleLine(R); }

function twistLine(id, cls) { // "★ Melee twist: Reel in · ..." (level-up card + pause menu); only for your class's favoured abilities
  if (!RULE_BUILD.twists || !optOn('twists')) return '';
  const A = ABIL_BY_ID[id], t = A && A.twist; if (!t || t.cls !== cls) return '';
  return '★ ' + ((CLASS_INFO[cls] || {}).name || cls) + ' twist: ' + t.n + ' · ' + t.text;
}

function rulePauseHtml() {
  const R = classRule(); if (!R) return '';
  let x = R.icon + ' <b>' + R.n + ':</b> ' + ruleLine(R);
  if (R.kind === 'momentum') x += ' · now ' + momK() + '/' + momMax(R);
  return '<div class="pausebag-e rule-line">' + x + '</div>';
}

function momHudHtml() {
  const R = classRule(); if (!R || R.kind !== 'momentum') return '';
  const k = momK(), mx = momMax(R); let h = '<div class="mompips" title="Momentum ' + k + '/' + mx + '">';
  for (let i = 0; i < mx; i++) h += '<span class="mp' + (i < k ? ' on' : '') + '"></span>';
  return h + '</div>';
}

function rulesDebug() { return { build: Object.assign({}, RULE_BUILD), opt: { rules: OPT.rules || null, twists: OPT.twists || null }, mom: player ? +(player.mom || 0).toFixed(2) : 0, stats: JSON.parse(JSON.stringify(RS.stats)), fails: RS.fails }; }

/* ========== 0.19b2: TREE SIDE HOOKS (fork sides that need code; capstones reuse the old capstone flags) ========== */
// All new power is while moving or naps after 2.5 s still (treeAwake); nothing heals outside healP(); no game RNG is used.
const TREE_ABIL_SRC = { trail: 1, ward: 1, corpse: 1 };

function treeAwake() { return (player.stillT || 0) < EVO_STILL; }

function treeMoving() { return !!player.moving || (player.stillT || 0) < 0.3; }

function treeHurt(e, d, dot, src) {
  const M = player.m, ab = !!(src && player.abilMul && player.abilMul[src]);
  if (M.tConc && (e.concT || 0) > elapsed && !dot) d = Math.round(d * (1 + 0.15));
  if (ab) {
    if (M.tCombo && !dot) { if ((e.swAt || -9) > elapsed - 1 && treeMoving()) { d = Math.round(d * (1 + 0.20)); behN('combo'); } e.abAt = elapsed; }
    if (M.tSharp && player.style === 'ranged' && !(src === 'knives' && twistOf('knives'))) { const R = classRule(); if (R && R.kind === 'sweet' && ruleAwake(R) && Math.hypot(e.x - player.x, e.y - player.y) > R.far * (player.range || 200)) { d = Math.round(d * 1.25); behN('sharp'); } }
    if (M.tConduit && TREE_ABIL_SRC[src]) { const R = classRule(); if (R && R.kind === 'surge' && ruleAwake(R) && elapsed >= (R.from || 0)) { const m = surgeMul(R, e, 60); if (m > 1) { d = Math.round(d * m); behN('conduit'); } } }
    if (M.rapidC && M.ra_ablC && !dot && e.hp > d) { e.venom = Math.min(3, (e.venom || 0) + 1); e.venomT = 4; e.venomDps = wDmg() * 0.20; e.venomTick = 0.5; behN('abilVenom'); }
  }
  if (src === 'cannon' && M.tCross) { if ((e.swAt || -9) > elapsed - 1 && treeAwake()) { d = Math.round(d * (1 + 0.20)); behN('cross'); } e.cnAt = elapsed; }
  return d;
}

function treeSwing(e, d) { // main-attack hit, before hurt()
  const M = player.m;
  if (M.tCombo && (e.abAt || -9) > elapsed - 1 && treeMoving()) { d = Math.round(d * (1 + 0.20)); behN('combo'); }
  if (M.tCross && (e.cnAt || -9) > elapsed - 1 && treeAwake()) { d = Math.round(d * (1 + 0.20)); behN('cross'); }
  if (M.tCombo || M.tCross) e.swAt = elapsed;
  return d;
}

function treeShatter(e) { // Shatter: a bound enemy that dies bursts (dot hits: no on-hit chains)
  e.shat = true; behN('shatter');
  const sd = Math.max(1, Math.round(wDmg() * 0.4));
  for (const o of enemies) if (o !== e && o.hp > 0 && !o.dead && dist(o, e) < 50) hurt(o, sd, false, true, 'bind');
  fxBurst('nova-ice', e.x, e.y, 50);
}

function treeDash() {
  const M = player.m;
  if (M.tQuick && elapsed >= (player.quickAt || 0)) { const z = atkZones.find(q => q.zk === 'cannon' && q.life > 0); if (z) { z.x = player.x; z.y = player.y; player.quickAt = elapsed + 8; behN('quick'); } }
  if (M.tSCharge && atkOwned('bash')) player.schT = 0.12; // the free bash fires where you land
}

function treeTick(dt) {
  const M = player.m;
  if (player.schT > 0) { player.schT -= dt; if (player.schT <= 0) { const a = atkOwned('bash'); if (a) { try { if (castPulse(a, atkDefOf(a))) behN('scharge'); } catch (e) {} } } }
  if (M.tDecoy) { player.decoyT = (player.decoyT || 0) - dt; if (player.decoyT <= 0) { const z = atkZones.find(q => q.zk === 'cannon' && q.life > 0); if (z) { decoys.push({ x: z.x, y: z.y, life: 1, r: 16, quiet: true, reach: 140 }); player.decoyT = 8; behN('decoy'); } else player.decoyT = 0.5; } }
}

function treeDebug(cls) { cls = cls || (player && player.style) || 'melee'; const t = save.tree[cls]; return { v: TREE_V, own: t.own.slice(), side: Object.assign({}, t.side || {}), cap: t.cap,
  ...((typeof TREE_BUY_SIDES !== 'undefined' && TREE_BUY_SIDES) ? { sidesOwn: JSON.parse(JSON.stringify(t.sidesOwn || {})), spent: treeSpent(cls), buySides: true } : {}), // 0.19e2
  m: player && player.m ? Object.keys(player.m).filter(k => player.m[k]) : [], beh: player && player.behN ? Object.assign({}, player.behN) : {} }; }

/* ========== 0.19b1 RUN PASSIVES, BATCH 1 (pitch-0.19b.md §2B; data table + hooks, fail-safe) ========== */
// Level-up cards that change how you play a run. Temporary (gone at run end), never in the tree, no new buttons.
// Offers: at most 1 per hand, as a 4th card next to the normal 3 (so skipping it = the exact 0.19b hand), PV_OFFER.chance per level-up
// (own hash: no game RNG stream moves); never next to an Evolve / Fuse card; a maxed passive isn't shown; none in the first 3 level-ups.
// Fail-safe: optInit('passives') validates the table; any runtime exception switches passives off for the session
// (noteErr + ?debug=1 "OPT passives: off"): totem stops scaling new spawns, XP x1, no bursts, no doubled hits, no tasks.
const PV_BUILD = { on: true };

const PV_OFFER = { chance: 0.25, from: 4, slot1: 0, extra: 1 };

// from = your level before the level-up (4 -> first offer on the 4th level-up)
const PASSIVES = [
  { id: 'contract', name: 'Slayer contract', icon: '📜', max: 1, fromLevel: 4,
    tasks: [ { kind: 0, name: 'Goblins', n: 30 }, { kind: 1, name: 'Skeletons', n: 24 }, { kind: 2, name: 'Hill giants', n: 14 }, { kind: 3, name: 'Elites', n: 6 }, { kind: 4, name: 'Cultists', n: 20 } ],
    scale: 1.7, gap: 45, hands: 5,
    text: r => 'Kill tasks (like 30 goblins) while on the move. Each one done = a free card pick (max 5/run).' },
  { id: 'totem', name: 'Cursed totem', icon: '💀', max: 3, fromLevel: 6, hp: 0.15, dmg: 0.10, xp: 0.25,
    text: r => 'Enemies +' + Math.round(0.15 * 100) + '% HP, +' + Math.round(0.10 * 100) + '% damage; you +' + Math.round(0.25 * 100) + '% XP. Stack ' + (r + 1) + '/3, can\'t be removed.' },
  { id: 'agility', name: 'Agility', icon: '🏃', max: 2, fromLevel: 4, need: [5, 4], dur: [1.5, 2], burst: 0.20, cap: 0.55, reset: 0.3,
    text: r => r === 0 ? 'Move nonstop for 5s: +' + Math.round(0.20 * 100) + '% speed for 1.5s (past the cap, max +' + Math.round(0.55 * 100) + '%).'
                       : 'Rank 2: burst every 4s, lasts 2s.' },
  { id: 'veng', name: 'Vengeance', icon: '⚡', max: 1, fromLevel: 4, mul: 2, cd: 3,
    text: r => 'After you get hit, your next main attack hits ×2 (one target, never a crit). Once per 3s; not while standing still.' }
];

/* ========== 0.19b3 CARD TIERS + LUCK PASSIVE (pitch-0.19b3-luck.md v3; data tables + hooks, fail-safe) ========== */
// Tiers: the 9 generic stat cards roll Common / Rare / Epic on an own hash (seed + run level + card name), so the offered cards and
// every game RNG stream stay exactly as 0.19b2. A tiered card is a copy whose apply sets TM, calls the original apply (pick counts,
// limits and Evolve/Fuse card requirements unchanged), then resets TM. Never tiered: attack / ability / Evolve / Fuse / passive /
// Spoils / Treasure / Eat a lobster, chest free cards and Slayer-contract reward hands. TIER_BUILD.on = false -> exactly 0.19b2.
// Luck: a PASSIVES row (max 3). f = rank / 3, D = 0 before 5:00 -> 1 at 30:00. It only moves thresholds (tier odds, loot tiers).
const TIER_BUILD = { on: true, force: '' };

const LUCK_BUILD = { on: true };

const TIERS = {
  common: { key: 'c', mul: 0.80, p: 0.85, label: 'COMMON' },
  rare:   { key: 'r', mul: 1.40, p: 0.125, label: '◆ RARE' },
  epic:   { key: 'e', mul: 2.40, p: 0.025, label: '◆◆ EPIC' }
};

const TIER_CARDS = { // base value -> card text (v = base x tier multiplier)
  'Keen edge':          { v: 22,  t: v => 'Increase weapon damage by ' + tierNum(v) + '%.' },
  'Quick hands':        { v: 16,  t: v => 'Attack ' + tierNum(v) + '% faster.' },
  'Stout constitution': { v: 13,  t: v => 'Gain ' + tierNum(v) + '% max health and heal the same.' },
  'Fleet-footed':       { v: 14,  t: v => 'Move ' + tierNum(v) + '% faster.' },
  'Long reach':         { v: 18,  t: v => 'Increase attack range by ' + tierNum(v) + '%.' },
  'Ring of wealth':     { v: 22,  t: v => 'Gain ' + tierNum(v) + '% more coins this run.' },
  'Thick skin':         { v: 12,  t: v => 'Take ' + tierNum(v) + '% less damage.' },
  'Bloodlust':          { v: 1.5, t: v => 'Regenerate ' + tierNum(v, 2) + ' HP per second (regen cap 4, slowing to 6).' },
  'Critical eye':       { v: 10,  t: v => '+' + tierNum(v) + '% crit chance.' }
};

const LUCK = { S: 0.35, K: 40, stepBase: 2, toRare: 0.65, early: 3, w: 1, cardMul: { common: 1, rare: 1.5, epic: 2 } };

const TIERS_ST = { fails: 0 };

function tierNum(v, d) { const q = Math.pow(10, d || 1); return String(Math.round(v * q + 1e-9) / q); }

function validateTiers() {
  let sum = 0, ev = 0; for (const k in TIERS) { const T = TIERS[k]; if (!(T.mul > 0 && T.mul <= 3 && T.p >= 0 && T.p <= 1)) throw new Error('TIERS row ' + k); sum += T.p; ev += T.p * T.mul; }
  if (Math.abs(sum - 1) > 1e-6) throw new Error('TIERS odds sum ' + sum);
  for (const n in TIER_CARDS) if (!upgrades.find(u => u[0] === n && !u[3])) throw new Error('TIER_CARDS ' + n);
  if (!(LUCK.S >= 0 && LUCK.S <= 1 && LUCK.K > 0 && LUCK.toRare >= 0 && LUCK.toRare <= 1 && LUCK.early >= 0 && LUCK.early <= 10)) throw new Error('LUCK numbers');
  TIERS_ST.ev = ev;
}

function tiersLive() { return TIER_BUILD.on && !!OPT.tiers && OPT.tiers.ok && !!player; }

function luckLive() { return LUCK_BUILD.on && pvLive() && !!OPT.tiers && OPT.tiers.ok; }

function luckPts() { if (!luckLive() || !player) return 0; const L = +player._luckPts || 0; return L > 0 && isFinite(L) ? L : 0; }

// luck points this run (no save field)
function luckCurve(L) { return L > 0 ? L / (L + LUCK.K) : 0; }

// slowing returns, no cap: 0 -> 1 but never reaches it
function luckStep(n) { return n + 2; }

// 0.19b4: pick n adds n+2 points (x card tier): 3, 4, 5, 6, ... (0.19b3 was n+4)
function pct1(x) { return String(Math.round(x * 1000) / 10); }

function luckFmt(v) { return String(Math.round(v * 10) / 10); }

function luckAdd(amt) { if (!player) return; const n = cardPicks('Luck'); const a = amt > 0 && isFinite(amt) ? amt : luckStep(n); player._luckPts = (+player._luckPts || 0) + a; }

function luckCard(R) { // 0.19b3: the Luck card rolls its own tier (same luck-improved odds, own hash) and shows +points
  const n = pvRank('luck') + 1, k = optOn('tiers') ? tierRoll('Luck') : 'common', pts = luckStep(n) * LUCK.cardMul[k], cur = luckPts();
  const e0 = pct1(tierOdds().epic), e1 = pct1(tierOddsAt(cur + pts).epic);
  const c = [R.icon + ' Luck +' + luckFmt(pts), '', p => pvTake('luck', pts)];
  c.pv = 'luck'; c.tier = k; c.tierText = 'Run passive · Luck ' + luckFmt(cur) + ' → ' + luckFmt(cur + pts) + '. Better level-up card tiers, starting now (Epic cards ' + e0 + '% → ' + e1 + '%). Never changes loot.'; c[1] = c.tierText;
  return c;
}

function tierOdds() { return tierOddsAt(luckPts()); }

function tierOddsAt(L) { // 0.19b4: Luck moves S x f(L) of the Common share up (65% to Rare / 35% to Epic); f = L/(L+K), never reaches 1
  const s = Math.min(TIERS.common.p, LUCK.S * luckCurve(L) * TIERS.common.p);
  return { common: TIERS.common.p - s, rare: TIERS.rare.p + LUCK.toRare * s, epic: TIERS.epic.p + (1 - LUCK.toRare) * s };
}

function tierNameHash(n) { let h = 2166136261; for (let i = 0; i < n.length; i++) { h ^= n.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

function tierHash(n) { return mix32(Math.imul((runSeed | 0) + 41, 613) ^ mix32(((player && player.level) | 0) * 3571 + (tierNameHash(n) % 100003) * 7 + 2399)) / 4294967296; }

// own hash: never touches a game RNG stream
function tierRoll(n) { // epic first, so Luck only ever upgrades the same roll
  if (TIER_BUILD.force && TIERS[TIER_BUILD.force]) return TIER_BUILD.force;
  const h = tierHash(n), o = tierOdds();
  if (player && (player.level | 0) <= LUCK.early) return h < o.epic ? 'common' : h < o.epic + o.rare ? 'rare' : 'common'; // 0.19b4: no Epic in the first 2 level-ups (a would-be Epic is Common; the Rare share is untouched)
  return h < o.epic ? 'epic' : h < o.epic + o.rare ? 'rare' : 'common';
}

function tierCard(u, k) {
  const T = TIERS[k], C = TIER_CARDS[u[0]], m = T.mul, base = u[2];
  const c = [u[0], C.t(C.v * m), p => { const t0 = TM; TM = m; try { return base(p); } finally { TM = t0; } }, u[3]];
  let txt = c[1]; const t0 = TM; TM = m; try { txt = capCardText(u, c[1]); } finally { TM = t0; }
  c.tier = k; c.tierMul = m; c.tierText = txt; c.baseCard = u;
  return c;
}

function tierPicks(picks) {
  if (!tiersLive() || !Array.isArray(picks)) return picks;
  try {
    const out = picks.map(u => (u && !u.atk && !u.abilNew && !u.abilFull && !u.evo && !u.fuse && !u.pv && !u.tier && !u[3] && TIER_CARDS[u[0]] && upgrades.includes(u)) ? tierCard(u, tierRoll(u[0])) : u);
    const st = player._tierN || (player._tierN = { offered: { common: 0, rare: 0, epic: 0 }, picked: { common: 0, rare: 0, epic: 0 }, lv: -1 });
    if (st.lv !== player.level) { st.lv = player.level; for (const u of out) if (u && u.tier && !u.pv) st.offered[u.tier]++; }
    return out;
  } catch (e) { tierFail(e); return picks; }
}

function tierPicked(u) { try { if (u && u.tier && !u.pv && player && player._tierN) player._tierN.picked[u.tier]++; } catch (e) {} }

function tierFail(e) { TIERS_ST.fails++; if (OPT.tiers) { OPT.tiers.ok = false; OPT.tiers.err = String(e && e.message || e); } TM = 1; noteErr('other', e, 'tiers'); }

function luckPill() { const L = luckPts(); return L > 0 ? '<div class="pill">🍀 Luck ' + luckFmt(L) + '</div>' : ''; }

function luckEndLine() {
  if (!player) return ''; const r = LUCK_BUILD.on ? cardPicks('Luck') : 0; if (r <= 0) return '';
  const e = player._tierN ? player._tierN.picked.epic : 0;
  return '🍀 Luck ' + luckFmt(+player._luckPts || 0) + ' (' + r + (r === 1 ? ' pick' : ' picks') + ') · Epic cards ' + e;
}

function tierDebug() { return { build: Object.assign({}, TIER_BUILD), luck: Object.assign({}, LUCK_BUILD), opt: OPT.tiers || null, ev: TIERS_ST.ev, fails: TIERS_ST.fails, odds: player ? tierOdds() : null, L: player ? luckPts() : 0, n: player && player._tierN ? JSON.parse(JSON.stringify(player._tierN)) : null, TM }; }

const PV_BY_ID = {};

const PVS = { fails: 0, stats: { offers: 0, taken: {}, tasks: 0, hands: 0, napKills: 0, bursts: 0, burstT: 0, vgCharge: 0, vgUse: 0, vgSkipCrit: 0, totemSpawns: 0 } };

function validatePassives() {
  const seen = {};
  for (const R of PASSIVES) {
    if (!R.id || !R.name || !R.icon || typeof R.text !== 'function' || seen[R.id]) throw new Error('PASSIVES row ' + R.id);
    if (!(R.max >= 1 && (R.max <= 5 || (R.id === 'luck' && R.max === Infinity)) && R.fromLevel >= 1)) throw new Error('PASSIVES limits ' + R.id); // 0.19b3: Luck has no max
    seen[R.id] = 1;
    if (UPGRADE_MAX[R.name] === undefined) UPGRADE_MAX[R.name] = R.max; // pick limits live in the shared table (maxed -> Spoils)
  }
  const C = PV_BY_ID.contract, T = PV_BY_ID.totem, A = PV_BY_ID.agility, V = PV_BY_ID.veng;
  if (!C || !(C.tasks.length >= 2 && C.gap >= 0 && C.hands >= 1 && C.hands <= 10)) throw new Error('contract numbers');
  if (!T || !(T.hp >= 0 && T.hp <= 0.5 && T.dmg >= 0 && T.dmg <= 0.5 && T.xp >= 0 && T.xp <= 1)) throw new Error('totem numbers');
  if (!A || !(A.burst > 0 && A.burst <= 0.4 && A.cap >= 0.40 && A.cap <= 0.7 && A.need.length >= A.max && A.dur.length >= A.max)) throw new Error('agility numbers');
  if (!V || !(V.mul >= 1 && V.mul <= 3 && V.cd >= 1)) throw new Error('vengeance numbers');
  if (!(PV_OFFER.chance >= 0 && PV_OFFER.chance <= 1)) throw new Error('offer numbers');
  const LU = PV_BY_ID.luck; if (LU && !(LU.max === Infinity && LU.fromLevel >= 1)) throw new Error('luck row'); // 0.19b3
}

function pvLive() { return PV_BUILD.on && !!OPT.passives && OPT.passives.ok && !!player; }

function pvFail(e) { PVS.fails++; if (OPT.passives) { OPT.passives.ok = false; OPT.passives.err = String(e && e.message || e); } noteErr('other', e, 'passives'); }

function pvSt() { let p = player.pv; if (!p) p = player.pv = { task: null, nextAt: 0, hands: 0, due: 0, lastHand: -1e9, flowT: 0, stopT: 0, burst: 0, vg: false, vgAt: -1e9 }; return p; }

function pvRank(id) { const R = PV_BY_ID[id]; return R ? cardPicks(R.name) : 0; }

function pvHas(id) { return pvLive() && pvRank(id) > 0; }

function pvNapping() { return (player.stillT || 0) >= EVO_STILL; }

function pvHash(k) { return mix32(Math.imul((runSeed | 0) + 29, 389) ^ mix32(((player && player.level) | 0) * 2741 + k * 6007 + 9973)) / 4294967296; }

// own hash: never touches a game RNG stream
// ---- level-up offers
function pvCard(R) {
  if (R.id === 'luck' && typeof luckCard === 'function') return luckCard(R); // 0.19b3 tiered Luck card
  const r = pvRank(R.id), lim = cardLimit(pvCardRow(R));
  if (r >= lim) { capMark('card:' + R.name); return spoilsCard(pvCardRow(R)); }
  const c = [R.icon + ' ' + R.name + (R.max > 1 ? ' (' + (r + 1) + '/' + R.max + ')' : ''), 'Run passive · ' + R.text(r), p => pvTake(R.id)];
  c.pv = R.id; return c;
}

function pvCardRow(R) { return [R.name, '', null, 'pv']; }

// the shape cardLimit()/spoilsCard() expect
function pvEligible() { const lv = ((player.level | 0) - 1); return PASSIVES.filter(R => lv >= R.fromLevel && (R.id !== 'luck' || optOn('tiers'))); }

// 0.19b3: no Luck card when the tiers/Luck table failed
function pvInject(picks) {
  if (!pvLive() || !Array.isArray(picks) || picks.length < 3) return picks;
  try {
    if (((player.level | 0) - 1) < PV_OFFER.from) return picks;
    if (PV_OFFER.extra) { if (picks.length !== 3 || picks.some(u => !u || u.evo || u.fuse || u.pv)) return picks; } // extra mode: a 4th card, never next to Evolve / Fuse
    else if (picks.some(u => !u || u.evo || u.fuse || u.abilFull || u.pv)) return picks; // abilities / Evolve / Fuse keep their slots
    let slot = PV_OFFER.extra ? 3 : 2;
    if (PV_OFFER.extra) {} else // generic slot (a class card sitting there stays)
    if (picks[2].atk) { // the attack / rank-up card keeps the generic slot; PV_OFFER.slot1 lets the passive take the 2nd class card instead
      if (!PV_OFFER.slot1 || picks[1].atk || picks[0].atk) return picks; slot = 1;
    } else if (picks.some(u => u.atk) || picks[2][3]) return picks;
    let st = player._pvOff;
    if (!st || st.lv !== player.level) { // decide once per level
      let id = null;
      if (pvHash(1) < PV_OFFER.chance) {
        const el = pvEligible(); const open = el.filter(R => pvRank(R.id) < R.max);
        const pool = open.length ? open : (PV_OFFER.extra ? [] : el); // extra mode: no Spoils filler card
        if (pool.length) id = pvPickW(pool, pvHash(2)); // 0.19b3: LUCK.w weights Luck (1 = uniform, exactly the 0.19b1 pick)
      }
      st = player._pvOff = { lv: player.level, id };
      if (id) PVS.stats.offers++;
    }
    if (!st.id) return picks;
    if (PV_OFFER.extra && pvRank(st.id) >= PV_BY_ID[st.id].max) return picks; // extra mode: a maxed passive just isn't shown
    const out = picks.slice(); out[slot] = pvCard(PV_BY_ID[st.id]); return out;
  } catch (e) { pvFail(e); return picks; }
}

function pvPickW(pool, h) {
  const w = R => (R.id === 'luck' && typeof LUCK !== 'undefined') ? LUCK.w : 1;
  if (pool.every(R => w(R) === 1)) return pool[Math.floor(h * pool.length) % pool.length].id;
  const tot = pool.reduce((a, R) => a + w(R), 0); let x = h * tot; for (const R of pool) { x -= w(R); if (x < 0) return R.id; } return pool[pool.length - 1].id;
}

function pvTake(id, amt) {
  try {
    const R = PV_BY_ID[id]; if (!R || !pvLive() || pvRank(id) >= R.max) return; // pick limit (the offer already turns a maxed one into Spoils)
    player.cardN = player.cardN || {}; player.cardN[R.name] = (player.cardN[R.name] || 0) + 1;
    PVS.stats.taken[id] = (PVS.stats.taken[id] || 0) + 1;
    if (id === 'luck') luckAdd(amt); // 0.19b3: escalating luck points
    const p = pvSt();
    if (id === 'contract' && !pvShared()) pvNewTask();
    floats.push({ x: player.x, y: player.y - 40, text: R.icon + ' ' + R.name, life: 1.3, vy: -28, color: '#e0c8ff' });
  } catch (e) { pvFail(e); }
}

// ---- 📜 Slayer contract
function pvShared() { return !!(player.slayerTask && (player.style === 'slayer' || atkOwned('darts'))); }

// one shared task with the darts task
function pvNewTask() {
  const C = PV_BY_ID.contract, p = pvSt(); if (p.hands + p.due >= C.hands) { p.task = null; return; }
  let i = Math.floor(pvHash(100 + p.hands * 7 + PVS.stats.tasks) * C.tasks.length) % C.tasks.length;
  if (p.lastKind != null && C.tasks[i].kind === p.lastKind) i = (i + 1) % C.tasks.length;
  const T = C.tasks[i]; p.task = { kind: T.kind, name: T.name, need: T.n, have: 0 }; p.lastKind = T.kind; PVS.stats.tasks++;
  floats.push({ x: player.x, y: player.y - 28, text: '📜 ' + T.name + ' ×' + T.n, life: 1.2, vy: -30, color: '#c8b070' });
}

function pvTaskMatch(T, e) { return !!(T && e && (e.kind === T.kind || (T.kind === 3 && e.elite))); }

function pvDartsBlocked() { return pvHas('contract') && pvNapping(); }

// with a contract, the shared task only counts moving kills
function pvKill(e) {
  if (!pvHas('contract')) return;
  try {
    if (pvShared()) return; // counted by onSlayerKill
    const p = pvSt(), C = PV_BY_ID.contract;
    if (!p.task || !pvTaskMatch(p.task, e)) return;
    if (pvNapping()) { PVS.stats.napKills++; return; }
    if (++p.task.have >= p.task.need) { p.task = null; pvPay(); p.nextAt = elapsed + C.gap; }
  } catch (err) { pvFail(err); }
}

function pvPay() { const p = pvSt(), C = PV_BY_ID.contract; if (p.hands + p.due >= C.hands) return false; p.due++; p.lastHand = elapsed;
  floats.push({ x: player.x, y: player.y - 30, text: '📜 Contract done: free card', life: 1.2, vy: -32, color: '#c8e080' }); return true; }

function pvSharedDone() { // the darts task finished while you hold a contract: pays a hand if the 45 s gap has passed
  if (!pvHas('contract')) return;
  try { const p = pvSt(), C = PV_BY_ID.contract; if (elapsed - p.lastHand >= C.gap) pvPay(); } catch (e) { pvFail(e); }
}

function pvRewardDue() { if (!pvLive()) return false; const p = player.pv; return !!(p && p.due > 0); }

function pvRewardPicks() { // a free hand: 3 normal cards (caps + pick limits apply); never ability / Evolve / Fuse / passive cards
  const p = pvSt(); p.due = Math.max(0, p.due - 1); p.hands++; PVS.stats.hands++;
  return pickUpgradesBase();
}

// ---- 💀 Cursed totem
function pvTotemScale(e) {
  if (!e || e.mini || e.boss || e.penance || !pvLive()) return;
  try { const k = pvRank('totem'); if (k <= 0) return; const T = PV_BY_ID.totem;
    const hm = 1 + T.hp * k, dm = 1 + T.dmg * k;
    e.hp = e.maxHp = Math.max(1, Math.round(e.maxHp * hm)); e.damage = e.damage * dm; e.dmg = Math.max(1, Math.round(e.dmg * dm)); e.totem = k; PVS.stats.totemSpawns++;
  } catch (err) { pvFail(err); }
}

function pvXpMul() { if (!pvLive()) return 1; const k = pvRank('totem'); return k > 0 ? 1 + PV_BY_ID.totem.xp * k : 1; }

// ---- 🏃 Agility + per-frame tick
function pvTick(dt) {
  if (!pvLive()) return;
  try {
    const p = pvSt();
    const a = pvRank('agility');
    if (a > 0) {
      const A = PV_BY_ID.agility, r = Math.min(a, A.max) - 1;
      if (p.burst > 0) { p.burst = Math.max(0, p.burst - dt); PVS.stats.burstT += dt; }
      if (player.moving) { p.stopT = 0; if (p.burst <= 0) p.flowT += dt; }
      else { p.stopT += dt; if (p.stopT > A.reset) p.flowT = 0; }
      if (p.flowT >= A.need[r] && p.burst <= 0) { p.flowT = 0; p.burst = A.dur[r]; PVS.stats.bursts++; }
    }
    if (pvRank('contract') > 0 && !pvShared() && !p.task && elapsed >= p.nextAt) pvNewTask();
  } catch (e) { pvFail(e); }
}

function pvSpeed(spd) { // Agility burst: +burst of base speed, total never past +cap (and never stacks with itself)
  if (!pvLive()) return spd;
  const p = player.pv; if (!p || !(p.burst > 0)) return spd;
  const A = PV_BY_ID.agility, base = player.baseSpeed || 185, top = base * (1 + A.cap);
  return spd >= top ? spd : Math.min(top, spd + base * A.burst);
}

// ---- ⚡ Vengeance
function pvHit() {
  if (!pvHas('veng')) return;
  try { const p = pvSt(), V = PV_BY_ID.veng;
    if (p.vg || pvNapping() || elapsed - p.vgAt < V.cd) return;
    p.vg = true; p.vgAt = elapsed; PVS.stats.vgCharge++;
  } catch (e) { pvFail(e); }
}

function pvVengMul(isCrit) { // called for the first target of a main attack; returns the multiplier and spends the charge
  if (!pvLive()) return 1; const p = player.pv; if (!p || !p.vg) return 1;
  if (isCrit) { PVS.stats.vgSkipCrit++; return 1; } // never on top of a crit: the charge waits for a normal hit
  p.vg = false; PVS.stats.vgUse++; return PV_BY_ID.veng.mul;
}

// ---- UI
function pvPills() {
  if (!pvLive()) return '';
  const p = player.pv; let h = '';
  const k = pvRank('totem'); if (k > 0) h += '<div class="pill pvtot" title="Cursed totem ' + k + '/' + PV_BY_ID.totem.max + '">' + '💀'.repeat(k) + '</div>';
  if (p && pvRank('contract') > 0 && !pvShared()) {
    const C = PV_BY_ID.contract;
    if (p.task) h += '<div class="pill">📜 ' + p.task.name + ' ' + p.task.have + '/' + p.task.need + (pvNapping() ? ' 💤' : '') + '</div>';
    else if (p.hands + p.due < C.hands) h += '<div class="pill">📜 ' + Math.max(0, Math.ceil(p.nextAt - elapsed)) + 's</div>';
  }
  if (p && p.burst > 0) h += '<div class="pill">🏃 ' + p.burst.toFixed(1) + 's</div>';
  if (p && p.vg) h += '<div class="pill">⚡ Vengeance</div>';
  h += luckPill(); // 0.19b3
  return h;
}

function pvDartsTag() { if (!pvHas('contract')) return ''; const p = pvSt(); return ' · 🎁' + (p.hands + p.due) + '/' + PV_BY_ID.contract.hands + (pvNapping() ? ' 💤' : ''); }

function pvPauseHtml() {
  if (!pvLive()) return '';
  let h = '';
  for (const R of PASSIVES) { const r = pvRank(R.id); if (r <= 0) continue;
    let x = R.icon + ' <b>' + R.name + (R.max > 1 ? ' ' + r + '/' + R.max : '') + ':</b> ';
    if (R.id === 'contract') { const p = pvSt(); x += 'free card picks ' + (p.hands + p.due) + '/' + R.hands + ' (moving kills only)'; }
    else if (R.id === 'totem') x += 'enemies +' + Math.round(R.hp * r * 100) + '% HP, +' + Math.round(R.dmg * r * 100) + '% damage; you +' + Math.round(R.xp * r * 100) + '% XP';
    else if (R.id === 'agility') x += 'burst +' + Math.round(R.burst * 100) + '% speed every ' + R.need[r - 1] + 's of nonstop moving';
    else if (R.id === 'luck') x = R.icon + ' <b>Luck ' + luckFmt(luckPts()) + ':</b> Epic cards ' + pct1(tierOdds().epic) + '%, Rare ' + pct1(tierOdds().rare) + '% (level-up cards only)'; // 0.19b4
    else x += 'next main hit after a hit ×' + R.mul + ' (once per ' + R.cd + 's)';
    h += '<div class="pausebag-e pv-line">' + x + '</div>'; }
  return h;
}

function pvDebug() { return { build: Object.assign({}, PV_BUILD), opt: OPT.passives || null, ranks: PASSIVES.reduce((o, R) => (o[R.id] = player ? pvRank(R.id) : 0, o), {}), st: player && player.pv ? JSON.parse(JSON.stringify(player.pv)) : null, stats: JSON.parse(JSON.stringify(PVS.stats)), fails: PVS.fails }; }

// ---- evolutions for any held attack (signature or ability)
function evoFor(a) { if (!a) return null; return EVOLUTIONS.find(E => E.from === a.id && (E.ability ? (!!a.abil && abilOn()) : E.cls === player.style)) || null; }

function evoCount() { return ((player && player.atks) || []).filter(a => a.evo).length; }

function evoReqList(E) { // the second evolution of a run needs run level EVO_SECOND_LEVEL
  const a = atkOwned(E.from);
  if (evoCount() >= 1 && !(a && a.evo)) return E.req.filter(r => r.t !== 'level').concat([{ t: 'level', min: EVO_SECOND_LEVEL }]);
  return E.req;
}

function atkHudCell(a) {
  const d = ATK_DEFS[a.id]; let pips = '';
  for (let k = 0; k < ATK_MAX_RANK; k++) pips += '<span class="pip' + (k < a.rank ? ' on' : '') + '"></span>';
  const dv = (a.evo && EVO_DEF[a.evo]) || d, zz = a.abil && !abilLive(a);
  return '<div class="atks own' + (a.evo ? ' evo' : '') + (a.abil ? ' abil' : '') + (zz ? ' zz' : '') + '" title="' + dv.n + ' rank ' + a.rank + '">' + dv.icon + '<span class="pips">' + pips + '</span>' +
    (zz && !a.evo ? '<span class="evp zz">💤</span>' : evoHudBadge(a)) + '</div>';
}

function abilDebug() {
  return { opt: OPT.abilities ? Object.assign({}, OPT.abilities) : null, held: player ? abilHeld().map(a => a.id + ' r' + a.rank) : [], slots: player ? abilSlots() : 0,
    dry: player ? player.abilDry || 0 : 0, mul: player && player.abilMul ? Object.assign({}, player.abilMul) : {}, last: abilLast().slice(), abilities: ABILITIES.map(A => A.id) };
}

// show the ability line on the first menu

function atkTargetsInRange(R) {
  const out = [];
  for (const e of enemies) if (e.hp > 0 && !e.dead && dist(e, player) < R) out.push(e);
  return out;
}

function atkNearest(x, y, R, skip) {
  let best = null, bd = R;
  for (const e of enemies) {
    if (e.hp <= 0 || e.dead || (skip && skip.indexOf(e) >= 0)) continue;
    const d = Math.hypot(e.x - x, e.y - y);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

function atkRange() { return Math.max(180, Math.min(0.48 * Math.min(W, H) + 40, (player.range || 160) + 40)); }

function atkCritDmg(d) { const c = rng() < critNow(); return [c ? Math.round(d * critMulNow()) : d, c]; }

// 0.18c2 caps
function atkPush(e, ux, uy, d) { if (!e || e.boss || e.hp <= 0) return; if (e.kbMul !== undefined) d *= e.kbMul; else if (e.mini) d *= 0.3; if (WEARY_KB) { const wc = wearyCut(); if (wc > 0) d *= 1 - wc; } /* 0.18c Weary: weaker knockback while standing still */ e.x += ux * d; e.y += uy * d; }

function atkRoot(e, t) { if (!e || e.boss) return; e.root = Math.max(e.root || 0, e.mini ? t * 0.5 : t); }

function atkHit(e, dmg, src) { const [d, c] = atkCritDmg(dmg); hurt(e, d, c, false, src); return c; }

// ---- bounce (old axe engine): homing projectiles that hop to the next enemy
function bounceTarget(D, skip, R) {
  if (D.prio) { // Slayer darts: mini boss > boss > elite > task > nearest
    let best = null, bs = -Infinity; // 0.18b fix: was -1, so plain enemies (score -distance) were never picked
    for (const e of enemies) {
      if (e.hp <= 0 || e.dead || skip.indexOf(e) >= 0) continue;
      const d = Math.hypot(e.x - player.x, e.y - player.y); if (d > R) continue;
      const s = (e.mini ? 4 : e.boss ? 3 : e.elite ? 2 : (typeof isTaskEnemy === 'function' && isTaskEnemy(e)) ? 1 : 0) * 1000 - d;
      if (s > bs) { bs = s; best = e; }
    }
    return best;
  }
  return atkNearest(player.x, player.y, R, skip);
}

function castBounce(a, D) {
  const tw = RULE_BUILD.twists && (D.id === 'knives' || D.id === 'darts') ? twistOf(D.id) : null; // 0.19b Far throw / Task master
  const r = a.rank - 1, R = (tw && tw.reach && D.reach ? Math.max(D.reach, tw.reach) : D.reach) || (atkRange() + (D.prio ? 60 : 0));
  let n = (D.count ? D.count[r] : 1); const dmg = atkDmg(D.mul[r], D.cd[r]);
  if (tw && tw.extra && ((a.twVol = (a.twVol || 0) + 1) % (tw.every || 1)) === 0) { for (const e of enemies) if (e.hp > 0 && !e.dead && (e.elite || e.mini) && Math.hypot(e.x - player.x, e.y - player.y) < R) { n += tw.extra; twistNote('darts'); break; } }
  const sweetR = tw && tw.reach ? CLASS_RULES.ranged : null;
  const taken = []; let any = false;
  for (let k = 0; k < n; k++) {
    if (atkAxes.length >= AXE_CAP) break;
    let t = bounceTarget(D, taken, R);
    if (!t) { if (!taken.length) break; t = taken[k % taken.length]; }
    taken.push(t);
    const o = atkPool.axes.pop() || {};
    o.x = player.x; o.y = player.y; o.t = t; o.hitList = []; o.hitsLeft = D.hits[r]; o.id = D.id; o.bk = D.bk;
    o.dmg = dmg; o.life = 2.4; o.spin = 0; o.fade = 0; o.speed = D.speed || 520;
    o.twSweet = !!(sweetR && rulesLive() && player.style === 'ranged'); // 0.19b Far throw: knives use the Sweet spot
    o.dmg0 = dmg; o.beh = D.beh || null; o.chain = (D.beh && D.beh.chain) || 0; o.chainMul = D.beh ? D.beh.chainMul : 0; o.chainR = D.beh ? D.beh.chainR : 0; // 0.18d
    atkAxes.push(o); any = true;
  }
  return any;
}

function cannonShot(z) { // a cannon fires a 1-hit bounce projectile from its own spot
  if (atkAxes.length >= AXE_CAP) return;
  const t = atkNearest(z.x, z.y, z.reach);
  if (!t) return;
  const o = atkPool.axes.pop() || {};
  o.x = z.x; o.y = z.y; o.t = t; o.hitList = []; o.hitsLeft = 1; o.id = 'cannon'; o.bk = 'ball';
  o.dmg = z.dmg; o.life = 1.6; o.spin = 0; o.fade = 0; o.speed = 620; o.beh = null; o.chain = 0; // 0.18d: pooled objects must not keep knife flags
  atkAxes.push(o);
  z.aim = Math.atan2(t.y - z.y, t.x - z.x);
}

// ---- lob (old chinchompa engine): arcs to a spot, then a blast (Bind roots; Corpse bursts where things died)
function chinTargets(count, rad) {
  const pool = atkTargetsInRange(atkRange() + 40).sort((p, q) => dist(p, player) - dist(q, player)).slice(0, 16);
  const picks = [];
  for (let k = 0; k < count && pool.length; k++) {
    let best = null, bn = -1;
    for (const e of pool) {
      if (picks.some(p => Math.hypot(p.x - e.x, p.y - e.y) < rad)) continue;
      let n = 0;
      for (const o of pool) if (Math.hypot(o.x - e.x, o.y - e.y) < rad) n++;
      if (n > bn) { bn = n; best = e; }
    }
    if (!best) break;
    picks.push({ x: best.x, y: best.y });
  }
  return picks;
}

function castLob(a, D) {
  const r = a.rank - 1;
  let targets;
  if (D.lk === 'corpse') {
    atkCorpses = atkCorpses.filter(c => elapsed - c.t < (player.fusion ? optCall('fusion', () => fusBeh('corpseLife') || 1.5, 1.5) : 1.5)); // 0.18d Soulreaper Sceptre
    targets = atkCorpses.splice(0, D.count[r] + (player.fusion ? optCall('fusion', () => fusBeh('corpseExtra') || 0, 0) : 0)); // 0.18d Soulreaper Sceptre
  } else targets = chinTargets(D.count[r], D.lk === 'bind' && player.m.tWideBind ? D.rad[r] * 1.2 : D.rad[r]); // 0.19b2 Wide bind
  if (!targets.length) return false;
  if (D.lk === 'corpse' && targets.length > D.count[r]) behN('corpseExtra');
  if (D.beh && D.beh.raise) optCall('evolve', () => evoCorpseCast(D, targets.length), 0); // 0.18d Soul Harvest
  const dmg = atkDmg(D.mul[r], D.cd[r]);
  for (const t of targets) {
    if (atkChins.length >= CHIN_CAP) break;
    const o = atkPool.chins.pop() || {};
    const fromHere = D.lk === 'corpse';
    o.sx = fromHere ? t.x : player.x; o.sy = fromHere ? t.y : player.y; o.tx = t.x; o.ty = t.y; o.t = 0; o.T = fromHere ? 0.25 : 0.6;
    o.rad = D.lk === 'bind' && player.m.tWideBind ? Math.round(D.rad[r] * 1.2) : D.rad[r]; o.dmg = dmg; o.id = D.id; o.lk = D.lk; o.root = D.root ? D.root[r] : 0; o.beh = D.beh || null; // 0.18d
    o.spread = (D.lk === 'corpse' && player.fusion) ? optCall('fusion', () => fusBeh('corpseSpread') || 0, 0) : 0;
    atkChins.push(o);
  }
  return true;
}

function atkNoteKill(e) { // Necromancer corpses: a kill near a living thrall (or near you) leaves a fresh corpse
  if (!atkOwned('corpse') || !e || e.boss) return;
  const D = ATK_DEFS.corpse;
  const ca = atkOwned('corpse'), near = (ca && ca.abil) ? Math.max(D.near, Math.min(220, (player.range || 0) * 0.9)) : D.near; // 0.19a
  let ok = Math.hypot(e.x - player.x, e.y - player.y) < near;
  if (!ok && RS.splashing) { ok = true; twistNote('corpse'); } // 0.19b Death splash
  if (!ok && typeof thralls !== 'undefined') for (const th of thralls) if (th.hp > 0 && Math.hypot(e.x - th.x, e.y - th.y) < D.near) { ok = true; break; }
  if (!ok) return;
  if (atkCorpses.length >= 8) atkCorpses.shift();
  atkCorpses.push({ x: e.x, y: e.y, t: elapsed });
}

// ---- pulse (old aura engine): Shield bash cone toward the nearest enemy, with knockback
function castPulse(a, D) {
  const r = a.rank - 1, bm = RULE_BUILD.rules ? ruleBashMul() : 1, R = bm !== 1 ? D.rad[r] * bm : D.rad[r]; // 0.19b Momentum: bigger bash
  const t = atkNearest(player.x, player.y, R + 20);
  if (!t) return false;
  const ang = Math.atan2(t.y - player.y, t.x - player.x);
  const dmg = atkDmg(D.mul[r], D.cd[r]), kb = 1 - plantKb() * plantedK(); // 0.18b Planted: knockback -PLANT_KB (0.18c: eased by Fortitude)
  const fx = player.fusion ? optCall('fusion', () => [fusMod('bashKb', 1), fusBeh('stopArc') || 0], [1, 0]) : [1, 0]; let nHit = 0; // 0.18d fusions
  const M2 = player.m || {}, arc = M2.tWall ? D.arc + 0.436 : D.arc, wkb = M2.tWall ? 1.3 : 1, conc = M2.tConc ? 0.6 : 0; // 0.19b2 Shield wall / Concussive bash
  for (const e of enemies) {
    if (e.hp <= 0 || e.dead) continue;
    const dx = e.x - player.x, dy = e.y - player.y, d = Math.hypot(dx, dy) || 1;
    if (d > R + (e.r || 0) * 0.5) continue;
    let da = Math.atan2(dy, dx) - ang; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283;
    if (Math.abs(da) > arc && d > 24) continue;
    atkHit(e, dmg, D.id);
    atkPush(e, dx / d, dy / d, D.kb[r] * kb * fx[0] * wkb); nHit++;
    if (conc && !e.boss && e.hp > 0) { atkRoot(e, conc); e.concT = elapsed + 2; behN('conc'); } // 0.19b2 Concussive bash
    if (fx[1]) { atkRoot(e, fx[1]); behN('stopArc'); }
  }
  player.bashFx = { a: ang, r: R, t: 0.22, arc };
  if (fx[0] !== 1 && nHit) behN('bashKb');
  if (D.beh) optCall('evolve', () => evoPulseAfter(D, r, ang, dmg, kb * fx[0], nHit), 0); // 0.18d Dragonfire Shield
  player.auraFlash = 0.22;
  return true;
}

// ---- zone: ground patches with a lifetime (cannon, ward, trail, snare)
function addZone(D, r, x, y) {
  const mine = atkZones.filter(z => z.id === D.id);
  const max = Array.isArray(D.max) ? D.max[r] : D.max;
  if (mine.length >= max) { const old = mine[0]; atkZones.splice(atkZones.indexOf(old), 1); atkPool.zones.push(old); }
  if (atkZones.length >= ZONE_CAP) atkPool.zones.push(atkZones.shift());
  const z = atkPool.zones.pop() || {};
  z.id = D.id; z.zk = D.zk; z.x = x; z.y = y; z.r = D.rad ? D.rad[r] : 22; z.life = z.max = D.life[r]; z.tt = 0; z.armed = true; z.aim = 0;
  z.tick = D.tick || 0; z.reach = D.reach || 0;
  z.dmg = D.zk === 'cannon' ? atkDmg(D.mul[r], D.fire[r]) : D.zk === 'snare' ? atkDmg(D.mul[r], D.cd[r]) : atkDmg(D.mul[r], D.tick);
  if (D.zk === 'trail') { const fm = (player.fireDpsMul || 1) * (player.itemFireDps || 1); z.dmg = Math.max(1, Math.round(z.dmg * fm)); z.burnDps = mainDps() * D.burnMul[r] * fm; player._trailBurn = z.burnDps; } // 0.17a: the trail grows with Firemaker fire upgrades
  z.fire = D.fire ? D.fire[r] : 0; z.heal = D.heal ? D.heal[r] : 0;
  if (D.zk === 'cannon' && player.m.tHeavy) { z.fire *= 1.25; z.dmg = Math.round(z.dmg * 1.6); } /* 0.19b2 Heavy shot: 25% slower, +60% per hit */  z.root = D.root ? D.root[r] : 0; z.blast = D.blast || 0;
  z.beh = D.beh || null; z.trig = false; z.nova = null; z.aim2 = 0; // 0.18d
  atkZones.push(z);
  return z;
}

function castZone(a, D) {
  const r = a.rank - 1;
  if (D.zk === 'trail') { // only while moving, at least 18px from the last segment
    const p = player.trailAt;
    if (p && Math.hypot(player.x - p.x, player.y - p.y) < 18) return false;
    player.trailAt = { x: player.x, y: player.y };
    addZone(D, r, player.x, player.y); return true;
  }
  if (D.zk === 'cannon' && !atkNearest(player.x, player.y, D.reach + 60)) return false;
  addZone(D, r, player.x, player.y);
  return true;
}

function atkIgnite(e, dps) { // 0.17b Fire trail: its own burn channel (stacks with class burns); ticks count as 'trail'
  if (!e || e.hp <= 0 || !(dps > 0)) return;
  e.tburnDps = Math.max((e.tburn || 0) > 0 ? (e.tburnDps || 0) : 0, dps); e.tburn = Math.max(e.tburn || 0, ATK_DEFS.trail.burn);
  if (!(e.tburnTick > 0)) e.tburnTick = 0.5;
}

function atkTrailSpread(e) { // a trail-burning enemy that dies passes its burn to up to 2 neighbours
  if (!e || !atkOwned('trail')) return;
  const dps = (e.tburn || 0) > 0 ? e.tburnDps : ((e.burn || 0) > 0 ? (player._trailBurn || 0) : 0); if (!(dps > 0)) return; // 0.17b: your own fires feed the trail
  const D = ATK_DEFS.trail; let n = 0; const tw = RULE_BUILD.twists ? twistOf('trail') : null, lim = D.spread + (tw && tw.spread ? tw.spread : 0); // 0.19b Brushfire
  for (const o of enemies) { if (n >= lim) break; if (o === e || o.hp <= 0 || o.dead || (o.tburn || 0) > 0) continue; if (Math.hypot(o.x - e.x, o.y - e.y) > D.spreadR) continue; atkIgnite(o, dps); n++; if (n > D.spread) twistNote('trail'); window.__tspreads = (window.__tspreads || 0) + 1; }
}

function updateZones(dt) {
  for (let i = atkZones.length - 1; i >= 0; i--) {
    const z = atkZones[i];
    z.life -= dt;
    if (z.life <= 0) { atkPool.zones.push(z); atkZones.splice(i, 1); continue; }
    if (z.zk === 'cannon') { z.tt -= dt; if (z.tt <= 0) { z.tt = z.fire; cannonShot(z); if (z.beh && z.beh.barrels > 1) optCall('evolve', () => evoCannonShot2(z), 0); } continue; }
    if (z.zk === 'snare') {
      if (!z.armed) continue;
      let hit = null;
      if (!z.trig) for (const e of enemies) if (e.hp > 0 && !e.dead && !e.boss && Math.hypot(e.x - z.x, e.y - z.y) < z.r + (e.r || 0) * 0.6) { hit = e; break; }
      if (!hit && !z.trig) continue; // 0.18d: z.trig = set off by a Chinchompa chain
      z.armed = false; z.life = 0.35;
      const snTw = RULE_BUILD.twists ? twistOf('snare') : null; // 0.19b Snare shot
      for (const e of enemies) if (e.hp > 0 && !e.dead && Math.hypot(e.x - z.x, e.y - z.y) < z.blast + (e.r || 0) * 0.5) { atkHit(e, z.dmg, 'snare'); atkRoot(e, z.root); if (snTw) e.snaredT = elapsed + Math.max(snTw.t, z.root || 0); }
      blastAt(z.x, z.y, z.blast, '#8fbc6a');
      optCall('evolve', () => { featAdd('springs'); if (z.beh && z.beh.chain) evoSnareChain(z); }, 0); // 0.18d
      continue;
    }
    if (z.zk === 'ward' && player.fusion) optCall('fusion', () => fusNova(z, dt), 0); // 0.18d Book of Saradomin
    z.tt -= dt;
    if (z.tt > 0) continue;
    z.tt = z.tick;
    for (const e of enemies) {
      if (e.hp <= 0 || e.dead) continue;
      if (Math.hypot(e.x - z.x, e.y - z.y) > z.r + (e.r || 0) * 0.5) continue;
      if (z.zk === 'trail') { if ((e.trailT || 0) > elapsed) continue; e.trailT = elapsed + z.tick - 0.01; if (z.beh && z.beh.burnStack) optCall('evolve', () => evoIgniteStack(e, z.burnDps, z.beh), 0); else atkIgnite(e, z.burnDps); }
      hurt(e, z.dmg, false, true, z.id);
    }
    if (z.zk === 'ward' && player.hp > 0 && Math.hypot(player.x - z.x, player.y - z.y) < z.r) {
      if (player.moving) optCall('evolve', () => featAdd('wardMove', z.tick), 0); // 0.18d feat: time moving inside your ground
      const h = healAmt(player.maxHp * z.heal);
      if (player.hp < player.maxHp) { healP(h, 'ward', 0, true); if (Math.random() < 0.3) healSplat(Math.max(1, Math.round(h)), player.x, player.y - 28); }
    }
  }
}

// ---- line: piercing travel (harpoon toward the nearest enemy, log the way you move)
function castLine(a, D) {
  const r = a.rank - 1;
  let ang;
  let mv = null;
  if (D.aim === 'move' && joystick.active && Math.hypot(joystick.x, joystick.y) > 0.2) { // roll the way you move, if enemies are roughly that way (within ~100°)
    const ma = Math.atan2(joystick.y, joystick.x);
    for (const e of enemies) { if (e.hp <= 0 || e.dead) continue; const dx = e.x - player.x, dy = e.y - player.y, d = Math.hypot(dx, dy); if (d > D.range[r]) continue; let da = Math.atan2(dy, dx) - ma; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283; if (Math.abs(da) < 0.87) { mv = ma; break; } }
  }
  if (mv != null) ang = mv;
  else { const t = atkNearest(player.x, player.y, D.range[r]); if (!t) return false; ang = Math.atan2(t.y - player.y, t.x - player.x); }
  const n = D.count[r], dmg = atkDmg(D.mul[r], D.cd[r]);
  for (let k = 0; k < n; k++) {
    if (atkLines.length >= LINE_CAP) break;
    const aa = ang + (n > 1 ? (k - (n - 1) / 2) * 0.21 : 0);
    const l = atkPool.lines.pop() || {};
    l.id = D.id; l.lk = D.lk; l.x = player.x; l.y = player.y; l.ux = Math.cos(aa); l.uy = Math.sin(aa); l.a = aa;
    l.v = D.speed; l.go = 0; l.max = D.range[r]; l.w = Array.isArray(D.w) ? D.w[r] : D.w; l.dmg = dmg; l.kb = D.kb || 0; l.hit = l.hit || []; l.hit.length = 0; l.fade = 0;
    l.twPull = 0; if (RULE_BUILD.twists) { const tw = twistOf(D.id); if (tw && tw.pull) l.twPull = tw.pull; if (tw && tw.kb && l.kb) { l.kb = l.kb * tw.kb; twistNote('log'); } } // 0.19b twists
    l.ret = 0; l.reel = 0; l.split = 0; l.fan = 0; l.splitMul = 0; l.fire = null; l.fireGo = 0; // 0.18d
    if (D.beh) { l.ret = D.beh.returns || 0; l.reel = D.beh.reel || 0; l.split = D.beh.split || 0; l.fan = D.beh.fan || 0; l.splitMul = D.beh.splitMul || 0; }
    if (D.lk === 'log' && player.fusion) l.fire = optCall('fusion', () => fusBeh('logFire'), null);
    atkLines.push(l);
  }
  return true;
}

function updateLines(dt) {
  for (let i = atkLines.length - 1; i >= 0; i--) {
    const l = atkLines[i];
    if (l.fade > 0) { l.fade -= dt; if (l.fade <= 0) { atkPool.lines.push(l); atkLines.splice(i, 1); } continue; }
    const step = l.v * dt;
    l.x += l.ux * step; l.y += l.uy * step; l.go += step;
    if (l.fire) optCall('fusion', () => evoLineMove(l, step), 0); // 0.18d Infernal Log
    for (const e of enemies) {
      if (e.hp <= 0 || e.dead) continue;
      const dx = e.x - l.x, dy = e.y - l.y;
      if (Math.abs(dx) > 80 || Math.abs(dy) > 80) continue;
      const perp = Math.abs(dx * -l.uy + dy * l.ux), along = dx * l.ux + dy * l.uy;
      if (perp > l.w + (e.r || 0) * 0.6 || along < -step - 10 || along > 10) {
        if (l.kb && perp < l.w + (e.r || 0) && along > -l.w && along < l.w + 6 && l.hit.indexOf(e) >= 0) atkPush(e, l.ux, l.uy, l.kb * dt * 6); // the log keeps shoving
        continue;
      }
      if (l.hit.indexOf(e) >= 0) continue;
      l.hit.push(e);
      const lc = atkHit(e, l.dmg, l.id);
      if (l.twPull && e.hp > 0 && !e.dead && !e.boss) { const dd = Math.hypot(e.x - player.x, e.y - player.y) || 1, pl = Math.min(l.twPull * (e.mini ? 0.5 : 1), Math.max(0, dd - (player.r || 12) - (e.r || 10))); if (pl > 0) { e.x -= (e.x - player.x) / dd * pl; e.y -= (e.y - player.y) / dd * pl; twistNote('harpoon'); } } // 0.19b Reel in
      if (l.kb) atkPush(e, l.ux, l.uy, l.kb);
      if (l.reel || l.split) optCall('evolve', () => evoLineHit(l, e, lc), 0); // 0.18d
    }
    if (l.go >= l.max) { if (l.ret > 0) { behN('return'); l.ret--; l.ux = -l.ux; l.uy = -l.uy; l.a += Math.PI; l.go = 0; l.hit.length = 0; } else l.fade = 0.15; } // 0.18d: Dragon Harpoon flies back
  }
}

// ---- orbit: runes circling you (air pushes, fire hits harder)
function updateOrbit(dt, a) {
  const D = atkDefOf(a), r = a.rank - 1, n = D.count[r], R = D.rad[r]; // 0.18d: Abyssal Orbit def when evolved
  const oA = player.orbA || 0;
  player.orbA = ((player.orbA || 0) + D.spin * dt) % 6.283;
  if (D.beh && D.beh.flip && player.orbA < oA) { player.orbFlip = !player.orbFlip; behN('flip'); }
  const pushK = (D.beh && D.beh.flip && player.orbFlip) ? -1 : 1;
  const dmg = atkDmg(D.mul[r], D.hitCd);
  for (let k = 0; k < n; k++) {
    const ang = player.orbA + k / n * 6.283, x = player.x + Math.cos(ang) * R, y = player.y + Math.sin(ang) * R;
    const fire = k % 2 === 1;
    for (const e of enemies) {
      if (e.hp <= 0 || e.dead) continue;
      const dx = e.x - x, dy = e.y - y;
      if (Math.abs(dx) > 40 || Math.abs(dy) > 40 || Math.hypot(dx, dy) > 13 + (e.r || 0)) continue;
      if ((e.orbT || 0) > elapsed) continue;
      e.orbT = elapsed + D.hitCd;
      atkHit(e, fire ? Math.round(dmg * D.fireMul) : dmg, 'orbit');
      if (RULE_BUILD.twists && !e.boss) { const tw = twistOf('orbit'); if (tw) { e.earthT = elapsed + tw.t; e.earthS = tw.slow; twistNote('orbit'); } } // 0.19b Earth runes
      if (!fire) { const ex = e.x - player.x, ey = e.y - player.y, d = Math.hypot(ex, ey) || 1; atkPush(e, ex / d, ey / d, D.push * pushK); }
    }
  }
}

function blastAt(x, y, rad, col) {
  if (atkBlasts.length >= BLAST_CAP) atkPool.blasts.push(atkBlasts.shift());
  const b = atkPool.blasts.pop() || {};
  b.x = x; b.y = y; b.r = rad; b.life = 0.28; b.max = 0.28; b.col = col || '#ffb347';
  atkBlasts.push(b);
}

function updateAttacks(dt) {
  if (!player || !player.atks) return;
  if (player.auraFlash > 0) player.auraFlash = Math.max(0, player.auraFlash - dt);
  if (player.bashFx) { player.bashFx.t -= dt; if (player.bashFx.t <= 0) player.bashFx = null; }
  if (player.bashFx2) { player.bashFx2.t -= dt; if (player.bashFx2.t <= 0) player.bashFx2 = null; }
  if (OPT.evolve && (OPT.evolve.ok || (OPT.fusion && OPT.fusion.ok))) { try { evoTick(dt); } catch (e) { noteErr('other', e, 'evoTick'); } } // 0.18d
  if (OPT.abilities && OPT.abilities.ok) optCall('abilities', () => abilTick(dt), 0); // 0.19a
  for (const a of player.atks) {
    const D = atkDefOf(a); if (!D) continue; // 0.18d: evolved def when evolved (and awake)
    if (a.abil && !abilLive(a)) continue; // 0.19a footwork: abilities sleep after 2.5 s standing still (and stop if the system is off)
    if (D.type === 'orbit') { updateOrbit(dt, a); continue; }
    a.cd -= dt;
    if (a.cd > 0) continue;
    const r = a.rank - 1;
    const ok = D.type === 'bounce' ? castBounce(a, D) : D.type === 'lob' ? castLob(a, D) : D.type === 'pulse' ? castPulse(a, D)
      : D.type === 'zone' ? castZone(a, D) : D.type === 'line' ? castLine(a, D) : D.type === 'summon' ? optCall('abilities', () => castSummon(a, D), false) : false;
    a.cd = ok ? D.cd[r] : 0.2;
  }
  updateZones(dt);
  updateLines(dt);
  // bounce projectiles: fly to target, hit, hop to the nearest enemy not hit yet
  for (let i = atkAxes.length - 1; i >= 0; i--) {
    const o = atkAxes[i];
    o.life -= dt; o.spin += dt * 14;
    if (o.fade > 0) {
      o.fade -= dt;
      if (o.fade <= 0) { atkPool.axes.push(o); atkAxes.splice(i, 1); }
      continue;
    }
    if (!o.t || o.t.hp <= 0 || o.t.dead) o.t = atkNearest(o.x, o.y, 190, o.hitList);
    if (!o.t || o.life <= 0) { o.fade = 0.12; continue; }
    const dx = o.t.x - o.x, dy = o.t.y - o.y, d = Math.hypot(dx, dy) || 1;
    const step = (o.speed || 520) * dt;
    if (d <= step + (o.t.r || 10) * 0.6) {
      o.x = o.t.x; o.y = o.t.y;
      let dmg = o.dmg;
      if (o.id === 'darts' && (o.t.mini || o.t.boss || o.t.elite || (typeof isTaskEnemy === 'function' && isTaskEnemy(o.t)))) dmg = Math.round(dmg * (ATK_DEFS.darts.bonus + ((player.taskCard && typeof isTaskEnemy === 'function' && isTaskEnemy(o.t)) ? player.taskCard : 0))); // 0.19a On task
      if (o.twSweet && o.id === 'knives') { RS.splat = ''; const sm = sweetMul(CLASS_RULES.ranged, o.t); if (sm !== 1) { dmg = Math.round(dmg * sm); twistNote('knives'); } }
      const crit = atkHit(o.t, dmg, o.id);
      if (o.twSweet) RS.splat = '';
      if (o.id === 'cannon' && player.m.tHeavy && !o.t.dead) atkPush(o.t, dx / d, dy / d, 24); // 0.19b2 Heavy shot knockback
      if (o.id === 'knives' && rng() < ATK_DEFS.knives.pocket) pickpocketCoins(crit);
      o.hitList.push(o.t);
      o.hitsLeft--;
      const ch = (o.beh || (o.id === 'knives' && crit)) ? optCall('evolve', () => evoBounceHit(o, crit), null) : null; // 0.18d
      o.t = ch || (o.hitsLeft > 0 ? atkNearest(o.x, o.y, 170, o.hitList) : null);
      if (!o.t) o.fade = 0.12;
    } else {
      o.x += dx / d * step; o.y += dy / d * step;
    }
  }
  // lobs: arc to the ground, then burst
  for (let i = atkChins.length - 1; i >= 0; i--) {
    const c = atkChins[i];
    c.t += dt;
    if (c.t < c.T) continue;
    for (const e of enemies) {
      if (e.hp <= 0 || e.dead) continue;
      if (Math.hypot(e.x - c.tx, e.y - c.ty) < c.rad + (e.r || 0) * 0.5) {
        atkHit(e, c.dmg, c.id);
        if (c.root) { atkRoot(e, c.root); if (!e.boss) e.bindT = Math.max(e.bindT || 0, elapsed + (e.mini ? c.root * 0.5 : c.root)); }
        if (c.lk === 'bind') optCall('evolve', () => evoLobHit(c, e), 0); // 0.18d feat + Entangle shatter mark
      }
    }
    blastAt(c.tx, c.ty, c.rad, c.lk === 'bind' ? '#b77aff' : c.lk === 'corpse' ? '#9be58a' : '#ffb347');
    if (c.spread) optCall('fusion', () => fusCorpseSpread(c), 0); // 0.18d Soulreaper Sceptre
    atkPool.chins.push(c); atkChins.splice(i, 1);
  }
  for (let i = atkBlasts.length - 1; i >= 0; i--) {
    const b = atkBlasts[i];
    b.life -= dt;
    if (b.life <= 0) { atkPool.blasts.push(b); atkBlasts.splice(i, 1); }
  }
}

// ground layer (under enemies): zones, bash cone
function drawAttackAura() {
  if (!player || !player.atks) return;
  for (const z of atkZones) {
    const fade = Math.min(1, z.life / 0.4);
    if (z.zk === 'ward') {
      ctx.fillStyle = 'rgba(255,233,160,' + (0.12 * fade) + ')'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,233,160,' + (0.75 * fade) + ')'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 7); ctx.stroke();
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(z.x - 9, z.y); ctx.lineTo(z.x + 9, z.y); ctx.moveTo(z.x, z.y - 12); ctx.lineTo(z.x, z.y + 8); ctx.stroke();
    } else if (z.zk === 'trail') {
      ctx.fillStyle = 'rgba(255,120,40,' + (0.32 * fade) + ')'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,210,80,' + (0.45 * fade) + ')'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r * 0.45, 0, 7); ctx.fill();
    } else if (z.zk === 'snare') {
      ctx.strokeStyle = z.armed ? 'rgba(143,188,106,0.95)' : 'rgba(143,188,106,0.4)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(z.x - z.r * 0.6, z.y - z.r * 0.6); ctx.lineTo(z.x + z.r * 0.6, z.y + z.r * 0.6); ctx.moveTo(z.x + z.r * 0.6, z.y - z.r * 0.6); ctx.lineTo(z.x - z.r * 0.6, z.y + z.r * 0.6); ctx.stroke();
    } else if (z.zk === 'cannon') {
      ctx.strokeStyle = 'rgba(154,164,174,0.35)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(z.x, z.y, z.reach, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#5a5048'; ctx.beginPath(); ctx.arc(z.x, z.y, 13, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(z.x, z.y); ctx.rotate(z.aim); ctx.fillStyle = '#9aa4ae'; ctx.fillRect(0, -5, 20, 10); ctx.restore();
      if (z.beh && z.beh.barrels > 1) { ctx.save(); ctx.translate(z.x, z.y); ctx.rotate(z.aim2 || (z.aim + Math.PI)); ctx.fillStyle = '#7d858c'; ctx.fillRect(0, -4, 18, 8); ctx.restore(); }
      ctx.fillStyle = '#2a2a2a'; ctx.beginPath(); ctx.arc(z.x, z.y, 6, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,226,160,0.9)'; ctx.fillRect(z.x - 13, z.y + 16, 26 * Math.max(0, z.life / z.max), 3);
    }
  }
  const bf = player.bashFx;
  if (bf) {
    ctx.fillStyle = 'rgba(255,210,122,' + (0.35 * bf.t / 0.22) + ')';
    ctx.beginPath(); ctx.moveTo(player.x, player.y); ctx.arc(player.x, player.y, bf.r, bf.a - bf.arc, bf.a + bf.arc); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,226,160,' + (0.9 * bf.t / 0.22) + ')'; ctx.lineWidth = 3; ctx.stroke();
  }
  const bf2 = player.bashFx2; // 0.18d Dragonfire Shield back cone
  if (bf2) { ctx.fillStyle = 'rgba(255,140,60,' + (0.35 * bf2.t / 0.22) + ')'; ctx.beginPath(); ctx.moveTo(player.x, player.y); ctx.arc(player.x, player.y, bf2.r, bf2.a - bf2.arc, bf2.a + bf2.arc); ctx.closePath(); ctx.fill(); }
  if (player.evoWardFx > 0 && player.atks && player.atks[0]) { const D = atkDefOf(player.atks.find(x => x.id === 'ward') || player.atks[0]); if (D && D.beh && D.beh.follow) { ctx.strokeStyle = 'rgba(255,240,170,0.75)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(player.x, player.y, D.rad[ATK_MAX_RANK - 1] * D.beh.follow.rad, 0, 7); ctx.stroke(); } }
}

function drawAttackFx() {
  // lobs: landing ring + arcing ball
  for (const c of atkChins) {
    const k = Math.min(1, c.t / c.T);
    const x = c.sx + (c.tx - c.sx) * k, y = c.sy + (c.ty - c.sy) * k;
    const h = (c.lk === 'corpse' ? 20 : 70) * 4 * k * (1 - k);
    const col = c.lk === 'bind' ? '183,122,255' : c.lk === 'corpse' ? '155,229,138' : '255,106,58';
    ctx.strokeStyle = 'rgba(' + col + ',0.65)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(c.tx, c.ty, c.rad * (0.35 + 0.65 * k), 0, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x, y + 4, 6, 2.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgb(' + col + ')'; ctx.beginPath(); ctx.arc(x, y - h, 6.5, 0, 7); ctx.fill();
  }
  for (const b of atkBlasts) {
    const k = 1 - b.life / b.max;
    ctx.globalAlpha = Math.max(0, 1 - k) * 0.55;
    ctx.fillStyle = b.col; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (0.6 + 0.4 * k), 0, 7); ctx.fill();
    ctx.globalAlpha = Math.max(0, 1 - k);
    ctx.strokeStyle = b.col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (0.6 + 0.4 * k), 0, 7); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // lines: harpoon shaft or rolling log
  for (const l of atkLines) {
    ctx.save(); ctx.translate(l.x, l.y); ctx.rotate(l.a);
    ctx.globalAlpha = l.fade > 0 ? Math.max(0, l.fade / 0.15) : 1;
    if (l.lk === 'log') {
      ctx.fillStyle = '#8a5a2a'; ctx.fillRect(-9, -l.w, 18, l.w * 2);
      ctx.strokeStyle = '#d4a574'; ctx.lineWidth = 2; ctx.strokeRect(-9, -l.w, 18, l.w * 2);
      ctx.fillStyle = '#c89a60'; ctx.beginPath(); ctx.ellipse(0, -l.w, 9, 4, 0, 0, 7); ctx.fill();
    } else {
      ctx.strokeStyle = '#d8f4f0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(8, 0); ctx.stroke();
      ctx.fillStyle = '#5ec8c0'; ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(6, -6); ctx.lineTo(6, 6); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  // orbit runes
  const oa = atkOwned('orbit');
  if (oa && abilLive(oa)) { // 0.19a: a sleeping orbit is not drawn
    const D = atkDefOf(oa), r = oa.rank - 1, n = D.count[r], R = D.rad[r];
    ctx.strokeStyle = 'rgba(126,200,232,0.25)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(player.x, player.y, R, 0, 7); ctx.stroke();
    for (let k = 0; k < n; k++) {
      const ang = (player.orbA || 0) + k / n * 6.283, x = player.x + Math.cos(ang) * R, y = player.y + Math.sin(ang) * R;
      ctx.fillStyle = k % 2 ? '#ff7a3a' : (player.orbFlip && D.beh && D.beh.flip ? '#c89aff' : '#cfeeff'); ctx.strokeStyle = '#1a2a3a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); ctx.stroke();
    }
  }
  // bounce projectiles: knife, dart, cannonball (simple shapes)
  for (const o of atkAxes) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.globalAlpha = o.fade > 0 ? Math.max(0, o.fade / 0.12) : 1;
    if (o.bk === 'ball') { ctx.fillStyle = '#2a2a2a'; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, 7); ctx.fill(); ctx.strokeStyle = '#9aa4ae'; ctx.lineWidth = 1.5; ctx.stroke(); }
    else {
      const tx = o.t ? o.t.x - o.x : 1, ty = o.t ? o.t.y - o.y : 0;
      ctx.rotate(Math.atan2(ty, tx)); ctx.scale(1.5, 1.5);
      ctx.fillStyle = o.bk === 'dart' ? '#c8e070' : '#d8dde4'; ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-5, -3.5); ctx.lineTo(-3, 0); ctx.lineTo(-5, 3.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function atkHudHtml() { // 0.19a: signature slot + 2 ability slots (rank pips; 💤 = asleep)
  const owned = player.atks || [];
  const slots = atkSlots();
  let h = '';
  const sg = owned.find(a => !a.abil);
  try { h += momHudHtml(); } catch (e) { /* HUD only */ } // 0.19b Momentum pips (absolute, under the cells)
  if (sg) h += atkHudCell(sg);
  else if (slots > 0) h += '<div class="atks open" title="Open attack slot">+</div>';
  else h += '<div class="atks lock" title="Unlocks at level ' + ATK_SLOT_LEVELS[0] + '">🔒<br>Lv' + ATK_SLOT_LEVELS[0] + '</div>';
  if (!abilOn()) return h;
  const ab = owned.filter(a => a.abil), n = abilSlots();
  for (let i = 0; i < ABIL_SLOT_LEVELS.length; i++) {
    if (ab[i]) h += atkHudCell(ab[i]);
    else if (i < n) h += '<div class="atks open abil" title="Open ability slot">+</div>';
    else h += '<div class="atks lock" title="Ability slot unlocks at level ' + ABIL_SLOT_LEVELS[i] + '">🔒<br>Lv' + ABIL_SLOT_LEVELS[i] + '</div>';
  }
  return h;
}

function renderAtkHud(force) {
  const el = $('atkHud');
  if (!el || !playing || !player) return;
  const sig = atkSlots() + '/' + abilSlots() + '|' + (player.atks || []).map(a => a.id + a.rank + (a.abil && !abilLive(a) ? 'z' : '')).join(',') + '|' + (player._evoSig || '') + (abilOn() ? '' : 'X') + (RULE_BUILD.rules ? '|m' + momStacks() : '');
  if (force || sig !== atkHudSig) { el.innerHTML = atkHudHtml(); atkHudSig = sig; }
  if (force || elapsed - atkHudAt > 0.25 || atkHudAt < 0) {
    atkHudAt = elapsed;
    const dm = $('dpsMeter');
    let b = 16;
    if (dm && dm.style.display !== 'none' && dm.offsetHeight) b += dm.offsetHeight + 8;
    el.style.bottom = 'calc(' + b + 'px + env(safe-area-inset-bottom))';
  }
}

function pauseAtkHtml() {
  let h = '<div class="pausebag pauseatk"><div class="pausebag-h">Attacks</div>';
  h += '<div class="pausebag-i"><span class="pausebag-ic">⚔</span><div><div class="pausebag-n">' + (player.attackName || 'Main attack') + '</div><div class="pausebag-d">Class main attack (always on).</div></div></div>';
  try { h += rulePauseHtml(); } catch (e) { noteErr('other', e, 'rules pause'); } // 0.19b
  if (PV_BUILD.on) try { h += pvPauseHtml(); } catch (e) { noteErr('other', e, 'passives pause'); } // 0.19b1
  const owned = player.atks || [];
  const slots = atkSlots();
  const row = (a, tag) => {
    const d = ATK_DEFS[a.id];
    let pips = '';
    for (let k = 0; k < ATK_MAX_RANK; k++) pips += '<span class="pip' + (k < a.rank ? ' on' : '') + '"></span>';
    const dv = (a.evo && EVO_DEF[a.evo]) || d; // 0.18d
    return '<div class="pausebag-i"><span class="pausebag-ic">' + dv.icon + '</span><div><div class="pausebag-n">' + dv.n + ' · rank ' + a.rank + '/' + ATK_MAX_RANK + '<span class="pips">' + pips + '</span></div><div class="pausebag-d">' + tag + dv.desc(a.rank - 1) + (a.abil && !abilLive(a) ? ' 💤 sleeping (move to wake it)' : '') + '</div></div></div>';
  };
  const sg = owned.find(a => !a.abil);
  if (sg) h += row(sg, 'Signature · ');
  else if (slots > 0) h += '<div class="pausebag-e">Open attack slot · pick an attack on your next level-up</div>';
  else h += '<div class="pausebag-e">🔒 Attack slot unlocks at level ' + ATK_SLOT_LEVELS[0] + '</div>';
  if (abilOn()) { // 0.19a: 2 ability slots
    const ab = owned.filter(a => a.abil), n = abilSlots();
    for (let i = 0; i < ABIL_SLOT_LEVELS.length; i++) {
      if (ab[i]) { let tl = ''; try { tl = twistLine(ab[i].id, player.style); } catch (e) { tl = ''; } h += row(ab[i], 'Ability' + (abilFav(ab[i].id) ? ' ★' : '') + ' · ' + (tl ? tl + ' · ' : '')); }
      else if (i < n) h += '<div class="pausebag-e">Open ability slot ' + (i + 1) + ' · ability cards show up at level-ups</div>';
      else h += '<div class="pausebag-e">🔒 Ability slot ' + (i + 1) + ' unlocks at level ' + ABIL_SLOT_LEVELS[i] + '</div>';
    }
    if (owned.some(a => a.abil)) h += '<div class="pausebag-e">Abilities sleep after 2.5s standing still and wake when you move.</div>';
  }
  try { h += evoPauseHtml(); } catch (e) { noteErr('other', e, 'evo pause'); } // 0.18d checklist
  return h + '</div>';
}

function levelUp(pvFree) { // 0.19b1: pvFree = a Slayer contract reward hand (no level, no XP)
  if (leveling) return;

  if (!pvFree) {
  player.level++;
  player.xp = Math.max(0, player.xp - player.next);
  // 0.7a: level 2 comes at 8 XP (first kill); then 40 XP to level 3 and the usual x1.28+14 growth after that
  player.next = player.level === 2 ? 40 : Math.floor(player.next * 1.28 + 14);
  }
  leveling = true;
  playing = false;
  paused = false;
  hideToast();

  // 0.4: choose the 3 upgrades; if anything goes wrong, fall back to the first 3 general ones
  let picks;
  try { picks = pvFree ? pvRewardPicks() : pickUpgrades(); } catch (err) { picks = []; }
  if (!picks || picks.length === 0) picks = upgrades.filter(u => !u[3] && !cardCapped(u)).slice(0, 3);
  if (!picks.length) picks = [TREASURE_CARD]; // 0.18c2: everything capped
  if (!pvFree && (TIER_BUILD.on)) picks = optCall('tiers', () => tierPicks(picks), picks); // 0.19b3 card tiers

  // 0.4: one function that applies a choice and gets the game running again
  let done = false;
  const choose = idx => {
    if (done) return;
    done = true;
    cancelLevelUi();
    try {
      const u = picks[idx] || picks[0];
      if (u && typeof u[2] === 'function') u[2](player);
      if (u && u.tier) tierPicked(u); // 0.19b3
      if (!pvFree) try { evoAfterPick(picks, u); } catch (e2) { noteErr('other', e2, 'evo skip'); } // 0.18d
      applyStyle(player.style);
    } catch (err) { /* 0.4: never stay frozen because an upgrade failed */ }
    $('overlay').style.display = 'none';
    leveling = false;
    // 0.12b: a leftover level-up must not revive a dead run
    if (player.hp <= 0) { endRun(); return; }
    playing = true;
    startLoop(); // 0.4: restarts the loop only if none is running (no stacking)
  };

  // 0.4: show the choices in the regular overlay panel FIRST, before sound or anything else
  try {
    $('panel').innerHTML = (pvFree ? '<h2>📜 CONTRACT DONE!</h2><p>Free card: choose one improvement.</p>' : '<h2>LEVEL UP!</h2><p>Choose one improvement for this run.</p>') +
      picks.map((u, i) => '<button class="choice' + (u.abilNew ? ' abilcard' : u.atk ? ' atkcard' : '') + (u.evo ? ' evocard' : '') + (u.fuse ? ' fusecard' : '') + (u.pv ? ' pvcard' : '') + (u.tier ? ' tier-' + TIERS[u.tier].key : '') + '" type="button" data-i="' + i + '"' + (u.pv ? ' data-pv="' + u.pv + '"' : '') + (u.tier ? ' data-tier="' + u.tier + '"' : '') + '>' + (u.tier ? '<span class="tiertag">' + TIERS[u.tier].label + '</span>' : '') + '<strong>' +
        u[0] + '</strong><span class="small">' + ((u.evo || u.fuse) ? u[1] + '<span class="skiphint">Skip: comes back in 3 levels</span>' : u.tier ? u.tierText : cardText(u)) + '</span></button>').join(''); // 0.19b3 tier tag (outside <strong>) // 0.8a: tree-aware text
    $('overlay').style.display = 'flex';
    $('panel').querySelectorAll('button[data-i]').forEach(btn => {
      btn.onclick = ev => { ev.preventDefault(); ev.stopPropagation(); choose(+btn.dataset.i); };
    });
  } catch (err) {
    choose(0); // 0.4: couldn't build the menu at all, so auto-pick instead of freezing
    return;
  }

  // 0.4: safety net. If the choices somehow aren't visible, tapping anywhere auto-picks
  // the first upgrade, and we also check once after a moment and auto-pick if hidden.
  const menuVisible = () => {
    const ov = $('overlay');
    return ov.style.display !== 'none' && ov.offsetWidth > 0 && ov.offsetHeight > 0 &&
      $('panel').offsetHeight > 0;
  };
  function safetyTap(ev) {
    if (!menuVisible()) { ev.preventDefault(); choose(0); }
  }
  levelSafetyTap = safetyTap;
  document.addEventListener('pointerdown', safetyTap, true);
  levelSafetyTimer = setTimeout(() => { if (!menuVisible()) choose(0); }, 600);

  resetJoystick(); // 0.4: let go of the joystick while the level-up menu is open
  try { sfx('level'); } catch (e) {} // 0.4: sound last, so it can't block the menu
}
