/* p_advisor.js — v0.23「顧問」面板（dock 第二個，鍵 V）：解決方案、每週總結、目標進度。
   · 問題由 weeklyAdvice（p_advice.js）搵；呢度每個問題畀 2–3 個方案，寫價錢同估計救返幾多客，一撳就照做。
   · 方案嘅 go(x) 係純狀態改動：試算（複製品）同真做（G.s）行同一個 go，所以估計同實際做嘅係同一件事。
   · 請人方案同「員工 › 建議聘請」用同一組種子同計法（REC_SEEDS、recTrim、recHire），兩邊數字一致。
   · AI 方案嘅名、級、價錢全部讀 DEPT／deployCost，唔寫死。
   · 結果放喺 AP（唔入 G）；每週總結放 G.sum（JSON 安全）。 */
var AP = { key: '', job: 0, done: 0, total: 0, iss: null, sel: 0 };
var AP_WEEKS = 12;
var AP_AI = { K: ['kds'], F: ['ord'], B: ['kds'], D: [], S: ['own'], regs: ['crm'], food: ['buy', 'waste'], hyg: ['hyg'], base: ['own', 'soc'] };

/* ── 方案 ──  { kind, name, note, risk, where:[id:sub, 名], go(x), real(可選：真做嘅方法), once（只計下星期）, log } */
function apAI(s, id) {
  var l = lvOf(s, id), d = DEPT[id]; if (!d || l >= 3 || pendOf(s, id)) return null;
  var to = id === 'ord' || id === 'kds' ? Math.max(2, l + 1) : l + 1, L = d.levels[to - 1], qr = id === 'ord' && to >= 2 && s.qr === 'manual', hw = [];
  for (var i = l; i < to; i++) (d.levels[i].hw || []).forEach(function (x) { hw.push(x[0] + (x[1] > 1 ? ' ×' + x[1] : '')); });
  return { kind: 'ai', name: 'AI 部署：' + d.name + ' L' + to, note: L.title + '；' + deployWeeks(id, l, to) + ' 週後上線，頭 4 週磨合' + (hw.length ? '；要加硬件：' + hw.join('、') + '（已包）' : '') + (qr ? '；同時改做後生客掃碼、長者照人手' : ''), risk: typeof AI_RISK !== 'undefined' ? AI_RISK[id] : '', where: ['ai:over', 'AI 部署'], fee: (L.fee - (l ? d.levels[l - 1].fee : 0)) * (s.aiFeeMult || 1),
    go: function (x) { deployAI(x, id, to); if (qr) x.qr = 'mixed'; }, real: function () { if (qr) G.s.qr = 'mixed'; doDeploy(id, to); } };
}
function apKit(s, t) {
  var k = cloneJ(s.shop.kitNext || s.shop.kit), was = cloneJ(k); k[t] = (k[t] || 0) + 1; if (kitValid(s.op, k)) return null;
  return { kind: 'kit', name: '加一個' + KIT[t].name, note: KIT[t].note, where: ['space:kitchen', '廚房'], go: function (x) { oneOff(x, -kitCost(was, k), '廚房改裝', 'other'); x.shop.kitNext = cloneJ(k); } };
}
function apEq(s, t) {
  var cur = s.shop.eqNext || s.shop.eq; if (cur[t]) return null;
  return { kind: 'eq' + t, name: '裝' + EQUIP[t].name, note: EQUIP[t].note, where: ['space:equip', '設備'], go: function (x) { var q = cloneJ(x.shop.eqNext || x.shop.eq); q[t] = 1; oneOff(x, -EQUIP[t].cost, '買' + EQUIP[t].name, 'other'); x.shop.eqNext = q; } };
}
function apDeal(s, id) {
  var d = DEAL[id]; if (!d || (s.deals && s.deals[id])) return null;
  return { kind: 'deal' + id, name: d.name, note: d.pro, risk: d.con, where: ['plan:promo', '宣傳同優惠'], go: function (x) { ensureShop(x); x.deals[id] = true; } };
}
function apPromo(s, id) {
  var p = PROMO[id]; ensureShop(s); if (!p || promoOn(s, id)) return null;
  return { kind: 'promo' + id, name: p.name + '（' + p.weeks + ' 週）', note: p.pro + '；老闆每週用 ' + p.ownerH + ' 個鐘', risk: p.con, where: ['plan:promo', '宣傳同優惠'], go: function (x) { ensureShop(x); if (p.cost) oneOff(x, -p.cost, p.name, 'misc'); x.promo[id] = x.week + p.weeks; } };
}
/* 替更：揀嗰個時段走客最多嗰兩日 */
function apTemp(s, area, slot) {
  if (!TEMP_AREA[area]) return null;
  var sl = SLOTS.filter(function (x) { return x.id === slot; })[0], sh = PT_SHIFTS.slice(0, 3).reduce(function (a, b) { return overlapH(b[1], b[2], sl.from, sl.to) > overlapH(a[1], a[2], sl.from, sl.to) ? b : a; });
  var ds = (G.wk.days || []).filter(function (d) { return d.open && d.slot[slot]; }).map(function (d) { var v = d.slot[slot]; return { dow: d.dow, n: v.bt === area ? v.d - v.s : 0 }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 2).sort(function (a, b) { return a.dow - b.dow; });
  ds = ds.filter(function (d) { return !(s.tempsNext || []).some(function (t) { return t.dow === d.dow && t.area === area && t.from === sh[1]; }); }); if (!ds.length) return null;
  var rate = HIRE_ROLES[TEMP_AREA[area]].temp;
  return { kind: 'temp', once: true, name: '請' + HIRE_ROLES[TEMP_AREA[area]].name + '替更：星期' + ds.map(function (d) { return WEEKDAY_ZH[d.dow]; }).join('、') + sh[0], note: hhmm(sh[1] * 60) + '–' + hhmm(sh[2] * 60) + '，時薪 $' + rate + '；只做下星期', pay: ds.length * (sh[2] - sh[1]) * rate, where: ['staff:hire', '請人'],
    go: function (x) { x.tempsNext = (x.tempsNext || []).concat(ds.map(function (d) { return { dow: d.dow, area: area, from: sh[1], to: sh[2], rate: rate }; })); } };
}
/* 請人：今個星期真係有嘅應徵者，用玩家睇得到嘅資料試算 */
function apHires(s, area, slot) {
  var sl = SLOTS.filter(function (x) { return x.id === slot; })[0], L = [];
  ({ K: ['cook'], B: ['bar'], F: ['floor'], D: ['dish'] }[area] || []).forEach(function (r) { ['ft', 'pt'].forEach(function (t) { cvs(r, t).forEach(function (c) {
    if (c.taken || (sl && overlapH(c.from, c.to, sl.from, sl.to) < 1.5)) return;
    L.push({ kind: 'hire', name: '請' + c.name + '（' + (t === 'pt' ? '兼職' : '全職') + HIRE_ROLES[r].name + '）', note: hhmm(c.from * 60) + '–' + hhmm(c.to * 60) + '，每週 ' + c.days + ' 日，' + (c.wage ? '月薪 ' + $m(c.wage) : '時薪 $' + c.hourly) + '；面試印象：' + c.trait[0], pay: recCost(c), where: ['staff:rec', '建議聘請'],
      go: function (x) { x.hireQ = (x.hireQ || []).concat([recHire(x, c)]); }, real: function () { hireCv(c); } });
  }); }); });
  return L;
}
function apTrain(s, area) {
  var from = area === 'B' ? 'floor' : area === 'F' ? 'cashier' : 'floor';
  var p = s.staff.filter(function (q) { return q.role === from && !q.temp && !q.quit && canOf(q).indexOf(area) < 0; }).sort(function (a, b) { return b.skill - a.skill; })[0]; if (!p) return null;
  return { kind: 'train', name: '培訓' + p.name + '兼做' + AREA_NAME[area], note: '頭段效率約六成，慢慢升；士氣 +5', where: ['staff:hire', '培訓兼任'],
    go: function (x) { var q = x.staff.filter(function (z) { return z.id === p.id; })[0]; oneOff(x, -2500, q.name + ' 跨崗培訓', 'wage'); q.extra = (q.extra || []).concat([area]); q.extraEff = q.extraEff || {}; q.extraEff[area] = 0.6 * (lvOf(x, 'train') >= 2 ? 1.1 : 1); q.morale = Math.min(100, q.morale + 5); q.trainedAt = x.week; } };
}
function apSeats(s) {
  var cur = s.shop.layoutNext || s.shop.layout, L = cloneJ(cur), m = layoutMax(s.op, L), out = [];
  function mk(lay, name) { if (layoutValid(s.op, lay)) return; out.push({ kind: 'seat' + name, name: name + '：座位 ' + layoutSeats(cur) + ' → ' + layoutSeats(lay), note: AISLES[lay.aisle].note, where: ['space:seat', '座位'], go: function (x) { var c = layoutCost(cur, lay); if (c > 0) oneOff(x, -c, '座位重新擺位', 'other'); x.shop.layoutNext = cloneJ(lay); } }); }
  if (m.cells > m.cellsUsed) { var a = cloneJ(L); a.sq += m.cells - m.cellsUsed; mk(a, '加方枱'); }
  else if (L.bar < m.bar) { var c = cloneJ(L); c.bar = m.bar; mk(c, '加窗邊高櫈'); }
  if (L.aisle !== 'tight') { var b = cloneJ(L); b.aisle = 'tight'; var mb = layoutMax(s.op, b); b.booth = L.booth ? mb.booth : 0; b.sq += Math.max(0, mb.cells - mb.cellsUsed); if (layoutSeats(b) > layoutSeats(cur)) mk(b, '收窄通道加枱'); }
  return out;
}
function apRaise(s) {
  return s.staff.filter(function (p) { return !p.temp && p.role !== 'owner' && !p.quit && quitRisk(s, p).lv >= 2; }).slice(0, 2).map(function (p) {
    return { kind: 'raise' + p.id, pid: p.id, name: '加' + p.name + '人工 ' + (p.wage ? '$1,000／月' : '$5／小時'), note: '士氣回升，減低辭職機會', where: ['staff:list', '員工'], pay: p.wage ? wk(1000) : 5 * (p._h || 20),
      go: function (x) { var q = x.staff.filter(function (z) { return z.id === p.id; })[0]; if (!q) return; if (q.wage) q.wage += 1000; else q.hourly += 5; q.boost = 18; q.raise = true; } };
  });
}
/* 辭職風險最高嗰個：培訓（士氣 +4，但嗰個星期有壓力） */
function apSkill(s) {
  var p = s.staff.filter(function (q) { return !q.temp && q.role !== 'owner' && !q.quit && quitRisk(s, q).lv >= 2 && !(q.trainedAt != null && s.week - q.trainedAt < 8); })[0]; if (!p) return null;
  return { kind: 'skill', name: '送' + p.name + '去技術培訓', note: '技術升少少、士氣 +4；嗰個星期會攰啲', where: ['staff:list', '員工'], go: function (x) { var q = x.staff.filter(function (z) { return z.id === p.id; })[0]; oneOff(x, -1500, q.name + ' 技術培訓', 'wage'); q.skill = Math.min(1.25, +(q.skill + 0.06).toFixed(3)); q.morale = Math.min(100, q.morale + 4); q.trainedAt = x.week; q.stressUntil = Math.max(q.stressUntil || 0, x.week); } };
}
function apSupply(s) {
  if (s.supplier !== 'whole') return null;
  return { kind: 'sup', name: '入貨改去街市現金買', note: '食材平約 7%；老闆每週多用 5 個鐘', where: ['plan:supply', '入貨'], go: function (x) { x.supplier = 'market'; } };
}
function apOptions(s, x) {
  var L = [], add = function (o) { if (Array.isArray(o)) o.forEach(add); else if (o) L.push(o); }, a = x.area, ai = function (k) { (AP_AI[k] || []).forEach(function (id) { add(apAI(s, id)); }); };
  if (x.k === 'lost') {
    if (a === 'S') add(apSeats(s)); else { add(apTemp(s, a, x.slot)); add(apHires(s, a, x.slot)); }
    if (a === 'K') { add(apKit(s, 'stove')); add(apKit(s, 'prep')); }
    if (a === 'D') add(apKit(s, 'wash'));
    if (a === 'B' || a === 'D' || a === 'F') add(apTrain(s, a));
    ai(a); if (x.slot === 'lu') add(apDeal(s, 'offpeak'));
  } else if (x.k === 'staff') { add(apRaise(s)); add(apSkill(s)); s.staff.filter(function (p) { return p.role !== 'owner' && !p.temp && !p.quit && quitRisk(s, p).lv >= 2; }).slice(0, 1).forEach(function (p) { add(apHires(s, REC_AREA[p.role])); }); }
  else if (x.k === 'regs') { ai('regs'); add(apDeal(s, 'eld')); add(apEq(s, 'sound')); add(apEq(s, 'tv')); }
  else if (x.k === 'food') { add(apSupply(s)); ai('food'); add(apKit(s, 'fridge')); }
  else if (x.k === 'hyg') { add(apEq(s, 'hood')); ai('hyg'); add(apHires(s, 'D')); }
  else { ['fb', 'flyer', 'ig'].forEach(function (p) { add(apPromo(s, p)); }); ['teaset', 'soup', 'early'].forEach(function (d) { add(apDeal(s, d)); }); ai('base'); }
  return L;
}

/* ── 試算 ── */
function apRun(base, o, seed) {
  var x = cloneJ(base), p = 0, lost = 0, cust = 0; x.seed = base.seed + seed;
  if (o) { x.cash += 1e7; o.go(x); x.cash -= 1e7; } /* 唔夠錢都計到效果；夠唔夠錢另外講 */
  var low = x.cash, n = o && o.once ? 1 : AP_WEEKS, out = { w1: null };
  for (var i = 0; i < AP_WEEKS; i++) {
    if (i >= n && o) break;
    var r = shopStep(x); low = Math.min(low, x.cash); p += r.profit; lost += r.lost; cust += r.cust;
    if (i === 0) out.w1 = { p: p, lost: lost, cust: cust, low: low };
  }
  out.p = p / n; out.lost = lost / n; out.cust = cust / n; out.low = low; out.hyg = x.hyg;
  return out;
}
function apEval(base, bs, o) {
  var g = 0, sv = 0, cu = 0, win = 0, low = Infinity, lowB = Infinity, hy = 0, N = REC_SEEDS.length, c = cloneJ(base), c0 = c.cash += 1e7; o.go(c);
  var cost = Math.max(0, Math.round(c0 - c.cash));
  REC_SEEDS.forEach(function (sd, i) { var t = apRun(base, o, sd), b = o.once ? bs[i].w1 : bs[i], d = t.p - b.p; g += d / N; if (d > 0) win++; sv += (b.lost - t.lost) / N; cu += (t.cust - b.cust) / N; hy += (t.hyg - bs[i].hyg) / N; low = Math.min(low, t.low); lowB = Math.min(lowB, b.low); });
  var net = g * (o.once ? 1 : AP_WEEKS) - cost, broke = low < 0 && low < lowB;
  return { cost: cost, gain: g, saved: sv, cust: cu, hyg: hy, low: low, net: net, broke: broke, back: g > 0 && cost ? cost / g : null, yes: net > 0 && g >= (o.once ? 1 : REC_MIN) && win >= N - 1 && !broke };
}
/* 呢個問題最緊要睇咩數 */
function apHit(x, o) { return x.k === 'lost' ? o.r.saved : x.k === 'regs' || x.k === 'base' ? o.r.cust : x.k === 'hyg' ? o.r.hyg : o.r.gain; }
/* 揀 2–3 個：先揀建議嘅，再揀幫到最多嘅；同一類（例如請人）只留最好一個 */
function apPick(x, L) {
  var yes = function (o) { return o.r.yes && (x.k !== 'lost' || o.r.saved >= 1); }, best = {};
  L.forEach(function (o) { o.ok = yes(o); o.small = apHit(x, o) < (x.k === 'lost' ? Math.max(1, (x.n || 0) * 0.03) : x.k === 'staff' ? -1e9 : 0.5); });
  L.sort(function (a, b) { return (b.ok ? 1 : 0) - (a.ok ? 1 : 0) || (a.small ? 1 : 0) - (b.small ? 1 : 0) || (a.ok ? b.r.net - a.r.net : apHit(x, b) - apHit(x, a)); });
  L.forEach(function (o) { var b = best[o.kind]; if (!b || (b.small && !o.small) || (b.small === o.small && o.r.net > b.r.net)) best[o.kind] = o; }); /* 同一類揀最抵嗰個 */
  L = L.filter(function (o) { return best[o.kind] === o; });
  var good = L.filter(function (o) { return !o.small; });
  return (good.length >= 2 ? good : L.slice(0, 2)).slice(0, 3);
}
function apIssues() {
  var a = G.advice; if (a && a.list) return a.list.slice(0, 3);
  return G.wk ? weeklyAdvice(G.s, G.wk).slice(0, 3) : []; /* 第一個星期：用今個星期預計 */
}
function apKey() { return recKey(G.s) + JSON.stringify(apIssues().map(function (x) { return [x.k, x.slot, x.area]; })); }
function apStart(key) {
  var s = G.s, job = ++AP.job, base = recTrim(s), bs = [], i = 0, Q = [];
  AP.key = key; AP.iss = apIssues().map(function (x) { return { x: x, opts: apOptions(s, x), res: null }; }).filter(function (I) { return I.opts.length; }); AP.done = 0; if (AP.sel >= AP.iss.length) AP.sel = 0;
  AP.iss.forEach(function (I) { I.opts.forEach(function (o) { Q.push(o); }); }); AP.total = Q.length + REC_SEEDS.length; AP.ready = false;
  (function step() {
    if (job !== AP.job || !G || G.s !== s) return;
    if (bs.length < REC_SEEDS.length) bs.push(apRun(base, null, REC_SEEDS[bs.length]));
    else if (i < Q.length) { Q[i].r = apEval(base, bs, Q[i]); i++; }
    AP.done = bs.length + i;
    if (AP.done < AP.total) { setTimeout(step, 0); return; }
    AP.iss.forEach(function (I) { I.res = apPick(I.x, I.opts); }); AP.ready = true;
    if (PANEL.id === 'advise') renderPanel(true);
  })();
}
function apEnsure() { var k = apKey(); if (AP.key !== k) apStart(k); return AP.ready; }
/* 下星期最值得做嘅一件事：全部問題入面，建議方案淨賺最多嗰個 */
function apBest() {
  var b = null; if (!AP.ready) return null;
  AP.iss.forEach(function (I, n) { I.res.forEach(function (o, m) { if (o.ok && G.s.cash >= o.r.cost && (!b || o.r.net > b.o.r.net)) b = { o: o, x: I.x, n: n, m: m }; }); });
  return b;
}

/* ── 目標進度 ── st：go 進行中、ok 達標緊、warn 就快唔達標、bad 已經做唔到 */
function goalProg(s) {
  var o = OPENING[s.op], g = o.goal; if (!g.weeks) return null;
  var left = Math.max(0, g.weeks - s.week + 1), all = monthRows(s), rows = all.filter(function (r) { return r.weeks >= 4; }), it = [], st = 'go', why = '';
  var H = s.hist.slice(-4), av = function (f) { return H.length ? H.reduce(function (a, x) { return a + f(x); }, 0) / H.length : 0; };
  if (g.type === 'B') {
    var r0 = 0, r1 = 0; for (var k in s.regs0) { r0 += s.regs0[k]; r1 += s.regs[k]; }
    var ret = r1 / r0 * 100, dr = av(function (x) { return x.regsNew - x.regsLost; }) / r0 * 100, tp = all.reduce(function (a, r) { return a + r.profit; }, 0), dp = av(function (x) { return x.profit; });
    var fr = ret + dr * left, fp = tp + dp * left;
    var K = typeof goalKeep === 'function' ? Math.round(goalKeep(g, s.dig) * 100) : 85; /* 留存目標：有 goalKeep 就跟佢（開局有冇 L1 會唔同） */
    var s1 = ret < K || (H.length >= 4 && fr < K) ? 'warn' : ret >= K ? 'ok' : 'go', s2 = tp < 0 || (H.length >= 4 && fp < 0) ? 'warn' : 'ok';
    it.push({ name: '熟客留存', now: Math.round(ret) + '%', need: '要 ' + K + '% 以上', pct: ret / K, st: s1, note: H.length >= 4 ? '照最近 4 週咁走，年尾大約 ' + Math.max(0, Math.round(fr)) + '%' : '做滿 4 週先估到年尾' });
    it.push({ name: '全年盈虧', now: $m(tp, true), need: '唔可以蝕', pct: tp >= 0 ? 1 : 0, st: s2, note: H.length >= 4 ? '照最近 4 週咁走，年尾大約 ' + $m(fp, true) : '做滿 4 週先估到年尾' });
    st = s1 === 'warn' || s2 === 'warn' ? 'warn' : 'ok';
    why = s1 === 'warn' ? (ret < K ? '熟客留存已經低過 ' + K + '%' : '照而家咁走熟客，年尾會低過 ' + K + '%') : s2 === 'warn' ? (tp < 0 ? '今年到而家蝕緊錢' : '照而家咁蝕，年尾會變負數') : '';
  } else {
    var isA = g.type === 'A', N = isA ? 3 : 2, end = isA ? 1e9 : monthOf(39 * 7), run = 0, hit = function (r) { return isA ? r.profit >= 0 && r.ownerH <= 66 : r.profit > 0; };
    var done = false; rows.forEach(function (r) { if (r.m > end) return; run = hit(r) ? run + 1 : 0; if (run >= N) done = true; });
    var need = Math.max(0, N - run) * 4.35, spare = left - need, cur = av(function (x) { return x.profit; }) * 52 / 12, hrs = av(function (x) { return x.ownerH; }), on = H.length ? (isA ? cur >= 0 && hrs <= 66 : cur > 0) : false;
    if (isA) it.push({ name: '老闆每週返工', now: Math.round(hrs || s.hist.length && s.hist[s.hist.length - 1].ownerH || 0) + ' 個鐘', need: '要 66 個鐘以下', pct: hrs ? Math.min(1, 66 / hrs) : 0, st: hrs && hrs <= 66 ? 'ok' : 'go', note: '最近 ' + H.length + ' 週平均' });
    it.push({ name: '每月盈虧', now: $m(cur, true), need: isA ? '唔可以蝕' : '要賺錢', pct: (isA ? cur >= 0 : cur > 0) ? 1 : 0, st: (isA ? cur >= 0 : cur > 0) ? 'ok' : 'go', note: '按最近 ' + H.length + ' 週推一個月，未計一次過支出' });
    it.push({ name: '連續達標', now: Math.min(run, N) + ' 個月', need: '要連續 ' + N + ' 個月', pct: run / N, st: done ? 'ok' : 'go', note: '做滿四週嘅月先計；仲有 ' + left + ' 週' });
    if (!isA) { var ms = s.staff.some(function (p) { return p.master; }) && !s.firedMaster; it.push({ name: '祥哥', now: ms ? '仲喺度' : '走咗', need: '唔可以炒', pct: ms ? 1 : 0, st: ms ? 'ok' : 'bad', note: '' }); if (!ms) { st = 'bad'; why = '祥哥已經唔喺度，呢個目標做唔到'; } }
    if (done && st !== 'bad') st = 'ok';
    else if (st !== 'bad') {
      if (spare < 0) { st = 'bad'; why = '剩返嘅時間唔夠連續 ' + N + ' 個月'; }
      else if (spare < 9 && !on) { st = 'warn'; why = '最多仲可以遲 ' + Math.floor(spare) + ' 週開始達標'; }
      else if (on) st = 'ok';
    }
    if (st === 'warn' || st === 'bad') it.forEach(function (x) { if (x.st === 'go') x.st = st; });
  }
  return { st: st, why: why, it: it, left: left, text: typeof goalText === 'function' ? goalText(g, s.dig) : g.text };
}
var GOAL_ST = { go: '進行中', ok: '達標緊', warn: '就快唔達標', bad: '已經做唔到' };
/* 左上目標欄一行 */
function goalLine() {
  if (!G || G.view === 'ctl') return ''; var P = goalProg(G.s); if (!P) return '';
  return '<button class="gprog g-' + P.st + '" data-act="pgo" data-v="advise:goal" title="' + h(P.why || '撳去睇目標進度') + '"><b>' + GOAL_ST[P.st] + '</b><span>' + P.it.slice(0, 3).map(function (x) { return x.name + ' ' + x.now; }).join('・') + '</span></button>';
}
function goalHTML() {
  if (G.view === 'ctl') return '<p class="fine">你而家參觀緊隔籬；返自己間舖先睇到。</p>';
  var P = goalProg(G.s); if (!P) return '<p class="fine">呢個開局係示範，冇限期目標。</p>';
  if (G.goalDone) { var c = checkGoal(G.s); return '<div class="card"><b>目標已經結算</b><p>' + h(P.text) + '</p><p class="fine">' + h(c.detail) + '</p></div>'; }
  return '<div class="card gcard g-' + P.st + '"><div class="row"><b>' + GOAL_ST[P.st] + '</b><span class="fine">剩 ' + P.left + ' 週</span></div><p>' + h(P.text) + '</p>' + (P.why ? '<p class="gwhy">' + h(P.why) + '</p>' : '') + '</div>' +
    P.it.map(function (x) { return '<div class="card gcard g-' + x.st + '"><div class="row"><b>' + h(x.name) + '</b><span class="tag2">' + GOAL_ST[x.st] + '</span></div><div class="row"><b class="num gnow">' + h(x.now) + '</b><span class="fine">' + h(x.need) + '</span></div>' + bar(x.pct, x.st === 'ok' ? 'g' : x.st === 'bad' ? 'r' : 'y') + (x.note ? '<p class="fine">' + h(x.note) + '</p>' : '') + '</div>'; }).join('') +
    (P.st === 'warn' ? '<button class="btn pri" data-act="pgo" data-v="advise:plan">睇方案</button>' : '') + '<p class="fine">數字計埋今個星期嘅預計。</p>';
}

/* ── 解決方案頁 ── */
function apWait() { return '<div class="card"><b>試緊每個方案</b><div class="row">' + bar(AP.done / Math.max(1, AP.total), 'g') + '<span class="num">' + AP.done + '／' + AP.total + '</span></div></div>'; }
function apBtn(o, n, m) {
  var poor = G.s.cash < o.r.cost;
  return '<button class="btn sm' + (o.ok && !poor ? ' pri' : '') + '" data-act="apDo" data-v="' + n + ':' + m + '"' + (poor ? ' disabled title="現金唔夠"' : '') + '>' + (poor ? '現金唔夠' : '照做') + '</button>';
}
function apStats(x, o) {
  var r = o.r, N = Math.round, sg = function (v) { return (v >= 0.5 ? '+' : v <= -0.5 ? '−' : '') + Math.abs(N(v)); }, rate = o.pay || o.fee && wk(o.fee) || 0;
  var price = (r.cost ? $m(r.cost) : '') + (rate ? (r.cost ? ' ＋ ' : '') + (o.once ? '' : '每週 ') + $m(rate) : '') || '免費';
  return '<div class="stats">' + stat('價錢', price) + (x.k === 'hyg' ? stat('衛生分', sg(r.hyg), '12 週後') : x.k === 'regs' || x.k === 'base' ? stat('每週多咗客', sg(r.cust) + ' 位') : stat(o.once ? '下星期救回' : '每週救回', sg(r.saved) + ' 位客')) +
    stat(o.once ? '下星期多賺' : '每週多賺', '<b class="' + (r.gain >= 0 ? 'rcp' : 'neg') + '">' + $m(r.gain, true) + '</b>') + '</div>';
}
function apCard(x, o, n, m) {
  var r = o.r, t = o.ok ? (m === 0 ? '建議' : '值得') : r.broke ? '現金會唔夠' : o.small ? '幫助好細' : r.gain > 0 && r.back && !o.once && r.net <= 0 ? '回本慢' : r.net <= 0 ? '救到但蝕' : '效果唔穩定';
  if (t === '救到但蝕' && x.k !== 'lost') t = '改善到但蝕';
  return '<div class="card nolink' + (o.ok && m === 0 ? ' hi' : '') + '"><div class="row"><b>' + h(o.name) + '</b><span class="tag2' + (o.ok ? ' gold' : '') + '">' + t + '</span></div>' + apStats(x, o) +
    '<p class="fine">' + h(o.note || '') + (r.back && !o.once && r.gain > 0 ? '；大約 ' + Math.ceil(r.back) + ' 週回本' : '') + '</p>' + (o.risk ? '<p class="fine"><span class="con">留意：' + h(o.risk) + '</span></p>' : '') +
    '<div class="chips">' + apBtn(o, n, m) + '<button class="btn sm" data-act="pgo" data-v="' + o.where[0] + '">去' + h(o.where[1]) + '自己調</button></div></div>';
}
function apPlanHTML() {
  if (G.view === 'ctl') return '<p class="fine">你而家參觀緊隔籬；返自己間舖先睇到。</p>';
  var ready = apEnsure(), I = AP.iss, dn = (G.advDone || []).filter(function (d) { return d.w === G.s.week; }), html = '';
  if (dn.length) html += '<div class="card nolink"><b>已經安排（下星期一起計）</b><ul class="ul">' + dn.map(function (d) { return '<li>' + h(d.name) + '</li>'; }).join('') + '</ul></div>';
  if (!I.length) return html + '<div class="card"><b>暫時冇大問題</b><p class="fine">冇邊個時段走好多客，亦冇人想辭職。每個星期會再睇一次。</p></div>';
  if (I.length > 1) html += '<div class="segp apq">' + I.map(function (q, i) { return '<button class="' + (i === AP.sel ? 'on' : '') + '" data-act="apSel" data-v="' + i + '">' + (i + 1) + '. ' + ({ lost: '做唔切', base: '未保本', staff: '辭職風險', regs: '熟客流失', food: '食材貴', hyg: '衛生' })[q.x.k] + '</button>'; }).join('') + '</div>';
  var q = I[AP.sel]; html += '<div class="card nolink"><b>' + h(q.x.text) + '</b>' + (G.advice ? '' : '<p class="fine">第一個星期未完，呢個係用預計客流估。</p>') + '</div>';
  if (!ready) return html + apWait();
  if (!q.res.length) return html + '<div class="card"><p>呢個問題暫時冇即刻做得到嘅方案。</p><button class="btn sm" data-act="pgo" data-v="' + q.x.go.join(':') + '">' + h(q.x.btn) + '</button></div>';
  if (!q.res.some(function (o) { return o.ok; })) html += '<p class="fine">以下方案救到嘅錢都唔夠成本，可以先唔做。</p>';
  return html + q.res.map(function (o, m) { return apCard(q.x, o, AP.sel, m); }).join('') +
    '<p class="fine">用你間舖而家嘅狀態試行 12 週（替更只計下星期），同「乜都唔做」比較，取五次平均。每週多賺已扣人工同月費，未扣一次過價錢。每個方案係單獨計，唔可以加埋；做咗一個會重新計。數字係示範估算，未計突發事件。</p>';
}
ACT.apSel = function (b) { AP.sel = +b.dataset.v; renderPanel(true); sfx('click'); };
ACT.apDo = function (b) {
  if (!G || !AP.ready || G.view === 'ctl') return;
  if (AP.key !== apKey()) { renderPanel(true); toast('間舖啱啱有改動，重新計緊'); return; }
  var v = b.dataset.v.split(':'), I = AP.iss[+v[0]], o = I && I.res[+v[1]], s = G.s; if (!o) return;
  if (s.cash < o.r.cost) { toast('現金唔夠：要 ' + $m(o.r.cost) + '，得 ' + $m(s.cash)); sfx('err'); return; }
  if (o.real) o.real(); else { o.go(s); sfx(o.r.cost ? 'cash' : 'click'); }
  G.advDone = (G.advDone || []).filter(function (d) { return d.w >= s.week - 8; }).concat([{ w: s.week, name: o.name }]);
  logMsg('顧問', '照做：' + o.name + (o.r.cost ? '，' + $m(o.r.cost) : '') + '；下星期一起計', 'sys', true);
  TODO.at = 0; renderPanel(true); renderHUD();
};

/* ── 每週總結 ── 星期日收舖就出（下星期未開始計，所以而家做嘅決定趕得切下星期一生效） */
function sumMake() {
  var H = G.s.hist, r = G.wk, p = H.length >= 2 ? H[H.length - 2] : null;
  var pk = function (x) { return x && { profit: x.profit, rev: x.rev, cust: x.cust, lost: x.lost, reg: x.regsNew - x.regsLost, exp: x.exp, rep: x.rep, ownerH: x.ownerH }; };
  G.sum = { week: r.week != null ? r.week : G.s.week - 1, from: isoOf(r.days[0].day), to: isoOf(r.days[6].day), cur: pk(r), prev: pk(p) };
}
function sumRow(k, a, b, good, f) {
  var d = b == null ? null : a - b, z = d == null || Math.abs(d) < 0.5;
  return '<tr><td>' + k + '</td><td class="num">' + f(a) + '</td><td class="num ' + (z ? '' : (d > 0) === good ? 'rcp' : 'neg') + '">' + (d == null ? '—' : z ? '冇變' : (d > 0 ? '▲ ' : '▼ ') + f(Math.abs(d))) + '</td></tr>';
}
function sumHTML() {
  if (G.view === 'ctl') return '<p class="fine">你而家參觀緊隔籬；返自己間舖先睇到。</p>';
  var S = G.sum; if (!S) return '<div class="card"><b>未有總結</b><p class="fine">第一個星期最後一日收舖之後，呢度會有賺蝕、變化同下星期最值得做嘅一件事。</p></div>' + sumAuto();
  var c = S.cur, p = S.prev || {}, n = function (v) { return Math.round(v).toLocaleString(); }, nn = function (v) { return n(v); };
  var html = '<div class="card hi"><div class="row"><b>' + S.from.slice(5).replace('-', '/') + '–' + S.to.slice(5).replace('-', '/') + '</b><span class="fine">第 ' + S.week + ' 週</span></div><p class="sumbig ' + (c.profit >= 0 ? 'rcp' : 'neg') + '">' + (c.profit >= 0 ? '賺 ' : '蝕 ') + $m(Math.abs(c.profit)) + '</p>' +
    (S.prev ? '<p class="fine">比上星期' + (Math.abs(c.profit - p.profit) < 50 ? '差唔多' : (c.profit > p.profit ? '多 ' : '少 ') + $m(Math.abs(c.profit - p.profit))) + '；未計裝修、AI 建置呢類一次過支出</p>' : '<p class="fine">第一個星期，未有得比較；未計一次過支出</p>') + '<p class="fine">已扣平台抽佣、包裝、雜費同 AI 月費，所以會少過左上角嘅老闆利潤。</p></div>' +
    '<div class="card"><b>變化</b><table class="t"><thead><tr><th></th><th>今個星期</th><th>比上星期</th></tr></thead><tbody>' +
    sumRow('營業額', c.rev, p.rev, true, $m) + sumRow('客人', c.cust, p.cust, true, nn) + sumRow('走客', c.lost, p.lost, false, nn) +
    '<tr><td>熟客增減</td><td class="num ' + (Math.round(c.reg) < 0 ? 'neg' : '') + '">' + (Math.round(c.reg) > 0 ? '+' : Math.round(c.reg) < 0 ? '−' : '') + Math.abs(Math.round(c.reg)) + '</td><td>—</td></tr>' +
    sumRow('體驗分', c.exp, p.exp, true, nn) + sumRow('老闆工時', c.ownerH, p.ownerH, false, nn) + '</tbody></table></div>';
  html += '<h4 class="rch">下星期最值得做</h4>';
  if (!apEnsure()) html += apWait();
  else { var b = apBest(); html += b ? '<p class="fine">' + h(b.x.text) + '</p>' + apCard(b.x, b.o, b.n, 0).replace('data-v="' + b.n + ':0"', 'data-v="' + b.n + ':' + b.m + '"') : '<div class="card"><b>照而家咁做就得</b><p class="fine">試過嘅方案都賺唔返成本，暫時唔使使錢。</p></div>'; }
  html += '<div class="chips"><button class="btn sm" data-act="pgo" data-v="advise:plan">睇晒所有方案</button></div>';
  return html + (G.sumHold ? '<button class="btn pri big" data-act="sumGo">繼續下個星期</button>' : '') + sumAuto();
}
function sumAuto() { return '<label class="fine"><input type="checkbox" data-set="weekSum"' + (SET.weekSum !== false ? ' checked' : '') + '> 每個星期完結自動暫停同打開呢頁</label>'; }
ACT.sumGo = function () { G.sumHold = 0; closePanel(); G.paused = false; renderHUD(); };
function sumTry() {
  if (!G || G.title || !G.wk || G.s.bankrupt) return;
  for (var d = G.d + 1; d < 7; d++) if (G.wk.days[d] && G.wk.days[d].open) return; /* 未係最後一個開舖日 */
  sumMake(); G.advice = { week: G.wk.week, list: weeklyAdvice(G.s, G.wk).map(function (x) { return { k: x.k, slot: x.slot, area: x.area, n: x.n, text: x.text, hint: x.hint, go: x.go, btn: x.btn }; }) };
  if (SET.weekSum === false || window.NOPOP || G.demo || G.chal3 || G.view === 'ctl' || document.body.classList.contains('film')) return;
  G.sumHold = 1; G.paused = true; if (PANEL.id === 'advise' && PANEL.sub === 'week') renderPanel(true); else openPanel('advise', 'week'); renderHUD();
}
var _odcAdv = typeof onDayClose === 'function' ? onDayClose : null;
onDayClose = function (rec, p) { if (_odcAdv) _odcAdv(rec, p); sumTry(); };
/* 用速度掣自己繼續，或者過咗去下個星期：唔使再出「繼續」掣 */
var _bwAdv = beginWeek;
beginWeek = function () { if (G) G.sumHold = 0; return _bwAdv.apply(this, arguments); };

defPanel('advise', {
  title: '顧問', subs: [['plan', '解決方案'], ['week', '每週總結'], ['goal', '目標進度', function () { var P = G.view !== 'ctl' && !G.goalDone && goalProg(G.s); return P && (P.st === 'warn' || P.st === 'bad') ? '!' : ''; }]],
  render: function (sub) { return sub === 'week' ? sumHTML() : sub === 'goal' ? goalHTML() : apPlanHTML(); }
});
DOCK.splice(1, 0, ['advise', '顧問', 'V']);
PANEL_REL['advise:plan'] = [['report:pay', '回本比較'], ['staff:rec', '建議聘請'], ['ai:adv', 'AI 試算']];
PANEL_REL['advise:week'] = [['biz:week', '本週收支'], ['fin:month', '每月經營']];
PANEL_REL['advise:goal'] = [['fin:month', '每月經營'], ['biz:regs', '熟客']];

/* 英文：呢版嘅字、方案名同問題。方案嘅說明句同全個遊戲一樣，未譯嘅顯示書面語 */
(function () {
  var D = { '解決方案': 'Options', '每週總結': 'Week summary', '目標進度': 'Goal progress', 'AI 試算': 'AI estimate', '本週收支': 'This week\'s accounts', '睇方案': 'See options', '睇晒所有方案': 'See all options',
    '試緊每個方案': 'Trying out each option', '建議': 'Recommended', '值得': 'Worth it', '現金會唔夠': 'Cash would run out', '幫助好細': 'Little effect', '回本慢': 'Slow payback', '救到但蝕': 'Helps, but loses money', '改善到但蝕': 'Helps, but loses money', '效果唔穩定': 'Unreliable',
    '價錢': 'Price', '免費': 'Free', '每週救回': 'Saved / week', '下星期救回': 'Saved next week', '下星期多賺': 'Extra profit next week', '每週多咗客': 'More customers / week', '衛生分': 'Hygiene score', '12 週後': 'after 12 weeks',
    '照做': 'Do it', '現金唔夠': 'Not enough cash', '去建議聘請自己調': 'Open Who to hire', '去AI 部署自己調': 'Adjust in AI', '去宣傳同優惠自己調': 'Adjust in Promotion', '去廚房自己調': 'Adjust in Kitchen', '去設備自己調': 'Adjust in Equipment', '去座位自己調': 'Adjust in Seats', '去請人自己調': 'Adjust in Hire', '去培訓兼任自己調': 'Adjust in Training', '去員工自己調': 'Adjust in Staff', '去入貨自己調': 'Adjust in Supplies',
    '已經安排（下星期一起計）': 'Arranged (starts next Monday)', '暫時冇大問題': 'No big problems for now', '冇邊個時段走好多客，亦冇人想辭職。每個星期會再睇一次。': 'No time slot is losing many customers and nobody wants to quit. This is checked again every week.',
    '第一個星期未完，呢個係用預計客流估。': 'The first week is not over yet, so this uses expected customers.', '呢個問題暫時冇即刻做得到嘅方案。': 'Nothing can be done about this right away.', '以下方案救到嘅錢都唔夠成本，可以先唔做。': 'None of these options earns back its cost, so you can skip them for now.',
    '用你間舖而家嘅狀態試行 12 週（替更只計下星期），同「乜都唔做」比較，取五次平均。每週多賺已扣人工同月費，未扣一次過價錢。每個方案係單獨計，唔可以加埋；做咗一個會重新計。數字係示範估算，未計突發事件。': 'Each option is tried out for 12 weeks on your shop as it is now (temps: next week only) and compared with doing nothing, averaged over five runs. Extra profit is after pay and monthly fees, before the one-off price. Options are worked out one by one, so do not add them up. All figures are demo estimates and leave out random events.',
    '未有總結': 'No summary yet', '第一個星期最後一日收舖之後，呢度會有賺蝕、變化同下星期最值得做嘅一件事。': 'After closing on the last day of the first week, this page shows profit or loss, what changed, and the one thing most worth doing next week.',
    '已扣平台抽佣、包裝、雜費同 AI 月費，所以會少過左上角嘅老闆利潤。': 'After platform fees, packaging, sundries and AI fees, so it is lower than the owner profit shown at top left.', '變化': 'What changed', '今個星期': 'This week', '比上星期': 'vs last week', '營業額': 'Sales', '客人': 'Customers', '走客': 'Walked out', '熟客增減': 'Regulars gained or lost', '體驗分': 'Experience', '老闆工時': 'Owner hours', '冇變': 'No change', '第一個星期，未有得比較；未計一次過支出': 'First week, nothing to compare with yet. One-off costs not included.',
    '下星期最值得做': 'Most worth doing next week', '照而家咁做就得': 'Carry on as you are', '試過嘅方案都賺唔返成本，暫時唔使使錢。': 'None of the options tried would earn back its cost, so there is no need to spend now.', '繼續下個星期': 'On to next week', '每個星期完結自動暫停同打開呢頁': 'Pause and open this page at the end of each week',
    '進行中': 'In progress', '達標緊': 'On track', '就快唔達標': 'At risk', '已經做唔到': 'Out of reach', '熟客留存': 'Regulars kept', '全年盈虧': 'Profit this year', '老闆每週返工': 'Owner hours / week', '每月盈虧': 'Monthly profit', '連續達標': 'Months in a row', '祥哥': 'Master Cheung', '仲喺度': 'Still here', '走咗': 'Left', '唔可以炒': 'Must not be fired',
    '唔可以蝕': 'must not lose money', '要賺錢': 'must make money', '要 66 個鐘以下': 'needs 66 h or less', '做滿 4 週先估到年尾': 'Year-end forecast after 4 full weeks', '數字計埋今個星期嘅預計。': 'Figures include this week\'s forecast.',
    '今年到而家蝕緊錢': 'Losing money so far this year', '照而家咁蝕，年尾會變負數': 'At this rate, the year will end in a loss', '祥哥已經唔喺度，呢個目標做唔到': 'Master Cheung has left, so this goal is out of reach',
    '呢個開局係示範，冇限期目標。': 'This is a demo start with no timed goal.', '目標已經結算': 'Goal already settled', '你而家參觀緊隔籬；返自己間舖先睇到。': 'You are visiting next door. Go back to your shop to see this.',
    '12 個月內，老闆每週返工減到 66 個鐘以下（每日少做大約 3 個鐘），而且連續 3 個月唔蝕錢': 'Within 12 months, cut the owner to 66 h a week or less (about 3 h less a day) without losing money, 3 months in a row',
    '9 個月內連續兩個月轉虧為盈，唔可以炒祥哥': 'Within 9 months, turn a profit two months in a row without firing Master Cheung',
    '9 個月內連續兩個月轉虧為盈，唔可以炒': 'Within 9 months, turn a profit two months in a row without firing ', '待處理': 'To do', '菜牌': 'Menu', '空間': 'Space' };
  for (var k in D) if (!EN_DICT[k]) EN_DICT[k] = D[k];
  var E = function (w) { return EN_DICT[w] || w; }, low = function (w) { return E(w).toLowerCase(); };
  var IS = { '做唔切': 'Too busy', '未保本': 'Not breaking even', '辭職風險': 'Quitting', '熟客流失': 'Losing regulars', '食材貴': 'Food cost', '衛生': 'Hygiene' };
  var PN = {}; [['offpeak', 'Off-peak discount (10% off before 11:30 and after 13:45)'], ['eld', 'Senior breakfast ($4 off for 65+)'], ['teaset', 'Afternoon tea set ($32, drink and toast)'], ['soup', 'Free soup at dinner, small dish for $8 more'], ['early', 'Early-bird breakfast ($4 off before 8:00)']].forEach(function (x) { if (DEAL[x[0]]) PN[DEAL[x[0]].name] = x[1]; });
  [['fb', 'Posts in the estate Facebook and WhatsApp groups'], ['flyer', 'Flyers at the door'], ['ig', 'Instagram and Threads posts']].forEach(function (x) { if (PROMO[x[0]]) PN[PROMO[x[0]].name] = x[1]; });
  for (k in PN) if (!EN_DICT[k]) EN_DICT[k] = PN[k];
  var KN = { '爐頭': 'stove', '備菜枱': 'prep table', '洗碗盆': 'dish sink', '雪櫃': 'fridge' }, QN = { '強力抽油煙機': 'a strong range hood', '樓面電視': 'a dining room TV', '音響（背景音樂）': 'a sound system' };
  var AN = { '落單': 'ordering', '出單排序': 'kitchen order queue', '衛生紀錄': 'hygiene records', '自家外賣': 'own takeaway', '熟客會員': 'member programme', '社交媒體': 'social media', '損耗追蹤': 'waste tracking', '入貨格價': 'supply price check' }, DN = { '一': 'Mon', '二': 'Tue', '三': 'Wed', '四': 'Thu', '五': 'Fri', '六': 'Sat', '日': 'Sun' };
  EN_PAT.push(
    [/^(\d)\. (做唔切|未保本|辭職風險|熟客流失|食材貴|衛生)$/, function (_, n, a) { return n + '. ' + IS[a]; }],
    [/^(早餐|午市|下午茶|晚市)(坐滿|(?:廚房|水吧|樓面|洗碗)做唔切)，成個星期走咗 ([\d,]+) 位客（約 (\$[\d,]+)）$/, function (_, a, b, n, m) { return (b === '坐滿' ? 'Seats are full' : E(b.slice(0, 2)) + ' cannot keep up') + ' at ' + low(a) + ': ' + n + ' customers lost this week (about ' + m + ')'; }],
    [/^未保本：營業額仲差 (\$[\d,]+)，老闆要貼 (\$[\d,]+)$/, 'Not breaking even: sales are $1 short and the owner has to put in $2'],
    [/^今個星期少咗 (\d+) 個熟客（.+）$/, '$1 regulars lost this week'], [/^食材成本率 (\d+)%，比一般（約 32%）高$/, 'Food cost is $1% of sales, above the usual 32% or so'], [/^衛生分得 (\d+)，巡查扣分會停牌$/, 'Hygiene score is only $1. A failed inspection can close the shop'],
    [/^(.+?)( 等 \d+ 人)?好大機會辭工（(.+)）$/, function (_, n, m, y) { var Y = { '士氣好低': 'very low morale', '士氣低': 'low morale', '同人唔夾': 'does not get on with a colleague', '好朋友走咗': 'a close friend left', '本身想轉行': 'wants to change trade', '擔心 AI 搶工': 'worried AI will take the job' }; return n.replace('、', ', ') + (m ? ' and others (' + m.replace(/\D/g, '') + ' in all)' : '') + ' may well quit: ' + y.split('、').map(function (w) { return Y[w] || w.replace(/^一星期做 (\d+) 個鐘$/, 'works $1 h a week'); }).join(', '); }],
    [/^要 (\d+)% 以上$/, 'needs $1% or more'], [/^熟客留存已經低過 (\d+)%$/, 'Regulars kept is already below $1%'], [/^照而家咁走熟客，年尾會低過 (\d+)%$/, 'At this rate, regulars kept will end the year below $1%'],
    [/^一年內熟客留存 (\d+)% 以上，捱過兩餸飯開喺隔籬，全年唔蝕錢$/, 'Keep $1% or more of your regulars for a year with a two-dish rice shop next door, without losing money over the year'],
    [/^另外仲有 (\d+) 個問題$/, '$1 more to look at'],
    [/^AI 部署：(.+) L(\d)$/, function (_, a, n) { return 'Deploy AI: ' + (AN[a] || trZH(a)) + ' L' + n; }], [/^加一個(.+)$/, function (_, a) { return 'Add a ' + (KN[a] || trZH(a)); }], [/^裝(.+)$/, function (_, a) { return 'Install ' + (QN[a] || trZH(a)); }],
    [/^請(廚師|水吧|樓面|洗碗)替更：星期([一二三四五六日])(?:、([一二三四五六日]))?(.*)$/, function (_, r, a, b, sh) { return 'Get a ' + low(r) + ' temp: ' + DN[a] + (b ? ' and ' + DN[b] : '') + (sh ? ', ' + low(sh) : ''); }],
    [/^請(.+)（(全職|兼職)(廚師|水吧|樓面|洗碗)）$/, function (_, n, t, r) { return 'Hire ' + n + ' (' + low(t) + ' ' + low(r) + ')'; }],
    [/^培訓(.+)兼做(.+)$/, function (_, n, a) { return 'Train ' + n + ' to help at ' + low(a); }], [/^送(.+)去技術培訓$/, 'Send $1 on skills training'],
    [/^加(.+)人工 (\$[\d,]+)／(月|小時)$/, function (_, n, m, u) { return 'Raise ' + n + ' by ' + m + (u === '月' ? '/month' : '/hour'); }],
    [/^(加方枱|加窗邊高櫈|收窄通道加枱)：座位 (\d+) → (\d+)$/, function (_, a, x, y) { return ({ '加方枱': 'Add square tables', '加窗邊高櫈': 'Add window stools', '收窄通道加枱': 'Narrow the aisles, add tables' })[a] + ': seats ' + x + ' → ' + y; }],
    [/^入貨改去街市現金買$/, 'Buy supplies at the wet market, in cash'],
    [/^(.+)（(\d+) 週）$/, function (_, a, n) { return (PN[a] || trZH(a)) + ' (' + n + ' weeks)'; }],
    [/^每週 (\$[\d,]+)$/, '$1/week'], [/^(\$[\d,]+) ＋ 每週 (\$[\d,]+)$/, '$1 + $2/week'], [/^(\$[\d,]+) ＋ (\$[\d,]+)$/, '$1 + $2'], [/^([+−]?\d+) 位客$/, '$1 customers'], [/^([+−]\d+) 位$/, '$1'],
    [/^賺 (\$[\d,]+)$/, 'Profit $1'], [/^蝕 (\$[\d,]+)$/, 'Loss $1'], [/^比上星期差唔多；.+$/, 'About the same as last week. Renovation, AI setup and other one-off costs not included.'],
    [/^比上星期(多|少) (\$[\d,]+)；.+$/, function (_, a, m) { return m + (a === '多' ? ' more' : ' less') + ' than last week. Renovation, AI setup and other one-off costs not included.'; }],
    [/^([▲▼] \$?[\d,]+)$/, '$1'], [/^照最近 4 週咁走，年尾大約 (.+)$/, 'At the pace of the last 4 weeks, about $1 at year end'], [/^要連續 (\d) 個月$/, 'needs $1 months in a row'], [/^(\d) 個月$/, '$1 months'], [/^最近 (\d+) 週平均$/, 'average of the last $1 weeks'],
    [/^按最近 (\d+) 週推一個月，未計一次過支出$/, 'one month at the pace of the last $1 weeks, one-off costs not included'], [/^做滿四週嘅月先計；仲有 (\d+) 週$/, 'only months with four full weeks count; $1 weeks left'],
    [/^剩返嘅時間唔夠連續 (\d) 個月$/, 'Not enough time left for $1 months in a row'], [/^最多仲可以遲 (\d+) 週開始達標$/, 'You must start meeting the target within $1 weeks'],
    [/^(熟客留存|老闆每週返工|每月盈虧) .+・.+$/, function (t) { return t.split('・').map(function (p) { var i = p.indexOf(' '); return E(p.slice(0, i)) + ' ' + trEN(p.slice(i + 1)); }).join(' · '); }]);
})();
