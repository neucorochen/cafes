import { Station, inRect } from './station.js';
import { sfx } from './audio.js';
import { glass, txt, tile, gauge, TAU, rand } from './aero.js';
import { cookColor, drawLayer } from './items.js';

const RATE = 0.07; // скорость прожарки нижней стороны в секунду
const BIN = { x: 1030, y: 362, w: 216, h: 54 };
const PLATE = { x: 834, y: 440, w: 172, h: 150 };
const TRASH = { x: 834, y: 296, w: 172, h: 108 };

export class Grill extends Station {
  constructor(day) {
    super(day);
    this.name = 'Гриль';
    this.theme = 'warm';
    this.hintType = 'burger';
    this.slots = new Array(6).fill(null);
    this.drag = null;
    this.sizzleT = 0;
    this.fxT = 0;
  }

  get n() { return this.s.save.unlocked.includes('up:grill') ? 6 : 4; }
  pos(i) { return { x: 200 + (i % 3) * 250, y: 380 + Math.floor(i / 3) * 140 }; }
  avg(p) { return (p.cook[0] + p.cook[1]) / 2; }

  badge() {
    let n = 0;
    for (const p of this.slots) if (p && !p.held && this.avg(p) >= 0.5 && this.avg(p) <= 0.85) n++;
    return n;
  }

  slotAt(x, y) {
    for (let i = 0; i < this.n; i++) {
      const p = this.pos(i);
      const d = ((x - p.x) / 72) ** 2 + ((y - p.y) / 52) ** 2;
      if (d < 1 && this.slots[i]) return i;
    }
    return -1;
  }

  addPatty() {
    const i = this.slots.slice(0, this.n).findIndex((p) => !p);
    if (i < 0) { this.say('Гриль занят!'); sfx.bad(); return; }
    this.slots[i] = { cook: [0, 0], bottom: 0, flip: 0, dy: -260, dv: 0, held: false };
    sfx.pop();
  }

  update(dt) {
    let any = false;
    this.fxT -= dt;
    for (let i = 0; i < this.n; i++) {
      const p = this.slots[i];
      if (!p) continue;
      any = true;
      if (p.dy < 0 || p.dv) {
        p.dv += 2600 * dt;
        p.dy += p.dv * dt;
        if (p.dy >= 0) {
          p.dy = 0;
          if (p.dv > 240) { p.dv = -p.dv * 0.3; sfx.thud(); this.emit('splash', this.pos(i).x, this.pos(i).y, '#ffd9a0', 5); } else p.dv = 0;
        }
      }
      if (p.flip > 0) {
        p.flip += dt / 0.55;
        if (p.flip >= 1) { p.flip = 0; p.bottom ^= 1; sfx.sizzle(); }
      } else if (p.dy === 0 && !p.held) {
        p.cook[p.bottom] += RATE * dt;
        p.cook[p.bottom ^ 1] += RATE * 0.1 * dt;
      }
      if (this.fxT <= 0 && !p.held && this.active) {
        const q = this.pos(i);
        if (p.cook[p.bottom] > 1) this.fx.steam(q.x + rand(-20, 20), q.y - 10, '60,60,60', 14);
        else if (p.cook[p.bottom] > 0.05) this.fx.steam(q.x + rand(-20, 20), q.y - 10, '255,255,255', 9);
      }
    }
    if (this.fxT <= 0) this.fxT = 0.18;
    this.sizzleT -= dt;
    if (any && this.sizzleT <= 0 && this.active) { sfx.sizzle(); this.sizzleT = 1.4; }
  }

  onDown(x, y) {
    if (inRect(x, y, BIN)) { this.addPatty(); return; }
    const i = this.slotAt(x, y);
    if (i >= 0) {
      const p = this.slots[i];
      if (p.dy !== 0 || p.flip > 0) return;
      this.drag = { i, sx: x, sy: y, moved: false };
    }
  }

  onMove(x, y) {
    if (this.drag && !this.drag.moved && Math.hypot(x - this.drag.sx, y - this.drag.sy) > 10) {
      this.drag.moved = true;
      this.slots[this.drag.i].held = true;
    }
  }

  onUp(x, y) {
    const d = this.drag;
    this.drag = null;
    if (!d) return;
    const p = this.slots[d.i];
    if (!p) return;
    p.held = false;
    if (!d.moved) { p.flip = 0.001; sfx.flip(); return; }
    if (inRect(x, y, PLATE)) {
      if (this.s.kitchen.patties.length >= 6) { this.say('Тарелка полная!'); return; }
      const avg = this.avg(p);
      this.s.kitchen.patties.push({ cook: avg, uneven: Math.abs(p.cook[0] - p.cook[1]) });
      this.slots[d.i] = null;
      sfx.pop();
      this.emit('sparkle', PLATE.x + PLATE.w / 2, PLATE.y + 40, 8);
    } else if (inRect(x, y, TRASH)) {
      this.slots[d.i] = null;
      sfx.whoosh();
      this.emit('splash', x, y, '#8a8a8a', 8);
    }
  }

