/* p_plan.js — 經營策略、員工動作（請人、加人工、調更、辭退）、排班表、貸款、收工彈數字。
   結構性改動（營業時間、價錢、人手）由下星期起計入引擎，介面會講明。 */
function opt(label, on, act, v, pros, cons, dis) {
  return '<button class="optc' + (on ? ' on' : '') + '" data-act="' + act + '" data-v="' + v + '"' + (dis ? ' disabled title="' + h(dis) + '"' : '') + '><b>' + h(label) + (on ? '<em>而家</em>' : '') + '</b>' + (pros || []).map(function (p) { return '<span class="pro">＋ ' + h(p) + '</span>'; }).join('') + (cons || []).map(function (c) { return '<span class="con">− ' + h(c) + '</span>'; }).join('') + (dis ? '<span class="con">' + h(dis) + '</span>' : '') + '</button>';
}
defPanel('plan', {
  title: '經營策略', subs: [['order', '落單'], ['hours', '營業時間'], ['price', '價錢'], ['supply', '入貨'], ['take', '外賣'], ['auto', '自動做法'], ['promo', '宣傳同優惠']],
  render: function (sub) {
    var s = G.s;
    if (sub === 'order') {
      var lv = lvOf(s, 'ord'), need = lv < 2 ? '要先部署 AI「落單」L2' : '';
      var st = lastWeeks(4);
      return '<p class="fine">下星期生效。近 4 週：長者熟客 ' + Math.round(s.regs.eld) + '／' + Math.round(s.regs0.eld) + '，落錯單 ' + Math.round(st.errs) + ' 張／週。</p><div class="opts">' +
        opt('全部人手落單', s.qr === 'manual', 'setQr', 'manual', ['長者最舒服'], ['樓面最忙']) +
        opt('後生客掃碼、長者照人手', s.qr === 'mixed', 'setQr', 'mixed', ['慳樓面時間', '保住長者'], ['樓面仍要幫長者'], need) +
        opt('全部強制掃碼', s.qr === 'forced', 'setQr', 'forced', ['樓面最慳時間'], ['長者熟客會走', '口碑會跌'], need) + '</div>' +
        (lv >= 3 ? '<p class="fine">已有語音落單（L3）：長者講一句就得，掃唔掃碼都冇所謂。</p>' : '');
    }
    if (sub === 'hours') {
      var o = s.shop.open;
      return '<p class="fine">下星期生效。客量跟每個鐘人流，開長咗唔係成比例多客；水電同人手要照計。</p>' +
        '<div class="card"><b>開舖收舖</b><div class="row"><span>開舖</span><span><button class="mini" data-act="hr" data-v="from:-0.5">−30 分</button> <b class="num">' + hhmm(o.from * 60) + '</b> <button class="mini" data-act="hr" data-v="from:0.5">＋30 分</button></span></div>' +
        '<div class="row"><span>收舖</span><span><button class="mini" data-act="hr" data-v="to:-0.5">−30 分</button> <b class="num">' + hhmm(o.to * 60) + '</b> <button class="mini" data-act="hr" data-v="to:0.5">＋30 分</button></span></div></div>' +
        '<div class="card"><b>逐日開唔開</b><div class="days">' + WEEKDAY_ZH.map(function (d, i) { return '<button class="day' + (o.days[i] ? ' on' : '') + '" data-act="dayTog" data-v="' + i + '">' + d + '</button>'; }).join('') + '</div><p class="fine">員工每週要有休息日（《僱傭條例》）；7 日營業要排好更。</p></div>' +
        '<div class="card"><b>農曆新年</b><div class="row"><span>年初一起休息</span><span><button class="mini" data-act="cny" data-v="-1">−</button> <b>' + s.cnyClose + ' 日</b> <button class="mini" data-act="cny" data-v="1">＋</button></span></div><p class="fine">新年加一喺「自動做法」設定。</p></div>';
    }
    if (sub === 'price') {
      var pi = s.priceIdx;
      return '<p class="fine">下星期生效。長者同學生對價錢最敏感；加價會令熟客流失加快。</p><div class="card"><b>整體價錢</b><div class="row"><button class="mini" data-act="price" data-v="-0.02">−2%</button><b class="num big">' + (pi >= 1 ? '+' : '') + Math.round((pi - 1) * 100) + '%</b><button class="mini" data-act="price" data-v="0.02">+2%</button></div>' +
        '<div class="kv"><span>早餐平均</span><b>' + $m(s.shop.price.bf * pi) + '</b><span>午市平均</span><b>' + $m(s.shop.price.lu * pi) + '</b><span>下午茶平均</span><b>' + $m(s.shop.price.tea * pi) + '</b><span>晚市平均</span><b>' + $m(s.shop.price.din * pi) + '</b></div>' +
        '<p class="fine">估計：加 2% 收入 +2%，過路客 −1% 至 −3%，長者熟客每月多走約 ' + (pi > 1 ? Math.round((pi - 1) * 12 * 1.4 * 4.3 * 10) / 10 : 0.5) + '%。</p></div>';
    }
    if (sub === 'supply') {
      return '<p class="fine">下星期生效。</p><div class="opts">' + Object.keys(SUPPLIER).map(function (k) {
        var S = SUPPLIER[k];
        return opt(S.name, s.supplier === k, 'setSup', k, k === 'whole' ? ['月結、有單據', '老闆唔使朝早去'] : k === 'market' ? ['平約 7%'] : ['平約 15%'], k === 'whole' ? ['價錢標準'] : k === 'market' ? ['現金、老闆每週多 5 個鐘'] : ['每週約 1% 機會被揭發：記 10 分、口碑大跌']);
      }).join('') + '</div>';
    }
    if (sub === 'take') {
      var lt = lastWeeks(4);
      return '<p class="fine">近 4 週：平台單 ' + Math.round(lt.platOrders) + '／週、自家單 ' + Math.round(lt.ownOrders) + '／週、平台佣金 ' + $m(lt.plat) + '／週。</p><div class="opts">' +
        opt('上外賣平台', s.platOn, 'setPlat', '1', ['多單'], ['每單抽 ' + Math.round((s.platFee || PLAT_FEE) * 100) + '%']) +
        opt('唔上平台（只做自家）', !s.platOn, 'setPlat', '0', ['唔使俾佣'], ['外賣單少好多，部分會轉自家']) + '</div><p class="fine">自家外賣靠 AI「外」同「覆」幫手接單。</p>';
    }
    if (sub === 'auto') {
      var st2 = s.strats || {};
      return '<p class="fine">重複嘅決定可以預先揀好，事件發生就自動照做，右下角會提示；揀「每次問我」先彈窗。</p>' + Object.keys(STRAT_KEYS).map(function (k) {
        var K = STRAT_KEYS[k], cur = st2[k] == null ? 'ask' : st2[k];
        var cnt = G.log.filter(function (x) { return x.text.indexOf(K.name) === 0 && x.w >= s.week - 4; }).length;
        return '<div class="card"><b>' + K.name + '</b><div class="chips">' + ['ask'].concat(K.opts.map(function (_, i) { return i; })).map(function (v) { return '<button class="chip' + (String(cur) === String(v) ? ' on' : '') + '" data-act="setStrat" data-v="' + k + ':' + v + '">' + (v === 'ask' ? '每次問我' : h(K.opts[v])) + '</button>'; }).join('') + '</div><p class="fine">近 4 週發生 ' + cnt + ' 次。</p></div>';
      }).join('');
    }
    if (sub === 'promo') return promoHTML(s);
    return '';
  }
});
function lastWeeks(n) { var H = G.s.hist.slice(-n), o = {}; ['errs', 'platOrders', 'ownOrders', 'plat'].forEach(function (k) { o[k] = H.reduce(function (a, x) { return a + (x[k] || 0); }, 0) / Math.max(1, H.length); }); return o; }
ACT.setQr = function (b) { G.s.qr = b.dataset.v; logMsg('策略', '落單改為：' + { manual: '全部人手', mixed: '後生客掃碼、長者照人手', forced: '全部強制掃碼' }[G.s.qr] + '（下星期生效）', 'sys'); renderPanel(true); };
ACT.hr = function (b) { var v = b.dataset.v.split(':'), o = G.s.shop.open; o[v[0]] = clamp(o[v[0]] + +v[1], v[0] === 'from' ? 5.5 : o.from + 6, v[0] === 'from' ? o.to - 6 : 23.5); renderPanel(true); logMsg('策略', '營業時間改為 ' + hhmm(o.from * 60) + '–' + hhmm(o.to * 60) + '（下星期生效）', 'sys'); };
ACT.dayTog = function (b) { var o = G.s.shop.open, i = +b.dataset.v; o.days[i] = o.days[i] ? 0 : 1; if (!o.days.some(Boolean)) o.days[i] = 1; assignRest(G.s); renderPanel(true); };
ACT.cny = function (b) { G.s.cnyClose = clamp(G.s.cnyClose + +b.dataset.v, 0, 3); renderPanel(true); };
ACT.price = function (b) { G.s.priceIdx = clamp(+(G.s.priceIdx + +b.dataset.v).toFixed(2), 0.86, 1.2); renderPanel(true); };
ACT.setSup = function (b) { G.s.supplier = b.dataset.v; logMsg('策略', '入貨改用：' + SUPPLIER[G.s.supplier].name, 'sys'); renderPanel(true); };
ACT.setPlat = function (b) { G.s.platOn = b.dataset.v === '1'; renderPanel(true); };
ACT.setStrat = function (b) { var v = b.dataset.v.split(':'); G.s.strats = G.s.strats || {}; G.s.strats[v[0]] = v[1] === 'ask' ? 'ask' : +v[1]; renderPanel(true); };
ACT.promo = function (b) {
  var s = G.s, p = PROMO[b.dataset.v]; ensureShop(s); if (!p || promoOn(s, p.id)) return;
  if (p.unlock && !(G.ach && G.ach[p.unlock])) return;
  if (s.cash < p.cost) { toast('現金唔夠'); return; }
  if (p.cost) oneOff(s, -p.cost, p.name, 'misc');
  s.promo[p.id] = s.week + p.weeks;
  logMsg('宣傳', p.name + '：下星期開始，做 ' + p.weeks + ' 週（' + segFxText(p.fx, s.tourPull).map(function (x) { return x.seg + x.txt; }).join('、') + '）', 'sys', true);
  renderPanel(true); sfx('cash');
};
ACT.deal = function (b) {
  var s = G.s, d = DEAL[b.dataset.v]; ensureShop(s); if (!d) return;
  s.deals[d.id] = !s.deals[d.id];
  logMsg('優惠', d.name + (s.deals[d.id] ? '：下星期開始' : '：下星期停'), 'sys');
  renderPanel(true);
};
/* 宣傳同優惠：每張卡寫明影響邊類客、點影響 */
function segChips(fx, pull) {
  return '<div class="segfx">' + segFxText(fx, pull).map(function (x) { return '<span class="' + (x.up ? 'up' : 'dn') + '"><b>' + h(x.seg) + '</b> ' + (x.up ? '↑ ' : '↓ ') + h(x.txt) + '</span>'; }).join('') + '</div>';
}
function promoHTML(s) {
  ensureShop(s);
  var socL = lvOf(s, 'soc'), mix = segMixOf(s);
  var head = '<p class="fine">唔同客喺唔同地方見到你：學生同上班族睇 IG／Threads，家長睇屋邨 FB 群組，長者靠街坊口碑同子女轉發，遊客睇小紅書。全部下星期生效。</p>' +
    '<div class="segbar">' + mix.map(function (m) { return '<span style="flex:' + Math.max(0.001, m.share) + '" title="' + h(m.name) + ' ' + Math.round(m.share * 100) + '%">' + (m.share >= 0.15 ? h(m.name) : '') + '</span>'; }).join('') + '</div><p class="fine">上星期堂食客：' + mix.map(function (m) { return h(m.name) + ' ' + Math.round(m.share * 100) + '%'; }).join('・') + '。' + (socL >= 2 ? '已有 AI 社交媒體 L' + socL + '：出帖由 AI 做，老闆鐘少七成、效果 ×1.25。' : '出帖要老闆自己做；AI「社交媒體」L2 以上可以幫手。') + '</p>';
  var pr = '<h4>限時宣傳</h4>' + PROMOS.map(function (p) {
    var on = promoOn(s, p.id), left = on ? s.promo[p.id] - s.week : 0, locked = p.unlock && !(G.ach && G.ach[p.unlock]);
    var hrs = p.ownerH * (p.post && socL >= 2 ? 0.3 : 1);
    return '<div class="card promo"><div class="row"><b>' + h(p.name) + '</b><button class="btn sm' + (on ? '' : ' pri') + '" data-act="promo" data-v="' + p.id + '"' + (on || locked ? ' disabled' : '') + '>' + (locked ? '做滿兩個月先解鎖' : on ? '宣傳緊（剩 ' + left + ' 週）' : '開始') + '</button></div>' +
      '<p class="fine">' + (p.cost ? $m(p.cost) : '免費') + '・' + p.weeks + ' 週・老闆每週 ' + (Math.round(hrs * 10) / 10) + ' 個鐘</p>' +
      segChips(p.fx, s.tourPull) + '<p class="fine"><span class="pro">＋ ' + h(p.pro) + '</span>　<span class="con">− ' + h(p.con) + '</span></p></div>';
  }).join('');
  var wkr = G.wk, aiP = lvOf(s, 'price');
  var dl = '<h4>時段優惠</h4><p class="fine">每個時段客唔同：淡嘅時段用優惠拉客，爆嘅時段用避峰優惠將客錯開，或者用快餐令廚房快啲。' + (aiP >= 2 ? 'AI「時段定價」L' + aiP + ' 已標出建議。' : 'AI「時段定價」L2 會幫你揀。') + '</p>' + SLOTS.map(function (sl) {
    var so = wkr && wkr.slot[sl.id], u = so && so.n ? so.u / so.n : 0, lost = so ? (so.d - so.s) / 7 : 0, ds = DEALS.filter(function (d) { return d.slot === sl.id; });
    var tag = u < 0.6 ? '淡' : u > 0.95 ? '爆' : '正常';
    return '<div class="card promo"><div class="row"><b>' + SLOT_NAME[sl.id] + '</b><span class="fine">本週繁忙 ' + Math.round(u * 100) + '%（' + tag + '）・走客約 ' + Math.round(lost) + ' 位／日</span></div>' + ds.map(function (d) {
      var on = !!s.deals[d.id], rec = aiP >= 2 && ((tag === '淡' && !d.peak && !d.kMin) || (tag === '爆' && (d.peak || d.kMin)));
      return '<div class="deal"><div class="row"><span><b>' + h(d.name) + '</b>' + (rec ? ' <em class="airec">AI 建議</em>' : '') + '</span><button class="btn sm' + (on ? ' pri' : '') + '" data-act="deal" data-v="' + d.id + '">' + (on ? '開緊（撳停）' : '開') + '</button></div>' +
        segChips(d.fx, s.tourPull) + (d.peak ? '<div class="segfx"><span class="up">繁忙度 ↓ ' + Math.round((1 - d.peak) * 100) + '%（客錯開）</span></div>' : '') + (d.kMin ? '<div class="segfx"><span class="up">廚房每碟快 ' + Math.round((1 - d.kMin) * 100) + '%</span></div>' : '') +
        '<p class="fine"><span class="pro">＋ ' + h(d.pro) + '</span>　<span class="con">− ' + h(d.con) + '</span></p></div>';
    }).join('') + '</div>';
  }).join('');
  return head + pr + dl;
}
/* 上星期堂食客組成（未有紀錄就用開局熟客同過路客估） */
function segMixOf(s) {
  var last = s.hist[s.hist.length - 1], v = {}, tot = 0;
  SEGS.forEach(function (g) { var x = last && last.segServed ? last.segServed[g.id] : (s.regs[g.id] * g.visits + s.walk[g.id] * 7); v[g.id] = x || 0; tot += v[g.id]; });
  return SEGS.map(function (g) { return { id: g.id, name: g.name, share: tot ? v[g.id] / tot : 0 }; }).filter(function (m) { return m.share > 0.004; });
}

