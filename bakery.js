import { Station, inRect } from './station.js';
import { sfx } from './audio.js';
import { glass, txt, tile, gauge, glossButton, rr, TAU, rand } from './aero.js';
import { drawPastry, bakeColor } from './items.js';
import { FROSTINGS } from './menu.js';
import { has, availFrostings } from './orders.js';

const CX = 420;
const BASEY = 566;
const S = 2.2; // масштаб пирожного на столе
const RATE = 0.055;
const DONE = { x: 640, y: 466, w: 170, h: 46 };
const TRASH = { x: 640, y: 522, w: 170, h: 38 };
const COLORS = ['#ff5a8a', '#ffe14a', '#3ec6ff', '#7ed957', '#ffffff', '#ff9a3c'];

export class Bakery extends Station {
  constructor(day) {
    super(day);
    this.name = 'Пекарня';
    this.theme = 'pink';
    this.hintType = 'pastry';
    this.ovens = new Array(4).fill(null).map(() => ({ dough: null }));
    this.table = null;
    this.sprinkles = [];
    this.fxT = 0;
  }

  get n() { return has(this.s.save, 'up:oven') ? 4 : 3; }
  ovenRect(i) { return { x: 100 + i * 212, y: 172, w: 190, h: 156 }; }

  badge() {
    return this.ovens.slice(0, this.n).filter((o) => o.dough && o.dough.bake >= 0.5 && o.dough.bake <= 0.85).length;
  }

  tiles() {
    const fr = availFrostings(this.s.save);
    const out = [
      { k: 'dough:donut', label: 'Тесто: пончик', x: 1030, y: 362, w: 216, h: 40 },
      { k: 'dough:muffin', label: 'Тесто: маффин', x: 1030, y: 408, w: 216, h: 40 },
    ];
    fr.forEach((f, i) => out.push({ k: 'fro:' + f, label: FROSTINGS[f].name.replace(' глазурь', ''), x: 1030 + (i % 2) * 112, y: 456 + Math.floor(i / 2) * 44, w: 104, h: 38, color: FROSTINGS[f].color }));
    out.push({ k: 'sprinkles', label: 'Посыпка', x: 1030, y: 548, w: 216, h: 40 });
    return out;
  }

  update(dt) {
    this.fxT -= dt;
    for (let i = 0; i < this.n; i++) {
      const d = this.ovens[i].dough;
      if (!d) continue;
      d.bake += RATE * dt;
      if (this.fxT <= 0 && this.active) {
        const r = this.ovenRect(i);
        if (d.bake > 1) this.fx.steam(r.x + 95, r.y + 20, '50,50,50', 15);
        else this.fx.bubbles(r.x + 95, r.y + 40, 0);
      }
    }
    if (this.fxT <= 0) this.fxT = 0.2;
    if (this.table && this.table.frostP < 1) this.table.frostP = Math.min(1, this.table.frostP + dt * 2.2);
    // посыпка: простая баллистика с одним отскоком
    const t = this.table;
    for (const p of this.sprinkles) {
      p.vy += 1500 * dt;
      p.y += p.vy * dt;
      p.x += p.vx * dt;
      p.a += p.av * dt;
      if (!p.miss && p.y >= p.ty) {
        if (!p.bounced) { p.bounced = true; p.vy = -p.vy * 0.28; p.vx *= 0.3; p.y = p.ty; } else {
          p.dead = true;
          if (t && t.dots.length < 70) t.dots.push({ dx: (p.x - CX) / S, dy: (p.ty - BASEY) / S, a: p.a, col: p.col });
        }
      }
      if (p.y > 640) p.dead = true;
    }
    this.sprinkles = this.sprinkles.filter((p) => !p.dead);
  }

  onDown(x, y) {
    if (this.table && inRect(x, y, DONE)) { this.finish(); return; }
    if (this.table && inRect(x, y, TRASH)) { this.table = null; this.sprinkles = []; sfx.whoosh(); return; }
    for (let i = 0; i < this.n; i++) {
      const o = this.ovens[i];
      if (o.dough && inRect(x, y, this.ovenRect(i))) {
        if (this.table) { this.say('Стол занят — закончи пирожное'); sfx.bad(); return; }
        const d = o.dough;
        this.table = { type: 'pastry', kind: d.kind, bake: d.bake, frosting: null, frostP: 0, dots: [], sprinkles: false };
        o.dough = null;
        sfx.pop();
        this.emit('sparkle', CX, 500, 8);
        return;
      }
    }
    for (const b of this.tiles()) {
      if (!inRect(x, y, b)) continue;
      if (b.k.startsWith('dough:')) {
        const i = this.ovens.slice(0, this.n).findIndex((o) => !o.dough);
        if (i < 0) { this.say('Все духовки заняты!'); sfx.bad(); return; }
        this.ovens[i].dough = { kind: b.k.slice(6), bake: 0 };
        sfx.pop();
      } else if (!this.table) {
        this.say('Сначала достань выпечку из духовки'); sfx.bad();
      } else if (b.k.startsWith('fro:')) {
        this.table.frosting = b.k.slice(4);
        this.table.frostP = 0;
        sfx.splash();
        this.emit('splash', CX, 470, FROSTINGS[this.table.frosting].color, 10);
      } else if (b.k === 'sprinkles') {
        this.pourSprinkles();
      }
      return;
    }
  }

