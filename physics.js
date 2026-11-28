// Небольшой 2D-физический движок: круглые тела, гравитация, столкновения,
// трение, вращение при качении и произвольный «контейнер» (стенки + пол).

export class Body {
  constructor(o = {}) {
    Object.assign(this, {
      x: 0, y: 0, vx: 0, vy: 0, r: 6, angle: 0, av: 0,
      rest: 0.25, fric: 0.5, age: 0, life: Infinity, data: null, still: 0, dead: false,
    }, o);
    this.m = o.m !== undefined ? o.m : this.r * this.r;
  }
}

export class World {
  /**
   * container: { left(y), right(y), floor | floorAt(x) } — всё необязательно
   */
  constructor(o = {}) {
    this.g = o.gravity !== undefined ? o.gravity : 1500;
    this.container = o.container || null;
    this.onImpact = o.onImpact || null;
    this.bodies = [];
  }

  add(b) { this.bodies.push(b); return b; }
  clear() { this.bodies = []; }

  step(dt) {
    dt = Math.min(dt, 1 / 30);
    const N = 3;
    const h = dt / N;
    const B = this.bodies;
    const c = this.container;
    for (let s = 0; s < N; s++) {
      for (const b of B) {
        b.vy += this.g * h;
        b.vx *= 1 - 0.4 * h;
        b.vy *= 1 - 0.05 * h;
        b.x += b.vx * h;
        b.y += b.vy * h;
        b.angle += b.av * h;
      }
      // круг-круг
      for (let i = 0; i < B.length; i++) {
        const a = B[i];
        for (let j = i + 1; j < B.length; j++) {
          const b = B[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const rr = a.r + b.r;
          const d2 = dx * dx + dy * dy;
          if (d2 >= rr * rr || d2 === 0) continue;
          const d = Math.sqrt(d2);
          const nx = dx / d;
          const ny = dy / d;
          const ov = rr - d;
          const im = 1 / a.m;
          const jm = 1 / b.m;
          const tm = im + jm;
          a.x -= (nx * ov * im) / tm;
          a.y -= (ny * ov * im) / tm;
          b.x += (nx * ov * jm) / tm;
          b.y += (ny * ov * jm) / tm;
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const e = Math.min(a.rest, b.rest);
            const jj = (-(1 + e) * vn) / tm;
            a.vx -= jj * nx * im; a.vy -= jj * ny * im;
            b.vx += jj * nx * jm; b.vy += jj * ny * jm;
            const tx = -ny;
            const ty = nx;
            const vt = rvx * tx + rvy * ty;
            const f = vt * 0.08;
            a.vx += f * tx; a.vy += f * ty;
            b.vx -= f * tx; b.vy -= f * ty;
            a.av += vt * 0.002;
            b.av += vt * 0.002;
          }
        }
      }
      if (c) {
        for (const b of B) {
          const fl = c.floorAt ? c.floorAt(b.x) : c.floor;
          if (fl !== undefined && b.y + b.r > fl) {
            b.y = fl - b.r;
            if (b.vy > 60 && this.onImpact) this.onImpact(b, b.vy);
            b.vy = Math.abs(b.vy) < 80 ? 0 : -b.vy * b.rest;
            b.vx *= Math.max(0, 1 - b.fric * h * 14);
            b.av += (b.vx / b.r - b.av) * Math.min(1, h * 18);
          }
          if (c.left) {
            const L = c.left(b.y);
            if (b.x - b.r < L) { b.x = L + b.r; b.vx = Math.abs(b.vx) * b.rest * 0.6; }
          }
          if (c.right) {
            const R = c.right(b.y);
            if (b.x + b.r > R) { b.x = R - b.r; b.vx = -Math.abs(b.vx) * b.rest * 0.6; }
          }
        }
      }
    }
    for (const b of B) b.age += dt;
    this.bodies = this.bodies.filter((b) => b.age < b.life && b.y < 2000 && !b.dead);
  }
}
