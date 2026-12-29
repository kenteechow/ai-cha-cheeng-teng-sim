/* p_smart.js — v0.18 智能設備（軟硬件配合）：引擎部分，純計算、唔掂 DOM。
   狀態 s.sm（可選；冇設定＝舊行為，沙盒同平衡測試唔變）：
     s.sm = { eq: { temp: 生效週, … }, plate: { t: 'cctv'|'diy'|'pro', at: 生效週, since: 第一次裝嗰週 }, ask: true/false, own: { 買過嘅硬件 }, act: { 菜 id: { a: 做法, w: 生效週 } } }
   隱藏真相：每款菜剩得多嘅真正原因由種子預先定（plateTruth）；鏡頭同軟件只見到有雜訊嘅訊號（plateRead），會估錯。
   唔用引擎 rng（唔影響舊嘅隨機次序）；所有效果、價錢冇來源嘅都係示範估算。 */
var SMART = {
  temp: { name: '雪櫃溫度探頭', hw: 1200, m: 0, wk: 0, kind: 'cut', flow: ['每個雪櫃一粒探頭', '溫度升過 4°C 就響電話', '老闆或者當值搬貨、叫人整', '雪櫃壞少蝕貨'], pros: ['雪櫃故障嘅損失由約 $3,000 減到約 $300'], cons: ['一年壞唔到一次，回本慢；當係買保險'] },
  pass: { name: '出餐口核對鏡頭', hw: 7500, m: 400, wk: 0, kind: 'cut', flow: ['出餐口向下鏡頭', '認碟上面係乜，對返張單', '唔啱就響，樓面望一眼先出', '少出錯餐'], pros: ['出錯餐少四成：少重做、體驗分高啲'], cons: ['睇唔到「走青」「少甜」；湯水、外賣盒冚咗就認唔到'] },
  scale: { name: '入貨智能磅', hw: 1800, m: 0, wk: 65, kind: 'cut', flow: ['收貨磅連電話', '自動對送貨單，記低短秤', '收貨嗰個人磅貨、同供應商傾', '唔使俾多錢'], pros: ['查到短秤同開錯單：食材約少 0.6%'], cons: ['每朝要有人磅貨約 10 分鐘（已計入成本）'] },
  plug: { name: '電力監察', hw: 2400, m: 0, wk: 0, kind: 'cut', flow: ['電箱加感應夾', '搵出收舖後仲著緊嘅機', '收舖嗰個人熄返', '電費少啲'], pros: ['水電約少 3%；已經用 AI 慳電 L2 就只少約 1%'], cons: ['要有人跟住去熄，冇人理就冇用'] }
};
var SMART_ORDER = ['temp', 'pass', 'scale', 'plug'];
/* 剩菜鏡頭三種做法。pro 參考 Orbisk 平均年費約 €7,000（聯合國糧農組織 AgriTech Observatory），折合每月約 HK$5,300 */
var PLATE_TIER = {
  cctv: { name: '用返現有閉路電視', hw: 1500, m: 300, noise: 0.26 },
  diy: { name: '收碟位向下鏡頭', hw: 5800, m: 350, noise: 0.13 },
  pro: { name: '商用廚餘鏡頭連磅', hw: 0, m: 5300, noise: 0.05 }
};
var PLATE_ASK_WK = 130; /* 樓面收碟問一句：每週約 2 個鐘人手 */
/* 剩菜原因。sig＝[剩低嘅有幾多係飯麵, 食幾啖就停嘅比例, 喺最繁忙嗰段嘅比例] */
var PLATE_CAUSE = {
  big: { name: '份量太多', sig: [0.8, 0.12, 0.48], left: [0.24, 0.34] },
  taste: { name: '味道或者口感有問題', sig: [0.32, 0.58, 0.5], left: [0.22, 0.34] },
  eld: { name: '食得少嘅客多（早段、下午）', sig: [0.62, 0.2, 0.18], left: [0.17, 0.25] },
  rush: { name: '客趕時間走', sig: [0.52, 0.28, 0.82], left: [0.17, 0.25] },
  ok: { name: '正常', sig: [0.55, 0.15, 0.48], left: [0.05, 0.11] }
};
var PLATE_FLAG = 0.15; /* 剩多過 15% 先當「剩得多」 */
/* 做法：food＝嗰款食材成本加減；exp＝食嗰款嘅客體驗加減（分）；left＝剩菜變幾多倍；box＝要打包盒嘅比例 */
var PLATE_ACT = {
  less: { name: '減份量一成', big: { food: -0.1, exp: 2, left: 0.45 }, taste: { food: -0.1, exp: -34, left: 0.85 }, eld: { food: -0.1, exp: -18, left: 0.7 }, rush: { food: -0.1, exp: -24, left: 0.85 }, ok: { food: -0.1, exp: -34, left: 0.7 } },
  opt: { name: '落單問細份', big: { food: -0.05, exp: 4, left: 0.6 }, taste: { food: -0.01, exp: 0, left: 0.95 }, eld: { food: -0.05, exp: 8, left: 0.5 }, rush: { food: -0.02, exp: 1, left: 0.85 }, ok: { food: -0.01, exp: -1, left: 1 } },
  fix: { name: '改做法試菜', once: 1200, big: { food: 0.01, exp: 0, left: 1 }, taste: { food: 0.01, exp: 18, left: 0.4 }, eld: { food: 0.01, exp: 0, left: 1 }, rush: { food: 0.01, exp: 0, left: 1 }, ok: { food: 0.01, exp: 0, left: 1 } },
  box: { name: '主動問打包', box: 0.15, big: { food: 0, exp: 3, left: 0.75 }, taste: { food: 0, exp: 0, left: 1 }, eld: { food: 0, exp: 3, left: 0.75 }, rush: { food: 0, exp: 6, left: 0.5 }, ok: { food: 0, exp: 0, left: 1 } }
};
function smOn(s, k, week) { var a = s.sm && s.sm.eq && s.sm.eq[k]; return a != null && (week == null ? s.week : week) >= a; }
function plateOn(s, week) { var p = s.sm && s.sm.plate; return !!p && (week == null ? s.week : week) >= p.at; }
function smAny(s) { if (!s.sm) return false; if (s.sm.plate) return true; for (var k in s.sm.eq || {}) return true; for (var a in s.sm.act || {}) return true; return false; }
/* 每週固定費用（月費、要人做嘅鐘） */
function smWeekly(s) {
  if (!s.sm) return 0; var c = 0;
  SMART_ORDER.forEach(function (k) { if (smOn(s, k)) c += wk(SMART[k].m) + SMART[k].wk; });
  if (plateOn(s)) { c += wk(PLATE_TIER[s.sm.plate.t].m); if (s.sm.ask) c += PLATE_ASK_WK; }
  return c;
}
/* 對引擎嘅倍數；冇設備就全部係 1 */
function smFx(s) {
  return { err: smOn(s, 'pass') ? 0.6 : 1, food: smOn(s, 'scale') ? 0.994 : 1, util: smOn(s, 'plug') ? (lvOf(s, 'power') >= 2 ? 0.99 : 0.97) : 1, temp: smOn(s, 'temp') };
}
/* ── 每款菜嘅真相（玩家睇唔到） ── */
var _plT = {};
function plateTruth(s, id) {
  var key = s.seed + '';
  if (!_plT[key]) {
    var R = makeRng((s.seed * 131 + 77) >>> 0), T = {}, quota = { big: 3, taste: 2, eld: 1, rush: 2 };
    var L = MENU.filter(function (m) { return m.kind === 'set' && !m.req; });
    for (var i = L.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), x = L[i]; L[i] = L[j]; L[j] = x; }
    L.forEach(function (m) {
      var c = 'ok';
      if (quota.eld && (m.slot === 'bf' || m.slot === 'tea') && m.fav && m.fav.eld) c = 'eld';
      else if (quota.rush && (m.slot === 'lu' || m.slot === 'bf')) c = 'rush';
      else if (quota.big && m.slot !== 'tea') c = 'big';
      else if (quota.taste) c = 'taste';
      else if (quota.big) c = 'big';
      if (quota[c]) quota[c]--;
      var r = PLATE_CAUSE[c].left; T[m.id] = { c: c, l: r[0] + (r[1] - r[0]) * R(), b: [R() - 0.5, R() - 0.5, R() - 0.5] };
    });
    _plT[key] = T;
  }
  return _plT[key][id] || { c: 'ok', l: 0.08, b: [0, 0, 0] };
}
/* 做法幾多成見效：食材即刻，客人感受要三個星期 */
function plateRamp(s, id, week) { var a = s.sm && s.sm.act && s.sm.act[id]; if (!a || !PLATE_ACT[a.a] || week < a.w) return 0; return Math.min(1, (week - a.w + 1) / 3); }
function plateLeft(s, id, week) {
  var t = plateTruth(s, id), k = plateRamp(s, id, week); if (!k) return t.l;
  return t.l * (1 - k * (1 - PLATE_ACT[s.sm.act[id].a][t.c].left));
}
/* 引擎每週用：改每款食材、打包盒、體驗分 */
function smPlate(s, r) {
  if (!s.sm || !s.sm.act) return 0;
  var q = 0, e = 0;
  for (var k in r.items) if (MENU_BY[k].kind === 'set') q += r.items[k].q;
  for (var id in s.sm.act) {
    var a = PLATE_ACT[s.sm.act[id].a], o = r.items[id]; if (!a || !o || s.week < s.sm.act[id].w) continue;
    var f = a[plateTruth(s, id).c], d = (o.food || 0) * f.food;
    o.food += d; r.food += d;
    if (a.box) r.pack += (o.q - o.take) * a.box * PACK_COST;
    e += (o.q - o.take) / Math.max(1, q) * f.exp * plateRamp(s, id, s.week);
  }
  return clamp(e, -8, 8);
}
/* 現有閉路電視影到客樣：有機會被投訴（用種子，唔用引擎 rng） */
function smPrivacy(s) { return plateOn(s) && s.sm.plate.t === 'cctv' && makeRng((s.seed * 17 + s.week * 7919 + 3) >>> 0)() < 0.05; }
/* ── 鏡頭同軟件見到嘅嘢（有雜訊） ── */
function plateRead(s, id, week) {
  var p = s.sm && s.sm.plate; if (!p || week < p.since) return null;
  var t = plateTruth(s, id), C = PLATE_CAUSE[t.c], nz = PLATE_TIER[p.t].noise, from = Math.max(p.since, week - 7), n = week - from + 1, idx = MENU.indexOf(MENU_BY[id]);
  var sum = [0, 0, 0], ln = 0;
  for (var w = from; w <= week; w++) {
    var R = makeRng((s.seed * 1009 + w * 31 + idx * 7717 + 5) >>> 0);
    for (var i = 0; i < 3; i++) sum[i] += (R() + R() - 1);
    if (w === week) ln = R() + R() - 1;
  }
  /* 影得幾清都好，相入面睇唔到「點解」：呢部分誤差（bias）唔會因為影多幾個星期就冇咗，問客先補得返 */
  var ak = s.sm.ask ? 0.6 : 1;
  var sig = C.sig.map(function (v, k) { return clamp(v + ak * (nz * 1.5 * sum[k] / n + (0.55 + nz) * t.b[k]), 0.02, 0.98); });
  var left = clamp(plateLeft(s, id, week) * (1 + nz * 0.8 * ln), 0.01, 0.95), left0 = clamp(t.l * (1 + nz * 0.5 * t.b[0]), 0.01, 0.95);
  var best = null, second = null;
  ['big', 'taste', 'eld', 'rush'].forEach(function (c) {
    var g = PLATE_CAUSE[c].sig, d = 0; for (var k = 0; k < 3; k++) d += Math.pow(sig[k] - g[k], 2); d = Math.sqrt(d);
    if (!best || d < best[1]) { second = best; best = [c, d]; } else if (!second || d < second[1]) second = [c, d];
  });
  /* 把握：軟件自己報嘅數，偏高（好有信心咁估錯都會有） */
  var conf = clamp(0.55 + 0.5 * (second[1] - best[1]) / (second[1] + best[1]), 0.55, 0.97);
  return { left: left, left0: left0, sig: sig, guess: best[0], alt: second[0], conf: conf, weeks: n, flag: left0 >= PLATE_FLAG };
}
/* 買、拆：返回實際要俾（正數）或者退返（負數）幾多。硬件買過一次就唔使再俾；未裝好可以全數退 */
function smBuy(s, k, on) {
  var sm = s.sm || (s.sm = { eq: {}, act: {}, own: {} }); sm.own = sm.own || {}; sm.eq = sm.eq || {}; sm.act = sm.act || {};
  if (on) { sm.eq[k] = s.week; if (sm.own[k] != null) return 0; sm.own[k] = s.week; return SMART[k].hw; }
  delete sm.eq[k];
  if (sm.own[k] === s.week) { delete sm.own[k]; return -SMART[k].hw; }
  return 0;
}
function smPlateSet(s, t) {
  var sm = s.sm || (s.sm = { eq: {}, act: {}, own: {} }); sm.own = sm.own || {}; sm.act = sm.act || {};
  var c = 0, old = sm.plate, ok = old && 'p_' + old.t;
  if (old && old.t === t) return 0;
  if (ok && sm.own[ok] === s.week) { c -= PLATE_TIER[old.t].hw; delete sm.own[ok]; }
  if (!t || t === 'none') { delete sm.plate; return c; }
  if (sm.own['p_' + t] == null) { sm.own['p_' + t] = s.week; c += PLATE_TIER[t].hw; }
  sm.plate = { t: t, at: s.week, since: old ? old.since : s.week };
  return c;
}
/* 改做法：返回一次過要俾幾多（試菜費） */
function plateSetAct(s, id, a) {
  var sm = s.sm; sm.act = sm.act || {}; var old = sm.act[id], c = 0;
  if (old && old.a === a) return 0;
  if (old && old.a === 'fix' && old.w === s.week) c -= PLATE_ACT.fix.once;
  if (!a || a === 'none') { delete sm.act[id]; return c; }
  sm.act[id] = { a: a, w: s.week };
  if (a === 'fix') c += PLATE_ACT.fix.once;
  return c;
}
