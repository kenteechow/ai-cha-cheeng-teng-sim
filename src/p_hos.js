/* p_hos.js — v0.14 hoslab 服務展示（skill 0.3）：
   服務同聯絡（HOS_SVC、CTA、QR）、用你間舖開局、崗位診斷報告（逐個崗位逐級試一年，可以下載 HTML）、
   同行比較同成績卡（1080×1350 PNG）、AI 持續維護（冇人理會慢慢跌）、三分鐘挑戰同本機排行榜、換店名同主色。
   定位：唔係賣多一套系統，而係幫老闆睇清楚應該改邊度；要中立，敢講「呢個位暫時唔抵」。 */

/* ── 服務同聯絡 ── */
var HOS_SVC = [
  { name: '中小企 AI 崗位診斷', price: 'HK$1,200', note: '逐個崗位睇邊度值得用 AI、邊度暫時唔抵、邊度一定要人做' },
  { name: '小型自動化試作', price: 'HK$3,800 起', note: '揀一個最抵嘅位，用你而家用緊嘅工具駁埋，試做幾星期' },
  { name: '持續維護與優化', price: 'HK$800／月起', note: 'AI 冇人理效果會慢慢跌：定期調校、跟供應商改動' },
  { name: '店舖宣傳小遊戲', price: 'HK$2,800 起', note: '用你間舖嘅名同顏色整一個小遊戲，放上網宣傳' }
];
var CTA = { tg: '@hoslabworkshop_ken', url: typeof HOS_QR_URL !== 'undefined' ? HOS_QR_URL : 'https://t.me/hoslabworkshop_ken', how: '線下約談、線上視訊都得' };
/* 小型自動化試作：示範範圍（虛構例子，唔係真實個案；價錢同時間係示範估算） */
var HOS_PILOT = [
  { t: 'WhatsApp 外賣單自動入單', d: '客 WhatsApp 落單 → AI 讀單轉標準選項 → 出廚房單；奇怪備註轉人覆', wk: '約 2 星期', who: '收銀每日睇一次 AI 讀錯咗乜' },
  { t: '熟客少咗嚟提提你', d: '由 POS 紀錄搵出平時一星期嚟幾次、最近少咗嘅熟客，每星期一列出名單', wk: '約 1 星期', who: '老闆決定點問候、送唔送嘢' },
  { t: '入貨格價表', d: '幾間供應商嘅報價單相片 → AI 整理成一張表，標出邊樣貴咗', wk: '約 1 星期', who: '老闆揀邊間、同供應商傾' }
];
function qrImg(px) { return typeof HOS_QR_SVG !== 'undefined' ? '<img class="qr" alt="Telegram QR" width="' + px + '" height="' + px + '" src="data:image/svg+xml;charset=utf-8,' + encodeURIComponent(HOS_QR_SVG) + '">' : ''; }
function ctaHTML(short) {
  return '<div class="cta">' + qrImg(short ? 84 : 120) + '<div><b>hoslab · AI 崗位診斷同小型自動化</b><p class="fine">Telegram ' + h(CTA.tg) + '（掃 QR）；' + h(CTA.how) + '。遊戲非牟利，數字係示範估算；真係落手之前要睇你間舖嘅真實數。</p></div></div>';
}
function hosHTML() {
  return '<p>呢個遊戲同 hoslab 嘅服務一樣：唔係賣多一套系統，而係幫你睇清楚應該改邊度，再將你而家用緊嘅嘢駁埋一齊。會老實講邊個位暫時唔抵，連人都計埋（改職責、士氣、遣散費）。</p>' +
    '<div class="hosg">' + HOS_SVC.map(function (x) { return '<div class="card"><b>' + h(x.name) + '</b><span class="hp">' + h(x.price || '價錢請查詢') + '</span><p class="fine">' + h(x.note) + '</p></div>'; }).join('') + '</div>' +
    '<details class="card"><summary><b>小型自動化試作：示範範圍</b>（虛構例子，唔係真實個案）</summary>' + HOS_PILOT.map(function (x) { return '<p><b>' + h(x.t) + '</b>（' + h(x.wk) + '）<br><span class="fine">' + h(x.d) + '。人要做：' + h(x.who) + '。</span></p>'; }).join('') + '</details>' +
    ctaHTML();
}
function openHos() { showModal({ title: 'hoslab 服務', force: true, wide: true, html: hosHTML(), buttons: [{ label: '知道', primary: true }] }); }
ACT.hos = function () { openHos(); };

/* 分段掣：一行揀，下面只寫揀咗嗰個嘅好處、代價同幾時生效（skill 4.2） */
function segPick(act, opts, cur, when) {
  var o = opts.filter(function (x) { return x.v === cur; })[0] || opts[0];
  return '<div class="segp">' + opts.map(function (x) { return '<button class="' + (x.v === cur ? 'on' : '') + '" data-act="' + act + '" data-v="' + x.v + '"' + (x.dis ? ' disabled title="' + h(x.dis) + '"' : '') + '>' + h(x.label) + (x.v === cur ? '（而家）' : '') + '</button>'; }).join('') + '</div>' +
    '<div class="segd">' + (o.pros || []).map(function (p) { return '<span class="pro">＋ ' + h(p) + '</span>'; }).join('') + (o.cons || []).map(function (c) { return '<span class="con">− ' + h(c) + '</span>'; }).join('') + (when ? '<span class="fine">' + h(when) + '</span>' : '') + '</div>';
}

