/* p_engine.js — 店層週引擎。純計算、唔掂 DOM，node 直接跑得。
   每次 shopStep(s) 推一週（7 日 × 4 時段），隨機數只用 makeRng(s.seed, s.week)。
   想由遊戲影響引擎：用 s 上面嘅可選欄位（冇設定＝預設行為）。 */

var TASKS = ['K', 'B', 'F', 'D']; /* 廚房、水吧、樓面（落單傳菜收銀）、洗碗 */
var TASK_NAME = { K: '廚房', B: '水吧', F: '樓面', D: '洗碗', S: '座位' };
var CAN_DO = { cook: ['K'], bar: ['B'], floor: ['F', 'D'], cashier: ['F'], captain: ['F', 'B'], dish: ['D'], owner: ['K', 'B', 'F', 'D'], pt: ['F', 'D', 'B', 'K'] };
/* 兼職做廚房只做到多士、煎蛋呢類簡單嘢，效率打折 */
var CAN_EFF = { pt: { K: 0.5 } };
var TEMP_ROLE = { K: 'cook', B: 'bar', F: 'floor', D: 'dish' }; /* 替更崗位 */
var PEAK = { bf: 1.2, lu: 1.35, tea: 1.1, din: 1.25 };
/* 沙盒敏感度用嘅全域微調（1＝預設） */
var TUNE = { food: 1, aiFee: 1, plat: 1, churn: 1 };
var FOOD_BASE = 0.305;    /* 食材（未計損耗）佔營業額，示範估算；統計處 2025 購貨佔收益約 32% */
var SUPPLIER = { whole: { name: '批發商月結', mult: 1.0, ownerH: 0 }, market: { name: '街市現金', mult: 0.93, ownerH: 5 }, grey: { name: '平價來歷不明貨', mult: 0.85, ownerH: 1 } };

/* ── 效果表（index＝級數 0–3） ── */
var FX = {
  ordMin: [1.0, 0.9, 0.9, 0.6], ordQrMin: 0.6, ordErr: [0.02, 0.015, 0.015, 0.03], ordQrErr: 0.006, ordVoiceErrRev: 0.009 /* v0.20 語音：午市嘈，冇人覆錯得多過人手；有人覆都多過客自己掃碼 */, ordReviewMin: 0.15,
  kEff: [1, 1.04, 1.06, 1.1] /* v0.20 只可以併未落鑊嘅同款單，慳到嘅少咗 */,
  adminMult: [1, 0.75, 0.45, 0.2],
  hygViol: [1, 0.9, 0.6, 0.45],
  msgMin: [40, 30, 15, 6], msgOwnMult: [1, 0.85, 0.3, 0.12],
  ownMult: [1, 1.15, 1.4, 1.7], ownHandle: [2.5, 2.2, 0.6, 0.3], platShift: [0, 0.03, 0.1, 0.16],
  crmSave: [0, 0.05, 0.2, 0.3], crmConv: [0, 0.05, 0.15, 0.25],
  socWalk: [0, 0.02, 0.04, 0.06],
  priceOff: [0, 0.03, 0.06, 0.08], priceCut: [0, 0.02, 0.035, 0.045],
  corpOrders: [0, 2, 4, 7],
  waste: [0.07, 0.064, 0.056, 0.049],
  buy: [1, 0.996, 0.987, 0.98],
  power: [1, 0.975, 0.96, 0.945] /* v0.20 爐火唔再自動控制，慳少咗 */,
  trainWeeks: [6, 5, 3.5, 2.5],
  rotaCover: [1, 1, 1.012, 1.02],
  /* 冇人工審核時 AI 出錯（每週機率、損失） */
  aiErr: { kds: [0, 0, 0.08, 0.3], svc: [0, 0, 0.04, 0.08], ord: [0, 0, 0.12, 0.25], stock: [0, 0, 0.06, 0.14], soc: [0, 0, 0.1, 0.12], msg: [0, 0, 0.08, 0.15], own: [0, 0, 0.08, 0.12], price: [0, 0, 0.05, 0.1], crm: [0, 0, 0.04, 0.08], corp: [0, 0, 0.05, 0.1] },
  aiErrCost: { kds: 500, svc: 800, ord: 600, stock: 2500, soc: 1800, msg: 800, own: 700, price: 1500, crm: 600, corp: 2000 },
  aiErrExp: { kds: 1.5, svc: 1, ord: 2.5, stock: 0.5, soc: 1.5, msg: 1.5, own: 1.5, price: 1, crm: 1, corp: 1 },
  reviewH: { kds: 0.5, svc: 0.5, ord: 0, stock: 1, soc: 1, msg: 2, own: 2, price: 0.5, crm: 0.5, corp: 0.5 } /* ord 審核喺落單時計 */
};

/* v0.17 落雨：邊日落、幾點落到幾點，由種子同日子決定（純函數，唔用引擎 rng，次序唔會變）。
   每月有雨日數參考天文台 1991–2020 月平均（≥0.1 毫米，約數）；只計約六成係「明顯影響生意」嘅雨（示範估算）。 */
var RAIN_DAYS = [6, 9, 11, 12, 15, 19, 18, 17, 15, 8, 6, 5];
function rainOf(seed, day) {
  var mo = +isoOf(day).slice(5, 7), p = RAIN_DAYS[mo - 1] / 30 * 0.6;
  if (RS(seed * 7 + 3, day) >= p) return null;
  var from = 6 + Math.floor(RS(seed * 7 + 5, day) * 15 * 2) / 2, dur = 1.5 + Math.floor(RS(seed * 7 + 9, day) * 10) / 2;
  return { from: from, to: Math.min(24, from + dur), heavy: RS(seed * 7 + 11, day) > 0.72 };
}
/* 時段同雨重疊幾多（0–1），大雨當 1.4 倍 */
function rainOverlap(rn, a, b) { if (!rn) return 0; var o = Math.max(0, Math.min(b, rn.to) - Math.max(a, rn.from)) / Math.max(0.5, b - a); return Math.min(1, o) * (rn.heavy ? 1.4 : 1); }
function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
function wk(m) { return m * 12 / 52; }
function cloneJ(o) { return JSON.parse(JSON.stringify(o)); }

