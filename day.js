import { W, H, DAY_LENGTH, MAX_TRAY } from './config.js';
import { Particles } from './particles.js';
import { sfx, isMuted, setMuted } from './audio.js';
import { Ambient, glass, txt, bar, rr } from './aero.js';
import { drawItem } from './items.js';
import { Session } from './session.js';
import { describe, TYPE_NAMES } from './orders.js';
import { Button, handleDown, handleUp } from './widgets.js';
import { inRect } from './station.js';
import { Counter } from './counter.js';
import { Grill } from './grill.js';
import { Build } from './build.js';
import { Fryer } from './fryer.js';
import { Bakery } from './bakery.js';
import { Drinks } from './drinks.js';

const tabRect = (i) => ({ x: 16 + i * 112, y: 650, w: 106, h: 58 });
const chipRect = (i) => ({ x: 800 + i * 64, y: 651, w: 58, h: 58 });

export class DayScene {
  constructor(game) {
    this.game = game;
    this.fx = new Particles();
    this.ambient = new Ambient(18);
    this.mx = 0;
    this.my = 0;
    this.t = 0;
    this.cur = 0;
    this.paused = false;
    this.drag = null;
    this.ticketRects = [];
    this.shake = { i: -1, t: 0 };
    this.sayText = '';
    this.sayT = 0;
    this.btns = [];
    this.pauseBtns = [];
  }

  enter() {
    this.session = new Session(this.game.save, this.fx);
    this.session.say = (m) => this.say(m);
    this.fx.clear();
    this.stations = [new Counter(this), new Grill(this), new Build(this), new Fryer(this), new Bakery(this), new Drinks(this)];
    this.cur = 0;
    this.paused = false;
    this.drag = null;
    this.btns = [
      new Button(W - 56, 8, 44, 38, 'II', () => { this.paused = true; }, { size: 18 }),
      new Button(W - 106, 8, 44, 38, isMuted() ? '×' : '♪', function () {
        setMuted(!isMuted());
        this.label = isMuted() ? '×' : '♪';
      }, { size: 20, color: '#7ed957' }),
    ];
    this.btns[1].fn = () => { setMuted(!isMuted()); this.btns[1].label = isMuted() ? '×' : '♪'; };
    this.pauseBtns = [
      new Button(W / 2 - 130, 330, 260, 56, 'Продолжить', () => { this.paused = false; }, { color: '#4cd964' }),
      new Button(W / 2 - 130, 400, 260, 56, 'В главное меню', () => { this.paused = false; this.game.scenes.go('title'); }, { color: '#ff7a8a' }),
    ];
  }

  get station() { return this.stations[this.cur]; }
  locked(i) { return (i === 3 && this.session.day < 2) || (i === 4 && this.session.day < 3); }
  say(m) { this.sayText = m; this.sayT = 1.8; }

  switchTo(i) {
    if (this.locked(i)) { this.shake = { i, t: 0.4 }; this.say(i === 3 ? 'Фритюр откроется на 2-й день' : 'Пекарня откроется на 3-й день'); sfx.bad(); return; }
    if (i === this.cur) return;
    this.cur = i;
    this.fx.clear();
    this.drag = null;
    sfx.tab();
  }

  update(dt) {
    if (this.paused) return;
    this.t += dt;
    this.ambient.update(dt);
    this.session.update(dt);
    for (const s of this.stations) s.update(dt);
    this.fx.update(dt);
    if (this.shake.t > 0) this.shake.t -= dt;
    const st = this.station;
    if (st.sayT > 0) { st.sayT -= dt; this.say(st.sayText); }
    if (this.sayT > 0) this.sayT -= dt;
    if (!this.session.selectedTicket && this.session.tickets.length) this.session.selected = this.session.tickets[0].id;
    if (this.session.finished) this.game.scenes.go('summary', this.session);
  }

  onDown(x, y) {
    this.mx = x; this.my = y;
    if (this.paused) { handleDown(this.pauseBtns, x, y); return; }
    if (handleDown(this.btns, x, y)) return;
    for (let i = 0; i < 6; i++) if (inRect(x, y, tabRect(i))) { this.switchTo(i); return; }
    const tray = this.session.tray;
    for (let i = 0; i < tray.length; i++) {
      if (inRect(x, y, chipRect(i))) { this.drag = { item: tray[i], sx: x, sy: y, moved: false }; return; }
    }
    for (const r of this.ticketRects) if (inRect(x, y, r)) { this.session.selected = r.id; sfx.click(); return; }
    this.station.onDown(x, y);
  }

