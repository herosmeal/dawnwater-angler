// All drawing: dawn lake scene, angler, fish, HUD, panels, overlays. Pure canvas, no assets.
import { RARITY_COLOR, UPGRADES, upgradeCost } from './species.js';

export const W = 1280, H = 720, WATER_Y = 408;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.save();
  ctx.fillStyle = `rgba(13,26,40,${alpha})`; rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,.45)'; ctx.lineWidth = 1.5; rr(ctx, x, y, w, h, 14); ctx.stroke();
  ctx.restore();
}
function text(ctx, s, x, y, size = 18, color = '#fff', align = 'left', weight = 600) {
  ctx.save(); ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1;
  ctx.fillStyle = color; ctx.fillText(s, x, y); ctx.restore();
}

// ---------- scenery ----------
function sky(ctx, G) {
  const dayT = 1 - G.timeLeft / G.dayLength; // 0 dawn -> 1 dusk
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, dayT < 0.5 ? '#7fb2dd' : '#6d8fc4');
  g.addColorStop(0.45, '#c9d9e8'); g.addColorStop(0.78, '#f6cf9a'); g.addColorStop(1, '#f9b978');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, WATER_Y);
  // sun travelling its arc
  const sx = lerp(180, 1040, dayT), sy = 330 - Math.sin(dayT * Math.PI) * 215;
  const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 150);
  glow.addColorStop(0, 'rgba(255,236,180,.95)'); glow.addColorStop(0.25, 'rgba(255,205,120,.55)'); glow.addColorStop(1, 'rgba(255,190,100,0)');
  ctx.fillStyle = glow; ctx.fillRect(sx - 160, sy - 160, 320, 320);
  ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(sx, sy, 34, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd97a'; ctx.beginPath(); ctx.arc(sx, sy, 27, 0, 7); ctx.fill();
  G.sunX = sx;
  // clouds
  ctx.fillStyle = 'rgba(255,251,244,.85)';
  for (const c of G.clouds) {
    const x = ((c.x + G.t * c.v) % (W + 260)) - 130;
    for (const [dx, dy, r] of [[0, 0, 30], [34, 6, 23], [-34, 8, 21], [8, -13, 22]]) {
      ctx.beginPath(); ctx.ellipse(x + dx * c.s, c.y + dy * c.s, r * c.s * 1.5, r * c.s * 0.62, 0, 0, 7); ctx.fill();
    }
  }
  // birds
  ctx.strokeStyle = 'rgba(40,60,85,.75)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 263 + G.t * 22) % (W + 120)) - 60, by = 84 + i * 23 + Math.sin(G.t * 2 + i) * 5;
    const flap = Math.sin(G.t * 7 + i * 1.7) * 5;
    ctx.beginPath(); ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 4, bx + 11, by + flap); ctx.stroke();
  }
  // far mountains + pine shore
  ctx.fillStyle = '#7d97b5';
  ctx.beginPath(); ctx.moveTo(0, WATER_Y);
  for (const [x, y] of [[0, 318], [150, 238], [290, 306], [430, 214], [580, 300], [720, 246], [880, 318], [1030, 232], [1170, 308], [1280, 268], [1280, WATER_Y]]) ctx.lineTo(x, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,220,.8)';
  for (const [x, y] of [[430, 214], [1030, 232], [150, 238]]) {
    ctx.beginPath(); ctx.moveTo(x - 26, y + 30); ctx.lineTo(x, y); ctx.lineTo(x + 26, y + 30); ctx.lineTo(x + 9, y + 20); ctx.lineTo(x, y + 30); ctx.lineTo(x - 11, y + 19); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#3f6b57';
  ctx.beginPath(); ctx.moveTo(0, WATER_Y); ctx.lineTo(0, 372);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x + 32, 360 + Math.sin(x * 0.013) * 9), ctx.lineTo(x + 64, 374);
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  for (const tr of G.trees) pine(ctx, tr.x, WATER_Y - 4, tr.s, tr.shade);
}
function pine(ctx, x, baseY, s, shade) {
  ctx.fillStyle = '#5a4030'; ctx.fillRect(x - 3 * s, baseY - 14 * s, 6 * s, 14 * s);
  ctx.fillStyle = shade;
  for (let i = 0; i < 3; i++) {
    const w = (30 - i * 7) * s, y = baseY - 12 * s - i * 20 * s;
    ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x, y - 30 * s); ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill();
  }
}
function water(ctx, G) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, '#4f93b8'); g.addColorStop(0.25, '#35779f'); g.addColorStop(0.65, '#20587e'); g.addColorStop(1, '#123a5c');
  ctx.fillStyle = g; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // sun glitter path
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + i * 6.6;
    const spread = 26 + i * 3.4;
    const x = G.sunX + Math.sin(i * 12.9898 + Math.floor(G.t * 3) * 0.7) * spread;
    ctx.fillStyle = `rgba(255,205,120,${0.20 - i * 0.0035})`;
    ctx.fillRect(x - (14 + i), y, 28 + i * 2, 2.4);
  }
  ctx.restore();
  // moving wavelets
  ctx.strokeStyle = 'rgba(210,238,250,.35)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const y = WATER_Y + 16 + (i * 53) % 280;
    const x = ((i * 197 + G.t * (14 + (i % 5) * 5)) % (W + 90)) - 45;
    const len = 22 + (i % 4) * 12;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + len / 2, y - 3.5, x + len, y); ctx.stroke();
  }
  // lake bed plants
  ctx.strokeStyle = 'rgba(38,110,84,.55)'; ctx.lineWidth = 4;
  for (const p of G.plants) {
    ctx.beginPath(); ctx.moveTo(p.x, H);
    ctx.quadraticCurveTo(p.x + Math.sin(G.t * 1.3 + p.x) * 9, H - p.h * 0.6, p.x + Math.sin(G.t * 1.3 + p.x + 1) * 13, H - p.h);
    ctx.stroke();
  }
  // lily pads
  for (const l of G.lilies) {
    ctx.fillStyle = '#3e8a5a'; ctx.beginPath(); ctx.ellipse(l.x, l.y + Math.sin(G.t * 1.6 + l.x) * 1.6, l.r, l.r * 0.34, 0, 0.35, 6.0); ctx.fill();
    ctx.fillStyle = '#57a873'; ctx.beginPath(); ctx.ellipse(l.x - 3, l.y - 2 + Math.sin(G.t * 1.6 + l.x) * 1.6, l.r * 0.72, l.r * 0.24, 0, 0.35, 6.0); ctx.fill();
  }
  ctx.fillStyle = '#f7a8c4';
  for (const l of G.lilies.filter((_, i) => i % 3 === 0)) { ctx.beginPath(); ctx.arc(l.x + 8, l.y - 5, 5, 0, 7); ctx.fill(); }
}

