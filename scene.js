import { W, H } from './config.js';

// Менеджер сцен с плавным «светлым» переходом.
export class SceneManager {
  constructor(game) {
    this.game = game;
    this.scenes = {};
    this.cur = null;
    this.pending = null;
    this.fade = 0;
    this.dir = 0; // 1 — затемняем, -1 — проявляем
  }

  register(o) { Object.assign(this.scenes, o); }

  go(name, arg) {
    if (!this.cur) {
      this.set(name, arg);
      this.fade = 1;
      this.dir = -1;
      return;
    }
    this.pending = { name, arg };
    this.dir = 1;
  }

  set(name, arg) {
    this.cur = this.scenes[name];
    if (this.cur.enter) this.cur.enter(arg);
  }

  update(dt) {
    if (this.dir === 1) {
      this.fade += dt * 4;
      if (this.fade >= 1) {
        this.fade = 1;
        this.set(this.pending.name, this.pending.arg);
        this.dir = -1;
      }
    } else if (this.dir === -1) {
      this.fade -= dt * 3;
      if (this.fade <= 0) { this.fade = 0; this.dir = 0; }
    }
    if (this.cur) this.cur.update(dt);
  }

  draw(ctx) {
    if (this.cur) this.cur.draw(ctx);
    if (this.fade > 0) {
      ctx.fillStyle = `rgba(230,250,255,${this.fade})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  onDown(x, y) { if (this.dir === 0 && this.cur && this.cur.onDown) this.cur.onDown(x, y); }
  onMove(x, y) { if (this.cur && this.cur.onMove) this.cur.onMove(x, y); }
  onUp(x, y) { if (this.dir === 0 && this.cur && this.cur.onUp) this.cur.onUp(x, y); }
  onKey(k, e) { if (this.cur && this.cur.onKey) this.cur.onKey(k, e); }
}
