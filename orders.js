// Генерация заказов и оценка готовых блюд.
import { INGR, BASE_ING, EXTRA_ORDER, FROSTINGS, FLAVORS, PRICES, DONENESS } from './menu.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export const TYPE_NAMES = { burger: 'Бургер', fries: 'Картошка', pastry: 'Выпечка', drink: 'Напиток' };

export const has = (save, key) => save.unlocked.includes(key);
export const availIngredients = (save) => EXTRA_ORDER.filter((id) => BASE_ING.includes(id) || has(save, 'ing:' + id));
export const availFrostings = (save) => Object.keys(FROSTINGS).filter((k) => k === 'pink' || has(save, 'fro:' + k));
export const availFlavors = (save) => Object.keys(FLAVORS).filter((k) => k === 'cola' || k === 'lemon' || has(save, 'fla:' + k));
export function availTypes(day) {
  const t = ['burger', 'drink'];
  if (day >= 2) t.push('fries');
  if (day >= 3) t.push('pastry');
  return t;
}

function genBurger(save) {
  const ex = availIngredients(save);
  const k = 1 + Math.floor(Math.random() * Math.min(ex.length, 1 + Math.ceil(save.day / 2)));
  const extras = shuffle(ex).slice(0, Math.min(k, 5));
  extras.sort((a, b) => EXTRA_ORDER.indexOf(a) - EXTRA_ORDER.indexOf(b));
  return {
    type: 'burger',
    layers: ['bun_bottom', 'patty', ...extras, 'bun_top'],
    doneness: save.day >= 3 ? pick(['medium', 'medium', 'well']) : 'medium',
  };
}

export function genOrder(save) {
  const day = save.day;
  const types = availTypes(day);
  let n = 1;
  if (Math.random() < Math.min(0.8, 0.35 + day * 0.08)) n++;
  if (day >= 3 && Math.random() < Math.min(0.5, day * 0.07)) n++;
  if (day >= 6 && Math.random() < 0.3) n++;
  n = Math.min(n, types.length);
  return shuffle(types).slice(0, n).map((t) => {
    switch (t) {
      case 'burger': return genBurger(save);
      case 'fries': return { type: 'fries', salted: Math.random() < 0.75 };
      case 'pastry': return {
        type: 'pastry', kind: pick(['donut', 'muffin']),
        frosting: Math.random() < 0.8 ? pick(availFrostings(save)) : null,
        sprinkles: Math.random() < 0.45,
      };
      default: return { type: 'drink', flavor: pick(availFlavors(save)), ice: Math.random() < 0.6 };
    }
  });
}

export function priceOf(o) {
  if (o.type === 'burger') return PRICES.burger + (o.layers.length - 3) * 0.6;
  return PRICES[o.type];
}

function lcs(a, b) {
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return dp[a.length][b.length];
}

// Оценка 0..100 того, насколько готовое блюдо соответствует заказу
export function scoreItem(o, m) {
  switch (o.type) {
    case 'burger': {
      const layerScore = lcs(o.layers, m.layers) / Math.max(o.layers.length, m.layers.length);
      const target = DONENESS[o.doneness || 'medium'].target;
      let cookQ = m.layers.includes('patty') ? clamp(1 - Math.abs((m.cook || 0) - target) / 0.45) : 0;
      cookQ *= 1 - clamp((m.uneven || 0) * 0.5);
      return Math.round(100 * (0.65 * layerScore + 0.35 * cookQ));
    }
    case 'fries': {
      const cookQ = clamp(1 - Math.abs((m.cook || 0) - 0.65) / 0.4);
      const salt = !!o.salted === !!m.salted ? 1 : 0.3;
      const amt = m.amount > 46 ? 0.8 : clamp((m.amount || 0) / 28);
      return Math.round(100 * (0.5 * cookQ + 0.25 * salt + 0.25 * amt));
    }
    case 'pastry': {
      const bakeQ = clamp(1 - Math.abs((m.bake || 0) - 0.62) / 0.4);
      const fro = (o.frosting || null) === (m.frosting || null) ? 1 : (m.frosting ? 0.25 : 0);
      const spr = !!o.sprinkles === !!m.sprinkles ? 1 : 0.3;
      let s = 100 * (0.4 * bakeQ + 0.4 * fro + 0.2 * spr);
      if (o.kind !== m.kind) s *= 0.35;
      return Math.round(s);
    }
    case 'drink': {
      const flav = o.flavor === m.flavor ? clamp(m.purity !== undefined ? (m.purity - 0.5) / 0.4 : 1) : 0.1;
      const fillQ = clamp(1 - Math.abs((m.fill || 0) - 0.85) / 0.35);
      const hasIce = (m.ice || 0) >= 3;
      const iceQ = !!o.ice === hasIce ? 1 : 0.3;
      const lid = m.lid ? 1 : 0;
      return Math.round(100 * (0.4 * flav + 0.3 * fillQ + 0.2 * iceQ + 0.1 * lid));
    }
    default: return 0;
  }
}

export const grade = (s) => (s >= 92 ? 'Идеально!' : s >= 78 ? 'Отлично!' : s >= 58 ? 'Неплохо' : s > 0 ? 'Так себе...' : 'Фу!');

// Подробное описание позиции заказа для подсказки
export function describe(o) {
  switch (o.type) {
    case 'burger': {
      const L = o.layers.map((id, i) => ({ t: `${i + 1}. ${INGR[id].name}`, c: INGR[id].color }));
      L.push({ t: `Прожарка: ${DONENESS[o.doneness || 'medium'].name}`, c: '#7a4426' });
      return L;
    }
    case 'fries': return [{ t: 'Картошка фри', c: '#f0b030' }, { t: o.salted ? 'С солью' : 'Без соли', c: '#8aa4b3' }];
    case 'pastry': return [
      { t: o.kind === 'donut' ? 'Пончик' : 'Маффин', c: '#d98f3a' },
      { t: o.frosting ? FROSTINGS[o.frosting].name : 'Без глазури', c: o.frosting ? FROSTINGS[o.frosting].color : '#9db4bf' },
      { t: o.sprinkles ? 'С посыпкой' : 'Без посыпки', c: '#e0407f' },
    ];
    default: return [
      { t: FLAVORS[o.flavor].name, c: FLAVORS[o.flavor].color },
      { t: o.ice ? 'Со льдом' : 'Без льда', c: '#3ec6ff' },
      { t: 'Крышка + трубочка', c: '#9db4bf' },
    ];
  }
}
