/* p_sim.js — 策略、一年模擬、目標檢查。沙盒同平衡測試共用。純計算。 */

/* 策略：每週開頭做嘅決定（AI 部署同非 AI 決定） */
var STRATS = {
  none: { name: '乜都唔做', desc: '照舊經營，唔用 AI，有人走就請返', act: function () {} },
  smart: { name: '精明老闆', desc: '先上 L2 慳時間同慳成本，再開自家外賣同熟客會員；長者照人手落單',
    act: function (s, w) {
      var plan = SMART_PLAN[s.op] || SMART_PLAN.B;
      (plan[w] || []).forEach(function (x) { doAct(s, x); });
    } },
  allL2: { name: '全部 L2', desc: '第一週將 ' + DEPTS.length + ' 個崗位全部上 L2，有人工審核', act: function (s, w) { if (w === 0) DEPTS.forEach(function (d) { deployAI(s, d.id, 2); }); if (w === 0) s.qr = 'mixed'; } },
  allL3: { name: '全部 L3', desc: '第一週全部上 L3，有人工審核', act: function (s, w) { if (w === 0) DEPTS.forEach(function (d) { deployAI(s, d.id, 3); }); if (w === 0) s.qr = 'mixed'; } },
  lean: { name: '全 AI 減人', desc: '全部 L3、冇審核、強制掃碼，有人走唔補', act: function (s, w) { if (w === 0) { DEPTS.forEach(function (d) { deployAI(s, d.id, 3); s.review[d.id] = false; }); s.qr = 'forced'; s.policy.replace = false; } } }
};
/* 每個開局嘅精明做法（週數 → 動作） */
var SMART_PLAN = {
  A: {
    0: [['ai', 'acct', 2], ['ai', 'stock', 2], ['ai', 'hyg', 2], ['ai', 'msg', 2], ['ai', 'buy', 2], ['ai', 'rota', 1], ['ai', 'own', 2]],
    4: [['ptShift', '阿欣', 10, 18], ['ownerShift', 6.5, 15.5]],
    8: [['ai', 'crm', 2]]
  },
  B: {
    0: [['ai', 'ord', 2], ['qr', 'mixed'], ['ai', 'kds', 2], ['ai', 'stock', 2], ['ai', 'acct', 2]],
    3: [['ai', 'crm', 2], ['ai', 'own', 2], ['ai', 'waste', 2], ['ai', 'buy', 2]],
    7: [['ai', 'rota', 2], ['ai', 'soc', 2], ['ai', 'price', 2], ['ai', 'hyg', 2], ['ai', 'msg', 2]],
    14: [['ai', 'crm', 3], ['ai', 'train', 2], ['ai', 'power', 2], ['deal', 'fam']]
  },
  C: {
    0: [['ai', 'ord', 2], ['qr', 'mixed'], ['ai', 'stock', 2], ['ai', 'acct', 2], ['ai', 'waste', 2], ['ai', 'buy', 2], ['ai', 'power', 2], ['noReplace', ['floor', 'dish'], 15]],
    3: [['ai', 'crm', 2], ['ai', 'own', 2], ['ai', 'rota', 2], ['ai', 'kds', 2]],
    6: [['ai', 'train', 2], ['ai', 'price', 2], ['ai', 'msg', 2], ['ai', 'hyg', 2], ['ai', 'svc', 2]],
    10: [['ai', 'crm', 3], ['ai', 'soc', 2], ['promo', 'xhs']],
    30: [['promo', 'xhs']]
  }
};
function doAct(s, x) {
  if (x[0] === 'ai') deployAI(s, x[1], x[2]);
  else if (x[0] === 'qr') s.qr = x[1];
  else if (x[0] === 'hirePt') { hireInto(s, { name: x[1], role: 'pt', hourly: 65, from: x[2], to: x[3], days: 6, skill: 0.85, trait: ['未知', '未知'] }, false); assignRest(s); }
  else if (x[0] === 'ptShift') { s.staff.forEach(function (p) { if (p.name === x[1]) { p.from = x[2]; p.to = x[3]; } }); }
  else if (x[0] === 'ownerShift') { s.staff.forEach(function (p) { if (p.role === 'owner') { p.from = x[1]; p.to = x[2]; } }); }
  else if (x[0] === 'noReplace') { s.policy.noReplaceRoles = x[1]; s.policy.minStaff = x[2]; }
  else if (x[0] === 'promo') { ensureShop(s); var p = PROMO[x[1]]; if (p && !promoOn(s, p.id)) { if (p.cost) oneOff(s, -p.cost, p.name, 'misc'); s.promo[p.id] = s.week + p.weeks; } }
  else if (x[0] === 'deal') { ensureShop(s); s.deals[x[1]] = true; }
}

