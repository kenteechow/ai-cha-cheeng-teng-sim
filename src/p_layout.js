/* p_layout.js — 座位同空間安排（純計算：引擎、介面、3D 共用，唔掂 three.js）
   舖面 x∈[−w/2, w/2]，門口 z=0，向內 −z；廚房牆喺 z = −d + 2.6；右邊係水吧同收銀。
   用餐區：x 由 −w/2+0.15 到 w/2−1.75；z 由 −1.0 到 廚房牆前 0.25。
   全部效果數字（入座率、裝修費、體驗）係示範估算。 */
var SHOP_DIM = { A: [6.4, 7.6], B: [10.5, 9.6], C: [13, 11.2], D: [10.5, 9.6] };

/* 枱款：每張幾多個位、裝修費（買傢俬＋安裝，示範估算）、適合邊種客 */
var TABLES = {
  booth: { name: '卡位', seats: 4, cost: 6500, note: '沿牆。一家人、一班朋友坐得舒服，但兩個人坐就嘥兩個位' },
  sq: { name: '方枱', seats: 4, cost: 1800, note: '茶記標準，可以搭枱，一個人都坐得' },
  two: { name: '二人枱', seats: 2, cost: 1100, note: '一至兩個人唔使搭枱；一格一張，位少過方枱' },
  bar: { name: '窗邊高櫈', seats: 1, cost: 350, note: '對住玻璃，一個人食飯最快；佔咗前排位' }
};
var TABLE_ORDER = ['booth', 'sq', 'two', 'bar'];

/* 通道：枱同枱之間嘅距離。逼啲多位，但客坐得唔舒服、樓面行得慢 */
var AISLES = {
  wide: { name: '寬鬆', bp: 2.05, gp: 1.95, exp: 3, floor: 0.95, note: '推車、BB 車過到，體驗 +3，樓面快 5%' },
  std: { name: '標準', bp: 1.85, gp: 1.72, exp: 0, floor: 1, note: '一般茶記' },
  tight: { name: '逼', bp: 1.7, gp: 1.5, exp: -4, floor: 1.08, note: '多幾張枱；體驗 −4，樓面慢 8%' }
};
var AISLE_COST = 3000; /* 改通道要重新擺過全部枱（示範估算） */

/* 一行客幾多人：一個、兩個、三至四個（示範估算；茶記多一個人食） */
var PARTY = {
  eld: [0.55, 0.35, 0.10], off: [0.55, 0.30, 0.15], stu: [0.25, 0.40, 0.35],
  wrk: [0.60, 0.30, 0.10], fam: [0.05, 0.25, 0.70], tour: [0.10, 0.55, 0.35]
};
/* 每款枱坐唔同人數嘅入座率（位坐滿幾多；方枱靠搭枱） */
var FIT = {
  booth: [0.55, 0.65, 1.0],
  sq: [0.78, 0.80, 0.95],
  two: [0.62, 1.0, 0.55],
  bar: [1.0, 0.85, 0.3]
};

