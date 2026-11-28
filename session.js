// Состояние одного игрового дня: клиенты, заказы, поднос, заработок.
import { W, DAY_LENGTH, MAX_TRAY } from './config.js';
import { genOrder, scoreItem, priceOf, has, grade } from './orders.js';
import { makeCustomer } from './customers.js';
import { sfx } from './audio.js';

export const SLOTS = [260, 640, 1020];

export class Session {
  constructor(save, fx) {
    this.save = save;
    this.fx = fx;
    this.day = save.day;
    this.time = DAY_LENGTH;
    this.customers = [];
    this.tickets = [];
    this.tray = [];
    this.kitchen = { patties: [] }; // готовые котлеты на тарелке
    this.spawnT = 1.5;
    this.nid = 1;
    this.earned = 0;
    this.tips = 0;
    this.served = 0;
    this.lost = 0;
    this.scores = [];
    this.selected = null;
    this.finished = false;
    this.say = null; // функция всплывающего сообщения (ставит DayScene)
  }

  get patienceMult() { return has(this.save, 'up:patience') ? 1.25 : 1; }
  get tipMult() { return has(this.save, 'up:tips') ? 1.25 : 1; }

  update(dt) {
    this.time -= dt;
    if (this.time > 6) {
      this.spawnT -= dt;
      if (this.spawnT <= 0 && this.customers.filter((c) => c.state !== 'leaving').length < 3) {
        this.spawn();
        this.spawnT = Math.max(5, 15 - this.day * 0.8) + Math.random() * 4;
      }
    }
    for (const c of this.customers) this.updateCustomer(c, dt);
    this.customers = this.customers.filter((c) => !(c.state === 'leaving' && (c.x < -220 || c.x > W + 220)));
    if (this.time < -30) for (const c of this.customers) if (c.state !== 'leaving') this.finish(c, true);
    if (this.time <= 0 && this.customers.length === 0) this.finished = true;
  }

  spawn() {
    const used = new Set(this.customers.filter((c) => c.state !== 'leaving').map((c) => c.slot));
    const free = [0, 1, 2].filter((i) => !used.has(i));
    if (!free.length) return;
    const slot = free[Math.floor(Math.random() * free.length)];
    const c = makeCustomer(this.nid++, slot, SLOTS[slot], genOrder(this.save), this.patienceMult, this.day);
    this.customers.push(c);
    sfx.whoosh();
  }

  updateCustomer(c, dt) {
    c.t += dt;
    if (c.state === 'arriving') {
      const d = c.tx - c.x;
      c.x += Math.sign(d) * Math.min(Math.abs(d), (140 + Math.abs(d) * 3.2) * dt);
      if (Math.abs(c.tx - c.x) < 1.5) { c.x = c.tx; c.state = 'waiting'; c.squash = 0.3; sfx.soft(); }
    } else if (c.state === 'waiting' || c.state === 'ordered') {
      c.patience -= dt * (c.state === 'waiting' ? 0.6 : 1);
      if (c.patience <= 0) this.finish(c, true);
    } else if (c.state === 'leaving') {
      c.x += c.dir * (150 + c.t * 0) * dt * 2.6;
    }
    c.sv += (-c.squash * 140 - c.sv * 8) * dt;
    c.squash += c.sv * dt;
  }

  takeOrder(c) {
    if (c.state !== 'waiting') return;
    c.state = 'ordered';
    const tk = { id: c.id, cid: c.id, name: c.name, hue: c.hue, items: c.order, c };
    this.tickets.push(tk);
    if (this.selected === null) this.selected = tk.id;
    sfx.ding();
  }

  get selectedTicket() {
    return this.tickets.find((t) => t.id === this.selected) || this.tickets[0] || null;
  }

  addTray(item) {
    if (this.tray.length >= MAX_TRAY) return false;
    this.tray.push(item);
    sfx.pop();
    return true;
  }

  give(c, item) {
    if (c.state !== 'ordered') return false;
    const need = c.order.filter((o) => o.type === item.type).length;
    const got = c.received.filter((r) => r.type === item.type).length;
    if (got >= need) { if (this.say) this.say('Этого не заказывали!'); sfx.bad(); return false; }
    c.received.push(item);
    c.squash = 0.2;
    this.fx.sparkle(c.x, c.y - 120, 8);
    sfx.pop();
    if (c.received.length >= c.order.length) this.finish(c, false);
    return true;
  }

  autoServe(item) {
    for (const c of this.customers) if (this.give(c, item)) return true;
    return false;
  }

  finish(c, timeout) {
    if (c.state === 'leaving') return;
    const used = new Set();
    let total = 0;
    let pay = 0;
    let tip = 0;
    const ratio = Math.max(0, c.patience / c.max);
    c.order.forEach((o) => {
      let best = -1;
      let bi = -1;
      c.received.forEach((r, j) => {
        if (used.has(j) || r.type !== o.type) return;
        const s = scoreItem(o, r);
        if (s > best) { best = s; bi = j; }
      });
      if (bi >= 0) {
        used.add(bi);
        total += best;
        const price = priceOf(o);
        pay += price * (0.4 + 0.6 * (best / 100));
        tip += price * Math.max(0, (best - 60) / 100) * (0.5 + 0.5 * ratio) * this.tipMult;
      }
    });
    const score = total / c.order.length;
    const money = Math.round((pay + tip) * 100) / 100;
    this.tickets = this.tickets.filter((t) => t.cid !== c.id);
    if (this.selected === c.id) this.selected = null;
    c.state = 'leaving';
    c.t = 0;
    c.dir = c.tx < W / 2 ? -1 : 1;
    if (c.received.length) {
      this.served++;
      this.scores.push(score);
      this.earned += money;
      this.tips += tip;
      c.exitMood = score >= 60 ? 1 : score >= 35 ? 0.45 : 0.1;
      this.fx.text(c.x, c.y - 250, `+$${money.toFixed(2)}`, '#ffe14a');
      this.fx.text(c.x, c.y - 280, grade(score), '#ffffff');
      this.fx.sparkle(c.x, c.y - 140, 16, score >= 78 ? '#fff6a0' : '#bfefff');
      sfx.coin();
    } else {
      this.lost++;
      c.exitMood = 0;
      this.fx.text(c.x, c.y - 250, timeout ? 'Не дождался!' : 'Фу!', '#ff9a9a');
      sfx.bad();
    }
  }
}
