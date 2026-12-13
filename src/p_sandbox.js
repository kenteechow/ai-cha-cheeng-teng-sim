/* p_sandbox.js — 沙盒模擬器：唔玩遊戲都可以直接試數。
   12 個月現金、每月帳、AI 帳單、敏感度龍捲風圖、蒙地卡羅、策略比較、數據來源。 */
var SB = {
  op: 'B', strat: 'smart', seed: 1, years: 1, tab: 'over', res: null, cache: {},
  tune: { demand: 1, spend: 1, food: 1, rent: 1, wage: 1, aiFee: 1, plat: 1, churn: 1 }
};
var TUNE_DEF = [
  ['demand', '客量'], ['spend', '平均消費'], ['food', '食材成本率'], ['rent', '舖租'],
  ['wage', '人工'], ['aiFee', 'AI 月費'], ['plat', '平台抽佣'], ['churn', '熟客流失率']
];
var TABS = [['over', '概覽'], ['month', '每月帳'], ['ai', 'AI 帳單'], ['tornado', '敏感度'], ['mc', '蒙地卡羅'], ['cmp', '策略比較'], ['pay', '回本比較'], ['src', '數據來源同假設']];

function $(q, el) { return (el || document).querySelector(q); }
function money(n, sign) { var a = Math.abs(Math.round(n)); var s = '$' + a.toLocaleString('en-US'); return n < 0 ? '−' + s : (sign && n > 0 ? '+' + s : s); }
function kmoney(n) { var a = Math.abs(n), s; s = a >= 1e6 ? (a / 1e6).toFixed(2) + 'M' : a >= 1e3 ? Math.round(a / 1e3) + 'k' : Math.round(a) + ''; return (n < 0 ? '−$' : '$') + s; }
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

/* ── 模擬（套用微調） ── */
function withTune(tune, fn) {
  var old = { food: TUNE.food, aiFee: TUNE.aiFee, plat: TUNE.plat, churn: TUNE.churn };
  TUNE.food = tune.food; TUNE.aiFee = tune.aiFee; TUNE.plat = tune.plat; TUNE.churn = tune.churn;
  try { return fn(); } finally { for (var k in old) TUNE[k] = old[k]; }
}
function tweakOf(tune) {
  return function (s) {
    for (var g in s.regs) { s.regs[g] *= tune.demand; s.regs0[g] *= tune.demand; s.walk[g] *= tune.demand; }
    s.take.plat *= tune.demand; s.take.own *= tune.demand;
    for (var k in s.shop.price) s.shop.price[k] *= tune.spend;
    s.shop.rent *= tune.rent;
    s.staff.forEach(function (p) { if (p.wage) p.wage *= tune.wage; if (p.hourly) p.hourly *= tune.wage; });
  };
}
function simOnce(op, strat, seed, weeks, tune, opts) {
  opts = opts || {};
  return withTune(tune, function () { return runSim(op, strat, seed, weeks, { tweak: tweakOf(tune), ledger: opts.ledger, control: opts.control }); });
}
function yearProfit(s) { return monthRows(s).reduce(function (a, r) { return a + r.profit; }, 0); }

