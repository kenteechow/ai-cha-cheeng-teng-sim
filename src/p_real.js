/* p_real.js — v0.16 現實感同 AI 補強：
   AI 模型揀商用／平價／自建（引擎 AI_MODEL）、每張單工時拆解（單據流）、
   辭退跟《僱傭條例》（代通知金、遣散費、長期服務金）、公眾責任保險同事故申索、財務預測 26 週同建議。 */

/* ══ AI 模型 ══ */
var AI_BOX_COST = 22000; /* 自建：一部有顯示卡嘅細機，示範估算 */
var MODEL_OPT = [
  { v: 'cloud', label: '商用模型', pros: ['最準、最少出錯', '唔使自己睇機'], cons: ['月費最貴（跟用量）', '客人資料要傳去供應商'] },
  { v: 'cheap', label: '平價模型', pros: ['月費約平一半'], cons: ['準確度低少少（效果約 93%）', '出錯多約三成'] },
  { v: 'self', label: '自建開源', pros: ['月費最平（只計電費約 $350）', '客人資料唔出舖'], cons: ['買機一次 $' + AI_BOX_COST.toLocaleString('en') + '（轉返嚟唔使再買）', '效果約 90%、出錯多一半', '老闆每週要睇機約 1.5 個鐘'] }
];
function modelFee(s, v) { var o = s.aiModel; s.aiModel = v; var f = aiFeeWeek(s); s.aiModel = o; return f * 52 / 12; }
function modelHTML() {
  var s = G.s, cur = s.aiModel || 'cloud', n = aiCount(s);
  var opts = MODEL_OPT.map(function (o) { var x = cloneJ(o); if (o.v === 'self' && s.aiBox) x.cons[0] = '已經買咗機，唔使再俾'; return x; });
  return '<div class="card"><b>AI 模型</b><p class="fine">同一個崗位可以用唔同模型：貴嘅準啲，平嘅要人睇多啲。</p>' +
    segPick('aiModel', opts, cur, '下星期一起計。') +
    (n ? '<div class="vs"><span>而家每月 AI 費用（約）</span>' + MODEL_OPT.map(function (o) { return '<b class="num' + (o.v === cur ? '' : ' ctl') + '">' + h(o.label) + ' ' + $m(modelFee(s, o.v)) + '</b>'; }).join('') + '</div>' : '<p class="fine">未有崗位用緊 AI：揀咗會喺部署之後先計。</p>') +
    '<p class="fine">示範估算：平價模型月費約 45%、自建約 15%（電費另計）；效果同出錯率經引擎 `AI_MODEL` 計，已經計入帳單同回本比較。</p></div>';
}
ACT.aiModel = function (b) {
  var s = G.s, v = b.dataset.v; if (s.aiModel === v || (!s.aiModel && v === 'cloud')) return;
  if (v === 'self' && !s.aiBox) {
    showModal({ title: '自建 AI 要買機', html: '<p>一部有顯示卡嘅細機大約 ' + $m(AI_BOX_COST) + '（示範估算），一次過俾。之後轉返商用或者平價都唔使再買。</p><p class="fine">自建：客人資料唔出舖，但效果低啲、出錯多啲，老闆每週要睇機約 1.5 個鐘。</p>',
      buttons: [{ label: '買機（' + $m(AI_BOX_COST) + '）', primary: true, fn: function () { oneOff(s, -AI_BOX_COST, '自建 AI 主機', 'other'); s.aiBox = true; s.aiModel = 'self'; logMsg('AI', '轉用自建開源模型，買咗主機 ' + $m(AI_BOX_COST), 'ai', true); renderPanel(true); } }, { label: '算啦' }] });
    return;
  }
  s.aiModel = v; logMsg('AI', 'AI 模型改做「' + MODEL_OPT.filter(function (o) { return o.v === v; })[0].label + '」，下星期一起計', 'ai'); renderPanel(true); sfx('click');
};

