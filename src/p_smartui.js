/* p_smartui.js — v0.18 智能設備介面：空間 › 智能設備、菜牌 › 剩菜報告、3D 設備、待處理、日誌。
   計數全部喺 p_smart.js（引擎）；呢度唔用隨機數，報告只睇已經完咗嗰個星期。 */
var SM_KIND = { cut: '慳成本', earn: '增加收入', time: '節省時間' };
function smState(s, k) { var a = s.sm && s.sm.eq && s.sm.eq[k]; return a == null ? 'no' : G.wk && G.wk.week >= a ? 'on' : 'next'; }
function smFlow(a) { return '<div class="smflow">' + [['硬件', a[0]], ['軟件', a[1]], ['人', a[2]], ['結果', a[3]]].map(function (x) { return '<div class="' + (x[0] === '人' ? 'hu' : '') + '"><i>' + x[0] + '</i><span>' + h(x[1]) + '</span></div>'; }).join('') + '</div>'; }
var PLATE_OPT = [
  { v: 'none', label: '唔裝', pros: ['唔使錢'], cons: ['淨係知整體食材成本，唔知邊款剩得多'] },
  { v: 'cctv', label: '現有閉路電視', pros: ['最平：軟件設定 $1,500，每月 $300'], cons: ['角度高、碟成日俾人遮住，估得最唔準', '影到客人個樣：要貼告示、寫明用途，仲有機會俾人投訴（每次約 $1,500、口碑 −3）'] },
  { v: 'diy', label: '收碟位鏡頭', pros: ['鏡頭向下，淨係影碟，影唔到人面', '硬件 $5,800 一次過，每月 $350'], cons: ['要自己（或者搵人）裝同調校', '樓面要將碟擺過鏡頭下面先收'] },
  { v: 'pro', label: '商用機連磅', pros: ['最準，連重量都有，唔使自己維護'], cons: ['每月約 $5,300，細舖好難抵（多數賣俾酒店、大型飯堂）'] }
];
function smartHTML(s) {
  var p = s.sm && s.sm.plate, cur = p ? p.t : 'none', on = p && G.wk && G.wk.week >= p.at, L = s.hist[s.hist.length - 1];
  var any = smAny(s), net = L && L.smNet;
  return '<p class="fine">硬件負責睇同量，軟件負責認同提，最後一定要有人做決定，先會變做錢。下星期一起裝好；硬件買過一次，之後拆咗再裝唔使再俾。效果同價錢冇寫來源嘅都係示範估算。</p>' +
    (any && net != null ? '<div class="stats">' + stat('本週淨影響', $m(net, true), '同一個星期，同「冇裝任何智能設備」比，已扣月費；硬件費用冇計') + stat('體驗分影響', (G.wk.smExp >= 0 ? '+' : '−') + Math.abs(G.wk.smExp || 0).toFixed(1), '體驗好啲，要過幾個星期先變做熟客') + '</div>' : '') +
    '<div class="card"><b>剩菜鏡頭<span class="fine">　增加收入＋慳成本' + (p ? (on ? '　用緊' : '　下星期一裝好') : '') + '</span></b>' +
    smFlow(['收碟位影低每隻碟', '認係邊款菜、剩低幾多、剩飯定剩餸', '老闆睇報告，決定減份量、改做法定唔郁', '少浪費，客食得啱']) +
    segPick('smPlate', PLATE_OPT, cur, '下星期一裝好，影夠一個星期先有報告') +
    (p ? '<button class="btn" data-act="pgo" data-v="menu:plate">睇剩菜報告</button>' : '') + '</div>' +
    SMART_ORDER.map(function (k) {
      var E = SMART[k], st = smState(s, k), paid = s.sm && s.sm.own && s.sm.own[k] != null;
      return '<div class="card smc"><div class="row"><b>' + E.name + '<span class="fine">　' + SM_KIND[E.kind] + (st === 'on' ? '　用緊' : st === 'next' ? '　下星期一裝好' : '') + '</span></b><button class="btn' + (st === 'no' ? ' pri' : '') + '" data-act="smTog" data-v="' + k + '">' + (st === 'no' ? (paid ? '裝返（免費）' : '買 $' + E.hw.toLocaleString()) : st === 'next' ? '取消' : '拆走') + '</button></div>' +
        smFlow(E.flow) + '<div class="segd">' + E.pros.map(function (x) { return '<span class="pro">＋ ' + h(x) + '</span>'; }).join('') + E.cons.map(function (x) { return '<span class="con">− ' + h(x) + '</span>'; }).join('') + '<span class="fine">' + (E.m ? '每月 $' + E.m : '冇月費') + '</span></div></div>';
    }).join('') +
    '<details class="card"><summary><b>暫時唔建議買</b></summary><ul class="src">' +
    '<li><b>送餐機械人</b>：茶記通道窄、枱密，轉唔到身；繁忙時阻住樓面。舖大、通道闊先值得試。</li>' +
    '<li><b>影表情、認人面</b>：估「開唔開心」唔準，而且收集緊客人個樣。私隱專員公署提醒，用呢類進階功能之前要有充分理據，監察程度要相稱。睇碟已經夠。</li>' +
    '<li><b>鏡頭計員工手腳</b>：好傷士氣，仲要同員工講明用途。想知邊度塞，睇「生意 › 今日」每個時段就得。</li></ul></details>';
}
ACT.smPlate = function (b) {
  var s = G.s, t = b.dataset.v, c = smPlateSet(s, t);
  if (c) oneOff(s, -c, c > 0 ? '剩菜鏡頭：' + PLATE_TIER[t].name : '取消剩菜鏡頭，退返硬件錢', 'other');
  logMsg('設備', t === 'none' ? '停用剩菜鏡頭（下星期起冇月費）' : '剩菜鏡頭：' + PLATE_TIER[t].name + '，下星期一裝好' + (c > 0 ? '，俾咗 ' + $m(c) : ''), 'sys');
  sfx('click'); TODO.at = 0; renderPanel(true); renderHUD();
};
ACT.smTog = function (b) {
  var s = G.s, k = b.dataset.v, on = smState(s, k) === 'no', c = smBuy(s, k, on);
  if (c) oneOff(s, -c, (c > 0 ? '買' : '取消買') + SMART[k].name, 'other');
  logMsg('設備', on ? '裝' + SMART[k].name + '，下星期一用得' + (c > 0 ? '，俾咗 ' + $m(c) : '') : '拆走' + SMART[k].name + (c < 0 ? '，退返 ' + $m(-c) : ''), 'sys');
  sfx('click'); renderPanel(true); renderHUD();
};

