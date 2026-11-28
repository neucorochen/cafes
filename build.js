import { Station, inRect } from './station.js';
import { sfx } from './audio.js';
import { glass, txt, tile, glossButton, TAU, rand, clamp } from './aero.js';
import { drawLayer, LAYER_W } from './items.js';
import { INGR, EXTRA_ORDER } from './menu.js';
import { availIngredients } from './orders.js';

const CX = 430; // центр тарелки
const BASE = 566; // верх тарелки
const DONE = { x: CX + 120, y: 520, w: 150, h: 46 };
const RESET = { x: CX - 270, y: 520, w: 120, h: 40 };

export class Build extends Station {
  constructor(day) {
    super(day);
    this.name = 'Сборка';
    this.theme = 'day';
    this.hintType = 'burger';
    this.stack = []; // {id,h,dx,sq,sv,cook}
    this.falling = [];
    this.debris = [];
    this.sway = 0;
    this.swayV = 0;
    this.drag = null;
  }

  bins() {
    const save = this.s.save;
    const ids = ['bun_bottom', 'patty', ...EXTRA_ORDER.filter((id) => availIngredients(save).includes(id)), 'bun_top'];
    return ids.map((id, i) => ({ id, x: 1030 + (i % 2) * 118, y: 358 + Math.floor(i / 2) * 46, w: 110, h: 40 }));
  }

  stackTop() { return BASE - this.stack.reduce((a, L) => a + INGR[L.id].h * (1 - L.sq * 0.25), 0); }
  get topId() { return this.stack.length ? this.stack[this.stack.length - 1].id : null; }
  get complete() { return this.topId === 'bun_top'; }

  spawnFall(id, x, y, cook) {
    this.falling.push({ id, x, y, vy: 0, vx: 0, angle: rand(-0.15, 0.15), av: rand(-1.2, 1.2), cook });
    sfx.whoosh();
  }

  update(dt) {
    // качание стопки
    this.swayV += (-this.sway * 70 - this.swayV * 5) * dt;
    this.sway += this.swayV * dt;
    for (const L of this.stack) {
      L.sv += (-L.sq * 260 - L.sv * 14) * dt;
      L.sq += L.sv * dt;
    }
    const topY = this.stackTop();
    for (const f of this.falling) {
      f.vy += 2400 * dt;
      f.y += f.vy * dt;
      f.x += f.vx * dt;
      f.angle += f.av * dt;
      f.av *= 1 - 3 * dt;
      f.angle *= 1 - 6 * dt; // выравнивается при падении
      if (!f.dead && !f.miss && f.y >= topY && f.y - f.vy * dt < topY + 8) {
        const dx = f.x - CX;
        const topDx = this.stack.length ? this.stack[this.stack.length - 1].dx : 0;
        if (Math.abs(dx - topDx) <= 66) {
          this.land(f, clamp(dx, -48, 48));
          f.dead = true;
        } else {
          f.miss = true; // промахнулся: падает мимо
          f.vx = (dx - topDx) * 2.2;
          f.av = (dx - topDx) * 0.03;
        }
      }
      if (f.miss && f.y > 700) f.dead = true;
    }
    this.falling = this.falling.filter((f) => !f.dead);
    for (const d of this.debris) {
      d.vy += 1800 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.a += d.av * dt;
    }
    this.debris = this.debris.filter((d) => d.y < 800);
  }

  land(f, dx) {
    const L = { id: f.id, h: INGR[f.id].h, dx, sq: 0.9, sv: 0, cook: f.cook };
    this.stack.push(L);
    this.swayV += rand(-0.6, 0.6) + dx * 0.004;
    sfx.thud();
    const y = this.stackTop();
    this.emit('sparkle', CX + dx, y, 3, '#ffffff');
    if (this.complete) this.emit('sparkle', CX, y - 20, 12);
  }

  onDown(x, y) {
    if (this.complete && inRect(x, y, DONE)) { this.finish(); return; }
    if (this.stack.length && inRect(x, y, RESET)) { this.clear(); return; }
    for (const b of this.bins()) {
      if (!inRect(x, y, b)) continue;
      let cook;
      if (b.id === 'patty') {
        const p = this.s.kitchen.patties.shift();
        if (!p) { this.say('Нет готовых котлет — пожарь на гриле!'); sfx.bad(); return; }
        cook = p.cook;
        this.uneven = p.uneven;
      }
      this.drag = { id: b.id, sx: x, sy: y, cook, moved: false };
      return;
    }
  }

  onMove(x, y) {
    if (this.drag && !this.drag.moved && Math.hypot(x - this.drag.sx, y - this.drag.sy) > 8) this.drag.moved = true;
  }

