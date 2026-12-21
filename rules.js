// Duel rules (duel.md v0.53; section numbers in comments follow v0.53, before the split into 02-systems/ docs). No DOM here: runs in the browser and in Node tests.
// Positions are {x, z} in metres; arena centre is (0, 0); +z is the bottom of the screen.
// ctx = { roll(sides) -> int, rand() -> [0,1), qte(dmg, spec) -> Promise<'evade'|'guard'|'miss'>, emit(event) -> Promise,
//         reroll(roll, { pa, ea, rolls }) -> Promise<bool>: optional, asks the player who lost a clash }
const KC_RULES = (function (D) {
  const R = D.rules, A = D.actions, EPS = 1e-6;
  // The arena radius of the duel being resolved (st.arena, set by newDuel per grade: run.md v0.10 4.2-1); resolveTurn sets it.
  // shortcut: one duel resolved at a time; pass st down if two ever run interleaved.
  let AR = R.arenaRadius;

  // ---------- geometry ----------
  const len = v => Math.hypot(v.x, v.z);
  function dist(st) { return len({ x: st.e.pos.x - st.p.pos.x, z: st.e.pos.z - st.p.pos.z }); }
  // Unit vector player -> enemy. At distance 0 keep the last known axis.
  function axis(st) {
    const d = dist(st);
    if (d > EPS) st.axis = { x: (st.e.pos.x - st.p.pos.x) / d, z: (st.e.pos.z - st.p.pos.z) / d };
    return st.axis;
  }
  // Place both fighters `d` apart around their current midpoint (used by tests and the demo).
  function setDist(st, d) {
    const a = axis(st), m = { x: (st.p.pos.x + st.e.pos.x) / 2, z: (st.p.pos.z + st.e.pos.z) / 2 };
    st.p.pos = { x: m.x - a.x * d / 2, z: m.z - a.z * d / 2 };
    st.e.pos = { x: m.x + a.x * d / 2, z: m.z + a.z * d / 2 };
  }
  // Move f along unit dir by up to `amount`, stopping at the arena wall.
  function slide(f, dir, amount) {
    const p = f.pos, b = p.x * dir.x + p.z * dir.z, c = p.x * p.x + p.z * p.z - AR * AR;
    const tMax = Math.max(0, -b + Math.sqrt(Math.max(0, b * b - c)));
    const moved = Math.min(amount, tMax);
    f.pos = { x: p.x + dir.x * moved, z: p.z + dir.z * moved };
    return { moved, blocked: amount - moved > EPS };
  }

  // ---------- setup ----------
  // The player's max hp (stats.md 3): (base + con x perCon) x mul, rounded down. 1e-9: 0.65 is not exact in floating point. An enemy's: newDuel.
  function maxHpOf(con) { return Math.floor((R.maxHp.base + con * R.maxHp.perCon) * R.maxHp.mul + 1e-9); }
  function makeFighter(def, z) {
    const s = def.stats;
    return {
      ...def,
      actions: [...def.actions], // duel-specific skill changes must not mutate the roster
      stats: { ...s }, // own copy: changing one fighter never touches data.js
      hp: maxHpOf(s.con),
      maxHp: maxHpOf(s.con),
      maxAp: def.maxAp || 0, ap: def.maxAp || 0, // full at the duel start, +apGain a turn (skills.md 1.5); the enemy has none (4-1)
      cost: def.costPerTurn,
      focusUntil: 0, // last turn number the focus bonus applies to
      rageUntil: 0,  // same for rage. One buff per fighter (skills 3.2): setting one clears the other
      awakeUntil: 0, // 각성 포션: last turn of the buff (prototype-duel v0.42 6.2)
      exhausted: false, // its exhaustion after it: clash -2 to the end of the duel (6.3)
      bleed: 0,      // bleeding turn ends left (8.4)
      used: {},      // times used this duel, of the actions with a perDuel (8.12)
      coatUntil: 0,  // last turn a coating adds its dice to melee attacks and melee-type skills. Not a buff: no hold roll, stays beside one (items.md v0.2 2.2)
      speed: R.moveSpeed.base + s.dex, // walking speed, m/s (stats.md v0.3 2)
      pos: { x: 0, z },
    };
  }

  // grade: a key of data.js enemyGrades. playerHp: hp carried over from the previous duel of the section (core-loop v0.5 section 5).
  // Everything else starts fresh: AP 0, no buffs, start distance.
  // items: what the player still carries from the section's earlier duels (items.md v0.2 1.5); none given = none (bought in the room only, v0.7 1.4).
  // run: the build from the room (applyBuild); none = the prototype's start (장검, 단궁, data.js player).
  // foe: a key of data.js fighters; none = the one the section's table puts at this grade (run.md v0.18 2.5).
  const foeAt = (run, grade) => D.section.foes[(run ? run.section : 1) - 1][grade];
  function newDuel(grade = 'small', playerHp = null, items = null, run = null, foe = foeAt(run, grade)) {
    const h = R.startDistance / 2, g = D.enemyGrades[grade];
    const p = makeFighter(D.fighters.player, h), def = D.fighters[foe], e = makeFighter(def, -h);
    p.basics = D.fighters.player.basics; p.fallen = []; // fallen: thrown weapons on the floor, { key, weapon, pos }
    p.items = [...(items || [])].slice(0, R.itemSlots); // the enemy's are its hatchets (items.md v0.16 1.2). A used one leaves null: its slot stays (UX 13-1)
    if (run) { applyBuild(p, run); p.ap = p.maxAp; }
    if (playerHp != null) p.hp = Math.min(p.maxHp, playerHp);
    const S = D.section, n = run ? run.section : 1; // from section 2 on its own rise on top of the grade's, and its arena (run.md 3~4)
    for (const s of Object.keys(e.stats)) e.stats[s] = Math.min(R.statRange[1], e.stats[s] + g.statAdd + (S['statAdd' + n] || 0));
    e.hp = e.maxHp = (R.enemyHpBase + e.stats.con) * n; // from the raised con (stats.md v0.16 3-1)
    e.speed = R.moveSpeed.base + e.stats.dex;
    e.grade = grade; e.foe = foe; e.pattern = g.pattern ? def.pattern || g.pattern : null;
    return { turn: 0, axis: { x: 0, z: -1 }, p, e, over: null, arena: S['arena' + n] ?? g.arenaRadius ?? R.arenaRadius };
  }
  // After a won duel: heal winHeal x max hp, rounded down, never above max (core-loop v0.5 section 3). Returns the hp gained.
  function winHeal(f) {
    const before = f.hp;
    f.hp = Math.min(f.maxHp, f.hp + Math.floor(f.maxHp * D.section.winHeal));
    return f.hp - before;
  }

  // ---------- the run and the room (room.md v0.5, progression.md 2, run.md) ----------
  // Equipment and items are instances { k }: one object for each thing owned.
  const RM = D.room, G = D.gear;
  const kindOf = k => (G[k] ? 'gear' : A[k] && A[k].item ? 'item' : 'skill');
  function newRun() {
    return syncSkills({
      gold: RM.startGold, hp: maxHpOf(D.fighters.player.stats.con),
      weapons: [null, null], trinkets: [null, null, null], items: Array(R.itemSlots).fill(null), // no weapon: the first cell's card (progression 2.1-6)
      reward: { cards: [{ gear: 'sword' }], start: true }, // start: no skip, no gold. The one old sword card waiting in the cell, no draw (progression v0.39 2.1-6; run.md 7.1-2)
      storage: [], skills: [...RM.startSkills], shop: [], rerolls: 0, section: 1, grow: {}, // grow: stat +1s from section clear cards
      skillSlots: Array(RM.skillSlots).fill(null), knownSkills: [],
    });
  }
  // The run as kept by the browser between visits (run.md 7), with the number of the duel ahead; and back, or null when it cannot be read: not
  // ours, cut short, or from a version whose things, slots or sections were others. Numbers (prices, damage, hp) are not kept: today's hold.
  const RUN_KEYS = ['gold', 'hp', 'weapons', 'trinkets', 'items', 'storage', 'skills', 'shop', 'rerolls', 'section', 'grow', 'skillSlots', 'knownSkills', 'unslotted', 'reward'];
  const packRun = (run, duel) => JSON.stringify({ duel, ...Object.fromEntries(RUN_KEYS.map(k => [k, run[k]])) });
  function readRun(text) {
    try {
      const s = JSON.parse(text), run = newRun(), int = (v, lo, hi = Infinity) => Number.isInteger(v) && v >= lo && v <= hi;
      const thing = k => Object.hasOwn(G, k) || (Object.hasOwn(A, k) && !!A[k].item), act = k => Object.hasOwn(A, k) && kindOf(k) === 'skill';
      const list = (v, n, ok) => Array.isArray(v) && (n === null || v.length === n) && v.every(ok), slot = where => t => t === null || (thing(t.k) && fits(t.k, where));
      if (!(int(s.duel, 0, D.section.duels.length - 1) && int(s.section, 1, D.section.count) && int(s.gold, 0) && int(s.hp, 1) && int(s.rerolls, 0)
        && ['weapons', 'trinkets', 'items'].every(w => list(s[w], run[w].length, slot(w))) && list(s.storage, null, t => thing(t.k)) && s.storage.length <= RM.storage
        && list(s.shop, RM.shopSlots, k => k === null || thing(k)) && list(s.skills, null, act) && list(s.knownSkills, null, act)
        && list(s.skillSlots, RM.skillSlots, k => k === null || act(k)) && Object.entries(s.grow).every(([k, v]) => Object.hasOwn(D.fighters.player.stats, k) && int(v, 0))
        && (s.reward == null || list(s.reward.cards, null, c => (c.gear ? Object.hasOwn(G, c.gear) : c.item ? thing(c.item) : c.act ? act(c.act) : Object.hasOwn(D.fighters.player.stats, c.stat)))))) return null;
      for (const k of RUN_KEYS) run[k] = s[k];
      return { run: syncSkills(run), duel: s.duel };
    } catch (e) { return null; }
  }
  // The skills the run can slot: owned ones (character, bought) and the worn gear's skills (skills v0.17 4.2).
  const skillsOf = run => [...new Set([...run.skills, ...[...run.weapons, ...run.trinkets].filter(Boolean).map(t => G[t.k].skill).filter(Boolean)])];
  // Skill slots fill themselves (skills v0.17 4.3-1): a skill gone (its gear taken off) leaves its slot; a newly come one goes in the
  // first empty slot, none when all six are full. One the player took out stays out until it goes and comes again.
  function syncSkills(run) {
    const have = skillsOf(run);
    run.skillSlots = run.skillSlots.map(s => (have.includes(s) ? s : null));
    for (const s of have) {
      const at = run.skillSlots.indexOf(null);
      if (run.knownSkills.includes(s)) continue;
      run.newSkills = [...(run.newSkills || []), s]; // the spare actions' new marks (room-screen 12-4.5)
      if (!run.skillSlots.includes(s) && at >= 0) run.skillSlots[at] = s;
    }
    run.knownSkills = have;
    if (run.hp != null) run.hp = Math.min(run.hp, playerMaxHp(run)); // a con trinket taken off: hp no higher than the new max (8.6)
    return run;
  }
  // The player's own skill slot changes in the room. Each returns why not ('empty' | 'have') or null.
  function unslotSkill(run, i) { if (!run.skillSlots[i]) return 'empty'; run.skillSlots[i] = null; return null; }
  function slotSkill(run, k, i) { // into slot i; what was there goes out of the slots
    if (!skillsOf(run).includes(k) || run.skillSlots.includes(k)) return 'have';
    run.skillSlots[i] = k; return null;
  }
  function moveSkill(run, i, j) { const s = run.skillSlots; [s[i], s[j]] = [s[j], s[i]]; return null; }
  // Put skill k in slot i (room-screen v0.11 3-3.5~7): one slotted elsewhere swaps places, else what was in i goes out.
  function placeSkill(run, k, i) { const j = run.skillSlots.indexOf(k); return j >= 0 ? moveSkill(run, j, i) : slotSkill(run, k, i); }
  // Which slots a thing may sit in: its own kind's, and gear in an item slot too (items.md 4).
  const fits = (k, where) => (where === 'items' ? kindOf(k) !== 'skill' : !!G[k] && where === (G[k].slot === 'weapon' ? 'weapons' : 'trinkets'));
  // Two slots swap (room-screen v0.11 3-4.5, mouse drag), of one kind or a worn slot and an item slot.
  function swapSlots(run, where, i, j, to = where) {
    const a = run[where][i], b = run[to][j];
    if ((a && !fits(a.k, to)) || (b && !fits(b.k, where))) return 'empty';
    run[where][i] = b; run[to][j] = a; syncSkills(run); return null;
  }
  // The player's stats with the worn trinkets' (prototype-duel v0.42 8.6): kept within statRange; con also sets max hp.
  function statsOf(run) {
    const s = { ...D.fighters.player.stats }, [lo, hi] = R.statRange;
    for (const t of (run ? run.trinkets : []).filter(Boolean)) for (const [k, v] of Object.entries(G[t.k].stats || {})) s[k] += v;
    for (const [k, v] of Object.entries((run && run.grow) || {})) s[k] += v;
    for (const k of Object.keys(s)) s[k] = Math.min(hi, Math.max(lo, s[k]));
    return s;
  }
  const playerMaxHp = (run = null) => maxHpOf(statsOf(run).con);
  const priceOf = k => (G[k] || A[k]).price; // each thing its own (room.md 3.1-2)
  // A won duel's cards by the foe's grade (progression.md 2.1~2, duel-screen 22-20): 노예 different items, 투사 actions,
  // 카이저 stats and actions from one deck. None that cannot be taken: a stat already at max (as the run has it now, trinkets too), an
  // action owned, 강타 with no melee weapon worn, items with the item slots and storage full. Fewer left: only those.
  // A card: { item }, { act } or { stat }.
  function rewardCards(run, grade, rand) {
    const draw = (deck, n) => { const out = []; while (out.length < n && deck.length) out.push(deck.splice(Math.floor(rand() * deck.length), 1)[0]); return out; };
    const n = D.section.rewardCards;
    if (grade === 'small') return draw(RM.shopItems.filter(k => hasRoom(run, k)).map(item => ({ item })), n);
    const s = statsOf(run), types = run.weapons.filter(Boolean).map(t => G[t.k].type);
    const stats = grade === 'boss' ? D.section.rewardStats.filter(k => s[k] < R.statRange[1]).map(stat => ({ stat })) : [];
    return draw([...stats, ...D.section.rewardActions.filter(a => !run.skills.includes(a) && (!A[a].perWeapon || types.includes(A[a].weapon))).map(act => ({ act }))], n);
  }
  // Takes one card; taking none, or having none to take, is { gold: skipGold }. Returns whether it found no slot that goes to the duel: an action left unslotted,
  // an item put in storage (room-screen 11-5.4).
  function takeReward(run, card) {
    if (card.gold) run.gold += card.gold;
    if (card.item) return !stow(run, card.item);
    if (card.gear) { stow(run, card.gear); syncSkills(run); return false; } // a first weapon: into the weapon slot (progression 2.1-6)
    if (card.stat) run.grow[card.stat] = (run.grow[card.stat] || 0) + 1;
    else if (card.act) run.skills.push(card.act);
    syncSkills(run);
    return !!card.act && !run.skillSlots.includes(card.act);
  }
  // After a section's boss, its card taken: the next section, with full hp (run.md 5).
  function nextSection(run) { run.section++; } // full hp comes once its card is taken or skipped, in the cell (run.md v0.34 5.2)
  // Puts a new thing in a free slot of its kind, else in storage (room-screen feedback 5). Returns whether it got the slot.
  function stow(run, k) {
    const slots = slotsOf(run, k), at = slots.indexOf(null);
    if (at >= 0) slots[at] = { k };
    else { const t = { k }; run.storage.push(t); run.newThings = [...(run.newThings || []), t]; } // its new mark in storage (room-screen 12-4.5)
    return at >= 0;
  }
  // The slots a thing goes in: weapons, trinkets or items. Skills have no place to fill (all owned ones come along).
  const slotsOf = (run, k) => (G[k] ? run[G[k].slot === 'weapon' ? 'weapons' : 'trinkets'] : run.items);
  const hasRoom = (run, k) => kindOf(k) === 'skill' || slotsOf(run, k).includes(null) || run.storage.length < RM.storage;
  // A visit's display (room.md 3.1~1-1): shopSlots cards of gear and items, no skills; gear 1 and items 2 always, each card left over is
  // gear at shopGearChance, else an item. Gear first, then items (room-screen 11-5.1). Owned gear (worn, carried or stored) never shows and a
  // gear card never repeats another (3.4); items may (items v0.9 1.3). An empty gear pool leaves an empty card.
  function rollShop(run, rand) {
    const pick = pool => (pool.length ? pool[Math.floor(rand() * pool.length)] : null);
    const owned = [...run.weapons, ...run.trinkets, ...run.items, ...run.storage].filter(Boolean).map(t => t.k);
    const gear = Object.keys(G).filter(k => !G[k].found && !owned.includes(k));
    let nGear = 1;
    for (let i = 3; i < RM.shopSlots; i++) if (rand() < RM.shopGearChance) nGear++;
    const out = [];
    for (let i = 0; i < nGear; i++) out.push(pick(gear.filter(x => !out.includes(x))));
    while (out.length < RM.shopSlots) out.push(pick(RM.shopItems));
    run.shop = out;
  }
  function enterRoom(run, rand) { run.rerolls = 0; rollShop(run, rand); }
  const rerollPrice = run => RM.reroll.base + RM.reroll.step * run.rerolls;
  // Each returns why it cannot ('gold' | 'room' | 'full' | 'max' | 'empty') or null when it did it.
  function buy(run, i) {
    const k = run.shop[i];
    if (!k) return 'empty';
    if (run.gold < priceOf(k)) return 'gold';
    if (!hasRoom(run, k)) return 'room';
    run.gold -= priceOf(k); run.shop[i] = null;
    if (kindOf(k) === 'skill') { run.skills.push(k); syncSkills(run); return null; }
    stow(run, k);
    syncSkills(run);
    return null;
  }
  function reroll(run, rand) {
    const was = run.shop;
    if (!was.some(Boolean)) return 'empty'; // all bought (3.3-1)
    if (run.gold < rerollPrice(run)) return 'gold';
    run.gold -= rerollPrice(run); run.rerolls++; rollShop(run, rand);
    run.shop = run.shop.map((k, i) => was[i] && k); // a bought card stays empty for this visit (3.3)
    return null;
  }
  const healAmount = run => Math.ceil(playerMaxHp(run) * RM.heal.ratio); // max hp times the ratio, rounded up (room.md v0.40 2-4-1)
  function heal(run) {
    if (run.hp >= playerMaxHp(run)) return 'full';
    if (run.gold < RM.heal.price) return 'gold';
    run.gold -= RM.heal.price; const before = run.hp;
    run.hp = Math.min(playerMaxHp(run), run.hp + healAmount(run));
    return run.hp - before; // a number: the hp gained
  }
  // where: 'weapons' | 'trinkets' | 'items' | 'storage'.
  const resaleOf = t => Math.floor(priceOf(t.k) * RM.resell);
  function sell(run, where, i) {
    const t = run[where][i];
    if (!t || kindOf(t.k) === 'skill') return 'empty';
    // equipment and items (progression v0.9 2.4)
    run.gold += resaleOf(t);
    if (where === 'storage') run.storage.splice(i, 1); else run[where][i] = null;
    syncSkills(run);
    return null;
  }
  function unequip(run, where, i) {
    if (!run[where][i]) return 'empty';
    if (run.storage.length >= RM.storage) return 'room';
    run.storage.push(run[where][i]); run[where][i] = null;
    syncSkills(run);
    return null;
  }
  // From storage into a slot; what was there goes to storage in its place.
  function equip(run, si, where, i) {
    const t = run.storage[si];
    if (!t || !fits(t.k, where)) return 'empty';
    const old = run[where][i];
    run[where][i] = t;
    if (old) run.storage[si] = old; else run.storage.splice(si, 1);
    syncSkills(run);
    return null;
  }
  const weaponOf = t => { const g = G[t.k]; return { name: g.name, dice: g.dice, sides: g.sides, stat: g.stat, ...(g.speed && { speed: g.speed }), ...(g.rollStat && { rollStat: g.rollStat }), ...(g.fire && { fire: g.fire }), ...(g.guardCut && { guardCut: g.guardCut }) }; };
  // The run's build on the player (skills.md 4, room.md 2.3-2): the attacks of the two weapons, the owned skills and the worn weapons'
  // skills, the trinkets' bonuses. A second weapon of a type uses melee2 / ranged2.
  // Amounts stack, each set of dice rolls separately. Deferred effects are flags,
  // so a second copy changes the amount but never grants a second use.
  const triggers = Object.entries(D.gearTriggers);
  const summed = ['cost', 'maxAp', 'evadeCellsPlus', 'levelCut', 'clash', 'dmgCut', ...Object.keys(D.gearTriggers)];
  const separate = ['farDamage', 'takenCut', 'meleeCut'];
  function buildStats(run) {
    const gear = run.trinkets.filter(Boolean).map(t => G[t.k]), stats = statsOf(run);
    const out = { stats, maxHp: maxHpOf(stats.con) };
    for (const key of summed) out[key] = gear.reduce((n, g) => n + (g[key] || 0), 0);
    for (const [key, rule] of triggers) if (rule.stack === 'once') out[key] = Math.min(1, out[key]);
    for (const key of separate) out[key] = gear.map(g => g[key]).filter(Boolean);
    out.cost += D.fighters.player.costPerTurn;
    out.maxAp = Math.max(0, D.fighters.player.maxAp + out.maxAp);
    return out;
  }
  const deferred = Object.fromEntries(triggers.filter(([, rule]) => rule.flag));
  function triggerGear(p, trigger, ev, def = []) {
    for (const [key, rule] of triggers) {
      if (!p[key] || rule.trigger !== trigger || (rule.require && !def.includes(rule.require))) continue;
      if (rule.flag) p[rule.flag + 'Next'] = true;
      else if (rule.use === 'restoreAp') {
        const before = p.ap;
        p.ap = Math.min(p.maxAp, before + p[key]);
        if (p.ap > before) ev.apGain = p.ap - before;
      } else if (rule.use === 'returnWeapon') ev.recall = true;
      else if (rule.use === 'wallDamage') ev.dice += p[key];
    }
  }
  function wallDiceOf(p) {
    const wall = { dice: 1 };
    triggerGear(p, 'pushedWall', wall);
    return wall.dice;
  }
  function spendReward(p, use) {
    for (const rule of Object.values(deferred)) if (rule.use === use) p[rule.flag] = false;
  }
  const weaponActions = a => A[a]?.perWeapon ? [a, a + '2'] : [a];
  function applyBuild(p, run) {
    for (const k of WEAPON_KEYS) delete p[k];
    const attacks = [];
    for (const [i, key] of slotKeys(run).entries()) {
      if (!key) continue;
      const t = run.weapons[i], g = G[t.k];
      p[key] = { ...weaponOf(t), ...(g.skill && { skill: g.skill }) }; attacks.push(key);
    }
    if (!attacks.length) { const f = A.fist; p.melee = { name: f.label, dice: f.dice, sides: f.sides, stat: f.stat, fist: true }; attacks.push('melee'); } // skills 4.5-1
    p.actions = [...attacks, ...run.skillSlots.filter(Boolean).flatMap(weaponActions)]; // the slots' skills in slot order (skills v0.17 4.3-1)
    const { clash, ...build } = buildStats(run);
    Object.assign(p, build, { clashAdd: clash, costPerTurn: build.cost, hp: build.maxHp, speed: R.moveSpeed.base + build.stats.dex });
  }
  // Which weapon attack each weapon slot gives, as applyBuild hands them out; null = an empty slot.
  const slotKeys = run => { const n = {}; return run.weapons.map(t => t && (n[G[t.k].type] ? G[t.k].type + '2' : (n[G[t.k].type] = G[t.k].type))); };
  // What the duel left in the item slots goes back to the run: a used item leaves its slot, one picked up is kept.
  function keepItems(run, p) { run.items = run.items.map((t, i) => { const k = p.items[i]; return k ? (t && t.k === k ? t : { k }) : null; }); }
  // Putting on the gear in item slot i in place of what slot j of `where` holds, at once, while actions are chosen (items.md 4).
  // Only with nothing picked yet (acts), so no pick changes its weapon; not a weapon slot whose weapon lies on the floor.
  // Returns why not ('empty' | 'cost' | 'picked' | 'floor') or null. Cost and AP a turn follow from the next turn, hp and AP only get capped.
  function wear(st, run, i, where, j, acts = [], dry = false) {
    const p = st.p, k = p.items[i], was = slotKeys(run);
    if (!k || !G[k] || !fits(k, where)) return 'empty';
    if (acts.length) return 'picked';
    if (p.cost < A.wear.cost) return 'cost';
    if (where === 'weapons' && p.fallen.some(t => t.key === was[j])) return 'floor';
    if (dry) return null;
    const { hp, ap, cost } = p;
    keepItems(run, p); swapSlots(run, 'items', i, j, where);
    p.items[i] = run.items[i] && run.items[i].k;
    applyBuild(p, run);
    for (const [key, rule] of Object.entries(deferred)) if (!p[key]) p[rule.flag] = p[rule.flag + 'Next'] = false;
    p.hp = Math.min(p.maxHp, hp); p.ap = Math.min(p.maxAp, ap); p.cost = cost - A.wear.cost;
    const now = slotKeys(run); // a worn weapon on the floor stays there, under the attack its slot gives now
    for (const t of p.fallen) { const s = was.indexOf(t.key); if (s >= 0) { t.key = now[s]; delete p[t.key]; } }
    return null;
  }
  const rewardOf = grade => RM.reward[grade];
  // Where n coins land, each square metre alike: within coinNearM of where the player stood as the foe fell, edgeM inside the wall (duel.md v0.170 7.1-1).
  const coinSpots = (n, arena, at, rand) => Array.from({ length: n }, () => {
    for (;;) {
      const r = D.loot.coinNearM * Math.sqrt(rand()), a = 2 * Math.PI * rand(), p = { x: at.x + r * Math.sin(a), z: at.z + r * Math.cos(a) };
      if (Math.hypot(p.x, p.z) <= arena - D.loot.edgeM) return p;
    }
  });
  // A thing from the floor into item slot i after the duel (7.5); returns what was in it, to lie there instead (null: it was empty).
  function putItem(run, k, i) { const was = run.items[i]; run.items[i] = { k }; return was && was.k; }
  // A weapon from the floor into weapon slot j after the duel (7.5-0, 5-0-1): what was worn goes to the first empty item slot
  // ({ slot }), or, with none, lies down in its place ({ floor: its key }); {} when the slot was empty.
  function wearFloor(run, k, j) {
    const was = run.weapons[j], i = run.items.indexOf(null);
    run.weapons[j] = { k }; syncSkills(run);
    if (!was) return {};
    if (i < 0) return { floor: was.k };
    run.items[i] = was; return { slot: i };
  }

  // Returns the keys of the thrown weapons 귀환의 사슬 brought back to hand.
  // Also as collecting starts after a kill with no next turn (prototype-duel v0.87 8.8-1).
  function recallBack(st) {
    const back = st.p.fallen.filter(t => t.recall);
    for (const t of back) st.p[t.key] = t.weapon;
    st.p.fallen = st.p.fallen.filter(t => !t.recall);
    return back;
  }
  // Each timed effect owns one clock. A cloned action can supply different values.
  const statuses = D.statuses;
  const concentration = Object.keys(statuses).filter(k => statuses[k].concentration);
  const active = (f, k, turn) => (f[statuses[k].until] || 0) >= turn && turn > 0;
  const concentrationOf = (f, turn) => concentration.find(k => active(f, k, turn));
  const source = (f, key) => A[f.effectSources?.[key] || key];
  const isConcentration = a => !!statuses[A[a]?.status]?.concentration;
  function endConcentration(f, turn, lost) {
    for (const k of concentration) {
      if (f[statuses[k].until] && source(f, k).exhaust) {
        f.exhausted = true;
        if (lost) f.awakeLost = turn;
      }
      f[statuses[k].until] = 0;
    }
  }
  function grant(f, turn, act, event) {
    const a = A[act], k = a.status, status = statuses[k];
    if (!status) throw Error('Unknown timed effect: ' + act);
    if (status.concentration) {
      const old = concentrationOf(f, turn);
      if (old && old !== k) event.replaced = old;
      endConcentration(f, turn, old !== k);
      if (a.exhaust) f.exhausted = false;
    }
    if (k !== act || f.effectSources) (f.effectSources ||= {})[k] = act;
    event.until = f[status.until] = turn + a.turns - 1;
  }
  const saveOf = a => a.save || a.bleed || a.daze;
  function recover(f, h, ctx, ev) {
    const before = f.hp;
    ev.dice = rollDice(ctx, h.dice, h.sides);
    f.hp = Math.min(f.maxHp, before + ev.dice + (h.add || 0));
    ev.heal = f.hp - before; ev.hp = f.hp;
  }
  function startTurn(st) {
    st.turn++;
    if (st.turn > 1) st.p.prepConc = null;
    const back = recallBack(st);
    // 그림자 발찌, 인내의 견갑: earned last turn, on for this one only (8.9).
    for (const { flag } of Object.values(deferred)) {
      st.p[flag] = st.p[flag + 'Next'];
      st.p[flag + 'Next'] = false;
    }
    for (const f of [st.p, st.e]) {
      // 각성: its turns run out, exhausted from this one to the duel's end (prototype-duel v0.77 6.3); while on, cost +1 from the turn after it was drunk (6.4).
      if (f.awakeUntil && f.awakeUntil < st.turn) endConcentration(f, st.turn, false);
      f.turnCost = f.costPerTurn + (f.awakeUntil ? source(f, 'awaken').costAdd : 0); f.cost = f.turnCost - (st.turn === 1 && f.prepCost || 0); // what was spent in the corridor is missing on turn 1 (duel.md 6.3-1)
      if (st.turn > 1) f.ap = Math.min(f.maxAp, f.ap + R.apGain); // none on turn 1: full from the corridor, less what was used there (duel.md 6.3-2)
      if (f.control?.turn < st.turn) delete f.control;
      for (const { until } of Object.values(statuses)) if (f[until] && f[until] < st.turn) f[until] = 0;
    }
    return back.map(t => t.key);
  }

  // Before the duel, in the corridor (duel.md 6.3): what one uses on oneself, out of turn 1's cost and AP.
  // Turns are counted from turn 1, so it stands at 1 meanwhile. 도발 works on the foe, so not here.
  const canPrep = a => !A[a].control && (A[a].kind === 'buff' || A[a].kind === 'heal' || isFree(a));
  function startPrep(st) { st.turn = 1; st.p.cost = st.p.turnCost = st.p.costPerTurn; }
  function endPrep(st) { st.turn = 0; st.p.prepCost = st.p.turnCost - st.p.cost; }
  // Used at once, as in a turn with nothing else in it: of its events only the action's own. Returns whether it could be used.
  async function usePrep(st, act, ctx) {
    st.p.prepping = true; // 각성 drunk here adds its +1 from turn 1, not now (prototype-duel v0.79 6.4)
    try {
      if (!canPrep(act) || !canChoose(st.p, [act])) return false;
      await resolveTurn(st, [act], [], { ...ctx, emit: ev => (ev.type === 'item' || ev.type === 'buff' ? ctx.emit(ev) : undefined) });
      if (isConcentration(act)) (st.p.prepConc ||= []).push(act); // counted with turn 1 (prototype-duel v0.88 6.4-1-2)
      return true;
    } finally { st.p.prepping = false; }
  }

  // An attack needs its weapon, a worn weapon's skill too: not while that weapon lies on the floor, unless another like it is in hand
  // (items.md v0.14 3.4).
  const WEAPON_KEYS = ['melee', 'ranged', 'melee2', 'ranged2'];
  const holdsSkill = (f, a, gone = []) => WEAPON_KEYS.some(k => f[k]?.skill === a && !gone.includes(k));
  // 강타 (perWeapon) strikes with a weapon, never the bare hand (prototype-duel 9).
  const armedFor = (f, a) => { const w = f[A[a].weapon]; return !A[a].weapon || !!w && !(w.fist && A[a].perWeapon); };
  const usable = (f, a) => armedFor(f, a) && !(f.ammo?.action === a && f[f.ammo.count] <= 0) && (!(f.fallen || []).some(t => t.weapon.skill === a) || holdsSkill(f, a));
  function availableActions(f) { return f.actions.filter(a => usable(f, a)); }
  // What the player can always pick besides: defend, evade, throw each weapon held, pick up each one on the floor.
  function basicActions(f) {
    if (!f.basics) return [];
    return [...f.basics, ...WEAPON_KEYS.filter(k => f[k] && !f[k].fist).map(k => 'throw_' + k), ...f.fallen.map(t => 'pickup_' + t.key)];
  }
  function apCost(acts) { return acts.reduce((n, a) => n + A[a].ap, 0); }
  function costOf(acts) { return acts.reduce((n, a) => n + A[a].cost, 0); }
  // 각성 put in the line: its cost +1 is there at once, so one more action fits this turn; out of the line, gone again (prototype-duel v0.79 6.4).
  // Already awake: the +1 is in the turn's cost already.
  function costBonus(f, acts) { return !f.awakeUntil && !f.prepping ? acts.reduce((n, a) => n || A[a]?.costAdd || 0, 0) : 0; }
  // The item a floor key goes back to a slot as: 'hatchet2' -> 'hatchet', 'sword1' -> 'sword'; null for a worn weapon's ('melee2').
  // The slot an item picked is used from: the one picked (f.itemAt, items.md 1.5), else the first of its kind. Takes it off `at`.
  const slotOfItem = (items, at, a) => { const k = at.findIndex(i => items[i] === a); return k >= 0 ? at.splice(k, 1)[0] : items.indexOf(a); };
  const itemOf = key => { const k = (key || '').replace(/\d+$/, ''); return A[k]?.item ? k : null; };
  // coming: a Map filled with the slots things picked up will go into, and what.
  function itemsAfter(f, acts, coming) {
    const items = Array.from({ length: R.itemSlots }, (_, i) => f.items?.[i] || null), at = [...(f.itemAt || [])];
    for (const a of acts) {
      if (A[a].item) {
        const i = slotOfItem(items, at, a);
        if (i < 0) return null;
        items[i] = null;
      } else if (itemOf(A[a].picks)) {
        const i = items.indexOf(null);
        if (i < 0) return null;
        items[i] = itemOf(A[a].picks);
        coming?.set(i, items[i]);
      }
    }
    return items;
  }
  // The weapons in hand once `acts` are done: thrown ones gone, picked up ones back.
  function heldAfter(f, acts) {
    const held = { ...f };
    for (const a of acts) {
      const t = f.fallen?.find(x => x.key === A[a].picks);
      if (A[a].throws) delete held[A[a].throws]; else if (t && !itemOf(t.key)) held[t.key] = t.weapon;
    }
    return held;
  }
  // Any set of actions that fits this turn's cost and AP (spending all of it is optional).
  // An item can be picked as many times as it is carried; the cost alone limits potions and coatings (items.md v0.27 1.6).
  // Picked up earlier in the turn, a weapon's attack and skill can be picked after it (items.md v0.25 3.5).
  // The AP foreseen along the line, in order (items.md v0.58 2.1-1, 1-2): an AP 포션 fills what later actions spend; no reroll.
  // ok: no AP 포션 picked at full and no action short of AP. ap: left at the end; peak: the most reached; gains: what each AP 포션 fills.
  // Each action pays what the AP already there covers at turn start (upfront), in line order; only the rest (defer, by index) comes
  // from the AP 포션 before it, as it starts. The walk then starts from the AP left: 3/4, AP 포션, focus 2 -> 3, 1, 3 (items.md v0.62 2.1-1, 1-3).
  function apLine(f, acts) {
    let real = f.ap, ok = true; const gains = [], defer = acts.map(a => { if (A[a].apGain) return 0; const take = Math.min(real, A[a].ap); real -= take; return A[a].ap - take; });
    let ap = real; const upfront = f.ap - real; let peak = f.ap;
    acts.forEach((a, i) => {
      if (A[a].apGain) { if (ap >= f.maxAp) ok = false; const was = ap; ap = Math.min(f.maxAp, ap + A[a].apGain); gains.push(ap - was); peak = Math.max(peak, ap); }
      else if ((ap -= defer[i]) < 0) ok = false;
    });
    return { ok, ap, peak, gains, upfront, defer };
  }
  function canChoose(f, acts) {
    const n = (list, a) => list.filter(x => x === a).length;
    const can = [...availableActions(f), ...basicActions(f)];
    // A weapon thrown earlier in the turn is gone for the rest of it; each one is thrown or picked up once.
    const gone = (a, i) => {
      const thrown = acts.slice(0, i).map(b => A[b].throws).filter(Boolean);
      if (thrown.includes(A[a].throws || A[a].weapon)) return true;
      if (!thrown.length) return false;
      const held = { ...f };
      for (const t of picked(i)) held[t.key] = t.weapon;
      return thrown.some(k => held[k]?.skill === a) && !holdsSkill(held, a, thrown);
    };
    const picked = i => acts.slice(0, i).map(b => f.fallen?.find(t => t.key === A[b].picks)).filter(t => t && !itemOf(t.key));
    // Picked up earlier in the turn: the weapon's attack, its skill and throwing it again (items.md 3.5, 2026-12-13 user decision).
    const back = (a, i) => picked(i).some(t => A[a].throws === t.key || (f.actions.includes(a) && (A[a].weapon === t.key || t.weapon.skill === a)));
    if (!itemsAfter(f, acts)) return false;
    // 각성 포션: one a turn, and not with another concentration buff in the line (prototype-duel v0.87 6.4-1)
    const conc = [...(f.prepConc || []), ...acts]; // the corridor and turn 1 together (6.4-1-2)
    if (conc.some(a => statuses[A[a]?.status]?.exclusive) && conc.filter(isConcentration).length > 1) return false;
    return acts.every((a, i) => A[a].item || (can.includes(a) || back(a, i)) && !gone(a, i) && !(A[a].picks && n(acts, a) > 1))
      && costOf(acts) <= f.cost + costBonus(f, acts)
      && acts.every(a => !A[a].perDuel || (f.used[a] || 0) + n(acts, a) <= A[a].perDuel) // 묵주의 회복 (prototype-duel 8.12)
      && apLine(f, acts).ok; // AP in line order; an AP 포션 not at full (items.md v0.58 2.1-1, 1-2)
  }
  const isFree = a => A[a].kind === 'item'; // potion or coating: no attack, used in its turn like a buff (items.md v0.34 4)

  const isDefense = a => A[a].kind === 'defend' || A[a].kind === 'evade';

  // Chance for the attack picked first and, apart, for the 1 cost left: base + situation rules (prototype-duel v0.49 4.1, 1-1, 1-2). d = distance to the player when the enemy picks.
  // No skill the turn before (skillOk): part of the melee chance becomes `skill` (enemy-behavior 1-3, prototype-duel v0.52 4.1-4).
  function skillChoices(f, budget, attacksOnly = false, ap = f.ap) {
    const weights = f.skillWeights || {};
    const available = availableActions(f).filter(a => {
      const x = A[a];
      if (x.intent !== 'skill' || x.ap > ap || x.cost > budget || weights[a] === 0) return false;
      if (x.kind === 'attack') return true;
      return !attacksOnly && !f[statuses[x.status]?.until] &&
        f.actions.some(b => A[b].kind === 'attack' && A[b].cost <= budget - x.cost && A[b].ap <= ap - x.ap && weights[b] !== 0 && usable(f, b));
    });
    return [...new Set([...(f.skillOrder || []), ...available])].filter(a => available.includes(a));
  }
  function enemyChances(f, d, skillOk = !f.skillLast) {
    const c = withRules(f, f.choice, d);
    if (c.ranged && !availableActions(f).includes('ranged')) { c.melee += c.ranged; c.ranged = 0; } // no ranged weapon: its share goes to melee
    const skills = skillChoices(f, f.cost);
    if (f.skillShift && skills.length && skillOk && c.melee > 0) {
      c.skill = Math.min(f.skillShift, c.melee);
      c.melee = Math.round((c.melee - c.skill) * 100) / 100;
    }
    return c;
  }
  function withRules(f, base, d) {
    const c = { ...base }, rules = f.choiceRules || {};
    const on = { far: rules.far && d > rules.far.distOver, hurt: rules.hurt && f.hp <= f.maxHp * rules.hurt.hpRatio };
    for (const k of Object.keys(on)) if (on[k]) for (const [a, v] of Object.entries(rules[k].add)) if (a in c) c[a] = Math.max(0, Math.round((c[a] + v) * 100) / 100);
    return c;
  }
  // The 1 cost left after an attack: defend, evade or none. Defended the last two turns: none (enemy-behavior.md v0.12 1-6).
  function enemyRestChances(f, d) {
    if (!f.restChoice) return { none: 1 };
    return f.defRun >= 2 ? { defend: 0, evade: 0, none: 1 } : withRules(f, f.restChoice, d);
  }

  // The enemy's actions for the turn that just started: the boss follows its pattern, the others roll (prototype-duel 4).
  // A mandatory pattern step (currently rest) beats a one-turn order, which beats the normal plan.
  // Do not roll a random plan until needed: the same RNG also drives combat.
  function enemyPlan(f, turn, choose) {
    const pat = f.pattern, step = pat && pat[(turn - 1 - (f.patSkip || 0)) % pat.length];
    if (step && !step.length) return { acts: step };
    // The run's first two duels (run.md 9절 1-0-5, 1-2-1): the enemy's actions by turn; the last one repeats when `loop`, else the normal plan follows.
    const sc = f.script, scAct = sc && (sc.loop ? sc.acts[Math.min(turn, sc.acts.length) - 1] : sc.acts[turn - 1]);
    if (scAct) return { acts: [scAct] };
    const order = f.control;
    if (order?.turn === turn) {
      const count = order.spendAll ? Math.max(1, Math.floor(f.cost / A[order.force].cost)) : 1;
      return { acts: Array(count).fill(order.force), deferPattern: !!pat };
    }
    return { acts: step || choose() };
  }

  function enemyActs(st, rand) {
    const pat = st.e.pattern;
    const plan = enemyPlan(st.e, st.turn, () => enemyChoose(st.e, rand, dist(st)));
    if (plan.deferPattern) st.e.patSkip = (st.e.patSkip || 0) + 1;
    const ammo = st.e.ammo;
    let left = ammo && st.e[ammo.count];
    const acts = plan.acts.map(a => (ammo?.action === a && left-- <= 0 ? ammo.fallback : a));
    if (!pat) st.e.defRun = acts.some(isDefense) ? (st.e.defRun || 0) + 1 : 0; // turns in a row with a defense (1-6); not the boss
    st.e.skillLast = acts.some(a => A[a].intent === 'skill'); // read by the next turn's pick (4.1-4)
    return acts;
  }

  // Each turn (prototype-duel v0.52 4.1): an attack first - melee, ranged or the skill share - then, with the 1 cost left,
  // defend, evade or none. After rage (no attack) the 1 left is an attack: melee, ranged and smash, the skill share's smash part
  // (raging now, so all of it; not barred by the turn before: 1-5, 1-7), in their proportions (enemy-behavior 1-4).
  function enemyChoose(f, rand, d) {
    const owned = availableActions(f);
    const payable = (a, cost, ap) => owned.includes(a) && A[a].cost <= cost && A[a].ap <= ap && f.skillWeights?.[a] !== 0;
    const fallback = (cost, ap) => owned.find(a => A[a].kind === 'attack' && payable(a, cost, ap));
    const roll = (c, cost = f.cost, ap = f.ap) => {
      let x = rand();
      for (const [a, p] of Object.entries(c)) {
        if (a !== 'skill' && !payable(a, cost, ap)) continue;
        if ((x -= p) < 0) return a;
      }
      return null;
    };
    let pick = roll(enemyChances(f, d));
    const chooseSkill = list => {
      if (list.length < 2) return list[0];
      const weight = a => f.skillWeights?.[a] ?? 1;
      let x = rand() * list.reduce((n, a) => n + weight(a), 0);
      return list.find(a => (x -= weight(a)) < 0);
    };
    if (pick === 'skill') pick = chooseSkill(skillChoices(f, f.cost));
    pick ||= fallback(f.cost, f.ap);
    if (!pick) return [];
    const out = [pick], remaining = f.cost - A[pick].cost, ap = f.ap - A[pick].ap;
    if (A[out[0]].kind !== 'attack' && remaining >= 1) {
      // An opening buff must leave an attack. Preserve the existing draw order.
      const c = enemyChances(f, d, true), skills = skillChoices(f, remaining, true, ap);
      const attacks = Object.entries(c).filter(([k]) => k === 'skill' ? skills.length : A[k]?.kind === 'attack' && payable(k, remaining, ap));
      const sum = attacks.reduce((n, [, p]) => n + p, 0);
      const next = roll(sum ? Object.fromEntries(attacks.map(([k, p]) => [k, p / sum])) : {}, remaining, ap);
      const attack = next === 'skill' ? chooseSkill(skills) : next || fallback(remaining, ap);
      if (attack) out.push(attack);
    } else if (remaining >= 1) {
      let y = rand();
      for (const [a, p] of Object.entries(enemyRestChances(f, d))) if ((y -= p) < 0) { if (a !== 'none' && payable(a, remaining, ap)) out.push(a); break; }
    }
    return out; // the defense last: defenses take no pairing slot (3.6, 9.5)
  }

  function inRange(act, d) {
    const r = A[act].range;
    if (!r) return A[act].kind === 'attack'; // ranged attacks have no range (5.6)
    return !!r && d >= r[0] - EPS && d <= r[1] + EPS;
  }

  // A weapon may override the action's roll stat: thrown weapons roll str though ranged (7.6).
  const rollStatKey = (f, act) => { const w = f[A[act].weapon]; return (w && w.rollStat) || A[act].rollStat; };
  const rollStatOf = (f, act) => f.stats[rollStatKey(f, act)];
  function focusBonus(st, f) { return active(f, 'focus', st.turn) ? source(f, 'focus').clashBonus : 0; }
  // Everything else on a clash roll: gloves, 각성 +2, exhaustion -2.
  const clashAdd = (st, f) => (f.clashAdd || 0) + (active(f, 'awaken', st.turn) ? source(f, 'awaken').clashBonus : 0) + (f.exhausted ? source(f, 'awaken').exhaust.clashBonus : 0);

  // Clash roll: d20 + mod each side. Ties and double nat20 / double nat1 re-roll; `onTie` runs before each re-roll
  // and returns true to stop the clash (the duel ended), then clash returns null.
  // Ranged disadvantage (clash.md v0.8 2.10): a ranged-type attack (thrown weapons too) begun with the opponent within
  // rangedDisadvantage rolls its d20 twice and keeps the lower, naturals included. d20() returns [face used, both faces if two].
  const disadv = (st, act) => A[act].kind === 'attack' && A[act].type === 'ranged' && dist(st) <= R.rangedDisadvantage + EPS;
  // adv: the higher of two. Disadvantage and advantage together cancel to one die (clash.md 2.10-1).
  const d20 = (ctx, dis, adv = false) => { const a = ctx.roll(20); if (!dis === !adv) return [a]; const b = ctx.roll(20); return [dis ? Math.min(a, b) : Math.max(a, b), [a, b]]; };
  // dis: { p, e } - which side rolls at a disadvantage.
  async function clash(st, pa, ea, ctx, onTie = null, dis = {}) {
    // 박치기: dazed this turn, every clash roll at disadvantage. 겨누기: a ranged attack's clash roll at advantage (prototype-duel 9).
    // Record the cause at the roll: a ranged attacker may already have moved by the time the dice appear.
    const cause = w => st[w].dazedTurn === st.turn ? (dis[w] ? 'both' : 'daze') : dis[w] ? 'near' : null;
    const disP = cause('p'), disE = cause('e');
    // 그림자 발찌: the turn's first clash rolled with dex, its rerolls too (8.9).
    const shadow = !!(st.p.evadeAdv && st.p.dexAdv) && rollStatKey(st.p, pa) === 'dex';
    if (shadow) spendReward(st.p, 'dexClash');
    const aimed = (f, a) => active(f, 'aim', st.turn) && A[a].type === statuses.aim.advantage;
    const advP = shadow || aimed(st.p, pa), advE = aimed(st.e, ea);
    const rolls = [];
    const winnerOf = ({ p, e, pTotal, eTotal }) => {
      if (p === 20 && e !== 20) return 'p';
      if (e === 20 && p !== 20) return 'e';
      if (p === 1 && e !== 1) return 'e';
      if (e === 1 && p !== 1) return 'p';
      if (p === e && (p === 20 || p === 1)) return null;
      return pTotal > eTotal ? 'p' : eTotal > pTotal ? 'e' : null;
    };
    let rerolled = false;
    for (;;) {
      const pMod = rollStatOf(st.p, pa) + focusBonus(st, st.p) + clashAdd(st, st.p) + (A[pa].clashMod || 0);
      const eMod = rollStatOf(st.e, ea) + focusBonus(st, st.e) + clashAdd(st, st.e) + (A[ea].clashMod || 0);
      const fx = st.fixed, fi = fx && Math.min(st.turn, fx.playerRoll.length) - 1; // the run's first duel: fixed faces by turn (run.md 9절 1-0-4)
      const first = fx ? [fx.playerRoll[fi]] : d20(ctx, disP, advP), [e, eDice] = fx ? [fx.enemyRoll[fi]] : d20(ctx, disE, advE); // the player's die first
      const rollOf = ([p, pDice]) => ({ p, e, pTotal: p + pMod, eTotal: e + eMod, pMod, eMod, ...(pDice && { pDice, pAdv: advP }), ...(eDice && { eDice, eAdv: advE }),
        ...(pDice && disP && { pDis: disP }), ...(eDice && disE && { eDis: disE }) });
      let r = rollOf(first), winner = winnerOf(r);
      rolls.push(r);
      // Reroll (clash.md 1.6-2): the player who lost may roll its own die again for rerollAp, again and again while AP lasts; the new face stands.
      while (winner === 'e' && !st.fixed && st.p.ap - (st.p.apHeld || 0) >= R.rerollAp && ctx.reroll && await ctx.reroll(r, { pa, ea, rolls })) {
        rerolled = true; st.p.ap -= R.rerollAp;
        rolls.push(r = { ...rollOf(d20(ctx, disP, advP)), reroll: true });
        winner = winnerOf(r);
        await ctx.emit({ type: 'reroll', roll: r, winner });
      }
      // nat: decided by a natural 20 or 1, not the totals (clash.md v0.54 9-1, 9-2)
      if (winner) return { winner, crit: (winner === 'p' ? r.p : e) === 20, nat: [1, 20].includes(r.p) || [1, 20].includes(r.e), rolls, pTotal: r.pTotal, eTotal: r.eTotal, ...(rerolled && { rerolled }), ...(shadow && { shadow }) };
      if (onTie && await onTie(r, rolls)) return null;
    }
  }

  function rollDice(ctx, n, sides) {
    let t = 0;
    for (let i = 0; i < n; i++) t += ctx.roll(sides);
    return t;
  }

  // An action's damage dice and stat. A thrown weapon: its dice x throwDice + str.
  function damageOf(f, act) {
    const t = A[act].throws && f.thrown?.weapon;
    if (t) return { dice: t.dice * R.throwDice, sides: t.sides, stat: 'str' };
    const d = A[act].damage || f[A[act].weapon];
    return d && A[act].extraDice ? { ...d, dice: d.dice + A[act].extraDice } : d;
  }
  // 인내의 견갑: what it adds to the next attack now, con for each one worn (8.9).
  const distanceDamage = (d, metres) => d ? Math.min(d.max, Math.floor(metres / d.per + EPS)) : 0;
  const conHitOf = f => (f.conHit ? (f.guardCon || 0) * f.stats.con : 0);
  // from: the distance as it was shot (명사수의 골무). con: conHitOf for the turn's first attack.
  function baseDamage(st, f, act, ctx, { walked = 0, from = 0, con = 0 } = {}) {
    const t = A[act].throws && f.thrown.weapon, d = damageOf(f, act);
    if (st.fixed) { const n = f === st.p ? st.fixed.playerDmg : st.fixed.enemyDmg; return { dice: n, mod: 0, bonus: 0, dash: 0, total: n }; } // the run's first duel: a fixed hit before QTE (run.md 9절 1-0-4)
    const dice = rollDice(ctx, d.dice, d.sides); // 강타: one more die
    // Rage: melee attacks and melee-type skills +2. Part of the modifier: a crit does not double it (qte.md 1.2).
    const bonus = active(f, 'rage', st.turn) && A[act].type === 'melee' ? source(f, 'rage').damageBonus : 0;
    // Lunge: +1 per whole dashDamage.per metres this action walked in, capped; a fixed bonus like rage, so a crit does not double it (qte.md 1.2).
    const dash = distanceDamage(A[act].dashDamage, walked);
    // Coating: its dice once on an attack dealing weapon damage (items.md v0.72 2.2): a melee weapon's blow or skill, a bow or crossbow shot, a weapon thrown from
    // a weapon slot or an item slot; not the bare hand, 어깨 밀치기, 박치기 or a bomb. A thrown item adds no stat (2.3).
    const key = A[act].weapon, armed = key ? !f[key].fist : Object.values(G).some(g => g.slot === 'weapon' && g.skill === act);
    const coat = active(f, 'oil', st.turn) && (armed && (A[act].type === 'melee' || key) || t || A[act].item === 'thrown' && G[act]?.slot === 'weapon') ? rollDice(ctx, source(f, 'oil').coat.dice, source(f, 'oil').coat.sides) : 0;
    // 불타는 검: its fire dice on its attack and when thrown (prototype-duel v0.42 8.2).
    const w = t || f[key] || A[act], fire = w && w.fire ? rollDice(ctx, w.fire.dice, w.fire.sides) : 0;
    // 명사수의 골무: the worn bow or crossbow only, not a throw (8.10). Fixed like dash: a crit does not double it, nor con.
    const far = A[act].weapon && A[act].type === 'ranged' ? (f.farDamage || []).reduce((n, g) => n + distanceDamage(g, from), 0) : 0;
    const mod = d.stat ? f.stats[d.stat] : 0;
    return { dice, mod, bonus, dash, ...(coat && { coat }), ...(fire && { fire }), ...(far && { far }), ...(con && { con }), total: dice + mod + bonus + dash + coat + fire + far + con };
  }

  // 노장의 장갑: damage dealt -10% a pair, rounded down (8.7).
  // One reducer for preview extrema and rolled hits. The call site fixes the
  // stage (after defense or QTE) and skips dice on a fully avoided hit.
  const rollCuts = (cuts, ctx) => cuts.reduce((n, d) => n + rollDice(ctx, d.dice, d.sides), 0);
  function reduceMelee(f, act, n, ctx, ev) {
    if (n <= 0 || !f.meleeCut?.length || f.thrown || A[act].type !== 'melee') return n;
    const cut = rollCuts(f.meleeCut, ctx);
    if (ev) ev.meleeCut = cut;
    return Math.max(1, n - cut);
  }
  const cutDamage = (f, n) => (f.dmgCut ? Math.floor(n * Math.max(0, 1 - f.dmgCut) + 1e-9) : n);
  // What the description boards show (duel-screen 22-26): the least and most `act` deals now, by the same sums as a real hit, and its stat.
  // No crit, clash loss, vsDefense, dash, distance, defense or QTE. null: no damage, or its weapon is not in hand.
  // lo, hi and the rest: what it is made of, for the board's lines under the sum (22-38.4-0, 4-1).
  function damageRange(st, f, act) {
    const k = A[act].throws, g = k ? { ...f, thrown: { weapon: f[k] || f.fallen.find(t => t.key === k)?.weapon } } : f, d = damageOf(g, act);
    if (!d) return null;
    // Tutorial hits are fixed, but the tooltip shows the weapon's normal damage.
    const preview = st.fixed ? { ...st, fixed: null } : st;
    const at = roll => baseDamage(preview, g, act, { roll }, { con: conHitOf(f) }), lo = at(() => 1), hi = at(sides => sides);
    // 명사수의 골무 (8.10-2): a melee blow less its dice, never under 1, as a real hit; 0 stays 0.
    const bound = (n, roll) => reduceMelee(g, act, cutDamage(f, n), { roll });
    return { min: bound(lo.total, sides => sides), max: bound(hi.total, () => 1), stat: d.stat, lo, hi, dice: d.dice, sides: d.sides,
      coat: hi.coat ? source(f, 'oil').coat : undefined, fire: (k ? g.thrown.weapon : f[A[act].weapon] || A[act]).fire, guardCon: f.guardCon, cut: f.dmgCut };
  }

  // The QTE against one hit (qte.md v0.25 6~8: zones counted in cells, given in degrees). act: the enemy's attack, null for the wall. c: its clash, if it had one. def: the player's
  // defenses this turn; both together add up (defense.md v0.7 2-3), and the same one adds its part each time it is picked (v0.21 2-5).
  // dexGap: the attacker's dex - the player's, for every attack whatever stat it rolls (v0.27 6-5-4, 6-5-5). p: the player, for the trinkets (6-1, 6-5-3).
  // A clash decided by a natural keeps the default zone size and level (qte.md v0.33 6-3).
  function qteSpec(act, c = null, def = [], dexGap = 0, p = {}) {
    const q = D.qte, a = q.attacks[act] || q.attacks.melee, [lo, hi] = q.guardRange, times = d => def.filter(x => x === d).length;
    const guard = (c && !c.nat ? Math.min(hi, Math.max(lo, a.guardCells + Math.trunc((c.pTotal - c.eTotal) / q.clashStep))) : a.guardCells) + times('defend') * q.defendCells;
    // Defence level 1-10: the attack's, + a step per clashStep lost by, + a step per guardLevelDexStep of dexGap (6-3, 6-5-3, 6-5-6)
    const level = Math.min(10, Math.max(1, a.guardLevel + (c && !c.nat ? Math.max(0, Math.trunc((c.eTotal - c.pTotal) / q.clashStep)) : 0) + Math.trunc(dexGap / q.guardLevelDexStep) - (p.levelCut || 0)));
    return { def, level, revolutionSec: q.revolutionMaxSec - (level - 1) * (q.revolutionMaxSec - q.revolutionMinSec) / 9, guardDeg: guard * q.cellDeg, evadeDeg: Math.min(guard, times('evade') * q.evadeCells + (p.evadeCellsPlus || 0)) * q.cellDeg, // the ring's cells even when evade isn't picked (prototype-duel v0.85 8.9-4)
      guardDamage: Math.round(q.damage.guard * 100 - times('defend') * q.defendCut) / 100 };
  }
  // QTE judgement. angle/zoneStart in degrees, needle runs 0 -> 360.
  // Guard zone [start, start+guard); its centre evadeDeg, if any, is the evade zone, judged evadeSlackCells wider on each side than it is drawn (8-1).
  const evadeSlack = evadeDeg => (evadeDeg ? D.qte.evadeSlackCells * D.qte.cellDeg : 0);
  function qteJudge(angle, zoneStart, pressed = true, { guardDeg, evadeDeg } = qteSpec()) {
    if (!pressed) return 'miss';
    const evadeStart = zoneStart + (guardDeg - evadeDeg) / 2, slack = evadeSlack(evadeDeg);
    if (evadeDeg && angle >= evadeStart - slack && angle < evadeStart + evadeDeg + slack) return 'evade';
    if (angle >= zoneStart && angle < zoneStart + guardDeg) return 'guard';
    return 'miss';
  }
  // Where an unpressed needle misses: the end of the guard zone or of the evade judgement, whichever is later (7-1).
  function qteEnd(zoneStart, { guardDeg, evadeDeg } = qteSpec()) { return zoneStart + Math.max(guardDeg, (guardDeg + evadeDeg) / 2 + evadeSlack(evadeDeg)); }
  function qteZoneStart(rand, { guardDeg } = qteSpec()) { return D.qte.minStartDeg + rand() * (D.qte.maxEndDeg - guardDeg - D.qte.minStartDeg); }
  function applyQteMultiplier(dmg, mult) { return Math.floor(dmg * mult); }

  // Damage to the player always goes through a QTE.
  // 인내의 견갑 (prototype-duel v0.83 8.10-1): damage taken, after the QTE, less its dice, never under 0. No roll when nothing is taken.
  function reduceTaken(f, n, ctx, event) {
    if (n <= 0 || !f.takenCut?.length) return n;
    event.takenCut = rollCuts(f.takenCut, ctx);
    return Math.max(0, n - event.takenCut);
  }
  async function hitPlayer(st, amount, ctx, spec) {
    let res = await ctx.qte(amount, spec);
    if (res === 'evade' && !spec.evadeDeg) res = 'guard'; // no evade zone: the same spot is guard
    const p = st.p, cut = Math.max(...WEAPON_KEYS.map(k => p[k]?.guardCut || 0)); // a shield in hand, once (8.3)
    const ev = { qte: res, final: applyQteMultiplier(amount, res === 'guard' ? Math.max(0, Math.round((spec.guardDamage - cut) * 100) / 100) : D.qte.damage[res]) };
    triggerGear(p, res, ev, spec.def);
    ev.final = reduceTaken(p, ev.final, ctx, ev);
    return ev;
  }

  // Both down at once (simultaneous ranged hits) counts as the player's loss (3-1.8).
  function checkOver(st) {
    st.over = st.p.hp <= 0 ? 'lose' : st.e.hp <= 0 ? 'win' : null;
  }

  // One attack from `who` ('p'|'e'). clashInfo: result of clash() if this attack clashed.
  // extra: baseDamage's walked, from, con.
  // defense: { p, e } - what each side answers hits with (makeDefense).
  async function executeAttack(st, who, act, defense, clashInfo, ctx, extra = {}) {
    const atk = st[who], tgtKey = who === 'p' ? 'e' : 'p', tgt = st[tgtKey];
    const dmg = baseDamage(st, atk, act, ctx, extra);
    const crit = !!(clashInfo && clashInfo.winner === who && clashInfo.crit);
    const a0 = axis(st), ahead = who === 'p' ? a0 : { x: -a0.x, z: -a0.z }; // the way it struck, before anyone steps aside
    // A crit multiplies the dice only - the damage dice, coating and fire - not the stat, rage or dash bonus (qte.md 1.2, user decision 2026-12-12).
    let amount = crit ? dmg.total + (dmg.dice + (dmg.coat || 0) + (dmg.fire || 0)) * (R.critMultiplier - 1) : dmg.total;
    const ev = { type: 'attack', who, act, dmg, crit, raw: amount };
    // Losing a melee clash halves the loser's damage, after the crit and before defense / QTE (clash.md v0.2 1.6-1, qte.md v0.2 2).
    // Only melee clashes reach here with a loser: melee vs ranged voids the loser's action, ranged vs ranged has no clash.
    // Damage only: the shove contest below still rolls.
    if (clashInfo && clashInfo.winner !== who) { amount = Math.floor(amount * R.clashLoserDamage); ev.lostClash = amount; }
    // 급소 찌르기: x2 when the target picked defend or evade this turn, before defense / QTE (prototype-duel v0.42 8).
    if (A[act].vsDefense && defense[tgtKey].list.length) { amount *= A[act].vsDefense; ev.vsDefense = amount; }
    if (atk.dmgCut) { amount = cutDamage(atk, amount); ev.cut = amount; } // before defense / QTE (8.7)

    const def = defense[tgtKey].take();
    if (who === 'p') {
      if (def.includes('defend')) {
        const roll = ctx.roll(R.defendDie), block = roll + tgt.stats.con;
        ev.defend = { roll, con: tgt.stats.con, block };
        amount = Math.max(0, amount - block);
      } else if (def.includes('evade')) {
        // No natural 20/1 and no clash bonus here; a clashed attack reuses its clash total.
        let pRoll, pDice, pTotal, reused = false;
        if (clashInfo) { pTotal = clashInfo.pTotal; reused = true; }
        else { [pRoll, pDice] = d20(ctx, disadv(st, act)); pTotal = pRoll + rollStatOf(atk, act); } // a fresh roll of a disadvantaged shot (defense.md v0.3 11)
        const eRoll = ctx.roll(20), eTotal = eRoll + tgt.stats.dex;
        const dodged = eTotal >= pTotal;
        ev.evade = { pRoll, ...(pDice && { pDice }), pTotal, reused, eRoll, eTotal, dodged };
        if (dodged) { amount = 0; ev.sidestep = sidestep(st, tgtKey, act, ctx.rand); }
      }
      // 명사수의 골무 (8.10-2): a melee blow's damage, with the defense's cut, less its dice, never under 1; not a throw; 0 stays 0.
      amount = reduceMelee(atk, act, amount, ctx, ev);
    } else {
      const spec = qteSpec(act, clashInfo, def, atk.stats.dex - tgt.stats.dex, tgt);
      await ctx.emit({ ...ev, type: 'incoming', spec });
      Object.assign(ev, await hitPlayer(st, amount, ctx, spec));
      amount = ev.final;
      if (ev.qte === 'evade') ev.sidestep = sidestep(st, 'p', act, ctx.rand); // every evade moves (5-3.3)
    }

    ev.final = amount;
    if (atk.thrown && (ev.defend || ev.qte === 'guard')) atk.thrown.deflected = true; // blocked: it glances off
    else if (atk.thrown && !ev.sidestep) atk.thrown.hit = true; // not evaded either: it drops where it struck
    tgt.hp = Math.max(0, tgt.hp - amount);

    // A hit of 1+ slides the target hitPush (no wall damage). A shove effect pushes its own distance instead if the pusher wins
    // d20 + str vs d20 + the higher of str and dex (movement.md v0.37 2.3; ties hold, no naturals); rolled even at 0 damage, not if evaded; only it can hit the wall (5-1).
    let wall = null, shove = false;
    const dodged = (ev.evade && ev.evade.dodged) || ev.qte === 'evade';
    if (A[act].shoves && !dodged) {
      const aRoll = ctx.roll(20), tRoll = ctx.roll(20);
      const aTotal = aRoll + atk.stats.str, tStat = tgt.stats.dex > tgt.stats.str ? 'dex' : 'str', tTotal = tRoll + tgt.stats[tStat];
      shove = aTotal > tTotal;
      ev.shoveRoll = { aRoll, aTotal, tRoll, tStat, tTotal, ok: shove };
    }
    // Saves (prototype-duel v0.42 6.1, 8): rolled when not evaded, even at 0 damage. d20 + stat vs base + the attacker's str.
    const sv = saveOf(A[act]);
    if (sv && !dodged) {
      const roll = ctx.roll(20), total = roll + tgt.stats[sv.stat], target = sv.base + atk.stats.str;
      ev.save = { stat: sv.stat, roll, total, target, ok: total >= target };
      if (!ev.save.ok) {
        if (sv.push) shove = true;
        if (A[act].bleed) { tgt.bleed = sv.turns; tgt.bleedSource = act; }
        if (A[act].daze) ev.dazed = tgt.dazedTurn = st.turn + 1;
      }
    }
    if (shove || amount >= 1) {
      const a = axis(st), dir = who === 'p' ? a : { x: -a.x, z: -a.z };
      // Shoved away: only that distance, no hit slide added (movement.md v0.41 2.4). Held or no shove: the slide of a hit of 1+.
      const pushM = !shove ? R.hitPush : sv?.push || shoveDist(atk, tgt);
      const r = pushBack(tgt, dir, pushM, ctx.rand);
      ev.push = r.moved;
      if (shove && r.blocked && tgt.hp > 0) wall = true;
    }
    // No stepping aside after an attack (movement.md v0.18 4.8): the attacker stays where it struck or shot from.
    ev.dist = dist(st);
    ev.tgtHp = tgt.hp;
    if (wall) ev.wall = true; // a wall hit follows (screen: event turn, duel.md v0.85 8-10)
    await ctx.emit(ev);
    await holdCheck(st, tgtKey, amount, ctx);

    if (wall) await wallHit(st, tgtKey, defense, ctx);
    checkOver(st);
    // 찌르고 빠지기: steps straight away from the target after the hit; the wall stops it, no wall damage (8.5).
    if (A[act].retreat && atk.hp > 0 && !st.over) {
      const a = axis(st), dir = who === 'p' ? { x: -a.x, z: -a.z } : a, from = dist(st), moved = slide(atk, dir, A[act].retreat).moved;
      await ctx.emit({ type: 'move', re: true, retreat: who, from, pMove: who === 'p' ? moved : 0, eMove: who === 'e' ? moved : 0, sec: moved / atk.speed, to: dist(st) });
    }
    // 거대 짐승's 돌진 (enemy-behavior.md v0.27 7-2, 7-3): evaded, it runs on past the target the way it charged; a wall in the way stops it,
    // hurts it (one wall die: 무쇠 팔찌 is for pushes, prototype-duel 8.9-1). No push, so no bend near the wall.
    if (A[act].overrun && ev.qte === 'evade' && atk.hp > 0 && !st.over) {
      const from = dist(st), { moved, blocked } = slide(atk, ahead, A[act].overrun);
      await ctx.emit({ type: 'move', re: true, overrun: who, blocked, from, pMove: who === 'p' ? moved : 0, eMove: who === 'e' ? moved : 0, sec: moved / atk.speed, to: dist(st) });
      if (blocked) { await wallHit(st, who, defense, ctx, 1); checkOver(st); }
    }
    // An evade that failed still moves, once the hit, its push and the wall are done: the enemy's, and the player's with a QTE
    // guard or miss (movement.md v0.27 4.3). A guarded shot is parried: pushed only (v0.25 4.3).
    if (tgt.hp > 0 && def.includes('evade') && (who === 'e' ? ev.qte === 'miss' || (ev.qte === 'guard' && A[act].type !== 'ranged') : !ev.evade.dodged))
      await ctx.emit({ type: 'evadeMove', who: tgtKey, ...sidestep(st, tgtKey, act, ctx.rand, true) });
  }

  // Pushed into the wall with push left over: 1d4 (the player gets a QTE), then the hold roll (5-1.7, 5-2.5).
  // The player's defenses answer it too, without moving (defense.md v0.7 2-4).
  async function wallHit(st, who, defense, ctx, dice = wallDiceOf(st[who === 'p' ? 'e' : 'p'])) {
    const f = st[who], roll = rollDice(ctx, dice, R.wallDamageDie); // 무쇠 팔찌: more dice
    const w = { type: 'wall', who, roll, dice };
    if (who === 'p') { const spec = qteSpec(null, null, defense.p.take(), st.e.stats.dex - st.p.stats.dex, st.p); await ctx.emit({ ...w, type: 'incoming', spec }); Object.assign(w, await hitPlayer(st, roll, ctx, spec)); }
    else w.final = roll;
    f.hp = Math.max(0, f.hp - w.final);
    w.tgtHp = f.hp;
    await ctx.emit(w);
    await holdCheck(st, who, w.final, ctx);
  }

  // Buff hold roll (8-2): every hit of 1+ while a buff lasts rolls d20 + con vs max(10, floor(damage / 2)).
  // Lower ends the buff; no naturals. QTE evade (0 damage) never rolls.
  async function holdCheck(st, key, amount, ctx) {
    const f = st[key];
    const act = concentrationOf(f, st.turn);
    if (!act || amount < 1 || f.hp <= 0) return;
    const roll = ctx.roll(20), total = roll + f.stats.con, target = Math.max(R.holdMinTarget, Math.floor(amount / 2));
    const kept = total >= target;
    if (!kept) endConcentration(f, st.turn, true);
    await ctx.emit({ type: 'hold', who: key, act, roll, con: f.stats.con, total, target, kept });
  }

  // One side's defenses for this turn. take(): the ones that answer this hit. The enemy's are used up one a hit, in order (slot does not
  // matter); the player's all last the whole turn (defense.md v0.7 2-3).
  function makeDefense(acts, lasts) {
    const list = acts.filter(isDefense).map(a => ({ a, used: false }));
    return {
      list,
      take() {
        const ds = lasts ? list : list.filter(x => !x.used).slice(0, 1);
        for (const d of ds) d.used = true;
        return ds.map(d => d.a);
      },
    };
  }

  // How far a won shove pushes (movement.md v0.41 2.5): by the str difference, the same for both sides.
  const shoveDist = (by, tgt) => Math.min(R.shoveMax, Math.max(R.shoveMin, R.shoveMin + (by.stats.str - tgt.stats.str) * R.shovePerStr));

  // Melee clash tie push (5-2): on a tie, before the re-roll, each slides opponent str x tiePush m apart.
  // Decided clashes push nobody. A wall stop deals 1d4 (the player QTEs).
  // A push (hit slide, shove, tie push) goes straight back, except that a fighter within wallBendM of the wall when it starts is pushed
  // wallBendDeg off straight back, to the side that leaves it nearer the arena centre (random only when both are the same); the distance
  // is the same and the wall still stops it (movement.md v0.20 4.5).
  function pushBack(f, dir, amount, rand) {
    if (AR - len(f.pos) > R.wallBendM + EPS) return slide(f, dir, amount);
    const p0 = f.pos, a = (R.wallBendDeg * Math.PI) / 180;
    const ends = [1, -1].map(sg => {
      const c = Math.cos(sg * a), s = Math.sin(sg * a);
      f.pos = p0;
      const r = slide(f, { x: dir.x * c - dir.z * s, z: dir.x * s + dir.z * c }, amount);
      return { r, pos: f.pos };
    });
    const d = len(ends[0].pos) - len(ends[1].pos), pick = Math.abs(d) < EPS ? (rand() < 0.5 ? 0 : 1) : d < 0 ? 0 : 1;
    f.pos = ends[pick].pos;
    return ends[pick].r;
  }
  function tieKnockback(st, rand) {
    const a = axis(st);
    const p = pushBack(st.p, { x: -a.x, z: -a.z }, st.e.stats.str * R.tiePush, rand), e = pushBack(st.e, a, st.p.stats.str * R.tiePush, rand);
    return { p: p.moved, e: e.moved, pWall: p.blocked, eWall: e.blocked };
  }

  // Rotate fighters `keys` around centre c by up to `deg` (signed), stopping (in 1° steps) where one would leave the arena.
  // Distances to c stay the same. Returns the signed angle actually turned.
  function turn(st, keys, c, deg) {
    const rel = keys.map(k => ({ x: st[k].pos.x - c.x, z: st[k].pos.z - c.z }));
    const at = d => {
      const t = (Math.sign(deg) * d * Math.PI) / 180, co = Math.cos(t), s = Math.sin(t);
      return rel.map(v => ({ x: c.x + v.x * co - v.z * s, z: c.z + v.x * s + v.z * co }));
    };
    const want = Math.abs(deg), inside = ps => ps.every(q => len(q) <= AR + EPS);
    let done = 0;
    for (let d = 1; d <= want; d++) { if (!inside(at(d))) break; done = d; }
    if (done === Math.floor(want) && inside(at(want))) done = want;
    at(done).forEach((q, i) => { st[keys[i]].pos = q; });
    axis(st);
    return Math.sign(deg) * done;
  }


  // Evade (5-3.3): the evader moves out of the attack. Melee-type: 30° around the attacker at range end + 0.5 m.
  // Ranged-type: 1 m sideways off the shot's line. Of the two sides, take the one farther from the wall;
  // never blocked by the wall. Counts as the gap opening (5-4.1). hit: after a failed evade the 30° keeps the distance it was left at.
  function sidestep(st, who, act, rand, hit = false) {
    const atk = st[who === 'p' ? 'e' : 'p'].pos, ax = axis(st), from = dist(st);
    const u = who === 'e' ? ax : { x: -ax.x, z: -ax.z }; // attacker -> evader
    const at = sg => {
      if (A[act].type === 'ranged') {
        const e = st[who].pos, s = R.evadeSideM * sg;
        return { x: e.x - u.z * s, z: e.z + u.x * s };
      }
      const t = (sg * R.evadeSideDeg * Math.PI) / 180, r = hit ? from : A[act].range[1] + R.evadeMargin;
      return { x: atk.x + (u.x * Math.cos(t) - u.z * Math.sin(t)) * r, z: atk.z + (u.x * Math.sin(t) + u.z * Math.cos(t)) * r };
    };
    const two = [at(1), at(-1)];
    let q = Math.abs(len(two[0]) - len(two[1])) < EPS ? two[rand() < 0.5 ? 0 : 1] : two.sort((a, b) => len(a) - len(b))[0]; // equal sides: either (movement.md v0.11 4.0)
    // shortcut: if even the inner side is outside, pull it onto the wall; a near-wall attacker can cause this.
    if (len(q) > AR) { const k = AR / len(q); q = { x: q.x * k, z: q.z * k }; }
    st[who].pos = q;
    axis(st);
    return { kind: A[act].type, dist: dist(st) };    return { kind: A[act].type, dist: dist(st), next };
  }

  // Walk in before an action (movement.md v0.11 5): a side whose attack has a range and is out of it walks straight at the other until the
  // attack reaches, however far that is. Two walkers each come at their own speed (2 + dex m/s), so the faster one covers more, and they
  // stop where the longer reach lands; the clash starts there (clash.md v0.7 1.10). Ranged attacks, buffs and defenses never move.
  // Pass null for a side that does not act now. `cap`: walk at most this far in all (the half-way clash against a shot).
  // `re` only tags a later walk of the same action; `shot` (visual only): who fires a shot that flies while this walk happens.
  // The event's `sec` is how long the walk takes.
  const reach = act => (act && A[act].kind === 'attack' && A[act].range ? A[act].range[1] : null);
  async function approach(st, pa, ea, ctx, { re = false, cap = null, shot = null } = {}) {
    const from = dist(st), rp = reach(pa), rr = reach(ea);
    const vp = rp != null && from > rp + EPS ? st.p.speed : 0, ve = rr != null && from > rr + EPS ? st.e.speed : 0;
    if (!vp && !ve) return null;
    const gap = Math.min(cap ?? Infinity, from - Math.max(vp ? rp : 0, ve ? rr : 0)), sec = gap / (vp + ve), a = axis(st);
    const w = { from, pMove: slide(st.p, a, vp * sec).moved, eMove: slide(st.e, { x: -a.x, z: -a.z }, ve * sec).moved, sec };
    w.to = dist(st);
    await ctx.emit({ type: 'move', re, ...(shot ? { shot } : {}), ...w });
    return w;
  }

  // Who meets whom: both queues in chosen order, paired front to front. Defenses answer hits and take no slot (3.6, 4.3),
  // so they are listed apart. Used by resolveTurn and by the screen's clash order column.
  function clashQueues(pActs, eActs) {
    return { p: pActs.filter(a => !isDefense(a)), e: eActs.filter(a => !isDefense(a)), defenses: eActs.filter(isDefense) };
  }

  // The screen's expected rows (duel-screen v1.01 22-15): the turn played on a copy with level dice, every QTE missed and
  // nobody falling; the rows are its pairs and lone actions in order. Each row: { p, e } (either may be missing).
  async function predictRows(st, pActs, eActs) {
    const c = structuredClone(st), rows = [];
    c.p.hp = c.e.hp = 1e6;
    let n = 0;
    const ctx = {
      roll: s => 1 + ((n = (n * 1103515245 + 12345) % 2147483648) % s), // a fixed sequence: the same rows every time, ties broken
      rand: () => 0.5, qte: async () => 'miss',
      emit: async ev => { if (ev.type === 'slot') rows.push({ p: ev.pa, e: ev.ea }); else if (ev.type === 'leftover') rows.push({ [ev.who]: ev.act }); },
    };
    await resolveTurn(c, pActs, eActs, ctx);
    return rows;
  }

  function thrownSource(f, act, enemy) {
    const key = A[act].throws;
    if (key) return { key, weapon: f[key] };
    if (enemy && f.ammo?.action === act) return { key: f.ammo.item, weapon: f[act] };
    if (G[act]?.slot === 'weapon') return { key: act, weapon: weaponOf({ k: act }) };
    return null;
  }
  async function resolveTurn(st, pActs, eActs, ctx) {
    AR = st.arena ?? R.arenaRadius;
    // 각성 lost to a hold roll: its extra action goes that moment, a defense too (prototype-duel v0.88 6.4-1-1)
    const emit0 = ctx.emit; ctx = { ...ctx, emit: async ev => { await emit0(ev); if (ev.type === 'hold' && ev.who === 'p' && !ev.kept) await awakeDrop(); } };
    // 각성's extra action (prototype-duel v0.87 6.4-1): the last one picked, when the line spends the +cost; dropped if 각성 ends in the turn.
    const pBonus = costBonus(st.p, pActs), awakeCost = pBonus || (st.p.awakeUntil >= st.turn ? source(st.p, 'awaken').costAdd : 0);
    let awakeExtra = awakeCost && pActs.length && costOf(pActs) > st.p.cost + pBonus - awakeCost ? (pActs.findLast(isDefense) || pActs[pActs.length - 1]) : null; // the line's last as the screen shows it: a defense first (v0.89 6.4-1-4)
    // AP 포션 (items.md v0.60 2.1-2): each fills what it would in line order. The AP of actions after the first one is taken as each
    // starts, the rest at once; what those still need beyond the potions to come is held from a reroll (clash.md v0.57 1.6-2).
    // An action after it pays from the AP already there when that is enough, at once; only short, from the potion as it starts (items.md v0.61 2.1-2).
    // One action may pay both ways (items.md v0.62 2.1-3).
    const pLine = apLine(st.p, pActs), surgeGains = pLine.gains, later = pActs.map((act, i) => ({ act, ap: pLine.defer[i] })).filter(x => x.ap);
    const held = () => { st.p.apHeld = Math.max(0, later.reduce((n, x) => n + x.ap, 0) - surgeGains.reduce((n, g) => n + g, 0)); };
    held();
    for (const [f, acts] of [[st.p, pActs], [st.e, eActs]]) { f.ap -= f === st.p ? pLine.upfront : apCost(acts); f.cost += costBonus(f, acts) - costOf(acts); }
    await ctx.emit({ type: 'reveal', pActs, eActs });

    // Items (items.md v0.34 4, clash.md v0.36 1-3): a potion or a coating is used in its place in the order, taking buffSec like a buff;
    // it works as it is finished. A used item is gone; one whose turn never comes (the duel over) stays.
    // The concentration buff on now, if any (skills 3.2): a new one replaces it (the screen logs which, duel-screen v0.60 19-3.13).
    const pAt = [...(st.p.itemAt || [])], spend = (f, a) => { const i = slotOfItem(f.items, f === st.p ? pAt : [], a); if (i >= 0) f.items[i] = null; }; // its slot stays, empty
    const useItem = async a => {
      const p = st.p, ev = { type: 'item', who: 'p', act: a };
      if (A[a].apGain) { const before = p.ap; p.ap = Math.min(p.maxAp, p.ap + (surgeGains.shift() ?? A[a].apGain)); ev.apGain = p.ap - before; held(); }
      else if (A[a].heal) recover(p, A[a].heal, ctx, ev);
      else grant(p, st.turn, a, ev);
      await ctx.emit(ev);
    };

    // No move phase (2.6): each action walks in when it runs (5-4).
    const defense = { p: makeDefense(pActs, true), e: makeDefense(eActs) };
    const Q = clashQueues(pActs, eActs);
    const awakeDrop = async () => { // once 각성 ended by a hold roll this turn, its extra action goes if it has not run
      if (!awakeExtra || st.p.awakeLost !== st.turn) return;
      const x = awakeExtra, d = defense.p.list; awakeExtra = null;
      if (isDefense(x)) { const k = d.map(y => y.a).lastIndexOf(x); if (k < 0) return; d.splice(k, 1); } else if (Q.p.at(-1) === x) Q.p.pop(); else return;
      await ctx.emit({ type: 'awakeDrop', who: 'p', act: x });
    };
    const isAtk = a => !!a && A[a].kind === 'attack';
    const applyBuff = async (w, act) => {
      // 겨누기 and 도발 are no concentration buffs (prototype-duel 9): they end nothing and roll no hold.
      if (A[act].control) {
        // One order for the next turn. Reapplying it neither stacks nor extends it.
        const turn = st.turn + 1;
        st[w === 'p' ? 'e' : 'p'].control = { ...A[act].control, turn };
        await ctx.emit({ type: 'buff', who: w, act, until: turn });
        return;
      }
      const ev = { type: 'buff', who: w, act, until: undefined };
      grant(st[w], st.turn, act, ev);
      await ctx.emit(ev);
      if (w === 'p') await awakeDrop(); // replaced by focus or rage: as by a hold roll (6.4-1-1)
    };
    // walked: how far each side has walked in for its current action (lunge damage).
    const walked = { p: 0, e: 0 };
    const go = async (...a) => { const w = await approach(st, ...a); if (w) { walked.p += w.pMove; walked.e += w.eMove; } return w; };
    const run = async (w, act, c) => { await executeAttack(st, w, act, defense, c, ctx, { walked: walked[w], ...began[w], from: dist(st) }); await fall(w); }; // from: the distance as it is shot (prototype-duel 8.10)
    // Used up as its turn comes: an item, a weapon thrown.
    const began = { p: {}, e: {} }; // what the start of each side's action fixes for its damage: 인내의 견갑's con
    const begin = (w, act) => {
      const f = st[w], k = A[act].throws;
      const x = w === 'p' && later.find(y => y.act === act); if (x) { later.splice(later.indexOf(x), 1); f.ap -= x.ap; held(); } // its AP as it starts (items.md 2.1-2)
      if (A[act].perDuel) f.used[act] = (f.used[act] || 0) + 1;
      began[w] = { con: isAtk(act) ? conHitOf(f) : 0 };
      if (isAtk(act)) spendReward(f, 'attack'); // the turn's first attack, landed or not
      if (A[act].item) spend(f, act); // provisional: one never reached because the duel ended stays (items.md open question)
      const thrown = thrownSource(f, act, w === 'e');
      if (!thrown) return;
      const a = axis(st), s = w === 'p' ? 1 : -1;
      f.thrown = { ...thrown, dir: { x: a.x * s, z: a.z * s } };
      if (k) delete f[k];
      if (w === 'e' && f.ammo?.action === act) f[f.ammo.count]--;
    };
    // A thrown weapon lands behind its target, the way it was thrown, once its action is over, hit or not; the wall stops it (items.md v0.13 3.3).
    // Batted aside or blocked, it lands throwDeflectM beside whoever did it instead, on the flight's right: the side the screen bats it to (v0.17 3.3).
    // Hit, it drops throwHitM in front of the one hit (v0.18 3.3).
    // The enemy's hand axes too, for the player to pick up; they are numbered, to choose one (v0.16 3.8).
    const fall = async w => {
      const f = st[w], floor = st.p.fallen;
      if (!f.thrown) return;
      const { key, weapon, dir, deflected, hit } = f.thrown, t = { key, weapon, pos: st[w === 'p' ? 'e' : 'p'].pos };
      if (hit && WEAPON_KEYS.includes(key)) triggerGear(f, 'wornHit', t); // 귀환의 사슬 (8.8), worn weapons only (items.md 4.5)
      if (itemOf(key)) for (let n = 1; floor.some(x => x.key === t.key) || t.key === key; n++) t.key = key + n;
      if (deflected) slide(t, { x: -dir.z, z: dir.x }, R.throwDeflectM);
      else if (hit) slide(t, { x: -dir.x, z: -dir.z }, R.throwHitM);
      else slide(t, dir, f.stats.str * R.throwFallPerStr);
      delete f.thrown; floor.push(t);
      await ctx.emit({ type: 'weaponFall', who: w, key: t.key, pos: t.pos });
    };
    // Picking up (3.5): walks straight to the weapon, however far.
    const pickUp = async act => {
      const p = st.p;
      // Cancelled (stunned and the like): every action picked after it this turn goes too; cost and AP stay spent (items.md v0.26 3.5).
      // shortcut: nothing sets stunUntil yet (no stun in the game); the rule is tested by setting it by hand.
      if (st.turn <= (p.stunUntil || 0)) { const dropped = Q.p.splice(0); await ctx.emit({ type: 'pickupCancel', who: 'p', act, dropped }); return; }
      const t = p.fallen.find(x => x.key === A[act].picks), from = dist(st), way = Math.hypot(t.pos.x - p.pos.x, t.pos.z - p.pos.z);
      p.pos = { ...t.pos };
      if (way > EPS) await ctx.emit({ type: 'move', re: false, pickup: true, item: t.key, from, pMove: way, eMove: 0, sec: way / p.speed, to: dist(st) });
      axis(st);
      p.fallen = p.fallen.filter(x => x !== t);
      const it = itemOf(t.key);
      if (!it) p[t.key] = t.weapon;
      else for (let i = 0; i < R.itemSlots; i++) if (!p.items[i]) { p.items[i] = it; break; }
      await ctx.emit({ type: 'pickup', who: 'p', act, key: t.key });
    };
    // An action that is no attack: a buff or picking up.
    const mend = async (w, act) => { // 회복 (prototype-duel v0.42 8): no buff, no hold roll
      const ev = { type: 'item', who: w, act };
      recover(st[w], A[act].heal, ctx, ev);
      await ctx.emit(ev);
    };
    const apply = (w, act) => (A[act].kind === 'pickup' ? pickUp(act) : A[act].kind === 'heal' ? mend(w, act) : isFree(act) ? useItem(act) : applyBuff(w, act));
    // Picking up against an attack (items.md v0.20 3.5, clash.md v0.27 1.11-1): both start at once. A walking attacker chases the
    // walker at its own speed until in reach; a shot reaches it halfway through its walk (provisional, as clash.md 2.3; asked 기획).
    // Whoever gets there first goes first: the walker picks up and is hit there, or is hit on the way and walks on to pick up.
    // race: where both are once the attack reaches the walker or the walker gets there, whichever comes first. Reads only.
    // delay: the enemy is still busy (its buff) this long before its attack sets off (clash.md 1-2).
    const race = (pa, ea, delay = 0) => {
      const p = st.p, e = st.e, t = p.fallen.find(x => x.key === A[pa].picks), rr = reach(ea), from = dist(st);
      const to = t.pos, way = Math.hypot(to.x - p.pos.x, to.z - p.pos.z), ta = way / p.speed;
      const along = s => (way > EPS ? Math.min(1, (p.speed * s) / way) : 1), at = s => ({ x: p.pos.x + (to.x - p.pos.x) * along(s), z: p.pos.z + (to.z - p.pos.z) * along(s) });
      let th = Infinity, ep = { ...e.pos }; // th: when the attack reaches the walker; Infinity: not before it gets there
      if (rr == null) th = delay + from / R.shotSpeed; // shot at delay, flying distance / shotSpeed (clash.md v0.35 1-1)
      else { // step the chase until in reach or the walker is there, that moment included (then the rest is the usual walk in)
        for (let s = 0; ;) {
          const pp = at(s), dx = pp.x - ep.x, dz = pp.z - ep.z, d = Math.hypot(dx, dz);
          if (s >= delay - EPS && d <= rr + EPS) { th = s; break; }
          if (s >= ta) break;
          const h = Math.min(0.005, ta - s), k = s < delay ? 0 : Math.min(e.speed * h, d - rr) / d; ep = { x: ep.x + dx * k, z: ep.z + dz * k };
          s = h < 0.005 ? ta : s + h;
        }
      }
      const first = Math.min(th, ta), pp = at(first), pMove = Math.hypot(pp.x - p.pos.x, pp.z - p.pos.z), eMove = Math.hypot(ep.x - e.pos.x, ep.z - e.pos.z);
      return { th, ta, hit: th <= ta + EPS, first, pp, ep, pMove, eMove, from, shot: rr == null }; // hit: the same moment too, landing comes first (1.11-0-1)
    };
    // The attack starts while the walker is on its way (a shot as it is shot, a melee blow as it comes in reach): it lands one-sided
    // and the walker walks on to pick up (true). The walker there first: it picks up, the attack has not started and waits to clash
    // with the walker's next attack (false; clash.md 1-1, items.md 3.5).
    const pickUpUnderAttack = async (pa, ea, r) => {
      const p = st.p, e = st.e, hit = r.hit;
      p.pos = r.pp; e.pos = r.ep;
      walked.e += r.eMove;
      if (r.pMove > EPS || r.eMove > EPS) await ctx.emit({ type: 'move', re: false, pickup: true, item: A[pa].picks, from: r.from, pMove: r.pMove, eMove: r.eMove, sec: r.first, to: dist(st), ...(hit && r.shot ? { shot: 'e' } : {}) });
      axis(st);
      if (!hit) { await pickUp(pa); return false; }
      await run('e', ea, null);
      if (!st.over) await pickUp(pa);
      return true;
    };
    // An attack of w's that starts within sec: a shot (at once), or a blow in reach by then, w walking alone. A buff takes buffSec;
    // an attack started meanwhile lands one-sided beside it, dex order (clash.md 1-1, 1-2, 11).
    const startsWithin = (w, a, sec) => { const r = reach(a); if (r == null) return dist(st) / R.shotSpeed - flown[w] <= sec + EPS; const gap = dist(st) - r; return gap <= EPS || gap / st[w].speed <= sec + EPS; };

    // Pairs: the fronts of both queues meet while both sides still have actions. Only attacks count toward the order (clash.md 1-1):
    // a buff, a heal or a pickup takes its time beside the other side's action, and that side's attack either starts first and lands
    // one-sided, or has not started when it ends and then clashes with the next attack. Each side goes on at once when its action ends.
    // One attack at most lands one-sided during a buff or a pickup; a second one started meanwhile clashes with the next attack (clash.md 1-3).
    let pairs = 0, eDelay = 0; const carry = { p: false, e: false }, flown = { p: 0, e: 0 }, airborne = { p: false, e: false }; // airborne: a shot put back in the queue still flying, already begun // flown: a shot already in the air this long // carry: walked toward the other's buff or pickup, its attack waits: that walk still counts (lunge)
    for (let i = 0; Q.p.length && Q.e.length && !st.over; i++) {
      await awakeDrop(); if (!Q.p.length) break;
      const p0 = Q.p[0], e0 = Q.e[0], air = { ...flown }, going = { ...carry }; // going: already walking in // air: how long each side's shot has flown as this pair meets
      let pa = p0, ea = e0, pickupRace;
      if (!isAtk(p0) && !isAtk(e0)) { if (A[p0].kind === 'pickup') pa = null; } // the enemy's buff lands now; the pickup meets what comes after it
      else if (!isAtk(p0)) {
        if (A[p0].kind === 'pickup') pickupRace = race(p0, e0, eDelay - flown.e);
        if (pickupRace ? !pickupRace.hit : !startsWithin('e', e0, R.buffSec)) ea = null;
      }
      else if (!isAtk(e0)) { if (!startsWithin('p', p0, R.buffSec)) pa = null; }
      if (pa) { Q.p.shift(); if (!carry.p) walked.p = 0; carry.p = false; flown.p = 0; if (!airborne.p) begin('p', pa); airborne.p = false; }
      if (ea) { Q.e.shift(); if (!carry.e) walked.e = 0; carry.e = false; flown.e = 0; if (!airborne.e) begin('e', ea); airborne.e = false; }
      const slot = isAtk(pa) && isAtk(ea) ? pairs++ : null; // only two attacks clashing are numbered (duel-screen v1.02 22-15.2)
      await ctx.emit({ type: 'slot', slot, pa, ea });
      if (!pa || !ea) { // one side's buff or pickup, the other's attack still to start
        const w = pa ? 'p' : 'e', act = pa || ea;
        const o = w === 'p' ? 'e' : 'p', y = Q[o][0];
        if (A[act].kind === 'pickup' && isAtk(e0)) { await pickUpUnderAttack(act, e0, pickupRace); carry.e = true; eDelay = 0; if (pickupRace.shot) flown.e = dist(st) / R.shotSpeed - (pickupRace.th - pickupRace.ta); } // the shot lands when it would have
        else {
          // The other side's attack sets off with the buff and walks in for buffSec, not yet in reach (or it would have landed one-sided).
          if (y && isAtk(y) && reach(y) == null) flown[o] += R.buffSec; // the shot is on its way, not landed yet
          else if (y && isAtk(y)) { if (await go(o === 'p' ? y : null, o === 'e' ? y : null, ctx, { cap: st[o].speed * R.buffSec })) carry[o] = true; }
          await apply(w, act);
          eDelay = w === 'e' && y && A[y].kind === 'pickup' ? R.buffSec : 0; // a pickup beside it: the enemy's next attack sets off this much later
        }
        continue;
      }
      const pAtk = isAtk(pa), eAtk = isAtk(ea);
      const actOf = w => (w === 'p' ? pa : ea);

      if (!pAtk || !eAtk) {
        // Buff with an attack (3.18): no clash, higher dex first (a tie: the buff lands first, so that hit rolls to hold it); both start at once on screen (1.11-1).
        // The attack walks in until it reaches.
        // Two buffs just both land.
        if (A[pa].kind === 'pickup' && eAtk) { await pickUpUnderAttack(pa, ea, pickupRace); continue; }
        const atk = pAtk ? 'p' : eAtk ? 'e' : null;
        const buffs = ['p', 'e'].filter(w => !isAtk(actOf(w)));
        // A potion, a coating or a heal works only once its time is up: the hit meanwhile comes first, whatever the dex (1.11-0).
        const late = buffs.filter(w => atk && (A[actOf(w)].kind !== 'buff' || st[atk].stats.dex > st[w].stats.dex));
        for (const w of buffs) if (!late.includes(w)) await apply(w, actOf(w));
        if (atk) {
          await go(atk === 'p' ? pa : null, atk === 'e' ? ea : null, ctx);
          await run(atk, actOf(atk), null);
        }
        for (const w of late) if (!st.over) await apply(w, actOf(w));
        continue;
      }

      const pT = A[pa].type, eT = A[ea].type;

      // Melee vs ranged (clash.md v0.7 2.3~6): the melee side runs in as the shot flies; the shot reaches it halfway through its walk and
      // they clash there. The loser loses its action. A winning melee side runs the rest of the way and hits; a losing one stops at the
      // halfway point and takes the shot.
      if (pT !== eT) {
        const mw = pT === 'melee' ? 'p' : 'e', rw = mw === 'p' ? 'e' : 'p';
        const dis = { [rw]: disadv(st, actOf(rw)) }; // by the distance before the runner comes in (clash.md v0.8 2.10)
        const step = Math.max(0, dist(st) - reach(actOf(mw)));
        // Halfway when both start at once; a shot already flying, or a runner already coming, meets where they really meet (clash.md v0.58 1-1-3).
        const meet = air[rw] > EPS || going[mw] ? Math.min(step, st[mw].speed * Math.max(0, dist(st) - air[rw] * R.shotSpeed) / (st[mw].speed + R.shotSpeed)) : step / 2;
        if (meet > EPS) await go(mw === 'p' ? pa : null, mw === 'e' ? ea : null, ctx, { shot: rw, cap: meet });
        const c = await clash(st, pa, ea, ctx, null, dis); // a tie here just re-rolls, no push (5-2)
        await ctx.emit({ type: 'clash', slot, pa, ea, ...c, vsRanged: true });
        const loser = c.winner === mw ? rw : mw;
        await ctx.emit({ type: 'voided', who: loser, act: actOf(loser) });
        if (st[loser].thrown) st[loser].thrown.deflected = true; // batted aside
        await fall(loser);
        if (c.winner === mw) {
          await go(mw === 'p' ? pa : null, mw === 'e' ? ea : null, ctx, { re: true });
          await run(mw, actOf(mw), c);
        } else {
          await run(rw, actOf(rw), c);
        }
        continue;
      }

      // Ranged vs ranged (3-1.8): no clash; the one shot earlier lands first (clash.md v0.47 2.8-1). At the same moment, higher dex + projectile
      // speed hits first; equal: both land at once.
      if (pT === 'ranged') {
        const sp = w => st[w].stats.dex + (A[actOf(w)].speed ?? st[w][A[actOf(w)].weapon].speed);
        const lead = air.p - air.e, apart = Math.abs(lead) > EPS, by = apart ? lead : sp('p') - sp('e');
        const same = by === 0, order = by >= 0 ? ['p', 'e'] : ['e', 'p'];
        await ctx.emit({ type: 'volley', first: same ? null : order[0], apart, pSpeed: sp('p'), eSpeed: sp('e') });
        // Shot apart, the first lands and its side starts a melee attack: the other shot, still flying, clashes with it (clash.md v0.56 1-1-2).
        const [L, T] = order, next = Q[L][0];
        if (apart && isAtk(next) && reach(next) != null) {
          await run(L, actOf(L), null);
          if (!st.over) { Q[T].unshift(actOf(T)); airborne[T] = true; flown[T] = Math.max(0, dist(st) / R.shotSpeed - Math.abs(lead)); }
          continue;
        }
        for (const w of order) {
          if (st.over && !same) { await ctx.emit({ type: 'skipped', who: w, act: actOf(w) }); break; }
          await run(w, actOf(w), null);
        }
        continue;
      }

      // Two melee-type attacks: both walk in until the longer reach lands, and clash there (clash.md v0.7 1.3, 1.10).
      await go(pa, ea, ctx);
      const c = await clash(st, pa, ea, ctx, async (r, rolls) => {
        const k = tieKnockback(st, ctx.rand);
        await ctx.emit({ type: 'knock', tie: r.pTotal, pa, ea, rolls: rolls.slice(), p: k.p, e: k.e, dist: dist(st), walls: ['p', 'e'].filter(w => k[w + 'Wall'] && st[w].hp > 0) });
        for (const w of ['p', 'e']) if (k[w + 'Wall'] && st[w].hp > 0) await wallHit(st, w, defense, ctx);
        checkOver(st);
        return !!st.over;
      });
      if (!c) break;
      await ctx.emit({ type: 'clash', slot, pa, ea, ...c });
      // Winner first, then loser. Whoever a push or an evade left out of range walks in first (movement.md v0.23 5-4).
      const first = c.winner, second = first === 'p' ? 'e' : 'p';
      for (const w of [first, second]) {
        if (st.over) { await ctx.emit({ type: 'skipped', who: w, act: actOf(w) }); break; }
        await go(w === 'p' ? pa : null, w === 'e' ? ea : null, ctx, { re: true });
        await run(w, actOf(w), c);
      }
    }

    // One side done (clash.md v0.34 1-12): the other goes on with what it has left, in the order picked, no separate stage.
    // Buffs just land; attacks walk in and hit without a clash (defenses still answer, the player still QTEs).
    for (let i = 0; (Q.p.length || Q.e.length) && !st.over; i++) {
      await awakeDrop();
      for (const w of ['p', 'e']) {
        const act = Q[w].shift();
        if (!act || st.over) continue;
        if (!carry[w]) walked[w] = 0; carry[w] = false; // a walk made during the other's buff still counts (lunge)
        begin(w, act);
        await ctx.emit({ type: 'leftover', who: w, act });
        if (!isAtk(act)) { await apply(w, act); continue; }
        await go(w === 'p' ? act : null, w === 'e' ? act : null, ctx, { re: true });
        await run(w, act, null);
      }
    }

    // Bleeding (8.4): at each turn end 1d4, no QTE, no push; a hit like any other for the hold roll.
    for (const w of ['p', 'e']) {
      const f = st[w];
      if (!f.bleed || st.over) continue;
      f.bleed--;
      const bleed = A[f.bleedSource || 'rend'].bleed;
      const rolled = rollDice(ctx, bleed.dice, bleed.sides), cut = {}, roll = reduceTaken(f, rolled, ctx, cut); // roll: what is taken (8.10-1)
      f.hp = Math.max(0, f.hp - roll);
      await ctx.emit({ type: 'bleed', who: w, roll, ...(cut.takenCut && { rolled, ...cut }), left: f.bleed, tgtHp: f.hp });
      await holdCheck(st, w, roll, ctx);
      checkOver(st);
    }
    for (const w of ['e', 'p']) {
      const unused = defense[w].list.filter(x => !x.used).map(x => x.a);
      if (unused.length) await ctx.emit({ type: 'defenseExpired', who: w, acts: unused });
    }
    await ctx.emit({ type: 'turnEnd', over: st.over });
  }

  // mulberry32: same seed, same sequence of numbers in [0, 1). Shared by sim.js and the screen's ?seed=.
  // Hit turn (duel.md v0.138 8-10), kept here so it can be tested without a screen: degrees the view turns on a clash loser's damage,
  // the step of hitTurnDegs for the damage against the one hit's max hp: one step up for each of hitTurnRatios reached (v0.142).
  function hitTurnDeg(dmg, maxHp, C) {
    return C.hitTurnDegs[C.hitTurnRatios.filter(r => dmg / maxHp >= r - 1e-9).length];
  }
  // Turn curve (duel.md v0.143 8-8-5-1-1): how far along a turn is at t (0..1) of its time; turnEasePow sets how hard it slows to the end.
  // Hit turn time (duel.md v0.144 8-8-5-1-1): seconds for a turn of `deg` (as turned, after side keep), in line from hitTurnSecMin at the
  // smallest step to hitTurnSecMax at the largest, held at both ends.
  function hitTurnSecOf(deg, C) {
    const lo = C.hitTurnDegs[0], hi = C.hitTurnDegs[C.hitTurnDegs.length - 1], k = Math.min(1, Math.max(0, (Math.abs(deg) - lo) / (hi - lo)));
    return C.hitTurnSecMin + (C.hitTurnSecMax - C.hitTurnSecMin) * k;
  }
  function turnEase(t, C) { return 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), C.turnEasePow); }
  // Side keep (duel.md v0.141 8-8-8): how much of a turn of `deg` is made so the fighters keep their screen sides. `line`: the line between
  // them, degrees off the screen's vertical, measured the way the turn goes. It must not come within half of sideKeep (the band's whole width) of the vertical ahead: the turn
  // stops on the last unit before that, 0 when it is there already.
  // Turn way (duel.md v0.147 8-8-6): each turn picks clockwise (+1) or back (-1) by chance. `off` is the view's signed degrees off the
  // duel's start bearing; the way back toward it is taken with 0.5 + 0.5 * min(1, |off| / turnBiasDeg); at the start bearing, even.
  function backChance(off, C) { return 0.5 + 0.5 * Math.min(1, Math.abs(off) / C.turnBiasDeg); }
  function turnWay(off, r, C) { const back = off > 0 ? -1 : 1; return r < backChance(off, C) ? back : -back; }
  function sideKeepDeg(deg, line, C) {
    const a = ((((line + 90) % 180) + 180) % 180) - 90; // into [-90, 90)
    const ahead = a < 0 ? -a : 180 - a; // degrees to the vertical, the turn's way
    return Math.max(0, Math.min(deg, Math.floor((ahead - C.sideKeep / 2) / C.unit + 1e-9) * C.unit));
  }

  // Wall to the top (duel.md v0.178 8-14): the way a turn brings the near wall toward the top of the screen, 0 for either. `up`: the way to that
  // wall from the fighter nearer to it, degrees off straight up as the view stands (a turn of t adds t), null with no wall near.
  function wallWay(up) { const u = up === null ? 0 : ((up % 360) + 540) % 360 - 180; return u === -180 ? 0 : -Math.sign(u); }

  // Clear turn (duel.md v0.179 8-12 to 8-14): signed degrees the view turns so nobody is mostly hidden and the fighters' line leans. cover(t): the
  // shares (0..1) hidden with the view turned t on from now, [the fighter behind by the one in front, the worse of the two by the wall]; coverMax
  // or less is let be. `line` as in sideKeepDeg, `up` as in wallWay; nobody changes sides. It goes to the nearest bearing, by units, that hides
  // nobody; one fighter over the other: only those with the line coverLine or more off the screen's vertical. When the line is nearer than
  // slantMin to the vertical or the horizontal, now or there, one with it slantGoal or more off both goes first, so it is one turn. With a wall
  // near, of those first the ones with it within wallTop of straight up, then the ones its way. No bearing clear of the wall: no turn for it, and
  // one for the line's lean never hides more behind it than now (8-12-4-2). As near either way: the wall's way, else back toward the start
  // bearing (`off` as in backChance).
  function clearTurn(line, off, cover, C, up = null) {
    const a = ((((line + 90) % 180) + 180) % 180) - 90, w = Math.sign(a) || 1, lean = Math.abs(a), seen = {}, at = t => seen[t] ??= cover(t), [fig, wall] = at(0);
    const axis = t => { const l = (((lean + w * t) % 90) + 90) % 90; return Math.min(l, 90 - l) + 1e-9; }; // degrees to the nearer of the two
    const byFig = fig > C.coverMax && lean < C.coverLine - 1e-9, leans = axis(0) >= C.slantMin, way = wallWay(up), first = way || (off > 0 ? -1 : off < 0 ? 1 : w), ways = [];
    if (!byFig && wall <= C.coverMax && leans) return 0;
    for (let t = 0; t < 180; t += C.unit) for (const d of t ? [first * t, -first * t] : [0]) {
      const l = a ? lean + w * d : t, edge = byFig ? C.coverLine - 1e-9 : 0;
      if (byFig ? l >= edge && l <= 180 - edge : !a || (l > 0 && l < 180)) ways.push(d);
    }
    const top = t => Math.abs(((up + t) % 360 + 540) % 360 - 180) <= C.wallTop + 1e-9;
    const sets = up === null ? [ways] : [ways.filter(top), ways.filter(t => t * way > 0), ways];
    const find = (hid, any) => { // any: one that hides nobody will do when none of those leans
      const near = [];
      for (const set of sets) {
        let clear = null;
        for (const t of set) {
          if (hid(...at(t))) continue;
          if (axis(t) >= (clear === null && leans ? C.slantMin : C.slantGoal)) return t;
          clear ??= t;
        }
        near.push(clear);
      }
      return any ? near.find(t => t !== null) ?? null : null;
    };
    const most = Math.max(wall, C.coverMax) + 1e-9;
    return (find((f, l) => (byFig ? l : Math.max(f, l)) > C.coverMax, byFig || wall > C.coverMax)
      ?? (byFig ? find(() => false, true) : leans ? 0 : find((f, l) => f > C.coverMax || l > most, false))) || 0; // never -0
  }

  // Where a walker is on its way (0..1), `t` seconds into a walk drawn at one steady speed (movement.md v0.16 UX 2): `a0` seconds to
  // speed up at the start, `a1` to slow down at the end, steady in between. `T` is the whole time on screen: the rule's walk time plus
  // (a0 + a1) / 2, so the steady part runs at exactly the rule's speed. Screen only, kept here so it can be tested.
  function walkAt(t, T, a0, a1) {
    const done = t < a0 ? (t * t) / (2 * a0) : t < T - a1 ? t - a0 / 2 : T - (a0 + a1) / 2 - ((T - t) * (T - t)) / (2 * a1 || 1);
    return Math.min(1, done / (T - (a0 + a1) / 2));
  }

  function seededRand(seed) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  return { damageOf, weaponActions, buildStats, active, concentrationOf, source, saveOf, recallBack, apLine, costBonus, healAmount, hitTurnDeg, sideKeepDeg, wallWay, clearTurn, backChance, turnWay, turnEase, hitTurnSecOf, walkAt, pushBack, turn, seededRand, newDuel, foeAt, winHeal, coinSpots, canPrep, startPrep, endPrep, usePrep, putItem, wearFloor, newRun, packRun, readRun, enterRoom, rollShop, buy, reroll, rerollPrice, heal, sell, skillsOf, syncSkills, unslotSkill, slotSkill, moveSkill, placeSkill, fits, swapSlots, slotKeys, keepItems, wear, itemOf, resaleOf, unequip, equip, applyBuild, rewardOf, priceOf, rewardCards, takeReward, nextSection, statsOf, kindOf, hasRoom, weaponOf, playerMaxHp, enemyActs, clashQueues, startTurn, availableActions, basicActions, apCost, costOf, canChoose, enemyChances, enemyRestChances, enemyChoose, inRange, clash, qteSpec, qteJudge, qteEnd, qteZoneStart,
           itemsAfter, heldAfter, armedFor, applyQteMultiplier, damageRange, resolveTurn, predictRows, dist, setDist, slide, tieKnockback };
})(typeof KC_DATA !== 'undefined' ? KC_DATA : require('./data.js'));
// Fail loudly when data.js is missing values this code needs (e.g. a stale cached copy). Called by the screen at start and by check.js.
KC_RULES.checkData = function (D) {
  const bad = [];
  const num = (v, path) => { if (typeof v !== 'number' || Number.isNaN(v)) bad.push(path); };
  for (const [k, f] of Object.entries(D.fighters || {})) {
    num(f.costPerTurn, `fighters.${k}.costPerTurn`);
    if (k === 'player') num(f.maxAp, `fighters.${k}.maxAp`);
    for (const s of ['str', 'dex', 'con', 'int']) num(f.stats && f.stats[s], `fighters.${k}.stats.${s}`);
  }
  for (const [k, a] of Object.entries(D.actions || {})) { if (k === 'fist') { num(a.dice, 'actions.fist.dice'); num(a.sides, 'actions.fist.sides'); continue; } num(a.cost, `actions.${k}.cost`); num(a.ap, `actions.${k}.ap`); } // 맨손 is a row of numbers, not an action
  for (const [key, f] of Object.entries(D.fighters || {})) {
    for (const id of f.actions || []) if (!D.actions[id]) bad.push('fighters.' + key + '.actions.' + id);
    for (const [id, weight] of Object.entries(f.skillWeights || {}))
      if (D.actions[id]?.intent !== 'skill' || !Number.isFinite(weight) || weight < 0) bad.push('fighters.' + key + '.skillWeights.' + id);
  }
  const triggerUses = { evade: ['restoreAp', 'dexClash'], guard: ['attack'], wornHit: ['returnWeapon'], pushedWall: ['wallDamage'] };
  for (const [id, rule] of Object.entries(D.gearTriggers || {})) {
    if (!triggerUses[rule.trigger]?.includes(rule.use) || !['once', 'sum'].includes(rule.stack) ||
        (rule.require && D.actions[rule.require]?.kind !== 'defend') ||
        (['dexClash', 'attack'].includes(rule.use) !== !!rule.flag)) bad.push('gearTriggers.' + id);
  }
  const diceOk = d => Number.isInteger(d.dice) && d.dice > 0 && Number.isInteger(d.sides) && d.sides > 0;
  for (const [k, a] of Object.entries(D.actions || {})) {
    const path = 'actions.' + k;
    if (a.status === 'oil' && !a.coat || a.status === 'rage' && !Number.isFinite(a.damageBonus) ||
        a.status === 'focus' && !Number.isFinite(a.clashBonus) ||
        a.status === 'awaken' && ![a.costAdd, a.clashBonus, a.exhaust?.clashBonus].every(Number.isFinite) ||
        a.status !== 'awaken' && (a.exhaust || a.costAdd != null)) bad.push(path + '.status');
    if (a.bleed && (!Number.isInteger(a.bleed.turns) || a.bleed.turns < 1)) bad.push(path + '.bleed.turns');
    if (a.save && (!Number.isFinite(a.save.push) || a.save.push <= 0)) bad.push(path + '.save.push');
    if (['buff', 'item', 'heal'].includes(a.kind)) {
      const types = [a.control, a.status, a.heal, a.apGain].filter(Boolean);
      if (types.length !== 1 || (a.kind === 'heal' && !a.heal) || (a.kind === 'buff' && !(a.status || a.control))) bad.push(path + '.effect');
      if (a.status ? !Object.hasOwn(D.statuses || {}, a.status) || !Number.isInteger(a.turns) || a.turns < 1 : a.turns != null) bad.push(path + '.turns');
    }
    if (a.status && (!D.statuses?.[a.status]?.until || !['buff', 'item'].includes(a.kind))) bad.push(path + '.status');
    if (a.control) {
      const forced = D.actions[a.control.force];
      if (a.kind !== 'buff' || !forced || (!Number.isInteger(forced.cost) || forced.cost <= 0) || !['attack', 'defend', 'evade'].includes(forced.kind)) bad.push(path + '.control.force');
    }
    if (a.heal?.add != null && !Number.isFinite(a.heal.add)) bad.push(path + '.heal.add');
    const sv = KC_RULES.saveOf(a);
    if (sv && (a.kind !== 'attack' || !Object.hasOwn(D.fighters.player.stats, sv.stat) || !Number.isFinite(sv.base) || [a.save, a.bleed, a.daze].filter(Boolean).length !== 1)) bad.push(path + '.save');
    for (const prop of ['heal', 'damage', 'coat', 'bleed']) if (a[prop] && !diceOk(a[prop])) bad.push(path + '.' + prop);
  }
  for (const [id, g] of Object.entries(D.gear || {})) {
    for (const prop of ['fire', 'takenCut', 'meleeCut']) if (g[prop] && !diceOk(g[prop])) bad.push('gear.' + id + '.' + prop);
    if (g.slot === 'weapon' && !diceOk(g)) bad.push('gear.' + id + '.dice');
    if (g.skill && !D.actions[g.skill]) bad.push('gear.' + id + '.skill');
  }
  for (const k of ['apGain', 'arenaRadius', 'startDistance', 'clashLoserDamage', 'hitPush', 'shoveMin', 'shoveMax', 'shovePerStr', 'wallBendM', 'wallBendDeg', 'rangedDisadvantage', 'itemSlots', 'holdMinTarget', 'evadeMargin', 'evadeSideM', 'tiePush', 'rerollAp', 'throwDice', 'throwSpeed', 'throwFallPerStr', 'throwHitM', 'throwDeflectM', 'buffSec', 'shotSpeed']) num(D.rules && D.rules[k], `rules.${k}`);
  for (const s of D.section?.foes || [{}]) for (const g of Object.keys(D.enemyGrades || {})) if (!D.fighters?.[s[g]]) bad.push(`section.foes ${g}`);
  num(D.rules?.moveSpeed?.base, 'rules.moveSpeed.base');
  if (bad.length) throw new Error('data.js에 값이 없습니다: ' + bad.join(', '));
};
if (typeof module !== 'undefined') module.exports = KC_RULES;