/* ══ 用你間舖開局：揀最接近嘅基本開局，暫時改佢嘅數字開局，開完即刻還原 ══ */
var CUSTOM = { name: '我間茶記', area: 'tong', seats: 40, staff: 6, cust: 350, rent: 45000, cash: 400000, pos: 'none', acct: 'paper', plat: 1 };
var CU_AREA = { tong: ['唐樓地舖（街坊為主）', 0.3], mall: ['屋邨商場（長者、家庭多）', 0.1], tour: ['旺區（多遊客、上班族）', 0.9] };
var CU_WAGE = { cook: 22000, bar: 19000, floor: 17000, dish: 15000, cashier: 16500, captain: 21000 }; /* 示範估算，同對照店請人一樣 */
var CU_NAMES = ['阿 Sam', '阿玲', '阿忠', '阿 Kay', '阿豪', '阿娟', '阿彬', '阿 Joe', '阿萍', '阿輝', '阿 Lok', '阿珊'];
function cuField(id, label, val, extra) { return '<label class="cuf"><span>' + label + '</span><input id="cu_' + id + '" value="' + h(val) + '" ' + (extra || 'type="number"') + '></label>'; }
function cuSel(id, label, val, opts) { return '<label class="cuf"><span>' + label + '</span><select id="cu_' + id + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === val ? ' selected' : '') + '>' + h(o[1]) + '</option>'; }).join('') + '</select></label>'; }
function openCustom() {
  var c = CUSTOM;
  showModal({
    title: '用你間舖開局', force: true, wide: true,
    html: '<p class="fine">入你間舖大概嘅數，遊戲會揀最接近嘅基本開局做底（舖頭格局、客群比例），再按你嘅數調。只係模擬：唔會上載任何資料，全部留喺你部機。</p><div class="cugrid">' +
      cuField('name', '舖名', c.name, 'type="text" maxlength="10"') + cuSel('area', '地點', c.area, Object.keys(CU_AREA).map(function (k) { return [k, CU_AREA[k][0]]; })) +
      cuField('seats', '座位（大約）', c.seats, 'type="number" min="12" max="140"') + cuField('staff', '人手（連老闆）', c.staff, 'type="number" min="1" max="22"') +
      cuField('cust', '每日客人（連外賣，大約）', c.cust, 'type="number" min="40" max="2000"') + cuField('rent', '每月舖租（$）', c.rent, 'type="number" min="5000" max="400000" step="1000"') +
      cuField('cash', '手上現金（$）', c.cash, 'type="number" min="20000" max="5000000" step="10000"') +
      cuSel('pos', '落單', c.pos, [['none', '紙單、口頭'], ['pos', '有 POS 平板'], ['qr', '有 QR 掃碼落單']]) + cuSel('acct', '做數', c.acct, [['paper', '手寫、Excel'], ['soft', '有會計軟件']]) +
      cuSel('plat', '外賣平台', String(c.plat), [['1', '有上外賣平台'], ['0', '冇']]) + '</div><p class="fine" id="cuWhy"></p>',
    buttons: [{ label: '用呢個開局', primary: true, keep: true, fn: customStart }, { label: '取消' }]
  });
}
function cuRead() {
  function n(id, lo, hi) { var v = +el('cu_' + id).value; return clamp(isFinite(v) ? v : lo, lo, hi); }
  return { name: (el('cu_name').value || '我間茶記').trim().slice(0, 10), area: el('cu_area').value, seats: Math.round(n('seats', 12, 140)), staff: Math.round(n('staff', 1, 22)), cust: Math.round(n('cust', 40, 2000)), rent: n('rent', 5000, 400000), cash: n('cash', 20000, 5000000), pos: el('cu_pos').value, acct: el('cu_acct').value, plat: el('cu_plat').value === '1' ? 1 : 0 };
}
function cuBase(c) { return c.seats <= 30 || c.staff <= 3 ? 'A' : (c.seats >= 80 || c.staff >= 15) ? 'C' : 'B'; }
/* 計出要改嘅開局欄位（唔郁 OPENING） */
function customMods(c) {
  var X = cuBase(c), o = OPENING[X];
  var t = newShop(X, 7); t.cf = false; var baseDaily = shopStep(t).cust / 7;
  var k = clamp(c.cust / Math.max(1, baseDaily), 0.3, 3), sc = c.seats / o.seats;
  function mul(m) { var x = {}; for (var q in m) x[q] = Math.round(m[q] * k * 10) / 10; return x; }
  var owner = o.staff.filter(function (p) { return p.role === 'owner'; })[0], rest = o.staff.filter(function (p) { return p.role !== 'owner'; });
  var keep = [cloneJ(owner)], need = c.staff - 1, byRole = {};
  rest.forEach(function (p) { (byRole[p.role] = byRole[p.role] || []).push(p); });
  var order = ['cook', 'floor', 'bar', 'dish', 'pt', 'cashier', 'captain'], used = {};
  /* 先每個崗位留一個，再按原本次序補 */
  order.forEach(function (r) { if (keep.length - 1 < need && byRole[r] && byRole[r][0]) { keep.push(cloneJ(byRole[r][0])); used[byRole[r][0].name] = 1; } });
  rest.forEach(function (p) { if (keep.length - 1 < need && !used[p.name]) { keep.push(cloneJ(p)); used[p.name] = 1; } });
  var cyc = ['floor', 'cook', 'bar', 'dish', 'floor', 'cashier'], i = 0;
  while (keep.length - 1 < need) {
    var role = cyc[i % cyc.length], tpl = (byRole[role] || rest)[0] || owner;
    keep.push({ name: CU_NAMES[i % CU_NAMES.length], role: role, wage: CU_WAGE[role], from: tpl.from, to: tpl.to, days: 6, skill: 1, trait: ['未知', '未知'] }); i++;
  }
  var ai = {}; if (c.pos === 'pos') ai.ord = 1; if (c.pos === 'qr') ai.ord = 2; if (c.acct === 'soft') ai.acct = 1;
  return { X: X, k: k, mod: {
    shopName: c.name, cash: c.cash, rent: c.rent, seats: c.seats, utilBase: Math.round(o.utilBase * sc), misc: Math.round(o.misc * sc), platOn: !!c.plat,
    regs: mul(o.regs), walk: mul(o.walk), take: mul(o.take), tourPull: CU_AREA[c.area][1], staff: keep, rel: [], aiStart: ai, keepStaff: null, twoDishWeek: 0
  } };
}
function customStart() {
  var c = cuRead(); CUSTOM = c;
  var M = customMods(c), o = OPENING[M.X], bk = {};
  for (var key in M.mod) { bk[key] = o.hasOwnProperty(key) ? o[key] : undefined; o[key] = M.mod[key]; }
  var slot = TITLE.slot || pickSlot();
  try {
    nextModal(); clearSave(slot);
    el('title').hidden = true; el('sbWrap').hidden = true;
    newGame(M.X); G.slot = slot;
  } finally { for (var k2 in bk) { if (bk[k2] === undefined) delete o[k2]; else o[k2] = bk[k2]; } } /* 一定還原基本開局 */
  var s = G.s; s.tourPull = CU_AREA[c.area][1]; if (c.pos === 'qr') s.qr = 'mixed';
  G.custom = { base: M.X, name: c.name, k: Math.round(M.k * 100) / 100, seatsWant: c.seats };
  G.goalDone = true; G.speed = 1;
  enterGame();
  showModal({ title: c.name + '：用你間舖開局', html: '<p class="story">用「' + h(OPENING[M.X].name) + '」嘅舖頭格局同客群比例做底，按你嘅數調：客量約係原本 ' + Math.round(M.k * 100) + '%、舖租 ' + $m(c.rent) + '、現金 ' + $m(c.cash) + '、' + c.staff + ' 個人。</p>' +
    '<p>座位按舖頭大細擺到 <b>' + s.shop.seats + ' 個</b>' + (Math.abs(s.shop.seats - c.seats) > 3 ? '（你入 ' + c.seats + ' 個；可以去「空間」改擺位）' : '') + '。冇限期目標：去「報告 › 崗位診斷」睇你間舖邊個崗位最抵。</p>' +
    '<p class="fine">只係模擬：員工名、性格、熟客係示範；真實數字要睇你自己帳目。</p>', buttons: [{ label: '開舖', primary: true }] });
}
ACT.custom = function () { openCustom(); };
/* HUD 標籤：自訂開局唔好寫基本開局個名 */
var _bhHos = buildHUD;
buildHUD = function () { _bhHos(); if (G && G.custom) { var t = document.querySelector('.hud-tl .tag'); if (t) t.textContent = '自訂（近似 ' + G.custom.base + '）'; } };