  onUp(x, y) {
    const d = this.drag;
    this.drag = null;
    if (!d) return;
    if (d.moved && x < 1015) {
      this.spawnFall(d.id, x, Math.min(y, this.stackTop() - 30), d.cook);
    } else {
      this.spawnFall(d.id, CX + rand(-14, 14), 220, d.cook);
    }
  }

  clear() {
    let y = BASE;
    for (const L of this.stack) {
      this.debris.push({ id: L.id, x: CX + L.dx, y, vx: rand(-200, 200), vy: -rand(100, 400), a: 0, av: rand(-5, 5), cook: L.cook });
      y -= INGR[L.id].h;
    }
    this.stack = [];
    sfx.whoosh();
  }

  finish() {
    const layers = this.stack.map((L) => L.id);
    const cooks = this.stack.filter((L) => L.id === 'patty').map((L) => L.cook);
    const cook = cooks.length ? cooks.reduce((a, b) => a + b, 0) / cooks.length : 0;
    const item = { type: 'burger', layers, cook, uneven: this.uneven || 0 };
    if (!this.s.addTray(item)) { this.say('Поднос полон — отдай заказы!'); sfx.bad(); return; }
    this.emit('sparkle', CX, this.stackTop() - 20, 20);
    this.stack = [];
    sfx.ding();
  }

  draw(ctx) {
    this.bg(ctx);
    // стеклянная столешница
    glass(ctx, 60, 560, 760, 70, 24, { tint: '#d8f6ff', alpha: 0.7 });
    // тарелка
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.ellipse(CX, BASE + 6, 130, 18, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(0,140,200,.5)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(0,120,180,.12)';
    ctx.beginPath(); ctx.ellipse(CX, BASE + 6, 90, 11, 0, 0, TAU); ctx.fill();

    // прицельная линия при перетаскивании
    if (this.drag && this.drag.moved) {
      ctx.save();
      ctx.setLineDash([6, 8]);
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(this.mx, this.my + 10); ctx.lineTo(this.mx, this.stackTop()); ctx.stroke();
      ctx.restore();
    }

    // стопка
    let y = BASE;
    for (const L of this.stack) {
      const above = BASE - y;
      ctx.save();
      ctx.translate(CX + L.dx + this.sway * above, y);
      ctx.rotate(this.sway * 0.5);
      drawLayer(ctx, L.id, 0, 0, { cook: L.cook, sq: L.sq });
      ctx.restore();
      y -= INGR[L.id].h * (1 - L.sq * 0.25);
    }
    for (const f of this.falling) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.angle);
      drawLayer(ctx, f.id, 0, 0, { cook: f.cook });
      ctx.restore();
    }
    for (const d of this.debris) {
      ctx.save();
      ctx.translate(d.x, d.y); ctx.rotate(d.a);
      drawLayer(ctx, d.id, 0, 0, { cook: d.cook });
      ctx.restore();
    }

    if (this.drag && this.drag.moved) {
      ctx.save();
      ctx.globalAlpha = 0.92;
      drawLayer(ctx, this.drag.id, this.mx, this.my, { cook: this.drag.cook });
      ctx.restore();
    }

    // кнопки
    if (this.complete) glossButton(ctx, DONE.x, DONE.y, DONE.w, DONE.h, 'Готово!', { color: '#4cd964', hover: inRect(this.mx, this.my, DONE) });
    if (this.stack.length) glossButton(ctx, RESET.x, RESET.y, RESET.w, RESET.h, 'Сбросить', { color: '#ff7a8a', size: 16, hover: inRect(this.mx, this.my, RESET) });
    if (!this.stack.length && !this.falling.length) {
      txt(ctx, 'Тащи ингредиенты справа на тарелку (или просто кликай)', CX, 330, { size: 16, color: '#27506a', weight: '700' });
      txt(ctx, 'Начни с нижней булочки, закончи верхней', CX, 354, { size: 14, color: '#27506a', weight: '600' });
    }

    // плитки
    for (const b of this.bins()) {
      const isPatty = b.id === 'patty';
      const n = this.s.kitchen.patties.length;
      tile(ctx, b.x, b.y, b.w, b.h, isPatty ? 'Котлета' : INGR[b.id].name.replace('Нижняя ', 'Низ ').replace('Верхняя ', 'Верх '), {
        hover: inRect(this.mx, this.my, b),
        size: 13,
        badge: isPatty ? n : undefined,
        disabled: isPatty && n === 0,
        icon: (c, x, yy) => drawLayer(c, b.id, x, yy - 8, { cook: 0.62, scale: Math.min(0.3, 38 / LAYER_W[b.id]) }),
      });
    }
  }
}