  onMove(x, y) {
    this.mx = x; this.my = y;
    if (this.drag) {
      if (!this.drag.moved && Math.hypot(x - this.drag.sx, y - this.drag.sy) > 10) this.drag.moved = true;
      return;
    }
    if (!this.paused) this.station.onMove(x, y);
  }

  onUp(x, y) {
    this.mx = x; this.my = y;
    if (this.paused) { handleUp(this.pauseBtns, x, y); return; }
    const d = this.drag;
    if (d) {
      this.drag = null;
      let served = false;
      if (!d.moved) served = this.session.autoServe(d.item);
      else if (y < 646) served = this.station.onTrayDrop(d.item, x, y);
      if (served) this.session.tray = this.session.tray.filter((i) => i !== d.item);
      else if (!d.moved) this.say('Некому это подать');
      return;
    }
    if (handleUp(this.btns, x, y)) return;
    this.station.onUp(x, y);
  }

  onKey(k) {
    if (k >= '1' && k <= '6') this.switchTo(Number(k) - 1);
    else if (k === 'p' || k === 'P' || k === 'Escape') this.paused = !this.paused;
  }

  // ---------- отрисовка интерфейса ----------
  drawHUD(ctx) {
    const s = this.session;
    glass(ctx, 12, 8, 190, 38, 19, { tint: '#ffffff', alpha: 0.5 });
    txt(ctx, `День ${s.day}`, 107, 28, { size: 20, weight: '800' });
    const ratio = Math.max(0, s.time / DAY_LENGTH);
    glass(ctx, 300, 8, 560, 38, 19, { tint: '#ffffff', alpha: 0.45 });
    bar(ctx, 316, 18, 528, 18, ratio, ratio > 0.3 ? '#27c4f4' : '#ff7a5a');
    txt(ctx, s.time > 0 ? `${Math.ceil(s.time)} с` : 'Закрываемся — обслужи всех!', 580, 28, { size: 13, weight: '800', color: '#fff', shadow: true });
    glass(ctx, 880, 8, 160, 38, 19, { tint: '#fff6c0', alpha: 0.6 });
    txt(ctx, `$ ${s.earned.toFixed(2)}`, 960, 28, { size: 20, weight: '800', color: '#8a5a00' });
    for (const b of this.btns) b.draw(ctx, this.mx, this.my);
  }

  drawTickets(ctx) {
    const s = this.session;
    this.ticketRects = [];
    glass(ctx, 12, 54, W - 24, 92, 18, { tint: '#ffffff', alpha: 0.35, shadow: false });
    if (!s.tickets.length) { txt(ctx, 'Нет заказов — нажми на клиента на кассе (клавиша 1)', W / 2, 100, { size: 16, color: '#27506a', weight: '700' }); return; }
    let x = 22;
    for (const tk of s.tickets) {
      const w = Math.max(130, 22 + tk.items.length * 62);
      const sel = (s.selectedTicket && s.selectedTicket.id === tk.id);
      glass(ctx, x, 60, w, 80, 14, { tint: sel ? '#fff6a0' : '#ffffff', alpha: sel ? 0.85 : 0.6, shadow: false });
      ctx.fillStyle = `hsl(${tk.hue},85%,58%)`;
      rr(ctx, x + 8, 66, 12, 12, 6); ctx.fill();
      txt(ctx, tk.name, x + 26, 72, { size: 12, weight: '800', align: 'left' });
      const ratio = Math.max(0, tk.c.patience / tk.c.max);
      bar(ctx, x + w - 56, 67, 48, 8, ratio, ratio > 0.5 ? '#5be37a' : ratio > 0.25 ? '#ffd23f' : '#ff5a4a');
      tk.items.forEach((o, i) => drawItem(ctx, o, x + 14 + 31 + i * 62 - 10, 134, 0.42));
      this.ticketRects.push({ x, y: 60, w, h: 80, id: tk.id });
      x += w + 10;
    }
  }

