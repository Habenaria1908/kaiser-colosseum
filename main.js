// Screen code for the duel prototype. Rules live in rules.js; numbers in data.js.
// World units are metres, same as the rules.
function showFatal(msg) {
  const el = document.getElementById('fatal');
  el.textContent = `프로토타입을 시작할 수 없습니다.\n\n${msg}\n\n강력 새로고침(Ctrl+F5)을 하거나 python .Proto/serve.py 로 띄워 주세요.`;
  el.style.display = 'block';
}

const PUBLIC = document.body.classList.contains('public'); // publish.js marks the public build: no test buttons, no F1 window (stage-screens.md 5.8)
// A check-only address option (?seed, ?duel, ?gold, ?ehp) goes straight into the cell: no title to press, no first-duel hints.
const DIRECT = ['seed', 'duel', 'gold', 'ehp'].some(k => new URLSearchParams(location.search).has(k));
// Title (run.md 1.1, stage-screens.md v0.73 3): receiving = the game's files are on their way. The name in the middle; 새 게임, 이어하기 (dim and shut
// with no kept run: a deny sound, nothing opens) and 크레딧 in one row along the bottom, ← → between them. 새 게임 opens a window with the tutorial
// toggle, 취소 and 시작; 이어하기 one asking '섹션 N 결투 M부터 이어하겠습니까?', 취소 and 이어하기. The cursor starts on the red button.
const tEl = id => document.getElementById(id);
let receiving = false, tGoAt = 0, tAt = 0, tWinAt = 0;
const tDo = { play() {}, fresh() {}, sfx() {} }; // what the title's buttons do, set once the game is here; fresh(tutorial)
const tBar = f => { tEl('tLoad').firstChild.style.width = 100 * f + '%'; };
const tRows = () => (tEl('tRow').hidden ? [tEl('tRetry')] : ['tNew', 'tGo', 'tCred'].map(tEl));
const tPaint = () => tRows().forEach((b, i) => b.classList.toggle('cursor', i === tAt));
const T_WINS = { tNewWin: ['tTut', 'tCancel', 'tStart'], tContWin: ['tCCancel', 'tCGo'] };
const tOpen = () => Object.keys(T_WINS).find(w => !tEl(w).hidden);
const tWinEls = () => (T_WINS[tOpen()] || []).map(tEl);
const tWinPaint = () => tWinEls().forEach((b, i) => b.classList.toggle('cursor', i === tWinAt));
const tTut = on => { tEl('tTut').classList.toggle('on', on); tEl('tTut').lastChild.textContent = on ? '켜짐' : '꺼짐'; };
const tWin = (w, on) => { tEl(w).hidden = !on; if (on) { if (w === 'tNewWin') tTut(true); tWinAt = T_WINS[w].length - 1; tWinPaint(); } tDo.sfx(on ? 'ok' : 'cancel'); };
// Credits (stage-screens.md 3-7): the sources, in the middle; Esc, Enter, Space or a press outside closes them.
const tCredits = on => { tEl('tCredits').hidden = !on; tDo.sfx(on ? 'ok' : 'cancel'); }; // the menu sounds, as everywhere (duel-screen 15)
function tButton(fail, save) { // save: the kept run's { section, duel }
  tEl('tLoad').hidden = true; tEl('tFail').hidden = tEl('tRetry').hidden = !fail; tEl('tRow').hidden = !!fail; tGoAt = performance.now();
  tEl('tGo').classList.toggle('off', !save); tEl('tLose').hidden = !save;
  if (save) tEl('tContText').textContent = `섹션 ${save.section} 결투 ${save.duel + 1}부터 이어하겠습니까?`;
  tAt = save ? 1 : 0; tPaint();
  tRows().forEach((b, i) => { b.onmouseenter = () => { tAt = i; tPaint(); }; });
  for (const w in T_WINS) T_WINS[w].map(tEl).forEach((b, i) => { b.onmouseenter = () => { tWinAt = i; tWinPaint(); }; });
  const ok = () => performance.now() - tGoAt >= KC_DATA.fx.windowLockSec * 1000;
  tEl('tRetry').onclick = () => location.reload();
  tEl('tGo').onclick = () => { if (!save || !ok()) return tDo.sfx('deny'); tWin('tContWin', true); };
  tEl('tCCancel').onclick = () => tWin('tContWin', false);
  tEl('tCGo').onclick = () => { tEl('tContWin').hidden = true; tDo.sfx('ok'); tEl('title').classList.remove('on'); tDo.play(); };
  tEl('tNew').onclick = () => { if (!ok()) return tDo.sfx('deny'); tWin('tNewWin', true); };
  tEl('tTut').onclick = () => { tTut(!tEl('tTut').classList.contains('on')); tDo.sfx('move'); };
  tEl('tCancel').onclick = () => tWin('tNewWin', false);
  tEl('tStart').onclick = () => { const tut = tEl('tTut').classList.contains('on'); tEl('tNewWin').hidden = true; tDo.sfx('ok'); tDo.fresh(tut); };
  for (const w in T_WINS) tEl(w).onclick = e => { if (!e.target.closest('.box')) tWin(w, false); };
  tEl('tCred').onclick = () => tCredits(true);
  tEl('tClose').onclick = () => tCredits(false);
  tEl('tCredits').onclick = e => { if (!e.target.closest('.box')) tCredits(false); };
}
addEventListener('keydown', e => { // registered before every other key handler: nothing under the title hears a key
  if (!tEl('title').classList.contains('on') || tEl('menu').classList.contains('on')) return;
  e.stopImmediatePropagation();
  if (!tEl('tCredits').hidden) { if (/^(Escape|Enter|NumpadEnter|Space)$/.test(e.code)) { e.preventDefault(); tCredits(false); } return; }
  const press = /^(Enter|NumpadEnter|Space)$/.test(e.code), side = /^Arrow(Left|Right|Up|Down)$/.test(e.code) && (e.code === 'ArrowLeft' || e.code === 'ArrowUp' ? -1 : 1);
  const w = tOpen();
  if (w) {
    const n = T_WINS[w].length;
    if (e.code === 'Escape') return tWin(w, false);
    if (side) { tWinAt = (tWinAt + side + n) % n; tDo.sfx('move'); return tWinPaint(); }
    if (press) { e.preventDefault(); if (!e.repeat) tWinEls()[tWinAt].click(); }
    return;
  }
  const n = tRows().length;
  if (side && n > 1) { tAt = (tAt + side + n) % n; tDo.sfx('move'); return tPaint(); }
  if (!press) return;
  e.preventDefault(); if (!e.repeat && tEl('tLoad').hidden) tRows()[tAt]?.click();
}, true);

// UI size (duel-screen.md v1.63 16.3, 16.4): made for 1920x1080, any other window by ratio, the smaller of width / 1920 and height / 1080. The px in the
// page styles are written for a height of 768, so every one is multiplied by --ui = that ratio * 1080 / 768. @media conditions keep plain px. The arena and
// the fighters are the camera's, not this (16.5). uiPx: px set from this file, as seen at 1920x1080.
// shortcut: edge gaps of 4~10 px here stay as they are at any size, put them in uiPx if they start to show.
const uiPx = n => n * Math.min(innerWidth / 1920, innerHeight / 1080);
// The loadout's ink edge (room-screen 12-6.1): round lobes of many sizes down the black's left end and a few loose drops, from a fixed seed so it never
// changes; a 230 x 1080 picture the CSS stretches over the band.
{
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, H = 1080, W = 230;
  let shapes = `<rect x='150' width='${W - 150}' height='${H}'/>`;
  for (let y = -40; y < H + 60; y += 30 + rnd() * 50) { const rr = 28 + rnd() * 62; shapes += `<circle cx='${Math.max(rr + 6, 150 - rr * (0.3 + rnd() * 0.7)).toFixed(1)}' cy='${y.toFixed(1)}' r='${rr.toFixed(1)}'/>`; }
  for (let i = 0; i < 14; i++) { const rr = 3 + rnd() * 9; shapes += `<circle cx='${(rr + 6 + rnd() * 60).toFixed(1)}' cy='${(rnd() * H).toFixed(1)}' r='${rr.toFixed(1)}'/>`; }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${W} ${H}' preserveAspectRatio='none'><filter id='b'><feGaussianBlur stdDeviation='0.8'/></filter><g fill='white' filter='url(#b)'>${shapes}</g></svg>`;
  document.documentElement.style.setProperty('--inkEdge', `url("data:image/svg+xml,${svg.replace(/</g, '%3C').replace(/>/g, '%3E').replace(/#/g, '%23')}")`);
}
{
  const css = document.querySelector('style');
  css.textContent = css.textContent.split(/(@media[^{]*)/).map((s, i) => (i % 2 ? s : s.replace(/(-?\d*\.?\d+)px/g, 'calc($1px * var(--ui))'))).join('');
  const ui = () => { const s = document.documentElement.style; s.setProperty('--ui', uiPx(1080 / 768)); s.setProperty('--u1', uiPx(1)); s.setProperty('--side', Math.max(0, (innerWidth - innerHeight * 16 / 9) / 2) + 'px'); };
  addEventListener('resize', ui); ui();
}

(async () => {
  KC_RULES.checkData(KC_DATA);
  receiving = true;
  const THREE = await import('three');
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const D = KC_DATA, R = KC_RULES, A = D.actions;
  // shortcut: the committed rules.js and data.js lack these (the uncommitted ones have them); the same answers from the committed fields. Drop once those are committed.
  { const UNTIL = { focus: 'focusUntil', rage: 'rageUntil', awaken: 'awakeUntil', oil: 'coatUntil' }, P = D.fighters.player;
    D.gearTriggers ??= { evadeAp: { trigger: 'evade', use: 'restoreAp', stack: 'sum' }, evadeAdv: { trigger: 'evade', flag: 'dexAdv', use: 'dexClash', stack: 'once' }, guardCon: { trigger: 'guard', require: 'defend', flag: 'conHit', use: 'attack', stack: 'sum' }, recall: { trigger: 'wornHit', use: 'returnWeapon', stack: 'once' }, wallDice: { trigger: 'pushedWall', use: 'wallDamage', stack: 'sum' } };
    D.statuses ??= { focus: { until: 'focusUntil', concentration: true }, rage: { until: 'rageUntil', concentration: true }, awaken: { until: 'awakeUntil', concentration: true, exclusive: true }, oil: { until: 'coatUntil' } };
    R.weaponActions ??= a => (A[a]?.perWeapon ? [a, a + '2'] : [a]);
    R.damageOf ??= (f, act) => { const t = A[act].throws && f.thrown?.weapon; return t ? { dice: t.dice * D.rules.throwDice, sides: t.sides, stat: 'str' } : A[act].damage || f[A[act].weapon]; };
    R.saveOf ??= a => a.save || (a.bleed && { stat: 'con', base: a.bleed.base }) || a.daze;
    R.active ??= (f, k, t) => (f[UNTIL[k]] || 0) >= t && t > 0;
    R.concentrationOf ??= (f, t) => ['awaken', 'rage', 'focus'].find(k => R.active(f, k, t));
    R.buildStats ??= run => { const sum = k => run.trinkets.filter(Boolean).reduce((n, t) => n + (D.gear[t.k]?.[k] || 0), 0); return { stats: R.statsOf(run), maxHp: R.playerMaxHp(run), maxAp: Math.max(0, P.maxAp + sum('maxAp')), cost: P.costPerTurn + sum('cost') }; }; }
  const $ = id => document.getElementById(id);
  // Only the pointed-at square lights, or the keyboard cursor's once an arrow key moved it (room-screen 11-8, duel-screen 22-21):
  // body.kbcur from an arrow key until the mouse moves; every board or turn opens without it. Captured first, before any handler stops the key.
  addEventListener('keydown', e => { if (e.code.startsWith('Arrow')) document.body.classList.add('kbcur'); }, true);
  // body.ctrlheld while Ctrl is down: the boards show the dice instead of the expected damage (duel-screen 22-26). Both are in every board, CSS picks one.
  for (const t of ['keydown', 'keyup']) addEventListener(t, e => document.body.classList.toggle('ctrlheld', e.ctrlKey), true);
  addEventListener('blur', () => document.body.classList.remove('ctrlheld'));
  // Coming back to the window (stage-screens.md v0.16 5.9): the press that does it goes nowhere, to its release; nor do the keys while the game stands still for it.
  // First of all the listeners. detail: 0 for a click made by a key.
  let awayLock = false, justBack = false, deadPress = false;
  for (const t of ['keydown', 'pointerdown', 'mousedown', 'click', 'contextmenu']) addEventListener(t, e => {
    if (t === 'pointerdown') { deadPress = awayLock || justBack; justBack = false; } // only the press that comes back is dead (5.9); a QTE keeps awayLock for its whole wait
    if (t === 'keydown' ? awayLock : deadPress && (t !== 'click' || e.detail)) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  const kbOff = () => document.body.classList.remove('kbcur');
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  // Pause (duel-screen 22-7.3): while the settings window is open the duel stops. In this file time is game time, which does not
  // run while paused: performance.now, setTimeout and requestAnimationFrame below shadow the browser's, so every wait, slide and
  // dice spin holds and goes on from where it was.
  const realNow = () => window.performance.now(), onResume = [];
  let pausedAt = null, pausedFor = 0;
  // Slow motion (duel.md v0.136 8-11-1): game time runs at slow.rate from slow.from to slow.until (real ms), so every wait, slide and pose slows too.
  // shortcut: CSS animations (damage numbers) are not slowed, and a pause inside the slow window still uses up the window.
  let slow = null, slowDone = 0;
  const slowLost = r => (slow ? Math.max(0, Math.min(r, slow.until) - slow.from) * (1 - slow.rate) : 0);
  const performance = { now: () => { const r = pausedAt ?? realNow(); return r - pausedFor - slowDone - slowLost(r); } };
  const slowFor = (sec, rate) => { const r = realNow(); slowDone += slowLost(r); slow = { from: r, until: r + sec * 1000, rate }; };
  function setTimeout(fn, ms = 0) {
    const h = { due: performance.now() + ms };
    const check = () => { if (h.dead) return; if (pausedAt !== null) return onResume.push(check); const left = h.due - performance.now(); if (left > 1) h.id = window.setTimeout(check, left); else fn(); };
    h.id = window.setTimeout(check, ms); return h;
  }
  function clearTimeout(h) { if (h && typeof h === 'object') { h.dead = true; window.clearTimeout(h.id); } else window.clearTimeout(h); }
  const requestAnimationFrame = f => window.requestAnimationFrame(() => (pausedAt !== null ? onResume.push(() => requestAnimationFrame(f)) : f(performance.now())));
  function setPaused(on) {
    if (on === (pausedAt !== null)) return;
    if (on) pausedAt = realNow(); else { pausedFor += realNow() - pausedAt; pausedAt = null; onResume.splice(0).forEach(f => f()); }
    document.body.classList.toggle('paused', on);
  }
  // The only source of randomness on the screen. ?seed=<number> makes a run repeatable.
  const qs = new URLSearchParams(location.search), seedParam = qs.get('seed');
  // Check-only params (no rule or display change; absent = normal): ?duel=<1..4> starts the run at that duel, ?gold=<n> sets the start gold, ?ehp=<n> caps the foe's hp each duel.
  const qNum = k => (qs.get(k) !== null && qs.get(k) !== '' && Number.isInteger(+qs.get(k)) && +qs.get(k) >= 0 ? +qs.get(k) : null);
  const Q = { duel: qNum('duel'), gold: qNum('gold'), ehp: qNum('ehp') };
  const rng = seedParam !== null && seedParam !== '' && !Number.isNaN(+seedParam) ? R.seededRand(+seedParam) : Math.random;
  // What the browser keeps ('localStorage', or 'sessionStorage' for this tab only); where it keeps nothing the game goes on without (run.md 7.5).
  const kept = (where, k) => { try { return window[where].getItem(k); } catch (e) { return null; } };
  const keep = (where, k, v) => { try { if (v === null) window[where].removeItem(k); else window[where].setItem(k, v); } catch (e) { /* as above */ } };
  const WHO = { p: '플레이어', e: '적' };
  const INTENT = { attack: '공격', defense: '수비', skill: '스킬' };
  // Reveal mode A: attacks show their type, defenses only '수비' (enemy-behavior.md v0.2 3, 4).
  const intentLabel = a => (A[a].intent === 'attack' ? `${A[a].type === 'ranged' ? '원거리' : '근접'} 공격` : INTENT[A[a].intent]);
  const m = v => `${(Math.round(v * 10) / 10).toFixed(1)}m`;

  // ---------- three.js scene: 3D floor + camera, flat 2D sprites standing on it ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, stencil: true }); // stencil: the cell's rims
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  $('scene').appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030204);
  const camera = new THREE.PerspectiveCamera(D.camera.fov, 1, 0.1, 100);
  // Camera rig (duel.md UX 8): the downward tilt never changes. The camera looks at `c` from distance `d`, from the direction CAM_DIR
  // turned by `yaw` (degrees) around the vertical axis through the screen centre.
  // Automatic place: `c` is the midpoint of the fighters, kept at the screen centre without lag; `d` eases with their distance so both stay in view.
  // pan / zoom: the player's offset from that place (only while picking); shake: seconds left;
  // back: seconds left of easing the player's offset away; hold: true while a QTE runs (nothing moves then).
  // yaw is the angle shown, goal the one it turns to (a multiple of the unit from base). close: moved in for a clash / out: the width going back;
  // ev: a scene cut's pull (keep: the duel ends there, until: when it lets go), evp: the pull shown.
  const CAM_DIR = new THREE.Vector3(0, D.camera.dirY, D.camera.dirZ).normalize(), CAM_FULL = Math.hypot(D.camera.dirY, D.camera.dirZ); // CAM_FULL: the whole arena in view
  const cam = { c: new THREE.Vector3(0, 0, 0), d: CAM_FULL, fit: 1, pan: new THREE.Vector3(), peek: new THREE.Vector3(), zoom: 1, shake: 0, back: 0, hold: false, yaw: 0, close: null, out: null, ev: null, tw: null, base: 0, evp: 0, goal: 0, stop: false, pair: false,
    // v0.74: freeze: hit stop seconds left; punch: the quick move-in on a hit; shakeDir: the way the shake swings (floor x, z); shakeLen, shakeAmp: this shake's time and size;
    // lead / leadDir / leadBack: the centre running ahead of a dash; lag: seconds left of following a long push late.
    freeze: 0, punch: null, shakeDir: { x: 1, z: 0 }, shakeLen: 1, shakeAmp: 0, lead: new THREE.Vector3(), leadDir: new THREE.Vector3(), leadBack: 0, lag: 0 };
  // The view's forward and right on the floor (unit vectors in x, z) for the current yaw.
  const camFwd = () => { const y = (cam.yaw * Math.PI) / 180; return { x: Math.sin(y), z: -Math.cos(y) }; };
  // The player's pan (duel.md v0.187 8-4-1): the centre stays in a square on the arena's middle, along the screen's across and up, half a side the
  // radius times panBoxMul. Where the unpanned centre is already outside it, the pan may keep it there but not take it further out.
  const boxClamp = (at, base) => {
    const h = st.arena * D.camera.panBoxMul, rt = camRight(), fw = camFwd(), lim = (v, b) => { const m = Math.max(h, Math.abs(b)); return Math.min(m, Math.max(-m, v)); };
    const x = lim(at.x * rt.x + at.z * rt.z, base.x * rt.x + base.z * rt.z), y = lim(at.x * fw.x + at.z * fw.z, base.x * fw.x + base.z * fw.z);
    return at.set(x * rt.x + y * fw.x, at.y, x * rt.z + y * fw.z);
  };
  // The view distance at which the floor across the screen is w metres wide (8-4-2, 8-4-3).
  const widthD = w => w / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
  const camRight = () => { const y = (cam.yaw * Math.PI) / 180; return { x: Math.cos(y), z: Math.sin(y) }; };
  // Rotation (duel.md v0.138 8-8): the view never follows the line. It turns only on a clash loser's damage (hitTurn) and on a big turn (cutTo).
  // The start angle is set on screen: the line joins the two at half body height and both points are projected, perspective included,
  // with a scratch camera set up for the current yaw. Returns degrees, 0 = one above the other, folded into -90..90 (a line has no direction).
  const probe = new THREE.PerspectiveCamera(), probeA = new THREE.Vector3(), probeB = new THREE.Vector3();
  function lineAngle(p, e) {
    const f = camFwd(), flat = Math.hypot(CAM_DIR.x, CAM_DIR.z), h = BODY.h / 2, mx = (p.x + e.x) / 2, mz = (p.z + e.z) / 2;
    probe.fov = camera.fov; probe.aspect = camera.aspect; probe.updateProjectionMatrix();
    probe.position.set(mx - f.x * flat * cam.d, h + CAM_DIR.y * cam.d, mz - f.z * flat * cam.d);
    probe.lookAt(mx, h, mz); probe.updateMatrixWorld(true);
    probeA.set(p.x, h, p.z).project(probe); probeB.set(e.x, h, e.z).project(probe);
    const a = (Math.atan2((probeB.x - probeA.x) * probe.aspect, probeB.y - probeA.y) * 180) / Math.PI;
    return ((a + 90) % 180 + 180) % 180 - 90;
  }
  // Turns the view until the line's screen angle is inside `range` (used once, to set a duel's start angle).
  // Turning the view one way moves the line's angle the other way, so it steps toward the target and halves the step when it would pass it.
  function camTurn(maxDeg, p, e, range) {
    const off = () => { const a = lineAngle(p, e); return a - Math.sign(a || 1) * Math.min(range[1], Math.max(range[0], Math.abs(a))); };
    let left = Math.min(180, maxDeg), step = 1, k = off();
    for (let i = 0; i < 600 && Math.abs(k) > 0.01 && left > 1e-4 && step > 0.002; i++) {
      const s = Math.min(step, left), y0 = cam.yaw;
      cam.yaw += Math.sign(k) * s;
      const k2 = off();
      if (k2 !== 0 && Math.sign(k2) !== Math.sign(k)) { cam.yaw = y0; step = s / 2; continue; }
      left -= s; k = k2;
    }
  }
  // shortcut: view width by a straight line on the fighters' distance (0.6 of the full view up close, the full arena from 10 m), not a fitted frustum.
  const camWidth = gap => CAM_FULL * cam.fit * Math.min(1, Math.max(D.camera.widthMin, (gap + D.camera.widthAdd) / D.camera.widthDiv));
  const camBack = () => { cam.back = D.camera.returnSec; };
  // View area (duel.md 8-1-0): the window less the UI round it (portraits, turn board, the bottom row and the picked cards over it). Fixed
  // (8-1-0-3): the bottom is where a picked card's top is, card or no card, so picking moves nothing; taken again only for a new window size.
  let vaKept = null;
  const viewArea = () => {
    if (vaKept && vaKept.w === innerWidth && vaKept.h === innerHeight) return vaKept.va;
    const R = id => { const r = $(id).getBoundingClientRect(); return r.width && r.height ? r : null; };
    const top = R('ports'), left = R('order'), row = R('hudRow'), cell = $('bar').querySelector('.hc'), picked = $('picked').getBoundingClientRect();
    const lows = [row, R('pAp')].filter(Boolean).map(r => r.top);
    if (cell && cell.offsetHeight) lows.push(picked.bottom - cell.offsetHeight); // a picked card is a hotbar cell's size, standing on #picked's bottom
    const side = left ? left.right : 0; // the same room on the right as the turn board takes on the left: no sideways shift (8-1-0-1-1)
    const va = { l: side, r: innerWidth - side, t: top ? top.bottom : 0, b: Math.min(innerHeight, ...lows) };
    if (top && row && cell) vaKept = { w: innerWidth, h: innerHeight, va }; // kept once the duel's UI is laid out
    return va;
  };
  // The box round both fighters on screen (feet to head and m metres round, 8-1-0-1), seen from eye - F*d where the eye is their midpoint at
  // half body height: a point r from the eye is d + r.F deep and lands at (r.X, r.Y) / (d + r.F) in units of the focal length.
  const fitF = new THREE.Vector3(), fitX = new THREE.Vector3(), fitY = new THREE.Vector3(), fitE = new THREE.Vector3(), fitPts = Array.from({ length: 8 }, () => new THREE.Vector3()), fitPts0 = Array.from({ length: 8 }, () => new THREE.Vector3());
  let fitPx = 1;
  const fitSetup = m => {
    const f = camFwd(), flat = Math.hypot(CAM_DIR.x, CAM_DIR.z); // a figure is about 0.6 of its square wide
    fitPx = innerHeight / 2 / Math.tan((camera.fov * Math.PI) / 360);
    fitF.set(f.x * flat, -CAM_DIR.y, f.z * flat); fitX.set(-fitF.z, 0, fitF.x).normalize(); fitY.crossVectors(fitX, fitF);
    fitE.addVectors(spr.p.g.position, spr.e.g.position).multiplyScalar(0.5).setY(BODY.h / 2);
    let i = 0;
    for (const [s, h] of [[spr.p, tall('p')], [spr.e, tall('e')]]) for (const y of [-m, h + m]) for (const side of [-1, 1]) {
      fitPts[i].copy(s.g.position).setY(y).addScaledVector(fitX, side * (h * 0.3 + m)).sub(fitE);
      fitPts0[i++].copy(s.g.position).setY(y < 0 ? 0 : h).addScaledVector(fitX, side * h * 0.3).sub(fitE); // the figures alone
    }
  };
  const fitBox = (d, pts = fitPts) => { // [left, right, bottom, top]
    const b = [Infinity, -Infinity, Infinity, -Infinity];
    for (const r of pts) { const z = d + r.dot(fitF), x = r.dot(fitX) / z, y = r.dot(fitY) / z; b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); b[2] = Math.min(b[2], y); b[3] = Math.max(b[3], y); }
    return b;
  };
  // The nearest distance at which the box with its margin fits the view area once the figures' own box is centred in it (camShift): the
  // margin is metres, so on screen it is thinner round the far fighter, and centring the figures keeps their gaps to the area's edges equal.
  // Nearer means a bigger box, so a halving search; it always fits from far enough.
  const fitD = (va, m) => {
    fitSetup(m);
    const sx = Math.max(1, va.r - va.l) / fitPx, sy = Math.max(1, va.b - va.t) / fitPx;
    let lo = 0.05 + Math.max(...fitPts.map(r => -r.dot(fitF))), hi = lo + 200;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2, b = fitBox(mid), c = fitBox(mid, fitPts0), cx = (c[0] + c[1]) / 2, cy = (c[2] + c[3]) / 2;
      if (Math.max(cx - b[0], b[1] - cx) * 2 <= sx && Math.max(cy - b[2], b[3] - cy) * 2 <= sy) hi = mid; else lo = mid;
    }
    return hi;
  };
  // Shift the picture so the figures' box (at distance d, after fitD's last fitSetup) is centred in the view area: the same room above the far
  // fighter as below the near one (8-1-0-1). The camera is not moved, so the angle stays.
  // The automatic view set now (8-1-0-5): place, width and picture shift.
  const camSetNow = () => {
    const va = viewArea(), d = fitD(va, D.camera.fitMargin); camShift(va, d);
    cam.set = { x: (spr.p.cur.x + spr.e.cur.x) / 2, z: (spr.p.cur.z + spr.e.cur.z) / 2, d, ox: camera.view.offsetX, oy: camera.view.offsetY };
  };
  const camShift = (va, d) => {
    const b = fitBox(d, fitPts0), W = innerWidth, H = innerHeight;
    camera.setViewOffset(W, H, W / 2 + ((b[0] + b[1]) / 2) * fitPx - (va.l + va.r) / 2, H / 2 - ((b[2] + b[3]) / 2) * fitPx - (va.t + va.b) / 2, W, H);
  };
  // Side close-up (duel.md v0.68 UX 8-2): for a clash that rolls dice, the view moves in by closePull of the everyday width and holds
  // through that clash's damage and QTE; the width stays if the next pair also gets a close-up, else (other pairs, leftovers, turn end)
  // it goes back.
  function closeUp() {
    if (!cam.close) cam.close = { t: 0, fromD: cam.shownD ?? cam.d }; // from the distance on screen, which a pull may have made nearer (8-11 no jump)
    cam.out = null;
  }
  // Hit turn (duel.md v0.138 8-10): by the damage against the one hit's max hp, in a time by its size (hitTurnSecOf). Turns that overlap
  // go on from the goal (8-8-5).
  const hitTurn = (dmg, who) => { cam.goal += sideKeep(R.hitTurnDeg(dmg, st[who].maxHp, D.camera)); cam.ht = null; }; // the frame loop starts the turn from the angle shown (8-8-5-2)
  // The turn's way is picked by chance, back toward the start bearing the more the view is off it (v0.147 8-8-6). Its own random numbers,
  // so the dice rolls of a ?seed= duel stay the same.
  const camRng = seedParam !== null && seedParam !== '' && !Number.isNaN(+seedParam) ? R.seededRand(+seedParam + 7919) : rng;
  // Side keep (duel.md v0.140 8-8-8): a turn never takes the player across to the enemy's other side on screen; it stops short of the
  // fighters' line coming near the screen's vertical, in the way picked (shortened, the way not picked again).
  // With a wall near, the way that brings it up the screen instead of by chance (v0.178 8-14-3); the other when that way has no room (8-14-4). The line at the goal
  // bearing, measured clockwise: yaw - (its floor angle) - 90; the other way, its mirror.
  const sideKeep = deg => { const v = spr.e.cur.clone().sub(spr.p.cur), line = cam.goal - (Math.atan2(v.z, v.x) * 180) / Math.PI - 90, by = R.turnWay(cam.goal - cam.base, camRng(), D.camera), up = R.wallWay(wallUp()), w = up || by;
    const [t, back] = [w, -w].map(w => w * R.sideKeepDeg(deg, w * line, D.camera)), covers = t => Math.max(coverShare(cam.goal + t, v.setLength(1)), wallHides(cam.goal + t)) > D.camera.coverMax;
    return (up && !t) || (covers(t) && !covers(back)) ? back : t; }; // the other way when one would hide the other up close (1 m), or the wall either, after it: the clear turn need not undo it
  // Big turn (duel.md v0.138 8-11): from the end of the hit stop, through the slow motion, the view turns bigTurn the duel's way (from the goal,
  // so it stays on the unit) and moves in by eventPullKill, fast at first and slow at the end (8-8-5-1); both get there as the slow motion ends.
  // In game time, which runs at slowRate then: slowSec of the screen. The pull is let go after it (kept when the enemy falls).
  function cutTo(keep) {
    const C = D.camera, ms = C.slowSec * C.slowRate * 1000;
    if (!keep) cam.goal += sideKeep(C.bigTurn); // no turn on a blow that fells (8-11-3): the slow motion and the pull only
    cam.tw = { at: performance.now(), ms, y0: cam.yaw, y1: cam.goal, p0: cam.evp, p1: C.eventPullKill };
    cam.ev = { keep, until: performance.now() + ms };
  }
  // Hit feel (8-2-3, 8-2-4): from lo at 1 damage to hi at feelRef damage or more, in proportion between.
  const feel = (dmg, lo, hi) => lo + (hi - lo) * Math.min(1, Math.max(0, (dmg - 1) / (D.camera.feelRef - 1)));
  function closeEnd() { if (cam.close) { cam.out = { t: 0, fromD: cam.shownD ?? cam.d }; cam.close = null; } }
  const easeOut = k => 1 - (1 - k) * (1 - k);
  const camLook = new THREE.Vector3();
  scene.add(new THREE.HemisphereLight(0xfff2dd, 0x40301f, D.fx.hemiLight));
  const sun = new THREE.DirectionalLight(0xffffff, D.fx.sunLight);
  sun.position.set(D.fx.sunX, D.fx.sunY, D.fx.sunZ);
  scene.add(sun);

  // Arena: floor + wall from assets/arena_pit_<radius>.glb (metres, +Y up, origin at centre, floor top at y=0), one per duel radius
  // (run.md v0.10 4.2-1: 노예 5 m, else 6 m). Each is about 10 MB, so one is read only when its duel comes near (preloadPits); usePit shows the duel's.
  // A thing between the camera and a fighter gets a round hole around the figure (user decision 2026-12-14): its pixels on the camera's side of the
  // figure (along the ground, so the wall behind a leaning figure keeps its top), within fx.holeRadius of it on screen, are thrown away in a 4x4
  // dither pattern that thins out over fx.holeEdge; the hole opens and closes over fx.holeSec.
  const HOLE = { kcHole: { value: [new THREE.Vector4(), new THREE.Vector4()] }, kcFig: { value: [new THREE.Vector2(), new THREE.Vector2()] }, kcFwd: { value: new THREE.Vector2() } }, holedMats = new Set();
  function holeMat(x) {
    const m = x.material;
    if (holedMats.has(m)) return x;
    holedMats.add(m);
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, HOLE);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 kcGround;').replace('#include <project_vertex>', '#include <project_vertex>\nkcGround = (modelMatrix * vec4(transformed, 1.0)).xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 kcGround; uniform vec4 kcHole[2]; uniform vec2 kcFig[2]; uniform vec2 kcFwd;
const float KC_DITHER[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);`).replace('void main() {', `void main() {
  for (int i = 0; i < 2; i++) { // kcHole: centre x, y (pixels), radius, edge (pixels); kcFig: the figure's x, z on the ground
    vec4 h = kcHole[i];
    if (h.z <= 0.0 || dot(kcGround - kcFig[i], kcFwd) > -0.1) continue;
    float a = smoothstep(h.z - h.w, h.z, distance(gl_FragCoord.xy, h.xy));
    ivec2 q = ivec2(mod(gl_FragCoord.xy, 4.0));
    if (a < (KC_DITHER[q.x + q.y * 4] + 0.5) / 16.0) discard;
  }`);
    };
    m.needsUpdate = true;
    return x;
  }
  const holeRay = new THREE.Raycaster(), holeV = new THREE.Vector3(), holeBuf = new THREE.Vector2();
  function cutHoles(dt) { // each frame: is the figure behind something (rays to its feet, middle and head), then the hole round it on screen
    const list = roomOn ? roomHoled : arena.holed, size = renderer.getDrawingBufferSize(holeBuf), pxPerM = size.y * camera.projectionMatrix.elements[5] / 2;
    const fw = camFwd(), shown = x => { for (let o = x; o; o = o.parent) if (!o.visible) return false; return true; };
    HOLE.kcFwd.value.set(fw.x, fw.z);
    ['p', 'e'].forEach((k, i) => {
      const s = spr[k], h = HOLE.kcHole.value[i], tall = BODY.h * s.size * s.g.scale.y, p = s.g.position;
      const ahead = c => shown(c.object) && (c.point.x - p.x) * fw.x + (c.point.z - p.z) * fw.z < -0.1; // on the camera's side of the figure
      // Walking in or out by a door the player is hidden by what stands before it, no hole (user request 2026-12-17). Not on the far side before the doorway: the wall would cut the leaning head.
      const pass = k === 'p' && !roomOn && (prep ? prep.phase === 'in' : !!loot && loot.out), solid = pass && (p.x * fw.x + p.z * fw.z < 0 || roomWalk.length < 2);
      if (k === 'p') for (const o of [s.body, ...Object.values(s.body.userData)]) if (o.isMesh) { o.material.depthTest = solid; o.material.depthWrite = !solid; } // the parts lie in one plane: written depth would make them flicker
      let hid = false;
      if (s.g.visible && !pass) for (const y of [0.15, 0.5, 0.9]) { // rays to its feet, middle and head
        holeV.copy(p).setY(tall * y);
        holeRay.far = holeV.distanceTo(camera.position); holeRay.set(camera.position, holeV.sub(camera.position).normalize());
        if (holeRay.intersectObjects(list, false).some(ahead)) { hid = true; break; }
      }
      s.hole = Math.max(0, Math.min(1, (s.hole || 0) + (hid ? 1 : -1) * dt / D.fx.holeSec));
      if (!s.hole) { h.z = 0; return; }
      const depth = -holeV.copy(p).applyMatrix4(camera.matrixWorldInverse).z, c = holeV.copy(p).setY(tall / 2).project(camera), px = s.hole * s.size * pxPerM / depth;
      h.set((c.x * 0.5 + 0.5) * size.x, (c.y * 0.5 + 0.5) * size.y, D.fx.holeRadius * px, D.fx.holeEdge * px);
      HOLE.kcFig.value[i].set(p.x, p.z);
    });
  }
  const NEAR_DOOR = { open: 0.3, top: 2.31, half: 1.42 }; // the near door, and the far one, the same turned round: how tall its bars stay when up (1 when down), its frame's top and half width (m)
  const pits = {}, pitLoads = {};
  const loadPit = r => (pitLoads[r] ||= readPit(r).catch(e => { delete pitLoads[r]; throw e; })); // once for each radius; one that failed is read again when next asked for
  async function readPit(r) {
    const load = f => new GLTFLoader().loadAsync(f).then(g => g.scene);
    // shortcut: until arena_pit_5.glb comes from the resource session, the 6 m pit scaled down stands in for a missing radius.
    const pit = await load(`assets/arena_pit_${r}.glb`).catch(() => load('assets/arena_pit_6.glb').then(s => (s.scale.setScalar(r / 6), s)));
    pit.remove(...pit.children.filter(o => o.name.startsWith('Prop_fire'))); // no braziers (user decision 2026-12-11)
    pit.remove(...['Rim_skullS', 'Rim_tunnelN', 'Rim_tunnelS'].map(n => pit.getObjectByName(n)).filter(Boolean)); // no passage seen beyond the doors (user request 2026-12-17)
    const boards = pit.children.filter(o => /^(Crowd|Prop|Rim)_/.test(o.name)); // turned to the camera or hidden every frame (turnBoards)
    for (const o of boards) if (o.name.startsWith('Prop')) { o.material.depthTest = false; o.material.transparent = true; } // they lean back into the wall; in order with the fighters (turnBoards)
    const crowdFront = boards.find(o => o.name.startsWith('Crowd')).material, crowdSide = pit.getObjectByName('SideView').material;
    crowdFront.side = crowdSide.side = THREE.DoubleSide; // a mirrored one shows its back
    const crowdEyes = pit.children.filter(o => /^Rim_crowd_/.test(o.name)).map(o => o.getObjectByName(o.name + '_eyes')).filter(Boolean);
    // Outer rows fade into the dark (resource request pass29): rows 2 and 3 get dimmer eyes, one copy per row of each eye material.
    const EYE_DIM = { 2: D.fx.crowdEyeDim2, 3: D.fx.crowdEyeDim3 }, dimMats = new Map();
    for (const e of crowdEyes) {
      const row = +e.name.split('_')[2], f = EYE_DIM[row];
      if (!f) continue;
      const key = row + ':' + e.material.uuid;
      if (!dimMats.has(key)) { const c = e.material.clone(); c.color?.multiplyScalar(f); c.emissive?.multiplyScalar(f); dimMats.set(key, c); }
      e.material = dimMats.get(key);
    }
    const holed = []; // everything but the floor can stand between the camera and a fighter
    for (const o of pit.children.filter(o => /^(Wall$|Rim_|Crowd|Prop)/.test(o.name))) o.traverse(x => x.isMesh && holed.push(holeMat(x)));
    holeMat({ material: crowdSide });
    pit.visible = false; scene.add(pit); pit.updateMatrixWorld(true);
    const torches = []; pit.traverse(o => { if (/^Rim_cap_torch\d+$/.test(o.name)) torches.push(o.getWorldPosition(new THREE.Vector3())); }); // the floor is lit under them (baked)
    pits[r] = { pit, boards, crowdFront, crowdSide, crowdEyes, r, torches, holed, walls: holed.filter(x => /^(Wall$|Rim_(cap\d|frame|gate))/.test(x.name) || /^Rim_(frame|gate)/.test(x.parent.name)) };
  }
  const NO_PIT = { pit: new THREE.Group(), boards: [], crowdEyes: [], r: D.rules.arenaRadius, torches: [], holed: [], walls: [] }; // behind the cell until the duel's is read
  let arena = NO_PIT;
  function usePit(r) { arena.pit.visible = false; arena = pits[r] || NO_PIT; arena.pit.visible = true; }
  const ROOM_PART = 0.12; // of what is received before the cell shows, by size; the drawings are the rest
  // The cell (room.md 5, room-screen 10): assets/room.glb, 7 m x 6 m, origin at its centre, +z the camera's side. The arena is hidden while it shows.
  const room = (await new GLTFLoader().loadAsync('assets/room.glb', e => e.total && tBar(ROOM_PART * e.loaded / e.total))).scene;
  room.visible = false; scene.add(room); room.updateMatrixWorld(true);
  const [hall, coinArt] = await Promise.all(['assets/corridor.glb', 'assets/coin.glb'].map(f => new GLTFLoader().loadAsync(f).then(g => g.scene)));
  const roomHoled = []; // as the arena's (holeMat): all but the floor and what lies on it
  for (const o of room.children.filter(o => !/^(Floor|Outside|Damp|Debris|Spawn)/.test(o.name))) o.traverse(x => x.isMesh && roomHoled.push(holeMat(x)));
  // Where the figure may stand (room.md 5.6): a 0.1 m grid over the floor, minus the walls and the things grown by the body's radius.
  // The map has no blocking shapes, so the things' own boxes block.
  const WALK = { cell: 0.1, r: 0.25 };
  {
    const fb = new THREE.Box3().setFromObject(room.getObjectByName('Floor'));
    const blocks = room.children.filter(o => /^(Wall_|Rim_|Bed|Station_build|Station_shop|Merchant_hole)/.test(o.name)).map(o => new THREE.Box3().setFromObject(o).expandByScalar(WALK.r));
    Object.assign(WALK, { x0: fb.min.x, z0: fb.min.z, nx: Math.round((fb.max.x - fb.min.x) / WALK.cell), nz: Math.round((fb.max.z - fb.min.z) / WALK.cell) });
    WALK.ok = new Uint8Array(WALK.nx * WALK.nz);
    for (let k = 0; k < WALK.nz; k++) for (let i = 0; i < WALK.nx; i++) {
      const x = WALK.x0 + (i + 0.5) * WALK.cell, z = WALK.z0 + (k + 0.5) * WALK.cell;
      WALK.ok[k * WALK.nx + i] = x > fb.min.x + WALK.r && x < fb.max.x - WALK.r && z > fb.min.z + WALK.r && z < fb.max.z - WALK.r && !blocks.some(b => x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z) ? 1 : 0;
    }
  }
  const walkIdx = (x, z) => { const i = Math.floor((x - WALK.x0) / WALK.cell), k = Math.floor((z - WALK.z0) / WALK.cell); return i >= 0 && k >= 0 && i < WALK.nx && k < WALK.nz ? k * WALK.nx + i : -1; };
  const walkable = (x, z) => WALK.ok[walkIdx(x, z)] === 1;
  const cellPt = j => new THREE.Vector3(WALK.x0 + ((j % WALK.nx) + 0.5) * WALK.cell, 0, WALK.z0 + (Math.floor(j / WALK.nx) + 0.5) * WALK.cell);
  function nearestWalk(p) { let best = -1, bd = Infinity; WALK.ok.forEach((o, j) => { if (!o) return; const c = cellPt(j), d = (c.x - p.x) ** 2 + (c.z - p.z) ** 2; if (d < bd) { bd = d; best = j; } }); return best; }
  // The corners of a walk from `from` to `goal` (in cell `to`): breadth-first over the grid's 8 neighbours, no corner cut past a blocked cell,
  // then each straight run that stays on walkable floor is taken in one go.
  function walkPath(from, to, goal) {
    const n = WALK.nx, prev = new Int32Array(WALK.ok.length).fill(-2), start = walkable(from.x, from.z) ? walkIdx(from.x, from.z) : nearestWalk(from), q = [start];
    prev[start] = -1;
    for (let h = 0; h < q.length && prev[to] === -2; h++) {
      const j = q[h], i = j % n;
      for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const t = j + dk * n + di;
        if (i + di < 0 || i + di >= n || t < 0 || t >= WALK.ok.length || !WALK.ok[t] || prev[t] !== -2) continue;
        if (di && dk && !(WALK.ok[j + di] && WALK.ok[j + dk * n])) continue;
        prev[t] = j; q.push(t);
      }
    }
    if (prev[to] === -2) return [];
    const pts = [goal]; for (let j = prev[to]; j !== -1 && j !== start; j = prev[j]) pts.unshift(cellPt(j));
    const clear = (a, b) => { const k = Math.ceil(a.distanceTo(b) / 0.05); for (let s = 1; s <= k; s++) if (!walkable(a.x + ((b.x - a.x) * s) / k, a.z + ((b.z - a.z) * s) / k)) return false; return true; };
    const out = []; let a = from;
    for (let i = 0; i < pts.length;) { let j = pts.length - 1; while (j > i && !clear(a, pts[j])) j--; out.push(pts[j]); a = pts[j]; i = j + 1; }
    return out;
  }
  // The three places (room.md 5.3, room-screen 10-2): pointing at one lights a rim round it and shows its name tag. The exit (결투 시작) is the light
  // on the floor, added below (lightAt).
  // The rim: each place marks its own pixels in the stencil; a copy a little larger about its box's centre is drawn, over everything,
  // only outside those pixels, so it shows as a band round the thing's edge (thin parts like the chest's boards would poke through a plain shell).
  const HALO = new THREE.MeshBasicMaterial({ color: 0xffe27a, depthTest: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc });
  const TAB_ICON = ['assets/ui/tab_shop.png', 'assets/ui/tab_build.png', 'assets/ui/tab_bracket.png']; // the menus' icons (room-screen v0.28 10-7)
  const SPOTS = [['상점', 'Q', ['Station_shop', 'Merchant_hole']], ['장비', 'W', ['Station_build']], ['대진표', 'E', ['Station_bracket']]].map(([name, key, ns], m) => {
    const objs = ns.map(n => room.getObjectByName(n)), box = new THREE.Box3();
    for (const o of objs) box.expandByObject(o);
    for (const o of objs) o.traverse(x => { if (x.isMesh) x.material = Object.assign(x.material.clone(), { stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }); });
    const tag = document.createElement('span'); tag.className = 'keycell rtag'; tag.innerHTML = `<img src="${TAB_ICON[m]}" alt=""><b class="nm">${name}</b>`; $('room').appendChild(tag); // icon and name; the key still works but is not shown (ux-workflow v0.10 principle 2)
    // The rim: the thing again, a little larger about its box's centre, drawn only from behind, so it shows round the thing's edge.
    const halo = new THREE.Group(), c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    halo.position.copy(c); halo.scale.set((size.x + 0.08) / size.x, (size.y + 0.08) / size.y, (size.z + 0.08) / size.z);
    const hm = Object.assign(HALO.clone(), { transparent: true }); // each thing's rim breathes on its own (room-screen 15-4)
    for (const o of objs) { const h = o.clone(); h.position.sub(c); h.traverse(x => { if (x.isMesh) { x.material = hm; x.renderOrder = 5; } }); halo.add(h); } // after the cell, before the figure
    halo.visible = false; room.add(halo);
    return { m, objs, box, tag, halo, hm, top: new THREE.Vector3(c.x, box.max.y + 0.15, c.z), low: new THREE.Vector3(c.x, box.min.y - 0.1, c.z) };
  });
  // A new action that found no slot: a small dot over the gear box until the build board opens (room-screen 11-5.4).
  const rDot = document.createElement('i'); rDot.className = 'rdot'; $('room').appendChild(rDot);
  // The exit (결투 시작, room.md 5.3-1, room-screen v0.24): the bars' light on the floor is the place. It is read from the floor's own drawing:
  // its brightest fifth, blurred so the bars' shadows inside it count as light. Pointed at, a rim lights round it and it brightens a little;
  // the tag stands over its camera-side edge. The figure standing in it changes nothing.
  let breath = null; // the place's glow (10-2.4-2)
  let tipOff = 0, tipKeep = false; // the board's wait after its element is left, and a word on it pointed at (22-40.6)
  let floorNote = null; // the first-pickup note's thing (stage-screens v0.59 4.1-0)
  const lightAt = (() => {
    const floor = room.getObjectByName('Floor'), fb = new THREE.Box3().setFromObject(floor), fw = fb.max.x - fb.min.x, fd = fb.max.z - fb.min.z;
    const W = 165, H = 150, cv = document.createElement('canvas'); cv.width = W; cv.height = H; // 1/8 of the drawing: 3.3 cm a pixel
    const g = cv.getContext('2d', { willReadFrequently: true }); g.filter = 'blur(4px)'; g.drawImage(floor.material.map.image, 0, 0, W, H);
    const px = g.getImageData(0, 0, W, H).data, lum = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) lum[i] = px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2];
    const thr = [...lum].sort((a, b) => a - b)[Math.floor(W * H * 0.8)], mask = lum.map(v => (v >= thr ? 1 : 0));
    // Only the camera-side end of the light is the place (user request 2026-12-13): its nearest LIGHT_PART of the light's depth.
    const LIGHT_PART = 0.3, rows = [...Array(H).keys()].filter(y => mask.subarray(y * W, y * W + W).some(Boolean)), cut = rows.at(-1) - LIGHT_PART * (rows.at(-1) - rows[0] + 1);
    mask.fill(0, 0, Math.ceil(cut) * W);
    const on =(x, y) => x >= 0 && y >= 0 && x < W && y < H && mask[y * W + x] === 1;
    let x0 = W, x1 = 0, y1 = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    // No rim, no light, no name (room-screen v0.82 10-2.4-1): only a gold arrow bobbing over the light's near end while it is pointed at.
    const tag = document.createElement('span'); tag.className = 'rtag rarrow'; $('room').appendChild(tag);
    const edgePt = new THREE.Vector3(fb.min.x + ((x0 + x1 + 1) / 2 / W) * fw, 0, fb.min.z + ((y1 + 1) / H) * fd);
    const mid = new THREE.Vector3(fb.min.x + ((x0 + x1 + 1) / 2 / W) * fw, 0, fb.min.z + ((cut + y1 + 1) / 2 / H) * fd); // where a press walks the figure (10-3.3-2)
    // Until the first duel ever starts, the place breathes (about 2 s) and its arrow stays up (room-screen v0.97 10-2.4-2; width and period assumed).
    const gc = document.createElement('canvas'); gc.width = gc.height = 64; const gx = gc.getContext('2d'), gg = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gg.addColorStop(0, 'rgba(255,236,170,1)'); gg.addColorStop(1, 'rgba(255,236,170,0)'); gx.fillStyle = gg; gx.fillRect(0, 0, 64, 64);
    breath = new THREE.Mesh(new THREE.PlaneGeometry(((x1 - x0 + 1) / W) * fw * 1.2, ((y1 + 1 - cut) / H) * fd * 1.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    breath.rotation.x = -Math.PI / 2; breath.position.copy(mid).setY(0.015); breath.renderOrder = 7; room.add(breath);
    SPOTS.push({ m: 2, objs: [], tag, halo: {}, arrow: true, top: edgePt, low: edgePt, mid }); // reaching it opens the bracket on '결투 시작' (room-screen v0.80 10-3.3-1)
    return (x, z) => on(Math.floor(((x - fb.min.x) / fw) * W), Math.floor(((z - fb.min.z) / fd) * H));
  })();
  const breathDue = () => { if (DIRECT) return false; try { const h = JSON.parse(localStorage.getItem('kc.hints')) || {}; return !(h.duelStart || h.off); } catch (e) { return true; } };
  let breathOn = breathDue();
  const clickMark = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.16, 24), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, depthTest: false }));
  clickMark.rotation.x = -Math.PI / 2; clickMark.position.y = 0.02; clickMark.renderOrder = 8; clickMark.visible = false; room.add(clickMark);
  const MARK_SEC = D.fx.clickMarkSec; // provisional
  let roomWalk = [], walkSpeed = 0, markLeft = 0, rHover = null;
  let inLight = false, fromLight = false, rBack = false; // 결투 시작's walk in and back (room-screen v0.80 10-3.3)
  const DOWN = { sec: D.fx.downSec, back: D.fx.downBack, up: D.fx.downUp }; // the tipping over; then how far the feet slide and the body lifts, so that it lies on its shadow (m)
  let downAt = 0; // how far over the foe is, 0 to 1
  let felled = false; // the foe is down: it stays where it fell until the arena is left (user request 2026-12-16)
  let prep = null; // before the duel: the corridor and the way in (enterHall)
  let loot = null; // the collecting under way (startLoot)
  let losing = false; // the player has fallen: the view is on it (loseScene)
  let killer = ''; // what took the player's last hp, for the result window
  function turnBoards() { // face the camera; the spectators watch the pit: the ones left of it on screen look right, the ones right of it look left
    const fw = camFwd(), rx = -fw.z, rz = fw.x, { boards, crowdFront, crowdSide, pit } = arena, k = pit.scale.x; // k: the stand-in pit's scale
    for (const o of boards) {
      const gate = /^Rim_gate([NS])$/.exec(o.name);
      if (gate) o.scale.y = NEAR_DOOR.open + (1 - NEAR_DOOR.open) * (prep && gate[1] === 'S' ? prep.shut : loot ? 0 : 1); // both doors are open while collecting, the near one until the player is in: the bars up in the arch
      if (/^Rim_(?!crowd)/.test(o.name)) continue; // the walls, doors and steps always stay: one before a fighter gets a hole (user request 2026-12-17)
      if (/^Rim_crowd_[45]_/.test(o.name)) { o.visible = false; continue; } // the outermost rows stay dark, eyes and all (resource pass29)
      const crowd = o.name.startsWith('Crowd'), x = k * (o.position.x * rx + o.position.z * rz), near = -k * (o.position.x * fw.x + o.position.z * fw.z);
      if (o.name.startsWith('Prop')) { o.visible = near < 2; o.renderOrder = 10 + near; } // as the fighters: nearer to the camera draws last
      else o.visible = near < 0 || Math.hypot(x, near - k * o.position.y * 1.2 - (crowd ? 1.3 : 0)) > arena.r - (crowd ? 0.8 : 1.2); // a spectator who would cover the floor is hidden (1.2: ground covered per metre of height)
      if (!o.name.startsWith('Rim')) o.quaternion.copy(camera.quaternion);
      if (crowd) { const side = Math.abs(x) > 1.5; o.material = side ? crowdSide : crowdFront; o.scale.x = side && x > 0 ? -1 : 1; }
    }
  }
  // The spectators' eyes follow the fighters (user request 2026-12-12): each eyes mesh slides in its head's face plane (local x, y; -z faces the pit).
  const EYE_SHIFT = D.fx.crowdEyeShift, eyeAt = new THREE.Vector3(); // more and the eyes leave the head (resource session)
  function lookEyes() {
    const o = loot ? spr.p : spr.e; // collecting: the player is alone
    eyeAt.set((spr.p.cur.x + o.cur.x) / 2, BODY.h * 0.8, (spr.p.cur.z + o.cur.z) / 2);
    for (const e of arena.crowdEyes) {
      if (!e.parent.visible) continue;
      const v = e.parent.worldToLocal(tmpV.copy(eyeAt)).normalize();
      e.position.set(v.x * EYE_SHIFT, v.y * EYE_SHIFT, 0);
    }
  }
  // Sprite height 1.6 m: prototype-duel.md v0.2.1 §1 (assumption, no rule effect).
  // Presentation timing only (no rule effect): slide time, melee dash time. Pairs follow each other with no pause (duel.md v0.93 UX 3-1).
  const SLIDE_SEC = KC_DATA.fx.slideSec, DASH_SEC = 2 * KC_DATA.fx.strikeSec, DRAW_WALL_MARGIN = KC_DATA.fx.wallDrawMargin;
  const FACE_DEAD = Math.sin(KC_DATA.fx.faceDeadDeg * Math.PI / 180); // facing left/right switches only past ±10° of the screen's vertical (provisional)
  const BODY = { h: KC_DATA.fx.bodyHeight }; // sprites stand exactly on their rule positions, overlapping or not (duel.md v0.76 8-8-2)
  const texLoader = new THREE.TextureLoader();
  let got = 0, asked = 0; // drawings here and asked for: the title's bar
  const counted = p => { asked++; return p.then(x => { tBar(ROOM_PART + (1 - ROOM_PART) * ++got / asked); return x; }); };
  const loadTex = url => counted(texLoader.loadAsync(url).then(t => { t.colorSpace = THREE.SRGBColorSpace; return t; }));
  const loadImg = url => counted(new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('이미지를 못 읽음: ' + url)); i.src = url; }));
  // Pose sprites (assets/parts.json "held"): bodies without weapons, facing right, feet at the bottom centre; the weapon in the hand is
  // drawn onto them (duel.md v0.109 UX 9-8).
  const parts = await (await fetch('assets/parts.json')).json(), HELD = parts.held;
  // shortcut: weapons with no drawing in hand yet are drawn as the 낡은 장검 / 낡은 단궁 until the resource session draws them.
  for (const [k, g] of Object.entries(D.gear)) if (g.slot === 'weapon' && !HELD.weapons[k]) HELD.weapons[k] = HELD.weapons[g.type === 'melee' ? 'sword' : 'bow'];
  // pb/eb: back views (facing up-right). Every pose also has a left-looking drawing (_flip): drawn mirrored too.
  // A foe with a body of its own (shieldman, beast) has no _flip: its right-looking drawings and places serve both ways. The other foes wear e's.
  // The beast holds nothing (no `at`), and its drawings are larger, at the same pixels per metre.
  const poseTex = { p: {}, e: {}, pb: {}, eb: {}, shieldman: {}, shieldmanb: {}, beast: {}, beastb: {} }, weaponTex = {}, handTex = {};
  const [arrowImg, axeImg, bombImg] = await Promise.all([loadImg('assets/' + parts.arrow.file), loadImg('assets/' + HELD.hatchetThrow.file), loadImg('assets/' + parts.bombThrow.file),
    ...Object.entries(HELD.weapons).map(([k, w]) => loadTex('assets/' + w.file).then(t => { weaponTex[k] = t; })),
    ...['p', 'e'].flatMap(who => [loadTex('assets/' + HELD[who].hand.file).then(t => { handTex[who] = t; }),
      ...Object.keys(HELD[who].at).flatMap(n => ['', '_flip', '_back', '_back_flip'].map(v => loadTex('assets/' + HELD[who].body.replace('{pose}', n).replace('{view}', v)).then(t => {
        poseTex[who + (v.startsWith('_back') ? 'b' : '')][n + (v.endsWith('_flip') ? '_flip' : '')] = t;
      })))]),
    ...['shieldman', 'beast'].flatMap(foe => (HELD[foe].poses || Object.keys(HELD[foe].at)).flatMap(n => ['', '_back'].map(v => loadTex('assets/' + HELD[foe].body.replace('{pose}', n).replace('{view}', v)).then(t => {
      const set = poseTex[foe + (v ? 'b' : '')], ats = HELD[foe].at?.[n]; set[n] = set[n + '_flip'] = t; if (ats) ats[v + '_flip'] = ats[v];
    }))))]);
  const dustTex = { feet: await loadTex('assets/' + parts.fx.dustFeet.file), wall: await loadTex('assets/' + parts.fx.dustWall.file) };
  const linesTex = await loadTex('assets/' + parts.fx.speedLines.file); // thick ends toward +x: the way the dash goes
  // Visual only: the pose for what each fighter is doing now (timing per event stage, provisional).
  // Back view when the opponent is up-screen (farther from the camera), front otherwise; applied every frame.
  // shortcut: a weapon with no hand place of its own in parts.json (the new ones) takes the 낡은 장검's or 단궁's, until 리소스 adds its own.
  const atOf = (who, n, view, k) => { const ats = HELD[who].at[n][view]; return ats[k] || (D.gear[k] && ats[D.gear[k].type === 'melee' ? 'sword' : 'bow']); };
  // Standing, the player holds a sword or an axe low by its handle's end in the hand the sword rests in, lying sideways (user sketches 2026-12-18):
  // a sword's blade out the way the figure looks and a little down, a dagger's curve the other way up; an axe's head out across the body, its blade hanging down.
  const SWORDS = new Set(['sword', 'greatsword', 'rapier', 'flamesword', 'dagger']);
  const axeAt = (who, n, view, k) => { if (who !== 'p' || !(k === 'axe' || k === 'hatchet' || SWORDS.has(k)) || !n.startsWith('idle')) return null; const [x, y, , sx] = HELD.p.at[n][view].sword; const deg = SWORDS.has(k) ? (view.endsWith('_flip') ? sx * 120 : -sx * 105) : -sx * 90; return [x, y, deg, k === 'dagger' ? -sx : sx, view.startsWith('_back') ? 0 : 1]; };
  // With a shield worn the main hand keeps its weapon: the axe takes the sword's place in the poses that turn it the other way (most of them draw it in the shield's hand).
  const mainAt = (who, n, view, k, off) => { const at = axeAt(who, n, view, k) || atOf(who, n, view, k), sw = HELD[who].at[n][view].sword; return off && sw && D.gear[k]?.type === 'melee' && at[2] * sw[2] < 0 ? sw : at; };
  // Where the shield sits in the other hand (duel.md v0.152 UX 9-8): parts.json off, off_out when it is held out, and off_bow beside a bow, which is drawn in that same hand.
  // shortcut: a pose with no off yet gets a place across the body from where the weapon hand rests (idle), or before it when held out, until 리소스 adds its own.
  const offAt = (who, n, view, k, out) => {
    const ats = HELD[who].at[n][view], rest = HELD[who].at.idle[view], bow = D.gear[k]?.type === 'ranged', at = (out && ats.off_out) || (bow ? ats.off_bow : ats.off), [x, y] = (bow && atOf(who, 'idle', view, k)) || rest.sword || rest.axe, front = view.startsWith('_back') ? 0 : 1;
    return at || (out || n === 'defend' ? [660, y - 20, 8, 1, front] : [1024 - x, y, 8, 1, front]);
  };
  // Both hands are on a bow, and the other hand throws the bombs and the like: no shield meanwhile. A weapon is thrown by the main hand.
  // A two-handed melee weapon takes both too, but only in its own blow: its wind-up and strike, not a throw, a shove or the shield's.
  const bothHands = k => !!G[k]?.twoHand && weaponFor('p', curP) === k;
  const offHidden = (who, n) => n.startsWith('attack_ranged') || (who === 'p' && /^(ready|attack|clash|finisher)/.test(n) && bothHands(spr.p.weapon)) || (who === 'p' && n.startsWith('throw') && A[curP]?.item === 'thrown');
  const showPose = who => {
    const s = spr[who], fig = s.fig || who, n = s.alt && poseTex[fig][s.pose + '_2'] ? s.pose + '_2' : s.pose, t = poseTex[fig + s.view][n + (s.flip ? '_flip' : '')];
    const view = (s.view ? '_back' : '') + (s.flip ? '_flip' : ''), off = s.off && !offHidden(who, n) ? (s.out ? 'out' : 'in') : '', held = `${fig}:${n}${view}:${s.weapon}:${off}`;
    if (s.mat.map !== t) { s.mat.map = t; s.mat.needsUpdate = true; }
    if (s.held !== held) { s.held = held; s.at = s.weapon && mainAt(fig, n, view, s.weapon, s.off); s.offAt = off && offAt(fig, n, view, s.weapon, off === 'out'); for (const b of [s.body, ...s.ghosts]) placeHeld(b, who, s); }
  };
  // The weapon (and, when it is in front of the body, the hand over it) on a body mesh: children, so they turn and flip with it.
  const PX = BODY.h / 1024; // the drawings' pixels in metres
  function placeHeld(body, who, s) {
    const { weapon, hand, off } = body.userData;
    weapon.visible = !!s.at; hand.visible = !!s.at && !!s.at[4]; off.visible = !!s.offAt; // the shield is held from behind, no hand over it (리소스, user request)
    const put = (m, tex, [gx, gy], [x, y]) => {
      if (m.material.map !== tex) { m.material.map = tex; m.material.needsUpdate = true; m.geometry.dispose(); m.geometry = new THREE.PlaneGeometry(tex.image.width * PX, tex.image.height * PX).translate((tex.image.width / 2 - gx) * PX, (gy - tex.image.height / 2) * PX, 0); }
      m.position.set((x - s.pivotX * 1024) * PX, (1024 - y) * PX, 0);
    };
    const wield = (m, k, at) => { put(m, weaponTex[k], HELD.weapons[k].grip, at); m.rotation.z = (-at[2] * Math.PI) / 180; m.scale.x = at[3]; };
    if (s.offAt) wield(off, 'shield', s.offAt);
    if (!s.at) return;
    wield(weapon, s.weapon, s.at); put(hand, handTex[who], HELD[who].hand.at, s.at);
  }
  // What a foe holds for an action (undefined = whatever is held stays); 'melee' is also what it stands with. off: a shield in the other hand.
  const FOE_HELD = { shieldman: { melee: 'sword', bash: 'shield', off: true }, beast: {} };
  const figOf = foe => (HELD[foe] ? foe : 'e'); // whose drawings a foe wears
  const foeHeld = (foe, act) => (FOE_HELD[foe] || { melee: 'axe', smash: 'axe' })[act];
  // What an action is done with (UX 9-8): the weapon that gives the attack or the skill; null = none, whatever is held stays.
  const weaponFor = (who, act) => {
    if (!act || A[act].kind !== 'attack') return null;
    if (who === 'e') return foeHeld(st.e.foe, act); // its hand axes are thrown with the axe still in hand (duel.md v0.112)
    const worn = run.weapons.filter(Boolean).map(t => t.k);
    const key = A[act].weapon || A[act].throws;
    if (key) return gearAt(key);
    return worn.find(k => G[k].skill === act) || null;
  };
  // Which weapon attack each weapon slot of the room gives, as R.applyBuild hands them out (null = an empty slot), and back.
  const slotKeys = () => R.slotKeys(run);
  const gearAt = key => { const t = run.weapons[slotKeys().indexOf(key)]; return t ? t.k : null; };
  // A player's weapon action goes by its weapon's name (duel-screen.md v0.46 17-1.3).
  const isStrike = a => !!A[a]?.perWeapon; // 강타, one for each melee weapon (duel-screen 22-30)
  const nameOf = a => { if (isStrike(a)) return `${A[a].label}, ${G[gearAt(A[a].weapon)].name}`; const it = R.itemOf(A[a].picks); if (it) return thingName({ k: it }) + ' 줍기'; const key = A[a].weapon || A[a].throws || A[a].picks, k = key && gearAt(key); if (key === 'melee' && !run.weapons.some(Boolean)) return A.fist.label; return k ? G[k].name + (A[a].throws ? ' 투척' : A[a].picks ? ' 줍기' : '') : A[a].label; };
  const firstWeapon = () => (run.weapons.find(t => t && t.k !== 'shield') || { k: null }).k; // for the main hand: a shield goes in the other
  const hold = (who, k) => { spr[who].weapon = k; showPose(who); };
  const holdOut = (who, on) => { spr[who].out = on; showPose(who); };
  const holdFor = (who, act) => { const k = weaponFor(who, act); if (!k) return; if (k !== 'shield') hold(who, k); holdOut(who, k === 'shield'); }; // a shield's blow: it is held out, the main hand keeps its own
  // The player's hands after what is worn or lies on the floor changed. k: what came to hand; gone: a weapon just thrown.
  const grab = (k, gone) => {
    const keys = slotKeys(), worn = run.weapons.filter((t, i) => t && keys[i] !== gone && !st.p.fallen.some(f => f.key === keys[i])).map(t => t.k), main = worn.filter(w => w !== 'shield');
    spr.p.off = worn.includes('shield');
    hold('p', [k, spr.p.weapon].find(w => main.includes(w)) || main[0] || null);
  };
  // Pose snap (duel.md v0.77 UX 9): poses switch at once and each stays at least poseHoldSec; a change that comes sooner waits its turn
  // (only the latest waiting one is kept). now: a blow landing does not wait, or the hit stop would hold the wind-up.
  // shortcut: a fighter with no drawing of its own borrows (겨누기, 도발 focus's; the enemy's 박치기 the shove's; the beast its hit and its clash), until 리소스 draws theirs.
  const POSE_BORROW = { aim: 'focus', taunt: 'focus', headbutt: 'shove', finisher: 'attack_melee', finisher_ready: 'ready', shoved: 'hit', defend: 'clash' };
  const setPose = (who, n, now) => {
    const s = spr[who], own = poseTex[s.fig || who];
    if (!own[n]) n = own[POSE_BORROW[n]] ? POSE_BORROW[n] : 'idle';
    if (s.fig === 'shieldman' && s.out && n === 'attack_melee') n = 'shove'; // its 방패 밀치기 is drawn apart from the sword's blow
    const wait = s.poseAt + D.fx.poseHoldSec * 1000 - performance.now();
    clearTimeout(s.poseTimer);
    if (n === s.pose) return;
    if (wait > 0 && !now) { s.poseTimer = setTimeout(() => setPose(who, n), wait); return; }
    s.pose = n; s.poseAt = performance.now(); s.alt = false; showPose(who);
  };
  // The wind-up before a blow (duel.md UX 9), or the blow itself when the fighter has no such drawing.
  const readyPose = (who, n) => { const r = { finisher: 'finisher_ready', smash: 'smash_ready', throw: 'throw_ready', attack_ranged: 'attack_ranged_ready' }[n] || 'ready'; const own = poseTex[spr[who].fig || who]; return own[r] || own[POSE_BORROW[r]] ? r : n; };
  const isRanged = a => !!a && A[a].type === 'ranged'; // the bow, the hand axe, a thrown item
  const atkPose = act => (act === 'charge' ? 'lunge' : A[act] && (A[act].item === 'thrown' || A[act].throws) ? 'throw' : isRanged(act) ? 'attack_ranged' : ['shove', 'lunge', 'smash', 'headbutt'].includes(act) ? act : A[act] && A[act].type === 'melee' ? 'attack_melee' : 'idle');
  // Throwing and picking up (provisional): the weapon type's icon with an arrow in its corner, up and away or down. shortcut: until drawn icons come.
  // On a dark square plate like assets/icons/dark, in the duel and the room alike (2026-12-13).
  const arrowIcons = {};
  { // the hand axe's: its drawing in the middle of an icon
    const c = document.createElement('canvas'), g = c.getContext('2d'), img = weaponTex.hatchet.image, k = 196 / Math.max(img.width, img.height); c.width = c.height = 256;
    // shortcut: a plate drawn to look like make_dark_icons.py's tile; use a plain plate file if 리소스 makes one
    const bg = g.createRadialGradient(108, 88, 0, 108, 88, 190); bg.addColorStop(0, '#5a2422'); bg.addColorStop(1, '#1d0e0f');
    const rim = g.createLinearGradient(15, 15, 241, 241); rim.addColorStop(0, '#d29e55'); rim.addColorStop(1, '#512e18');
    g.beginPath(); g.roundRect(17, 17, 222, 222, 14); g.fillStyle = bg; g.fill(); g.lineWidth = 4; g.strokeStyle = rim; g.stroke();
    g.drawImage(img, 128 - img.width * k / 2, 128 - img.height * k / 2, img.width * k, img.height * k);
    for (const t of ['melee', 'ranged', 'hatchet']) {
      const base = t === 'hatchet' ? c : await loadImg(`assets/icons/dark/${t}.png`);
      const a = document.createElement('canvas'), ag = a.getContext('2d'); a.width = a.height = 256;
      ag.drawImage(base, 0, 0, 256, 256);
      ag.translate(188, 188); ag.fillStyle = '#3a2114'; ag.beginPath(); ag.arc(0, 0, 66, 0, 7); ag.fill();
      ag.rotate(Math.PI / 4); ag.fillStyle = '#f4c22e'; ag.beginPath();
      for (const [x, y] of [[0, -50], [42, -4], [16, -4], [16, 46], [-16, 46], [-16, -4], [-42, -4]]) ag.lineTo(x, y);
      ag.fill();
      arrowIcons['throw' + t] = a.toDataURL();
    }
    arrowIcons.hatchetUrl = c.toDataURL();
  }
  // Picking up: one drawn icon for every weapon and hand axe (2026-12-13, 리소스 pickup.png); throwing keeps the arrow-on-weapon one.
  // Every icon is on a dark plate, the room's menus too (user decision 2026-12-13, replacing the light room icons).
  const iconDir = () => 'assets/icons/dark/';
  const iconSrc = a => A[a] && A[a].picks ? `${iconDir()}pickup.png` : A[a] && A[a].throws ? arrowIcons['throw' + A[a].throws.replace('2', '')] : a === 'hatchet' ? arrowIcons.hatchetUrl : G[a] && A[a] ? arrowIcons['throw' + G[a].type] : `${iconDir()}${A[a] && A[a].weapon && !isStrike(a) ? A[a].type : UNDRAWN[a] || a}.png`;
  // shortcut: actions and items of prototype-duel v0.42 with no icon yet borrow a near one; drop each once its file is drawn.
  const UNDRAWN = { stab: 'melee', rend: 'melee', thrust: 'melee', bash: 'shove', charge: 'lunge', rake: 'melee', mend: 'potion', surge: 'potion', awaken: 'potion', strike2: 'strike' }; // a second weapon's attack: its type's icon
  const logName = a => (A[a].picks || A[a].throws || isStrike(a) ? nameOf(a) : A[a].label); // the log says which thing (22-28.9, 22-30.4, 22-37.1)
  const buffText = act => {
    const x = A[act], bonus = x.damageBonus ?? x.clashBonus;
    return bonus == null ? x.label : `${x.status === 'rage' ? x.label + ' 피해' : x.label} +${bonus}`;
  };
  const idleAll = () => { setPose('p', 'idle'); setPose('e', 'idle'); };
  // Fighter shadows. Trial values (display only): reach = how near a torch must be for its shadow, the rest at the nearest;
  // the floor darkens from fadeFrom of the radius to the wall (baked, resource session), so both shadows thin there to wallK times.
  const SHADOW = { color: 0x1f111e, foot: D.fx.shadowFoot, reach: D.fx.shadowReach, opacity: D.fx.shadowOpacity, len: D.fx.shadowLen, width: D.fx.shadowWidth, fadeFrom: D.fx.shadowFadeFrom, wallK: D.fx.shadowWallK };
  function castShadows() { // the nearest torch within reach throws a shadow away from it: nearer, darker and longer
    for (const s of Object.values(spr)) {
      const p = s.g.position; let best = null, d = SHADOW.reach;
      for (const t of arena.torches) { const dd = Math.hypot(p.x - t.x, p.z - t.z); if (dd < d) { d = dd; best = t; } }
      const u = Math.min(1, Math.max(0, (Math.hypot(p.x, p.z) / arena.r - SHADOW.fadeFrom) / (1 - SHADOW.fadeFrom))), floor = 1 - (1 - SHADOW.wallK) * u * u * (3 - 2 * u); // smoothstep
      const k = best ? 1 - d / SHADOW.reach : 0, lit = Math.max(floor, k); // a torch lights the floor back up under it
      s.shadow.material.opacity = SHADOW.foot * lit;
      s.castPivot.visible = !!best;
      if (!best) continue;
      s.castPivot.rotation.y = Math.atan2(-(p.z - best.z), p.x - best.x); // local +x points away from the torch
      s.cast.scale.set((0.6 + SHADOW.len * k) * s.size, SHADOW.width * s.size, 1); s.cast.material.opacity = SHADOW.opacity * k * lit;
    }
  }
  // Square PNGs with feet at the bottom edge; pivotX is the feet's horizontal position (0..1).
  const planeOf = (size, px, py) => new THREE.PlaneGeometry(size * PX, size * PX).translate((size / 2 - px) * PX, (py - size / 2) * PX, 0);
  // A foe's own plane: the beast's drawings are 1.5 times as large, their feet a little above the bottom edge.
  const sizeTo = (s, fig) => {
    const { size = 1024, pivot = parts.enemyPoses.pivot } = HELD[fig], geo = planeOf(size, ...pivot);
    s.body.geometry.dispose(); for (const b of [s.body, ...s.ghosts]) b.geometry = geo;
    s.size = size / 1024; s.pivotX = pivot[0] / size; s.shadow.scale.set(s.size, 0.6 * s.size, 1);
  };
  const tall = k => BODY.h * spr[k].size; // the height of a figure's square (m)
  function makeSprite(tex, pivotX) {
    const g = new THREE.Group();
    // depthTest off: the camera-facing sprite leans back, so near the far wall the wall top would hide its head. A thing in front gets a hole (cutHoles).
    // transparent: see-through things are drawn after all solid ones, so a solid figure would lie under the shadows and the floor rings.
    const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, depthTest: false, transparent: true });
    const geo = new THREE.PlaneGeometry(BODY.h, BODY.h).translate((0.5 - pivotX) * BODY.h, BODY.h / 2, 0);
    const body = new THREE.Mesh(geo, mat);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.45, 24), new THREE.MeshBasicMaterial({ color: SHADOW.color, transparent: true, opacity: SHADOW.foot }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.01; shadow.scale.y = 0.6;
    // Near a torch a second shadow falls away from it (user request 2026-12-12): an oval from the feet along local +x, turned by castShadows.
    const cast = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24).translate(0.5, 0, 0), new THREE.MeshBasicMaterial({ color: SHADOW.color, transparent: true, opacity: 0, depthWrite: false }));
    cast.rotation.x = -Math.PI / 2; cast.position.y = 0.011;
    const castPivot = new THREE.Group(); castPivot.add(cast); castPivot.visible = false;
    g.add(castPivot, shadow, body);
    scene.add(g);
    // Dash afterimages and speed lines (duel.md v0.77 UX 9): afterimages are see-through copies of the pose, the lines an image (parts.json fx).
    // Provisional size: 1.1 m long, as the strokes it replaces were.
    const ghosts = Array.from({ length: D.fx.ghosts }, (_, i) => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: D.fx.ghostOpacity - i * D.fx.ghostOpacityStep, alphaTest: 0.05, depthTest: false }));
      m.visible = false; scene.add(m); return m;
    });
    for (const b of [body, ...ghosts]) for (const k of ['weapon', 'hand', 'off']) {
      const m = b.userData[k] = new THREE.Mesh(new THREE.PlaneGeometry(), b.material.clone());
      m.visible = false; b.add(m);
    }
    const lines = new THREE.Mesh(new THREE.PlaneGeometry(D.fx.speedLineLen, D.fx.speedLineLen / D.fx.speedLineAspect), new THREE.MeshBasicMaterial({ map: linesTex, transparent: true, depthTest: false }));
    lines.visible = false; lines.renderOrder = 30; scene.add(lines);
    return { g, body, mat, ghosts, lines, shadow, castPivot, cast, pivotX, size: 1, weapon: null, off: false, out: false, held: '', at: null, offAt: null, poseAt: 0, poseTimer: 0, fig: '', bump: null, dur: SLIDE_SEC, ramp: null, pose: 'idle', stagger: 0, alt: false, view: '', flip: false, base: new THREE.Color(0xffffff), cur: new THREE.Vector3(), target: new THREE.Vector3(), from: new THREE.Vector3(), t: 1, flash: 0, dash: null };
  }
  // The one outline glow (duel-screen 22-25.11-0): on the enemy while it or its portrait is pointed at, and for a moment on a figure whose portrait was
  // pressed or whom the view before a duel shows, then with a ring on the floor. A copy of each part, GLOW.w m larger all round, behind the figure.
  const GLOW = { sec: D.fx.glowSec, w: D.fx.glowWidth, color: 0xfff3b0, op: D.fx.glowOpacity }; // provisional look
  const silMat = () => new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, stencilWrite: true, stencilRef: 2, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp, // where parts overlap it is drawn once
    uniforms: { map: { value: null }, op: { value: 0 }, w: { value: new THREE.Vector2() }, col: { value: new THREE.Color(GLOW.color) } },
    vertexShader: `uniform vec2 w; varying vec2 vUv; // w: the glow's width in the picture's units; the board grows by it on every side
      void main(){ vec2 d = uv - 0.5; vUv = 0.5 + d * (1.0 + 2.0 * w); gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(d * 2.0 * ${GLOW.w.toFixed(3)}, 0.0), 1.0); }`,
    fragmentShader: `uniform sampler2D map; uniform float op; uniform vec3 col; uniform vec2 w; varying vec2 vUv;
      float at(vec2 p){ return p == clamp(p, 0.0, 1.0) ? texture2D(map, p).a : 0.0; }
      void main(){ float a = at(vUv); for (int i = 0; i < 24; i++) { float t = float(i) * 0.2618; a = max(a, at(vUv + w * vec2(cos(t), sin(t)))); } if (a < 0.5) discard; gl_FragColor = vec4(col, op); }` });
  const glows = {}; // the glow now on each figure
  let spot = null;
  function spotlight(k) {
    if (spot) spot.ring.removeFromParent();
    const ring = new THREE.Mesh(new THREE.RingGeometry(D.fx.ringInner, D.fx.ringOuter, 40), new THREE.MeshBasicMaterial({ color: GLOW.color, transparent: true, depthTest: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02;
    spr[k].g.add(ring); spot = { k, ring, at: performance.now() };
  }
  function glowFrame(now) {
    const up = k => st[k].hp > 0 && !loot && !losing; // gone at once with the figure's fall and the duel's end
    if (eLook.pin && !up('e')) { eLook.pin = false; eBoard(); }
    const t = spot ? (now - spot.at) / 1000 / GLOW.sec : 1, lit = Math.sin(Math.PI * t);
    if (spot && (t >= 1 || !up(spot.k))) { spot.ring.removeFromParent(); spot = null; }
    if (spot) { spot.ring.material.opacity = lit; spot.ring.renderOrder = Math.min(spr.p.body.renderOrder, spr.e.body.renderOrder) - 0.1; } // on the floor, behind both figures
    for (const k of ['p', 'e']) {
      const body = spr[k].body, op = Math.max(spot && spot.k === k ? lit : 0, k === 'e' && !prep && up(k) && (eLook.body || eLook.port) ? GLOW.op : 0);
      if (!op) { if (glows[k]) { glows[k].glow.removeFromParent(); delete glows[k]; } continue; }
      if (!glows[k]) {
        const glow = body.clone(true), a = [], b = [];
        body.traverse(o => a.push(o)); glow.traverse(o => { b.push(o); if (o.isMesh) o.material = silMat(); });
        spr[k].g.add(glow); glows[k] = { glow, pairs: a.map((o, i) => [o, b[i]]) };
      }
      for (const [o, c] of glows[k].pairs) {
        c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); c.visible = o.visible;
        if (!c.isMesh) continue;
        c.geometry = o.geometry; c.renderOrder = body.renderOrder - 0.01;
        const u = c.material.uniforms, g = o.geometry.parameters; u.map.value = o.material.map; u.op.value = op; u.w.value.set(GLOW.w / g.width, GLOW.w / g.height);
      }
    }
  }
  const spr = { p: makeSprite(poseTex.p.idle, parts.poses.pivot[0] / 1024), e: makeSprite(poseTex.e.idle, parts.enemyPoses.pivot[0] / 1024) };  // The weapon is drawn just behind the body or just in front of it, the hand over that, a shield over them on the same side; all share the body's order on the floor.
  const orderHeld = (b, s) => { const u = b.userData, z = b.renderOrder; u.weapon.renderOrder = z + (s.at && s.at[4] ? 1e-4 : -2e-4); u.hand.renderOrder = z + 2e-4; u.off.renderOrder = z + (s.offAt && s.offAt[4] ? 3e-4 : -1e-4); };

  // ramp: [a0, a1] draws a walk at one steady speed over sec + (a0 + a1) / 2 (R.walkAt); without it the slide eases out (pushes, evades).
  // Drawing only: where a fighter's feet are drawn, half a body inside the wall (rule positions may sit on the wall face).
  function feetAt(k) { const { x, z } = st[k].pos, f = Math.min(1, (st.arena - DRAW_WALL_MARGIN) / (Math.hypot(x, z) || 1)); return { x: x * f, z: z * f }; }
  function syncPositions(instant, sec = SLIDE_SEC, ramp = null) {
    for (const k of ['p', 'e']) { const { x, z } = feetAt(k); spr[k].target.set(x, 0, z); }
    for (const s of Object.values(spr)) { s.from.copy(s.cur); s.t = instant ? 1 : 0; s.ramp = ramp; s.dur = sec + (ramp ? (ramp[0] + ramp[1]) / 2 : 0); if (instant) s.cur.copy(s.target); }
  }

  // Dust (duel.md v0.167 8-2-5-4, 8-2-6): puffs left behind a shoved figure's feet, one burst where it hits the wall. Look and times from the
  // approved demo (assets/ref/shove_dust_draft.html): side in figure heights from..to, sec, and the moment it starts to fade.
  const DUST = { feet: { from: D.fx.dustFeetFrom, to: D.fx.dustFeetTo, sec: D.fx.dustFeetSec, fade: D.fx.dustFeetFade, at: parts.fx.dustFeet.center }, wall: { from: D.fx.dustWallFrom, to: D.fx.dustWallTo, sec: D.fx.dustWallSec, fade: D.fx.dustWallFade, at: parts.fx.dustWall.center } }, DUST_EVERY = D.fx.dustEverySec;
  const dusts = [];
  for (const d of Object.values(DUST)) d.geo = new THREE.PlaneGeometry(1, 1).translate(0.5 - d.at[0] / 512, d.at[1] / 512 - 0.5, 0);
  function dustAt(kind, s, flip) {
    const m = new THREE.Mesh(DUST[kind].geo, new THREE.MeshBasicMaterial({ map: dustTex[kind], transparent: true, depthTest: false, side: THREE.DoubleSide }));
    m.position.copy(s.cur).setY(kind === 'wall' ? 0.3 * BODY.h * s.size : 0);
    scene.add(m); dusts.push({ m, kind, t: 0, size: BODY.h * s.size, flip: flip ? -1 : 1 });
  }
  function dustStep(dt) {
    for (const s of Object.values(spr)) {
      if (!(s.dustLeft > 0)) continue;
      if ((s.dustNext -= dt) <= 0) { s.dustNext += DUST_EVERY; dustAt('feet', s, tmpV.copy(s.target).sub(s.from).dot(tmpC3.setFromMatrixColumn(camera.matrixWorld, 0)) < 0); } // drawn for a push to the right
      s.dustLeft -= dt;
    }
    for (let i = dusts.length; i--;) {
      const d = dusts[i], D1 = DUST[d.kind]; d.t += dt;
      if (d.t >= D1.sec) { scene.remove(d.m); d.m.material.dispose(); dusts.splice(i, 1); continue; }
      const k = D1.from + (D1.to - D1.from) * (d.kind === 'wall' ? 1 - (1 - Math.min(1, d.t / 0.2)) ** 3 : d.t / D1.sec);
      d.m.scale.set(d.flip * k * d.size, k * d.size, 1); d.m.quaternion.copy(camera.quaternion);
      d.m.renderOrder = Math.min(spr.p.body.renderOrder, spr.e.body.renderOrder) - 0.1; // behind both figures: the far one's order is the lower
      d.m.material.opacity = Math.min(1, (D1.sec - d.t) / (D1.sec - D1.fade));
    }
  }

  // A push the wall stops (duel.md v0.167 8-2-5): as fast all the way as a push starts, not slowing. The player stops wallStopM short for the
  // QTE; the 'wall' event takes it the rest. Called right after syncPositions; returns the slide's seconds.
  function toWall(who) {
    const s = spr[who], d = s.from.distanceTo(s.target), stop = who === 'p' ? Math.min(D.fx.wallStopM, d) : 0;
    s.wallAt = s.target.clone();
    if (stop) s.target.lerp(s.from, stop / d);
    s.ramp = [0, 0]; s.dur = Math.max(0.001, d ? ((SLIDE_SEC / 2) * (d - stop)) / d : 0);
    return s.dur;
  }

  function resize() {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    cam.fit = Math.max(1, 1.25 / camera.aspect); // narrow windows: stand further back
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  const white = new THREE.Color(0xff5040), tmpC = new THREE.Color(), tmpV = new THREE.Vector3(), tmpC3 = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), zAxis = new THREE.Vector3(0, 0, 1); // hit flash tints the sprite red
  function toScreen(v) {
    tmpV.copy(v).project(camera);
    return { x: ((tmpV.x + 1) / 2) * innerWidth, y: ((1 - tmpV.y) / 2) * innerHeight };
  }
  // Does the enemy's drawing cover any of the player's on screen (duel.md v0.101 UX 8-8-2)? Their opaque parts are compared on a MASK x MASK
  // grid per pose image. Both boards face the camera, so each is its feet's screen place plus one scale.
  const MASK = 64, masks = new Map();
  // A fighter's drawing (the body picture, the weapon in its hand and the shield in the other) on a size x size canvas.
  function drawFigure(size, body, who, weapon, at, off) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d'), hand = HELD[who].hand; x.scale(size / body.width, size / body.width);
    const put = (k, at, front) => { if (!at || !!at[4] !== front) return; const w = HELD.weapons[k]; x.save(); x.translate(at[0], at[1]); x.rotate((at[2] * Math.PI) / 180); x.scale(at[3], 1); x.drawImage(weaponTex[k].image, -w.grip[0], -w.grip[1]); x.restore(); };
    put(weapon, at, false); put('shield', off, false);
    x.drawImage(body, 0, 0);
    put(weapon, at, true);
    if (at && at[4]) x.drawImage(handTex[who].image, at[0] - hand.at[0], at[1] - hand.at[1]);
    put('shield', off, true);
    return c;
  }
  function maskOf(who) {
    const s = spr[who], key = who + s.held;
    if (!masks.has(key)) {
      const x = drawFigure(MASK, s.mat.map.image, who, s.weapon, s.at, s.offAt).getContext('2d');
      masks.set(key, x.getImageData(0, 0, MASK, MASK).data.filter((_, i) => i % 4 === 3).map(a => (a >= 128 ? 1 : 0)));
    }
    return masks.get(key);
  }
  function enemyCovers() {
    const board = k => { // its feet on screen, px
      const s = spr[k], f = toScreen(s.g.position), right = toScreen(s.g.position.clone().add(tmpV.set(1, 0, 0).applyQuaternion(camera.quaternion)));
      return { f, cell: ((right.x - f.x) * tall(k)) / MASK, pivot: s.pivotX * MASK, flip: s.body.scale.x, m: maskOf(k), z: s.body.renderOrder };
    };
    const p = board('p'), e = board('e');
    if (e.z <= p.z) return false; // the player is the one in front
    for (let i = 0; i < e.m.length; i++) {
      if (!e.m[i]) continue;
      const x = e.f.x + ((i % MASK) + 0.5 - e.pivot) * e.flip * e.cell, y = e.f.y - (MASK - Math.floor(i / MASK) - 0.5) * e.cell;
      const u = Math.floor(((x - p.f.x) / p.cell) * p.flip + p.pivot), v = Math.floor(MASK - (p.f.y - y) / p.cell);
      if (u >= 0 && u < MASK && v >= 0 && v < MASK && p.m[v * MASK + u]) return true;
    }
    return false;
  }
  // The share of the one behind that the one in front would hide, the enemy at `v` from the player and the view turned to `yaw`. In metres on
  // the plane facing the camera, perspective left out.
  function coverShare(yaw, v) {
    const a = (yaw * Math.PI) / 180, board = k => {
      const s = spr[k], { x, z } = k === 'e' ? v : { x: 0, z: 0 };
      return { x: x * Math.cos(a) + z * Math.sin(a), y: (z * Math.cos(a) - x * Math.sin(a)) * CAM_DIR.y, cell: tall(k) / MASK, pivot: s.pivotX * MASK, flip: s.body.scale.x, m: maskOf(k) };
    };
    const [r, f] = [board('p'), board('e')].sort((u, v) => u.y - v.y); // f: lower on screen, in front
    let all = 0, hid = 0;
    for (let i = 0; i < r.m.length; i++) {
      if (!r.m[i]) continue;
      all++;
      const x = r.x + ((i % MASK) + 0.5 - r.pivot) * r.flip * r.cell, y = r.y - (MASK - Math.floor(i / MASK) - 0.5) * r.cell;
      const u = Math.floor(((x - f.x) / f.cell) * f.flip + f.pivot), v = Math.floor(MASK - (f.y - y) / f.cell);
      if (u >= 0 && u < MASK && v >= 0 && v < MASK && f.m[v * MASK + u]) hid++;
    }
    return hid / all;
  }
  // The share of a fighter that the near wall (its stones and door frames too) would hide, the view turned to `yaw` on the two of them
  // (duel.md v0.174 8-12-2-1): rays from where the camera would be to every sixth cell of the drawing's mask, at the spot it is drawn. As for the
  // hole (cutHoles), only what stands on the camera's side of its feet: the drawing leans back over the wall behind it and is never cut by that.
  function wallShare(yaw, k) {
    const a = (yaw * Math.PI) / 180, fx = Math.sin(a), fz = -Math.cos(a), up = CAM_DIR.y, flat = Math.hypot(CAM_DIR.x, CAM_DIR.z), s = spr[k], m = maskOf(k), cell = tall(k) / MASK;
    const p = feetAt('p'), e = feetAt('e'), at = feetAt(k);
    const ahead = c => (c.point.x - at.x) * fx + (c.point.z - at.z) * fz < -0.1, from = new THREE.Vector3((p.x + e.x) / 2 - fx * flat * cam.d, BODY.h / 2 + up * cam.d, (p.z + e.z) / 2 - fz * flat * cam.d);
    let all = 0, hid = 0;
    for (let r = 3; r < MASK; r += 6) for (let c = 3; c < MASK; c += 6) {
      if (!m[r * MASK + c]) continue;
      all++;
      const u = (c + 0.5 - s.pivotX * MASK) * s.body.scale.x * cell, h = (MASK - r - 0.5) * cell; // along the board, which leans back to face the camera
      holeV.set(at.x - fz * u + fx * up * h, flat * h, at.z + fx * u + fz * up * h).sub(from);
      holeRay.far = holeV.length() - 0.1; holeRay.set(from, holeV.normalize());
      if (holeRay.intersectObjects(arena.walls, false).some(ahead)) hid++;
    }
    return all ? hid / all : 0;
  }
  const wallHides = yaw => Math.max(wallShare(yaw, 'p'), wallShare(yaw, 'e'));
  // The way to the wall near a fighter (duel.md v0.178 8-14-1), degrees off straight up on screen with the view at its goal: from the one nearer
  // to the wall, null when that is not within nearWall.
  function wallUp() {
    const { x, z } = [st.p.pos, st.e.pos].sort((a, b) => Math.hypot(b.x, b.z) - Math.hypot(a.x, a.z))[0];
    return st.arena - Math.hypot(x, z) > D.camera.nearWall ? null : cam.goal - (Math.atan2(z, x) * 180) / Math.PI - 90;
  }
  // Clear turn (user request 2026-12-17): as the fighters walk to new places and as a turn ends, the view turns when one of them would be
  // mostly hidden there. No random way, so the hit turns of a ?seed= duel keep theirs.
  // Measured at the spots they are drawn; `idle`: as they will stand while the player picks, not in the blow's poses still shown.
  function clearView(idle) {
    const was = ['p', 'e'].map(k => spr[k].pose), pose = to => ['p', 'e'].forEach((k, i) => { spr[k].pose = to ? to[i] : 'idle'; showPose(k); });
    if (idle) pose();
    const p = feetAt('p'), e = feetAt('e'), v = { x: e.x - p.x, z: e.z - p.z }, line = cam.goal - (Math.atan2(v.z, v.x) * 180) / Math.PI - 90;
    const d = R.clearTurn(line, cam.goal - cam.base, t => [coverShare(cam.goal + t, v), wallHides(cam.goal + t)], D.camera, wallUp());
    if (idle) pose(was);
    if (d) { cam.goal += d; cam.ht = null; }
    return d;
  }
  // m metres to the right on screen, whichever way the camera is turned: for a drawing's width in px.
  const rightBy = m => new THREE.Vector3(m, 0, 0).applyQuaternion(camera.quaternion);
  const headOf = who => spr[who].cur.clone().setY(tall(who) + 0.3);
  // Where a fighter's overhead things go (icon, clash die, rising numbers; UX 12-1.6): over the head, or - when the opponent's body is
  // drawn there (it stands just above on screen) - beside the head, on the side away from the opponent. w: 0.45 m in px, about a head.
  // side: 0 over the head, else -1 / +1.
  const LINE = { icon: D.fx.headIcon, gap: D.fx.headGap, win: 1.3, sec: D.fx.headLineSec }; // win: .die.win's scale in index.html; sec: from over the heads onto the line
  function headSpot(k) {
    const other = k === 'p' ? 'e' : 'p', me = spr[k].g.position, op = spr[other].g.position;
    const s = toScreen(me.clone().setY(tall(k) + 0.15)), w = Math.abs(toScreen(me.clone().setY(tall(k) + 0.15).add(rightBy(0.45))).x - s.x);
    const feet = toScreen(op), top = toScreen(op.clone().setY(tall(other))), half = w * 0.9 * Math.max(spr.p.size, spr.e.size); // a body is about 0.8 m wide, the beast's 1.2
    // The top band (the portraits' 96px) takes no card or die (22-25.5): a row that would reach into it goes beside the head instead.
    const band = $('ports').getBoundingClientRect().bottom, high = s.y - w * 1.5 < band;
    if (!high && (Math.abs(s.x - feet.x) > half + w / 2 || s.y - 60 > feet.y || s.y + w / 2 < top.y)) return { ...s, w, side: 0 };
    const side = Math.abs(s.x - feet.x) > 4 ? Math.sign(s.x - feet.x) : dieSide[k];
    return { x: s.x + side * (half + w / 2 + 6), y: Math.max(band + w * 1.5, toScreen(me.clone().setY(tall(k) * 0.85)).y), w, side };
  }

  // The action icons and the clash dice, by their middles (duel-screen 22-33): an icon over its head, 80% of a head wide, its die beside it on the
  // side toward the opponent, the two dice facing in the middle (v2.31 22-33.3). With both dice up all four stand on one line, as high as the higher of the two places, and never on each other.
  let onLine = 0; // how far they are onto the line, 0 to 1
  function placeHeads(dt) {
    const el = { p: [$('iconP'), $('dieP')], e: [$('iconE'), $('dieE')] }, s = { p: headSpot('p'), e: headSpot('e') }, both = el.p[1].classList.contains('on') && el.e[1].classList.contains('on');
    onLine = both ? Math.min(1, onLine + dt / LINE.sec) : 0;
    const big = Math.max(s.p.w, s.e.w), dir = { p: s.p.side || -s.e.side || dieSide.p }; dir.e = both ? -dir.p : s.e.side || dieSide.e;
    for (const k of ['p', 'e']) { s[k].size = LINE.icon * (both ? big : s[k].w); s[k].y -= s[k].size / 2; }
    const top = Math.min(s.p.y, s.e.y), dw = Math.max(el.p[1].offsetWidth, el.e[1].offsetWidth) * LINE.win, near = s.p.size + uiPx(LINE.gap) * 3 + 2 * dw - (s.p.x - s.e.x) * dir.p; // near: how much too close the icons would be, both dice between them
    for (const k of ['p', 'e']) {
      const [icon, die] = el[k], q = s[k];
      if (both) { q.y += (top - q.y) * onLine; q.x += (dir[k] * Math.max(0, near) * onLine) / 2; }
      icon.style.left = q.x + 'px'; icon.style.top = q.y + 'px'; icon.style.width = q.size + 'px';
      if (die.classList.contains('on')) { die.style.left = q.x - dir[k] * (q.size / 2 + uiPx(LINE.gap) + (die.offsetWidth * LINE.win) / 2) + 'px'; die.style.top = q.y + 'px'; } // room for the die grown by its win
    }
  }

  // Shots (arrow, hand axe) fly at chest height from the shooter to where the target will stand (its sprite target, so a shot fired as
  // the other side starts walking meets it where the walk ends). Visual only. It stops shotStopM short of that, or halfway (clash.md v0.25 2.9-1). A shot keeps its
  // two ends (a, b) and the target itself (to), as points in the room, and its progress;
  // the frame loop re-projects every live shot (placeShots), so it stays on the line between the fighters and points along it while the
  // view turns - in flight, while held for the clash dice, and while batted aside (clash.md v0.9).
  const shots = new Set();
  function placeShots() {
    for (const sh of shots) {
      const from = toScreen(sh.a), to = toScreen(sh.to), ang = Math.atan2(to.y - from.y, to.x - from.x), at = toScreen(sh.a.clone().lerp(sh.b, sh.k));
      sh.draw(at.x, at.y, ang, to.x < from.x);
      sh.dir = { x: Math.cos(ang), y: Math.sin(ang) };
      if (sh.spin) sh.el.style.transform += ` rotate(${sh.spin}deg)`; // batted aside (endShot): last in its own transform, so it turns in place
    }
  }
  // Every shot flies at the rules' shotSpeed whatever the distance (clash.md 1-1-1). slow: { dist, rate, start } - its last `dist` metres at
  // `rate` times the speed, start() called as it slows. keep: leave it at the target and return it (the clash decides what happens to it: endShot).
  const shotPath = (from, to) => { const len = spr[from].target.distanceTo(spr[to].target); return len - Math.min(D.fx.shotStopM, len / 2); };
  const flightMs = (from, to) => (shotPath(from, to) / D.rules.shotSpeed) * 1000;
  // shotQuiet: the next shot flies silently, a shot the enemy will dodge (duel-screen.md v1.96 15-3.4).
  let shotQuiet = false;
  async function fly(from, to, slow, keep, el, draw, snd = 'shoot') { // snd: a thrown thing is a throw, not a shot (리소스 0a9a63c)
    if (!shotQuiet) sfx(snd); shotQuiet = false;
    const a = spr[from].target.clone().setY(tall(from) * D.fx.shotHeight), c = spr[to].target.clone().setY(tall(to) * D.fx.shotHeight), len = a.distanceTo(c), path = shotPath(from, to);
    const sh = { el, draw, k: 0, a, to: c, b: a.clone().lerp(c, 1 - Math.min(D.fx.shotStopM, len / 2) / (len || 1)) };
    Object.assign(el.style, { position: 'fixed', left: 0, top: 0, pointerEvents: 'none' });
    document.body.appendChild(el);
    shots.add(sh); placeShots();
    const v = D.rules.shotSpeed / 1000; // m a ms
    let s = 0, last = performance.now();
    await new Promise(done => {
      const step = now => {
        const slowed = slow && path - s <= slow.dist + 1e-9;
        s = Math.min(path, s + v * (slowed ? slow.rate : 1) * (now - last)); last = now;
        if (slow && !slow.on && (slowed || s === path)) { slow.on = true; slow.start(); }
        sh.k = path > 0 ? s / path : 1;
        if (sh.k < 1) requestAnimationFrame(step); else done();
      };
      requestAnimationFrame(step);
    });
    if (keep) return sh;
    shots.delete(sh); el.remove();
  }
  const pxPerBody = who => Math.abs(toScreen(headOf(who).add(rightBy(BODY.h))).x - toScreen(headOf(who)).x); // 1 sprite width in px
  // Player arrow: tip first.
  function flyArrow(slow = null, keep = false) {
    const el = document.createElement('img'), w = pxPerBody('p') * parts.weapons.bow.scale;
    const tipOff = (parts.arrow.tip[0] / arrowImg.width - 0.5) * w; // keep the tip, not the image centre, on the path
    el.src = arrowImg.src; el.style.width = w + 'px'; el.style.transformOrigin = '50% 50%';
    return fly('p', 'e', slow, keep, el, (x, y, ang) => {
      el.style.transform = `translate(${x - Math.cos(ang) * tipOff - w / 2}px, ${y - Math.sin(ang) * tipOff - el.offsetHeight / 2}px) rotate(${ang}rad)`;
    });
  }
  // A thrown thing (the enemy's hand axe, the player's bomb): spins 2 turns about its centre on the way (provisional).
  const flyAxe = (slow = null, keep = false) => flyThrown(HELD.hatchetThrow, axeImg, 'e', 'p', slow, keep);
  const flyBomb = (slow = null, keep = false) => flyThrown(parts.bombThrow, bombImg, 'p', 'e', slow, keep);
  let curP = null; // the player's action being played: which shot image flies
  const flyWeapon = (slow = null, keep = false) => { // a thrown weapon: as big as it is in the hand
    const img = weaponTex[G[curP] ? curP : weaponFor('p', curP)].image;
    return flyThrown({ scale: img.width / 1024, center: [img.width / 2, img.height / 2] }, img, 'p', 'e', slow, keep);
  };
  const flyHatchet = (slow = null, keep = false) => flyThrown(HELD.hatchetThrow, axeImg, 'p', 'e', slow, keep);
  const flyMine = (...a) => (curP === 'hatchet' ? flyHatchet : curP === 'bomb' ? flyBomb : A[curP].throws || G[curP] ? flyWeapon : flyArrow)(...a);
  function flyThrown(a, img, from, to, slow, keep) {
    const el = document.createElement('img');
    const w = pxPerBody(from) * a.scale, k0 = w / img.width, cx = a.center[0] * k0, cy = a.center[1] * k0;
    el.src = img.src; el.style.width = w + 'px'; el.style.transformOrigin = `${cx}px ${cy}px`;
    let sh = null;
    const p = fly(from, to, slow, keep, el, (x, y, ang, left) => {
      // Flipped when it flies left (head toward the target side). The flip comes last in the transform: as the `scale` property it mirrored the move too.
      el.style.transform = `translate(${x - cx}px, ${y - cy}px) rotate(${(left ? -1 : 1) * (sh ? sh.k : 0) * D.fx.throwHalfTurns * Math.PI}rad)${left ? ' scaleX(-1)' : ''}`;
    }, 'throw');
    for (const x of shots) if (x.el === el) sh = x;
    return p;
  }
  // A dodged shot flies on to its target and past it the same way at the same speed, fading over shotPastM behind it (clash.md v0.23 UX 10).
  // Nothing waits for it.
  function shotPast(sh) {
    const d = sh.to.clone().sub(sh.a), gap = sh.b.distanceTo(sh.to), L = gap + D.fx.shotPastM, T = (L / D.rules.shotSpeed) * 1000, t0 = performance.now();
    sh.a = sh.b; sh.b = sh.to = sh.a.clone().add(d.setLength(L)); sh.k = 0;
    const step = now => {
      sh.k = Math.min(1, (now - t0) / T); sh.el.style.opacity = 1 - Math.max(0, sh.k * L - gap) / D.fx.shotPastM;
      if (sh.k < 1) requestAnimationFrame(step); else { shots.delete(sh); sh.el.remove(); }
    };
    requestAnimationFrame(step);
  }
  // A held shot either goes into its target (hit: it is already touching) or is batted aside (the melee side won the clash, or it was
  // parried: it glances off sideways, 0.3 s). Visual only.
  function endShot(sh, deflect, big) { // big: a shot lost to a melee, batted far and slow enough to read (duel-screen 22-15.6)
    const done = () => { shots.delete(sh); sh.el.remove(); };
    if (!deflect) { done(); return Promise.resolve(); }
    sfx('deflect');
    // It stays in `shots`, so every frame places it over the floor spot where it stopped, whatever the view does, and adds the spin
    // (the `rotate` property turned it about the window's corner, where the img's box sits).
    // Toward the flight's right on the floor, where it lands (rules.js fall, items.md v0.17 3.3).
    const t0 = performance.now(), side = big ? D.fx.batAwayPx : D.fx.glancePx, dur = (big ? D.fx.batAwaySec : D.fx.glanceSec) * 1000, d = sh.to.clone().sub(sh.a), s0 = toScreen(sh.b), s1 = toScreen(sh.b.clone().add(new THREE.Vector3(-d.z, 0, d.x).normalize()));
    const len = Math.hypot(s1.x - s0.x, s1.y - s0.y) || 1, x = (s1.x - s0.x) / len, y = (s1.y - s0.y) / len;
    return new Promise(res => {
      const step = now => {
        const k = Math.min(1, (now - t0) / dur);
        sh.el.style.translate = `${x * side * k}px ${(y * side - D.fx.deflectLiftPx) * k}px`;
        if (big) sh.el.style.scale = 1 + D.fx.batAwayGrow * Math.sin(Math.PI * Math.min(1, k * 2)); // swells as it is hit, then shrinks away
        sh.spin = k * D.fx.deflectSpinDeg; sh.el.style.opacity = 1 - k;
        if (k < 1) requestAnimationFrame(step); else { done(); res(); }
      };
      requestAnimationFrame(step);
    });
  }
  // Takes the throwing pose and lets the shot go (duel.md UX 9): a thrown weapon is held ready first, the bow shoots at once.
  // The flight is the shot's own speed (clash.md 1-1-1): nothing is fitted to a walk or a QTE any more. slow: see fly.
  // landMs: it leaves late enough to touch its target this long from now, the pose held meanwhile, so it never hangs in the air before a clash.
  async function throwShot(who, slow, keep, sec = D.fx.throwReadySec, landMs = 0) {
    const act = who === 'p' ? curP : 'ranged', n = atkPose(act);
    const ready = readyPose(who, n), wait = Math.max(ready !== n ? sec * 1000 : 0, landMs - flightMs(who, who === 'p' ? 'e' : 'p'));
    holdFor(who, act); // ranged against ranged: the second one changes only as its own shot starts
    if (wait > 0) { setPose(who, ready); await sleep(wait); }
    if (who === 'p' && A[act].throws) { // the weapon has left the hand: the other slot's weapon, if it is not on the floor too, else empty (duel.md v0.120 UX 9-8)
      holdOut('p', false); grab(null, A[act].throws);
    }
    setPose(who, n, wait > 0);
    return (who === 'p' ? flyMine : flyAxe)(slow, keep);
  }
  // Thrown weapons on the floor (duel-screen.md v0.46 17-2.5, 17-2.6): the weapon (1.4 times the size in the hand, provisional) and a glowing rim, under the fighters; one that met the
  // wall stands in it. Early in the draw order, so every figure is drawn over it. tag: its place on screen, for Tab.
  const rims = {}, fallen = new Map(), shopTex = {}; // shopTex: a thing laid down from an item slot that has no duel drawing (a potion, a trinket)
  const floorTex = k => weaponTex[k] || shopTex[k];
  const lootKind = t => t.k || R.itemOf(t.key); // what goes into an item slot; null for a worn weapon
  const isAxe = key => !!R.itemOf(key); // a hand axe or a weapon from an item slot on the floor (it goes back to an item slot), not a worn weapon
  function rimTex(k, R0 = 17) { // rims half as thick as before (user request 2026-12-14)
    const id = k + R0;
    if (!rims[id]) {
      const img = floorTex(k).image, c = document.createElement('canvas'), g = c.getContext('2d');
      c.width = img.width + R0 * 2; c.height = img.height + R0 * 2;
      for (let i = 0; i < 24; i++) g.drawImage(img, R0 + R0 * Math.cos(i * Math.PI / 12), R0 + R0 * Math.sin(i * Math.PI / 12));
      g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      rims[id] = new THREE.CanvasTexture(c);
    }
    return rims[id];
  }
  function drawFallen() {
    for (const [t, f] of fallen) if (!st.p.fallen.includes(t)) { scene.remove(f.g); f.tag.remove(); fallen.delete(t); }
    for (const t of st.p.fallen) if (!fallen.has(t)) {
      const k = lootKind(t) || gearAt(t.key), big = weaponTex[k] ? D.fx.fallenWeaponScale : D.fx.fallenItemScale, g = new THREE.Group(), tag = document.createElement('div');
      const part = (tex, order) => {
        const o = new THREE.Mesh(new THREE.PlaneGeometry(tex.image.width * PX * big, tex.image.height * PX * big), new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, depthTest: false, transparent: true, side: THREE.DoubleSide }));
        o.renderOrder = order; g.add(o); return o;
      };
      const rim = part(rimTex(k), 1), thick = part(rimTex(k, 40), 1); part(floorTex(k), 2); thick.visible = false;
      const wall = Math.hypot(t.pos.x, t.pos.z) > st.arena - 0.05;
      g.position.set(t.pos.x, wall ? 0.7 : 0.03, t.pos.z); g.rotation.set(-Math.PI / 2, 0, 0.9);
      scene.add(g);
      tag.className = 'fallen'; tag.dataset.hint = k === 'hatchet' ? G.hatchet.name : t.weapon.name; document.body.appendChild(tag);
      fallen.set(t, { g, rim, thick, tag, wall });
    }
  }
  let arrowShown = false, heldShot = null;
  const lookAt = { p: null, e: null }; // a floor point looked at instead of the opponent: the weapon or axe being picked up
  const floats = new Set(); // the numbers now up: each one's placing, run every frame
  let runOn = false; // the runner won against the shot: it runs on at speed into its hit, no stop and no restart (clash.md v0.11 UX 7)
  // Action icon over each head while a pair runs (assets/icons/<action>.png); null hides it. Visual only.
  const setIcon = (who, act) => {
    const el = $(who === 'p' ? 'iconP' : 'iconE');
    if (act) el.src = iconSrc(act);
    el.classList.toggle('on', !!act);
  };
  // Lunge dashMinM, or far enough to land dashStopM short of the target from the end of its reach (movement.md 6.1).
  function dashAt(who, sec = DASH_SEC) {
    const a = spr[who].cur, b = spr[who === 'p' ? 'e' : 'p'].cur, dir = new THREE.Vector3(b.x - a.x, 0, b.z - a.z);
    const len = dir.length();
    if (len > 1e-3) { const amp = Math.max(D.fx.dashMinM, len - D.fx.dashStopM); spr[who].dash = { dir: dir.normalize(), t: 0, amp, back: amp / st[who].speed, sec }; cam.leadDir.copy(dir); }
  }
  // The lunge out is timed (half of DASH_SEC); the way back is a steady walk at the move speed (movement.md UX 2-1).
  const dashOff = (d, t) => (t < 0.5 ? d.amp * Math.sin(Math.PI * t) : d.amp * (1 - (t - 0.5) * 2));

  const STAGGER_SEC = D.fx.staggerSec; // provisional
  let runCut = null; // whose run the shot just stopped: it reels as that shot hits
  let follows = false; // the clash being played was melee vs melee
  let walkOn = null; // the loser of a melee clash just hit: its step aside and its walk in are drawn as one walk (clash.md v0.17 UX 8)
  let wallTurn = false; // the next wall hit is a clash loser's (duel.md 8-10)
  let clashWon = null; // who won the clash being played, until that winner's hit has landed
  let last = performance.now(), idleClock = 0;
  const roomTop = new THREE.Vector3();
  // The cell's own view (user decision 2026-12-14, 리소스 시안 4): flatter than the duel's, tilt above the floor; far: x the duel's nearest width;
  // look: the point it looks at (m), set by eye so the cell fills the screen. The duel camera keeps CAM_DIR.
  const ROOM_VIEW = { tilt: (D.camera.roomTiltDeg * Math.PI) / 180, far: D.camera.roomFar, lookY: BODY.h / 2, lookZ: 0 };
  // The cell's frame: the figure walks its corners at room.walkSpeed, the view stands
  // still over the cell at the duel camera's tilt and its nearest everyday width (no pull-in: room-screen has none).
  function roomFrame(dt) {
    if (camera.view && camera.view.enabled) camera.clearViewOffset(); // the duel's view-area shift (8-1-0) is not the room's
    lightClosed(); walkStep(dt);
    cam.yaw = 0;
    const d = camWidth(0) * ROOM_VIEW.far;
    camera.position.set(0, ROOM_VIEW.lookY + Math.sin(ROOM_VIEW.tilt) * d, ROOM_VIEW.lookZ + Math.cos(ROOM_VIEW.tilt) * d); camera.lookAt(0, ROOM_VIEW.lookY, ROOM_VIEW.lookZ);
    if (markLeft > 0) { markLeft -= dt; clickMark.material.opacity = Math.max(0, markLeft / MARK_SEC); }
    clickMark.visible = markLeft > 0;
    rDot.style.display = run.unslotted && rc.zone === 'menu' ? '' : 'none';
    if (run.unslotted) { const q = toScreen(roomTop.copy(SPOTS[1].top)); rDot.style.left = q.x + 'px'; rDot.style.top = q.y + 'px'; }
    if (breath) { breath.visible = breathOn; if (breathOn) breath.material.opacity = 0.18 + 0.22 * (0.5 - 0.5 * Math.cos((performance.now() / 2000) * 2 * Math.PI)); }
    const look = !!$('looks') && rc.zone === 'menu'; // Tab: every place's tag (room-screen 10-1.4)
    for (const p of SPOTS) {
      const on = rc.zone === 'menu' && rHover === p;
      const shown = !!(on || (look && !p.arrow) || (p.arrow && breathOn && rc.zone === 'menu')); // !!: toggle('on', undefined) flips it every frame // the arrow only while pointed at (10-2.4-1), or always before the first duel (4-2)
      const idle = !p.arrow && !on && rc.zone === 'menu'; // not pointed at: no tag, the rim slowly brightens and dims (room-screen 15-4, 2 s as the duel spot)
      p.halo.visible = on || idle; if (p.hm) p.hm.opacity = on ? 1 : 0.15 + 0.55 * (0.5 - 0.5 * Math.cos((performance.now() / 2000) * 2 * Math.PI));
      p.tag.classList.toggle('on', shown);
      if (!shown) continue;
      let q = toScreen(roomTop.copy(p.top)), under = q.y - p.tag.offsetHeight < 6; // would leave the screen: under the thing instead
      if (under) q = toScreen(roomTop.copy(p.low));
      p.tag.style.left = q.x + 'px'; p.tag.style.top = q.y + 'px'; p.tag.style.transform = under ? 'translate(-50%, 0)' : '';
    }
  }
  function walkStep(dt) {
    const s = spr.p;
    if (roomWalk.length) {
      let step = walkSpeed * dt;
      while (step > 0 && roomWalk.length) {
        const t = roomWalk[0], d = Math.hypot(t.x - s.cur.x, t.z - s.cur.z);
        if (d > 1e-3) lookAt.p = new THREE.Vector3(s.cur.x + ((t.x - s.cur.x) / d) * 2, 0, s.cur.z + ((t.z - s.cur.z) / d) * 2); // faces the way it walks
        if (d <= step) { s.cur.set(t.x, 0, t.z); roomWalk.shift(); step -= d; } else { s.cur.x += ((t.x - s.cur.x) * step) / d; s.cur.z += ((t.z - s.cur.z) * step) / d; step = 0; }
      }
      s.t = roomWalk.length ? 0 : 1; // the walk's two drawings swap only while it moves
      if (!roomWalk.length) setPose('p', 'idle');
    }
    if (roomOn) { // the cell: stepping into the light opens the bracket at once; back at the start the keys and mouse answer again (room-screen v0.80 10-3.3)
      const lit = lightAt(s.cur.x, s.cur.z);
      if (lit && !inLight && !rBack && rc.zone === 'menu') { fromLight = true; rc = { zone: 'menu', m: 2 }; enterBody(); }
      inLight = lit;
      if (rBack && !roomWalk.length) rBack = false;
    }
    s.from.copy(s.cur); s.target.copy(s.cur); s.g.position.copy(s.cur);
  }
  renderer.setAnimationLoop(() => {
    const now = performance.now(); // game time: no time passes while paused
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (cam.freeze > 0) { cam.freeze -= dt; dt = 0; } // hit stop: figures, slides and the view all hold (duel.md v0.74 8-2-4)
    if (!cam.stop) idleClock += dt; // the two-drawing poses hold with everything else
    dustStep(dt);
    const fw = camFwd(), near = s => -(s.cur.x * fw.x + s.cur.z * fw.z); // how far toward the camera a figure stands
    for (const s of Object.values(spr)) {
      s.t = Math.min(1, s.t + dt / s.dur);
      s.cur.lerpVectors(s.from, s.target, s.ramp ? R.walkAt(s.t * s.dur, s.dur, s.ramp[0], s.ramp[1]) : 1 - (1 - s.t) * (1 - s.t)); // steady walk, or ease-out slide
      s.g.position.copy(s.cur);
      if (s.dash) { // melee strike: lunge toward the target and back
        s.dash.t += s.dash.t < 0.5 ? dt / s.dash.sec : (dt * 0.5) / s.dash.back;
        if (s.dash.t >= 1) s.dash = null;
        else s.g.position.addScaledVector(s.dash.dir, dashOff(s.dash, s.dash.t));
      }
      if (s.bump) { // clash bounce (clash.md v0.4 UX 3): out at once, back over clashBumpSec; drawn only
        s.bump.t += dt / D.fx.clashBumpSec;
        if (s.bump.t >= 1) s.bump = null; else s.g.position.addScaledVector(s.bump.dir, D.fx.clashBump * (1 - s.bump.t));
      }
      s.ghosts.forEach((gh, i) => { // where the dash was a moment ago, fading
        const t = s.dash ? s.dash.t - (i + 1) * D.fx.ghostStep : -1;
        gh.visible = t > 0;
        if (!gh.visible) return;
        gh.position.copy(s.cur).addScaledVector(s.dash.dir, dashOff(s.dash, t));
        gh.quaternion.copy(camera.quaternion); gh.scale.x = s.body.scale.x; gh.renderOrder = 9 + near(s);
        if (gh.material.map !== s.mat.map) { gh.material.map = s.mat.map; gh.material.needsUpdate = true; }
        orderHeld(gh, s);
      });
      s.lines.visible = !!s.dash && s.dash.t < 0.5; // speed lines trail the way out
      if (s.lines.visible) {
        // Behind the dasher, facing the camera, turned so the image's +x is the dash's direction on screen.
        s.lines.position.copy(s.g.position).addScaledVector(s.dash.dir, -1.05 * s.size).setY(0.8 * s.size);
        tmpV.copy(s.dash.dir).applyQuaternion(tmpQ.copy(camera.quaternion).invert());
        s.lines.quaternion.copy(camera.quaternion).multiply(tmpQ.setFromAxisAngle(zAxis, Math.atan2(tmpV.y, tmpV.x)));
      }
      s.body.quaternion.copy(camera.quaternion); // billboard toward the camera
      if (s.stagger > 0) { s.stagger -= dt; const k = Math.max(0, s.stagger / STAGGER_SEC); s.body.rotateZ(D.fx.staggerTilt * k * Math.sin((1 - k) * D.fx.staggerHalfSwings * Math.PI) * (s.flip ? 1 : -1)); } // reels, a run cut short (clash.md v0.21 UX 13)
      if (s === spr.e) { // felled: tips over onto its back, the head away from the player, and lies there (user request 2026-12-16)
        downAt = felled ? Math.min(1, downAt + dt / DOWN.sec) : 0;
        const k = downAt * downAt, to = s.flip ? 1 : -1; // faster as it goes down
        s.body.position.set(-to * DOWN.back * s.size * k, DOWN.up * s.size * k, 0).applyQuaternion(camera.quaternion); s.body.rotateZ((-to * k * Math.PI) / 2);
      }
      s.body.renderOrder = s === spr.e && felled ? 0.5 : 10 + near(s); // nearer to the camera draws last, at any view angle; a felled foe under the coins, the weapons and the player
      s.flash = Math.max(0, s.flash - dt * D.fx.hitFlashRate);
      s.mat.color.copy(s.base).lerp(white, s.flash);
      for (const m of Object.values(s.body.userData)) m.material.color.copy(s.mat.color);
      orderHeld(s.body, s);
    }
    for (const [t, f] of fallen) {
      if (loot) { f.rim.visible = !loot.ending && !!lootKind(t); f.thick.visible = f.rim.visible; f.g.scale.setScalar(f.rim.visible ? D.loot.fallenGrow : 1); } // a worn weapon thrown lies there like the rest (duel.md v0.194 7.5-3); none in the ending; the rest bigger and thick-rimmed, for the wide view (stage-screens.md 1-3.2)
      f.g.visible = !roomOn; // the last duel's weapons stay in the arena, not the cell
      f.thick.material.color = f.rim.material.color.setHex(0xf4b81e).lerp(tmpC.setHex(0xfff8d0), 0.5 + 0.5 * Math.sin(now / (D.fx.fallenPulseSec * 1000))); // it glows
      if (f.wall) { f.g.quaternion.copy(camera.quaternion); f.g.rotateZ(0.9); }
      const s = toScreen(f.g.position); f.tag.style.left = s.x + 'px'; f.tag.style.top = s.y + 'px';
      if (t === floorNote) { const n = $('floorHint'); n.style.left = s.x + 'px'; n.style.top = s.y - uiPx(24) + 'px'; }
    }
    placeHeads(dt);
    // Look toward the target: the opponent, or the thing walked to and picked up meanwhile (duel.md v0.119 UX 8-8-3-1).
    // Left/right keeps the current side near the vertical (dead zone) so it never flickers.
    const ps = toScreen(spr.p.g.position), es = toScreen(spr.e.g.position);
    for (const [k, me, op0] of [['p', ps, es], ['e', es, ps]]) {
      const op = lookAt[k] ? toScreen(lookAt[k]) : op0;
      const s = spr[k], dx = op.x - me.x, dy = op.y - me.y, len = Math.hypot(dx, dy) || 1;
      // Opponent inside the 90-degree cone straight up the screen -> back view ('b'), anywhere else -> front ('') (user decision 2026-12-10). No side view.
      const up = (Math.atan2(Math.abs(dx), -dy) * 180) / Math.PI; // 0 = straight up, 180 = straight down
      const pant = k === 'e' && s.pose === 'idle' && resting(); // a hit or a push shows its own pose; a time stop holds idleClock (duel-screen.md 22-36.7)
      s.body.scale.y = pant ? 1 + D.fx.pantRise * (0.5 - 0.5 * Math.cos((idleClock / D.fx.pantSec) * 2 * Math.PI)) : 1;
      if (k === 'e' && felled) { showPose(k); continue; } // it no longer turns to the player
      s.view = up <= D.fx.backViewDeg ? 'b' : '';
      if (dx / len < -FACE_DEAD) s.flip = true; else if (dx / len > FACE_DEAD) s.flip = false;
      s.body.scale.x = s.flip ? -1 : 1;
      if (pant) s.alt = false; // one drawing, heaving
      else if (s.pose === 'idle') s.alt = Math.floor((idleClock + (k === 'e' ? D.fx.idleOffsetSec : 0)) / D.fx.idleSwapSec) % 2 === 1;
      else if (s.pose === 'move' && s.t < 1 && dt && !cam.stop) s.alt = Math.floor((now - s.poseAt) / 1000 / D.fx.moveSwapSec) % 2 === 1; // only while the body moves
      showPose(k);
    }
    { // only while the player chooses; the turn's start draws the enemy whole again (8-8-2)
      const mat = spr.e.mat, see = !!st && !roomOn && !busy && !st.over && enemyCovers();
      const want = see ? D.fx.coverOpacity : 1;
      if (mat.opacity !== want) {
        for (const x of [mat, ...Object.values(spr.e.body.userData).map(m => m.material)]) {
          x.opacity = want;
          x.alphaTest = 0.5 * x.opacity; x.needsUpdate = true; // the cut-out edge stays where it was
        }
      }
    }
    scene.children.forEach(c => c.isLine && c.computeLineDistances());
    // A turn under way waits while a QTE holds the view, and goes on from there after it (no jump to where its clock got to).
    if (cam.hold) cam.heldAt ??= performance.now();
    else if (cam.heldAt != null) { const d = performance.now() - cam.heldAt; if (cam.ht) cam.ht.at += d; if (cam.tw) cam.tw.at += d; cam.heldAt = null; }
    if (!roomOn) coinFrame(now);
    scene.background.setHex(hall.visible ? 0 : 0x030204); // the corridor's own dark is black: no edge over its far end
    if (roomOn) roomFrame(dt);
    else if (loot) { lootFrame(dt); turnBoards(); lookEyes(); castShadows(); glowFrame(now); }
    else if (losing) { loseFrame(dt); turnBoards(); lookEyes(); castShadows(); glowFrame(now); }
    else if (prep) { prepFrame(dt, now); turnBoards(); lookEyes(); castShadows(); glowFrame(now); }
    else if (!cam.hold) { // a running QTE keeps the view still, no exceptions (duel.md v0.82 8-2-3, 8-9)
      if (cam.back > 0) { // ease the player's pan and zoom away over returnSec (UX 8-5, 8-6)
        const f = Math.min(1, dt / cam.back);
        cam.pan.multiplyScalar(1 - f); cam.zoom += (1 - cam.zoom) * f; cam.back -= dt;
      }
      // The automatic view is set at two moments only (duel.md 8-1-0-5): the duel's start and each return to picking after the turn's clashes
      // and actions. While picking it stays as set (the player's pan and zoom go on top, the wheel double-click eases back to it); from the turn
      // start on it follows every frame as before (step 2 of the camera work).
      const pick = picking();
      if (pick !== cam.wasPick) { cam.wasPick = pick; cam.set = null; }
      // Set once the fighters have stopped sliding and the view has stopped turning; until then the view follows as during the turn.
      const settled = [spr.p, spr.e].every(x => x.cur.distanceTo(x.target) < 1e-3 && !x.dash) && Math.abs(cam.goal - cam.yaw) < 0.2 && !cam.close && !cam.out;
      if (pick && !cam.set && settled) camSetNow();
      const man = pick ? cam.set : null, want = (man ? tmpV.set(man.x, 0, man.z) : tmpV.set((spr.p.cur.x + spr.e.cur.x) / 2, 0, (spr.p.cur.z + spr.e.cur.z) / 2)).add(cam.pan);
      // Pickup preview (duel.md 8-1-3): while a pickup card is pointed at, the centre goes to its thing over pickPeekSec, and back.
      const pk = peekThing(), goal = pk ? peekV.set(pk.pos.x - want.x, 0, pk.pos.z - want.z) : peekV.set(0, 0, 0);
      cam.peek.lerp(goal, 1 - Math.exp((-3 * dt) / D.camera.pickPeekSec)); want.add(cam.peek);
      // The arena limit is for the player's own pan only (UX 8-4); the automatic view shows the midpoint even beside the wall (duel.md v0.59 8-1).
      if (cam.pan.lengthSq() > 0) boxClamp(want, peekV.set((spr.p.cur.x + spr.e.cur.x) / 2, 0, (spr.p.cur.z + spr.e.cur.z) / 2));
      // Fitted round the fighters, not the panned or peeked centre: looking about does not change the width. While picking the width and shift
      // are the ones set (8-1-0-5); minD last, so fitBox below has the margin's box.
      const va = man ? null : viewArea(), minD0 = man ? 0 : fitD(va, 0) * Math.min(1, cam.zoom), wantD0 = (cam.baseD = man ? man.d : fitD(va, D.camera.fitMargin)) * cam.zoom; // baseD: the wheel's zoom is limited from it
      // The width's goals ease, so a wheel zoom or the cards closing at turn start never steps the distance in one frame (duel.md v0.137 8-8-5-3).
      const k = 1 - Math.exp(-dt * D.camera.zoomEaseRate);
      cam.wd = cam.wd == null ? wantD0 : cam.wd + (wantD0 - cam.wd) * k; cam.md = cam.md == null ? minD0 : cam.md + (minD0 - cam.md) * k;
      const wantD = cam.wd, minD = cam.md;
      if (man) camera.setViewOffset(innerWidth, innerHeight, man.ox, man.oy, innerWidth, innerHeight);
      // No lag: the midpoint stays at the screen centre (duel.md v0.59 8-1); only the width eases. The one exception is a long push (8-1-2).
      if (cam.lag > 0) { cam.c.lerp(want, 1 - Math.exp(-dt / D.camera.pushLagSec)); cam.lag -= dt; } else cam.c.copy(want);
      // Dash lead (8-1-1): the centre runs ahead of a melee dash and comes back once it is over.
      if (spr.p.dash || spr.e.dash) { cam.lead.lerp(tmpV.copy(cam.leadDir).multiplyScalar(D.camera.dashLead), 1 - Math.exp(-dt / D.camera.dashLeadInSec)); cam.leadBack = D.camera.dashLeadBackSec; }
      else if (cam.leadBack > 0) { cam.lead.multiplyScalar(1 - Math.min(1, dt / cam.leadBack)); cam.leadBack -= dt; }
      // Look at the midpoint at half body height, so the two figures (not their feet) sit at the screen centre.
      // One motion turns the view for all of it (duel.md 8-8-5): fast at first and slowing to the end, never a slow start, there (within 2%)
      // after its time; a new goal is taken up from the angle the view has. Not during a QTE: this block is skipped.
      {
        const C = D.camera;
        const tw = cam.tw;
        if (tw) { // a scene change: angle and pull on one eased curve (8-11)
          const t = Math.min(1, (performance.now() - tw.at) / tw.ms), q = R.turnEase(t, C);
          cam.yaw = tw.y0 + (tw.y1 - tw.y0) * q; cam.evp = tw.p0 + (tw.p1 - tw.p0) * q;
          if (t >= 1) cam.tw = null;
        } else { // a hit turn (8-10): from the angle shown to the goal on the same curve (8-8-5-1-1), in a time by the degrees left to turn (v0.144)
          if (!cam.ht && Math.abs(cam.goal - cam.yaw) > 0.01) cam.ht = { at: performance.now(), y0: cam.yaw, y1: cam.goal, ms: R.hitTurnSecOf(cam.goal - cam.yaw, C) * 1000 };
          if (cam.ht) { const t = (performance.now() - cam.ht.at) / cam.ht.ms; cam.yaw = cam.ht.y0 + (cam.ht.y1 - cam.ht.y0) * R.turnEase(t, C); if (t >= 1) cam.ht = null; }
        }
        // After the scene change the pull is let go over eventBackSec, kept on the blow that fells the enemy (8-11-2).
        if (cam.ev && !cam.ev.keep && !cam.tw && performance.now() >= cam.ev.until) cam.ev = null;
        if (!cam.ev) cam.evp *= Math.exp((-dt * 4) / C.eventBackSec);
      }
      if (cam.close) { // moving in, then held
        const c = cam.close, t = easeOut(Math.min(1, (c.t += dt) / D.camera.closeInSec));
        // No nearer than closeMinWidth of floor across the screen at the fighters (v0.148 8-2-1-3); never further out than the everyday view.
        const minW = D.camera.closeMinWidth / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
        cam.d = c.fromD + (Math.min(wantD, Math.max(wantD * (1 - D.camera.closePull), minW)) - c.fromD) * t;
      } else if (cam.out) { // only the width goes back
        const o = cam.out, t = easeOut(Math.min(1, (o.t += dt) / D.camera.closeOutSec));
        cam.d = o.fromD + (wantD - o.fromD) * t;
        if (t >= 1) cam.out = null;
      } else cam.d = wantD; // already eased above
      const eye = camLook.copy(cam.c).add(cam.lead).setY(BODY.h / 2), f = camFwd(), flat = Math.hypot(CAM_DIR.x, CAM_DIR.z);
      if (cam.shake > 0) { // damage landed: two fading swings along the way the one hit is pushed (8-2-3). No randomness: main.js has one random source, for the rules.
        const left = cam.shake / cam.shakeLen, a = cam.shakeAmp * left * Math.sin((1 - left) * D.camera.shakeHalfSwings * Math.PI);
        eye.x += cam.shakeDir.x * a; eye.z += cam.shakeDir.z * a;
        cam.shake -= dt;
      }
      let d = Math.min(cam.d, wantD * (1 - cam.evp)); // with a close-up, whichever is nearer (8-11)
      cam.shownD = Math.max(d, minD);
      if (cam.punch) { // hit punch (8-2-3): quickly nearer, then let go
        const t = (cam.punch.t += dt), cfg = D.camera;
        d *= 1 - cfg.punch * (t < cfg.punchInSec ? t / cfg.punchInSec : Math.max(0, 1 - (t - cfg.punchInSec) / cfg.punchOutSec));
        if (t >= cfg.punchInSec + cfg.punchOutSec) cam.punch = null;
      }
      d = Math.max(d, minD); // no pull brings a fighter out of the view area (8-1-0-2); the player's own zoom may
      if (!man) camShift(va, d); // centred at the distance shown, pulls included
      { // the picture shift eases too, so it never steps in one frame (duel.md v0.137 8-8-5-3); the duel's first frame takes it as it is
        const v = camera.view, k2 = cam.vo ? 1 - Math.exp(-dt / D.camera.shiftEaseSec) : 1;
        cam.vo = cam.vo || { x: v.offsetX, y: v.offsetY };
        cam.vo.x += (v.offsetX - cam.vo.x) * k2; cam.vo.y += (v.offsetY - cam.vo.y) * k2;
        camera.setViewOffset(v.fullWidth, v.fullHeight, cam.vo.x, cam.vo.y, v.width, v.height);
      }
      camera.position.set(eye.x - f.x * flat * d, eye.y + CAM_DIR.y * d, eye.z - f.z * flat * d);
      camera.lookAt(eye);
    turnBoards(); lookEyes(); castShadows(); glowFrame(now);
    }
    if ($('qte').classList.contains('on')) placeQte(); // it stays beside the one hit while the figures still move in (22-25.7)
    camera.updateMatrixWorld(); cutHoles(dt);
    renderer.render(scene, camera);
    placeShots();
    floats.forEach(f => f());
  });

  function floater(who, text, color, big, fin, { html, cls, dy = 0 } = {}) {
    const el = document.createElement('div');
    el.className = 'floater' + (big ? ' big' : '') + (fin ? ' fin' : '') + (cls ? ' ' + cls : '');
    if (html) el.innerHTML = html; else el.textContent = text;
    el.style.color = color;
    // Right by the top of the one hit's head (22-25.8), on the side away from its icon and die row, never in the portrait band at the top
    // (22-25.5). It stays by that head, where the figure is drawn, while the view or the figure moves.
    const side = headSpot(who).side < 0 ? 1 : -1; // chosen once: it does not jump across the head as the view turns
    const place = () => {
      // beside the head, at its height (as headSpot's beside-the-head place); it rises from there as it fades
      const top = spr[who].g.position.clone().setY(tall(who) * 0.85), s = toScreen(top), half = Math.abs(toScreen(top.add(rightBy(tall(who) / 2))).x - s.x) * 0.6;
      const w = el.offsetWidth, h = el.offsetHeight, band = $('ports').getBoundingClientRect().bottom;
      el.style.left = Math.max(w / 2 + 8, Math.min(innerWidth - w / 2 - 8, s.x + side * (half * 0.5 + w / 2))) + 'px'; // its near edge at the head's edge (half is the body's)
      el.style.top = Math.max(band + h / 2 + uiPx(44), s.y) + dy + 'px'; // 44: it rises 40px as it fades (rise)
    };
    $('floaters').appendChild(el); place(); floats.add(place); // placed once in the page: its height counts
    setTimeout(() => { el.remove(); floats.delete(place); }, D.fx.floaterSec * 1000);
  }

  // A keep roll's or a save's result beside the one who rolled (duel-screen v2.03 22-39): kept or saved, a quiet dark band with the roll's icon;
  // failed, red words with what it cost in grey brackets, right under the damage number when there is one. The die itself is not shown, the log has it.
  const dmgAt = { p: 0, e: 0 };
  function rollTag(who, ok, name, word, icon, why) {
    if (ok) return floater(who, '', '', false, false, { cls: 'rr ok', html: `<img src="${icon}" alt="">${name} <b>${word}</b>` });
    const under = performance.now() - dmgAt[who] < D.fx.floaterSec * 1000; // under the number still up
    floater(who, '', '', false, false, { cls: 'rr bad', html: `${name} ${word}${why ? `<i>(${why})</i>` : ''}`, dy: under ? uiPx(36) : 0 });
  }
  // Place a small popup next to a fighter (side: -1 left, +1 right), clamped to the window.
  // The side of the player away from the enemy (+1 right, -1 left). The QTE window goes there (UX 12-2.2), and so does the player's
  // clash die - over the head, while the QTE window starts below head height, so the two never meet.
  const farSide = () => (toScreen(headOf('p')).x > toScreen(headOf('e')).x ? 1 : -1);
  const dieSide = { p: 1, e: -1 };

  // Slides a popup up or down off the fixed boards.
  function clearBoards(el) {
    for (const id of ['pPanel', 'ePanel', 'keys', 'order']) {
      const m = el.getBoundingClientRect(), r = $(id).getBoundingClientRect();
      if (m.left < r.right && r.left < m.right && m.top < r.bottom && r.top < m.bottom) el.style.top = Math.max(8, r.top > innerHeight / 2 ? r.top - m.height - 8 : r.bottom + 8) + 'px';
    }
  }

  // ---------- state + HUD ----------
  let st, eActs, picks, busy, revealed = false, mode = 'A', itemAt = []; // itemAt: the item slots picked from, in pick order (items.md 1.5)
  const buffOn = { p: false, e: false }; // this pair's action of that side is a buff (set at its slot)

  function log(html, cls) {
    const d = document.createElement('div');
    if (cls) d.className = cls;
    d.innerHTML = html;
    $('logBody').appendChild(d);
    $('logBody').scrollTop = 1e9;
  }
  // Reason line (UX 8): the one line the folded log board shows, in 'who, what, why' order. It stays until the next one or the turn's end,
  // and goes into the log with the same wording. Never shown over heads or beside damage numbers.
  function why(text) { if (text) log(text, 'why'); } // the reason goes into the log only: not on the duel screen (22-11.9)
  function foldLog(fold) {
    $('logBody').classList.toggle('folded', fold);
    $('logBtn').innerHTML = `기록<span class="v">${fold ? '›' : '⌄'}</span>`; // name left, value right (22-25.12)
    $('logBtn').setAttribute('aria-expanded', !fold);
    $('logBody').scrollTop = 1e9;
  }

  // Description board (UX 9-2): name, cost, AP, range, effect summary. Shown while a list row or a revealed enemy action is pointed at or focused.
  // Skill summaries: the wording of duel-screen.md v0.35 9-2.7, numbers from data.js.
  const STAT = { str: '힘', dex: '민첩', con: '건강', int: '지능' };
  const dmg = a => `피해 ${A[a].damage.dice}d${A[a].damage.sides}+${STAT[A[a].damage.stat]}`;
  // Expected damage (duel-screen 22-26), '3~10', and its dice in the same place while Ctrl is held. f: whose; none = the run's build in the room.
  const striker = f => (f && f === st.p ? R.heldAfter(f, picks) : f || builtP()); // 강타 goes by what is in hand after my picks (prototype-duel 9)
  const rangeOf = (a, f) => R.damageRange(f && (f === st.p || f === st.e) ? st : { turn: 1 }, isStrike(a) ? striker(f) : f || builtP(), a);
  const weaponRange = t => R.damageRange({ turn: 1 }, { ...builtP(), [G[t.k].type]: R.weaponOf(t) }, G[t.k].type);
  const rangeSpan = r => `${r.min}~${r.max}`, swap = (range, dice) => (range === dice ? range : `<span class="rf"><span class="dmgR">${range}</span><span class="dmgF">${dice}</span></span>`);
  const statNow = (s, v) => `${STAT[s]}(${v < 0 ? '−' + -v : v})`, diceOf = d => `${d.dice}d${d.sides}`;
  // What a blow's damage is made of (22-38.4-0, 4-1): [what, range, dice], its own first; the stat goes with it, last in the formula.
  function partsOf(r) {
    const { lo, hi } = r, span = (a, b) => (a === b ? `${a}` : `${a}~${b}`);
    return [['base', span(lo.dice + lo.mod, hi.dice + hi.mod), diceOf(r)], hi.fire && ['fire', span(lo.fire, hi.fire), diceOf(r.fire)], hi.coat && ['oil', span(lo.coat, hi.coat), diceOf(r.coat)],
      hi.bonus && ['rage', `${hi.bonus}`, `${hi.bonus}`], hi.con && ['pauldron', `${hi.con}`, Array(r.guardCon).fill(statNow('con', hi.con / r.guardCon)).join(' + ')]].filter(Boolean);
  }
  const formula = r => [...partsOf(r).map(p => p[2]), r.stat && statNow(r.stat, r.hi.mod)].filter(Boolean).join(' + ');
  const dmgHtml = r => swap(rangeSpan(r), formula(r));
  // Good for the player green, bad red, on the numbers only (22-38.18). me: whose effect it is, the player's or the enemy's.
  const pro = (t, me = true) => `<span class="${me ? 'up' : 'down'}">${t}</span>`, bad = (t, me = true) => pro(t, !me);
  const im = src => `<img class="inl" src="${src}" alt="">`, HG = im('assets/ui/duel_hourglass.png');
  const FLAME = '<img class="inl" src="assets/icons/dark/fire.png" alt="">'; // the fire damage icon (리소스, user approval 2026-12-18, duel-screen 22-38.4-1)
  const MORE = '<svg class="dmore" viewBox="0 0 18 8" fill="currentColor"><circle cx="2.5" cy="4" r="2.2"/><circle cx="9" cy="4" r="2.2"/><circle cx="15.5" cy="4" r="2.2"/></svg>';
  // The lines under the sum when something is added to it (4-1). From the 4th on they keep their room and show while Ctrl is held.
  function dmgSub(r, me, pic, own) {
    const ps = partsOf(r); if (ps.length < 2) return '';
    const look = { base: [pic, own], fire: [FLAME, '화염 피해'], oil: [im('assets/icons/status/oil.png'), A.oil.label], rage: [im('assets/icons/status/rage.png'), A.rage.label], pauldron: [im('assets/shop/item_pauldron.png'), G.pauldron.name] };
    const rows = ps.map(([k, range, dice]) => { const n = swap(range, k === 'base' && r.stat ? `${dice} + ${statNow(r.stat, r.hi.mod)}` : dice);
      return `<div${k === 'fire' ? ' class="fire"' : ''}>${look[k].join(' ')} ${k === 'base' || k === 'fire' ? n : pro(n, me)}`; });
    if (r.cut) rows.push(`<div>${im('assets/shop/item_gloves.png')} ${G.gloves.name} ${bad(`−${Math.round(r.cut * 100)}%`, me)}`);
    return `<div class="dsub">${rows.map((x, i) => x + (i === 3 ? MORE : '') + '</div>').join('')}</div>`;
  }
  // [main line, its lines under it]
  const dmgCore = (r, me, pic, own, label = '피해') => [`<small>${label}</small> ${dmgHtml(r)}`, dmgSub(r, me, pic, own)];
  const strikesOf = (f, key) => R.weaponActions(A[key].parent || key).filter(a => R.armedFor(striker(f), a)); // in weapon slot order (22-30.2)
  const SHOVED = () => `힘 대결에서 이기면 적이 밀침에 걸려 ${D.rules.shoveMin}m 밀려난다. 힘이 적보다 1 높을 때마다 ${D.rules.shovePerStr}m 더 밀려난다(최대 ${D.rules.shoveMax}m). 벽에 부딪히면 벽 피해 1d${D.rules.wallDamageDie}.`;
  // Whole sentences: the reward cards, the reason line and the log. The boards have their own short lines (BOARD).
  const EFFECT = {
    smash: () => `${dmg('smash')}. 이 공격의 합 보정 −${-A.smash.clashMod}.`,
    charge: () => `${dmg('charge')}. 다가간 ${A.charge.dashDamage.per}m마다 피해 +1(최대 +${A.charge.dashDamage.max}). 상대가 회피하면 같은 방향으로 ${A.charge.overrun}m 더 돌진한다.`,
    rake: () => `공격 후 ${A.rake.retreat}m 물러난다.`,
    rage: () => `${A.rage.turns}턴 동안 근접 피해 +${A.rage.damageBonus}. 집중 효과라 맞으면 끝날 수 있다.`,
    bash: () => `${dmg('bash')}. ${SHOVED()}`,
    // Section clear actions (prototype-duel 9).
    strike: () => `장착한 근접 무기로 친다. 피해 주사위 ${A.strike.extraDice}개 더, 이 행동의 합 보정 −${-A.strike.clashMod}.`,
    headbutt: () => `${dmg('headbutt')}. 맞은 적이 ${STAT[R.saveOf(A.headbutt).stat]} 내성에 실패하면 다음 턴 모든 합에 불리 보정.`,
  };
  // Description boards (duel-screen 22-38, skill kc-tooltip): name, kind, how long, a rule, what it does, then the band.
  // The terms: only these words are gold and underlined. What every action shares (합, 행동 코스트, AP) has no card (11, 14); 합 보정 has one now (22-40.6).
  const saveBases = [...new Set(Object.values(A).map(R.saveOf).filter(Boolean).map(s => s.base))];
  const TERM = {
    '유리 보정': { rows: () => [['합을 겨룰 때 1d20을 두 번 굴려 높은 쪽을 쓴다.']] }, '불리 보정': { rows: () => [['합을 겨룰 때 1d20을 두 번 굴려 낮은 쪽을 쓴다.']] },
    집중: { rows: () => [['집중 효과는 한 번에 하나만 유지할 수 있다.'], ['다른 집중 효과를 쓰면 이전 효과가 끝난다.'], ['피해를 받은 경우', '1d20을 굴려 건강 수치를 더한다.', `합계가 받은 피해의 절반(최소 ${D.rules.holdMinTarget}) 이상이면 집중을 유지한다.`]] },
    밀침: { rows: () => [['공격에 맞은 쪽이 뒤로 밀려난다.'], ['벽에 부딪힌 경우', `벽 피해 1d${D.rules.wallDamageDie}`]] },
    출혈: { rows: x => [['턴 종료 시', `피해 ${pro(diceOf(x?.bleed || A.rend.bleed))}`, '출혈 피해는 방어하거나 회피할 수 없다.']] }, // only the enemy gets it
    탈진: { turn: '결투 종료까지', big: () => `합 보정 ${bad(sgn(A.awaken.exhaust.clashBonus))}`, rows: () => [] },
    '수비 난이도': { rows: () => [['수비 난이도가 낮을수록 바늘이 천천히 돈다.']] }, // 22-38.14
    // 22-38.14 (2026-12-20, duel-screen v2.33 22-40.6): the two areas show the ring with their colour's span.
    '합 보정': { rows: () => [['합을 겨룰 때 1d20 결과에 더하는 수치다.']] },
    '방어 영역': { pic: () => ringPic('#6cc055', 110), rows: () => [['초록색 영역에 바늘을 멈추면 받는 피해가 줄어든다.'], [`방어를 고를 때마다 영역이 ${D.qte.defendCells}칸씩 넓어지고 받는 피해가 더 줄어든다.`]] },
    '회피 영역': { pic: () => ringPic('#f4c22e', 50), rows: () => [['노란색 영역에 바늘을 멈추면 피해를 받지 않는다.'], [`회피를 고를 때마다 영역이 ${D.qte.evadeCells}칸씩 넓어진다.`]] },
    내성: { rows: x => [['해로운 효과를 막기 위한 판정이다.'], ['공격받은 쪽은 1d20을 굴려 내성과 같은 이름의 능력치를 더한다.'], [`목표치 = ${R.saveOf(x || {})?.base ?? (saveBases.length === 1 ? saveBases[0] : '기본 목표치')} + 공격자의 힘`], ['합계가 목표치 이상이면 효과를 막는다.']] },
  };
  // The QTE ring, dark, with one span of `deg` in `col` at its top right (a picture for the area cards).
  function ringPic(col, deg) {
    const r = 15, at = d => [20 + r * Math.sin((d * Math.PI) / 180), 20 - r * Math.cos((d * Math.PI) / 180)].map(v => v.toFixed(2)).join(' '), a0 = 30, a1 = a0 + deg;
    return `<svg class="tring" viewBox="0 0 40 40"><circle cx="20" cy="20" r="${r}" fill="none" stroke="#3a2114" stroke-width="7"/><circle cx="20" cy="20" r="${r}" fill="none" stroke="#8a6e52" stroke-width="4"/><path d="M ${at(a0)} A ${r} ${r} 0 ${deg > 180 ? 1 : 0} 1 ${at(a1)}" fill="none" stroke="${col}" stroke-width="6"/></svg>`;
  }
  const TERM_RE = new RegExp(`(?<!정신 )(?:${Object.keys(TERM).join('|')})`, 'g');
  const deco = html => html.split(/(<[^>]+>)/).map(s => s.startsWith('<') ? s : s.replace(TERM_RE, m => `<span class="term">${m}</span>`)).join('');
  // Rows are [text] or [cond, text, ...]: '[cond]' and what then, along a thin line (5).
  const rowsHtml = (rows, f = deco) => rows.map(([a, ...then]) => !then.length ? `<div>${f(a)}</div>` : `<div class="dif"><div class="meta">[${f(a)}]</div><div class="dthen">${then.map(x => `<div>${f(x)}</div>`).join('')}</div></div>`).join('');
  const termCard = (k, id) => { const { turn, big, rows, pic } = TERM[k]; return `<div class="tcard">${pic ? pic() : ''}<b>${k}</b>${turn ? `<div class="dline">${HG} ${turn}</div>` : ''}<div class="deff">${big ? `<div class="tbig">${big()}</div>` : ''}${rowsHtml(rows(A[id]), x => x)}</div></div>`; };
  // One side of the compare board, which keeps its older look (22-38): name, kind, lines, the equipment action. low: a trinket's bad lines, under its good ones.
  const card = ({ name, kind, core = [], mid = [], low = [], props = [] }) => `<div class="tg"><b>${name}</b><div class="meta">${kind}</div></div><div class="tg">` +
    deco([...core.map(c => `<div class="tcore">${c}</div>`), ...mid.map(c => `<div class="tprop">${c}</div>`), ...low.map(c => `<div class="tcore">${c}</div>`), ...props.map(p => `<div class="tprop">${p}</div>`)].join('')) + '</div>';
  const inlIc = k => `<img class="inl" src="${iconDir()}${k}.png" alt="">`, statIc = k => inlIc('stat_' + k);
  // The band's right side: melee or ranged, the stats of the clash, and for melee its reach (22-38.1).
  const bandOf = (far, stats, x) => [`${inlIc(far ? 'ranged' : 'melee')} ${far ? '원거리' : '근접'}`, ...stats.map(s => `${statIc(s)} ${STAT[s]}`), ...(far ? [] : [`${inlIc('reach')} ${x.range[1]}m`])];
  const COIN = '<i class="coin cost"></i>', GEM = '<i class="gem"></i>', CONC = `${inlIc('focus')} 집중`;
  const rolled = d => swap(`${d.dice + (d.add || 0)}~${d.dice * d.sides + (d.add || 0)}`, diceOf(d) + (d.add ? ` + ${d.add}` : '')); // the dice while Ctrl is held
  const healOf = a => [`<small>회복</small> ${rolled(A[a].heal)}`], dashOf = (a, me) => ['접근 시', `${A[a].dashDamage.per}m마다 피해 ${pro('+1', me)} (최대 +${A[a].dashDamage.max})`];
  const shoveRow = () => [`${statIc('str')} 힘 대결 승리 시`, '밀침'], backOf = a => [`공격 후 ${A[a].retreat}m 물러난다.`];
  const guardCutRow = (g, me) => ['방어 성공 시', `받는 피해 ${pro(`−${Math.round(g.guardCut * 100)}%p`, me)}`];
  // 22-38.9 and 10. core: the big lines, rows: the others. me: the player's own; its numbers are coloured by who gains. foe: what it calls the other side (14-4).
  const BOARD = {
    defend: { kind: '수비', core: () => [`<small>방어 영역</small> ${pro(`+${D.qte.defendCells}`)}`], rows: () => // the cut with as many as are picked now (9-1)
      [['방어 성공 시', `받는 피해 ${pro(`−${Math.min(100, Math.round((1 - D.qte.damage.guard) * 100) + Math.max(1, picks.filter(a => a === 'defend').length) * D.qte.defendCut)}%`)}`]] },
    evade: { kind: '수비', core: () => [`<small>회피 영역</small> ${pro(`+${D.qte.evadeCells}`)}`], rows: () => [['회피 성공 시', '받는 피해 없음']] },
    hatchet: { kind: '투척 무기' },
  };
  const saveLabel = a => STAT[R.saveOf(a).stat] + ' 내성 실패 시';
  const saveResult = a => a.bleed ? `출혈 ${HG} ${a.bleed.turns}턴` : a.daze ? '다음 턴 모든 합에 불리 보정' : `밀침 ${a.save.push}m`;
  for (const [key, x] of Object.entries(A)) {
    const { control, status } = x, sv = R.saveOf(x);
    if (x.heal) BOARD[key] = { kind: x.item ? '포션' : '치유', core: () => healOf(key) };
    if (x.apGain) BOARD[key] = { kind: '포션', core: () => [`${GEM} ${pro(sgn(x.apGain))}`] };
    if (status) {
      const b = BOARD[key] = { kind: x.coat ? '무기 강화' : x.item ? '포션' : '강화', conc: D.statuses[status].concentration };
      if (x.coat) b.rows = me => [['근접 무기 사용 시', `피해 ${pro('+' + rolled(x.coat), me)}`]];
      else b.core = me => [
        x.clashBonus && `합 보정 ${pro(sgn(x.clashBonus), me)}`,
        x.damageBonus && `근접 피해 ${pro(sgn(x.damageBonus), me)}`,
        x.costAdd && `매 턴 ${COIN} ${pro(sgn(x.costAdd), me)}`,
        D.statuses[status].advantage === 'ranged' && '원거리 공격 시 합에 유리 보정',
      ].filter(Boolean);
      if (x.exhaust) b.rows = () => [['효과 종료 시', '탈진']];
    }
    if (x.kind === 'attack' && (sv || x.shoves || x.dashDamage || x.clashMod || x.vsDefense || x.retreat || x.overrun)) {
      BOARD[key] = { kind: x.item === 'thrown' ? '투척 아이템' : undefined, rows: (me, foe) => [
        x.shoves && shoveRow(),
        x.dashDamage && dashOf(key, me),
        x.overrun && [`${foe} 회피 시`, `같은 방향으로 ${x.overrun}m 더 돌진한다.`],
        x.clashMod && [`합 보정 ${pro(sgn(x.clashMod), x.clashMod > 0 ? me : !me)}`],
        x.vsDefense && [`이번 턴에 ${me ? '적이' : '상대가'} 방어나 회피를 고른 경우`, `피해 ${pro(`${x.vsDefense}배`, me)}`],
        sv && [`${statIc(sv.stat)} ${saveLabel(x)}`, saveResult(x)],
        x.retreat && backOf(key),
      ].filter(Boolean) };
    }
    if (status === 'aim') EFFECT[key] = () => `${x.turns === 2 ? '이번 턴과 다음 턴' : x.turns + '턴 동안'} 원거리 공격의 합 유리 보정.`;
    if (x.heal) EFFECT[key] = () => `체력 ${diceOf(x.heal)}${x.heal.add ? ' + ' + x.heal.add : ''} 회복.`;
    if (!control) continue;
    const { force, spendAll } = control;
    const name = A[force].label + (force === 'melee' || force === 'ranged' ? ' 공격' : '');
    const text = spendAll ? `적은 다음 턴에 ${name}만 한다.` : `적은 다음 턴에 ${name}만 한 번 한다.`;
    BOARD[key] = { kind: '방해', rows: () => [[text]] };
    EFFECT[key] = () => spendAll ? `적은 다음 턴에 행동 코스트를 모두 ${name}에 쓴다.` : text;
  }
  const damageHtml = (a, f) => { const r = rangeOf(a, f); return r && dmgHtml(r); };
  // core: lines, or [line, the lines under it]. act: a gear's equipment action, its icon and name only; its own board opens beside this one while Ctrl is held (21). No cost: no band.
  const board = ({ name, kind, pic, cond = [], core = [], rows = [], src, act, effect, cost, right = [] }) => `<div class="dr"${effect ? ` data-effect="${effect}"` : ''}${act ? ` data-act="${act}"` : ''}><div class="dpic">${pic}</div><div class="dhead"><b>${name}</b><div class="meta">${kind}</div>` +
    (cond.length ? `<div class="dline">${cond.map(c => `<span>${deco(c)}</span>`).join('')}</div>` : '') + '</div>' +
    (core.length || rows.length ? '<div class="deff">' + core.map(c => [].concat(c)).map(([c, sub = '']) => `<div class="tcore">${deco(c)}</div>${sub}`).join('') + rowsHtml(rows) + (src ? `<div class="dsrc">출처: ${src}</div>` : '') + '</div>' : '') +
    (act ? `<div class="deff"><div class="meta">장비 행동</div><div>${inl(act)} ${A[act].label}</div></div>` : '') +
    (cost ? `<div class="dcost"><span class="dline">${COIN.repeat(cost.cost) && `<span>${COIN.repeat(cost.cost)}</span>`}${cost.ap ? `<span>${GEM.repeat(cost.ap)}</span>` : ''}</span><span class="dline">${right.map(x => `<span>${x}</span>`).join('')}</span></div>` : '') + '</div>';
  // one: 강타 with that weapon only, a row of its list; without it, the hotbar cell's for all of them. keep: said beside the kind. src: the gear an action comes from.
  const enemyActionName = a => a === 'melee' || a === 'ranged' ? st.e[a]?.name || A[a].label : A[a].label;
  const tipHtml = (a, f, { one, keep = '', src, srcPic } = {}) => {
    const pic = `<span class="act">${icon(a)}</span>` + (srcPic ? `<span class="spic">${srcPic}</span>` : ''); // srcPic: its gear's picture on the icon's corner (room-screen 15-5)
    if (a === 'throw') return board({ name: '투척', kind: '공격', pic, rows: [[throwMenu().length ? '장착한 무기나 투척 아이템을 던진다.' : '던질 것이 없다.']], cost: A.throw_melee }); // 22-37.8
    if (a === 'pickup' || A[a].picks) return board({ name: a === 'pickup' ? '줍기' : nameOf(a), kind: '기본 행동', pic, rows: [['줍기를 먼저 고른 경우', '주운 무기를 이번 턴에 바로 쓸 수 있다.']], cost: A.pickup_melee });
    const x = A[a], mine = !!f && f !== st?.e, hands = isStrike(a) ? (one ? [a] : strikesOf(f, a)) : [], w = f?.[x.weapon], b = BOARD[a] || {};
    const atk = x.kind === 'attack', far = x.type === 'ranged' || x.item === 'thrown' || !!x.throws, own = x.weapon && !isStrike(a) && a !== 'rake', worn = mine && own && !w?.fist && gearAt(x.weapon);
    const rolls = hands.length ? [...new Set(hands.map(s => striker(f)[A[s].weapon].rollStat || x.rollStat))] : [(w && w.rollStat) || x.rollStat].filter(Boolean);
    const thing = x.throws ? gearAt(x.throws) : worn || (x.item && a), foeDef = !mine && isDef(a), rows = !foeDef && b.rows ? b.rows(mine, mine ? '적' : '상대') : []; // the enemy's defend and evade go by other rules
    if (mine && isStrike(a) && !hands.length) rows.push(['사용할 수 있는 근접 무기가 없다.']); // 22-30.6
    if (worn && G[worn]?.guardCut) rows.push(guardCutRow(G[worn], mine));
    const armed = own || x.throws || a === 'hatchet', dmgOf = (s, label) => { const r = rangeOf(s, f); return r && dmgCore(r, mine, armed ? inlIc(x.type === 'ranged' && own ? 'ranged' : 'melee') : inl(A[a].parent || a), armed ? '무기 피해' : '기본 피해', label); };
    const dmgs = !atk ? [] : hands.length ? hands.map(s => dmgOf(s, hands.length > 1 ? striker(f)[A[s].weapon].name + ' 피해' : undefined)) : isStrike(a) ? [] : [dmgOf(a)].filter(Boolean);
    const name = mine ? (one || !isStrike(a) ? nameOf(a) : x.label) : enemyActionName(a);
    return board({ name, kind: (b.kind || (own ? '무기 공격' : '공격')) + keep, pic: thing && shopPic(thing) || pic,
      cond: [...(isDef(a) ? ['이번 턴'] : x.turns ? [`${x.turns}턴`] : []).map(s => `${HG} ${s}`), ...(b.conc ? [CONC] : []), ...(isDef(a) && !foeDef ? ['중첩 가능'] : [])],
      core: foeDef ? [] : b.core ? b.core(mine) : dmgs, rows, src, effect: a, cost: x, right: atk ? bandOf(far, rolls, x) : x.perDuel ? [`결투당 ${x.perDuel}번`] : [] });
  };
  // Lines whose dice do not fit keep the range while Ctrl is held too (22-38.4-1, 22-37.12).
  const fitDice = els => els.forEach(l => { if (l.scrollWidth > l.clientWidth + 1) l.querySelectorAll('.rf').forEach(x => { x.outerHTML = x.firstChild.innerHTML; }); });
  // place: 'bar' = right over a hotbar cell, above the resource line too (18-4.1); otherwise next to the element (under it, or over it in the
  // lower half of the window). Kept inside the window, still over its element (18-4.3).
  function showTip(html, el, place, hint) {
    const t = $('tip'); clearTimeout(tipOff); tipKeep = false; $('tipTerms').classList.remove('one');
    t.innerHTML = html; t.at = el;
    t.classList.toggle('hint', !!hint);
    t.classList.add('on'); fitDice(t.querySelectorAll('.tcore'));
    const r = el.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight;
    let y = place === 'bar' ? Math.min(r.top, $('pAp').getBoundingClientRect().top) - h - 8 : r.top > innerHeight / 2 ? r.top - h - 8 : r.bottom + 8;
    if (place === 'bar' || el.closest('#pAp')) {
      const note = document.querySelector('#hallHint.on, #hint.on.pick, #hint.on.go');
      if (note) y = Math.min(y, note.getBoundingClientRect().top - h - 8);
    }
    t.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    t.style.top = Math.max(8, Math.min(innerHeight - h - 8, y)) + 'px';
    t.place = place; if (place === 'bar') clearKeys();
    termBoard();
  }
  // A board kept inside the window: pushed in from any edge it would cross (duel-screen 22-23.1).
  const keepIn = el => { const r = el.getBoundingClientRect();
    el.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, r.left)) + 'px'; el.style.top = Math.max(8, Math.min(innerHeight - r.height - 8, r.top)) + 'px'; };
  // What Ctrl shows beside the board: a gear's equipment action (21), then a card for each term in both, tops level, about 6px apart (12);
  // on its left side when the right has no room. It goes with the board.
  function termBoard() {
    const t = $('tip'), b = $('tipTerms');
    const full = t.classList.contains('on') && !t.classList.contains('hint'), act = full && t.querySelector(':scope > .dr')?.dataset.act;
    b.innerHTML = act ? `<div>${tipHtml(act, builtP())}</div>` : '';
    const ks = full ? [...new Set([t, b].flatMap(x => [...x.querySelectorAll('.term')]).map(e => e.textContent))] : [];
    // 'Ctrl 상세' on the board's top right edge, only with something to see; the board makes room for it (22-38.13).
    t.querySelector('.dchip')?.remove();
    if (full && (act || ks.length || t.querySelector('.dmgF'))) {
      t.insertAdjacentHTML('beforeend', '<div class="dchip"><kbd>Ctrl</kbd>상세</div>');
      const h = t.lastChild.offsetHeight, y = t.getBoundingClientRect().top, a = t.at.getBoundingClientRect();
      t.style.top = Math.max(8 + h, y >= a.bottom && y - h < a.bottom ? a.bottom + h + 2 : y) + 'px';
    }
    b.classList.toggle('on', !!act || ks.length > 0); if (!act && !ks.length) return;
    b.insertAdjacentHTML('beforeend', ks.map(k => termCard(k, act || t.querySelector('.dr')?.dataset.effect)).join('')); fitDice(b.querySelectorAll('.tcore'));
    const r = t.getBoundingClientRect(), top = Math.max(8, Math.min(r.top, r.bottom - b.offsetHeight)); // longer than the board: it grows upward (22-38.12)
    // Beside a list's board: past the board, else on the list's other side, else over or under the board, never on the list (22-37.10).
    const q = t.at.closest('.rpop')?.getBoundingClientRect();
    if (q) {
      const w = b.offsetWidth, h = b.offsetHeight, far = r.left > q.left, fits = x => x >= 8 && x + w <= innerWidth - 8;
      const x = [far ? r.right + 6 : r.left - 6 - w, far ? q.left - 6 - w : q.right + 6].find(fits);
      b.style.left = (x ?? r.left) + 'px'; b.style.top = (x != null ? top : r.top - 6 - h >= 8 ? r.top - 6 - h : r.bottom + 6) + 'px';
      return keepIn(b);
    }
    const w = b.offsetWidth, right = r.right + 6 + w <= innerWidth - 8;
    b.style.left = (right ? r.right + 6 : r.left - 6 - w) + 'px'; b.style.top = top + 'px';
    const cmp = t.querySelector('.rcmp'), a = t.at.getBoundingClientRect();
    if (!right && (cmp || t.at.matches('#endRes .rcell'))) { const h = b.offsetHeight; b.style.left = (cmp && a.left + a.right < r.left + r.right ? r.right - w : r.left) + 'px'; b.style.top = (r.bottom + 6 + h <= innerHeight - 8 ? r.bottom + 6 : r.top - 6 - h) + 'px'; } // under or over the board, never on the cell
    keepIn(b);
  }
  new MutationObserver(() => { if (!$('tip').classList.contains('on')) $('tipTerms').classList.remove('on'); }).observe($('tip'), { attributes: true, attributeFilter: ['class'] });
  function clearKeys() { // a hotbar tip is never over the key guide (22-1.4, 22-5): above it when they would meet
    const t = $('tip'), a = t.getBoundingClientRect(), k = $('keys').getBoundingClientRect();
    if (k.width && a.left < k.right && k.left < a.right && a.top < k.bottom && k.top < a.bottom) t.style.top = Math.max(8, k.top - t.offsetHeight - 8) + 'px';
  }
  // The gear window's stat icons: a small box with the name only, no icon (room-screen 15-3), by one listener for whatever row is drawn.
  const statAt = e => e.target.closest?.('.lstat span[data-stat]');
  addEventListener('mouseover', e => { const sp = statAt(e); if (sp && !sp.contains(e.relatedTarget)) showTip(`<b>${STAT[sp.dataset.stat]}</b>`, sp, 'near', true); });
  addEventListener('mouseout', e => { const sp = statAt(e); if (sp && !sp.contains(e.relatedTarget)) $('tip').classList.remove('on'); });
  function hover(el, show) {
    el.onmouseenter = el.onfocus = show;
    el.onmouseleave = el.onblur = tipLeave;
  }
  // An underlined word opens its own card without Ctrl (duel-screen v2.33 22-40.6): the board waits a moment after its element is left,
  // so the pointer can reach a word on it, and stays while a word is pointed at. shortcut: 150 ms by eye, a sheet value if tuned.
  function tipLeave() { clearTimeout(tipOff); tipOff = setTimeout(() => { if (!tipKeep) $('tip').classList.remove('on'); }, 150); }
  const termAt = e => e.target.closest?.('#tip .term');
  addEventListener('mouseover', e => {
    const w = termAt(e); if (!w || !TERM[w.textContent]) return;
    tipKeep = true; clearTimeout(tipOff);
    const b = $('tipTerms'), r = $('tip').getBoundingClientRect(); b.innerHTML = termCard(w.textContent, w.closest('.dr')?.dataset.effect); b.classList.add('on', 'one');
    const wd = b.offsetWidth; b.style.left = (r.right + 6 + wd <= innerWidth - 8 ? r.right + 6 : r.left - 6 - wd) + 'px'; b.style.top = w.getBoundingClientRect().top + 'px'; keepIn(b);
  });
  addEventListener('mouseout', e => { const w = termAt(e); if (!w || w.contains(e.relatedTarget)) return; tipKeep = false; $('tipTerms').classList.remove('on', 'one'); tipLeave(); });
  const tipOn = (el, a, f, place) => hover(el, () => showTip(tipHtml(a, f), el, place));
  // Wordless elements name themselves when pointed at or focused (UX 10-7).
  const hintOn = (el, text, more) => { if (el.tabIndex < 0) el.tabIndex = 0; el.dataset.hint = text; hover(el, () => showTip(more ? `${text}<small class="hint2">${more}</small>` : text, el, 'near', true)); }; // data-hint: what Tab shows (14-5); more: a second line for the mouse only
  // An enemy skill's effect goes to the reason line when it is used (UX 9-2.6): first sentence only, to fit the line.
  const enemySkillWhy = a => why(`적 ${A[a].label}${EFFECT[a] ? ' — ' + EFFECT[a]().split('. ')[0] : ''}`);

  const icon = a => `<img src="${iconSrc(a)}" alt="">`;
  // Intent icons (UX 10-4, 10-7): attacks use their action icon; defense and skill have their own, falling back to an action icon until the file exists.
  const intentIcon = a => (A[a].intent === 'attack' ? icon(a)
    : `<img src="${iconDir()}intent_${A[a].intent}.png" alt="" onerror="this.onerror=null;this.src='${iconSrc(A[a].intent === 'defense' ? 'defend' : 'focus')}'">`);
  const showTurn = () => { $('turnInfo').innerHTML = `<b>${st.turn}</b>`; /* the number only (22-19.1) */ }; // distance is shown between the fighters only (UX 7.2)

  // ---------- status icons (duel-screen.md v0.60 19-3) ----------
  // The concentration buff first in its fixed place, ringed; then plain buffs, then weakenings. left: turns left, this one counting.
  function statusesOf(f) {
    const t = st.turn, out = [], left = u => u - t + 1;
    if (st.over) return out; // all gone once the duel is decided (19-3.10)
    const conc = R.concentrationOf(f, t);
    if (conc) out.push({ k: conc, left: left(f[D.statuses[conc].until]), conc: true, source: f.effectSources?.[conc] });
    if (f.exhausted) out.push({ k: 'exhaust', left: '' }); // 각성 over: in the place it had (19-3.5); to the duel's end, no turns to count
    if (R.active(f, 'oil', t)) out.push({ k: 'oil', left: left(f.coatUntil), source: f.effectSources?.oil });
    if (f.bleed > 0) out.push({ k: 'bleed', left: f.bleed, source: f.bleedSource });
    return out;
  }
  const STATUS = { // 22-38.20
    focus: { ...BOARD.focus, name: A.focus.label }, awaken: { ...BOARD.awaken, name: '각성', kind: '강화' }, rage: { ...BOARD.rage, name: A.rage.label }, oil: { ...BOARD.oil, name: A.oil.label, kind: '강화' },
    exhaust: { name: '탈진', kind: '약화', core: me => [`합 보정 ${bad(sgn(A.awaken.exhaust.clashBonus), me)}`] },
    bleed: { name: '출혈', kind: '약화', rows: (me, k) => [['턴 종료 시', `피해 ${bad(rolled(A[k || 'rend'].bleed), me)}`]] },
  };
  // Every status: 리소스's approved silhouette, frameless and already coloured (duel-screen 22-25 10-1, 10-2). The hotbar keeps its icons.
  const statusIcon = k => `<img src="assets/icons/status/${k}.png" alt="">`;
  // 10-3: when the enemy's statuses with their names do not fit its board's one row, every name goes and only icons and turns stay.
  const fitStatusRow = () => { const c = $('eInfo'); c.classList.remove('compact'); if (c.scrollWidth > c.clientWidth + 1) c.classList.add('compact'); };
  const statusTip = (s, me) => { const d = STATUS[s.k], effect = s.k !== 'bleed' && BOARD[s.source] || d; return board({ name: d.name, kind: d.kind, pic: statusIcon(s.k), cond: [`${HG} ${s.left ? `${s.left}턴 남음` : '결투 종료까지'}`, ...(s.conc ? [CONC] : [])], core: effect.core?.(me), rows: effect.rows?.(me, s.source) }); };
  // The enemy board (19-2): only while the enemy's body or the board itself is pointed at, or Tab is held.
  const eLook = { body: false, port: false, tab: false, pin: false }; // pointed at: the enemy, its portrait; its board: while Tab is held, or kept by a press (19-2.2)
  const eBoard = () => { if ($('ePanel').classList.toggle('on', !roomOn && !!st && (eLook.tab || eLook.pin))) fitStatusRow(); };
  // A key is an interaction with something else, so the kept board goes (19-2.2); Tab only shows. Here, ahead of the menu's and the prompts' own capture.
  addEventListener('keydown', e => { if (eLook.pin && !['Tab', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight'].includes(e.code)) { eLook.pin = false; eBoard(); } }, true);
  const eRay = new THREE.Raycaster(), eNdc = new THREE.Vector2(), alphaOf = new WeakMap();
  const shownIn = (o, top) => { for (; o && o !== top; o = o.parent) if (!o.visible) return false; return true; };
  function drawnAt(mesh, uv) { // is the picture opaque there (alpha read once per image)
    const m = mesh.material && mesh.material.map, im = m && m.image;
    if (!im || !uv) return !!mesh.material;
    let a = alphaOf.get(im);
    if (!a) { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); a = { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data }; alphaOf.set(im, a); }
    const p = m.transformUv(uv.clone()), px = Math.min(a.w - 1, Math.floor(p.x * a.w)), py = Math.min(a.h - 1, Math.floor(p.y * a.h));
    return a.d[(py * a.w + px) * 4 + 3] > 24;
  }
  function overEnemy(x, y) {
    if (!st || roomOn || !spr.e) return false;
    // The whole drawing, weapon and the shadow under the feet included (22-25.11-1): a drawn pixel of the figure, or its shadow.
    eNdc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1); eRay.setFromCamera(eNdc, camera);
    return eRay.intersectObject(spr.e.g, true).some(h => shownIn(h.object, spr.e.g) && (h.object.geometry.type === 'CircleGeometry' || drawnAt(h.object, h.uv)));
  }

  let pHpWas = null;
  function hud() {
    if (pHpWas !== null && st.p.hp < pHpWas) { // hit: the orb flashes white for 80 ms and shakes (2026-12-13 user decision)
      const orb = $('pPanel').querySelector('.bar'), whole = $('pPanel').querySelector('.body'); // the ring shakes with it
      orb.classList.add('hit'); whole.classList.remove('shake'); void whole.offsetWidth; whole.classList.add('shake');
      setTimeout(() => orb.classList.remove('hit'), D.fx.orbFlashSec * 1000); setTimeout(() => whole.classList.remove('shake'), D.fx.orbShakeSec * 1000);
    }
    pHpWas = st.p.hp;
    for (const k of ['p', 'e']) {
      const f = st[k];
      $(k + 'HpBar').style[k === 'p' ? 'height' : 'width'] = (100 * f.hp) / f.maxHp + '%'; // the player's orb fills upward (22-11.2)
      const pk = k === 'p' ? 'P' : 'E', pi = $('port' + pk).firstChild, pct = (100 * Math.max(0, f.hp)) / f.maxHp;
      if (pct < +(pi.dataset.hp ?? 100)) { pi.style.setProperty('--top', pct + '%'); pi.classList.remove('hit'); void pi.offsetWidth; pi.classList.add('hit'); } // its fill's top edge flashes white (22-40.3)
      pi.dataset.hp = pct; pi.style.setProperty('--hp', pct + '%'); $('port' + pk).classList.toggle('dead', f.hp <= 0); // the background fills by hp (22-13.12); dark at 0 (22-12.3)
      $(k + 'Hp').textContent = `${f.hp} / ${f.maxHp}`;
      // The player's resources are drawn by renderPicker; the enemy board has none: name, hp, statuses (19-2.3 v0.82).
      // Status icons (19-3): the player's in a row under the hp bar, the enemy's a row each on its board; pointing at one shows its board.
      const ss = statusesOf(f), row = $('tip').classList.contains('on') && $('tip').at.parentNode === $(k + 'Info') ? $('tip').at.dataset.k : null; // the status whose board is up
      if (k === 'e') ss.sort((a, b) => !!b.conc - !!a.conc); // the enemy's in one row across, the concentration buff first (22-25.10)
      $(k + 'Info').innerHTML = ss.map(s => k === 'p' ? `<span class="st">${statusIcon(s.k)}${s.left && `<sub>${s.left}</sub>`}</span>`
        : `<div class="srow"><span class="st">${statusIcon(s.k)}</span><em class="nm">${STATUS[s.k].name}</em><b>${s.left}</b></div>`).join('');
      [...$(k + 'Info').children].forEach((el, i) => { el.dataset.k = ss[i].k; el.dataset.hint = `${STATUS[ss[i].k].name} ${ss[i].left}`.trim(); hover(el, () => showTip(statusTip(ss[i], k === 'p'), el, 'near')); el.onmousemove = () => { if (!$('tip').classList.contains('on')) el.onmouseenter(); }; }); // a turn's steps hide the board: the next move on the row brings it back
      if (row) { if (k === 'e') eBoard(); const el = [...$(k + 'Info').children].find(x => x.dataset.k === row); if (el) el.onmouseenter(); else $('tip').classList.remove('on'); } // the row was drawn anew under the mouse
      if (k === 'p') hintOn($('pPanel'), ['str', 'dex', 'con', 'int'].map(x => `${STAT[x]} ${f.stats[x]}`).join(', ')); // the enemy's stats are not shown (19-2.7)
    }
    showTurn(); eBoard();
    $('modeBtn').innerHTML = `공개 방식<span class="v">‹ ${mode} ›</span>`;
    renderPicker();
  }

  // ---------- sound (duel-screen.md v0.33 15) ----------
  // Short tones made in code, no files; they only back up what the screen shows. A good result for the player is high, a bad one low; menu
  // sounds are quieter than fight sounds. Every pitch, length and loudness here is a test value. Each tone: [start s, Hz, length s, wave,
  // loudness, Hz to slide to]. `major` ones (a hit, a QTE result) stay clear when sounds pile up: the others play quieter right after one.
  const SFX = {
    move:    { n: 0, t: [] }, // the cursor moves silently: no file read, no tone (user choice 2026-12-18; move_0.ogg kept)
    ok:      { n: 1, t: [[0, 880, 0.06, 'triangle', 0.06]] },
    cancel:  { n: 1, t: [[0, 330, 0.07, 'triangle', 0.06]] },
    deny:    { n: 1, t: [[0, 140, 0.12, 'sawtooth', 0.05]] },
    go:      { n: 1, t: [[0, 523, 0.09, 'triangle', 0.08], [0.08, 784, 0.16, 'triangle', 0.08]] },
    clashWin:  { n: 5, t: [[0, 784, 0.12, 'triangle', 0.12]] },
    clashLose: { n: 5, t: [[0, 262, 0.14, 'triangle', 0.12]] },
    clashTie:  { n: 1, t: [[0, 523, 0.24, 'triangle', 0.12]] }, // a drawn clash: the same sound, longer (user 2026-12-18)
    natGood: { n: 1, t: [[0, 784, 0.07, 'triangle', 0.12], [0.07, 1175, 0.2, 'triangle', 0.14]] },
    natBad:  { n: 1, t: [[0, 262, 0.07, 'triangle', 0.12], [0.07, 147, 0.24, 'triangle', 0.14]] },
    hit:     { n: 5, major: true, t: [[0, 110, 0.09, 'square', 0.18, 70]] },
    hitBig:  { n: 5, major: true, t: [[0, 100, 0.22, 'square', 0.26, 50], [0, 200, 0.08, 'sawtooth', 0.12]] },
    block:   { n: 5, t: [[0, 180, 0.1, 'triangle', 0.14, 150]] },
    dodge:   { n: 4, t: [[0, 1200, 0.06, 'sine', 0.08, 1700]] },
    shoot:   { n: 4, t: [[0, 900, 0.12, 'sine', 0.08, 400]] },
    throw:   { n: 1, t: [[0, 700, 0.14, 'sine', 0.08, 300]] },
    deflect: { n: 1, t: [[0, 1500, 0.08, 'square', 0.06, 900]] }, // a shot batted or parried aside
    attackAxe: { n: 1, t: [[0, 300, 0.12, 'sawtooth', 0.05, 150]] }, // an axe or hatchet swung in melee
    attackSword: { n: 1, t: [[0, 1800, 0.1, 'sine', 0.05, 900]] }, // a sword, greatsword, rapier, flame sword or dagger swung in melee
    shove:   { n: 5, major: true, t: [[0, 95, 0.2, 'triangle', 0.24, 50]] }, // shoved away: in place of the plain hit (duel.md 8-2-6)
    wall:    { n: 5, major: true, t: [[0, 70, 0.26, 'sawtooth', 0.24, 45]] },
    tick:    { n: 1, t: [[0, 1400, 0.03, 'triangle', 0.05]] }, // the last seconds of collecting
    qteWarn: { n: 1, t: [[0, 988, 0.05, 'square', 0.07], [0.09, 988, 0.05, 'square', 0.07]] },
    qteEvade: { n: 1, major: true, t: [[0, 1047, 0.16, 'triangle', 0.16]] },
    qteGuard: { n: 1, major: true, t: [[0, 659, 0.16, 'triangle', 0.16]] },
    qteMiss:  { n: 1, major: true, t: [[0, 196, 0.2, 'triangle', 0.16]] },
    potion:  { n: 1, t: [[0, 440, 0.3, 'sine', 0.12, 880]] },
    coin:    { n: 2, t: [[0, 1319, 0.05, 'square', 0.05], [0.05, 1760, 0.12, 'square', 0.05]] }, // buy and sell (room-screen feedback 8)
    buff:    { n: 1, t: [[0, 660, 0.12, 'sine', 0.1, 990]] },
    win:     { n: 1, major: true, t: [[0, 523, 0.1, 'triangle', 0.14], [0.1, 659, 0.1, 'triangle', 0.14], [0.2, 784, 0.1, 'triangle', 0.14], [0.3, 1047, 0.25, 'triangle', 0.14]] },
    crowdCheer: { n: 1, t: [] }, // once: the first turn and the foe's fall (stage-screens.md v0.27 7)
    crowdHall:  { n: 1, t: [] }, // the crowd's murmur, looped by crowd(): no tone stands in for these
    crowdArena: { n: 1, t: [] },
    lose:    { n: 1, major: true, t: [[0, 392, 0.12, 'triangle', 0.14], [0.12, 330, 0.12, 'triangle', 0.14], [0.24, 262, 0.12, 'triangle', 0.14], [0.36, 196, 0.3, 'triangle', 0.14]] },
  };
  // Every sound from files (user request 2026-12-12, resource session: CC0 sounds mixed, assets/sfx/LICENSE_sources.txt): `n` files assets/sfx/<name>_<i>.ogg, taken in turn
  // (not at random: rng is the duel's, kept for ?seed=).
  // Until they are read, or if they cannot be, the tone plays instead.
  const SFX_FILE_VOL = D.music.sfxFileVol; // test value: the files are much louder than the tones
  for (const [name, s] of Object.entries(SFX)) for (let i = 0; i < (s.n || 0); i++) (async () => {
    try { (s.bufs ||= []).push(await new OfflineAudioContext(2, 1, 44100).decodeAudioData(await (await fetch(`assets/sfx/${name}_${i}.ogg`)).arrayBuffer())); }
    catch (e) { console.warn(`효과음을 못 읽음: ${name}_${i}.ogg`, e); }
  })();
  let sndOn = true, ac = null, majorAt = -1; // on from the start; the choice lasts across duels (15-4)
  const sfxAt = {};
  // quiet: this one is not the main sound of its moment, or a number, its own loudness. Never waited for: playback runs on its own (15-1.4).
  function sfx(name, quiet) {
    const now = performance.now(), AC = window.AudioContext || window.webkitAudioContext, s = SFX[name];
    if (!sndOn || now - (sfxAt[name] || -1e9) < D.music.sfxRepeatSec * 1000) return; // the same sound twice in one moment is one sound
    sfxAt[name] = now;
    if (window.__sfx) window.__sfx.push(name); // a test may ask which sounds were asked for
    if (!AC) return;
    try {
      ac = ac || new AC();
      if (ac.state === 'suspended') ac.resume(); // browsers hold sound until the first key or click (15-4.6)
      const k = typeof quiet === 'number' ? quiet : quiet || (!s.major && now - majorAt < D.music.duckSec * 1000) ? D.music.duckVol : 1; // piled up: the major one stays clear (15-3.1)
      if (s.major && !quiet) majorAt = now;
      if (s.bufs?.length) {
        const src = ac.createBufferSource(), g = ac.createGain();
        src.buffer = s.bufs[s.at = ((s.at || 0) + 1) % s.bufs.length]; g.gain.value = SFX_FILE_VOL * k;
        src.connect(g).connect(ac.destination); src.start();
        if (name === 'crowdCheer') cheerOn = { src, g }; // the cell fades it out (stage-screens.md v0.28 7-4)
        return;
      }
      for (const [at, hz, len, wave, vol, to] of s.t) {
        const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + at;
        o.type = wave; o.frequency.setValueAtTime(hz, t0);
        if (to) o.frequency.linearRampToValueAtTime(to, t0 + len);
        g.gain.setValueAtTime(vol * k, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
        o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + len + 0.02);
      }
    } catch (e) { /* no sound device: the duel goes on without */ }
  }
  // Duel music (15-5). songFor: the grade whose song should be playing now, so one that finishes loading late still starts. A song that
  // cannot be read leaves the duel silent. Switched off (music.off) it is not read at all: the public build has no song file (publish.js).
  let songFor = null, song = null, musicOut = null;
  const songs = {};
  if (!D.music.off) Object.entries(D.music.songs).forEach(async ([grade, m]) => {
    try {
      const b = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(await (await fetch(m.file)).arrayBuffer());
      const r = b.sampleRate, n = Math.round(D.music.overlapSec * r), a = Math.round(m.startSec * r), z = Math.round(m.endSec * r);
      // Mix the start into the last second once, then loop from just after it: no gap and no timers.
      for (let c = 0; c < b.numberOfChannels; c++) {
        const d = b.getChannelData(c);
        for (let i = 0; i < n; i++) { const k = (i / n) * Math.PI / 2; d[z - n + i] = d[z - n + i] * Math.cos(k) + d[a + i] * Math.sin(k); }
      }
      songs[grade] = { b, at: a / r, from: (a + n) / r, to: z / r };
      if (songFor === grade) playSong(grade);
    } catch (e) { console.warn('음악을 못 읽음: ' + m.file, e); }
  });
  function playSong(grade) {
    stopSong(0);
    songFor = grade;
    const s = songs[grade];
    if (!s || D.music.off) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      if (!musicOut) { musicOut = ac.createGain(); musicOut.gain.value = sndOn ? 1 : 0; musicOut.connect(ac.destination); }
      const src = ac.createBufferSource(), g = ac.createGain();
      src.buffer = s.b; src.loop = true; src.loopStart = s.from; src.loopEnd = s.to; g.gain.value = D.music.volume;
      src.connect(g).connect(musicOut); src.start(0, s.at);
      song = { src, g };
    } catch (e) { /* no sound device: the duel goes on without */ }
  }
  function stopSong(sec) { // 0 = at once, also cuts one that is still fading
    songFor = null;
    if (!song) return;
    const t = ac.currentTime, g = song.g.gain;
    if (sec) { g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + sec); }
    song.src.stop(t + sec);
  }
  // The crowd's murmur (stage-screens.md v0.27 7): one loop at a time, the old one fading out as the new one fades in. null: none.
  const CROWD_VOL = { crowdHall: D.music.crowdHallVol, crowdArena: D.music.crowdArenaVol }, CROWD_FADE = D.music.crowdFadeSec; // test values: the corridor loud, the arena soft, about a second
  let crowdOn = null, cheerOn = null;
  function crowd(name) {
    if (crowdOn?.name === name) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const t = ac.currentTime;
      if (crowdOn) { const g = crowdOn.g.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + CROWD_FADE); crowdOn.src.stop(t + CROWD_FADE); }
      crowdOn = null;
      const b = name && SFX[name].bufs?.[0];
      if (!b) return; // not read (yet): no murmur this time
      if (ac.state === 'suspended') ac.resume();
      if (!musicOut) { musicOut = ac.createGain(); musicOut.gain.value = sndOn ? 1 : 0; musicOut.connect(ac.destination); } // the sound switch mutes it with the music
      const src = ac.createBufferSource(), g = ac.createGain();
      src.buffer = b; src.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(CROWD_VOL[name], t + CROWD_FADE);
      src.connect(g).connect(musicOut); src.start(t);
      crowdOn = { name, src, g };
    } catch (e) { /* no sound device */ }
  }
  const setSnd = on => { sndOn = on; keep('sessionStorage', 'kc.snd', on ? null : '0'); if ($('mSnd')) $('mSnd').setAttribute('aria-checked', String(on)); if (musicOut) musicOut.gain.value = on ? 1 : 0; $('sndBtn').innerHTML = `소리<span class="v">‹ ${on ? '켜짐' : '꺼짐'} ›</span>`; };


  // Picking UI (duel-screen.md v0.54 18): the hotbar at the bottom (hp left, resources over it, start button right) and the clash order column (left).
  let apNew = false, skillHot = false, curRow = -1;
  // Cursor (18-5): one spot at a time - a hotbar cell that holds an action, one of my picks in the order column, or the start button.
  // shown: the cell whose description board and cost preview are up. barAt: the hotbar cell to come back to from the order column.
  let cur = { zone: 'bar', i: 0 }, barAt = 0, shown = null, previewOf = () => {};
  const barCells = () => [...$('bar').querySelectorAll('button.hc')]; // empty cells are not buttons: the cursor skips them (18-5.2)
  const myCells = () => [...$('order').querySelectorAll('button.cell.me')];
  const curEl = () => (cur.zone === 'bar' ? barCells()[cur.i] : cur.zone === 'picked' ? myCells()[cur.i] : $('go'));
  // Puts the cursor where `cur` says (or the nearest spot that can hold it) and shows what goes with it: the cell's description board and
  // cost preview (18-2.3, 18-4), the confirm word in the key guide (18-5.7). byMouse: a hint the pointer opened stays.
  function paintCur(byMouse) {
    if (cur.zone !== 'go') cur.i = Math.min(cur.i, (cur.zone === 'bar' ? barCells() : myCells()).length - 1);
    if (!curEl()) cur = barCells().length ? { zone: 'bar', i: Math.min(barAt, barCells().length - 1) } : { zone: 'go' };
    if (cur.zone === 'bar') barAt = cur.i;
    document.querySelectorAll('.cursor:not(.mbtn)').forEach(e => e.classList.remove('cursor'));
    const off = busy && !inHall() || !!st.over, el = curEl();
    if (shown) { previewOf(shown, false); shown = null; }
    if (!off) el.classList.add('cursor');
    markAxes();
    $('okWord').textContent = st.over ? '확인' : cur.zone === 'picked' ? '빼기' : cur.zone === 'go' ? '턴 시작' : '담기';
    keyGuide(); // first: the tip is placed against the key guide as it now stands (22-5)
    if (!off && cur.zone === 'bar') { shown = el.dataset.key; if ((tipOk || el.matches(':hover')) && !(prep && prep.quiet)) showTip(G[shown] ? thingTip({ k: shown }, carriedAs(shown)) : tipHtml(shown, st.p), el, 'bar'); /* an arrow key moved it, or the mouse is on it (22-9.1) */ else if (!byMouse) $('tip').classList.remove('on'); previewOf(shown, true); }
    else if (!byMouse) $('tip').classList.remove('on');
  }
  const setCur = (zone, i, byMouse) => { if (!rPop && (cur.zone !== zone || cur.i !== i)) { cur = { zone, i }; paintCur(byMouse); sfx('move'); } };
  // Arrows (18-5.2, 5.3): left / right along the hotbar and on to the start button, no wrapping; up to my picks in the order column
  // (the lowest one first), up / down among them, down past the last one back to the hotbar.
  function moveCur(code) {
    const n = barCells().length, mine = myCells().length, i = cur.i;
    const to = cur.zone === 'picked' ? { ArrowUp: i > 0 && { zone: 'picked', i: i - 1 }, ArrowDown: i < mine - 1 ? { zone: 'picked', i: i + 1 } : n && { zone: 'bar', i: barAt } }[code]
      : { ArrowLeft: cur.zone === 'go' ? n && { zone: 'bar', i: n - 1 } : i > 0 && { zone: 'bar', i: i - 1 },
          ArrowRight: cur.zone === 'bar' && (i < n - 1 ? { zone: 'bar', i: i + 1 } : { zone: 'go' }),
          ArrowUp: mine && { zone: 'picked', i: mine - 1 } }[code];
    if (to) { cur = to; tipOk = true; paintCur(); sfx('move'); } // no move, no sound (15-2.2)
  }
  // Key guide (14-6): only what can be done now.
  function keyGuide() {
    const qte = $('qte').classList.contains('on'), mode_ = st.over ? 'end' : $('reroll').classList.contains('on') ? 'reroll' : qte ? 'qte' : busy ? 'busy' : 'pick', pick = mode_ === 'pick';
    const show = { kOk: pick || mode_ === 'end', kGo: false, /* Enter is on the 턴 시작 button (22-9.4) */ clear: pick, undo1: pick, kRe: false, kPass: false, /* R and Space only on the reroll buttons (22-8.1) */ kLook: pick || mode_ === 'busy' || mode_ === 'reroll' };
    for (const [id, on] of Object.entries(show)) $(id).style.display = on ? '' : 'none';
    // The key guide goes over the hp board when they would meet (18-3.4); its width changes with what is shown.
    const kg = $('keys'), pb = $('pPanel').getBoundingClientRect();
    kg.style.bottom = '';
    if (kg.getBoundingClientRect().right > pb.left) kg.style.bottom = innerHeight - pb.top + 8 + 'px';
    if ($('tip').classList.contains('on') && $('tip').place === 'bar') clearKeys(); // the guide moved under a tip already up
  }
  // Look around (14-5): while Tab is held every wordless element shows its name and number, as pointing at it would. Not during a QTE.
  function lookOn() {
    if ($('looks') || $('qte').classList.contains('on') || (roomOn && $('room').classList.contains('brk'))) return; // the bracket says every name already (room-screen 13-2.3)
    eLook.tab = true; eBoard(); // the enemy board shows while Tab is held (19-2.2)
    const box = document.createElement('div'), placed = [], beside = new Map();
    box.id = 'looks'; document.body.appendChild(box); if (roomOn) rKeys();
    document.body.classList.add('tabheld');
    if (!$('tip').querySelector('.ttab')) $('tip').classList.remove('on'); // no cell board over the labels while looking (22-6), but one with Tab-only lines stays to show them (22-22.8)
    const rect = r => ({ x: r.left, y: r.top, w: r.width, h: r.height });
    if (!roomOn) { // the key guide steps up out of the hotbar names and the hp board's label (22-6); keyGuide puts it back
      const kg = $('keys'), band = Math.min($('bar').getBoundingClientRect().top - 48, $('pPanel').getBoundingClientRect().top - 27);
      if (kg.getBoundingClientRect().bottom > band) kg.style.bottom = innerHeight - band + 4 + 'px';
      placed.push({ ...rect(kg.getBoundingClientRect()), keys: true });
      if (!$('dock').classList.contains('down') || $('reroll').classList.contains('on')) placed.push(rect($('pAp').getBoundingClientRect())); // up with the hotbar, and over the reroll buttons (22-35.6)
    }
    // The resource row's names first, in a line beside the row (22-6); the hotbar names then keep clear of them.
    const inAp = el => el.parentElement.id === 'pAp';
    // In the duel the bottom row names nothing (22-18): no stats over the orb, no hotbar names, no cost or AP row; my picks over the hotbar keep theirs.
    const els = loot ? [...fallen].filter(([t, f]) => f.rim.visible).map(([t, f]) => f.tag) : [...(roomOn ? $('room') : document).querySelectorAll('[data-hint]')].filter(el => roomOn || !el.closest('#hudRow') || el.closest('#picked')).sort((a, b) => inAp(b) - inAp(a));
    let apX = $('pAp').getBoundingClientRect().right + 6;
    // In the room the named things stand close (the bracket's cards, button and build row): a label keeps off all of them too (14-5.7-1, room 9).
    if (roomOn) for (const el of [...els, ...$('room').querySelectorAll('.lhd')]) { const r = el.getBoundingClientRect(); if (r.width) placed.push(rect(r)); } // the loadout's titles too
    if ($('tip').classList.contains('on')) placed.push(rect($('tip').getBoundingClientRect())); // a board kept up while looking (a weapon's, over the reroll): no name over its title
    // Hotbar names stand in two staggered rows over the cells, every other cell a row higher: a name may take two cells' width (22-6).
    const cells = [...$('bar').querySelectorAll('.hc')], pitch = cells.length > 1 ? cells[1].getBoundingClientRect().left - cells[0].getBoundingClientRect().left : 60;
    for (const el of els) { // the room covers the duel screen
      const r = el.getBoundingClientRect();
      if (!r.width) continue; // not on screen now
      const l = document.createElement('div');
      l.className = 'look'; l.textContent = el.dataset.hint.split(' — 눌러서')[0];
      const ci = roomOn ? -1 : cells.indexOf(el);
      if (ci >= 0) { l.classList.add('cellname'); l.style.maxWidth = 2 * pitch - 6 + 'px'; }
      box.appendChild(l);
      const board = el.closest('.fighter');
      if (board) { beside.set(board, [...(beside.get(board) || []), l]); continue; }
      const w = l.offsetWidth, h = l.offsetHeight;
      if (inAp(el)) {
        const y = r.top + r.height / 2 - h / 2; l.style.left = apX + 'px'; l.style.top = y + 'px';
        placed.push({ x: apX, y, w, h }); apX += w + 4; continue;
      }
      const up = !roomOn && r.top > innerHeight / 2, /* in the room names go down: below the boards is empty */ x = Math.max(4, Math.min(innerWidth - w - 4, r.left + r.width / 2 - w / 2));
      let y = ci >= 0 ? cells[0].parentElement.closest('#bar').getBoundingClientRect().top - h - 3 - (ci % 2 ? h + 3 : 0) : up ? r.top - h - 3 : r.bottom + 3; // one baseline for the whole bar
      const ink = !!el.closest('#keys'); // a key cell's own name stands above it, over the guide's edge
      const hits = (x, y) => placed.some(p => !(ink && p.keys) && x < p.x + p.w && p.x < x + w && y < p.y + p.h && p.y < y + h);
      const free = (x, y) => x >= 4 && x + w <= innerWidth - 4 && y >= 4 && y + h <= innerHeight - 4 && !hits(x, y);
      if (roomOn) { // the nearest free side first: under, over, right, left; only then down the stack (room 9)
        const cx = r.left + r.width / 2 - w / 2, cy = r.top + r.height / 2 - h / 2;
        const spot = [[cx, r.bottom + 3], [cx, r.top - h - 3], [r.right + 4, cy], [r.left - w - 4, cy]].find(([sx, sy]) => free(sx, sy));
        if (spot) { placed.push({ x: spot[0], y: spot[1], w, h }); l.style.left = spot[0] + 'px'; l.style.top = spot[1] + 'px'; continue; }
      }
      while (hits(x, y)) y += up ? -h - 2 : h + 2; // labels do not sit on each other
      placed.push({ x, y, w, h });
      l.style.left = x + 'px'; l.style.top = y + 'px';
    }
    // A board's labels stand in a column beside it, outside: they cover neither each other nor its title, hp bar and numbers (14-5.7-1, 7-2).
    // With no room on its left (the player's board), the column stands on top of the board instead (22-6).
    for (const [board, ls] of beside) {
      const r = board.getBoundingClientRect(), h = ls[0].offsetHeight + 2, wide = Math.max(...ls.map(l => l.offsetWidth));
      const left = r.left - wide - 6 >= 4;
      let y = left ? Math.max(4, Math.min(innerHeight - ls.length * h - 4, r.top)) : r.top - ls.length * h - 2;
      for (const l of ls) { l.style.left = (left ? r.left - l.offsetWidth - 6 : r.left) + 'px'; l.style.top = y + 'px'; y += h; }
    }
    // The description board of the revealed enemy action on the row being played, only that one (14-5.3).
    const en = busy && revealed && document.querySelector('#orderRows .orow.cur .cell.en');
    if (en && en.onmouseenter && !en.classList.contains('none')) en.onmouseenter();
  }
  function lookOff() { document.body.classList.remove('tabheld'); eLook.tab = false; eBoard(); if ($('looks')) { $('looks').remove(); if (roomOn) rKeys(); else keyGuide(); if (busy) $('tip').classList.remove('on'); else paintCur(); } }
  // The clash order while the turn plays, kept in step by the rules' events: rows already played (`done`), what is still queued on each side, the enemy defenses.
  let ord = { done: [], rest: [], p: [], e: [], def: [], defP: [] };
  // The foe's turn with no action (the great beast's rest): the weary icon and the panting (duel-screen.md 22-36). Reveal mode B: from the reveal on.
  const resting = () => !!st && !prep && st.turn > 0 && !eActs.length && (revealed || mode === 'A');
  const isAtkAct = a => !!a && a !== '?' && A[a].kind === 'attack';
  // The expected rows for the picks (22-15.1), worked out by the rules on a copy; kept until the picks or the places change.
  let pred = { key: '', rows: [] };
  function predicted(pa, ea) {
    const key = JSON.stringify([pa, ea, st.turn, st.p.pos, st.e.pos, st.p.fallen.map(t => t.key)]);
    if (key !== pred.key) {
      pred.key = key;
      R.predictRows(st, pa, ea).then(r => { if (pred.key === key) { pred.rows = r; renderPicker(); } }, () => {});
    }
    return pred.rows;
  }
  // A row played (a pair, or one side alone): it joins the played rows and leaves the expected ones (22-15.4).
  function played(row) {
    for (const s of ['p', 'e']) {
      if (!row[s]) continue;
      if (ord[s][0] === row[s]) ord[s].shift();
      const j = ord.rest.findIndex(r => r[s] === row[s]);
      if (j >= 0) { delete ord.rest[j][s]; if (!ord.rest[j].p && !ord.rest[j].e) ord.rest.splice(j, 1); }
    }
    ord.done.push(row);
  }
  const isDef = a => A[a].kind === 'defend' || A[a].kind === 'evade';
  // One throw for everything, its list opens over it (22-37). V shares the cost and icon of all pickups, but only a concrete one goes into picks (22-28).
  const basicCards = () => {
    const fist = st.p.melee && st.p.melee.fist, [a, b] = fist ? [null, null] : slotKeys();
    return [fist ? 'melee' : a, b, 'defend', 'evade', 'throw', ...(st.p.fallen.length ? ['pickup'] : [])];
  };
  const barDef = a => a === 'throw' ? A.throw_melee : a === 'pickup' ? A.pickup_melee : A[a] || A.wear;
  const way = t => Math.hypot(t.pos.x - st.p.pos.x, t.pos.z - st.p.pos.z);
  function pickupMenu() {
    return st.p.fallen.filter(t => !picks.includes('pickup_' + t.key)).sort((a, b) => way(a) - way(b)).map(t => {
      const a = 'pickup_' + t.key, acts = [...picks, a], item = isAxe(t.key), dim = !R.canChoose(st.p, acts);
      return { target: t, label: thingName({ k: item ? R.itemOf(t.key) : gearAt(t.key) }) + (item ? ', 아이템 칸으로' : ', 손으로'), dim,
        tip: dim && item && !R.itemsAfter(st.p, acts) ? '아이템 칸이 가득 찼다.' : tipHtml(a, st.p),
        on: () => { picks.push(a); renderPicker(); sfx('ok'); } };
    });
  }
  // 강타 (22-30): a row for each melee weapon in hand after my picks, thrown ones gone.
  const strikeMenu = key => strikesOf(st.p, key).map(a => ({ label: `${shopPic(gearAt(A[a].weapon))}${striker(st.p)[A[a].weapon].name}`, right: damageHtml(a, st.p),
    dim: !R.canChoose(st.p, [...picks, a]), tip: tipHtml(a, st.p, { one: true }), on: () => { picks.push(a); renderPicker(); sfx('ok'); } }));
  // 투척 (22-37, items.md 3.1): worn weapons in slot order, then what the item slots hold after my picks; the ones picked are gone.
  function throwMenu() {
    const row = (a, k) => ({ label: `${shopPic(k)}${thingName({ k })}`, right: damageHtml(a, st.p), dim: !R.canChoose(st.p, [...picks, a]), tip: tipHtml(a, st.p), on: () => { picks.push(a); renderPicker(); sfx('ok'); } });
    const worn = slotKeys().filter(k => k && !picks.includes('throw_' + k) && R.canChoose({ ...st.p, cost: 99 }, [...picks, 'throw_' + k])).map(k => row('throw_' + k, gearAt(k)));
    const held = R.itemsAfter(st.p, picks).filter(k => A[k]?.item === 'thrown').map(k => row(k, k));
    if (worn.length) { worn[0].head = '장착 중'; if (held.length) held[0].line = true; }
    return [...worn, ...held];
  }
  // The row, even a dim one, takes over from the nearest available thing on V (22-28.5, duel.md 8-1-3).
  const peekV = new THREE.Vector3();
  function peekThing() {
    if (roomOn || busy || !st || st.over) return null;
    const el = curEl();
    return rPop ? rPop.items[rPop.i].target : el && (document.body.classList.contains('kbcur') || el.matches(':hover')) ? el.pickupTarget : null;
  }
  function markAxes() {
    const target = peekThing();
    for (const [t, f] of fallen) { const hot = !busy && !st.over && (t === target || picks.includes('pickup_' + t.key)); f.thick.visible = hot; f.tag.classList.toggle('hot', hot); }
  }
  // Gear in an item slot (items.md 4): pressing it opens a list, throw it (a weapon) or put it on in place of a worn one.
  const equipLabel = (where, i, current) => `${where === 'weapons' ? '무기' : '장신구'} ${i + 1}번 칸에 장착 (${current ? '현재 ' + thingName(current) : '빈칸'})`;
  function gearMenu(k, i) {
    const where = whereOf(k), no = w => R.wear(st, run, i, where, w, picks, true);
    // Each line's cost as coins and gems, and why it can't be picked if that is the cost (duel-screen v2.32 22-40.7).
    const coinLeft = st.p.cost + R.costBonus(st.p, picks) - R.costOf(picks), apLeft = R.apLine(st.p, picks).ap;
    const costOf = (c, ap, why) => COIN.repeat(c) + GEM.repeat(ap) + (why ? `<small class="why">${why}</small>` : '');
    const throwWhy = A[k] && R.canChoose(st.p, [...picks, k]) ? '' : A[k] && coinLeft < (A[k].cost || 0) ? '코스트 부족' : A[k] && apLeft < (A[k].ap || 0) ? 'AP 부족' : '';
    return [...(A[k] ? [{ label: G[k].name + ' 투척', dim: !R.canChoose(st.p, [...picks, k]), right: costOf(A[k].cost || 0, A[k].ap || 0, throwWhy), tip: tipHtml(k, st.p), on: () => { picks.push(k); renderPicker(); sfx('ok'); } }] : []),
      ...run[where].map((t, w) => ({ label: equipLabel(where, w, t), dim: !!no(w), right: costOf(A.wear.cost, 0, no(w) === 'cost' ? '코스트 부족' : ''),
        tip: no(w) === 'picked' ? '선택한 행동을 모두 취소해야 교체할 수 있다.' : no(w) === 'floor' ? '이 칸의 무기가 바닥에 떨어져 있다.' : compareTip(t, { k }), on: () => {
          R.wear(st, run, i, where, w, picks);
          if (where === 'weapons') grab(k);
          pred.key = ''; sfx('ok'); log(`플레이어, ${G[k].name} 장착`); hud();
        } }))];
  }
  const hadItems = new WeakMap(); // per duel: which item slots held something at its start
  function renderPicker() {
    if (rPop && !roomOn) hidePop();
    const off = busy && !inHall() || !!st.over;
    // A AP 포션 picked goes with the AP action taken out that let it be picked (duel-screen v0.60 19-5.3-3).
    // Picks that only stood on one taken out go too: the AP 포션 with its AP action (19-5.3-3), the weapon's attack and the hand axe's throw with the pickup (20-3.2, 20-3.5).
    if (!off) picks = picks.reduce((kept, a) => (R.canChoose(st.p, [...kept, a]) ? [...kept, a] : kept), []);
    if (!off) { const n = {}; for (const a of picks) n[a] = (n[a] || 0) + 1; itemAt = itemAt.filter(i => n[st.p.items[i]]-- > 0); st.p.itemAt = itemAt; } // as many slots as picks of each kind
    const bonus = R.costBonus(st.p, picks), left = st.p.cost + bonus - R.costOf(picks), line = R.apLine(st.p, picks), apLeft = line.ap; // bonus: 각성 in the line (prototype-duel v0.79 6.4); AP in line order (items.md 2.1-2)
    // Player tokens: filled, 'plan' (the picked actions will spend it), empty; the gem gained this turn flashes (UX 9-4, 10-2).
    const coins = Array.from({ length: (st.p.turnCost ?? st.p.costPerTurn) + bonus }, (_, i) => `<i class="coin cost${i >= st.p.cost + bonus ? ' off' : i >= left ? ' plan' : ''}"></i>`).join('');
    // Spent and filled again shows both: 'plan' with the gold ring over it; filling an empty one, the ring alone (duel-screen v2.25 19-5.3-4-2).
    const start = st.p.ap - line.upfront, end = apLeft - ($('reroll').classList.contains('on') ? D.rules.rerollAp : 0);
    const gems = Array.from({ length: st.p.maxAp }, (_, i) =>
      `<i class="gem${i < st.p.ap ? (i >= start || i >= end ? ' plan' + (i < end ? ' fill' : '') : '') : i < end ? ' fill' : ' off'}${apNew && !off && i === st.p.ap - 1 ? ' new' : ''}"></i>`).join('');
    // Bonus token (13-2): beside the coins, 'plan' while a potion or a coating is picked; full again every turn; there even with no items.
    $('pAp').innerHTML = `<span class="toks">${coins}</span><span class="toks">${gems}</span>`; // coins and gems only (20-1.1)
    const [coinBox, gemBox] = $('pAp').children;
    // The two groups' boards, the action board's shape (duel-screen v2.33 22-40.2); the AP gain is the sheet's.
    const resBoard = (el, name, pic, lines) => { if (el.tabIndex < 0) el.tabIndex = 0; el.dataset.hint = name; hover(el, () => showTip(board({ name, kind: '', pic, rows: lines.map(l => [l]) }), el, 'near')); };
    resBoard(coinBox, '행동 코스트', '<i class="coin cost"></i>', ['행동을 고를 때 쓴다.', '복도에서 쓴 만큼 첫 턴의 행동 코스트가 줄어든다.', '매 턴 가득 차며 남은 코스트는 다음 턴으로 넘어가지 않는다.']);
    resBoard(gemBox, 'AP', '<i class="gem"></i>', ['정신 집중을 쓰거나 합에서 주사위를 다시 굴릴 때 필요하다.', '복도에 들어서면 가득 찬다.', `2턴부터 매 턴 ${D.rules.apGain}씩 회복한다.`]);
    if ($('tip').at && !$('tip').at.isConnected) $('tip').classList.remove('on'); // its element was redrawn under the cursor: no mouseleave will come (22-3)
    // Cost preview (18-2.3): while a cell is pointed at or under the cursor, the coins and gems it would spend blink, after the ones already planned.
    const preview = (a, on) => {
      const def = barDef(a);
      [...coinBox.children].slice(Math.max(0, left - def.cost), Math.max(0, left)).forEach(c => c.classList.toggle('blink', on));
      [...gemBox.children].slice(Math.max(0, apLeft - def.ap), Math.max(0, apLeft)).forEach(g => g.classList.toggle('blink', on));
    };

    const focused = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.key : null;
    $('tip').classList.remove('on');

    // Clash order column (UX 11-3): one row per clash - number, my action, the enemy's - showing the pairs the rules really make.
    // The pairing comes from rules.js (clashQueues) and, while the turn plays, from its events (`ord`): nothing is worked out here.
    // Enemy defenses take no row; they sit below on the enemy side. Reveal mode B hides even that split until the reveal.
    const hideAll = !revealed && mode !== 'A';
    const q = busy ? ord : R.clashQueues(picks, hideAll ? [] : eActs);
    // Rows are the expected pairs (22-15.1): the actions likely to overlap in time, from the rules played on a copy (predictRows).
    // While the turn plays: the rows played as they really went, then what is still expected (`ord.rest`), so a pair that turned out
    // differently is realigned the moment it happens (22-15.4).
    const lines = busy ? [...ord.done, ...ord.rest.map(r => ({ ...r, ahead: true }))] : predicted(picks, hideAll ? [] : eActs).map(r => ({ ...r }));
    if (hideAll) { // reveal mode B: no expected pairs; the hidden actions fill the attack rows in order (22-15.5, 11-3.3-1)
      let k = 0;
      lines.forEach(r => { if (k < eActs.length && isAtkAct(r.p)) { r.e = '?'; k++; } });
      for (; k < eActs.length; k++) lines.push({ e: '?' });
    }
    const enemyCell = (ea, used) => {
      const en = document.createElement('span');
      en.className = 'cell en' + (!ea || ea === '?' ? ' none' : ' ' + A[ea].intent) + (used ? ' used' : '');
      if (ea === '?') hintOn(en, '숨김'); // reveal mode B: a hidden action is an empty cell, no icon (UX 11-3.3-1); it still names itself when pointed at
      else if (ea && revealed) { en.innerHTML = icon(ea); en.tabIndex = 0; en.dataset.hint = enemyActionName(ea); tipOn(en, ea, st.e, 'near'); } // a revealed action opens the description board (UX 9-2.4)
      else if (ea) { en.innerHTML = intentIcon(ea); en.tabIndex = 0; en.dataset.hint = enemyActionName(ea); tipOn(en, ea, st.e, 'near'); } // an intent too: its real action's board, name and damage (duel-screen v2.32 22-40.5)
      return en;
    };
    const rows = $('orderRows');
    rows.innerHTML = '';
    // No preparation row: a potion or a coating is a small row in its place in the order (items.md v0.34 4, 22-15.2).
    // Numbers only where two attacks clash (v1.02 22-15.2); a pickup or a buff is a small row with no number above the next attack. An enemy attack
    // expected to land meanwhile sits opposite it with a red rim (22-15.3). A shot lost to a melee keeps a cracked cell (22-15.6).
    let num = 0, from = 0;
    lines.forEach((ln, i) => {
      const free = ln.p ? !isAtkAct(ln.p) : ln.e !== '?' && !isAtkAct(ln.e), row = document.createElement('div');
      row.className = 'orow' + (free ? ' free' : '') + (i === curRow ? ' cur' : '');
      row.innerHTML = `<em>${isAtkAct(ln.p) && (isAtkAct(ln.e) || ln.e === '?') ? ++num : ''}</em>`; // a lone attack, or one landing during a pickup, has none
      const a = ln.p, me = document.createElement(a && !busy ? 'button' : 'span');
      me.className = 'cell me' + (a ? '' : ' none') + (a && ln.ahead && ord.cut ? ' used' : '') + (ln.crackp ? ' crack' : ''); // cancelled with a pickup (20-3.7)
      if (a) {
        me.innerHTML = icon(a);
        hintOn(me, busy ? nameOf(a) : `${nameOf(a)} — 눌러서 빼기`);
        if (!busy) { const pi = picks.indexOf(a, from); from = pi + 1; me.dataset.key = 'mine:' + pi; me.onclick = () => { picks.splice(pi, 1); renderPicker(); sfx('cancel'); }; }
      }
      const en = enemyCell(ln.e);
      if (free && a && isAtkAct(ln.e)) en.classList.add('red');
      if (ln.cracke) en.classList.add('crack');
      row.append(me, en);
      rows.appendChild(row);
    });
    const defs = $('orderDef');
    defs.innerHTML = '';
    // Mine on my side, the enemy's on theirs (11-3.10, 17-1.6).
    const defE = busy ? ord.def : q.defenses.map(a => ({ a })), defP = busy ? ord.defP : picks.map((a, i) => ({ a, i })).filter(d => isDef(d.a));
    for (let i = 0; i < Math.max(defE.length, defP.length); i++) {
      const row = document.createElement('div'), d = defP[i], me = document.createElement(d && !busy ? 'button' : 'span');
      row.className = 'orow';
      row.innerHTML = '<em></em>';
      if (d) {
        me.className = 'cell me'; me.innerHTML = icon(d.a);
        hintOn(me, busy ? nameOf(d.a) : `${nameOf(d.a)} — 눌러서 빼기`);
        if (!busy) { me.dataset.key = 'def:' + i; me.onclick = () => { picks.splice(d.i, 1); renderPicker(); sfx('cancel'); }; }
      }
      row.append(me, ...(defE[i] ? [enemyCell(defE[i].a, defE[i].used)] : []));
      defs.appendChild(row);
    }
    if (resting()) { // where its defenses would stand (22-36.1)
      const en = document.createElement('span'); en.className = 'cell en'; en.innerHTML = `<img src="${iconDir()}intent_weary.png" alt="">`; hintOn(en, '무기력', '이번 턴에는 행동하지 않는다.<br>행동을 강제하는 효과도 무시한다.');
      if (!defs.firstChild) { defs.innerHTML = '<div class="orow"><em></em><span></span></div>'; }
      defs.firstChild.append(en);
    }

    // Hotbar (18-1): the always-there block (keys 1~6, V), the room's action slots in their order (7~=), the item slots (Z X C).
    // Blocks have no names; an empty cell keeps its place. Shown only while picking (18-6).
    previewOf = preview; shown = null;
    const bar = $('bar');
    bar.innerHTML = '';
    $('dock').classList.toggle('down', off); $('go').classList.toggle('down', off);
    // The picked row (22-13): over the resource row, hotbar-sized cells in pick order, but 방어 and 회피 at the right end
    // after a cell's gap, whenever picked (22-13.1-1); pressing one takes that pick out.
    const row = picks.map((a, i) => [a, i]);
    $('picked').replaceChildren(...[...row.filter(([a]) => !isDef(a)), ...row.filter(([a]) => isDef(a))].map(([a, i], n, all) => {
      const b = document.createElement('button'); b.className = 'hc' + (isDef(a) && n && !isDef(all[n - 1][0]) ? ' gapL' : ''); b.dataset.hint = nameOf(a); b.innerHTML = icon(a);
      b.onclick = () => { picks.splice(i, 1); renderPicker(); sfx('cancel'); }; return b;
    }));
    const slots = run.skillSlots.map(s => (s && st.p.actions.includes(s) ? s : null));
    // A hand axe being picked up sits, faint, in the empty item slot it will go into, and can be thrown this turn (20-3.5).
    if (prep) slots.forEach((a, i) => { if (a && !R.canPrep(a)) slots[i] = null; });
    const items = st.p.items.map(a => (a && !(prep && !(A[a] && R.canPrep(a))) ? a : null)), coming = new Map();
    if (!off) {
      R.itemsAfter(st.p, picks, coming);
      for (const [i, k] of coming) items[i] = k;
    }
    // Three blocks, a line and a gap between (22-25.1): of the item slots empty from the duel's start only the first shows; a slot used up
    // in this duel stays in its place, empty with its key dimmed, and the other items do not move (22-25.1-1, 13-1.5-6). Every cell keeps its key.
    if (!hadItems.has(st)) hadItems.set(st, st.p.items.map(Boolean));
    const had = hadItems.get(st), firstFree = items.findIndex((x, i) => !x && !had[i]);
    [[prep ? [] : basicCards(), [...'12345V']], [slots, [...'67890-']], [items, [...'ZXC']]].forEach(([acts, keys], bi) => {
      const blk = document.createElement('div');
      blk.className = 'blk';
      bar.appendChild(blk);
      acts.forEach((a, j) => {
        if (!a && (prep || !(bi === 2 && (j === firstFree || had[j])))) return; // the corridor: only what can be used there (stage-screens.md 2.1)
        if (!a) { const e = document.createElement('div'); e.className = 'hc empty' + (had[j] ? ' used' : ''); e.innerHTML = `<kbd>${keys[j]}</kbd>`; blk.appendChild(e); return; }
        const gear = bi === 2 && G[a], def = barDef(a), menu = a === 'throw' ? throwMenu() : a === 'pickup' ? pickupMenu() : isStrike(a) ? strikeMenu(a) : null, ready = menu?.filter(x => !x.dim);
        const no = menu ? !ready.length : gear ? gearMenu(a, j).every(x => x.dim) : !R.canChoose(st.p, [...picks, a]);
        // Under the cell, the resources it spends, as many as it spends, no number; the missing ones red (18-2.2, 18-2.4).
        const marks = Array.from({ length: def.cost }, (_, i) => `<i class="coin cost${i >= left ? ' lack' : ''}"></i>`).join('') + Array.from({ length: def.ap }, (_, i) => `<i class="gem${i >= apLeft ? ' lack' : ''}"></i>`).join(''); // only the missing ones red (20-1.4)
        const b = document.createElement('button'), at = barCells().length;
        b.className = 'hc' + (no ? ' dim' : '') + (bi === 2 && coming.has(j) ? ' coming' : '');
        b.dataset.key = a; b.dataset.k = keys[j]; b.dataset.hint = a === 'pickup' ? '줍기' : menu ? def.label : gear ? gear.name : nameOf(a); // Tab shows the action's name only (18-1.1)
        b.innerHTML = `<kbd>${keys[j]}</kbd>${gear ? shopPic(a) : icon(a)}<span class="cost">${marks}</span>`;
        // Uses left this duel as beads, emptied from the top; no number (22-31).
        if (def.perDuel) { const used = (st.p.used[a] || 0) + picks.filter(x => x === a).length; b.insertAdjacentHTML('beforeend', `<span class="beads">${Array.from({ length: def.perDuel }, (_, i) => `<i${i < used ? ' class="off"' : ''}></i>`).join('')}</span>`); }
        if (no) b.setAttribute('aria-disabled', 'true');
        // One that cannot be picked shakes, no words (14-3.6). Picking leaves the cursor on the cell (18-5.4).
        if (menu) b.pickupTarget = ready[0]?.target;
        b.onclick = () => {
          if (gear && !off) { sfx('ok'); return openPop(gearMenu(a, j), b); }
          if (no) return deny(b);
          if (prep) return useInHall(a);
          if (menu) {
            cur = { zone: 'bar', i: at }; // the key also returns here after a choice (22-28.3)
            if (ready.length === 1 && a !== 'throw') return ready[0].on(); // a throw always asks (22-37.4)
            paintCur(); sfx('ok'); return openPop(menu, b);
          }
          if (bi === 2) itemAt.push(j); // the slot itself empties when used, not the first of its kind
          picks.push(a); renderPicker(); sfx('ok');
        };
        // The board and the cost preview follow the cursor (18-4.2); the cursor's own cell repaints so its board shows too (22-9.1).
        b.onmouseenter = () => !rPop && (cur.zone === 'bar' && cur.i === at ? paintCur(true) : setCur('bar', at, true));
        b.onmouseleave = () => { if (prep) prep.quiet = false; if (!rPop && !tipOk) tipLeave(); }; // a moment to reach a word on the board (22-40.6)
        blk.appendChild(b);
      });
      if (bi === 1 && skillHot) blk.insertAdjacentHTML('beforeend', '<i class="gem apdot"></i>'); // stays for the turn (18-2.5)
    });
    // My picks are the icons in the order column: pointing at one moves the cursor there (18-3.3).
    myCells().forEach((b, i) => b.addEventListener('mouseenter', () => { if (picking()) setCur('picked', i, true); }));
    $('go').disabled = $('kGo').disabled = off || !R.canChoose(st.p, picks);
    $('go').classList.toggle('armed', !off && (picks.length > 0 || noneLeft())); // a gold glow once something is picked (22-25.2), or nothing can be (stage-screens.md 2.13)
    $('clear').disabled = off || !picks.length;
    $('undo1').disabled = off || !picks.length;
    if (prep) fitHall();
    queueMicrotask(nextHint); // after the caller: a duel set up behind the cell opens the cell right after (startRun)
    paintCur();
    if (focused) { const el = document.querySelector(`[data-key="${focused}"]`); if (el) el.focus(); }
  }

  function beginTurn(behind) { // behind: the duel set up behind the cell, before anyone sees it: no cheer
    const apBefore = st.p.ap, skillAp = Math.min(...R.availableActions(st.p).filter(a => A[a].ap).map(a => A[a].ap));
    const back = R.startTurn(st);
    if (st.turn === 1 && !behind) sfx('crowdCheer');
    eActs = R.enemyActs(st, rng);
    picks = [];
    cur = { zone: 'bar', i: 0 }; barAt = 0; // the cursor starts on the hotbar's first cell (18-5.2)
    apNew = st.p.ap > apBefore;
    skillHot = st.p.ap >= skillAp && apBefore < skillAp; // the turn the AP for a skill first comes together (UX 9-4.4)
    revealed = false;
    log(`턴 ${st.turn} 시작 — AP +${st.p.ap - apBefore}`, 't'); // up to max AP (skills.md 1.5)
    if (back.length) { drawFallen(); grab(gearAt(back[0])); log(`${G.chain.name} — ${back.map(nameOf).join(', ')} 손으로 돌아옴`); } // as picked up
    hud();
  }

  // Section (core-loop v0.5): duels run in the order of D.section.duels and the player's hp carries over.
  let duelNo = 0;

  // ---------- the room (room.md v0.13, room-screen.md v0.11) ----------
  // A menu screen over the arena between duels: shop, build, next opponent, start. Rules and prices: rules.js / data.js room (provisional).
  const G = D.gear;
  let run, roomOn = false, rc = { zone: 'menu', m: 0, r: 0, c: 0 }, rcMemo = {}, rCells = [], rPop = null;
  let pick = null; // the loadout window: { src, back } while a thing with no free slot waits for the one to trade places with (12-3.2)
  let rDrag = null, rDragged = false; // mouse rDrag in the build (3-4)
  const thingName = t => (G[t.k] ? G[t.k].name : A[t.k].label);
  const thingIcon = k => (G[k] ? (G[k].slot === 'weapon' ? icon(G[k].type) : '<span class="tri">◇</span>') : icon(k));
  // Description boards of room-screen.md v0.15 7: name, kind, a line, then the content; up green and down red, with + and − as well (7.3).
  const sgn = v => (v > 0 ? `+${v}` : `−${-v}`);
  const inl = k => im(iconSrc(k)); // text-high, before the name (room-screen 7.2, 22-3)
  // A weapon's or trinket's effects (22-38.20): good lines over bad ones. The con of 인내의 견갑 is the run's now.
  const triggerLabel = key => {
    const rule = D.gearTriggers[key];
    const when = { evade: '회피 성공 시', guard: '방어 성공 시', wornHit: '장착한 무기를 던져 맞힌 경우', pushedWall: '적이 밀려나 벽에 부딪힌 경우' };
    return (rule.require === 'defend' ? '방어를 고른 턴에 ' : '') + when[rule.trigger];
  };
  const gearRows = g => [g.cost && [`매 턴 ${COIN} ${pro(sgn(g.cost), g.cost > 0)}`], ...Object.entries(g.stats || {}).map(([k, v]) => [`${STAT[k]} ${pro(sgn(v), v > 0)}`]),
    g.maxAp && [`최대 ${GEM} ${pro(sgn(g.maxAp), g.maxAp > 0)}`], g.clash && [`합 보정 ${pro(sgn(g.clash), g.clash > 0)}`], g.dmgCut && [`주는 피해 ${bad(`−${Math.round(g.dmgCut * 100)}%`)}`],
    g.evadeCellsPlus && [`회피 영역 ${pro(sgn(g.evadeCellsPlus) + '칸')}`], g.levelCut && [`수비 난이도 ${pro(sgn(-g.levelCut))}`], // duel-screen v2.10 22-38.20
    g.takenCut && [`받는 피해 ${pro(`−${g.takenCut.dice}~${g.takenCut.dice * g.takenCut.sides}`)}`], g.meleeCut && [`근접 공격 피해 ${bad(`−${g.meleeCut.dice}~${g.meleeCut.dice * g.meleeCut.sides}`)}`], // v2.11 22-38.20
    g.evadeAp && [triggerLabel('evadeAp'), `${GEM} ${pro(sgn(g.evadeAp))}`], g.evadeAdv && [triggerLabel('evadeAdv'), '다음 턴에 민첩으로 겨루는 첫 합에 유리 보정'],
    g.guardCon && [triggerLabel('guardCon'), `다음 턴 첫 공격 피해 ${pro('+' + statNow('con', builtP().stats.con))}`],
    g.recall && [triggerLabel('recall'), '다음 턴이 시작되면 무기가 손으로 돌아온다.'], g.farDamage && ['활이나 석궁 발사 시', `적과의 거리 ${g.farDamage.per}m마다 피해 ${pro('+1')} (최대 +${g.farDamage.max})`],
    g.wallDice && [triggerLabel('wallDice'), `벽 피해 ${pro('+' + rolled({ dice: g.wallDice, sides: D.rules.wallDamageDie }))}`], g.guardCut && guardCutRow(g)].filter(Boolean);
  // The compare board's line of an equipment action.
  function skillLine(k) {
    const x = A[k];
    const effect = x.vsDefense ? `이번 턴에 적이 방어나 회피를 고르면 피해 ${x.vsDefense}배`
      : x.shoves ? `힘 대결에서 이기면 적이 ${D.rules.shoveMin}~${D.rules.shoveMax}m 밀려난다.`
      : R.saveOf(x) ? `${saveLabel(x)} ${saveResult(x)}`
      : x.retreat ? backOf(k)[0]
      : x.heal ? `체력 ${rolled(x.heal)} 회복${x.perDuel ? ', 결투당 ' + x.perDuel + '번' : ''}` : '';
    return `${inl(k)} ${x.label}${effect ? ' — ' + effect : ''}`;
  }
  const whereOf = k => (G[k] ? (G[k].slot === 'weapon' ? 'weapons' : 'trinkets') : 'items');
  // Gear in an item slot says so beside its kind (items.md 4, room-screen 5-1).
  const carriedAs = k => (!G[k] ? '' : '아이템 칸');
  // stored: true = in storage, so not taken to the duel (room-screen v0.4 3.1-2); a text = said beside the kind instead.
  const rollStatOf = g => g.rollStat || A[g.type].rollStat;
  function thingTip(t, stored) {
    const g = G[t.k], keep = typeof stored === 'string' && stored ? `, ${stored}` : stored ? ', 보관 중' : '';
    if (!g) return tipHtml(t.k, builtP(), { keep });
    const pic = shopPic(t.k), rows = gearRows(g), one = rows.filter(r => r.length === 1), act = g.skill;
    if (g.slot === 'weapon') return board({ name: thingName(t), kind: '무기' + keep, pic, core: [dmgCore(weaponRange(t), true, inlIc(g.type), '무기 피해')], rows, act, cost: A[g.type], right: bandOf(g.type === 'ranged', [rollStatOf(g)], A[g.type]) });
    return board({ name: g.name, kind: '장신구' + keep, pic, core: one.map(r => r[0]), rows: rows.filter(r => r.length > 1), act });
  }
  // A side of the compare board: things with numbers to compare, so gear.
  function compareCard(t) {
    const g = G[t.k]; if (!g) return tipHtml(t.k, builtP());
    const ls = gearRows(g).map(([a, ...then]) => (then.length ? `[${a}] ${then.join(' ')}` : a)), low = ls.filter(l => l.includes('class="down"')), up = ls.filter(l => !low.includes(l)), act = g.skill && skillLine(g.skill);
    return g.slot === 'weapon' ? card({ name: thingName(t), kind: '무기', core: [`<small>피해</small> ${dmgHtml(weaponRange(t))}`],
      props: [...bandOf(g.type === 'ranged', [rollStatOf(g)], A[g.type]), ...ls, ...(g.fire ? [`${FLAME} 화염 피해 ${rolled(g.fire)} 포함`] : []), ...(act ? [act] : [])] })
      : card({ name: g.name, kind: '장신구', core: up, mid: act ? [act] : [], low });
  }
  // The compare board (room-screen v0.11 3-2.10): what is in the slot now beside the incoming one, and only the numbers that change,
  // 'now → after', green when up, red when down. An empty slot: the incoming one's board alone.
  function compareTip(cur, nxt) {
    if (!cur) return thingTip(nxt);
    const g1 = G[nxt.k], g0 = slotCls(cur.k) === slotCls(nxt.k) ? G[cur.k] : null, rows = []; // things of two kinds (an item slot): no numbers to compare
    const col = (a, b) => (b > a ? 'up' : b < a ? 'down' : '');
    const line = (lab, a, b, cls, only = '') => rows.push(`<div class="${only}">${lab} ${a} → <span class="${cls || ''}">${b}</span></div>`);
    if (g0 && g0.slot === 'weapon') {
      const r0 = weaponRange(cur), r1 = weaponRange(nxt);
      if (rangeSpan(r0) !== rangeSpan(r1)) line('피해', rangeSpan(r0), rangeSpan(r1), col(r0.min + r0.max, r1.min + r1.max), 'dmgR');
      if (formula(r0) !== formula(r1)) line('피해', formula(r0), formula(r1), col(r0.min + r0.max, r1.min + r1.max), 'dmgF');
      if (g0.type !== g1.type) line('공격', g0.type === 'melee' ? '근접' : '원거리', g1.type === 'melee' ? '근접' : '원거리');
      if ((g0.speed || 0) !== (g1.speed || 0)) line('투사체 속도', g0.speed || '없음', g1.speed || '없음', col(g0.speed || 0, g1.speed || 0));
      if (g0.skill !== g1.skill) line('장비 행동', g0.skill ? inl(g0.skill) : '없음', g1.skill ? inl(g1.skill) : '없음'); // 10-1
    } else if (g0) { // the fighter's numbers now and with the swap: stats, max hp, max AP, cost a turn (room-screen v0.15 7.7)
      const i = run.trinkets.indexOf(cur);
      const nums = trinkets => {
        const { stats, maxHp, maxAp, cost } = R.buildStats({ ...run, trinkets });
        return { ...stats, maxHp, maxAp, cost };
      };
      const a = nums(run.trinkets), b = nums(run.trinkets.map((x, j) => (j === i ? nxt : x)));
      for (const [k, lab] of [['str', STAT.str], ['dex', STAT.dex], ['con', STAT.con], ['maxHp', '최대 체력'], ['maxAp', '최대 AP'], ['cost', '매 턴 행동 코스트']]) if (a[k] !== b[k]) line(lab, a[k], b[k], col(a[k], b[k]));
    }
    return `<div class="rcmp"><div><div class="meta">지금</div>${compareCard(cur)}</div><div><div class="meta">바뀐 뒤</div>${compareCard(nxt)}</div></div>` +
      (rows.length ? `<div class="rcmpd">${rows.join('')}</div>` : '');
  }
  const slotCls = k => (k && G[k] ? G[k].slot : '');
  // One square. t: the thing ({ k }) or null for an empty one. o: { price, cls, on, tip, hint, html, bare }; bare: the icon alone (3-2.3).
  function rcell(t, o = {}) {
    const b = document.createElement('button');
    b.className = `rcell ${o.cls || ''} ${t ? slotCls(t.k) : o.html ? '' : 'empty'}`;
    if (t) b.innerHTML = `${o.pic || thingIcon(t.k)}${o.bare ? '' : `<span class="nm">${thingName(t)}</span>`}` + (o.price != null ? `<span class="pr"><i class="coin"></i>${o.price}</span>` : '');
    else if (o.html) b.innerHTML = o.html;
    b.dataset.hint = o.hint || (t ? thingName(t) + (o.price != null ? `, ${o.price}골드` : '') : '빈 칸'); // what Tab shows (room-screen 조작)
    b._on = o.on || (() => sfx('deny')); b._tip = o.tip || (t ? thingTip(t) : ''); // no price line: the price is under the thing already (duel-screen 22-23.3)
    b.tabIndex = -1;
    return b;
  }
  // The description board beside the cursor's square (room-screen 2.5, 3.4), outside the content board so it covers no other card
  // or slot (duel-screen 22-3); with no room on either side, beside the square itself.
  function roomTip(html, el) {
    if (!html) return $('tip').classList.remove('on');
    showTip(html, el, 'near'); const t = $('tip'), r = el.getBoundingClientRect(), w = t.offsetWidth;
    // The shop: above the thing; with no room above, under it (under its price too), never over its picture or price (11-6.5, duel-screen 22-23.1).
    if (el.closest('.rshop')) { const h = t.offsetHeight; t.style.left = (r.left + r.width / 2 - w / 2) + 'px'; t.style.top = (r.top - h - 10 >= 8 ? r.top - h - 10 : r.bottom + 10) + 'px'; keepIn(t); return termBoard(); }
    const box = (el.closest('#rBody, .rpop, #end .box') || el).getBoundingClientRect();
    // A reward card: at the mouse, or at the card's middle for the keyboard's cursor (duel-screen 22-20.5).
    if (el.matches('.ecard')) { const h = t.offsetHeight, g = uiPx(10); t.style.left = (r.left + r.width / 2 - w / 2) + 'px'; t.style.top = (r.bottom + g + h <= innerHeight - 8 ? r.bottom + g : r.top - h - g) + 'px'; keepIn(t); return termBoard(); } // under the card, off its name and the next card's
    // The loadout window: from the right window on, never over the left one, and under or over the square in it; Ctrl's cards fit beside (12-4.3).
    if (el.closest('.lwin')) {
      const have = $('rBody').querySelector('.have'), h = t.offsetHeight, one = !t.querySelector('.rcmp'), x = Math.min(have.getBoundingClientRect().left - uiPx(10), innerWidth - 8 - (one ? 2 * w + 6 : w));
      t.style.left = (one && have.contains(el) && r.left + r.width / 2 > x + w ? x + w + 6 : x) + 'px';
      t.style.top = (!have.contains(el) ? r.top : r.bottom + uiPx(40) + h <= innerHeight - 8 ? r.bottom + 10 : r.top - 10 - h) + 'px'; // 40: the 'Ctrl 상세' chip pushes the board down
      keepIn(t); return termBoard();
    }
    const left = box.right + 10 + w <= innerWidth - 8 ? box.right + 10 : box.left - 10 - w >= 8 ? box.left - 10 - w
      : r.right + 10 + w > innerWidth - 8 ? r.left - 10 - w : r.right + 10;
    t.style.left = Math.max(8, left) + 'px'; t.style.top = Math.max(8, Math.min((roomOn ? innerHeight : $('pAp').getBoundingClientRect().top) - t.offsetHeight - 8, r.top)) + 'px';
    termBoard();
  }
  const deny = el => { sfx('deny'); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
  function floatAt(el, text, color) {
    const r = el.getBoundingClientRect(), f = document.createElement('span'); f.className = 'rfloat'; f.textContent = text; f.style.color = color;
    f.style.left = r.right + 6 + 'px'; f.style.top = r.top + 'px'; $('room').appendChild(f); setTimeout(() => f.remove(), D.room.roomFloaterSec * 1000);
  }
  const nextGrade = () => D.section.duels[duelNo];
  const foeName = g => D.fighters[R.foeAt(run, g)].name; // who stands at this grade in the run's section (run v0.18 2.5)
  function renderTop() {
    const max = R.playerMaxHp(run);
    // No line at the top (user request 2026-12-13, against room-screen 10-1.3): the bracket shows the duel to come and the next foe.
    // The duel's hp orb, filled by the run's hp, and the gold beside it (10-1.2).
    $('rGold').innerHTML = `<i class="coin"></i> ${run.gold}`; $('rGold').dataset.hint = `골드 ${run.gold}`;
    $('pHpBar').style.height = (100 * run.hp) / max + '%'; $('pHp').textContent = `${run.hp} / ${max}`; $('pInfo').innerHTML = '';
  }
  // The build as the duel will get it (rules.js applyBuild).
  const builtP = () => R.newDuel(nextGrade(), run.hp, null, run).p;
  // Each menu's content: groups { lab, cells, cls } (a cell null = a bought card, no cursor there) and html set before them.
  const SHOP_WPN = new Set(['sword', 'dagger', 'greatsword', 'rapier', 'flamesword']); // weapons with a lying-down shop drawing (assets/shop/item_<k>.png); the rest use the duel drawing
  const SHOP_PIC = { potion: 'item_potion', surge: 'item_surge', awaken: 'item_awaken', oil: 'item_oil', bomb: 'item_bomb' }; // 리소스 assets/shop/
  // The thing's own drawing (11-4.2) for the shop and the gear tab, '' when it has none (its icon is used then).
  // Every thing's picture drawn the same size (user request 2026-12-14): its empty margin cut off once, so the thing itself fills the square
  // (weapon files fill their image, the rest about 75%).
  const trimmed = new Map();
  window.__trim = img => {
    if (img.dataset.trim) return; img.dataset.trim = 1;
    // A tilted duel drawing (rwpn) grows by how thin it is: a long bow to a lying sword's length, a wide crossbow hardly at all.
    // It turns about its box's centre; a lopsided drawing (a crossbow) then sits off-centre, so it is moved back by the turned drawing's own centre.
    const tilt = (s, tx = 0, ty = 0) => { img.style.setProperty('--s', s); img.style.setProperty('--tx', tx * s * 100 + '%'); img.style.setProperty('--ty', ty * s * 100 + '%'); };
    if (trimmed.has(img.src)) { const [u, s, tx, ty] = trimmed.get(img.src); tilt(s, tx, ty); img.src = u; return; }
    const w = img.naturalWidth, h = img.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return;
    const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, -x0, -y0);
    const url = o.toDataURL(), s = 1 + 0.35 * (1 - Math.min(o.width, o.height) / Math.max(o.width, o.height));
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; // the drawing turned 45 degrees clockwise, about the trimmed box's centre
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (d[(y * w + x) * 4 + 3] > 8) {
      const a = (x - mx - (y - my)) / Math.SQRT2, b = (x - mx + (y - my)) / Math.SQRT2;
      if (a < a0) a0 = a; if (a > a1) a1 = a; if (b < b0) b0 = b; if (b > b1) b1 = b;
    }
    const L = Math.max(o.width, o.height), tx = -(a0 + a1) / 2 / L, ty = -(b0 + b1) / 2 / L;
    trimmed.set(img.src, [url, s, tx, ty]); tilt(s, tx, ty); img.src = url;
  };
  const thingPic = k => { const own = G[k] ? (G[k].slot === 'trinket' || SHOP_WPN.has(k)) && `item_${k}` : SHOP_PIC[k]; if (!own) return ''; const cut = trimmed.get(new URL(`assets/shop/${own}.png`, location.href).href); return cut ? `<img class="rpic" src="${cut[0]}" alt="" data-trim="1">` : `<img class="rpic" src="assets/shop/${own}.png" alt="" onload="__trim(this)">`; }; // once trimmed, a new board starts with the trimmed picture, not the padded one for a moment
  const wpnPic = f => { const c = trimmed.get(new URL(f, location.href).href); return c ? `<img class="rwpn" src="${c[0]}" alt="" data-trim="1" style="--s:${c[1]};--tx:${c[2] * c[1] * 100}%;--ty:${c[3] * c[1] * 100}%">` : `<img class="rwpn" src="${f}" alt="" onload="__trim(this)">`; }; // as rpic: the trimmed, tilted picture from the start
  const shopPic = k => thingPic(k) || (G[k]?.slot === 'weapon' && wpnPic(`assets/${HELD.weapons[k].file}`)) || ''; // else the weapon as drawn in the duel (11-4.1)
  // 팔기 (room-screen 11-7): sell = { list, sel } while my things' board is up on the cloth. list is fixed at opening, so a sold thing leaves its square empty.
  let sell = null;
  const sellable = () => [...['weapons', 'trinkets', 'items'].flatMap(w => run[w].filter(Boolean).map(t => ({ t, worn: true }))),
    ...run.storage.map(t => ({ t }))];
  const locate = t => { for (const w of ['weapons', 'trinkets', 'items', 'storage']) { const i = run[w].indexOf(t); if (i >= 0) return [w, i]; } return null; };
  function bodySell() {
    const cells = []; let gap = false;
    for (const e of sell.list) {
      if (!e.worn && !gap) { gap = true; if (cells.length) cells.push(null); } // worn first, a space, then storage (11-7.2)
      if (!locate(e.t)) { cells.push(null); continue; }
      const n = R.resaleOf(e.t), cur = sell.sel === e;
      const el = rcell(e.t, { bare: true, pic: shopPic(e.t.k), cls: (e.worn ? 'worn' : '') + (cur ? ' ssel' : ''), tip: thingTip(e.t) });
      el.insertAdjacentHTML('beforeend', `<span class="pr"><i class="coin"></i>${n}</span>` + (cur ? '<span class="sbtn">팔기</span>' : '')); // as the shop's prices (11-7.3~4)
      el._on = () => { // once: the 팔기 button; twice (or the button): sold (11-7.4~5)
        if (sell.sel !== e) { sell.sel = e; sfx('ok'); return renderRoom(); }
        if (R.sell(run, ...locate(e.t))) return deny(el);
        sell.sel = null; sfx('coin'); renderRoom(); floatAt($('rGold'), `+${n}`, 'var(--good)');
      };
      cells.push(el);
    }
    return { groups: [{ cells, cls: 'rrow sg sl' }] };
  }
  const closeSell = () => { sfx('cancel'); if (sell.sel) sell.sel = null; else { sell = null; rc.r = 1; rc.c = 2; } renderRoom(); }; // a choice first, then the board (11-7.4, 6)
  function bodyShop() {
    if (sell && !sell.list.some(e => locate(e.t))) sell = null; // all sold
    if (sell) return bodySell();
    const groups = [], row = [];
    { // the 4 things in one row, gear from the left then items, all one size (room-screen 11-5.1)
      for (let i = 0; i < run.shop.length; i++) {
        const k = run.shop[i];
        if (!k) { row.push(null); continue; }
        const price = R.priceOf(k), poor = run.gold < price, full = !R.hasRoom(run, k);
        row.push(rcell({ k }, { price, bare: true, pic: shopPic(k), cls: (poor ? 'poor' : '') + (full ? ' noroom' : ''), on: el => {
          const no = R.buy(run, i);
          if (no) return deny(el);
          sfx('coin'); renderRoom(); floatAt($('rGold'), `-${price}`, 'var(--bad)');
        } }));
      }
      groups.push({ cells: row, cls: 'rrow sg' });
    }
    const owned = sellable(), rp = R.rerollPrice(run), heal = D.room.heal, full = run.hp >= R.playerMaxHp(run), gain = R.healAmount(run), bare = !run.shop.some(Boolean);
    groups.push({ cls: 'rrow ssv', cells: [ // off the cloth on its right, top down: reroll, sell, heal (room-screen v0.76 11-2.3)
      rcell(null, { html: `<img class="ric" src="assets/shop/svc_reroll.png" alt=""><span class="pr"><i class="coin"></i>${rp}</span>`, cls: run.gold < rp ? 'poor' : bare ? 'poor full' : '', hint: `다시 뽑기, ${rp}골드`,
        tip: '', // no board: the picture, the price and the dim state say it (room-screen v0.76 11-2.3-1)
        on: el => { if (R.reroll(run, rng)) return deny(el); sfx('coin'); renderRoom(); floatAt($('rGold'), `-${rp}`, 'var(--bad)'); } }),
      rcell(null, { html: '<img class="ric" src="assets/shop/svc_sell.png" alt="">', hint: '팔기',
        tip: '', // no board, as above
        on: el => { if (!owned.length) return deny(el); sfx('ok'); sell = { list: owned, sel: null }; rc.r = rc.c = 0; rTipOk = false; kbOff(); renderRoom(); } }),
      rcell(null, { html: `<img class="ric" src="assets/shop/svc_heal.png" alt=""><span class="pr"><i class="coin"></i>${heal.price}</span>`, cls: run.gold < heal.price ? 'poor' : full ? 'poor full' : '', hint: `체력 회복, ${heal.price}골드`,
        // one sentence, no name or kind; Ctrl shows how it is counted (room-screen v0.76 11-2.3-2, duel-screen v2.00 22-38.13-1)
        tip: `<div class="dr"><div class="deff" style="border:none;margin:0;padding-top:0"><div>체력을 <span class="dmgR">${gain}</span><span class="dmgF">최대 체력(${R.playerMaxHp(run)})의 ${Math.round(heal.ratio * 100)}%</span> 회복한다.</div></div></div>`,
        on: el => { const g = R.heal(run); if (typeof g !== 'number') return deny(el); sfx('potion'); renderRoom(); floatAt($('rGold'), `-${heal.price}`, 'var(--bad)'); floatAt($('pPanel').querySelector('.bar'),`+${g}`, 'var(--good)'); } }),
    ] });
    return { groups };
  }
  // The loadout window (room-screen 12): on the left what goes to the duel, on the right what is left, each group in a named box.
  const kindCls = k => slotCls(k) || 'item';
  const gearOfSkill = s => [...run.weapons, ...run.trinkets].find(t => t && G[t.k].skill === s);
  function bodyLoad() {
    const p = builtP(), moved = () => { sfx('ok'); renderRoom(); };
    const cell = (el, dst, full) => { el._dst = dst; if (full) el._src = dst; return el; };
    const fresh = (el, on) => { if (on) el.insertAdjacentHTML('beforeend', '<i class="new"></i>'); return el; };
    // Worn: pressed, it goes back to storage (12-3.4).
    const worn = (where, kind) => run[where].map((t, i) => cell(t ? rcell(t, { bare: true, pic: shopPic(t.k), cls: kindCls(t.k), tip: where === 'items' && thingTip(t, carriedAs(t.k)), on: el => (R.unequip(run, where, i) ? deny(el) : moved()) })
      : rcell(null, { html: kind === 'weapon' ? '<img class="ghost" src="assets/shop/item_fist.png" alt="">' : '', cls: 'empty ' + kind, hint: '빈 칸' }), { tab: 'gear', where, i }, t)); // an empty one: its kind's dark colour, the weapon's a faint fist (room-screen 12-2.2)
    // pointed at, a stored thing shows its own board only, no compare (room-screen v0.92 12-4.2)
    const store = Array.from({ length: D.room.storage }, (_, i) => {
      const t = run.storage[i];
      return fresh(cell(t ? rcell(t, { bare: true, pic: shopPic(t.k), cls: pick && pick.src.where && pick.src.i === i ? 'held' : '', tip: thingTip(t, true), on: press }) : rcell(null), { tab: 'gear', where: 'storage', i }, t), t && run.newThings?.includes(t));
    });
    const face = s => icon(s); // the icon fills the cell; where it comes from is on its board (room-screen 15-5)
    const tipOf = s => { const g = gearOfSkill(s); return tipHtml(s, p, { src: g && thingName(g), srcPic: g && shopPic(g.k) }); };
    const slots = run.skillSlots.map((s, i) => {
      const out = () => { R.unslotSkill(run, i); moved(); };
      const el = cell(rcell(null, { html: `<span class="no">${i + 1}</span>${s ? face(s) : ''}`, cls: 'skill' + (s ? '' : ' empty'), hint: `${i + 1}. ${s ? A[s].label : '빈 칸'}`, tip: s && tipOf(s), on: s && out }), { tab: 'skill', slot: i }, s);
      if (s) el._x = out; // X: take it out too (12-5.3)
      return el;
    });
    const spare = R.skillsOf(run).filter(s => !run.skillSlots.includes(s)).map(s =>
      fresh(cell(rcell(null, { html: face(s), cls: 'skill' + (pick && pick.src.grid === s ? ' hot' : ''), hint: A[s].label, tip: tipOf(s), on: press }), { tab: 'skill', grid: s }, s), run.newSkills?.includes(s)));
    // The stats under the feet, with what is worn now (room-screen 12-6.6).
    const statRow = () => { const st = builtP().stats; return `<div class="lstat">${['str', 'dex', 'con', 'int'].map(k => `<span data-stat="${k}"><img src="assets/icons/dark/stat_${k}.png" alt="${STAT[k]}"><b>${st[k]}</b></span>`).join('')}</div>`; };
    const box = (name, cls, inner = '') => `<div class="lbox"><div class="lhd">${name}</div><div class="lin ${cls}">${inner}</div></div>`;
    return { cls: 'lb', html: `<div class="lwin use">${box('장비', 'lgear', '<div class="fig"><div class="rfig"></div></div>' + statRow())}${box('아이템', 'litems')}${box('장착한 행동', 'lacts')}</div><div class="lwin have">${box('보관함', 'lstore')}${box('보유 행동', 'lspare')}</div>`, groups: [
      { at: '.lgear', cls: 'col', cells: worn('weapons', 'weapon') }, { at: '.lgear', cls: 'col gt', cells: worn('trinkets', 'trinket') },
      { at: '.litems', cls: 'lrow', cells: worn('items', 'item') }, { at: '.lacts', cls: 'lrow', cells: slots },
      { at: '.lstore', cls: 'grid', cells: store }, { at: '.lspare', cls: 'grid', cells: spare },
    ] };
  }
  // Whether pressing src (a stored thing or a spare action) fills dst: the first free slot of its kind, or any of them when all are taken (12-3.1~3).
  function goes(src, dst) {
    if (!src || !dst || (src.grid ? dst.slot == null : src.where !== 'storage' || dst.where !== whereOf(run.storage[src.i].k))) return false;
    const free = (src.grid ? run.skillSlots : run[dst.where]).indexOf(null);
    return free < 0 || free === (src.grid ? dst.slot : dst.i);
  }
  const allowed = el => !pick || goes(pick.src, el._dst);
  const glow = src => { for (const el of rCells.flat()) if (el) el.classList.toggle('to', goes(src, el._dst)); }; // where a press would put it (12-4.1)
  // One free slot: there at once. None: pick = { src, back } waits for the slot to trade places with (12-3.2), the cursor on the first of them.
  function press(el) {
    const src = el._src, to = rCells.flatMap((row, r) => row.flatMap((x, c) => (x && goes(src, x._dst) ? [{ r, c, dst: x._dst }] : [])));
    sfx('ok');
    if (to.length === 1) dropFn(src, to[0].dst)();
    else { pick = { src, back: { r: rc.r, c: rc.c } }; rc.r = to[0].r; rc.c = to[0].c; }
    renderRoom();
  }
  function endPick() { rc.r = pick.back.r; rc.c = pick.back.c; pick = null; renderRoom(); }
  function pickOn(el) { dropFn(pick.src, el._dst)(); sfx('ok'); endPick(); }
  function cancelPick() { sfx('cancel'); endPick(); }
  // The bracket (room-screen 13): the section's four foes in duel order over the whole screen, each place fixed. No weapon names, numbers, stats or pattern as text.
  // A foe's front portrait: [file, the picture's width, the body's x, y, width, the body's width over the frame's], set by eye (UX 설계's draft).
  // shortcut: the beast has no front picture, so its idle one looks a little aside; swap it here when one is drawn.
  const FACE = { enemy: ['rig/turnaround/enemy/enemy_turnaround_alpha.png', 1536, 46, 203, 474, 0.9], shieldman: ['rig/turnaround/shieldman/shieldman_front_alpha.png', 1024, 281, 378, 444, 0.84], beast: ['held/beast_idle.png', 1536, 420, 643, 716, 1.12] };
  // The bracket as the one on the cell's wall (room-screen v0.83 13-1): one nailed paper sheet, four portrait cards, a grade strip on each card's top edge,
  // the next foe bright and raised, the waiting ones at half light, the beaten ones darker under a red X. No gold. Values from UX 설계's bracket-board.js.
  function face(g) {
    const [file, iw, x, y, w, over] = FACE[R.foeAt(run, g)], pw = 318, ph = 330, s = (pw * over * 1.02) / w, px = n => `calc(${n}px * var(--u1))`;
    return `<div class="art" style="left:${px((pw - w * s) / 2)};top:${px(ph * 0.05)};width:${px(w * s)};height:${px(ph)};background-image:url(assets/${file});background-size:${px(iw * s)} auto;background-position:${px(-x * s)} ${px(-y * s)}"></div>`;
  }
  function bodyBracket() {
    return `<div class="rbracket">` +
      `<div class="bsheet"><div class="bpaper"></div><div class="brow">${D.section.duels.map((g, i) =>
        `<div class="rb g-${g} ${i < duelNo ? 'won' : i === duelNo ? 'next' : 'wait'}"><div class="btab">${D.enemyGrades[g].label}</div><div class="pic">${face(g)}</div><div class="nm">${foeName(g)}</div></div>`).join('')}</div></div>` +
      `${run.weapons.some(Boolean) ? '' : '<div class="rwarn">⚠ 무기 없음</div>'}</div>`;
  }
  // Mouse rDrag in the build (3-4): what a drop does, or null where it cannot go.
  function dropFn(src, dst) {
    if (!src || !dst || src.tab !== dst.tab) return null;
    if (src.tab === 'skill') {
      if (src.slot != null && dst.slot != null) return src.slot === dst.slot ? null : () => R.moveSkill(run, src.slot, dst.slot);
      if (src.grid && dst.slot != null) return () => R.placeSkill(run, src.grid, dst.slot);
      if (src.slot != null && dst.grid) return () => R.unslotSkill(run, src.slot);
      return null;
    }
    if (src.where === dst.where && src.i === dst.i) return null;
    const t = run[src.where][src.i];
    if (dst.where === 'storage') {
      if (src.where === 'storage') return null;
      const o = run.storage[dst.i];
      if (o && R.fits(o.k, src.where)) return () => R.equip(run, dst.i, src.where, src.i); // swap places
      return run.storage.length < D.room.storage ? () => R.unequip(run, src.where, src.i) : null; // the one there stays in storage (3-4.5)
    }
    if (!R.fits(t.k, dst.where)) return null;
    if (src.where === 'storage') return () => R.equip(run, src.i, dst.where, dst.i);
    const o = run[dst.where][dst.i], go = () => R.swapSlots(run, src.where, src.i, dst.i, dst.where); // worn and item slots swap too (items.md 4)
    if (!o || R.fits(o.k, src.where)) return go;
    return run.storage.length < D.room.storage ? () => { R.unequip(run, dst.where, dst.i); go(); } : null; // what cannot sit there goes to storage (3-4.5)
  }
  const cellAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest('#rBody .rcell, #rBody .lspare'); }; // the spare box too: an action dropped anywhere in it comes out
  function dragMove(e) {
    if (!rDrag) return;
    if (!rDrag.on) {
      if (Math.hypot(e.clientX - rDrag.x, e.clientY - rDrag.y) < 6) return;
      // The picture alone follows, not its square, as big and as tilted as it sits there (user request 2026-12-15).
      const pic = rDrag.el.querySelector(':is(img, .tri):not(.src, .src *)'), cs = getComputedStyle(pic), g = rDrag.ghost = pic.cloneNode(true);
      rDrag.on = true; g.classList.add('rghost'); rDrag.w = pic.offsetWidth; rDrag.h = pic.offsetHeight;
      Object.assign(g.style, { width: rDrag.w + 'px', height: rDrag.h + 'px', objectFit: cs.objectFit, transform: cs.transform, fontSize: cs.fontSize, lineHeight: cs.lineHeight }); document.body.appendChild(g);
      rDrag.el.classList.add('rfrom');
      for (const row of rCells) for (const el of row) if (el && el !== rDrag.el) el.classList.add(dropFn(rDrag.el._src, el._dst) ? 'rok' : 'rno');
    }
    rDrag.ghost.style.left = e.clientX - rDrag.w / 2 + 'px'; rDrag.ghost.style.top = e.clientY - rDrag.h / 2 + 'px';
    const over = cellAt(e.clientX, e.clientY), fn = over && dropFn(rDrag.el._src, over._dst);
    // Over a square it can go in that holds a thing: the compare board; not over an empty one (3-4.3, 3-2.10).
    if (fn && over._dst.tab === 'gear' && run[over._dst.where][over._dst.i]) roomTip(compareTip(run[over._dst.where][over._dst.i], run[rDrag.el._src.where][rDrag.el._src.i]), over);
    else $('tip').classList.remove('on');
  }
  function dragEnd(e, cancel) {
    const d = rDrag; rDrag = null;
    if (!d || !d.on) return;
    d.ghost.remove(); rDragged = true; setTimeout(() => (rDragged = false));
    const over = !cancel && cellAt(e.clientX, e.clientY), fn = over && dropFn(d.el._src, over._dst);
    if (fn) { fn(); sfx('ok'); } else sfx(cancel ? 'cancel' : 'deny'); // back to its place (3-4.6)
    renderRoom();
  }
  addEventListener('pointermove', dragMove);
  $('room').addEventListener('dragstart', e => e.preventDefault()); // an icon's own image drag would swallow the pointer events
  addEventListener('pointerup', e => dragEnd(e));
  const KINDS = ['weapon', 'trinket', 'item'];
  let loadOn = false; // the loadout window was up at the last drawing
  function renderRoom() {
    if (rc.m !== 0 || rc.zone === 'menu') sell = null;
    renderTop();
    const load = rc.m === 1 && rc.zone !== 'menu';
    if (load) run.unslotted = false; // the dot on the gear box goes once the build is shown (feedback 5)
    else if (loadOn) run.newSkills = run.newThings = []; // the squares' marks go once the window closes (12-4.5)
    loadOn = load;
    run.storage.sort((a, b) => KINDS.indexOf(kindCls(a.k)) - KINDS.indexOf(kindCls(b.k))); // sorts itself (12-3.6)
    saveRun();
    // No title row and no X over the board (room-screen 11-1.1): Q, W, E change it, the 나가기 flag closes it.
    const body = $('rBody'); body.innerHTML = ''; body.className = 'panel ' + ['rshop', 'rload', 'rbk'][rc.m];
    rCells = [];
    if (rc.m === 0 || rc.m === 1) {
      const { groups, cls, html } = rc.m === 0 ? bodyShop() : bodyLoad();
      const box = document.createElement('div'); box.className = cls || ''; box.innerHTML = html || ''; body.appendChild(box);
      const fig = box.querySelector('div.rfig');
      if (fig) { // the figure holds the first weapon (room.md v0.14 2.3) and the shield
        const k = firstWeapon(), off = run.weapons.some(t => t && t.k === 'shield'), c = drawFigure(512, poseTex.p.idle.image, 'p', k, k && mainAt('p', 'idle', '', k, off), off && offAt('p', 'idle', '', k));
        c.className = 'rfig'; fig.replaceWith(c);
      }
      for (const { lab, cells, cls: gc, at } of groups) {
        const row = document.createElement('div'); row.className = gc;
        if (lab != null) row.innerHTML = `<span class="rlab">${lab}</span>`;
        const r = rCells.length;
        rCells.push(cells.map((el, c) => {
          if (!el) { row.appendChild(rcell(null)); return null; } // a bought card: an empty square, no cursor (room-screen 2.6)
          el.onmouseenter = () => { if (rc.zone !== 'pop' && !rDrag && allowed(el)) { rTipOk = true; setRc(r, c); } };
          el.onmouseleave = () => { if (rc.zone === 'pop') return; rTipOk = false; glow(pick?.src); $('tip').classList.remove('on'); }; // only the thing the mouse is on (11-6.3, 11-8)
          el.onclick = () => { if (rDragged || rc.zone === 'pop') return; if (pick) return allowed(el) ? pickOn(el) : cancelPick(); setRc(r, c); el._on(el); };
          if (el._src) el.onpointerdown = e => { if (e.button === 0 && rc.zone !== 'pop' && !pick) rDrag = { el, x: e.clientX, y: e.clientY, on: false }; };
          row.appendChild(el); return el;
        }));
        (at ? box.querySelector(at) : box).appendChild(row);
      }
      const spare = box.querySelector('.lspare'); if (spare) spare._dst = { tab: 'skill', grid: true };
      body.onclick = sell || pick ? e => { if (!e.target.closest('.rcell')) (pick ? cancelPick : closeSell)(); } : null; // a press off the things (11-7.4, 6, 12-3.2)
    } else if (rc.m === 2) {
      body.innerHTML = bodyBracket();
      // The one place for the cursor: '결투 시작', always at the bottom middle; it starts at once, no confirm window (13-1.6, 13-2.1).
      const go = rcell(null, { html: '<span class="nm">결투 시작</span>', cls: 'rgo', hint: '결투 시작', on: startDuel });
      go.onmouseenter = () => { if (rc.zone !== 'pop') setRc(0, 0); }; go.onclick = e => { e.stopPropagation(); startDuel(); };
      body.firstChild.appendChild(go); rCells = [[go]];
      body.onclick = e => { const r = body.querySelector('.bsheet').getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) $('rExit').click(); }; // only a press off the paper: back to the cell (room-screen v0.84 13-2.4)
    }
    rKeys(sell ? [['방향키', '이동'], ['Space', '고르기, 팔기'], ['Esc', sell.sel ? '취소' : '닫기']] : pick ? [['방향키', '고르기'], ['Space', '넣기'], ['Esc', '취소']] : rc.zone === 'pop' ? [['↑↓', '이동'], ['Space', '고르기'], ['Esc', '닫기']]
      : rc.zone === 'body' ? [['방향키', '이동'], ['Space', '확인'], ...(rc.m === 1 ? [['X', '행동 빼기']] : []), ['Esc', '닫기'], ['Enter', '대진표'], ['Tab', '살펴보기']]
      : [['클릭', '걷기'], ['Q', '상점'], ['W', '장비'], ['E', '대진표'], ['Enter', '대진표 열기'], ['Esc', '메뉴']]);
    // zone 'menu' is the cell with no board up; any other zone shows the board in the middle over a darkened cell (room-screen 10-4.1~2).
    $('room').classList.toggle('open', rc.zone !== 'menu'); $('room').classList.toggle('brk', rc.zone !== 'menu' && rc.m === 2);
    if (rc.zone !== 'menu') { rHover = null; renderer.domElement.style.cursor = ''; }
    if (rc.zone === 'body') { if (!fixRc()) { rc.zone = 'menu'; return renderRoom(); } setRc(rc.r, rc.c); }
    else if (rc.zone !== 'pop') $('tip').classList.remove('on');
  }
  // 나가기 (room-screen 11-1.3~4): the flag, or a press on the darkened cell outside the board: back to the cell from any step.
  // A thing held up is put back in the same press: it does not take a press of its own.
  $('rExit').onclick = $('rDim').onclick = () => { if (rDrag) return; if (pick) endPick(); if (rPop) closePop(); sfx('cancel'); rc = { zone: 'menu', m: rc.m }; renderRoom(); };
  // Key chips (room 9.1): 'Tab 살펴보기' alone; while Tab is held, every key this screen uses. rKeys() redraws the last list.
  let rKeyList = [];
  const rKeys = ks => { if (ks) rKeyList = ks; $('rKeys').innerHTML = ($('looks') ? rKeyList : [['Tab', '']]).map(([k, w]) => `<span class="keycell"><kbd>${k}</kbd>${w}</span>`).join(''); };
  let rTipOk = false; // the build's boards show only after the mouse or an arrow key (room 8.3)
  // After a buy the cursor's card may be gone: the nearest card left in that row, else the next row with one.
  function fixRc() {
    if (rCells[rc.r] && rCells[rc.r][rc.c]) return true;
    for (let d = 0; d < rCells.length; d++) for (const r of [rc.r + d, rc.r - d]) {
      const row = rCells[r]; if (!row) continue;
      const cs = row.map((el, c) => (el ? c : null)).filter(c => c != null);
      if (cs.length) { rc.r = r; rc.c = cs.reduce((a, c) => (Math.abs(c - rc.c) < Math.abs(a - rc.c) ? c : a), cs[0]); return true; }
    }
    return false;
  }
  function setRc(r, c) {
    rc = { zone: 'body', m: rc.m, r, c }; if (!pick) rcMemo[rc.m] = { r, c };
    for (const el of $('rBody').querySelectorAll('.cur')) el.classList.remove('cur');
    const el = rCells[r][c], kb = document.body.classList.contains('kbcur'), on = rTipOk && (kb || el.matches(':hover')); el.classList.add('cur');
    if (kb) el.scrollIntoView({ block: 'nearest' }); // the spare actions may roll (12-1.6)
    glow(pick ? pick.src : on && el._src);
    // every board: none until the mouse or an arrow key (11-6.3~4, 11-8); a buy moves the cursor off the mouse's empty square, so the mouse needs to be on it
    if (on) roomTip(el._tip, el); else $('tip').classList.remove('on'); // the cursor shows the square's own board; only a drag compares (3-2.10)
  }
  // The arrows move between squares as they sit on screen (3-2.4): the nearest one that way, straight ahead weighing more.
  function nearest(dx, dy) {
    const a = rCells[rc.r][rc.c].getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bs = Infinity;
    rCells.forEach((row, r) => row.forEach((el, c) => {
      if (!el || !allowed(el)) return;
      const b = el.getBoundingClientRect(), x = b.left + b.width / 2 - ax, y = b.top + b.height / 2 - ay;
      const ahead = x * dx + y * dy, side = Math.abs(x * dy - y * dx);
      if (ahead > 4 && ahead + 2 * side < bs) { bs = ahead + 2 * side; best = [r, c]; }
    }));
    return best;
  }
  // A small list beside a cell (action list, candidates) or the start window. items: { label, right, dim, tip, on }.
  function openPop(items, anchor) {
    const pop = $('rPop');
    pop.className = 'rpop panel on'; pop.innerHTML = '';
    const box = pop;
    rPop = { items, i: 0, els: items.map((it, i) => {
      const d = document.createElement('div');
      d.className = 'ri' + (it.dim ? ' dim' : ''); d.innerHTML = `<span>${it.label}</span>${it.right ? `<span>${it.right}</span>` : ''}`;
      d.onmouseenter = () => popCur(i); d.onclick = () => { popCur(i); popPick(); };
      if (it.line) box.appendChild(document.createElement('hr'));
      if (it.head) box.insertAdjacentHTML('beforeend', `<div class="rhead">${it.head}</div>`);
      box.appendChild(d); return d;
    }), back: rPop ? rPop.back : rc }; // a list opened from a list (바꾸기, 장착) closes back to the square
    rc = { ...rPop.back, zone: 'pop' }; fitDice(rPop.els);
    const r = anchor.getBoundingClientRect(); pop.style.left = (roomOn ? r.right + 8 : r.left) + 'px'; pop.style.top = (roomOn ? r.top : r.top - pop.offsetHeight - 14) + 'px'; // in the duel over its hotbar cell
    if (roomOn) rKeys([['↑↓', '이동'], ['Space', '고르기'], ['Esc', '닫기']]); else $('okWord').textContent = '고르기';
    kbOff(); popCur(0);
  }
  function popCur(i) {
    rPop.i = i; rPop.els.forEach((d, j) => d.classList.toggle('cur', j === i));
    const it = rPop.items[i], d = rPop.els[i];
    if (it.target) markAxes();
    if (it.target || document.body.classList.contains('kbcur') || d.matches(':hover')) roomTip(it.tip, d); else $('tip').classList.remove('on');
  }
  function popPick() { const it = rPop.items[rPop.i]; if (it.dim) return deny(rPop.els[rPop.i]); it.on(); }
  const hidePop = () => { $('rPop').className = 'rpop panel'; rc = rPop.back; rPop = null; };
  function closePop() { if (!rPop) return; hidePop(); if (roomOn) renderRoom(); else if (loot) { loot.wield = null; $('tip').classList.remove('on'); drawSlots(); } else paintCur(); }
  let popShutAt = -1e9;
  addEventListener('pointerdown', e => { if (rPop && !roomOn && e.button === 0 && !e.target.closest('#rPop, #kOk, #undo1')) { popShutAt = performance.now(); closePop(); } });
  function popKey(k) {
    const n = rPop.items.length;
    if (k === 'Escape') { sfx('cancel'); closePop(); }
    else if (k === 'Space') popPick();
    else if (k === 'ArrowUp') { if (rPop.i > 0) { sfx('move'); popCur(rPop.i - 1); } }
    else if (k === 'ArrowDown') { if (rPop.i < n - 1) { sfx('move'); popCur(rPop.i + 1); } }
  }
  // The arenas: the next duel's, then the one of the duel after it, read while the player is in the cell.
  const arenaOf = g => R.newDuel(g, null, null, run).arena;
  function preloadPits() {
    const g = D.section.duels[duelNo + 1], after = g ? arenaOf(g) : D.section['arena' + (run.section + 1)];
    loadPit(arenaOf(nextGrade())).then(() => after && loadPit(after)).catch(e => console.warn('경기장을 못 읽음', e)); // startDuel asks again
  }
  // 결투 시작 pressed before its arena came: the cell holds still (body.loading) and the duel starts by itself once it is here.
  // shortcut: only the pointer tells of the wait, until UX 설계 settles what to show.
  let pitWait = null; // the st of the press: a new run started meanwhile does not go into the duel
  async function waitPit(opts) {
    const first = !pitWait;
    pitWait = st;
    if (!first) return;
    document.body.classList.add('loading');
    let ok = true;
    try { await loadPit(arenaOf(nextGrade())); } catch (e) { ok = false; console.warn('경기장을 못 읽음', e); sfx('deny'); }
    ok &&= pitWait === st; pitWait = null; document.body.classList.remove('loading');
    if (ok) startDuel(opts);
  }
  function startDuel(opts) {
    if (!pits[arenaOf(nextGrade())]) return waitPit(opts);
    if (breathOn) { breathOn = false; hintsSeen.duelStart = true; try { localStorage.setItem('kc.hints', JSON.stringify(hintsSeen)); } catch (e) { /* shown again next time */ } }
    closePop(); roomOn = false; document.body.classList.remove('inRoom'); $('room').classList.remove('on', 'open'); $('tip').classList.remove('on');
    room.visible = false; spr.e.g.visible = true; spr.p.g.scale.setScalar(1); lookAt.p = null; roomWalk = []; rHover = null; renderer.domElement.style.cursor = '';
    sfx('go'); newDuel({ hall: !(opts && opts.ap != null) && qs.get('prep') !== '0', ...opts }); playSong(st.e.grade); // ?prep=0, check-only: no corridor
  }
  function enterBody() {
    if (roomWalk.length) { roomWalk = []; setPose('p', 'idle'); } // the figure stops while a board is up (room.md 5.8)
    if (rc.m === 2) lookOff();
    const memo = rc.m === 2 ? { r: 0, c: 0 } : rcMemo[rc.m] || { r: 0, c: 0 }; // the bracket: the start button (4.9)
    rc = { zone: 'body', m: rc.m, r: memo.r, c: memo.c }; rTipOk = false; kbOff(); sfx('ok'); renderRoom(); // a board opened: the confirm sound (duel-screen 15, room-screen 11-8)
  }
  // Keys (room-screen 조작): the duel screen's console keys.
  function roomKey(e) {
    const k = e.code;
    if (pitWait) return; // the duel is about to start
    rBack = false; // a key cuts the walk back from the bracket like a click (room-screen v0.89 10-3.3-2)
    if (rDrag && rDrag.on) { if (k === 'Escape') dragEnd({}, true); return; } // Esc or right click cancels a rDrag (3-4.6)
    // Enter: open the bracket with the cursor on '결투 시작'; once more there starts the duel (room-screen v0.12 5.2).
    if ((k === 'Enter' || k === 'NumpadEnter') && sell && rc.zone === 'body') { const el = rCells[rc.r][rc.c]; return el && el._on(el); } // Enter twice sells too (11-7.4)
    if (k === 'Enter' || k === 'NumpadEnter') { if (rc.zone === 'body' && rc.m === 2) return startDuel(); if (rc.zone === 'menu') return toLight(); if (rPop) closePop(); pick = null; rc = { zone: 'menu', m: 2 }; return enterBody(); }
    if (rc.zone === 'pop') return popKey(k);
    if (pick) { // picking the other side: the cursor stays there (3-3.5~6)
      if (k === 'Escape') cancelPick();
      else if (k === 'Space') pickOn(rCells[rc.r][rc.c]);
      else if (k.startsWith('Arrow')) { const to = nearest(k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0, k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0); if (to) { sfx('move'); setRc(...to); } }
      return;
    }
    const q = ['KeyQ', 'KeyW', 'KeyE'].indexOf(k);
    if (q >= 0) { sell = null; rc = { zone: 'menu', m: q }; return enterBody(); }
    if (rc.zone === 'menu') return; // the cell: walked with the mouse only (room-screen 10-5.1)
    const el = rCells[rc.r][rc.c];
    if (k === 'Escape' && sell) return closeSell();
    if (k === 'Escape') { sfx('cancel'); rc = { zone: 'menu', m: rc.m }; return renderRoom(); }
    if (k === 'Space') return el._on(el);
    if (k === 'KeyX') return el._x ? el._x() : undefined;
    if (k.startsWith('Arrow')) {
      const dx = k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0, dy = k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0, to = nearest(dx, dy);
      if (to) { sfx('move'); rTipOk = true; setRc(...to); } // the arrows stay inside the board (10-4.6)
    }
  }
  // The run is kept on coming into the room and after every change there (run.md 7.1), never by a game opened with a check-only address option,
  // nor behind the title, where a run not yet chosen stands ready.
  const SAVE = 'kc.run';
  const saveRun = () => { if (!DIRECT && !tEl('title').classList.contains('on')) keep('localStorage', SAVE, R.packRun(run, duelNo)); };
  const dropSave = () => { if (!DIRECT) keep('localStorage', SAVE, null); };
  function openRoom(again) { // again: the kept run's room, its shop as it was
    endLoot();
    stopSong(0);
    if (!again) R.enterRoom(run, rng);
    if (cheerOn && ac) { const t = ac.currentTime, g = cheerOn.g.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + CROWD_FADE); try { cheerOn.src.stop(t + CROWD_FADE); } catch (e) { /* already over */ } cheerOn = null; } // no cheering in the cell
    roomOn = true; document.body.classList.add('inRoom'); document.body.classList.remove('prepCam'); rc = { zone: 'menu', m: 0 }; rcMemo = {}; rPop = null; pick = rDrag = null;
    $('rPop').classList.remove('on'); $('rPop').replaceChildren();
    $('end').classList.remove('on'); $('room').classList.add('on');
    // Into the cell (room.md 5.5): the arena and the foe go, the figure stands on Spawn_player facing the camera.
    arena.pit.visible = false; room.visible = true; spr.e.g.visible = false; spr.p.castPivot.visible = false;
    spr.p.g.scale.setScalar(D.fx.roomBodyScale); // larger in the cell only (room.md 5.5-1)
    const sp = room.getObjectByName('Spawn_player').position, s = spr.p;
    s.cur.set(sp.x, 0, sp.z); s.from.copy(s.cur); s.target.copy(s.cur); s.t = 1; s.dash = s.bump = null; roomWalk = []; markLeft = 0; inLight = fromLight = rBack = false;
    lookAt.p = new THREE.Vector3(sp.x, 0, sp.z + 2); spr.p.off = false; hold('p', null); setPose('p', 'idle', true); // empty hands in the cell (room.md 5-2, user decision 2026-12-14)
    renderRoom(); preloadPits();
  }
  // The cell's mouse (room-screen 10-2, 10-5): pointing at a place lights it, pressing it opens its board; pressing the floor walks there.
  const ray = new THREE.Raycaster(), rMouse = new THREE.Vector2(), floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), rFloor = new THREE.Vector3();
  // 결투 시작 (room-screen v0.80 10-3.3): pressing it or Enter walks the figure into the light, which opens the bracket (walkStep); closing that
  // bracket without starting walks it back to where it stood at first, deaf to input on the way.
  function walkHome(pt) {
    const ok = walkable(pt.x, pt.z), to = ok ? walkIdx(pt.x, pt.z) : nearestWalk(pt), goal = ok ? pt.clone().setY(0) : cellPt(to);
    roomWalk = walkPath(spr.p.cur, to, goal); walkSpeed = D.room.walkSpeed; if (roomWalk.length) setPose('p', 'move');
  }
  function toLight() { if (inLight) { fromLight = true; rc = { zone: 'menu', m: 2 }; return enterBody(); } walkHome(SPOTS.find(p => !p.objs.length).mid); }
  function lightClosed() { if (!fromLight || rc.zone !== 'menu') return; fromLight = false; rBack = true; walkHome(room.getObjectByName('Spawn_player').position); }
  function spotUnder(e) {
    rMouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(rMouse, camera);
    if (rHover?.objs.length && ray.ray.intersectsBox(rHover.box)) return rHover; // inside the pointed thing's box it stays pointed: no on-off at its edge (room-screen 15-4)
    const hit = ray.intersectObjects(SPOTS.flatMap(p => p.objs), true)[0];
    if (hit) return SPOTS.find(p => p.objs.some(o => o === hit.object || o.getObjectById(hit.object.id)));
    const at = ray.ray.intersectPlane(floorPlane, rFloor);
    return at && lightAt(at.x, at.z) ? SPOTS.find(p => !p.objs.length) : null; // the light on the floor (결투 시작)
  }
  renderer.domElement.addEventListener('pointermove', e => {
    if (!roomOn || rc.zone !== 'menu') return;
    rHover = spotUnder(e); renderer.domElement.style.cursor = rHover ? 'pointer' : '';
  });
  renderer.domElement.addEventListener('pointerleave', () => { rHover = null; }); // onto the top line or the orb: the rim goes (10-2.3)
  renderer.domElement.addEventListener('click', e => {
    if (!roomOn || rc.zone !== 'menu') return;
    rBack = false; // a click cuts the walk back from the bracket (room-screen v0.89 10-3.3-2)
    const p = rHover = spotUnder(e); renderer.domElement.style.cursor = p ? 'pointer' : '';
    if (p && !p.objs.length) return toLight(); // 결투 시작: walked to first (room-screen v0.80 10-3.3-2)
    if (p) { rc = { zone: 'menu', m: p.m }; return enterBody(); } // at once, no walking there (room.md 5.7)
    const at = ray.ray.intersectPlane(floorPlane, new THREE.Vector3());
    if (!at) return;
    // A press on a wall or a thing: no mark, the nearest place that can be walked to (10-5.2).
    const ok = walkable(at.x, at.z), to = ok ? walkIdx(at.x, at.z) : nearestWalk(at), goal = ok ? at.setY(0) : cellPt(to);
    roomWalk = walkPath(spr.p.cur, to, goal); walkSpeed = D.room.walkSpeed; // fixed, whatever the stats (room.md 5.6-1)
    if (ok) { clickMark.position.set(goal.x, 0.02, goal.z); markLeft = MARK_SEC; }
    if (roomWalk.length) setPose('p', 'move');
  });
  // A new run (run.md 6.1): section 1's room, gold, gear and hp as a run starts. The arena behind is set for the first duel.
  let tutOff = false; // the title's 새 게임 window: tutorial off, no first-duel or collecting hints this run
  function startRun() {
    hintsSeen = tutOff ? { off: true } : {}; breathOn = !DIRECT && !tutOff; try { localStorage.setItem('kc.hints', JSON.stringify(hintsSeen)); } catch (e) { /* shown again anyway */ } // the first-duel hints come back every new run, a continued one keeps them (run.md 9)
    run = R.newRun(rng); duelNo = Q.duel ? Math.min(Q.duel, D.section.duels.length) - 1 : 0;
    if (Q.gold !== null) run.gold = Q.gold;
    newDuel({ behind: true }); openRoom(); showReward();
  }
  // The kept run's room, or a new run's; returns where the kept one stands.
  function bootRun() {
    const s = DIRECT ? null : R.readRun(kept('localStorage', SAVE));
    if (!s) return void startRun();
    try { run = s.run; duelNo = s.duel; newDuel({ behind: true }); openRoom(true); showReward(); } catch (e) { console.warn('저장을 못 이어 감', e); return void startRun(); } // never a game that cannot open
    return { section: run.section, duel: duelNo };
  }
  // Both leave a turn under way by loading the page anew: nothing has to stop it half way.
  function freshRun() {
    if (busy) { dropSave(); keep('sessionStorage', 'kc.new', '1'); return location.reload(); }
    tEl('title').classList.remove('on'); startRun();
  }
  function toTitle() {
    if (busy) return location.reload();
    tEl('title').classList.add('on'); tButton(false, bootRun());
  }
  function newDuel(opts = {}) {
    st = R.newDuel(D.section.duels[duelNo], run.hp, run.items.map(t => t && t.k), run); // the run's hp, items and build (room)
    usePit(st.arena);
    if (Q.ehp) st.e.hp = Math.min(st.e.hp, Q.ehp); // check-only ?ehp
    endLoot(); endLose(); killer = ''; felled = false; spr.e.g.visible = !roomOn; prep = null; hall.visible = false; crowd(null);
    eLook.pin = eLook.body = eLook.port = false; clearTimeout(spr.e.poseTimer); spr.e.fig = $('portE').dataset.fig = figOf(st.e.foe); sizeTo(spr.e, spr.e.fig); spr.e.pose = 'idle'; // the last foe's pose may not be among this one's
    spr.p.out = spr.e.out = false; spr.e.off = !!foeHeld(st.e.foe, 'off');
    grab(firstWeapon()); hold('e', foeHeld(st.e.foe, 'melee')); // (UX 9-8)
    $('eName').textContent = st.e.name; // the name only: no grade, no duel number here (UX 10-6.1)
    $('logBody').innerHTML = '';
    const nth = st.nth = duelNo + (run.section - 1) * D.section.duels.length; // the run's first two duels are set (run.md 9절 1-0-4, 1-0-5, 1-2-1)
    const set = !hintsSeen.off; // tutorial off: no fixed faces, hits or enemy turns either (run.md 9절 8); kc.hints lives as long as the run
    if (nth === 0 && set) { st.fixed = D.section.firstDuel; st.e.script = { acts: ['melee'], loop: true }; }
    if (nth === 1 && set) st.e.script = { acts: ['ranged', 'melee'] };
    foldLog(true); // the log board starts each duel folded (UX 2.1)
    $('end').classList.remove('on');
    busy = false; tipOk = false; kbOff();
    syncPositions(true); drawFallen();
    if (opts.hall) return enterHall();
    openView();
    beginTurn(opts.behind);
    if (opts.ap != null) { st.p.ap = opts.ap; log(`예시: 거리 ${m(R.dist(st))}, 플레이어 AP ${opts.ap}로 시작. 정신 집중을 골라 보세요.`); hud(); }
  }
  function openView() { // the view a duel opens with
    // A duel starts with the line at startAngle (UX 8-9), measured at the view width the duel opens with.
    cam.yaw = 0; cam.pan.set(0, 0, 0); cam.zoom = 1; cam.set = null; cam.wasPick = false; cam.vo = cam.wd = cam.md = null;
    cam.d = fitD(viewArea(), D.camera.fitMargin);
    camTurn(Infinity, spr.p.cur, spr.e.cur, [D.camera.startAngle, D.camera.startAngle]);
    cam.close = cam.out = cam.punch = cam.tw = cam.ht = cam.heldAt = null; cam.stop = false; cam.ev = null; cam.evp = 0; cam.goal = cam.base = cam.yaw; wallTurn = false;
    for (const s of Object.values(spr)) s.dustLeft = 0;
    cam.freeze = cam.shake = cam.leadBack = cam.lag = 0; cam.lead.set(0, 0, 0); cam.peek.set(0, 0, 0);
    // The duel's first frame already has the automatic view (8-1-0-5-1): set here, after the start angle, with the width taken at once.
    for (const x of [spr.p, spr.e]) x.g.position.copy(x.cur); // the frame has not placed the figures yet: the room's are still there
    camSetNow(); cam.d = cam.set.d; cam.wasPick = true;
  }

  // ---------- before a duel: the corridor (duel.md 6, stage-screens.md 2) ----------
  // Its own place like the cell, the arena hidden: the player walks up it, may use things on itself, and at its end comes in by the near door.
  // assets/corridor.glb: 9.2 m by 2.8 m, its door at -z; the walk is hallM long in its middle.
  const HALL = { w: new THREE.Box3().setFromObject(hall.getObjectByName('Floor')).max.x * 2, tilt: (D.prep.hallTiltDeg * Math.PI) / 180, d: D.prep.hallCamM, start: D.prep.hallStartM, behind: D.prep.hallBehindM, z0: D.prep.hallZ0, z1: D.prep.hallZ1, wall: 2.53, gap: D.prep.hallGap, low: D.prep.hallLow }; // wall: the top of the door's wall (m); gap, low: parts of the screen's height, the dark left over that wall and the lowest the feet go (user request 2026-12-17); start: where the player stands first (user request 2026-12-16); then the view: how far, and how far along it looks
  const hallEnd = -D.prep.hallM / 2;
  hall.visible = false; scene.add(hall);
  // The pointed-at door's rim (stage-screens.md 2.9-1), in the cell's way: the frame's own pixels marked, and a copy of it a little smaller about the
  // opening's middle, so a band shows along the opening's edge; a strip closes it on the floor.
  const DOOR = { half: 0.95, top: 1.8, z: hallEnd }; // the opening (m)
  const doorHalo = new THREE.Group();
  {
    const frame = hall.getObjectByName('Frame'), z = frame.position.z, mid = DOOR.top / 2;
    frame.traverse(x => { if (x.isMesh) x.material = Object.assign(x.material.clone(), { stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }); });
    const ink = HALO.clone(); ink.color.set(0x17110d);
    for (const [w, mat, order] of [[0.1, ink, 4.9], [0.07, HALO, 5]]) { // gold alone is lost on the lit doorway: an ink line inside it, as on the arrow
      const g = new THREE.Group(), f = frame.clone(), sill = new THREE.Mesh(new THREE.PlaneGeometry(1.4, w).translate(0, w / 2, z + 0.4), mat); // between the pillars' feet, at the lit floor's edge
      g.add(f); f.position.y -= mid; g.position.y = mid; g.scale.set(1 - w / DOOR.half, 1 - w / mid, 1);
      f.traverse(x => { if (x.isMesh) { x.material = mat; x.renderOrder = order; } }); sill.renderOrder = order; doorHalo.add(g, sill);
    }
    doorHalo.visible = false; hall.add(doorHalo);
  }
  const standAt = z => { const s = spr.p; s.cur.set(0, 0, z); s.from.copy(s.cur); s.target.copy(s.cur); };
  const inHall = () => !!prep && prep.phase === 'hall';
  // phase: 'hall' (walking and using), then 'in' (walking to its place), 'foe' (the view on the foe), 'back' (to the duel's opening view). using: an
  // action is being shown. shut: how far the door has come down, 0 to 1. at: when the phase began. dock: the hotbar's width in the duel.
  function enterHall() {
    busy = false; picks = []; eActs = []; revealed = false; skillHot = apNew = false; buffOn.p = buffOn.e = false;
    R.startPrep(st); hud(); // laid out once as in the duel, so the hp orb keeps its place there
    prep = { phase: 'hall', using: false, shut: 0, at: performance.now(), dock: $('dock').offsetWidth };
    busy = true; document.body.classList.add('prepping');
    hall.visible = true; arena.pit.visible = spr.e.g.visible = false;
    standAt(HALL.start); lookAt.p = new THREE.Vector3(0, 0, 0); setPose('p', 'idle', true); roomWalk = []; crowd('crowdHall');
    cam.tw = cam.ht = null; cam.yaw = cam.goal = 0;
    hud();
  }
  function fitHall() { // nothing to use: no row and no resources; else the row in the middle, the orb where it is in the duel
    const d = $('dock'), a = $('pAp'), k = a.getBoundingClientRect().width / a.offsetWidth || 1; // k: the row's zoom
    d.style.margin = '0'; d.style.minWidth = a.offsetWidth + 34 / Math.min(1, k) + 'px'; // past the resources by 16 px and over each side, even with one cell (2.2)
    d.classList.toggle('down', !inHall() || !barCells().length);
    d.style.margin = `0 ${Math.max(0, (prep.dock - d.offsetWidth) / 2)}px`;
  }
  async function useInHall(a) {
    if (prep.using || !inHall()) return;
    const me = prep; me.using = me.quiet = true; $('tip').classList.remove('on'); roomWalk = []; setPose('p', 'idle');
    await R.usePrep(st, a, ctx);
    if (guide?.k === 'hall') { guideDone(); queueMicrotask(nextHint); } // the corridor's guide step: used, so the dark lifts
    me.using = false;
    if (prep === me) hud();
  }
  // quiet: no board after a use until the mouse has left the cells, so the pose and the effect stay in view (2.8). Also when the used cell went from under it.
  document.addEventListener('pointermove', e => { if (prep && !(e.target.closest && e.target.closest('#bar .hc'))) prep.quiet = false; });
  function walkHall(x, z) { if (!prep.using) walkTo([new THREE.Vector3(Math.max(-HALL.w / 2 + 0.4, Math.min(HALL.w / 2 - 0.4, x)), 0, Math.max(hallEnd, Math.min(-hallEnd, z)))]); }
  const hallIn = () => { if (inHall() && performance.now() - prep.at >= D.fx.windowLockSec * 1000) walkHall(0, hallEnd); }; // not on from the press that started the duel
  $('hDoor').onclick = hallIn;
  function hallKey(k) {
    if (!inHall()) return;
    if (k === 'Enter') return hallIn();
    const cell = barCells().find(b => b.dataset.k === ({ Minus: '-' }[k] || k.replace(/^(Digit|Key)/, '')));
    if (cell) cell.click();
  }
  // prepCam: from the corridor's end the orb hides too, until the duel's screen (stage-screens 2.10)
  function prepTo(phase) { document.body.classList.add('prepCam'); prep.phase = phase; prep.at = performance.now(); prep.from = { yaw: cam.yaw, c: cam.c.clone(), d: cam.d, x: cam.vo.x, y: cam.vo.y }; }
  function enterArena() { // the corridor's end: in by the near door and on to the duel's place by itself (6.4)
    $('hallHint').classList.remove('on');
    lookOff(); $('tip').classList.remove('on'); $('hDoor').hidden = true;
    hall.visible = false; arena.pit.visible = spr.e.g.visible = true; renderer.domElement.style.cursor = '';
    prepTo('in'); hud(); crowd('crowdArena');
    standAt(st.arena + 1); walkTo([new THREE.Vector3(st.p.pos.x, 0, st.p.pos.z)]);
    cam.c.set(0, BODY.h / 2, st.arena - D.prep.entryCamM); cam.d = CAM_FULL * D.prep.entryCamMul; // the door in view whatever the arena's size
    cam.vo = { x: 0, y: 0 };
  }
  function prepFrame(dt, now) {
    const s = spr.p, t = (now - prep.at) / 1000, P = D.prep;
    walkStep(dt);
    if (inHall()) {
      cam.vo = { x: 0, y: 0 }; cam.yaw = 0; cam.d = HALL.d; cam.c.set(0, BODY.h / 2, Math.max(HALL.z0, Math.min(HALL.z1, s.cur.z + HALL.behind))); viewAt(HALL.tilt);
      const feet = toScreen(s.cur).y; // the picture moved so the door's wall stays the same gap under the screen's top
      cam.vo.y = Math.max(toScreen(tmpV.set(0, HALL.wall, hallEnd - 0.3)).y - HALL.gap * innerHeight, feet - HALL.low * innerHeight); viewAt(HALL.tilt);
      const b = $('hDoor'), at = (x, y) => toScreen(tmpV.set(x, y, DOOR.z)), name = b.firstElementChild; b.hidden = false;
      const q = at(0, NEAR_DOOR.top), l = at(-DOOR.half, 0), r = at(DOOR.half, 0), top = Math.max(8, q.y - name.offsetHeight); // the button: the opening, with the name and the arrow on its top
      b.style.left = l.x + 'px'; b.style.width = r.x - l.x + 'px'; b.style.top = top + 'px'; b.style.height = l.y - top + 'px';
      doorHalo.visible = b.matches(':hover');
      if (s.cur.z <= hallEnd + 1e-3 && !roomWalk.length) { enterArena(); viewAt(); } // the arena's first frame is already in its own view
      return;
    }
    if (s.cur.z < st.arena - P.gateShutM && prep.shut < 1) { if (!prep.shut) sfx('block'); prep.shut = Math.min(1, prep.shut + Math.max(dt / P.gateSec, 0.01)); }
    const go = (to, k) => { const a = prep.from, q = 1 - (1 - k) * (1 - k), mix = (x, y) => x + (y - x) * q; cam.yaw = mix(a.yaw, to.yaw); cam.c.lerpVectors(a.c, to.c, q); cam.d = mix(a.d, to.d); cam.vo = { x: mix(a.x, to.x), y: mix(a.y, to.y) }; };
    if (prep.phase === 'in') { if (!roomWalk.length) { lookAt.p = null; prepTo('foe'); spotlight('e'); } }
    else if (prep.phase === 'foe') {
      go({ yaw: 0, c: spr.e.cur.clone().setY(tall('e') / 2), d: CAM_FULL * P.foeCamMul, x: 0, y: 0 }, Math.min(1, t / (P.foeSec * P.foeZoomRatio)));
      if (t >= P.foeSec) {
        prepTo('back'); openView(); crowd(null); // after the foe's close-up the duel is quiet
        prep.to = { yaw: cam.yaw, c: new THREE.Vector3(cam.set.x, BODY.h / 2, cam.set.z), d: cam.set.d, x: cam.set.ox, y: cam.set.oy };
        go(prep.to, 0);
      }
    } else {
      go(prep.to, Math.min(1, t / P.backSec));
      if (t >= P.backSec) { prep = null; $('dock').style.margin = $('dock').style.minWidth = ''; document.body.classList.remove('prepping', 'prepCam'); openView(); busy = false; tipOk = false; R.endPrep(st); beginTurn(); return; }
    }
    viewAt();
  }
  function viewAt(tilt) { // the camera from cam: looked-at point, distance, yaw and picture shift; tilt above the floor, else the duel's
    const up = tilt ? Math.sin(tilt) : CAM_DIR.y, flat = tilt ? Math.cos(tilt) : Math.hypot(CAM_DIR.x, CAM_DIR.z), f = camFwd();
    camera.setViewOffset(innerWidth, innerHeight, cam.vo.x, cam.vo.y, innerWidth, innerHeight);
    camera.position.set(cam.c.x - f.x * flat * cam.d, cam.c.y + up * cam.d, cam.c.z - f.z * flat * cam.d); camera.lookAt(cam.c); camera.updateMatrixWorld();
  }
  renderer.domElement.addEventListener('click', e => {
    if (!inHall()) return;
    rMouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(rMouse, camera);
    const at = ray.ray.intersectPlane(floorPlane, new THREE.Vector3());
    if (at) walkHall(at.x, at.z); else walkHall(0, hallEnd); // above the floor's far edge: the door
  });

  // ---------- collecting after a won duel (duel.md 7, stage-screens.md 1) ----------
  // The crowd throws coins as the foe falls (throwCoins); once the reward is settled the player walks the arena (loot): coins near it come by
  // themselves, a pressed item is walked to, and the near door or the end of the time leads out. After the run's last duel it is the ending.
  const L = D.loot, coins = new Set();
  const coinMesh = coinArt.getObjectByName('Coin');
  Object.assign(coinMesh.material, { depthTest: false, transparent: true }); // over the door's frame too (1-2.7)
  function throwCoins(n) {
    R.coinSpots(n, st.arena, st.p.pos, rng).forEach((p, i) => {
      const o = coinMesh.clone(), a = 2 * Math.PI * rng(), r = st.arena + L.coinFromM; // from a place in the stands
      o.visible = false; scene.add(o);
      coins.add({ o, from: new THREE.Vector3(r * Math.sin(a), L.coinFromY, r * Math.cos(a)), to: new THREE.Vector3(p.x, 0, p.z), at: performance.now() + i * L.throwGapSec * 1000 });
    });
  }
  function coinFrame(now) {
    for (const c of coins) {
      const t = (now - c.at) / 1000 / L.throwSec;
      if (c.down || t < 0) continue;
      c.o.visible = true; c.down = t >= 1;
      c.o.position.lerpVectors(c.from, c.to, Math.min(1, t)); c.o.renderOrder = c.down ? 3 : 40; // on the floor: under the figures
      if (c.down) { c.o.rotation.x = 0; sfx('coin', true); } else { c.o.position.y += L.coinArc * t * (1 - t); c.o.rotation.x = t * L.coinHalfTurns * Math.PI; }
    }
  }
  // ending: the run's last. left: seconds; goal: the thing walked to; out: walking out; swap: { t, at } while a slot is chosen; gone: leaving. at: when it opened.
  function startLoot(ending) {
    cam.pan.set(0, 0, 0); cam.zoom = 1; cam.back = 0; cam.lootBase = null; // collecting starts on the fitted view
    loot = { ending, left: L.sec, shown: 0, goal: null, hover: null, out: false, swap: null, gone: false, at: performance.now(), gold: run.gold, flyAt: 0 };
    lookOff(); document.body.classList.add('looting'); $('loot').classList.toggle('ending', ending); $('lDoor').hidden = $('lOut').hidden = false;
    const s = spr.p;
    lookAt.p = spr.e.cur.clone();
    s.dash = s.bump = null; roomWalk = []; setPose('p', 'idle', true);
    cam.d = camera.position.distanceTo(cam.c);
    for (const t of run.items) if (t && !floorTex(t.k)) loadTex(`assets/shop/${SHOP_PIC[t.k] || 'item_' + t.k}.png`).then(x => { shopTex[t.k] = x; }, () => {});
    R.recallBack(st); // 귀환의 사슬: a kill with no next turn, the weapon is back in hand already (prototype-duel v0.87 8.8-1)
    if (!ending) { // a weapon thrown while worn lies there like any other: picked up into a weapon slot, or gone (duel.md v0.194 7.5-0, 5-3)
      const keys = slotKeys();
      for (const t of st.p.fallen) { const j = keys.indexOf(t.key); if (!lootKind(t) && j >= 0 && run.weapons[j]) { t.k = run.weapons[j].k; t.worn = true; run.weapons[j] = null; } }
      R.syncSkills(run);
    }
    $('lGold').lastChild.textContent = loot.gold; drawFallen(); drawSlots();
    if (!ending) lootHints(st.nth); // the duel just won (duelNo has moved on)
  }
  // The collecting's hints (run.md 9절 1-3, stage-screens v0.63 4절 1-0-a, 1-0-c): the run's first, money and time then the way out;
  // its second, weapons on the floor, even with none. The time stands still until each is confirmed.
  const lootWeapons = () => [...fallen].filter(([t]) => G[t.k]?.slot === 'weapon' || t.k === 'hatchet' || t.key === 'hatchet');
  async function lootHints(nth) {
    const ks = nth === 0 ? ['loot1', 'loot2'] : nth === 1 ? ['lootW'] : [], me = loot;
    for (const k of ks) {
      if (loot !== me || !hintDue(k)) continue;
      const sq = q => { const w = uiPx(28); return { left: q.x - w, top: q.y - w, right: q.x + w, bottom: q.y + w, width: 2 * w }; };
      const holes = { loot1: () => [boxOf($('lRing')), ...[...coins].map(c => sq(toScreen(c.to)))], loot2: () => [boxOf($('lOut')), ...[...$('lDoor').children].map(e => boxOf(e))],
        lootW: () => lootWeapons().map(([, f]) => sq(toScreen(f.g.position))) }[k];
      me.hold = true; await holdHint(k, () => showHint(k), holes, () => showHint('')); me.hold = false;
    }
  }
  function endLoot() { // everything of it away: the room opens
    for (const c of coins) scene.remove(c.o);
    coins.clear(); loot = null; document.body.classList.remove('looting'); $('lootTag').classList.remove('on');
    document.querySelectorAll('.lfly').forEach(x => x.remove());
  }
  const OUT_GAP = 66; // px (at 1920x1080, as loot.rowW) from the row to the way-out button: 16 and half of what the row grows by
  function drawSlots(got = -1, gotW = -1) { // gotW: a weapon slot that just took a weapon, lit once (stage-screens v0.42 1-4-1.8-1)
    const pic = k => (G[k] ? shopPic(k) : icon(k)), sw = loot.swap, held = sw ? sw.t : loot.wield; // wield: a weapon whose weapon-slot list is open (stage-screens 1-4-1.2)
    $('lItems').className = sw ? 'swap' : '';
    $('lItems').innerHTML = (held ? `<span class="slot on">${pic(lootKind(held))}</span><span class="arrow">⇄</span>` : '')
      + run.weapons.map((t, j) => `<span class="slot${t ? '' : ' no'}${j === gotW ? ' got' : ''}" data-w="${j}">${t ? pic(t.k) : ''}</span>`).join('') + '<span class="wgap"></span>' // the worn weapons, then one slot's gap (1-2)
      + run.items.map((t, i) => `<button class="slot${t ? '' : ' no'}${i === got ? ' got' : ''}${sw && sw.at === i ? ' cursor' : ''}" data-i="${i}" tabindex="-1"><kbd>${i + 1}</kbd>${t ? pic(t.k) : ''}</button>`).join('');
    if (!held) loot.rowW = $('lItems').offsetWidth / uiPx(1); // the row grows while a slot is chosen; the button beside it stays put
    $('lOut').disabled = !!sw || !!rPop;
    $('lItems').querySelectorAll('[data-i]').forEach((b, i) => {
      b.onmouseenter = () => !rPop && roomTip(run.items[i] ? thingTip(run.items[i]) : '', b); b.onmouseleave = () => !rPop && $('tip').classList.remove('on');
      b.onclick = () => (loot.swap ? swapWith(i) : gearList(i));
    });
    $('lItems').querySelectorAll('[data-w]').forEach((b, j) => { // a worn weapon: its tip only, no list (8-1)
      b.onmouseenter = () => !rPop && run.weapons[j] && roomTip(thingTip(run.weapons[j]), b); b.onmouseleave = () => !rPop && $('tip').classList.remove('on');
    });
  }
  const walkTo = pts => { roomWalk = pts; walkSpeed = D.room.walkSpeed; setPose('p', 'move'); }; // as in the cell (duel.md 7.3)
  function goOut(side = spr.p.cur.z < 0 ? -1 : 1) { // 1: the near door, -1: the far one; not told: the closer (duel.md v0.172 7.6-1)
    loot.goal = null; loot.out = true;
    walkTo([new THREE.Vector3(0, 0, side * (st.arena - 0.5)), new THREE.Vector3(0, 0, side * (st.arena + 1))]);
  }
  function flyUp(el, from, to, done) { // something picked up goes to its place on the screen
    el.classList.add('lfly'); document.body.appendChild(el);
    const at = p => `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;
    el.animate([{ transform: at(from) }, { transform: at(to) }], { duration: L.flySec * 1000, easing: 'ease-in' }).onfinish = () => { const on = el.isConnected; el.remove(); if (on) done(); };
  }
  const midOf = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  async function takeCoin(c) {
    coins.delete(c); scene.remove(c.o);
    if (loot.ending) return sfx('coin'); // only a show (duel.md 7.8)
    run.gold += L.coinGold;
    const me = loot, from = toScreen(c.o.position), now = performance.now(), el = document.createElement('i');
    me.flyAt = Math.max(now, me.flyAt + L.flyGapSec * 1000);
    await sleep(me.flyAt - now);
    if (loot !== me) return;
    el.className = 'coin'; flyUp(el, from, midOf($('lGold').firstChild), () => { me.gold += L.coinGold; $('lGold').lastChild.textContent = me.gold; sfx('coin'); });
  }
  function reachThing(t) {
    const j = run.weapons.indexOf(null); // any weapon, a hand axe too, goes to an empty weapon slot, else on like any thing: no list (stage-screens v0.66 1-4-1.1~4, 8)
    if (j >= 0 && (t.worn || whereOf(lootKind(t)) === 'weapons')) return putOn(t, j);
    const tj = run.trinkets.indexOf(null); // a trinket on the floor: an empty trinket slot first, like a weapon (duel.md v0.200 7.5-1-2)
    if (tj >= 0 && whereOf(lootKind(t)) === 'trinkets') { run.trinkets[tj] = { k: lootKind(t) }; R.syncSkills(run); st.p.fallen = st.p.fallen.filter(x => x !== t); loot.hover = null; $('tip').classList.remove('on'); drawFallen(); drawSlots(); return sfx('ok'); }
    const i = run.items.indexOf(null);
    if (i >= 0) return takeThing(t, i);
    loot.swap = { t, at: -1 }; $('lootTag').classList.remove('on'); sfx('ok'); drawSlots();
  }
  function takeThing(t, i) { // into slot i; what was there lies down in its place (7.5-1)
    const k = lootKind(t), from = toScreen(fallen.get(t).g.position), was = R.putItem(run, k, i);
    st.p.fallen = st.p.fallen.filter(x => x !== t); loot.swap = loot.hover = null; $('tip').classList.remove('on');
    if (was) st.p.fallen.push({ key: was + performance.now(), k: was, weapon: { name: thingName({ k: was }) }, pos: { ...t.pos } });
    drawFallen(); drawSlots(); sfx('ok');
    const slot = $('lItems').querySelector(`[data-i="${i}"]`), el = slot.querySelector('img').cloneNode();
    flyUp(el, from, midOf(slot), () => loot && !loot.swap && drawSlots(i));
  }
  function putOn(t, j) {
    const k = lootKind(t), from = toScreen(fallen.get(t).g.position), r = R.wearFloor(run, k, j), was = r.slot >= 0 ? run.items[r.slot] : null;
    if (rPop) hidePop();
    st.p.fallen = st.p.fallen.filter(x => x !== t); loot.wield = loot.hover = null; $('tip').classList.remove('on');
    if (r.floor) st.p.fallen.push({ key: r.floor + performance.now(), k: r.floor, weapon: { name: thingName({ k: r.floor }) }, pos: { ...t.pos } });
    drawFallen(); drawSlots(-1, j); grab(k); sfx('ok'); // the slot changes at once and lights; the weapon flies to it too (1-4-1.1, 8-1)
    const at = midOf($('lItems').querySelector(`[data-w="${j}"]`));
    flyUp(picEl(k), from, at, () => {});
    if (was) flyUp(picEl(was.k), at, midOf($('lItems').querySelector(`[data-i="${r.slot}"]`)), () => loot && !loot.swap && !rPop && drawSlots(r.slot));
  }
  const picEl = k => { const d = document.createElement('div'); d.innerHTML = G[k] ? shopPic(k) : icon(k); return d.firstElementChild; };
  // Gear in item slot i while collecting: the same list puts it on in place of a worn one, free (1-4-1.5); other items do nothing.
  function gearList(i) {
    const t = run.items[i], where = t && whereOf(t.k);
    if (loot.gone || loot.ending || !t || where === 'items') return;
    sfx('ok');
    lootPop(run[where].map((w, j) => ({ label: equipLabel(where, j, w), tip: compareTip(w, t), on: () => {
      hidePop(); R.swapSlots(run, 'items', i, j, where); $('tip').classList.remove('on');
      if (where === 'weapons') grab(t.k);
      sfx('ok'); drawSlots(i, where === 'weapons' ? j : -1);
    } })), $('lItems').querySelector(`[data-i="${i}"]`));
  }
  function lootPop(items, anchor, mid) { // the timer stands still and the way out is off while it is open (1-4-1.6)
    openPop(items, anchor); $('lOut').disabled = true;
    if (mid) { const r = anchor.getBoundingClientRect(); $('rPop').style.left = r.left + r.width / 2 - $('rPop').offsetWidth / 2 + 'px'; }
  }
  function swapWith(i) { const was = run.items[i].k; if (!floorTex(was)) return sfx('deny'); takeThing(loot.swap.t, i); }
  function lootKey(k) {
    if (loot.gone) return;
    const sw = loot.swap, n = run.items.length, d = +k.replace(/\D/g, '');
    if (rPop) return popKey(k === 'Enter' ? 'Space' : k);
    if (!sw) { if (k === 'Enter' && performance.now() - loot.at >= D.fx.windowLockSec * 1000) goOut(); else if (/^(Digit)?\d$/.test(k) && d >= 1 && d <= n) gearList(d - 1); return; }
    if (k === 'Escape') { loot.swap = null; sfx('cancel'); $('tip').classList.remove('on'); drawSlots(); }
    else if (/^(Digit)?\d$/.test(k)) { if (d >= 1 && d <= n) swapWith(d - 1); }
    else if (k === 'Space' && sw.at >= 0) swapWith(sw.at);
    else if (k === 'ArrowLeft' || k === 'ArrowRight') {
      sw.at = sw.at < 0 ? (k === 'ArrowRight' ? 0 : n - 1) : (sw.at + (k === 'ArrowRight' ? 1 : n - 1)) % n; sfx('move'); drawSlots();
      const el = $('lItems').querySelector('.cursor'); roomTip(thingTip(run.items[sw.at]), el);
    }
  }
  async function leaveLoot() {
    if (loot.gone) return;
    const me = loot; me.gone = $('lDoor').hidden = $('lOut').hidden = true; me.swap = me.hover = null; roomWalk = []; setPose('p', 'idle'); lookOff(); $('tip').classList.remove('on');
    if (me.ending) { sfx('win'); return showResult(true); }
    const r = run.reward; // the cards are drawn from what is held after collecting: a card that cannot be taken is not drawn (progression 2.1-0, 2-2)
    if (r && r.grade) { r.cards = R.rewardCards(run, r.grade, rng); delete r.grade; }
    const f = $('fade'); f.style.transition = `opacity ${L.fadeSec}s`; f.classList.add('on');
    await sleep(L.fadeSec * 1000);
    if (loot === me) toRoom();
    f.classList.remove('on');
    await sleep(L.fadeSec * 1000); showReward(); // once the cell is in view (room-screen 14-1)
  }
  function lootView() {
    const r = st.arena, W = NEAR_DOOR.half, pts = [...[1, -1].flatMap(s => [[-W, 0, s * (r + 0.3)], [W, 0, s * (r + 0.3)], [-W / 2, NEAR_DOOR.top, s * r], [W / 2, NEAR_DOOR.top, s * r]]), ...Array.from({ length: 24 }, (_, i) => [r * Math.sin((i * Math.PI) / 12), 0, r * Math.cos((i * Math.PI) / 12)])].map(p => new THREE.Vector3(...p));
    const fw = camFwd(), flat = Math.hypot(CAM_DIR.x, CAM_DIR.z);
    fitF.set(fw.x * flat, -CAM_DIR.y, fw.z * flat); fitX.set(-fw.z, 0, fw.x); fitY.crossVectors(fitX, fitF);
    const px = innerHeight / 2 / Math.tan((camera.fov * Math.PI) / 360), top = innerHeight * L.viewPad, low = innerHeight * (1 - L.viewPad); // the ring in 90% of the height, 5% gaps, the timer and the item row over its wall (stage-screens v0.31 1-6, trial value)
    let lo = r * 1.5, hi = 200;
    for (let i = 0; i < 30; i++) { const d = (lo + hi) / 2, b = fitBox(d, pts); if ((b[1] - b[0]) * px <= innerWidth - 16 && (b[3] - b[2]) * px <= low - top) hi = d; else lo = d; }
    const b = fitBox(hi, pts);
    return { d: hi, x: ((b[0] + b[1]) / 2) * px, y: -((b[2] + b[3]) / 2) * px + innerHeight / 2 - (top + low) / 2 };
  }
  function lootFrame(dt) {
    const s = spr.p, ring = $('lRing');
    walkStep(dt);
    if (!loot.gone && !loot.swap && !rPop && !loot.hold) {
      if (!loot.ending) loot.left = Math.max(0, loot.left - dt);
      for (const c of coins) if (c.down && Math.hypot(c.to.x - s.cur.x, c.to.z - s.cur.z) <= L.pickM) takeCoin(c);
      if (loot.left <= 0) leaveLoot();
      else if (!roomWalk.length && loot.out) leaveLoot();
      else if (!roomWalk.length && loot.goal) { const t = loot.goal; loot.goal = null; reachThing(t); }
    }
    const n = Math.ceil(loot.left);
    if (n !== loot.shown) { loot.shown = n; ring.firstChild.textContent = n; ring.classList.toggle('warn', n <= L.warnSec); if (!loot.ending && n && n <= L.warnSec) sfx('tick'); }
    ring.style.setProperty('--f', loot.left / L.sec); ring.classList.toggle('still', !!loot.swap || !!rPop);
    // The view goes to its place and stays: turned as the duel left it (duel.md v0.170 7.3-1), the whole floor and both doors between the timer and the item row (1-2.5).
    if (cam.back > 0) { const f = Math.min(1, dt / cam.back); cam.pan.multiplyScalar(1 - f); cam.zoom += (1 - cam.zoom) * f; cam.back -= dt; } // a double click: back to the fitted view
    // Centred on the player, following its walk; a pan holds the view only while the wheel button is down (stage-screens v0.36 1-6.5-1).
    if (!cam.lootBase || cam.pan.lengthSq() === 0) cam.lootBase = (cam.lootBase || new THREE.Vector3()).set(s.cur.x, 0, s.cur.z);
    const k = 1 - Math.exp(-dt * L.camEaseRate), to = lootView();
    cam.c.lerp(tmpV.copy(cam.lootBase).add(cam.pan), k); cam.d += ((cam.baseD = to.d) * cam.zoom - cam.d) * k; // the player's pan and zoom on the fitted view (1-6-1~2)
    cam.vo = cam.vo || { x: 0, y: 0 }; cam.vo.x -= cam.vo.x * k; cam.vo.y -= cam.vo.y * k; // the player in the screen's middle, not the fitted ring
    viewAt();
    const orb = $('pPanel').getBoundingClientRect(), gold = $('lGold'); gold.style.left = orb.right + 10 + 'px'; gold.style.top = orb.bottom + 'px'; // right of the orb, as in the cell (1-2)
    [...$('lDoor').children].forEach((el, i) => { // inside each door, pointing at it
      const side = i ? -1 : 1, a = toScreen(tmpV.set(0, 0.8, side * (st.arena - 1))), b = toScreen(tmpV.set(0, 0.8, side * st.arena));
      el.style.left = a.x + 'px'; el.style.top = a.y + 'px'; el.style.setProperty('--a', Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2 + 'rad'); // drawn pointing down
    });
    $('lOut').style.left = innerWidth / 2 + uiPx(loot.rowW / 2 + OUT_GAP) + 'px';
    const tag = $('lootTag'), h = loot.hover && !loot.swap && !rPop && !$('looks') && fallen.get(loot.hover);
    tag.classList.toggle('on', !!h);
    if (h) { const q = toScreen(h.g.position); tag.textContent = h.tag.dataset.hint; tag.style.left = q.x + 'px'; tag.style.top = q.y - uiPx(24) + 'px'; }
  }
  // What the mouse is on: a thing that can be picked up, a door (door: its side, as in goOut), or the floor.
  function lootUnder(e) {
    let t = null, best = Math.max(28, innerHeight / 24);
    if (!loot.ending) for (const [x, f] of fallen) if (lootKind(x)) { const q = toScreen(f.g.position), d = Math.hypot(q.x - e.clientX, q.y - e.clientY); if (d < best) { best = d; t = x; } }
    rMouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(rMouse, camera);
    const at = ray.ray.intersectPlane(floorPlane, new THREE.Vector3());
    const onDoor = s => (at && Math.abs(at.x) < 0.9 && at.z * s > st.arena - 0.3) || ray.intersectObject(arena.pit.getObjectByName(s > 0 ? 'Rim_frameS' : 'Rim_frameN'), true).length > 0;
    const coin = !!at && [...coins].some(c => c.down && Math.hypot(c.to.x - at.x, c.to.z - at.z) < 0.4); // one seen over the door's frame: walk to it, not out
    return { t, at, door: !t && !coin && [1, -1].find(onDoor) };
  }
  renderer.domElement.addEventListener('pointermove', e => {
    if (!loot || loot.gone) return;
    const u = loot.swap || rPop ? {} : lootUnder(e); loot.hover = u.t || null; renderer.domElement.style.cursor = u.t || u.door ? 'pointer' : '';
  });
  renderer.domElement.addEventListener('click', e => {
    if (!loot || loot.gone) return;
    if (loot.swap) return lootKey('Escape');
    if (rPop || performance.now() - popShutAt < 400) return; // the press outside the list only closes it (1-4-1.6)
    const u = lootUnder(e);
    if (u.door) return goOut(u.door);
    const at = u.t ? new THREE.Vector3(u.t.pos.x, 0, u.t.pos.z) : u.at;
    if (!at) return;
    if (at.length() > st.arena - 0.25) at.setLength(st.arena - 0.25); // the wall: the nearest place to stand
    loot.out = false; loot.goal = u.t; walkTo([at]);
    if (!u.t) { clickMark.position.set(at.x, 0.02, at.z); markLeft = MARK_SEC; }
  });
  $('lOut').onclick = () => { if (loot && !loot.gone && !loot.swap && !rPop) goOut(); };

  // ---------- dice popups (one beside each fighter) ----------
  async function spinDie(el, value) {
    const face = el.querySelector('.face');
    for (let i = 0; i < D.fx.dieSpinFaces; i++) { face.textContent = 1 + Math.floor(rng() * 20); await sleep((D.fx.dieSpinSec * 1000) / D.fx.dieSpinFaces); } // ten faces over dieSpinSec
    face.textContent = value;
  }
  // A stopped die shows the total only, coloured by how the modifier moved it from the rolled face (UX 10-5.5, 10-5.5-1).
  // roll: the face rolled (omit when there was none, e.g. a reused clash total); nat: the face, for the natural 20 / 1 glow.
  function setDie(el, { roll = null, total = null, nat = 0, win = false, lose = false, dice = null, adv = false }) {
    const face = el.querySelector('.face');
    el.querySelector('.pair').innerHTML = dice ? `<s>${dice[0] === roll ? dice[1] : dice[0]}</s> ${roll}` : '';
    el.querySelector('.near').classList.toggle('on', !!dice && !adv); // the distance icon beside it (22-15.7)
    if (total != null) face.textContent = total;
    face.classList.toggle('up', roll != null && total > roll);
    face.classList.toggle('down', roll != null && total < roll);
    el.classList.toggle('win', win); el.classList.toggle('lose', lose);
    el.classList.toggle('nat20', nat === 20); el.classList.toggle('nat1', nat === 1); // naturals show as the die's colour and glow, no words (UX 10-5.2)
  }
  // No window, no words (UX 12-1): the dice appear over the heads; the frame loop keeps them beside the action icons.
  function openDice() {
    for (const id of ['dieP', 'dieE']) { $(id).classList.add('on'); setDie($(id), {}); $(id).querySelector('.face').textContent = '?'; }
    dieSide.p = farSide(); dieSide.e = -dieSide.p; // each die away from the other fighter, so it never covers that body
  }
  // The distance icon names the rule when pointed at, with the sheet's distance (22-15.7).
  hintOn(document.querySelector('#dieP .near'), `적이 ${D.rules.rangedDisadvantage}m 안: 두 번 굴려 낮은 값`);
  hintOn(document.querySelector('#dieE .near'), `플레이어가 ${D.rules.rangedDisadvantage}m 안: 두 번 굴려 낮은 값`);
  function closeDice() { for (const id of ['dieP', 'dieE']) $(id).classList.remove('on'); }

  // Clash bump (clash.md v0.4 UX 3): the weapons meet with a spark and the fighters bounce apart, then come back. Melee vs ranged: the shot
  // is stopped on the melee side's weapon with a spark only: the runner does not bounce (clash.md v0.12 UX 3). Drawn only; rule positions do not change.
  function clashBump(ev) {
    const P = spr.p.cur, E = spr.e.cur, l = Math.hypot(E.x - P.x, E.z - P.z) || 1, ux = (E.x - P.x) / l, uz = (E.z - P.z) / l;
    const who = ev.vsRanged ? [] : ['p', 'e'];
    for (const k of who) spr[k].bump = { dir: new THREE.Vector3(k === 'p' ? -ux : ux, 0, k === 'p' ? -uz : uz), t: 0 };
    const at = ev.vsRanged ? heldShot.b.clone() : P.clone().lerp(E, 0.5);
    sparkAt(at.setY(BODY.h * 0.6));
  }
  function sparkAt(at, big = 1, cls = '') {
    const s = toScreen(at), el = document.createElement('div');
    el.className = 'spark ' + cls; el.style.backgroundImage = `url(assets/${parts.fx.spark.file})`; el.style.left = s.x + 'px'; el.style.top = s.y + 'px';
    el.style.scale = big;
    $('floaters').appendChild(el);
    setTimeout(() => el.remove(), D.fx.sparkSec * 1000);
  }
  // A shot cut out of the air (clash.md v0.20 UX 12): a big spark and a sweep of the blade toward the shot.
  function cutShot(sh) { // drawn large (duel-screen 22-15.6)
    sparkAt(sh.b, D.fx.cutSparkScale);
    const at = toScreen(sh.b), to = toScreen(sh.to), from = toScreen(sh.a), el = document.createElement('div');
    el.className = 'slash'; el.style.left = at.x + 'px'; el.style.top = at.y + 'px';
    el.style.setProperty('--a', Math.atan2(from.y - to.y, from.x - to.x) + Math.PI / 2 + 'rad');
    el.style.scale = String(D.fx.cutSlashScale);
    $('floaters').appendChild(el);
    setTimeout(() => el.remove(), D.fx.cutSlashSec * 1000);
  }
  // First-duel hints (run.md 9, stage-screens.md 4): each once a run (kept apart from the run, emptied by a new one). Every one
  // stands still until Space, Enter, Esc or a press (stage-screens v0.61 4.1-0).
  const HINT = { pick: ['이번 턴에 할 행동을 고르세요 (남은 <i class="coin cost"></i> {N}개)<small class="sub"><img class="ic" src="assets/icons/dark/melee.png" alt="">근접 공격을 고르면 적에게 다가가 공격합니다.</small>', 'Space'], go: [() => {
    if (!picks.length) return '턴을 시작하세요<small class="sub">복도에서 첫 턴의 행동 코스트를 모두 썼습니다.</small>';
    const prompt = barCells().some(b => !b.classList.contains('dim')) ? '행동을 더 고르거나 턴을 시작하세요' : '턴을 시작하세요';
    return prompt + '<small class="sub">수비를 제외한 행동은 고른 순서대로 실행됩니다. 근접 공격이 상대의 공격과 맞부딪히면 합을 겨룹니다.<br>취소하려면 행동 목록 위에 나온 아이콘을 누르세요.</small>';
  }, 'Space'], clash: ['', 'Space'], qte: ['', '<img src="assets/ui/mouse_left.png" alt="">'],
    hall: ['입장하기 전에 정신 집중을 써 보세요<small class="sub">복도에서 쓴 행동 코스트만큼 첫 턴의 코스트가 줄어듭니다.</small>'],
    loot1: ['동전에 가까이 가면 자동으로 줍습니다.<small class="sub">시간이 다 되면 남은 동전은 사라집니다.</small>', 'Space'],
    loot2: ['수거를 마치려면 문으로 이동하거나 ‘나가기’를 누르세요.<small class="sub">결투를 종료합니다.</small>', 'Space'],
    lootW: ['바닥에 남은 무기는 클릭해서 주울 수 있습니다.<small class="sub">결투 중에 던진 무기도 되찾을 수 있습니다.</small>', 'Space'],
    g1atk: ['공격을 하나 고르세요 (남은 <i class="coin cost"></i> {N}개)<small class="sub"><img class="ic" src="assets/icons/dark/melee.png" alt="">근접 공격을 고르면 적에게 다가가 공격합니다.</small>'],
    g1go: ['턴을 시작하세요<small class="sub">근접 공격이 상대의 공격과 맞부딪히면 합을 겨룹니다.</small>'],
    g2atk: ['이번에는 공격과 회피를 함께 고릅니다. 먼저 공격을 하나 고르세요'],
    g2eva: ['회피를 고르세요<small class="sub">회피 영역이 1칸 늘어납니다.</small>'],
    g2go: ['턴을 시작하세요<small class="sub">수비를 제외한 행동은 고른 순서대로 실행됩니다.</small>'],
    intent: ['왼쪽 순서표에서 이번 턴에 적이 할 행동을 확인할 수 있습니다.<small class="sub">근접 공격, 원거리 공격, 수비, 스킬 중 하나입니다.</small>', 'Space'],
    unpick: ['선택한 행동을 클릭하면 취소할 수 있습니다.<small class="sub">우클릭하면 마지막으로 선택한 행동이 취소됩니다.</small>', 'Space'], // the first pick after the first duel's guide (stage-screens v0.77 4.1-5-3)
    items: ['포션은 아이템 칸에서 선택해 사용합니다.<small class="sub">무기는 던질 수 있습니다. 바닥에 떨어진 물건을 주우려면 ‘줍기’를 고르세요.</small>', 'Space'] };
  // The first QTE's windows by step (stage-screens.md v0.26 4.1-4); step 3 waits for a second press.
  const QTE_STEPS = { 2: '<div class="sent">바늘이 표시된 구간에 들어오면 클릭하세요<small>합 없이 공격을 받아도 수비할 수 있습니다.</small></div>',
    3: '<div class="sent">지금 한 번 더 클릭하세요</div>',
    4: '<div class="sent"><u class="g">방어</u>에 성공하면 받는 피해가 줄어듭니다.<small><img class="ic" src="assets/icons/dark/defend.png" alt="">방어를 고를 때마다 영역이 넓어지고 받는 피해가 더 줄어듭니다.</small></div>',
    5: '<div class="sent">수비에 <u class="l">실패</u>하면 피해를 막지 못합니다.</div>',
    eva: '<div class="sent">노란 회피 구간에서 클릭하면 피해를 받지 않습니다.</div>' };
  const CLASH_STEPS = ['합을 겨룰 때는 주사위를 굴립니다.<br>일반적으로 주사위 눈과 보정치의 합이 높은 쪽이 이깁니다.<small class="sub">내 주사위는 행동 아이콘 옆에 표시됩니다.<br>이긴 쪽의 주사위는 커지면서 금색으로 변합니다.</small>',
    '<div class="hr"><b>근접 대 근접</b><div><u class="w">승리</u>먼저 공격합니다.<br><u class="l">패배</u>적이 먼저 공격합니다. 내 공격 피해는 절반이 됩니다.</div></div>'];
  // One die alone a natural 20 or 1, once each the first time, either side's (stage-screens.md v0.55 1-3-1): the first clash's window, two lines.
  const EX_HINT = { clashMr: '근접 공격과 원거리 공격이 맞부딪히면 진 쪽의 공격은 취소됩니다.<small class="sub">이긴 쪽의 공격만 이어집니다.</small>', nat20: '한쪽 주사위에만 20이 나오면<br>그쪽이 합에서 이기고 치명타를 가합니다.', nat1: '한쪽 주사위에만 1이 나오면<br>그쪽이 합에서 집니다.' };
  let hintsSeen = {};
  try { hintsSeen = JSON.parse(localStorage.getItem('kc.hints')) || {}; } catch (e) { /* nothing kept here: shown again next time */ }
  const hintDue = k => !DIRECT && !hintsSeen.off && !hintsSeen[k]; // off: the new game's tutorial toggle was off (stage-screens v0.70 3)
  function showHint(k, step = 0) {
    const ex = EX_HINT[k], [raw, key] = HINT[ex ? 'clash' : k] || [], text = typeof raw === 'function' ? raw() : raw && raw.replace('{N}', st.p.cost);
    $('hint').className = k ? 'on ' + (ex ? 'clash ex' : k) : '';
    $('hint').innerHTML = !k ? '' : (ex ? `<span class="ht">합</span><div class="steps"><div class="now">${ex}</div></div>` : k === 'clash' ? `<span class="ht">합</span><div class="steps">${CLASH_STEPS.map((t, i) => `<div${i === step ? ' class="now"' : ''}>${t}</div>`).join('')}</div>` : k === 'qte' ? QTE_STEPS[step] : `<span class="one">${text}</span>`) + (!key ? '' : key[0] === '<' ? `<i class="lmb">${key}</i>` : `<kbd><i>${key}</i></kbd>`);
    placeHint();
  }
  function placeHint() { // in the middle, but right of the hp orb at the bottom, and the key outside it still on the screen (stage-screens.md 4.6-1)
    const h = $('hint'); h.style.left = h.style.top = h.style.bottom = h.style.transform = '';
    if (!h.classList.contains('on')) return;
    if (/\b(g[12](atk|eva|go)|hall|items|pick)\b/.test(h.className)) { const d = $('dock').getBoundingClientRect(), c = $('pAp').getBoundingClientRect(); return void (h.style.bottom = innerHeight - Math.min(d.top - uiPx(8), c.width ? c.top - uiPx(12) : Infinity) + 'px'); } // over the AP chip too, which sits on the panel's top edge // right over the hotbar, its middle (stage-screens v0.62 4.1-5, 4.1-6)
    if (/\bloot(1|2|W)\b/.test(h.className)) { // under the time ring; over the way out; over the first weapon, or the middle (4절 1-0-a, 1-0-c)
      const w = h.classList.contains('lootW') && lootWeapons()[0], r = h.classList.contains('loot1') ? boxOf($('lRing')) : h.classList.contains('loot2') ? boxOf($('lOut')) : w && (q => ({ left: q.x, right: q.x, top: q.y - uiPx(30), bottom: q.y }))(toScreen(w[1].g.position)), g = uiPx(10);
      h.style.bottom = 'auto'; h.style.left = (r ? (r.left + r.right) / 2 : innerWidth / 2) + 'px';
      h.style.top = (!r ? innerHeight / 2 - h.offsetHeight / 2 : h.classList.contains('loot1') ? r.bottom + g : r.top - h.offsetHeight - g) + 'px'; return;
    }
    if (h.classList.contains('intent')) { const r = boxOf(...intentEls()); if (r) { h.style.transform = 'none'; h.style.bottom = 'auto'; h.style.left = Math.min(innerWidth - h.offsetWidth - 60, r.right + uiPx(12)) + 'px'; h.style.top = Math.max(8, (r.top + r.bottom) / 2 - h.offsetHeight / 2) + 'px'; } return; } // right beside the intent (4.1-6)
    if (h.classList.contains('clash')) { // the first clash's, the exceptions' and melee vs a shot's: right under the clash line, in its middle; no room: right over it (stage-screens v0.69 4.6-1, 1-3-1)
      const rs = ['iconP', 'iconE', 'dieP', 'dieE'].map(id => $(id).getBoundingClientRect()).filter(r => r.width > 0); // fixed: no offsetParent
      if (rs.length) {
        const lo = Math.max(...rs.map(r => r.bottom)), hi = Math.min(...rs.map(r => r.top)), mid = (Math.min(...rs.map(r => r.left)) + Math.max(...rs.map(r => r.right))) / 2, gap = uiPx(8);
        const x = Math.min(innerWidth - h.offsetWidth - gap, Math.max(gap, mid - h.offsetWidth / 2)), hw = h.offsetWidth, hh = h.offsetHeight;
        // the bodies: no cover either; under the line it goes on down past a body in its way (the way it steps aside: an assumption, 1-3-1)
        const bodies = ['p', 'e'].map(k => { const g = spr[k].g.position, f = toScreen(g), t = toScreen(g.clone().setY(tall(k))), w = Math.abs(toScreen(g.clone().add(rightBy(0.45))).x - f.x) * 0.9 * spr[k].size; return { l: f.x - w, r: f.x + w, t: t.y, b: f.y }; });
        let top = lo + gap;
        for (const b of bodies.sort((a, c) => a.t - c.t)) if (x < b.r && x + hw > b.l && top < b.b && top + hh > b.t) top = b.b + gap;
        if (top + hh > innerHeight - gap) top = Math.max(uiPx(96), hi - gap - hh);
        h.style.left = x + 'px'; h.style.top = top + 'px'; h.style.bottom = 'auto'; h.style.transform = 'none'; return;
      }
    }
    if (h.classList.contains('qte')) {
      const q = $('qte').getBoundingClientRect(), key = h.querySelector('.lmb').offsetWidth + 10;
      const left = q.right + 12 + h.offsetWidth + key > innerWidth - 8;
      h.classList.toggle('left', left);
      h.style.left = (left ? q.left - 12 - h.offsetWidth : q.right + 12) + 'px';
      h.style.top = q.top + (q.height - h.offsetHeight) / 2 + 'px';
      return;
    }
    const a = h.getBoundingClientRect(), clear = $('pPanel').getBoundingClientRect().right + 8, over = (h.querySelector('kbd') || h).getBoundingClientRect().right - (innerWidth - 8);
    const left = h.matches('.clash') && a.left < clear ? clear : over > 0 ? a.left - over : null;
    if (left !== null) { h.style.left = left + 'px'; h.style.transform = 'none'; }
  }
  addEventListener('resize', placeHint);
  function hintDone(k) { hintsSeen[k] = true; showHint(''); try { localStorage.setItem('kc.hints', JSON.stringify(hintsSeen)); } catch (e) { /* as above */ } }
  const noneLeft = () => !picks.length && barCells().every(b => b.classList.contains('dim')); // the cost all spent in the corridor
  let hintStop = false;
  // One press that passes a stopped hint step and goes nowhere else; none counts until windowLockSec after `at`.
  function hintPress(at = performance.now(), keys = /^(Space|Enter|NumpadEnter|Escape)$/) {
    hintStop = true;
    return new Promise(res => {
      let last = false; // the click of the press that confirms is the last one eaten: none reaches the floor or a button behind (a walk out of the collecting)
      const eat = e => { if (e.button !== 0) return; e.preventDefault(); e.stopImmediatePropagation(); if (last) removeEventListener('click', eat, true); };
      const on = e => {
        if (pausedAt !== null || (e.type === 'keydown' ? !keys.test(e.code) : e.button !== 0)) return;
        e.preventDefault(); e.stopImmediatePropagation();
        if (e.repeat || performance.now() - at < D.fx.windowLockSec * 1000) return;
        for (const t of ['keydown', 'mousedown']) removeEventListener(t, on, true);
        if (e.type === 'keydown') removeEventListener('click', eat, true); else last = true;
        hintStop = false; res();
      };
      for (const t of ['keydown', 'mousedown']) addEventListener(t, on, true);
      addEventListener('click', eat, true);
    });
  }
  async function stopHint(k) {
    const at = performance.now();
    showHint(k); dimAround(clashLine); await hintPress(at);
    if (k === 'clash') { showHint(k, 1); await hintPress(at); } // its second step (4.1-3)
    dimAround(null); hintDone(k);
  }
  // The first thing on the floor and the first corridor: notes over what they name, seen once confirmed.
  const noteSeen = k => { hintsSeen[k] = true; try { localStorage.setItem('kc.hints', JSON.stringify(hintsSeen)); } catch (e) { /* as above */ } };
  // Every hint stops the game (stage-screens v0.61 4.1-0): the screen goes 62% dark but for the hint and what it points at, and only
  // Space, Enter, Esc or a press goes on. holes: the lit rects, no rim of their own (1-0-d).
  let dimFn = null; // holes(): the lit rects, read again each frame (the clash line's dice still move in)
  function dimAround(holes) {
    const was = dimFn; dimFn = holes; $('spot').classList.toggle('on', !!holes);
    if (holes && !was) requestAnimationFrame(dimDraw);
  }
  function dimDraw() {
    if (!dimFn) return;
    if (/\b(intent|loot[12W]|clash)\b/.test($('hint').className)) placeHint(); // what it names moves or slides in after the window opens
    const p = uiPx(6); let d = `M0 0H${innerWidth}V${innerHeight}H0Z`;
    for (const r of dimFn().filter(r => r && r.width)) d += `M${r.left - p} ${r.top - p}H${r.right + p}V${r.bottom + p}H${r.left - p}Z`;
    $('spot').style.clipPath = `path(evenodd, "${d}")`;
    requestAnimationFrame(dimDraw);
  }
  const boxOf = (...els) => { const rs = els.filter(Boolean).map(e => e.getBoundingClientRect()).filter(r => r.width && (r.left > 0 || r.top > 0)); if (!rs.length) return null; const l = Math.min(...rs.map(r => r.left)), t = Math.min(...rs.map(r => r.top)), r = Math.max(...rs.map(x => x.right)), b = Math.max(...rs.map(x => x.bottom)); return { left: l, top: t, right: r, bottom: b, width: r - l }; };
  const clashLine = () => [boxOf(...['iconP', 'iconE', 'dieP', 'dieE'].map($))]; // the two icons and their dice, as one line
  let holding = false;
  async function holdHint(k, show, holes, hide) {
    holding = true; const at = performance.now();
    show(); dimAround(holes); await hintPress(at);
    dimAround(null); hide(); noteSeen(k); holding = false;
    nextHint(); // the next one due, if any
  }
  const keyOn = n => { if (!n.querySelector('kbd')) n.insertAdjacentHTML('beforeend', '<kbd><i>Space</i></kbd>'); }; // the key outside its bottom right (1-0-b)
  // Which hint is due now, one at a time: the first corridor, the first thing on the floor, then before and after the first pick (1-0-c).
  function nextHint() {
    if (holding || roomOn) return; // the cell hides the hint: none waits unseen there
    if (prep) {
      // The corridor's guide step (stage-screens 4.1-5): only 정신 집중 lit and pressable; using it lifts the dark. None to use: no step.
      if (prep.phase !== 'hall' || !hintDue('hall') || guide?.k === 'hall') return;
      const fc = () => [$('bar').querySelector('[data-key="focus"]')].filter(b => b && !b.classList.contains('dim') && b.getAttribute('aria-disabled') !== 'true');
      if (!fc().length) return;
      guide = { k: 'hall', step: 'focus', els: fc }; showHint('hall'); dimAround(() => fc().map(e => boxOf(e)));
      return;
    }
    if (!picking()) return;
    // The first duel's guide (stage-screens v0.69 4.1-5): turn 1 an attack then the turn start (defence is told in the first QTE); turn 2 an attack, an evade, the turn start.
    // Only the lit thing can be pressed, and pressing it is what goes on. No such cell to afford: the next turn (an assumption, 1-5).
    const gk = hintDue('g1') ? 'g1' : hintDue('g2') ? 'g2' : '';
    if (gk && guideSkip !== st.turn + ':' + duelNo) {
      const at = st.turn + ':' + duelNo, steps = gk === 'g1' ? ['atk', 'go'] : ['atk', 'eva', 'go'], step = steps[Math.min(picks.length, steps.length - 1)];
      const kind = { atk: 'attack', eva: 'evade' }[step], is = k => b => A[b.dataset.key]?.kind === k;
      // Turn 2's attack: only one that still leaves the cost for an evade (stage-screens 4.1-5-2): a 2-cost skill stays dark and shut.
      const eva = Math.min(...barCells().filter(b => !b.classList.contains('dim') && is('evade')(b)).map(b => A[b.dataset.key].cost));
      const want = gk === 'g2' && step === 'atk' ? b => is('attack')(b) && A[b.dataset.key].cost + eva <= st.p.cost : is(kind);
      const cells = () => (step === 'go' ? [$('go')] : barCells().filter(b => !b.classList.contains('dim') && want(b)));
      if (!cells().length) { guideSkip = at; return void nextHint(); }
      if (guide?.k === gk && guide.step === step) return;
      guide = { k: gk, step, els: () => [...cells(), $('rPop')] };
      showHint(gk + step); dimAround(() => cells().map(e => boxOf(e)));
      return;
    }
    if (!guide && picks.length && hintDue('unpick') && (st.nth >= 1 || st.turn > 2)) return void holdHint('unpick', () => { showHint('unpick'); const r = $('picked').getBoundingClientRect(), h = $('hint'); h.style.left = (r.left + r.right) / 2 + 'px'; h.style.bottom = innerHeight - r.top + 12 + 'px'; }, () => [boxOf($('picked'))], () => { $('hint').style.left = $('hint').style.bottom = ''; showHint(''); }); // the window just over the picks row
    if (guide || picks.length) return;
    // The second duel (run.md v0.58 9.1-2): turn 1 what the enemy means to do; items, throwing and pickup once the enemy's hatchet lies on the floor at a later pick.
    if (duelNo + (run.section - 1) * D.section.duels.length < 1) return;
    if (hintDue('intent')) return void holdHint('intent', () => showHint('intent'), () => intentEls().map(e => boxOf(e)), () => showHint(''));
    const itemEls = () => [...$('bar').querySelectorAll('kbd')].filter(k => /^[ZXC]$/.test(k.textContent)).map(k => k.parentElement).concat([...$('bar').querySelectorAll('[data-key="throw"], [data-key="pickup"]')]);
    if (hintDue('items') && st.turn >= 2 && st.p.fallen.some(t => (lootKind(t) || gearAt(t.key)) === 'hatchet')) holdHint('items', () => showHint('items'), () => itemEls().map(e => boxOf(e)), () => showHint(''));
  }
  let guide = null, guideSkip = ''; // guide: the step under way, its pressable elements
  const intentEls = () => [$('iconE'), ...document.querySelectorAll('#order .cell.en:not(.none)')].filter(e => e && e.getBoundingClientRect().width);
  function guideGuard(e) { // while a guide step is up: only its lit things take a left press; no key goes on
    if (!guide) return;
    if (e.type === 'keydown' ? /^(Control|Alt|Shift)/.test(e.code) : e.button === 0 && guide.els().some(el => el && el.contains(e.target))) return;
    e.preventDefault(); e.stopImmediatePropagation();
  }
  for (const t of ['keydown', 'mousedown', 'click', 'contextmenu']) addEventListener(t, guideGuard, true);
  function guideDone() { if (!guide) return; noteSeen(guide.k); guide = null; dimAround(null); showHint(''); }
  async function exHint(k) { if (hintDue(k)) { const at = performance.now(); showHint(k); dimAround(clashLine); await hintPress(at); dimAround(null); hintDone(k); } }
  // Reroll (duel-screen.md v0.46 17-3): after a lost clash everything holds until R or Space, or a press on either button.
  function askReroll() {
    const show = on => { $('reroll').classList.toggle('on', on); renderPicker(); }; // the gem it would cost looks planned (17-3.4)
    return new Promise(res => {
      const done = yes => { removeEventListener('keydown', onKey, true); show(false); res(yes); };
      const onKey = e => {
        if (e.ctrlKey || e.metaKey || e.altKey || (e.code !== 'KeyR' && e.code !== 'Space')) return;
        e.preventDefault(); e.stopImmediatePropagation(); // this Space is not the QTE's (17-3.7)
        if (!e.repeat) done(e.code === 'KeyR');
      };
      addEventListener('keydown', onKey, true);
      $('reAp').innerHTML = '<i class="gem"></i>'.repeat(D.rules.rerollAp);
      $('reYes').onclick = () => done(true); $('reNo').onclick = () => done(false);
      show(true);
    });
  }
  // Up to the dice of a clash: the shot that has still to fly, the poses, the close-up and the time stop. clashSeen: how many of this
  // clash's rolls the screen has shown already (it stops for the reroll before the clash is decided).
  let clashSeen = 0, clashRan = false;
  async function clashIn(ev) {
    if (!clashSeen) {
      clashRan = !!heldShot; // the shot flew while the melee side ran in
      if (ev.vsRanged && !arrowShown) { const w = isRanged(ev.pa) ? 'p' : 'e'; heldShot = await throwShot(w, null, true); arrowShown = true; }
      if (ev.vsRanged) { log(`${ev.pa === 'bomb' || ev.pa === 'hatchet' ? (ev.pa === 'bomb' ? '폭탄이 적' : '손도끼가 적') : A[ev.pa].throws || G[ev.pa] ? '던진 무기가 적' : isRanged(ev.pa) ? '화살이 적' : '손도끼가 플레이어'}에게 닿음 — 근접 대 원거리 합`); why('달려가는 길 절반에서 합'); }
      closeUp(); // a clash that rolls dice gets the side close-up (UX 8-2)
    }
    // Melee vs melee: both in the clash pose (clash.md UX 3). Against a shot the runner keeps running and the shooter its shot pose.
    if (!ev.vsRanged) { setPose('p', 'clash'); setPose('e', 'clash'); }
    else if (!clashRan) { setPose('p', atkPose(ev.pa)); setPose('e', atkPose(ev.ea)); }
    cam.stop = true; // the dice's time stop: the view does not chase the line (UX 8-9)
    await showClash(ev); // the walker and the shot hold still while the dice roll (v0.43)
    clashSeen = ev.rolls.length;
    clashSound(ev.rolls[clashSeen - 1], ev.winner);
  }
  // Who won, as the player hears it: high for a win, low for a loss; a natural 20 or 1 pushes it further (15-3).
  // It sounds clashSoundSec after the dice take their win and lose look (duel-screen v2.01 15-3.1, user request 2026-12-18); the winner does not wait for it.
  const clashSound = (r, winner) => { const nat = [1, 20].includes(r.p) || [1, 20].includes(r.e), name = !winner ? 'clashTie' : winner === 'p' ? (nat ? 'natGood' : 'clashWin') : nat ? 'natBad' : 'clashLose'; setTimeout(() => sfx(name), D.fx.clashSoundSec * 1000); };
  // The face rolled first, a natural 20 or 1 judged on it; with none, it then turns to the total with its colour
  // (duel-screen v2.26 10-5.5-4). shortcut: RAW_FACE_SEC is a code value, move it to the sheet's 연출 if it needs tuning.
  const RAW_FACE_SEC = 0.35;
  // The bonus added, gold beside its die, rising and gone in 0.6 s as the face turns to the total (duel-screen v2.32 22-40.4; time assumed).
  function bonusUp(die, n) {
    if (!n) return;
    const r = die.getBoundingClientRect(), f = document.createElement('span'); f.className = 'dieBonus'; f.textContent = (n > 0 ? '+' : '') + n;
    f.style.fontSize = uiPx(18) + 'px'; f.style.left = r.right + uiPx(4) + 'px'; f.style.top = r.top + 'px'; document.body.appendChild(f); setTimeout(() => f.remove(), 600);
  }
  const dieResult = async (r, winner) => {
    const side = (w, roll, total, dice, adv, won, lost) => ({ roll, total, nat: roll, dice, adv, win: won, lose: lost }), nat = x => x === 20 || x === 1;
    // A natural on either die ends it there: both faces stay as rolled, no totals, no wait (duel-screen v2.28 10-5.5-4).
    const ends = nat(r.p) || nat(r.e);
    if (!ends) { setDie($('dieP'), side('p', r.p, r.p, r.pDice, r.pAdv)); setDie($('dieE'), side('e', r.e, r.e, r.eDice, r.eAdv)); await sleep(RAW_FACE_SEC * 1000); bonusUp($('dieP'), r.pTotal - r.p); bonusUp($('dieE'), r.eTotal - r.e); }
    setDie($('dieP'), side('p', r.p, ends ? r.p : r.pTotal, r.pDice, r.pAdv, winner === 'p', winner === 'e'));
    setDie($('dieE'), side('e', r.e, ends ? r.e : r.eTotal, r.eDice, r.eAdv, winner === 'e', winner === 'p'));
  };
  async function showClash(ev) {
    if (clashSeen < ev.rolls.length) openDice(); // asked again after a lost reroll: the dice keep their faces (17-3.6)
    if (hintDue('clash')) await stopHint('clash');
    if (ev.vsRanged && st.nth >= 1) await exHint('clashMr'); // before the roll, its first time from the second duel (1-2-1)
    for (let i = clashSeen; i < ev.rolls.length; i++) {
      const r = ev.rolls[i], lastRoll = i === ev.rolls.length - 1;
      setDie($('dieP'), {}); setDie($('dieE'), {});
      clashBump(ev); // every roll, re-rolls after a tie included (clash.md v0.4 UX 3)
      await Promise.all([spinDie($('dieP'), r.p), spinDie($('dieE'), r.e)]);
      // A tie just shows both totals and rolls again: there is no room for words over a head (the log has them).
      await dieResult(r, lastRoll ? ev.winner : null);
      if ((r.p === 20) !== (r.e === 20)) await exHint('nat20'); // once the dice show it, both 20 (a tie) not (1-3-1)
      if ((r.p === 1) !== (r.e === 1)) await exHint('nat1');
      if (!lastRoll) { clashSound(r, null); await sleep(D.fx.tieRestSec * 1000); } // a tie has its own longer sound (리소스 0a9a63c)
    }
    // No wait on the result (UX 5~8): the winner acts at once and the dice stay up until the next pair.
  }

  async function showEvade(ev) {
    const v = ev.evade;
    openDice();
    await Promise.all([
      v.reused ? ($('dieP').querySelector('.face').textContent = v.pTotal) : spinDie($('dieP'), v.pRoll),
      spinDie($('dieE'), v.eRoll),
    ]);
    // A reused clash total has no rolled face: it shows in the plain colour.
    setDie($('dieP'), { roll: v.reused ? null : v.pRoll, total: v.pTotal, win: !v.dodged, lose: v.dodged, dice: v.pDice });
    setDie($('dieE'), { roll: v.eRoll, total: v.eTotal, win: v.dodged, lose: !v.dodged });
  }

  // ---------- QTE skill check (small, beside the player) ----------
  let qteHide = 0, qtePre = null; // qtePre: a window opened ahead of the hit, waiting for its needle
  let qteDmg = '', qteCol = null; // the damage in the ring's middle; the result's colour for the ring (22-9.3)
  // focus: the first QTE's steps 4-6 (stage-screens.md 4.1-4), 'g' guard, 'y' evade, 'l' the bare ring bright and the rest faded; the evade zone drawn even on a turn without it.
  function drawQte(zone, angle, q, focus) { // q: R.qteSpec, this hit's zone
    const cv = $('qteCanvas'), g = cv.getContext('2d');
    const S = cv.width, cx = S / 2, cy = S / 2, rad = S / 2 - 14, toRad = d => ((d - 90) * Math.PI) / 180;
    const arc = (w, col, from, to) => { g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'butt'; g.beginPath(); g.arc(cx, cy, rad, toRad(from), toRad(to)); g.stroke(); };
    const evDeg = focus ? q.evadeDeg || Math.min(q.guardDeg, D.qte.evadeCells * D.qte.cellDeg) : q.evadeDeg, ev0 = zone + (q.guardDeg - evDeg) / 2, ev1 = ev0 + evDeg;
    const fade = k => { g.globalAlpha = focus && focus !== k ? 0.28 : 1; };
    g.clearRect(0, 0, S, S);
    g.fillStyle = 'rgba(20,12,8,.78)'; g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.fill(); // dark inside, so the needle reads (22-25.7)
    arc(16, '#3a2114', 0, 360);
    fade('l'); arc(focus === 'l' ? 14 : 10, qteCol || '#d9bf8a', 0, 360);
    if (focus === 'l') { g.globalAlpha = 1; arc(24, '#140c08', zone - 2, zone + q.guardDeg + 2); arc(20, '#d9bf8a', zone + q.guardDeg + 4, zone + 356); } // the guard zones cut out of the ring
    else {
      const band = focus ? (focus === 'g' ? 22 : 16) : q.def.includes('defend') ? 20 : 10; // a turn with the player's defend: the guard band is twice as thick (17-4.3)
      fade('g'); if (band > 10) arc(band + 6, '#3a2114', zone - 1.5, zone + q.guardDeg + 1.5);
      arc(band, '#58a844', zone, zone + q.guardDeg);
      // The evade zone is a thicker, ink-outlined block, so it reads apart from the guard band without colour (UX 6).
      if (evDeg) { const w = focus === 'y' ? 26 : 20; fade('y'); arc(w + 6, '#3a2114', ev0 - 1.5, ev1 + 1.5); arc(w, '#f4c22e', ev0, ev1); }
    }
    g.globalAlpha = 1;
    if (angle != null) {
    g.strokeStyle = '#d4452f'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(toRad(angle)) * (rad + 8), cy + Math.sin(toRad(angle)) * (rad + 8)); g.stroke(); }
    g.font = '24px Jua, "Malgun Gothic", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 5; g.strokeStyle = '#3a2114'; g.strokeText(qteDmg, cx, cy); g.fillStyle = '#fff'; g.fillText(qteDmg, cx, cy);
  }
  const qteTitle = dmg => { qteDmg = String(dmg); qteCol = null; }; // drawn in the ring's middle (22-9.3)
  // Right beside the one hit (the player), its right side first, centred on the body: the nearest place that covers neither fighter
  // (22-25.7, replacing 12-2). If the right covers the enemy or runs off the window, the left; if neither fits, under or over the player.
  function placeQte() {
    // Where the figures are drawn (a dash or a bump moves the drawing off the rule position).
    const at = (k, y) => spr[k].g.position.clone().setY(y), el = $('qte'), w = el.offsetWidth, h = el.offsetHeight, p = toScreen(at('p', BODY.h + 0.3)), e = toScreen(at('e', tall('e') + 0.3));
    const half = Math.abs(toScreen(at('p', BODY.h + 0.3).add(rightBy(BODY.h / 2))).x - p.x) * 0.6; // about the body's half-width in px
    let y = toScreen(at('p', BODY.h * 0.5)).y - h / 2;
    const eFeet = toScreen(at('e', 0)), eHalf = half * 1.2;
    const hitsE = x => x < e.x + eHalf && e.x - eHalf < x + w && e.y - uiPx(40) < y + h && y < eFeet.y;
    let x = [p.x + half + 8, p.x - half - 8 - w].find(x => x >= 8 && x <= innerWidth - w - 8 && !hitsE(x));
    if (x === undefined) {
      x = p.x - w / 2;
      y = eFeet.y <= toScreen(at('p', 0)).y ? toScreen(at('p', 0)).y + 8 : p.y - uiPx(70) - h; // by the feet: the beast's head is the higher one even in front
    }
    el.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + 'px';
    el.style.top = Math.max(8, Math.min(innerHeight - h - 8, y)) + 'px';
    // Clear of the fixed boards, the way the action cards are: slide up from a bottom board, down from a top one. It stays beside the
    // player (same x), so it still covers neither fighter.
    clearBoards(el);
    // Nor the head row: my die and the icons over the heads (22-3). Overlapping one, it moves down below it.
    for (const id of ['dieP', 'iconP', 'dieE', 'iconE']) {
      const o = $(id); if (!o.offsetParent && getComputedStyle(o).position !== 'fixed' || !o.offsetWidth) continue;
      const a = el.getBoundingClientRect(), b = o.getBoundingClientRect();
      if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) el.style.top = Math.min(innerHeight - h - 8, b.bottom + 6) + 'px';
    }
     if ($('hint').classList.contains('qte')) placeHint(); // the first QTE's window moves with the ring
  }
  // QTE warning (UX 1): the window opens with the needle still when the enemy takes its attack pose.
  let qteLive = false; // from the window's opening to its result
  // Every QTE: WARN_SEC before the ring, a red ring flashes under the player's feet with the warning sound (duel-screen v2.32 22-40.1; time and colour assumed).
  const WARN_SEC = 0.3, footMark = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.5, 32), new THREE.MeshBasicMaterial({ color: 0xff3b2a, transparent: true, depthTest: false }));
  footMark.rotation.x = -Math.PI / 2; footMark.renderOrder = 8; footMark.visible = false; scene.add(footMark);
  function footWarn() {
    sfx('qteWarn'); footMark.position.copy(spr.p.g.position).setY(0.03); footMark.visible = true;
    const t0 = performance.now(), step = () => { const k = (performance.now() - t0) / (WARN_SEC * 1000); footMark.material.opacity = k < 1 ? 0.5 + 0.5 * Math.sin(k * Math.PI * 3) : 0; footMark.scale.setScalar(1 + 0.25 * k); if (k < 1) requestAnimationFrame(step); else footMark.visible = false; };
    step(); return sleep(WARN_SEC * 1000);
  }
  function openQte(dmg, spec) {
    qteLive = true;
    qtePre = { zone: R.qteZoneStart(rng, spec), at: performance.now() };
    cam.hold = true; // the view stays still while the QTE runs (UX 8-2)
    qteTitle(dmg);
    clearTimeout(qteHide); $('qte').classList.add('on'); keyGuide(); lookOff();
    placeQte();
    drawQte(qtePre.zone, 0, spec);
    return qtePre;
  }
  function runQte(dmg, spec) {
    return new Promise(resolve => {
      if (!qtePre) footWarn(); // no warning event before it: the flash comes with the ring
      const { zone, at } = qtePre || openQte(dmg, spec);
      qtePre = null;
      let angle = 0, start = 0, done = false, raf = 0;
      qteTitle(dmg);
      const draw = () => drawQte(zone, angle, spec);
      const tut = hintDue('qte') || (st.nth === 0 && spec.evadeDeg > 0 && hintDue('qteEva')), stopAt = zone + spec.guardDeg / 2; // the first QTE: its needle stops mid-zone and it teaches (stage-screens.md 4.1-4)
      function finish(res, quiet) {
        if (done) return;
        done = true; cam.hold = qteLive = false;
        if (!quiet) sfx({ evade: 'qteEvade', guard: 'qteGuard', miss: 'qteMiss' }[res]);
        cancelAnimationFrame(raf);
        removeEventListener('keydown', onKey);
        removeEventListener('mousedown', onMouse);
        qteCol = { evade: '#ffe066', guard: '#8fdc74', miss: '#ff7a5c' }[res]; // the result as the ring's colour only (22-9.3)
        draw();
        // The result holds still for resultHoldSec, then the ring goes and only then the duel goes on (duel-screen v2.01 5.3).
        qteHide = setTimeout(() => { $('qte').classList.remove('on'); keyGuide(); resolve(res); }, D.qte.resultHoldSec * 1000);
      }
      function onKey(e) {
        if (e.code !== 'Space' || e.repeat) return;
        e.preventDefault();
        if (start && !tut) finish(R.qteJudge(angle, zone, true, spec));
      }
      function frame(now) {
        if (!start) start = now;
        angle = ((now - start) / 1000 / spec.revolutionSec) * 360;
        if (tut && angle >= stopAt) { angle = stopAt; draw(); return teach(); }
        // No press by the end of the zone: miss right there, no wait for the full turn (6-7-1).
        if (angle >= zone + spec.guardDeg) { angle = zone + spec.guardDeg; return finish('miss'); }
        draw();
        raf = requestAnimationFrame(frame);
      }
      // Space or left click anywhere, once (duel.md v0.4.1, 6.5).
      function onMouse(e) {
        if (e.button !== 0) return;
        e.preventDefault();
        if (start && !tut) finish(R.qteJudge(angle, zone, true, spec));
      }
      // Steps 2-6 over the dimmed screen: 2 asks for the press, 3 is the real press and its result over the ring, 4-6 guard, evade, miss one by one.
      async function teach() {
        if (!hintDue('qte')) { // the first evade (stage-screens v0.68 4.1-4-1): the needle mid yellow, one window, then the real press
          showHint('qte', 'eva'); await hintPress();
          showHint('qte', 3); await hintPress(performance.now(), /^Space$/); showHint('');
          $('qteDim').classList.remove('on'); hintDone('qteEva');
          return finish(R.qteJudge(angle, zone, true, spec));
        }
        showHint('qte', 2); await hintPress();
        showHint('qte', 3); await hintPress(performance.now(), /^Space$/); showHint('');
        const res = R.qteJudge(angle, zone, true, spec), col = { evade: '#f4c22e', guard: '#6cc055' }[res];
        sfx({ evade: 'qteEvade', guard: 'qteGuard' }[res]); qteCol = col; draw();
        $('qteRes').textContent = QTE_NAME[res]; $('qteRes').style.color = col;
        await new Promise(r => setTimeout(r, D.qte.tutResultSec * 1000)); // test value (4.1-4)
        $('qteRes').textContent = ''; qteCol = null;
        for (const [step, f] of [[4, 'g'], [5, 'l']]) { drawQte(zone, null, spec, f); showHint('qte', step); await hintPress(); }
        $('qteDim').classList.remove('on'); hintDone('qte');
        finish(res, true); // the damage lands as step 5 closes
      }
      addEventListener('keydown', onKey);
      addEventListener('mousedown', onMouse);
      draw();
      // The needle starts readySec after the window opened (it opened on the attack pose), not readySec after this call (qte.md v0.4).
      const go = ms => setTimeout(() => { raf = requestAnimationFrame(frame); }, ms);
      if (tut) $('qteDim').classList.add('on');
      go(Math.max(0, at + D.qte.readySec * 1000 - performance.now()));
    });
  }

  // ---------- turn playback ----------
  const QTE_NAME = { evade: '회피', guard: '방어', miss: '실패' };
  const isShoved = ev => !!((ev.shoveRoll && ev.shoveRoll.ok) || (ev.save && !ev.save.ok && R.saveOf(A[ev.act])?.push)); // pushed away by a won shove or a bomb (movement.md 2.3)
  const reductionText = ev => ev.meleeCut ? ` → ${G.thimble.name} −${ev.meleeCut}`
    : ev.takenCut ? ` → ${G.pauldron.name} −${ev.takenCut}` : '';
  function attackText(ev) {
    const atk = st[ev.who], d = R.damageOf(atk, ev.act);
    let s = `${WHO[ev.who]} ${ev.who === 'p' ? nameOf(ev.act) : A[ev.act].label}: `;
    s += st.fixed ? `고정 피해 ${ev.dmg.total}` : `${d.dice}d${d.sides}(${ev.dmg.dice}) + ${ev.dmg.mod}${ev.dmg.bonus ? ` + 격앙 ${ev.dmg.bonus}` : ''}${ev.dmg.dash ? ` + 돌진 ${ev.dmg.dash}` : ''}${ev.dmg.coat ? ` + ${A.oil.label} ${ev.dmg.coat}` : ''}${ev.dmg.fire ? ` + 화염 ${ev.dmg.fire}` : ''}${ev.dmg.far ? ` + ${G.thimble.name} ${ev.dmg.far}` : ''}${ev.dmg.con ? ` + ${G.pauldron.name} ${ev.dmg.con}` : ''} = ${ev.dmg.total}`;
    if (ev.crit) s += ` → 치명타(주사위 ×${D.rules.critMultiplier}) = ${ev.raw}`;
    if (ev.lostClash != null) s += ` → 합 패배 절반 = ${ev.lostClash}`;
    if (ev.vsDefense != null) s += ` → 수비를 골라 ×${A[ev.act].vsDefense} = ${ev.vsDefense}`;
    if (ev.cut != null) s += ` → 장갑 −${Math.round(atk.dmgCut * 100)}% = ${ev.cut}`;
    if (ev.defend) s += ` → 적 방어 1d${D.rules.defendDie}(${ev.defend.roll}) + 건강 ${ev.defend.con} = -${ev.defend.block}`;
    const side = ev.sidestep ? ` (${ev.sidestep.kind === 'ranged' ? `경로에서 ${D.rules.evadeSideM}m` : `${D.rules.evadeSideDeg}° 돌아`} 비켜섬, 거리 ${m(ev.sidestep.dist)})` : '';
    if (ev.evade) s += ev.evade.dodged ? ` → 적 회피 성공${side}` : ' → 적 회피 실패';
    if (ev.qte) s += ` → ${QTE_NAME[ev.qte]}${side}`;
    s += `${reductionText(ev)} ⇒ <b>피해 ${ev.final}</b>`;
    if (ev.shoveRoll) { const r = ev.shoveRoll; s += `, 밀치기 힘 대결 ${r.aRoll}+힘=${r.aTotal} : ${r.tRoll}+${STAT[r.tStat]}=${r.tTotal} → ${r.ok ? '밀침' : '버팀'}`; }
    if (ev.save) s += `, ${STAT[ev.save.stat]} 내성 ${ev.save.roll}+${STAT[ev.save.stat]}=${ev.save.total} 대 ${ev.save.target} → ${ev.save.ok ? '성공' : A[ev.act].bleed ? '<b>출혈</b>' : A[ev.act].daze ? '<b>' + saveResult(A[ev.act]) + '</b>' : '실패'}`;
    if (ev.push) s += `, ${isShoved(ev) ? '밀침' : '피해 밀림'} ${m(ev.push)} (거리 ${m(ev.dist)})`;
    return s;
  }

  // Seconds `who` takes at its move speed straight from where it is drawn to where the rules put it.
  const lineSec = who => Math.hypot(st[who].pos.x - spr[who].cur.x, st[who].pos.z - spr[who].cur.z) / st[who].speed;
  function refreshPositions() { syncPositions(); showTurn(); }

  // The turn's next action waits for a camera turn (duel.md v0.145 8-8-5-1-2): the next clash, walk, shot, attack, item, buff, pickup,
  // and the return to picking at the turn's end. It starts nextLeadSec before the turn stops (v0.146); the turn goes on to its end.
  // What belongs to the hit itself (its damage, push, wall) goes on during it.
  const AFTER_TURN = new Set(['move', 'clash', 'incoming', 'attack', 'slot', 'item', 'buff', 'pickup', 'volley', 'leftover', 'turnEnd']);
  const turnLeftMs = () => { const w = cam.ht || cam.tw; return w ? (w.ms ?? 0) - (performance.now() - w.at) : Math.abs(cam.goal - cam.yaw) > 0.05 ? Infinity : 0; }; // not started yet: wait a frame
  const turnStill = async () => { while (turnLeftMs() > D.camera.nextLeadSec * 1000) await sleep(16); };
  const ctx = {
    roll: sides => 1 + Math.floor(rng() * sides),
    rand: rng,
    qte: (dmg, spec) => runQte(dmg, spec),
    async reroll(roll, { pa, ea, rolls }) {
      await clashIn({ pa, ea, rolls, vsRanged: A[pa].type !== A[ea].type, winner: 'e' });
      return askReroll();
    },
    async emit(ev) {
      if (ev.tgtHp === 0 && ev.who === (ev.type === 'attack' ? 'e' : 'p')) killer = { wall: '벽 충돌', bleed: '출혈' }[ev.type] || A[ev.act].label; // stage-screens.md 6.3
      if (AFTER_TURN.has(ev.type)) await turnStill();
      switch (ev.type) {
        case 'reveal':
          log(`공개 — 플레이어: ${ev.pActs.map(logName).join(', ')} / 적: ${ev.eActs.map(a => A[a].label).join(', ') || '무기력'}`);
          $('tip').classList.remove('on'); // the picking's tips go with the reveal (10-2.3)
          revealed = true; curRow = -1;
          hud();
          break;
        case 'move':
          if (ev.item) { const t = st.p.fallen.find(x => x.key === ev.item); if (t) lookAt.p = new THREE.Vector3(t.pos.x, 0, t.pos.z); } // walking to pick it up: facing it
          if (ev.overrun) { const a = spr.e.cur, l = Math.hypot(st.e.pos.x - a.x, st.e.pos.z - a.z) || 1; lookAt.e = new THREE.Vector3(st.e.pos.x + ((st.e.pos.x - a.x) / l) * 2, 0, st.e.pos.z + ((st.e.pos.z - a.z) / l) * 2); } // running past: facing the way it runs
          log(`${ev.overrun ? `지나쳐 달림${ev.blocked ? '(벽에 박음)' : ''}` : ev.retreat ? '물러남' : ev.re ? '재접근' : '이동'} — 플레이어 ${m(ev.pMove)}, 적 ${m(ev.eMove)}, 거리 ${m(ev.from)} → ${m(ev.to)}`);
          // Whoever does not walk goes back to idle once its last pose has had its poseHoldSec, and waits for its action (duel.md v0.94 UX 9).
          // The one shooting as the walk starts is acting already: straight to its shot pose.
          for (const w of ['p', 'e']) if (ev.shot !== w && !(buffOn[w] && !(ev[w + 'Move'] > 0))) setPose(w, ev[w + 'Move'] > 0 ? 'move' : 'idle'); // a buff pose keeps its time
          // Drawn at the move speed, steady, with walkRampSec to start and to stop (movement.md v0.16 UX 2). A run at a shot does not slow
          // down into the time stop, and a runner that won runs on from it at speed, straight into the dash (clash.md v0.11 UX 7).
          const sec = walkOn && ev[walkOn + 'Move'] > 0 ? lineSec(walkOn) : ev.sec; walkOn = null;
          const on = ev.re && runOn, ra = Math.min(D.rules.walkRampSec, sec), ramp = [on ? 0 : ra, on || ev.shot || ev.blocked ? 0 : ra], walkMs = (sec + (ramp[0] + ramp[1]) / 2) * 1000;
          runOn = false;
          syncPositions(false, sec, ramp); showTurn(); // each at its own speed (movement.md v0.11 5)
          const cleared = clearView();
          // Melee vs ranged (clash.md v0.7 2.3): the shooter acts as the walk starts; the shot, at its own speed (1-1-1), lands as the walk ends.
          const shot = ev.shot && throwShot(ev.shot, null, true, undefined, walkMs);
          if (shot) arrowShown = true;
          [heldShot] = await Promise.all([shot, sleep(walkMs)]); // only the walk itself, no rest after it (UX 6-2)
          if (cleared && !ev.blocked) await turnStill(); // no turning while a clash rolls (duel.md 8-9); a run into the wall hits it at once
          lookAt.e = null;
          break;
        case 'turnEnd':
          closeEnd(); cam.pair = false;
          curRow = -1; renderPicker();
          why(''); // the reason line empties at the turn's end (UX 8.3)
          closeDice();
          setIcon('p'); setIcon('e');
          const turned = !st.over && clearView(true);
          await sleep((D.fx.restSec - SLIDE_SEC) * 1000); // the only rest in a turn: restSec counted from the last hit, its push included (duel.md 3-1)
          if (turned) await turnStill();
          idleAll(); // the idle pose shows only here (duel.md v0.93 UX 9)
          holdOut('p', false); holdOut('e', false);
          break;
        case 'slot':
          clashWon = walkOn = runCut = null; clashSeen = 0; if (ev.pa) curP = ev.pa;
          // A buff starts with the other side's action, whichever takes effect first (clash.md v0.27 1.11-1): its pose shows from here.
          for (const [w, a] of [['p', ev.pa], ['e', ev.ea]]) {
            buffOn[w] = !!a && A[a].kind === 'buff';
            if (buffOn[w]) { setPose(w, a, true); setTimeout(() => { if (spr[w].pose === a) setPose(w, 'idle'); }, D.fx.pairBuffPoseSec * 1000); }
          }
          if (!(isRanged(ev.pa) && isRanged(ev.ea))) { holdFor('p', ev.pa); holdFor('e', ev.ea); } // two shots: throwShot changes each in turn
          closeDice();
          setIcon('p', ev.pa); setIcon('e', ev.ea);
          // The width goes back only if this pair gets no close-up (UX 8-2-1): a close-up pair is two attacks, not both ranged.
          cam.pair = !!(ev.pa && ev.ea && A[ev.pa].kind === 'attack' && A[ev.ea].kind === 'attack' && !(isRanged(ev.pa) && isRanged(ev.ea)));
          if (!cam.pair) closeEnd();
          played({ p: ev.pa, e: ev.ea }); // a buff or pickup alone: its own row (clash.md 1-1)
          curRow = ord.done.length - 1; renderPicker(); // the row of the clash being played (UX 11-3.5)
          arrowShown = false;
          log(ev.slot != null ? `${ev.slot + 1}번 합: 플레이어 ${logName(ev.pa)} vs 적 ${A[ev.ea].label}` : `${[ev.pa && `플레이어 ${logName(ev.pa)}`, ev.ea && `적 ${A[ev.ea].label}`].filter(Boolean).join(' / ')} (합 없이)`); // numbers only for a clash (22-15.2)
          if (ev.ea && A[ev.ea].intent === 'skill' && A[ev.ea].kind === 'attack') enemySkillWhy(ev.ea);
          break;
        case 'item': // a potion or a coating, in its place in the order as it is finished (items.md v0.34 4); its row is lit by its slot.
          // No dice, no QTE; no words over the head for the coating (13-5.8).
          if (ev.heal != null) { // a potion, or 회복
            const h = A[ev.act].heal;
            log(`${WHO[ev.who]}, ${A[ev.act].label} — ${h.dice}d${h.sides}(${ev.dice})${h.add ? ` + ${h.add}` : ''} ⇒ <b>체력 +${ev.heal}</b> (${ev.hp - ev.heal} → ${ev.hp})`);
            floater(ev.who, `+${ev.heal}`, '#7fd36b'); // what the hp really rose by (13-5.1, 13-5.2)
          } else log(`${ev.replaced ? `플레이어 ${STATUS[ev.replaced].name} 끝 (각성으로 바뀜), ` : ''}플레이어, ${A[ev.act].label} — ${ev.apGain != null ? `AP +${ev.apGain}` : A[ev.act].clashBonus ? `합 보정 +${A[ev.act].clashBonus} (턴 ${ev.until}까지)` : `근접 무기를 쓰는 공격과 행동 피해 +${diceOf(A[ev.act].coat)} (${A[ev.act].turns}턴)`}`);
          sfx(ev.heal != null ? 'potion' : 'buff');
          hud(); await sleep(D.fx.itemHoldSec * 1000);
          break;
        case 'buff':
          if (ev.replaced) log(`${WHO[ev.who]} ${STATUS[ev.replaced].name} 끝 (${STATUS[A[ev.act].status].name}으로 바뀜)`); // 19-3.13
          const buff = A[ev.act], detail = buff.control || buff.status === 'aim' ? EFFECT[ev.act]()
            : `${buff.damageBonus ? '근접 피해' : '합 보정'} +${buff.damageBonus ?? buff.clashBonus} (턴 ${ev.until}까지)`;
          log(`${WHO[ev.who]} ${buff.label} — ${detail}`);
          if (ev.who === 'e') enemySkillWhy(ev.act);
          floater(ev.who, buffText(ev.act), '#ffe066');
          sfx('buff');
          hud();
          if (buffOn[ev.who]) break; // in a pair its pose began with the pair (slot), and nothing waits for it (clash.md v0.27 1.11-1)
          setPose(ev.who, ev.act); // pose names match the buff actions: focus, rage
          await sleep(D.fx.buffHoldSec * 1000);
          setPose(ev.who, 'idle');
          break;
        case 'reroll': // only the player's die rolls; the enemy's stays until the new result (17-3.5)
          hud();
          setDie($('dieP'), {});
          await spinDie($('dieP'), ev.roll.p);
          await dieResult(ev.roll, ev.winner);
          clashSeen++;
          clashSound(ev.roll, ev.winner); if (!ev.winner) await sleep(D.fx.tieRestSec * 1000);
          break;
        case 'clash':
          if (clashSeen < ev.rolls.length) await clashIn(ev);
          clashSeen = 0;
          log(`합 판정 — ${ev.rolls.map((r, i) => `${r.reroll ? '/ 다시 굴리기 ' : i ? '/ 다시 ' : ''}${r.pDice ? `${r.pAdv ? '유리' : '불리'} 보정(${r.pDice.join(', ')}) ` : ''}${r.p}+${r.pMod}=${r.pTotal} : ${r.eDice ? `${r.eAdv ? '유리' : '불리'} 보정(${r.eDice.join(', ')}) ` : ''}${r.e}+${r.eMod}=${r.eTotal}`).join(' ')} → 우선권 ${WHO[ev.winner]}${ev.crit ? ' (치명타)' : ''}${ev.shadow ? ` (${G.anklet.name})` : ''}`);
          clashWon = ev.winner; follows = !ev.vsRanged; // melee vs melee: the loser strikes after the winner
          cam.stop = false;
          if (heldShot) {
            const mw = isRanged(ev.pa) ? 'e' : 'p', won = ev.winner === mw;
            runOn = won && clashRan; // still in its running pose; the knocked-away shot fades while it runs on
            if (won) { cutShot(heldShot); setPose(mw, 'attack_melee', true); } else runCut = mw;
            if (won) { endShot(heldShot, true, true); heldShot = null; } // lost: it stays at its target until the hit is decided (clash.md v0.18 UX 6)
          }
          break;
        case 'incoming':
          lookAt.p = null; // hit, pushed or evading: facing the opponent (duel.md v0.119 UX 8-8-3-1, design reading)
          if (ev.act) holdFor('e', ev.act); // a defense before this blow may have held the shield out
          if (ev.spec.def.includes('defend')) holdOut('p', true);
          if (ev.act && !(isRanged(ev.act) && arrowShown)) setPose('e', readyPose('e', atkPose(ev.act))); // an axe already thrown: still the throw
          if (ev.act && ev.lostClash != null) why(`적, 합에 져서 피해 절반 (${ev.raw} → ${ev.lostClash})`);
          // A shot still to fly: the window opens readySec before it lands and the needle turns as it lands, the same warning as a melee
          // blow at any distance (duel-screen.md v0.35 1.7). A flight shorter than that opens it at the throw; runQte waits out the rest.
          // At its own speed (clash.md 1-1-1). Too close for the warning: its last part slows (shotSlowRate for shotSlowSec) and the window opens as it slows.
          let axe = null;
          await footWarn(); // before the shot leaves too: the ring never opens on a shot already in the air (22-40.1)
          if (ev.act === 'ranged' && !arrowShown) {
            const F = flightMs('e', 'p'), ready = D.qte.readySec * 1000;
            if (F >= ready) { axe = throwShot('e', null, true, D.fx.axeReadySec); await sleep(D.fx.axeReadySec * 1000 + F - ready); }
            else { let opened; const slowed = new Promise(r => (opened = r)); axe = throwShot('e', { dist: D.fx.shotSlowRate * D.rules.shotSpeed * D.fx.shotSlowSec, rate: D.fx.shotSlowRate, start: opened }, true, D.fx.axeReadySec); await slowed; }
          }
          openQte(ev.act ? ev.lostClash ?? ev.raw : ev.roll, ev.spec); // warning: needle still until the hit (UX 1)
          if (axe) { heldShot = await axe; arrowShown = true; }
          spr.e.flash = 1;
          if (!axe) await sleep(D.qte.warnHitSec * 1000);
          break;
        case 'attack': {
          if (ev.who === 'p' && ev.lostClash != null) why(`합에 져서 피해 절반 (${ev.raw} → ${ev.lostClash})`); // mine: no subject (22-9.6)
          // Scene cut (duel.md v0.136 8-11): a critical hit (a natural 20) that does damage, either side's, and the blow that fells the enemy,
          // as it lands. Not the blow that fells the player.
          const felled = ev.who === 'p' && ev.tgtHp === 0 && ev.final > 0;
          const shoved = isShoved(ev), cut = felled || (ev.crit && ev.final > 0 && ev.tgtHp > 0);
          if (ev.who === 'p' && isRanged(ev.act) && !arrowShown) { shotQuiet = !!ev.sidestep; heldShot = await throwShot('p', null, true); }
          if (ev.defend || ev.evade) setIcon('e', ev.defend ? 'defend' : 'evade'); // the enemy defense answering this hit
          if (ev.defend) holdOut('e', true);
          if (ev.who === 'p') holdOut('p', weaponFor('p', ev.act) === 'shield'); // after a defense of its own
          if (ev.defend || ev.evade) { const d = ord.def.find(x => !x.used); if (d) d.used = true; } // defenses are used in order (rules: makeDefense), the used one fades (UX 11-3.11)
          if (ev.evade) await showEvade(ev);
          const tgt = ev.who === 'p' ? 'e' : 'p';
          // The clash winner strikes in the finisher pose (clash.md UX 4). Provisional: melee attacks only, the image is a melee blow.
          const won = clashWon === ev.who; if (won) clashWon = null;
          wallTurn = won && !cut; // the clash loser pushed into the wall: that damage turns the view too (8-10)
          walkOn = won && follows ? tgt : null;
          const melee = A[ev.act].type === 'melee', blow = won && melee && ev.act !== 'charge' ? 'finisher' : atkPose(ev.act);
          // A pose younger than poseHoldSec skips the wind-up and goes straight to the blow (duel.md UX 9-3).
          if (melee && performance.now() - spr[ev.who].poseAt < D.fx.poseHoldSec * 1000) clearTimeout(spr[ev.who].poseTimer);
          else setPose(ev.who, melee ? readyPose(ev.who, blow) : blow);
          // The target reacts as a melee blow lands, an evade included (duel.md UX 9-7), not as the dash starts.
          const shot = heldShot, parry = !!shot && (!!ev.defend || ev.qte === 'guard'); // a blocked shot is parried (clash.md v0.18 UX 9)
          heldShot = null;
          if (shot) arrowShown = false; // the other side's shot of a volley still has to fly
          const react = ev.sidestep || parry ? 'defend' : ev.shoveRoll && ev.shoveRoll.ok ? 'shoved' : ev.final > 0 ? 'hit' : 'defend';
          if (!melee) setPose(tgt, runCut === tgt && ev.final > 0 ? 'shoved' : react);
          if (runCut === tgt && !ev.sidestep) spr[tgt].stagger = STAGGER_SEC;
          runCut = null;
          // After a QTE the blow comes on faster, lunge and hit stop at half (user decision 2026-12-18), and the hp drops as the weapon lands.
          const dashSec = ev.qte ? 2 * D.fx.qteStrikeSec : DASH_SEC;
          if (melee) { dashAt(ev.who, dashSec); await sleep(dashSec * 500); if (ev.qte) hud(); setPose(ev.who, blow, true); setPose(tgt, react, true); const wk = ev.sidestep ? null : spr[ev.who].weapon; if (['axe', 'hatchet'].includes(wk)) sfx('attackAxe', true); else if (SWORDS.has(wk)) sfx('attackSword', true); }
          if (!ev.sidestep) spr[tgt].flash = 1; // not on a dodge that works (duel.md v0.183 9-7-4-2)
          if (parry) sparkAt(shot.b);
          else if (shot && ev.sidestep) shotPast(shot);
          if (ev.final > 0 || parry || shoved) { // damage: hit stop first, then the shake and punch (duel.md v0.136 8-2-3, 8-2-4). Blocks and evades get none, a parry the hit stop only, a shove at 0 damage the shortest (8-2-4-4).
            const C = D.camera, sec = ev.qte ? feel(ev.final, C.qteHitStopMin, C.qteHitStopMax) : feel(ev.final, C.hitStopMin, C.hitStopMax);
            cam.freeze = sec; await sleep(sec * 1000);
            if (cut) { slowFor(C.slowSec, C.slowRate); cutTo(felled); } // then the slow motion, and the view turns and moves in through it (8-11-1)
            else if (won && ev.final > 0 && ev.tgtHp > 0) hitTurn(ev.final, tgt); // the clash loser's damage (8-10); not a lone attack's, nor one that fells (8-11-3)
          }
          if (shot && !ev.sidestep) endShot(shot, parry); // a hit shot stays where it struck through the hit stop, then goes (clash.md v0.26 UX 11)
          if (ev.final > 0) {
            const a = spr[ev.who].cur, b = spr[tgt].cur, l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
            const C = D.camera;
            cam.shakeDir = { x: (b.x - a.x) / l, z: (b.z - a.z) / l }; cam.shake = cam.shakeLen = feel(ev.final, C.shakeMin, C.shakeMax); cam.shakeAmp = feel(ev.final, C.shakeAmpMin, C.shakeAmpMax); cam.punch = { t: 0 };
          }
          if (ev.push >= D.camera.pushLagMin) cam.lag = SLIDE_SEC + D.camera.pushLagExtraSec; // a long push is followed late (8-1-2); by then the view has caught up
          const extra = ev.defend ? ` (방어 -${ev.defend.block})` : ev.evade && ev.evade.dodged ? ' (회피)' : '';
          // The clash winner's hit is the finishing blow: its number is finisherScale times the usual size (clash.md v0.4 UX 4). 
          const fin = won && ev.final > 0;
          // The enemy's hit on the player has the QTE result as its main sound.
          if (shoved) sfx('shove', ev.who === 'e'); else if (ev.final > 0) sfx(ev.crit ? 'hitBig' : 'hit', ev.who === 'e');
          // Blocked without a shield: a soft hit, not the shield's sound (duel-screen.md v1.97 15-3.5). A blow that got through already made its hit.
          if (ev.defend) { if (spr[tgt].off) sfx('block', ev.final > 0 || shoved); else if (!(ev.final > 0) && !shoved) sfx('hit', D.music.softBlockVol); } else if (ev.evade && ev.evade.dodged) sfx('dodge');
          floater(tgt, `-${ev.final}${extra}`, ev.final ? '#e8604a' : '#7fd36b', (ev.crit || ev.vsDefense) && ev.final > 0, fin); // doubled damage: a bigger number (UX 10-5.4, 19-4.6)
          dmgAt[tgt] = performance.now();
          if (ev.save) rollTag(tgt, ev.save.ok, `${STAT[ev.save.stat]} 내성`, ev.save.ok ? '성공' : '실패', `${iconDir()}stat_${ev.save.stat}.png`,
            A[ev.act].bleed ? '출혈' : A[ev.act].daze ? '다음 턴 불리' : ev.push && isShoved(ev) ? `밀침 ${m(ev.push)}` : '');
          if (ev.dmg.fire && ev.final > 0) sparkAt(spr[tgt].cur.clone().setY(tall(tgt) * 0.6), 1, 'fire'); // 불타는 검: a small flame on the one hit (19-4.1)
          log(attackText(ev));
          // A dodge's step aside is a walk at the move speed, the rest a timed slide (movement.md v0.30 UX 2-1).
          const stepSec = ev.sidestep && walkOn !== tgt ? lineSec(tgt) : 0;
          syncPositions(false, SLIDE_SEC); showTurn();
          if (stepSec) { const s = spr[tgt], ra = Math.min(D.rules.walkRampSec, stepSec); s.ramp = [ra, ra]; s.dur = stepSec + ra; }
          const wallSec = ev.wall && toWall(tgt);
          if (shoved) { spr[tgt].dustLeft = spr[tgt].dur; spr[tgt].dustNext = 0; }
          hud();
          // No rest and no idle pose after a hit: the next pair walks in as this push ends, number and slide still on screen (duel.md v0.93
          // UX 3-1). The loser of a melee clash strikes followUpSec after the winner's hit stop, or after a blow blocked to 0; a dodged one lets the step aside end (clash.md UX 8).
          await sleep((wallSec || (won && follows && !ev.sidestep && ev.tgtHp > 0 ? D.fx.followUpSec : Math.max(SLIDE_SEC, stepSec && spr[tgt].dur))) * 1000);
          break;
        }
        case 'weaponFall':
          drawFallen();
          log(`${isAxe(ev.key) ? thingName({ k: R.itemOf(ev.key) }) : nameOf(ev.key)} 떨어짐`);
          break;
        case 'pickup':
          lookAt.p = null; // picked up: back to the opponent
          drawFallen(); if (!isAxe(ev.key)) grab(gearAt(ev.key));
          sfx('ok');
          log(`플레이어, ${nameOf(ev.act)}`);
          hud();
          await sleep(D.fx.pickupHoldSec * 1000); // provisional
          break;
        case 'evadeMove': // hit all the same: once the push is over it walks aside (duel.md v0.106 UX 9-7)
          if (walkOn === ev.who && ev.dist > A[curP].range[1] + 1e-6) { log(`${WHO[ev.who]} 맞은 뒤 비켜섬 (거리 ${m(ev.dist)})`); break; } // the walk in that comes next draws both
          if (walkOn !== ev.who) await sleep((1 - spr[ev.who].t) * spr[ev.who].dur * 1000);
          setPose(ev.who, 'defend'); // as a dodge that works (duel.md v0.181 9-7-4)
          log(`${WHO[ev.who]} 맞은 뒤 비켜섬 (거리 ${m(ev.dist)})`);
          {
            const sec = lineSec(ev.who), ra = Math.min(D.rules.walkRampSec, sec);
            syncPositions(false, sec, [ra, ra]); showTurn(); const cleared = clearView();
            await sleep((sec + ra) * 1000);
            if (cleared) await turnStill();
          }
          break;
        case 'bleed': // turn end, no QTE (prototype-duel v0.42 8.4). Provisional staging: the wall hit's, without the push.
          spr[ev.who].flash = 1;
          floater(ev.who, `-${ev.roll}`, '#e8604a'); // a plain damage number, no words (19-3.8)
          sfx('hit');
          log(`${WHO[ev.who]}, 출혈${ev.takenCut ? ' ' + ev.rolled + reductionText(ev) : ''} — 체력 −${ev.roll} (${ev.tgtHp + ev.roll} → ${ev.tgtHp})`);
          hud();
          await sleep(D.fx.bleedHoldSec * 1000);
          break;
        case 'wall': {
          const s = spr[ev.who], C = D.camera, hurt = ev.final > 0;
          if (ev.who === 'p' && s.wallAt) { // the rest of the way, after the QTE; blocked to 0, only a light touch
            s.from.copy(s.cur); s.target.copy(s.wallAt); s.t = 0; s.ramp = hurt ? [0, 0] : null; s.dur = hurt ? D.fx.wallHitSec : SLIDE_SEC;
            await sleep(s.dur * 1000);
          }
          s.t = 1; s.wallAt = null; // at the wall before the hit stop holds it there
          if (hurt) s.flash = 1;
          setPose(ev.who, hurt ? 'hit' : 'defend'); // blocked to 0: the number only (8-2-5-5)
          floater(ev.who, `벽 충돌 -${ev.final}`, '#e8604a');
          if (hurt) sfx('wall');
          log(`${WHO[ev.who]} 벽에 부딪힘: ${ev.dice}d${D.rules.wallDamageDie}(${ev.roll})${ev.dice > 1 ? ` ${G.ram.name}` : ''}${ev.qte ? ` → ${QTE_NAME[ev.qte]}` : ''}${reductionText(ev)} ⇒ <b>피해 ${ev.final}</b>`);
          hud();
          if (hurt) dustAt('wall', s);
          if (hurt) { // always the strongest, whatever the damage (8-2-5-4)
            cam.freeze = C.hitStopMax; await sleep(C.hitStopMax * 1000);
            const v = s.target.clone().sub(s.from); if (v.lengthSq() < 1e-6) v.copy(s.target); // the way it was pushed; on the wall already: outward
            v.normalize(); cam.shakeDir = { x: v.x, z: v.z }; cam.shake = cam.shakeLen = C.shakeMax; cam.shakeAmp = C.shakeAmpMax; cam.punch = { t: 0 };
          }
          if (wallTurn && ev.final > 0 && ev.tgtHp > 0) hitTurn(ev.final, ev.who); // not when the wall fells (8-11-3)
          wallTurn = false;
          await sleep(D.fx.restSec * 1000); // after a wall hit (duel.md 3-1)
          break;
        }
        case 'knock':
          if (clashSeen < ev.rolls.length) await clashIn({ ...ev, vsRanged: false, winner: null }); // the tied dice and their sound come before the push (clash.md 5)
          cam.stop = false; // a tie after a reroll
          log(`근접 합 판정 동점(${ev.tie}) — 동점 밀림: 플레이어 ${m(ev.p)}, 적 ${m(ev.e)}, 거리 ${m(ev.dist)} → 다시 굴림`);
          if (ev.p > 0) setPose('p', 'shoved');
          if (ev.e > 0) setPose('e', 'shoved');
          if (Math.max(ev.p, ev.e) >= D.camera.pushLagMin) cam.lag = SLIDE_SEC + D.camera.pushLagExtraSec;
          refreshPositions();
          await sleep(ev.walls.length ? Math.max(...ev.walls.map(toWall)) * 1000 : D.fx.tiePushHoldSec * 1000);
          break;
        case 'hold':
          log(`${WHO[ev.who]} 집중: d20(${ev.roll}) + 건강 ${ev.con} = ${ev.total} 대 ${ev.target} → ${ev.kept ? '유지' : `<b>${A[ev.act].label} 끝</b>`}`);
          { const nm = { rage: '격앙', focus: '정신 집중', awaken: '각성' }[ev.act]; if (ev.kept) rollTag(ev.who, true, nm, '유지', iconSrc(ev.act)); else rollTag(ev.who, false, '집중', '깨짐', null, nm); }
          hud();
          if (!spr[ev.who].wallAt) await sleep(D.fx.holdCheckSec * 1000); // on its way into the wall: the wall hit comes at once
          break;
        case 'leftover':
          buffOn.p = buffOn.e = false;
          if (ev.who === 'p') curP = ev.act;
          holdFor(ev.who, ev.act);
          closeDice();
          arrowShown = false;
          setIcon(ev.who, ev.act); setIcon(ev.who === 'p' ? 'e' : 'p');
          closeEnd(); // lone attacks get no close-up (UX 8-2-2)
          played({ [ev.who]: ev.act }); // an unpaired action gets a row of its own
          curRow = ord.done.length - 1; renderPicker();
          log(`${WHO[ev.who]} ${logName(ev.act)} (합 없이)`); // no leftover stage (clash.md v0.34 1-12)
          if (ev.who === 'e' && A[ev.act].intent === 'skill' && A[ev.act].kind === 'attack') enemySkillWhy(ev.act);
          break;
        case 'voided':
          log(`${WHO[ev.who]} ${logName(ev.act)} — 합에 져서 무효`);
          if (A[ev.act].type === 'melee') why(`${ev.who === 'e' ? '적, ' : ''}합에 져서 그 자리에 멈춤`); // mine: no subject (22-9.6)
          else if (ord.done.length) { ord.done.at(-1)['crack' + ev.who] = true; renderPicker(); } // a shot lost to a melee: its cell cracks till the turn ends, no words (22-15.6)
          if (!runOn) await sleep(D.fx.voidedHoldSec * 1000); // the runner that won does not wait
          break;
        case 'volley':
          log(ev.apart ? `원거리끼리 — 다른 때 쏨 → ${WHO[ev.first]} 먼저` : `원거리끼리 — 민첩+투사체 속도 플레이어 ${ev.pSpeed} : 적 ${ev.eSpeed} → ${ev.first ? `${WHO[ev.first]} 먼저` : '동시 명중'}`);
          break;
        case 'awakeDrop': // prototype-duel v0.87 6.4-1: 각성 ended, the action picked with its +1 cost does not run
          log(`각성이 끝나 ${logName(ev.act)} 취소`);
          break;
        case 'pickupCancel': // 20-3.7: what was picked after it fades, no words on screen
          ord.cut = true; renderPicker();
          log(`플레이어, 줍기 취소 — 뒤 행동 ${ev.dropped.length}개 취소`);
          break;
        case 'skipped':
          log(`${WHO[ev.who]} 쓰러짐 — ${logName(ev.act)} 처리 안 함`);
          break;
        case 'defenseExpired':
          log(`공격이 오지 않아 ${WHO[ev.who]} ${ev.acts.map(a => A[a].label).join(', ')} 소멸`);
          break;
      }
    },
  };

  // Reward cards of a won duel (duel-screen 22-20): one row, same frame, the skip under it; no input for CARD_LOCK_MS.
  let cards = [], cardAt = -1, cardPt = null, cardsFrom = 0, cleared = false; // cleared: the won duel was a section's last
  const CARD_LOCK_MS = D.fx.windowLockSec * 1000; // (16.1-3)
  // A card: picture and name only; a stat also what it goes to. The rest is on its board (22-20.4, 5).
  function cardHtml(c) {
    if (c.item) return `<i class="art">${shopPic(c.item)}</i><b>${A[c.item].label}</b>`;
    if (c.gear) { const g = G[c.gear]; return `<i class="art">${shopPic(c.gear)}</i><b>${g.name}</b>`; } // a first weapon: its picture and name only (room-screen 14-4.2, 15-1)
    if (c.stat) { const v = R.statsOf(run)[c.stat]; return `<i class="art"><img src="${iconDir()}stat_${c.stat}.png" alt=""></i><b>${STAT[c.stat]} ${v} → <span class="up">${v + 1}</span></b>`; }
    return `<i class="art"><img src="${iconSrc(c.act)}" alt=""></i><b>${A[c.act].label}</b>`;
  }
  // cardAt: -1 nothing lit, 0.. a card, cards.length the skip button (22-20.8~9).
  // ---------- the run's end (run.md 6, stage-screens.md 6) ----------
  // The view goes to the fallen player, as near as the corridor's look at the foe, for loseSec; a key or a press goes on, one in the first loseLockSec does not count.
  function loseScene() {
    losing = true; document.body.classList.add('losing'); lookOff(); $('tip').classList.remove('on');
    cam.c.add(cam.lead).setY(BODY.h / 2); cam.d = cam.shownD ?? cam.d; cam.vo = cam.vo || { x: 0, y: 0 };
    setPose('p', 'hit', true); clearTimeout(spr.p.poseTimer);
    const at = performance.now();
    return new Promise(res => {
      let skip = false;
      const on = e => {
        if ($('settings').classList.contains('on') || e.code === 'KeyM' || e.code === 'F1') return;
        e.preventDefault(); e.stopImmediatePropagation();
        if (!e.repeat && performance.now() - at >= D.fx.loseLockSec * 1000) skip = true;
      };
      for (const t of ['keydown', 'mousedown']) addEventListener(t, on, true);
      (async () => {
        while (!skip && performance.now() - at < D.fx.loseSec * 1000) await sleep(16);
        for (const t of ['keydown', 'mousedown']) removeEventListener(t, on, true);
        res();
      })();
    });
  }
  function loseFrame(dt) {
    const k = 1 - Math.exp(-dt * D.camera.loseCamEaseRate);
    cam.c.lerp(tmpV.copy(spr.p.cur).setY(BODY.h / 2), k); cam.d += (CAM_FULL * D.camera.loseCamMul - cam.d) * k; cam.vo.x *= 1 - k; cam.vo.y *= 1 - k;
    viewAt();
  }
  const endLose = () => { losing = false; document.body.classList.remove('losing'); };
  // The result window: where, who did it, the build as it ended, and two buttons with the cursor on '다시 시작'.
  let resAt = 1, resFrom = 0;
  const resBtns = () => [...$('endRes').querySelectorAll('.mbtn')];
  const resTo = i => { resAt = i; resBtns().forEach((b, n) => b.classList.toggle('cursor', n === i)); };
  function showResult(won) {
    const box = $('endRes'), p = builtP(), row = (cls, els) => { const d = document.createElement('div'); d.className = cls; d.append(...els); box.append(d); };
    const cell = (t, o) => { const b = rcell(t, o); b.onmouseenter = () => roomTip(b._tip, b); b.onmouseleave = () => $('tip').classList.remove('on'); return b; };
    showCards([]); $('endNote').textContent = ''; box.hidden = false;
    $('endText').hidden = false; $('endText').textContent = won ? '최종 승리' : '패배'; $('endText').style.color = won ? 'var(--good)' : 'var(--bad)';
    box.innerHTML = `<div>섹션 ${run.section}, 결투 ${duelNo + 1}/${D.section.duels.length}</div>`
      + (won ? '' : `<div><span class="port foe" data-fig="${$('portE').dataset.fig}"><i></i></span><span class="who">${st.e.name}<br><span class="meta">${killer}</span></span></div>`) + '<hr>';
    row('', [...run.weapons, ...run.trinkets].map(t => cell(t, t ? { bare: true, pic: shopPic(t.k) } : {})));
    row('acts', R.skillsOf(run).map(s => cell(null, { html: icon(s), cls: 'skill', hint: A[s].label, tip: tipHtml(s, p) })));
    box.insertAdjacentHTML('beforeend', `<div class="stats">${Object.entries(R.statsOf(run)).map(([k, v]) => `<span data-hint="${STAT[k]}">${statIc(k).replace('class="inl" ', '')}${v}</span>`).join('')}</div>`);
    row('btns', [['메인 메뉴로', toTitle, ''], ['다시 시작', startRun, 'red']].map(([word, go, cls], i) => {
      const b = document.createElement('button'); b.className = 'mbtn ' + cls; b.textContent = word; b.tabIndex = -1; b.onmouseenter = () => resTo(i);
      b.onclick = () => { if (performance.now() - resFrom >= D.fx.windowLockSec * 1000) go(); };
      return b;
    }));
    resFrom = performance.now(); resTo(1); $('end').classList.add('on');
  }
  function resKey(code) {
    if (!$('end').classList.contains('on')) return;
    if (code === 'ArrowLeft' || code === 'ArrowRight') { const to = code === 'ArrowLeft' ? 0 : 1; if (to !== resAt) { sfx('move'); resTo(to); } }
    else if (/^(Space|Enter|NumpadEnter)$/.test(code)) resBtns()[resAt].click();
  }

  const cardEls = () => [...$('endCards').children, $('endSkip')];
  function showCards(list) {
    cards = list; cardAt = -1; cardsFrom = performance.now(); kbOff();
    const box = $('endCards'), skip = $('endSkip');
    box.innerHTML = list.map(c => `<button class="ecard">${cardHtml(c)}</button>`).join('');
    skip.innerHTML = `<i class="coin"></i>${D.section.skipGold}골드 받기`; // no '+', the coin against the number (user decision 2026-12-19)
    $('end').classList.toggle('cards', list.length > 0);
    box.style.display = skip.style.display = list.length ? '' : 'none'; $('endRes').hidden = true;
    if (run.reward?.start) skip.style.display = 'none'; // a new run's sword card: picked, never skipped (room-screen 14.4)
    cardEls().forEach((b, i) => {
      b.onmouseenter = b.onmousemove = e => { cardPt = { x: e.clientX, y: e.clientY }; cardTo(i); }; b.onclick = () => takeCard(i); // the board goes with the mouse
      b.onmouseleave = () => { if (!document.body.classList.contains('kbcur')) cardTo(-1); };
    });
    cardTo(-1);
  }
  function cardTo(i) {
    cardAt = i;
    cardEls().forEach((b, n) => b.classList.toggle('cursor', n === i));
    const c = cards[i]; roomTip(c?.item || c?.gear ? thingTip({ k: c.item || c.gear }) : c?.act ? tipHtml(c.act, builtP()) : '', cardEls()[i]); // a stat says all on its card
  }
  // ←→ between the cards, ↓ to the skip and ↑ back, Space or Enter takes; with nothing lit any of them only lights the first card (22-20.9).
  function cardKey(code) {
    const ok = /^(Space|Enter|NumpadEnter)$/.test(code), n = cards.length;
    if (performance.now() - cardsFrom < CARD_LOCK_MS || !(ok || code.startsWith('Arrow'))) return;
    if (ok && cardAt >= 0) return takeCard(cardAt);
    const to = cardAt < 0 ? 0 : code === 'ArrowDown' ? n : cardAt === n ? (code === 'ArrowUp' ? 0 : n) : code === 'ArrowRight' ? (cardAt + 1) % n : code === 'ArrowLeft' ? (cardAt + n - 1) % n : cardAt;
    document.body.classList.add('kbcur');
    if (to !== cardAt) { sfx('move'); cardPt = null; cardTo(to); }
  }
  function takeCard(i) {
    if (performance.now() - cardsFrom < CARD_LOCK_MS || !cards.length) return;
    if (!cards[i] && run.reward?.start) return;
    const c = cards[i] || { gold: D.section.skipGold }; // past the cards: the skip
    sfx(c.gold ? 'coin' : 'buff');
    if (R.takeReward(run, c)) run.unslotted = true; // the dot on the gear box stays until the build is opened
    if (run.reward?.full) run.hp = R.playerMaxHp(run); // a section clear: full once the card is taken or skipped, a 건강 card's new max too (run.md v0.34 5.2)
    if (c.gear) R.enterRoom(run, rng); // the display is set after the first weapon: owned gear never shows (room.md 3.4)
    cards = []; run.reward = null; $('tip').classList.remove('on'); $('end').classList.remove('on');
    renderRoom(); // kept now (run.md 7.1-2), the cell free to move in
  }
  // The cell's reward window (room-screen 14): on coming in, before anything else there. The heal goes on the hp orb as it opens; a run's first
  // cell has only the four weapon cards. No card to take: the skip's gold, no window (progression 2.2-3).
  function showReward() {
    const r = run.reward;
    if (!r || !roomOn) return;
    let note = r.note || ''; const hp0 = run.hp;
    if (r.heal) {
      const f = { hp: run.hp, maxHp: R.playerMaxHp(run) }, before = f.hp, healed = R.winHeal(f);
      run.hp = f.hp; r.heal = false;
      note = r.note = healed ? `체력 ${before} → ${run.hp} (+${healed})\n` : ''; // no hp line for a heal of 0 (room-screen 14-2.2)
    }
    if (!r.cards.length) { // no card to pick: the skip gold and the heal as the room opens, saved as taken (progression v0.36 2-3, room-screen 14.6)
      run.gold += D.section.skipGold; if (r.full) run.hp = R.playerMaxHp(run); run.reward = null; saveRun();
      sfx('coin'); renderRoom(); floatAt($('rGold'), `+${D.section.skipGold}`, 'var(--good)');
      if (run.hp > hp0 && !r.full) floatAt($('pPanel').querySelector('.bar'), `+${run.hp - hp0}`, 'var(--good)');
      return;
    }
    const first = !r.title;
    $('endText').hidden = first; $('endText').textContent = r.title || ''; $('endText').style.color = 'var(--cream)';
    $('endNote').textContent = note + (first ? '무기를 하나 고르세요' : '보상을 하나 고르세요');
    showCards(r.cards); renderRoom(); $('end').classList.add('on');
  }
  // Out of the arena: the room, after a section's boss the next section's (run.md 5).
  function toRoom() {
    if (cleared) { R.nextSection(run); duelNo = 0; newDuel({ behind: true }); }
    openRoom();
  }

  async function play() {
    guideDone(); // the guide's turn start pressed: that step is seen
    sfx('go');
    // Hand the picks over and clear them: resolveTurn spends the cost, so keeping them would subtract it twice.
    camBack(); // turn start: the player's camera offset eases away and the view follows on its own (UX 8-6)
    const chosen = picks, at = itemAt;
    picks = []; itemAt = [];
    const cq = R.clashQueues(chosen, eActs);
    ord = { done: [], rest: await R.predictRows(st, chosen, eActs).catch(() => []), p: cq.p, e: cq.e, def: cq.defenses.map(a => ({ a })), defP: chosen.filter(isDef).map(a => ({ a })) };
    busy = true; renderPicker();
    st.p.itemAt = [...at]; // predictRows may have spent its copy
    await R.resolveTurn(st, chosen, eActs, ctx);
    busy = false; tipOk = false; kbOff(); // the cursor's board waits for an arrow key or the mouse (22-9.1)
    if (st.over) {
      stopSong(D.music.fadeSec);
      hud();
      const won = st.over === 'win', last = duelNo === D.section.duels.length - 1, sec = run.section, final = sec >= D.section.count;
      const ending = won && last && final; // the run clear: the collecting is the ending, its window after the door (duel.md 7.8)
      if (!won || ending) dropSave(); // before the end is shown (run.md 7.4)
      if (won && !ending) {
        R.keepItems(run, st.p); // a used item leaves its slot, a hand axe picked up is kept
        // The cards and the heal wait for the cell (progression v0.31 2.1-0, room-screen 14); a section clear heals in full there (run.md 5.2).
        run.reward = { cards: [], grade: st.e.grade, title: last ? `섹션 ${sec} 클리어` : '승리', heal: !last, full: last };
        if (!last) { run.hp = st.p.hp; duelNo++; }
      }
      cleared = won && last;
      if (won) sfx('crowdCheer');
      if (won) throwCoins(ending ? D.loot.endingCoins : R.rewardOf(st.e.grade) / D.loot.coinGold); // room.md 4.1
      if (won) { // shortcut: the hit pose stays, until a felled one is drawn
        felled = true; setPose('e', 'hit', true); clearTimeout(spr.e.poseTimer);
        busy = true; await sleep(D.loot.fallSec * 1000); busy = false;
      }
      sfx(won ? 'win' : 'lose');
      if (!won) { busy = true; await loseScene(); busy = false; return showResult(false); }
      startLoot(ending); // the collecting at once (duel.md v0.192 7.2)
      return;
    }
    beginTurn();
  }

  // ---------- input ----------
  $('clear').onclick = () => { if (picks.length) sfx('cancel'); picks = []; renderPicker(); };
  hintOn($('clear'), '다시 고르기');
  $('kGo').onclick = play;
  // Camera by mouse, only while picking (UX 8-3~8-5): hold the wheel button and drag = pan over the floor, wheel = zoom,
  // wheel-button double-click = back to the automatic place. No rotation. The right button does nothing yet (its 'cancel' is still being decided).
  const picking = () => !busy && !st.over;
  const lootSteer = () => !!loot && !loot.out; // collecting: pan and zoom as in picking, until the walk out (stage-screens.md v0.30 1-6-1)
  const steer = () => picking() || lootSteer();
  // The mouse moves: back to 'only what it points at'; a board the keys opened goes unless the mouse is on that square.
  addEventListener('mousemove', e => {
    if (!document.body.classList.contains('kbcur') || !(e.movementX || e.movementY)) return;
    kbOff(); rTipOk = tipOk = false;
    if (cards.length) cardTo(cardEls().findIndex(b => b.matches(':hover')));
    if (!(e.target.closest && e.target.closest('.rcell, .ri, button.hc, .ecard, #settings button'))) $('tip').classList.remove('on');
  });
  let tipOk = false; // the hotbar cursor's board shows only once an arrow key has moved the cursor this turn (22-9.1)
  let drag = null, lastMid = 0;
  addEventListener('mousedown', e => {
    if (e.button !== 1) return;
    e.preventDefault(); // no browser auto-scroll
    if (!steer()) return;
    if (performance.now() - lastMid < D.camera.dblClickSec * 1000) { camBack(); lastMid = 0; return; }
    lastMid = performance.now(); cam.back = 0;
    drag = { x: e.clientX, y: e.clientY };
  });
  addEventListener('mousemove', e => {
    if (!drag) return;
    if (!steer() || !(e.buttons & 4)) { drag = null; return; }
    const mpp = (2 * cam.d * Math.tan((camera.fov * Math.PI) / 360)) / innerHeight; // metres per pixel at the view centre
    // Along the view's own right and forward, so the floor follows the drag at any yaw (UX 8-9). The floor is tilted away: a pixel covers more of it up-screen.
    const rt = camRight(), fw = camFwd(), dx = (e.clientX - drag.x) * mpp, dy = ((e.clientY - drag.y) * mpp) / CAM_DIR.y;
    cam.pan.x += -dx * rt.x + dy * fw.x; cam.pan.z += -dx * rt.z + dy * fw.z;
    drag = { x: e.clientX, y: e.clientY };
    // Never bank more pan than the arena allows, so dragging back answers at once.
    const base = loot ? (cam.lootBase || new THREE.Vector3()).clone() : new THREE.Vector3((spr.p.cur.x + spr.e.cur.x) / 2, 0, (spr.p.cur.z + spr.e.cur.z) / 2), at = base.clone().add(cam.pan); // collecting: about where the player was
    cam.pan.copy(boxClamp(at, base)).sub(base);
  });
  addEventListener('mouseup', e => { if (e.button !== 1) return; if (drag && lootSteer()) camBack(); drag = null; }); // collecting: let go and the view eases back onto the player (stage-screens v0.36 1-6.5-1)
  renderer.domElement.addEventListener('wheel', e => {
    e.preventDefault();
    if (!steer()) return;
    cam.back = 0;
    // From 'minimum width' metres to the arena's diameter times zoomMaxMul across (duel.md v0.187 8-4-2, 8-4-3). A view already past a limit
    // (the automatic one may be) is not pulled back, only kept from going further.
    const z = cam.zoom * Math.exp(e.deltaY * D.camera.wheelZoom), b = cam.baseD || 1, zIn = widthD(D.camera.zoomMinWidth) / b, zOut = widthD(2 * st.arena * D.camera.zoomMaxMul) / b;
    cam.zoom = e.deltaY < 0 ? Math.max(z, Math.min(cam.zoom, zIn)) : Math.min(z, Math.max(cam.zoom, zOut));
  }, { passive: false });
  // Right button and Esc: the last pick comes out (18-5.5), or the open list closes. Backspace empties all picks at once.
  const undoOne = () => {
    if (!picking()) return;
    if (rPop) return popKey('Escape');
    if (picks.length) sfx('cancel');
    picks.pop();
    renderPicker();
  };
  $('undo1').onclick = undoOne;
  addEventListener('contextmenu', e => { e.preventDefault(); if (menu) return menu.yes && closeMenu(); if ($('settings').classList.contains('on')) return; if (loot) lootKey('Escape'); else if (roomOn) roomKey({ code: 'Escape' }); else undoOne(); });
  // The pause menu (run.md 8, stage-screens.md 5): Esc with nothing left to close. yes: the question before a new run instead, yes() its answer;
  // back: the menu it was asked from. The game stands still under both.
  let menu = null;
  const canMenu = () => !tEl('title').classList.contains('on') && !hintStop && !losing && !$('qte').classList.contains('on') && !$('end').classList.contains('on') && !(rDrag && rDrag.on)
    && (loot ? !loot.swap && !rPop && !loot.gone : roomOn ? rc.zone === 'menu' && !pick && !pitWait : busy || (!rPop && !picks.length));
  const paintMenu = () => $('menu').querySelectorAll('button').forEach((b, i) => b.classList.toggle('cursor', i === menu.at));
  // ask, word: the question and its red button; '메인 메뉴로' while collecting asks once too (stage-screens.md v0.51 5.4-1, run.md 8.2-2).
  function openMenu(yes, ask = '새 게임을 시작하면 현재 진행 상황이 사라집니다.', word = '새 게임') {
    if (!menu) { lookOff(); $('tip').classList.remove('on'); sfx('move'); }
    menu = { yes, back: !!menu, at: 0 };
    const toMain = () => {
      if (roomOn) { closeMenu(); return toTitle(); }
      const warning = loot?.ending ? '메인 메뉴로 돌아가면 이어서 플레이할 수 없습니다.'
        : loot ? '메인 메뉴로 돌아가면 방금 이긴 결투를 다시 치러야 합니다.'
        : '메인 메뉴로 돌아가면 이번 결투를 처음부터 다시 시작해야 합니다.';
      openMenu(toTitle, warning, '메인 메뉴로');
    };
    const rows = yes ? [['취소', closeMenu], [word, () => { menu.back = false; closeMenu(); yes(); }, 'red']]
      : [['계속하기', closeMenu, 'red'], ['소리', () => setSnd(!sndOn), '', 'mSnd'], ['새 게임', () => openMenu(freshRun)], ['메인 메뉴로', toMain]];
    $('menu').innerHTML = `<div class="mboard">${yes ? `<p>${ask}</p>` : ''}<div class="mlist"></div></div>`;
    rows.forEach(([word, on, cls = '', id = ''], i) => {
      const b = document.createElement('button');
      b.className = `mbtn ${cls}`; b.id = id; b.textContent = word; b.tabIndex = -1; b.onclick = on; b.onmouseenter = () => { menu.at = i; paintMenu(); };
      if (id === 'mSnd') { b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(sndOn)); }
      $('menu').querySelector('.mlist').append(b);
    });
    $('menu').classList.add('on'); setPaused(true); paintMenu();
  }
  function closeMenu() {
    const back = menu.back; menu = null;
    if (back) { menu = {}; openMenu(); menu.back = false; return; }
    $('menu').classList.remove('on'); $('menu').innerHTML = ''; setPaused(false);
  }
  $('menu').addEventListener('mousedown', e => { if (e.target === $('menu')) closeMenu(); }); // a press outside the box
  // The settings window (duel-screen 22-7): F1 opens and closes it, anywhere but in a QTE. While open it takes every key but M
  // (sound, 7), the duel stops, and ↑↓ move, Space or Enter picks; Esc, F1 or a press outside closes it.
  const setRows = () => [...$('settings').querySelectorAll('button')];
  let setAt = 0;
  const paintSet = () => setRows().forEach((b, i) => b.classList.toggle('cursor', i === setAt));
  function showSettings(on) {
    if (on && $('qte').classList.contains('on')) return;
    if (on) { lookOff(); setAt = 0; kbOff(); paintSet(); }
    $('settings').classList.toggle('on', on); setPaused(on);
  }
  addEventListener('keydown', e => { // capture, registered first: before the reroll prompt's and the QTE's keys
    if (menu) { // it takes every key but M
      if (e.code === 'KeyM') return;
      e.preventDefault(); e.stopImmediatePropagation();
      const step = /^Arrow(Up|Left)$/.test(e.code) ? -1 : /^Arrow(Down|Right)$/.test(e.code) ? 1 : 0, rows = $('menu').querySelectorAll('button');
      if (step) { menu.at = (menu.at + step + rows.length) % rows.length; paintMenu(); sfx('move'); }
      else if (e.repeat) return;
      else if (e.code === 'Escape') closeMenu();
      else if (/^(Space|Enter|NumpadEnter)$/.test(e.code)) rows[menu.at].click();
      return;
    }
    const open = $('settings').classList.contains('on');
    if (e.code === 'Escape' && !open && !e.repeat && canMenu()) { e.preventDefault(); e.stopImmediatePropagation(); return openMenu(); }
    if (e.code === 'F1') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && !PUBLIC) showSettings(!open); return; }
    if (!open || e.code === 'KeyM') return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat && e.code !== 'ArrowUp' && e.code !== 'ArrowDown') return;
    const n = setRows().length;
    if (e.code === 'Escape') showSettings(false);
    else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { setAt = (setAt + (e.code === 'ArrowUp' ? n - 1 : 1)) % n; paintSet(); sfx('move'); }
    else if (e.code === 'Space' || e.code === 'Enter') setRows()[setAt].click();
  }, true);
  addEventListener('keyup', e => { if (menu || $('settings').classList.contains('on')) e.stopImmediatePropagation(); }, true);
  $('settings').addEventListener('mousedown', e => { if (e.target === $('settings')) showSettings(false); }); // a press outside the box
  setRows().forEach((b, i) => b.addEventListener('mouseenter', () => { setAt = i; paintSet(); }));
  // Shortcuts (18-5): a cell's key picks it, Enter = reveal, Esc = take the last pick out, Backspace = undo. Key codes, so they work with the Korean IME on.
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyM') { if (!e.repeat) setSnd(!sndOn); return; } // sound on and off, any time (15-4.2)
    if (e.code === 'Tab') { e.preventDefault(); if (!e.repeat) lookOn(); return; } // look around: while picking and while the turn plays (14-5.5)
    if (e.repeat) return;
    if (loot && !$('end').classList.contains('on')) { if (e.code.startsWith('Arrow') || /Space|Enter/.test(e.code)) e.preventDefault(); return lootKey(e.code.replace('Numpad', '')); }
    // Result window: the cursor is on its button, confirm presses it (14-3.10).
    if (cards.length && $('end').classList.contains('on')) { // the reward cards, in the cell (room-screen 14)
      if (e.code.startsWith('Arrow') || /Space|Enter/.test(e.code)) e.preventDefault();
      return cardKey(e.code);
    }
    if (prep) { if (/Space|Enter/.test(e.code)) e.preventDefault(); return hallKey(e.code.replace('Numpad', '')); }
    if (st.over && $('end').classList.contains('on')) { if (e.code.startsWith('Arrow') || /Space|Enter/.test(e.code)) e.preventDefault(); return resKey(e.code); }
    if (roomOn) { if (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Enter') e.preventDefault(); roomKey(e); return; }
    if (busy || st.over) return;
    if (rPop) { if (e.code.startsWith('Arrow') || /Space|Enter/.test(e.code)) e.preventDefault(); return popKey(/Enter$/.test(e.code) ? 'Space' : e.code); } // gear or pickup list (22-27, 22-28)
    // Cursor: arrows move it, Space confirms (14-2, 14-3). A focused button must not also take the Space.
    if (e.code.startsWith('Arrow') || e.code === 'Space') {
      e.preventDefault();
      if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
      if (e.code === 'Space') curEl().click();
      else moveCur(e.code);
      return;
    }
    // A cell's own key picks it at once (18-5.1).
    const k = { Minus: '-' }[e.code] || e.code.replace(/^(Digit|Key)/, ''), cell = k.length === 1 && barCells().find(b => b.dataset.k === k);
    if (cell) cell.click();
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') { if (!$('go').disabled) { e.preventDefault(); play(); } }
    else if (e.code === 'Escape') undoOne();
    else if (e.code === 'Backspace') { e.preventDefault(); $('clear').click(); }
  });
  addEventListener('keyup', e => { if (e.code === 'Tab') lookOff(); });
  addEventListener('pointermove', e => { eLook.body = e.target === renderer.domElement && overEnemy(e.clientX, e.clientY); });
  addEventListener('pointerdown', e => { // a press on the enemy keeps its board up, one elsewhere takes it away and still does its own work (19-2.2); the middle button moves the camera
    if (e.button === 1 || !e.target.closest) return;
    if (qteLive || e.button || !e.target.closest('#ePanel')) { eLook.pin = !qteLive && !e.button && !!st && !roomOn && !prep && !loot && !losing && st.e.hp > 0 && (!!e.target.closest('#portE') || (e.target === renderer.domElement && overEnemy(e.clientX, e.clientY))); eBoard(); }
  }, true);
  $('portE').onmouseenter = () => { eLook.port = true; }; $('portE').onmouseleave = () => { eLook.port = false; };
  $('portP').onclick = () => spotlight('p'); $('portE').onclick = () => spotlight('e');
  $('ports').onmousedown = e => e.stopPropagation(); // a press on a portrait is not a QTE press
  addEventListener('blur', lookOff);
  // Leaving the window while time runs (stage-screens.md v0.14 5.9): the menu opens over the clashes and the collecting; a QTE only holds its needle.
  let left = false, qteAway = false, backTimer = 0;
  const on = id => $(id).classList.contains('on');
  function away() {
    left = true; window.clearTimeout(backTimer);
    if (awayLock || pausedAt !== null) return;
    if (qteLive) { qteAway = awayLock = true; return setPaused(true); }
    if (loot ? loot.ending || !canMenu() : !busy || prep || roomOn || losing || hintStop || on('title') || on('reroll') || on('end')) return;
    awayLock = true; openMenu();
  }
  function comeBack() {
    if (!left || document.hidden) return;
    left = false; justBack = true; window.clearTimeout(backTimer);
    backTimer = window.setTimeout(() => { awayLock = justBack = false; if (qteAway) { qteAway = false; setPaused(false); } }, D.fx.windowLockSec * 1000);
  }
  addEventListener('blur', away); addEventListener('focus', comeBack);
  document.addEventListener('visibilitychange', () => { if (document.hidden) away(); else if (document.hasFocus()) comeBack(); });
  $('go').addEventListener('mouseenter', () => { if (picking()) setCur('go', undefined, true); });
  $('kOk').onclick = () => { if (cards.length && $('end').classList.contains('on')) cardKey('Space'); else if (st.over) resKey('Space'); else if (picking()) { if (rPop) popPick(); else curEl().click(); } };
  $('sndBtn').onclick = () => setSnd(!sndOn);
  $('logBtn').onclick = () => foldLog(!$('logBody').classList.contains('folded')); // in the settings window (22-11.8)
  $('go').onclick = play;
  $('modeBtn').onclick = () => { mode = mode === 'A' ? 'B' : 'A'; if (!busy) hud(); else $('modeBtn').innerHTML = `공개 방식<span class="v">‹ ${mode} ›</span>`; };
  $('restart').onclick = () => { if (!busy) { showSettings(false); startRun(); } }; // at once, no asking again (22-7.8)
  $('buffDemo').onclick = () => { if (!busy) { showSettings(false); duelNo = 0; startDuel({ ap: A.focus.ap }); } }; // from the room too (22-7.6): it leaves the room

  if (kept('sessionStorage', 'kc.snd')) setSnd(false); // '메인 메뉴로' in mid-turn loads the page anew: the sound stays as it was set
  tDo.play = saveRun; tDo.fresh = tut => { tutOff = !tut; freshRun(); }; tDo.sfx = sfx;
  const at = bootRun(), fresh = kept('sessionStorage', 'kc.new'); // fresh: '새 게임' in mid-turn asked for this load, no title
  keep('sessionStorage', 'kc.new', null);
  receiving = false;
  if (DIRECT || fresh) { tEl('title').classList.remove('on'); saveRun(); } else tButton(false, at);
})().catch(e => { console.error(e); if (PUBLIC || (receiving && !DIRECT)) tButton(true); else showFatal(e.message || String(e)); });