// ---------- fish ----------
export function drawFish(ctx, x, y, dir, scale, species, opts = {}) {
  const s = scale * (species ? species.size : 0.8);
  const wig = Math.sin((opts.t || 0) * (opts.thrash ? 16 : 6) + (opts.phase || 0));
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s); ctx.rotate((opts.rot || 0) * dir);
  const body = opts.shadow ? 'rgba(10,38,58,.55)' : species.color;
  const belly = opts.shadow ? 'rgba(10,38,58,.35)' : species.belly;
  const fin = opts.shadow ? 'rgba(10,38,58,.5)' : species.fin;
  // tail
  ctx.fillStyle = fin;
  ctx.beginPath(); ctx.moveTo(-34, 0);
  ctx.quadraticCurveTo(-58, -20 + wig * 9, -62, -24 + wig * 11);
  ctx.quadraticCurveTo(-52, 0, -62, 24 + wig * 11);
  ctx.quadraticCurveTo(-58, 20 + wig * 9, -34, 0); ctx.fill();
  // body
  const bg = ctx.createLinearGradient(0, -22, 0, 22);
  bg.addColorStop(0, body); bg.addColorStop(0.62, body); bg.addColorStop(1, belly);
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.moveTo(-40, 0);
  ctx.quadraticCurveTo(-12, -25, 24, -17); ctx.quadraticCurveTo(48, -8, 52, 0);
  ctx.quadraticCurveTo(48, 9, 24, 17); ctx.quadraticCurveTo(-12, 25, -40, 0); ctx.fill();
  // dorsal + pectoral fins
  ctx.fillStyle = fin;
  ctx.beginPath(); ctx.moveTo(-16, -18); ctx.quadraticCurveTo(2, -34, 18, -17); ctx.quadraticCurveTo(0, -13, -16, -18); ctx.fill();
  ctx.beginPath(); ctx.moveTo(8, 8); ctx.quadraticCurveTo(22, 24 + wig * 4, 30, 22); ctx.quadraticCurveTo(20, 8, 8, 8); ctx.fill();
  if (!opts.shadow) {
    // scales + gill
    ctx.strokeStyle = 'rgba(0,0,0,.16)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-18 + i * 15, 0, 13, -1.1, 1.1); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.arc(28, 0, 15, -1.25, 1.25); ctx.stroke();
    if (species.id === 'koi' || species.id === 'trout') {
      ctx.fillStyle = species.id === 'koi' ? 'rgba(217,119,6,.75)' : 'rgba(240,120,150,.8)';
      for (const [dx, dy, r] of [[-14, -6, 6], [4, 5, 5], [16, -8, 4]]) { ctx.beginPath(); ctx.arc(dx, dy, r, 0, 7); ctx.fill(); }
    }
    if (species.id === 'cat') { // whiskers
      ctx.strokeStyle = 'rgba(230,230,240,.85)'; ctx.lineWidth = 2;
      for (const dy of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(48, dy); ctx.quadraticCurveTo(66, dy * 1.6, 78, dy * 2.1); ctx.stroke(); }
    }
    // eye + mouth
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(38, -6, 5.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#14202c'; ctx.beginPath(); ctx.arc(39.5, -6, 3, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(20,32,44,.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(50, 3, 5, 0.4, 2.2); ctx.stroke();
  }
  ctx.restore();
}

