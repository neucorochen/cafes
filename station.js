import { drawSky, THEMES } from './aero.js';

// Базовый класс станции. Все станции обновляются каждый кадр (еда готовится
// в фоне), но рисуются и порождают частицы только когда открыты.
export class Station {
  constructor(day) {
    this.day = day;
    this.name = '';
    this.theme = 'day';
    this.hintType = null;
    this.sayText = '';
    this.sayT = 0;
  }

  get s() { return this.day.session; }
  get fx() { return this.day.fx; }
  get active() { return this.day.stations[this.day.cur] === this; }
  get mx() { return this.day.mx; }
  get my() { return this.day.my; }
  get t() { return this.day.t; }

  say(text) { this.sayText = text; this.sayT = 1.8; }
  // безопасно вызывать эффекты — рисуются только на активной станции
  emit(name, ...args) { if (this.active) this.fx[name](...args); }
  bg(ctx) {
    drawSky(ctx, this.day.t, THEMES[this.theme]);
    this.day.ambient.draw(ctx);
  }

  enter() {}
  update() {}
  draw() {}
  onDown() {}
  onMove() {}
  onUp() {}
  onTrayDrop() { return false; }
  badge() { return 0; }
}

export const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
