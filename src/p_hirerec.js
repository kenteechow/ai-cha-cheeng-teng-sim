/* p_hirerec.js — v0.19 員工 › 建議聘請：用而家間舖嘅狀態，逐個應徵者試行，同「唔請人」比較，講邊個值得請同點解。
   · 只用玩家睇得到嘅資料（崗位、人工、返工時間、面試印象）；真正技術同另一樣特質唔可以用，亦唔可以喺介面透露。
   · 試行用另外幾組種子，唔會偷睇呢一局之後真係會發生乜；取平均，減少撞彩。
   · 結果放喺 REC（唔入 G、唔入存檔）；逐個人用 setTimeout 分批計，唔會卡住畫面。 */
var REC_WEEKS = 13, REC_SEEDS = [101, 202, 303, 404, 505];
var REC_SKILL = { ft: 0.92, pt: 0.87 }; /* 應徵者技術嘅中間數（真正技術要做落先知） */
var REC_MIN = 200; /* 每週多賺夠呢個數先叫「建議」，細過就當差唔多打和（示範估算） */
var REC_AREA = { cook: 'K', bar: 'B', floor: 'F', cashier: 'F', captain: 'F', dish: 'D' };
var REC_BAD = ['易遲到', '慢手', '想轉行', '怕 AI', '脾氣差'];
var REC = { key: '', job: 0, done: 0, total: 0, res: null, ideal: null };
/* 間舖有任何改動（人手、更表、AI、價錢、刷新名單……）就要重新計 */
function recKey(s) {
  return JSON.stringify(s, function (k, v) { return k === 'hist' || k === 'log' || k === 'months' || k === 'itemTot' || k === 'events' ? undefined : v; }) + JSON.stringify(G.cvRef || {});
}
function recTrim(s) { var x = cloneJ(s); x.cf = false; x.log = []; x.hist = (x.hist || []).slice(-4); return x; }
/* 試行：頭一週未返工唔計，之後 12 週取平均 */
function recRun(base, hire, seed) {
  var x = cloneJ(base), p = 0, lost = 0, low = x.cash; x.seed = base.seed + seed;
  if (hire) x.hireQ = (x.hireQ || []).concat([hire]);
  for (var i = 0; i < REC_WEEKS; i++) { var r = shopStep(x); low = Math.min(low, x.cash); if (i) { p += r.profit; lost += r.lost; } }
  return { p: p / (REC_WEEKS - 1), lost: lost / (REC_WEEKS - 1), low: low };
}
function recHire(s, c) { return { role: c.role, wage: c.wage, hourly: c.hourly, from: c.from, to: c.to, days: c.days, at: s.week, cv: { name: c.name, skill: REC_SKILL[c.type], trait: [c.trait[0]] } }; }
/* 每週人工連強積金（同引擎一樣計） */
function recCost(c) { var w = c.hourly ? Math.max(c.hourly, MIN_WAGE) * (c.to - c.from) * c.days : wk(c.wage); return w + Math.min(w * MPF_RATE, wk(MPF_CAP)); }
function recEval(base, bs, c) {
  var hr = recHire(base, c), g = 0, lost = 0, low = Infinity, lowB = Infinity, win = 0;
  REC_SEEDS.forEach(function (sd, i) { var t = recRun(base, hr, sd), d = t.p - bs[i].p; g += d; if (d > 0) win++; lost += bs[i].lost - t.lost; low = Math.min(low, t.low); lowB = Math.min(lowB, bs[i].low); });
  g /= REC_SEEDS.length; lost /= REC_SEEDS.length;
  var broke = low < 0 && low < lowB;
  return { gain: g, saved: lost, low: low, broke: broke, yes: g >= REC_MIN && win >= REC_SEEDS.length - 1 && !broke };
}
function recStart(s, key) {
  var job = ++REC.job, base = recTrim(s), L = [], bs = null, i = 0;
  HIRE_ORDER.forEach(function (r) { ['ft', 'pt'].forEach(function (t) { cvs(r, t).forEach(function (c, n) { if (!c.taken) L.push({ role: r, type: t, i: n, c: c }); }); }); });
  /* 理想更：每個崗位 × 每段兼職時間，用一般時薪試；今個星期冇呢類人應徵都講到應該請邊類 */
  ['cook', 'bar', 'floor', 'dish'].forEach(function (r) { PT_SHIFTS.forEach(function (S) { L.push({ role: r, type: 'pt', ideal: 1, c: { name: '', role: r, type: 'pt', wage: null, hourly: Math.round(HIRE_ROLES[r].pt * 1.04), from: S[1], to: S[2], shift: S[0], days: 5, trait: ['穩陣'] } }); }); });
  REC.key = key; REC.res = null; REC.ideal = null; REC.done = 0; REC.total = L.length;
  (function step() {
    if (job !== REC.job) return; /* 狀態改咗，舊嗰次作廢 */
    if (!bs) bs = REC_SEEDS.map(function (sd) { return recRun(base, null, sd); });
    else if (i < L.length) { var e = recEval(base, bs, L[i].c); for (var k in e) L[i][k] = e[k]; i++; REC.done = i; }
    if (i < L.length) { setTimeout(step, 0); return; }
    /* 收銀同樓面做同一區；差唔多就揀樓面（樓面仲可以幫手洗碗） */
    var sc = function (x) { return x.gain - (x.role === 'cashier' ? 120 : 0); };
    L.sort(function (a, b) { return (b.yes ? 1 : 0) - (a.yes ? 1 : 0) || sc(b) - sc(a); });
    REC.ideal = L.filter(function (x) { return x.ideal && x.yes; })[0] || null;
    REC.res = L.filter(function (x) { return !x.ideal; });
    if (PANEL.id === 'staff' && PANEL.sub === 'rec') renderPanel(true);
  })();
}
/* 點解請呢個人：今個星期喺佢返工時間，嗰區做唔切走咗幾多客；排班缺幾多個時段 */
function recWhy(s, x) {
  var c = x.c, a = REC_AREA[c.role], by = {}, top = null, gaps = 0, out = [];
  var hit = function (sl) { return overlapH(c.from, c.to, sl.from, sl.to) >= 1; };
  (G.wk ? G.wk.days : []).forEach(function (d) {
    for (var k in d.slot || {}) { var v = d.slot[k]; if (v.bt === a && hit(v)) by[k] = (by[k] || 0) + Math.max(0, v.d - v.s); }
    if (d.open) rotaGaps(s, d.dow).forEach(function (g) { if (!g.covered && g.area === a && hit(g.n)) gaps++; });
  });
  for (var k2 in by) if (by[k2] >= 5 && (!top || by[k2] > by[top])) top = k2;
  if (top) out.push('今個星期' + SLOT_NAME[top] + AREA_NAME[a] + '做唔切，估計走 ' + Math.round(by[top]) + ' 位客');
  if (gaps) out.push('下星期排班，' + AREA_NAME[a] + '有 ' + gaps + ' 個時段缺人');
  if (x.saved >= 1) out.push('請咗之後，每週少走約 ' + Math.round(x.saved) + ' 位客');
  if (c.role === 'captain') out.push('部長會分擔老闆嘅排更同衛生工作');
  return out;
}
/* 今個星期走客最多係邊個時段、邊一區（請人未必解決到，例如坐滿） */
function recBottle() {
  var by = {}, top = null;
  (G.wk ? G.wk.days : []).forEach(function (d) { for (var k in d.slot || {}) { var v = d.slot[k], id = k + ':' + v.bt; by[id] = (by[id] || 0) + Math.max(0, v.d - v.s); } });
  for (var i in by) if (by[i] >= 10 && (!top || by[i] > by[top])) top = i;
  return top ? { slot: top.split(':')[0], area: top.split(':')[1], n: Math.round(by[top]) } : null;
}
function recWho(c) { return '<b>' + h(c.name) + '</b><span class="tag2">' + (c.type === 'pt' ? '兼職' : '全職') + HIRE_ROLES[c.role].name + '</span>'; }
function recAmt(v) { return '<b class="num ' + (v >= 0 ? 'rcp' : 'neg') + '">' + $m(v, true) + '</b>'; }
function recBtns(x) {
  var v = x.role + ':' + x.type;
  return '<div class="chips"><button class="btn sm' + (x.yes ? ' pri' : '') + '" data-act="recHire" data-v="' + v + ':' + x.i + '">請佢</button><button class="btn sm" data-act="recGo" data-v="' + v + '">睇呢個崗位嘅應徵者</button></div>';
}
function recCard(s, x, top) {
  var c = x.c, bad = REC_BAD.indexOf(c.trait[0]) >= 0, cost = recCost(c);
  return '<div class="card nolink' + (top ? ' hi' : '') + '"><div class="row rcw">' + recWho(c) + '<span>' + (c.wage ? $m(c.wage) + '／月' : '$' + c.hourly + '／小時') + '</span></div>' +
    '<div class="row3"><span>' + (c.shift ? c.shift + ' ' : '') + hhmm(c.from * 60) + '–' + hhmm(c.to * 60) + '</span><span>每週 ' + c.days + ' 日</span><span>經驗 ' + c.yrs + ' 年</span></div>' +
    '<div class="stats">' + stat('每週多賺', recAmt(x.gain)) + stat('每週人工', $m(cost)) + stat('最低現金', $m(x.low), '', x.low < 0 ? 'bad' : '') + '</div>' +
    '<ul class="ul">' + recWhy(s, x).map(function (t) { return '<li>' + h(t) + '</li>'; }).join('') + '</ul>' +
    '<p class="fine"><span class="' + (bad ? 'con' : '') + '">面試印象：' + h(c.trait[0]) + '</span></p>' + recBtns(x) + '</div>';
}
/* 今個星期冇啱嘅人應徵：講明應該等邊類人，可以即刻刷新名單 */
function recIdeal(s, x) {
  var c = x.c;
  return '<div class="card hi nolink"><div class="row rcw"><b>應該請</b><span class="tag2">兼職' + HIRE_ROLES[c.role].name + '</span><span>' + c.shift + ' ' + hhmm(c.from * 60) + '–' + hhmm(c.to * 60) + '</span></div>' +
    '<div class="stats">' + stat('每週多賺', recAmt(x.gain)) + stat('每週人工', $m(recCost(c))) + stat('最低現金', $m(x.low), '', x.low < 0 ? 'bad' : '') + '</div>' +
    '<ul class="ul">' + recWhy(s, x).map(function (t) { return '<li>' + h(t) + '</li>'; }).join('') + '</ul>' +
    '<p class="fine">但今個星期嘅應徵者冇人值得請：時間唔啱，或者人工高過幫到手嘅錢。可以刷新名單、下星期再睇，或者請替更頂住先。</p>' +
    '<div class="chips"><button class="btn sm pri" data-act="recRefresh" data-v="' + c.role + '">刷新名單（$' + REFRESH_COST + '）</button><button class="btn sm" data-act="pgo" data-v="staff:hire">去請替更</button></div></div>';
}
function recTable(R) {
  var cell = function (r, t) {
    var L = R.filter(function (x) { return x.role === r && x.type === t; }); if (!L.length) return '<td>' + (HIRE_ROLES[r][t] ? '冇人應徵' : '—') + '</td>';
    var b = L.reduce(function (a, x) { return x.gain > a.gain ? x : a; });
    return '<td><button class="mini" data-act="recGo" data-v="' + r + ':' + t + '">' + recAmt(b.gain) + '</button></td>';
  };
  return '<div class="card"><b>每個崗位試算（每週多賺或者蝕）</b><table class="t"><thead><tr><th>崗位</th><th>全職</th><th>兼職</th></tr></thead><tbody>' + HIRE_ORDER.map(function (r) { return '<tr><td>' + HIRE_ROLES[r].name + '</td>' + cell(r, 'ft') + cell(r, 'pt') + '</tr>'; }).join('') + '</tbody></table>' +
    '<p class="fine">每格係嗰個崗位最抵嗰位應徵者。撳個數去睇晒名單。</p></div>';
}
function recHTML() {
  if (G.view === 'ctl') return '<p class="fine">你而家參觀緊隔籬；返自己間舖先睇到建議。</p>';
  var s = G.s, key = recKey(s); if (REC.key !== key) recStart(s, key);
  var head = '<p class="fine">用你間舖而家嘅人手、更表同客流，逐個應徵者試行，同「唔請人」比較。</p>';
  if (!REC.res) return head + '<div class="card"><b>試緊每位應徵者</b><div class="row">' + bar(REC.done / Math.max(1, REC.total), 'g') + '<span class="num">' + REC.done + '／' + REC.total + '</span></div></div>';
  var R = REC.res, yes = R.filter(function (x) { return x.yes; }), q = (s.hireQ || []).filter(function (x) { return x.cv; }), quit = s.staff.filter(function (p) { return p.quit && !p.temp; }), html = head;
  if (q.length) html += '<p class="fine">等緊入職 ' + q.length + ' 人，已經計埋。</p>';
  if (quit.length && s.policy.replace) html += '<p class="fine">離職中 ' + quit.length + ' 人，走咗之後會自動補返同崗位，已經計埋。</p>';
  if (yes.length) {
    var used = {}, alt = []; used[yes[0].role] = 1;
    yes.forEach(function (x) { if (!used[x.role] && alt.length < 2) { used[x.role] = 1; alt.push(x); } });
    var I = REC.ideal, more = I && I.gain > yes[0].gain + 300;
    html += '<h4 class="rch">建議請呢位</h4>' + recCard(s, yes[0], true) + (more ? '<div class="row rcw"><span class="fine">如果有呢類人應徵會更好</span><span class="tag2">兼職' + HIRE_ROLES[I.role].name + '</span><span class="fine">' + I.c.shift + ' ' + hhmm(I.c.from * 60) + '–' + hhmm(I.c.to * 60) + '</span>' + recAmt(I.gain) + '</div>' : '');
    if (alt.length) html += '<h4 class="rch">其他值得請嘅崗位</h4><p class="fine">每個係單獨請嘅效果，唔可以加埋；請咗一個之後會重新計。</p>' + alt.map(function (x) { return recCard(s, x); }).join('');
  } else if (REC.ideal) html += recIdeal(s, REC.ideal);
  else {
    var bt = recBottle(), fix = { S: ['space:seat', '去改擺位'], K: ['space:kitchen', '去廚房'], F: ['ai:over', '去 AI 部署'] }, b = R[0], broke = R.some(function (x) { return x.broke && x.gain >= REC_MIN; });
    html += '<div class="card hi nolink"><b>暫時唔建議請人</b><p class="fine">' + (broke ? '有人請咗會多賺，但現金會跌穿零，要先搞掂現金。' : '每位應徵者試落去，多賺嘅錢都唔夠俾人工，或者只係差唔多打和。') + '</p>' +
      (b ? '<div class="row rcw"><span class="fine">最接近嗰位</span>' + recWho(b.c) + recAmt(b.gain) + '</div>' : '') +
      (bt ? '<p class="fine">今個星期' + SLOT_NAME[bt.slot] + (bt.area === 'S' ? '坐滿' : AREA_NAME[bt.area] + '做唔切') + '，走咗約 ' + bt.n + ' 位客</p>' : '') +
      '<p class="fine">想繁忙時少走客，可以先調更，或者淨係最忙嗰日請替更。</p><div class="chips">' + (bt && fix[bt.area] ? '<button class="btn sm pri" data-act="pgo" data-v="' + fix[bt.area][0] + '">' + fix[bt.area][1] + '</button>' : '') + '<button class="btn sm" data-act="pgo" data-v="staff:rota">去排班</button><button class="btn sm" data-act="pgo" data-v="staff:hire">去請替更</button></div></div>';
  }
  return html + recTable(R) +
    '<p class="fine">數字係新人開工後 12 個星期嘅平均，已扣人工同強積金，亦計埋新人頭幾週慢手。最低現金係試算期間最低嗰刻。</p><p class="fine">真正技術同另一樣性格要做落先知，呢度用一般水平計；突發事件冇計。數字係示範估算。</p>';
}
ACT.recHire = function (b) { var v = b.dataset.v.split(':'); hireCv(cvs(v[0], v[1])[+v[2]]); sfx('click'); if (typeof TODO !== 'undefined') TODO.at = 0; };
ACT.recRefresh = function (b) { var u = hireUI(); u.role = b.dataset.v; u.type = 'pt'; ACT.hireRefresh(); };
ACT.recGo = function (b) { var v = b.dataset.v.split(':'), u = hireUI(); u.role = v[0]; u.type = v[1]; openPanel('staff', 'hire'); };