/* 幾何：有幾多個卡位位、中間格、窗邊位 */
function layoutGeom(op, aisle, withBooth, withBar) {
  var dim = SHOP_DIM[op] || SHOP_DIM.B, w = dim[0], d = dim[1], KZ = -d + 2.6, A = AISLES[aisle] || AISLES.std;
  var x0 = -w / 2 + 0.15, x1 = w / 2 - 1.75, z0 = -1.0, z1 = KZ - 0.25;
  var g = { w: w, d: d, kz: KZ, x0: x0, x1: x1, z0: z0, z1: z1, booth: [], cells: [], bar: [], aisles: [] };
  for (var z = z0 - 0.6; z - 1.5 > z1; z -= A.bp) g.booth.push([x0 + 0.6, z - 0.6]);
  for (var wx = x0 + 2.6; wx < x1 - 0.3; wx += 0.6) g.bar.push([+wx.toFixed(2), -0.95]); /* 門口（x0+0.65 至 x0+1.85）同卡位之間要留通道入舖 */
  var cx0 = withBooth ? x0 + 2.3 : x0 + 0.95, /* 卡位（收窄到 1.1 米）同中間枱之間留 0.4 米以上通道 */ cz0 = withBar ? z0 - 1.3 : z0 - 0.75;
  if (withBooth) g.aisles.push(+(x0 + 1.53).toFixed(2));
  for (var cz = cz0; cz > z1 + 0.7; cz -= A.gp) {
    for (var cx = cx0; cx < x1 - 0.45; cx += A.gp) {
      if (Math.abs(cx - 1.5) < 1.3 && cz < KZ + 1.9) continue; /* 廚房門口（x 1.1–1.9）前面唔擺枱，伙記要出得入得 */
      g.cells.push([+cx.toFixed(2), +cz.toFixed(2)]);
      var ax = +(cx + A.gp / 2).toFixed(2); if (g.aisles.indexOf(ax) < 0 && ax < x1 + 0.6) g.aisles.push(ax);
    }
  }
  if (!g.aisles.length) g.aisles.push(+(x1 - 0.2).toFixed(2));
  return g;
}
/* 最多擺得幾多（按而家嘅其他選擇） */
function layoutMax(op, lay) {
  var g = layoutGeom(op, lay.aisle, lay.booth > 0, lay.bar > 0), cellsUsed = lay.sq + lay.two + (lay.pack ? 1 : 0);
  return { booth: g.booth.length, bar: g.bar.length, cells: g.cells.length, cellsUsed: cellsUsed, g: g };
}
function layoutSeats(lay) { return lay.booth * 4 + lay.sq * 4 + lay.two * 2 + lay.bar; }
function layoutValid(op, lay) {
  var m = layoutMax(op, lay);
  if (lay.booth > m.booth) return '卡位最多 ' + m.booth + ' 張';
  if (lay.bar > m.bar) return '窗邊最多 ' + m.bar + ' 張高櫈';
  if (m.cellsUsed > m.cells) return '中間擺唔落：' + m.cellsUsed + ' 格，得 ' + m.cells + ' 格' + (lay.pack ? '（打包位佔一格）' : '');
  if (layoutSeats(lay) < 4) return '最少要有 4 個位';
  return '';
}
/* 開局預設：先沿牆擺卡位，中間方枱，唔夠先加窗邊高櫈（同舊版 3D 一樣） */
function defaultLayout(op, seats) {
  var lay = { booth: 0, sq: 0, two: 0, bar: 0, pack: 0, aisle: 'std' };
  var g = layoutGeom(op, 'std', true, false), left = seats;
  lay.booth = Math.min(g.booth.length, Math.floor(left / 4)); left -= lay.booth * 4;
  lay.sq = Math.min(g.cells.length, Math.floor(left / 4)); left -= lay.sq * 4;
  if (left > 0) {
    var g2 = layoutGeom(op, 'std', true, true);
    lay.sq = Math.min(lay.sq, g2.cells.length);
    left = seats - lay.booth * 4 - lay.sq * 4;
    lay.bar = Math.min(g2.bar.length, Math.max(0, left));
  }
  return lay;
}
/* 入座率：按客群人數分佈同枱款配合度（相對開局預設） */
function layoutFit(lay, mix) {
  var seats = layoutSeats(lay); if (!seats) return 0;
  var tot = 0, ms = 0; for (var k in mix) ms += mix[k] || 0; if (!ms) return 0.8;
  var fitSeg = {};
  for (var sg in PARTY) {
    var p = PARTY[sg];
    TABLE_ORDER.forEach(function (t) { var f = FIT[t]; fitSeg[t] = (fitSeg[t] || 0) + (mix[sg] || 0) / ms * (p[0] * f[0] + p[1] * f[1] + p[2] * f[2]); });
  }
  TABLE_ORDER.forEach(function (t) { tot += (lay[t] || 0) * TABLES[t].seats * fitSeg[t]; });
  return tot / seats;
}
function layoutMix(s) { var m = {}; for (var k in PARTY) m[k] = (s.regs[k] || 0) + (s.walk[k] || 0) * 3; return m; }
/* 引擎用：今週入座效率（開局預設 = 開局 seatEff） */
function layoutEff(s) {
  var sh = s.shop; if (!sh.layout) return sh.seatEff;
  var f = layoutFit(sh.layout, layoutMix(s)), f0 = sh.fit0 || f;
  return clamp(sh.seatEff * f / f0, 0.45, 0.92);
}
/* 舒適度：卡位多啲客坐得舒服；通道影響體驗 */
function layoutExp(s) {
  var lay = s.shop.layout; if (!lay) return 0;
  var seats = layoutSeats(lay) || 1, a = AISLES[lay.aisle] || AISLES.std;
  var base = s.shop.boothShare0 != null ? s.shop.boothShare0 : 0;
  return a.exp + (lay.booth * 4 / seats - base) * 6;
}
function layoutCost(from, to) {
  var c = 0;
  TABLE_ORDER.forEach(function (t) { var add = (to[t] || 0) - (from[t] || 0); if (add > 0) c += add * TABLES[t].cost; });
  if (from.aisle !== to.aisle) c += AISLE_COST;
  if (to.pack && !from.pack) c += PACK.cost;
  return c;
}
function ensureLayout(s) {
  var sh = s.shop; if (sh.layout) return;
  sh.layout = defaultLayout(s.op, sh.seats);
  sh.seats = layoutSeats(sh.layout);
  var o = OPENING[s.op], b = o.base ? OPENING[o.base] : o;
  sh.fit0 = layoutFit(sh.layout, (function () { var m = {}; for (var k in PARTY) m[k] = (b.regs[k] || 0) + (b.walk[k] || 0) * 3; return m; })());
  sh.boothShare0 = sh.layout.booth * 4 / Math.max(1, sh.seats);
}

