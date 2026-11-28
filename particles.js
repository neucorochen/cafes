import { FONT } from './config.js';

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);

// Лёгкая система частиц: пузыри, искры, брызги, пар, всплывающий текст.
export class Particles {
  constructor() { this.list = []; }

  clear() { this.list = []; }

  add(p) {
    this.list.push(Object.assign({
      x: 0, y: 0, vx: 0, vy: 0, g: 0, life: 1, age: 0, size: 4,
      color: '#ffffff', kind: 'dot', rot: 0, vr: 0, drag: 0, grow: 0, text: '',
    }, p));
  }

  bubbles(x, y, n = 6, spread = 20) {
    for (let i = 0; i < n; i++) {
      this.add({ kind: 'bubble', x: x + rand(-spread, spread), y, vx: rand(-12, 12), vy: -rand(30, 100), life: rand(0.8, 1.8), size: rand(3, 9) });
    }
  }

  sparkle(x, y, n = 10, color = '#fff6a0') {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU);
      const s = rand(60, 220);
      this.add({ kind: 'star', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 200, drag: 2.2, life: rand(0.5, 1), size: rand(4, 9), color, rot: rand(0, TAU), vr: rand(-6, 6) });
    }
  }

  splash(x, y, color = '#6ec8ff', n = 10) {
    for (let i = 0; i < n; i++) {
      this.add({ kind: 'dot', x, y, vx: rand(-130, 130), vy: -rand(80, 280), g: 900, life: rand(0.4, 0.8), size: rand(2, 5), color });
    }
  }

  steam(x, y, color = '255,255,255', size = 10) {
    this.add({ kind: 'puff', x: x + rand(-6, 6), y, vx: rand(-8, 8), vy: -rand(25, 55), life: rand(0.8, 1.4), size, grow: 22, color });
  }

  text(x, y, str, color = '#ffffff') {
    this.add({ kind: 'text', x, y, vy: -46, life: 1.5, text: str, color, size: 26 });
  }

  update(dt) {
    for (const p of this.list) {
      p.age += dt;
      p.vy += p.g * dt;
      if (p.drag) { const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.size += p.grow * dt;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }

  draw(ctx) {
    for (const p of this.list) {
      const a = 1 - p.age / p.life;
      ctx.save();
      if (p.kind === 'bubble') {
        ctx.globalAlpha = Math.min(1, a * 1.5);
        ctx.strokeStyle = 'rgba(255,255,255,.95)';
        ctx.fillStyle = 'rgba(190,240,255,.35)';
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.9)';
        ctx.beginPath(); ctx.arc(p.x - p.size * 0.3, p.y - p.size * 0.3, p.size * 0.25, 0, TAU); ctx.fill();
      } else if (p.kind === 'star') {
        ctx.globalAlpha = a;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        const s = p.size;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? s : s * 0.28;
          const ang = (i * Math.PI) / 4;
          ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        }
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'puff') {
        ctx.globalAlpha = a * 0.5;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
        g.addColorStop(0, `rgba(${p.color},.8)`);
        g.addColorStop(1, `rgba(${p.color},0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
      } else if (p.kind === 'text') {
        ctx.globalAlpha = Math.min(1, a * 2);
        ctx.font = `800 ${p.size}px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 6;
        ctx.strokeStyle = 'rgba(0,70,110,.85)';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
      } else {
        ctx.globalAlpha = Math.min(1, a * 1.6);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
  }
}