/* ── 員工動作 ── */
function staffActs(p) {
  if (G.view === 'ctl' || p.role === 'owner') return '';
  return '<div class="acts2"><button class="mini" data-act="raise" data-v="' + p.id + '">加人工 $1,000</button><button class="mini" data-act="train" data-v="' + p.id + '">培訓</button><button class="mini" data-act="shift" data-v="' + p.id + '">改更</button>' +
    (p.quit ? '' : '<button class="mini danger" data-act="fire" data-v="' + p.id + '"' + (p.master && G.s.op === 'C' ? ' disabled title="目標：唔可以炒祥哥"' : '') + '>辭退</button>') + '</div>';
}
function staffBy(id) { return G.s.staff.filter(function (p) { return p.id === +id; })[0]; }
ACT.raise = function (b) { var p = staffBy(b.dataset.v); if (!p) return; if (p.wage) p.wage += 1000; else p.hourly += 5; p.boost = 18; p.raise = true; logMsg('員工', p.name + ' 加人工（士氣回升）', 'staff'); renderPanel(true); };
ACT.fire = function (b) {
  var p = staffBy(b.dataset.v); if (!p) return;
  var pay = p.wage || p.hourly * 120;
  showModal({ title: '辭退 ' + p.name + '？', html: '<p>要俾一個月代通知金 ' + $m(pay) + '。其他伙記士氣會跌，街坊會講。' + (G.s.noFirePromise ? '<b>你之前承諾過唔會因為 AI 裁員，辭退會失信。</b>' : '') + '</p><p class="fine">如果係因為 AI 接手咗佢嘅工作，可以考慮培訓轉崗或者減鐘，代價細啲。</p>', buttons: [
    { label: '培訓轉崗（$2,000）', fn: function () { oneOff(G.s, -2000, p.name + ' 轉崗培訓', 'wage'); p.role = p.role === 'cashier' ? 'floor' : p.role === 'floor' ? 'pt' : p.role; if (p.role === 'pt') { p.hourly = 70; delete p.wage; p.to = p.from + 5; } logMsg('員工', p.name + ' 轉咗崗（士氣小跌）', 'staff', true); p.morale -= 5; } },
    { label: '確定辭退', fn: function () { oneOff(G.s, -pay, '代通知金：' + p.name, 'wage'); G.s.staff = G.s.staff.filter(function (x) { return x !== p; }); G.s.rel = (G.s.rel || []).filter(function (x) { return x.a !== p.id && x.b !== p.id; }); var broke = G.s.noFirePromise; G.s.staff.forEach(function (x) { x.morale = Math.max(0, x.morale - (broke ? 18 : 8)); }); G.s.rep = Math.max(0, G.s.rep - (broke ? 5 : 1)); logMsg('員工', '辭退咗 ' + p.name + (broke ? '：你之前承諾過唔裁員，其他伙記士氣 −18，口碑 −5' : '：其他伙記士氣 −8，口碑 −1'), 'staff', true); } },
    { label: '算啦', primary: true }] });
};
var SHIFTS = [['早更', 6.5, 15.5], ['中更', 10, 19], ['晚更', 13, 22], ['午市兼職', 11, 15]];
ACT.shift = function (b) {
  var p = staffBy(b.dataset.v); if (!p) return;
  showModal({ title: p.name + ' 改更', html: '<p class="fine">下星期生效。舖頭 ' + hhmm(G.s.shop.open.from * 60) + '–' + hhmm(G.s.shop.open.to * 60) + ' 營業。</p>', buttons: SHIFTS.filter(function (x) { return !(p.wage && x[0] === '午市兼職'); }).map(function (x) { return { label: x[0] + ' ' + hhmm(x[1] * 60) + '–' + hhmm(x[2] * 60), fn: function () { p.from = Math.max(x[1], G.s.shop.open.from - 0.5); p.to = Math.min(x[2], G.s.shop.open.to); if (p.sched) p.sched = p.sched.map(function (y) { return y ? [p.from, p.to] : 0; }); logMsg('員工', p.name + ' 改做' + x[0], 'staff'); } }; }).concat([{ label: '取消', primary: true }]) });
};
/* 請人：按崗位、全職／兼職分開；每週每個崗位幾份 CV，可以加錢刷新；入職要等一週。
   兼職時薪同替更時薪參考 Jobsdb（2019：炒散樓面約 $60、水吧 $75、廚房 $85 以上，洗碗最難請）同 2026 兼職廣告 $70–80，加臨時溢價；全部示範估算 */