/* ── 傳統對照店：同規模、唔用 AI、做唔切就請人；跟足玩家嘅非 AI 決定 ── */
var CTRL_ROLE = { K: { role: 'cook', wage: 22000 }, B: { role: 'bar', wage: 19000 }, F: { role: 'floor', wage: 17000 }, D: { role: 'dish', wage: 15000 } };
function newControl(s) {
  var c = newShop(OPENING[s.op].base || s.op, s.seed + 99);
  c.cf = false; c.isControl = true; c.hires = 0; c.lastHire = -99; c.name = '隔籬（傳統對照店）';
  return c;
}
/* 對照店跟玩家：收費、營業時間、外賣平台、入貨渠道、新年安排、舖租同座位。唔跟 AI、人手、口碑 */
function syncControl(c, s) {
  c.priceIdx = s.priceIdx; c.shop.open = cloneJ(s.shop.open); c.shop.price = cloneJ(s.shop.price);
  c.platOn = s.platOn; c.supplier = s.supplier; c.cnyClose = s.cnyClose; c.cnySur = s.cnySur;
  c.shop.rent = s.shop.rent; c.shop.seats = s.shop.seats; c.twoDishWeek = s.twoDishWeek;
  if (s.typhoonDay != null) c.typhoonDay = s.typhoonDay;
  /* 宣傳同優惠係老闆自己做嘅決定（唔係 AI），對照店照跟；crowdFix 都跟 */
  c.promo = cloneJ(s.promo || {}); c.deals = cloneJ(s.deals || {}); c.crowdFix = s.crowdFix;
}
function controlPolicy(c) {
  var h = c.hist.slice(-3); if (h.length < 3) return;
  var lost = h.reduce(function (a, x) { return a + x.lost; }, 0) / h.reduce(function (a, x) { return a + x.demand; }, 0);
  if (lost < 0.08 || c.hires >= 2 || c.week - c.lastHire < 8) return;
  /* 老闆會計數：走咗嘅生意（毛利）夠唔夠俾人工先請 */
  var lostCust = h.reduce(function (a, x) { return a + x.lost; }, 0) / 3;
  var avgSpend = h.reduce(function (a, x) { return a + x.rev; }, 0) / Math.max(1, h.reduce(function (a, x) { return a + x.cust; }, 0));
  var gain = lostCust * 0.35 * avgSpend * 0.62 * 52 / 12;   /* 估請人可以救返三成半 */
  var small = c.shop.seats < 40;
  var cost = small ? 65 * 5 * 6 * 52 / 12 : 19000 * 1.05;
  if (gain < cost * 1.2) return;
  var b = {}; h.forEach(function (x) { for (var k in x.bottle) b[k] = (b[k] || 0) + x.bottle[k]; });
  var top = null, tv = 0; for (var k in b) if (k !== 'S' && b[k] > tv) { tv = b[k]; top = k; }
  if (!top) return;
  var R = CTRL_ROLE[top];
  /* 請人嘅更：邊個時段最緊就頂邊個 */
  var sl = {}; h.forEach(function (x) { for (var k in x.slot) sl[k] = (sl[k] || 0) + (x.slot[k].n ? x.slot[k].u / x.slot[k].n : 0); });
  var worst = 'lu', wv = 0; for (var k2 in sl) if (sl[k2] > wv) { wv = sl[k2]; worst = k2; }
  var sh = { bf: [6.5, 15.5], lu: [10.5, 19.5], tea: [12, 21], din: [13, 22] }[worst];
  if (small) hireInto(c, { name: '兼職' + (c.hires + 1), role: 'pt', hourly: 65, from: { bf: 7, lu: 11, tea: 13, din: 16 }[worst], to: Math.min({ bf: 12, lu: 16, tea: 18, din: 21 }[worst], c.shop.open.to), days: 6, skill: 0.85, trait: ['未知', '未知'] }, false);
  else hireInto(c, { name: '新同事' + (c.hires + 1), role: R.role, wage: R.wage, from: sh[0], to: Math.min(sh[1], c.shop.open.to), days: 6, skill: 0.85, trait: ['未知', '未知'] }, false);
  assignRest(c); c.hires++; c.lastHire = c.week;
  c.log.push([c.day, '對照店做唔切，請多一個' + (small ? '兼職' : ROLES[R.role].name)]);
}

