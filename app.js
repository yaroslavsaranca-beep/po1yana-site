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
const till = S.скидки_до ? new Date(S.скидки_до + 'T12:00').toLocaleDateString(Язык.место, { day: 'numeric', month: 'long' }) : '';
const size = x => x.подбор.length ? 'Размер ' + x.размер : 'Один размер';
const low = x => size(x)[0].toLowerCase() + size(x).slice(1);
const fresh = x => Date.now() - new Date(x.дата + 'T12:00') < 7 * 864e5;
const tag = x => x.в_пути ? 'Едет в Украину' : x.под_заказ ? 'Под заказ' : fresh(x) ? 'NEW' : '';
const ask = x => `https://t.me/${S.телеграм}?text=` + encodeURIComponent(Язык.t(`Здравствуйте! Интересует ${x.имя}, ${low(x)}, ${uah(x.цена)}.`) + ` t.me/${S.канал}/${x.id}`);
// торг: не ниже (100 − торг)% обычной цены; пока идут новогодние цены, торг выключен
const step = x => x.цена < 2000 ? 50 : 100, lowest = x => { const s = step(x), m = Math.ceil(x.обычная * (1 - (S.торг || 0) / 100) / s) * s; return S.торг && !Магазин.распродажа && m <= x.цена - s ? m : 0; };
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
  $('price').innerHTML = price(x) + (x.было ? `<small>−${off(x)}%${x.скидка ? ' до ' + till : ''}</small>` : ''); $('photos').textContent = x.фото > 1 ? 'Все фото: ' + x.фото : 'Открыть фото'; $('bid').hidden = !lowest(x); $('order').href = ask(x);
  $('meta').innerHTML = tree ? `${xmas ? 'На ёлке' : 'Сейчас'} ${plural(list.length, 'вещь', 'вещи', 'вещей')}. Нажмите на любую.` : (tag(x) ? `<span class="tag">${tag(x)}</span> ` : '') + `${esc(size(x))}. ${x.состояние ? `Состояние ${esc(x.состояние)}.` : ''}`;
  if (ready && !Сцена.calm) $('t').animate([{ opacity: .15, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
  // номер вещи в адресе живёт, только пока человек смотрит вещь, на которую пришёл по ссылке: обновил страницу, снова ёлка
  if (ready && location.hash && (tree || location.hash !== '#v' + x.id)) { clearTimeout(change.t); change.t = setTimeout(() => history.replaceState(0, '', location.pathname), 400); }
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
$('wish').href = `https://t.me/${S.телеграм}?text=` + encodeURIComponent(Язык.t('Здравствуйте! Ищу вещь под заказ.\nЧто: \nРазмер: \nБюджет: '));
$('links').innerHTML = [['Написать нам', '@' + S.телеграм + ' в Telegram', 't.me/' + S.телеграм], ['Канал с наличием', 't.me/' + S.канал, 't.me/' + S.канал], ['Instagram', '@' + S.инстаграм, 'www.instagram.com/' + S.инстаграм + '/'], ['Бот магазина', 'Каталог и отзывы: @' + S.бот, 't.me/' + S.бот]]
  .map(([a, b, u]) => `<a href="https://${esc(u)}" target="_blank" rel="noopener"><strong>${a}</strong><span>${esc(b)}</span><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></a>`).join('');

/* ---------- отзывы: последние из канала, без грубых слов ---------- */
Магазин.отзывы().then(L => {
  const rude = /ху[йеёияю]|пизд|[её]б(а|у|л|н)|бля|сук[аи]/i, clean = t => String(t || '').replace(/\s+/g, ' ').trim(), day = d => new Date(d).toLocaleDateString(Язык.место, { day: 'numeric', month: 'long' });
  const T = L.map(r => ({ ...r, t: clean(r.text) })).filter(r => r.t.length > 24 && r.t.length < 190 && r.photos?.length && !rude.test(r.t) && !(S.скрыть_отзывы || []).includes(r.post_id)).slice(0, 8); if (T.length < 3) return;
  $('rn').textContent = plural(L.length, 'отзыв', 'отзыва', 'отзывов') + ' в нашем канале. Вот последние.';
  $('rv').innerHTML = T.map(r => `<a href="https://t.me/${S.канал}/${+r.post_id}" target="_blank" rel="noopener"><img src="${esc(Магазин.ссылка(r.photos[0]))}" alt="Фото от покупателя" loading="lazy" decoding="async"><p data-raw>${esc(r.t[0].toUpperCase() + r.t.slice(1))}</p><small>${day(r.posted_at)}</small></a>`).join(''); $('reviews').hidden = false;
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
  $('dn').textContent = x.имя; $('ds').textContent = size(x) + '.' + (x.состояние ? ` Состояние ${x.состояние}.` : ''); $('dp').innerHTML = price(x); $('dorder').href = ask(x); $('dbid').hidden = !lowest(x); $('dbid').onclick = () => bid(x); if (!dlg.open) dlg.showModal(); ph.scrollTo({ left: 0, behavior: 'instant' }); count(); ph.focus({ preventScroll: true });
}
ph.addEventListener('scroll', count, { passive: true }); $('shut').onclick = () => dlg.close(); $('photos').onclick = () => photos(now); $('pp').onclick = () => slide(-1); $('pn').onclick = () => slide(1);
dlg.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); slide(d); } });