var HIRE_ROLES = { cook: { name: '廚師', ft: 22000, pt: 85, temp: 125 }, bar: { name: '水吧', ft: 19000, pt: 75, temp: 110 }, floor: { name: '樓面', ft: 17000, pt: 68, temp: 95 },
  cashier: { name: '收銀', ft: 16500, pt: 65, temp: 90 }, dish: { name: '洗碗', ft: 15000, pt: 72, temp: 100 }, captain: { name: '部長', ft: 19500, pt: 0, temp: 0 } };
var HIRE_ORDER = ['cook', 'bar', 'floor', 'cashier', 'dish', 'captain'];
var PT_SHIFTS = [['早市', 6.5, 11], ['午市', 11.5, 15], ['晚市', 17.5, 21.5], ['午晚', 11.5, 21]];
var REFRESH_COST = 400; /* 招聘網站加推一次（示範估算） */
var TEMP_AREA = { K: 'cook', B: 'bar', F: 'floor', D: 'dish' };
function hireUI() { var u = G.hireUI || (G.hireUI = { role: 'floor', type: 'ft' }); return u; }
function cvs(role, type) {
  var s = G.s, u = hireUI(); role = role || u.role; type = type || u.type;
  if (G.cvWeek !== s.week || !G.cvs || Array.isArray(G.cvs)) { G.cvWeek = s.week; G.cvs = {}; G.cvRef = {}; }
  var key = role + type; if (G.cvs[key]) return G.cvs[key];
  var ref = (G.cvRef && G.cvRef[key]) || 0, HR = HIRE_ROLES[role];
  var R = makeRng(s.seed * 97 + s.week * 131 + HIRE_ORDER.indexOf(role) * 17 + (type === 'pt' ? 7 : 0) + ref * 1009), out = [];
  var TR = ['手快', '穩陣', '口甜', '細心', '勤力', '易遲到', '慢手', '想轉行', '怕 AI', '識 WhatsApp', '大學生', '脾氣差'];
  var n = role === 'dish' ? 2 : role === 'captain' ? 1 : 3; /* 洗碗、部長最難請 */
  if (type === 'pt' && !HR.pt) n = 0;
  for (var i = 0; i < n; i++) {
    var sk = (type === 'pt' ? 0.7 : 0.75) + R() * 0.35, t1 = TR[Math.floor(R() * TR.length)], t2 = TR[Math.floor(R() * TR.length)];
    var sh = type === 'pt' ? PT_SHIFTS[Math.floor(R() * PT_SHIFTS.length)] : null;
    out.push({ name: NAME_POOL[Math.floor(R() * NAME_POOL.length)], role: role, type: type,
      wage: type === 'pt' ? null : Math.round(HR.ft * (0.92 + sk * 0.12) / 100) * 100, hourly: type === 'pt' ? Math.round(HR.pt * (0.95 + sk * 0.1)) : null,
      skill: +sk.toFixed(2), trait: [t1, t2], yrs: Math.round(R() * 12), edu: ['中學', '中五', '中七', '副學士', '大學'][Math.floor(R() * 5)],
      cert: role === 'cook' ? '基本食物衞生證書' : R() < 0.4 ? '食物衞生督導員證書' : '冇',
      from: sh ? sh[1] : (role === 'cook' || role === 'dish' ? 9 : 10), to: sh ? sh[2] : (role === 'cook' || role === 'dish' ? 19 : 20), shift: sh ? sh[0] : '', days: type === 'pt' ? 4 + Math.floor(R() * 2) : 6 });
  }
  return (G.cvs[key] = out);
}
function hireHTML() {
  var s = G.s, u = hireUI(), list = cvs(), q = (s.hireQ || []).length, HR = HIRE_ROLES[u.role], key = u.role + u.type;
  var have = s.staff.filter(function (p) { return !p.temp && (p.role === u.role); });
  var chips = '<div class="chips">' + HIRE_ORDER.map(function (r) { return '<button class="chip' + (u.role === r ? ' on' : '') + '" data-act="hireRole" data-v="' + r + '">' + HIRE_ROLES[r].name + '</button>'; }).join('') + '</div>' +
    '<div class="chips">' + [['ft', '全職'], ['pt', '兼職']].map(function (t) { return '<button class="chip' + (u.type === t[0] ? ' on' : '') + '" data-act="hireType" data-v="' + t[0] + '"' + (t[0] === 'pt' && !HR.pt ? ' disabled title="部長冇兼職"' : '') + '>' + t[1] + '</button>'; }).join('') +
    '<button class="btn sm" data-act="hireRefresh">刷新名單（$' + REFRESH_COST + '）</button></div>';
  var cards = list.length ? list.map(function (c, i) {
    return '<div class="card"><div class="row"><b>' + h(c.name) + '</b><span class="tag2">' + HR.name + (c.type === 'pt' ? '（兼職）' : '') + '</span><span>' + (c.wage ? $m(c.wage) + '／月' : '$' + c.hourly + '／小時') + '</span></div>' +
      '<div class="row3"><span>經驗 <b>' + c.yrs + ' 年</b></span><span>學歷 <b>' + c.edu + '</b></span><span>證書 <b>' + h(c.cert) + '</b></span><span>可以返 <b>' + (c.shift ? c.shift + ' ' : '') + hhmm(c.from * 60) + '–' + hhmm(c.to * 60) + '，每週 ' + c.days + ' 日</b></span></div>' +
      '<p class="fine">面試印象：' + h(c.trait[0]) + '（另一樣要做落先知）</p><button class="btn sm pri" data-act="hire" data-v="' + i + '"' + (c.taken ? ' disabled' : '') + '>' + (c.taken ? '已請' : '請佢（下星期返工）') + '</button></div>';
  }).join('') : '<p class="fine">呢個崗位今個星期冇人應徵，可以刷新名單或者下星期再睇。</p>';
  return '<p class="fine">揀崗位同全職／兼職；請咗要等一週先返工，新人做兩至六週先知全部特質。兼職只做自己崗位，按鐘計人工。' + (q ? '　等緊入職：' + q + ' 人' : '') + '</p>' + chips +
    '<p class="fine">而家有 ' + have.length + ' 個' + HR.name + (have.length ? '：' + have.map(function (p) { return p.name + (p.hourly ? '（兼職）' : ''); }).join('、') : '') + '。</p>' + cards +
    trainHTML(s) + tempHTML(s);
}
ACT.hireRole = function (b) { var u = hireUI(); u.role = b.dataset.v; if (u.type === 'pt' && !HIRE_ROLES[u.role].pt) u.type = 'ft'; renderPanel(true); };
ACT.hireType = function (b) { hireUI().type = b.dataset.v; renderPanel(true); };
ACT.hireRefresh = function () {
  var s = G.s, u = hireUI(), key = u.role + u.type; cvs();
  oneOff(s, -REFRESH_COST, '招聘廣告加推（' + HIRE_ROLES[u.role].name + '）', 'other');
  G.cvRef[key] = (G.cvRef[key] || 0) + 1; delete G.cvs[key];
  logMsg('員工', '加推招聘廣告：' + HIRE_ROLES[u.role].name + (u.type === 'pt' ? '兼職' : '全職') + '，$' + REFRESH_COST, 'staff'); sfx('click'); renderPanel(true);
};
ACT.hire = function (b) { hireCv(cvs()[+b.dataset.v]); };
/* 請人（「請人」同「建議聘請」共用） */
function hireCv(c) {
  if (!c || c.taken) return; c.taken = true;
  G.s.hireQ = (G.s.hireQ || []).concat([{ role: c.role, wage: c.wage, hourly: c.hourly, from: c.from, to: c.to, days: c.days, at: G.s.week, cv: c }]);
  logMsg('員工', '請咗 ' + c.name + '（' + HIRE_ROLES[c.role].name + (c.type === 'pt' ? '兼職' : '') + '），下星期返工', 'staff', true); renderPanel(true);
}
/* 培訓現有員工兼任其他崗位（同員工卡「培訓」一樣，呢度一眼睇晒） */
function trainHTML(s) {
  var rows = s.staff.filter(function (p) { return p.role !== 'owner' && !p.temp && !(p.quit && p.quit <= s.day + 7); }).map(function (p) {
    var can = canOf(p), eff = effOf(p);
    var cells = ['K', 'B', 'F', 'D'].map(function (a) {
      if (can.indexOf(a) >= 0) { var e = eff[a] != null ? eff[a] : 1; return '<td class="num">' + (e >= 0.995 ? '本職' : Math.round(e * 100) + '%') + '</td>'; }
      return '<td><button class="btn sm" data-act="xTrain" data-v="' + p.id + ':' + a + '" aria-label="' + h(p.name) + '學' + AREA_NAME[a] + '，$2,500">學</button></td>';
    }).join('');
    return '<tr><td>' + h(p.name) + '<span class="fine">　' + (ROLES[p.role] || {}).name + (p.hourly && p.role !== 'pt' ? '兼職' : '') + '</span></td>' + cells + '</tr>';
  }).join('');
  return '<div class="card"><b>培訓現有員工兼任其他崗位（每項 $2,500）</b><table class="t trn"><thead><tr><th>員工</th><th>廚房</th><th>水吧</th><th>樓面</th><th>洗碗</th></tr></thead><tbody>' + rows + '</tbody></table>' +
    '<p class="fine">學識之後開頭效率六成，每週升到九成，繁忙時可以頂位；士氣 +5，但之後可能要求加人工。技術提升、師傅帶喺員工卡「培訓」。外勞按合約只可以做指定職位，唔可以跨崗。</p></div>';
}
function crossTrain(s, p, a) {
  var ai = lvOf(s, 'train');
  oneOff(s, -2500, p.name + ' 跨崗培訓：' + TRAIN_AREA[a], 'wage'); p.extra = (p.extra || []).concat([a]); p.extraEff = p.extraEff || {}; p.extraEff[a] = 0.6 * (ai >= 2 ? 1.1 : 1);
  p.morale = Math.min(100, p.morale + 5); p.trainedAt = s.week;
  logMsg('培訓', p.name + ' 學識做' + TRAIN_AREA[a] + '（效率 ' + Math.round(p.extraEff[a] * 100) + '%，慢慢升到九成）', 'staff', true);
}
ACT.xTrain = function (b) { var v = b.dataset.v.split(':'), p = staffBy(+v[0]); if (!p || canOf(p).indexOf(v[1]) >= 0) return; crossTrain(G.s, p, v[1]); sfx('click'); renderPanel(true); };
/* 替更：高時薪臨時請人頂某日某段時間（炒散），只做嗰個崗位；下星期生效 */
var TEMPD = { dow: 0, area: 'F', sh: 1 };
function tempHTML(s) {
  var T = s.tempsNext || [], DN = ['一', '二', '三', '四', '五', '六', '日'];
  var cost = function (t) { return Math.round(t.rate * (t.to - t.from)); };
  var list = T.length ? '<table class="t"><thead><tr><th>星期</th><th>崗位</th><th>時間</th><th>時薪</th><th>人工</th><th></th></tr></thead><tbody>' + T.map(function (t, i) {
    return '<tr><td>' + DN[t.dow] + '</td><td>' + HIRE_ROLES[TEMP_AREA[t.area]].name + '</td><td>' + hhmm(t.from * 60) + '–' + hhmm(t.to * 60) + '</td><td>$' + t.rate + '</td><td>$' + cost(t).toLocaleString() + '</td><td><button class="btn sm" data-act="tempDel" data-v="' + i + '">取消</button></td></tr>';
  }).join('') + '</tbody></table>' : '<p class="fine">下星期未有替更。</p>';
  var d = TEMPD, rate = HIRE_ROLES[TEMP_AREA[d.area]].temp, sh = PT_SHIFTS[d.sh];
  var SLOT_SH = { bf: 0, lu: 1, tea: 1, din: 2 }, gaps = [];
  if (G.wk) [0, 1, 2, 3, 4, 5, 6].forEach(function (dw) { rotaGaps(s, dw).forEach(function (g) { if (!g.covered && TEMP_AREA[g.area]) gaps.push({ dow: dw, area: g.area, sh: SLOT_SH[g.slot], slot: g.slot }); }); });
  var gapHTML = gaps.length ? '<p class="fine">下星期排班缺人（按今星期生意估）：</p><div class="chips">' + gaps.slice(0, 8).map(function (g) {
    return '<button class="chip" data-act="tempGap" data-v="' + g.dow + ':' + g.area + ':' + g.sh + '">星期' + DN[g.dow] + ' ' + SLOTS.filter(function (x) { return x.id === g.slot; })[0].name + ' ' + HIRE_ROLES[TEMP_AREA[g.area]].name + '</button>'; }).join('') + '</div><p class="fine">撳一下就揀好日子、崗位同時間。</p>' : '<p class="fine">下星期排班冇缺人時段。</p>';
  return '<div class="card"><b>替更（臨時高薪請人）</b>' +
    '<p class="fine">有人放假、病假或者排班缺人，可以用高時薪請炒散頂。替更唔熟間舖（技術打八折）、只做嗰個崗位、唔計士氣同關係；人工做完即找。下星期生效（每週一開工前排好）。時薪係示範估算。</p>' +
    gapHTML +
    '<div class="chips">' + DN.map(function (n, i) { return '<button class="chip' + (d.dow === i ? ' on' : '') + '" data-act="tempSet" data-v="dow:' + i + '">星期' + n + '</button>'; }).join('') + '</div>' +
    '<div class="chips">' + ['K', 'B', 'F', 'D'].map(function (a) { return '<button class="chip' + (d.area === a ? ' on' : '') + '" data-act="tempSet" data-v="area:' + a + '">' + HIRE_ROLES[TEMP_AREA[a]].name + ' $' + HIRE_ROLES[TEMP_AREA[a]].temp + '</button>'; }).join('') + '</div>' +
    '<div class="chips">' + PT_SHIFTS.map(function (x, i) { return '<button class="chip' + (d.sh === i ? ' on' : '') + '" data-act="tempSet" data-v="sh:' + i + '">' + x[0] + ' ' + hhmm(x[1] * 60) + '–' + hhmm(x[2] * 60) + '</button>'; }).join('') + '</div>' +
    '<div class="row"><button class="btn pri" data-act="tempAdd">請替更（$' + rate + '／小時 × ' + (sh[2] - sh[1]) + ' 個鐘 ≈ $' + Math.round(rate * (sh[2] - sh[1])).toLocaleString() + '）</button></div>' + list + '</div>';
}
ACT.tempGap = function (b) { var v = b.dataset.v.split(':'); TEMPD.dow = +v[0]; TEMPD.area = v[1]; TEMPD.sh = +v[2]; renderPanel(true); };
ACT.tempSet = function (b) { var v = b.dataset.v.split(':'); TEMPD[v[0]] = v[0] === 'area' ? v[1] : +v[1]; renderPanel(true); };
ACT.tempAdd = function () {
  var s = G.s, d = TEMPD, sh = PT_SHIFTS[d.sh], rate = HIRE_ROLES[TEMP_AREA[d.area]].temp;
  s.tempsNext = (s.tempsNext || []).concat([{ dow: d.dow, area: d.area, from: sh[1], to: sh[2], rate: rate }]);
  logMsg('員工', '下星期' + '一二三四五六日'[d.dow] + '請替更：' + HIRE_ROLES[TEMP_AREA[d.area]].name + ' ' + hhmm(sh[1] * 60) + '–' + hhmm(sh[2] * 60) + '，時薪 $' + rate, 'staff'); sfx('click'); renderPanel(true);
};
ACT.tempDel = function (b) { var s = G.s; s.tempsNext = (s.tempsNext || []).filter(function (_, i) { return i !== +b.dataset.v; }); renderPanel(true); };
/* ── 排班：按生意要幾多人、每人每日幾點返幾點走、同更關係 ── */
var AREA_OF = { cook: 'K', bar: 'B', floor: 'F', cashier: 'F', captain: 'F', dish: 'D', owner: '*', pt: '*' };
var AREA_NAME = { K: '廚房', B: '水吧', F: '樓面', D: '洗碗' };
var ROTA = { day: null, sel: null };
function schedInit(p) { if (!p.sched) p.sched = [0, 1, 2, 3, 4, 5, 6].map(function (d) { return staffWorks(p, d) ? [p.from, p.to] : 0; }); }
/* 某日某時段，每區排咗幾多人（更同時段重疊夠一半先計） */
function rotaHave(s, dow, slotNeed) {
  var hv = { K: 0, B: 0, F: 0, D: 0, flex: 0 }, sl = slotNeed, len = sl.to - sl.from;
  s.staff.forEach(function (p) {
    if (p.temp || (p.quit && p.quit <= s.day + 7)) return; /* 排班睇下星期：今星期嘅替更唔計 */
    var x = shiftOf(p, dow); if (!x) return;
    if (overlapH(x[0], x[1], sl.from, sl.to) < Math.min(2, len * 0.5)) return;
    var a = AREA_OF[p.role]; if (a === '*') hv.flex++; else hv[a]++;
  });
  (s.tempsNext || []).forEach(function (t) { if (t.dow === dow && overlapH(t.from, t.to, sl.from, sl.to) >= Math.min(2, len * 0.5)) hv[t.area]++; }); /* 已請嘅替更 */
  return hv;
}
function needOf(v) { return v < 0.35 ? 0 : Math.max(1, Math.ceil(v - 0.25)); } /* 0.4 個人都要有一個；1.3 個以上先要兩個 */
function rotaGaps(s, dow) {
  var rec = G.wk.days.filter(function (d) { return d.dow === dow; })[0], out = [];
  if (!rec || !rec.open || !rec.need) return out;
  SLOTS.forEach(function (sl) {
    var n = rec.need[sl.id]; if (!n) return;
    var hv = rotaHave(s, dow, n);
    var flex = hv.flex;
    ['K', 'B', 'F', 'D'].forEach(function (a) { var nd = needOf(n[a]); if (hv[a] < nd) { var sh = nd - hv[a], cov = Math.min(flex, sh); flex -= cov; out.push({ slot: sl.id, area: a, short: sh, covered: cov >= sh, n: n }); } });
  });
  return out;
}
/* AI 排更建議：同區嘅人，郁吓佢嗰日嘅更（長度唔變）去蓋住缺人嘅時段 */
function rotaSuggest(s, dow) {
  var gaps = rotaGaps(s, dow), out = [], used = {};
  gaps.forEach(function (g) {
    var mid = (g.n.from + g.n.to) / 2;
    var cands = s.staff.filter(function (p) { return !p.temp && AREA_OF[p.role] === g.area && !used[p.id] && !(p.quit && p.quit <= s.day + 7); });
    cands.some(function (p) {
      var x = shiftOf(p, dow), o = s.shop.open;
      if (x) {
        if (overlapH(x[0], x[1], g.n.from, g.n.to) >= Math.min(2, (g.n.to - g.n.from) * 0.5)) return false;
        var len = x[1] - x[0], nf = clamp(Math.round((mid - len / 2) * 2) / 2, o.from - 0.5, o.to - len);
        used[p.id] = 1; out.push({ pid: p.id, dow: dow, sh: [nf, nf + len], txt: SLOT_NAME[g.slot] + AREA_NAME[g.area] + '缺 ' + g.short + ' 人：' + p.name + ' 改做 ' + hhmm(nf * 60) + '–' + hhmm((nf + len) * 60) });
        return true;
      }
      var days = [0, 1, 2, 3, 4, 5, 6].filter(function (d) { return shiftOf(p, d); }).length;
      if (days < 6) { used[p.id] = 1; out.push({ pid: p.id, dow: dow, sh: [p.from, p.to], txt: SLOT_NAME[g.slot] + AREA_NAME[g.area] + '缺 ' + g.short + ' 人：' + p.name + ' 星期' + WEEKDAY_ZH[dow] + '加開一更（每週返 ' + (days + 1) + ' 日）' }); return true; }
      return false;
    });
  });
  return out.slice(0, 4);
}
function rotaHTML() {
  var s = G.s, o = s.shop.open;
  if (ROTA.day == null) ROTA.day = (G.wk.days[G.d] || G.wk.days[0]).dow;
  var dow = ROTA.day, rec = G.wk.days.filter(function (d) { return d.dow === dow; })[0];
  var chips = '<div class="chips">' + WEEKDAY_ZH.map(function (d, i) { var g = rotaGaps(s, i).filter(function (x) { return !x.covered; }).length; return '<button class="chip' + (i === dow ? ' on' : '') + '" data-act="rotaDay" data-v="' + i + '">' + d + (g ? ' <em class="gap">缺 ' + g + '</em>' : '') + '</button>'; }).join('') + '</div>';
  var need = '';
  if (!rec || !rec.open || !rec.need) need = '<p class="fine">星期' + WEEKDAY_ZH[dow] + '冇開舖。</p>';
  else {
    need = '<table class="t need"><thead><tr><th>時段</th>' + ['K', 'B', 'F', 'D'].map(function (a) { return '<th>' + AREA_NAME[a] + '</th>'; }).join('') + '<th>老闆／兼職</th></tr></thead><tbody>' + SLOTS.map(function (sl) {
      var n = rec.need[sl.id]; if (!n) return '';
      var hv = rotaHave(s, dow, n), gl = rotaGaps(s, dow).filter(function (g) { return g.slot === sl.id; }), ga = {}; gl.forEach(function (g) { ga[g.area] = g; });
      return '<tr><td>' + SLOT_NAME[sl.id] + '<br><span class="fine">' + hhmm(n.from * 60) + '–' + hhmm(n.to * 60) + '・繁忙 ' + Math.round((rec.slot[sl.id] ? rec.slot[sl.id].u : 0) * 100) + '%</span></td>' + ['K', 'B', 'F', 'D'].map(function (a) {
        var nd = needOf(n[a]), g = ga[a], ok = !g, cover = g && g.covered;
        if (!nd && !hv[a]) return '<td class="ok">—</td>';
        return '<td class="' + (ok ? 'ok' : cover ? 'warn' : 'bad') + '">' + hv[a] + '／' + nd + (ok ? '' : cover ? '<br><span>老闆／兼職頂</span>' : '<br><span>缺 ' + g.short + '</span>') + '</td>';
      }).join('') + '<td>' + hv.flex + '</td></tr>';
    }).join('') + '</tbody></table><p class="fine">「排咗／至少要」：按今週星期' + WEEKDAY_ZH[dow] + '嘅生意同繁忙度估（每人做足一個鐘計）。缺人就會走客、加班、士氣跌。</p>';
  }
  var sug = '';
  if (rec && rec.open) {
    if (lvOf(s, 'rota') >= 2) { var sg = rotaSuggest(s, dow); sug = '<div class="card"><b>AI 排更建議（L' + lvOf(s, 'rota') + '）</b>' + (sg.length ? sg.map(function (x, i) { return '<div class="row"><span>' + h(x.txt) + '</span><button class="btn sm" data-act="rotaApply" data-v="' + i + '">照改</button></div>'; }).join('') + '<p class="fine">建議要老闆批；改完下星期生效。</p>' : '<p class="fine">呢日人手夠，冇建議。</p>') + '</div>'; ROTA.sug = sg; }
    else sug = '<p class="fine">AI「排更」L2 會幫你搵邊個可以調更去補缺人嘅時段。</p>';
  }
  var grid = '<div class="rota"><div class="rh"><span></span>' + WEEKDAY_ZH.map(function (d, i) { return '<b class="' + (o.days[i] ? '' : 'shut') + '">' + d + '</b>'; }).join('') + '<b>鐘</b></div>' +
    s.staff.filter(function (p) { return !p.temp; }).map(function (p) {
      var wh = weekHours(p), nd = [0, 1, 2, 3, 4, 5, 6].filter(function (d) { return shiftOf(p, d); }).length;
      return '<div class="rr"><span>' + h(p.name) + '<em>' + ROLES[p.role].name + '</em></span>' + [0, 1, 2, 3, 4, 5, 6].map(function (d) {
        var x = shiftOf(p, d), sel = ROTA.sel && ROTA.sel.pid === p.id && ROTA.sel.dow === d, feud = x && feudOn(s, p, d), long = x && x[1] - x[0] > 10;
        return '<i class="' + (x ? 'on' : 'off') + (sel ? ' sel' : '') + (feud || long ? ' warn' : '') + (o.days[d] ? '' : ' shut') + '" data-act="rotaSel" data-v="' + p.id + ':' + d + '" title="' + (x ? hhmm(x[0] * 60) + '–' + hhmm(x[1] * 60) + (feud ? '；同 ' + feud + ' 同更（唔夾）' : '') + (long ? '；一更超過 10 個鐘' : '') : '休息') + '">' + (x ? fmtH(x[0]) + '<br>' + fmtH(x[1]) : '休') + '</i>';
      }).join('') + '<span class="num' + (wh > 60 || nd >= 7 ? ' bad' : '') + '">' + Math.round(wh) + '</span></div>';
    }).join('') + '</div>';
  var ed = '';
  if (ROTA.sel) {
    var p = staffBy(ROTA.sel.pid), d = ROTA.sel.dow;
    if (p) {
      var x = shiftOf(p, d);
      ed = '<div class="card hi"><div class="row"><b>' + h(p.name) + '・星期' + WEEKDAY_ZH[d] + '</b><span class="num">' + (x ? hhmm(x[0] * 60) + '–' + hhmm(x[1] * 60) + '（' + (x[1] - x[0]) + ' 個鐘）' : '休息') + '</span></div>' +
        (x ? '<div class="row"><span>開工</span><span><button class="mini" data-act="rotaAdj" data-v="0:-0.5">−30 分</button> <button class="mini" data-act="rotaAdj" data-v="0:0.5">＋30 分</button></span></div><div class="row"><span>收工</span><span><button class="mini" data-act="rotaAdj" data-v="1:-0.5">−30 分</button> <button class="mini" data-act="rotaAdj" data-v="1:0.5">＋30 分</button></span></div>' : '') +
        '<div class="chips">' + SHIFTS.filter(function (z) { return !(p.wage && z[0] === '午市兼職'); }).map(function (z, i) { return '<button class="chip" data-act="rotaPreset" data-v="' + i + '">' + z[0] + ' ' + fmtH(z[1]) + '–' + fmtH(z[2]) + '</button>'; }).join('') + '<button class="chip" data-act="rotaOff">休息</button><button class="chip" data-act="rotaAll">套用到佢全週返工日</button></div>' +
        '<p class="fine">' + (p.wage ? '月薪：多返鐘唔會多俾錢，但每週超過 60 個鐘或者一更超過 10 個鐘，士氣會跌；冇休息日違反《僱傭條例》，士氣大跌。' : '兼職按鐘計錢（最低工資 $' + MIN_WAGE + '）。') + '</p></div>';
    }
  }
  var rels = (s.rel || []).map(function (x) {
    var A = staffBy(x.a), B = staffBy(x.b); if (!A || !B) return '';
    var n = [0, 1, 2, 3, 4, 5, 6].filter(function (d) { var a = shiftOf(A, d), b = shiftOf(B, d); return a && b && overlapH(a[0], a[1], b[0], b[1]) >= 3; }).length;
    return '<li><b>' + h(A.name) + '・' + h(B.name) + '</b>（' + REL_NAME[x.t] + '）：下星期同更 ' + n + ' 日' + (x.t === 'feud' && n ? '，效率 −6%、可能嗌交' : x.t === 'friend' && n ? '，效率 +4%' : x.t === 'mentor' && n ? '，徒弟學得快' : '') + (x.why ? '<span class="fine">　' + h(x.why) + '</span>' : '') + '</li>';
  }).join('');
  return '<p class="fine">改排班下星期生效。撳格仔改嗰個人嗰日嘅更。</p>' + chips + need + sug + grid + ed +
    (rels ? '<div class="card"><b>同更關係</b><ul class="ul">' + rels + '</ul></div>' : '');
}
function fmtH(x) { var hh = Math.floor(x), mm = Math.round((x - hh) * 60); return hh + (mm ? ':' + (mm < 10 ? '0' : '') + mm : ''); }
function feudOn(s, p, d) {
  var x = shiftOf(p, d), out = '';
  (s.rel || []).forEach(function (r) {
    if (r.t !== 'feud' || (r.a !== p.id && r.b !== p.id)) return;
    var o = staffBy(r.a === p.id ? r.b : r.a), y = o && shiftOf(o, d);
    if (y && overlapH(x[0], x[1], y[0], y[1]) >= 3) out = o.name;
  });
  return out;
}
function rotaChanged(p, txt) { logMsg('排班', p.name + '：' + txt + '（下星期生效）', 'staff'); renderPanel(true); }
ACT.rotaDay = function (b) { ROTA.day = +b.dataset.v; renderPanel(true); };
ACT.rotaSel = function (b) { var v = b.dataset.v.split(':'); ROTA.sel = { pid: +v[0], dow: +v[1] }; renderPanel(true); };
ACT.rotaAdj = function (b) {
  var p = staffBy(ROTA.sel.pid), d = ROTA.sel.dow, v = b.dataset.v.split(':'), i = +v[0], o = G.s.shop.open; if (!p) return;
  schedInit(p); var x = p.sched[d]; if (!x) return;
  x = x.slice(); x[i] = clamp(x[i] + +v[1], i === 0 ? o.from - 1 : x[0] + 2, i === 0 ? x[1] - 2 : o.to + 0.5);
  p.sched[d] = x; rotaChanged(p, '星期' + WEEKDAY_ZH[d] + '改做 ' + hhmm(x[0] * 60) + '–' + hhmm(x[1] * 60));
};
ACT.rotaPreset = function (b) {
  var p = staffBy(ROTA.sel.pid), d = ROTA.sel.dow, z = SHIFTS[+b.dataset.v], o = G.s.shop.open; if (!p) return;
  schedInit(p); p.sched[d] = [Math.max(z[1], o.from - 0.5), Math.min(z[2], o.to + 0.5)]; rotaChanged(p, '星期' + WEEKDAY_ZH[d] + '改做' + z[0]);
};
ACT.rotaOff = function () {
  var p = staffBy(ROTA.sel.pid), d = ROTA.sel.dow; if (!p) return;
  schedInit(p); p.sched[d] = 0; rotaChanged(p, '星期' + WEEKDAY_ZH[d] + '休息');
};
ACT.rotaAll = function () {
  var p = staffBy(ROTA.sel.pid), d = ROTA.sel.dow; if (!p) return;
  schedInit(p); var x = p.sched[d]; if (!x) return;
  for (var i = 0; i < 7; i++) if (p.sched[i]) p.sched[i] = x.slice();
  p.from = x[0]; p.to = x[1]; rotaChanged(p, '全週返工日改做 ' + hhmm(x[0] * 60) + '–' + hhmm(x[1] * 60));
};
ACT.rotaApply = function (b) {
  var g = (ROTA.sug || [])[+b.dataset.v], p = g && staffBy(g.pid); if (!p) return;
  schedInit(p); p.sched[g.dow] = g.sh.slice(); rotaChanged(p, 'AI 建議：' + g.txt.split('：')[1]);
};
/* 貸款 */
function loanHTML() {
  var s = G.s;
  return '<div class="stats">' + stat('現金', $m(s.cash)) + stat('貸款', $m(s.loan || 0)) + stat('小金庫', $m(s.purse)) + '</div><div class="opts">' +
    opt('銀行借 $200,000', false, 'loan', 'bank', ['年息約 8%'], ['要做滿 3 個月先批'], s.week < 12 ? '做滿 12 週先借到' : (s.loan || 0) >= 400000 ? '已經借到上限' : '') +
    opt('財務公司借 $100,000', false, 'loan', 'fin', ['即批'], ['年息約 30%']) +
    opt('還 $100,000', false, 'loan', 'pay', ['少啲利息'], ['現金少咗'], (s.loan || 0) < 100000 ? '冇貸款' : s.cash < 100000 ? '現金唔夠' : '') +
    opt('老闆小金庫注資 $50,000', false, 'loan', 'inject', ['唔使利息'], ['老闆自己啲錢'], s.purse < 50000 ? '小金庫唔夠' : '') + '</div><p class="fine">注資同分紅唔計入盈虧。</p>';
}
ACT.loan = function (b) {
  var s = G.s, v = b.dataset.v;
  if (v === 'bank' && s.week >= 12 && (s.loan || 0) < 400000) { s.loan = (s.loan || 0) + 200000; s.cash += 200000; logMsg('財務', '銀行借咗 $200,000', 'sys'); }
  else if (v === 'fin') { s.loan = (s.loan || 0) + 100000; s.cash += 100000; s.loanHi = true; logMsg('財務', '財務公司借咗 $100,000（高息）', 'sys'); }
  else if (v === 'pay' && s.loan >= 100000 && s.cash >= 100000) { s.loan -= 100000; s.cash -= 100000; logMsg('財務', '還咗 $100,000', 'sys'); }
  else if (v === 'inject' && s.purse >= 50000) { s.purse -= 50000; s.cash += 50000; logMsg('財務', '老闆注資 $50,000', 'sys'); }
  renderPanel(true);
};
/* 收工：收銀位彈「+$」（喺介面後面） */
function popPos(x, y, z) {
  var v = new THREE.Vector3(x, y, z).project(W3.cam), rc = W3.r.domElement.getBoundingClientRect();
  return [rc.left + (v.x + 1) / 2 * rc.width, rc.top + (1 - v.y) / 2 * rc.height];
}
/* ── 座位同空間：平面圖、枱款數量、通道、翻枱率 ── */
var LAYD = null; /* 介面草稿（唔入存檔） */
function layShim(s, lay) { return { op: s.op, regs: s.regs, walk: s.walk, shop: { layout: lay, seatEff: s.shop.seatEff, fit0: s.shop.fit0, boothShare0: s.shop.boothShare0 } }; }
function seatPlanSVG(op, lay) {
  var g = layoutGeom(op, lay.aisle, lay.booth > 0, lay.bar > 0), w = g.w, d = g.d, P = [];
  function R(x, z, ww, dd, cls) { P.push('<rect class="' + cls + '" x="' + (x - ww / 2 + w / 2).toFixed(2) + '" y="' + (d + z - dd / 2).toFixed(2) + '" width="' + ww + '" height="' + dd + '" rx="0.06"/>'); } /* 廚房喺上，門口喺下 */
  P.push('<rect class="fl" x="0" y="0" width="' + w + '" height="' + d + '"/>');
  P.push('<rect class="zone" x="0" y="0" width="' + w + '" height="2.6"/><text x="' + (w / 2) + '" y="1.3">廚房</text>');
  P.push('<rect class="zone" x="' + (w - 1.6) + '" y="2.6" width="1.6" height="' + (d - 2.6) + '"/><text x="' + (w - 0.8) + '" y="' + (2.6 + (d - 2.6) / 2) + '" class="v">水吧 收銀</text>');
  var dx = 1.4; P.push('<rect class="door" x="' + (dx - 0.6) + '" y="' + (d - 0.1) + '" width="1.2" height="0.25"/>');
  P.push('<text x="' + dx + '" y="' + (d + 0.55) + '" class="s">門口</text><text x="' + (w / 2 + 1) + '" y="' + (d + 0.55) + '" class="s">街</text>');
  for (var b = 0; b < lay.booth && b < g.booth.length; b++) { var t = g.booth[b]; R(t[0], t[1] + 0.62, 1.1, 0.45, 'bn'); R(t[0], t[1] - 0.62, 1.1, 0.45, 'bn'); R(t[0], t[1], 1.0, 0.68, 'tb'); }
  layoutCells(g, lay).forEach(function (c) {
    if (c.t === 'sq') { R(c.x, c.z, 0.78, 0.78, 'tb'); [[0, .62], [0, -.62], [.62, 0], [-.62, 0]].forEach(function (o) { R(c.x + o[0], c.z + o[1], 0.3, 0.3, 'st'); }); }
    else if (c.t === 'two') { R(c.x, c.z, 0.56, 0.56, 'tb'); R(c.x, c.z + 0.5, 0.28, 0.28, 'st'); R(c.x, c.z - 0.5, 0.28, 0.28, 'st'); }
    else if (c.t === 'pack') { R(c.x, c.z, 1.2, 0.6, 'pk'); P.push('<text class="s" x="' + (c.x + w / 2).toFixed(2) + '" y="' + (d + c.z).toFixed(2) + '">打包</text>'); }
    else R(c.x, c.z, 0.9, 0.9, 'empty');
  });
  if (lay.bar > 0) { var n = Math.min(lay.bar, g.bar.length), bx0 = g.bar[0][0] - 0.3, bx1 = g.bar[n - 1][0] + 0.3; R((bx0 + bx1) / 2, -0.45, bx1 - bx0, 0.36, 'tb'); for (var i = 0; i < n; i++) R(g.bar[i][0], -0.95, 0.28, 0.28, 'st'); }
  return '<svg class="plan2d" viewBox="-0.2 -0.2 ' + (w + 0.4) + ' ' + (d + 1.0) + '" role="img" aria-label="座位平面圖">' + P.join('') + '</svg>';
}
function seatHTML(s) {
  ensureLayout(s);
  var cur = s.shop.layoutNext || s.shop.layout;
  if (!LAYD || LAYD._op !== s.op) { LAYD = cloneJ(cur); LAYD._op = s.op; }
  var lay = LAYD, err = layoutValid(s.op, lay), m = layoutMax(s.op, lay), seatsNew = layoutSeats(lay), seatsNow = s.shop.seats;
  var effNow = layoutEff(layShim(s, s.shop.layout)), effNew = layoutEff(layShim(s, lay));
  var cost = layoutCost(cur, lay), same = JSON.stringify([lay.booth, lay.sq, lay.two, lay.bar, lay.aisle, lay.pack || 0]) === JSON.stringify([cur.booth, cur.sq, cur.two, cur.bar, cur.aisle, cur.pack || 0]);
  var expNow = layoutExp(layShim(s, s.shop.layout)), expNew = layoutExp(layShim(s, lay));
  var luCap = function (n, e) { return Math.round(n * e * 60 / 25); };
  var rows = TABLE_ORDER.map(function (t) {
    var T = TABLES[t], mx = t === 'booth' ? m.booth : t === 'bar' ? m.bar : t === 'sq' ? lay.sq + (m.cells - m.cellsUsed) : lay.two + (m.cells - m.cellsUsed);
    return '<div class="lrow"><div><b>' + T.name + '</b><span class="fine">' + T.seats + ' 人一張，每張 $' + T.cost.toLocaleString() + '　' + h(T.note) + '</span></div>' +
      '<span class="lstep"><button class="mini" data-act="layN" data-v="' + t + ':-1"' + (lay[t] <= 0 ? ' disabled' : '') + ' aria-label="' + T.name + '減一張">−</button><b class="num">' + lay[t] + '</b><button class="mini" data-act="layN" data-v="' + t + ':1"' + (lay[t] >= mx ? ' disabled' : '') + ' aria-label="' + T.name + '加一張">＋</button><span class="fine">最多 ' + mx + '</span></span></div>';
  }).join('');
  var pk = '<div class="lrow"><div><b>' + PACK.name + '</b><span class="fine">$' + PACK.cost.toLocaleString() + '　' + h(PACK.note) + '</span></div><span class="lstep"><button class="chip' + (lay.pack ? ' on' : '') + '" data-act="layPack" aria-pressed="' + !!lay.pack + '">' + (lay.pack ? '有' : '冇') + '</button></span></div>';
  var aisle = '<div class="chips">' + Object.keys(AISLES).map(function (k) { return '<button class="chip' + (lay.aisle === k ? ' on' : '') + '" data-act="layAisle" data-v="' + k + '">' + AISLES[k].name + '</button>'; }).join('') + '</div><p class="fine">' + h(AISLES[lay.aisle].note) + '</p>';
  var dE = effNew - effNow, sign = function (v, u) { return (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(u == null ? 0 : u); };
  var fx = '<div class="kv"><span>座位</span><b>' + seatsNow + ' → ' + seatsNew + ' 個</b>' +
    '<span>入座率（按你嘅客群）</span><b>' + Math.round(effNow * 100) + '% → ' + Math.round(effNew * 100) + '%</b>' +
    '<span>午市每個鐘最多坐到</span><b>' + luCap(seatsNow, effNow) + ' → ' + luCap(seatsNew, effNew) + ' 位</b>' +
    '<span>體驗分</span><b>' + sign(expNew - expNow, 1) + '</b>' +
    '<span>樓面工作量</span><b>' + (AISLES[lay.aisle].floor === 1 ? '不變' : (AISLES[lay.aisle].floor > 1 ? '+' : '−') + Math.round(Math.abs(AISLES[lay.aisle].floor - 1) * 100) + '%') + '</b>' +
    '<span>裝修費</span><b>$' + cost.toLocaleString() + '</b></div>';
  var btn = err ? '<p class="fine bad">' + h(err) + '</p>' : same ? '<p class="fine">同' + (s.shop.layoutNext ? '已排定嘅新擺位' : '而家') + '一樣。</p>' :
    '<div class="row"><button class="btn pri" data-act="layApply">改擺位（$' + cost.toLocaleString() + '，下星期生效）</button><button class="btn" data-act="layReset">還原</button></div>';
  return nextNote(s) + '<p class="fine">下星期一開舖前擺好，裝修費即刻扣。入座率、體驗、裝修費係示範估算。茶記一個人食飯多，方枱靠搭枱坐滿；家庭鍾意卡位。</p>' +
    '<div class="stats">' + stat('座位', seatsNow + ' 個', s.shop.layoutNext ? '下星期 ' + layoutSeats(s.shop.layoutNext) + ' 個' : '') + stat('入座率', Math.round(effNow * 100) + '%', '位平均坐滿幾多') + stat('中間格', m.cellsUsed + '／' + m.cells, '方枱、二人枱都係一格一張') + '</div>' +
    '<div class="card plancard">' + seatPlanSVG(s.op, lay) + '<p class="fine">平面圖係你而家改緊嘅擺位；虛線格＝空位，可以再擺枱。</p></div>' +
    '<div class="card"><b>枱款</b>' + rows + pk + '</div>' +
    '<div class="card"><b>通道</b>' + aisle + '</div>' +
    '<div class="card"><b>改完會點</b>' + fx + btn + '</div>' +
    turnHTML(s);
}
/* 上星期每個時段嘅翻枱率（每個鐘） */
function turnHTML(s) {
  var H = s.hist, r = H.length >= 2 ? H[H.length - 2] : null; if (!r || !r.slot) return '<div class="card"><b>翻枱率</b><p class="fine">做滿一個星期先有每個時段嘅翻枱率；今日每個鐘嘅翻枱率喺「生意 › 今日」。</p></div>';
  var o = s.shop.open, days = Math.max(1, 7 - (r.closed || 0)), seats = r.seats || s.shop.seats;
  return '<div class="card"><b>上星期翻枱率（每個鐘）</b><table class="t"><thead><tr><th>時段</th><th>每日堂食客</th><th>翻枱</th><th>繁忙度</th></tr></thead><tbody>' + SLOTS.map(function (S) {
    var sl = r.slot[S.id], hrs = Math.max(0, Math.min(S.to, o.to) - Math.max(S.from, o.from)); if (!sl || !hrs || !sl.n) return '';
    var turn = sl.s / days / seats / hrs;
    return '<tr><td>' + S.name + '</td><td class="num">' + Math.round(sl.s / days) + '</td><td class="num">' + turn.toFixed(2) + ' 次</td><td class="num">' + Math.round(sl.u / sl.n * 100) + '%</td></tr>';
  }).join('') + '</tbody></table><p class="fine">翻枱率＝堂食客 ÷ 座位 ÷ 鐘數。午市翻得快係因為客坐得短（約 25 分鐘）；下午茶同晚市坐得耐。</p></div>';
}
ACT.layN = function (b) { var v = b.dataset.v.split(':'); LAYD[v[0]] = Math.max(0, LAYD[v[0]] + +v[1]); renderPanel(true); };
ACT.layAisle = function (b) { LAYD.aisle = b.dataset.v; var m = layoutMax(G.s.op, LAYD); while (LAYD.booth > m.booth) LAYD.booth--; while (LAYD.bar > m.bar) LAYD.bar--; renderPanel(true); };
ACT.layReset = function () { LAYD = null; renderPanel(true); };
ACT.layPack = function () { LAYD.pack = LAYD.pack ? 0 : 1; renderPanel(true); };
ACT.layApply = function () {
  var s = G.s, cur = s.shop.layoutNext || s.shop.layout, lay = { booth: LAYD.booth, sq: LAYD.sq, two: LAYD.two, bar: LAYD.bar, pack: LAYD.pack || 0, aisle: LAYD.aisle };
  if (layoutValid(s.op, lay)) return;
  var cost = layoutCost(cur, lay);
  if (cost > 0) oneOff(s, -cost, '座位重新擺位', 'other');
  s.shop.layoutNext = lay; LAYD = null;
  logMsg('策略', '座位改為 ' + layoutSeats(lay) + ' 個（卡位 ' + lay.booth + '、方枱 ' + lay.sq + '、二人枱 ' + lay.two + '、窗邊高櫈 ' + lay.bar + (lay.pack ? '、外賣打包位' : '') + '，通道' + AISLES[lay.aisle].name + '），裝修費 $' + cost.toLocaleString() + '，下星期生效', 'sys');
  sfx('click'); renderPanel(true); renderHUD();
};

/* 每個鐘：收銀位彈嗰個鐘嘅結賬總額、客數、人均消費、翻枱率 */
function popHour(x) {
  if (!W3.ready || !LV.L || G.title || x.rev < 0.5) return;
  var pos = popPos(LV.L.cashPt[0], 1.7, LV.L.cashPt[1]), per = x.cust > 0.5 ? x.rev / x.cust : 0;
  el('pops').querySelectorAll('.pophr').forEach(rm2); /* 快進一次過幾個鐘：只留最新一個，唔好疊埋 */
  var d = document.createElement('div'); d.className = 'pophr';
  d.innerHTML = '<b>+$' + Math.round(x.rev).toLocaleString() + '</b><span>' + hhmm(x.f) + '–' + hhmm(x.t) + '　' + Math.round(x.cust) + ' 位客</span>' +
    '<span class="pk2">人均 $' + Math.round(per) + '　翻枱 ' + x.turn.toFixed(1) + ' 次</span>';
  d.style.left = pos[0] + 'px'; d.style.top = pos[1] + 'px';
  el('pops').appendChild(d); setTimeout(function () { rm2(d); }, 3000); sfx('cash');
}

/* ── 培訓：技術提升、跨崗、師傅帶 ── */
var TRAIN_AREA = { K: '廚房（多士、煎蛋、麵）', B: '水吧（沖奶茶、凍飲）', F: '樓面（落單、執枱）', D: '洗碗' };
ACT.train = function (b) {
  var s = G.s, p = staffBy(b.dataset.v); if (!p) return;
  var ai = lvOf(s, 'train'), boost = ai >= 2 ? 1.3 : 1, cool = p.trainedAt != null && s.week - p.trainedAt < 8;
  var can = canOf(p), areas = ['K', 'B', 'F', 'D'].filter(function (a) { return can.indexOf(a) < 0; }).slice(0, 2);
  var area = AREA_OF[p.role], masters = s.staff.filter(function (q) { return q !== p && q.role !== 'pt' && (AREA_OF[q.role] === area || (area === '*' && q.role !== 'owner')) && q.skill >= Math.max(1.05, p.skill + 0.1) && !(s.rel || []).some(function (x) { return (x.t === 'mentor' && x.b === p.id) || (x.t === 'feud' && ((x.a === p.id && x.b === q.id) || (x.b === p.id && x.a === q.id))); }); }).sort(function (x, y) { return y.skill - x.skill; });
  var opts = [];
  opts.push({ label: '技術提升（$1,500）', pro: '技術 +' + Math.round(0.06 * boost * 100) / 100 + (p.trait && p.trait.indexOf('慢手') >= 0 ? '，有機會唔再慢手' : '') + '；士氣 +4', con: cool ? '八週內培訓過，效果減半' : '下星期少半日人手', fn: function () {
    oneOff(s, -1500, p.name + ' 技術培訓', 'wage'); var gain = 0.06 * boost * (cool ? 0.5 : 1); p.skill = Math.min(1.25, +(p.skill + gain).toFixed(3)); p.morale = Math.min(100, p.morale + 4); p.trainedAt = s.week; p.stressUntil = Math.max(p.stressUntil || 0, s.week);
    if (p.trait && p.trait.indexOf('慢手') >= 0 && RS(s.seed, s.week * 31 + p.id) < 0.5) p.trait = p.trait.map(function (t) { return t === '慢手' ? '手勢熟咗' : t; });
    logMsg('培訓', p.name + ' 技術提升：技術 ' + p.skill.toFixed(2) + (ai >= 2 ? '（AI 新人培訓幫手，效果 ×1.3）' : ''), 'staff', true); } });
  areas.forEach(function (a) {
    opts.push({ label: '學做' + TRAIN_AREA[a].split('（')[0] + '（$2,500）', pro: '識埋' + TRAIN_AREA[a] + '，繁忙時可以頂位', con: '開頭效率六成，每週慢慢升；佢可能要求加人工', fn: function () {
      crossTrain(s, p, a); } });
  });
  if (masters[0]) { var m = masters[0]; opts.push({ label: '叫 ' + m.name + ' 帶佢（免費）', pro: '同更時技術每日升；兩個人關係好啲', con: m.name + ' 要分心教，效率低少少', fn: function () {
    s.rel = s.rel || []; s.rel.push({ a: m.id, b: p.id, t: 'mentor', why: '老闆安排 ' + m.name + ' 帶 ' + p.name, days: 0, since: s.week });
    logMsg('培訓', m.name + ' 開始帶 ' + p.name + '：同更先有效（去「排班」安排佢哋同更）', 'staff', true); } }); }
  var html = '<p class="story">' + h(p.name) + '（' + ROLES[p.role].name + '）技術 ' + p.skill.toFixed(2) + (p.extra && p.extra.length ? '；已識：' + p.extra.map(function (a) { return TRAIN_AREA[a].split('（')[0] + ' ' + Math.round((p.extraEff[a] || 0) * 100) + '%'; }).join('、') : '') + '</p>' +
    '<div class="chs">' + opts.map(function (o, i) { return '<button class="ch" data-act="modalBtn" data-v="' + i + '"><b>' + h(o.label) + '</b><span class="pro">＋ ' + h(o.pro) + '</span><span class="con">− ' + h(o.con) + '</span></button>'; }).join('') + '</div>' +
    '<p class="fine">技術 1.00 ＝ 標準；最高 1.25。' + (ai >= 2 ? '已有 AI「新人培訓」L' + ai + '：培訓效果 ×1.3。' : 'AI「新人培訓」L2 以上，培訓效果 ×1.3。') + '</p>';
  showModal({ title: '培訓 ' + p.name, html: html, noFoot: true, force: true, buttons: opts.map(function (o) { return { label: o.label, fn: function () { o.fn(); renderPanel(true); } }; }).concat([{ label: '算啦' }]) });
};