/* ══ 崗位診斷報告：逐個崗位逐級試行一年（52 週，同一組客流），揀最抵三個 ══ */
var DIAG = { run: null };
var MUST_HUMAN = ['撞茶、焗茶、沖奶茶嘅手勢同火候', '炒鑊、煎蛋嘅火候同出餐質素', '試味、決定菜式同份量', '同熟客傾偈、記住佢哋背後嘅人情', '處理投訴、食物安全同受傷事故', '衛生最後把關（食環署巡查、牌照）', '請人、辭退、加人工嘅決定'];
function diagStart() {
  if (DIAG.run && !DIAG.run.done) return;
  var s0 = cloneJ(G.s); s0.cf = false; s0.log = []; s0.hist = (s0.hist || []).slice(-4); s0.cash = 1e9;
  var jobs = [{ id: null }];
  DEPTS.forEach(function (d) { for (var L = lvOf(s0, d.id) + 1; L <= 3; L++) jobs.push({ id: d.id, L: L }); });
  DIAG.run = { i: 0, jobs: jobs, res: [], s0: s0, weeks: 52, week: G.s.week };
  setTimeout(diagStep, 30);
}
function diagStep() {
  var R = DIAG.run; if (!R || R.done) return;
  var j = R.jobs[R.i], x = cloneJ(R.s0), tot = 0, oh = 0, lost = 0;
  if (j.id) deployAI(x, j.id, j.L);
  for (var w = 0; w < R.weeks; w++) { var r = shopStep(x); tot += r.profit; oh += r.ownerH; lost += r.lost; }
  R.res.push({ id: j.id, L: j.L, tot: tot, oh: oh / R.weeks, lost: lost / R.weeks });
  R.i++;
  if (R.i < R.jobs.length) { if (PANEL.id === 'report' && PANEL.sub === 'diag') renderPanel(true); setTimeout(diagStep, 0); return; }
  R.done = true; diagFinish(); if (PANEL.id === 'report') renderPanel(true);
}
function diagFinish() {
  var R = DIAG.run, b = R.res[0], s0 = R.s0, rows = [];
  R.res.slice(1).forEach(function (x) {
    var cost = deployCost(x.id, lvOf(s0, x.id), x.L), gain = (x.tot - b.tot) / R.weeks, Lv = DEPT[x.id].levels[x.L - 1];
    rows.push({ id: x.id, L: x.L, cost: cost, fee: Lv.fee, gain: gain, net: x.tot - b.tot - cost, payback: gain > 0 ? cost / gain : null, ohDiff: x.oh - b.oh, lostDiff: x.lost - b.lost, guard: Lv.guard, title: Lv.title, tools: Lv.tools });
  });
  var best = {}; rows.forEach(function (r) { if (!best[r.id] || r.net > best[r.id].net) best[r.id] = r; });
  var list = Object.keys(best).map(function (k) { return best[k]; }).sort(function (a, c) { return c.net - a.net; });
  G.diag = { week: R.week, at: isoOf(G.wk.days[G.d] ? G.wk.days[G.d].day : G.s.day), list: list, top: list.filter(function (r) { return r.net > 0; }).slice(0, 3).map(function (r) { return r.id; }),
    maxed: DEPTS.filter(function (d) { return lvOf(s0, d.id) >= 3; }).map(function (d) { return d.id; }), pos: lvOf(s0, 'ord') >= 1, owner0: b.oh };
}
function diagRow(r, big) {
  var d = DEPT[r.id];
  return '<div class="card dg' + (big ? ' top' : '') + '"><div class="row"><b>' + h(d.seal + ' ' + d.name + ' L' + r.L) + '</b><span class="pbg">' + KIND_NAME[d.kind] + '</span><span class="fine">' + h(r.title) + '</span></div>' +
    '<div class="row3"><span>建置 <b class="num">' + $m(r.cost) + '</b></span><span>月費 <b class="num">' + $m(r.fee) + '</b></span><span>每週多賺 <b class="num ' + (r.gain >= 0 ? 'pos' : 'neg') + '">' + $m(r.gain, true) + '</b></span><span>回本 <b class="num">' + (r.payback == null ? '唔回本' : r.payback < 1 ? '即刻' : Math.ceil(r.payback) + ' 週') + '</b></span><span>一年淨 <b class="num ' + (r.net >= 0 ? 'pos' : 'neg') + '">' + $m(r.net, true) + '</b></span></div>' +
    (big ? '<p class="fine">人把關：' + h(r.guard) + '。' + (Math.abs(r.ohDiff) >= 0.5 ? '老闆每週 ' + (r.ohDiff < 0 ? '少做 ' : '多做 ') + Math.abs(r.ohDiff).toFixed(1) + ' 個鐘；' : '') + (Math.abs(r.lostDiff) >= 1 ? '走客每週 ' + (r.lostDiff < 0 ? '少 ' : '多 ') + Math.abs(Math.round(r.lostDiff)) + ' 位。' : '') + '</p><button class="btn sm" data-act="diagGo" data-v="' + r.id + '">去部署</button>' : '') + '</div>';
}
function diagHTML() {
  var R = DIAG.run;
  if (R && !R.done) return '<div class="card"><b>試行緊：' + R.i + '／' + R.jobs.length + '</b>' + bar(R.i / R.jobs.length, 'g') + '<p class="fine">逐個崗位逐級試一年，大約十幾秒；遊戲照行。</p></div>';
  var D = G.diag;
  var head = '<p class="fine">用你間舖而家嘅狀態，逐個 AI 崗位、逐級試行一年（52 週、同一組客流），同「乜都唔加」比較；已扣月費、人工同出錯，AI 要幾週上線同磨合。' + (D ? '上次試：' + h(D.at) + '。' : '') + '數字係模擬估算，唔係經營建議。</p>' +
    '<div class="row"><button class="btn pri" data-act="diagRun">' + (D ? '用而家狀態再試' : '開始試行（大約十幾秒）') + '</button>' + (D ? '<button class="btn" data-act="diagDl">下載報告（HTML）</button>' : '') + '</div>';
  if (!D) return head + ctaHTML(true);
  var top = D.list.filter(function (r) { return D.top.indexOf(r.id) >= 0; }), no = D.list.filter(function (r) { return r.net <= 0; });
  return head +
    '<div class="card"><b>最抵三個</b>' + (top.length ? '' : '<p class="fine">而家冇一個崗位一年計賺得返：可能已經用緊，或者生意太細。</p>') + '</div>' + top.map(function (r) { return diagRow(r, true); }).join('') +
    '<details class="card"' + (no.length <= 6 ? ' open' : '') + '><summary><span><b>暫時唔抵（' + no.length + '）</b>：一年計蝕錢或者打和</span></summary>' + no.map(function (r) { return diagRow(r, false); }).join('') + '</details>' +
    (D.maxed.length ? '<p class="fine">已經用到 L3：' + D.maxed.map(function (id) { return DEPT[id].name; }).join('、') + '。</p>' : '') +
    (D.pos ? '<div class="card"><b>你已經有 POS</b><p class="fine">POS 負責記錄；AI 嘅位喺 POS 前（讀 WhatsApp 單、語音落單）、後（報表變提醒：熟客少咗嚟、食材貴咗）同中間嘅決定（排更、入貨）。唔使換系統。</p></div>' : '') +
    '<div class="card"><b>一定要人做</b><ul class="ul">' + MUST_HUMAN.map(function (x) { return '<li>' + h(x) + '</li>'; }).join('') + '</ul></div>' + ctaHTML(true);
}
ACT.diagRun = function () { diagStart(); renderPanel(true); };
ACT.diagGo = function (b) { var d = DEPT[b.dataset.v]; PANEL.aiFocus = d.id; openPanel('ai', d.kind); };
ACT.diagDl = function () { var D = G.diag; if (!D) return; downloadText('AI崗位診斷-' + G.s.name + '.html', diagDoc(D), 'text/html'); toast('已下載診斷報告'); };
function diagDoc(D) {
  var s = G.s, top = D.list.filter(function (r) { return D.top.indexOf(r.id) >= 0; }), no = D.list.filter(function (r) { return r.net <= 0; });
  function row(r) { var d = DEPT[r.id]; return '<tr><td>' + h(d.name + ' L' + r.L) + '</td><td>' + KIND_NAME[d.kind] + '</td><td>' + $m(r.cost) + '</td><td>' + $m(r.fee) + '</td><td>' + $m(r.gain, true) + '</td><td>' + (r.payback == null ? '唔回本' : Math.ceil(r.payback) + ' 週') + '</td><td>' + $m(r.net, true) + '</td><td>' + h(r.guard) + '</td></tr>'; }
  var th = '<tr><th>崗位</th><th>類別</th><th>建置費</th><th>月費</th><th>每週多賺</th><th>回本</th><th>一年淨</th><th>人把關</th></tr>';
  return '<!DOCTYPE html><html lang="zh-HK"><head><meta charset="utf-8"><title>AI 崗位診斷：' + h(s.name) + '</title><style>body{font-family:"Noto Sans HK","Microsoft JhengHei",sans-serif;max-width:900px;margin:24px auto;padding:0 16px;color:#222;line-height:1.55}h1{font-size:22px}h2{font-size:17px;margin-top:22px}table{border-collapse:collapse;width:100%;font-size:13px}td,th{border-bottom:1px solid #ddd;padding:6px;text-align:left;vertical-align:top}.f{color:#666;font-size:12px}img{float:right;margin-left:12px}</style></head><body>' +
    '<h1>AI 崗位診斷：' + h(s.name) + '</h1><p class="f">模擬日期 ' + h(D.at) + '。用遊戲入面間舖嘅狀態，逐個崗位逐級試行一年（52 週），同「乜都唔加」比較。AI 重構茶餐廳（hoslab，非牟利）· 數字係示範估算，唔係投資或者經營建議。</p>' +
    '<h2>最抵三個</h2><table>' + th + top.map(row).join('') + '</table>' + (top.length ? '' : '<p>而家冇一個崗位一年計賺得返。</p>') +
    '<h2>暫時唔抵</h2><table>' + th + no.map(row).join('') + '</table>' +
    (D.pos ? '<h2>已經有 POS</h2><p>POS 負責記錄；AI 嘅位喺 POS 前（讀單）、後（報表變提醒）同中間嘅決定。唔使換系統。</p>' : '') +
    '<h2>一定要人做</h2><ul>' + MUST_HUMAN.map(function (x) { return '<li>' + h(x) + '</li>'; }).join('') + '</ul>' +
    '<h2>下一步</h2>' + (typeof HOS_QR_SVG !== 'undefined' ? '<img width="110" height="110" alt="QR" src="data:image/svg+xml;charset=utf-8,' + encodeURIComponent(HOS_QR_SVG) + '">' : '') + '<p>想用你間舖嘅真實數再計一次：Telegram ' + h(CTA.tg) + '（' + h(CTA.how) + '）。</p></body></html>';
}

