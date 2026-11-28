import { W } from './config.js';
import { Ambient, drawSky, THEMES, glass, txt, tile, glossButton } from './aero.js';
import { drawLayer } from './items.js';
import { Button, handleDown, handleUp } from './widgets.js';
import { SHOP } from './menu.js';
import { sfx } from './audio.js';
import { save as persist } from './save.js';
import { inRect } from './station.js';

const CARD = { w: 292, h: 112 };
const cardRect = (i) => ({ x: 40 + (i % 4) * 306, y: 130 + Math.floor(i / 4) * 126, w: CARD.w, h: CARD.h });

export class ShopScene {
  constructor(game) {
    this.game = game;
    this.ambient = new Ambient(20);
    this.t = 0;
    this.mx = 0;
    this.my = 0;
    this.msg = '';
    this.msgT = 0;
    this.btns = [];
  }

  enter() {
    this.btns = [new Button(W / 2 - 150, 648, 300, 56, `Начать день ${this.game.save.day}`, () => this.game.scenes.go('day'), { color: '#4cd964' })];
  }

  update(dt) { this.t += dt; this.ambient.update(dt); if (this.msgT > 0) this.msgT -= dt; }

  onDown(x, y) { this.mx = x; this.my = y; handleDown(this.btns, x, y); }
  onMove(x, y) { this.mx = x; this.my = y; }
  onUp(x, y) {
    if (handleUp(this.btns, x, y)) return;
    const save = this.game.save;
    SHOP.forEach((it, i) => {
      if (!inRect(x, y, cardRect(i)) || save.unlocked.includes(it.id)) return;
      if (save.money < it.price) { this.msg = 'Не хватает денег'; this.msgT = 1.5; sfx.bad(); return; }
      save.money = Math.round((save.money - it.price) * 100) / 100;
      save.unlocked.push(it.id);
      persist(save);
      sfx.coin();
      this.msg = `Куплено: ${it.name}`; this.msgT = 1.5;
    });
  }

  draw(ctx) {
    drawSky(ctx, this.t, THEMES.pink);
    this.ambient.draw(ctx);
    const save = this.game.save;
    txt(ctx, 'Магазин улучшений', W / 2, 52, { size: 44, weight: '900', color: '#0d6a96', stroke: 8, strokeColor: '#fff' });
    glass(ctx, W - 250, 22, 220, 44, 22, { tint: '#fff6c0', alpha: 0.7 });
    txt(ctx, `$ ${save.money.toFixed(2)}`, W - 140, 44, { size: 24, weight: '900', color: '#8a5a00' });
    SHOP.forEach((it, i) => {
      const r = cardRect(i);
      const owned = save.unlocked.includes(it.id);
      const hover = inRect(this.mx, this.my, r) && !owned;
      glass(ctx, r.x, r.y, r.w, r.h, 20, { tint: owned ? '#c8f5cf' : '#ffffff', alpha: hover ? 0.8 : 0.55 });
      // иконка
      glass(ctx, r.x + 12, r.y + 14, 64, 64, 16, { tint: it.color || '#d8f3ff', alpha: 0.7, shadow: false });
      if (it.icon) drawLayer(ctx, it.icon, r.x + 44, r.y + 56, { scale: 0.34 });
      else txt(ctx, it.id.startsWith('up:') ? '★' : '●', r.x + 44, r.y + 46, { size: 32, color: '#fff', shadow: true });
      txt(ctx, it.cat, r.x + 88, r.y + 22, { size: 11, align: 'left', weight: '800', color: '#e0407f' });
      txt(ctx, it.name, r.x + 88, r.y + 42, { size: 16, align: 'left', weight: '800' });
      txt(ctx, it.desc, r.x + 88, r.y + 64, { size: 12, align: 'left', weight: '600', color: '#4a6a7a' });
      if (owned) txt(ctx, 'Куплено ✓', r.x + r.w - 20, r.y + r.h - 18, { size: 15, align: 'right', weight: '900', color: '#1fae5b' });
      else glossButton(ctx, r.x + r.w - 110, r.y + r.h - 36, 98, 28, `$${it.price}`, { color: save.money >= it.price ? '#ff9a3c' : '#9db4bf', size: 15, hover });
    });
    for (const b of this.btns) b.draw(ctx, this.mx, this.my);
    if (this.msgT > 0) txt(ctx, this.msg, W / 2, 616, { size: 20, weight: '800', color: '#c0392b', stroke: 5, strokeColor: '#fff' });
    void tile;
  }
}