/* ── 剩菜報告 ── */
var ASK_Q = {
  big: ['「好味呀，但係真係太多。」', '「食唔晒，下次可唔可以細份啲？」', '「份量夠兩個人食喎。」'],
  taste: ['「今日鹹咗少少。」', '「上到嚟已經唔熱。」', '「同以前味道唔同咗。」'],
  eld: ['「我哋年紀大，食得少。」', '「飲茶之後先嚟，食兩啖就飽。」', '「小朋友食唔晒。」'],
  rush: ['「夠鐘返工，食唔切。」', '「等咗好耐先到，冇時間食。」', '「有會開，要走先。」']
};
var ACT_TXT = {
  none: { label: '未決定', pros: [], cons: ['照舊剩咁多'] },
  keep: { label: '唔郁住', pros: ['唔使冒險，再影多幾個星期'], cons: ['照舊剩咁多'] },
  less: { label: '減份量', pros: ['嗰款食材即刻少約一成'], cons: ['如果唔係份量問題，客會話你縮水，體驗分跌'] },
  opt: { label: '問細份', pros: ['客自己揀，唔會話你縮水'], cons: ['慳得少過直接減；唔係份量問題就冇用'] },
  fix: { label: '改做法', pros: ['如果係味道問題，客人滿意好多'], cons: ['試菜一次過 $1,200、食材貴少少；唔係味道問題就嘥咗'] },
  box: { label: '問打包', pros: ['趕時間嘅客唔使嘥'], cons: ['約 15% 客要盒，每個 $3；慳唔到食材'] }
};
/* 呢款菜影到嘅兩部分：主糧同配料（麵包類冇飯） */
function plateParts(m) { return /多士|包/.test(m.name) && !/麵|通粉|飯/.test(m.name) ? ['包', '餡料'] : /麵|河|米|通粉/.test(m.name) && !/飯/.test(m.name) ? ['粉麵', '配料'] : ['飯', '餸']; }
function plateWeek(s) { return (G.wk ? G.wk.week : 0) - 1; } /* 報告睇上個完咗嘅星期 */
function plateRows(s) {
  var w = plateWeek(s), H = s.hist[s.hist.length - 2], out = [];
  if (!s.sm || !s.sm.plate || !H || H.week !== w || w < s.sm.plate.since) return null;
  MENU.forEach(function (m) {
    var o = H.items && H.items[m.id]; if (m.kind !== 'set' || !o) return;
    var n = o.q - o.take; if (n < 5) return;
    var R = plateRead(s, m.id, w); if (!R) return;
    out.push({ m: m, n: Math.round(n), R: R, act: (s.sm.act || {})[m.id], cost: (o.food || 0) * n / Math.max(1, o.q) * R.left });
  });
  return out.sort(function (a, b) { return b.R.left0 - a.R.left0; });
}
function plateSVG(x, i) {
  var L = x.R.left, st = L * x.R.sig[0], me = L * (1 - x.R.sig[0]), r1 = 40 * Math.sqrt(Math.min(1, st * 1.6)), r2 = 40 * Math.sqrt(Math.min(1, me * 1.6)), nm = x.m.name.replace(/^.*：/, '');
  var pt = plateParts(x.m);
  function box(cx, cy, r, t, low) { r = Math.max(5, r); return '<rect x="' + (cx - r - 3).toFixed(1) + '" y="' + (cy - r * 0.8 - 3).toFixed(1) + '" width="' + (2 * r + 6).toFixed(1) + '" height="' + (1.6 * r + 6).toFixed(1) + '" class="pbx"/><text x="' + (cx - r - 3).toFixed(1) + '" y="' + (low ? cy + r * 0.8 + 13 : cy - r * 0.8 - 6).toFixed(1) + '">' + t + '</text>'; }
  return '<figure class="plf"><svg viewBox="0 0 160 130" role="img" aria-label="' + h(nm) + ' 剩 ' + Math.round(L * 100) + '%"><rect width="160" height="130" rx="8" fill="#3a4046"/><circle cx="80" cy="67" r="54" fill="#e9ecee"/><circle cx="80" cy="67" r="42" fill="#d9dee2"/>' +
    '<ellipse cx="62" cy="' + (66 + i % 2 * 5) + '" rx="' + r1.toFixed(1) + '" ry="' + (r1 * 0.8).toFixed(1) + '" fill="#fffaf0"/><ellipse cx="100" cy="' + (74 - i % 2 * 6) + '" rx="' + r2.toFixed(1) + '" ry="' + (r2 * 0.8).toFixed(1) + '" fill="#a8622d"/>' +
    box(62, 66 + i % 2 * 5, r1, pt[0] + ' ' + Math.round(x.R.sig[0] * 100) + '%') + box(100, 74 - i % 2 * 6, r2, pt[1] + ' ' + Math.round((1 - x.R.sig[0]) * 100) + '%', true) +
    '</svg><figcaption>' + h(nm) + '<b class="num">平均剩 ' + Math.round(L * 100) + '%</b></figcaption></figure>';
}
function plateBar(label, v, tip) { return '<div class="plb" title="' + h(tip) + '"><span>' + label + '</span><i><em style="width:' + Math.round(v * 100) + '%"></em></i><b class="num">' + Math.round(v * 100) + '%</b></div>'; }
function plateVerdict(s, x) {
  var a = x.act; if (!a || !PLATE_ACT[a.a]) return '';
  var w = plateWeek(s); if (w < a.w) return '<p class="fine">下星期一起照新做法，再影夠三個星期先知有冇用。</p>';
  var f = PLATE_ACT[a.a][plateTruth(s, x.m.id).c], k = w - a.w + 1, t = '剩菜 ' + Math.round(x.R.left0 * 100) + '% → ' + Math.round(x.R.left * 100) + '%';
  if (k < 3) return '<p class="fine">試咗 ' + k + ' 個星期：' + t + '。滿三個星期先好下結論。</p>';
  if (f.exp <= -5) return '<p class="plv bad">' + t + '，但係客人投訴「份量細咗」，體驗分跌緊。剩得多唔係因為份量，建議還原。</p>';
  if (f.left > 0.9) return '<p class="plv warn">' + t + '，差唔多冇變。估錯原因，試吓第二個做法。</p>';
  return '<p class="plv good">' + t + '，有效' + (f.exp >= 6 ? '，客人亦滿意咗' : '') + '。</p>';
}
function plateCard(s, x) {
  var R = x.R, G1 = PLATE_CAUSE[R.guess], cur = x.act ? x.act.a : 'none', id = x.m.id, w = plateWeek(s), t = plateTruth(s, id).c;
  var opts = Object.keys(ACT_TXT).filter(function (k) { return k !== 'none' || cur === 'none'; }).map(function (k) { var o = ACT_TXT[k]; return { v: id + ':' + k, label: o.label, pros: o.pros, cons: o.cons }; });
  var q = ''; if (s.sm.ask && ASK_Q[t]) q = '<p class="fine">樓面問到：' + ASK_Q[t][(w + MENU.indexOf(x.m)) % 3] + '</p>';
  return '<div class="card plc"><div class="row"><b>' + h(x.m.name) + '</b><span class="num">平均剩 ' + Math.round(R.left * 100) + '%<span class="fine">　' + x.n + ' 隻碟，約嘥 ' + $m(x.cost) + ' 食材</span></span></div>' +
    '<div class="plbs">' + plateBar('剩低嘅係' + plateParts(x.m)[0], R.sig[0], '高＝主糧剩得多，通常係份量問題；低＝剩配料，留意味道') + plateBar('食幾啖就停', R.sig[1], '高＝好早放棄，通常係味道或者口感') + plateBar('喺最繁忙嗰段', R.sig[2], '高＝趕時間；低＝早段或者下午，食得少嘅客多') + '</div>' +
    '<p class="plai"><b>軟件估：' + G1.name + '</b>（自稱把握 ' + Math.round(R.conf * 100) + '%）<span class="fine">　第二可能：' + PLATE_CAUSE[R.alt].name + '。影咗 ' + R.weeks + ' 個星期</span></p>' + q +
    segPick('plAct', opts, id + ':' + cur, '下星期一起生效') + plateVerdict(s, x) + '</div>';
}
function plateHTML() {
  var s = G.s;
  if (G.view === 'ctl') return '<p>隔籬冇裝剩菜鏡頭，剩幾多佢哋唔知。</p>';
  var p = s.sm && s.sm.plate;
  if (!p) return '<div class="card"><b>未裝剩菜鏡頭</b>' + smFlow(['收碟位影低每隻碟', '認係邊款菜、剩低幾多', '老闆睇報告做決定', '少浪費，客食得啱']) + '<p>而家你只知整體食材成本，唔知邊款菜成日剩低。裝咗之後，每個星期會有一份逐款報告。</p><button class="btn pri" data-act="pgo" data-v="space:smart">去揀鏡頭</button></div>' + plateNote();
  var rows = plateRows(s);
  if (!rows) return '<div class="card"><b>' + (G.wk.week < p.at ? '下星期一裝好' : '影緊') + '</b><p>影夠一個完整星期先有第一份報告。</p></div>' + plateNote();
  var fl = rows.filter(function (x) { return x.R.flag || x.act; }), rest = rows.filter(function (x) { return !x.R.flag && !x.act; }), n = 0, l = 0, c = 0;
  rows.forEach(function (x) { n += x.n; l += x.n * x.R.left; c += x.cost; });
  var H = s.hist[s.hist.length - 2];
  return '<div class="stats four">' + stat('上星期影咗', n.toLocaleString() + ' 隻碟', '只計堂食主食；外賣同飲品影唔到') + stat('平均剩菜', (l / Math.max(1, n) * 100).toFixed(1) + '%') + stat('嘥咗食材', $m(c), '剩低比例 × 嗰款食材成本') + stat('體驗分', Math.round(H.exp), '真正滿意度要睇體驗分；剩菜只係其中一個訊號') + '</div>' +
    '<div class="card"><b>鏡頭畫面<span class="fine">　剩得最多三款（示意圖）</span></b><div class="plg">' + rows.slice(0, 3).map(plateSVG).join('') + '</div></div>' +
    '<div class="card"><b>收碟嗰陣問一句</b>' + segPick('plAsk', [{ v: '0', label: '唔問', pros: ['唔使人手'], cons: ['相入面睇唔到點解剩，軟件成日估錯原因'] }, { v: '1', label: '樓面問客', pros: ['估中原因嘅機會高好多'], cons: ['每星期約 2 個鐘人手（$' + PLATE_ASK_WK + '）'] }], s.sm.ask ? '1' : '0', '報告即刻計入，人手下星期起計') + '</div>' +
    '<h3 class="plh">要決定嘅菜（' + fl.length + ' 款）</h3>' + (fl.length ? fl.map(function (x) { return plateCard(s, x); }).join('') : '<p class="fine">冇邊款剩多過 15%。</p>') +
    (rest.length ? '<details class="card"><summary><b>其他 ' + rest.length + ' 款正常</b>（剩少過 15%）</summary><p class="fine">' + rest.map(function (x) { return h(x.m.name.replace(/^.*：/, '')) + ' ' + Math.round(x.R.left * 100) + '%'; }).join('、') + '</p></details>' : '') + plateNote();
}
function plateNote() {
  return '<details class="card"><summary><b>剩得多唔等於唔滿意</b></summary><p>英國 WRAP 2022 年調查：出街食剩嘢嘅人，約 48% 話係因為份量。所以鏡頭只可以話你知「邊款、剩幾多」，「點解」要人去問。</p>' +
    '<p class="fine">私隱：貼告示寫明用途同聯絡人；鏡頭向下，只影碟；唔認人面、唔記邊個客食剩；相片用完就刪，唔好長期留。改用現有閉路電視就會影到客人，責任大好多。參考私隱專員公署《閉路電視監察》指引（2025 年 10 月）。</p></details>';
}
ACT.plAsk = function (b) { G.s.sm.ask = b.dataset.v === '1'; sfx('click'); renderPanel(true); };
ACT.plAct = function (b) {
  var s = G.s, v = b.dataset.v.split(':'), a = v[1], m = MENU_BY[v[0]], c = plateSetAct(s, v[0], a);
  if (c) oneOff(s, -c, (c > 0 ? '試菜：' : '取消試菜：') + m.name, 'other');
  logMsg('菜牌', m.name + '：' + (a === 'none' || a === 'keep' ? '照舊，再睇多幾個星期' : ACT_TXT[a].label + '，下星期一起') + (c > 0 ? '，試菜 ' + $m(c) : ''), 'sys');
  sfx('click'); TODO.at = 0; renderPanel(true); renderHUD();
};

