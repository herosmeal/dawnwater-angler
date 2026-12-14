// Dawnwater Angler — a complete dawn fishing game.
// Cast with aim + power, hook on the dip, reel against tension, sell, upgrade, repeat until dusk.
// Fixed-timestep simulation, seeded RNG (?seed=N), deterministic screenshot scenes (?shot=start|play|catch|end).
// The loop (see frame() at the bottom) accumulates real elapsed time and steps update()
// in fixed 1/60s increments, so gameplay speed and RNG outcomes stay identical
// regardless of display refresh rate; rendering happens once per animation frame.
import { makeRng, seedFromUrl } from './rng.js';
import { SPECIES, rollSpecies, rollCatch, UPGRADES, upgradeCost } from './species.js';
import { draw, W, H, WATER_Y } from './render.js';
import { initAudio, sfx, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const G = {
  seed: seedFromUrl(), rng: null, t: 0, state: 'title', paused: false, muted: false,
  dayLength: 180, timeLeft: 180, coins: 25, dayValue: 0, log: [], lastCatch: null,
  levels: { rod: 0, bait: 0, lure: 0, line: 0 },
  aim: 0.62, rodAngle: -0.72, power: 0, powerDir: 1, charging: false,
  bobber: { active: false, x: 0, y: 0, vx: 0, vy: 0 },
  fish: [], hooked: null, tension: 0, reelingHeld: false,
  waitT: 0, biteT: 0, stateT: 0, banner: '', bannerT: 0,
  particles: [], floaters: [], clouds: [], trees: [], plants: [], lilies: [],
  rodTip: { x: 520, y: 250 }, grip: { x: 344, y: 360 }, sunX: 300, shopButtons: [], reelClickT: 0,
  castTargetX() { return 470 + this.aim * 180 + this.power * 4.6; },
  castPoint(p) {
    const sx = this.rodTip.x, sy = this.rodTip.y, tx = this.castTargetX(), ty = WATER_Y + 8;
    const peak = Math.min(sy, ty) - 120 - this.power * 1.1;
    const x = sx + (tx - sx) * p;
    const y = (1 - p) * (1 - p) * sy + 2 * (1 - p) * p * peak + p * p * ty;
    return { x, y };
  },
};

function spawnFish(n) {
  G.fish = [];
  for (let i = 0; i < n; i++) {
    G.fish.push({
      species: rollSpecies(G.rng, G.levels.bait + G.levels.lure),
      x: G.rng.range(470, 1180), y: G.rng.range(WATER_Y + 55, H - 55),
      dir: G.rng.chance(0.5) ? 1 : -1, speed: G.rng.range(16, 42),
      phase: G.rng.range(0, 6.28), curious: 0,
    });
  }
}
function resetDay() {
  G.rng = makeRng(G.seed);
  G.t = 0; G.timeLeft = G.dayLength; G.coins = 25; G.dayValue = 0; G.log = []; G.lastCatch = null;
  G.levels = { rod: 0, bait: 0, lure: 0, line: 0 };
  G.state = 'aim'; G.paused = false; G.hooked = null; G.bobber.active = false; G.power = 0;
  G.particles = []; G.floaters = []; G.banner = ''; G.bannerT = 0;
  const deco = makeRng(G.seed * 7 + 3);
  G.clouds = Array.from({ length: 7 }, () => ({ x: deco.range(0, W), y: deco.range(46, 190), s: deco.range(0.7, 1.5), v: deco.range(4, 11) }));
  G.trees = Array.from({ length: 46 }, () => ({ x: deco.range(6, W - 6), s: deco.range(0.65, 1.5), shade: deco.pick(['#2e5741', '#38684c', '#274d39']) }));
  G.plants = Array.from({ length: 26 }, () => ({ x: deco.range(430, W - 10), h: deco.range(36, 110) }));
  G.lilies = Array.from({ length: 9 }, () => ({ x: deco.range(470, 1210), y: deco.range(WATER_Y + 26, WATER_Y + 120), r: deco.range(17, 30) }));
  spawnFish(11);
}
function banner(s) { G.banner = s; G.bannerT = 2.2; }
function splash(x, y, n = 16, color = 'rgba(225,246,255,.95)') {
  for (let i = 0; i < n; i++) {
    const a = G.rng.range(-Math.PI * 0.85, -Math.PI * 0.15), sp = G.rng.range(60, 230);
    G.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: G.rng.range(1.6, 3.6), life: 0.7, maxLife: 0.7, color });
  }
}
function floater(s, x, y, color = '#ffd23e', size = 24) { G.floaters.push({ s, x, y, color, size, life: 1.6 }); }