/* ══ 廚房同設備（v0.10：空間面板） ══
   廚房：後牆一排（爐頭只可以擺後牆，要抽煙）、前排靠廚房牆（出餐窗左右兩段）。闊度決定擺得幾多件。
   效果全部相對開局預設（預設 = 1 倍），數字係示範估算。 */
var KIT = {
  stove: { name: '爐頭', w: 1.1, cost: 9000, power: 600, rows: ['back'], note: '多一個爐，繁忙時可以多一個師傅同時炒；爐少過師傅就要等' },
  prep: { name: '備菜枱', w: 1.4, cost: 2800, power: 0, rows: ['back', 'front'], note: '砧板、打荷位：切配快啲，師傅唔使停手' },
  wash: { name: '洗碗盆', w: 1.3, cost: 4500, power: 0, rows: ['front', 'back'], note: '多一個盆，繁忙時兩個人一齊洗' },
  fridge: { name: '雪櫃', w: 1.0, cost: 8500, power: 450, rows: ['back', 'front'], note: '雪得落多啲，損耗少啲；太少要日日補貨' },
  roast: { name: '燒味架', w: 1.2, cost: 6000, power: 700, rows: ['back', 'front'], note: '掛燒味、斬料：菜牌多兩款燒味飯，上班族同工人鍾意；燒味向燒味工場入貨，食材成本高啲' }
};
var KIT_ORDER = ['stove', 'prep', 'wash', 'fridge', 'roast'];
/* 廚房牆：實牆／透明玻璃／半開放式。客睇到廚房會多啲信心，但睇到唔乾淨就反效果 */
var KVIEW = {
  wall: { name: '實牆', cost: 12000, trust: 0, see: 0.1, exp: 0, note: '睇唔到廚房（開局預設）' },
  glass: { name: '透明玻璃', cost: 26000, trust: 12, see: 0.5, exp: 0.5, note: '客睇到師傅炒；廚房要保持乾淨' },
  open: { name: '半開放式', cost: 48000, trust: 20, see: 0.8, exp: 1, note: '矮牆加出餐枱，最有信心；冇強力抽油煙機會有油煙味（體驗 −3）' }
};
/* 設備升級：一次過買；電費每月 */
var EQUIP = {
  kac: { name: '廚房冷氣', area: '廚房', cost: 18000, power: 1500, note: '廚房唔再焗：師傅士氣 +6、出餐快 3%' },
  hood: { name: '強力抽油煙機', area: '廚房', cost: 15000, power: 300, note: '油煙少、衛生分 +3、出餐快 2%；半開放式廚房冇油煙味' },
  tv: { name: '樓面電視', area: '樓面', cost: 6000, power: 200, note: '睇新聞、賽馬：長者同工人多 4% 入嚟、體驗 +1；但下午茶同晚市坐耐 8%' },
  sound: { name: '音響（背景音樂）', area: '樓面', cost: 4500, power: 60, note: '體驗 +1' }
};
var EQUIP_ORDER = ['kac', 'hood', 'tv', 'sound'];
var PACK = { name: '外賣打包位', cost: 3500, note: '喺樓面佔一格：外賣打包快 40%、外賣多 4%（車手唔使等）' };