/* ── 接入現有面板 ── */
PANEL.defs.space.subs.push(['smart', '智能設備']);
var _spSmart = PANEL.defs.space.render;
PANEL.defs.space.render = function (sub) { return sub === 'smart' ? smartHTML(G.s) : _spSmart.call(this, sub); };
PANEL.defs.menu.subs.push(['plate', '剩菜報告']);
var _mnSmart = PANEL.defs.menu.render;
PANEL.defs.menu.render = function (sub) { return sub === 'plate' ? plateHTML() : _mnSmart.call(this, sub); };
PANEL_REL['space:smart'] = [['menu:plate', '剩菜報告'], ['report:pay', '回本比較'], ['ai:over', 'AI 部署']];
PANEL_REL['menu:plate'] = [['space:smart', '智能設備'], ['menu:sales', '銷售表'], ['plan:supply', '入貨']];
PANEL_REL['menu:sales'] = (PANEL_REL['menu:sales'] || []).concat([['menu:plate', '剩菜報告']]);
PANEL_REL['space:equip'] = (PANEL_REL['space:equip'] || []).concat([['space:smart', '智能設備']]);

var _tdSmart = todoItems;
todoItems = function (force) {
  var out = _tdSmart(force); if (!G || !G.s || G.title || !G.s.sm || !G.s.sm.plate || out.some(function (x) { return x.sm; })) return out;
  var rows = plateRows(G.s) || [], un = rows.filter(function (x) { return x.R.flag && !x.act; });
  if (un.length) out.push({ lv: 'y', sm: 1, text: un.length + ' 款菜成日剩低（最多係' + un[0].m.name.replace(/^.*：/, '') + '，剩 ' + Math.round(un[0].R.left * 100) + '%），未決定點做', btn: '睇剩菜', go: 'menu:plate' });
  return out;
};