// ---------- actions ----------
function startCharge() {
  if (G.state !== 'aim' || G.paused) return;
  G.state = 'charging'; G.power = 0; G.powerDir = 1; G.charging = true;
}
function releaseCast() {
  if (G.state !== 'charging') return;
  G.charging = false; G.state = 'castFly'; G.stateT = 0;
  G.castFrom = { ...G.rodTip }; G.castToX = G.castTargetX(); G.castPower = G.power;
  G.bobber.active = true;
  sfx.cast();
}
function landBobber() {
  G.state = 'waiting';
  G.bobber.x = G.castToX; G.bobber.y = WATER_Y + 8;
  splash(G.bobber.x, WATER_Y + 6, 14); sfx.plip();
  // nearest fish gets curious; bite delay shrinks with bait and with a close landing
  let best = null, bd = 1e9;
  for (const f of G.fish) { const d = Math.hypot(f.x - G.bobber.x, (f.y - WATER_Y) * 0.6); if (d < bd) { bd = d; best = f; } }
  G.targetFish = best;
  const closeness = clamp(1 - bd / 520, 0, 1);
  G.waitT = Math.max(0.9, G.rng.range(1.5, 3.8) - G.levels.bait * 0.45 - closeness * 1.6);
  if (best) best.curious = 1;
}
function startBite() {
  G.state = 'bite'; G.biteT = 0.85 + G.levels.bait * 0.05;
  G.bobber.y = WATER_Y + 20;
  splash(G.bobber.x, WATER_Y + 6, 10); sfx.bite();
}
function hookFish() {
  const ref = G.targetFish || G.fish[0];
  const species = ref ? ref.species : rollSpecies(G.rng, G.levels.bait + G.levels.lure);
  const dist = Math.max(120, G.bobber.x - 430);
  G.hooked = { species, ref, x: G.bobber.x, y: WATER_Y + 42, dist, dist0: dist, surgeT: G.rng.range(0.8, 1.8), surge: 0 };
  G.state = 'reeling'; G.tension = 42; G.reelingHeld = false;
  splash(G.bobber.x, WATER_Y + 8, 26); sfx.hook();
  banner(`🎣 ${species.name} on the line!`);
}
function loseFish(reason) {
  if (G.hooked) splash(G.hooked.x, WATER_Y + 10, 22);
  G.hooked = null; G.bobber.active = false; G.state = 'aim'; G.power = 0;
  banner(reason);
  if (G.targetFish) { G.targetFish.curious = 0; G.targetFish.x = G.rng.range(700, 1180); }
}
function landCatch() {
  const c = rollCatch(G.rng, G.hooked.species, G.levels.lure);
  G.log.push(c); G.lastCatch = c; G.coins += c.value; G.dayValue += c.value;
  if (G.hooked.ref) { // respawn that fish elsewhere with a fresh species roll
    G.hooked.ref.species = rollSpecies(G.rng, G.levels.bait + G.levels.lure);
    G.hooked.ref.x = G.rng.range(760, 1200); G.hooked.ref.y = G.rng.range(WATER_Y + 70, H - 70);
    G.hooked.ref.curious = 0;
  }
  G.hooked = null; G.bobber.active = false; G.state = 'caught'; G.stateT = 2.6;
  splash(430, WATER_Y + 6, 30, 'rgba(255,226,140,.95)');
  floater(`+${c.value} 🪙`, 470, 330, '#ffd23e', 30);
  sfx.splash(); sfx.catchJingle(c.species.rarity === 'Rare' || c.species.rarity === 'Legendary'); sfx.coin();
}
function buy(id) {
  const u = UPGRADES.find((x) => x.id === id);
  const lvl = G.levels[id];
  if (!u || lvl >= u.max) { sfx.deny(); return; }
  const cost = upgradeCost(u, lvl);
  if (G.coins < cost) { sfx.deny(); banner('Not enough coins yet — catch more fish!'); return; }
  G.coins -= cost; G.levels[id]++;
  sfx.buy(); floater(`${u.icon} ${u.name} Lv${G.levels[id]}!`, W / 2, 120, '#9fe8b0', 26);
}
function endDay() {
  G.state = 'end'; G.hooked = null; G.bobber.active = false; sfx.dayEnd();
}