/* 英文：呢頁嘅字 */
(function () {
  var D = { '建議聘請': 'Who to hire', '全職': 'Full-time', '早市': 'Morning', '崗位': 'Role', '相關': 'Related', '‹ 返回': '‹ Back', '回本比較': 'Payback',
    '用你間舖而家嘅人手、更表同客流，逐個應徵者試行，同「唔請人」比較。': 'Each applicant is tried out on your shop as it is now (staff, shifts, customers) and compared with hiring nobody.',
    '試緊每位應徵者': 'Trying out each applicant', '建議請呢位': 'Recommended hire', '其他值得請嘅崗位': 'Other roles worth hiring',
    '每個係單獨請嘅效果，唔可以加埋；請咗一個之後會重新計。': 'Each figure is for hiring that person alone, so do not add them up. The page recalculates after each hire.',
    '每週多賺': 'Extra profit / week', '每週人工': 'Pay / week', '最低現金': 'Lowest cash', '請佢': 'Hire', '睇呢個崗位嘅應徵者': 'See applicants for this role',
    '部長會分擔老闆嘅排更同衛生工作': 'A captain takes over scheduling and hygiene work from the owner', '每個崗位試算（每週多賺或者蝕）': 'Every role tried out (weekly gain or loss)',
    '每格係嗰個崗位最抵嗰位應徵者。撳個數去睇晒名單。': 'Each figure is the best applicant for that role. Click it to see the full list.', '冇人應徵': 'No applicants',
    '暫時唔建議請人': 'No hire recommended for now', '有人請咗會多賺，但現金會跌穿零，要先搞掂現金。': 'Some hires would pay off, but cash would drop below zero first. Sort out cash before hiring.',
    '每位應徵者試落去，多賺嘅錢都唔夠俾人工，或者只係差唔多打和。': 'No applicant earns clearly more than they cost.', '最接近嗰位': 'Closest', '應該請': 'You need', '刷新名單（$400）': 'New applicants ($400)', '如果有呢類人應徵會更好': 'Even better, if one applies',
    '但今個星期嘅應徵者冇人值得請：時間唔啱，或者人工高過幫到手嘅錢。可以刷新名單、下星期再睇，或者請替更頂住先。': 'But nobody applying this week is worth hiring: the hours do not fit, or they cost more than they bring in. Refresh the list, check again next week, or use a temp for now.',
    '想繁忙時少走客，可以先調更，或者淨係最忙嗰日請替更。': 'To lose fewer customers at peak times, adjust shifts first, or bring in a temp on the busiest day only.', '去排班': 'Go to schedule', '去請替更': 'Get a temp', '去改擺位': 'Change seating', '去廚房': 'Go to kitchen', '去 AI 部署': 'Go to AI',
    '數字係新人開工後 12 個星期嘅平均，已扣人工同強積金，亦計埋新人頭幾週慢手。最低現金係試算期間最低嗰刻。': 'Figures are averages over the first 12 weeks on the job, after pay and MPF, and allow for new staff being slow at first. Lowest cash is the lowest point during the trial.',
    '真正技術同另一樣性格要做落先知，呢度用一般水平計；突發事件冇計。數字係示範估算。': 'True skill and the second trait only show on the job, so an average level is used. Random events are not included. All figures are demo estimates.',
    '你而家參觀緊隔籬；返自己間舖先睇到建議。': 'You are visiting next door. Go back to your shop to see recommendations.' };
  for (var k in D) if (!EN_DICT[k]) EN_DICT[k] = D[k];
  var T = { '手快': 'fast', '穩陣': 'steady', '口甜': 'charming', '細心': 'careful', '勤力': 'hard-working', '易遲到': 'often late', '慢手': 'slow', '想轉行': 'wants to change trade', '怕 AI': 'wary of AI', '識 WhatsApp': 'knows WhatsApp', '大學生': 'university student', '脾氣差': 'short-tempered' };
  var E = function (w) { return EN_DICT[w] || w; };
  EN_PAT.push(
    [/^› (.+)$/, function (_, a) { return '› ' + trEN(a); }], /* 面板標題嘅分頁名 */
    [/^(全職|兼職)(廚師|水吧|樓面|收銀|洗碗|部長)$/, function (_, a, b) { return E(a) + ' ' + E(b).toLowerCase(); }],
    [/^(\$[\d,]+)／月$/, '$1/month'], [/^(\$[\d,]+)／小時$/, '$1/hour'], [/^([+−]\$[\d,]+)$/, '$1'],
    [/^(早市|午市|晚市|午晚) (\d\d:\d\d–\d\d:\d\d)$/, function (_, a, b) { return ({ '早市': 'Morning', '午市': 'Lunch', '晚市': 'Dinner', '午晚': 'Lunch to dinner' })[a] + ' ' + b; }],
    [/^每週 (\d) 日$/, '$1 days/week'], [/^經驗 (\d+) 年$/, '$1 yrs experience'],
    [/^今個星期(早餐|午市|下午茶|晚市)(廚房|水吧|樓面|洗碗)做唔切，估計走 (\d+) 位客$/, function (_, a, b, n) { return E(b) + ' cannot keep up at ' + E(a).toLowerCase() + ' this week: about ' + n + ' customers lost'; }],
    [/^下星期排班，(廚房|水吧|樓面|洗碗)有 (\d+) 個時段缺人$/, function (_, a, n) { return 'Next week\'s schedule: ' + E(a).toLowerCase() + ' short of staff in ' + n + ' time slots'; }],
    [/^今個星期(早餐|午市|下午茶|晚市)(坐滿|(?:廚房|水吧|樓面|洗碗)做唔切)，走咗約 (\d+) 位客$/, function (_, a, b, n) { return (b === '坐滿' ? 'Seats are full' : E(b.slice(0, 2)) + ' cannot keep up') + ' at ' + E(a).toLowerCase() + ' this week: about ' + n + ' customers lost'; }],
    [/^請咗之後，每週少走約 (\d+) 位客$/, 'After hiring, about $1 fewer customers lost per week'],
    [/^面試印象：(.+)$/, function (_, a) { return 'Interview impression: ' + (T[a] || a); }],
    [/^等緊入職 (\d+) 人，已經計埋。$/, '$1 already hired and starting soon (included).'],
    [/^離職中 (\d+) 人，走咗之後會自動補返同崗位，已經計埋。$/, '$1 leaving. The same role is refilled automatically (included).']);
})();
