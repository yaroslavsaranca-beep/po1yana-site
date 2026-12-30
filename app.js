(async () => {
const $ = id => document.getElementById(id), S = НАСТРОЙКИ;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);

const { список: ВЕЩИ, связь } = await Магазин.вещи();

/* ---------- порядок: тип вещи, внутри типа бренды рядом ---------- */
const TYPES = [['обувь', 'Обувь'], ['кофта', 'Худи и кофты'], ['футболка', 'Футболки'], ['куртка', 'Куртки'], ['штаны', 'Штаны'], ['костюм', 'Костюмы'], ['сумка', 'Сумки'], ['аксессуар', 'Аксессуары']];
const ALL = TYPES.flatMap(([t]) => { const L = ВЕЩИ.filter(x => x.тип === t), B = [...new Set(L.map(x => x.бренд))]; return B.flatMap(b => L.filter(x => x.бренд === b)); });

const num = p => p.toLocaleString('ru-RU'), uah = p => num(p) + '\u00a0₴', big = p => `${num(p)}<i>₴</i>`;
const price = x => big(x.цена) + (x.было ? `<s aria-label="старая цена">${num(x.было)}</s>` : '');
const off = x => x.было ? Math.round((1 - x.цена / x.было) * 100) : 0;
const till = S.скидки_до ? new Date(S.скидки_до + 'T12:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) : '';
const size = x => x.подбор.length ? 'Размер ' + x.размер : 'Один размер';
const fresh = x => Date.now() - new Date(x.дата + 'T12:00') < 7 * 864e5;
const tag = x => x.в_пути ? 'Едет в Украину' : x.под_заказ ? 'Под заказ' : fresh(x) ? 'NEW' : '';
const ask = x => `https://t.me/${S.телеграм}?text=` + encodeURIComponent(`Здравствуйте! Интересует ${x.имя}, ${size(x).toLowerCase()}, ${uah(x.цена)}. t.me/${S.канал}/${x.id}`);
const plural = (n, a, b, c) => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c);

/* ---------- праздник ---------- */
const md = new Date().toLocaleDateString('sv').slice(5), from = S.праздник_с, to = S.праздник_до;
const xmas = S.праздник === 'да' || S.праздник !== 'нет' && (from <= to ? md >= from && md <= to : md >= from || md <= to);
document.documentElement.classList.toggle('plain', !xmas);

/* ---------- сцена ---------- */
let list = ALL, now = ALL[0], only = null, ready = false;
function change(x, tree) {
  now = x; $('stage').classList.toggle('tree', tree); const f = $('far');
  f.lastElementChild.textContent = tree ? 'Ближе' : xmas ? 'Вся ёлка' : 'Все вещи'; f.setAttribute('aria-pressed', tree); $('line').setAttribute('aria-valuetext', x.имя);
  $('name').textContent = tree ? (xmas ? 'С наступающим от Po1yana.store!' : 'Все вещи Po1yana.store') : x.имя;
  $('price').innerHTML = price(x) + (x.было ? `<small>−${off(x)}%${x.скидка ? ' до ' + till : ''}</small>` : ''); $('photos').textContent = x.фото > 1 ? 'Все фото: ' + x.фото : 'Открыть фото'; $('order').href = ask(x);
  $('meta').innerHTML = tree ? `${xmas ? 'На ёлке' : 'Сейчас'} ${plural(list.length, 'вещь', 'вещи', 'вещей')}. Нажмите на любую.` : (tag(x) ? `<span class="tag">${tag(x)}</span> ` : '') + `${esc(size(x))}. ${x.состояние ? `Состояние ${esc(x.состояние)}.` : ''}`;
  if (ready && !Сцена.calm) $('t').animate([{ opacity: .15, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
  if (ready) { clearTimeout(change.t); change.t = setTimeout(() => history.replaceState(0, '', '#' + x.id), 400); }
}
const ticks = () => $('ticks').innerHTML = list.map((x, i) => i && x.тип !== list[i - 1].тип ? `<i style="left:calc(15px + (100% - 30px)*${(i - .5) / Math.max(1, list.length - 1)})"></i>` : '').join('');
function filter(name, L) {
  only = name; list = L || ALL; $('only').hidden = !name; if (name) $('only').textContent = `${name}: ${plural(list.length, 'вещь', 'вещи', 'вещей')}  ✕`; ticks();
  Сцена.показать(list, name ? 0 : Math.max(0, ALL.indexOf(now)));
}
$('only').onclick = () => filter(null);
const top = () => scrollTo({ top: 0, behavior: Сцена.calm ? 'auto' : 'smooth' });
function show(x) { if (!list.includes(x)) filter(null); Сцена.к(list.indexOf(x)); top(); }

/* ---------- каталог ---------- */
const pic = x => `<img${x.ссылки ? ` class="raw" src="${esc(x.ссылки[0])}"` : ` src="img/${x.id}.webp"`} alt="" loading="lazy" decoding="async" width="708" height="956">`;
const pick = t => t === 'скидки' ? ALL.filter(off).sort((a, b) => off(b) - off(a)) : t ? ALL.filter(x => x.тип === t) : ALL;
$('cats').innerHTML = [['', 'Всё'], ['скидки', 'Скидки'], ...TYPES].map(([t, n]) => { const k = pick(t).length; return k ? `<button data-t="${t}" aria-pressed="${!t}">${n}<span>${k}</span></button>` : ''; }).join('');
const grid = (t, every) => { const L = pick(t), n = every || L.length < 16 ? L.length : innerWidth < 640 ? 10 : innerWidth < 900 ? 12 : 15; $('more').hidden = n === L.length; $('more').textContent = 'Показать все ' + plural(L.length, 'вещь', 'вещи', 'вещей'); $('more').onclick = () => { grid(t, true); $('grid').children[n]?.focus({ preventScroll: true }); }; $('grid').innerHTML = L.slice(0, n).map(x => `<button data-i="${ALL.indexOf(x)}"><span class="pic"><span class="tags">${off(x) ? `<span class="tag">−${off(x)}%</span>` : ''}${tag(x) ? `<span class="tag dark">${x.в_пути ? 'В пути' : tag(x)}</span>` : ''}</span>${pic(x)}</span><strong>${esc(x.имя)}</strong><small>${esc(size(x))}</small><span class="price">${price(x)}</span></button>`).join(''); };
const choose = b => { for (const q of $('cats').children) q.setAttribute('aria-pressed', q === b); grid(b.dataset.t); };
$('cats').onclick = e => { const b = e.target.closest('button'); if (b) choose(b); };
$('timer').onclick = () => choose($('cats').querySelector('[data-t="скидки"]')); // ссылка сама прокрутит к каталогу
 grid('');

if (ALL.some(x => x.скидка)) { $('ny').hidden = false; $('ny').textContent = `Новогодние цены действуют до ${till}.`; }

/* ---------- таймер до конца новогодних цен ---------- */
if (ALL.some(x => x.скидка)) {
  const end = new Date(S.скидки_до + 'T00:00'); end.setDate(end.getDate() + 1); const two = n => String(n).padStart(2, '0');
  const tick = () => {
    const s = Math.ceil((end - Date.now()) / 1000); if (s <= 0) return location.reload();
    const d = Math.floor(s / 86400); $('left').textContent = (d ? d + '\u00a0дн ' : '') + [Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].map(two).join(':'); setTimeout(tick, 1000 - Date.now() % 1000 + 5);
  };
  $('timer').hidden = false; tick();
}

/* ---------- размеры ---------- */
const fits = (x, v) => x.подбор.some(s => typeof v === 'number' ? Math.floor(s) === v : s === v), groups = [];
const rows = (el, L, ok, label) => $(el).innerHTML = L.map(v => { const f = ALL.filter(x => ok(x) && fits(x, v)); if (!f.length) return ''; groups.push([`${label} ${v}`, f]); return `<div class="row"><button data-g="${groups.length - 1}" aria-label="${label} ${v}: показать на гирлянде">${v}</button><div>${f.map(x => `<button data-i="${ALL.indexOf(x)}" aria-label="${esc(x.имя)}, ${esc(x.размер)}">${pic(x)}</button>`).join('')}</div></div>`; }).join('');
const uniq = f => [...new Set(ALL.filter(f).flatMap(x => x.подбор))];
rows('shoe', [...new Set(uniq(x => x.тип === 'обувь').map(Math.floor))].sort((a, b) => a - b), x => x.тип === 'обувь', 'Обувь');
rows('wear', ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL'], x => x.тип !== 'обувь', 'Размер');
rows('jeans', uniq(x => x.тип === 'штаны').filter(s => /^\d+$/.test(s)).sort((a, b) => a - b), x => x.тип === 'штаны', 'Джинсы');
document.addEventListener('click', e => { const i = e.target.closest('[data-i]'), g = e.target.closest('[data-g]'); if (i) photos(ALL[+i.dataset.i]); else if (g) { filter(...groups[+g.dataset.g]); top(); } });

/* ---------- оплата и контакты ---------- */
$('pre').innerHTML = 'от ' + big(S.предоплата); $('hold').innerHTML = big(S.бронь); $('upd').textContent = связь ? 'Цены и наличие обновляются вместе с каналом.' : 'Наличие обновлено ' + S.обновлено + '.';
$('wish').href = `https://t.me/${S.телеграм}?text=` + encodeURIComponent('Здравствуйте! Ищу вещь под заказ.\nЧто: \nРазмер: \nБюджет: ');
$('links').innerHTML = [['Написать нам', '@' + S.телеграм + ' в Telegram', 't.me/' + S.телеграм], ['Канал с наличием', 't.me/' + S.канал, 't.me/' + S.канал], ['Instagram', '@' + S.инстаграм, 'www.instagram.com/' + S.инстаграм + '/'], ['Бот магазина', 'Каталог и отзывы: @' + S.бот, 't.me/' + S.бот]]
  .map(([a, b, u]) => `<a href="https://${esc(u)}" target="_blank" rel="noopener"><strong>${a}</strong><span>${esc(b)}</span><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></a>`).join('');

/* ---------- отзывы: последние из канала, без грубых слов ---------- */
Магазин.отзывы().then(L => {
  const rude = /ху[йеёияю]|пизд|[её]б(а|у|л|н)|бля|сук[аи]/i, clean = t => String(t || '').replace(/\s+/g, ' ').trim(), day = d => new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  const T = L.map(r => ({ ...r, t: clean(r.text) })).filter(r => r.t.length > 24 && r.t.length < 190 && r.photos?.length && !rude.test(r.t) && !(S.скрыть_отзывы || []).includes(r.post_id)).slice(0, 8); if (T.length < 3) return;
  $('rn').textContent = plural(L.length, 'отзыв', 'отзыва', 'отзывов') + ' в нашем канале. Вот последние.';
  $('rv').innerHTML = T.map(r => `<a href="https://t.me/${S.канал}/${+r.post_id}" target="_blank" rel="noopener"><img src="${esc(Магазин.ссылка(r.photos[0]))}" alt="Фото от покупателя" loading="lazy" decoding="async"><p>${esc(r.t[0].toUpperCase() + r.t.slice(1))}</p><small>${day(r.posted_at)}</small></a>`).join(''); $('reviews').hidden = false;
}).catch(() => { });

/* ---------- все фото вещи ---------- */
const dlg = $('dlg'), ph = $('ph');
const at = () => { let b = 0, d = 1e9; [...ph.children].forEach((s, i) => { const q = Math.abs(s.offsetLeft + s.offsetWidth / 2 - ph.scrollLeft - ph.clientWidth / 2); if (q < d) { d = q; b = i; } }); return b; };
const count = () => { const i = at(), n = ph.children.length; $('cnt').textContent = i < n - 1 ? `${i + 1} из ${n - 1}` : 'Похожие вещи'; $('pp').style.visibility = i ? '' : 'hidden'; $('pn').style.visibility = i < n - 1 ? '' : 'hidden'; };
const near = x => ALL.filter(y => y !== x).map(y => { const t = y.тип === x.тип, s = (x.тип === 'обувь') === (y.тип === 'обувь') && y.подбор.some(v => x.подбор.some(w => Math.floor(v) === Math.floor(w) || v === w)); return [y, (t && s ? 4 : 0) + (s ? 2 : 0) + (y.бренд === x.бренд ? 2 : 0) + (t ? 1 : 0)]; }).filter(q => q[1]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(q => q[0]);
const slide = d => jump(at() + d);
const jump = to => { const i = Math.max(0, Math.min(ph.children.length - 1, to)), s = ph.children[i]; ph.scrollTo({ left: s.offsetLeft + s.offsetWidth / 2 - ph.clientWidth / 2, behavior: Сцена.calm ? 'auto' : 'smooth' }); };
function photos(x) {
  ph.innerHTML = Array.from({ length: x.фото }, (_, k) => `<div role="img" aria-label="${esc(x.имя)}, фото ${k + 1}" style="${x.ссылки ? `background:url(${esc(x.ссылки[k])}) center/contain no-repeat` : `background-image:url(img/${x.id}g.webp);background-position:0 ${x.фото > 1 ? k / (x.фото - 1) * 100 : 0}%`}"></div>`).join('') + `<section><h3>Похожие вещи</h3><div>${near(x).map(y => `<button data-i="${ALL.indexOf(y)}"><span class="pic">${pic(y)}</span><strong>${esc(y.имя)}</strong><small>${esc(size(y))}</small><span class="price">${price(y)}</span></button>`).join('')}</div></section>`;
  const l = x.бирка || x.коробка; $('label').hidden = !l; $('label').textContent = x.бирка ? 'Показать бирку' : 'Этикетка на коробке'; $('label').onclick = () => jump(l - 1);
  $('dn').textContent = x.имя; $('ds').textContent = size(x) + '.' + (x.состояние ? ` Состояние ${x.состояние}.` : ''); $('dp').innerHTML = price(x); $('dorder').href = ask(x); if (!dlg.open) dlg.showModal(); ph.scrollTo({ left: 0, behavior: 'instant' }); count(); ph.focus({ preventScroll: true });
}
ph.addEventListener('scroll', count, { passive: true }); $('shut').onclick = () => dlg.close(); $('photos').onclick = () => photos(now); $('pp').onclick = () => slide(-1); $('pn').onclick = () => slide(1);
dlg.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); slide(d); } });

/* ---------- поделиться ---------- */
const toast = t => { const q = $('toast'); q.textContent = t; q.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => q.classList.remove('on'), 2400); };
$('share').onclick = async () => {
  const url = location.href.split('#')[0] + '#' + now.id, text = `${now.имя}, ${size(now).toLowerCase()}, ${uah(now.цена)}`;
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: now.имя, text, url }); } catch { } return; }
  try { await navigator.clipboard.writeText(url); toast('Ссылка на вещь скопирована'); } catch { toast(url); }
};

/* ---------- старт ---------- */
const byHash = () => ALL.findIndex(x => '#' + x.id === location.hash);
addEventListener('hashchange', () => { const i = byHash(); if (i >= 0) show(ALL[i]); });
const strips = () => { if (xmas) document.querySelectorAll('.strip').forEach(Сцена.strip); };
const fonts = Promise.all([document.fonts.load('900 100px Cond', 'ABC'), document.fonts.load('900 100px Cond', 'АБВ')]).catch(() => { });
Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]).then(() => {
  ticks(); Сцена.старт(ALL, xmas, change, photos, Math.max(0, byHash())); requestAnimationFrame(() => ready = true); strips(); let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; strips(); } });
});
})();