  drawHint(ctx) {
    const st = this.station;
    if (!st.hintType) return;
    const x = 1022; const y = 160; const w = 234; const h = 190;
    glass(ctx, x, y, w, h, 16, { tint: '#ffffff', alpha: 0.62 });
    const tk = this.session.selectedTicket;
    const items = tk ? tk.items.filter((o) => o.type === st.hintType) : [];
    if (!tk) { txt(ctx, 'Нет заказа', x + w / 2, y + h / 2, { size: 16, color: '#5c7a8a', weight: '700' }); return; }
    if (!items.length) { txt(ctx, `В заказе ${tk.name}`, x + w / 2, y + 70, { size: 14, weight: '700', color: '#27506a' }); txt(ctx, 'нет этого блюда', x + w / 2, y + 94, { size: 14, weight: '700', color: '#27506a' }); return; }
    txt(ctx, `${TYPE_NAMES[st.hintType]} · ${tk.name}`, x + w / 2, y + 16, { size: 14, weight: '800' });
    let yy = y + 36;
    items.forEach((o, n) => {
      if (items.length > 1) { txt(ctx, `№${n + 1}`, x + 12, yy, { size: 12, align: 'left', weight: '800', color: '#e0407f' }); yy += 14; }
      for (const l of describe(o)) {
        if (yy > y + h - 10) break;
        ctx.fillStyle = l.c;
        ctx.beginPath(); ctx.arc(x + 16, yy, 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(0,60,100,.4)'; ctx.lineWidth = 1; ctx.stroke();
        txt(ctx, l.t, x + 28, yy, { size: 13, align: 'left', weight: '700' });
        yy += 17;
      }
    });
  }

  drawTabs(ctx) {
    const names = ['Касса', 'Гриль', 'Сборка', 'Фритюр', 'Пекарня', 'Напитки'];
    for (let i = 0; i < 6; i++) {
      const r = tabRect(i);
      const lock = this.locked(i);
      const on = i === this.cur;
      const sh = this.shake.i === i && this.shake.t > 0 ? Math.sin(this.shake.t * 60) * 4 : 0;
      glass(ctx, r.x + sh, r.y, r.w, r.h, 16, { tint: lock ? '#cfd8dc' : on ? '#fff6a0' : '#8fe3ff', alpha: on ? 0.9 : 0.6 });
      txt(ctx, lock ? '🔒 ' + names[i] : `${i + 1}. ${names[i]}`, r.x + r.w / 2 + sh, r.y + r.h / 2, { size: 15, weight: '800', color: lock ? '#78909c' : '#06415c' });
      const b = lock ? 0 : this.stations[i].badge();
      if (b) {
        ctx.fillStyle = '#ff5a8a';
        ctx.beginPath(); ctx.arc(r.x + r.w - 10, r.y + 10, 11, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        txt(ctx, i === 0 ? String(b) : '!', r.x + r.w - 10, r.y + 10, { size: 13, color: '#fff', weight: '900' });
      }
    }
  }

  drawTray(ctx) {
    glass(ctx, 730, 646, 534, 68, 18, { tint: '#ffffff', alpha: 0.5 });
    txt(ctx, 'Поднос', 765, 680, { size: 15, weight: '800' });
    const tray = this.session.tray;
    for (let i = 0; i < MAX_TRAY; i++) {
      const r = chipRect(i);
      glass(ctx, r.x, r.y, r.w, r.h, 12, { tint: '#bff0ff', alpha: 0.35, shadow: false, gloss: false });
      const it = tray[i];
      if (it && !(this.drag && this.drag.item === it && this.drag.moved)) drawItem(ctx, it, r.x + r.w / 2, r.y + r.h - 6, 0.4);
    }
    if (!tray.length) txt(ctx, 'готовые блюда появятся здесь', 1030, 680, { size: 12, color: '#5c7a8a', weight: '600', align: 'left', alpha: 0.0 });
  }

  draw(ctx) {
    this.station.draw(ctx);
    this.fx.draw(ctx);
    this.drawTickets(ctx);
    this.drawHint(ctx);
    this.drawHUD(ctx);
    this.drawTabs(ctx);
    this.drawTray(ctx);
    if (this.drag && this.drag.moved) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,60,100,.4)'; ctx.shadowBlur = 14;
      drawItem(ctx, this.drag.item, this.mx, this.my + 30, 0.8);
      ctx.restore();
    }
    if (this.sayT > 0) {
      glass(ctx, W / 2 - 220, 590, 440, 40, 20, { tint: '#fff6a0', alpha: 0.85 });
      txt(ctx, this.sayText, W / 2, 610, { size: 16, weight: '800', color: '#7a4a00' });
    }
    if (this.paused) {
      ctx.fillStyle = 'rgba(200,240,255,.6)';
      ctx.fillRect(0, 0, W, H);
      glass(ctx, W / 2 - 200, 250, 400, 230, 28, { tint: '#ffffff', alpha: 0.7 });
      txt(ctx, 'Пауза', W / 2, 290, { size: 36, weight: '900' });
      for (const b of this.pauseBtns) b.draw(ctx, this.mx, this.my);
    }
  }
}
