// Сохранение прогресса в localStorage
const KEY = 'aero-diner-save-v1';

export const fresh = () => ({ day: 1, money: 0, unlocked: [], best: 0, served: 0 });

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && typeof s.day === 'number') return Object.assign(fresh(), s);
  } catch (e) { /* ignore */ }
  return fresh();
}

export function save(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
}