/* ── 3D：設備真係擺喺舖入面（只畫已經裝好嘅） ── */
function smart3D() {
  if (!W3.ready || !W3.shopRoot || !G || !G.s) return;
  if (W3.smG && W3.smG.parent) W3.smG.parent.remove(W3.smG);
  W3.smG = null; if (G.view === 'ctl' || !G.wk) return;
  var s = G.s, w = G.wk.week, g = vxGroup(W3.shopRoot, 0, 0, 0), P = kitPlace(s.op, s.shop.kit), KZ = P.kz; W3.smG = g;
  var led = vxMat('#46e08a', { em: '#46e08a' });
  function cam(x, y, z) { vxBox(g, 0.16, 0.1, 0.16, '#20262b', x, y, z); vxBox(g, 0.07, 0.05, 0.07, '#0b0d0f', x, y - 0.05, z); vxBox(g, 0.03, 0.03, 0.03, '#46e08a', x + 0.06, y + 0.1, z, { mat: led }); }
  if (plateOn(s, w)) {
    var ws = P.items.filter(function (i) { return i.t === 'wash'; })[0];
    if (s.sm.plate.t === 'cctv') { cam(P.w / 2 - 0.35, 2.9, KZ + 0.35); }
    else if (ws) { var bz = ws.z + (ws.row === 'back' ? -ws.dep / 2 + 0.08 : ws.dep / 2 - 0.08); vxBox(g, 0.05, 0.95, 0.05, '#8a9299', ws.x + ws.w / 2 - 0.1, 0.9, bz); vxBox(g, 0.05, 0.05, Math.abs(ws.z - bz) + 0.05, '#8a9299', ws.x + ws.w / 2 - 0.1, 1.82, (ws.z + bz) / 2); cam(ws.x + ws.w / 2 - 0.1, 1.72, ws.z); vxBox(g, 0.3, 0.02, 0.3, '#f4f4f0', ws.x + ws.w / 2 - 0.22, 1.01, ws.z);
      if (s.sm.plate.t === 'pro') vxBox(g, 0.36, 0.26, 0.04, '#2b6cb0', ws.x - 0.2, 1.35, bz); }
  }
  if (smOn(s, 'pass', w)) { vxBox(g, 0.05, 0.3, 0.05, '#8a9299', -0.5, 1.7, KZ + 0.14); cam(-0.5, 1.64, KZ + 0.24); vxBox(g, 0.34, 0.24, 0.04, '#17303f', -0.95, 1.45, KZ + 0.12); }
  if (smOn(s, 'temp', w)) P.items.forEach(function (i) { if (i.t === 'fridge') { var fz = i.z + (i.dep / 2 + 0.03) * (i.row === 'back' ? 1 : -1); vxBox(g, 0.16, 0.12, 0.05, '#f7f9fa', i.x - 0.2, 1.5, fz); vxBox(g, 0.05, 0.03, 0.06, '#46e08a', i.x - 0.2, 1.545, fz, { mat: led }); } });
  if (smOn(s, 'scale', w)) { var pr = P.items.filter(function (i) { return i.t === 'prep'; })[0]; if (pr) { vxBox(g, 0.34, 0.08, 0.3, '#c4cbd0', pr.x + 0.42, 0.9, pr.z); vxBox(g, 0.3, 0.02, 0.26, '#eef1f3', pr.x + 0.42, 0.98, pr.z); } }
  if (smOn(s, 'plug', w)) { vxBox(g, 0.05, 0.6, 0.45, '#cfd5d9', -P.w / 2 + 0.16, 1.5, KZ - 0.7); vxBox(g, 0.03, 0.05, 0.05, '#46e08a', -P.w / 2 + 0.2, 1.95, KZ - 0.6, { mat: led }); }
}
var _bwSmart = buildWorld;
buildWorld = function (s) { _bwSmart(s); smart3D(); };
var _owSmart = onWeekStart;
onWeekStart = function () {
  _owSmart(); smart3D(); TODO.at = 0;
  var s = G.s; if (!s.sm || G.title) return;
  if (G.wk.notes.indexOf('私隱投訴') >= 0) logMsg('設備', '有客人投訴閉路電視影住佢食嘢，要去信解釋同補貼告示：$1,500、口碑 −3。改用淨係影碟嘅鏡頭就冇呢個問題', 'event', true);
  var rows = plateRows(s); if (!rows || !rows.length) return;
  var un = rows.filter(function (x) { return x.R.flag && !x.act; });
  if (un.length) logMsg('設備', '剩菜報告出咗：' + un.length + ' 款剩得多，最多係' + un[0].m.name + '（平均剩 ' + Math.round(un[0].R.left * 100) + '%）', 'sys');
};