// ---------- dock & angler ----------
function dockAndAngler(ctx, G) {
  // dock posts + planks
  ctx.fillStyle = '#4c3826';
  for (const x of [70, 210, 340]) ctx.fillRect(x, 452, 16, 150);
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#8a6844' : '#966f47';
    ctx.fillRect(18 + i * 44, 438, 42, 17);
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(18 + i * 44, 452, 42, 3);
  }
  ctx.fillStyle = '#6e5136'; ctx.fillRect(14, 455, 398, 9);
  // tackle box + bucket with yesterday's... today's catch splashing
  ctx.fillStyle = '#b8433a'; rr(ctx, 52, 404, 58, 36, 6); ctx.fill();
  ctx.fillStyle = '#8f2f28'; rr(ctx, 52, 404, 58, 12, 6); ctx.fill();
  ctx.strokeStyle = '#5e1f1a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(81, 404, 15, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#7d8b96'; ctx.beginPath(); ctx.moveTo(128, 408); ctx.lineTo(172, 408); ctx.lineTo(166, 440); ctx.lineTo(134, 440); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a9c6d4'; ctx.beginPath(); ctx.ellipse(150, 409, 21, 5, 0, 0, 7); ctx.fill();
  if (G.log.length) drawFish(ctx, 150, 404 + Math.sin(G.t * 9) * 2, 1, 0.32, G.log[G.log.length - 1].species, { t: G.t, thrash: true });
  // angler (seated on a stool at x=300, feet on dock)
  const ax = 300, ay = 438, bob = Math.sin(G.t * 1.8) * 1.6;
  const lean = G.state === 'reeling' ? -7 - G.tension * 0.05 : G.state === 'charging' ? 5 : 0;
  ctx.fillStyle = '#5a4632'; ctx.fillRect(ax - 26, ay - 34, 52, 9); ctx.fillRect(ax - 20, ay - 25, 8, 25); ctx.fillRect(ax + 12, ay - 25, 8, 25);
  // legs
  ctx.strokeStyle = '#33506e'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 36); ctx.lineTo(ax + 34, ay - 30); ctx.lineTo(ax + 38, ay - 3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax - 10, ay - 36); ctx.lineTo(ax + 20, ay - 24); ctx.lineTo(ax + 22, ay - 3); ctx.stroke();
  ctx.fillStyle = '#33302c';
  ctx.beginPath(); ctx.ellipse(ax + 44, ay - 2, 13, 6, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ax + 28, ay - 2, 13, 6, 0, 0, 7); ctx.fill();
  // torso (vest)
  ctx.save(); ctx.translate(ax, ay - 36); ctx.rotate(lean * Math.PI / 180);
  ctx.fillStyle = '#d97b36'; rr(ctx, -19, -62 + bob, 40, 64, 13); ctx.fill();
  ctx.fillStyle = '#b85f26'; rr(ctx, -19, -62 + bob, 40, 16, 8); ctx.fill();
  ctx.fillStyle = '#8a4a1e'; rr(ctx, -13, -34 + bob, 13, 15, 3); ctx.fill(); rr(ctx, 5, -34 + bob, 13, 15, 3); ctx.fill();
  // head + hat
  ctx.fillStyle = '#eec39a'; ctx.beginPath(); ctx.arc(3, -78 + bob, 17, 0, 7); ctx.fill();
  ctx.fillStyle = '#2c2c30'; ctx.beginPath(); ctx.arc(9, -80 + bob, 2.6, 0, 7); ctx.fill();
  ctx.strokeStyle = '#a8744c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(10, -70 + bob, 6, 0.3, 1.7); ctx.stroke();
  ctx.fillStyle = '#e8c15a'; ctx.beginPath(); ctx.ellipse(3, -90 + bob, 27, 7, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(3, -90 + bob, 16, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#b8433a'; ctx.fillRect(-13, -96 + bob, 32, 6);
  ctx.restore();
  // arms to rod grip
  const grip = { x: ax + 44 + lean, y: ay - 78 + bob };
  ctx.strokeStyle = '#c96a2e'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(ax + 12, ay - 84 + bob); ctx.quadraticCurveTo(ax + 34, ay - 70, grip.x, grip.y); ctx.stroke();
  ctx.strokeStyle = '#eec39a'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(grip.x - 12, grip.y + 9); ctx.lineTo(grip.x + 3, grip.y - 2); ctx.stroke();
  // rod: angle from aim, bends under tension
  const bend = G.state === 'reeling' ? G.tension * 0.0035 : G.state === 'charging' ? -0.06 : 0.02;
  const ang = G.rodAngle + bend;
  const tip = { x: grip.x + Math.cos(ang) * 218, y: grip.y + Math.sin(ang) * 218 };
  const mid = { x: grip.x + Math.cos(ang - bend * 1.6) * 118, y: grip.y + Math.sin(ang - bend * 1.6) * 118 };
  ctx.strokeStyle = '#4a3421'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(grip.x - Math.cos(ang) * 26, grip.y - Math.sin(ang) * 26); ctx.lineTo(grip.x + Math.cos(ang) * 40, grip.y + Math.sin(ang) * 40); ctx.stroke();
  ctx.strokeStyle = G.levels.rod >= 3 ? '#7a4fd0' : '#6b4a2a'; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(grip.x, grip.y); ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y); ctx.stroke();
  // reel
  ctx.fillStyle = '#c8ccd2'; ctx.beginPath(); ctx.arc(grip.x + 6, grip.y + 13, 10, 0, 7); ctx.fill();
  ctx.strokeStyle = '#6d7278'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(grip.x + 6, grip.y + 13, 6.5, 0, 7); ctx.stroke();
  const spin = G.reelingHeld ? G.t * 22 : 0.6;
  ctx.beginPath(); ctx.moveTo(grip.x + 6, grip.y + 13); ctx.lineTo(grip.x + 6 + Math.cos(spin) * 14, grip.y + 13 + Math.sin(spin) * 14); ctx.stroke();
  G.rodTip = tip; G.grip = grip;
}