// ---------- simulation (fixed dt) ----------
function update(dt) {
  G.t += dt;
  if (G.bannerT > 0) G.bannerT -= dt;
  for (const p of G.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt; }
  G.particles = G.particles.filter((p) => p.life > 0);
  for (const f of G.floaters) { f.y -= 42 * dt; f.life -= dt; }
  G.floaters = G.floaters.filter((f) => f.life > 0);

  // fish swim; a curious fish homes in on the bobber
  for (const f of G.fish) {
    if (G.hooked && f === G.hooked.ref) continue;
    if (f.curious && (G.state === 'waiting' || G.state === 'bite')) {
      const tx = G.bobber.x, ty = WATER_Y + 46;
      const dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy) || 1;
      const sp = d > 46 ? 105 : 26;
      f.x += (dx / d) * sp * dt; f.y += (dy / d) * sp * dt + Math.sin(G.t * 3 + f.phase) * 6 * dt;
      f.dir = dx >= 0 ? 1 : -1;
    } else {
      f.x += f.dir * f.speed * dt;
      f.y += Math.sin(G.t * 1.4 + f.phase) * 9 * dt;
      f.y = clamp(f.y, WATER_Y + 42, H - 42);
      if (f.x > 1235) f.dir = -1;
      if (f.x < 445) f.dir = 1;
      if (G.rng.chance(dt * 0.05)) f.dir *= -1;
    }
  }

  const fishing = ['aim', 'charging', 'castFly', 'waiting', 'bite', 'reeling', 'caught'].includes(G.state);
  if (fishing) {
    G.timeLeft -= dt;
    if (G.timeLeft <= 0) { G.timeLeft = 0; endDay(); return; }
  }

  switch (G.state) {
    case 'aim':
      G.rodAngle += ((-0.55 - G.aim * 0.35) - G.rodAngle) * dt * 8;
      break;
    case 'charging':
      G.power += G.powerDir * dt * 95;
      if (G.power >= 100) { G.power = 100; G.powerDir = -1; }
      if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
      G.rodAngle += ((-0.95 - G.power * 0.002) - G.rodAngle) * dt * 10;
      break;
    case 'castFly': {
      G.stateT += dt;
      const p = clamp(G.stateT / 0.85, 0, 1);
      const pt = G.castPoint(p);
      G.bobber.x = pt.x; G.bobber.y = pt.y;
      G.rodAngle += (-0.62 - G.rodAngle) * dt * 7;
      if (p >= 1) landBobber();
      break;
    }
    case 'waiting':
      G.bobber.y = WATER_Y + 8 + Math.sin(G.t * 2.6) * 2.4;
      G.waitT -= dt;
      if (G.waitT <= 0) startBite();
      break;
    case 'bite':
      G.bobber.y = WATER_Y + 20 + Math.sin(G.t * 16) * 2;
      G.biteT -= dt;
      if (G.biteT <= 0) { sfx.escape(); loseFish('💨 It nibbled and slipped away… cast again!'); }
      break;
    case 'reeling': {
      const h = G.hooked, fight = h.species.fight;
      h.surgeT -= dt;
      if (h.surgeT <= 0) { h.surge = G.rng.range(0.7, 1.5); h.surgeT = G.rng.range(1.0, 2.2); splash(h.x, WATER_Y + 8, 12); sfx.splash(); }
      h.surge = Math.max(0, h.surge - dt * 0.9);
      const snapAt = 100 + G.levels.line * 4;
      if (G.reelingHeld) {
        G.tension += (26 + fight * 13 + h.surge * 30 - G.levels.rod * 3.2) * dt;
        const inGreen = G.tension >= 30 && G.tension <= 75;
        h.dist -= (inGreen ? 140 : 78) * (1 + G.levels.rod * 0.16) * dt;
        G.reelClickT -= dt;
        if (G.reelClickT <= 0) { sfx.reel(); G.reelClickT = 0.09; }
      } else {
        G.tension -= (34 + G.levels.rod * 3) * dt;
        h.dist += (10 + fight * 9 + h.surge * 34) * dt; // fish pulls line back out
      }
      G.tension = clamp(G.tension, 0, snapAt + 8);
      h.dist = clamp(h.dist, 0, h.dist0 + 130);
      h.x = 430 + h.dist;
      h.y = WATER_Y + 40 + Math.sin(G.t * 7) * 13 - (h.dist < 90 ? 16 : 0);
      G.bobber.x = h.x; G.bobber.y = h.y - 26;
      if (G.rng.chance(dt * 6)) splash(h.x, WATER_Y + 8, 5);
      if (G.tension >= snapAt) { sfx.snap(); loseFish('💥 SNAP! Too much tension — the line broke.'); }
      else if (h.dist >= h.dist0 + 125) { sfx.escape(); loseFish('🐟 It ran to deep water and shook the hook!'); }
      else if (h.dist <= 4) landCatch();
      break;
    }
    case 'caught':
      G.stateT -= dt;
      if (G.stateT <= 0) { G.state = 'aim'; G.power = 0; }
      break;
  }
}

