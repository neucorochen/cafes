import { Station } from './station.js';
import { W } from './config.js';
import { glass, txt, bar, TAU } from './aero.js';
import { drawItem } from './items.js';
import { drawCustomer } from './customers.js';

export class Counter extends Station {
  constructor(day) {
    super(day);
    this.name = 'Касса';
    this.theme = 'day';
  }

  hit(c, x, y) { return x > c.x - 80 && x < c.x + 80 && y > c.y - 215 && y < c.y + 5; }

  badge() { return this.s.customers.filter((c) => c.state === 'waiting').length; }

  onDown(x, y) {
    for (const c of this.s.customers) {
      if (c.state === 'waiting' && this.hit(c, x, y)) {
        this.s.takeOrder(c);
        this.fx.sparkle(c.x, c.y - 150, 12);
        return;
      }
    }
  }

  onTrayDrop(item, x, y) {
    for (const c of this.s.customers) if (this.hit(c, x, y)) return this.s.give(c, item);
    return false;
  }

  draw(ctx) {
    this.bg(ctx);
    // тент
    for (let i = 0; i < 16; i++) {
      const x = i * 80;
      ctx.fillStyle = i % 2 ? '#ffffff' : '#29c3f5';
      ctx.beginPath();
      ctx.moveTo(x, 150); ctx.lineTo(x + 80, 150); ctx.lineTo(x + 80, 196);
      ctx.arc(x + 40, 196, 40, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
    }
    const ag = ctx.createLinearGradient(0, 150, 0, 236);
    ag.addColorStop(0, 'rgba(255,255,255,.55)');
    ag.addColorStop(0.5, 'rgba(255,255,255,.05)');
    ag.addColorStop(1, 'rgba(0,80,140,.18)');
    ctx.fillStyle = ag;
    ctx.fillRect(0, 150, W, 90);

    const drag = this.day.drag && this.day.drag.moved ? this.day.drag : null;
    for (const c of this.s.customers) {
      if (drag && c.state === 'ordered' && this.hit(c, this.mx, this.my)) {
        ctx.save();
        ctx.globalAlpha = 0.5 + Math.sin(this.t * 8) * 0.2;
        ctx.fillStyle = '#fff6a0';
        ctx.beginPath(); ctx.ellipse(c.x, c.y - 100, 90, 125, 0, 0, TAU); ctx.fill();
        ctx.restore();
      }
      drawCustomer(ctx, c, this.t, this.mx, this.my);
    }

    // стойка
    const cg = ctx.createLinearGradient(0, 556, 0, 604);
    cg.addColorStop(0, '#d9faff');
    cg.addColorStop(1, '#6fd6f5');
    ctx.fillStyle = cg;
    ctx.fillRect(0, 556, W, 50);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.fillRect(0, 556, W, 4);
    const fg = ctx.createLinearGradient(0, 606, 0, 720);
    fg.addColorStop(0, 'rgba(50,190,240,.95)');
    fg.addColorStop(1, 'rgba(10,120,190,.95)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, 606, W, 120);
    glass(ctx, 20, 612, W - 40, 28, 14, { tint: '#ffffff', alpha: 0.25, shadow: false });
    txt(ctx, '✦  AERO DINER  ✦  свежо · стеклянно · вкусно  ✦', W / 2, 626, { size: 15, color: '#ffffff', weight: '800', shadow: true });

    // пузыри заказов и шкалы терпения
    for (const c of this.s.customers) {
      if (c.state === 'leaving' || c.state === 'arriving') continue;
      const ratio = Math.max(0, c.patience / c.max);
      bar(ctx, c.x - 45, c.y - 220, 90, 10, ratio, ratio > 0.5 ? '#5be37a' : ratio > 0.25 ? '#ffd23f' : '#ff5a4a');
      const by = c.y - 240;
      if (c.state === 'waiting') {
        const bob = Math.sin(this.t * 5) * 3;
        glass(ctx, c.x - 80, by - 54 + bob, 160, 50, 22, { tint: '#ffffff', alpha: 0.7 });
        txt(ctx, 'Нажми — заказ!', c.x, by - 29 + bob, { size: 16, weight: '800' });
      } else {
        const n = c.order.length;
        const w = Math.max(120, n * 74 + 16);
        glass(ctx, c.x - w / 2, by - 98, w, 96, 22, { tint: '#ffffff', alpha: 0.74 });
        const left = {};
        for (const r of c.received) left[r.type] = (left[r.type] || 0) + 1;
        c.order.forEach((o, i) => {
          const ix = c.x - w / 2 + 8 + 37 + i * 74;
          drawItem(ctx, o, ix, by - 14, 0.52);
          if (left[o.type] > 0) {
            left[o.type]--;
            ctx.fillStyle = 'rgba(70,200,110,.92)';
            ctx.beginPath(); ctx.arc(ix + 22, by - 78, 11, 0, TAU); ctx.fill();
            txt(ctx, '✓', ix + 22, by - 77, { size: 15, color: '#fff', weight: '900' });
          }
        });
      }
    }
  }
}
