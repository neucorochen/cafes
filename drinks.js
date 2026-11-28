import { Station, inRect } from './station.js';
import { sfx } from './audio.js';
import { World, Body } from './physics.js';
import { glass, txt, tile, glossButton, rr, rgba, shade, TAU, rand, clamp } from './aero.js';
import { FLAVORS } from './menu.js';
import { availFlavors } from './orders.js';
import { drawDrink } from './items.js';

const BOT = 566; // дно стакана
const TOPW = 124;
const BOTW = 92;
const H = 190;
const SPOUT_Y = 330;
const TILES = {
  cup: { x: 1030, y: 362, w: 216, h: 46 },
  ice: { x: 1030, y: 414, w: 216, h: 46 },
  lid: { x: 1030, y: 466, w: 216, h: 46 },
};
const DONE = { x: 830, y: 470, w: 160, h: 46 };
const TRASH = { x: 830, y: 524, w: 160, h: 38 };

const halfW = (y) => BOTW / 2 + ((TOPW - BOTW) / 2) * clamp((BOT - y) / H, 0, 1);

export class Drinks extends Station {
  constructor(day) {
    super(day);
    this.name = 'Напитки';
    this.theme = 'mint';
    this.hintType = 'drink';
    this.cup = null;
    this.pour = -1;
    this.drag = null;
    this.pourT = 0;
    this.world = new World({
      gravity: 1500,
      container: {
        left: (y) => (this.cup ? this.cup.x - halfW(y) + 3 : -999),
        right: (y) => (this.cup ? this.cup.x + halfW(y) - 3 : 9999),
        floor: BOT - 3,
      },
    });
  }

  taps() {
    const fl = availFlavors(this.s.save);
    const start = 460 - ((fl.length - 1) * 130) / 2;
    return fl.map((k, i) => ({ k, x: start + i * 130 }));
  }

  get ice() { return this.world.bodies.filter((b) => b.data && b.data.ice); }
  surfY() { return this.cup ? BOT - this.cup.fill * H : BOT; }

  newCup() {
    if (this.cup) { this.say('Стакан уже стоит'); return; }
    this.cup = { x: 460, fill: 0, flavors: {}, lid: false, lidT: 0, amp: 0, slosh: 0, sv: 0, vel: 0 };
    this.world.clear();
    sfx.pop();
  }

  clearCup() { this.cup = null; this.world.clear(); this.pour = -1; }

  update(dt) {
    const c = this.cup;
    this.pourT -= dt;
    if (!c) return;
    c.lidT = c.lid ? Math.min(1, c.lidT + dt * 3) : 0;
    c.amp *= Math.exp(-2.2 * dt);
    c.sv += (-c.slosh * 60 - c.sv * 4 - c.vel * 0.5) * dt;
    c.slosh += c.sv * dt;
    c.vel = 0;
    // льющаяся жидкость
    if (this.pour >= 0 && !c.lid) {
      const tap = this.taps()[this.pour];
      if (tap) {
        if (this.pourT <= 0) { sfx.pour(); this.pourT = 0.12; }
        if (Math.abs(c.x - tap.x) < 46) {
          if (c.fill < 1) {
            c.fill = Math.min(1, c.fill + 0.28 * dt);
            c.flavors[tap.k] = (c.flavors[tap.k] || 0) + 0.28 * dt;
            c.amp = Math.min(1.2, c.amp + dt * 2);
            if (this.active && Math.random() < 0.5) this.fx.bubbles(tap.x, this.surfY(), 1, 20);
          } else if (this.active && Math.random() < 0.6) {
            this.fx.splash(c.x + rand(-50, 50), BOT - H, FLAVORS[tap.k].color, 2);
          }
        } else if (this.active && Math.random() < 0.5) {
          this.fx.splash(tap.x, BOT, FLAVORS[tap.k].color, 1);
        }
      }
    }
    // лёд: плавучесть
    const sy = this.surfY();
    for (const b of this.ice) {
      const depth = b.y - sy;
      if (c.fill > 0.02 && depth > 0) {
        b.vy -= (1500 + 2600 * Math.min(1, depth / 22)) * dt;
        b.vy *= 1 - 5 * dt;
        b.vx *= 1 - 3 * dt;
      }
      if (!b.data.wet && c.fill > 0.02 && b.y > sy) {
        b.data.wet = true;
        c.amp = Math.min(1.5, c.amp + 0.6);
        c.fill = Math.min(1, c.fill + 0.025);
        sfx.splash();
        this.emit('splash', b.x, sy, '#ffffff', 6);
      }
    }
    this.world.step(dt);
  }

