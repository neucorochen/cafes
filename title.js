import { W, H } from './config.js';
import { Ambient, drawSky, THEMES, glass, txt } from './aero.js';
import { drawItem } from './items.js';
import { Button, handleDown, handleUp } from './widgets.js';
import { fresh, save as persist } from './save.js';

const FOODS = [
  { type: 'burger', layers: ['bun_bottom', 'patty', 'cheese', 'lettuce', 'tomato', 'ketchup', 'bun_top'], cook: 0.62, x: 230, y: 560, s: 1.2 },
  { type: 'fries', cook: 0.65, amount: 34, salted: true, x: 450, y: 600, s: 1.3 },
  { type: 'pastry', kind: 'donut', bake: 0.62, frosting: 'pink', sprinkles: true, x: 830, y: 610, s: 1.6 },
  { type: 'drink', flavor: 'berry', fill: 0.85, ice: 3, lid: true, x: 1050, y: 600, s: 1.7 },
];

export class TitleScene {
  constructor(game) {
    this.game = game;
    this.ambient = new Ambient(26);
    this.t = 0;
    this.mx = 0;
    this.my = 0;
    this.btns = [];
  }

  enter() {
    const g = this.game;
    const cont = g.save.day > 1 || g.save.money > 0;
    this.btns = [
      new Button(W / 2 - 170, 400, 340, 66, cont ? `Продолжить · день ${g.save.day}` : 'Играть', () => g.scenes.go('day'), { color: '#4cd964' }),
    ];
    if (cont) {
      this.btns.push(new Button(W / 2 - 120, 484, 240, 50, 'Новая игра', () => {
        g.save = Object.assign(g.save, fresh());
        persist(g.save);
        g.scenes.go('day');
      }, { color: '#ff9a3c', size: 20 }));
    }
  }

  update(dt) { this.t += dt; this.ambient.update(dt); }
  onDown(x, y) { this.mx = x; this.my = y; handleDown(this.btns, x, y); }
  onMove(x, y) { this.mx = x; this.my = y; }
  onUp(x, y) { this.mx = x; this.my = y; handleUp(this.btns, x, y); }

  draw(ctx) {
    drawSky(ctx, this.t, THEMES.day);
    this.ambient.draw(ctx);
    FOODS.forEach((f, i) => drawItem(ctx, f, f.x, f.y + Math.sin(this.t * 1.6 + i) * 8, f.s));
    glass(ctx, W / 2 - 380, 90, 760, 250, 50, { tint: '#ffffff', alpha: 0.4 });
    txt(ctx, 'AERO DINER', W / 2, 190, { size: 112, weight: '900', color: '#ffffff', stroke: 14, strokeColor: '#1ba3e0', shadow: true });
    txt(ctx, 'AERO DINER', W / 2, 186, { size: 112, weight: '900', color: 'rgba(255,255,255,.0)' });
    txt(ctx, 'Кулинарная игра в стиле Frutiger Aero', W / 2, 282, { size: 26, weight: '700', color: '#0d6a96' });
    txt(ctx, 'бургеры · картошка · выпечка · напитки', W / 2, 316, { size: 18, weight: '600', color: '#27506a' });
    for (const b of this.btns) b.draw(ctx, this.mx, this.my);
    txt(ctx, 'Мышь или палец. Клавиши 1–6 — станции, P — пауза.', W / 2, H - 24, { size: 14, weight: '600', color: '#27506a' });
  }
}