// ---------- line, bobber, hooked fish ----------
function lineAndBobber(ctx, G) {
  const tip = G.rodTip; if (!tip) return;
  const b = G.bobber;
  if (G.state === 'aim' || G.state === 'charging' || G.state === 'title' || G.state === 'shop' || G.state === 'end') {
    // lure dangling from rod tip
    const sway = Math.sin(G.t * 2.2) * 7;
    ctx.strokeStyle = 'rgba(240,248,255,.85)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(tip.x + sway, tip.y + 52); ctx.stroke();
    bobberDraw(ctx, tip.x + sway, tip.y + 56, 0);
    return;
  }
  if (!b.active) return;
  const taut = G.state === 'reeling' || G.state === 'bite';
  ctx.strokeStyle = taut ? 'rgba(255,255,255,.95)' : 'rgba(240,248,255,.8)';
  ctx.lineWidth = taut ? 2.2 : 1.6;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  if (taut) ctx.lineTo(b.x, b.y);
  else ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.min(tip.y, b.y) + 66, b.x, b.y);
  ctx.stroke();
  if (G.state === 'reeling' && G.hooked) {
    const f = G.hooked;
    drawFish(ctx, f.x, f.y, f.x > 430 ? -1 : 1, 1.05, f.species, { t: G.t, thrash: true, rot: Math.sin(G.t * 9) * 0.22 });
    // splash crown
    ctx.strokeStyle = 'rgba(230,248,255,.9)'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * (0.15 + i * 0.12), r = 26 + Math.sin(G.t * 13 + i * 2) * 8;
      ctx.beginPath(); ctx.moveTo(f.x, Math.min(f.y + 8, WATER_Y + 6));
      ctx.lineTo(f.x + Math.cos(a) * r, Math.min(f.y + 8, WATER_Y + 6) + Math.sin(a) * r * 0.8); ctx.stroke();
    }
    ripples(ctx, f.x, WATER_Y + 12, G.t, 1.6);
  } else {
    ripples(ctx, b.x, WATER_Y + 6, G.t, G.state === 'bite' ? 1.8 : 1);
    bobberDraw(ctx, b.x, b.y, G.state === 'bite' ? 1 : 0);
    if (G.state === 'bite') {
      text(ctx, '!', b.x, b.y - 52 + Math.sin(G.t * 14) * 4, 44, '#ffd23e', 'center', 900);
      text(ctx, 'BITE!  PRESS SPACE / CLICK!', b.x, b.y - 92, 21, '#ffffff', 'center', 800);
    }
  }
}
function bobberDraw(ctx, x, y, dipped) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#f4f6f8'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill();
  ctx.fillStyle = '#e23b3b'; ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, 0); ctx.fill();
  ctx.fillRect(-1.6, -19, 3.2, 11);
  ctx.fillStyle = dipped ? '#ffd23e' : '#e23b3b'; ctx.beginPath(); ctx.arc(0, -20, 4.4, 0, 7); ctx.fill();
  ctx.restore();
}
function ripples(ctx, x, y, t, scale = 1) {
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const p = ((t * 0.55 + i / 3) % 1);
    ctx.strokeStyle = `rgba(220,244,255,${(1 - p) * 0.55})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y, (14 + p * 52) * scale, (4 + p * 13) * scale, 0, 0, 7); ctx.stroke();
  }
  ctx.restore();
}

// ---------- HUD ----------
function hud(ctx, G) {
  panel(ctx, 14, 12, 760, 54, 0.72);
  const mins = Math.max(0, Math.ceil(G.timeLeft));
  const clock = `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`;
  text(ctx, '☀', 42, 40, 26, '#ffd97a', 'center');
  text(ctx, clock, 96, 40, 26, G.timeLeft < 20 ? '#ff9a8a' : '#ffffff', 'center', 800);
  // day progress
  ctx.fillStyle = 'rgba(255,255,255,.18)'; rr(ctx, 140, 32, 190, 15, 7); ctx.fill();
  const grad = ctx.createLinearGradient(140, 0, 330, 0);
  grad.addColorStop(0, '#ffb35c'); grad.addColorStop(1, '#ffe29a');
  ctx.fillStyle = grad; rr(ctx, 140, 32, Math.max(8, 190 * (1 - G.timeLeft / G.dayLength)), 15, 7); ctx.fill();
  text(ctx, `🪙 ${G.coins}`, 400, 40, 24, '#ffd23e', 'center', 800);
  text(ctx, `Day value  ${G.dayValue} 🪙`, 560, 40, 21, '#ffffff', 'center', 700);
  text(ctx, `🐟 ${G.log.length}`, 716, 40, 22, '#bfe6ff', 'center', 800);
  // gear levels
  panel(ctx, 14, 74, 360, 36, 0.55);
  text(ctx, `Rod Lv${G.levels.rod} · Bait Lv${G.levels.bait} · Lure Lv${G.levels.lure} · Line Lv${G.levels.line}`, 28, 93, 16, '#dceef8');
  if (G.muted) text(ctx, '🔇 M', 1236, 36, 17, '#fff', 'right');
}
function catchLog(ctx, G, x = 992, y = 12, h = 330) {
  panel(ctx, x, y, 274, h, 0.78);
  text(ctx, '📋 CATCH LOG', x + 16, y + 28, 17, '#ffd97a', 'left', 800);
  text(ctx, `${G.log.length} fish · ${G.dayValue} 🪙`, x + 258, y + 28, 14.5, '#bfe6ff', 'right', 700);
  ctx.strokeStyle = 'rgba(255,214,140,.35)'; ctx.beginPath(); ctx.moveTo(x + 16, y + 48); ctx.lineTo(x + 258, y + 48); ctx.stroke();
  if (!G.log.length) {
    text(ctx, 'No catches yet.', x + 18, y + 78, 17, '#9fb8c8');
    text(ctx, 'Cast into the dawn water!', x + 18, y + 104, 15, '#7e99ab');
  }
  const rows = G.log.slice(-7).reverse();
  rows.forEach((c, i) => {
    const ry = y + 76 + i * 36;
    drawFish(ctx, x + 42, ry, 1, 0.42, c.species, { t: G.t, phase: i });
    text(ctx, c.species.name, x + 84, ry - 8, 16.5, '#ffffff', 'left', 700);
    text(ctx, `${c.species.rarity} · ${c.kg.toFixed(1)} kg`, x + 84, ry + 11, 13.5, RARITY_COLOR[c.species.rarity]);
    text(ctx, `+${c.value}🪙`, x + 256, ry, 16, '#ffd23e', 'right', 800);
  });
}
function promptBar(ctx, G) {
  const msgs = {
    aim: 'Move mouse / ←→ to aim — HOLD Space or mouse to charge your cast · B = shop · P = pause',
    charging: 'Release to cast!  Land the bobber near a fish shadow for a faster bite',
    castFly: '…',
    waiting: 'Watch the bobber… fish shadows are circling. Be ready!',
    bite: 'BITE! Press Space / click NOW to hook it!',
    reeling: 'HOLD to reel, RELEASE to ease off — keep tension in the GREEN zone!',
    caught: 'Nice catch!',
    shop: 'Shop: click an upgrade or press 1–4 · B / Esc to close',
  };
  const m = msgs[G.state]; if (!m) return;
  ctx.save();
  ctx.font = '600 19px "Segoe UI", system-ui, sans-serif';
  const w = ctx.measureText(m).width + 44;
  panel(ctx, (W - w) / 2, H - 52, w, 40, 0.72);
  text(ctx, m, W / 2, H - 31, 19, '#ffffff', 'center', 600);
  ctx.restore();
}
function powerMeter(ctx, G) {
  if (G.state !== 'charging' && G.state !== 'aim') return;
  const x = 470, y = 596, w = 340, h = 26;
  panel(ctx, x - 16, y - 44, w + 32, 88, 0.75);
  text(ctx, 'CAST POWER', x + w / 2, y - 22, 16, '#ffd97a', 'center', 800);
  ctx.fillStyle = 'rgba(255,255,255,.16)'; rr(ctx, x, y, w, h, 9); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57c785'); grad.addColorStop(0.62, '#ffd23e'); grad.addColorStop(1, '#f2604c');
  ctx.fillStyle = grad; rr(ctx, x, y, Math.max(6, w * G.power / 100), h, 9); ctx.fill();
  // sweet-spot marker where fish are thickest
  ctx.fillStyle = '#fff'; ctx.fillRect(x + w * 0.58 - 2, y - 5, 4, h + 10);
  text(ctx, 'fish!', x + w * 0.58, y + h + 15, 13, '#bfe6ff', 'center', 700);
  // aim target + dotted trajectory preview while charging
  if (G.state === 'charging') {
    const tx = G.castTargetX();
    ctx.strokeStyle = 'rgba(255,210,62,.9)'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.ellipse(tx, WATER_Y + 8, 34, 10, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 1; i < 12; i++) {
      const p = G.castPoint(i / 12);
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, 7); ctx.fill();
    }
  }
}
function tensionMeter(ctx, G) {
  if (G.state !== 'reeling') return;
  const x = 440, y = 560, w = 400, h = 30;
  panel(ctx, x - 18, y - 78, w + 36, 140, 0.8);
  text(ctx, G.hooked ? `🎣 ${G.hooked.species.name} — ${G.hooked.species.rarity}!` : '🎣 Hooked!',
    x + w / 2, y - 54, 21, G.hooked ? RARITY_COLOR[G.hooked.species.rarity] : '#fff', 'center', 800);
  text(ctx, 'TENSION', x, y - 24, 14, '#ffd97a', 'left', 800);
  text(ctx, G.tension > 88 ? '⚠ LINE ABOUT TO SNAP!' : G.tension < 14 ? 'Too slack — it will slip off!' : 'Keep it in the green!',
    x + w, y - 24, 14.5, G.tension > 88 || G.tension < 14 ? '#ff9a8a' : '#9fe8b0', 'right', 700);
  ctx.fillStyle = 'rgba(255,255,255,.14)'; rr(ctx, x, y, w, h, 9); ctx.fill();
  ctx.fillStyle = 'rgba(87,199,133,.55)'; ctx.fillRect(x + w * 0.30, y, w * 0.45, h);
  ctx.fillStyle = 'rgba(242,96,76,.55)'; ctx.fillRect(x + w * 0.88, y, w * 0.12, h);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#6db3f2'); grad.addColorStop(0.5, '#57c785'); grad.addColorStop(0.85, '#ffd23e'); grad.addColorStop(1, '#f2604c');
  ctx.fillStyle = grad; rr(ctx, x, y, Math.max(6, w * clamp(G.tension, 0, 100) / 100), h, 9); ctx.fill();
  // distance-to-dock bar
  text(ctx, 'REEL IN', x, y + h + 14, 13, '#bfe6ff', 'left', 700);
  ctx.fillStyle = 'rgba(255,255,255,.14)'; rr(ctx, x + 76, y + h + 7, w - 76, 13, 6); ctx.fill();
  ctx.fillStyle = '#ffd23e'; rr(ctx, x + 76, y + h + 7, Math.max(5, (w - 76) * (1 - G.hooked.dist / G.hooked.dist0)), 13, 6); ctx.fill();
}
function particles(ctx, G) {
  for (const p of G.particles) {
    ctx.fillStyle = p.color; ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of G.floaters) text(ctx, f.s, f.x, f.y, f.size, f.color, 'center', 800);
}

// ---------- overlays ----------
function titleScreen(ctx, G) {
  ctx.fillStyle = 'rgba(10,22,38,.38)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 96, 700, 470, 0.86);
  text(ctx, '🌅 DAWNWATER ANGLER', W / 2, 168, 54, '#ffd97a', 'center', 900);
  text(ctx, 'One dawn. One dock. A lake full of gold.', W / 2, 216, 22, '#dceef8', 'center', 600);
  const lines = [
    '🎯  Aim with mouse, HOLD Space to charge, release to cast',
    '👀  Watch the bobber — press the instant it dips to hook the fish',
    '🎣  HOLD to reel, RELEASE to ease: keep tension in the green zone',
    '🪙  Sell catches automatically, upgrade rod · bait · lure · line (B)',
    '🏆  Biggest day value before dusk wins — hunt the Golden Koi!',
  ];
  lines.forEach((l, i) => text(ctx, l, W / 2, 276 + i * 40, 20, '#ffffff', 'center', 600));
  const pulse = 1 + Math.sin(G.t * 4) * 0.03;
  ctx.save(); ctx.translate(W / 2, 506); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e8873a'; rr(ctx, -170, -27, 340, 54, 27); ctx.fill();
  text(ctx, '▶  CLICK OR PRESS ENTER', 0, 1, 22, '#ffffff', 'center', 900);
  ctx.restore();
  text(ctx, `Seed ${G.seed} · P pause · M mute · fully offline`, W / 2, 596, 15, '#9fb8c8', 'center');
}
function shopScreen(ctx, G) {
  ctx.fillStyle = 'rgba(10,22,38,.45)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 250, 108, 780, 500, 0.92);
  text(ctx, '🛒  TACKLE SHOP', W / 2, 156, 38, '#ffd97a', 'center', 900);
  text(ctx, `You have 🪙 ${G.coins}   ·   Day value ${G.dayValue} 🪙   ·   ${G.log.length} fish caught`, W / 2, 198, 20, '#dceef8', 'center', 700);
  G.shopButtons = [];
  UPGRADES.forEach((u, i) => {
    const x = 292 + (i % 2) * 364, y = 232 + Math.floor(i / 2) * 158, w = 336, h = 138;
    const lvl = G.levels[u.id], maxed = lvl >= u.max, cost = maxed ? null : upgradeCost(u, lvl);
    const afford = !maxed && G.coins >= cost;
    ctx.fillStyle = afford ? 'rgba(46,84,110,.95)' : 'rgba(30,46,64,.95)'; rr(ctx, x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = afford ? 'rgba(255,210,62,.8)' : 'rgba(255,255,255,.18)'; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 14); ctx.stroke();
    text(ctx, `${u.icon} ${u.name}`, x + 20, y + 32, 23, '#ffffff', 'left', 800);
    text(ctx, `[${i + 1}]`, x + w - 20, y + 32, 17, '#9fb8c8', 'right', 700);
    text(ctx, u.desc, x + 20, y + 64, 16.5, '#bcd6e6');
    for (let p = 0; p < u.max; p++) {
      ctx.fillStyle = p < lvl ? '#ffd23e' : 'rgba(255,255,255,.18)';
      ctx.beginPath(); ctx.arc(x + 28 + p * 26, y + 96, 8, 0, 7); ctx.fill();
    }
    text(ctx, maxed ? 'MAX LEVEL' : `🪙 ${cost}`, x + w - 20, y + 96, 21, maxed ? '#9fe8b0' : afford ? '#ffd23e' : '#ff9a8a', 'right', 900);
    text(ctx, `Lv ${lvl} → ${maxed ? lvl : lvl + 1}`, x + 20, y + 122, 14, '#8fa9b8');
    G.shopButtons.push({ x, y, w, h, id: u.id });
  });
  text(ctx, 'Click a card or press 1–4 to buy · B / Esc / Enter to head back to the dock', W / 2, 578, 17, '#dceef8', 'center');
}
function caughtCard(ctx, G) {
  if (G.state !== 'caught' || !G.lastCatch) return;
  const c = G.lastCatch;
  panel(ctx, 390, 150, 500, 250, 0.92);
  text(ctx, c.species.rarity === 'Legendary' ? '🌟 LEGENDARY CATCH! 🌟' : '🎉 CAUGHT!', W / 2, 192, 34,
    RARITY_COLOR[c.species.rarity], 'center', 900);
  drawFish(ctx, W / 2, 262, 1, 1.5, c.species, { t: G.t, thrash: true });
  text(ctx, `${c.species.name}  ·  ${c.kg.toFixed(1)} kg  ·  ${c.species.rarity}`, W / 2, 330, 23, '#ffffff', 'center', 800);
  text(ctx, `Sold for 🪙 ${c.value}   ·   Day value ${G.dayValue} 🪙`, W / 2, 366, 20, '#ffd23e', 'center', 800);
}
function endScreen(ctx, G) {
  ctx.fillStyle = 'rgba(16,20,44,.52)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 240, 70, 800, 580, 0.93);
  text(ctx, '🌇  DUSK — DAY COMPLETE', W / 2, 126, 42, '#ffd97a', 'center', 900);
  const best = G.log.reduce((a, c) => (!a || c.value > a.value ? c : a), null);
  text(ctx, `Day value:  ${G.dayValue} 🪙      Fish caught:  ${G.log.length}      Coins left:  ${G.coins} 🪙`,
    W / 2, 176, 23, '#ffffff', 'center', 800);
  if (best) {
    text(ctx, `Best catch: ${best.species.name} (${best.species.rarity}, ${best.kg.toFixed(1)} kg) — ${best.value} 🪙`,
      W / 2, 212, 19, RARITY_COLOR[best.species.rarity], 'center', 700);
    drawFish(ctx, W / 2, 262, 1, 1.25, best.species, { t: G.t });
  } else text(ctx, 'No fish today — the lake keeps its secrets.', W / 2, 240, 20, '#bcd6e6', 'center');
  // full log, two columns
  const rows = G.log.slice(0, 12);
  rows.forEach((c, i) => {
    const x = 330 + Math.floor(i / 6) * 380, y = 330 + (i % 6) * 34;
    drawFish(ctx, x, y, 1, 0.36, c.species, { t: G.t, phase: i });
    text(ctx, `${c.species.name} ${c.kg.toFixed(1)}kg`, x + 40, y, 16.5, '#ffffff');
    text(ctx, `${c.value}🪙`, x + 300, y, 16.5, '#ffd23e', 'right', 800);
  });
  if (G.log.length > 12) text(ctx, `…and ${G.log.length - 12} more in the log`, W / 2, 548, 15, '#9fb8c8', 'center');
  const rank = G.dayValue >= 600 ? '🏆 Lake Legend!' : G.dayValue >= 350 ? '🥇 Master Angler' :
    G.dayValue >= 180 ? '🥈 Seasoned Fisher' : G.dayValue >= 60 ? '🥉 Dock Regular' : '🌱 Dawn Beginner';
  text(ctx, rank, W / 2, 572, 26, '#ffd97a', 'center', 900);
  text(ctx, 'Press R or click to fish another dawn', W / 2, 614, 18, '#dceef8', 'center', 700);
}
function pauseScreen(ctx, G) {
  ctx.fillStyle = 'rgba(10,22,38,.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 440, 250, 400, 210, 0.92);
  text(ctx, '⏸ PAUSED', W / 2, 312, 40, '#ffd97a', 'center', 900);
  text(ctx, 'P / Esc to resume · M mute', W / 2, 368, 19, '#dceef8', 'center');
  text(ctx, 'Aim mouse/←→ · hold & release to cast', W / 2, 404, 16, '#9fb8c8', 'center');
  text(ctx, 'Hold to reel, keep tension green', W / 2, 430, 16, '#9fb8c8', 'center');
}

export function draw(ctx, G) {
  sky(ctx, G);
  water(ctx, G);
  // fish shadows under the surface
  for (const f of G.fish) {
    if (G.hooked && f === G.hooked.ref) continue;
    drawFish(ctx, f.x, f.y, f.dir, 0.95, f.species, { t: G.t, phase: f.phase, shadow: true });
  }
  dockAndAngler(ctx, G);
  lineAndBobber(ctx, G);
  particles(ctx, G);
  if (G.state !== 'title' && G.state !== 'end' && G.state !== 'shop') { hud(ctx, G); catchLog(ctx, G); }
  powerMeter(ctx, G);
  tensionMeter(ctx, G);
  if (G.banner && G.bannerT > 0 && G.state !== 'caught') {
    ctx.save(); ctx.globalAlpha = clamp(G.bannerT, 0, 1);
    text(ctx, G.banner, 500, 150, 30, '#ffffff', 'center', 900); ctx.restore();
  }
  if (G.state === 'title') titleScreen(ctx, G);
  if (G.state === 'shop') shopScreen(ctx, G);
  if (G.state === 'caught') caughtCard(ctx, G);
  if (G.state === 'end') endScreen(ctx, G);
  if (G.paused) pauseScreen(ctx, G);
  if (!G.paused && G.state !== 'title' && G.state !== 'end') promptBar(ctx, G);
}