/* ══ 同行比較同成績卡 ══
   同行＝同一個開局、同一組客流：你、精明老闆示範做法（引擎跑）、隔籬傳統茶記（對照店）。自訂開局冇示範做法。 */
var PEER = { week: -1 };
function peerData() {
  var s = G.s, n = s.hist.length;
  if (PEER.week !== s.week || PEER.op !== s.op) {
    PEER = { week: s.week, op: s.op, smart: null };
    if (!G.custom && n > 0 && SMART_PLAN[s.op]) { var r = runSim(s.op, 'smart', s.seed, n, { dig: s.dig }); PEER.smart = monthRows(r.s).reduce(function (a, x) { return a + x.profit; }, 0); }
  }
  var sum = function (x) { return monthRows(x).reduce(function (a, m) { return a + m.profit; }, 0); };
  var me = sum(s), ctl = sum(G.ctl), H = s.hist.slice(-4);
  var lostR = H.reduce(function (a, x) { return a + x.lost; }, 0) / Math.max(1, H.reduce(function (a, x) { return a + x.demand; }, 0));
  var r0 = 0, r1 = 0; for (var k in s.regs0) { r0 += s.regs0[k]; r1 += s.regs[k]; }
  var ai = s.hist.reduce(function (a, x) { return a + (x.led ? x.led.net : 0); }, 0);
  var peers = [{ n: '你', v: me }, { n: '隔籬傳統茶記', v: ctl }].concat(PEER.smart != null ? [{ n: '精明老闆（示範做法）', v: PEER.smart }] : []).sort(function (a, b) { return b.v - a.v; });
  return { me: me, ctl: ctl, smart: PEER.smart, weeks: n, lostR: lostR, keep: r0 ? r1 / r0 : 1, ai: ai, oh: H.reduce(function (a, x) { return a + x.ownerH; }, 0) / Math.max(1, H.length), nAI: aiCount(s), rank: peers.map(function (p) { return p.n; }).indexOf('你') + 1, peers: peers };
}
function cardHTML() {
  var P = peerData();
  return '<p class="fine">同一個開局、同一組客流，比較累計盈虧（連一次性支出）。精明老闆係遊戲預設嘅示範做法；隔籬係唔用 AI、做唔切先請人嘅傳統對照店。數字係模擬。</p>' +
    '<div class="card">' + P.peers.map(function (p, i) { return '<div class="vs"><span>' + (i + 1) + '. ' + h(p.n) + '</span><b class="num' + (p.v < 0 ? ' neg' : '') + '">' + $m(p.v, true) + '</b></div>'; }).join('') + '</div>' +
    '<div class="cardwrap"><canvas id="scoreCv" width="1080" height="1350"></canvas></div>' +
    '<div class="row"><button class="btn pri" data-act="cardDl">下載成績卡（PNG，1080×1350）</button><span class="fine">右下角寫明係模擬，適合 IG。</span></div>';
}
function cardDraw(cv, done) {
  var P = peerData(), s = G.s, c = cv.getContext('2d'), W = 1080, H = 1350, F = '"Noto Sans HK","PingFang HK","Microsoft JhengHei",sans-serif';
  c.fillStyle = '#161616'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#f2a600'; c.fillRect(0, 0, W, 14);
  c.fillStyle = '#9c9c9c'; c.font = '600 30px ' + F; c.fillText('AI 重構茶餐廳 · 成績卡', 70, 100);
  c.fillStyle = '#efefef'; c.font = '800 68px ' + F; c.fillText(s.name, 70, 190);
  c.fillStyle = '#9c9c9c'; c.font = '500 30px ' + F; c.fillText((G.custom ? '自訂開局' : OPENING[s.op].name) + ' · 做咗 ' + P.weeks + ' 週 · ' + P.nAI + ' 個 AI 崗位', 70, 245);
  function box(x, y, k, v, sub, col) { c.fillStyle = '#222'; c.beginPath(); c.roundRect ? c.roundRect(x, y, 450, 200, 24) : c.rect(x, y, 450, 200); c.fill(); c.fillStyle = '#9c9c9c'; c.font = '500 28px ' + F; c.fillText(k, x + 30, y + 52); c.fillStyle = col || '#efefef'; c.font = '800 60px ' + F; c.fillText(v, x + 30, y + 125); c.fillStyle = '#777'; c.font = '400 24px ' + F; c.fillText(sub, x + 30, y + 170); }
  var g = '#2fcf78', r = '#ff5b4a';
  box(70, 300, '累計盈虧', $m(P.me, true), '隔籬 ' + $m(P.ctl, true), P.me >= 0 ? g : r);
  box(560, 300, '贏隔籬', $m(P.me - P.ctl, true), '同一組客流', P.me >= P.ctl ? g : r);
  box(70, 530, 'AI 淨效益', $m(P.ai, true), '同一週冇 AI 比較', P.ai >= 0 ? g : r);
  box(560, 530, '老闆每週', Math.round(P.oh) + ' 個鐘', '近 4 週平均');
  box(70, 760, '走客率', Math.round(P.lostR * 100) + '%', '近 4 週', P.lostR > 0.1 ? r : null);
  box(560, 760, '熟客留存', Math.round(P.keep * 100) + '%', '同開局比', P.keep < goalKeep(OPENING[G.s.op].goal, G.s.dig) ? r : null);
  c.fillStyle = '#efefef'; c.font = '700 34px ' + F; c.fillText('同行比較：第 ' + P.rank + '／' + P.peers.length, 70, 1030);
  c.font = '400 26px ' + F; c.fillStyle = '#9c9c9c';
  P.peers.forEach(function (p, i) { c.fillText((i + 1) + '. ' + p.n + '  ' + $m(p.v, true), 70, 1080 + i * 40); });
  c.fillStyle = '#777'; c.font = '400 22px ' + F;
  c.fillText('模擬結果，數字係示範估算，唔係經營建議。hoslab · 非牟利', 70, 1290);
  c.fillText('Telegram ' + CTA.tg, 70, 1320);
  if (typeof HOS_QR_SVG === 'undefined') { if (done) done(); return; }
  var img = new Image(); img.onload = function () { c.fillStyle = '#fff'; c.fillRect(840, 1080, 180, 180); c.drawImage(img, 846, 1086, 168, 168); if (done) done(); };
  img.onerror = function () { if (done) done(); };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(HOS_QR_SVG);
}
ACT.cardDl = function () {
  var cv = el('scoreCv'); if (!cv) return;
  cardDraw(cv, function () { cv.toBlob(function (b) { var a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = '成績卡-' + G.s.name + '.png'; document.body.appendChild(a); a.click(); rm2(a); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }); });
  toast('已下載成績卡');
};
/* 報告面板加兩頁 */
(function () {
  var R = PANEL.defs.report, r0 = R.render, a0 = R.after;
  R.subs = R.subs.concat([['diag', '崗位診斷'], ['card', '成績卡'], ['hos', 'hoslab']]);
  R.render = function (sub) { if (sub === 'diag') return diagHTML(); if (sub === 'card') return cardHTML(); if (sub === 'hos') return hosHTML(); return r0(sub); };
  R.after = function (sub) { if (a0) a0(sub); if (sub === 'card' && el('scoreCv')) cardDraw(el('scoreCv')); };
})();
PANEL_REL['report:diag'] = [['ai:maint', 'AI 維護'], ['report:pay', '回本比較']];
PANEL_REL['report:card'] = [['report:vs', '你同隔籬']];