/* ── 版面 ── */
function sbRender() {
  var root = $('#sb'); if (!root) return;
  var o = OPENING[SB.op];
  root.innerHTML =
    '<div class="sb-top"><div><div class="sb-brand">hoslab · AI 重構茶餐廳</div><h1 class="sb-title">沙盒模擬器</h1></div><span class="sb-ver">' + VERSION + '</span><div class="sb-sp"></div>' +
    '<button class="pill" data-act="sbTheme">切換深淺色</button></div>' +
    '<div class="sb-ctrl">' +
    '<div class="sb-group"><label>開局</label>' + OPENINGS.map(function (x) { return '<button class="pill' + (x.id === SB.op ? ' on' : '') + '" data-act="sbOp" data-v="' + x.id + '">' + x.id + ' ' + esc(x.name) + '</button>'; }).join('') + '</div>' +
    '<div class="sb-group"><label>策略</label><select data-in="strat">' + Object.keys(STRATS).map(function (k) { return '<option value="' + k + '"' + (k === SB.strat ? ' selected' : '') + (SB.op === 'D' && k !== 'none' ? ' disabled' : '') + '>' + esc(STRATS[k].name) + '</option>'; }).join('') + '</select></div>' +
    '<div class="sb-group"><label>年數</label>' + [1, 2].map(function (y) { return '<button class="pill' + (SB.years === y ? ' on' : '') + '" data-act="sbYears" data-v="' + y + '">' + y + ' 年</button>'; }).join('') + '</div>' +
    '<div class="sb-group"><label>隨機種子</label><input type="number" min="1" max="9999" value="' + SB.seed + '" data-in="seed"></div>' +
    '</div>' +
    '<details class="sb-tune"' + (SB.tuneOpen ? ' open' : '') + '><summary>假設微調（全部 1.00＝預設；用嚟試「如果呢個數錯咗會點」）</summary><div class="tune-grid">' +
    TUNE_DEF.map(function (t) { return '<div class="tune-row"><span>' + t[1] + '</span><input type="range" min="0.7" max="1.3" step="0.05" value="' + SB.tune[t[0]] + '" data-tune="' + t[0] + '"><output>×' + SB.tune[t[0]].toFixed(2) + '</output></div>'; }).join('') +
    '</div><button class="pill" data-act="sbTuneReset">還原預設</button></details>' +
    '<div class="card" style="padding:10px 14px"><b>' + esc(o.shopName) + '</b>　<span style="color:var(--text-secondary)">' + esc(o.place) + ' · 難度 ' + o.diff + '</span><div class="note" style="margin-top:4px">' + esc(o.story) + '</div><div class="note"><b style="color:var(--text-primary)">目標：</b>' + esc(o.goal.text) + '</div></div>' +
    '<div class="tabs">' + TABS.map(function (t) { return '<button class="pill' + (SB.tab === t[0] ? ' on' : '') + '" data-act="sbTab" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
    '<div id="sbBody"></div>';
  if (SB.op === 'D' && SB.strat !== 'none') SB.strat = 'none';
  sbBody();
}
function sbBody() {
  var el = $('#sbBody'); if (!el) return;
  if (SB.tab === 'over') return tabOver(el);
  if (SB.tab === 'month') return tabMonth(el);
  if (SB.tab === 'ai') return tabAI(el);
  if (SB.tab === 'tornado') return tabTornado(el);
  if (SB.tab === 'mc') return tabMC(el);
  if (SB.tab === 'cmp') return tabCmp(el);
  if (SB.tab === 'pay') return tabPay(el);
  if (SB.tab === 'src') return tabSrc(el);
}
function mainRun() {
  var key = [SB.op, SB.strat, SB.seed, SB.years, JSON.stringify(SB.tune)].join('|');
  if (SB.res && SB.res.key === key) return SB.res;
  var r = simOnce(SB.op, SB.strat, SB.seed, 52 * SB.years, SB.tune, { ledger: true, control: true });
  r.key = key; SB.res = r; return r;
}

/* ── 概覽 ── */
function tabOver(el) {
  var r = mainRun(), s = r.s, c = r.c;
  var yp = yearProfit(s), cp = yearProfit(c);
  var last = s.hist.slice(-8), avg = function (a, f) { return a.reduce(function (x, y) { return x + f(y); }, 0) / Math.max(1, a.length); };
  var ownerH = avg(last, function (h) { return h.ownerH; }), ownerH0 = avg(s.hist.slice(0, 4), function (h) { return h.ownerH; });
  var r0 = 0, r1 = 0; for (var k in s.regs0) { r0 += s.regs0[k]; r1 += s.regs[k]; }
  var cr1 = 0; for (var k2 in c.regs) cr1 += c.regs[k2];
  var g = r.goal;
  el.innerHTML =
    '<div class="tiles">' +
    tile('盈虧（' + SB.years + ' 年）', money(yp), '對照店 ' + money(cp)) +
    tile('期尾現金', money(s.cash), '開局 ' + money(OPENING[OPENING[SB.op].base || SB.op].cash) + '；小金庫 ' + money(s.purse)) +
    tile('老闆每週工時', Math.round(ownerH) + ' 個鐘', '頭 4 週 ' + Math.round(ownerH0) + ' 個鐘') +
    tile('熟客留存', Math.round(r1 / r0 * 100) + '%', '對照店 ' + Math.round(cr1 / r0 * 100) + '%') +
    tile('目標', '<span class="badge ' + (g.ok ? 'ok' : 'no') + '"><span class="ic">' + (g.ok ? '✓' : '✗') + '</span>' + (g.ok ? '達標' : '未達標') + '</span>', esc(g.detail)) +
    '</div>' +
    '<div class="card"><h3>累計盈虧（每週）</h3><p class="sub">實線係你間舖；虛線係隔籬唔用 AI 嘅傳統對照店（同規模、跟足你嘅收費同營業時間、做唔切先請人）。已計 AI 建置費同月費。</p>' +
    '<div class="legend"><span><i style="border-color:var(--series-1)"></i>你（' + esc(STRATS[SB.strat].name) + '）</span><span><i class="dash" style="border-color:var(--series-2)"></i>對照店</span></div>' +
    '<div class="chart" id="chCum"></div></div>' +
    '<div class="grid2"><div class="card"><h3>每日客量</h3><p class="sub">堂食加外賣，每週平均。</p><div class="legend"><span><i style="border-color:var(--series-1)"></i>你</span><span><i class="dash" style="border-color:var(--series-2)"></i>對照店</span></div><div class="chart" id="chCust"></div></div>' +
    '<div class="card"><h3>客人體驗分（0–100）</h3><p class="sub">等候、走客、落錯單、出品、衛生、AI 答錯都會扣分；影響口碑同熟客會唔會走。</p><div class="legend"><span><i style="border-color:var(--series-1)"></i>你</span><span><i class="dash" style="border-color:var(--series-2)"></i>對照店</span></div><div class="chart" id="chExp"></div></div></div>' +
    '<div class="card"><h3>呢個策略做咗咩</h3><p class="sub">' + esc(STRATS[SB.strat].desc) + '</p><ul class="acts">' + actList(s) + '</ul></div>';
  var labels = s.hist.map(function (h) { return isoOf(h.day0).slice(5); });
  var cum = function (hs) { var a = 0, out = []; hs.forEach(function (h, i) { a += h.profit; out.push(a); }); return out; };
  /* 一次性（AI 建置）要計入累計 */
  var cumYou = cumWithOneOff(s), cumCtl = cum(c.hist);
  lineChart($('#chCum'), { labels: labels, fmt: kmoney, zero: true, series: [{ name: '你', color: 'var(--series-1)', values: cumYou }, { name: '對照店', color: 'var(--series-2)', dash: true, values: cumCtl }] });
  lineChart($('#chCust'), { labels: labels, fmt: function (v) { return Math.round(v) + ' 位'; }, height: 220, series: [{ name: '你', color: 'var(--series-1)', values: s.hist.map(function (h) { return h.cust / 7; }) }, { name: '對照店', color: 'var(--series-2)', dash: true, values: c.hist.map(function (h) { return h.cust / 7; }) }] });
  lineChart($('#chExp'), { labels: labels, fmt: function (v) { return v.toFixed(0) + ' 分'; }, height: 220, yMin: 0, yMax: 100, series: [{ name: '你', color: 'var(--series-1)', values: s.hist.map(function (h) { return h.exp; }) }, { name: '對照店', color: 'var(--series-2)', dash: true, values: c.hist.map(function (h) { return h.exp; }) }] });
}
/* 累計盈虧：每週經營盈虧，再喺該月第一週扣埋一次性收支（AI 建置費） */
function cumWithOneOff(s) {
  var a = 0, seen = {};
  return s.hist.map(function (h) {
    a += h.profit;
    if (!seen[h.month]) { seen[h.month] = 1; a += s.months[h.month] ? s.months[h.month].oneOff : 0; }
    return a;
  });
}
function tile(k, v, d) { return '<div class="tile"><div class="k">' + k + '</div><div class="v num">' + v + '</div><div class="d">' + d + '</div></div>'; }
function actList(s) {
  var items = [];
  if (SB.strat === 'smart') {
    var plan = SMART_PLAN[s.op] || {};
    Object.keys(plan).forEach(function (w) { plan[w].forEach(function (x) { items.push([+w, actText(x)]); }); });
  } else if (SB.strat === 'allL2' || SB.strat === 'allL3') items.push([0, DEPTS.length + ' 個崗位全部上 ' + (SB.strat === 'allL2' ? 'L2' : 'L3') + '，保留人工審核；QR 落單（長者可以照舊叫人）']);
  else if (SB.strat === 'lean') items.push([0, '全部上 L3、關晒人工審核、強制掃碼落單、有人辭職唔補']);
  else items.push([0, '乜都唔做：唔用 AI，有人辭職就請返']);
  s.log.filter(function (l) { return /辭職|違例|吊銷|兩餸飯/.test(l[1]); }).slice(0, 8).forEach(function (l) { items.push([Math.floor(l[0] / 7), l[1]]); });
  items.sort(function (a, b) { return a[0] - b[0]; });
  return items.map(function (x) { return '<li><b>第 ' + (x[0] + 1) + ' 週</b>　' + esc(x[1]) + '</li>'; }).join('');
}
function actText(x) {
  if (x[0] === 'ai') return 'AI「' + DEPT[x[1]].name + '」上 L' + x[2] + '（' + KIND_NAME[DEPT[x[1]].kind] + '）';
  if (x[0] === 'qr') return '落單：' + (x[1] === 'mixed' ? '後生客掃碼、長者照舊人手' : x[1] === 'forced' ? '全部強制掃碼' : '全部人手');
  if (x[0] === 'ptShift') return x[1] + ' 改返 ' + hm(x[2]) + '–' + hm(x[3]);
  if (x[0] === 'ownerShift') return '老闆改返 ' + hm(x[1]) + '–' + hm(x[2]) + '（早啲收工）';
  if (x[0] === 'hirePt') return '請兼職 ' + x[1] + '（' + hm(x[2]) + '–' + hm(x[3]) + '）';
  if (x[0] === 'noReplace') return '樓面同洗碗有人走唔補（全店最少留 ' + x[2] + ' 人）';
  return x.join(' ');
}
function hm(h) { var m = Math.round((h % 1) * 60); return Math.floor(h) + ':' + (m < 10 ? '0' : '') + m; }

/* ── 每月帳 ── */
function tabMonth(el) {
  var r = mainRun(), s = r.s, rows = monthRows(s);
  var tot = {}; var keys = ['rev', 'food', 'wage', 'rent', 'util', 'plat', 'aifee', 'aierr', 'oneOff', 'profit', 'div'];
  var line = function (row) {
    var M = row.M;
    var v = { rev: M.rev, food: -M.food, wage: -(M.wage + M.mpf), rent: -M.rent, util: -(M.util + M.misc + M.other), plat: -(M.plat + M.pack), aifee: -M.aifee, aierr: -M.aierr, oneOff: M.oneOff, profit: row.profit, div: M.div };
    keys.forEach(function (k) { tot[k] = (tot[k] || 0) + v[k]; });
    return '<tr><td>' + row.label + (row.weeks < 4 ? '（不足月）' : '') + '</td>' + keys.map(function (k) { return '<td class="' + (v[k] < 0 && k === 'profit' ? 'neg' : '') + '">' + money(v[k]) + '</td>'; }).join('') + '</tr>';
  };
  var body = rows.map(line).join('');
  el.innerHTML = '<div class="card"><h3>每月盈虧</h3><p class="sub">藍色賺錢、紅色蝕錢。已計 AI 建置費（一次性）同月費；分紅係利潤一半轉入老闆小金庫（唔計入盈虧）。</p>' +
    '<div class="legend"><span><i class="box" style="background:var(--pos)"></i>賺</span><span><i class="box" style="background:var(--neg)"></i>蝕</span></div><div class="chart" id="chMon"></div></div>' +
    '<div class="card"><h3>每月帳目</h3><div class="tw"><table class="t"><thead><tr><th>月份</th><th>營業額</th><th>食材</th><th>人工＋強積金</th><th>舖租</th><th>水電煤雜項</th><th>平台佣＋包裝</th><th>AI 月費</th><th>AI 出錯</th><th>一次性</th><th>盈虧</th><th>分紅</th></tr></thead><tbody>' + body +
    '<tr class="sum"><td>合計</td>' + keys.map(function (k) { return '<td class="' + (tot[k] < 0 && k === 'profit' ? 'neg' : '') + '">' + money(tot[k]) + '</td>'; }).join('') + '</tr></tbody></table></div></div>';
  barChart($('#chMon'), { items: rows.map(function (x) { return { label: (x.m % 12 + 1) + '月', value: x.profit, tip: x.label + '：' + money(x.profit) + '<br>營業額 ' + money(x.rev) }; }), fmt: kmoney, polarity: true });
}

/* ── AI 帳單 ── */
function tabAI(el) {
  var r = mainRun(), s = r.s, H = s.hist.filter(function (h) { return h.led; });
  if (SB.strat === 'none' && SB.op !== 'D') { el.innerHTML = '<div class="card"><h3>AI 帳單</h3><p class="sub">「乜都唔做」冇用 AI。揀第二個策略先有帳單。</p></div>'; return; }
  var last = H.slice(-12), avg = function (f) { return last.reduce(function (a, h) { return a + f(h.led); }, 0) / Math.max(1, last.length); };
  var wkM = 52 / 12;
  var tH = avg(function (l) { return l.timeH; }), tC = avg(function (l) { return l.timeCash; }), ea = avg(function (l) { return l.earn; }), cu = avg(function (l) { return l.cut; });
  var fee = avg(function (l) { return l.fee; }), set = avg(function (l) { return l.setup; }), er = avg(function (l) { return l.err; }), net = avg(function (l) { return l.net; });
  var nA = avg(function (l) { return l.noAI.ownerH; }), oH = last.reduce(function (a, h) { return a + h.ownerH; }, 0) / Math.max(1, last.length);
  el.innerHTML = '<div class="card"><h3>AI 帳單（最近 12 週平均，折合每月）</h3><p class="sub">每一組係「同一週、同一班客，冇咗呢組 AI 會點」嘅差別。三組加埋唔一定等於淨效益，因為各組會互相影響。</p>' +
    '<div class="ledger">' +
    '<div class="lg"><div class="h">節省時間<span>每週 ' + tH.toFixed(0) + ' 個鐘</span></div><ul><li>折合人工約 ' + money(tH * 95 * wkM) + '／月（<b>慳出嚟嘅鐘唔係現金</b>）</li><li>變成現金嘅部分：' + money(tC * wkM, true) + '／月（做得切多咗客、少咗加班）</li><li>老闆每週工時：' + Math.round(oH) + ' 個鐘（冇 AI ' + Math.round(nA) + ' 個鐘）</li></ul></div>' +
    '<div class="lg"><div class="h">增加收入<span>' + money(ea * wkM, true) + '／月</span></div><ul><li>自家外賣、熟客會員、社交媒體、時段定價、到會</li><li>已扣食材，未扣月費</li></ul></div>' +
    '<div class="lg"><div class="h">慳成本<span>' + money(cu * wkM, true) + '／月</span></div><ul><li>損耗、入貨格價、水電煤、新人上手</li></ul></div>' +
    '</div>' +
    '<div class="tw" style="margin-top:12px"><table class="t"><tbody>' +
    '<tr><td>AI 月費</td><td>' + money(-fee * wkM) + '</td></tr>' +
    '<tr><td>建置費攤分（一年）</td><td>' + money(-set * wkM) + '</td></tr>' +
    '<tr><td>AI 出錯損失（冇人工審核會多啲）</td><td>' + money(-er * wkM) + '</td></tr>' +
    '<tr class="sum"><td>淨效益（同一週冇任何 AI 比較）</td><td class="' + (net < 0 ? 'neg' : '') + '">' + money(net * wkM, true) + '／月</td></tr>' +
    '</tbody></table></div><p class="note">淨效益唔可以全部歸因於 AI：同一間舖、同一班客，只係將 AI 拎走嚟比較。熟客多咗或者少咗嘅長遠效果，睇「概覽」嗰條累計線。</p></div>' +
    '<div class="card"><h3>每週淨效益</h3><p class="sub">頭幾週係磨合期（效率由一半升到足額），加上建置費攤分，通常係負數。</p><div class="legend"><span><i class="box" style="background:var(--pos)"></i>賺</span><span><i class="box" style="background:var(--neg)"></i>蝕</span></div><div class="chart" id="chNet"></div></div>' +
    '<div class="card"><h3>部署咗嘅崗位</h3><div class="tw"><table class="t"><thead><tr><th>崗位</th><th class="l">組別</th><th class="l">等級</th><th>月費</th><th class="l">人工把關</th></tr></thead><tbody>' +
    DEPTS.filter(function (d) { return lvOf(s, d.id) > 0; }).map(function (d) { var l = lvOf(s, d.id), L = d.levels[l - 1]; return '<tr><td>' + d.seal + ' ' + d.name + '</td><td class="l">' + KIND_NAME[d.kind] + '</td><td class="l">L' + l + ' ' + esc(L.title) + '</td><td>' + money(L.fee) + '</td><td class="l">' + esc(L.guard) + '</td></tr>'; }).join('') +
    '</tbody></table></div></div>';
  barChart($('#chNet'), { items: H.map(function (h, i) { return { label: (i % 4 === 0 ? isoOf(h.day0).slice(5) : ''), value: h.led.net, tip: isoOf(h.day0) + ' 嗰週<br>淨效益 ' + money(h.led.net) }; }), fmt: kmoney, polarity: true, thin: true });
}

/* ── 敏感度（龍捲風圖） ── */
function tabTornado(el) {
  el.innerHTML = '<div class="card"><h3>敏感度：邊個假設最影響結果？</h3><p class="sub">每個假設各自 −20% 同 +20%，其他唔變，睇 ' + SB.years + ' 年盈虧變幾多。最長嗰條就係最需要真人訪問核實嘅數（見 INTERVIEW.md）。</p>' +
    '<div class="legend"><span><i class="box" style="background:var(--neg)"></i>假設 −20%</span><span><i class="box" style="background:var(--pos)"></i>假設 +20%</span></div><div class="chart" id="chTor"><p class="note">計緊…</p></div></div>';
  setTimeout(function () {
    var base = yearProfit(simOnce(SB.op, SB.strat, SB.seed, 52 * SB.years, SB.tune).s);
    var rows = TUNE_DEF.map(function (t) {
      var lo = Object.assign({}, SB.tune), hi = Object.assign({}, SB.tune);
      lo[t[0]] *= 0.8; hi[t[0]] *= 1.2;
      return { name: t[1], lo: yearProfit(simOnce(SB.op, SB.strat, SB.seed, 52 * SB.years, lo).s) - base, hi: yearProfit(simOnce(SB.op, SB.strat, SB.seed, 52 * SB.years, hi).s) - base };
    }).sort(function (a, b) { return (Math.abs(b.hi - b.lo)) - (Math.abs(a.hi - a.lo)); });
    tornado($('#chTor'), rows, base);
  }, 30);
}

/* ── 蒙地卡羅 ── */
function tabMC(el) {
  var N = 100;
  el.innerHTML = '<div class="card"><h3>蒙地卡羅：跑 ' + N + ' 次，結果幾分散？</h3><p class="sub">每次隨機事件（打風、巡查、辭職、雪櫃壞、客量起跌）唔同。同時跑「乜都唔做」做比較。</p><div id="mcOut"><p class="note">計緊… <span id="mcP">0</span>/' + N + '</p></div></div>';
  var res = { cur: [], none: [], goal: 0, goalN: 0, bk: 0, bkN: 0 }, i = 0;
  function chunk() {
    for (var k = 0; k < 5 && i < N; k++, i++) {
      var a = simOnce(SB.op, SB.strat, 1000 + i, 52 * SB.years, SB.tune).s;
      res.cur.push(yearProfit(a)); if (checkGoal(a).ok) res.goal++; if (a.bankrupt) res.bk++;
      if (SB.strat !== 'none') { var b = simOnce(SB.op, 'none', 1000 + i, 52 * SB.years, SB.tune).s; res.none.push(yearProfit(b)); if (checkGoal(b).ok) res.goalN++; if (b.bankrupt) res.bkN++; }
    }
    var p = $('#mcP'); if (p) p.textContent = i;
    if (i < N) setTimeout(chunk, 0); else mcDraw(res, N);
  }
  setTimeout(chunk, 20);
}
function pct(a, q) { var b = a.slice().sort(function (x, y) { return x - y; }); return b[Math.min(b.length - 1, Math.floor(q * b.length))]; }
function mcDraw(res, N) {
  var out = $('#mcOut'); if (!out) return;
  var row = function (name, a, g, bk) { return '<tr><td>' + name + '</td><td>' + money(pct(a, 0.1)) + '</td><td>' + money(pct(a, 0.5)) + '</td><td>' + money(pct(a, 0.9)) + '</td><td>' + Math.round(g / N * 100) + '%</td><td>' + Math.round(bk / N * 100) + '%</td></tr>'; };
  out.innerHTML = '<div class="legend"><span><i class="box" style="background:var(--series-1)"></i>' + esc(STRATS[SB.strat].name) + '</span>' + (res.none.length ? '<span><i class="box" style="background:var(--series-2)"></i>乜都唔做</span>' : '') + '</div><div class="chart" id="chMC"></div>' +
    '<div class="tw"><table class="t"><thead><tr><th>策略</th><th>差（第 10 百分位）</th><th>中位數</th><th>好（第 90 百分位）</th><th>達標機會</th><th>破產機會</th></tr></thead><tbody>' +
    row(esc(STRATS[SB.strat].name), res.cur, res.goal, res.bk) + (res.none.length ? row('乜都唔做', res.none, res.goalN, res.bkN) : '') + '</tbody></table></div>';
  histogram($('#chMC'), [{ name: STRATS[SB.strat].name, color: 'var(--series-1)', values: res.cur }].concat(res.none.length ? [{ name: '乜都唔做', color: 'var(--series-2)', values: res.none }] : []));
}

/* ── 策略比較 ── */
function tabCmp(el) {
  var N = 12, ks = SB.op === 'D' ? ['none'] : Object.keys(STRATS);
  el.innerHTML = '<div class="card"><h3>商業模式比較</h3><p class="sub">同一間舖、' + N + ' 個隨機種子平均。「全部上 L3」唔一定最抵：月費、磨合期同出錯都要計。</p><div id="cmpOut"><p class="note">計緊…</p></div></div>';
  setTimeout(function () {
    var rows = ks.map(function (k) {
      var p = [], oh = [], rg = [], ex = [], g = 0;
      for (var i = 0; i < N; i++) {
        var s = simOnce(SB.op, k, 500 + i, 52 * SB.years, SB.tune).s;
        p.push(yearProfit(s)); if (checkGoal(s).ok) g++;
        var h = s.hist.slice(-8); oh.push(h.reduce(function (a, x) { return a + x.ownerH; }, 0) / h.length); ex.push(h.reduce(function (a, x) { return a + x.exp; }, 0) / h.length);
        var r0 = 0, r1 = 0; for (var q in s.regs0) { r0 += s.regs0[q]; r1 += s.regs[q]; } rg.push(r1 / r0);
      }
      var av = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; };
      return { k: k, p: av(p), oh: av(oh), rg: av(rg), ex: av(ex), g: g };
    });
    $('#cmpOut').innerHTML = '<div class="chart" id="chCmp"></div><div class="tw"><table class="t"><thead><tr><th>策略</th><th>平均盈虧</th><th>老闆每週工時</th><th>熟客留存</th><th>體驗分</th><th>達標</th></tr></thead><tbody>' +
      rows.map(function (x) { return '<tr><td>' + esc(STRATS[x.k].name) + '</td><td class="' + (x.p < 0 ? 'neg' : '') + '">' + money(x.p) + '</td><td>' + Math.round(x.oh) + ' 個鐘</td><td>' + Math.round(x.rg * 100) + '%</td><td>' + x.ex.toFixed(0) + '</td><td>' + x.g + '/' + N + '</td></tr>'; }).join('') + '</tbody></table></div>';
    barChart($('#chCmp'), { items: rows.map(function (x) { return { label: STRATS[x.k].name, value: x.p, tip: STRATS[x.k].name + '<br>平均盈虧 ' + money(x.p) + '<br>' + esc(STRATS[x.k].desc), showVal: true }; }), fmt: kmoney, polarity: true });
  }, 30);
}

/* ── 回本比較：AI、裝修、人手放埋一齊比（幾個隨機種子平均） ── */
function tabPay(el) {
  var N = 6, W = 26;
  el.innerHTML = '<div class="card"><h3>邊樣最快回本？</h3><p class="sub">由開局第 2 週起，逐個做法試行 ' + W + ' 週，同「乜都唔做」比較（' + N + ' 個隨機種子平均）。已扣 AI 月費、人工、電費；AI 要幾週上線同磨合。全部係示範估算。</p><div id="payOut"><p class="sub">計緊……</p></div></div>';
  setTimeout(function () {
    var acc = {};
    for (var i = 0; i < N; i++) {
      var s0 = newShop(SB.op, 900 + i); shopStep(s0);
      paybackRun(s0, W).forEach(function (x) { var a = acc[x.id] || (acc[x.id] = { x: x, gain: 0, lost: 0, n: 0 }); a.gain += x.gain; a.lost += x.lostDiff; a.n++; });
    }
    var rows = Object.keys(acc).map(function (k) { var a = acc[k], g = a.gain / a.n; return { name: a.x.name, short: a.x.short || a.x.name, grp: a.x.grp, note: a.x.note, cost: a.x.cost, gain: g, lost: a.lost / a.n, net: g * W - a.x.cost, pb: g > 0 ? (a.x.cost ? a.x.cost / g : 0) : null }; })
      .sort(function (a, b) { return b.net - a.net; });
    $('#payOut').innerHTML = '<div class="chart" id="chPay"></div><div class="tw"><table class="t"><thead><tr><th>做法</th><th>類別</th><th>建置費</th><th>每週多賺</th><th>回本</th><th>' + W + ' 週淨賺</th><th>走客每週</th></tr></thead><tbody>' +
      rows.map(function (x) { return '<tr><td>' + esc(x.name) + '<br><span style="font-size:12px;color:var(--text-secondary)">' + esc(x.note) + '</span></td><td>' + x.grp + '</td><td>' + (x.cost ? money(x.cost) : '冇') + '</td><td class="' + (x.gain < 0 ? 'neg' : '') + '">' + money(x.gain) + '</td><td>' + (x.pb == null ? '唔回本' : x.cost ? Math.ceil(x.pb) + ' 週' : '即時') + '</td><td class="' + (x.net < 0 ? 'neg' : '') + '">' + money(x.net) + '</td><td>' + (x.lost > 0 ? '+' : '') + x.lost.toFixed(0) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<p style="font-size:13px;color:var(--text-secondary)">讀法：AI 唔一定最抵，要睇間舖卡喺邊度。人手類冇建置費，但每週人工高過多做到嘅生意就唔抵。</p>';
    barChart($('#chPay'), { items: rows.map(function (x) { return { label: x.short, value: x.net, tip: x.name + '<br>' + W + ' 週淨賺 ' + money(x.net) + '<br>回本 ' + (x.pb == null ? '唔回本' : Math.ceil(x.pb) + ' 週'), showVal: true }; }), fmt: kmoney, polarity: true });
  }, 30);
}

/* ── 數據來源 ── */
function tabSrc(el) {
  var L = [
    ['港式茶餐廳數目', '約 2,340 間（2025），比 2018 年少 7%', '立法會秘書處研究報告（2026）'],
    ['中式餐館收益', '2026 年首季比 2018 年同期少 27.9%', '立法會秘書處研究報告（2026）'],
    ['食材成本率', '2025 全年食肆購貨約佔收益 32%；遊戲用 30.5% 再加損耗', '政府統計處（2026-02，臨時數字）'],
    ['最低工資', '每小時 $43.1（2026-05-01 起）', '勞工處'],
    ['強積金', '僱主 5%，每月上限 $1,500', '強積金計劃管理局'],
    ['法定假日', '2026 年起 15 日；2027 年公眾假期已刊憲', '勞工處、政府一站通'],
    ['外勞', '2026-06-16 起餐飲出品部、樓面部按 3:1；六星期本地招聘', '勞工處'],
    ['外賣平台抽佣', '送餐約 25–30%（遊戲用 28%）', '星島（2026-09，按商戶所述）'],
    ['違例記分', '12 個月內 15 分停牌 7 日；再滿 14 日；第三次取消', '立法會文件'],
    ['兩餸飯', '2025 年中 642 間，「執 10 開 16」', 'HK01（2025）'],
    ['數碼化資助', '每間最高 $5 萬、1:1 配對（遊戲第一版未計）', '立法會答覆（2026-07）'],
    ['長者用手機', '60 歲以上約 208 萬人有智能手機（91.1%）；65 歲以上用互聯網由 2018 年約 56% 升到 2022 年約 82%', '星島引統計處（2025-11）、立法會文件（2024-06）'],
    ['社交平台年齡', 'Instagram 用戶 25–34 歲最多（約 36%）；Threads 以 18–34 歲最常用；18–24 歲偏好 Instagram', 'NapoleonCat（2025）、OMG 調查（2025 Q1）、中大傳播研究中心（2025）'],
    ['小紅書帶遊客', '內地網民喺小紅書推介嘅冰室同茶記經常爆場，長假期排長龍', 'HK01（2023、2025）'],
    ['遊客睇唔明術語', '有內地客喺小紅書講睇唔明「走菜」「鴛走」等茶記術語，叫錯嘢', '星島（2024）']
  ];
  el.innerHTML = '<div class="card"><h3>有來源嘅數字</h3><div class="tw"><table class="t"><thead><tr><th>項目</th><th>數字</th><th>來源</th></tr></thead><tbody>' + L.map(function (x) { return '<tr><td>' + x[0] + '</td><td style="text-align:left;white-space:normal">' + x[1] + '</td><td style="text-align:left">' + x[2] + '</td></tr>'; }).join('') + '</tbody></table></div></div>' +
    '<div class="card"><h3>示範估算（未經業界核實）</h3><ul class="src">' +
    '<li><b>客量同平均消費</b>：按開局設定嘅熟客同過路客計，見 docs/GAME_DATA.md。</li>' +
    '<li><b>每位客要幾多分鐘</b>：廚房 0.9–2.0、水吧約 0.7、樓面約 2.2（落單 1.0）、洗碗 0.8。</li>' +
    '<li><b>AI 效果</b>：QR 落單令願意掃碼嘅客落單時間由 1.0 減到 0.45 分鐘；長者大部分唔掃碼。損耗 7% → 5.6%（L2）。全部見 src/p_engine.js 嘅 FX 表。</li>' +
    '<li><b>AI 費用</b>：每個崗位每級嘅建置費同月費係參考市面同類產品嘅估算。</li>' +
    '<li><b>客群反應</b>：宣傳、優惠、AI 社交媒體同服務升級對每類客嘅效果（過路客、嚟嘅次數、每位消費、肯等幾耐、流失）全部係示範估算，方向跟上面來源；見 src/p_segs.js。</li>' +
    '<li><b>熟客流失</b>：每週基本 0.4%，體驗分低過 62 分會加；兩餸飯開咗之後長者、上班族、工人再加。</li>' +
    '<li><b>天氣同事件</b>：六至十月每週約 5% 機會打風停業一日；食環署每週約 10% 機會巡查。</li>' +
    '</ul></div>';
}

/* ── 圖表（SVG） ── */
var TIP;
function tipShow(html, ev) { if (!TIP) { TIP = document.createElement('div'); TIP.className = 'tip'; document.body.appendChild(TIP); } TIP.innerHTML = html; TIP.style.display = 'block'; var x = ev.clientX + 14, y = ev.clientY + 14; if (x + 290 > innerWidth) x = ev.clientX - 290; TIP.style.left = x + 'px'; TIP.style.top = y + 'px'; }
function tipHide() { if (TIP) TIP.style.display = 'none'; }
function niceTicks(lo, hi, n) {
  var span = hi - lo || 1, step = Math.pow(10, Math.floor(Math.log10(span / n))), err = span / n / step;
  if (err >= 7.5) step *= 10; else if (err >= 3.5) step *= 5; else if (err >= 1.5) step *= 2;
  var t = [], v = Math.ceil(lo / step) * step; for (; v <= hi + 1e-9; v += step) t.push(v); return t;
}
function lineChart(el, o) {
  el._draw = function () { lineChart(el, o); };
  var W = Math.max(300, el.clientWidth || 760), Hh = o.height || 300, L = 64, R = 70, T = 10, B = 28;
  var all = []; o.series.forEach(function (s) { all = all.concat(s.values); });
  var lo = o.yMin != null ? o.yMin : Math.min.apply(0, all), hi = o.yMax != null ? o.yMax : Math.max.apply(0, all);
  if (o.zero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
  if (hi === lo) hi = lo + 1;
  var pad = (hi - lo) * 0.06; if (o.yMin == null) lo -= pad; if (o.yMax == null) hi += pad;
  var n = o.labels.length, X = function (i) { return L + (W - L - R) * (n <= 1 ? 0 : i / (n - 1)); }, Y = function (v) { return T + (Hh - T - B) * (1 - (v - lo) / (hi - lo)); };
  var g = '';
  niceTicks(lo, hi, 4).forEach(function (t) { g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(t) + '" y2="' + Y(t) + '" stroke="var(--grid)"/><text x="' + (L - 8) + '" y="' + (Y(t) + 4) + '" text-anchor="end" font-size="11" fill="var(--text-secondary)">' + o.fmt(t) + '</text>'; });
  if (o.zero && lo < 0) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="var(--axis)"/>';
  var every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((W - L - R) / 56))));
  o.labels.forEach(function (lb, i) { if (i % every === 0) g += '<text x="' + X(i) + '" y="' + (Hh - 8) + '" text-anchor="middle" font-size="11" fill="var(--text-secondary)">' + lb + '</text>'; });
  var ends = [];
  o.series.forEach(function (s) {
    var d = s.values.map(function (v, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); }).join('');
    g += '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"' + (s.dash ? ' stroke-dasharray="6 4"' : '') + '/>';
    var li = s.values.length - 1; ends.push({ y: Y(s.values[li]), x: X(li), s: s, v: s.values[li] });
  });
  /* 直接標籤（線尾），避免重疊 */
  ends.sort(function (a, b) { return a.y - b.y; });
  for (var k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 30) ends[k].y = ends[k - 1].y + 30;
  ends.forEach(function (e) { g += '<circle cx="' + e.x + '" cy="' + Y(e.v) + '" r="4" fill="' + e.s.color + '" stroke="var(--surface-1)" stroke-width="2"/><text x="' + (e.x + 8) + '" y="' + (e.y + 4) + '" font-size="11" fill="var(--text-primary)">' + e.s.name + '</text><text x="' + (e.x + 8) + '" y="' + (e.y + 17) + '" font-size="11" fill="var(--text-secondary)">' + o.fmt(e.v) + '</text>'; });
  g += '<line class="xh" x1="0" x2="0" y1="' + T + '" y2="' + (Hh - B) + '" stroke="var(--axis)" style="display:none"/>';
  g += '<rect x="' + L + '" y="' + T + '" width="' + (W - L - R) + '" height="' + (Hh - T - B) + '" fill="transparent" class="hit"/>';
  el.innerHTML = '<svg width="' + W + '" height="' + Hh + '" viewBox="0 0 ' + W + ' ' + Hh + '" role="img">' + g + '</svg>';
  var svg = el.querySelector('svg'), xh = svg.querySelector('.xh');
  svg.querySelector('.hit').addEventListener('mousemove', function (ev) {
    var bb = svg.getBoundingClientRect(), px = (ev.clientX - bb.left) / bb.width * W, i = Math.round((px - L) / (W - L - R) * (n - 1)); i = Math.max(0, Math.min(n - 1, i));
    xh.setAttribute('x1', X(i)); xh.setAttribute('x2', X(i)); xh.style.display = '';
    tipShow('<b>' + o.labels[i] + '</b>' + o.series.map(function (s) { return '<div class="row"><span><span class="sw" style="background:' + s.color + '"></span>' + s.name + '</span><span class="num">' + (s.values[i] != null ? o.fmt(s.values[i]) : '—') + '</span></div>'; }).join(''), ev);
  });
  svg.querySelector('.hit').addEventListener('mouseleave', function () { xh.style.display = 'none'; tipHide(); });
}
function barChart(el, o) {
  el._draw = function () { barChart(el, o); };
  var W = Math.max(300, el.clientWidth || 760), Hh = o.height || 260, L = 64, R = 12, T = 14, B = 30;
  var vals = o.items.map(function (x) { return x.value; });
  var lo = Math.min(0, Math.min.apply(0, vals)), hi = Math.max(0, Math.max.apply(0, vals)); if (hi === lo) hi = lo + 1;
  var pad = (hi - lo) * 0.08; hi += hi > 0 ? pad : 0; lo -= lo < 0 ? pad : 0;
  var n = o.items.length, bw = (W - L - R) / n, gap = o.thin ? 2 : Math.min(18, bw * 0.3), Y = function (v) { return T + (Hh - T - B) * (1 - (v - lo) / (hi - lo)); };
  var g = '';
  niceTicks(lo, hi, 4).forEach(function (t) { g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(t) + '" y2="' + Y(t) + '" stroke="var(--grid)"/><text x="' + (L - 8) + '" y="' + (Y(t) + 4) + '" text-anchor="end" font-size="11" fill="var(--text-secondary)">' + o.fmt(t) + '</text>'; });
  o.items.forEach(function (x, i) {
    var x0 = L + i * bw + gap / 2, w = Math.max(1, bw - gap), y0 = Y(0), y1 = Y(x.value), h = Math.abs(y1 - y0), top = Math.min(y0, y1);
    var col = o.polarity ? (x.value < 0 ? 'var(--neg)' : 'var(--pos)') : 'var(--series-1)', rr = Math.min(4, w / 2, h);
    /* 4px 圓角喺數據端，貼住零線嗰邊係直角 */
    var d = x.value >= 0 ? 'M' + x0 + ' ' + y0 + 'V' + (top + rr) + 'Q' + x0 + ' ' + top + ' ' + (x0 + rr) + ' ' + top + 'H' + (x0 + w - rr) + 'Q' + (x0 + w) + ' ' + top + ' ' + (x0 + w) + ' ' + (top + rr) + 'V' + y0 + 'Z'
      : 'M' + x0 + ' ' + y0 + 'V' + (y1 - rr) + 'Q' + x0 + ' ' + y1 + ' ' + (x0 + rr) + ' ' + y1 + 'H' + (x0 + w - rr) + 'Q' + (x0 + w) + ' ' + y1 + ' ' + (x0 + w) + ' ' + (y1 - rr) + 'V' + y0 + 'Z';
    g += '<path d="' + d + '" fill="' + col + '"/>';
    g += '<rect x="' + (L + i * bw) + '" y="' + T + '" width="' + bw + '" height="' + (Hh - T - B) + '" fill="transparent" data-i="' + i + '" class="bh"/>';
    if (x.label) g += '<text x="' + (x0 + w / 2) + '" y="' + (Hh - 10) + '" text-anchor="middle" font-size="11" fill="var(--text-secondary)">' + esc(x.label) + '</text>';
    if (x.showVal) g += '<text x="' + (x0 + w / 2) + '" y="' + (x.value >= 0 ? top - 5 : y1 + 14) + '" text-anchor="middle" font-size="11" fill="var(--text-primary)">' + o.fmt(x.value) + '</text>';
  });
  g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="var(--axis)"/>';
  el.innerHTML = '<svg width="' + W + '" height="' + Hh + '" viewBox="0 0 ' + W + ' ' + Hh + '" role="img">' + g + '</svg>';
  el.querySelectorAll('.bh').forEach(function (r) {
    r.addEventListener('mousemove', function (ev) { tipShow(o.items[+r.dataset.i].tip || o.fmt(o.items[+r.dataset.i].value), ev); });
    r.addEventListener('mouseleave', tipHide);
  });
}
function tornado(el, rows, base) {
  el._draw = function () { tornado(el, rows, base); };
  var W = Math.max(300, el.clientWidth || 760), rowH = 34, L = 120, R = 90, T = 26, Hh = T + rows.length * rowH + 10;
  var m = 1; rows.forEach(function (r) { m = Math.max(m, Math.abs(r.lo), Math.abs(r.hi)); });
  var C = L + (W - L - R) / 2, S = (W - L - R) / 2 / m;
  var g = '<text x="' + C + '" y="14" text-anchor="middle" font-size="11" fill="var(--text-secondary)">基準 ' + money(base) + '</text><line x1="' + C + '" x2="' + C + '" y1="' + (T - 4) + '" y2="' + (Hh - 6) + '" stroke="var(--axis)"/>';
  rows.forEach(function (r, i) {
    var y = T + i * rowH;
    g += '<text x="' + (L - 10) + '" y="' + (y + 21) + '" text-anchor="end" font-size="12" fill="var(--text-primary)">' + r.name + '</text>';
    [['lo', 'var(--neg)', '−20%'], ['hi', 'var(--pos)', '+20%']].forEach(function (k, j) {
      var v = r[k[0]], x0 = Math.min(C, C + v * S), w = Math.max(1, Math.abs(v * S));
      g += '<rect x="' + x0 + '" y="' + (y + 6 + j * 12) + '" width="' + w + '" height="10" rx="3" fill="' + k[1] + '"><title>' + r.name + ' ' + k[2] + '：' + money(v, true) + '</title></rect>';
      var tx = v >= 0 ? C + v * S + 6 : C + v * S - 6, anc = v >= 0 ? 'start' : 'end', fill = 'var(--text-secondary)';
      /* 數字標籤出咗界（撞到左邊名或者右邊），就放入條 bar 入面 */
      if (v < 0 && tx - 48 < L) { tx = C + v * S + 6; anc = 'start'; fill = '#fff'; }
      if (v > 0 && tx + 48 > W) { tx = C + v * S - 6; anc = 'end'; fill = '#fff'; }
      g += '<text x="' + tx + '" y="' + (y + 15 + j * 12) + '" text-anchor="' + anc + '" font-size="10" fill="' + fill + '">' + kmoney(v) + '</text>';
    });
  });
  el.innerHTML = '<svg width="' + W + '" height="' + Hh + '" viewBox="0 0 ' + W + ' ' + Hh + '" role="img">' + g + '</svg>';
}
function histogram(el, sets) {
  el._draw = function () { histogram(el, sets); };
  var W = Math.max(300, el.clientWidth || 760), Hh = 260, L = 50, R = 12, T = 12, B = 34, nb = 18;
  var all = []; sets.forEach(function (s) { all = all.concat(s.values); });
  var lo = Math.min.apply(0, all), hi = Math.max.apply(0, all); if (hi === lo) hi = lo + 1;
  var bw = (hi - lo) / nb, counts = sets.map(function (s) { var c = new Array(nb).fill(0); s.values.forEach(function (v) { c[Math.min(nb - 1, Math.floor((v - lo) / bw))]++; }); return c; });
  var mx = Math.max.apply(0, counts.map(function (c) { return Math.max.apply(0, c); }));
  var cw = (W - L - R) / nb, sub = cw / sets.length, Y = function (v) { return T + (Hh - T - B) * (1 - v / mx); };
  var g = '';
  niceTicks(0, mx, 3).forEach(function (t) { g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(t) + '" y2="' + Y(t) + '" stroke="var(--grid)"/><text x="' + (L - 6) + '" y="' + (Y(t) + 4) + '" text-anchor="end" font-size="11" fill="var(--text-secondary)">' + t + '</text>'; });
  counts.forEach(function (c, si) {
    c.forEach(function (v, i) {
      if (!v) return; var x = L + i * cw + si * sub + 1, w = sub - 2, y = Y(v);
      g += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + (Y(0) - y) + '" rx="3" fill="' + sets[si].color + '"><title>' + sets[si].name + '：' + kmoney(lo + i * bw) + ' 至 ' + kmoney(lo + (i + 1) * bw) + '，' + v + ' 次</title></rect>';
    });
  });
  for (var i = 0; i <= nb; i += 3) g += '<text x="' + (L + i * cw) + '" y="' + (Hh - 12) + '" text-anchor="middle" font-size="11" fill="var(--text-secondary)">' + kmoney(lo + i * bw) + '</text>';
  if (lo < 0 && hi > 0) { var zx = L + (0 - lo) / (hi - lo) * (W - L - R); g += '<line x1="' + zx + '" x2="' + zx + '" y1="' + T + '" y2="' + (Hh - B) + '" stroke="var(--axis)" stroke-dasharray="3 3"/><text x="' + (zx + 4) + '" y="' + (T + 10) + '" font-size="11" fill="var(--text-secondary)">$0</text>'; }
  g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="var(--axis)"/>';
  el.innerHTML = '<svg width="' + W + '" height="' + Hh + '" viewBox="0 0 ' + W + ' ' + Hh + '" role="img">' + g + '</svg>';
}

