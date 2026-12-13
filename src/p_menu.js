/* p_menu.js — 菜牌同逐款銷售。售價以 B 街坊茶記為準，其他舖按時段平均價比例調整。
   cost＝食材成本率（示範估算）；w＝喺嗰個時段嘅基本受歡迎程度；fav＝邊類客特別鍾意（×）；deal＝開咗邊個時段優惠會多咗人叫。
   引擎每週將每個時段每類客嘅堂食同外賣，按受歡迎程度分落每款；營業額按（數量 × 售價）比例分，總數同引擎一致。 */
/* v0.12.1：全部按單點價寫，跟餐（飲品、例湯）按時段加錢。base＝單點價（B），side＝大部分客會跟嘅嘢；
   引擎分營業額用嘅 price＝單點＋跟餐。跟餐價係示範估算；早餐跟飲 +$5 參考星島 2026-05（有茶記早餐跟飲加 $5）。 */
var ADDON = {
  bf: [['drink', '跟熱飲', 5]],
  lu: [['drink', '跟熱飲', 8], ['soup', '跟例湯', 6]],
  tea: [['drink', '跟熱飲', 5]],
  din: [['soup', '跟例湯', 6], ['drink', '跟熱飲', 8]]
};
var ICED_EXTRA = 4; /* 凍飲再加 */
function addonOf(slot, k) { var a = (ADDON[slot] || []).filter(function (x) { return x[0] === k; })[0]; return a ? a[2] : 0; }
var MENU = [
  /* 早餐（跟熱飲 +$5） */
  { id: 'bfA', slot: 'bf', cat: '早餐', name: '早餐 A：餐蛋麵＋牛油多士', base: 35, side: ['drink'], cost: 0.27, w: 3, fav: { eld: 1.4, wrk: 1.3 }, deal: ['early', 'eld'] },
  { id: 'bfB', slot: 'bf', cat: '早餐', name: '早餐 B：火腿通粉＋炒蛋多士', base: 37, side: ['drink'], cost: 0.28, w: 2.5, fav: { off: 1.3, stu: 1.2 }, deal: ['early'] },
  { id: 'chang', slot: 'bf', cat: '早餐', name: '常餐：沙嗲牛肉麵＋煎蛋多士', base: 43, side: ['drink'], cost: 0.31, w: 2, fav: { wrk: 1.4, off: 1.1 } },
  /* 午市（跟熱飲 +$8、跟例湯 +$6） */
  { id: 'porkRice', slot: 'lu', cat: '午市', name: '焗豬扒飯', base: 56, side: ['drink'], cost: 0.36, w: 2.5, fav: { off: 1.3, fam: 1.3, tour: 1.8 } },
  { id: 'beefHofun', slot: 'lu', cat: '午市', name: '乾炒牛河', base: 52, side: ['drink'], cost: 0.32, w: 2.5, fav: { wrk: 1.4, tour: 1.6 } },
  { id: 'singapore', slot: 'lu', cat: '午市', name: '星洲炒米', base: 50, side: ['drink'], cost: 0.30, w: 1.5, fav: { off: 1.2 } },
  { id: 'charsiuEgg', slot: 'lu', cat: '午市', name: '叉燒煎蛋飯', base: 48, side: ['drink'], cost: 0.33, w: 2.5, fav: { wrk: 1.3, stu: 1.2, eld: 1.2 } },
  { id: 'roastRice', slot: 'lu', cat: '午市', name: '燒味雙拼飯', base: 54, side: ['drink'], cost: 0.37, w: 2.2, fav: { wrk: 1.4, off: 1.3, tour: 1.4 }, req: 'roast' },
  { id: 'quickLunch', slot: 'lu', cat: '午市', name: '午市快餐：碟頭飯', base: 36, side: ['soup', 'drink'], cost: 0.34, w: 1.5, fav: { off: 1.4, wrk: 1.3, stu: 1.3 }, deal: ['quick'] },
  /* 下午茶（跟熱飲 +$5） */
  { id: 'frenchToast', slot: 'tea', cat: '下午茶', name: '西多士', base: 33, side: ['drink'], cost: 0.24, w: 3, fav: { stu: 1.4, tour: 2.5 }, deal: ['teaset'] },
  { id: 'instNoodle', slot: 'tea', cat: '下午茶', name: '沙嗲牛肉公仔麵＋多士', base: 31, side: ['drink'], cost: 0.27, w: 2.5, fav: { stu: 1.4, eld: 1.1 }, deal: ['teaset', 'stu'] },
  { id: 'cocktailBun', slot: 'tea', cat: '下午茶', name: '雞尾包（兩個）', base: 25, side: ['drink'], cost: 0.22, w: 1.5, fav: { eld: 1.5 } },
  /* 晚市（跟例湯 +$6、跟熱飲 +$8） */
  { id: 'dinRice', slot: 'din', cat: '晚市', name: '晚市碟頭飯', base: 56, side: ['soup'], cost: 0.34, w: 3, fav: { off: 1.3, wrk: 1.3 }, deal: ['soup'] },
  { id: 'charsiuDin', slot: 'din', cat: '晚市', name: '蜜汁叉燒飯', base: 58, side: ['soup'], cost: 0.36, w: 1.8, fav: { off: 1.3, fam: 1.2 }, req: 'roast' },
  { id: 'blackBean', slot: 'din', cat: '晚市', name: '豉椒排骨飯', base: 60, side: ['soup'], cost: 0.35, w: 2, fav: { wrk: 1.2, fam: 1.1 } },
  { id: 'dishes', slot: 'din', cat: '晚市', name: '小菜兩味＋白飯（每位）', base: 72, side: ['soup'], cost: 0.38, w: 1.5, fav: { fam: 1.8 }, deal: ['soup'] },
  { id: 'family', slot: 'din', cat: '晚市', name: '家庭四人餐（每位，已包例湯同飲品）', base: 68, side: [], cost: 0.36, w: 1, fav: { fam: 3 }, deal: ['fam'] },
  /* 小食（唔跟餐；slots＝邊幾個時段有得叫） */
  { id: 'boloBun', kind: 'single', slots: ['bf', 'tea'], cat: '小食', name: '菠蘿油', price: 16, cost: 0.26, w: 1.1, fav: { tour: 4, stu: 1.3, eld: 1.2 } },
  { id: 'eggTartS', kind: 'single', slots: ['bf', 'tea'], cat: '小食', name: '蛋撻（一件）', price: 9, cost: 0.3, w: 0.8, fav: { eld: 1.4, tour: 2 } },
  { id: 'butterToast', kind: 'single', slots: ['bf', 'tea'], cat: '小食', name: '牛油多士', price: 14, cost: 0.22, w: 0.4, fav: { eld: 1.2 } },
  { id: 'fishball', kind: 'single', slots: ['tea', 'din'], cat: '小食', name: '咖喱魚蛋', price: 24, cost: 0.28, w: 0.3, fav: { stu: 1.6 } },
  /* 飲品（淨飲；跟餐嘅飲品按時段另計） */
  { id: 'milkTea', kind: 'drink', slot: '*', cat: '飲品', name: '奶茶', price: 24, iced: true, cost: 0.18, w: 0.35, fav: { tour: 2, off: 1.2 } },
  { id: 'yinyeung', kind: 'drink', slot: '*', cat: '飲品', name: '鴛鴦', price: 25, iced: true, cost: 0.19, w: 0.15, fav: { eld: 1.3, tour: 1.5 } },
  { id: 'lemonTea', kind: 'drink', slot: '*', cat: '飲品', name: '凍檸茶', price: 26, cost: 0.16, w: 0.3, fav: { stu: 1.4, off: 1.2 } },
  { id: 'redBean', kind: 'drink', slot: '*', cat: '飲品', name: '紅豆冰', price: 28, cost: 0.2, w: 0.1, fav: { stu: 1.5, tour: 1.5 } }
];
MENU.forEach(function (m) { if (m.base != null) m.price = m.base + (m.side || []).reduce(function (t, k) { return t + addonOf(m.slot, k); }, 0); });
MENU.forEach(function (m) { if (!m.kind) m.kind = 'set'; });
var KIND_LABEL = { set: '主食', single: '小食', drink: '飲品' };
var MENU_BY = {}; MENU.forEach(function (m) { MENU_BY[m.id] = m; });
var MENU_BASE = { bf: 40, lu: 58, tea: 38, din: 68 }; /* B 嘅時段平均價 */
/* 單點價（菜牌顯示） */
function menuBase(s, m) {
  if (m.slot === '*' || m.slots) return Math.round(m.price * s.priceIdx);
  return Math.round(m.base * s.shop.price[m.slot] / MENU_BASE[m.slot] * s.priceIdx);
}
/* 跟餐加幾錢（跟價錢指數，唔跟時段平均價） */
function addonPrice(s, slot, k) { return k === 'iced' ? Math.round(ICED_EXTRA * s.priceIdx) : Math.round(addonOf(slot, k) * s.priceIdx); }
/* 一般客實際每份付幾錢＝單點＋佢通常跟嘅嘢；引擎分營業額用 */
function menuPrice(s, m) {
  return menuBase(s, m) + (m.side || []).reduce(function (t, k) { return t + addonPrice(s, m.slot, k); }, 0);
}
/* 某時段某類客嘅點菜比例 */
function menuMix(s, slot, seg) {
  var items = MENU.filter(function (m) { return m.slot === slot || m.slot === '*' || (m.slots && m.slots.indexOf(slot) >= 0); }), out = [], tot = 0;
  items.forEach(function (m) {
    var w = m.w * ((m.fav && m.fav[seg]) || 1);
    if (m.deal && s.deals) m.deal.forEach(function (d) { if (s.deals[d]) w *= 1.8; });
    if (s.menuOff && s.menuOff[m.id]) w = 0;
    if (m.req && !(s.shop && s.shop.kit && s.shop.kit[m.req])) w = 0; /* 要燒味架先有得賣 */
    out.push([m, w]); tot += w;
  });
  return out.map(function (x) { return [x[0], tot ? x[1] / tot : 0]; });
}
/* 引擎用：將 qty 位客、rev 營業額分落每款 */
function menuSell(s, r, slot, seg, qty, rev, take) {
  if (qty <= 0) return;
  var mix = menuMix(s, slot, seg), den = 0;
  mix.forEach(function (x) { den += x[1] * menuPrice(s, x[0]); });
  mix.forEach(function (x) {
    var m = x[0], q = qty * x[1], o = r.items[m.id] || (r.items[m.id] = { q: 0, rev: 0, take: 0 });
    o.q += q; o.rev += den ? rev * x[1] * menuPrice(s, m) / den : 0; if (take) o.take += q;
  });
}
/* 每週完：按成本率分食材，總數同引擎食材一致 */
function menuCost(r, foodAll) {
  var raw = 0, k; for (k in r.items) raw += r.items[k].rev * MENU_BY[k].cost;
  var f = raw ? foodAll / raw : 1;
  for (k in r.items) { var o = r.items[k]; o.food = o.rev * MENU_BY[k].cost * f; }
}