/* 一年（或者 n 週） */
function runSim(op, strat, seed, weeks, opts) {
  opts = opts || {};
  var s = newShop(op, seed, opts.dig); s.cf = !!opts.ledger;
  var c = opts.control ? newControl(s) : null;
  if (opts.tweak) { opts.tweak(s); if (c) opts.tweak(c); }
  var st = STRATS[strat] || STRATS.none, out = [], cout = [];
  for (var w = 0; w < (weeks || 52); w++) {
    st.act(s, w);
    var res = stepWithLedger(s);
    out.push(res.r);
    if (c) { syncControl(c, s); cout.push(shopStep(c)); controlPolicy(c); }
    if (s.bankrupt) break;
  }
  return { s: s, weeks: out, goal: checkGoal(s), c: c, cweeks: cout };
}

/* 目標 */
function monthRows(s) {
  return Object.keys(s.months).map(Number).sort(function (a, b) { return a - b; }).map(function (m) {
    var M = s.months[m];
    var weeks = s.hist.filter(function (h) { return h.month === m; });
    var oh = weeks.length ? weeks.reduce(function (a, h) { return a + h.ownerH; }, 0) / weeks.length : 0;
    return { m: m, label: monthLabel(m), rev: M.rev, profit: M.profit + M.oneOff, op: M.profit, ownerH: oh, cust: M.cust, weeks: M.weeks, M: M };
  });
}
function checkGoal(s) {
  var o = OPENING[s.op], g = o.goal, rows = monthRows(s).filter(function (r) { return r.weeks >= 4; });
  var res = { ok: false, text: goalText(g, s.dig), detail: '' };
  if (g.type === 'A') {
    var run = 0, best = 0;
    rows.forEach(function (r) { if (r.profit >= 0 && r.ownerH <= 66) { run++; best = Math.max(best, run); } else run = 0; });
    res.ok = best >= 3; res.detail = '最長連續達標 ' + best + ' 個月';
  } else if (g.type === 'B') {
    var r0 = 0, r1 = 0; for (var k in s.regs0) { r0 += s.regs0[k]; r1 += s.regs[k]; }
    var tp = rows.reduce(function (a, r) { return a + r.profit; }, 0);
    res.ok = r1 / r0 >= goalKeep(g, s.dig) && tp >= 0; res.detail = '熟客留存 ' + Math.round(r1 / r0 * 100) + '%，全年 $' + Math.round(tp).toLocaleString();
  } else if (g.type === 'C') {
    var run2 = 0, best2 = 0, lim = rows.filter(function (r) { return r.m <= monthOf(39 * 7); });
    lim.forEach(function (r) { if (r.profit > 0) { run2++; best2 = Math.max(best2, run2); } else run2 = 0; });
    var master = s.staff.some(function (p) { return p.master; });
    res.ok = best2 >= 2 && master && !s.firedMaster; res.detail = '連續盈利 ' + best2 + ' 個月' + (master ? '' : '；祥哥唔喺度');
  } else { res.ok = true; res.detail = '示範'; }
  if (s.bankrupt) { res.ok = false; res.detail += '（破產）'; }
  return res;
}

/* ══ 回本比較（v0.12）：同一個起點、同一組隨機數，逐個做法試行 N 週，同「乜都唔做」比較 ══
   gain = 每週平均多賺（已扣月費、人工、電費）；payback = 建置費 ÷ gain（週）。AI 有上線時間同磨合期，所以頭幾週效果細。 */