/* ══ 每張單工時拆解：午市一位堂食客、一張外賣單；「而家」對「冇 AI」 ══ */
function orderSteps(s) {
  var sl = SLOTS[1], ordLv = lvOf(s, 'ord'), kdsLv = lvOf(s, 'kds'), ownLv = lvOf(s, 'own');
  var qr = s.qr && s.qr !== 'manual', voice = ordLv >= 3;
  var ordNow = voice ? FX.ordMin[3] + (s.review.ord ? FX.ordReviewMin : 0) : fxv(s, 'ord', FX.ordMin);
  if (qr && !voice) ordNow = 0.5 * FX.ordQrMin + 0.5 * ordNow;
  var kNow = sl.kMin / fxv(s, 'kds', FX.kEff), hand = fxv(s, 'own', FX.ownHandle);
  function who(lv, ai3) { return lv <= 0 ? ['人做', 'h'] : lv === 1 ? ['人＋工具', 'h'] : ai3 && lv >= 3 ? ['AI 做、人覆核', 'a'] : ['人＋AI', 'a']; }
  var dine = [
    { t: '落單', now: ordNow, base: FX.ordMin[0], w: voice ? ['AI 做、人覆核', 'a'] : qr ? ['客自己掃碼、人覆核', 'a'] : who(ordLv), dept: 'ord', note: voice ? '語音落單：樓面只聽一次覆核' : qr ? '約一半客自己掃碼（長者照人手）' : '' },
    { t: '廚房煮', now: kNow, base: sl.kMin, w: who(kdsLv), dept: 'kds', note: kdsLv ? kdsLv >= 3 ? '鏡頭睇住邊隻鑊用緊，只郁未落鑊嘅單' : kdsLv === 2 ? '未落鑊嘅同款單先一齊炒' : '單入屏，師傅自己排' : '' },
    { t: '水吧沖飲品', now: sl.bMin * 0.72, base: sl.bMin * 0.72, w: ['人做', 'h'], note: '撞茶手勢 AI 做唔到' },
    { t: '上菜', now: 0.85, base: 0.85, w: ['人做', 'h'] },
    { t: '埋單', now: 0.3, base: 0.3, w: ['人做', 'h'] },
    { t: '執枱洗碗', now: 0.8, base: 0.8, w: ['人做', 'h'] }
  ];
  var take = [
    { t: '接單（電話、WhatsApp）', now: 1.0 + hand, base: 1.0 + FX.ownHandle[0], w: who(ownLv, true), dept: 'own', note: ownLv >= 2 ? 'AI 讀 WhatsApp 單，奇怪備註轉人' : '' },
    { t: '廚房煮', now: kNow, base: sl.kMin, w: who(kdsLv), dept: 'kds' },
    { t: '水吧', now: sl.bMin * 0.72 * 0.7, base: sl.bMin * 0.72 * 0.7, w: ['人做', 'h'] },
    { t: '打包', now: 0.15, base: 0.15, w: ['人做', 'h'] }
  ];
  return { dine: dine, take: take };
}
function orderHTML() {
  var s = stShop(), O = orderSteps(s), ctl = G.view === 'ctl';
  function block(name, L) {
    var now = L.reduce(function (a, x) { return a + x.now; }, 0), base = L.reduce(function (a, x) { return a + x.base; }, 0), mx = Math.max.apply(null, L.map(function (x) { return x.now; }));
    return '<div class="card"><div class="row"><b>' + h(name) + '</b><span class="num">而家 ' + now.toFixed(1) + ' 分鐘</span><span class="num ctl">冇 AI ' + base.toFixed(1) + ' 分鐘</span>' + (base - now > 0.05 ? '<span class="num pos">每張慳 ' + ((base - now) * 60).toFixed(0) + ' 秒</span>' : '') + '</div>' +
      '<div class="osteps">' + L.map(function (x) {
        var d = x.dept && DEPT[x.dept], lv = d ? lvOf(s, x.dept) : 0;
        return '<div class="ostep ' + x.w[1] + (x.now === mx ? ' slow' : '') + '"><b>' + h(x.t) + '</b><span class="num">' + x.now.toFixed(2) + ' 分</span>' + (Math.abs(x.base - x.now) > 0.005 ? '<span class="fine">冇 AI ' + x.base.toFixed(2) + '</span>' : '') +
          '<span class="ow">' + h(x.w[0]) + '</span>' + (x.note ? '<span class="fine">' + h(x.note) + '</span>' : '') +
          (d && !ctl ? '<span class="fine">' + h(d.name) + ' L' + lv + (lv < 3 ? '　<a class="nlink" data-act="pgo" data-v="ai:' + d.kind + '">升級</a>' : '') + '</span>' : '') + '</div>';
      }).join('') + '</div></div>';
  }
  return '<p class="fine">午市一位堂食客、一張外賣單，每一步要幾多人手分鐘（示範估算，同引擎用同一組數）。綠：人做；藍：AI 協助或者 AI 做人覆核；框住：最耗時嗰步。繁忙時段大家同時做，實際等候仲要計排隊。</p>' +
    block('堂食（一位客）', O.dine) + block('外賣（一張單）', O.take);
}
(function () {
  var B = PANEL.defs.biz, r0 = B.render;
  B.subs = B.subs.concat([['order', '每張單工時']]);
  B.render = function (sub) { return sub === 'order' ? orderHTML() : r0(sub); };
})();
PANEL_REL['biz:order'] = [['biz:flow', '收入線'], ['ai:time', '節省時間']];

