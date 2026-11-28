import { glossButton } from './aero.js';
import { sfx } from './audio.js';

export class Button {
  constructor(x, y, w, h, label, fn, o = {}) {
    Object.assign(this, { x, y, w, h, label, fn, o });
    this.visible = true;
    this.down = false;
  }
  has(px, py) {
    return this.visible && px >= this.x && px <= this.x + this.w && py >= this.y && py <= this.y + this.h;
  }
  draw(ctx, mx, my) {
    if (!this.visible) return;
    glossButton(ctx, this.x, this.y, this.w, this.h, this.label, { ...this.o, hover: this.has(mx, my), pressed: this.down });
  }
}

export function handleDown(buttons, x, y) {
  for (const b of buttons) if (b.has(x, y)) { b.down = true; return b; }
  return null;
}

export function handleUp(buttons, x, y) {
  let hit = null;
  for (const b of buttons) {
    if (b.down && b.has(x, y)) hit = b;
    b.down = false;
  }
  if (hit) { sfx.click(); hit.fn(); }
  return hit;
}
