// Стиль Frutiger Aero: глянцевое стекло, пузыри, небо, холмы, блики.
import { W, H, FONT } from './config.js';

export const TAU = Math.PI * 2;
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;

function parse(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgba(hex, a) {
  const [r, g, b] = parse(hex);
  return `rgba(${r},${g},${b},${a})`;
}
// amt > 0 — осветлить, amt < 0 — затемнить
export function shade(hex, amt) {
  const f = (v) => Math.max(0, Math.min(255, Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))));
  return '#' + parse(hex).map(f).map((v) => v.toString(16).padStart(2, '0')).join('');
}

export function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function txt(ctx, s, x, y, o = {}) {
  ctx.save();
  ctx.font = `${o.weight || '600'} ${o.size || 18}px ${FONT}`;
  ctx.textAlign = o.align || 'center';
  ctx.textBaseline = o.base || 'middle';
  if (o.shadow) { ctx.shadowColor = 'rgba(0,50,90,.55)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2; }
  if (o.stroke) {
    ctx.lineWidth = o.stroke; ctx.strokeStyle = o.strokeColor || '#fff'; ctx.lineJoin = 'round';
    ctx.strokeText(s, x, y);
  }
  ctx.globalAlpha = o.alpha !== undefined ? o.alpha : 1;
  ctx.fillStyle = o.color || '#06415c';
  ctx.fillText(s, x, y);
  ctx.restore();
}

// Стеклянная панель с характерным «аэро»-бликом
export function glass(ctx, x, y, w, h, r = 16, o = {}) {
  const { tint = '#bff0ff', alpha = 0.5, border = 0.9, shadow = true, gloss = true } = o;
  ctx.save();
  if (shadow) { ctx.shadowColor = 'rgba(0,70,110,.28)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5; }
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, rgba(tint, Math.min(1, alpha + 0.25)));
  g.addColorStop(1, rgba(tint, Math.max(0, alpha - 0.1)));
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 2;
  ctx.strokeStyle = `rgba(255,255,255,${border})`;
  ctx.stroke();
  if (gloss) {
    ctx.save();
    rr(ctx, x + 1, y + 1, w - 2, h - 2, r);
    ctx.clip();
    const gg = ctx.createLinearGradient(0, y, 0, y + h * 0.55);
    gg.addColorStop(0, 'rgba(255,255,255,.65)');
    gg.addColorStop(1, 'rgba(255,255,255,.05)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y - h * 0.15, w * 0.75, h * 0.62, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function glossButton(ctx, x, y, w, h, label, o = {}) {
  const c = o.disabled ? '#9db4bf' : (o.color || '#27c4f4');
  const hover = o.hover && !o.disabled;
  const oy = o.pressed ? 2 : 0;
  ctx.save();
  if (!o.pressed) { ctx.shadowColor = 'rgba(0,60,100,.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5; }
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, shade(c, hover ? 0.5 : 0.32));
  g.addColorStop(0.5, c);
  g.addColorStop(0.51, shade(c, -0.12));
  g.addColorStop(1, shade(c, hover ? 0.12 : -0.05));
  rr(ctx, x, y + oy, w, h, h / 2.4);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(255,255,255,.92)';
  ctx.stroke();
  ctx.save();
  rr(ctx, x + 3, y + oy + 3, w - 6, h / 2 - 3, h / 2.6);
  ctx.clip();
  const gg = ctx.createLinearGradient(0, y, 0, y + h / 2);
  gg.addColorStop(0, 'rgba(255,255,255,.75)');
  gg.addColorStop(1, 'rgba(255,255,255,.12)');
  ctx.fillStyle = gg;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  ctx.restore();
  txt(ctx, label, x + w / 2, y + oy + h / 2 + 1, { size: o.size || Math.min(26, h * 0.45), color: '#fff', weight: '800', shadow: true });
}

// Плитка-кнопка для боковой панели станций
export function tile(ctx, x, y, w, h, label, o = {}) {
  glass(ctx, x, y, w, h, 12, { tint: o.disabled ? '#cfd8dc' : (o.tint || '#9fe8ff'), alpha: o.hover ? 0.8 : 0.6, shadow: false });
  if (o.icon) o.icon(ctx, x + 28, y + h - 6);
  txt(ctx, label, x + (o.icon ? w * 0.6 : w / 2), y + h / 2, { size: o.size || 14, weight: '700', color: o.disabled ? '#78909c' : '#06415c' });
  if (o.badge !== undefined && o.badge !== null) {
    ctx.fillStyle = '#ff5a8a';
    ctx.beginPath(); ctx.arc(x + w - 8, y + 8, 11, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    txt(ctx, String(o.badge), x + w - 8, y + 8, { size: 13, color: '#fff', weight: '800' });
  }
}

export function bar(ctx, x, y, w, h, v, color = '#5be37a') {
  v = clamp(v);
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(0,60,100,.28)';
  ctx.fill();
  if (v > 0.001) {
    const ww = Math.max(h, w * v);
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, shade(color, 0.45));
    g.addColorStop(0.5, color);
    g.addColorStop(1, shade(color, -0.15));
    rr(ctx, x, y, ww, h, h / 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    rr(ctx, x + 2, y + 1, ww - 4, h / 2.2, h / 4);
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.fill();
    ctx.restore();
  }
  rr(ctx, x, y, w, h, h / 2);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255,255,255,.9)';
  ctx.stroke();
}

// Круглый индикатор прожарки: зелёная зона — «как надо»
export function gauge(ctx, x, y, r, v, lo = 0.5, hi = 0.8, max = 1.3) {
  const a0 = -Math.PI / 2;
  const A = (f) => a0 + TAU * clamp(f / max, 0, 1);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath(); ctx.arc(x, y, r + 4, 0, TAU); ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(0,60,100,.25)';
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(70,220,110,.95)';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(x, y, r, A(lo), A(hi)); ctx.stroke();
  const col = v < lo ? '#ffd23f' : v <= hi ? '#1fae5b' : v < 1 ? '#ff8a2c' : '#e74c3c';
  if (v > 0.01) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, r - 5, a0, A(v)); ctx.stroke();
  }
  const ang = A(v);
  ctx.fillStyle = col;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + Math.cos(ang) * r, y + Math.sin(ang) * r, 5, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function bubble(ctx, x, y, r, a = 0.4) {
  ctx.save();
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, `rgba(255,255,255,${a * 0.25})`);
  g.addColorStop(0.75, `rgba(200,245,255,${a * 0.35})`);
  g.addColorStop(1, `rgba(255,255,255,${Math.min(1, a * 1.6)})`);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = `rgba(255,255,255,${Math.min(1, a * 1.8)})`;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = `rgba(255,255,255,${Math.min(1, a * 2)})`;
  ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.4, r * 0.25, r * 0.14, -0.6, 0, TAU); ctx.fill();
  ctx.restore();
}