/* ══ 辭退：《僱傭條例》（第 57 章）══
   代通知金：一個月（合約常見寫法）。遣散費：連續受僱滿 24 個月、因裁員被解僱；
   每年 ＝ 最後一個月工資 × 2/3（月薪上限 $22,500，即每年最多 $15,000），按年資比例，總額上限 $390,000。
   長期服務金：滿 5 年、唔係因為裁員或者嚴重過失被解僱先有，同遣散費只可以攞一樣；呢度辭退當裁員計，所以計遣散費。
   2025-05-01 起僱主唔可以再用強積金僱主供款抵銷轉制後年資嘅遣散費／長服金，呢度唔計抵銷。 */
function svcYears(s, p) { if (p.role === 'owner') return 0; var y0 = p.yrs0 != null ? p.yrs0 : yrsGuess(p); return Math.max(0, y0 + (s.week - (p.joinW || 0)) / 52); }
function yrsGuess(p) { if (p.master) return 25; var k = 0; for (var i = 0; i < p.name.length; i++) k = (k * 31 + p.name.charCodeAt(i)) % 997; return 1 + k % 9; }
function monthlyPay(p) { return p.wage || (p.hourly || 70) * 120; }
function severance(s, p) {
  var y = svcYears(s, p), m = monthlyPay(p);
  var sp = y >= 2 ? Math.min(390000, Math.min(m * 2 / 3, 15000) * y) : 0;
  return { yrs: y, notice: m, sp: Math.round(sp), total: Math.round(m + sp) };
}
var _fireReal = ACT.fire;
ACT.fire = function (b) {
  var p = staffBy(b.dataset.v); if (!p) return;
  var S = severance(G.s, p);
  if (S.sp <= 0) { _fireReal(b); return; }
  /* 有遣散費：照用原本嘅彈窗，再喺「確定辭退」之後扣遣散費 */
  var om = showModal;
  showModal = function (o) {
    showModal = om;
    o.html = o.html.replace('</p>', '</p><div class="card sev"><b>《僱傭條例》：仲要俾遣散費 ' + $m(S.sp) + '</b><p class="fine">' + p.name + ' 喺度做咗約 ' + S.yrs.toFixed(1) + ' 年（開局員工年資係示範估算）。遣散費＝月薪 ' + $m(monthlyPay(p)) + ' × 2/3（每年最多 $15,000）× 年資，總額上限 $390,000；滿 2 年先有。加代通知金合共 ' + $m(S.total) + '。2025 年 5 月起唔可以再用強積金抵銷。</p></div>');
    o.buttons = o.buttons.map(function (bt) {
      if (bt.label !== '確定辭退') return bt;
      var f = bt.fn; return { label: '確定辭退（' + $m(S.total) + '）', fn: function () { f(); oneOff(G.s, -S.sp, '遣散費：' + p.name + '（' + S.yrs.toFixed(1) + ' 年）', 'wage'); logMsg('員工', '俾咗 ' + p.name + ' 遣散費 ' + $m(S.sp), 'staff', true); } };
    });
    return om(o);
  };
  try { _fireReal(b); } finally { showModal = om; }
};
/* 年資：開局員工用示範估算；之後請嘅由入職週計 */
var _ngReal = newGame;
newGame = function (op, opts) { var g = _ngReal(op, opts); g.s.staff.forEach(function (p) { if (p.role !== 'owner') { p.yrs0 = yrsGuess(p); p.joinW = 0; } }); g.s.yrsInit = true; return g; };
var _owsReal = onWeekStart;
onWeekStart = function () {
  var s = G.s;
  s.staff.forEach(function (p) { if (p.role !== 'owner' && p.yrs0 == null) { if (s.yrsInit) { p.yrs0 = 0; p.joinW = s.week; } else { p.yrs0 = yrsGuess(p); p.joinW = 0; } } });
  s.yrsInit = true;
  return _owsReal.apply(this, arguments);
};