/* ══ AI 持續維護（engine：AI_MAINT、aiDrift） ══ */
var MAINT_OPT = [
  { v: 'none', label: '冇人理', pros: ['唔使錢、唔使時間'], cons: ['上線 8 週之後效果每週跌 1.5%，最多跌 40%（菜單改咗、客講法變咗、供應商改模型）'] },
  { v: 'staff', label: '員工兼顧', pros: ['唔使額外錢', '效果最多跌 15%，跌得慢'], cons: ['老闆每個崗位每週多做約 15 分鐘（最多 3 個鐘）'] },
  { v: 'vendor', label: '外判維護', pros: ['定期調校，效果唔會跌', '供應商改動有人跟'], cons: ['每月 $800 起，每多一個崗位 +$150（示範估算）'] }
];
function maintHTML() {
  var s = G.s, n = aiCount(s), cur = s.aiMaint || 'none';
  var rows = DEPTS.filter(function (d) { return lvOf(s, d.id) > 0; }).map(function (d) {
    var dr = aiDrift(s, d.id), a = s.ai[d.id];
    return '<div class="vs"><span>' + h(d.name + ' L' + a.lv) + '</span><b class="num' + (dr > 0.1 ? ' neg' : '') + '">' + Math.round((1 - dr) * 100) + '%</b><b class="num ctl">上線 ' + Math.max(0, s.week - a.since) + ' 週</b></div>';
  }).join('');
  return '<p class="fine">AI 唔係裝完就算：菜單改咗、客人講法變咗、供應商換模型，效果會慢慢跌。揀邊個睇住佢。</p>' +
    segPick('aiMaint', MAINT_OPT, cur, '下星期一起計。而家 ' + n + ' 個崗位用緊 AI' + (cur === 'vendor' && n ? '，外判每月約 ' + $m(800 + 150 * n) : cur === 'staff' && n ? '，老闆每週多約 ' + Math.min(3, 0.25 * n).toFixed(1) + ' 個鐘' : '') + '。') +
    (rows ? '<div class="card"><b>每個崗位而家效果</b>' + rows + '<p class="fine">100% ＝ 啱啱調校好；換新一級會重新調校。</p></div>' : '<div class="card"><p class="fine">未有崗位用緊 AI。</p></div>') +
    (typeof modelHTML === 'function' ? modelHTML() : '');
}
ACT.aiMaint = function (b) { var v = b.dataset.v; G.s.aiMaint = v; if (v !== 'none') for (var k in G.s.ai) if (G.s.ai[k].lv) G.s.ai[k].tw = G.s.week; logMsg('AI', 'AI 維護改做「' + MAINT_OPT.filter(function (x) { return x.v === v; })[0].label + '」，下星期一起計', 'ai'); renderPanel(true); sfx('click'); };
(function () {
  var A = PANEL.defs.ai, r0 = A.render;
  A.subs = A.subs.concat([['maint', '維護同模型']]);
  A.render = function (sub) { return sub === 'maint' ? maintHTML() : r0(sub); };
})();
PANEL_REL['ai:maint'] = [['ai:bill', 'AI 帳單'], ['report:hos', 'hoslab 維護服務']];
var _ngHos = newGame;
/* 遊戲預設「冇人理」（現實：裝完冇人睇）；沙盒同平衡測試冇設定＝唔會跌（見 KNOWN_ISSUES） */
newGame = function (op, opts) { var g = _ngHos(op, opts); if (!(opts && opts.title)) g.s.aiMaint = 'none'; return g; };
/* 效果跌咗一成以上：入待處理 */
var _tdHos = todoItems;
todoItems = function (force) {
  var fresh = force || Date.now() - TODO.at >= 3000, out = _tdHos(force);
  if (!fresh || !G || !G.s || !G.s.aiMaint) return out;
  var bad = DEPTS.filter(function (d) { return aiDrift(G.s, d.id) >= 0.1; });
  if (bad.length) { out.splice(out.filter(function (x) { return x.lv !== 'i'; }).length, 0, { lv: 'y', text: 'AI「' + bad.map(function (d) { return d.name; }).slice(0, 3).join('、') + '」冇人維護，效果跌咗 ' + Math.round(aiDrift(G.s, bad[0].id) * 100) + '%', btn: '去維護', go: 'ai:maint' }); TODO.items = out; }
  return out;
};