var PAYBACK = [
  { id: 'aiOrd', short: 'AI 落單', grp: 'AI', name: 'AI 落單 L2', note: '後生客掃碼落單，長者照叫伙記', ok: function (s) { return lvOf(s, 'ord') < 2; }, cost: function (s) { return deployCost('ord', lvOf(s, 'ord'), 2); }, apply: function (s) { deployAI(s, 'ord', 2); if (s.qr === 'manual') s.qr = 'mixed'; } },
  { id: 'aiKds', short: 'AI 出單', grp: 'AI', name: 'AI 出單排序 L2', note: '自動排次序，只併未落鑊嘅同款單', ok: function (s) { return lvOf(s, 'kds') < 2; }, cost: function (s) { return deployCost('kds', lvOf(s, 'kds'), 2); }, apply: function (s) { deployAI(s, 'kds', 2); } },
  { id: 'aiCrm', short: 'AI 會員', grp: 'AI', name: 'AI 熟客會員 L2', note: '熟客少咗嚟就提你', ok: function (s) { return lvOf(s, 'crm') < 2; }, cost: function (s) { return deployCost('crm', lvOf(s, 'crm'), 2); }, apply: function (s) { deployAI(s, 'crm', 2); } },
  { id: 'aiBuy', short: 'AI 格價', grp: 'AI', name: 'AI 入貨格價 L2', note: '幾間供應商比價', ok: function (s) { return lvOf(s, 'buy') < 2; }, cost: function (s) { return deployCost('buy', lvOf(s, 'buy'), 2); }, apply: function (s) { deployAI(s, 'buy', 2); } },
  { id: 'glass', short: '玻璃廚房', grp: '裝修', name: '透明玻璃廚房', note: '客睇到廚房，信心值 +12', ok: function (s) { ensureSpace(s); return s.shop.kit.view === 'wall'; }, cost: function () { return KVIEW.glass.cost; }, apply: function (s) { s.shop.kit.view = 'glass'; } },
  { id: 'roast', short: '燒味架', grp: '裝修', name: '燒味架', note: '多兩款燒味飯', ok: function (s) { ensureSpace(s); var k = cloneJ(s.shop.kit); k.roast = 1; return !s.shop.kit.roast && !kitPlace(s.op, k).err; }, cost: function () { return KIT.roast.cost; }, apply: function (s) { s.shop.kit.roast = 1; } },
  { id: 'stove', short: '加爐', grp: '裝修', name: '加一個爐', note: '繁忙時多一個師傅同時炒', ok: function (s) { ensureSpace(s); var k = cloneJ(s.shop.kit); k.stove++; return !kitPlace(s.op, k).err; }, cost: function () { return KIT.stove.cost; }, apply: function (s) { s.shop.kit.stove++; } },
  { id: 'pack', short: '打包位', grp: '裝修', name: '外賣打包位', note: '佔樓面一格，外賣快啲', ok: function (s) { ensureSpace(s); return !s.shop.layout.pack; }, cost: function () { return PACK.cost; }, apply: function (s) { var L = s.shop.layout; L.pack = 1; while (layoutValid(s.op, L) && L.sq > 0) L.sq--; s.shop.seats = layoutSeats(L); } },
  { id: 'tv', short: '電視', grp: '裝修', name: '樓面電視', note: '長者同工人多啲入嚟，但坐耐啲', ok: function (s) { ensureSpace(s); return !s.shop.eq.tv; }, cost: function () { return EQUIP.tv.cost; }, apply: function (s) { s.shop.eq.tv = 1; } },
  { id: 'smPass', short: '核對鏡頭', grp: '設備', name: '出餐口核對鏡頭', note: '出錯餐少四成（空間 › 智能設備）', ok: function (s) { return !smOn(s, 'pass'); }, cost: function () { return SMART.pass.hw; }, apply: function (s) { smBuy(s, 'pass', true); } },
  { id: 'smScale', short: '智能磅', grp: '設備', name: '入貨智能磅', note: '查短秤，食材少約 0.6%', ok: function (s) { return !smOn(s, 'scale'); }, cost: function () { return SMART.scale.hw; }, apply: function (s) { smBuy(s, 'scale', true); } },
  { id: 'smPlug', short: '電力監察', grp: '設備', name: '電力監察', note: '搵出收舖後仲著緊嘅機', ok: function (s) { return !smOn(s, 'plug'); }, cost: function () { return SMART.plug.hw; }, apply: function (s) { smBuy(s, 'plug', true); } },
  { id: 'temp', short: '週末替更', grp: '人手', name: '星期六日午市各請一個樓面替更', note: '每週都請，冇建置費', ok: function () { return true; }, cost: function () { return 0; }, apply: function () {}, weekly: function (s) { s.tempsNext = [5, 6].map(function (d) { return { dow: d, area: 'F', from: 11.5, to: 15, rate: 95 }; }); } },
  { id: 'hire', short: '加樓面', grp: '人手', name: '多請一個全職樓面', note: '月薪約 $17,000', ok: function () { return true; }, cost: function () { return 0; }, apply: function (s) { hireInto(s, { name: '新樓面', role: 'floor', wage: 17000, from: 10, to: 20, days: 6, skill: 0.9, trait: ['穩陣'] }); } }
];
function paybackRun(s0, weeks) {
  weeks = weeks || 12;
  var base = cloneJ(s0); base.cf = false; base.log = []; base.hist = (base.hist || []).slice(-4); base.cash = 1e9;
  function run(st, opt) { var x = cloneJ(st), tot = 0, lost = 0; if (opt) opt.apply(x); for (var i = 0; i < weeks; i++) { if (opt && opt.weekly) opt.weekly(x); var r = shopStep(x); tot += r.profit; lost += r.lost; } return { p: tot, lost: lost }; }
  var b = run(base, null);
  return PAYBACK.filter(function (o) { return o.ok(base); }).map(function (o) {
    var t = run(base, o), cost = o.cost(base), gain = (t.p - b.p) / weeks;
    return { id: o.id, short: o.short, grp: o.grp, name: o.name, note: o.note, cost: cost, gain: gain, lostDiff: (t.lost - b.lost) / weeks, net: t.p - b.p - cost,
      payback: gain > 0 ? (cost > 0 ? cost / gain : 0) : null };
  }).sort(function (a, b2) { return b2.net - a.net; });
}
