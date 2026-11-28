import { W } from './config.js';
import { Ambient, drawSky, THEMES, glass, txt } from './aero.js';
import { Button, handleDown, handleUp } from './widgets.js';
import { sfx } from './audio.js';
import { save as persist } from './save.js';

export class SummaryScene {
  constructor(game) {
    this.game = game;
    this.ambient = new Ambient(20);
    this.t = 0;
    this.mx = 0;
    this.my = 0;
    this.btns = [];
    this.s = null;
  }

  enter(session) {
    this.s = session;
    const save = this.game.save;
    save.money = Math.round((save.money + session.earned) * 100) / 100;
    save.served += session.served;
    save.day += 1;
    persist(save);
    this.avg = session.scores.length ? session.scores.reduce((a, b) => a + b, 0) / session.scores.length : 0;
    this.stars = session.scores.length ? Math.max(1, Math.min(5, Math.round(this.avg / 20))) : 0;
    this.btns = [new Button(W / 2 - 150, 560, 300, 64, 'В магазин', () => this.game.scenes.go('shop'), { color: '#4cd964' })];
    sfx.ding();
  }

  update(dt) { this.t += dt; this.ambient.update(dt); }
  onDown(x, y) { this.mx = x; this.my = y; handleDown(this.btns, x, y); }
  onMove(x, y) { this.mx = x; this.my = y; }
  onUp(x, y) { handleUp(this.btns, x, y); }

  draw(ctx) {
    drawSky(ctx, this.t, THEMES.warm);
    this.ambient.draw(ctx);
    const s = this.s;
    glass(ctx, W / 2 - 330, 60, 660, 470, 40, { tint: '#ffffff', alpha: 0.5 });
    txt(ctx, `День ${s.day} завершён!`, W / 2, 120, { size: 46, weight: '900', color: '#0d6a96' });
    txt(ctx, '★'.repeat(this.stars) + '☆'.repeat(5 - this.stars), W / 2, 190, { size: 56, color: '#ffc928', stroke: 6, strokeColor: '#fff' });
    const rows = [
      ['Обслужено клиентов', String(s.served)],
      ['Ушли недовольными', String(s.lost)],
      ['Средняя оценка блюд', `${Math.round(this.avg)}%`],
      ['Чаевые', `$${s.tips.toFixed(2)}`],
      ['Заработано за день', `$${s.earned.toFixed(2)}`],
      ['Всего в копилке', `$${this.game.save.money.toFixed(2)}`],
    ];
    rows.forEach(([a, b], i) => {
      txt(ctx, a, W / 2 - 250, 258 + i * 42, { size: 22, align: 'left', weight: '700', color: '#27506a' });
      txt(ctx, b, W / 2 + 250, 258 + i * 42, { size: 24, align: 'right', weight: '900', color: i >= 4 ? '#c47a00' : '#06415c' });
    });
    for (const b of this.btns) b.draw(ctx, this.mx, this.my);
  }
}