/* ── 開新店 ── */
/* dig＝開局已經數位化（START_L1 去到 L1）；自己有 aiStart 嘅開局（示範、自訂）唔受影響 */
function newShop(opId, seed, dig) {
  var o = OPENING[opId], base = o.base ? OPENING[o.base] : o;
  var s = {
    v: 1, op: opId, seed: seed || 1, week: 0, day: 0,
    cash: base.cash, purse: 50000, name: o.shopName,
    shop: { seats: base.seats, seatEff: base.seatEff, open: cloneJ(base.open), price: cloneJ(base.price), rent: base.rent, utilBase: base.utilBase, misc: base.misc },
    priceIdx: 1, regs: cloneJ(base.regs), regs0: cloneJ(base.regs), walk: cloneJ(base.walk), take: cloneJ(base.take), platOn: base.platOn,
    qr: 'manual', supplier: 'whole', cnyClose: 1, cnySur: 0, holiday: 'open',
    rep: 62, exp: 72, hyg: 78, demerits: [], suspendLeft: 0, suspensions: 0, closedDays: 0,
    staff: [], nextId: 1, ai: {}, review: {}, pending: [],
    twoDishWeek: base.twoDishWeek || 0, twoDish: false,
    policy: { autoHire: true, replace: true },
    loan: 0, hist: [], months: {}, log: [], events: [], cf: true, bankrupt: false
  };
  DEPTS.forEach(function (d) { s.ai[d.id] = { lv: 0, prev: 0, since: -99 }; s.review[d.id] = true; });
  base.staff.forEach(function (p, i) {
    if (o.keepStaff && o.keepStaff.indexOf(p.name) < 0) return;
    hireInto(s, p, true);
  });
  assignRest(s);
  /* 員工關係（開局設定，用名對返 id） */
  s.rel = [];
  (base.rel || []).forEach(function (x) {
    var a = s.staff.filter(function (p) { return p.name === x[0]; })[0], b = s.staff.filter(function (p) { return p.name === x[1]; })[0];
    if (a && b) s.rel.push({ a: a.id, b: b.id, t: x[2], why: x[3] || '', days: 0 });
  });
  if (o.aiStart) {
    for (var id in o.aiStart) { s.ai[id] = { lv: o.aiStart[id], prev: o.aiStart[id], since: -99, tw: 0 }; } /* tw：開局當啱啱調校過，唔好一開波就跌 40%（aiDrift） */
  } else if (dig) {
    s.dig = 1; START_L1.forEach(function (id) { s.ai[id] = { lv: 1, prev: 1, since: -99, tw: 0 }; });
  }
  ensureSpace(s);
  return s;
}
/* 休息日：放喺星期一至四（淡），同一崗位同一更嘅人錯開 */
function assignRest(s) {
  var closed = []; s.shop.open.days.forEach(function (v, i) { if (!v) closed.push(i); });
  var used = {};
  s.staff.forEach(function (p) {
    if (closed.length && (p.days >= 7 - closed.length || p.role === 'owner')) { p.rest = closed[0]; return; }
    if (p.sched) return; /* 自己排咗班就唔郁 */
    var key = (CAN_DO[p.role] || []).join('') + (p.from < 11 ? 'e' : 'l'), best = 0, bc = 99;
    var cand = p.role === 'owner' ? [6, 0, 1, 2, 3] : [0, 1, 2, 3, 4];
    cand.forEach(function (d) { var c = (used[key + d] || 0) * 10 + (used['all' + d] || 0); if (c < bc) { bc = c; best = d; } });
    p.rest = best; used[key + best] = (used[key + best] || 0) + 1; used['all' + best] = (used['all' + best] || 0) + 1;
    if (p.days <= 5) p.rest2 = (best + 3) % 7;
  });
}
function hireInto(s, p, initial) {
  var x = cloneJ(p);
  x.id = s.nextId++;
  x.morale = x.morale || 70;
  x.weeksIn = initial ? 60 : 0;
  x.rest = (x.id * 3) % 7; /* 休息日分散 */
  var closed = []; s.shop.open.days.forEach(function (v, i) { if (!v) closed.push(i); });
  if (closed.length && x.days >= 7 - closed.length) x.rest = closed[0]; /* 舖頭有休息日，就跟舖頭放 */
  if (x.role === 'owner' && closed.length) x.rest = closed[0];
  if (x.days === 5) x.rest2 = (x.rest + 3) % 7;
  x.owed = 0; x.al = 0; x.quit = 0;
  if (!initial) x.reveal = 2 + (x.id * 5) % 5; /* 新人做兩至六週先知全部特質 */
  s.staff.push(x);
  return x;
}

/* ── AI 等級（有磨合期） ── */
function lvOf(s, id) { var a = s.ai[id]; return a ? a.lv : 0; }
/* 效果值：由舊級過渡到新級。上線頭 4 週效率由一半升到足額 */
function fxv(s, id, arr) {
  var a = s.ai[id]; if (!a) return arr[0];
  var ago = s.week - a.since, ramp = ago >= 4 ? 1 : clamp(0.5 + ago * 0.125, 0.5, 1);
  if (s.aiOutage && s.aiOutage[id] > 0) return arr[0];
  var v = arr[a.prev] + (arr[a.lv] - arr[a.prev]) * ramp, q = aiQual(s, id);
  return q === 1 ? v : arr[0] + (v - arr[0]) * q;
}
/* v0.14 AI 維護、v0.16 AI 模型：效果打折。冇設定（沙盒、平衡測試）＝唔打折。全部示範估算。
   維護：上線 8 週之後，冇人理每週跌 1.5%（最多 40%）；員工兼顧每週跌 0.5%（最多 15%，老闆每個崗位每週多 15 分鐘）；外判維護唔會跌。
   模型：商用雲端照價；平價模型月費約 45%、準確度約 93%、出錯 ×1.3；自建開源月費約 15%（另加電費）、準確度約 90%、出錯 ×1.5。只計有 AI 嘅級（L1 普通工具唔受影響）。 */
var AI_MAINT = { none: { rate: 0.015, cap: 0.4 }, staff: { rate: 0.005, cap: 0.15 }, vendor: { rate: 0, cap: 0 } };
var AI_MODEL = { cloud: { fee: 1, q: 1, err: 1 }, cheap: { fee: 0.45, q: 0.93, err: 1.3 }, self: { fee: 0.15, q: 0.9, err: 1.5 } };
function isAiLv(id, lv) { var d = DEPT[id]; return !!(d && lv > 0 && d.levels[lv - 1] && d.levels[lv - 1].ai); }
function aiDrift(s, id) {
  var M = s.aiMaint && AI_MAINT[s.aiMaint], a = s.ai[id]; if (!M || !M.rate || !a || !a.lv) return 0;
  var w = s.week - Math.max(a.since, a.tw != null ? a.tw : -99) - 8;
  return w > 0 ? Math.min(M.cap, w * M.rate) : 0;
}
function aiQual(s, id) {
  if (!s.aiMaint && !s.aiModel) return 1;
  var a = s.ai[id], q = 1 - aiDrift(s, id), md = s.aiModel && AI_MODEL[s.aiModel];
  if (md && a && isAiLv(id, a.lv)) q *= md.q;
  return q;
}
function aiCount(s) { return DEPTS.filter(function (d) { return lvOf(s, d.id) > 0; }).length; }
function aiFeeWeek(s) {
  var f = 0, md = s.aiModel && AI_MODEL[s.aiModel], n = 0, extra = 0;
  DEPTS.forEach(function (d) { var l = lvOf(s, d.id); if (l > 0) { n++; f += d.levels[l - 1].fee * (md && d.levels[l - 1].ai ? md.fee : 1); } });
  if (n && s.aiMaint === 'vendor') extra += 800 + 150 * n; /* 外判維護：$800／月起（hoslab 服務價），每多一個崗位 +$150（示範估算） */
  if (n && s.aiModel === 'self') extra += 350; /* 自建：機器電費每月約 $350（示範估算） */
  return wk(f) * TUNE.aiFee * (s.aiFeeMult || 1) + wk(extra);
}
/* 部署（可以直接跳級）；降級即刻減月費，效果幾週內退返 */
function deployAI(s, id, to) {
  var a = s.ai[id], from = a.lv;
  if (to === from) return { ok: false, why: '已經係呢一級' };
  if (to > from) {
    var cost = deployCost(id, from, to);
    if (s.cash < cost) return { ok: false, why: '現金唔夠：要 $' + cost + '，得 $' + Math.round(s.cash) };
    s.pending = s.pending.filter(function (p) { return p.id !== id; });
    s.pending.push({ id: id, to: to, ready: s.week + deployWeeks(id, from, to), cost: cost });
    oneOff(s, -cost, 'AI 建置：' + DEPT[id].name + ' L' + to, 'ai');
    return { ok: true, weeks: deployWeeks(id, from, to), cost: cost };
  }
  s.pending = s.pending.filter(function (p) { return p.id !== id; });
  s.ai[id] = { lv: to, prev: a.lv, since: s.week };
  return { ok: true, weeks: 0, cost: 0 };
}
/* 部署到期：週尾檢查，到期就由下一週開始生效 */
function activatePending(s) {
  s.pending = s.pending.filter(function (p) {
    if (p.ready <= s.week) { var a = s.ai[p.id]; s.ai[p.id] = { lv: p.to, prev: a.lv, since: s.week }; s.log.push([s.day, 'AI 上線：' + DEPT[p.id].name + ' L' + p.to]); return false; }
    return true;
  });
}
function cancelDeploy(s, id) { s.pending = s.pending.filter(function (p) { return p.id !== id; }); }