// Всплывающие фоновые пузыри
export class Ambient {
  constructor(n = 20) {
    this.b = [];
    for (let i = 0; i < n; i++) this.b.push(this.mk(true));
  }
  mk(init) {
    return { x: rand(W), y: init ? rand(H) : H + rand(60), r: rand(5, 28), vy: rand(10, 34), ph: rand(TAU), a: rand(0.18, 0.45) };
  }
  update(dt) {
    for (const b of this.b) {
      b.y -= b.vy * dt;
      b.ph += dt;
      if (b.y < -50) Object.assign(b, this.mk(false));
    }
  }
  draw(ctx) {
    for (const b of this.b) bubble(ctx, b.x + Math.sin(b.ph) * 14, b.y, b.r, b.a);
  }
}

export const THEMES = {
  day: { top: '#2fb4f5', mid: '#8bdcff', bot: '#eafcff', h1: '#9be964', h2: '#43b955' },
  warm: { top: '#4cbdf2', mid: '#ffe2a8', bot: '#fff7e0', h1: '#b9ea6a', h2: '#5cc04c' },
  pink: { top: '#6cc3f7', mid: '#ffcfe9', bot: '#fff1f8', h1: '#a8ec86', h2: '#58c46f' },
  mint: { top: '#2fc8e8', mid: '#9bf0df', bot: '#effffb', h1: '#8be86f', h2: '#38b86a' },
};

function cloud(ctx, x, y, s) {
  ctx.save();
  ctx.globalAlpha = 0.82;
  ctx.fillStyle = '#fff';
  const parts = [[0, 0, 40], [40, -14, 34], [80, 2, 38], [-34, 6, 28], [116, 10, 26]];
  for (const [dx, dy, r] of parts) {
    ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function hill(ctx, y, amp, ph, c1, c2) {
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, y);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, y + Math.sin(x * 0.004 + ph) * amp + Math.sin(x * 0.011 + ph * 2) * amp * 0.4);
  ctx.lineTo(W, H);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, y - amp, 0, H);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fill();
}

export function drawSky(ctx, t, th = THEMES.day) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, th.top);
  g.addColorStop(0.5, th.mid);
  g.addColorStop(1, th.bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const sg = ctx.createRadialGradient(170, 100, 0, 170, 100, 480);
  sg.addColorStop(0, 'rgba(255,255,255,.95)');
  sg.addColorStop(0.22, 'rgba(255,255,225,.5)');
  sg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, W, H);
  // лучи солнца
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 7; i++) {
    const a = 0.22 + i * 0.17 + Math.sin(t * 0.2 + i) * 0.03;
    ctx.beginPath();
    ctx.moveTo(170, 100);
    ctx.lineTo(170 + Math.cos(a) * 1500, 100 + Math.sin(a) * 1500);
    ctx.lineTo(170 + Math.cos(a + 0.05) * 1500, 100 + Math.sin(a + 0.05) * 1500);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  for (let i = 0; i < 5; i++) {
    const cx = ((t * 7 * (0.6 + i * 0.2) + i * 330) % (W + 420)) - 220;
    cloud(ctx, cx, 190 + i * 36, 0.8 + i * 0.12);
  }
  hill(ctx, 440, 34, 1, th.h1, th.h2);
  hill(ctx, 520, 26, 3.2, th.h2, shade(th.h2, -0.25));
  // блики линзы
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const k = 0.25 + i * 0.22;
    bubble(ctx, 170 + (W * 0.6) * k, 100 + 280 * k, 16 + i * 8, 0.18);
  }
  ctx.restore();
}