  drawPatty(ctx, p, x, y, scale = 1) {
    let lift = 0;
    let sy = 1;
    let top = p.bottom ^ 1;
    if (p.flip > 0) {
      lift = Math.sin(p.flip * Math.PI) * 110;
      sy = Math.cos(p.flip * Math.PI);
      top = p.flip < 0.5 ? p.bottom ^ 1 : p.bottom;
    }
    const avg = this.avg(p);
    ctx.save();
    ctx.translate(x, y + p.dy - lift);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.beginPath(); ctx.ellipse(0, 14 + lift * 0.7, 60 * (1 - lift / 300), 20 * (1 - lift / 300), 0, 0, TAU); ctx.fill();
    ctx.scale(1, Math.max(0.14, Math.abs(sy)));
    ctx.fillStyle = cookColor(avg * 0.85);
    ctx.beginPath(); ctx.ellipse(0, 9, 62, 25, 0, 0, TAU); ctx.fill();
    ctx.fillRect(-62, 0, 124, 9);
    ctx.fillStyle = cookColor(avg * 0.85);
    ctx.beginPath(); ctx.ellipse(0, 9, 62, 25, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = cookColor(p.cook[top]);
    ctx.beginPath(); ctx.ellipse(0, 0, 62, 25, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,.15)';
    for (let k = 0; k < 14; k++) { ctx.beginPath(); ctx.arc(Math.cos(k * 2.3) * 40, Math.sin(k * 1.7) * 14, 2.4, 0, TAU); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.3)';
    ctx.beginPath(); ctx.ellipse(-20, -8, 22, 5, -0.3, 0, TAU); ctx.fill();
    ctx.restore();
  }

  draw(ctx) {
    this.bg(ctx);
    glass(ctx, 90, 280, 730, 316, 28, { tint: '#9bb3c2', alpha: 0.7 });
    ctx.save();
    ctx.strokeStyle = 'rgba(30,50,70,.2)'; ctx.lineWidth = 3;
    for (let i = 0; i < 22; i++) { ctx.beginPath(); ctx.moveTo(112 + i * 32, 298); ctx.lineTo(112 + i * 32, 578); ctx.stroke(); }
    ctx.restore();
    for (let i = 0; i < 6; i++) {
      const q = this.pos(i);
      if (i >= this.n) {
        ctx.fillStyle = 'rgba(255,255,255,.18)';
        ctx.beginPath(); ctx.ellipse(q.x, q.y + 6, 70, 28, 0, 0, TAU); ctx.fill();
        txt(ctx, 'улучшение', q.x, q.y + 6, { size: 13, color: '#5c7a8a', weight: '700' });
        continue;
      }
      const p = this.slots[i];
      const g = ctx.createRadialGradient(q.x, q.y + 6, 4, q.x, q.y + 6, 80);
      g.addColorStop(0, p ? 'rgba(255,150,60,.55)' : 'rgba(255,255,255,.3)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(q.x, q.y + 6, 84, 36, 0, 0, TAU); ctx.fill();
    }
    for (let i = 0; i < this.n; i++) {
      const p = this.slots[i];
      if (!p) continue;
      const q = this.pos(i);
      if (this.drag && this.drag.moved && this.drag.i === i) continue;
      this.drawPatty(ctx, p, q.x, q.y);
      gauge(ctx, q.x - 22, q.y - 68, 13, p.cook[p.bottom]);
      gauge(ctx, q.x + 22, q.y - 68, 13, p.cook[p.bottom ^ 1]);
    }
    txt(ctx, 'Левый круг — жарящаяся сторона, правый — верхняя. Клик — перевернуть, тащи на тарелку.', 455, 586, { size: 13, color: '#27506a', weight: '700' });

    // тарелка с готовыми котлетами
    glass(ctx, PLATE.x, PLATE.y, PLATE.w, PLATE.h, 22, { tint: '#ffffff', alpha: 0.55 });
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.beginPath(); ctx.ellipse(PLATE.x + PLATE.w / 2, PLATE.y + 108, 70, 22, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(0,120,170,.35)'; ctx.lineWidth = 2; ctx.stroke();
    const ps = this.s.kitchen.patties;
    ps.forEach((c, k) => drawLayer(ctx, 'patty', PLATE.x + PLATE.w / 2, PLATE.y + 108 - k * 11, { cook: c.cook, scale: 0.7 }));
    txt(ctx, `Готовые: ${ps.length}/6`, PLATE.x + PLATE.w / 2, PLATE.y + 18, { size: 14, weight: '800' });
    // корзина
    glass(ctx, TRASH.x, TRASH.y, TRASH.w, TRASH.h, 22, { tint: '#ffd0d0', alpha: 0.45 });
    txt(ctx, 'Корзина', TRASH.x + TRASH.w / 2, TRASH.y + TRASH.h / 2, { size: 16, weight: '800', color: '#8a3030' });

    // боковая панель
    tile(ctx, BIN.x, BIN.y, BIN.w, BIN.h, 'Сырая котлета', {
      hover: inRect(this.mx, this.my, BIN),
      icon: (c, x, y) => drawLayer(c, 'patty', x, y - 10, { cook: 0, scale: 0.34 }),
      size: 16,
    });
    txt(ctx, 'Кладём на гриль, ждём зелёную зону,', 1138, 438, { size: 13, color: '#27506a', weight: '600' });
    txt(ctx, 'переворачиваем и несём на тарелку.', 1138, 456, { size: 13, color: '#27506a', weight: '600' });
    txt(ctx, 'Красная зона — подгорело!', 1138, 480, { size: 13, color: '#c0392b', weight: '700' });

    if (this.drag && this.drag.moved) {
      const p = this.slots[this.drag.i];
      if (p) this.drawPatty(ctx, { ...p, dy: 0, flip: 0 }, this.mx, this.my, 1.1);
    }
  }
}
