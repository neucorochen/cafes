// Оригинальные «глянцевые» посетители — разноцветные блестящие капельки с аксессуарами.
import { TAU, clamp, bubble } from './aero.js';

const NAMES = ['Бубли', 'Мята', 'Лимми', 'Аква', 'Пиппо', 'Зефир', 'Нектар', 'Киви', 'Лаймик', 'Блик', 'Дымка', 'Слива', 'Джем', 'Кокос', 'Ляля', 'Тучка'];
const HUES = [195, 135, 52, 330, 268, 22, 170, 350];

export function makeCustomer(id, slot, tx, order, patienceMult, day) {
  const fromLeft = slot !== 2;
  const patience = Math.max(30, (35 + 22 * order.length) * patienceMult - day * 1.2);
  return {
    id, slot, tx, y: 572, x: fromLeft ? -140 : 1420,
    name: NAMES[Math.floor(Math.random() * NAMES.length)],
    hue: HUES[Math.floor(Math.random() * HUES.length)],
    hat: Math.floor(Math.random() * 4),
    phase: Math.random() * 6,
    state: 'arriving', order, received: [],
    patience, max: patience, t: 0, squash: 0, sv: 0, dir: fromLeft ? -1 : 1, exitMood: 0.5,
  };
}

export function drawCustomer(ctx, c, t, mx, my) {
  const mood = c.state === 'leaving' ? c.exitMood : clamp(c.patience / c.max);
  const bob = Math.sin(t * 2 + c.phase) * 3;
  const shake = c.state !== 'leaving' && mood < 0.2 ? Math.sin(t * 50) * 2.5 : 0;
  ctx.save();
  ctx.translate(c.x + shake, c.y);
  ctx.scale(1 + c.squash * 0.4, 1 - c.squash * 0.4);
  const hue = c.hue;
  // тень
  ctx.fillStyle = 'rgba(0,60,90,.2)';
  ctx.beginPath(); ctx.ellipse(0, 2, 62, 10, 0, 0, TAU); ctx.fill();
  // тело
  const g = ctx.createRadialGradient(-26, -150 + bob, 10, 0, -100 + bob, 125);
  g.addColorStop(0, `hsl(${hue},95%,82%)`);
  g.addColorStop(0.55, `hsl(${hue},85%,58%)`);
  g.addColorStop(1, `hsl(${hue},80%,40%)`);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, -98 + bob * 0.5, 64, 100, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3; ctx.stroke();
  // светящийся животик
  const bg = ctx.createRadialGradient(0, -50, 4, 0, -50, 50);
  bg.addColorStop(0, 'rgba(255,255,255,.55)'); bg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.ellipse(0, -50, 50, 50, 0, 0, TAU); ctx.fill();
  // глянец
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  ctx.beginPath(); ctx.ellipse(-26, -152 + bob, 22, 38, -0.5, 0, TAU); ctx.fill();
  // руки
  ctx.fillStyle = `hsl(${hue},85%,55%)`;
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2;
  for (const sx of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(sx * 66, -62 + Math.sin(t * 3 + sx) * 3, 14, 24, sx * 0.35, 0, TAU); ctx.fill(); ctx.stroke();
  }
  // глаза
  const dx = clamp((mx - c.x) / 300, -1, 1) * 5;
  const dy = clamp((my - (c.y - 130)) / 300, -1, 1) * 4;
  const bl = c.t % 4.2 < 0.12 ? 0.15 : 1;
  for (const ex of [-24, 24]) {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(ex, -128 + bob, 15, 18 * bl, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(0,60,100,.35)'; ctx.lineWidth = 1.5; ctx.stroke();
    if (bl > 0.5) {
      ctx.fillStyle = '#0b3550';
      ctx.beginPath(); ctx.arc(ex + dx, -128 + bob + dy, 8, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(ex + dx - 3, -131 + bob + dy, 2.8, 0, TAU); ctx.fill();
    }
  }
  if (mood < 0.3) {
    ctx.strokeStyle = '#0b3550'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-38, -156 + bob); ctx.lineTo(-12, -148 + bob); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(38, -156 + bob); ctx.lineTo(12, -148 + bob); ctx.stroke();
  }
  // щёчки
  ctx.fillStyle = 'rgba(255,120,160,.45)';
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * 42, -102 + bob, 10, 6, 0, 0, TAU); ctx.fill(); }
  // рот
  ctx.strokeStyle = '#0b3550'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  if (mood > 0.6) {
    ctx.beginPath(); ctx.arc(0, -104 + bob, 18, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.closePath(); ctx.fillStyle = '#7a1f3d'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff7aa8';
    ctx.beginPath(); ctx.ellipse(0, -88 + bob, 8, 4, 0, 0, TAU); ctx.fill();
  } else if (mood > 0.3) {
    ctx.beginPath(); ctx.moveTo(-14, -96 + bob); ctx.quadraticCurveTo(0, -90 + bob, 14, -96 + bob); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(0, -78 + bob, 15, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
  }
  // аксессуары
  ctx.save();
  ctx.lineCap = 'round';
  if (c.hat === 0) {
    ctx.strokeStyle = '#3e9a2a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, -196 + bob); ctx.quadraticCurveTo(4, -214, 0, -224); ctx.stroke();
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#7ed957'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(sx * 16, -222 + bob, 18, 9, sx * -0.5, 0, TAU); ctx.fill(); ctx.stroke();
    }
  } else if (c.hat === 1) {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -196 + bob); ctx.lineTo(6, -228); ctx.stroke();
    bubble(ctx, 6, -238 + bob, 12, 0.5);
  } else if (c.hat === 2) {
    ctx.strokeStyle = '#2b6cb0'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(0, -128 + bob, 68, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    for (const sx of [-1, 1]) {
      const hg = ctx.createRadialGradient(sx * 68 - 3, -132 + bob, 2, sx * 68, -128 + bob, 18);
      hg.addColorStop(0, '#9fe8ff'); hg.addColorStop(1, '#1f84c8');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.ellipse(sx * 68, -128 + bob, 11, 20, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#ff6fae'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    for (const sx of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(0, -196 + bob); ctx.lineTo(sx * 30, -216 + bob); ctx.lineTo(sx * 30, -182 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(0, -197 + bob, 8, 0, TAU); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}
