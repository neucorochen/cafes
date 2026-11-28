import { W, H } from './config.js';

// Переводит события указателя (мышь/тач) в логические координаты 1280x720.
export class Input {
  constructor(canvas, target) {
    this.canvas = canvas;
    this.target = target;
    this.x = -1;
    this.y = -1;
    this.down = false;
    const pos = (e) => {
      const r = canvas.getBoundingClientRect();
      this.x = ((e.clientX - r.left) * W) / r.width;
      this.y = ((e.clientY - r.top) * H) / r.height;
    };
    canvas.addEventListener('pointerdown', (e) => {
      pos(e);
      this.down = true;
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
      target.onDown(this.x, this.y);
      e.preventDefault();
    });
    canvas.addEventListener('pointermove', (e) => {
      pos(e);
      target.onMove(this.x, this.y);
    });
    const up = (e) => {
      pos(e);
      if (!this.down) return;
      this.down = false;
      target.onUp(this.x, this.y);
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    window.addEventListener('keydown', (e) => target.onKey(e.key, e));
  }
}
