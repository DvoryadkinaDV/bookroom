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
const pg = n => `${n} ${plural(n, PG)}`;
const fmtDate = (d, o = { day: 'numeric', month: 'long' }) => new Date(d).toLocaleDateString('ru-RU', o);

const TYPES = {
  quote: { label: 'Цитата', ph: 'Слова, которые хочется сохранить…', hint: 'приклеить слова автора' },
  note: { label: 'Заметка', ph: 'Мысль, которая пришла во время чтения…', hint: 'записать свою мысль' },
  action: { label: 'Применю', ph: 'Что я сделаю благодаря этой книге…', hint: 'польза для жизни' },
};
const BOOK_COLORS = [['#F7CDBB', '#EDB39C'], ['#F3C3CE', '#E6A5B5'], ['#D6CBEF', '#BFB0E2'], ['#C7DEC5', '#A9C9A7'], ['#F5E3A6', '#E8CF7F'], ['#C5DDED', '#A5C7DE']];
const LEVELS = [0, 30, 100, 250, 500, 900, 1500];
const LEVEL_NAMES = ['Семечко', 'Росток', 'Побег', 'Кустик', 'Деревце', 'Бутон', 'Цветение'];
const THEMES = { peach: ['Персик', '#F8D5DC', '#FBF4EE'], lavender: ['Лаванда', '#E3DBF4', '#F7F4FC'], sage: ['Шалфей', '#D7E7D5', '#F5F8F2'] };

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
};