function kitDefault(op) {
  return op === 'A' ? { stove: 1, prep: 1, wash: 1, fridge: 1, roast: 0, view: 'wall' } :
    op === 'C' ? { stove: 4, prep: 2, wash: 2, fridge: 2, roast: 0, view: 'wall' } :
      { stove: 3, prep: 1, wash: 1, fridge: 2, roast: 0, view: 'wall' };
}
/* 廚房擺位：返回每件嘅位置；擺唔落就有 err */
function kitPlace(op, kit) {
  var dim = SHOP_DIM[op] || SHOP_DIM.B, w = dim[0], d = dim[1], KZ = -d + 2.6;
  var segs = [
    { row: 'back', x0: -w / 2 + 0.2, x1: w / 2 - 0.2, z: -d + 0.45, dep: 0.75 },
    { row: 'front', x0: -w / 2 + 0.2, x1: -1.25, z: KZ - 0.45, dep: 0.6 },
    { row: 'front', x0: 2.05, x1: w / 2 - 0.2, z: KZ - 0.45, dep: 0.6 }
  ];
  segs.forEach(function (s) { s.cur = s.x0; });
  var out = [], err = '', order = ['stove', 'wash', 'prep', 'fridge', 'roast'];
  order.forEach(function (t) {
    var K = KIT[t];
    for (var i = 0; i < (kit[t] || 0); i++) {
      var put = null;
      K.rows.forEach(function (row) { if (put) return; segs.forEach(function (s) { if (put || s.row !== row) return; if (s.cur + K.w <= s.x1 + 1e-6) put = s; }); });
      if (!put) { if (!err) err = K.name + '擺唔落（第 ' + (i + 1) + ' 個）'; continue; }
      out.push({ t: t, x: +(put.cur + K.w / 2).toFixed(2), z: put.z, w: K.w, dep: put.dep, row: put.row });
      put.cur += K.w + 0.15;
    }
  });
  var used = {}; segs.forEach(function (s) { used[s.row] = (used[s.row] || 0) + Math.max(0, s.cur - s.x0 - 0.15); });
  var cap = { back: segs[0].x1 - segs[0].x0, front: (segs[1].x1 - segs[1].x0) + (segs[2].x1 - segs[2].x0) };
  return { items: out, err: err, used: used, cap: cap, w: w, d: d, kz: KZ };
}
function kitValid(op, kit) {
  var p = kitPlace(op, kit);
  if (p.err) return p.err;
  if ((kit.stove || 0) < 1) return '最少要一個爐頭';
  if ((kit.wash || 0) < 1) return '最少要一個洗碗盆';
  if ((kit.fridge || 0) < 1) return '最少要一個雪櫃';
  return '';
}
function kitCost(from, to) {
  var c = 0;
  KIT_ORDER.forEach(function (t) { var add = (to[t] || 0) - (from[t] || 0); if (add > 0) c += add * KIT[t].cost; });
  if (from.view !== to.view) c += KVIEW[to.view].cost;
  return c;
}
function eqCost(from, to) { var c = 0; EQUIP_ORDER.forEach(function (k) { if (to[k] && !from[k]) c += EQUIP[k].cost; }); return c; }
function ensureSpace(s) {
  ensureLayout(s);
  var sh = s.shop;
  if (!sh.kit) { sh.kit = kitDefault(s.op); sh.kit0 = cloneJ(sh.kit); }
  if (!sh.kit0) sh.kit0 = kitDefault(s.op);
  if (!sh.eq) sh.eq = {};
  if (sh.layout.pack == null) sh.layout.pack = 0;
}
/* 信心值：睇唔睇到廚房、廚房乾唔乾淨 */
function kitTrust(s, kit) {
  kit = kit || s.shop.kit; var V = KVIEW[kit.view] || KVIEW.wall;
  return clamp(50 + V.trust + ((s.hyg == null ? 70 : s.hyg) - 70) * V.see, 0, 100);
}
/* 引擎每週用：空間同設備嘅效果（相對開局預設） */
function spaceFx(s, kit, eq, lay) {
  ensureSpace(s);
  kit = kit || s.shop.kit; eq = eq || s.shop.eq; lay = lay || s.shop.layout;
  var k0 = s.shop.kit0, fx = { k: 1, d: 1, food: 1, walk: {}, spendLD: 1, dwellTD: 1, exp: 0, power: 0, moraleK: 0, hyg: 0, packF: 1, take: 1, trust: kitTrust(s, kit) };
  function step(dl, up1, up2, down) { return dl > 0 ? up1 * Math.min(dl, 1) + up2 * Math.max(0, Math.min(dl - 1, 1)) : down * dl; }
  fx.k = clamp(1 + step(kit.stove - k0.stove, 0.06, 0.03, 0.12) + step(kit.prep - k0.prep, 0.04, 0.02, 0.06) + (eq.kac ? 0.03 : 0) + (eq.hood ? 0.02 : 0), 0.5, 1.25);
  fx.d = clamp(1 + step(kit.wash - k0.wash, 0.08, 0.03, 0.15), 0.6, 1.15);
  var df = kit.fridge - k0.fridge;
  fx.food = (df > 0 ? 1 - 0.015 * Math.min(df, 2) : 1 + 0.03 * -df) * (kit.roast ? 1.015 : 1); /* 燒味向燒味工場入貨，成本率高 */
  var tw = 1 + (fx.trust - kitTrust(s, k0)) / 400;
  SEGS.forEach(function (g) {
    var m = tw * (g.id === 'tour' ? 1 + (tw - 1) : 1);
    if (kit.roast && (g.id === 'off' || g.id === 'wrk' || g.id === 'fam')) m *= 1.02;
    if (eq.tv && (g.id === 'eld' || g.id === 'wrk')) m *= 1.04;
    fx.walk[g.id] = m;
  });
  if (kit.roast) fx.spendLD = 1.02;
  if (eq.tv) { fx.dwellTD = 1.08; fx.exp += 1; }
  if (eq.sound) fx.exp += 1;
  var V = KVIEW[kit.view] || KVIEW.wall; fx.exp += V.exp - (kit.view === 'open' && !eq.hood ? 3 : 0);
  KIT_ORDER.forEach(function (t) { fx.power += Math.max(0, (kit[t] || 0) - (k0[t] || 0)) * KIT[t].power; });
  EQUIP_ORDER.forEach(function (k) { if (eq[k]) fx.power += EQUIP[k].power; });
  if (eq.kac) fx.moraleK = 6;
  if (eq.hood) fx.hyg = 3;
  if (lay.pack) { fx.packF = 0.6; fx.take = 1.04; }
  return fx;
}
/* 中間格分配：打包位擺喺最前一行最右（近收銀），其餘按次序擺方枱、二人枱。返回 [{x, z, t}] */
function layoutCells(g, lay) {
  var out = [], used = {}, pi = -1;
  if (lay.pack && g.cells.length) { var z0 = g.cells[0][1]; for (var i = 0; i < g.cells.length; i++) if (g.cells[i][1] === z0) pi = i; used[pi] = 1; out.push({ x: g.cells[pi][0], z: g.cells[pi][1], t: 'pack' }); }
  var ci = 0;
  function next() { while (ci < g.cells.length && used[ci]) ci++; return ci < g.cells.length ? ci++ : -1; }
  for (var q = 0; q < lay.sq; q++) { var a = next(); if (a < 0) break; out.push({ x: g.cells[a][0], z: g.cells[a][1], t: 'sq' }); }
  for (var k = 0; k < lay.two; k++) { var b = next(); if (b < 0) break; out.push({ x: g.cells[b][0], z: g.cells[b][1], t: 'two' }); }
  for (var e = next(); e >= 0; e = next()) out.push({ x: g.cells[e][0], z: g.cells[e][1], t: 'empty' });
  return out;
}