  pourSprinkles() {
    const t = this.table;
    const donut = t.kind === 'donut';
    const rx = donut ? 46 * S * 0.92 : 37 * S;
    const ry = donut ? 25 * S : 22 * S;
    const cy = donut ? BASEY - 20 * S : BASEY - 40 * S;
    for (let i = 0; i < 26; i++) {
      const x = CX + rand(-rx * 1.15, rx * 1.15);
      const u = (x - CX) / rx;
      const inside = Math.abs(u) < 1;
      const k = inside ? Math.sqrt(1 - u * u) : 0;
      const ty = donut ? cy + rand(-0.6, 0.6) * ry * k : cy - rand(0.15, 0.9) * ry * k;
      this.sprinkles.push({ x, y: 330 - rand(0, 120), vx: rand(-20, 20), vy: rand(0, 120), a: rand(0, TAU), av: rand(-8, 8), ty, miss: !inside, col: COLORS[Math.floor(Math.random() * COLORS.length)] });
    }
    sfx.fizz();
  }

  finish() {
    const t = this.table;
    if (!t) return;
    const item = { type: 'pastry', kind: t.kind, bake: t.bake, frosting: t.frosting, sprinkles: t.dots.length >= 8, dots: t.dots.slice(), frostP: 1 };
    if (!this.s.addTray(item)) { this.say('Поднос полон — отдай заказы!'); sfx.bad(); return; }
    this.emit('sparkle', CX, 480, 18);
    this.table = null;
    sfx.ding();
  }

  draw(ctx) {
    this.bg(ctx);
    for (let i = 0; i < 4; i++) {
      const r = this.ovenRect(i);
      if (i >= this.n) {
        glass(ctx, r.x, r.y, r.w, r.h, 22, { tint: '#d6dde1', alpha: 0.3, shadow: false });
        txt(ctx, 'улучшение', r.x + r.w / 2, r.y + r.h / 2, { size: 14, color: '#5c7a8a', weight: '700' });
        continue;
      }
      const o = this.ovens[i];
      glass(ctx, r.x, r.y, r.w, r.h, 22, { tint: '#e8f6fb', alpha: 0.7 });
      // окошко духовки
      const wx = r.x + 16;
      const wy = r.y + 16;
      ctx.save();
      rr(ctx, wx, wy, r.w - 32, r.h - 46, 16); ctx.clip();
      const hot = o.dough ? 1 : 0.25;
      const wg = ctx.createLinearGradient(0, wy, 0, wy + r.h - 46);
      wg.addColorStop(0, `rgba(255,${200 - hot * 50},90,${0.45 + hot * 0.4})`);
      wg.addColorStop(1, `rgba(255,${150 - hot * 40},40,${0.5 + hot * 0.4})`);
      ctx.fillStyle = wg; ctx.fillRect(wx, wy, r.w, r.h);
      if (o.dough) drawPastry(ctx, { kind: o.dough.kind, bake: o.dough.bake, frosting: null }, r.x + r.w / 2, r.y + r.h - 36, 0.85);
      ctx.restore();
      rr(ctx, wx, wy, r.w - 32, r.h - 46, 16); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.9)'; rr(ctx, r.x + 30, r.y + r.h - 24, r.w - 60, 8, 4); ctx.fill();
      ctx.fillStyle = o.dough ? '#ff9a3c' : '#9db4bf';
      ctx.beginPath(); ctx.arc(r.x + r.w - 22, r.y + r.h - 20, 6, 0, TAU); ctx.fill();
      if (o.dough) {
        gauge(ctx, r.x + r.w - 32, r.y + 32, 14, o.dough.bake);
        if (o.dough.bake > 0.45) txt(ctx, 'Клик — достать', r.x + r.w / 2, r.y + r.h - 4, { size: 12, weight: '800', color: '#27506a' });
      }
    }

    // стол
    glass(ctx, 70, 380, 760, 240, 28, { tint: '#fff0f8', alpha: 0.7 });
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.ellipse(CX, BASEY + 4, 150, 22, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(0,140,200,.45)'; ctx.lineWidth = 3; ctx.stroke();
    if (this.table) drawPastry(ctx, this.table, CX, BASEY, S);
    else txt(ctx, 'Достань выпечку из духовки на стол', CX, 500, { size: 16, weight: '700', color: '#27506a' });
    for (const p of this.sprinkles) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
      ctx.fillStyle = p.col; rr(ctx, -7, -2.4, 14, 4.8, 2.4); ctx.fill();
      ctx.restore();
    }
    if (this.table) {
      glossButton(ctx, DONE.x, DONE.y, DONE.w, DONE.h, 'Готово!', { color: '#4cd964', hover: inRect(this.mx, this.my, DONE) });
      glossButton(ctx, TRASH.x, TRASH.y, TRASH.w, TRASH.h, 'Выбросить', { color: '#ff7a8a', size: 15, hover: inRect(this.mx, this.my, TRASH) });
    }

    for (const b of this.tiles()) {
      const kind = b.k.startsWith('dough:') ? b.k.slice(6) : null;
      tile(ctx, b.x, b.y, b.w, b.h, b.label, {
        hover: inRect(this.mx, this.my, b), size: 14,
        disabled: !kind && !this.table,
        tint: b.color || (kind ? '#ffd9a0' : '#9fe8ff'),
        icon: kind ? (c, x, y) => drawPastry(c, { kind, bake: 0.5, frosting: null }, x, y - 4, 0.36) : undefined,
      });
    }
    void bakeColor;
  }
}