/* ── 事件 ── */
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-act]'); if (!b) return;
  var a = b.dataset.act, v = b.dataset.v;
  if (a === 'sbOp') { SB.op = v; if (v === 'D') SB.strat = 'none'; else if (SB.strat === 'none' && SB.lastStrat) SB.strat = SB.lastStrat; sbRender(); }
  else if (a === 'sbYears') { SB.years = +v; sbRender(); }
  else if (a === 'sbTab') { SB.tab = v; sbRender(); }
  else if (a === 'sbTheme') { var cur = document.documentElement.getAttribute('data-theme'); var dark = cur ? cur === 'dark' : !matchMedia('(prefers-color-scheme: light)').matches; document.documentElement.setAttribute('data-theme', dark ? 'light' : 'dark'); try { localStorage.setItem('cct-theme', dark ? 'light' : 'dark'); } catch (er) {} sbBody(); }
  else if (a === 'sbTuneReset') { TUNE_DEF.forEach(function (t) { SB.tune[t[0]] = 1; }); SB.tuneOpen = true; sbRender(); }
});
document.addEventListener('change', function (e) {
  var t = e.target;
  if (t.dataset.in === 'strat') { SB.strat = t.value; SB.lastStrat = t.value; sbRender(); }
  else if (t.dataset.in === 'seed') { SB.seed = Math.max(1, Math.min(9999, +t.value || 1)); sbRender(); }
  else if (t.dataset.tune) { SB.tune[t.dataset.tune] = +t.value; SB.tuneOpen = true; sbRender(); }
});
document.addEventListener('input', function (e) {
  var t = e.target; if (t.dataset.tune) { var o = t.parentNode.querySelector('output'); if (o) o.textContent = '×' + (+t.value).toFixed(2); }
});
var _rsz;
window.addEventListener('resize', function () { clearTimeout(_rsz); _rsz = setTimeout(function () { document.querySelectorAll('.chart').forEach(function (c) { if (c._draw) c._draw(); }); }, 120); });
function sbBoot() {
  try { var th = localStorage.getItem('cct-theme'); if (th) document.documentElement.setAttribute('data-theme', th); } catch (er) {}
  sbRender();
}
