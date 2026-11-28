// Отрисовка еды: слои бургера, картошка, выпечка, напитки.
// Все функции рисуют относительно «пола»: x — центр, y — нижняя точка.
import { INGR, FLAVORS, FROSTINGS } from './menu.js';
import { rr, shade, TAU, clamp } from './aero.js';

export const LAYER_W = {
  bun_bottom: 150, patty: 136, cheese: 152, lettuce: 158, tomato: 128, onion: 118,
  pickle: 112, bacon: 140, ketchup: 104, mustard: 104, aeroSauce: 104, bun_top: 150,
};

function mix(stops, v) {
  v = clamp(v, stops[0][0], stops[stops.length - 1][0]);
  for (let i = 1; i < stops.length; i++) {
    if (v <= stops[i][0]) {
      const [a, ca] = stops[i - 1];
      const [b, cb] = stops[i];
      const t = (v - a) / (b - a || 1);
      return `rgb(${ca.map((c, k) => Math.round(c + (cb[k] - c) * t)).join(',')})`;
    }
  }
  return 'rgb(0,0,0)';
}
const COOK = [[0, [236, 140, 140]], [0.35, [208, 120, 100]], [0.62, [140, 80, 45]], [0.9, [98, 54, 32]], [1.1, [48, 30, 22]], [1.3, [24, 18, 16]]];
const FRY = [[0, [250, 236, 170]], [0.35, [246, 214, 110]], [0.65, [240, 176, 50]], [0.9, [190, 110, 35]], [1.2, [80, 45, 25]]];
const BAKE = [[0, [250, 232, 196]], [0.4, [240, 202, 134]], [0.65, [224, 162, 82]], [0.9, [152, 92, 46]], [1.2, [50, 30, 20]]];
export const cookColor = (v) => mix(COOK, v);
export const fryColor = (v) => mix(FRY, v);
export const bakeColor = (v) => mix(BAKE, v);

function wavyBand(ctx, w, h, a1, a2, k1, k2) {
  const n = 18;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const x = -w / 2 + (w * i) / n;
    const y = -h * 0.92 + Math.sin(i * k1) * h * a1;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  for (let i = n; i >= 0; i--) {
    const x = -w / 2 + (w * i) / n;
    ctx.lineTo(x, -h * 0.1 + Math.sin(i * k2) * h * a2);
  }
  ctx.closePath();
}