/* ══ 公眾責任保險同事故申索 ══
   僱員補償保險喺香港係強制（《僱員補償條例》第 40 條），當已經包喺雜費；公眾責任保險唔係強制，可以唔買。
   保費同賠償額係示範估算。 */
var PL_OPT = [
  { v: 'none', label: '唔買', m: 0, ex: 0, pros: ['慳保費'], cons: ['客人受傷要自己全數賠，仲可能要請律師'] },
  { v: 'basic', label: '基本（保額 $500 萬）', m: 380, ex: 5000, pros: ['每月約 $380', '保險公司處理申索'], cons: ['每次自負 $5,000', '有申索之後續保加約兩成'] },
  { v: 'high', label: '高保額（$1,000 萬）', m: 620, ex: 2000, pros: ['每月約 $620', '自負額 $2,000，商場舖多數要求'], cons: ['保費貴啲'] }
];
function plOf(s) { return PL_OPT.filter(function (o) { return o.v === (s.plIns || 'none'); })[0]; }
function insHTML() {
  var s = G.s, P = plOf(s), C = s.claims || [];
  return '<div class="card"><b>僱員補償保險</b><p class="fine">香港法例強制（《僱員補償條例》），已經計入每月雜費。伙記返工受傷由保險賠。</p></div>' +
    '<div class="card"><b>公眾責任保險</b><p class="fine">客人喺舖頭跌親、燙親、食物中毒，要你賠醫藥費同補償。唔係強制，但商場舖多數要求。</p>' +
    segPick('plIns', PL_OPT, s.plIns || 'none', '即刻生效，保費每月計入雜費。' + (s.insUp ? '有申索紀錄，保費已加兩成。' : '')) + '</div>' +
    '<div class="card"><b>申索紀錄（' + C.length + '）</b>' + (C.length ? C.slice(-6).reverse().map(function (c) { return '<div class="vs"><span>' + h(c.at + ' ' + c.what) + '</span><b class="num neg">自己俾 ' + $m(c.paid) + '</b><b class="num ctl">' + (c.ins ? '保險賠 ' + $m(c.ins) : '冇保險') + '</b></div>'; }).join('') : '<p class="fine">未有。</p>') + '</div>';
}
ACT.plIns = function (b) { var s = G.s, v = b.dataset.v; s.plIns = v; s.insM = Math.round(plOf(s).m * (s.insUp ? 1.2 : 1)); logMsg('財務', '公眾責任保險改做「' + plOf(s).label + '」' + (s.insM ? '，每月 ' + $m(s.insM) : ''), 'sys'); renderPanel(true); sfx('click'); };
(function () {
  var F = PANEL.defs.fin, r0 = F.render;
  F.subs = F.subs.concat([['ins', '保險'], ['fc', '預測']]);
  F.render = function (sub) { return sub === 'ins' ? insHTML() : sub === 'fc' ? fcHTML() : r0(sub); };
})();
PANEL_REL['fin:ins'] = [['fin:month', '每月經營']];
PANEL_REL['fin:fc'] = [['fin:cash', '現金流'], ['report:pay', '回本比較'], ['report:diag', '崗位診斷']];
function claimAmt(s, salt) { return 20000 + ((s.week * 7919 + salt * 104729) % 7) * 10000; }
function claimPay(s, amt, what, legal) {
  var P = plOf(s), ins = P.v === 'none' ? 0 : Math.max(0, amt - P.ex), self = amt - ins + (legal || 0);
  oneOff(s, -self, '事故申索：' + what, 'other');
  if (ins) { s.insUp = true; s.insM = Math.round(P.m * 1.2); }
  (s.claims = s.claims || []).push({ at: isoOf(s.day), what: what, paid: self, ins: ins });
  return ins ? '保險賠 ' + $m(ins) + '，你俾自負額 ' + $m(self) + '；續保加兩成' : '冇公眾責任保險：自己俾 ' + $m(self);
}
EVENTS.push({ id: 'slip', cd: 26, w: 0.7, title: '客人喺舖頭跌親',
  when: function (s) { return s.week > 3; },
  vars: ['落雨天門口地濕，阿婆入嚟跌親，手腕腫咗。', '樓面趕住上菜，熱奶茶倒落客人手臂，起咗水泡。', '小朋友喺卡位企起身跌落地，撞穿額頭要縫針。'],
  ai: 'AI 防唔到意外。但「衛生同安全」嘅清潔提醒同排班 AI 可以安排落雨天有人抹地；保險同處理手法先係重點。',
  choices: [
    { label: '交保險公司處理', pro: '有保險就唔使自己俾晒', con: '冇保險就要全數賠', fn: function (s) { return claimPay(s, claimAmt(s, 1), '客人受傷（交保險）'); } },
    { label: '即刻私了俾醫藥費', pro: '快、客人唔會投訴', con: '自己俾一半', fn: function (s) { var a = Math.round(claimAmt(s, 2) * 0.5); oneOff(s, -a, '客人受傷私了', 'other'); (s.claims = s.claims || []).push({ at: isoOf(s.day), what: '客人受傷（私了）', paid: a, ins: 0 }); s.rep = Math.min(100, s.rep + 1); return '私了俾咗 ' + $m(a) + '，客人多謝你，口碑 +1'; } },
    { label: '唔認，等佢告', pro: '可能唔使俾', con: '輸咗要多俾律師費，口碑跌', fn: function (s) { if ((s.week * 13) % 3 === 0) { s.rep = Math.max(0, s.rep - 1); return '對方冇追究，但街坊講咗兩句（口碑 −1）'; } s.rep = Math.max(0, s.rep - 3); return claimPay(s, Math.round(claimAmt(s, 3) * 1.4), '客人受傷（打官司）', 15000) + '；口碑 −3'; } }
  ] });