/* ================= state ================= */
const blank = () => ({ v: 1, profile: { name: '', theme: 'peach', goal: 20, onboarded: false }, books: [], entries: [], sessions: [] });
let S = blank();
try {
  const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (raw && Array.isArray(raw.books)) S = { ...blank(), ...raw, profile: { ...blank().profile, ...raw.profile } };
} catch (e) { /* start fresh */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Не получилось сохранить — память устройства заполнена'); } };

let view = 'room', bookId = null, shelfTab = 'reading', jFilter = 'all', jQuery = '', recallId = null;

const bookOf = id => S.books.find(b => b.id === id);
const byStatus = s => S.books.filter(b => b.status === s).sort((a, b) => s === 'want' ? (a.order ?? 0) - (b.order ?? 0) : (b.updatedAt || 0) - (a.updatedAt || 0));
const pagesOn = k => S.sessions.reduce((n, s) => n + (s.date === k ? s.pages : 0), 0);
const totalPages = () => S.sessions.reduce((n, s) => n + s.pages, 0);
const levelOf = p => { let l = 0; LEVELS.forEach((t, i) => { if (p >= t) l = i; }); return l; };
const pct = b => b.pages ? Math.min(100, Math.round((b.page || 0) / b.pages * 100)) : 0;
function streak() {
  const days = new Set(S.sessions.filter(s => s.pages > 0).map(s => s.date));
  const d = new Date(); let n = 0;
  if (!days.has(dkey(d))) d.setDate(d.getDate() - 1);
  while (days.has(dkey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* ================= pieces ================= */
function plantSVG(l) {
  const h = [0, 14, 26, 38, 50, 60, 68][l], top = 76 - h;
  let leaves = '';
  for (let i = 0; i < l; i++) {
    const y = 70 - i * 9.5, s = i % 2 ? 1 : -1;
    leaves += `<path d="M50 ${y}c${s * 6}-10 ${s * 18}-11 ${s * 23}-5c${-s * 8} 7 ${-s * 17} 8 ${-s * 23} 5z" fill="var(--leaf)"/>`;
  }
  const flower = l >= 5 ? `<g transform="translate(50 ${top})">${[0, 72, 144, 216, 288].map(a => `<circle r="${l === 6 ? 6 : 4}" cy="${l === 6 ? -8 : -5}" transform="rotate(${a})" fill="var(--petal)"/>`).join('')}<circle r="${l === 6 ? 4.5 : 3}" fill="#F6DE9A"/></g>` : '';
  const stem = l ? `<path d="M50 76V${top}" stroke="var(--stem)" stroke-width="3.2" stroke-linecap="round" fill="none"/>` : `<ellipse cx="50" cy="75" rx="5" ry="3.4" fill="#B98E78"/>`;
  return `<svg viewBox="0 0 100 100" role="img" aria-label="Растение: ${LEVEL_NAMES[l]}">${stem}${leaves}${flower}<path d="M35 80h30l-4 17H39z" fill="var(--pot)"/><rect x="31" y="74.5" width="38" height="8" rx="4" fill="var(--pot2)"/></svg>`;
}
function cover(b, cls = '') {
  const c = BOOK_COLORS[(b.color || 0) % BOOK_COLORS.length];
  return `<div class="cover ${cls}" style="--c1:${c[0]};--c2:${c[1]}"><span class="cover-t">${esc(b.title)}</span><span class="cover-a">${esc(b.author || '')}</span></div>`;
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
  const rem = Math.max(0, b.pages - (b.page || 0));
  if (b.deadline) {
    const left = Math.ceil((new Date(b.deadline + 'T23:59:59') - new Date()) / 864e5);
    if (left < 1) return `Срок ${fmtDate(b.deadline)} прошёл · осталось ${pg(rem)}`;
    const p = Math.ceil(rem / left);
    return `По ${pg(p)} в день — и к ${fmtDate(b.deadline)} книга закончится`;
  }
  const goal = S.profile.goal || 20, d = Math.ceil(rem / goal), fin = new Date(); fin.setDate(fin.getDate() + d - 1);
  return `Осталось ${pg(rem)} · в твоём темпе это ${d} ${plural(d, DAYS)}, до ${fmtDate(fin)}`;
}

/* ================= views ================= */
function viewWelcome() {
  return `<section class="welcome">
    ${plantSVG(3)}
    <p class="eyebrow">твоя комната для чтения</p>
    <h1>Читальня</h1>
    <p class="muted">Приклеивай цитаты на доску, записывай мысли, планируй чтение — и забирай из книг то, что останется с тобой.</p>
    <form data-form="welcome">
      <input class="in" name="name" placeholder="Как тебя зовут?" autocomplete="given-name" maxlength="30">
      <button class="btn wide">Войти в комнату</button>
    </form>
    <p class="small muted">Всё хранится на этом устройстве и работает без интернета.</p>
  </section>`;
}

function viewRoom() {
  const h = new Date().getHours();
  const hi = h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер';
  const tp = totalPages(), l = levelOf(tp), st = streak(), td = pagesOn(dkey());
  const next = LEVELS[l + 1];
  const reading = byStatus('reading'), pinned = S.entries.filter(e => e.pinned).sort((a, b) => b.createdAt - a.createdAt);
  const pool = S.entries.filter(e => !e.pinned);
  let recall = pool.find(e => e.id === recallId);
  if (!recall && pool.length) { recall = pool[Math.floor(Math.random() * pool.length)]; recallId = recall.id; }

  return `<header class="head">
      <div><p class="eyebrow">${fmtDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1>${hi}${S.profile.name ? ',<br>' + esc(S.profile.name) : ''}</h1></div>
      <button class="icon-btn" data-action="settings" aria-label="Профиль и настройки">${I.user}</button>
    </header>

    <section class="sill">${plantSVG(l)}
      <div class="grow"><p class="lvl">${LEVEL_NAMES[l]}</p>
        <p class="small">${next ? `ещё ${pg(next - tp)} до «${LEVEL_NAMES[l + 1]}»` : 'Твоё растение расцвело'}</p>
        <div class="pills"><span class="pill">сегодня ${td} / ${S.profile.goal} стр.</span><span class="pill">${st} ${plural(st, DAYS)} подряд</span></div>
      </div>
    </section>

    <div class="sec"><h2>Сейчас читаю</h2>${reading.length ? `<a href="#" data-action="log">Отметить чтение</a>` : ''}</div>
    ${reading.length ? `<div class="card">${reading.map(b => `<div class="now" data-action="open-book" data-id="${b.id}" role="button" tabindex="0">${cover(b, 'mini')}
        <div class="grow"><h3>${esc(b.title)}</h3><p class="small muted" style="margin:2px 0 9px">${b.pages ? `стр. ${b.page || 0} из ${b.pages} · ${pct(b)}%` : `стр. ${b.page || 0}`}</p><div class="bar"><i style="width:${pct(b)}%"></i></div></div></div>`).join('')}</div>`
      : `<div class="empty"><p>На столе пока пусто. Какую книгу читаешь?</p><button class="btn soft" data-action="add-book" data-status="reading">Добавить книгу</button></div>`}

    <div class="sec"><h2>Доска</h2><a href="#" data-action="add-entry" data-type="quote" data-pin="1">Приклеить</a></div>
    <section class="board">${pinned.length ? pinned.map(e => entryCard(e, true)).join('') : `<p class="hint">Здесь будут висеть цитаты и заметки, которые хочется видеть каждый день.</p>`}</section>

    ${recall ? `<div class="sec"><h2>Вспомнить</h2><a href="#" data-action="recall">Другую</a></div>${entryCard(recall)}` : ''}`;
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
  return `<header class="head"><button class="icon-btn" data-action="back" aria-label="Назад">${I.back}</button>
      <button class="icon-btn" data-action="edit-book" data-id="${b.id}" aria-label="Изменить книгу">${I.edit}</button></header>
    <div class="bookhead">${cover(b, 'big')}<div class="grow"><h1>${esc(b.title)}</h1><p class="muted" style="margin-top:4px">${esc(b.author || 'Автор не указан')}</p>
      ${b.status === 'done' ? `<div style="margin-top:8px">${stars(b.rating || 0)}</div>` : ''}</div></div>
    <div class="seg">${Object.entries(st).map(([k, t]) => `<button class="${k === b.status ? 'on' : ''}" data-action="set-status" data-status="${k}">${t}</button>`).join('')}</div>
    ${b.status === 'reading' ? `<div class="card"><div class="row" style="margin-bottom:10px"><b class="grow">${b.pages ? `Страница ${b.page || 0} из ${b.pages}` : `Страница ${b.page || 0}`}</b><span class="muted small">${b.pages ? pct(b) + '%' : ''}</span></div>
      <div class="bar"><i style="width:${pct(b)}%"></i></div><p class="small muted" style="margin:10px 0 14px">${paceText(b)}</p>
      <button class="btn wide" data-action="log" data-id="${b.id}">Отметить чтение</button></div>` : ''}
    ${b.status === 'done' && b.finishedAt ? `<p class="small muted" style="margin:0 2px">Прочитано ${fmtDate(b.finishedAt, { day: 'numeric', month: 'long', year: 'numeric' })}</p>` : ''}

    <div class="sec"><h2>Главное из книги</h2></div>
    <div class="card"><textarea class="plain" data-field="takeaway" placeholder="Одной-двумя фразами: что эта книга дала именно тебе?">${esc(b.takeaway || '')}</textarea></div>

    <div class="sec"><h2>Записи · ${list.length}</h2></div>
    <div class="chips" style="margin-bottom:14px">${Object.entries(TYPES).map(([k, t]) => `<button class="chip" data-action="add-entry" data-type="${k}" data-book="${b.id}">+ ${t.label}</button>`).join('')}</div>
    ${list.length ? list.map(e => entryCard(e)).join('') : `<div class="empty">Пока ни одной записи из этой книги.</div>`}`;
}

function journalList() {
  const q = jQuery.trim().toLowerCase();
  const list = S.entries.filter(e => (jFilter === 'all' || e.type === jFilter) && (!q || (e.text + ' ' + (bookOf(e.bookId)?.title || e.src || '')).toLowerCase().includes(q)))
    .sort((a, b) => b.createdAt - a.createdAt);
  if (!list.length) return S.entries.length ? `<div class="empty">Ничего не нашлось.</div>`
    : `<div class="empty"><p>Дневник чтения пока пуст. Запиши первую мысль или цитату.</p><button class="btn soft" data-action="add-entry" data-type="quote">Добавить запись</button></div>`;
  let out = '', last = '';
  list.forEach(e => { const m = fmtDate(e.createdAt, { month: 'long', year: 'numeric' }); if (m !== last) { out += `<p class="eyebrow" style="margin:18px 2px 10px">${m}</p>`; last = m; } out += entryCard(e); });
  return out;
}
function viewJournal() {
  const f = { all: 'Все', quote: 'Цитаты', note: 'Заметки', action: 'Применю' };
  const todo = S.entries.filter(e => e.type === 'action' && !e.done).length;
  return `<header class="head"><div><p class="eyebrow">${S.entries.length ? `записей: ${S.entries.length}${todo ? ` · ждут дела: ${todo}` : ''}` : 'всё, что ты выносишь из книг'}</p><h1>Дневник</h1></div></header>
    <input class="in" id="jq" type="search" placeholder="Поиск по записям и книгам" value="${esc(jQuery)}" aria-label="Поиск" style="margin-bottom:12px">
    <div class="chips">${Object.entries(f).map(([k, t]) => `<button class="chip ${k === jFilter ? 'on' : ''}" data-action="j-filter" data-f="${k}">${t}</button>`).join('')}</div>
    <div id="jlist" style="margin-top:6px">${journalList()}</div>`;
}

function viewPlanner() {
  const goal = S.profile.goal, td = pagesOn(dkey()), C = 2 * Math.PI * 50, p = Math.min(1, td / goal);
  const mon = new Date(); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  const names = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];
  const week = names.map((n, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); const k = dkey(d), v = pagesOn(k); return `<div class="day ${v >= goal ? 'full' : v ? 'read' : ''} ${k === dkey() ? 'tdy' : ''}">${n}<i>${v || d.getDate()}</i></div>`; }).join('');
  const yr = new Date().getFullYear();
  const doneYr = S.books.filter(b => b.status === 'done' && b.finishedAt && new Date(b.finishedAt).getFullYear() === yr).length;
  const reading = byStatus('reading'), want = byStatus('want');
  return `<header class="head"><div><p class="eyebrow">маленькие шаги каждый день</p><h1>Планер</h1></div></header>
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
    </div>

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
      : `<div class="empty">Что собираешься прочитать? Собери очередь, чтобы не думать, что взять следующим.</div>`}`;
}

/* ================= render ================= */
function render(anim) {
  document.documentElement.dataset.theme = S.profile.theme;
  $('meta[name=theme-color]').content = THEMES[S.profile.theme][2];
  const v = $('#view'), nav = $('#nav');
  if (!S.profile.onboarded) { v.innerHTML = viewWelcome(); nav.innerHTML = ''; return; }
  v.innerHTML = bookId ? viewBook() : ({ room: viewRoom, shelf: viewShelf, journal: viewJournal, planner: viewPlanner })[view]();
  const tab = (k, t) => `<button class="nav-btn ${!bookId && view === k || bookId && k === 'shelf' ? 'on' : ''}" data-action="nav" data-view="${k}">${I[k]}<span>${t}</span></button>`;
  nav.innerHTML = tab('room', 'Комната') + tab('shelf', 'Полка') + `<button class="fab" data-action="add-menu" aria-label="Добавить">${I.plus}</button>` + tab('journal', 'Дневник') + tab('planner', 'Планер');
  if (anim) { window.scrollTo(0, 0); v.classList.remove('fade'); void v.offsetWidth; v.classList.add('fade'); }
}
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }

/* ================= sheets ================= */
const root = $('#sheet-root');
function sheet(html) {
  root.innerHTML = `<div class="overlay" data-action="close-sheet"></div><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  root.classList.add('open'); document.body.style.overflow = 'hidden';
}
function closeSheet() { root.classList.remove('open'); root.innerHTML = ''; document.body.style.overflow = ''; }

function addMenu() {
  sheet(`<h2>Что добавим?</h2><div class="menu">
    <button data-action="add-entry" data-type="quote" style="background:var(--blush)">Цитата<small>${TYPES.quote.hint}</small></button>
    <button data-action="add-entry" data-type="note" style="background:var(--butter)">Заметка<small>${TYPES.note.hint}</small></button>
    <button data-action="add-entry" data-type="action" style="background:var(--sage)">Применю<small>${TYPES.action.hint}</small></button>
    <button data-action="add-book" data-status="want" style="background:var(--lav)">Книга<small>на полку или в очередь</small></button>
    <button class="wide" data-action="log">Отметить чтение<small>сколько прочитано сегодня</small></button></div>`);
}

function entrySheet(type, id, presetBook, pin) {
  const reading = byStatus('reading');
  const e = id ? S.entries.find(x => x.id === id) : { type, text: '', bookId: presetBook || (bookId || (reading[0] && reading[0].id) || ''), page: '', pinned: !!pin };
  if (!e) return;
  sheet(`<form data-form="entry" data-id="${id || ''}"><h2>${id ? 'Запись' : 'Новая запись'}</h2>
    <div class="seg">${Object.entries(TYPES).map(([k, t]) => `<label><input type="radio" name="type" value="${k}" ${k === e.type ? 'checked' : ''}>${t.label}</label>`).join('')}</div>
    <label class="f">Текст<textarea class="in" name="text" required placeholder="${TYPES[e.type].ph}">${esc(e.text)}</textarea></label>
    <div class="two"><label class="f">Книга<select class="in" name="bookId"><option value="">Без книги</option>${S.books.map(b => `<option value="${b.id}" ${b.id === e.bookId ? 'selected' : ''}>${esc(b.title)}</option>`).join('')}</select></label>
      <label class="f">Страница<input class="in" name="page" inputmode="numeric" value="${esc(e.page || '')}" placeholder="—"></label></div>
    <label class="check"><input type="checkbox" name="pinned" ${e.pinned ? 'checked' : ''}>Прикрепить на доску в комнате</label>
    <div class="actions"><button class="btn grow">Сохранить</button>${id ? `<button type="button" class="btn danger" data-action="del-entry" data-id="${id}">Удалить</button>` : ''}</div></form>`);
  if (!id) setTimeout(() => $('textarea', root)?.focus(), 320);
}

function bookSheet(id, status) {
  const b = id ? bookOf(id) : { title: '', author: '', pages: '', status: status || 'want', deadline: '' };
  if (!b) return;
  const st = { want: 'Хочу', reading: 'Читаю', done: 'Прочитано' };
  sheet(`<form data-form="book" data-id="${id || ''}"><h2>${id ? 'Книга' : 'Новая книга'}</h2>
    <label class="f">Название<input class="in" name="title" required value="${esc(b.title)}" placeholder="Например, «Маленький принц»"></label>
    <label class="f">Автор<input class="in" name="author" value="${esc(b.author || '')}" placeholder="Необязательно"></label>
    <div class="seg">${Object.entries(st).map(([k, t]) => `<label><input type="radio" name="status" value="${k}" ${k === b.status ? 'checked' : ''}>${t}</label>`).join('')}</div>
    <div class="two"><label class="f">Страниц<input class="in" name="pages" type="number" inputmode="numeric" min="1" max="20000" value="${esc(b.pages || '')}" placeholder="320"></label>
      <label class="f">Дочитать к<input class="in" name="deadline" type="date" value="${esc(b.deadline || '')}"></label></div>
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
    <p class="small muted" style="margin-bottom:12px">Записи хранятся только на этом устройстве. Сохрани копию, чтобы перенести их на другой телефон или не потерять.</p>
    <div class="actions"><button type="button" class="btn soft grow" data-action="export">Сохранить копию</button><button type="button" class="btn soft grow" data-action="import">Загрузить копию</button></div>
    <input type="file" id="importfile" accept="application/json,.json" hidden>
    <p class="small muted" style="margin-top:18px">Чтобы поставить «Читальню» как приложение: в браузере телефона открой меню «Поделиться» или «⋮» и выбери «На экран Домой» / «Установить».</p></form>`);
}

/* ================= actions ================= */
function addPages(b, newPage) {
  const before = levelOf(totalPages()), old = b.page || 0, delta = newPage - old;
  b.page = newPage; b.updatedAt = Date.now();
  if (b.status === 'want') { b.status = 'reading'; b.startedAt = Date.now(); }
  if (delta > 0) S.sessions.push({ id: uid(), bookId: b.id, date: dkey(), pages: delta, at: Date.now() });
  const after = levelOf(totalPages());
  if (b.pages && newPage >= b.pages) { finishBook(b); return; }
  save(); closeSheet(); render();
  toast(after > before ? `Растение подросло: ${LEVEL_NAMES[after]}` : delta > 0 ? `+${pg(delta)} за сегодня` : 'Закладка переставлена');
}
function finishBook(b) {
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
  'toggle-pin': d => { const e = S.entries.find(x => x.id === d.id); e.pinned = !e.pinned; save(); render(); toast(e.pinned ? 'Прикреплено на доску' : 'Снято с доски'); },
  'toggle-done': d => { const e = S.entries.find(x => x.id === d.id); e.done = !e.done; save(); render(); if (e.done) toast('Сделано — книга прочитана не зря'); },
  'del-entry': d => { if (!confirm('Удалить эту запись?')) return; S.entries = S.entries.filter(x => x.id !== d.id); save(); closeSheet(); render(); },
  'del-book': d => {
    const b = bookOf(d.id); if (!b || !confirm(`Удалить «${b.title}»? Записи из неё останутся в дневнике.`)) return;
    S.entries.forEach(e => { if (e.bookId === b.id) { e.bookId = ''; e.src = b.title; } });
    S.books = S.books.filter(x => x.id !== b.id); S.sessions.forEach(s => { if (s.bookId === b.id) s.bookId = ''; });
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
};

const FORMS = {
  welcome: f => { S.profile.name = f.name.value.trim(); S.profile.onboarded = true; save(); render(true); },
  entry: f => {
    const text = f.text.value.trim(); if (!text) return;
    const id = f.dataset.id, data = { type: f.type.value, text, bookId: f.bookId.value, page: f.page.value.trim(), pinned: f.pinned.checked, updatedAt: Date.now() };
    if (id) Object.assign(S.entries.find(x => x.id === id), data);
    else S.entries.push({ id: uid(), createdAt: Date.now(), done: false, color: (S.entries.length * 5 + 1) % 6, ...data });
    save(); closeSheet(); render(); toast(id ? 'Сохранено' : data.pinned ? 'Приклеено на доску' : 'Записано в дневник');
  },
  book: f => {
    const title = f.title.value.trim(); if (!title) return;
    const id = f.dataset.id, status = f.status.value;
    const data = { title, author: f.author.value.trim(), pages: Number(f.pages.value) || 0, deadline: f.deadline.value, updatedAt: Date.now() };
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
  finished: f => { const b = bookOf(f.dataset.id); b.rating = Number(f.rating.value) || 0; b.takeaway = f.takeaway.value.trim(); save(); closeSheet(); render(); toast('Ещё одна книга с тобой'); },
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
  if (t.dataset.change === 'log-book') { const b = bookOf(t.value); t.form.page.value = b.page || ''; $('#loghint').textContent = logHint(b); }
  if (t.id === 'importfile' && t.files[0]) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (!Array.isArray(d.books) || !Array.isArray(d.entries)) throw 0;
        if (!confirm('Заменить всё, что есть сейчас, данными из копии?')) return;
        const sid = x => String(x ?? '').replace(/[^\w-]/g, '') || uid(), num = x => Math.max(0, Number(x) || 0);
        S = { ...blank(), profile: { ...blank().profile, ...d.profile, onboarded: true },
          books: d.books.map(b => ({ ...b, id: sid(b.id), pages: num(b.pages), page: num(b.page), color: num(b.color), rating: num(b.rating), status: ['want', 'reading', 'done'].includes(b.status) ? b.status : 'want' })),
          entries: d.entries.filter(e => TYPES[e.type]).map(e => ({ ...e, id: sid(e.id), bookId: e.bookId ? sid(e.bookId) : '', color: num(e.color) % 6, createdAt: num(e.createdAt) || Date.now() })),
          sessions: (Array.isArray(d.sessions) ? d.sessions : []).map(s => ({ ...s, pages: num(s.pages), date: String(s.date) })) };
        S.profile.goal = Math.max(1, num(S.profile.goal) || 20);
        if (!THEMES[S.profile.theme]) S.profile.theme = 'peach';
        save(); closeSheet(); bookId = null; render(true); toast('Копия загружена');
      } catch (e) { toast('Это не похоже на копию «Читальни»'); }
    };
    r.readAsText(t.files[0]);
  }
});

if (!THEMES[S.profile.theme]) S.profile.theme = 'peach';
render(true);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