/* 一次性收支：一律經呢度，月結對得上數 */
function oneOff(s, amt, why, cat) {
  s.cash += amt;
  var m = monthOf(s.day); var M = s.months[m] || (s.months[m] = newMonth());
  M.oneOff += amt; M.items.push([why, amt, cat || 'other']);
}
function newMonth() { return { rev: 0, food: 0, plat: 0, pack: 0, wage: 0, mpf: 0, rent: 0, util: 0, misc: 0, aifee: 0, aierr: 0, oneOff: 0, other: 0, cust: 0, weeks: 0, items: [], profit: 0, div: 0 }; }

/* ── 員工每日可用分鐘 ── */
/* 排班：p.sched[dow] ＝ 0（休息）或者 [開工, 收工]；冇設定就用 p.from／p.to 同休息日 */
function shiftOf(p, dow) {
  if (p.sched) { var x = p.sched[dow]; return x ? x : null; }
  return staffWorks(p, dow) ? [p.from, p.to] : null;
}
function weekHours(p, openDays) {
  var h = 0, n = 0; for (var d = 0; d < 7; d++) { var x = shiftOf(p, d); if (x) { h += x[1] - x[0]; n++; } }
  return openDays != null && n > openDays ? h * openDays / n : h;
}
function staffWorks(p, dow) {
  if (p.sched) return !!p.sched[dow];
  if (p.days >= 7) return true;
  if (dow === p.rest) return false;
  if (p.days <= 5 && dow === p.rest2) return false;
  return true;
}
/* 每人做得嘅工序（崗位＋跨崗培訓學識嘅）同效率 */
function canOf(p) { var c = CAN_DO[p.role] || []; return p.extra && p.extra.length ? c.concat(p.extra.filter(function (x) { return c.indexOf(x) < 0; })) : c; }
function effOf(p) { var e = {}, b = CAN_EFF[p.role] || {}; for (var k in b) e[k] = b[k]; if (p.extraEff) for (var k2 in p.extraEff) e[k2] = p.extraEff[k2]; return e; }
function overlapH(a1, a2, b1, b2) { return Math.max(0, Math.min(a2, b2) - Math.max(a1, b1)); }
function staffEff(s, p) {
  var ramp = 1;
  if (p.weeksIn < 60) { var tw = fxv(s, 'train', FX.trainWeeks); ramp = clamp(0.55 + 0.45 * p.weeksIn / tw, 0.55, 1); }
  return p.skill * (0.85 + 0.15 * p.morale / 100) * ramp;
}

/* 水位分配：每個人嘅分鐘分去佢做得嘅工序，令最緊嗰樣最鬆 */
function allocate(workers, need) {
  var got = { K: 0, B: 0, F: 0, D: 0 }, CH = 12;
  for (var c = 0; c < CH; c++) {
    for (var i = 0; i < workers.length; i++) {
      var w = workers[i], best = null, br = -1;
      for (var j = 0; j < w.can.length; j++) {
        var t = w.can[j]; if (need[t] <= 0) continue;
        var r = need[t] / (got[t] + 1e-6);
        if (r > br) { br = r; best = t; }
      }
      if (best) got[best] += w.min / CH * (w.eff && w.eff[best] != null ? w.eff[best] : 1);
    }
  }
  return got;
}
function softServe(u, pat) { var x = u / pat; return 1 / Math.pow(1 + Math.pow(x, 6), 1 / 6); }