// ---------- input ----------
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
function press() {
  initAudio();
  if (G.paused) return;
  if (G.state === 'title') { resetDay(); return; }
  if (G.state === 'end') { resetDay(); return; }
  if (G.state === 'shop') return; // handled by click position below
  if (G.state === 'bite') { hookFish(); return; }
  if (G.state === 'reeling') { G.reelingHeld = true; return; }
  if (G.state === 'caught') { G.stateT = Math.min(G.stateT, 0.05); return; }
  if (G.state === 'aim') startCharge();
}
function release() {
  if (G.state === 'charging') releaseCast();
  if (G.state === 'reeling') G.reelingHeld = false;
}
canvas.addEventListener('pointerdown', (e) => {
  const p = canvasPos(e); initAudio();
  if (G.state === 'shop' && !G.paused) {
    const b = G.shopButtons.find((s) => p.x >= s.x && p.x <= s.x + s.w && p.y >= s.y && p.y <= s.y + s.h);
    if (b) { buy(b.id); return; }
    G.state = 'aim'; return;
  }
  press();
});
window.addEventListener('pointerup', release);
canvas.addEventListener('pointermove', (e) => {
  const p = canvasPos(e);
  if (G.state === 'aim' || G.state === 'charging') G.aim = clamp((p.x - 470) / 640, 0, 1);
});
const keys = {};
window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = true; initAudio();
  if (e.code === 'KeyM') { G.muted = toggleMute(); return; }
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (G.state === 'shop') { G.state = 'aim'; return; }
    if (G.state !== 'title' && G.state !== 'end') G.paused = !G.paused;
    return;
  }
  if (G.paused) return;
  if (e.code === 'KeyB' && (G.state === 'aim' || G.state === 'shop')) {
    G.state = G.state === 'shop' ? 'aim' : 'shop'; return;
  }
  if (G.state === 'shop' && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
    buy(UPGRADES[Number(e.code.slice(-1)) - 1].id); return;
  }
  if (e.code === 'Enter' && G.state === 'shop') { G.state = 'aim'; return; }
  if (e.code === 'KeyR' && G.state === 'end') { resetDay(); return; }
  if (e.code === 'Space' || e.code === 'Enter') press();
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
  if (e.code === 'Space') release();
});