  tapAt(x, y) {
    if (y < 220 || y > 340) return -1;
    return this.taps().findIndex((t) => Math.abs(t.x - x) < 36);
  }

  onDown(x, y) {
    const c = this.cup;
    if (inRect(x, y, TILES.cup)) { this.newCup(); return; }
    if (inRect(x, y, TILES.ice)) {
      if (!c || c.lid) { this.say('Сначала поставь стакан'); return; }
      if (this.ice.length >= 8) { this.say('Хватит льда!'); return; }
      for (let i = 0; i < 2; i++) this.world.add(new Body({ x: c.x + rand(-18, 18), y: 330 - i * 34, vy: 100, r: 14, rest: 0.3, fric: 0.5, angle: rand(0, 1), av: rand(-3, 3), data: { ice: true } }));
      sfx.whoosh();
      return;
    }
    if (inRect(x, y, TILES.lid)) {
      if (!c || c.fill < 0.1) { this.say('Налей напиток!'); return; }
      if (!c.lid) { c.lid = true; this.pour = -1; sfx.pop(); }
      return;
    }
    if (c && c.lid && inRect(x, y, DONE)) { this.finish(); return; }
    if (c && inRect(x, y, TRASH)) { this.clearCup(); sfx.whoosh(); return; }
    const t = this.tapAt(x, y);
    if (t >= 0) {
      if (!c) { this.say('Поставь стакан!'); return; }
      if (c.lid) return;
      this.pour = t;
      return;
    }
    if (c && x > c.x - TOPW / 2 && x < c.x + TOPW / 2 && y > BOT - H - 40 && y < BOT + 6) this.drag = { dx: x - c.x };
  }

  onMove(x) {
    if (this.drag && this.cup) {
      const nx = clamp(x - this.drag.dx, 200, 720);
      const d = nx - this.cup.x;
      this.cup.x = nx;
      this.cup.vel = d * 60;
      this.cup.sv -= d * 0.6;
      this.cup.amp = Math.min(1.2, this.cup.amp + Math.abs(d) * 0.01);
      for (const b of this.ice) b.x += d;
    }
  }

  onUp() { this.drag = null; this.pour = -1; }

  finish() {
    const c = this.cup;
    if (!c) return;
    let main = null;
    let total = 0;
    for (const [k, v] of Object.entries(c.flavors)) { total += v; if (!main || v > c.flavors[main]) main = k; }
    const item = { type: 'drink', flavor: main || 'cola', purity: total ? c.flavors[main] / total : 1, fill: c.fill, ice: this.ice.length, lid: true };
    if (!this.s.addTray(item)) { this.say('Поднос полон — отдай заказы!'); sfx.bad(); return; }
    this.emit('sparkle', c.x, BOT - 100, 16);
    this.clearCup();
    sfx.ding();
  }

  liquidColor(c) {
    let r = 0; let g = 0; let b = 0; let tot = 0;
    for (const [k, v] of Object.entries(c.flavors)) {
      const h = FLAVORS[k].color.replace('#', '');
      const n = parseInt(h, 16);
      r += ((n >> 16) & 255) * v; g += ((n >> 8) & 255) * v; b += (n & 255) * v; tot += v;
    }
    if (!tot) return '#7a3b1e';
    const f = (x) => Math.round(x / tot).toString(16).padStart(2, '0');
    return `#${f(r)}${f(g)}${f(b)}`;
  }