/* 玩家請咗嘅人：下星期一開工（v0.19；以前週尾先入職，會遲多一個星期） */
function hireStart(s) {
  if (!s.hireQ) return;
  var n = 0;
  s.hireQ = s.hireQ.filter(function (h) {
    if (!h.cv || h.at > s.week) return true;
    var nh = hireInto(s, { name: h.cv.name, role: h.role, wage: h.wage, hourly: h.hourly, from: h.from, to: h.to, days: h.days, skill: h.cv.skill, trait: h.cv.trait }, false);
    s.log.push([s.day, nh.name + ' 返工（' + ROLES[nh.role].name + '）']); n++;
    return false;
  });
  if (n) assignRest(s);
}
/* ── 一週 ── */
function shopStep(s) {
  var rng = makeRng((s.seed * 7919 + s.week * 104729) >>> 0);
  var o = OPENING[s.op];
  activatePending(s); hireStart(s);
  if (s.aiOutage) for (var k in s.aiOutage) if (s.aiOutage[k] > 0) s.aiOutage[k]--;
  if (s.aiMaint === 'vendor') for (var tk in s.ai) if (s.ai[tk].lv) s.ai[tk].tw = s.week; /* 外判維護：每週調校 */
  if (s.twoDishWeek && s.week >= s.twoDishWeek && !s.twoDish) { s.twoDish = true; s.events.push([s.day, 'twoDish']); s.log.push([s.day, '商場另一邊開咗間兩餸飯']); }

  var r = {
    week: s.week, day0: s.day, rev: 0, revDine: 0, revTake: 0, revCorp: 0, food: 0, plat: 0, pack: 0, wage: 0, mpf: 0, rent: wk(s.shop.rent), util: 0, misc: wk(s.shop.misc + (s.insM || 0)) /* v0.16 公眾責任保險保費 */ + smWeekly(s) /* v0.18 智能設備月費 */,
    aifee: aiFeeWeek(s), aierr: 0, cust: 0, dine: 0, take: 0, lost: 0, demand: 0, slot: {}, bottle: {}, uMax: 0, wait: 0,
    needMin: { K: 0, B: 0, F: 0, D: 0 }, adminH: 0, ownerH: 0, otH: 0, errs: 0, segServed: {}, segLost: {}, regsLost: 0, regsSaved: 0, regsNew: 0,
    platOrders: 0, ownOrders: 0, corpOrders: 0, closed: 0, notes: [], days: []
  };
  SLOTS.forEach(function (sl) { r.slot[sl.id] = { d: 0, s: 0, u: 0, n: 0, rev: 0 }; });
  r.items = {}; r.segRev = {}; SEGS.forEach(function (g) { r.segServed[g.id] = 0; r.segLost[g.id] = 0; r.segRev[g.id] = 0; });

  /* AI 等級值 */
  var L = {}; DEPTS.forEach(function (d) { L[d.id] = lvOf(s, d.id); });
  var qrOn = L.ord >= 2 && s.qr !== 'manual';
  var voice = L.ord >= 3;
  var walkMult = 0.55 + 0.9 * s.rep / 100;
  var SM = segMods(s); r.segMods = SM;
  var platShift = fxv(s, 'own', FX.platShift);
  var ownMult = fxv(s, 'own', FX.ownMult);
  var ownHandle = fxv(s, 'own', FX.ownHandle) * fxv(s, 'msg', FX.msgOwnMult);
  var kEff = fxv(s, 'kds', FX.kEff);
  var offB = fxv(s, 'price', FX.priceOff), offCut = fxv(s, 'price', FX.priceCut);
  var cover = fxv(s, 'rota', FX.rotaCover);
  var nStaff = s.staff.length;

  /* 行政工時（每週） */
  var custGuess = s.hist.length ? s.hist[s.hist.length - 1].cust : 2000;
  var admin = {
    stock: (3 + custGuess * 0.0012) * fxv(s, 'stock', FX.adminMult) + SUPPLIER[s.supplier].ownerH,
    acct: (2 + custGuess * 0.0006) * fxv(s, 'acct', FX.adminMult),
    rota: (0.5 + 0.3 * nStaff) * fxv(s, 'rota', FX.adminMult),
    hyg: 3 * fxv(s, 'hyg', FX.adminMult),
    msg: 2 * fxv(s, 'msg', FX.adminMult),
    soc: L.soc >= 1 ? 3 * [1, 1, 0.4, 0.25][L.soc] : 0,
    corp: L.corp >= 1 ? [0, 2, 1, 0.6][L.corp] : 0,
    buy: 1.5 * [1, 1, 0.4, 0.2][L.buy],
    crm: L.crm >= 1 ? [0, 1, 0.5, 0.3][L.crm] : 0,
    post: PROMOS.reduce(function (a, p) { return a + (promoOn(s, p.id) ? p.ownerH * (p.post && L.soc >= 2 ? 0.3 : 1) : 0); }, 0),
    chat: s.adminExtra || 0, /* 老闆同熟客傾偈 */
    maint: s.aiMaint === 'staff' ? Math.min(3, 0.25 * aiCount(s)) : 0, /* v0.14 員工兼顧 AI 維護：每個崗位每週約 15 分鐘 */
    selfhost: s.aiModel === 'self' && aiCount(s) ? 1.5 : 0 /* v0.16 自建模型要人睇住部機 */
  };
  s.adminExtra = 0;
  /* 冇審核就慳咗覆核時間；有審核要加返 */
  for (var rid in FX.reviewH) if (L[rid] >= 2 && s.review[rid]) admin[rid] = (admin[rid] || 0) + FX.reviewH[rid] * (L[rid] - 1) * 0.5;
  var adminH = 0; for (var ak in admin) adminH += admin[ak];
  r.admin = admin; r.adminH = adminH;
  /* 行政由老闆做；有部長就分走衛生同排更 */
  var owner = s.staff.filter(function (p) { return p.role === 'owner'; })[0];
  var capt = s.staff.filter(function (p) { return p.role === 'captain'; });
  var ownerAdmin = adminH - (capt.length ? (admin.hyg + admin.rota) : 0);
  var captAdmin = capt.length ? (admin.hyg + admin.rota) / capt.length : 0;

  /* 熟客「老樣」同體驗加減 */
  /* 打風：六至十月每週約 5% 機會有一日停業 */
  var mo0 = +isoOf(s.day).slice(5, 7);
  if (mo0 >= 6 && mo0 <= 10 && rng() < 0.05) { s.typhoonDay = s.day + Math.floor(rng() * 7); r.notes.push('八號風球'); }
  var corpPerDay = fxv(s, 'corp', FX.corpOrders) / 5;
  s.staff.forEach(function (p) { p._h = 0; p._d = 0; p._long = 0; });
  (s.rel || []).forEach(function (x) { x.days = 0; });
  var byId = {}; s.staff.forEach(function (p) { byId[p.id] = p; });

  ensureSpace(s);
  if (s.shop.layoutNext) { s.shop.layout = s.shop.layoutNext; s.shop.seats = layoutSeats(s.shop.layout); delete s.shop.layoutNext; } /* 改擺位：今週起生效 */
  if (s.shop.kitNext) { s.shop.kit = s.shop.kitNext; delete s.shop.kitNext; }
  if (s.shop.eqNext) { s.shop.eq = s.shop.eqNext; delete s.shop.eqNext; }
  var SP = spaceFx(s); r.trust = SP.trust; /* 廚房、設備、打包位 */
  var SMF = smFx(s); /* v0.18 智能設備：冇裝就全部係 1 */
  /* 替更：上星期嘅走咗；今星期嘅（tempsNext）加入，只返指定嗰日 */
  s.staff = s.staff.filter(function (p) { return !p.temp; });
  (s.tempsNext || []).forEach(function (t) {
    var sched = [0, 0, 0, 0, 0, 0, 0]; sched[t.dow] = [t.from, t.to];
    s.staff.push({ id: s.nextId++, name: '替更・' + NAME_POOL[(s.nextId * 7) % NAME_POOL.length], role: TEMP_ROLE[t.area] || 'floor', hourly: t.rate, skill: 0.8, morale: 70, weeksIn: 60, temp: true, sched: sched, from: t.from, to: t.to, days: 1, rest: (t.dow + 1) % 7, trait: ['替更'], owed: 0, al: 0, quit: 0, _h: 0, _d: 0, _long: 0 });
  });
  r.temps = (s.tempsNext || []).length; delete s.tempsNext;
  var seffW = layoutEff(s), aisleF = (AISLES[s.shop.layout.aisle] || AISLES.std).floor; /* 座位同空間安排 */
  r.seats = s.shop.seats; r.seatEff = seffW;
  for (var dd = 0; dd < 7; dd++) {
    var day = s.day + dd, dow = dowOf(day), hol = holidayOf(day), iso = isoOf(day);
    var yr = +iso.slice(0, 4), cnyIso = CNY_DAY[yr], cnyOff = cnyIso ? daysBetweenIso(cnyIso, iso) : 99;
    var isCny = cnyOff >= 0 && cnyOff <= 2;
    var openToday = !!s.shop.open.days[dow] || (hol && s.shop.open.days[dow]);
    if (isCny && cnyOff < s.cnyClose) openToday = false;
    if (s.suspendLeft > 0) { openToday = false; s.suspendLeft--; r.notes.push('停牌'); }
    var why = '';
    if (!s.shop.open.days[dow]) why = '休息日';
    if (isCny && cnyOff < s.cnyClose) why = '農曆新年休息';
    if (s.typhoonDay === day) { openToday = false; why = '八號風球'; }
    if (r.notes.indexOf('停牌') >= 0 && !openToday && !why) why = '停牌';
    /* 逐日紀錄：遊戲用嚟一日一日播 */
    var rec = { day: day, iso: iso, dow: dow, hol: hol ? hol[0] : null, open: openToday, why: why, rev: 0, dine: 0, take: 0, lost: 0, slot: {}, on: [], cny: isCny };
    var rainD = s.rainOn ? rainOf(s.wSeed || s.seed, day) : null; if (rainD) rec.rain = rainD; /* v0.17：冇 s.rainOn＝唔落雨（沙盒、平衡測試） */
    r.days.push(rec);
    if (!openToday) { r.closed++; continue; }
    var rev0 = r.revDine + r.revTake + r.revCorp, dine0 = r.dine, take0 = r.take, lost0 = r.lost;
    var weekendish = dow >= 5 || !!hol;
    /* 員工當日 */
    var statH = hol && (hol[1] || yr >= 2028);
    var present = s.staff.filter(function (p) {
      if (p.quit && p.quit <= day) return false;
      if (!staffWorks(p, dow)) return false;
      if (p.role !== 'owner') {
        if (statH) p.owed = (p.owed || 0) + 1;            /* 法定假日返工：之後要補假 */
        else if (dow === 1 && p.owed > 0) { p.owed--; return false; } /* 星期二補假 */
        p.al = (p.al || 0) + 7 / 312;                      /* 有薪年假（最少 7 日） */
        if (dow === 2 && p.al >= 1) { p.al -= 1; return false; }
        if (rng() < 0.012) { r.sick = (r.sick || 0) + 1; return false; } /* 病假 */
      }
      return true;
    });
    var ownerToday = owner && present.indexOf(owner) >= 0;
    /* 今日每人嘅更、工時；關係（同更三個鐘以上先計） */
    var shiftT = {}, relMod = {};
    present.forEach(function (p) { var x = shiftOf(p, dow) || [p.from, p.to]; shiftT[p.id] = x; var hh = x[1] - x[0]; p._h += hh; p._d++; if (hh > 10) p._long++; });
    (s.rel || []).forEach(function (x) {
      var a = shiftT[x.a], b = shiftT[x.b]; if (!a || !b || overlapH(a[0], a[1], b[0], b[1]) < 3) return;
      x.days++;
      var e = x.t === 'friend' ? 0.04 : x.t === 'feud' ? -0.06 : 0.02;
      relMod[x.a] = (relMod[x.a] || 0) + e; relMod[x.b] = (relMod[x.b] || 0) + e;
    });
    rec.need = {}; rec.sh = shiftT;
    var opH = s.shop.open.to - s.shop.open.from;
    /* 季節 */
    var mo = +iso.slice(5, 7);
    var summer = (mo === 7 || mo === 8);
    var tyMult = 1;
    var north = weekendish ? (hol ? 0.8 : 0.9) : 1; /* 長週末北上 */

    for (var si = 0; si < SLOTS.length; si++) {
      var sl = SLOTS[si];
      var from = Math.max(sl.from, s.shop.open.from), to = Math.min(sl.to, s.shop.open.to);
      var hrs = to - from; if (hrs < 1) continue; /* 唔夠一個鐘嘅時段當冇開 */
      var frac = hrs / (sl.to - sl.from);
      /* 需求；落雨：散客少 18%、熟客少 6%（按時段同雨重疊比例，示範估算） */
      var segD = {}, dSum = 0, rf = rainOverlap(rainD, from, to), rainR = 1 - 0.06 * rf, rainW = 1 - 0.18 * rf;
      for (var gi = 0; gi < SEGS.length; gi++) {
        var g = SEGS[gi], mix = g.mix[sl.id]; if (!mix) { segD[g.id] = 0; continue; }
        var fwd = 7 / (5 + 2 * g.we), dayF = weekendish ? g.we * fwd : fwd;
        if (g.id === 'fam' || g.id === 'off') dayF *= north;
        if (g.id === 'stu' && summer) dayF *= 0.55;
        if (isCny) dayF *= (g.id === 'fam' ? 1.3 : 0.6);
        var gm = SM[g.id], gs = (SM.slot[sl.id] || {})[g.id] || SLOT_ONE;
        if (g.id === 'tour' && hol) dayF *= 1.2; /* 長假期遊客多啲 */
        var reg = s.regs[g.id] * g.visits / 7 * dayF * mix * gm.freq * gs.freq;
        var pf = Math.pow(s.priceIdx, -g.elast);
        var wb = walkMult;
        if (s.twoDish && (sl.id === 'lu' || sl.id === 'din') && g.id !== 'fam' && g.id !== 'stu' && g.id !== 'tour') wb *= 0.86;
        var walk = (s.walk[g.id] * gm.walk + gm.add) * dayF * mix * wb * pf * gs.walk * (SP.walk[g.id] || 1);
        var dmd = (reg * rainR + walk * rainW) * frac * (1 + (rng() - 0.5) * 0.16) * tyMult;
        if (sl.id === 'tea' || sl.id === 'din') dmd *= 1 + offB;
        segD[g.id] = dmd; dSum += dmd;
      }
      /* 外賣 */
      var tShare = { bf: 0.05, lu: 0.55, tea: 0.12, din: 0.28 }[sl.id];
      var hasDin = s.shop.open.to > 18;
      if (!hasDin) tShare = { bf: 0.08, lu: 0.7, tea: 0.22, din: 0 }[sl.id];
      var takeDay = weekendish ? 0.8 : 1.05;
      var platO = s.platOn ? s.take.plat * tShare * takeDay * walkMult * (1 - platShift) * (s.twoDish ? 0.92 : 1) : 0;
      var ownO = s.take.own * tShare * takeDay * ownMult * (0.8 + 0.4 * s.rep / 100) + (s.platOn ? s.take.plat * tShare * takeDay * platShift * 0.8 : 0);
      platO *= SP.take; ownO *= SP.take; /* 打包位：車手唔使等，外賣多啲 */
      if (rf) { platO *= 1 + 0.22 * rf; ownO *= 1 + 0.15 * rf; } /* 落雨外賣多（示範估算） */
      if (!s.platOn) ownO += s.take.plat * tShare * 0.25 * ownMult;
      var corpO = (sl.id === 'bf' && !weekendish) ? corpPerDay : 0;
      /* 每位客要嘅分鐘 */
      var qrShare = 0, ordMin, errRate;
      if (voice) { ordMin = FX.ordMin[3] + (s.review.ord ? FX.ordReviewMin : 0); errRate = s.review.ord ? FX.ordVoiceErrRev : FX.ordErr[3]; }
      else { ordMin = fxv(s, 'ord', FX.ordMin); errRate = fxv(s, 'ord', FX.ordErr); }
      if (qrOn && !voice) {
        var qs = 0; for (var gq = 0; gq < SEGS.length; gq++) qs += segD[SEGS[gq].id] * (s.qr === 'forced' ? 1 : SEGS[gq].qr);
        qrShare = dSum > 0 ? qs / dSum : 0;
        ordMin = qrShare * FX.ordQrMin + (1 - qrShare) * ordMin;
        errRate = qrShare * FX.ordQrErr + (1 - qrShare) * errRate;
      }
      var takeO = platO + ownO;
      var need = {
        K: ((dSum + takeO) * sl.kMin * (SM.kMin[sl.id] || 1) + corpO * 70) / (kEff * SP.k),
        B: (dSum + takeO * 0.7) * sl.bMin * 0.72,
        F: dSum * (ordMin + 0.85 + 0.3) + (platO * 1.0 + ownO * (1.0 + ownHandle)) * SP.packF + corpO * 20,
        D: (dSum * 0.8 + takeO * 0.15) / SP.d
      };
      /* 訊息同電話打斷（分攤喺營業時段） */
      need.F += fxv(s, 'msg', FX.msgMin) * hrs / opH;
      need.F *= aisleF;
      var pk = PEAK[sl.id] * (SM.peak[sl.id] || 1);
      /* 員工分鐘 */
      var workers = [];
      for (var pi = 0; pi < present.length; pi++) {
        var p = present[pi], sh = shiftT[p.id], oh = overlapH(sh[0], sh[1], from, to); if (oh <= 0) continue;
        var m = oh * 60 * staffEff(s, p) * cover * (1 + (relMod[p.id] || 0));
        /* 老闆嘅行政（入貨、做數）喺更以外做：唔扣營業時間產能，但計入老闆工時 */
        if (p.role === 'captain') { var shiftC = Math.max(1, weekHours(p)); m *= clamp(1 - 0.5 * captAdmin / shiftC - 0.15, 0.3, 1); }
        workers.push({ can: canOf(p), min: m, eff: effOf(p) });
      }
      var needPk = { K: need.K * pk, B: need.B * pk, F: need.F * pk, D: need.D * pk };
      rec.need[sl.id] = { K: needPk.K / (hrs * 60), B: needPk.B / (hrs * 60), F: needPk.F / (hrs * 60), D: needPk.D / (hrs * 60), from: from, to: to };
      var got = allocate(workers, needPk);
      var u = 0, bt = 'S';
      for (var ti = 0; ti < 4; ti++) { var t = TASKS[ti]; if (needPk[t] <= 0) continue; var ut = got[t] > 0 ? needPk[t] / got[t] : 9; if (ut > u) { u = ut; bt = t; } }
      var seatCap = s.shop.seats * seffW * hrs * 60 / (sl.dwell * ((sl.id === 'tea' || sl.id === 'din') ? SP.dwellTD : 1));
      var uS = dSum * pk / seatCap; if (uS > u) { u = uS; bt = 'S'; }
      /* 服務 */
      var served = 0, segS = 0, slotRev0 = r.revDine + r.revTake + r.revCorp;
      for (var gs = 0; gs < SEGS.length; gs++) {
        var gg = SEGS[gs], dv = segD[gg.id]; if (!dv) continue;
        var gm2 = SM[gg.id], f = softServe(u, gg.pat * gm2.pat);
        r.segServed[gg.id] += dv * f; r.segLost[gg.id] += dv * (1 - f);
        served += dv * f;
        var gs2 = (SM.slot[sl.id] || {})[gg.id] || SLOT_ONE;
        var price = s.shop.price[sl.id] * gg.spend * gm2.spend * gs2.spend * s.priceIdx * ((sl.id === 'tea' || sl.id === 'din') ? 1 - offCut : 1) * ((sl.id === 'lu' || sl.id === 'din') ? SP.spendLD : 1);
        if (isCny && s.cnySur) price *= 1 + s.cnySur;
        r.revDine += dv * f * price; r.slot[sl.id].rev += dv * f * price; r.segRev[gg.id] += dv * f * price;
        menuSell(s, r, sl.id, gg.id, dv * f, dv * f * price, false);
      }
      var ft = softServe(u, 1.0);
      var platS = platO * ft, ownS = ownO * ft, corpS = corpO * (u > 1.3 ? 0.5 : 1);
      var tp = s.shop.price.lu * 0.95 * s.priceIdx;
      r.revTake += (platS + ownS) * tp;
      menuSell(s, r, sl.id, 'off', platS + ownS, (platS + ownS) * tp, true);
      r.plat += platS * tp * (s.platFee || PLAT_FEE) * TUNE.plat;
      r.pack += (platS + ownS) * PACK_COST;
      r.revCorp += corpS * 650;
      r.platOrders += platS; r.ownOrders += ownS; r.corpOrders += corpS;
      rec.slot[sl.id] = { d: dSum, s: served, u: u, bt: bt, plat: platS, own: ownS, corp: corpS, from: from, to: to, rev: r.revDine + r.revTake + r.revCorp - slotRev0 };
      r.dine += served; r.take += platS + ownS; r.lost += dSum - served + (takeO - platS - ownS);
      r.demand += dSum + takeO;
      r.errs += served * errRate * SMF.err;
      for (var tk = 0; tk < 4; tk++) r.needMin[TASKS[tk]] += need[TASKS[tk]];
      var so = r.slot[sl.id]; so.d += dSum; so.s += served; so.u += u * dSum; so.n += dSum;
      r.bottle[bt] = (r.bottle[bt] || 0) + dSum;
      if (u > r.uMax) r.uMax = u;
      r.wait += Math.min(35, 4 + 30 * Math.pow(Math.max(0, u - 0.7), 1.5)) * dSum; /* 等太耐嘅客會走，唔會無限等 */
      /* 加班：做唔切嗰陣，員工會頂住做（每人最多加 15%） */
      if (u > 1) r.otH += Math.min(0.15, u - 1) * workers.reduce(function (a, w) { return a + w.min; }, 0) / 60;
    }
    rec.rev = r.revDine + r.revTake + r.revCorp - rev0; rec.dine = r.dine - dine0; rec.take = r.take - take0; rec.lost = r.lost - lost0;
    rec.on = present.map(function (p) { return p.id; });
  }
  /* ── 收支 ── */
  r.rev = r.revDine + r.revTake + r.revCorp;
  r.cust = r.dine + r.take;
  /* 食材通脹：統計處 2026 年第二季食肆購貨同比 +2.5%，收益只 +0.4%（遊戲按每年 2.5% 慢慢加） */
  var foodRate = FOOD_BASE * (1 + 0.025 * s.week / 52) * TUNE.food * (1 + fxv(s, 'waste', FX.waste)) * SUPPLIER[s.supplier].mult * fxv(s, 'buy', FX.buy) * SP.food * SMF.food;
  r.food = r.rev * foodRate + r.errs * 18; /* 落錯單要重做 */
  r.foodRate = foodRate;
  menuCost(r, r.food * (r.revDine + r.revTake) / Math.max(1, r.rev));
  var plateExp = smPlate(s, r); /* v0.18 按剩菜改咗做法 */
  s.itemTot = s.itemTot || {}; for (var ik in r.items) { var it = s.itemTot[ik] || (s.itemTot[ik] = { q: 0, rev: 0, food: 0 }); it.q += r.items[ik].q; it.rev += r.items[ik].rev; it.food += r.items[ik].food; }
  var openDays = 7 - r.closed;
  r.util = (wk(s.shop.utilBase) * (0.35 + 0.65 * openDays / 7) + wk(SP.power)) * fxv(s, 'power', FX.power) * SMF.util; /* SP.power：加咗嘅設備每月電費 */
  /* 人工 */
  var wageW = 0, mpfW = 0, ownerH = 0;
  s.staff.forEach(function (p) {
    if (p.quit && p.quit <= s.day) return;
    var pay;
    if (p.hourly) { pay = Math.max(p.hourly, MIN_WAGE) * (p._h || 0); } /* 兼職按實際返工鐘數 */
    else pay = wk(p.wage);
    wageW += pay; mpfW += Math.min(pay * MPF_RATE, wk(MPF_CAP));
    if (p.role === 'owner') ownerH = (p._h || 0) + ownerAdmin;
  });
  /* 加班費（示範估算：按時薪計，八成人有補水） */
  var otPay = r.otH * 0.8 * 95;
  r.wage = wageW + otPay; r.mpf = mpfW; r.ownerH = ownerH + (owner ? r.otH * 0.25 : 0);
  /* AI 出錯（冇審核） */
  var errExp = 0;
  for (var eid in FX.aiErr) {
    var lv = L[eid]; if (lv < 1) continue;
    var pErr = FX.aiErr[eid][lv] * (s.review[eid] ? 0.3 : 1) * (s.aiModel && AI_MODEL[s.aiModel] && isAiLv(eid, lv) ? AI_MODEL[s.aiModel].err : 1);
    if (rng() < pErr) { r.aierr += FX.aiErrCost[eid]; errExp += FX.aiErrExp[eid]; r.notes.push('AI出錯:' + eid); }
  }
  /* ── 體驗分 ── */
  var dTot = Math.max(1, r.demand);
  r.wait = r.wait / Math.max(1, r.dine + r.lost);
  var lostShare = r.lost / dTot;
  var skillK = avgSkill(s, 'cook'), skillB = avgSkill(s, 'bar');
  var exp = 70 - Math.min(25, Math.max(0, r.wait - 9) * 1.2) - lostShare * 35 - (r.errs / Math.max(1, r.dine)) * 150 + (skillK - 1) * 25 + (skillB - 1) * 20 + (s.hyg - 70) * 0.1 - errExp;
  var eldShare = (r.segServed.eld + r.segLost.eld) / dTot;
  if (qrOn && s.qr === 'forced') exp -= 14 * eldShare;
  if (voice) exp += 2; if (L.crm >= 2) exp += 1;
  if (s.priceIdx > 1) exp -= (s.priceIdx - 1) * 40;
  exp += layoutExp(s) + SP.exp + plateExp;
  r.exp = clamp(exp, 0, 100);
  var dineAll = 0; SEGS.forEach(function (g) { dineAll += r.segServed[g.id]; });
  s.tourShare = r.tourShare = dineAll ? r.segServed.tour / dineAll : 0;
  s.exp = r.exp;
  s.rep = clamp(s.rep + (r.exp - s.rep) * 0.1 - (r.closed >= 3 ? 1 : 0), 0, 100);
  r.rep = s.rep;
  /* ── 熟客 ── */
  var save = fxv(s, 'crm', FX.crmSave), conv = fxv(s, 'crm', FX.crmConv) * (s.crmConsent ? 0.7 : 1);
  SEGS.forEach(function (g) {
    if (!g.visits) return; /* 遊客冇熟客 */
    var ch = SM[g.id].churn + 0.004 + Math.max(0, 62 - r.exp) / 40 * 0.02 + Math.max(0, s.priceIdx - 1) * 0.12 * g.elast;
    if (s.twoDish && g.id !== 'fam' && g.id !== 'stu') ch += s.loyalty ? 0.0012 : 0.003;
    if (g.id === 'eld' && qrOn && s.qr === 'forced') ch += 0.012;
    if (g.id === 'eld' && s.masterGone) ch += 0.004;
    ch *= TUNE.churn;
    var lostR = s.regs[g.id] * ch, savedR = lostR * save;
    var walkServed = r.segServed[g.id] * (s.walk[g.id] / Math.max(1, s.walk[g.id] + s.regs[g.id] * g.visits / 7));
    var newR = walkServed * 0.0025 * Math.pow(r.exp / 70, 2) * (1 + conv);
    var cap = s.regs0[g.id] * 1.15 + 3; /* 街坊人數有限 */
    s.regs[g.id] = clamp(s.regs[g.id] - lostR + savedR + newR, 0, cap);
    r.regsLost += lostR - savedR; r.regsSaved += savedR; r.regsNew += newR;
  });
  r.crmCost = r.regsSaved * 15;
  /* ── 衛生同巡查 ── */
  var dishU = (r.bottle.D || 0) / Math.max(1, r.dine), kU = (r.bottle.K || 0) / Math.max(1, r.dine);
  s.hyg = clamp(s.hyg + ((capt.length ? 80 : 74) + SP.hyg - s.hyg) * 0.15 - (r.uMax > 1.3 ? 1.5 : 0) - dishU * 5 - kU * 1.5 + (rng() - 0.5) * 3, 0, 100);
  if (rng() < 0.015) { var spoil = SMF.temp ? 300 : L.hyg >= 2 ? 500 : 3000; r.misc += spoil; r.notes.push('雪櫃故障，損失 $' + spoil + (SMF.temp ? '（溫度探頭即刻響，及時搬咗貨）' : '')); }
  if (smPrivacy(s)) { s.rep = clamp(s.rep - 3, 0, 100); r.misc += 1500; r.notes.push('私隱投訴'); }
  if (s.supplier === 'grey' && rng() < 0.012) { addDemerit(s, 10, '來歷不明凍肉'); s.rep = clamp(s.rep - 12, 0, 100); r.notes.push('平價貨被揭發'); }
  if (rng() < 0.1) {
    var pV = clamp((75 - s.hyg) / 50, 0.03, 0.8) * fxv(s, 'hyg', FX.hygViol);
    if (rng() < pV) addDemerit(s, s.hyg < 35 ? 15 : s.hyg < 50 ? 10 : 5, '食環署巡查');
    r.inspected = true;
  }
  /* ── 員工士氣同離職 ── */
  var over = r.otH / Math.max(1, s.staff.length);
  s.staff.forEach(function (p) {
    if (p.role === 'owner' || p.temp) return;
    p.boost = (p.boost || 0) * 0.92;
    var relB = 0;
    (s.rel || []).forEach(function (x) { if ((x.a === p.id || x.b === p.id) && x.days) relB += x.t === 'feud' ? -2 * x.days : x.t === 'friend' ? 1 * x.days : 0.5 * x.days; });
    var shiftPen = (p._d >= 7 ? 10 : 0) + Math.max(0, (p._h || 0) - 60) * 0.6 + (p._long || 0) * 1.5; /* 冇休息日、每週超過 60 個鐘、一更超過 10 個鐘 */
    p.lastRelB = relB; p.lastShiftPen = shiftPen;
    var target = 70 + p.boost + relB - shiftPen - over * 4 - (s.week < (p.stressUntil || 0) ? 12 : 0) - (p.trait && p.trait.indexOf('怕 AI') >= 0 && (L.ord >= 2 || L.kds >= 2) ? 10 : 0) + (p.role === 'cook' || p.role === 'chef' ? SP.moraleK : 0);
    p.morale = clamp(p.morale + (target - p.morale) * 0.25, 0, 100);
    p.weeksIn++;
    if (p.extraEff) for (var xk in p.extraEff) p.extraEff[xk] = Math.min(0.9, p.extraEff[xk] + 0.04); /* 跨崗做得耐慢慢熟 */
    if (!p.quit) {
      var pq = 0.002 + Math.max(0, 50 - p.morale) / 50 * 0.03;
      if (L.rota >= 3) pq *= 0.85;
      if (p.master && !s.masterRisk) pq *= 0.4; /* 老師傅唔會輕易走 */
      if (p.friendLeft > s.week) pq *= 2.5; /* 好朋友走咗，佢都想走 */
      if (rng() < pq) { p.quit = s.day + 14 + 7; r.notes.push('辭職:' + p.name); s.log.push([s.day, p.name + ' 遞信辭職（兩星期後走）']); }
    }
  });
  /* 關係：師徒（徒弟升技術）、唔夾（記低畀事件）、新關係（一齊做耐咗先出現） */
  var byId2 = {}; s.staff.forEach(function (p) { byId2[p.id] = p; });
  (s.rel || []).forEach(function (x) {
    var A = byId2[x.a], B = byId2[x.b]; if (!A || !B) return;
    if (x.t === 'mentor' && x.days) B.skill = Math.min(1.15, B.skill + 0.003 * x.days);
    if (x.t === 'feud' && x.days >= 3) r.notes.push('不和:' + A.name + ':' + B.name);
  });
  if (s.staff.length > 3 && rng() < 0.12) {
    var pool = s.staff.filter(function (p) { return p.role !== 'owner' && !p.temp && p.weeksIn >= 4; });
    var A2 = pool[Math.floor(rng() * pool.length)], B2 = pool[Math.floor(rng() * pool.length)];
    if (A2 && B2 && A2 !== B2 && !(s.rel || []).some(function (x) { return (x.a === A2.id && x.b === B2.id) || (x.a === B2.id && x.b === A2.id); })) {
      var hot = /脾氣差|易嬲|惡|硬頸/.test((A2.trait || []).concat(B2.trait || []).join(''));
      var t = rng() < (hot ? 0.55 : 0.25) ? 'feud' : 'friend';
      s.rel = s.rel || []; s.rel.push({ a: A2.id, b: B2.id, t: t, why: t === 'feud' ? '做嘢手勢唔同，成日嗌交' : '一齊返工耐咗，傾得埋', days: 0, since: s.week });
      r.notes.push('新關係:' + A2.name + ':' + B2.name + ':' + t);
    }
  }
  /* 走咗嘅人：移除，必要時補人（請人要等兩星期） */
  var gone = s.staff.filter(function (p) { return p.quit && p.quit <= s.day + 7; });
  gone.forEach(function (p) {
    if (p.master) { s.masterGone = true; s.rep = clamp(s.rep - 5, 0, 100); }
    (s.rel || []).forEach(function (x) {
      var other = x.a === p.id ? byId2[x.b] : x.b === p.id ? byId2[x.a] : null; if (!other) return;
      if (x.t === 'friend') { other.morale = Math.max(0, other.morale - 20); other.friendLeft = s.week + 6; r.notes.push('朋友走:' + other.name + ':' + p.name); }
      if (x.t === 'mentor' && x.a === p.id) { other.morale = Math.max(0, other.morale - 12); r.notes.push('師傅走:' + other.name + ':' + p.name); }
      if (x.t === 'feud') other.morale = Math.min(100, other.morale + 8);
    });
    var skip = s.policy.noReplaceRoles && s.policy.noReplaceRoles.indexOf(p.role) >= 0 && s.staff.length - 1 > (s.policy.minStaff || 0);
    if (s.policy.replace && p.role !== 'owner' && !skip) s.hireQ = (s.hireQ || []).concat([{ role: p.role, wage: p.wage, hourly: p.hourly, from: p.from, to: p.to, days: p.days, at: s.week + 2 }]);
  });
  s.staff = s.staff.filter(function (p) { return !(p.quit && p.quit <= s.day + 7); });
  s.rel = (s.rel || []).filter(function (x) { return s.staff.some(function (p) { return p.id === x.a; }) && s.staff.some(function (p) { return p.id === x.b; }); });
  if (s.hireQ) s.hireQ = s.hireQ.filter(function (h) {
    if (h.cv || h.at > s.week) return true; /* 玩家請嘅人喺週頭入職（hireStart） */
    var nh = hireInto(s, { name: newName(s, rng), role: h.role, wage: h.wage, hourly: h.hourly, from: h.from, to: h.to, days: h.days, skill: 0.8 + rng() * 0.2, trait: [['手快', '穩陣', '口甜', '細心'][Math.floor(rng() * 4)], ['易遲到', '慢手', '想轉行', '怕 AI'][Math.floor(rng() * 4)]] }, false);
    s.log.push([s.day, nh.name + ' 返工（' + ROLES[nh.role].name + '）']);
    assignRest(s);
    return false;
  });
  /* ── 現金 ── */
  var cost = r.food + r.plat + r.pack + r.wage + r.mpf + r.rent + r.util + r.misc + r.aifee + r.aierr + r.crmCost;
  if (s.loan > 0) { r.interest = s.loan * (s.loanHi ? 0.15 : 0.08) / 52; cost += r.interest; }
  r.cost = cost; r.profit = r.rev - cost;
  s.cash += r.profit;
  /* 月帳 */
  var mth = monthOf(s.day + 3), M = s.months[mth] || (s.months[mth] = newMonth());
  ['rev', 'food', 'plat', 'pack', 'wage', 'mpf', 'rent', 'util', 'misc', 'aifee', 'aierr'].forEach(function (k) { M[k] += r[k]; });
  M.other += r.crmCost + (r.interest || 0); M.cust += r.cust; M.weeks++;
  M.profit += r.profit;
  r.cash = s.cash; r.month = mth;
  if (s.cash < -200000) s.bankrupt = true;
  s.hist.push(slimR(r));
  s.week++; s.day += 7;
  activatePending(s);
  /* 月尾：一半利潤分紅入小金庫（蝕錢唔分、要留兩個月租做週轉） */
  var nm = monthOf(s.day + 3);
  if (nm !== mth) closeMonth(s, mth);
  return r;
}
function slimR(r) {
  var o = {}; for (var k in r) if (k !== 'admin' && k !== 'notes' && k !== 'days' && k !== 'segMods') o[k] = r[k];
  o.notes = r.notes.slice(0, 6); o.admin = r.admin; return o;
}
function closeMonth(s, m) {
  var M = s.months[m]; if (!M) return;
  var p = M.profit + M.oneOff;
  if (p > 0 && s.cash > s.shop.rent * 2) { var d = Math.min(p * 0.5, s.cash - s.shop.rent * 2); M.div = d; s.cash -= d; s.purse += d; }
}
function avgSkill(s, role) {
  var a = s.staff.filter(function (p) { return p.role === role || (role === 'bar' && p.role === 'owner' && s.op === 'A'); });
  if (!a.length) return 1;
  return a.reduce(function (x, p) { return x + p.skill; }, 0) / a.length;
}
function addDemerit(s, pts, why) {
  s.demerits.push({ week: s.week, pts: pts, why: why });
  s.demerits = s.demerits.filter(function (d) { return d.week > s.week - 52; });
  var sum = s.demerits.reduce(function (a, d) { return a + d.pts; }, 0);
  s.log.push([s.day, '違例記分 ' + pts + ' 分（' + why + '），12 個月累計 ' + sum + ' 分']);
  if (sum >= 15) {
    s.suspensions++;
    s.suspendLeft = s.suspensions >= 3 ? 999 : s.suspensions === 2 ? 14 : 7;
    s.demerits = [];
    s.log.push([s.day, s.suspensions >= 3 ? '牌照被取消' : '牌照暫時吊銷 ' + s.suspendLeft + ' 日']);
  }
}
var NAME_POOL = ['阿明', '阿傑', '阿婷', '阿 Kit', '阿慧', '阿華', '阿 Man', '阿琪', '阿成', '阿麗', '阿 Ray', '阿芳', '阿 Ling', '阿偉', '阿欣'];
function newName(s, rng) { return NAME_POOL[Math.floor(rng() * NAME_POOL.length)] + (s.nextId % 10); }