// ---------- deterministic screenshot scenes ----------
function seedLog(entries) {
  G.log = entries.map(([id, kg, value]) => ({ species: SPECIES.find((s) => s.id === id), kg, value }));
  G.dayValue = G.log.reduce((a, c) => a + c.value, 0);
  G.coins = 25 + G.dayValue;
}
function setupShot(name) {
  resetDay();
  G.t = 2.5; // fixed wave/cloud phase
  if (name === 'start') {
    G.state = 'title'; G.timeLeft = G.dayLength;
  } else if (name === 'play') {
    seedLog([['perch', 0.9, 17], ['carp', 2.1, 38]]);
    G.coins -= 40; G.levels.rod = 1;
    G.state = 'waiting'; G.timeLeft = 128;
    G.bobber.active = true; G.bobber.x = 828; G.bobber.y = WATER_Y + 8;
    G.rodAngle = -0.72;
    const spots = [[760, 468, 1], [896, 492, -1], [828, 540, 1], [640, 560, 1], [1020, 470, -1], [560, 486, 1], [1120, 570, -1], [700, 626, -1], [960, 636, 1], [1180, 500, -1], [520, 600, 1]];
    G.fish.forEach((f, i) => { const s = spots[i % spots.length]; f.x = s[0]; f.y = s[1]; f.dir = s[2]; f.curious = i === 0 ? 1 : 0; });
    G.targetFish = G.fish[0];
    banner('🐟 Fish are circling your bobber…');
  } else if (name === 'catch') {
    seedLog([['perch', 0.9, 17], ['carp', 2.1, 38], ['bass', 1.8, 47]]);
    G.coins -= 70; G.levels.rod = 1; G.levels.bait = 1;
    G.state = 'reeling'; G.timeLeft = 96; G.tension = 56; G.reelingHeld = true;
    const koi = SPECIES.find((s) => s.id === 'koi');
    G.fish[0].species = koi;
    G.hooked = { species: koi, ref: G.fish[0], x: 748, y: WATER_Y + 34, dist: 318, dist0: 470, surgeT: 9, surge: 0.6 };
    G.bobber.active = true; G.bobber.x = 748; G.bobber.y = WATER_Y + 8;
    G.rodAngle = -0.6;
    const spots = [[560, 540, 1], [950, 500, -1], [1060, 590, -1], [640, 630, -1], [880, 640, 1], [1160, 480, -1], [520, 480, 1], [1000, 440, 1], [760, 610, 1], [1180, 620, -1]];
    G.fish.slice(1).forEach((f, i) => { const s = spots[i % spots.length]; f.x = s[0]; f.y = s[1]; f.dir = s[2]; });
    banner('🎣 Golden Koi on the line!');
    splash(748, WATER_Y + 8, 18);
  } else if (name === 'end') {
    seedLog([['perch', 0.9, 17], ['carp', 2.1, 38], ['bass', 1.8, 47], ['trout', 1.6, 96],
             ['minnow', 0.4, 9], ['cat', 4.2, 158], ['perch', 1.1, 21], ['koi', 2.2, 338]]);
    G.coins = 184; G.levels = { rod: 2, bait: 1, lure: 1, line: 1 };
    G.state = 'end'; G.timeLeft = 0;
  }
}

// ---------- main loop: fixed timestep, render each frame ----------
resetDay();
G.state = 'title';
if (SHOT) setupShot(SHOT);
let last = performance.now(), acc = 0;
const STEP = 1 / 60;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (keys.ArrowLeft) G.aim = clamp(G.aim - dt * 0.9, 0, 1);
  if (keys.ArrowRight) G.aim = clamp(G.aim + dt * 0.9, 0, 1);
  if (!G.paused && !SHOT) { // shot scenes stay frozen & deterministic for screenshots
    acc += dt;
    while (acc >= STEP) { update(STEP); acc -= STEP; }
  } else if (SHOT) {
    // gentle particle settle only; scene composition is fixed
    for (const p of G.particles) { p.x += p.vx * dt * 0.25; p.y += p.vy * dt * 0.25; }
  }
  draw(ctx, G);
}
requestAnimationFrame(frame);

// exposed for automated sanity checks (read-only handle)
window.__dawnwater = { G, resetDay, setupShot, update, startCharge, releaseCast, hookFish, buy };