  draw(ctx) {
    this.bg(ctx);
    // аппарат
    glass(ctx, 110, 166, 700, 168, 30, { tint: '#bff4ff', alpha: 0.6 });
    glass(ctx, 130, 178, 660, 30, 14, { tint: '#ffffff', alpha: 0.35, shadow: false });
    txt(ctx, 'АЭРО-ФОНТАН · удерживай кран, чтобы налить', 460, 193, { size: 14, weight: '800', color: '#1b6a8a' });
    const taps = this.taps();
    taps.forEach((t, i) => {
      const col = FLAVORS[t.k].color;
      const pressed = this.pour === i;
      ctx.fillStyle = 'rgba(180,200,212,.95)';
      rr(ctx, t.x - 15, 296, 30, 36, 8); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      const g = ctx.createRadialGradient(t.x - 8, 240, 4, t.x, 250, 32);
      g.addColorStop(0, shade(col, 0.6)); g.addColorStop(0.6, col); g.addColorStop(1, shade(col, -0.3));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(t.x, 252 + (pressed ? 4 : 0), 28, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      ctx.beginPath(); ctx.ellipse(t.x - 8, 242, 11, 6, -0.5, 0, TAU); ctx.fill();
      txt(ctx, FLAVORS[t.k].name, t.x, 292, { size: 12, weight: '800', color: '#1b6a8a' });
    });
    // стойка
    glass(ctx, 100, 566, 720, 52, 22, { tint: '#d8fbff', alpha: 0.75 });

    // струя
    const c = this.cup;
    if (this.pour >= 0 && taps[this.pour] && !(c && c.lid)) {
      const t = taps[this.pour];
      const under = c && Math.abs(c.x - t.x) < 46;
      const endY = under ? (c.fill >= 1 ? BOT - H : this.surfY()) : BOT;
      const col = FLAVORS[t.k].color;
      ctx.fillStyle = col;
      rr(ctx, t.x - 4, SPOUT_Y + 2, 8, Math.max(0, endY - SPOUT_Y - 2), 4); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      ctx.fillRect(t.x - 2, SPOUT_Y + 2, 2, Math.max(0, endY - SPOUT_Y - 2));
    }

    if (c) {
      ctx.save();
      const path = () => {
        ctx.beginPath();
        ctx.moveTo(c.x - TOPW / 2, BOT - H); ctx.lineTo(c.x + TOPW / 2, BOT - H); ctx.lineTo(c.x + BOTW / 2, BOT); ctx.lineTo(c.x - BOTW / 2, BOT); ctx.closePath();
      };
      path(); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();
      ctx.save();
      path(); ctx.clip();
      if (c.fill > 0.002) {
        const col = this.liquidColor(c);
        const sy = this.surfY();
        const lg = ctx.createLinearGradient(c.x - TOPW / 2, 0, c.x + TOPW / 2, 0);
        lg.addColorStop(0, shade(col, 0.25)); lg.addColorStop(0.5, col); lg.addColorStop(1, shade(col, -0.2));
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(c.x - TOPW, BOT + 4);
        for (let x = c.x - TOPW / 2 - 4; x <= c.x + TOPW / 2 + 4; x += 6) {
          const wv = Math.sin(x * 0.09 + this.t * 6) * c.amp * 3.5 + (x - c.x) * c.slosh * 0.25;
          ctx.lineTo(x, sy + wv);
        }
        ctx.lineTo(c.x + TOPW, BOT + 4);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.35)';
        ctx.fillRect(c.x - TOPW / 2, sy - 1, TOPW, 3);
        // пузырьки газировки
        ctx.fillStyle = 'rgba(255,255,255,.5)';
        for (let i = 0; i < 7; i++) {
          const bx = c.x - 34 + ((i * 29) % 68);
          const by = BOT - ((this.t * 40 + i * 53) % (c.fill * H + 1));
          ctx.beginPath(); ctx.arc(bx, by, 2 + (i % 3), 0, TAU); ctx.fill();
        }
      }
      ctx.restore();
      // лёд
      for (const b of this.ice) {
        ctx.save();
        ctx.translate(b.x, b.y); ctx.rotate(b.angle);
        rr(ctx, -13, -13, 26, 26, 6);
        ctx.fillStyle = 'rgba(225,248,255,.72)'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.98)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.7)';
        rr(ctx, -9, -9, 10, 5, 2.5); ctx.fill();
        ctx.restore();
      }
      path();
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.45)';
      ctx.beginPath();
      ctx.moveTo(c.x - TOPW * 0.42, BOT - H + 10); ctx.lineTo(c.x - TOPW * 0.28, BOT - H + 10); ctx.lineTo(c.x - BOTW * 0.3, BOT - 12); ctx.lineTo(c.x - BOTW * 0.42, BOT - 12);
      ctx.closePath(); ctx.fill();
      if (c.lid) {
        const ly = (1 - c.lidT) * -60;
        ctx.strokeStyle = '#ff5a8a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(c.x + 10, BOT - H * 0.5 + ly); ctx.lineTo(c.x + 36, BOT - H - 46 + ly); ctx.stroke();
        rr(ctx, c.x - TOPW / 2 - 6, BOT - H - 12 + ly, TOPW + 12, 16, 8);
        ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.fill();
        ctx.strokeStyle = 'rgba(120,200,235,.95)'; ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.restore();
      // индикатор целевого уровня
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      ctx.fillRect(c.x + TOPW / 2 + 10, BOT - H * 0.85, 14, 3);
      txt(ctx, 'цель', c.x + TOPW / 2 + 42, BOT - H * 0.85, { size: 12, weight: '800', color: '#1b6a8a' });
      if (c.lid) glossButton(ctx, DONE.x, DONE.y, DONE.w, DONE.h, 'Готово!', { color: '#4cd964', hover: inRect(this.mx, this.my, DONE) });
      glossButton(ctx, TRASH.x, TRASH.y, TRASH.w, TRASH.h, 'Вылить', { color: '#ff7a8a', size: 15, hover: inRect(this.mx, this.my, TRASH) });
      if (!c.lid && c.fill < 0.02) txt(ctx, 'Перетащи стакан под нужный кран', c.x, BOT - H - 30, { size: 14, weight: '700', color: '#27506a' });
    } else {
      txt(ctx, 'Возьми стакан справа →', 460, 470, { size: 18, weight: '800', color: '#27506a' });
    }

    tile(ctx, TILES.cup.x, TILES.cup.y, TILES.cup.w, TILES.cup.h, 'Новый стакан', { hover: inRect(this.mx, this.my, TILES.cup), size: 16, disabled: !!c, icon: (cx, x, y) => drawDrink(cx, { flavor: 'cola', fill: 0, ice: 0 }, x, y - 4, 0.36) });
    tile(ctx, TILES.ice.x, TILES.ice.y, TILES.ice.w, TILES.ice.h, 'Лёд', { hover: inRect(this.mx, this.my, TILES.ice), size: 16, disabled: !c || c.lid, tint: '#e6faff' });
    tile(ctx, TILES.lid.x, TILES.lid.y, TILES.lid.w, TILES.lid.h, 'Крышка + трубочка', { hover: inRect(this.mx, this.my, TILES.lid), size: 15, disabled: !c || c.fill < 0.1 || c.lid, tint: '#ffd0e4' });
    ['Цель — чуть ниже края стакана.', 'Не смешивай разные напитки!', 'Лёд плавает на поверхности.'].forEach((l, i) => txt(ctx, l, 1138, 540 + i * 20, { size: 13, color: '#27506a', weight: '600' }));
    void rgba;
  }
}
