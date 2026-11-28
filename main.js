import { W, H } from './config.js';
import { Input } from './input.js';
import { SceneManager } from './scene.js';
import { load, save } from './save.js';
import { TitleScene } from './title.js';
import { DayScene } from './day.js';
import { SummaryScene } from './summary.js';
import { ShopScene } from './shop.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const dpr = Math.min(2, window.devicePixelRatio || 1);
canvas.width = W * dpr;
canvas.height = H * dpr;

const game = { ctx, canvas, save: load(), scenes: null, time: 0 };
game.scenes = new SceneManager(game);
game.scenes.register({
  title: new TitleScene(game),
  day: new DayScene(game),
  summary: new SummaryScene(game),
  shop: new ShopScene(game),
});
new Input(canvas, game.scenes);
window.addEventListener('beforeunload', () => save(game.save));
game.scenes.go('title');

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  game.scenes.update(dt);
  game.scenes.draw(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
