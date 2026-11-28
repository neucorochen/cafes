import { Station, inRect } from './station.js';
import { sfx } from './audio.js';
import { World, Body } from './physics.js';
import { glass, txt, tile, gauge, glossButton, rr, TAU, rand, clamp } from './aero.js';
import { fryColor, drawFries } from './items.js';

const RAIL_Y = 236;
const UP = 296;
const DOWN = 424;
const OIL_Y = 446;
const BOXL = 790;
const BOXR = 950;
const BOXB = 566;
const BOXC = (BOXL + BOXR) / 2;
const BIN = { x: 1030, y: 362, w: 216, h: 54 };
const SALT = { x: 1030, y: 424, w: 216, h: 54 };
const DONE = { x: 780, y: 584, w: 180, h: 44 };
const TRASH = { x: 650, y: 588, w: 110, h: 36 };
const RATE = 0.055;

export class Fryer extends Station {
  constructor(day) {
    super(day);
    this.name = 'Фритюр';
    this.theme = 'warm';
    this.hintType = 'fries';
    this.baskets = [230, 500].map((x) => ({ home: x, x, y: UP, tilt: 0, state: 'empty', cook: 0, pourT: 0, spawned: 0 }));
    this.world = new World({
      gravity: 1500,
      container: { left: () => BOXL + 4, right: () => BOXR - 4, floor: BOXB - 4 },
      onImpact: (b, v) => { if (v > 220 && this.impactT <= 0 && this.active) { sfx.soft(); this.impactT = 0.06; } },
    });
    this.impactT = 0;
    this.salt = 0;
    this.saltT = 0;
    this.bubT = 0;
  }

  get sticks() { return this.world.bodies.filter((b) => b.data && b.data.stick); }

  badge() {
    return this.baskets.filter((b) => b.state === 'down' && b.cook >= 0.5 && b.cook <= 0.85).length;
  }

  update(dt) {
    this.impactT -= dt;
    this.bubT -= dt;
    let frying = false;
    for (const b of this.baskets) {
      let tx = b.home;
      let ty = UP;
      let tilt = 0;
      if (b.state === 'down') { ty = DOWN; frying = true; b.cook += RATE * dt; }
      if (b.state === 'pour') {
        b.pourT += dt;
        tx = BOXC - 40;
        ty = 300;
        tilt = 1.0;
        if (b.pourT > 0.6 && b.spawned < 34) {
          const n = Math.min(34 - b.spawned, Math.ceil(dt * 34 / 1.1));
          for (let i = 0; i < n; i++) this.spawnStick(b);
        }
        if (b.pourT > 0.6 && b.spawned >= 34) {
          // возвращаемся
          tx = b.home; ty = UP; tilt = 0;
          if (b.pourT > 2.0) { b.state = 'empty'; b.x = b.home; b.y = UP; b.tilt = 0; b.cook = 0; b.spawned = 0; b.pourT = 0; }
        }
      }
      const k = 1 - Math.exp(-9 * dt);
      b.x += (tx - b.x) * k;
      b.y += (ty - b.y) * k;
      b.tilt += (tilt - b.tilt) * k;
      if (b.state === 'down' && this.bubT <= 0 && this.active) {
        this.fx.bubbles(b.x + rand(-40, 40), OIL_Y + 20, 1, 4);
        if (b.cook > 1) this.fx.steam(b.x, OIL_Y - 10, '50,50,50', 16);
      }
    }
    if (this.bubT <= 0) this.bubT = 0.12;
    if (frying && this.active && Math.random() < dt * 0.9) sfx.sizzle();
    if (this.saltT > 0) {
      this.saltT -= dt;
      if (this.active) this.fx.add({ kind: 'dot', x: BOXC + rand(-40, 40), y: 420, vx: rand(-20, 20), vy: 60, g: 500, life: 0.7, size: 1.8, color: '#ffffff' });
    }
    this.world.step(dt);
  }

  spawnStick(b) {
    b.spawned++;
    const x = clamp(b.x + 50 + rand(-24, 24), BOXL + 22, BOXR - 22);
    this.world.add(new Body({
      x, y: b.y + 20 + rand(0, 40), vx: rand(-30, 30), vy: rand(40, 140), r: 9, rest: 0.12, fric: 0.7,
      angle: rand(0, TAU), av: rand(-5, 5), data: { stick: true, cook: b.cook, rot: rand(-0.4, 0.4) },
    }));
  }

  basketRect(b) { return { x: b.x - 64, y: b.y - 6, w: 128, h: 96 }; }

