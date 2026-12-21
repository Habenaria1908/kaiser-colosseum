// All tuning values for the duel prototype.
// Source of every number: .docs/03-content/tuning.xlsx. Edit it there and run python .Proto/tuning.py; node .Proto/check.js compares them.
// Distances are metres on the arena floor.
const KC_DATA = {
  rules: {
    apGain: 1,                 // AP +1 a turn, never above max AP; a duel starts full (skills.md 1.5)
    arenaRadius: 6,
    startDistance: 4,          // player below centre, enemy above
    critMultiplier: 2,
    clashLoserDamage: 0.5,     // melee clash: the loser's damage x 0.5, rounded down (clash.md v0.2 1.6-1)
    defendDie: 6,              // defend: reduce damage by 1d6 + con
    wallDamageDie: 4,          // pushed into the wall with push left over: 1d4
    wallBendM: 1.5,            // a fighter this close to the wall when a push starts is pushed wallBendDeg off straight back, toward the centre (movement.md v0.20 4.5)
    wallBendDeg: 40,
    hitPush: 1,                // any hit dealing 1+ damage slides the target back (no wall damage) (movement.md v0.12 2.1)
    // Shoved away (movement.md v0.41 2.5): shoveMin + (pusher's str - the other's) x shovePerStr, from shoveMin to shoveMax.
    shoveMin: 1,
    shoveMax: 6,
    shovePerStr: 1,
    rangedDisadvantage: 1.5,   // a ranged attack begun with the opponent within this many metres rolls its d20 twice and keeps the lower (clash.md v0.8 2.10)
    holdMinTarget: 10,         // buff hold roll: d20 + con vs max(10, floor(damage / 2))
    tiePush: 0.2,              // melee clash tie: each slides opponent str x 0.2 m before the re-roll; decided clashes push nobody
    evadeSideDeg: 30,          // evading melee: step 30° around the attacker...
    evadeMargin: 0.5,          // ...to melee range end + 0.5 m
    evadeSideM: 1,             // evading ranged: 1 m sideways off the shot's line
    walkRampSec: 0.1,          // screen: a walk-in is drawn at the move speed, with this long to speed up and to slow down (movement.md v0.16 UX 2)             // how long that takes on screen
    moveSpeed: { base: 2 },    // walking speed in m/s: 2 + dex. There is no move distance: an action walks until it reaches (stats.md v0.3 2, movement.md v0.11 5)
    maxHp: { base: 20, perCon: 2, mul: 0.65 }, // the player's: (20 + con * 2) x 0.65, rounded down (stats.md v0.16 3)
    enemyHpBase: 8,            // an enemy's: (8 + con) x the section's number, con as its grade and section raised it (stats.md v0.16 3-1, test value)
    rerollAp: 1,               // the player who lost a clash may roll its die again for this much AP, once a clash (clash.md v0.20 1.6-2)
    throwDice: 1,              // a thrown weapon: its damage dice x this + str (items.md v0.12 3.1)
    throwSpeed: 1,
    throwFallPerStr: 1,        // it lands this many metres behind the enemy for each point of the thrower's str, or at the wall (items.md v0.13 3.3)
    throwHitM: 0.5,            // hit (no defense, no evade), it drops this far in front of the one hit, toward the thrower (items.md v0.18 3.3, provisional)
    throwDeflectM: 1,          // batted aside or blocked, it lands this far beside whoever did it, the way it glanced off (items.md v0.17 3.3, provisional)
    buffSec: 0.5,              // a buff (focus, rage, heal) takes this long; an attack started meanwhile lands one-sided (clash.md 1-2, provisional)
    shotSpeed: 8,              // m/s: every projectile's flight time is the distance over this, for landing during a buff or a pickup (clash.md v0.35 1-1, provisional)
    itemSlots: 3,              // the player carries this many items (items.md v0.2 1.3)
    statRange: [1, 10],         // a trinket never takes a stat outside this (stats.md 4, prototype-duel v0.42 8.6)
    maxTurns: 25,              // check only: a duel must be decided within this many turns (enemy-behavior acceptance; check.js flow test)
  },

  // One section (core-loop.md v0.5 section 3~6, prototype-duel.md 2, 4.2): four duels in a row with the same enemy at three grades.
  // The player's hp carries over between them; a win heals winHeal x max hp (rounded down, never above max).
  // No items are handed out: they are bought in the room only (items.md v0.7 1.4). Not refilled in a section; what is left carries on (1.5).
  section: { duels: ['small', 'small', 'large', 'boss'], winHeal: 0.25,
    // Every won duel but the last boss's gives up to rewardCards cards by the foe's grade, one taken (progression.md 2.1~2-3): skipGold for taking
    // none or when there is none to take. rewardStats: no int card until magic is in. arenaN: section N's arena radius (run.md 4).
    // statAddN: what section N adds to its enemies' stats on top of their grade (prototype-duel 2, test values).
    count: 3, rewardCards: 3, skipGold: 2, rewardStats: ['str', 'dex', 'con'], rewardActions: ['strike', 'headbutt', 'aim', 'breathe', 'taunt'], arena2: 7, arena3: 8, statAdd2: 1, statAdd3: 2,
    // The run's first duel (run.md v0.51 9.1-0-4): clash die faces by turn (the last one from that turn on) and fixed damage, no rolls. Test values:
    // the slave axe gladiator's 9 hp takes 5 on turns 1 and 3 (alive after 2 turns, down on the 3rd). enemyDmg 8: on turn 1 the clash loser's half (4), then a guard's half, 2 (user 2026-12-20).
    firstDuel: { playerRoll: [15, 6, 15], enemyRoll: [8, 14, 8], playerDmg: 5, enemyDmg: 8 },
    // Who stands at each grade, by section (run.md v0.18 2.5): keys of fighters. 'enemy' in a place puts the axe gladiator back there.
    foes: [
      { small: 'enemy', large: 'enemy', boss: 'shieldman' },
      { small: 'enemy', large: 'shieldman', boss: 'shieldman' },
      { small: 'enemy', large: 'shieldman', boss: 'beast' },
    ] },
  // Grade: every stat + statAdd; max hp follows from the raised con. The boss repeats its pattern instead of rolling picks.
  enemyGrades: {
    small: { label: '노예', statAdd: 0, arenaRadius: 5 }, // a narrower arena than rules.arenaRadius (run.md v0.10 4.2-1, test value)
    large: { label: '투사', statAdd: 1 },
    boss:  { label: '카이저', statAdd: 2, pattern: [['ranged'], ['melee'], ['melee', 'defend'], ['melee', 'evade']] }, // an attack and the 1 left a turn (prototype-duel v0.49 4.2); a foe with a pattern of its own goes by that
  },

  // Camera (duel.md v0.57 UX 8): fixed angle, follows the midpoint of the fighters, the player may pan and zoom only while picking.
  camera: {
    // Hit feel (duel.md v0.136 8-2-3, 8-2-4): the hit stop and the shake (back and forth along the way the one hit is pushed) grow with the
    // damage: the Min at 1, the Max at feelRef or more, in proportion between. Shake size in metres.
    feelRef: 10,
    hitStopMin: 0.06,
    hitStopMax: 0.15,
    shakeMin: 0.15,
    shakeMax: 0.3,
    shakeAmpMin: 0.12,
    shakeAmpMax: 0.3,
    punch: 0.03,               // at the same moment: this much nearer than the everyday width, in punchInSec, let go over punchOutSec
    punchInSec: 0.05,
    punchOutSec: 0.2,
    dashLead: 0.5,             // dash lead (8-1-1): during a melee dash the view centre runs this many metres ahead of the midpoint
    dashLeadBackSec: 0.2,      // and comes back in this time once the dash is over
    pushLagMin: 1.5,           // push follow (8-1-2): a single push of at least this many metres is followed pushLagSec late
    pushLagSec: 0.15,
    fitMargin: 0.8,            // view area (duel.md 8-1-0-1): metres kept round both fighters, feet to head, inside the area the UI leaves
    returnSec: 0.3,            // time to ease back to the automatic place (wheel double-click, turn start)
    pickPeekSec: 0.3,          // a pickup card pointed at: time to move the centre to the thing, and back (duel.md 8-1-3, provisional)
    unit: 15,                  // angle unit (8-8-7, v0.140): every turn is a multiple of this, so the view rests on multiples of it from the duel's start bearing
    // Hit turn (duel.md v0.142 8-10): the clash loser's damage turns the view, clockwise, in hitTurnSecMin..Max by its size, and it stays. The damage against
    // the one hit's max hp picks the step: under hitTurnRatios[0] hitTurnDegs[0], from it to hitTurnRatios[1] hitTurnDegs[1], ... from the last ratio up the last.
    hitTurnRatios: [0.1, 0.2, 0.3, 0.4],
    hitTurnDegs: [15, 30, 45, 60, 75],
    hitTurnSecMin: 0.6,        // hit turn time (v0.144 8-8-5-1-1): by the degrees it turns, this at hitTurnDegs' first, hitTurnSecMax at its last, in line between
    hitTurnSecMax: 1.5,
    nextLeadSec: 0.3,          // the turn's next action starts this long before a camera turn stops (duel.md v0.147 8-8-5-1-2)
    turnBiasDeg: 90,           // turn way (duel.md v0.147 8-8-6): off the duel's start bearing by this or more, every turn goes back; in proportion below
    turnEasePow: 5,            // turn slow-down (duel.md v0.143 8-8-5-1-1): every turn follows 1 - (1 - t)^this, fast at first and slow to the end
    // Big turn (8-11): a critical hit or the blow that fells the enemy turns bigTurn the duel's way and moves in by eventPullKill of the
    // everyday width, through slowSec of slow motion at slowRate after the hit stop; then the pull is let go over eventBackSec (kept when the enemy falls).
    bigTurn: 90,
    sideKeep: 30,              // side keep (duel.md v0.141 8-8-8): the whole width of the band round the screen's vertical (half each side) a turn stops before
    coverMax: 0.2,             // clear turn: as the fighters walk and as a turn ends, the view turns when more than this share of the one behind would be hidden
    coverLine: 60,             // it turns until the fighters' line is this far off the screen's vertical (degrees), by units; past 45, where front and back drawings change over
    slantMin: 15,              // slant turn (duel.md v0.175 8-13), at the same times: it also turns when the fighters' line is nearer than this to the screen's vertical or horizontal (degrees)
    slantGoal: 30,             // and to this far or more off both, by units
    nearWall: 1.5,             // wall to the top (duel.md v0.178 8-14): with a wall this near a fighter (m), a turn goes the way that brings it up the screen
    wallTop: 45,               // and counts it as up within this much of straight up, either side (degrees)
    zoomMinWidth: 4,           // zoom range (duel.md v0.187 8-4~8-4-3): the nearest view is this wide (m)
    zoomMaxMul: 2,             // the furthest view is the arena's diameter times this, so it changes with the arena
    panBoxMul: 0.7,            // the view centre stays in a square on the arena centre, half its side the arena's radius times this
    eventPullKill: 0.3,
    eventBackSec: 0.4,
    slowSec: 0.5,
    slowRate: 0.3,
    startAngle: 0,             // the line's angle off the screen's vertical when a duel starts: not turned, one above the other (duel.md v0.75 8-9)
    // Side close-up (duel.md v0.67 UX 8-2): when a clash rolls, the view moves in by closePull of the everyday view width.
    closePull: 0.1,
    closeMinWidth: 6,          // the close-up never pulls in past this much floor across the screen at the fighters (duel.md v0.148 8-2-1-3); never pushes out
    closeInSec: 0.35,          // time to move in
    closeOutSec: 0.3,          // time for the width to go back to the automatic place
    // moved out of main.js (2026-12-18); the names are in tuning.py
    fov: 42,
    dirY: 11,
    dirZ: 9.1,
    widthMin: 0.6,
    widthAdd: 7,
    widthDiv: 17,
    roomTiltDeg: 32,
    roomFar: 1,
    zoomEaseRate: 8,
    dashLeadInSec: 0.05,
    shakeHalfSwings: 4,
    shiftEaseSec: 0.06,
    pushLagExtraSec: 0.6,
    wheelZoom: 0.001,
    dblClickSec: 0.35,
    loseCamEaseRate: 5,
    loseCamMul: 0.5,
    qteHitStopMin: 0.03,
    qteHitStopMax: 0.07,
  },

  // Collecting after a won duel (duel.md 7, stage-screens.md 1). All test values.
  loot: {
    sec: 15,                   // the time to collect; it stands still while a slot to swap is chosen
    warnSec: 5,                // the last seconds: red, with a tick
    pickM: 1.5,                  // a coin this near is picked up by itself
    coinGold: 1,               // one coin's gold
    fallSec: 0.6,              // from the foe's fall to the window
    endingCoins: 40,           // thrown after the run's last duel, for show only
    coinNearM: 4,              // coins land within this of where the player stood as the foe fell (duel.md v0.170 7.1-1)
    edgeM: 0.6,                // coins land at least this far inside the wall
    throwSec: 0.7, throwGapSec: 0.05, // a coin's flight from the stands, and the next one after it
    flySec: 0.4, flyGapSec: 0.08,     // the same from the floor to the gold on screen; a weapon to its slot takes flySec too
    fadeSec: 0.3,              // to black on the way out
    // moved out of main.js (2026-12-18); the names are in tuning.py
    viewPad: 0.05,
    camEaseRate: 5,
    fallenGrow: 1.6,
    coinFromM: 1.5,
    coinFromY: 2.5,
    coinArc: 6,
    coinHalfTurns: 4,
  },

  // Before a duel (duel.md 6): the corridor behind the near door. Test values.
  prep: {
    hallM: 8,                  // its walk, at the cell's walking speed
    gateSec: 0.3,              // the door falls shut behind the player
    foeSec: 1,                 // the view on the foe
    backSec: 0.6,              // and back to the duel's opening view
    // moved out of main.js (2026-12-18); the names are in tuning.py
    hallTiltDeg: 32,
    hallCamM: 6,
    hallStartM: 0.8,
    hallBehindM: 1.9,
    hallZ0: -2.4,
    hallZ1: 2.7,
    hallGap: 0.07,
    hallLow: 0.8,
    entryCamM: 3.2,
    entryCamMul: 0.8,
    gateShutM: 0.6,
    foeCamMul: 0.5,
    foeZoomRatio: 0.4,
  },

  // Screen-only staging (duel.md v0.77 UX 9, clash.md v0.4 UX 3~4). No rule reads these.
  fx: {
    slideSec: 0.3,             // a hit's push is drawn this long; the next pair walks in the moment it ends (duel.md v0.93 UX 3-1)
    followUpSec: 0.15,         // melee clash: the loser strikes this long after the winner's hit stop (clash.md v0.13 UX 8)
    poseHoldSec: 0.12,         // a pose stays at least this long before the next one replaces it
    idleSwapSec: 0.5,          // the idle pose swaps between its two drawings this often (duel.md UX 9)
    idleOffsetSec: 0.25,       // the enemy's swaps come this much off the player's
    moveSwapSec: 0.14,         // the same for the walk
    // A shot too close to give the QTE its warning (clash.md 1-1-1): its last part flies at shotSlowRate x the speed for shotSlowSec,
    // the QTE opening as it slows. Trial values.
    shotSlowRate: 0.25, shotSlowSec: 0.4,
    throwReadySec: 0.12,       // a thrown weapon is held ready this long before it leaves the hand
    axeReadySec: 0.3,          // the same for the enemy's axe thrown outside a clash
    coverOpacity: 0.5,         // while choosing, the enemy is drawn this see-through when it covers the player (duel.md v0.101 UX 8-8-2)
    holeRadius: 0.9,           // m: the round hole around a fighter in a thing between it and the camera (user decision 2026-12-14, provisional)
    holeEdge: 0.35,            // m: the hole's soft edge, inside the radius (provisional)
    holeSec: 0.2,              // seconds for the hole to open or close (provisional)
    ghosts: 3,                 // fading afterimages behind a dash
    clashBump: 0.3,            // when a clash rolls: the fighters bounce this far apart (drawn only)...
    clashBumpSec: 0.15,        // ...and are back in this time
    shotStopM: 0.5,            // a shot touches its target, and stops, this many metres in front of it, or halfway when fired from nearer than twice that (clash.md v0.25 2.9-1)
    shotPastM: 2,              // a dodged shot flies this many metres on behind the dodger, fading (clash.md v0.18 UX 10)
    finisherScale: 1.5,        // the clash winner's hit shows its damage number this many times the usual size
    dieSpinSec: 0.25,          // a clash die spins this long (clash.md 2.2)
    tieRestSec: 0.25,          // after a tie, this long before the dice roll again (clash.md 2.2)
    wallStopM: 0.4,            // pushed into the wall, the player stops this short of where it hits for the QTE (duel.md v0.167 8-2-5-2)
    wallHitSec: 0.06,          // ...and covers the rest in this after it
    restSec: 0.45,             // the hold after a wall hit and at the turn end, the last push included (duel.md 3-1)
    strikeSec: 0.15,           // a melee lunge lands this long after it starts; the lunge out takes this, the way back is a walk (duel.md 9-3)
    dashMinM: 0.6,             // a melee lunge goes at least this far... (movement.md 6.1)
    dashStopM: 0.4,            // ...or to this far short of the target, whichever is longer
    bodyHeight: 1.6,           // sprite height; the view centres on half of it (duel.md 8-1, prototype-duel 1)
    roomBodyScale: 1.2,        // in the cell the figure is drawn this many times bodyHeight; the duel's stays (room.md 5.5-1)
    glanceSec: 0.3,            // a guarded shot glances off sideways in this time
    windowLockSec: 0.5,        // a window that has just opened takes no input for this long (stage-screens.md, for every screen 5)
    loseSec: 2,                // the view stays on the fallen player this long, then the result window (run.md 6.2-1)
    loseLockSec: 0.3,          // a key or a press this soon after the fall does not pass that scene (stage-screens.md 6.1)
    pantSec: 1.2,              // a resting foe heaves once in this time (duel-screen.md 22-36.6)
    pantRise: 0.06,            // ...and grows this much taller on the way, feet planted
    hintRestSec: 0.5,          // the first QTE's needle starts this long after its hint is passed (stage-screens.md 4.5)
    batAwaySec: 0.48,          // a shot the melee side won the clash against is batted away, bigger, in this time (clash.md 2.4: 0.3; bigger by duel-screen 22-15)
    // moved out of main.js (2026-12-18); the names are in tuning.py
    itemHoldSec: 0.4,
    buffHoldSec: 0.35,
    pairBuffPoseSec: 0.35,
    pickupHoldSec: 0.15,
    bleedHoldSec: 0.4,
    tiePushHoldSec: 0.4,
    holdCheckSec: 0.4,
    voidedHoldSec: 0.35,
    floaterSec: 1.3,
    orbFlashSec: 0.08,
    orbShakeSec: 0.2,
    sparkSec: 0.26,
    cutSlashSec: 0.26,
    staggerSec: 0.5,
    downSec: 0.35,
    clickMarkSec: 0.5,
    glowSec: 1,
    headLineSec: 0.15,
    fallenPulseSec: 0.26,
    ghostStep: 0.08,
    dustEverySec: 0.075,
    hemiLight: 1.6,
    sunLight: 1.2,
    sunX: 3,
    sunY: 10,
    sunZ: 6,
    shadowFoot: 0.25,
    shadowReach: 2.5,
    shadowOpacity: 0.55,
    shadowLen: 2,
    shadowWidth: 0.55,
    shadowFadeFrom: 0.45,
    shadowWallK: 0.5,
    ghostOpacity: 0.45,
    ghostOpacityStep: 0.13,
    speedLineLen: 1.1,
    speedLineAspect: 4,
    glowWidth: 0.035,
    glowOpacity: 0.85,
    ringInner: 0.5,
    ringOuter: 0.62,
    dustFeetFrom: 0.32,
    dustFeetTo: 0.55,
    dustFeetSec: 0.28,
    dustFeetFade: 0.16,
    dustWallFrom: 0.65,
    dustWallTo: 1.1,
    dustWallSec: 0.4,
    dustWallFade: 0.24,
    headIcon: 0.8,
    headGap: 6,
    shotHeight: 0.55,
    throwHalfTurns: 4,
    batAwayPx: 170,
    glancePx: 90,
    deflectLiftPx: 40,
    batAwayGrow: 0.6,
    deflectSpinDeg: 540,
    fallenWeaponScale: 1.4,
    fallenItemScale: 0.8,
    staggerTilt: 0.42,
    staggerHalfSwings: 3,
    hitFlashRate: 3,
    downBack: 0.4,
    downUp: 0.12,
    wallDrawMargin: 0.5,
    faceDeadDeg: 10,
    backViewDeg: 45,
    cutSparkScale: 3.6,
    cutSlashScale: 1.8,
    dieSpinFaces: 10,
    crowdEyeDim2: 0.08,
    crowdEyeDim3: 0.015,
    crowdEyeShift: 0.03,
    clashSoundSec: 0.05,
    qteStrikeSec: 0.07,
  },

  // Duel music by enemy grade (duel-screen.md v0.44 15-5); a grade with no song is silent.
  music: {
    off: true,                 // switched off for now (user, 2026-12-12); false brings it back
    volume: 0.3,               // of the file's own loudness
    overlapSec: 1,             // the end of the song fades into its start over this long
    fadeSec: 1,                // once the duel is decided it fades out over this long
    // startSec: where the sound begins (silence before it). endSec: measured, the last loud beat; the song dies away after it.
    songs: { small: { file: 'assets/music/duel_slave.ogg', startSec: 0.6, endSec: 124.25 } },
    // moved out of main.js (2026-12-18); the names are in tuning.py
    sfxFileVol: 0.5,
    crowdHallVol: 0.45,
    crowdArenaVol: 0.2,
    crowdFadeSec: 1,
    duckSec: 0.15,
    duckVol: 0.4,
    sfxRepeatSec: 0.06,
    softBlockVol: 0.5,
  },

  qte: {
    // By the enemy's attack: size of the guard zone in cells and the defence level (qte.md v0.27 6-2, 6-5). Anything else (the wall) is as melee.
    attacks: {
      melee: { guardCells: 5, guardLevel: 6 },
      ranged: { guardCells: 5, guardLevel: 6 },
      smash: { guardCells: 5, guardLevel: 6 },
    },
    cellDeg: 12,               // the zones are counted in cells of this size (6)
    clashStep: 5,              // after a clash: one cell for each whole this much of (the player's total - the enemy's), kept within guardRange (6-3, 6-4)
    guardRange: [5, 10],        // cells; the least is the base size, so a lost clash narrows nothing (v0.26)
    readySec: 0.4,             // window opens with the needle still as the enemy winds up; it starts turning this much later, on the hit (qte.md v0.4)
    defendCells: 1,            // the zone this many cells wider for each defend picked in the turn, after guardRange (defense.md v0.22 2-5)
    defendCut: 10,             // a guard's damage this many points lower for each defend picked: 50%, 60%, 70%, 80% off (2-5, test value)
    evadeCells: 1,             // centre of the guard zone, for each evade picked, never wider than that zone: evade (no damage) (6-1)
    evadeSlackCells: 0.25,     // the evade is judged this many cells wider on each side than the zone shown (qte.md 8-1)
    minStartDeg: 90,           // the zone is anywhere between these two
    maxEndDeg: 270,
    damage: { evade: 0, guard: 0.5, miss: 1 },
    // moved out of main.js (2026-12-18); the names are in tuning.py
    resultHoldSec: 0.4,
    tutResultSec: 0.5,
    warnHitSec: 0.125,
    // QTE defence level (qte.md v0.27 6-5): the needle's turn between these by the attack's guardLevel and the dex difference
    revolutionMinSec: 0.6,
    revolutionMaxSec: 2.0,
    guardLevelDexStep: 2,
  },

  // Equipment (prototype-duel.md v0.33 1, 8). A weapon gives the attack of its type and, maybe, an equipment skill (skills.md 4.2);
  // a trinket adds to the fighter, twice when worn twice (skills.md 4.5).
  gear: {
    sword: { name: '낡은 장검', price: 6, slot: 'weapon', type: 'melee', dice: 1, sides: 6, stat: 'str', skill: 'lunge' },
    bow:   { name: '낡은 단궁', price: 6, slot: 'weapon', type: 'ranged', dice: 1, sides: 6, stat: 'dex', speed: 2, twoHand: true },
    axe:   { name: '낡은 도끼', price: 8, slot: 'weapon', type: 'melee', dice: 1, sides: 6, stat: 'str', skill: 'smash' },
    xbow:  { name: '낡은 석궁', price: 8, slot: 'weapon', type: 'ranged', dice: 1, sides: 8, stat: 'dex', speed: 3, twoHand: true },
    // New weapons (prototype-duel v0.42 8). rollStat: the clash roll's stat when not the type's own. fire: added on every hit of this
    // weapon, thrown too. guardCut: worn, a QTE guard lets this much less damage through, once however many (8.3).
    dagger: { name: '단검', price: 7, slot: 'weapon', type: 'melee', dice: 1, sides: 4, stat: 'dex', rollStat: 'dex', skill: 'stab' },
    shield: { name: '방패', price: 8, slot: 'weapon', type: 'melee', dice: 1, sides: 4, stat: 'str', skill: 'bash', guardCut: 0.1 },
    greatsword: { name: '대검', price: 10, slot: 'weapon', type: 'melee', dice: 1, sides: 8, stat: 'str', skill: 'rend', twoHand: true },
    rapier: { name: '레이피어', price: 9, slot: 'weapon', type: 'melee', dice: 1, sides: 6, stat: 'dex', rollStat: 'dex', skill: 'thrust' },
    flamesword: { name: '불타는 검', price: 12, slot: 'weapon', type: 'melee', dice: 1, sides: 6, stat: 'str', fire: { dice: 1, sides: 4 } },
    belt:  { name: '속공의 허리띠', price: 12, slot: 'trinket', cost: 1, maxAp: -2 }, // cost a turn +1, max AP -2
    bracer: { name: '황소뿔 팔찌', price: 8, slot: 'trinket', stats: { str: 1 } }, // stats stay within statRange; con redoes max hp (8.6)
    feather: { name: '매의 깃털', price: 8, slot: 'trinket', stats: { dex: 1 } },
    girdle: { name: '들소 가죽띠', price: 8, slot: 'trinket', stats: { con: 1 } },
    gloves: { name: '노장의 장갑', price: 10, slot: 'trinket', clash: 2, dmgCut: 0.1 }, // clash rolls +2; damage dealt -10%, rounded down, before defense / QTE (8.7)
    rosary: { name: '치유사의 묵주', price: 9, slot: 'trinket', stats: { con: -1 }, skill: 'mend' },
    charm: { name: '투지의 부적', price: 10, slot: 'trinket', maxAp: 2 },    // max AP +2
    ring:  { name: '회피의 반지', price: 9, slot: 'trinket', evadeAp: 1, evadeCellsPlus: 1 }, // a QTE evade gives AP +1, never above max AP
    // Conditional ones (prototype-duel v0.60 8.8~11, test values).
    chain:  { name: '귀환의 사슬', price: 10, slot: 'trinket', recall: true }, // a worn weapon thrown that hits is back in hand at the next turn's start
    ram:    { name: '무쇠 팔찌', price: 8, slot: 'trinket', wallDice: 1, stats: { str: 2, dex: -2 } },     // the opponent the wearer drives into the wall: this many more wall dice
    anklet: { name: '그림자 발찌', price: 9, slot: 'trinket', evadeAdv: true, levelCut: 1 },  // a QTE evade: next turn's first clash roll with dex at advantage
    thimble: { name: '명사수의 골무', price: 9, slot: 'trinket', farDamage: { per: 2, max: 3 }, stats: { dex: 1 }, meleeCut: { dice: 1, sides: 4 } }, // bow and crossbow: damage +1 per whole 2 m to the target as it is shot, up to +3
    pauldron: { name: '인내의 견갑', price: 9, slot: 'trinket', guardCon: true, takenCut: { dice: 1, sides: 4 } }, // a QTE guard on a turn with defend picked: con added to the damage of next turn's first attack
  },

  // The room (room.md v0.5, progression.md 2). Every number here is a provisional implement-session value (room.md open question).
  room: {
    startGold: 8,                     // room v0.9 4.4 (test value)
    startSkills: ['focus', 'shove'],  // character skills (prototype-duel 3)
    shopItems: ['potion', 'oil', 'bomb', 'surge', 'awaken'],
    shopSlots: 4,                     // gear and items mixed, no skills: gear 1 and items 2 always, the rest gear at shopGearChance (room.md 3.1~1-1)
    shopGearChance: 0.5,
    storage: 10,                       // shared by equipment and items (room.md 2.3-1)
    skillSlots: 6,                    // skills taken to a duel (skills v0.17 4.3, test value)
    reward: { small: 4, large: 6, boss: 10 }, // gold a won duel, small < large < boss (room.md 4.1)
    reroll: { base: 2, step: 1 },     // first reroll of a visit, then +step each time; back to base next room (3.2)
    heal: { ratio: 0.3, price: 3 },  // heals max hp x ratio, rounded up, capped at max hp (room.md v0.40 2-4-1)
    resell: 0.5,                      // of the thing's own shop price (price in gear / actions, room.md 3.1-2), rounded down, starting gear and items too; skills are not sold (progression v0.9 2.4). No upgrade until its step is set (2.3)
    walkSpeed: 4,                     // the figure walks the cell at this, m/s, whatever its stats (room.md 5.6-1, test value)
    // moved out of main.js (2026-12-18); the names are in tuning.py
    roomFloaterSec: 0.9,
    firstCards: 2,                    // weapon cards a new run starts with (progression v0.33 2.1-6)
  },

  actions: {
    // No weapon in either slot: the bare hand is the melee attack (skills.md 4.5-1), never thrown. Not an action of its own: its row holds the numbers.
    fist:   { label: '맨손', dice: 1, sides: 4, stat: 'str' },
    melee:  { label: '근접',   type: 'melee', kind: 'attack', intent: 'attack', cost: 1, ap: 0, range: [0, 1], rollStat: 'str', weapon: 'melee', stopsMove: false },
    ranged: { label: '원거리', type: 'ranged', kind: 'attack', intent: 'attack', cost: 1, ap: 0, range: null, // no range: always reaches (duel 5.6)
              rollStat: 'dex', weapon: 'ranged', stopsMove: true },
    focus:  { label: '정신 집중',   type: 'self', kind: 'buff',   intent: 'skill',  cost: 1, ap: 2, clashBonus: 2, turns: 2, stopsMove: true },
    shove:  { label: '어깨 밀치기', type: 'melee', kind: 'attack', intent: 'skill', cost: 1, ap: 0, range: [0, 1], rollStat: 'str', // melee-type skill: str (7)
              damage: { dice: 1, sides: 4, stat: 'str' }, shoves: true, stopsMove: false }, // shoves: won contest, pushed away by the str difference (rules.shove*)
    // A second weapon of the same type (skills.md 4.5: two melee or two ranged weapons): its own attack action.
    melee2:  { label: '근접', type: 'melee', kind: 'attack', intent: 'attack', cost: 1, ap: 0, range: [0, 1], rollStat: 'str', weapon: 'melee2', stopsMove: false },
    ranged2: { label: '원거리', type: 'ranged', kind: 'attack', intent: 'attack', cost: 1, ap: 0, range: null, rollStat: 'dex', weapon: 'ranged2', stopsMove: true },
    // Prototype skills added in prototype-duel.md v0.13 3.
    lunge:  { label: '돌진 베기', type: 'melee', kind: 'attack', intent: 'skill', cost: 2, ap: 0, range: [0, 1], rollStat: 'str',
              damage: { dice: 1, sides: 6, stat: 'str' }, dashDamage: { per: 0.5, max: 3 }, stopsMove: false }, // +1 damage per whole 0.5 m it walked in for this action itself, up to +3 (prototype-duel v0.22 3)
    smash:  { label: '내려찍기', type: 'melee', kind: 'attack', intent: 'skill', cost: 1, ap: 0, range: [0, 1], rollStat: 'str',
              damage: { dice: 1, sides: 12, stat: 'str' }, clashMod: -2, stopsMove: false }, // -2 on this attack's clash roll
    rage:   { label: '격앙',   type: 'self', kind: 'buff',   intent: 'skill',  cost: 1, ap: 0, damageBonus: 2, turns: 2, stopsMove: true }, // melee-type damage +2
    // Items (items.md v0.2, prototype-duel.md v0.24 6): player only, gone once used. item: 'potion' | 'coating' run right after the reveal and
    // take no clash slot; 'thrown' is a ranged-type attack that rolls its clash with str and adds no stat to its damage.
    potion: { label: '치유 포션', price: 3, kind: 'item', item: 'potion', intent: 'item', cost: 1, ap: 0, heal: { dice: 2, sides: 4, add: 2 }, stopsMove: false },
    oil:    { label: '칼날 기름', price: 3, kind: 'item', item: 'coating', intent: 'item', cost: 1, ap: 0, coat: { dice: 1, sides: 4 }, turns: 3, stopsMove: false }, // blows with a melee weapon, the turn it is used included (items.md v0.44)
    bomb:   { label: '폭탄', price: 3, type: 'ranged', kind: 'attack', item: 'thrown', intent: 'item', cost: 1, ap: 0, range: null, rollStat: 'str',
              damage: { dice: 2, sides: 4 }, speed: 1, stopsMove: true,
              save: { stat: 'str', base: 10, push: 2 } }, // hit, not evaded: d20 + str vs base + thrower's str, lower is pushed (wall rule) (prototype-duel v0.42 6.1)
    surge:  { label: 'AP 포션', price: 4, kind: 'item', item: 'potion', intent: 'item', cost: 1, ap: 0, apGain: 2, stopsMove: false }, // never above max AP
    // A buff (6.2~4): the turn used and 2 more, clash +2 and, from the next turn, cost +1. A failed hold roll or the end -> exhausted to the end of the duel.
    awaken: { label: '각성 포션', price: 5, kind: 'item', item: 'potion', intent: 'item', cost: 1, ap: 0, turns: 3, clashBonus: 2, costAdd: 1,
              exhaust: { clashBonus: -2 }, stopsMove: false },
    // Equipment actions of the new gear (prototype-duel v0.42 8).
    stab:   { label: '급소 찌르기', type: 'melee', kind: 'attack', intent: 'skill', cost: 1, ap: 0, range: [0, 1], rollStat: 'dex',
              damage: { dice: 1, sides: 4, stat: 'dex' }, vsDefense: 2, stopsMove: false }, // x2 if the target picked defend or evade this turn, before defense / QTE
    bash:   { label: '방패 밀치기', type: 'melee', kind: 'attack', intent: 'skill', cost: 1, ap: 0, range: [0, 1], rollStat: 'str',
              damage: { dice: 1, sides: 6, stat: 'str' }, shoves: true, stopsMove: false },
    rend:   { label: '열상', type: 'melee', kind: 'attack', intent: 'skill', cost: 1, ap: 0, range: [0, 1], rollStat: 'str',
              damage: { dice: 1, sides: 6, stat: 'str' }, bleed: { base: 10, turns: 3, dice: 1, sides: 4 }, stopsMove: false }, // con save vs base + str, else 1d4 at each turn end
    thrust: { label: '찌르고 빠지기', type: 'melee', kind: 'attack', intent: 'skill', cost: 1, ap: 0, range: [0, 1], rollStat: 'dex',
              damage: { dice: 1, sides: 6, stat: 'dex' }, retreat: 2, stopsMove: false }, // after the hit, steps this far straight away; the wall stops it, no wall damage
    mend:   { label: '회복', type: 'self', kind: 'heal', intent: 'skill', cost: 1, ap: 0, perDuel: 3, heal: { dice: 1, sides: 8 }, stopsMove: true }, // never above max hp; perDuel: this many times a duel (prototype-duel v0.70 8.12, test value)
    // Section clear actions (prototype-duel.md 9, progression.md 2.1~2): won as a reward card, never sold.
    strike:   { label: '강타', type: 'melee', kind: 'attack', intent: 'skill', cost: 1, ap: 0, range: [0, 1], rollStat: 'str', weapon: 'melee',
                extraDice: 1, clashMod: -2, stopsMove: false }, // the blow of that melee weapon (strike2, at the end of this file: the second one's), one more damage die
    headbutt: { label: '박치기', type: 'melee', kind: 'attack', intent: 'skill', cost: 1, ap: 0, range: [0, 1], rollStat: 'str',
                damage: { dice: 1, sides: 4, stat: 'str' }, daze: { stat: 'con', base: 10 }, stopsMove: false }, // failed save: next turn's clash rolls at disadvantage
    aim:      { label: '겨누기', type: 'self', kind: 'buff', intent: 'skill', cost: 1, ap: 0, turns: 2, stopsMove: true }, // ranged clash rolls at advantage; not a concentration buff
    breathe:  { label: '숨 고르기', type: 'self', kind: 'heal', intent: 'skill', cost: 1, ap: 0, heal: { dice: 1, sides: 4 }, stopsMove: true },
    taunt:    { label: '도발', type: 'self', kind: 'buff', intent: 'skill', cost: 1, ap: 0, stopsMove: true, control: { force: 'melee', spendAll: true } },
    // The enemy's hand axe, picked up off the floor (items.md v0.16 3.8): thrown, it lands on the floor again. Never in the shop; price: for its resale.
    hatchet: { label: '손도끼', price: 3, type: 'ranged', kind: 'attack', item: 'thrown', intent: 'item', cost: 1, ap: 0, range: null, rollStat: 'str',
              damage: { dice: 1, sides: 6, stat: 'str' }, speed: 1, stopsMove: true },
    // The great beast's (enemy-behavior.md v0.18 7, prototype-duel v0.65 3). overrun: evaded, it runs this far past, the wall stops and hurts it.
    charge: { label: '돌진', type: 'melee', kind: 'attack', intent: 'skill', cost: 2, ap: 0, range: [0, 1], rollStat: 'str',
              damage: { dice: 2, sides: 6, stat: 'str' }, dashDamage: { per: 0.5, max: 3 }, overrun: 3, stopsMove: false },
    rake:   { label: '할퀴고 물러나기', type: 'melee', kind: 'attack', intent: 'attack', cost: 1, ap: 0, range: [0, 1], rollStat: 'str', weapon: 'melee', retreat: 2, stopsMove: false },
    defend: { label: '방어',   kind: 'defend', intent: 'defense', cost: 1, ap: 0, stopsMove: false }, // cost 1 like an attack (skills.md v0.25 1.2)
    evade:  { label: '회피',   kind: 'evade',  intent: 'defense', cost: 1, ap: 0, stopsMove: false },
  },

  fighters: {
    player: {
      name: '플레이어',
      stats: { str: 2, dex: 3, con: 2, int: 1 },
      melee:  { name: '낡은 장검', dice: 1, sides: 6, stat: 'str', skill: 'lunge' },
      ranged: { name: '낡은 단궁', dice: 1, sides: 6, stat: 'dex', speed: 2 },
      costPerTurn: 2,          // refills each turn, no carry-over; need not be spent (skills.md v0.25 1.1: 1 before, DEC-0005: 3 before)
      maxAp: 2,                // AP starts each duel full, +apGain a turn up to this (skills.md 1.5)
      actions: ['melee', 'ranged', 'focus', 'shove', 'lunge'],
      basics: ['defend', 'evade'], // besides: always there, with throwing and picking up the worn weapons (duel.md v0.110 3.1). Not on the action menu yet (R.basicActions)
    },
    enemy: {
      name: '도끼 검투사',
      stats: { str: 3, dex: 1, con: 1, int: 1 },
      melee:  { name: '낡은 도끼', dice: 1, sides: 6, stat: 'str' },
      // Thrown weapon (duel 7.6): a ranged attack that rolls clash and damage with str; hit order still dex + speed.
      ranged: { name: '손도끼 투척', dice: 1, sides: 6, stat: 'str', rollStat: 'str', speed: 1 },
      ammo: { action: 'ranged', item: 'hatchet', count: 'hatchets', fallback: 'melee' },
      hatchets: 1,             // hand axes a duel, every grade; none left = no ranged attack (items.md v0.19 1.2-1, test value)
      costPerTurn: 2,          // an attack, then the 1 left (prototype-duel v0.49 4.1)
      actions: ['melee', 'ranged', 'defend', 'evade', 'smash', 'rage'], // no AP (skills.md v0.28 4-1)
      choice: { melee: 0.75, ranged: 0.25 },                     // the attack picked first each turn (prototype-duel v0.49 4.1)
      restChoice: { defend: 0.15, evade: 0.15, none: 0.7 },      // with the 1 cost left after an attack (prototype-duel v0.49 4.1)
      // Situation rules, judged when the enemy picks (turn start); both can apply at once (enemy-behavior.md v0.2 1-1, prototype-duel.md 4).
      skillOrder: ['rage', 'smash'], // equal weights by default; order preserves the seeded draw
      skillShift: 0.2,         // no skill the turn before: this much of the melee chance (after the rules below) becomes a skill pick (prototype-duel v0.52 4.1-4)
      choiceRules: {
        far:  { distOver: 3, add: { melee: -0.25, ranged: 0.25 } },              // player further than 3 m: the action
        hurt: { hpRatio: 0.5, add: { defend: 0.05, evade: 0.05, none: -0.1 } }, // hp at or below half of max: the 1 left
      },
    },
    // New foes (prototype-duel v0.65 1-1, 4.3~4, test values), as a 노예: the grade and the section rise on top. pattern: as a 카이저.
    shieldman: {
      name: '방패 기사', // wears the 낡은 장검 and the 방패 (user decision 2026-12-16)
      stats: { str: 3, dex: 1, con: 1, int: 1 },
      melee: { name: '낡은 장검', dice: 1, sides: 6, stat: 'str' },
      costPerTurn: 2,
      actions: ['bash', 'melee', 'defend'],
      choice: { bash: 0.6, melee: 0.4 }, restChoice: { defend: 0.5, none: 0.5 }, // no situation rules, no skill share (enemy-behavior 6-2)
      pattern: [['bash'], ['bash', 'defend'], ['melee'], ['bash', 'defend']],
    },
    beast: {
      name: '거대 짐승',
      stats: { str: 3, dex: 2, con: 4, int: 1 },
      melee: { name: '발톱', dice: 1, sides: 8, stat: 'str' },
      costPerTurn: 2,
      actions: ['charge', 'melee', 'rake'],
      pattern: [['rake'], ['charge'], []], // the sign, the charge, a rest; only ever a 카이저 (run.md 2.5)
    },
  },
};
// Flags last for the next turn. A returning weapon carries its own reservation.
KC_DATA.gearTriggers = {
  evadeAp: { trigger: 'evade', use: 'restoreAp', stack: 'sum' },
  evadeAdv: { trigger: 'evade', flag: 'dexAdv', use: 'dexClash', stack: 'once' },
  guardCon: { trigger: 'guard', require: 'defend', flag: 'conHit', use: 'attack', stack: 'sum' },
  recall: { trigger: 'wornHit', use: 'returnWeapon', stack: 'once' },
  wallDice: { trigger: 'pushedWall', use: 'wallDamage', stack: 'sum' },
};
KC_DATA.statuses = {
  focus: { until: 'focusUntil', concentration: true },
  rage: { until: 'rageUntil', concentration: true },
  awaken: { until: 'awakeUntil', concentration: true, exclusive: true },
  oil: { until: 'coatUntil' },
  aim: { until: 'aimUntil', advantage: 'ranged' },
};
for (const key of Object.keys(KC_DATA.statuses)) KC_DATA.actions[key].status = key;
KC_DATA.actions.rend.bleed.stat = 'con';
KC_DATA.actions.strike.perWeapon = true;
for (const [key, a] of Object.entries(KC_DATA.actions)) {
  if (a.perWeapon) KC_DATA.actions[key + '2'] = { ...a, weapon: a.weapon + '2', parent: key };
}
// Throwing a worn weapon and picking it up again (items.md v0.12 3), one action for each weapon attack. throws / picks: whose weapon.
for (const k of ['melee', 'ranged', 'melee2', 'ranged2']) {
  KC_DATA.actions['throw_' + k] = { label: '투척', type: 'ranged', kind: 'attack', intent: 'attack', cost: 1, ap: 0, range: null, rollStat: 'str', throws: k, speed: KC_DATA.rules.throwSpeed, stopsMove: true };
  KC_DATA.actions['pickup_' + k] = { label: '줍기', kind: 'pickup', intent: 'pickup', cost: 1, ap: 0, picks: k, stopsMove: false };
}
// A hand axe on the floor, one action each (items.md v0.16 3.8): the enemy's, the carried ones and two worn ones at most.
for (let i = 1; i <= KC_DATA.fighters.enemy.hatchets + KC_DATA.rules.itemSlots + 2; i++) KC_DATA.actions['pickup_hatchet' + i] = { ...KC_DATA.actions.pickup_melee, picks: 'hatchet' + i };
// The hand axe is a weapon like any other (items.md v0.72 5): a one-handed melee weapon of its row's dice, found only off the floor. Before the loop: from an item slot,
// the player's or the enemy's inventory, it is thrown as any carried weapon (4.4), dice x throwDice.
{ const h = KC_DATA.actions.hatchet; KC_DATA.gear.hatchet = { name: h.label, price: h.price, slot: 'weapon', type: 'melee', ...h.damage, found: true }; } // found: never in the shop or a card
// A weapon carried in an item slot (items.md 4): thrown by its gear key, dice as a worn one thrown; it lies on the floor as <key><n>.
// Five of one kind at most: two worn and three carried.
for (const [k, g] of Object.entries(KC_DATA.gear).filter(([, g]) => g.slot === 'weapon')) {
  KC_DATA.actions[k] = { ...KC_DATA.actions.throw_melee, label: g.name + ' 투척', throws: undefined, item: 'thrown', intent: 'item',
    damage: { dice: g.dice * KC_DATA.rules.throwDice, sides: g.sides, stat: 'str' }, ...(g.fire && { fire: g.fire }) };
  for (let i = 1; i <= 2 + KC_DATA.rules.itemSlots; i++) KC_DATA.actions['pickup_' + k + i] = { ...KC_DATA.actions.pickup_melee, picks: k + i };
}
// Putting on a thing from an item slot during a duel (items.md 4): no action in the order, only its cost.
KC_DATA.actions.wear = { label: '교체', kind: 'wear', cost: 1, ap: 0 };
if (typeof module !== 'undefined') module.exports = KC_DATA;