/* ══ 財務預測 26 週：用而家設定推，最差（客少 15%）、中間、最好（客多 10%）══ */
var FC = { key: '' };
function fcRun(mult) {
  var x = cloneJ(G.s); x.cf = false; x.log = [];
  ['regs', 'walk', 'take'].forEach(function (k) { for (var q in x[k]) x[k][q] *= mult; });
  var cash = [x.cash], W = [];
  for (var i = 0; i < 26; i++) { var r = shopStep(x); cash.push(x.cash); W.push(r); }
  return { cash: cash, W: W };
}
function fcData() {
  var s = G.s, key = s.week + ':' + JSON.stringify(s.ai) + s.staff.length + s.aiModel + s.aiMaint + s.plIns + JSON.stringify(s.shop.price);
  if (FC.key !== key) FC = { key: key, lo: fcRun(0.85), mid: fcRun(1), hi: fcRun(1.1) };
  return FC;
}
function fcAdvice(D) {
  var s = G.s, W = D.mid.W, n = W.length, out = [];
  var sum = function (k) { return W.reduce(function (a, r) { return a + (r[k] || 0); }, 0); };
  var neg = D.lo.cash.findIndex(function (c) { return c < 0; });
  if (neg > 0) out.push({ why: '最差情況（客少 15%）第 ' + neg + ' 週現金用晒', do: '預早喺「貸款」度借定週轉，或者先做回本最快嘅改動', go: 'fin:loan' });
  var p = sum('profit') / n; if (p < 0) out.push({ why: '中間情況每週蝕約 ' + $m(-p), do: '去崗位診斷睇邊個 AI 崗位最抵；再睇人手同營業時間', go: 'report:diag' });
  var lost = sum('lost') / Math.max(1, sum('demand')); if (lost > 0.06) out.push({ why: '預計走客約 ' + Math.round(lost * 100) + '%（做唔切、冇位）', do: '睇每個鐘邊段走客，加人或者用 AI 落單、出單', go: 'biz:today' });
  var oh = sum('ownerH') / n; if (oh > 70) out.push({ why: '老闆每週約做 ' + Math.round(oh) + ' 個鐘', do: '帳目、入貨呢類行政交畀 AI，或者請人頂', go: 'ai:time' });
  var fr = sum('food') / Math.max(1, sum('rev')); if (fr > 0.36) out.push({ why: '食材成本約佔營業額 ' + Math.round(fr * 100) + '%', do: '睇菜牌邊款毛利低，或者用入貨格價', go: 'menu:sales' });
  if (s.aiMaint === 'none' && aiCount(s) > 0) out.push({ why: 'AI 冇人維護，半年後效果會慢慢跌', do: '揀員工兼顧或者外判維護', go: 'ai:maint' });
  if ((s.plIns || 'none') === 'none') out.push({ why: '未買公眾責任保險', do: '一次意外可以賠幾萬；每月約 $380 起', go: 'fin:ins' });
  return out.slice(0, 5);
}
function fcSVG(D) {
  var W = 640, H = 230, P = 78, all = D.lo.cash.concat(D.hi.cash, [0]), mn = Math.min.apply(null, all), mx = Math.max.apply(null, all), rg = (mx - mn) || 1;
  function X(i) { return P + i * (W - P - 10) / 26; } function Y(v) { return 12 + (mx - v) / rg * (H - 40); }
  function line(c, cls) { return '<polyline class="' + cls + '" points="' + c.map(function (v, i) { return X(i).toFixed(1) + ',' + Y(v).toFixed(1); }).join(' ') + '"/>'; }
  var ticks = [mx, (mx + mn) / 2, mn].map(function (v) { return '<text x="' + (P - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + h($m(v)) + '</text>'; }).join('');
  return '<svg class="fcsvg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="現金預測：最差、中間、最好">' + ticks +
    '<line class="zero" x1="' + P + '" x2="' + (W - 10) + '" y1="' + Y(0) + '" y2="' + Y(0) + '"/><text class="zt" x="' + (W - 12) + '" y="' + (Y(0) - 5) + '" text-anchor="end">現金用晒（透支線）</text>' +
    line(D.lo.cash, 'lo') + line(D.mid.cash, 'mid') + line(D.hi.cash, 'hi') +
    [0, 13, 26].map(function (i) { return '<text x="' + X(i) + '" y="' + (H - 6) + '" text-anchor="middle">' + (i ? '+' + i + ' 週' : '而家') + '</text>'; }).join('') + '</svg>';
}
function fcHTML() {
  var D = fcData(), A = fcAdvice(D), end = function (r) { return r.cash[r.cash.length - 1]; }, mo = function (r) { return r.W.reduce(function (a, w) { return a + w.profit; }, 0) / 26 * 52 / 12; };
  return '<p class="fine">用你而家嘅設定（AI、人手、價錢、營業時間）推之後 26 週；最差＝客少 15%，最好＝客多 10%。唔計之後嘅隨機事件同你再改嘅嘢，現金已扣老闆分紅。全部係估算。</p>' +
    '<div class="stats">' + stat('最差：半年後現金', $m(end(D.lo)), '每月 ' + $m(mo(D.lo), true), end(D.lo) < 0 ? 'bad' : '') + stat('中間', $m(end(D.mid)), '每月 ' + $m(mo(D.mid), true), end(D.mid) < 0 ? 'bad' : '') + stat('最好', $m(end(D.hi)), '每月 ' + $m(mo(D.hi), true)) + '</div>' +
    '<div class="card">' + fcSVG(D) + '<div class="fclg"><span class="lo">最差</span><span class="mid">中間</span><span class="hi">最好</span></div></div>' +
    '<div class="card"><b>建議（最多五條）</b>' + (A.length ? A.map(function (a) { return '<div class="fca"><div><b>' + h(a.why) + '</b><span class="fine">' + h(a.do) + '</span></div><button class="btn sm" data-act="pgo" data-v="' + a.go + '">去處理</button></div>'; }).join('') : '<p class="fine">而家睇唔到大問題。</p>') + '</div>';
}
