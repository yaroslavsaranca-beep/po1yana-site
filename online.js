/* Связь с приложением магазина: цены, скидки, наличие, новые вещи и отзывы.
   Меняете в канале или в приложении, и сайт показывает то же самое при следующем открытии.
   Если база не ответила, сайт берёт вещи из data.js.
   Ключ ниже публичный (только чтение), он же стоит в самом приложении. */
const БАЗА = 'https://mfkquwcnqodmxcybkrzy.supabase.co', КЛЮЧ = 'sb_publishable_kraYIKK7ZoVAA5AGCzVX6g_r_h3p3dn';
const Магазин = (() => {
  const get = async q => { const r = await fetch(`${БАЗА}/rest/v1/${q}`, { headers: { apikey: КЛЮЧ } }); if (!r.ok) throw Error(r.status); return r.json(); };
  const link = p => `${БАЗА}/storage/v1/object/public/photos/${p}`;
  const latin = s => String(s || '').replace(/[ХхХ]/g, 'X').replace(/[Лл]/g, 'L').replace(/[Сс]/g, 'S').replace(/[Мм]/g, 'M').trim();
  const types = { 'Обувь': 'обувь', 'Куртки': 'куртка', 'Костюмы': 'костюм', 'Шорты / Штаны': 'штаны', 'Сумки': 'сумка', 'Аксессуары': 'аксессуар' };
  const type = b => types[b.cat] || (/shirt|tee|футбол/i.test(b.model) && !/sweat/i.test(b.model) ? 'футболка' : 'кофта');
  const sizes = (s, t) => {
    if (t === 'обувь') { const [a, b] = (s.match(/\d+(\.\d+)?/g) || []).map(Number); if (!a) return []; if (!b) return [a]; const L = []; for (let i = Math.floor(a); i <= b && L.length < 6; i++) L.push(i); return L; }
    return [...new Set(s.toUpperCase().match(/\b(?:X{0,3}[SL]|M|\d{2})\b/g) || [])];
  };
  const cond = s => String(s || '').replace(/\(?with tags?\)?/i, 'новое, с биркой').replace(/\s*\(ко+м+ент\S*\)/i, ', детали в посте').replace(/\s*\(ласт фото\)/i, ', детали на последнем фото').replace(/\s*\(([^)]*)\)/, ', $1').trim();
  const status = (x, b) => { x.цена = b.price; x.было = b.old_price; x.акция = b.sale_price; x.в_пути = b.status === 'transit'; x.под_заказ = b.status === 'order'; return x; };
  // новогодняя цена действует по день «скидки_до» включительно, потом сама возвращается обычная
  const sale = new Date().toLocaleDateString('sv') <= (НАСТРОЙКИ.скидки_до || '');
  const final = x => { const y = { ...x, обычная: x.цена, скидка: sale && x.акция > 0 && x.акция < x.цена }; if (x.старая) x.было = y.было = x.старая; if (y.скидка) { y.было = Math.max(x.было || 0, x.цена); y.цена = x.акция; } if (!(y.было > y.цена)) y.было = 0; return y; };
  const made = b => { const t = type(b), s = latin(b.size); return { id: b.post_id, имя: [b.brand, b.model].filter(Boolean).join(' '), бренд: String(b.brand).toUpperCase().replace(/-/g, ' '), тип: t, размер: s, подбор: /^os$/i.test(s) ? [] : sizes(s, t), состояние: cond(b.cond), фото: b.photos.length, ссылки: b.photos.map(link), дата: b.created_at.slice(0, 10) }; };
  const merge = rows => {
    const live = rows.filter(b => b.status !== 'sold' && b.post_id && b.price > 0 && b.photos?.length), mine = new Map(ТОВАРЫ.map(x => [x.id, x])), at = new Map(live.map(b => [b.post_id, b]));
    return [...ТОВАРЫ.filter(x => at.has(x.id)).map(x => status({ ...x }, at.get(x.id))), ...live.filter(b => !mine.has(b.post_id)).map(b => status(made(b), b))];
  };
  const items = get('items?select=post_id,brand,model,cat,size,cond,price,old_price,sale_price,status,photos,created_at&order=created_at.desc').then(rows => { try { localStorage.setItem('вещи', JSON.stringify(rows)); } catch { } return rows; });
  items.catch(() => { });
  return {
    async вещи() { // ждём недолго, чтобы витрина открывалась сразу
      let rows = await Promise.race([items, new Promise(r => setTimeout(r, 1800))]).catch(() => null);
      if (!rows) try { rows = JSON.parse(localStorage.getItem('вещи')); } catch { }
      let L; try { L = rows && merge(rows); } catch { } return L?.length ? { список: L.map(final), связь: true } : { список: ТОВАРЫ.map(final), связь: false };
    },
    распродажа: sale, ссылка: link,
    отзывы: () => get('reviews?select=post_id,text,posted_at,photos&hidden=eq.false&order=posted_at.desc'),
  };
})();
