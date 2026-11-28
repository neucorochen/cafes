// Меню, цены, улучшения. Все названия и рецепты — оригинальные.

export const INGR = {
  bun_bottom: { name: 'Нижняя булочка', h: 20, color: '#f0b25a' },
  patty: { name: 'Котлета', h: 17, color: '#7a4426' },
  cheese: { name: 'Сыр', h: 6, color: '#ffd21f' },
  lettuce: { name: 'Салат', h: 9, color: '#78d94a' },
  tomato: { name: 'Помидор', h: 9, color: '#ff5547' },
  onion: { name: 'Лук', h: 6, color: '#d9b8ff' },
  pickle: { name: 'Огурчик', h: 6, color: '#8fc43e' },
  bacon: { name: 'Бекон', h: 6, color: '#d9534f' },
  ketchup: { name: 'Кетчуп', h: 5, color: '#e8332a' },
  mustard: { name: 'Горчица', h: 5, color: '#f2c300' },
  aeroSauce: { name: 'Аэро-соус', h: 5, color: '#3ec6ff' },
  bun_top: { name: 'Верхняя булочка', h: 26, color: '#f4bd68' },
};

// Доступны с первого дня
export const BASE_ING = ['cheese', 'lettuce', 'tomato', 'ketchup'];
// Канонический порядок начинок (и порядок плиток в интерфейсе)
export const EXTRA_ORDER = ['cheese', 'lettuce', 'tomato', 'onion', 'pickle', 'bacon', 'ketchup', 'mustard', 'aeroSauce'];

export const FROSTINGS = {
  pink: { name: 'Розовая глазурь', color: '#ff8fc4' },
  choc: { name: 'Шоколадная глазурь', color: '#7b4a2d' },
  mint: { name: 'Мятная глазурь', color: '#6fe8c8' },
  blue: { name: 'Голубая глазурь', color: '#6ec8ff' },
};

export const FLAVORS = {
  cola: { name: 'Кола', color: '#7a3b1e' },
  lemon: { name: 'Лимонад', color: '#fff06a' },
  berry: { name: 'Ягодный', color: '#e0407f' },
  mint: { name: 'Мятный', color: '#52e0b4' },
};

export const PRICES = { burger: 5, fries: 2.5, pastry: 3, drink: 2 };

export const DONENESS = {
  medium: { name: 'средняя', target: 0.62 },
  well: { name: 'сильная', target: 0.9 },
};

// Магазин: id вида «категория:ключ»
export const SHOP = [
  { id: 'ing:onion', cat: 'Ингредиенты', name: 'Лук', desc: 'Новая начинка для бургеров', price: 25, icon: 'onion' },
  { id: 'ing:pickle', cat: 'Ингредиенты', name: 'Огурчики', desc: 'Хрустящие кружочки', price: 30, icon: 'pickle' },
  { id: 'ing:bacon', cat: 'Ингредиенты', name: 'Бекон', desc: 'Для настоящих гурманов', price: 45, icon: 'bacon' },
  { id: 'ing:mustard', cat: 'Ингредиенты', name: 'Горчица', desc: 'Золотой соус', price: 25, icon: 'mustard' },
  { id: 'ing:aeroSauce', cat: 'Ингредиенты', name: 'Аэро-соус', desc: 'Голубой фирменный соус', price: 50, icon: 'aeroSauce' },
  { id: 'fro:choc', cat: 'Выпечка', name: 'Шоколадная глазурь', desc: 'Для пончиков и маффинов', price: 35, color: '#7b4a2d' },
  { id: 'fro:mint', cat: 'Выпечка', name: 'Мятная глазурь', desc: 'Свежий аквамарин', price: 40, color: '#6fe8c8' },
  { id: 'fro:blue', cat: 'Выпечка', name: 'Голубая глазурь', desc: 'Цвет неба', price: 40, color: '#6ec8ff' },
  { id: 'fla:berry', cat: 'Напитки', name: 'Ягодный сок', desc: 'Новый кран с напитком', price: 35, color: '#e0407f' },
  { id: 'fla:mint', cat: 'Напитки', name: 'Мятный лимонад', desc: 'Ещё один кран', price: 40, color: '#52e0b4' },
  { id: 'up:grill', cat: 'Улучшения', name: 'Большой гриль', desc: '+2 места для котлет', price: 90, color: '#9bb3c2' },
  { id: 'up:oven', cat: 'Улучшения', name: 'Четвёртая духовка', desc: 'Больше выпечки одновременно', price: 90, color: '#ffb35c' },
  { id: 'up:patience', cat: 'Улучшения', name: 'Уютный зал', desc: 'Клиенты терпят на 25% дольше', price: 120, color: '#7ed957' },
  { id: 'up:tips', cat: 'Улучшения', name: 'Блестящий сервис', desc: 'Чаевые больше на 25%', price: 100, color: '#ffd23f' },
];