/* ══ 三分鐘挑戰：真實時間三分鐘內做決定；完咗用你嘅設定推算之後 26 週，同隔籬比每月盈虧 ══
   門檻按引擎校準：精明老闆示範做法做得到，乜都唔做做唔到（見 CHANGELOG v0.14）。 */
var CH3 = [
  { id: 'B', op: 'B', seed: 301, name: '街坊茶記：午市做唔切', goal: '推算每月盈虧贏隔籬 $20,000 以上', need: 20000 },
  { id: 'C', op: 'C', seed: 302, name: '老字號：人手過多、蝕緊錢', goal: '推算每月盈虧贏隔籬 $25,000 以上，唔可以炒祥哥', need: 25000, master: true },
  { id: 'A', op: 'A', seed: 303, name: '一人冰室：老闆太攰', goal: '推算老闆每週 70 個鐘以下，而且每月賺 $5,000 以上', owner: 70, minM: 5000 }
];
var CH3_SEC = 180;
function lbLoad() { try { return JSON.parse(localStorage.getItem('cct-lb') || '{}'); } catch (e) { return {}; } }
function lbSave(L) { try { localStorage.setItem('cct-lb', JSON.stringify(L)); } catch (e) {} }
function lbHTML(id, n) {
  var L = (lbLoad()[id] || []).slice(0, n || 5);
  return L.length ? '<ol class="lb">' + L.map(function (x) { return '<li><b>' + h(x.n) + '</b><span class="num ' + (x.sc >= 0 ? 'pos' : 'neg') + '">' + $m(x.sc, true) + '／月</span><span class="fine">' + (x.pass ? '達標' : '未達標') + ' · ' + h(x.at) + '</span></li>'; }).join('') + '</ol>' : '<p class="fine">未有紀錄。</p>';
}
function openCh3() {
  showModal({ title: '三分鐘挑戰', force: true, wide: true, html: '<p>真實時間三分鐘：用速度掣快進，邊玩邊做決定（AI、排班、價錢、人手）。夠鐘之後，遊戲用你嘅設定推算之後 26 週，同隔籬比。每關同一個隨機種子，人人一樣，排行榜存喺你部機。</p>' +
    CH3.map(function (c) { return '<div class="card"><div class="row"><b>' + h(c.name) + '</b><button class="btn sm pri" data-act="ch3Go" data-v="' + c.id + '">開始</button></div><p class="fine">目標：' + h(c.goal) + '</p>' + lbHTML(c.id, 3) + '</div>'; }).join(''),
    buttons: [{ label: '返回' }] });
}
ACT.ch3 = function () { openCh3(); };
ACT.ch3Go = function (b) {
  var c = CH3.filter(function (x) { return x.id === b.dataset.v; })[0]; nextModal();
  el('title').hidden = true; el('sbWrap').hidden = true;
  newGame(c.op, { seed: c.seed }); G.chal3 = { id: c.id, left: CH3_SEC, done: false }; G.goalDone = true; G.speed = 3; G.tut = null;
  enterGame(); toast('三分鐘開始：' + c.goal);
};
function ch3Proj(s0, ctl, n) { var x = cloneJ(s0); x.cf = false; x.cash = 1e9; x.log = []; var tot = 0, oh = 0; for (var i = 0; i < n; i++) { var r = shopStep(x); if (ctl) controlPolicy(x); tot += r.profit; oh += r.ownerH; } return { m: tot / n * 52 / 12, oh: oh / n }; }
function ch3End() {
  var C = G.chal3; if (!C || C.done) return; C.done = true; G.paused = true;
  var c = CH3.filter(function (x) { return x.id === C.id; })[0], me = ch3Proj(G.s, false, 26), ct = ch3Proj(G.ctl, true, 26), lead = me.m - ct.m;
  var pass = c.owner ? me.oh <= c.owner && me.m >= c.minM : lead >= c.need && (!c.master || (G.s.staff.some(function (p) { return p.master && !p.quit; }) && !G.s.masterGone));
  C.res = { m: me.m, cm: ct.m, lead: lead, oh: me.oh, pass: pass };
  showModal({ title: (pass ? '達標：' : '未達標：') + c.name, force: true, wide: true, noClose: true,
    html: '<div class="stats">' + stat('你（推算每月）', $m(me.m, true), '', me.m < 0 ? 'bad' : '') + stat('隔籬（推算每月）', $m(ct.m, true)) + stat('贏隔籬', $m(lead, true), '', lead < 0 ? 'bad' : '') + stat('老闆每週', Math.round(me.oh) + ' 個鐘') + '</div>' +
      '<p>目標：' + h(c.goal) + '。' + (pass ? '做到！' : '差少少。試吓先睇「報告 › 回本比較」同「崗位診斷」。') + '</p><p class="fine">推算：用你夠鐘嗰刻嘅設定（AI、人手、價錢、排班），同一組客流推 26 週，唔計之後嘅事件；AI 建置費已經用咗，唔再計。數字係模擬。</p>' +
      '<label class="cuf"><span>排行榜名</span><input id="lbName" type="text" maxlength="12" value="我"></label>' + lbHTML(c.id, 5),
    buttons: [{ label: '存入排行榜，再玩', primary: true, fn: function () { ch3Rec(c); ACT.ch3Go({ dataset: { v: c.id } }); } }, { label: '存入排行榜，返主選單', fn: function () { ch3Rec(c); toTitle(); } }] });
}
function ch3Rec(c) {
  var L = lbLoad(), R = G.chal3.res, nm = (el('lbName') && el('lbName').value || '我').trim().slice(0, 12) || '我';
  var a = L[c.id] || []; a.push({ n: nm, sc: Math.round(R.lead * (c.owner ? 0 : 1) + (c.owner ? R.m : 0)), pass: R.pass, at: new Date().toISOString().slice(0, 10) });
  a.sort(function (x, y) { return (y.pass - x.pass) || (y.sc - x.sc); }); L[c.id] = a.slice(0, 10); lbSave(L);
}
function chalHTML() {
  var C = G && G.chal3; if (!C) return '';
  var c = CH3.filter(function (x) { return x.id === C.id; })[0], left = Math.max(0, C.left);
  return '<div class="gch3"><div><b>三分鐘挑戰</b>　' + h(c.goal) + '<span class="gl' + (left < 30 ? ' neg' : '') + '">' + Math.floor(left / 60) + ':' + ('0' + Math.floor(left % 60)).slice(-2) + '</span></div><div class="gbar"><i style="width:' + (left / CH3_SEC * 100).toFixed(1) + '%"></i></div>' +
    (C.done ? '' : '<button class="mini" data-act="ch3Stop">而家完（唔使等夠鐘）</button>') + '</div>';
}
ACT.ch3Stop = function () { ch3End(); };
var _dfHos = demoFrame;
demoFrame = function (dt) {
  _dfHos(dt);
  var C = G && G.chal3; if (!C || C.done || G.title || document.hidden) return;
  C.left -= dt; if (C.left <= 0) { C.left = 0; ch3End(); }
};
var _ttHos = toTitle;
toTitle = function () { document.documentElement.style.removeProperty('--accent'); _ttHos(); };