/* ---------- предложить цену ---------- */
const offer = $('offer'), range = $('orange');
function bid(x) {
  const lo = lowest(x), s = step(x); if (!lo) return; range.min = lo; range.max = Math.ceil(x.цена / s) * s - s; range.step = s; range.value = Math.round((lo + (x.цена - lo) * .6) / s) * s;
  $('oname').textContent = `${x.имя}. Сейчас на сайте ${uah(x.цена)}.`; $('omin').textContent = uah(lo); $('omax').textContent = uah(+range.max);
  const set = () => { const v = +range.value; $('oval').innerHTML = big(v); range.setAttribute('aria-valuetext', uah(v)); $('osend').href = `https://t.me/${S.телеграм}?text=` + encodeURIComponent(Язык.t(`Здравствуйте! Предлагаю ${uah(v)} за ${x.имя}, ${low(x)}. На сайте ${uah(x.цена)}.`) + ` t.me/${S.канал}/${x.id}`); };
  range.oninput = set; set(); offer.showModal();
}
$('bid').onclick = () => bid(now); $('oshut').onclick = () => offer.close(); offer.onclick = e => { if (e.target === offer) offer.close(); };

/* ---------- собрать образ ---------- */
{
  const parts = [['Верх', x => ['кофта', 'футболка', 'куртка', 'костюм'].includes(x.тип)], ['Низ', x => x.тип === 'штаны'], ['Обувь', x => x.тип === 'обувь']].map(([n, f]) => ({ n, L: ALL.filter(f), i: 0, on: true })).filter(p => p.L.length);
  if (parts.length < 2) $('look').hidden = true;
  const arrow = d => `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.6"><path d="${d}"/></svg>`;
  $('parts').innerHTML = parts.map(p => `<article><div class="ph"><h3>${p.n}</h3><button class="off">Убрать</button></div><div class="reel">${p.L.map(x => `<button data-i="${ALL.indexOf(x)}" aria-label="${esc(x.имя)}">${pic(x)}</button>`).join('')}</div><button class="go b" aria-label="${p.n}: предыдущая">${arrow('M13 3 6 10l7 7')}</button><button class="go f" aria-label="${p.n}: следующая">${arrow('m7 3 7 7-7 7')}</button><p class="nm"></p></article>`).join('');
  const all = () => {
    const L = parts.filter(p => p.on).map(p => p.L[p.i]), a = L.reduce((s, x) => s + x.цена, 0), b = L.reduce((s, x) => s + (x.было || x.цена), 0); $('lsum').innerHTML = L.length ? price({ цена: a, было: b > a ? b : 0 }) : '';
    $('lorder').classList.toggle('no', !L.length); $('lorder').href = `https://t.me/${S.телеграм}?text=` + encodeURIComponent(Язык.t('Здравствуйте! Интересует образ:') + '\n' + L.map(x => Язык.t(`${x.имя}, ${low(x)}, ${uah(x.цена)}`) + ` t.me/${S.канал}/${x.id}`).join('\n') + '\n' + Язык.t('Итого') + ' ' + uah(a));
  };
  parts.forEach((p, k) => {
    const el = $('parts').children[k], reel = el.querySelector('.reel'), nm = el.querySelector('.nm');
    const name = () => { const x = p.L[p.i]; nm.innerHTML = p.on ? `<strong>${esc(x.имя)}</strong><small>${esc(size(x))}</small><span class="price">${price(x)}</span>` : '<strong>Без этой вещи</strong>'; el.querySelector('.b').disabled = !p.i; el.querySelector('.f').disabled = p.i === p.L.length - 1; };
    p.go = i => { i = Math.max(0, Math.min(p.L.length - 1, i)); const c = reel.children[i]; reel.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - reel.clientWidth / 2, behavior: Сцена.calm ? 'auto' : 'smooth' }); };
    let raf; reel.addEventListener('scroll', () => { raf ||= requestAnimationFrame(() => { raf = 0; const w = reel.children[1] ? reel.children[1].offsetLeft - reel.children[0].offsetLeft : 1, i = Math.max(0, Math.min(p.L.length - 1, Math.round(reel.scrollLeft / w))); if (i !== p.i) { p.i = i; name(); all(); } }); }, { passive: true });
    el.querySelector('.b').onclick = () => p.go(p.i - 1); el.querySelector('.f').onclick = () => p.go(p.i + 1);
    const off = el.querySelector('.off'); off.onclick = () => { p.on = !p.on; off.textContent = p.on ? 'Убрать' : 'Вернуть'; el.classList.toggle('out', !p.on); name(); all(); }; name();
  });
  $('mix').onclick = () => parts.forEach(p => { let i; do i = Math.floor(Math.random() * p.L.length); while (p.L.length > 1 && i === p.i); p.go(i); }); all();
}

/* ---------- поделиться ---------- */
const toast = t => { const q = $('toast'); q.textContent = t; q.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => q.classList.remove('on'), 2400); };
$('share').onclick = async () => {
  const url = location.href.split('#')[0] + '#v' + now.id, text = Язык.t(`${now.имя}, ${low(now)}, ${uah(now.цена)}`);
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: now.имя, text, url }); } catch { } return; }
  try { await navigator.clipboard.writeText(url); toast('Ссылка на вещь скопирована'); } catch { toast(url); }
};

/* ---------- старт ---------- */
const byHash = () => ALL.findIndex(x => '#v' + x.id === location.hash);
addEventListener('hashchange', () => { const i = byHash(); if (i >= 0) show(ALL[i]); });
const strips = () => { if (xmas) document.querySelectorAll('.strip').forEach(Сцена.strip); };
const fonts = Promise.all([document.fonts.load('900 100px Cond', 'ABC'), document.fonts.load('900 100px Cond', 'АБВ')]).catch(() => { });
Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]).then(() => {
  ticks(); Сцена.старт(ALL, xmas, change, photos, byHash()); // без ссылки на вещь сайт открывается с ёлки
  requestAnimationFrame(() => ready = true); strips(); let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; strips(); } });
});
})();