export function drawLayer(ctx, id, x, y, o = {}) {
  const s = o.scale || 1;
  const sq = o.sq || 0;
  const w = LAYER_W[id] * s * (1 + sq * 0.12);
  const h = INGR[id].h * s * (1 - sq * 0.25);
  const grad = (c1, c2) => {
    const g = ctx.createLinearGradient(0, -h, 0, 0);
    g.addColorStop(0, c1); g.addColorStop(1, c2);
    return g;
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  switch (id) {
    case 'bun_bottom':
      rr(ctx, -w / 2, -h, w, h, h * 0.5);
      ctx.fillStyle = grad('#f9cf86', '#d78a35'); ctx.fill();
      ctx.strokeStyle = 'rgba(120,60,10,.35)'; ctx.lineWidth = 1.5 * s; ctx.stroke();
      break;
    case 'bun_top': {
      ctx.beginPath();
      ctx.ellipse(0, 0, w / 2, h * 1.05, 0, Math.PI, TAU);
      ctx.closePath();
      const g = ctx.createRadialGradient(-w * 0.2, -h * 0.8, 2, 0, -h * 0.3, w * 0.6);
      g.addColorStop(0, '#ffdca0'); g.addColorStop(0.6, '#e9a24a'); g.addColorStop(1, '#c97a2c');
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(120,60,10,.35)'; ctx.lineWidth = 1.5 * s; ctx.stroke();
      ctx.fillStyle = '#fff3d0';
      for (const [ux, uy, ro] of [[-0.28, 0.55, 0.5], [-0.1, 0.8, -0.4], [0.12, 0.72, 0.6], [0.3, 0.5, -0.5], [-0.02, 0.4, 0.3], [0.2, 0.28, -0.2], [-0.22, 0.25, 0.7]]) {
        ctx.beginPath(); ctx.ellipse(ux * w, -uy * h, 3.4 * s, 1.9 * s, ro, 0, TAU); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,.5)';
      ctx.beginPath(); ctx.ellipse(-w * 0.2, -h * 0.72, w * 0.16, h * 0.17, -0.5, 0, TAU); ctx.fill();
      break;
    }
    case 'patty': {
      const c = cookColor(o.cook !== undefined ? o.cook : 0.62);
      rr(ctx, -w / 2, -h, w, h, h * 0.45);
      ctx.fillStyle = c; ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.5 * s; ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,.16)';
      for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.arc(-w * 0.42 + i * w * 0.077, -h * (0.3 + 0.4 * ((i * 7) % 3) / 2), 1.8 * s, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,.22)';
      rr(ctx, -w * 0.4, -h * 0.9, w * 0.8, h * 0.22, h * 0.1); ctx.fill();
      break;
    }
    case 'cheese': {
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 4, -h); ctx.lineTo(w / 2 - 4, -h); ctx.lineTo(w / 2 + 4, h * 0.6);
      ctx.lineTo(w / 2 - 20 * s, 0); ctx.lineTo(0, h * 0.8); ctx.lineTo(-w / 2 + 20 * s, 0); ctx.lineTo(-w / 2 - 4, h * 0.6);
      ctx.closePath();
      ctx.fillStyle = grad('#ffe760', '#ffc20f'); ctx.fill();
      ctx.strokeStyle = 'rgba(160,100,0,.4)'; ctx.lineWidth = 1.2 * s; ctx.stroke();
      break;
    }
    case 'lettuce':
      wavyBand(ctx, w, h, 0.25, 0.3, 1.7, 2.1);
      ctx.fillStyle = grad('#a6f06a', '#57bf2e'); ctx.fill();
      ctx.strokeStyle = '#3f9a22'; ctx.lineWidth = 1.3 * s; ctx.stroke();
      break;
    case 'bacon':
      wavyBand(ctx, w, h, 0.3, 0.3, 1.2, 1.5);
      ctx.fillStyle = grad('#f07a70', '#c23a36'); ctx.fill();
      ctx.strokeStyle = '#8f2420'; ctx.lineWidth = 1.2 * s; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,220,210,.7)'; ctx.lineWidth = 1.6 * s;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-w * 0.38 + i * w * 0.26, -h * 0.7); ctx.lineTo(-w * 0.26 + i * w * 0.26, -h * 0.3); ctx.stroke(); }
      break;
    case 'tomato':
      rr(ctx, -w / 2, -h, w, h, h * 0.45);
      ctx.fillStyle = grad('#ff8a78', '#e03a2c'); ctx.fill();
      ctx.strokeStyle = '#a8231a'; ctx.lineWidth = 1.2 * s; ctx.stroke();
      ctx.fillStyle = '#ffd9a0';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(-w * 0.32 + i * w * 0.16, -h * 0.5, 3.4 * s, 2 * s, 0, 0, TAU); ctx.fill(); }
      break;
    case 'onion':
      rr(ctx, -w / 2, -h, w, h, h * 0.5);
      ctx.fillStyle = grad('#fbf2ff', '#d4b4f5'); ctx.fill();
      ctx.strokeStyle = '#a77fd1'; ctx.lineWidth = 1.2 * s; ctx.stroke();
      break;
    case 'pickle':
      rr(ctx, -w / 2, -h, w, h, h * 0.5);
      ctx.fillStyle = grad('#b6e05a', '#6c9d27'); ctx.fill();
      ctx.strokeStyle = '#4f7a18'; ctx.lineWidth = 1.2 * s; ctx.stroke();
      ctx.fillStyle = '#4f7a18';
      for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-w * 0.36 + i * w * 0.12, -h * 0.5, 1.4 * s, 0, TAU); ctx.fill(); }
      break;
    default: { // соусы
      const col = INGR[id].color;
      ctx.beginPath();
      ctx.moveTo(-w / 2, 0);
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        ctx.lineTo(-w / 2 + w * t, -h * (0.55 + 0.45 * Math.sin(t * Math.PI * 5)));
      }
      ctx.lineTo(w / 2, 0);
      ctx.closePath();
      ctx.fillStyle = col; ctx.fill();
      ctx.beginPath(); ctx.ellipse(-w * 0.25, h * 0.35, 3 * s, 5 * s, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(w * 0.2, h * 0.3, 2.6 * s, 4 * s, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      ctx.beginPath(); ctx.ellipse(-w * 0.1, -h * 0.9, w * 0.08, h * 0.12, 0, 0, TAU); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawBurger(ctx, item, x, y, s = 1) {
  let yy = y;
  for (const id of item.layers) {
    drawLayer(ctx, id, x, yy, { cook: item.cook !== undefined ? item.cook : 0.62, scale: s });
    yy -= INGR[id].h * s;
  }
  return y - yy;
}

export function drawFries(ctx, it, x, y, s = 1) {
  const w = 96 * s;
  const h = 64 * s;
  const cook = it.cook !== undefined ? it.cook : 0.65;
  const n = clamp(Math.round((it.amount !== undefined ? it.amount : 30) / 3), 5, 14);
  ctx.save();
  ctx.translate(x, y);
  // задняя стенка
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h); ctx.lineTo(w / 2, -h); ctx.lineTo(w * 0.4, 0); ctx.lineTo(-w * 0.4, 0); ctx.closePath();
  ctx.fillStyle = '#1b8fc9'; ctx.fill();
  // палочки
  for (let i = 0; i < n; i++) {
    const bx = -w * 0.4 + (i / (n - 1)) * w * 0.8;
    const len = h * 0.55 + (i % 3) * 7 * s;
    ctx.save();
    ctx.translate(bx, -h * 0.8);
    ctx.rotate(((i % 5) - 2) * 0.07);
    rr(ctx, -4.5 * s, -len, 9 * s, len + 6 * s, 3 * s);
    ctx.fillStyle = fryColor(cook); ctx.fill();
    ctx.strokeStyle = 'rgba(120,70,10,.45)'; ctx.lineWidth = 1; ctx.stroke();
    if (it.salted) {
      ctx.fillStyle = 'rgba(255,255,255,.95)';
      ctx.fillRect(-2 * s, -len + 3 * s, 1.6 * s, 1.6 * s);
      ctx.fillRect(1.5 * s, -len * 0.6, 1.6 * s, 1.6 * s);
    }
    ctx.restore();
  }
  // передняя стенка
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, -h * 0.62); ctx.lineTo(w * 0.5, -h * 0.62); ctx.lineTo(w * 0.4, 0); ctx.lineTo(-w * 0.4, 0); ctx.closePath();
  const g = ctx.createLinearGradient(0, -h * 0.62, 0, 0);
  g.addColorStop(0, '#53d4ff'); g.addColorStop(1, '#1a9ad8');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2 * s; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.moveTo(-w * 0.36, -h * 0.28); ctx.bezierCurveTo(-w * 0.1, -h * 0.5, w * 0.1, -h * 0.05, w * 0.36, -h * 0.3); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath(); ctx.ellipse(-w * 0.2, -h * 0.52, w * 0.2, h * 0.06, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

export function drawPastry(ctx, it, x, y, s = 1) {
  const body = bakeColor(it.bake !== undefined ? it.bake : 0.62);
  const frost = it.frosting ? FROSTINGS[it.frosting].color : null;
  const fp = it.frostP !== undefined ? it.frostP : 1;
  let dots = it.dots;
  if (!dots && it.sprinkles) {
    dots = [];
    for (let i = 0; i < 11; i++) {
      dots.push({ dx: Math.cos(i * 2.1) * (it.kind === 'donut' ? 30 : 24), dy: (it.kind === 'donut' ? -22 : -50) + Math.sin(i * 3.1) * 8, a: i, col: ['#ff5a8a', '#ffe14a', '#3ec6ff', '#7ed957', '#fff'][i % 5] });
    }
  }
  ctx.save();
  ctx.translate(x, y);
  if (it.kind === 'muffin') {
    ctx.beginPath();
    ctx.ellipse(0, -34 * s, 40 * s, 30 * s, 0, Math.PI, TAU);
    ctx.closePath();
    ctx.fillStyle = body; ctx.fill();
    ctx.strokeStyle = 'rgba(90,50,10,.35)'; ctx.lineWidth = 1.5; ctx.stroke();
    if (frost && fp > 0) {
      ctx.beginPath();
      ctx.ellipse(0, -40 * s, 37 * s, 22 * s * fp, 0, Math.PI, TAU);
      for (let i = 3; i >= -3; i--) ctx.arc(i * 10.5 * s, -40 * s, 6.5 * s, 0, Math.PI);
      ctx.closePath();
      ctx.fillStyle = frost; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.5)';
      ctx.beginPath(); ctx.ellipse(-14 * s, -56 * s, 9 * s, 4 * s, -0.5, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      ctx.beginPath(); ctx.ellipse(-14 * s, -58 * s, 10 * s, 5 * s, -0.5, 0, TAU); ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(-37 * s, -38 * s); ctx.lineTo(37 * s, -38 * s); ctx.lineTo(28 * s, 0); ctx.lineTo(-28 * s, 0); ctx.closePath();
    const g = ctx.createLinearGradient(-37 * s, 0, 37 * s, 0);
    g.addColorStop(0, '#5fd2f7'); g.addColorStop(0.5, '#c9f3ff'); g.addColorStop(1, '#3db4e6');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.5;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 12 * s, -38 * s); ctx.lineTo(i * 9 * s, 0); ctx.stroke(); }
  } else {
    const c = -20 * s;
    ctx.beginPath(); ctx.ellipse(0, c + 9 * s, 46 * s, 25 * s, 0, 0, TAU);
    ctx.fillStyle = shade('#c98a46', -0.1); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, c, 46 * s, 25 * s, 0, 0, TAU);
    ctx.ellipse(0, c, 15 * s, 8 * s, 0, 0, TAU);
    ctx.fillStyle = body; ctx.fill('evenodd');
    ctx.strokeStyle = 'rgba(90,50,10,.35)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = 'rgba(70,35,10,.5)';
    ctx.beginPath(); ctx.ellipse(0, c + 2 * s, 14 * s, 7 * s, 0, 0, TAU); ctx.fill();
    if (frost && fp > 0) {
      ctx.beginPath();
      for (let k = 0; k <= 36; k++) {
        const a = (k / 36) * TAU;
        const wob = 1 + 0.05 * Math.sin(a * 7);
        const px = Math.cos(a) * 40 * s * fp * wob;
        const py = c - 1 * s + Math.sin(a) * 21 * s * fp * wob;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.ellipse(0, c, 17 * s, 9 * s, 0, 0, TAU);
      ctx.fillStyle = frost; ctx.fill('evenodd');
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    ctx.beginPath(); ctx.ellipse(-22 * s, c - 9 * s, 11 * s, 4 * s, -0.4, 0, TAU); ctx.fill();
  }
  if (dots) {
    for (const d of dots) {
      ctx.save();
      ctx.translate(d.dx * s, d.dy * s);
      ctx.rotate(d.a);
      ctx.fillStyle = d.col;
      rr(ctx, -3.5 * s, -1.2 * s, 7 * s, 2.4 * s, 1.2 * s);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

export const cupGeom = (s) => ({ topW: 58 * s, botW: 42 * s, H: 84 * s });

export function drawDrink(ctx, it, x, y, s = 1) {
  const { topW, botW, H } = cupGeom(s);
  const fill = it.fill !== undefined ? it.fill : 0.85;
  const col = FLAVORS[it.flavor] ? FLAVORS[it.flavor].color : '#7a3b1e';
  const ice = typeof it.ice === 'number' ? it.ice : (it.ice ? 3 : 0);
  ctx.save();
  ctx.translate(x, y);
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(-topW / 2, -H); ctx.lineTo(topW / 2, -H); ctx.lineTo(botW / 2, 0); ctx.lineTo(-botW / 2, 0); ctx.closePath();
  };
  ctx.save();
  path(); ctx.clip();
  const g = ctx.createLinearGradient(-topW / 2, 0, topW / 2, 0);
  g.addColorStop(0, shade(col, 0.25)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, -0.2));
  ctx.fillStyle = g;
  ctx.fillRect(-topW, -H * fill, topW * 2, H * fill + 2);
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath(); ctx.ellipse(0, -H * fill, topW * 0.45, 3 * s, 0, 0, TAU); ctx.fill();
  for (let i = 0; i < Math.min(ice, 5); i++) {
    ctx.save();
    ctx.translate(-topW * 0.25 + (i % 3) * topW * 0.25, -H * fill + 6 * s + (i % 2) * 8 * s);
    ctx.rotate(0.3 * (i - 2));
    ctx.fillStyle = 'rgba(230,250,255,.7)';
    ctx.strokeStyle = 'rgba(255,255,255,.95)';
    rr(ctx, -6 * s, -6 * s, 12 * s, 12 * s, 3 * s); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  path();
  ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2 * s; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  ctx.beginPath();
  ctx.moveTo(-topW * 0.4, -H * 0.9); ctx.lineTo(-topW * 0.28, -H * 0.9); ctx.lineTo(-botW * 0.26, -H * 0.1); ctx.lineTo(-botW * 0.38, -H * 0.1);
  ctx.closePath(); ctx.fill();
  if (it.lid) {
    ctx.strokeStyle = '#ff5a8a'; ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(topW * 0.08, -H * 0.5); ctx.lineTo(topW * 0.3, -H - 26 * s); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.6 * s;
    ctx.beginPath(); ctx.moveTo(topW * 0.1, -H * 0.5); ctx.lineTo(topW * 0.31, -H - 26 * s); ctx.stroke();
    rr(ctx, -topW / 2 - 4 * s, -H - 8 * s, topW + 8 * s, 10 * s, 5 * s);
    ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fill();
    ctx.strokeStyle = 'rgba(120,200,235,.9)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  ctx.restore();
}

export function drawItem(ctx, it, x, y, s = 1) {
  switch (it.type) {
    case 'burger': return drawBurger(ctx, it, x, y, s);
    case 'fries': return drawFries(ctx, it, x, y, s);
    case 'pastry': return drawPastry(ctx, it, x, y, s);
    case 'drink': return drawDrink(ctx, { lid: true, ...it }, x, y, s);
    default: return 0;
  }
}