  onDown(x, y) {
    if (inRect(x, y, BIN)) {
      const b = this.baskets.find((q) => q.state === 'empty');
      if (!b) { this.say('Все корзины заняты!'); sfx.bad(); return; }
      b.state = 'raw'; b.cook = 0;
      sfx.pop();
      return;
    }
    if (inRect(x, y, SALT)) {
      if (this.sticks.length < 6) { this.say('Сначала насыпь картошку в коробку'); return; }
      this.salt++; this.saltT = 1.2; sfx.pour();
      return;
    }
    if (this.sticks.length >= 12 && inRect(x, y, DONE)) { this.finish(); return; }
    if (this.sticks.length && inRect(x, y, TRASH)) { this.clearBox(); sfx.whoosh(); return; }
    for (const b of this.baskets) {
      if (!inRect(x, y, this.basketRect(b))) continue;
      if (b.state === 'raw') { b.state = 'down'; sfx.splash(); this.emit('splash', b.x, OIL_Y, '#ffd36b', 10); }
      else if (b.state === 'down') { b.state = 'up'; sfx.whoosh(); }
      else if (b.state === 'up') {
        if (this.baskets.some((q) => q.state === 'pour')) { this.say('Подожди, коробка занята'); return; }
        b.state = 'pour'; b.pourT = 0; b.spawned = 0;
      }
      return;
    }
  }

  clearBox() { this.world.clear(); this.salt = 0; }

  finish() {
    const st = this.sticks;
    if (st.length < 12) return;
    const cook = st.reduce((a, s) => a + s.data.cook, 0) / st.length;
    const item = { type: 'fries', cook, salted: this.salt > 0, amount: st.length };
    if (!this.s.addTray(item)) { this.say('Поднос полон — отдай заказы!'); sfx.bad(); return; }
    this.emit('sparkle', BOXC, 520, 16);
    this.clearBox();
    sfx.ding();
  }