/* ══ 換店名同主色（店舖宣傳小遊戲示範）══ */
var BRAND_COL = ['#f2a600', '#e0533c', '#2f9e6e', '#2f7fb8', '#8a5cd6', '#d94f8a'];
function openBrand() {
  showModal({ title: '換店名同主色', force: true, html: '<p class="fine">示範「店舖宣傳小遊戲」：用你間舖嘅名同顏色。招牌會即刻換；唔影響數字。</p>' +
    '<label class="cuf"><span>店名</span><input id="brName" type="text" maxlength="10" value="' + h(G.s.name) + '"></label><div class="swatch">' + BRAND_COL.map(function (c) { return '<button data-act="brCol" data-v="' + c + '" style="background:' + c + '"' + ((G.brand || '#f2a600') === c ? ' class="on"' : '') + ' aria-label="' + c + '"></button>'; }).join('') + '</div>',
    buttons: [{ label: '套用', primary: true, fn: function () { var n = (el('brName').value || '').trim().slice(0, 10); if (n) G.s.name = n; brandApply(true); } }, { label: '取消' }] });
}
ACT.brCol = function (b) { G.brand = b.dataset.v; document.querySelectorAll('.swatch button').forEach(function (x) { x.classList.toggle('on', x === b); }); brandApply(false); };
function brandApply(rebuild) {
  if (G && G.brand) document.documentElement.style.setProperty('--accent', G.brand); else document.documentElement.style.removeProperty('--accent');
  if (rebuild && W3.ready) { buildWorld(G.s); renderHUD(); toast('招牌換咗：' + G.s.name); }
}
ACT.brand = function () { nextModal(); openBrand(); };
var _egHos = enterGame;
enterGame = function () { _egHos(); brandApply(false); };

/* ── 主選單同設定入口 ── */
var _rtHos = renderTitle;
renderTitle = function () {
  _rtHos();
  var bot = document.querySelector('#title .tp-bot');
  if (bot && !bot.querySelector('[data-act=custom]')) bot.insertAdjacentHTML('beforeend', '<button class="btn" data-act="custom">用你間舖開局</button><button class="btn" data-act="ch3">三分鐘挑戰</button><button class="btn" data-act="hos">hoslab 服務</button>');
};
var _osHos = openSettings;
openSettings = function () {
  _osHos();
  var set = document.querySelector('#modalWrap .set');
  if (set && G && !G.title) set.insertAdjacentHTML('beforeend', '<div class="set-row"><span class="lab">hoslab</span><button class="btn" data-act="brand">換店名同主色</button><button class="btn" data-act="hos">服務同聯絡</button></div>');
};
