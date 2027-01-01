(() => {
'use strict';

/* ================= helpers ================= */
const KEY = 'chitalnya.v1';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const dkey = (d = new Date()) => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const plural = (n, f) => { const a = Math.abs(n) % 100, b = a % 10; return a > 10 && a < 20 ? f[2] : b > 1 && b < 5 ? f[1] : b === 1 ? f[0] : f[2]; };
const PG = ['страница', 'страницы', 'страниц'], DAYS = ['день', 'дня', 'дней'], BK = ['книга', 'книги', 'книг'];
const FIND = ['находку', 'находки', 'находок'], BKA = ['книгу', 'книги', 'книг'], DAY = 864e5;
const pg = n => `${n} ${plural(n, PG)}`;
const dur = m => m < 60 ? `${m} мин` : `${Math.floor(m / 60)} ч${m % 60 ? ` ${m % 60} мин` : ''}`;
const fmtDate = (d, o = { day: 'numeric', month: 'long' }) => new Date(d).toLocaleDateString('ru-RU', o);

const TYPES = {
  quote: { label: 'Цитата', ph: 'Слова, которые хочется сохранить…', hint: 'приклеить слова автора' },
  note: { label: 'Заметка', ph: 'Мысль, которая пришла во время чтения…', hint: 'записать свою мысль' },
  action: { label: 'Применю', ph: 'Что я сделаю благодаря этой книге…', hint: 'польза для жизни' },
};
const BOOK_COLORS = [['#F7CDBB', '#EDB39C'], ['#F3C3CE', '#E6A5B5'], ['#D6CBEF', '#BFB0E2'], ['#C7DEC5', '#A9C9A7'], ['#F5E3A6', '#E8CF7F'], ['#C5DDED', '#A5C7DE']];
const LEVELS = [0, 30, 100, 250, 500, 900, 1500];
const LEVEL_NAMES = ['Семечко', 'Росток', 'Побег', 'Кустик', 'Деревце', 'Бутон', 'Цветение'];
const THEMES = { peach: ['Персик', '#F8D5DC', '#FBF4EE'], lavender: ['Лаванда', '#E3DBF4', '#F7F4FC'], sage: ['Шалфей', '#D7E7D5', '#F5F8F2'], night: ['Ночь', '#4A3A52', '#1F1B24'] };

const SP = '✦';
const XP_LEVELS = [0, 40, 120, 250, 450, 700, 1000, 1400, 1900, 2500, 3200];
const XP_NAMES = ['Первая страница', 'Закладка', 'Абзац', 'Глава', 'Том', 'Полка', 'Стеллаж', 'Читальный зал', 'Библиотека', 'Хранилище', 'Легенда'];

const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const I = {
  room: svg('<path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>'),
  shelf: svg('<path d="M5 4h4v16H5zM9 6h4v14H9zM14.5 7.5l3.6-1 3 12.5-3.6 1z"/>'),
  journal: svg('<path d="M4 20l4-1L19 8a2.1 2.1 0 0 0-3-3L5 16zM14 7l3 3"/>'),
  planner: svg('<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
  back: svg('<path d="M15 5l-7 7 7 7"/>'),
  edit: svg('<path d="M4 20l4-1L19 8a2.1 2.1 0 0 0-3-3L5 16zM14 7l3 3"/>'),
  pin: svg('<path d="M9 3h6l-1 6 4 4H6l4-4zM12 13v8"/>'),
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  up: svg('<path d="M6 15l6-6 6 6"/>'),
  down: svg('<path d="M6 9l6 6 6-6"/>'),
  clock: svg('<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M9.5 3h5"/>'),
};

/* ================= state ================= */
const blank = () => ({ v: 1, profile: { name: '', theme: 'peach', goal: 20, yearGoal: 12, onboarded: false }, books: [], entries: [], sessions: [], deleted: {}, updatedAt: 0 });
let S = blank();
try {
  const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (raw && Array.isArray(raw.books)) S = { ...blank(), ...raw, profile: { ...blank().profile, ...raw.profile } };
} catch (e) { /* start fresh */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Не получилось сохранить — память устройства заполнена'); } };
const save = () => { S.updatedAt = Date.now(); store(); touch(); };

let view = 'room', bookId = null, shelfTab = 'reading', jFilter = 'all', jQuery = '', recallId = null;

const bookOf = id => S.books.find(b => b.id === id);
const byStatus = s => S.books.filter(b => b.status === s).sort((a, b) => s === 'want' ? (a.order ?? 0) - (b.order ?? 0) : (b.updatedAt || 0) - (a.updatedAt || 0));
const pagesOn = k => S.sessions.reduce((n, s) => n + (s.date === k ? s.pages : 0), 0);
const totalPages = () => S.sessions.reduce((n, s) => n + s.pages, 0);
const levelOf = p => { let l = 0; LEVELS.forEach((t, i) => { if (p >= t) l = i; }); return l; };
const pct = b => b.pages ? Math.min(100, Math.round((b.page || 0) / b.pages * 100)) : 0;
const readDays = () => new Set(S.sessions.filter(s => s.pages > 0).map(s => s.date).concat((S.game && S.game.frozen) || []));
const runOf = days => { let best = 0, cur = 0, prev = 0; [...days].sort().forEach(k => { const t = Date.parse(k + 'T12:00:00'); cur = prev && Math.round((t - prev) / DAY) === 1 ? cur + 1 : 1; best = Math.max(best, cur); prev = t; }); return best; };
const bestStreak = () => runOf(readDays());
const minutes = () => S.sessions.reduce((n, s) => n + (s.min || 0), 0);
function speed() { let p = 0, m = 0; S.sessions.forEach(s => { if (s.min >= 2 && s.pages > 0) { p += s.pages; m += s.min; } }); return m >= 10 ? p / m * 60 : 0; } // pages per hour
function streak() {
  const days = readDays();
  const d = new Date(); let n = 0;
  if (!days.has(dkey(d))) d.setDate(d.getDate() - 1);
  while (days.has(dkey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* ================= game ================= */
const xpLvl = xp => { let l = 0; XP_LEVELS.forEach((t, i) => { if (xp >= t) l = i; }); return l; };
function initGame(g) {
  const ok = g && typeof g === 'object', n = x => Math.max(0, Math.round(Number(x) || 0));
  const ids = a => (Array.isArray(a) ? a : []).filter((id, i, arr) => ITEMS.some(it => it.id === id) && arr.indexOf(id) === i);
  const seed = totalPages() + S.entries.length * 5 + S.books.filter(b => b.status === 'done').length * 50;
  const fz = a => (Array.isArray(a) ? a : []).filter(k => /^\d{4}-\d\d-\d\d$/.test(k)).slice(-90);
  S.game = ok ? { xp: n(g.xp), coins: n(g.coins), owned: ids(g.owned), hidden: ids(g.hidden), freeze: Math.min(2, n(g.freeze)), frozen: fz(g.frozen), badges: {}, q: { date: String((g.q && g.q.date) || ''), claimed: {} } }
    : { xp: seed, coins: seed, owned: [], hidden: [], freeze: 0, frozen: [], badges: {}, q: { date: '', claimed: {} } };
  if (!ok) return;
  BADGES.forEach(b => { if (g.badges && g.badges[b[0]]) S.game.badges[b[0]] = n(g.badges[b[0]]) || 1; });
  ['read', 'save', 'act', 'note', 'pin', 'rev'].forEach(k => { if (g.q && g.q.claimed && g.q.claimed[k]) S.game.q.claimed[k] = true; });
}
function guard() { // an «оберег» covers missed days, so one busy evening doesn't burn the streak
  const g = S.game; if (!g || !g.freeze) return;
  const days = readDays(), d = new Date(), miss = []; d.setDate(d.getDate() - 1);
  while (!days.has(dkey(d)) && miss.length < 3) { miss.push(dkey(d)); d.setDate(d.getDate() - 1); }
  if (!miss.length || miss.length > g.freeze || !days.has(dkey(d))) return;
  g.freeze -= miss.length; g.frozen = g.frozen.concat(miss).slice(-90); save(); render();
  setTimeout(() => toast('Оберег сохранил твою серию'), 600);
}
let pend = { gain: 0, level: -1, badges: [] };
function award(n) { const b = xpLvl(S.game.xp); S.game.xp += n; S.game.coins += n; pend.gain += n; const a = xpLvl(S.game.xp); if (a > b) pend.level = a; }
function checkBadges() { BADGES.forEach(([id, name, , test]) => { if (!S.game.badges[id] && test()) { S.game.badges[id] = Date.now(); pend.badges.push(name); award(25); } }); }
function cheer(msg) {
  checkBadges(); save(); render();
  const parts = [msg]; if (pend.gain) parts.push(`+${pend.gain} ${SP}`);
  pend.badges.forEach(b => parts.push(`награда «${b}»`));
  const lv = pend.level; if (TG && (pend.gain || lv >= 0)) { try { TG.HapticFeedback.notificationOccurred('success'); } catch (e) { /* old client */ } }
  pend = { gain: 0, level: -1, badges: [] };
  if (lv >= 0 && !root.classList.contains('open')) levelSheet(lv); else if (lv >= 0) parts.push(`уровень ${lv + 1}`);
  toast(parts.filter(Boolean).join(' · '));
}
function quests() {
  const k = dkey(), goal = S.profile.goal, today = t => !!t && dkey(t) === k, cnt = f => S.entries.filter(f).length;
  const pool = [
    { id: 'act', title: 'Сделай одно дело из «Применю»', cur: cnt(e => e.type === 'action' && e.done && today(e.doneAt)), max: 1, reward: 15 },
    { id: 'note', title: 'Запиши мысль своими словами', cur: cnt(e => e.type === 'note' && today(e.createdAt)), max: 1, reward: 10 },
    { id: 'pin', title: 'Приклей что-нибудь на доску', cur: cnt(e => e.pinned && today(e.pinnedAt)), max: 1, reward: 10 },
    { id: 'rev', title: 'Освежи в памяти старую находку', cur: cnt(e => e.rv && today(e.rv.at)), max: 1, reward: 10 },
  ];
  const day = Math.floor(new Date(k + 'T12:00:00').getTime() / 864e5);
  const list = [
    { id: 'read', title: `Прочитай сегодня ${goal} стр.`, cur: pagesOn(k), max: goal, reward: 15 },
    { id: 'save', title: 'Сохрани цитату из книги', cur: cnt(e => e.type === 'quote' && today(e.createdAt)), max: 1, reward: 10 },
    pool[day % 4].id === 'rev' && !S.entries.some(e => Date.now() - e.createdAt > DAY) ? pool[1] : pool[day % 4],
  ];
  const cl = S.game.q.date === k ? S.game.q.claimed : {};
  return list.map(q => ({ ...q, cur: Math.min(q.cur, q.max), done: q.cur >= q.max, claimed: !!cl[q.id] }));
}

/* ================= pieces ================= */
function plantInner(l) {
  const h = [0, 14, 26, 38, 50, 60, 68][l], top = 76 - h;
  let leaves = '';
  for (let i = 0; i < l; i++) {
    const y = 70 - i * 9.5, s = i % 2 ? 1 : -1;
    leaves += `<path d="M50 ${y}c${s * 6}-10 ${s * 18}-11 ${s * 23}-5c${-s * 8} 7 ${-s * 17} 8 ${-s * 23} 5z" fill="var(--leaf)"/>`;
  }
  const flower = l >= 5 ? `<g transform="translate(50 ${top})">${[0, 72, 144, 216, 288].map(a => `<circle r="${l === 6 ? 6 : 4}" cy="${l === 6 ? -8 : -5}" transform="rotate(${a})" fill="var(--petal)"/>`).join('')}<circle r="${l === 6 ? 4.5 : 3}" fill="#F6DE9A"/></g>` : '';
  const stem = l ? `<path d="M50 76V${top}" stroke="var(--stem)" stroke-width="3.2" stroke-linecap="round" fill="none"/>` : `<ellipse cx="50" cy="75" rx="5" ry="3.4" fill="#B98E78"/>`;
  return `${stem}${leaves}${flower}<path d="M35 80h30l-4 17H39z" fill="var(--pot)"/><rect x="31" y="74.5" width="38" height="8" rx="4" fill="var(--pot2)"/>`;
}
const plantSVG = l => `<svg viewBox="0 0 100 100" role="img" aria-label="Растение: ${LEVEL_NAMES[l]}">${plantInner(l)}</svg>`;

const star = (x, y) => `<path d="M${x} ${y - 4}l1.2 2.8 2.8 1.2-2.8 1.2-1.2 2.8-1.2-2.8-2.8-1.2 2.8-1.2z" fill="#F6D98A"/>`;
const ITEMS = [
  { id: 'candle', name: 'Свеча', price: 30, box: '116 88 32 32', draw: () => `<rect x="128" y="101" width="7" height="14.5" rx="1.5" fill="#FBF1DC"/><ellipse cx="131.5" cy="96.5" rx="2.6" ry="4.2" fill="#F6C56B"/>` },
  { id: 'tea', name: 'Чашка чая', price: 40, box: '204 86 36 34', draw: () => `<path d="M219 103q-3-4 0-7M224 103q-3-4 0-7" stroke="#C9B7A8" stroke-width="1.5" fill="none" stroke-linecap="round"/><rect x="215" y="105.5" width="13" height="10" rx="3" fill="#F3B7C5"/><circle cx="229.5" cy="110" r="3" fill="none" stroke="#F3B7C5" stroke-width="1.8"/>` },
  { id: 'rug', name: 'Коврик', price: 50, box: '80 180 200 46', draw: () => `<ellipse cx="180" cy="203" rx="94" ry="17" fill="#F5C9D3"/><ellipse cx="180" cy="203" rx="76" ry="11" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="4 4" opacity=".8"/>` },
  { id: 'picture', name: 'Картина', price: 60, box: '254 36 74 60', draw: () => `<rect x="262" y="44" width="58" height="44" rx="3" fill="#fff"/><rect x="266" y="48" width="50" height="36" fill="#DCEBF3"/><circle cx="304" cy="58" r="5" fill="#F8E3A0"/><path d="M266 84l14-16 10 9 10-13 16 20z" fill="#BFD9BC"/>` },
  { id: 'stars', name: 'Звёзды за окном', price: 70, box: '132 30 96 84', draw: () => [[146, 46], [162, 62], [196, 44], [216, 70], [150, 92], [212, 96], [172, 40]].map(p => star(p[0], p[1])).join('') },
  { id: 'lamp', name: 'Торшер', price: 80, box: '8 68 92 112', draw: () => `<circle cx="53.5" cy="108" r="36" fill="#FBE9A8" opacity=".3"/><rect x="52" y="108" width="3" height="64" fill="#C9A98F"/><ellipse cx="53.5" cy="173" rx="13" ry="3.5" fill="#C9A98F"/><path d="M39 108h29l-7-22H46z" fill="#F8E3A0"/>` },
  { id: 'garland', name: 'Гирлянда', price: 90, box: '60 0 120 34', draw: () => {
    let d = '', b = ''; const c = ['#F3B7C5', '#F8E3A0', '#BFD9BC', '#CFC3EC', '#BBD8EC'];
    for (let x = 0; x <= 360; x += 6) { const y = 5 + 12 * Math.abs(Math.sin(Math.PI * x / 180)); d += (x ? 'L' : 'M') + x + ' ' + y.toFixed(1); if (x % 30 === 12) b += `<circle cx="${x}" cy="${(y + 4).toFixed(1)}" r="3.6" fill="${c[Math.floor(x / 30) % 5]}"/>`; }
    return `<path d="${d}" stroke="#C4B0A2" stroke-width="1.4" fill="none"/>${b}`; } },
  { id: 'shelf', name: 'Полка для книг', price: 100, box: '10 30 110 50', draw: () => {
    const done = S.books.filter(b => b.status === 'done').slice(0, 8); let s = '';
    (done.length ? done : [{ color: 2 }, { color: 4 }]).forEach((b, i) => { const h = 22 + (i * 7) % 11, c = BOOK_COLORS[(Number(b.color) || 0) % 6]; s += `<rect x="${24 + i * 10.5}" y="${70 - h}" width="9" height="${h}" rx="1.5" fill="${c[1]}"/>`; });
    return s + `<rect x="18" y="70" width="94" height="5" rx="2" fill="#C9A98F"/>`; } },
  { id: 'chair', name: 'Кресло', price: 130, box: '240 108 96 76', draw: () => `<rect x="262" y="172" width="5" height="7" fill="#B79F8C"/><rect x="311" y="172" width="5" height="7" fill="#B79F8C"/><rect x="258" y="116" width="62" height="54" rx="18" fill="#CFC3EC"/><rect x="252" y="146" width="74" height="27" rx="10" fill="#DDD3F3"/><rect x="247" y="138" width="14" height="35" rx="7" fill="#C3B5E6"/><rect x="317" y="138" width="14" height="35" rx="7" fill="#C3B5E6"/>` },
  { id: 'cat', name: 'Кот', price: 160, box: '92 150 56 56', draw: () => `<path d="M131 196q14 2 11-11" stroke="#D8C4B8" stroke-width="5" stroke-linecap="round" fill="none"/><ellipse cx="118" cy="189" rx="15" ry="13" fill="#D8C4B8"/><path d="M110 166l1-10 7 6zM126 166l-1-10-7 6z" fill="#D8C4B8"/><circle cx="118" cy="171" r="10" fill="#D8C4B8"/><circle cx="114.5" cy="170.5" r="1.3" fill="#4A3F45"/><circle cx="121.5" cy="170.5" r="1.3" fill="#4A3F45"/><path d="M117 174h2l-1 1.4z" fill="#E6A5B5"/>` },
];
const doneBooks = () => S.books.filter(b => b.status === 'done').length;
const BADGES = [
  ['first', 'Первый шаг', 'отметить чтение', () => S.sessions.length > 0],
  ['p100', 'Сто страниц', 'прочитать 100 стр.', () => totalPages() >= 100],
  ['p500', 'Пятьсот страниц', 'прочитать 500 стр.', () => totalPages() >= 500],
  ['p1000', 'Тысяча страниц', 'прочитать 1000 стр.', () => totalPages() >= 1000],
  ['s3', 'Три дня подряд', 'читать 3 дня подряд', () => streak() >= 3],
  ['s7', 'Неделя с книгой', 'читать 7 дней подряд', () => streak() >= 7],
  ['s30', 'Месяц с книгой', 'читать 30 дней подряд', () => streak() >= 30],
  ['e10', 'Десять находок', 'сохранить 10 записей', () => S.entries.length >= 10],
  ['e50', 'Полсотни находок', 'сохранить 50 записей', () => S.entries.length >= 50],
  ['b1', 'Первая книга', 'дочитать книгу', () => doneBooks() >= 1],
  ['b5', 'Пять книг', 'дочитать 5 книг', () => doneBooks() >= 5],
  ['a3', 'Слово и дело', 'сделать 3 дела «Применю»', () => S.entries.filter(e => e.type === 'action' && e.done).length >= 3],
  ['d5', 'Уютная комната', 'купить 5 предметов', () => S.game.owned.length >= 5],
  ['b12', 'Дюжина', 'дочитать 12 книг', () => doneBooks() >= 12],
  ['r10', 'Крепкая память', 'повторить находки 10 раз', () => S.entries.reduce((n, e) => n + ((e.rv && e.rv.c) || 0), 0) >= 10],
  ['t5', 'Пять часов с книгой', 'читать 5 часов с таймером', () => minutes() >= 300],
];
function roomSVG() {
  const it = id => S.game.owned.includes(id) && !S.game.hidden.includes(id) ? ITEMS.find(x => x.id === id).draw() : '';
  const h = new Date().getHours(), night = h >= 20 || h < 6, eve = h >= 17 && h < 20;
  const sky = night ? '#6A6E9E' : eve ? '#F7CDB6' : '#CFE6F5';
  const orb = night ? `<circle cx="210" cy="50" r="8" fill="#FBF1C9"/><circle cx="206.5" cy="47.5" r="7" fill="${sky}"/>` : `<circle cx="210" cy="${eve ? 84 : 50}" r="9" fill="#FBE6A2"/>`;
  return `<svg class="scene" viewBox="0 0 360 230" role="img" aria-label="Твоя комната"><rect width="360" height="230" fill="var(--wall)"/><rect y="172" width="360" height="58" fill="var(--floor)"/><rect y="169" width="360" height="4" fill="var(--base)"/>
    ${it('garland')}<rect x="128" y="26" width="104" height="92" rx="6" fill="#fff"/><rect x="134" y="32" width="92" height="80" rx="3" fill="${sky}"/>${orb}${it('stars')}<path d="M180 32v80M134 72h92" stroke="#fff" stroke-width="4"/>
    ${it('picture')}${it('shelf')}<rect x="120" y="115" width="120" height="8" rx="3" fill="#fff"/><g transform="translate(152 48) scale(.7)">${plantInner(levelOf(totalPages()))}</g>${it('candle')}${it('tea')}${it('rug')}${it('lamp')}${it('chair')}${it('cat')}</svg>`;
}
function cover(b, cls = '') {
  const c = BOOK_COLORS[(b.color || 0) % BOOK_COLORS.length];
  const img = okCover(b.cover) ? `<img class="cimg" src="${esc(b.cover)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '';
  return `<div class="cover ${cls}" style="--c1:${c[0]};--c2:${c[1]}"><span class="cover-t">${esc(b.title)}</span><span class="cover-a">${esc(b.author || '')}</span>${img}</div>`;
}
/* ----- real covers: Open Library + Google Books, or the reader's own photo ----- */
const okCover = u => typeof u === 'string' && (/^https:\/\/(covers\.openlibrary\.org|books\.google\.com|books\.googleusercontent\.com)\/[^\s"'<>]+$/.test(u) || /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(u));
let coverCands = [], coverTok = 0;
function shrink(src) { // any image -> small local JPEG, so the cover works offline
  return new Promise((ok, no) => {
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => { try { const w = Math.min(260, im.naturalWidth), h = Math.round(im.naturalHeight * w / im.naturalWidth), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); ok(c.toDataURL('image/jpeg', 0.82)); } catch (e) { no(e); } };
    im.onerror = no; im.src = src;
  });
}
function coverStrip(sel) {
  return `<button type="button" class="cv none ${sel ? '' : 'on'}" data-action="pick-cover" data-i="-1">Без обложки</button><button type="button" class="cv none" data-action="cover-photo">+ Своё фото</button>` +
    coverCands.map((c, i) => `<button type="button" class="cv ${c.url === sel ? 'on' : ''}" data-action="pick-cover" data-i="${i}" aria-label="${esc(c.title || 'Обложка')}"><img src="${esc(c.url)}" alt="" loading="lazy" referrerpolicy="no-referrer"></button>`).join('');
}
async function findCovers(f) {
  const title = f.title.value.trim(), hint = $('#covhint', root), box = $('#covers', root);
  if (!title) return toast('Сначала напиши название книги');
  if (!navigator.onLine) { hint.textContent = 'Нет интернета — обложку можно найти позже или добавить своё фото.'; return; }
  const q = [title, f.author.value.trim()].filter(Boolean).join(' '), tok = ++coverTok;
  hint.textContent = 'Ищу обложки…';
  const get = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
  const [g, o] = await Promise.all([
    get('https://www.googleapis.com/books/v1/volumes?maxResults=8&printType=books&fields=items(volumeInfo(title,authors,pageCount,imageLinks))&q=' + encodeURIComponent(q)),
    get('https://openlibrary.org/search.json?limit=6&fields=key,title,author_name,cover_i,number_of_pages_median,edition_count&q=' + encodeURIComponent(q)),
  ]);
  const list = [], ol = id => `https://covers.openlibrary.org/b/id/${Number(id)}-M.jpg`;
  ((g && g.items) || []).forEach(x => { const v = x.volumeInfo || {}, t = v.imageLinks && (v.imageLinks.thumbnail || v.imageLinks.smallThumbnail); if (t) list.push({ url: t.replace(/^http:/, 'https:').replace('&edge=curl', ''), title: v.title, author: (v.authors || []).join(', '), pages: v.pageCount }); });
  const docs = (o && o.docs) || [];
  docs.forEach(d => { if (d.cover_i > 0) list.push({ url: ol(d.cover_i), title: d.title, author: (d.author_name || []).join(', '), pages: d.number_of_pages_median }); });
  const top = docs.find(d => d.cover_i > 0 && d.edition_count > 1 && /^\/works\/OL\d+W$/.test(d.key));
  if (top) {
    const e = await get(`https://openlibrary.org${top.key}/editions.json?limit=50`), more = [];
    ((e && e.entries) || []).forEach(x => { const c = (x.covers || []).find(i => i > 0); if (c) more.push({ url: ol(c), title: x.title, author: (top.author_name || []).join(', '), pages: x.number_of_pages, rus: (x.languages || []).some(l => l.key === '/languages/rus') }); });
    more.sort((a, b) => (b.rus ? 1 : 0) - (a.rus ? 1 : 0)); list.push(...more);
  }
  if (tok !== coverTok || !root.contains(box)) return;
  const seen = new Set(), cur = f.cover.value;
  coverCands = coverCands.filter(c => c.url === cur).concat(list.filter(c => okCover(c.url) && c.url !== cur && !seen.has(c.url) && seen.add(c.url))).slice(0, 14);
  box.innerHTML = coverStrip(cur);
  hint.textContent = list.length ? 'Выбери издание — обложка сохранится в книге.' : 'Ничего не нашлось. Попробуй уточнить название или автора — или нажми «+ Своё фото».';
}

function entryCard(e, sticky) {
  const b = bookOf(e.bookId), src = b ? b.title : e.src;
  const meta = [src ? esc(src) : '', e.page ? `стр. ${esc(e.page)}` : ''].filter(Boolean).join(' · ');
  const chk = e.type === 'action' ? `<button class="chk ${e.done ? 'on' : ''}" data-action="toggle-done" data-id="${e.id}" aria-label="${e.done ? 'Вернуть в планы' : 'Отметить сделанным'}">${e.done ? I.check : ''}</button>` : '';
  return `<article class="entry ${e.type} c-${e.color || 0} ${sticky ? 'sticky' : ''} ${e.done ? 'done' : ''}" data-action="edit-entry" data-id="${e.id}" tabindex="0" role="button">
    <div class="entry-top"><span class="tag">${TYPES[e.type].label}</span>${sticky ? '' : `<button class="pin ${e.pinned ? 'on' : ''}" data-action="toggle-pin" data-id="${e.id}" aria-label="${e.pinned ? 'Снять с доски' : 'Прикрепить на доску'}">${I.pin}</button>`}</div>
    <div class="entry-body">${chk}<p>${esc(e.text)}</p></div>${meta ? `<footer>${meta}</footer>` : ''}</article>`;
}
const stars = (n, small) => small
  ? `<div class="stars s" aria-label="Оценка ${n} из 5">${[1, 2, 3, 4, 5].map(i => `<span class="${i <= n ? 'on' : ''}">★</span>`).join('')}</div>`
  : `<div class="stars">${[1, 2, 3, 4, 5].map(i => `<button type="button" class="${i <= n ? 'on' : ''}" data-action="rate" data-n="${i}" aria-label="Оценка ${i}">★</button>`).join('')}</div>`;

function paceText(b) {
  if (!b.pages) return 'Укажи число страниц, чтобы видеть план';
  const rem = Math.max(0, b.pages - (b.page || 0)), sp = speed(), eta = sp && rem ? ` · ещё примерно ${dur(Math.max(1, Math.round(rem / sp * 60)))} чтения` : '';
  if (b.deadline) {
    const left = Math.ceil((new Date(b.deadline + 'T23:59:59') - new Date()) / 864e5);
    if (left < 1) return `Срок ${fmtDate(b.deadline)} прошёл · осталось ${pg(rem)}`;
    const p = Math.ceil(rem / left);
    return `По ${pg(p)} в день — и к ${fmtDate(b.deadline)} книга закончится${eta}`;
  }
  const goal = S.profile.goal || 20, d = Math.ceil(rem / goal), fin = new Date(); fin.setDate(fin.getDate() + d - 1);
  return `Осталось ${pg(rem)} · в твоём темпе это ${d} ${plural(d, DAYS)}, до ${fmtDate(fin)}${eta}`;
}
const RV = [1, 3, 7, 16, 35, 80, 180]; // days until a find comes back
const dueList = () => { const now = Date.now(); return S.entries.filter(e => !(e.type === 'action' && e.done) && (e.rv ? e.rv.due <= now : now - e.createdAt > DAY * .8)).sort((a, b) => ((a.rv && a.rv.due) || a.createdAt) - ((b.rv && b.rv.due) || b.createdAt)).slice(0, 5); };

/* ================= views ================= */
function viewWelcome() {
  return `<section class="welcome">
    ${plantSVG(3)}
    <p class="eyebrow">твоя комната для чтения</p>
    <h1>Читальня</h1>
    <p class="muted">Читай, собирай цитаты и мысли, выполняй задания дня — и обставляй свою комнату. Каждая страница приносит искры.</p>
    <form data-form="welcome">
      <input class="in" name="name" value="${esc(S.profile.name)}" placeholder="Как тебя зовут?" autocomplete="given-name" maxlength="30">
      <p class="small muted" style="margin-top:4px">Сколько страниц в день хочется читать?</p>
      <div class="seg" style="margin:0">${[10, 20, 30, 50].map(g => `<label><input type="radio" name="goal" value="${g}" ${g === 20 ? 'checked' : ''}>${g}</label>`).join('')}</div>
      <button class="btn wide">Войти в комнату</button>
    </form>
    ${cloudOn && !TG ? `<button class="btn soft sm" data-action="login" style="margin-bottom:14px">У меня уже есть аккаунт</button>` : ''}
    <p class="small muted">${TG ? 'Записи сохраняются в твоём Telegram и будут на всех твоих устройствах.' : 'Работает без интернета. ' + (cloudOn ? 'С аккаунтом записи будут на всех твоих устройствах.' : 'Всё хранится на этом устройстве.')} <a class="link" href="about.html" target="_blank" rel="noopener">Что умеет «Читальня»</a></p>
  </section>`;
}

function viewRoom() {
  const h = new Date().getHours();
  const hi = h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер';
  const tp = totalPages(), l = levelOf(tp), st = streak(), td = pagesOn(dkey());
  const next = LEVELS[l + 1];
  const gl = xpLvl(S.game.xp), gn = XP_LEVELS[gl + 1], gp = gn ? Math.round((S.game.xp - XP_LEVELS[gl]) / (gn - XP_LEVELS[gl]) * 100) : 100;
  const reading = byStatus('reading'), pinned = S.entries.filter(e => e.pinned).sort((a, b) => b.createdAt - a.createdAt);
  const pool = S.entries.filter(e => !e.pinned);
  let recall = pool.find(e => e.id === recallId);
  if (!recall && pool.length) { recall = pool[Math.floor(Math.random() * pool.length)]; recallId = recall.id; }
  const due = dueList();

  return `<header class="head">
      <div><p class="eyebrow">${fmtDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1>${hi}${S.profile.name ? ',<br>' + esc(S.profile.name) : ''}</h1></div>
      <button class="icon-btn" data-action="settings" aria-label="Профиль и настройки">${I.user}</button>
    </header>

    <section class="hud"><div class="lv" aria-label="Уровень ${gl + 1}">${gl + 1}</div>
      <div class="grow"><p class="lvname">«${XP_NAMES[gl]}» · ${st} ${plural(st, DAYS)} подряд</p><div class="bar"><i style="width:${gp}%"></i></div>
        <p class="small muted" style="margin-top:4px">${gn ? `ещё ${gn - S.game.xp} ${SP} до уровня ${gl + 2}` : 'высший уровень'}</p></div>
      <button class="coins" data-action="shop" aria-label="Лавка. Искр: ${S.game.coins}">${SP} ${S.game.coins}<small>Лавка</small></button></section>
    ${roomSVG()}
    <p class="small muted" style="margin:8px 2px 0">${S.game.owned.length ? '' : 'В комнате пока пусто — копи искры и загляни в лавку. '}Растение: ${LEVEL_NAMES[l].toLowerCase()}${next ? `, ещё ${pg(next - tp)} до «${LEVEL_NAMES[l + 1]}»` : ''}.</p>

    <div class="sec"><h2>Задания дня</h2></div>
    <div class="card" style="padding:6px 16px">${quests().map(q => `<div class="quest ${q.claimed ? 'got' : ''}"><div class="grow"><p>${q.title}</p><div class="bar"><i style="width:${q.cur / q.max * 100}%"></i></div></div>${q.claimed ? `<span class="ok">${I.check}</span>` : q.done ? `<button class="btn sm" data-action="claim" data-id="${q.id}">Забрать +${q.reward} ${SP}</button>` : `<span class="small muted">${q.cur}/${q.max} · ${q.reward} ${SP}</span>`}</div>`).join('')}</div>

    <div class="sec"><h2>Сейчас читаю</h2></div>
    ${reading.length ? `<div class="card">${reading.map(b => `<div class="now" data-action="open-book" data-id="${b.id}" role="button" tabindex="0">${cover(b, 'mini')}
        <div class="grow"><h3>${esc(b.title)}</h3><p class="small muted" style="margin:2px 0 9px">${b.pages ? `стр. ${b.page || 0} из ${b.pages} · ${pct(b)}%` : `стр. ${b.page || 0}`}</p><div class="bar"><i style="width:${pct(b)}%"></i></div></div></div>`).join('')}
        <div class="actions" style="margin-top:14px"><button class="btn soft sm grow" data-action="timer-start">${I.clock}С таймером</button><button class="btn sm grow" data-action="log">Отметить чтение</button></div></div>`
      : `<div class="empty"><p>На столе пока пусто. Какую книгу читаешь?</p><button class="btn soft" data-action="add-book" data-status="reading">Добавить книгу</button></div>`}

    <div class="sec"><h2>Доска</h2><a href="#" data-action="add-entry" data-type="quote" data-pin="1">Приклеить</a></div>
    <section class="board">${pinned.length ? pinned.map(e => entryCard(e, true)).join('') : `<p class="hint">Здесь будут висеть цитаты и заметки, которые хочется видеть каждый день.</p>`}</section>

    ${due.length ? `<div class="sec"><h2>Повторение</h2></div><div class="card"><p style="font-weight:650;margin-bottom:4px">Пора освежить ${due.length} ${plural(due.length, FIND)}</p>
        <p class="small muted" style="margin-bottom:14px">Прочитанное забывается за пару недель. Минута повторения — и мысль остаётся с тобой.</p>
        <button class="btn wide" data-action="review">Повторить</button></div>`
      : recall ? `<div class="sec"><h2>Вспомнить</h2><a href="#" data-action="recall">Другую</a></div>${entryCard(recall)}` : ''}`;
}

function viewShelf() {
  const tabs = { reading: 'Читаю', want: 'Хочу', done: 'Прочитано' };
  const list = byStatus(shelfTab);
  const under = b => shelfTab === 'reading' ? `<div class="bar" style="margin-bottom:6px"><i style="width:${pct(b)}%"></i></div>${b.pages ? pct(b) + '%' : 'стр. ' + (b.page || 0)}`
    : shelfTab === 'done' ? (b.rating ? stars(b.rating, true) : 'без оценки') : (b.pages ? pg(b.pages) : esc(b.author || ''));
  return `<header class="head"><div><p class="eyebrow">${S.books.length} ${plural(S.books.length, BK)}</p><h1>Полка</h1></div>
      <button class="icon-btn" data-action="add-book" data-status="${shelfTab}" aria-label="Добавить книгу">${I.plus}</button></header>
    <div class="seg">${Object.entries(tabs).map(([k, t]) => `<button class="${k === shelfTab ? 'on' : ''}" data-action="shelf-tab" data-tab="${k}">${t} · ${byStatus(k).length}</button>`).join('')}</div>
    <div class="books">${list.map(b => `<button class="tile" data-action="open-book" data-id="${b.id}">${cover(b)}<div class="under">${under(b)}</div></button>`).join('')}
      <button class="tile add" data-action="add-book" data-status="${shelfTab}"><div class="cover">${I.plus}<span>${shelfTab === 'want' ? 'Хочу прочитать' : 'Добавить книгу'}</span></div></button></div>`;
}

function viewBook() {
  const b = bookOf(bookId); if (!b) { bookId = null; return viewShelf(); }
  const list = S.entries.filter(e => e.bookId === b.id).sort((a, c) => c.createdAt - a.createdAt);
  const st = { want: 'Хочу', reading: 'Читаю', done: 'Прочитано' };
  const bm = S.sessions.reduce((n, s) => n + (s.bookId === b.id ? s.min || 0 : 0), 0);
  return `<header class="head"><button class="icon-btn" data-action="back" aria-label="Назад">${I.back}</button>
      <button class="icon-btn" data-action="edit-book" data-id="${b.id}" aria-label="Изменить книгу">${I.edit}</button></header>
    <div class="bookhead">${cover(b, 'big')}<div class="grow"><h1>${esc(b.title)}</h1><p class="muted" style="margin-top:4px">${esc(b.author || 'Автор не указан')}</p>
      ${b.status === 'done' ? `<div style="margin-top:8px">${stars(b.rating || 0)}</div>` : ''}</div></div>
    <div class="seg">${Object.entries(st).map(([k, t]) => `<button class="${k === b.status ? 'on' : ''}" data-action="set-status" data-status="${k}">${t}</button>`).join('')}</div>
    ${b.status === 'reading' ? `<div class="card"><div class="row" style="margin-bottom:10px"><b class="grow">${b.pages ? `Страница ${b.page || 0} из ${b.pages}` : `Страница ${b.page || 0}`}</b><span class="muted small">${b.pages ? pct(b) + '%' : ''}</span></div>
      <div class="bar"><i style="width:${pct(b)}%"></i></div><p class="small muted" style="margin:10px 0 14px">${paceText(b)}</p>
      <div class="actions"><button class="btn soft grow" data-action="timer-start" data-id="${b.id}">${I.clock}С таймером</button><button class="btn grow" data-action="log" data-id="${b.id}">Отметить</button></div></div>` : ''}
    ${b.status === 'done' ? `<p class="small muted" style="margin:0 2px 12px">${b.finishedAt ? 'Прочитано ' + fmtDate(b.finishedAt, { day: 'numeric', month: 'long', year: 'numeric' }) : ''}${bm ? ` · ${dur(bm)} с таймером` : ''}</p>
      <button class="btn soft wide" data-action="card-book" data-id="${b.id}">Поделиться карточкой книги</button>` : bm ? `<p class="small muted" style="margin:10px 2px 0">С таймером: ${dur(bm)}</p>` : ''}

    <div class="sec"><h2>Главное из книги</h2></div>
    <div class="card"><textarea class="plain" data-field="takeaway" placeholder="Одной-двумя фразами: что эта книга дала именно тебе?">${esc(b.takeaway || '')}</textarea></div>

    <div class="sec"><h2>Записи · ${list.length}</h2>${list.length || b.takeaway ? `<a href="#" data-action="digest" data-id="${b.id}">Конспект</a>` : ''}</div>
    <div class="chips" style="margin-bottom:14px">${Object.entries(TYPES).map(([k, t]) => `<button class="chip" data-action="add-entry" data-type="${k}" data-book="${b.id}">+ ${t.label}</button>`).join('')}</div>
    ${list.length ? list.map(e => entryCard(e)).join('') : `<div class="empty">Пока ни одной записи из этой книги.</div>`}`;
}

function journalList() {
  const q = jQuery.trim().toLowerCase();
  const list = S.entries.filter(e => (jFilter === 'all' || e.type === jFilter) && (!q || (e.text + ' ' + (bookOf(e.bookId)?.title || e.src || '')).toLowerCase().includes(q)))
    .sort((a, b) => b.createdAt - a.createdAt);
  if (!list.length) return S.entries.length ? `<div class="empty">Ничего не нашлось.</div>`
    : `<div class="empty"><p>Коллекция пока пуста. Сохрани первую цитату или мысль — за каждую находку дают искры.</p><button class="btn soft" data-action="add-entry" data-type="quote">Добавить запись</button></div>`;
  let out = '', last = '';
  list.forEach(e => { const m = fmtDate(e.createdAt, { month: 'long', year: 'numeric' }); if (m !== last) { out += `<p class="eyebrow" style="margin:18px 2px 10px">${m}</p>`; last = m; } out += entryCard(e); });
  return out;
}
function viewJournal() {
  const f = { all: 'Все', quote: 'Цитаты', note: 'Заметки', action: 'Применю' };
  const todo = S.entries.filter(e => e.type === 'action' && !e.done).length;
  return `<header class="head"><div><p class="eyebrow">${S.entries.length ? `записей: ${S.entries.length}${todo ? ` · ждут дела: ${todo}` : ''}` : 'всё, что ты выносишь из книг'}</p><h1>Находки</h1></div></header>
    <input class="in" id="jq" type="search" placeholder="Поиск по записям и книгам" value="${esc(jQuery)}" aria-label="Поиск" style="margin-bottom:12px">
    <div class="chips">${Object.entries(f).map(([k, t]) => `<button class="chip ${k === jFilter ? 'on' : ''}" data-action="j-filter" data-f="${k}">${t}</button>`).join('')}</div>
    <div id="jlist" style="margin-top:6px">${journalList()}</div>`;
}

function viewPlanner() {
  const goal = S.profile.goal, td = pagesOn(dkey()), C = 2 * Math.PI * 50, p = Math.min(1, td / goal);
  const mon = new Date(); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  const names = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];
  const week = names.map((n, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); const k = dkey(d), v = pagesOn(k), fz = !v && S.game.frozen.includes(k); return `<div class="day ${v >= goal ? 'full' : v ? 'read' : fz ? 'frz' : ''} ${k === dkey() ? 'tdy' : ''}">${n}<i>${v || (fz ? SP : d.getDate())}</i></div>`; }).join('');
  const vals = Array.from({ length: 30 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 29 + i); return pagesOn(dkey(d)); }), mx = Math.max(goal, ...vals), sum30 = vals.reduce((a, b) => a + b, 0), act = vals.filter(Boolean).length;
  const bs = bestStreak(), mins = minutes(), sp = Math.round(speed());
  const yr = new Date().getFullYear();
  const doneYr = S.books.filter(b => b.status === 'done' && b.finishedAt && new Date(b.finishedAt).getFullYear() === yr).length;
  const reading = byStatus('reading'), want = byStatus('want');
  const yg = S.profile.yearGoal || 12, y0 = new Date(yr, 0, 1), ylen = Math.round((new Date(yr + 1, 0, 1) - y0) / DAY), doy = Math.floor((Date.now() - y0) / DAY) + 1, diff = doneYr - yg * doy / ylen;
  const ytxt = doneYr >= yg ? 'Вызов выполнен — можно поднять планку' : diff >= 1 ? `Опережаешь план на ${Math.floor(diff)} ${plural(Math.floor(diff), BKA)}`
    : diff <= -1 ? `Чтобы успеть — по книге каждые ${Math.max(1, Math.floor((ylen - doy + 1) / (yg - doneYr)))} дн.` : 'Идёшь ровно по плану';
  return `<header class="head"><div><p class="eyebrow">маленькие шаги каждый день</p><h1>Путь</h1></div></header>
    <section class="card"><div class="today">
        <div class="ring"><svg viewBox="0 0 120 120"><circle class="t" cx="60" cy="60" r="50"/><circle class="p" cx="60" cy="60" r="50" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p)}"/></svg><b><span>${td}<small>из ${goal} стр.</small></span></b></div>
        <div class="grow"><p style="font-weight:650;margin-bottom:4px">${td >= goal ? 'Цель дня выполнена' : td ? `Ещё ${pg(goal - td)} до цели` : 'Сегодня ещё не читали'}</p>
          <p class="small muted" style="margin-bottom:10px">Цель на день</p>
          <div class="stepper"><button data-action="goal" data-d="-5" aria-label="Меньше">−</button><span>${goal} стр.</span><button data-action="goal" data-d="5" aria-label="Больше">+</button></div></div>
      </div>
      <div class="week">${week}</div>
      <button class="btn wide" style="margin-top:16px" data-action="log">Отметить чтение</button>
    </section>
    <div class="stats">
      <div class="stat" style="background:var(--butter)"><b>${streak()}</b><span>${plural(streak(), DAYS)} подряд</span></div>
      <div class="stat" style="background:var(--sage)"><b>${doneYr}</b><span>${plural(doneYr, BK)} за ${yr}</span></div>
      <div class="stat" style="background:var(--lav)"><b>${totalPages()}</b><span>${plural(totalPages(), PG)}</span></div>
      <div class="stat" style="background:var(--blush)"><b>${bs}</b><span>лучшая серия</span></div>
      <div class="stat" style="background:var(--sky)"><b>${mins ? (mins < 60 ? mins : Math.round(mins / 6) / 10) : S.entries.length}</b><span>${mins ? (mins < 60 ? 'минут с книгой' : 'часов с книгой') : plural(S.entries.length, ['находка', 'находки', 'находок'])}</span></div>
      <div class="stat" style="background:var(--peach)"><b>${sp || S.books.filter(b => b.status === 'done').length}</b><span>${sp ? 'стр. в час' : 'прочитано всего'}</span></div>
    </div>

    <div class="sec"><h2>Последние 30 дней</h2></div>
    <div class="card"><div class="chart" role="img" aria-label="Страницы по дням за 30 дней">${vals.map(v => `<i class="${v >= goal ? 'full' : ''}" style="height:${v ? Math.max(8, Math.round(v / mx * 100)) : 3}%"></i>`).join('')}</div>
      <p class="small muted" style="margin-top:10px">${sum30 ? `${pg(sum30)} · читали ${act} ${plural(act, DAYS)} из 30 · в среднем ${Math.round(sum30 / act)} стр. за день чтения` : 'Здесь появится график, как только отметишь чтение.'}</p></div>

    <div class="sec"><h2>Книжный вызов ${yr}</h2></div>
    <div class="card"><div class="row" style="margin-bottom:12px"><b class="grow" style="font-family:var(--serif);font-size:19px">${doneYr} из ${yg} ${plural(yg, BK)}</b>
        <div class="stepper"><button data-action="ygoal" data-d="-1" aria-label="Меньше">−</button><span style="min-width:40px">${yg}</span><button data-action="ygoal" data-d="1" aria-label="Больше">+</button></div></div>
      <div class="bar"><i style="width:${Math.min(100, doneYr / yg * 100)}%"></i></div><p class="small muted" style="margin:10px 0 14px">${ytxt}</p>
      <button class="btn soft wide" data-action="card-year">Итоги года — карточкой</button></div>

    <div class="sec"><h2>План по книгам</h2></div>
    ${reading.length ? reading.map(b => `<div class="card" style="margin-bottom:12px"><div class="now" data-action="open-book" data-id="${b.id}" role="button" tabindex="0">${cover(b, 'mini')}
        <div class="grow"><h3>${esc(b.title)}</h3><p class="small muted" style="margin-top:4px">${paceText(b)}</p></div></div>
        <div class="actions" style="margin-top:12px"><button class="btn soft sm" data-action="edit-book" data-id="${b.id}">${b.deadline ? 'Изменить срок' : 'Поставить срок'}</button></div></div>`).join('')
      : `<div class="empty">Начни книгу — и здесь появится план, сколько читать в день.</div>`}

    <div class="sec"><h2>Очередь чтения</h2><a href="#" data-action="add-book" data-status="want">Добавить</a></div>
    ${want.length ? `<div class="card" style="padding:6px 14px">${want.map((b, i) => `<div class="queue"><span class="n">${i + 1}</span>
        <div class="grow" data-action="open-book" data-id="${b.id}" role="button" tabindex="0"><b style="font-family:var(--serif)">${esc(b.title)}</b><p class="small muted">${[esc(b.author || ''), b.pages ? pg(b.pages) : ''].filter(Boolean).join(' · ')}</p></div>
        <button class="btn soft sm" data-action="start-book" data-id="${b.id}">Начать</button>
        <div class="mv"><button data-action="move" data-id="${b.id}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Выше">${I.up}</button><button data-action="move" data-id="${b.id}" data-d="1" ${i < want.length - 1 ? '' : 'disabled'} aria-label="Ниже">${I.down}</button></div></div>`).join('')}</div>`
      : `<div class="empty">Что собираешься прочитать? Собери очередь, чтобы не думать, что взять следующим.</div>`}

    <div class="sec"><h2>Награды · ${Object.keys(S.game.badges).length} из ${BADGES.length}</h2></div>
    <div class="badges">${BADGES.map(([id, name, how]) => `<div class="badge ${S.game.badges[id] ? 'on' : ''}"><i>★</i><b>${name}</b><span>${how}</span></div>`).join('')}</div>`;
}

/* ================= render ================= */
function render(anim) {
  document.documentElement.dataset.theme = S.profile.theme;
  $('meta[name=theme-color]').content = THEMES[S.profile.theme][2];
  const v = $('#view'), nav = $('#nav');
  tgChrome();
  if (!S.profile.onboarded) { v.innerHTML = viewWelcome(); nav.innerHTML = ''; return; }
  v.innerHTML = bookId ? viewBook() : ({ room: viewRoom, shelf: viewShelf, journal: viewJournal, planner: viewPlanner })[view]();
  const tab = (k, t) => `<button class="nav-btn ${!bookId && view === k || bookId && k === 'shelf' ? 'on' : ''}" data-action="nav" data-view="${k}">${I[k]}<span>${t}</span></button>`;
  nav.innerHTML = tab('room', 'Комната') + tab('shelf', 'Полка') + `<button class="fab" data-action="add-menu" aria-label="Добавить">${I.plus}</button>` + tab('journal', 'Находки') + tab('planner', 'Путь');
  if (typeof drawPill === 'function' && $('#pill')) drawPill();
  if (anim) { window.scrollTo(0, 0); v.classList.remove('fade'); void v.offsetWidth; v.classList.add('fade'); }
}
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }

/* ================= sheets ================= */
const root = $('#sheet-root');
function sheet(html) {
  root.innerHTML = `<div class="overlay" data-action="close-sheet"></div><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  root.classList.add('open'); document.body.style.overflow = 'hidden'; tgChrome();
}
function closeSheet() { root.classList.remove('open'); root.innerHTML = ''; document.body.style.overflow = ''; tgChrome(); }

function addMenu() {
  sheet(`<h2>Что добавим?</h2><div class="menu">
    <button data-action="add-entry" data-type="quote" style="background:var(--blush)">Цитата<small>${TYPES.quote.hint}</small></button>
    <button data-action="add-entry" data-type="note" style="background:var(--butter)">Заметка<small>${TYPES.note.hint}</small></button>
    <button data-action="add-entry" data-type="action" style="background:var(--sage)">Применю<small>${TYPES.action.hint}</small></button>
    <button data-action="add-book" data-status="want" style="background:var(--lav)">Книга<small>на полку или в очередь</small></button>
    <button class="wide" data-action="log">Отметить чтение<small>сколько прочитано сегодня</small></button></div>`);
}

function entrySheet(type, id, presetBook, pin, presetText) {
  const reading = byStatus('reading');
  const e = id ? S.entries.find(x => x.id === id) : { type, text: presetText || '', bookId: presetBook || (bookId || (reading[0] && reading[0].id) || ''), page: '', pinned: !!pin };
  if (!e) return;
  sheet(`<form data-form="entry" data-id="${id || ''}"><h2>${id ? 'Запись' : 'Новая запись'}</h2>
    <div class="seg">${Object.entries(TYPES).map(([k, t]) => `<label><input type="radio" name="type" value="${k}" ${k === e.type ? 'checked' : ''}>${t.label}</label>`).join('')}</div>
    <label class="f">Текст<textarea class="in" name="text" required placeholder="${TYPES[e.type].ph}">${esc(e.text)}</textarea></label>
    <div class="two"><label class="f">Книга<select class="in" name="bookId"><option value="">Без книги</option>${S.books.map(b => `<option value="${b.id}" ${b.id === e.bookId ? 'selected' : ''}>${esc(b.title)}</option>`).join('')}</select></label>
      <label class="f">Страница<input class="in" name="page" inputmode="numeric" value="${esc(e.page || '')}" placeholder="—"></label></div>
    <label class="check"><input type="checkbox" name="pinned" ${e.pinned ? 'checked' : ''}>Прикрепить на доску в комнате</label>
    <div class="actions"><button class="btn grow">Сохранить</button>${id ? `<button type="button" class="btn soft" data-action="card-entry" data-id="${id}">Карточка</button><button type="button" class="btn danger" data-action="del-entry" data-id="${id}">Удалить</button>` : ''}</div></form>`);
  if (!id) setTimeout(() => $('textarea', root)?.focus(), 320);
}

function bookSheet(id, status) {
  const b = id ? bookOf(id) : { title: '', author: '', pages: '', status: status || 'want', deadline: '' };
  if (!b) return;
  const st = { want: 'Хочу', reading: 'Читаю', done: 'Прочитано' };
  const cur = okCover(b.cover) ? b.cover : ''; coverCands = cur ? [{ url: cur, title: b.title }] : []; coverTok++;
  sheet(`<form data-form="book" data-id="${id || ''}"><h2>${id ? 'Книга' : 'Новая книга'}</h2>
    <label class="f">Название<input class="in" name="title" required value="${esc(b.title)}" placeholder="Например, «Маленький принц»"></label>
    <label class="f">Автор<input class="in" name="author" value="${esc(b.author || '')}" placeholder="Необязательно"></label>
    <div class="seg">${Object.entries(st).map(([k, t]) => `<label><input type="radio" name="status" value="${k}" ${k === b.status ? 'checked' : ''}>${t}</label>`).join('')}</div>
    <div class="two"><label class="f">Страниц<input class="in" name="pages" type="number" inputmode="numeric" min="1" max="20000" value="${esc(b.pages || '')}" placeholder="320"></label>
      <label class="f">Дочитать к<input class="in" name="deadline" type="date" value="${esc(b.deadline || '')}"></label></div>
    <div class="f" style="margin-bottom:16px;font-size:13px;font-weight:600;color:var(--muted)">Обложка
      <div class="covers" id="covers">${coverStrip(cur)}</div>
      <div class="actions" style="margin-top:8px"><button type="button" class="btn soft sm" data-action="find-covers">Найти в интернете</button></div>
      <p class="small" id="covhint" style="font-weight:400;margin-top:8px">${id ? '' : 'Напиши название — и я поищу обложки разных изданий.'}</p></div>
    <input type="hidden" name="cover" value="${esc(cur)}"><input type="file" id="coverfile" accept="image/*" hidden>
    <div class="actions"><button class="btn grow">Сохранить</button>${id ? `<button type="button" class="btn danger" data-action="del-book" data-id="${id}">Удалить</button>` : ''}</div></form>`);
  if (!id) setTimeout(() => $('input[name=title]', root)?.focus(), 320);
}

function logSheet(id) {
  const list = [...byStatus('reading'), ...byStatus('want')];
  if (!list.length) { bookSheet(null, 'reading'); toast('Сначала добавим книгу'); return; }
  const cur = bookOf(id) || list[0];
  sheet(`<form data-form="log"><h2>Отметить чтение</h2>
    <label class="f">Книга<select class="in" name="bookId" data-change="log-book">${list.map(b => `<option value="${b.id}" ${b.id === cur.id ? 'selected' : ''}>${esc(b.title)}</option>`).join('')}</select></label>
    <label class="f">Остановка на странице<input class="in" name="page" type="number" inputmode="numeric" min="0" max="20000" required value="${cur.page || ''}" placeholder="0"></label>
    <p class="small muted" id="loghint" style="margin:-4px 2px 16px">${logHint(cur)}</p>
    <button class="btn wide">Сохранить</button></form>`);
  setTimeout(() => { const i = $('input[name=page]', root); i?.focus(); i?.select(); }, 320);
}
const logHint = b => `Сейчас закладка на стр. ${b.page || 0}${b.pages ? ` из ${b.pages}` : ''}. Разница зачтётся в сегодняшнюю цель.`;

function finishedSheet(b) {
  sheet(`<form data-form="finished" data-id="${b.id}" style="text-align:center"><div style="width:120px;margin:0 auto">${plantSVG(6)}</div>
    <h2>Книга прочитана</h2><p class="muted" style="margin:-6px 0 12px">«${esc(b.title)}»</p>
    <div style="display:flex;justify-content:center;margin-bottom:14px">${stars(b.rating || 0)}</div><input type="hidden" name="rating" value="${b.rating || 0}">
    <label class="f" style="text-align:left">Что ты уносишь с собой из этой книги?<textarea class="in" name="takeaway" placeholder="Главная мысль своими словами…">${esc(b.takeaway || '')}</textarea></label>
    <button class="btn wide">Готово</button></form>`);
}

function settingsSheet() {
  sheet(`<form data-form="settings"><h2>Профиль</h2>
    <label class="f">Имя<input class="in" name="name" value="${esc(S.profile.name)}" maxlength="30"></label>
    <label class="f">Цель на день, страниц<input class="in" name="goal" type="number" inputmode="numeric" min="1" max="1000" value="${S.profile.goal}"></label>
    <div class="f" style="margin-bottom:18px;font-size:13px;font-weight:600;color:var(--muted)">Настроение комнаты<div class="swatches">${Object.entries(THEMES).map(([k, t]) => `<button type="button" class="swatch ${k === S.profile.theme ? 'on' : ''}" data-action="theme" data-theme="${k}" style="background:linear-gradient(135deg,${t[1]} 50%,${t[2]} 50%)" aria-label="${t[0]}" title="${t[0]}"></button>`).join('')}</div></div>
    <button class="btn wide">Сохранить</button>
    <div class="sec"><h2>Мои данные</h2></div>
    ${TG ? `<p class="small muted" style="margin-bottom:12px">${tgOK ? 'Записи сохраняются в твоём Telegram: открой «Читальню» в Telegram на другом устройстве — и они будут там.' + (tgErr ? ' Последняя попытка сохранить не прошла: ' + esc(tgErr) + '.' : '') : 'В этой версии Telegram записи хранятся только на этом устройстве.'}</p>
    <button type="button" class="btn soft wide" data-action="import">Загрузить копию из файла</button>` : `
    ${cloudOn ? `<div id="acct" style="margin-bottom:18px">${accountBlock()}</div>` : ''}
    <p class="small muted" style="margin-bottom:12px">${cloudOn ? 'Копия в файле — на всякий случай или чтобы перенести записи без аккаунта.' : 'Записи хранятся только на этом устройстве. Сохрани копию, чтобы перенести их на другой телефон или не потерять.'}</p>
    <div class="actions"><button type="button" class="btn soft grow" data-action="export">Сохранить копию</button><button type="button" class="btn soft grow" data-action="import">Загрузить копию</button></div>`}
    <input type="file" id="importfile" accept="application/json,.json" hidden>
    <div class="sec"><h2>Перенести библиотеку</h2></div>
    <p class="small muted" style="margin-bottom:12px">Выгрузи свои книги из Goodreads или StoryGraph в файл CSV и загрузи его сюда. Книги добавятся к тем, что уже есть; повторы пропущу.</p>
    <button type="button" class="btn soft wide" data-action="import-csv">Загрузить файл CSV</button>
    <input type="file" id="csvfile" accept=".csv,text/csv,text/plain" hidden>
    ${TG ? '' : `<div class="sec"><h2>Напоминание</h2></div>
    <p class="small muted" style="margin-bottom:12px">Добавлю в календарь телефона ежедневное событие «Время почитать» — календарь сам напомнит в нужный час, даже без интернета.</p>
    <div class="actions"><input class="in" id="remindtime" type="time" value="${esc(S.profile.remind || '21:00')}" style="flex:1" aria-label="Время напоминания"><button type="button" class="btn soft" data-action="remind">В календарь</button></div>`}
    <p class="small muted" style="margin-top:18px" ${TG ? 'hidden' : ''}>Чтобы поставить «Читальню» как приложение: в браузере телефона открой меню «Поделиться» или «⋮» и выбери «На экран Домой» / «Установить».</p>
    <div class="sec"><h2>О приложении</h2></div>
    <div class="actions" style="flex-wrap:wrap"><a class="btn soft sm" href="about.html" target="_blank" rel="noopener">Что умеет «Читальня»</a><a class="btn soft sm" href="privacy.html" target="_blank" rel="noopener">Как хранятся данные</a></div>
    <button type="button" class="btn danger sm" data-action="wipe" style="margin-top:8px;padding:0 4px">Удалить все мои данные</button></form>`);
}

function shopSheet() {
  const g = S.game;
  sheet(`<h2>Лавка уюта</h2><p class="muted small">У тебя ${g.coins} ${SP}. Искры дают за страницы, находки, задания дня и награды.</p>
    <button class="guard" data-action="buy-freeze"><span class="grow"><b>Оберег серии</b><small>Пропустишь день — серия не сгорит. В запасе: ${g.freeze} из 2</small></span><span class="btn sm ${g.freeze >= 2 || g.coins < 60 ? 'soft' : ''}">60 ${SP}</span></button>
    <div class="shop">${ITEMS.map(it => { const own = g.owned.includes(it.id), hid = g.hidden.includes(it.id);
      return `<button class="item ${own ? (hid ? 'hid' : 'own') : g.coins < it.price ? 'no' : ''}" data-action="buy" data-id="${it.id}"><svg viewBox="${it.box}" aria-hidden="true">${it.draw()}</svg><b>${it.name}</b><small>${own ? (hid ? 'убрано · вернуть' : 'в комнате · убрать') : `${it.price} ${SP}`}</small></button>`; }).join('')}</div>`);
}
function levelSheet(l) {
  const c = ['#F3B7C5', '#F8E3A0', '#BFD9BC', '#CFC3EC', '#BBD8EC'];
  sheet(`<div style="text-align:center"><div class="confetti">${Array.from({ length: 16 }, (_, i) => `<i style="left:${4 + i * 6}%;background:${c[i % 5]};animation-delay:${(i * 37 % 10) / 20}s"></i>`).join('')}<div class="lv big">${l + 1}</div></div>
    <p class="eyebrow">новый уровень</p><h2 style="font-size:26px;margin:4px 0 8px">«${XP_NAMES[l]}»</h2>
    <p class="muted" style="margin-bottom:18px">У тебя ${S.game.coins} ${SP} — загляни в лавку и добавь уюта в комнату.</p>
    <div class="actions"><button class="btn soft grow" data-action="shop">В лавку</button><button class="btn grow" data-action="close-sheet">Дальше</button></div></div>`);
}

/* ================= data in/out ================= */
function clean(d) { // anything from a file or the server -> safe state
  const sid = x => String(x ?? '').replace(/[^\w-]/g, '') || uid(), num = x => Math.max(0, Number(x) || 0);
  const del = {}; Object.entries(d.deleted && typeof d.deleted === 'object' ? d.deleted : {}).forEach(([k, v]) => { del[sid(k)] = num(v); });
  const st = { ...blank(), profile: { ...blank().profile, ...d.profile, onboarded: true },
    books: d.books.filter(b => b && typeof b === 'object').map(b => ({ ...b, title: String(b.title ?? ''), cover: okCover(b.cover) ? b.cover : '', id: sid(b.id), pages: num(b.pages), page: num(b.page), color: num(b.color), rating: num(b.rating), status: ['want', 'reading', 'done'].includes(b.status) ? b.status : 'want' })),
    entries: d.entries.filter(e => e && TYPES[e.type]).map(e => ({ ...e, text: String(e.text ?? ''), id: sid(e.id), bookId: e.bookId ? sid(e.bookId) : '', color: num(e.color) % 6, createdAt: num(e.createdAt) || Date.now(), rv: e.rv && typeof e.rv === 'object' ? { n: Math.min(RV.length - 1, num(e.rv.n)), due: num(e.rv.due), at: num(e.rv.at), c: num(e.rv.c) } : undefined })),
    sessions: (Array.isArray(d.sessions) ? d.sessions : []).filter(x => x && typeof x === 'object').map(x => ({ ...x, id: sid(x.id), pages: num(x.pages), date: String(x.date), min: Math.min(600, num(x.min)) || undefined })),
    deleted: del, updatedAt: num(d.updatedAt) };
  st.profile.name = String(st.profile.name ?? '').slice(0, 30);
  st.profile.goal = Math.max(1, Math.min(1000, num(st.profile.goal) || 20));
  st.profile.yearGoal = Math.max(1, Math.min(365, Math.round(num(st.profile.yearGoal)) || 12));
  st.profile.remind = /^\d\d:\d\d$/.test(st.profile.remind) ? st.profile.remind : '';
  if (!THEMES[st.profile.theme]) st.profile.theme = 'peach';
  return st;
}
function adopt(d) { S = clean(d); initGame(d.game); if (bookId && !bookOf(bookId)) bookId = null; }
function merge(a, b) { // two copies of the room -> one; newer item wins, deleted stays deleted
  const del = { ...(b.deleted || {}), ...(a.deleted || {}) }, ts = x => x.updatedAt || x.at || x.createdAt || 0;
  const mix = (x, y) => { const m = new Map(); [...(y || []), ...(x || [])].forEach(i => { const o = m.get(i.id); if (!del[i.id] && (!o || ts(i) >= ts(o))) m.set(i.id, i); }); return [...m.values()]; };
  const ga = a.game || {}, gb = b.game || {}, newer = (a.updatedAt || 0) >= (b.updatedAt || 0) ? a : b;
  return { ...newer, books: mix(a.books, b.books), entries: mix(a.entries, b.entries), sessions: mix(a.sessions, b.sessions), deleted: del, game: (ga.xp || 0) >= (gb.xp || 0) ? ga : gb, updatedAt: Date.now() };
}
function parseCSV(t) {
  t = t.replace(/^\uFEFF/, ''); const first = t.split(/\r?\n/, 1)[0], cnt = c => first.split(c).length;
  const sep = cnt('\t') > cnt(',') && cnt('\t') > cnt(';') ? '\t' : cnt(';') > cnt(',') ? ';' : ',';
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
function importCSV(text) {
  const rows = parseCSV(text).filter(r => r.some(c => c.trim())); if (rows.length < 2) return null;
  const head = rows[0].map(h => h.trim().toLowerCase()), col = (...n) => head.findIndex(h => n.includes(h));
  const c = { title: col('title', 'book title', 'название', 'книга'), author: col('author', 'authors', 'автор', 'авторы'), pages: col('number of pages', 'pages', 'страниц', 'количество страниц'),
    rating: col('my rating', 'star rating', 'rating', 'оценка', 'моя оценка'), status: col('exclusive shelf', 'read status', 'status', 'статус', 'полка'),
    date: col('date read', 'last date read', 'дата прочтения'), review: col('my review', 'review', 'рецензия', 'отзыв') };
  if (c.title < 0) return null;
  const key = (t, a) => (t + '|' + a).toLowerCase().replace(/\s+/g, ' '), have = new Set(S.books.map(b => key(b.title, b.author || '')));
  let add = 0, skip = 0, order = Math.max(0, ...S.books.map(x => x.order || 0));
  rows.slice(1).forEach(r => {
    const g = i => i >= 0 ? String(r[i] ?? '').trim() : '', title = g(c.title).slice(0, 300), author = g(c.author).slice(0, 200); if (!title) return;
    if (have.has(key(title, author))) { skip++; return; }
    have.add(key(title, author));
    const sv = g(c.status).toLowerCase(), when = Date.parse(g(c.date).replace(/\//g, '-')) || 0;
    const status = /to-read|want|tbr|хочу|план/.test(sv) ? 'want' : /current|читаю/.test(sv) ? 'reading' : /^read$|прочит|finished/.test(sv) || (!sv && when) ? 'done' : 'want';
    const pages = Math.min(20000, Math.max(0, Math.round(Number(g(c.pages)) || 0))), now = Date.now();
    S.books.push({ id: uid(), createdAt: now, updatedAt: when || now, title, author, pages, page: status === 'done' ? pages : 0, status, deadline: '', cover: '', color: (S.books.length) % 6, order: ++order,
      rating: Math.min(5, Math.max(0, Math.round(Number(g(c.rating).replace(',', '.')) || 0))), takeaway: g(c.review).replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').slice(0, 3000),
      ...(status === 'done' ? { finishedAt: when || now, rewarded: true } : {}), imported: true });
    add++;
  });
  return { add, skip };
}

/* ================= reading timer ================= */
const TMKEY = 'chitalnya.timer';
let timer = null;
try { timer = JSON.parse(localStorage.getItem(TMKEY) || 'null'); if (!timer || !timer.bookId || !(timer.start > 0)) timer = null; } catch (e) { timer = null; }
const saveTimer = () => { try { timer ? localStorage.setItem(TMKEY, JSON.stringify(timer)) : localStorage.removeItem(TMKEY); } catch (e) { /* ignore */ } };
const clock = ms => { const t = Math.max(0, Math.floor(ms / 1000)), z = n => String(n).padStart(2, '0'), h = Math.floor(t / 3600); return (h ? h + ':' : '') + z(Math.floor(t / 60) % 60) + ':' + z(t % 60); };
function drawPill() {
  let p = $('#pill'); if (!p) { p = document.createElement('button'); p.id = 'pill'; p.dataset.action = 'timer-open'; $('#app').appendChild(p); }
  const b = timer && bookOf(timer.bookId);
  if (!b || !S.profile.onboarded) { p.hidden = true; return; }
  p.hidden = false; p.textContent = `${clock(Date.now() - timer.start)} · ${b.title}`;
  const c = $('#tclock'); if (c) c.textContent = clock(Date.now() - timer.start);
}
setInterval(() => { if (timer) drawPill(); }, 1000);
function timerSheet() {
  const b = timer && bookOf(timer.bookId); if (!b) { timer = null; saveTimer(); drawPill(); return; }
  const min = Math.min(240, Math.max(1, Math.round((Date.now() - timer.start) / 60000)));
  sheet(`<form data-form="timer"><h2>Чтение с таймером</h2>
    <p class="muted" style="margin:-6px 0 16px">«${esc(b.title)}» · <b id="tclock" style="color:var(--ink);font-variant-numeric:tabular-nums">${clock(Date.now() - timer.start)}</b></p>
    <div class="two"><label class="f">Остановка на странице<input class="in" name="page" type="number" inputmode="numeric" min="0" max="20000" required value="${b.page || ''}" placeholder="0"></label>
      <label class="f">Минут чтения<input class="in" name="min" type="number" inputmode="numeric" min="1" max="600" required value="${min}"></label></div>
    <button class="btn wide">Закончить и сохранить</button>
    <div class="actions" style="margin-top:10px"><button type="button" class="btn soft grow" data-action="close-sheet">Читаю дальше</button><button type="button" class="btn danger" data-action="timer-cancel">Сбросить</button></div></form>`);
}

/* ================= review ================= */
let deck = [], deckI = 0;
function reviewSheet() {
  const e = deck[deckI]; if (!e) return closeSheet();
  const b = bookOf(e.bookId), src = b ? [b.author, `«${b.title}»`].filter(Boolean).join(', ') : e.src;
  sheet(`<p class="eyebrow" style="text-align:center;margin-bottom:12px">повторение · ${deckI + 1} из ${deck.length}</p>
    <div class="entry rv ${e.type} c-${e.color || 0}"><div class="entry-top"><span class="tag">${TYPES[e.type].label}</span></div><p>${esc(e.text)}</p>${src ? `<footer>${esc(src)}</footer>` : ''}</div>
    <p class="small muted" style="text-align:center;margin:14px 0">${e.type === 'action' ? 'Это всё ещё важно? Может, пора сделать.' : e.type === 'quote' ? 'Прочитай не спеша. Помнишь, чем это зацепило?' : 'Ты всё ещё так думаешь?'}</p>
    <div class="actions"><button class="btn soft grow" data-action="rv" data-ok="0">Покажи завтра</button><button class="btn grow" data-action="rv" data-ok="1">Помню</button></div>`);
}

/* ================= share cards ================= */
const cssv = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const FS = 'Georgia, "Times New Roman", serif', FN = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
function wrapText(x, text, w) {
  const out = [];
  String(text).split('\n').forEach(par => {
    let line = '';
    par.split(/\s+/).forEach(word => {
      while (x.measureText(word).width > w) { let i = word.length; while (i > 1 && x.measureText(word.slice(0, i)).width > w) i--; if (line) { out.push(line); line = ''; } out.push(word.slice(0, i)); word = word.slice(i); }
      const t = line ? line + ' ' + word : word;
      if (line && x.measureText(t).width > w) { out.push(line); line = word; } else line = t;
    });
    out.push(line);
  });
  return out;
}
function fit(x, text, w, h, sizes, font, lh) { // the biggest size whose lines fit the box
  for (const s of sizes) { x.font = font(s); if (s !== sizes[sizes.length - 1] && String(text).split(/\s+/).some(wd => x.measureText(wd).width > w)) continue; const lines = wrapText(x, text, w); if (lines.length * s * lh <= h) return { s, lines }; }
  const s = sizes[sizes.length - 1]; x.font = font(s);
  const max = Math.max(1, Math.floor(h / (s * lh))), lines = wrapText(x, text, w).slice(0, max); lines[lines.length - 1] = lines[lines.length - 1].replace(/.{0,2}$/, '…');
  return { s, lines };
}
const rr = (x, a, b, w, h, r) => { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); };
function cardBase() {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
  x.fillStyle = cssv('--bg2'); x.fillRect(0, 0, 1080, 1350);
  x.textAlign = 'center'; x.fillStyle = cssv('--muted'); x.font = `600 30px ${FN}`; x.fillText('Читальня · chitalnya.online', 540, 1292);
  return [c, x];
}
function entryCardImg(e) {
  const [c, x] = cardBase(), b = bookOf(e.bookId), q = e.type === 'quote';
  x.fillStyle = cssv(['--peach', '--blush', '--lav', '--sage', '--butter', '--sky'][e.color || 0]); rr(x, 70, 90, 940, 1130, 56); x.fill();
  x.textAlign = 'left'; x.fillStyle = cssv('--accent');
  if (q) { x.font = `700 220px ${FS}`; x.fillText('“', 118, 360); } else { x.font = `700 30px ${FN}`; x.fillText(TYPES[e.type].label.toUpperCase(), 130, 210); }
  const src = b ? [b.author, `«${b.title}»`].filter(Boolean).join(', ') : (e.src || ''), top = q ? 300 : 260, bottom = src ? 1030 : 1150;
  x.fillStyle = cssv('--ink');
  const f = fit(x, e.text, 820, bottom - top, [68, 58, 50, 44, 38, 33, 29], s => `${q ? 'italic ' : ''}500 ${s}px ${FS}`, 1.38), lh = f.s * 1.38, y0 = top + (bottom - top - f.lines.length * lh) / 2;
  f.lines.forEach((l, i) => x.fillText(l, 130, y0 + i * lh + f.s));
  if (src) { x.fillStyle = cssv('--muted'); const s = fit(x, '— ' + src, 820, 100, [34, 30], n => `600 ${n}px ${FN}`, 1.3); s.lines.forEach((l, i) => x.fillText(l, 130, 1090 + i * s.s * 1.3)); }
  return c;
}
async function bookCardImg(b) {
  const [c, x] = cardBase(), col = BOOK_COLORS[(b.color || 0) % 6], cw = 300, ch = 450, cx = 390, cy = 150;
  x.fillStyle = cssv('--surface'); rr(x, 70, 90, 940, 1130, 56); x.fill();
  let drawn = false;
  if (b.cover && b.cover.startsWith('data:')) {
    try {
      const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = b.cover; });
      const k = Math.max(cw / im.naturalWidth, ch / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
      x.save(); rr(x, cx, cy, cw, ch, 18); x.clip(); x.drawImage(im, cx + (cw - w) / 2, cy + (ch - h) / 2, w, h); x.restore(); drawn = true;
    } catch (e) { /* draw a plain cover instead */ }
  }
  if (!drawn) {
    x.fillStyle = col[0]; rr(x, cx, cy, cw, ch, 18); x.fill(); x.fillStyle = col[1]; rr(x, cx, cy, 26, ch, 8); x.fill();
    x.fillStyle = '#4A3F45'; x.textAlign = 'left'; const f = fit(x, b.title, 226, 300, [40, 34, 30, 26, 22], s => `600 ${s}px ${FS}`, 1.2); f.lines.forEach((l, i) => x.fillText(l, cx + 50, cy + 70 + i * f.s * 1.2)); x.textAlign = 'center';
  }
  x.fillStyle = cssv('--muted'); x.font = `600 30px ${FN}`;
  x.fillText(b.status === 'done' ? 'прочитано' + (b.finishedAt ? ' · ' + fmtDate(b.finishedAt, { month: 'long', year: 'numeric' }) : '') : b.status === 'reading' ? 'читаю сейчас' : 'хочу прочитать', 540, 672);
  x.fillStyle = cssv('--ink'); const t = fit(x, b.title, 820, 140, [60, 50, 42], s => `600 ${s}px ${FS}`, 1.15); let y = 745;
  t.lines.forEach(l => { x.fillText(l, 540, y); y += t.s * 1.15; });
  if (b.author) { x.fillStyle = cssv('--muted'); x.font = `500 34px ${FN}`; x.fillText(b.author.length > 46 ? b.author.slice(0, 45) + '…' : b.author, 540, y + 6); y += 58; }
  if (b.rating) { x.font = `400 54px ${FN}`; for (let i = 0; i < 5; i++) { x.fillStyle = i < b.rating ? '#E7B85C' : cssv('--line'); x.fillText('★', 540 + (i - 2) * 64, y + 28); } y += 84; }
  if (b.takeaway && 1180 - y > 80) { x.fillStyle = cssv('--ink'); const f = fit(x, b.takeaway, 800, 1180 - y, [40, 36, 32, 28], s => `italic 500 ${s}px ${FS}`, 1.38); f.lines.forEach((l, i) => x.fillText(l, 540, y + f.s + i * f.s * 1.38)); }
  return c;
}
function yearStats(y) {
  const done = S.books.filter(b => b.status === 'done' && b.finishedAt && new Date(b.finishedAt).getFullYear() === y);
  const ss = S.sessions.filter(s => String(s.date).startsWith(y + '-')), days = new Set(ss.filter(s => s.pages > 0).map(s => s.date));
  return { done, days: days.size, best: runOf(days), min: ss.reduce((n, s) => n + (s.min || 0), 0), entries: S.entries.filter(e => new Date(e.createdAt).getFullYear() === y).length,
    pages: ss.reduce((n, s) => n + s.pages, 0) + done.reduce((n, b) => n + (b.imported ? b.pages || 0 : 0), 0) };
}
const dataYears = () => [...new Set(S.books.filter(b => b.status === 'done' && b.finishedAt).map(b => new Date(b.finishedAt).getFullYear()).concat(S.sessions.map(s => Number(String(s.date).slice(0, 4)))).concat(new Date().getFullYear()))].filter(y => y > 1900 && y < 3000).sort((a, b) => b - a).slice(0, 6);
function yearCardImg(y, st) {
  const [c, x] = cardBase(), ink = cssv('--ink'), mut = cssv('--muted');
  x.fillStyle = mut; x.font = `600 32px ${FN}`; x.fillText((S.profile.name ? S.profile.name + ' · ' : '') + 'итоги чтения', 540, 160);
  x.fillStyle = ink; x.font = `600 88px ${FS}`; x.fillText(`Мой ${y} год`, 540, 262);
  [[st.done.length, plural(st.done.length, BK), '--blush'], [st.pages, plural(st.pages, PG), '--butter'], [st.days, plural(st.days, DAYS) + ' с книгой', '--sage'], [st.entries, plural(st.entries, ['находка', 'находки', 'находок']), '--lav']]
    .forEach(([n, l, col], i) => { const tx = 70 + (i % 2) * 485, ty = 326 + Math.floor(i / 2) * 270; x.fillStyle = cssv(col); rr(x, tx, ty, 455, 240, 44); x.fill(); x.fillStyle = ink; x.font = `600 104px ${FS}`; x.fillText(String(n), tx + 227, ty + 132); x.font = `600 32px ${FN}`; x.fillText(l, tx + 227, ty + 194); });
  const top = st.done.filter(b => b.rating >= 4).sort((a, b) => b.rating - a.rating || b.finishedAt - a.finishedAt).slice(0, 3); let yy = 926;
  if (top.length) {
    x.fillStyle = mut; x.font = `600 30px ${FN}`; x.fillText(top.length > 1 ? 'любимые книги года' : 'любимая книга года', 540, yy); yy += 64; x.fillStyle = ink; x.font = `600 42px ${FS}`;
    top.forEach(b => { let t = b.title; while (x.measureText(t).width > 880 && t.length > 4) t = t.slice(0, -1); x.fillText(t === b.title ? t : t.trim() + '…', 540, yy); yy += 60; });
  }
  const tail = [st.best > 1 ? `лучшая серия — ${st.best} ${plural(st.best, DAYS)} подряд` : '', st.min ? `${dur(st.min)} с таймером` : ''].filter(Boolean).join(' · ');
  if (tail) { x.fillStyle = cssv('--accent'); x.font = `600 32px ${FN}`; x.fillText(tail, 540, Math.max(yy + 14, 1200)); }
  return c;
}
let cardFile = null, cardUrl = '', shareText = '';
function showCard(c, name, text, extra = '') {
  c.toBlob(bl => {
    if (!bl) return toast('Не получилось нарисовать карточку');
    if (cardUrl) URL.revokeObjectURL(cardUrl);
    cardUrl = URL.createObjectURL(bl); shareText = text; cardFile = null;
    try { cardFile = new File([bl], name, { type: 'image/png' }); } catch (e) { /* very old browser */ }
    const can = !!(cardFile && navigator.canShare && navigator.canShare({ files: [cardFile] }));
    sheet(`<h2>Карточка</h2>${extra}<img class="cardimg" src="${cardUrl}" alt="Карточка, которой можно поделиться">
      <p class="small muted" style="text-align:center;margin:10px 0 14px">${can ? 'Отправь друзьям или сохрани себе.' : 'Зажми картинку, чтобы сохранить или отправить её.'}</p>
      <div class="actions">${can ? `<button class="btn grow" data-action="card-share">Поделиться</button>` : ''}${TG ? '' : `<a class="btn soft grow" href="${cardUrl}" download="${name}">Скачать</a>`}<button class="btn soft ${can || !TG ? '' : 'grow'}" data-action="copy-text">Текст</button></div>`);
  }, 'image/png');
}
function copyText(t) {
  const ok = () => toast('Скопировано'), old = () => { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); ok(); } catch (e) { toast('Не получилось скопировать'); } a.remove(); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, old); else old();
}
const entryText = e => { const b = bookOf(e.bookId), src = b ? [b.author, `«${b.title}»`].filter(Boolean).join(', ') : e.src; return (e.type === 'quote' ? `«${e.text}»` : e.text) + (src ? `\n— ${src}` : ''); };
function digest(b) {
  const list = S.entries.filter(e => e.bookId === b.id).sort((a, c) => (Number(a.page) || 1e9) - (Number(c.page) || 1e9) || a.createdAt - c.createdAt), pgn = e => e.page ? ` (стр. ${e.page})` : '';
  const sec = (type, title, fn) => { const l = list.filter(e => e.type === type); return l.length ? `## ${title}\n\n` + l.map(fn).join('\n\n') : ''; };
  return [`# ${b.title}`, [b.author, b.rating ? '★'.repeat(b.rating) : '', b.finishedAt ? 'прочитано ' + fmtDate(b.finishedAt, { day: 'numeric', month: 'long', year: 'numeric' }) : ''].filter(Boolean).join(' · '),
    b.takeaway ? `## Главное\n\n${b.takeaway}` : '', sec('quote', 'Цитаты', e => `> ${e.text.replace(/\n/g, '\n> ')}${pgn(e)}`), sec('note', 'Заметки', e => `- ${e.text}${pgn(e)}`), sec('action', 'Применю', e => `- [${e.done ? 'x' : ' '}] ${e.text}`)].filter(Boolean).join('\n\n') + '\n';
}

/* ================= account & sync (Supabase) ================= */
const CFG = window.CHITALNYA || {}, SB = String(CFG.supabaseUrl || '').trim().replace(/\/+$/, ''), SBK = String(CFG.supabaseKey || '').trim();
const cloudOn = /^https:\/\/[\w.-]+$/.test(SB) && !!SBK;
const AKEY = 'chitalnya.auth';
let auth = null, otpEmail = '', syncT, syncing = false, syncErr = '', refreshing = null;
try { auth = JSON.parse(localStorage.getItem(AKEY) || 'null'); if (!auth || !auth.refresh || !auth.uid) auth = null; } catch (e) { auth = null; }
if (!cloudOn) auth = null;
const saveAuth = () => { try { auth ? localStorage.setItem(AKEY, JSON.stringify(auth)) : localStorage.removeItem(AKEY); } catch (e) { /* ignore */ } };
async function sb(path, opt = {}, authed = true) {
  if (authed) await fresh();
  const r = await fetch(SB + path, { ...opt, headers: { apikey: SBK, 'Content-Type': 'application/json', ...(authed ? { Authorization: 'Bearer ' + auth.access } : {}), ...opt.headers } });
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { /* not json */ }
  if (!r.ok) { const er = new Error((j && (j.msg || j.message || j.error_description)) || 'HTTP ' + r.status); er.status = r.status; throw er; }
  return j;
}
function setSession(j) {
  if (!j || !j.access_token || !j.refresh_token) throw new Error('нет сессии');
  const u = j.user || {};
  auth = { rev: 0, dirty: true, ...(auth || {}), access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (Number(j.expires_in) || 3600) * 1000, uid: u.id || (auth && auth.uid), email: u.email || (auth && auth.email) || '' };
  saveAuth();
}
function fresh() {
  if (!auth) return Promise.reject(new Error('нужно войти'));
  if (auth.exp - Date.now() > 60000) return Promise.resolve();
  return refreshing || (refreshing = sb('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: auth.refresh }) }, false)
    .then(setSession, e => { if (e.status === 400 || e.status === 401) { auth = null; saveAuth(); } throw e; }).finally(() => { refreshing = null; }));
}
const authErr = e => e.status === 429 ? 'Слишком часто — попробуй через пару минут' : e.status === 403 || e.status === 401 || e.status === 400 ? 'Код не подошёл или устарел' : !navigator.onLine ? 'Нет интернета' : 'Не получилось: ' + e.message;
function touch() {
  if (TG && tgOK) { if (!tgm.dirty) { tgm.dirty = true; saveTg(); } clearTimeout(tgT); tgT = setTimeout(tgSync, 2500); }
  if (!auth) return; if (!auth.dirty) { auth.dirty = true; saveAuth(); } clearTimeout(syncT); syncT = setTimeout(sync, 2500);
}
async function sync() {
  if (!cloudOn || !auth || syncing) return;
  if (!navigator.onLine) { syncErr = 'нет интернета'; return; }
  syncing = true; clearTimeout(syncT);
  try {
    const rows = await sb(`/rest/v1/rooms?select=data,updated_at&user_id=eq.${encodeURIComponent(auth.uid)}`), remote = rows && rows[0];
    const rrev = remote ? Date.parse(remote.updated_at) || 1 : 0, rd = remote && remote.data;
    if (rd && Array.isArray(rd.books) && Array.isArray(rd.entries) && rrev !== auth.rev) {
      const empty = !S.books.length && !S.entries.length && !S.sessions.length;
      if (empty || (auth.rev && !auth.dirty)) { adopt(rd); auth.dirty = false; } else { adopt(merge(S, rd)); auth.dirty = true; }
      auth.rev = rrev; store(); saveAuth();
      if (!root.classList.contains('open') || !S.profile.onboarded) render();
    }
    if (auth.dirty || !remote) {
      const at = S.updatedAt, now = new Date();
      await sb('/rest/v1/rooms?on_conflict=user_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ user_id: auth.uid, data: S, updated_at: now.toISOString() }) });
      auth.rev = now.getTime(); auth.dirty = S.updatedAt !== at; auth.at = Date.now(); saveAuth();
      if (auth.dirty) touch();
    } else { auth.at = Date.now(); saveAuth(); }
    syncErr = '';
  } catch (e) { syncErr = !auth ? 'нужно войти заново' : e.message; }
  finally { syncing = false; }
}
function accountBlock() {
  if (auth) return `<p class="small muted" style="margin-bottom:12px">Ты в аккаунте <b>${esc(auth.email)}</b>. ${syncErr ? 'Синхронизация не прошла: ' + esc(syncErr) + '.' : auth.at ? 'Записи сохранены в облаке ' + new Date(auth.at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) + '.' : 'Записи синхронизируются.'}</p>
    <div class="actions"><button type="button" class="btn soft grow" data-action="sync-now">Синхронизировать</button><button type="button" class="btn soft grow" data-action="auth-out">Выйти</button></div>`;
  if (otpEmail) return `<p class="small muted" style="margin-bottom:12px">Отправила письмо на <b>${esc(otpEmail)}</b>. Введи код из него — или просто открой ссылку из письма на этом устройстве.</p>
    <div class="actions"><input class="in" id="authcode" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="Код из письма" style="flex:1"><button type="button" class="btn" data-action="auth-verify">Войти</button></div>
    <button type="button" class="btn soft sm" data-action="auth-back" style="margin-top:10px">Другая почта</button>`;
  return `<p class="small muted" style="margin-bottom:12px">Войди по почте — и записи будут на всех твоих устройствах и не потеряются. Пароль не нужен: пришлю код.</p>
    <div class="actions"><input class="in" id="authmail" type="email" inputmode="email" autocomplete="email" placeholder="Твоя почта" style="flex:1"><button type="button" class="btn" data-action="auth-send">Получить код</button></div>`;
}
function drawAcct() { const a = $('#acct'); if (a) a.innerHTML = accountBlock(); }
async function startCloud() {
  if (!cloudOn) return;
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.get('access_token') && h.get('refresh_token')) { // came back from the link in the e-mail
    history.replaceState(null, '', location.pathname + location.search);
    try {
      auth = { rev: 0, dirty: true, access: h.get('access_token'), refresh: h.get('refresh_token'), exp: Date.now() + (Number(h.get('expires_in')) || 3600) * 1000, uid: 'x', email: '' };
      const u = await sb('/auth/v1/user'); auth.uid = u.id; auth.email = u.email || ''; saveAuth(); toast('Ты в аккаунте — записи синхронизируются');
    } catch (e) { auth = null; saveAuth(); toast('Не получилось войти по ссылке'); }
  } else if (h.get('error_description')) { history.replaceState(null, '', location.pathname + location.search); toast('Ссылка из письма устарела — запроси новую'); }
  if (auth) sync();
  document.addEventListener('visibilitychange', () => { if (auth && (document.visibilityState === 'visible' || auth.dirty)) sync(); });
  window.addEventListener('online', () => { if (auth) sync(); });
}

/* ================= Telegram Mini App ================= */
// Inside Telegram the room is kept in Telegram CloudStorage (per user, per bot): no server, same data on every device.
const TKEY = 'chitalnya.tg', CH = 3800;
let TG = null, tgOK = false, tgErr = '', tgT, tgBusy = false, tgLast = [], tgm = { uid: '', rev: 0, n: 0, dirty: true, covers: {} };
try { const m = JSON.parse(localStorage.getItem(TKEY) || 'null'); if (m && typeof m === 'object') tgm = { ...tgm, ...m, covers: { ...(m.covers || {}) } }; } catch (e) { /* fresh */ }
const saveTg = () => { try { localStorage.setItem(TKEY, JSON.stringify(tgm)); } catch (e) { /* ignore */ } };
const cs = (m, ...a) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('Telegram не отвечает')), 20000); TG.CloudStorage[m](...a, (e, v) => { clearTimeout(t); e ? rej(new Error(String(e))) : res(v); }); });
const each = async (list, fn) => { for (let i = 0; i < list.length; i += 8) await Promise.all(list.slice(i, i + 8).map(fn)); };
const ckeys = (id, len) => Array.from({ length: Math.ceil(len / CH) }, (_, i) => `c_${id}_${i}`);
function tgChrome() {
  if (!TG) return;
  try {
    const c = THEMES[S.profile.theme][2]; TG.setHeaderColor(c); TG.setBackgroundColor(c);
    if (root.classList.contains('open') || bookId) TG.BackButton.show(); else TG.BackButton.hide();
  } catch (e) { /* old client */ }
}
async function tgSync() {
  if (!TG || !tgOK || tgBusy) return;
  tgBusy = true; clearTimeout(tgT);
  try {
    let meta = null; try { meta = JSON.parse(await cs('getItem', 'meta') || 'null'); } catch (e) { if (!/JSON/.test(e.message)) throw e; }
    if (meta && meta.rev && meta.rev !== tgm.rev) {
      const keys = Array.from({ length: Math.min(1000, Number(meta.n) || 0) }, (_, i) => 'd' + i), parts = await cs('getItems', keys);
      const rd = JSON.parse(keys.map(k => parts[k] || '').join(''));
      if (!Array.isArray(rd.books) || !Array.isArray(rd.entries)) throw new Error('копия повреждена');
      const mine = new Map(S.books.map(b => [b.id, b.cover || ''])), need = [];
      rd.books.forEach(b => {
        const m = /^tg:(\d+)$/.exec(b.cover || ''); if (!m) return;
        const loc = mine.get(b.id) || '';
        if (loc.length === Number(m[1])) b.cover = loc; else { b.cover = ''; need.push([b.id, Number(m[1])]); }
      });
      const empty = !S.books.length && !S.entries.length && !S.sessions.length;
      if (empty || (tgm.rev && !tgm.dirty)) { adopt(rd); tgm.dirty = false; } else { adopt(merge(S, rd)); tgm.dirty = true; }
      tgm.rev = meta.rev; tgm.n = keys.length; tgLast = []; store(); saveTg();
      if (!root.classList.contains('open') || !S.profile.onboarded) render();
      for (const [id, len] of need) {
        const ks = ckeys(id, len), o = await cs('getItems', ks), u = ks.map(k => o[k] || '').join(''), b = bookOf(id);
        if (b && !b.cover && okCover(u)) { b.cover = u; tgm.covers[id] = u.length; }
      }
      if (need.length) { store(); saveTg(); if (!root.classList.contains('open')) render(); }
    }
    if (tgm.dirty || !meta) {
      const at = S.updatedAt, local = {};
      const books = S.books.map(b => { if (!b.cover || !b.cover.startsWith('data:')) return b; local[b.id] = b.cover; return { ...b, cover: 'tg:' + b.cover.length }; });
      const json = JSON.stringify({ ...S, books }).replace(/[\u0080-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
      const chunks = []; for (let i = 0; i < json.length; i += CH) chunks.push(json.slice(i, i + CH));
      let room = 1000 - chunks.length; // Telegram keeps up to 1024 keys per user
      const gone = Object.keys(tgm.covers).filter(id => !local[id] || local[id].length !== tgm.covers[id]);
      if (gone.length) { await cs('removeItems', gone.flatMap(id => ckeys(id, tgm.covers[id])).slice(0, 900)); gone.forEach(id => delete tgm.covers[id]); saveTg(); }
      Object.values(tgm.covers).forEach(len => { room -= Math.ceil(len / CH); });
      for (const [id, u] of Object.entries(local)) {
        if (tgm.covers[id]) continue;
        const ks = ckeys(id, u.length); if (room < ks.length) continue; room -= ks.length;
        await each(ks.map((k, i) => [k, u.slice(i * CH, (i + 1) * CH)]), ([k, v]) => cs('setItem', k, v));
        tgm.covers[id] = u.length; saveTg();
      }
      await each(chunks.map((v, i) => [i, v]).filter(([i, v]) => tgLast[i] !== v), ([i, v]) => cs('setItem', 'd' + i, v));
      if (tgm.n > chunks.length) await cs('removeItems', Array.from({ length: tgm.n - chunks.length }, (_, i) => 'd' + (chunks.length + i)));
      const rev = Date.now(); await cs('setItem', 'meta', JSON.stringify({ rev, n: chunks.length }));
      tgLast = chunks; tgm.rev = rev; tgm.n = chunks.length; tgm.dirty = S.updatedAt !== at; saveTg();
      if (tgm.dirty) touch();
    }
    tgErr = '';
  } catch (e) { tgErr = e.message || 'ошибка'; }
  finally { tgBusy = false; }
}
function startTelegram() {
  let flag = false; try { flag = sessionStorage.getItem('chitalnya.intg') === '1'; } catch (e) { /* no storage */ }
  if (!/tgWebApp/.test(location.hash) && !flag && !(window.Telegram && window.Telegram.WebApp)) return;
  const boot = () => {
    const t = window.Telegram && window.Telegram.WebApp; if (!t || !t.initData) return; // opened outside Telegram
    try { sessionStorage.setItem('chitalnya.intg', '1'); } catch (e) { /* ignore */ }
    TG = t; document.documentElement.classList.add('tg');
    const u = (t.initDataUnsafe && t.initDataUnsafe.user) || {}, id = String(u.id || '');
    try { t.ready(); t.expand(); if (t.disableVerticalSwipes) t.disableVerticalSwipes(); t.BackButton.onClick(() => { if (root.classList.contains('open')) closeSheet(); else if (bookId) A.back(); }); } catch (e) { /* old client */ }
    tgOK = !!(id && t.CloudStorage && (!t.isVersionAtLeast || t.isVersionAtLeast('6.9')));
    if (tgm.uid && id && tgm.uid !== id) { S = blank(); initGame(); tgm = { uid: id, rev: 0, n: 0, dirty: false, covers: {} }; store(); } // another Telegram account on this phone
    tgm.uid = id; saveTg();
    if (!S.profile.onboarded && !S.profile.name && u.first_name) S.profile.name = String(u.first_name).slice(0, 30);
    render();
    if (tgOK) tgSync();
    document.addEventListener('visibilitychange', () => { if (tgOK && (document.visibilityState === 'visible' || tgm.dirty)) tgSync(); });
  };
  if (window.Telegram && window.Telegram.WebApp) return boot();
  const sc = document.createElement('script'); sc.src = 'https://telegram.org/js/telegram-web-app.js'; sc.onload = boot; document.head.appendChild(sc);
}

/* ================= actions ================= */
function addPages(b, newPage, min = 0) {
  const before = levelOf(totalPages()), old = b.page || 0, delta = newPage - old;
  b.page = newPage; b.updatedAt = Date.now();
  if (b.status === 'want') { b.status = 'reading'; b.startedAt = Date.now(); }
  if (delta > 0 || min > 0) S.sessions.push({ id: uid(), bookId: b.id, date: dkey(), pages: Math.max(0, delta), at: Date.now(), ...(min > 0 ? { min } : {}) });
  if (delta > 0) award(delta);
  const after = levelOf(totalPages());
  if (b.pages && newPage >= b.pages) { finishBook(b); return; }
  closeSheet();
  cheer(after > before ? `Растение подросло: ${LEVEL_NAMES[after]}` : delta > 0 ? (min ? `${pg(delta)} за ${dur(min)}` : `${pg(delta)} за сегодня`) : min ? `${dur(min)} с книгой` : 'Закладка переставлена');
}
function finishBook(b) {
  if (!b.rewarded) { b.rewarded = true; award(50); }
  b.status = 'done'; b.finishedAt = b.finishedAt || Date.now(); b.updatedAt = Date.now(); if (b.pages) b.page = b.pages;
  save(); render(); finishedSheet(b);
}
function setStatus(b, s) {
  if (b.status === s) return;
  if (s === 'done') return finishBook(b);
  b.status = s; b.updatedAt = Date.now();
  if (s === 'reading') { b.startedAt = b.startedAt || Date.now(); if (b.pages && b.page >= b.pages) b.page = 0; }
  if (s === 'want') b.order = Math.max(0, ...S.books.map(x => x.order || 0)) + 1;
  save(); render();
}

const A = {
  nav: d => { view = d.view; bookId = null; render(true); },
  back: () => { bookId = null; render(true); },
  'find-covers': (d, el) => findCovers(el.closest('form')),
  'cover-photo': () => $('#coverfile', root).click(),
  'pick-cover': (d, el) => {
    const f = el.closest('form'), c = coverCands[Number(d.i)];
    el.parentElement.querySelectorAll('.cv').forEach(x => x.classList.toggle('on', x === el));
    f.cover.value = c ? c.url : ''; if (!c) return;
    if (!f.author.value.trim() && c.author) f.author.value = c.author;
    if (!f.pages.value && c.pages > 0) f.pages.value = c.pages;
    if (c.url.startsWith('https://covers.openlibrary.org/')) shrink(c.url).then(u => { if (okCover(u) && f.isConnected && f.cover.value === c.url) { f.cover.value = u; c.url = u; } }).catch(() => {});
  },
  shop: shopSheet,
  'buy-freeze': () => {
    const g = S.game; if (g.freeze >= 2) return toast('Больше двух оберегов с собой не унести');
    if (g.coins < 60) return toast(`Не хватает ${60 - g.coins} ${SP}`);
    g.coins -= 60; g.freeze++; save(); render(); shopSheet(); toast('Оберег в запасе — серия под защитой');
  },
  'timer-start': d => {
    if (timer && bookOf(timer.bookId)) return timerSheet();
    const b = bookOf(d.id || bookId) || byStatus('reading')[0]; if (!b) return logSheet();
    timer = { bookId: b.id, start: Date.now() }; saveTimer(); closeSheet(); drawPill(); toast('Таймер идёт. Приятного чтения');
  },
  'timer-open': timerSheet,
  'timer-cancel': () => { timer = null; saveTimer(); drawPill(); closeSheet(); toast('Таймер сброшен'); },
  review: () => { deck = dueList(); deckI = 0; if (deck.length) reviewSheet(); },
  rv: d => {
    const e = deck[deckI]; if (!e) return closeSheet();
    const n = d.ok === '1' ? Math.min(RV.length - 1, e.rv ? e.rv.n + 1 : 1) : 0;
    e.rv = { n, due: Date.now() + RV[n] * DAY, at: Date.now(), c: ((e.rv && e.rv.c) || 0) + 1 }; e.updatedAt = Date.now(); award(2); deckI++;
    if (deckI < deck.length) { save(); reviewSheet(); } else { const k = deck.length; deck = []; closeSheet(); cheer(`Повторено: ${k}`); }
  },
  'card-entry': d => { const e = S.entries.find(x => x.id === d.id); if (e) showCard(entryCardImg(e), 'chitalnya-quote.png', entryText(e)); },
  'card-book': d => { const b = bookOf(d.id || bookId); if (b) bookCardImg(b).then(c => showCard(c, 'chitalnya-book.png', [`«${b.title}»${b.author ? ' — ' + b.author : ''}`, b.rating ? '★'.repeat(b.rating) : '', b.takeaway].filter(Boolean).join('\n'))); },
  'card-year': d => {
    const ys = dataYears(), now = new Date().getFullYear(); let y = Number(d.y) || now;
    if (!d.y && !yearStats(now).done.length && ys.includes(now - 1) && yearStats(now - 1).done.length) y = now - 1;
    const st = yearStats(y);
    showCard(yearCardImg(y, st), `chitalnya-${y}.png`, `Мой ${y} год с книгами: ${st.done.length} ${plural(st.done.length, BK)}, ${pg(st.pages)}. Читаю в «Читальне» — chitalnya.online`,
      ys.length > 1 ? `<div class="chips" style="margin-bottom:14px">${ys.map(v => `<button class="chip ${v === y ? 'on' : ''}" data-action="card-year" data-y="${v}">${v}</button>`).join('')}</div>` : '');
  },
  'card-share': () => { if (cardFile) navigator.share({ files: [cardFile] }).catch(() => {}); },
  'copy-text': () => copyText(shareText),
  'share-text': () => { if (navigator.share) navigator.share({ text: shareText }).catch(() => {}); else copyText(shareText); },
  'dl-text': d => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([shareText], { type: 'text/markdown' })); a.download = d.name || 'konspekt.md'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); },
  digest: d => {
    const b = bookOf(d.id); if (!b) return; shareText = digest(b);
    sheet(`<h2>Конспект</h2><p class="small muted" style="margin:-6px 0 12px">Главное из «${esc(b.title)}» одним текстом — для заметок, блога или друга.</p>
      <textarea class="in" readonly style="min-height:240px;font-size:14px">${esc(shareText)}</textarea>
      <div class="actions" style="margin-top:12px"><button class="btn grow" data-action="copy-text">Скопировать</button>${navigator.share ? `<button class="btn soft" data-action="share-text">Поделиться</button>` : ''}${TG ? '' : `<button class="btn soft" data-action="dl-text" data-name="${esc(b.title.replace(/[^\wа-яё -]/gi, '').trim().slice(0, 60) || 'konspekt')}.md">Файл</button>`}</div>`);
  },
  ygoal: d => { S.profile.yearGoal = Math.max(1, Math.min(365, (S.profile.yearGoal || 12) + Number(d.d))); save(); render(); },
  wipe: async () => {
    if (!confirm('Удалить все книги, записи и прогресс — на этом устройстве' + (auth ? ' и в облаке' : TG && tgOK ? ' и в Telegram' : '') + '? Вернуть их будет нельзя.')) return;
    try {
      if (auth) { await sb(`/rest/v1/rooms?user_id=eq.${encodeURIComponent(auth.uid)}`, { method: 'DELETE' }); await sb('/auth/v1/logout', { method: 'POST' }).catch(() => {}); }
      if (TG && tgOK) { const ks = await cs('getKeys'); for (let i = 0; i < ks.length; i += 100) await cs('removeItems', ks.slice(i, i + 100)); }
    } catch (e) { return toast('Не получилось удалить копию в облаке — попробуй ещё раз с интернетом'); }
    clearTimeout(syncT); clearTimeout(tgT); [KEY, AKEY, TKEY, TMKEY].forEach(k => { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } });
    location.reload();
  },
  claim: d => {
    const q = quests().find(x => x.id === d.id), k = dkey(); if (!q || !q.done || q.claimed) return;
    if (S.game.q.date !== k) S.game.q = { date: k, claimed: {} };
    S.game.q.claimed[q.id] = true; award(q.reward); cheer('Задание выполнено');
  },
  buy: d => {
    const it = ITEMS.find(x => x.id === d.id), g = S.game; if (!it) return;
    if (g.owned.includes(it.id)) { g.hidden = g.hidden.includes(it.id) ? g.hidden.filter(x => x !== it.id) : [...g.hidden, it.id]; save(); render(); shopSheet(); return; }
    if (g.coins < it.price) return toast(`Не хватает ${it.price - g.coins} ${SP} — почитай ещё немного`);
    g.coins -= it.price; g.owned.push(it.id); cheer(`«${it.name}» теперь в комнате`); shopSheet();
  },
  'add-menu': addMenu,
  'close-sheet': closeSheet,
  settings: settingsSheet,
  'add-entry': d => entrySheet(d.type, null, d.book, d.pin),
  'edit-entry': d => entrySheet(null, d.id),
  'add-book': d => bookSheet(null, d.status),
  'edit-book': d => bookSheet(d.id),
  'open-book': d => { bookId = d.id; render(true); },
  log: d => logSheet(d.id || bookId),
  'shelf-tab': d => { shelfTab = d.tab; render(); },
  'j-filter': d => { jFilter = d.f; render(); },
  recall: () => { const pool = S.entries.filter(e => !e.pinned && e.id !== recallId); if (pool.length) recallId = pool[Math.floor(Math.random() * pool.length)].id; render(); },
  'toggle-pin': d => { const e = S.entries.find(x => x.id === d.id); e.pinned = !e.pinned; e.updatedAt = Date.now(); if (e.pinned) e.pinnedAt = Date.now(); save(); render(); toast(e.pinned ? 'Прикреплено на доску' : 'Снято с доски'); },
  'toggle-done': d => { const e = S.entries.find(x => x.id === d.id); e.done = !e.done; e.updatedAt = Date.now(); if (e.done) { e.doneAt = Date.now(); if (!e.rewarded) { e.rewarded = true; award(15); } cheer('Сделано — книга прочитана не зря'); } else { save(); render(); } },
  'del-entry': d => { if (!confirm('Удалить эту запись?')) return; S.entries = S.entries.filter(x => x.id !== d.id); S.deleted[d.id] = Date.now(); save(); closeSheet(); render(); },
  'del-book': d => {
    const b = bookOf(d.id); if (!b || !confirm(`Удалить «${b.title}»? Записи из неё останутся в находках.`)) return;
    S.entries.forEach(e => { if (e.bookId === b.id) { e.bookId = ''; e.src = b.title; } });
    S.books = S.books.filter(x => x.id !== b.id); S.deleted[b.id] = Date.now(); S.sessions.forEach(s => { if (s.bookId === b.id) s.bookId = ''; });
    bookId = null; save(); closeSheet(); render(true);
  },
  'set-status': d => setStatus(bookOf(bookId), d.status),
  'start-book': d => { setStatus(bookOf(d.id), 'reading'); toast('Книга на столе. Приятного чтения'); },
  move: d => {
    const q = byStatus('want'), i = q.findIndex(b => b.id === d.id), j = i + Number(d.d); if (j < 0 || j >= q.length) return;
    [q[i], q[j]] = [q[j], q[i]]; q.forEach((b, n) => b.order = n); save(); render();
  },
  goal: d => { S.profile.goal = Math.max(5, Math.min(500, S.profile.goal + Number(d.d))); save(); render(); },
  rate: (d, el) => {
    const n = Number(d.n), form = el.closest('form');
    if (form) { form.rating.value = n; el.parentElement.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i < n)); return; }
    const b = bookOf(bookId); b.rating = b.rating === n ? 0 : n; save(); render();
  },
  theme: (d, el) => { S.profile.theme = d.theme; save(); render(); el.parentElement.querySelectorAll('.swatch').forEach(s => s.classList.toggle('on', s === el)); },
  export: () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }));
    a.download = `chitalnya-${dkey()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  },
  import: () => $('#importfile').click(),
  'import-csv': () => $('#csvfile').click(),
  remind: () => {
    const m = /^(\d\d):(\d\d)$/.exec($('#remindtime').value); if (!m) return toast('Выбери время');
    S.profile.remind = m[0]; save();
    const d = new Date(), z = n => String(n).padStart(2, '0'), day = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}`;
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Chitalnya//RU', 'BEGIN:VEVENT', 'UID:reading-reminder@chitalnya.online',
      `DTSTAMP:${d.toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${day}T${m[1]}${m[2]}00`, 'DURATION:PT20M', 'RRULE:FREQ=DAILY',
      'SUMMARY:Время почитать', `DESCRIPTION:${S.profile.goal} стр. сегодня — и комната станет уютнее. ${location.origin}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Время почитать', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'chitalnya.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Открой файл — календарь предложит добавить напоминание');
  },
  login: () => sheet(`<h2>Вход</h2><div id="acct">${accountBlock()}</div>`),
  'auth-send': async (d, el) => {
    const email = $('#authmail').value.trim().toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(email)) return toast('Проверь адрес почты');
    el.disabled = true;
    try {
      await sb('/auth/v1/otp?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { method: 'POST', body: JSON.stringify({ email, create_user: true }) }, false);
      otpEmail = email; drawAcct(); toast('Письмо отправлено');
    } catch (e) { el.disabled = false; toast(authErr(e)); }
  },
  'auth-back': () => { otpEmail = ''; drawAcct(); },
  'auth-verify': async (d, el) => {
    const token = $('#authcode').value.replace(/\s/g, ''); if (!/^\d{6,10}$/.test(token)) return toast('Введи код из письма');
    el.disabled = true;
    try {
      setSession(await sb('/auth/v1/verify', { method: 'POST', body: JSON.stringify({ type: 'email', email: otpEmail, token }) }, false));
      otpEmail = ''; await sync(); if (!S.profile.onboarded) closeSheet(); else drawAcct(); toast('Ты в аккаунте — записи синхронизируются');
    } catch (e) { el.disabled = false; toast(authErr(e)); }
  },
  'auth-out': () => {
    if (!confirm('Выйти из аккаунта? Записи останутся на этом устройстве, но перестанут синхронизироваться.')) return;
    sb('/auth/v1/logout', { method: 'POST' }).catch(() => {}).finally(() => { auth = null; saveAuth(); drawAcct(); });
  },
  'sync-now': async () => { await sync(); drawAcct(); toast(syncErr ? 'Не получилось: ' + syncErr : 'Всё синхронизировано'); },
};

const FORMS = {
  welcome: f => {
    S.profile.name = f.name.value.trim(); S.profile.goal = Number(f.goal.value) || 20; S.profile.onboarded = true; save(); render(true);
    if (!S.books.length) { bookSheet(null, 'reading'); toast('Начнём с книги, которую читаешь сейчас'); }
  },
  timer: f => {
    const b = timer && bookOf(timer.bookId); if (!b) return closeSheet();
    let p = Math.max(0, Math.round(Number(f.page.value) || 0)); if (b.pages) p = Math.min(p, b.pages);
    const min = Math.max(1, Math.min(600, Math.round(Number(f.min.value) || 1)));
    timer = null; saveTimer(); drawPill(); addPages(b, p, min);
  },
  entry: f => {
    const text = f.text.value.trim(); if (!text) return;
    const id = f.dataset.id, data = { type: f.type.value, text, bookId: f.bookId.value, page: f.page.value.trim(), pinned: f.pinned.checked, updatedAt: Date.now() };
    if (id) { const e = S.entries.find(x => x.id === id); if (data.pinned && !e.pinned) data.pinnedAt = Date.now(); Object.assign(e, data); }
    else { S.entries.push({ id: uid(), createdAt: Date.now(), done: false, color: (S.entries.length * 5 + 1) % 6, pinnedAt: data.pinned ? Date.now() : 0, ...data }); award(5); }
    closeSheet(); cheer(id ? 'Сохранено' : data.pinned ? 'Приклеено на доску' : 'Находка сохранена');
  },
  book: f => {
    const title = f.title.value.trim(); if (!title) return;
    const id = f.dataset.id, status = f.status.value;
    const data = { title, author: f.author.value.trim(), pages: Number(f.pages.value) || 0, deadline: f.deadline.value, cover: okCover(f.cover.value) ? f.cover.value : '', updatedAt: Date.now() };
    let b;
    if (id) { b = bookOf(id); Object.assign(b, data); }
    else { b = { id: uid(), createdAt: Date.now(), page: 0, status: 'want', color: S.books.length % 6, order: Math.max(0, ...S.books.map(x => x.order || 0)) + 1, ...data }; S.books.push(b); shelfTab = status; }
    save(); closeSheet();
    if (b.status !== status) setStatus(b, status); else render();
    if (!id && status !== 'done') toast(status === 'reading' ? 'Книга на столе' : 'Книга в очереди');
  },
  log: f => {
    const b = bookOf(f.bookId.value); let p = Math.max(0, Math.round(Number(f.page.value) || 0));
    if (b.pages) p = Math.min(p, b.pages);
    addPages(b, p);
  },
  finished: f => { const b = bookOf(f.dataset.id); b.rating = Number(f.rating.value) || 0; b.takeaway = f.takeaway.value.trim(); closeSheet(); cheer('Ещё одна книга с тобой'); },
  settings: f => { S.profile.name = f.name.value.trim(); S.profile.goal = Math.max(1, Math.min(1000, Number(f.goal.value) || 20)); save(); closeSheet(); render(); },
};

/* ================= events ================= */
document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-action]'); if (!el) return;
  if (el.tagName === 'A') ev.preventDefault();
  const fn = A[el.dataset.action]; if (fn) fn(el.dataset, el);
});
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape' && root.classList.contains('open')) return closeSheet();
  if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[role=button][data-action]')) { ev.preventDefault(); ev.target.click(); }
});
document.addEventListener('submit', ev => { ev.preventDefault(); const fn = FORMS[ev.target.dataset.form]; if (fn) fn(ev.target); });
document.addEventListener('input', ev => {
  if (ev.target.id === 'jq') { jQuery = ev.target.value; $('#jlist').innerHTML = journalList(); }
  if (ev.target.dataset.field === 'takeaway') { const b = bookOf(bookId); if (b) { b.takeaway = ev.target.value; save(); } }
});
document.addEventListener('change', ev => {
  const t = ev.target;
  if (t.name === 'type' && t.form?.dataset.form === 'entry') t.form.text.placeholder = TYPES[t.value].ph;
  if (t.name === 'title' && t.form && t.form.dataset.form === 'book' && !t.form.dataset.id && !t.form.cover.value && t.value.trim()) findCovers(t.form);
  if (t.id === 'coverfile' && t.files[0]) {
    const f = t.closest('form'), url = URL.createObjectURL(t.files[0]);
    shrink(url).then(u => { coverCands = [{ url: u, title: 'Своё фото' }].concat(coverCands.filter(c => c.url !== u)).slice(0, 14); f.cover.value = u; $('#covers', root).innerHTML = coverStrip(u); $('#covhint', root).textContent = 'Фото добавлено как обложка.'; })
      .catch(() => toast('Не получилось прочитать это фото')).finally(() => URL.revokeObjectURL(url));
    t.value = '';
  }
  if (t.dataset.change === 'log-book') { const b = bookOf(t.value); t.form.page.value = b.page || ''; $('#loghint').textContent = logHint(b); }
  if (t.id === 'importfile' && t.files[0]) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (!Array.isArray(d.books) || !Array.isArray(d.entries)) throw 0;
        if (!confirm('Заменить всё, что есть сейчас, данными из копии?')) return;
        adopt(d);
        save(); closeSheet(); bookId = null; render(true); toast('Копия загружена');
      } catch (e) { toast('Это не похоже на копию «Читальни»'); }
    };
    r.readAsText(t.files[0]);
  }
  if (t.id === 'csvfile' && t.files[0]) {
    const r = new FileReader();
    r.onload = () => { const n = importCSV(String(r.result)); if (!n) return toast('Не нашла в файле столбец с названиями книг'); closeSheet(); view = 'shelf'; bookId = null; cheer(`Добавлено: ${n.add} ${plural(n.add, BK)}${n.skip ? `, уже были: ${n.skip}` : ''}`); };
    r.readAsText(t.files[0]); t.value = '';
  }
});

document.addEventListener('error', ev => { const t = ev.target; if (!t || t.tagName !== 'IMG') return; if (t.classList.contains('cimg')) t.remove(); else if (t.closest('.cv')) t.closest('.cv').remove(); }, true);

if (!THEMES[S.profile.theme]) S.profile.theme = 'peach';
initGame(S.game);
render(true);
drawPill();
guard();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { guard(); drawPill(); } });
(function intent() { // app shortcuts and text shared from other apps
  const q = new URLSearchParams(location.search), go = q.get('do'), t = [q.get('title'), q.get('text'), q.get('url')].filter(Boolean).join('\n').trim().slice(0, 4000);
  if (!go && !t) return;
  history.replaceState(null, '', location.pathname + location.hash);
  if (!S.profile.onboarded) return;
  if (t) entrySheet('quote', null, null, false, t); else if (go === 'quote') entrySheet('quote'); else if (go === 'log') logSheet(); else if (go === 'timer') A['timer-start']({});
})();
startTelegram();
startCloud();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