/* ── AI 帳單：同一週冇 AI（或者冇某組 AI）會點 ── */
function stepWithLedger(s) {
  if (!s.cf) return { r: shopStep(s) };
  var base = cloneJ(s); base.cf = false;
  var noAll = cloneJ(base), noTime = cloneJ(base), noEarn = cloneJ(base), noCut = cloneJ(base);
  function strip(x, kind) { DEPTS.forEach(function (d) { if (!kind || d.kind === kind) { x.ai[d.id] = { lv: 0, prev: 0, since: -99 }; } }); x.pending = []; }
  strip(noAll); strip(noTime, 'time'); strip(noEarn, 'earn'); strip(noCut, 'cut');
  var rA = shopStep(noAll), rT = shopStep(noTime), rE = shopStep(noEarn), rC = shopStep(noCut);
  var rS = null; if (smAny(s)) { var noSm = cloneJ(base); delete noSm.sm; rS = shopStep(noSm); } /* v0.18 同一個星期、冇智能設備會點 */
  var r = shopStep(s);
  var needH = function (x) { return (x.needMin.K + x.needMin.B + x.needMin.F + x.needMin.D) / 60 + x.adminH; };
  /* 節省時間組：按每位客計，同一班客少咗幾多鐘 */
  var hoursSaved = Math.max(0, (needH(rT) / Math.max(1, rT.cust) - needH(r) / Math.max(1, r.cust)) * r.cust);
  var setupAmort = 0; DEPTS.forEach(function (d) { var l = lvOf(s, d.id); if (l > 0) setupAmort += deployCost(d.id, 0, l) / 52; });
  var led = {
    timeH: hoursSaved, timeVal: hoursSaved * 95, timeCash: r.profit - rT.profit,
    earn: r.profit - rE.profit, cut: r.profit - rC.profit,
    fee: r.aifee, setup: setupAmort, err: r.aierr,
    net: r.profit - rA.profit - setupAmort, noAI: { profit: rA.profit, rev: rA.rev, cust: rA.cust, exp: rA.exp, ownerH: rA.ownerH, wait: rA.wait, lost: rA.lost }
  };
  if (rS) { r.smNet = r.profit - rS.profit; r.smExp = r.exp - rS.exp; s.hist[s.hist.length - 1].smNet = r.smNet; }
  s.hist[s.hist.length - 1].led = led;
  r.led = led;
  return { r: r, led: led };
}