  drawBasket(ctx, b) {
    ctx.save();
    ctx.translate(b.x, b.y + 40);
    ctx.rotate(b.tilt);
    // ручка и цепи
    ctx.strokeStyle = '#d7e4ec'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(0, -(40 + (b.y - RAIL_Y) * 0.0 + 6)); ctx.stroke();
    // корзина
    ctx.beginPath();
    ctx.moveTo(-60, -40); ctx.lineTo(60, -40); ctx.lineTo(48, 44); ctx.lineTo(-48, 44); ctx.closePath();
    const g = ctx.createLinearGradient(-60, 0, 60, 0);
    g.addColorStop(0, 'rgba(210,230,240,.75)'); g.addColorStop(0.5, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(170,200,215,.75)');
    // картошка внутри
    if (b.state !== 'empty') {
      const col = fryColor(b.state === 'raw' ? 0 : b.cook);
      ctx.save();
      ctx.clip();
      ctx.fillStyle = col;
      for (let i = 0; i < 16; i++) {
        ctx.save();
        ctx.translate(-48 + (i % 8) * 14 + (i > 7 ? 7 : 0), -34 + Math.floor(i / 8) * 18);
        ctx.rotate(((i * 37) % 7 - 3) * 0.12);
        rr(ctx, -5, -20, 10, 44, 3); ctx.fill();
        ctx.strokeStyle = 'rgba(120,70,10,.4)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(-60, -40); ctx.lineTo(60, -40); ctx.lineTo(48, 44); ctx.lineTo(-48, 44); ctx.closePath();
    }
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#eaf6fb'; ctx.lineWidth = 3.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5;
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 16, -40); ctx.lineTo(i * 12.5, 44); ctx.stroke(); }
    for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.moveTo(-58 + j * 3, -26 + j * 22); ctx.lineTo(58 - j * 3, -26 + j * 22); ctx.stroke(); }
    ctx.restore();
  }

  draw(ctx) {
    this.bg(ctx);
    // рельс
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    rr(ctx, 90, RAIL_Y - 5, 560, 10, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(0,120,170,.4)'; ctx.lineWidth = 2; ctx.stroke();
    for (const b of this.baskets) {
      ctx.strokeStyle = '#cfe0ea'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(b.home, RAIL_Y); ctx.lineTo(b.x, b.y + 4); ctx.stroke();
    }
    // ванна
    glass(ctx, 90, 408, 560, 196, 28, { tint: '#ffe3a0', alpha: 0.5 });
    for (const b of this.baskets) this.drawBasket(ctx, b);
    // масло поверх корзин
    ctx.save();
    rr(ctx, 94, OIL_Y, 552, 154, 24); ctx.clip();
    const og = ctx.createLinearGradient(0, OIL_Y, 0, 600);
    og.addColorStop(0, 'rgba(255,196,60,.78)'); og.addColorStop(1, 'rgba(230,140,20,.9)');
    ctx.fillStyle = og; ctx.fillRect(90, OIL_Y, 560, 160);
    ctx.fillStyle = 'rgba(255,255,255,.4)';
    ctx.beginPath();
    for (let x = 90; x <= 650; x += 10) ctx.lineTo(x, OIL_Y + Math.sin(x * 0.05 + this.t * 3) * 2.5);
    ctx.lineTo(650, OIL_Y + 8); ctx.lineTo(90, OIL_Y + 8); ctx.closePath(); ctx.fill();
    ctx.restore();
    for (const b of this.baskets) {
      if ((b.state === 'down' || b.state === 'up') && b.cook > 0.01) gauge(ctx, b.home, 200, 15, b.cook, 0.5, 0.8, 1.3);
      if (b.state === 'raw') txt(ctx, 'Клик — в масло', b.home, 200, { size: 14, weight: '800', color: '#27506a' });
      if (b.state === 'up') txt(ctx, 'Клик — высыпать', b.home, 178, { size: 13, weight: '800', color: '#27506a' });
    }

    // коробка
    ctx.beginPath();
    ctx.moveTo(BOXL - 8, 470); ctx.lineTo(BOXR + 8, 470); ctx.lineTo(BOXR - 6, BOXB); ctx.lineTo(BOXL + 6, BOXB); ctx.closePath();
    ctx.fillStyle = 'rgba(25,150,210,.55)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.stroke();
    const sticks = this.sticks;
    sticks.forEach((s, i) => {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle + s.data.rot);
      rr(ctx, -19, -4.5, 38, 9, 3);
      ctx.fillStyle = fryColor(s.data.cook); ctx.fill();
      ctx.strokeStyle = 'rgba(120,70,10,.45)'; ctx.lineWidth = 1; ctx.stroke();
      if (this.salt > 0 && i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fillRect(-6, -2, 2, 2); ctx.fillRect(5, 1, 2, 2); }
      ctx.restore();
    });
    ctx.beginPath();
    ctx.moveTo(BOXL - 8, 518); ctx.lineTo(BOXR + 8, 518); ctx.lineTo(BOXR - 6, BOXB + 2); ctx.lineTo(BOXL + 6, BOXB + 2); ctx.closePath();
    const bg = ctx.createLinearGradient(0, 518, 0, BOXB);
    bg.addColorStop(0, '#53d4ff'); bg.addColorStop(1, '#1a9ad8');
    ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(BOXL + 14, 545); ctx.bezierCurveTo(BOXL + 50, 525, BOXL + 100, 562, BOXR - 14, 540); ctx.stroke();
    txt(ctx, `${sticks.length} шт.`, BOXC, 500, { size: 13, weight: '800', color: '#27506a' });

    // солонка
    if (this.saltT > 0) {
      ctx.save();
      ctx.translate(BOXC, 380 + Math.sin(this.t * 40) * 3);
      ctx.rotate(2.6);
      rr(ctx, -14, -26, 28, 52, 8);
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill();
      ctx.strokeStyle = '#7fbad4'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#9fa8ad'; rr(ctx, -12, -34, 24, 10, 4); ctx.fill();
      ctx.restore();
    }

    if (sticks.length >= 12) glossButton(ctx, DONE.x, DONE.y, DONE.w, DONE.h, 'Готово!', { color: '#4cd964', hover: inRect(this.mx, this.my, DONE) });
    if (sticks.length) glossButton(ctx, TRASH.x, TRASH.y, TRASH.w, TRASH.h, 'Сбросить', { color: '#ff7a8a', size: 15, hover: inRect(this.mx, this.my, TRASH) });

    tile(ctx, BIN.x, BIN.y, BIN.w, BIN.h, 'Сырая картошка', {
      hover: inRect(this.mx, this.my, BIN), size: 16,
      icon: (c, x, y) => drawFries(c, { cook: 0, amount: 24 }, x, y - 6, 0.38),
    });
    tile(ctx, SALT.x, SALT.y, SALT.w, SALT.h, 'Посолить', { hover: inRect(this.mx, this.my, SALT), size: 16, disabled: sticks.length < 6, tint: '#ffffff' });
    const lines = ['1. Картошка — в корзину', '2. Клик по корзине: в масло', '3. Ждём зелёную зону, клик — достать', '4. Клик — высыпать в коробку', '5. Посолить, если просили'];
    lines.forEach((l, i) => txt(ctx, l, 1138, 510 + i * 20, { size: 13, color: '#27506a', weight: '600' }));
  }
}
