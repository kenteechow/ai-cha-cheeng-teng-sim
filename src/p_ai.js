/* p_ai.js — AI 部署面板：總覽（三組）、節省時間、增加收入、慳成本、顧問、AI 嘅一日、AI 帳單。
   可以直接揀目標級（建置費＝中間幾級加埋）、可以降級同停用（月費即減、建置費唔退）、可以開關人工審核。 */
var FX_TEXT = {
  ord: function (l) { return ['每位客落單 1.0 分鐘；落錯單約 2%', '平板落單 0.9 分鐘；落錯單 1.5%', '願意掃碼嘅客 0.6 分鐘、落錯 0.6%；長者照人手', '語音落單 ' + FX.ordMin[3] + ' 分鐘＋覆核 ' + FX.ordReviewMin + ' 分鐘；落錯 ' + (FX.ordVoiceErrRev * 100).toFixed(1) + '%（冇人覆就 ' + (FX.ordErr[3] * 100).toFixed(0) + '%）'][l]; },
  kds: function (l) { return '廚房效率 ×' + FX.kEff[l].toFixed(2) + (l >= 2 ? '；估錯要重炒：每週約 ' + Math.round(FX.aiErr.kds[l] * 30) + '% 機會（冇審核 ' + Math.round(FX.aiErr.kds[l] * 100) + '%）' : ''); },
  rota: function (l) { return '排更行政 ×' + FX.adminMult[l] + (l >= 2 ? '；繁忙時段人手 +' + Math.round((FX.rotaCover[l] - 1) * 100) + '%' : '') + (l >= 3 ? '；辭職預警' : ''); },
  stock: function (l) { return '入貨盤點行政 ×' + FX.adminMult[l]; },
  acct: function (l) { return '做數行政 ×' + FX.adminMult[l]; },
  hyg: function (l) { return '衛生紀錄行政 ×' + FX.adminMult[l] + '；巡查被扣分機會 ×' + FX.hygViol[l] + (l >= 2 ? '；雪櫃壞早知' : ''); },
  msg: function (l) { return '每日被電話訊息打斷 ' + FX.msgMin[l] + ' 分鐘'; },
  own: function (l) { return '自家外賣單 ×' + FX.ownMult[l] + '；每單處理 ' + FX.ownHandle[l] + ' 分鐘；平台客轉自家 ' + Math.round(FX.platShift[l] * 100) + '%'; },
  crm: function (l) { return '救返想走嘅熟客 ' + Math.round(FX.crmSave[l] * 100) + '%；新客變熟客 +' + Math.round(FX.crmConv[l] * 100) + '%'; },
  soc: function (l) { return l ? '過路客：學生 +' + Math.round(FX.socWalk[l] * SOC_REACH.stu * 100) + '%、上班族 +' + Math.round(FX.socWalk[l] * 100) + '%、家庭 +' + Math.round(FX.socWalk[l] * SOC_REACH.fam * 100) + '%、長者 +' + Math.round(FX.socWalk[l] * SOC_REACH.eld * 100) + '%' + (l >= 2 ? '；你出嘅宣傳帖效果 ×1.25、老闆出帖時間 −70%' : '') + (l >= 3 ? '；有小紅書版吸遊客' : '') : '冇出帖'; },
  svc: function (l) { return ['冇', '遊客每位消費 +' + Math.round(SVC_FX.tourSpend[1] * 100) + '%、遊客 +' + Math.round(SVC_FX.tourWalk[1] * 100) + '%', '再加：上班族、學生、家庭、遊客肯等耐 ' + Math.round((SVC_FX.patUp[2] - 1) * 100) + '%（少走客）', '再加：每位消費 +' + Math.round(SVC_FX.upsell[3] * 100) + '%（長者唔推）'][l]; },
  price: function (l) { return '下午茶同晚市客量 +' + Math.round(FX.priceOff[l] * 100) + '%、平均消費 −' + (FX.priceCut[l] * 100).toFixed(1) + '%'; },
  corp: function (l) { return '寫字樓到會每週約 ' + FX.corpOrders[l] + ' 單（每單 $650）'; },
  waste: function (l) { return '損耗 ' + (FX.waste[l] * 100).toFixed(1) + '%'; },
  buy: function (l) { return '入貨價 ×' + FX.buy[l]; },
  power: function (l) { return '水電煤 ×' + FX.power[l]; },
  train: function (l) { return '新人上手 ' + FX.trainWeeks[l] + ' 週'; }
};
/* 總覽用嘅短效果 */
var FX_SHORT = {
  ord: function (l) { return ['落單 1.0 分鐘', '落單 0.9 分鐘', '掃碼客 0.6 分鐘', '語音 0.6 分鐘＋老樣'][l]; }, kds: function (l) { return '廚房 ×' + FX.kEff[l].toFixed(2); },
  rota: function (l) { return '排更 ×' + FX.adminMult[l] + (l >= 3 ? '＋預警' : ''); }, stock: function (l) { return '入貨行政 ×' + FX.adminMult[l]; }, acct: function (l) { return '做數 ×' + FX.adminMult[l]; },
  hyg: function (l) { return '扣分機會 ×' + FX.hygViol[l]; }, msg: function (l) { return '打斷 ' + FX.msgMin[l] + ' 分鐘／日'; }, own: function (l) { return '自家單 ×' + FX.ownMult[l]; },
  crm: function (l) { return '救返熟客 ' + Math.round(FX.crmSave[l] * 100) + '%'; }, soc: function (l) { return '後生過路 +' + Math.round(FX.socWalk[l] * SOC_REACH.stu * 100) + '%'; }, svc: function (l) { return ['冇', '雙語餐牌', '＋取號叫位', '＋推介加配'][l]; }, price: function (l) { return '淡時客 +' + Math.round(FX.priceOff[l] * 100) + '%'; },
  corp: function (l) { return '到會 ' + FX.corpOrders[l] + ' 單／週'; }, waste: function (l) { return '損耗 ' + (FX.waste[l] * 100).toFixed(1) + '%'; }, buy: function (l) { return '入貨價 ×' + FX.buy[l]; },
  power: function (l) { return '水電 ×' + FX.power[l]; }, train: function (l) { return '新人 ' + FX.trainWeeks[l] + ' 週上手'; }
};
/* 對客人嘅效果（每個崗位每級） */
var CUST_FX = {
  ord: ['等落單', '少少快啲', '掃碼唔使等伙記；長者照舊叫人', '長者講一句就得；記得老樣'], kds: ['出餐等候', '出餐快少少', '未落鑊嘅同款一齊炒，午市快啲', '講得出幾耐有得食；偶然認錯要重炒'],
  msg: ['電話成日冇人聽', '營業時間自動覆', '訊息即覆、負評有草稿', '電話都有 AI 接'], own: ['打電話叫外賣', 'WhatsApp 睇餐牌', 'WhatsApp 即落單即俾錢', '熟客講老樣就得'],
  crm: ['熟客走咗先知', '報電話就儲到印', '少咗嚟會亮黃燈', '按你口味送優惠，唔會亂傳'], soc: ['冇人知你', '偶然有帖', '每日餐牌圖', '短片＋小紅書版'], svc: ['遊客睇唔明餐牌；要企喺門口等位', '有普通話英文餐牌，術語有圖', '取號之後去行吓，到位 WhatsApp 叫', '樓面記得你少甜走蔥；趕時間就唔推銷'],
  price: ['下午茶固定', '固定下午茶餐', '淡時優惠', '落雨外賣優惠'], hyg: ['紙本紀錄', '電子紀錄', '雪櫃壞即知', '分到冇閂門定壞機，即刻叫人整']
};
function lvPips(l) { return '<span class="pips">' + [1, 2, 3].map(function (i) { return '<i class="' + (i <= l ? 'on' : '') + '"></i>'; }).join('') + '</span>'; }
function pendOf(s, id) { return s.pending.filter(function (p) { return p.id === id; })[0]; }
defPanel('ai', {
  title: 'AI 部署', wide: true, subs: [['over', '總覽'], ['time', '節省時間'], ['earn', '增加收入'], ['cut', '慳成本'], ['adv', 'AI 試算'], ['day', 'AI 嘅一日'], ['bill', 'AI 帳單']],
  badge: function () { var n = G.s.pending.length; return n ? n + ' 個部署中' : ''; },
  render: function (sub) {
    var s = G.s;
    if (sub === 'over') {
      var hwOn = PANEL.aiOver === 'hw', tog = '<div class="chips ovtog"><button class="chip' + (hwOn ? '' : ' on') + '" data-act="aiOver" data-v="up">升級一覽</button><button class="chip' + (hwOn ? ' on' : '') + '" data-act="aiOver" data-v="hw">硬件配合：每項要加乜</button>';
      if (hwOn) return tog + '</div>' + lvLegend() + hwHTML(s);
      var fee = 0; DEPTS.forEach(function (d) { var l = lvOf(s, d.id); if (l) fee += d.levels[l - 1].fee; });
      return tog + '<p class="ovhead" title="撳崗位名睇 L1／L2／L3 並排比較；可以直接跳級，建置費＝中間幾級加埋，每跳一級多一週部署">現金 <b>' + $m(cashNow('me')) + '</b>・用緊 <b>' + DEPTS.filter(function (d) { return lvOf(s, d.id); }).length + '／' + DEPTS.length + '</b> 個崗位・AI 月費 <b>' + $m(fee * (s.aiFeeMult || 1)) + '</b>・部署中 <b>' + s.pending.length + '</b></p></div><p class="fine ovleg">L1 數位化（多數茶記已有）・L2 自動化（跟規則行）・L3 Agentic（AI 自己決定下一步）</p>' +
        '<div class="ovgrid">' + [['time'], ['earn', 'cut']].map(function (col) { return '<div class="ovcol">' + col.map(function (k) {
          return '<div class="card grp"><div class="row"><b>' + KIND_NAME[k] + '</b><span class="fine">' + grpLine(k) + '</span></div>' +
            DEPTS.filter(function (d) { return d.kind === k; }).map(function (d) { return overRow(s, d); }).join('') + '</div>';
        }).join('') + '</div>'; }).join('') + '</div>';
    }
    if (sub === 'time' || sub === 'earn' || sub === 'cut') {
      var list = DEPTS.filter(function (d) { return d.kind === sub; });
      var foc = PANEL.aiFocus && DEPT[PANEL.aiFocus] && DEPT[PANEL.aiFocus].kind === sub ? PANEL.aiFocus : list[0].id;
      return '<div class="chips">' + list.map(function (d) { return '<button class="chip' + (d.id === foc ? ' on' : '') + '" data-act="aiFocus" data-v="' + d.id + '">' + d.seal + ' ' + d.name + ' ' + (lvOf(s, d.id) ? 'L' + lvOf(s, d.id) : '') + '</button>'; }).join('') + '</div>' + roleHTML(s, DEPT[foc]);
    }
    if (sub === 'adv') return advHTML();
    if (sub === 'day') return aiDayHTML();
    if (sub === 'bill') return billHTML();
    return '';
  }
});
/* 三級定義 */
function lvLegend() {
  return '<div class="lvleg">' + [1, 2, 3].map(function (i) { return '<div><b>L' + i + ' ' + LV_INFO[i].name + '</b><span>' + h(LV_INFO[i].text) + '</span></div>'; }).join('') + '</div>';
}
function hwLine(L) { return L.hw.length ? L.hw.map(function (x) { return x[0] + (x[1] > 1 ? ' ×' + x[1] : ''); }).join('、') : '唔使（' + L.hwNote + '）'; }
/* 總覽：每個崗位每一級要新增咩硬件、幾錢、點解要 */
function hwHTML(s) {
  return '<div class="card hwt"><b>硬件配合：每個項目要加啲乜</b><p class="fine">硬件錢已經包喺建置費入面，跳級就要將中間幾級嘅硬件一齊買。價錢係示範估算，未計送貨同保養。「空間 › 智能設備」嗰幾件係另外買，唔會抵扣。</p>' +
    ['time', 'earn', 'cut'].map(function (k) {
      return '<h4>' + KIND_NAME[k] + '</h4>' + DEPTS.filter(function (d) { return d.kind === k; }).map(function (d) {
        var l = lvOf(s, d.id);
        return '<div class="hwr"><button class="lnk" data-act="aiOpen" data-v="' + d.id + '"><b>' + d.seal + '</b> ' + d.name + '</button>' + d.levels.map(function (L, i) {
          var c = hwCost(L);
          return '<div class="hwc' + (i < l ? ' has' : '') + '"><span class="hwh"><b>L' + (i + 1) + ' ' + LV_INFO[i + 1].name + '</b><span class="num">' + (i < l ? '已有' : c ? $m(c) : '$0') + '</span></span>' +
            (L.hw.length ? L.hw.map(function (x) { return '<span class="hwi"><b>' + h(x[0]) + (x[1] > 1 ? ' ×' + x[1] : '') + '</b>　' + $m(x[1] * x[2]) + '<i>' + h(x[3]) + '</i></span>'; }).join('') : '<span class="hwi"><b>唔使加</b><i>' + h(L.hwNote) + '</i></span>') + '</div>';
        }).join('') + '</div>';
      }).join('');
    }).join('') + '</div>';
}
/* 出單排序：邊張單可以一齊炒 */
function mergeHTML() {
  return '<div class="card mrg"><b>同款單幾時先可以一齊炒</b><p class="fine">例：A 單、C 單、D 單都係干炒牛河。</p>' +
    [['A 單已經落鑊，C 單先到', '唔併。C 單另開一鑊，唔係就會有啲過熟、有啲未熟。'], ['C 單、D 單都未落鑊', '可以排埋一鑊，但唔可以超過嗰隻鑊嘅份數上限。'], ['D 單有特別要求（例如走蔥、少油）', '分開炒，或者由師傅決定。']].map(function (x) { return '<div class="erow"><span>' + x[0] + '</span><span>' + x[1] + '</span></div>'; }).join('') +
    '<p class="fine"><b>系統點知 A 單落咗鑊？</b></p>' +
    [1, 2, 3].map(function (i) { var L = DEPT.kds.levels[i - 1]; return '<div class="erow"><span>L' + i + ' ' + LV_INFO[i].name + '</span><span>' + ['唔知，靠師傅自己記', '師傅落鑊撳「開始」；唔記得撳就會估錯', '爐頭鏡頭自己睇；有油煙、蒸氣、撞色就會認錯，冇把握會問師傅'][i - 1] + '<br><i>硬件 ' + $m(hwCost(L)) + '・月費 ' + $m(L.fee) + '・每週重炒機會約 ' + Math.round(FX.aiErr.kds[i] * 30) + '%（冇審核 ' + Math.round(FX.aiErr.kds[i] * 100) + '%）</i></span></div>'; }).join('') + '</div>';
}
function grpLine(k) {
  var l = G.wk && G.wk.led; if (!l) return '';
  if (k === 'time') return '每週慳約 ' + Math.round(l.timeH) + ' 個鐘（唔係現金）';
  if (k === 'earn') return '本週 ' + $m(l.earn, true);
  return '本週 ' + $m(l.cut, true);
}
function overRow(s, d) {
  var l = lvOf(s, d.id), p = pendOf(s, d.id), nx = Math.min(3, l + 1);
  var st = p ? '部署 L' + p.to + '・' + Math.max(0, p.ready - s.week) + ' 週' : l ? (s.week - s.ai[d.id].since < 4 ? '磨合期' : '生效') + (s.review[d.id] ? '' : '・冇審核') : '未用';
  var prog = p ? 1 - (p.ready - s.week) / Math.max(1, deployWeeks(d.id, l, p.to)) : l / 3;
  var c = deployCost(d.id, l, nx);
  return '<div class="orow"><button class="lnk" data-act="aiOpen" data-v="' + d.id + '"><b>' + d.seal + '</b> ' + d.name + '</button>' + lvPips(l) +
    (l < 3 && !p ? '<button class="mini" data-act="aiDeploy" data-v="' + d.id + ':' + nx + '">升 L' + nx + (c ? ' · ' + $m(c) : '（免建置）') + '</button>' : '<span class="st">' + st + '</span>') +
    '<span class="eff" title="' + h(l < 3 ? FX_TEXT[d.id](l) + ' → ' + FX_TEXT[d.id](nx) : FX_TEXT[d.id](3)) + '">' + (p ? '<span class="mbar sm"><b class="y" style="width:' + Math.round(prog * 100) + '%"></b></span>' : '<i>' + st + '</i>・') + (l < 3 ? '升下一級：' + FX_SHORT[d.id](l) + ' → ' + FX_SHORT[d.id](nx) + '・硬件 ' + (hwCost(d.levels[l]) ? $m(hwCost(d.levels[l])) : '唔使加') : '最高級：' + FX_SHORT[d.id](3)) + '</span>' + '</div>';
}
function roleHTML(s, d) {
  var l = lvOf(s, d.id), p = pendOf(s, d.id);
  var stTxt = p ? '部署緊 L' + p.to + '（仲有 ' + Math.max(0, p.ready - s.week) + ' 週）' : l ? '用緊 L' + l + '：' + d.levels[l - 1].title : '未用';
  var who = s.staff.filter(function (x) { return ROLES[x.role].name === d.who || (d.who === '老闆' && x.role === 'owner'); }).map(function (x) { return x.name; }).join('、') || d.who;
  var head = '<div class="card"><div class="row"><b>' + d.seal + ' ' + d.name + '</b><span class="tag2">' + KIND_NAME[d.kind] + '</span></div><p class="fine">' + h(d.desc) + '</p>' +
    '<div class="row3"><span>狀態 <b>' + h(stTxt) + '</b></span><span>而家負責 <b>' + h(who) + '</b></span></div>' +
    '<div class="row"><label class="fine"><input type="checkbox" data-act="aiReview" data-v="' + d.id + '"' + (s.review[d.id] ? ' checked' : '') + '> 人工審核（冇審核會慳時間，但較易出錯，出錯要包底同扣體驗分）</label></div>' +
    (p ? '<button class="mini" data-act="aiCancel" data-v="' + d.id + '">取消部署（建置費唔退）</button>' : '') +
    (l > 0 && !p ? '<button class="mini" data-act="aiDeploy" data-v="' + d.id + ':' + (l - 1) + '">' + (l === 1 ? '停用' : '降到 L' + (l - 1)) + '（月費即減，效果幾週內退返）</button>' : '') + '</div>';
  var cols = '<div class="lv3">' + d.levels.map(function (L, i) {
    var lv = i + 1, cost = lv > l ? deployCost(d.id, l, lv) : 0, wks = lv > l ? deployWeeks(d.id, l, lv) : 0, cur = lv === l;
    var can = !p && lv > l && G.s.cash >= cost, why = p ? '部署緊其他級' : lv <= l ? '' : G.s.cash < cost ? '現金唔夠：要 ' + $m(cost) + '，得 ' + $m(G.s.cash) : '';
    return '<div class="lvc' + (cur ? ' cur' : '') + '"><div class="lvh"><b>L' + lv + '</b>' + '<span class="tag2">' + LV_INFO[lv].name + '</span>' + (cur ? '<span class="tag2 gold">而家</span>' : '') + '</div>' +
      '<b class="lt">' + h(L.title) + '</b><p class="fine"><b>工具：</b>' + h(L.tools) + '</p><p class="fine"><b>流程：</b>' + h(L.flow) + '</p><p class="fine"><b>人工把關：</b>' + h(L.guard) + '</p><p class="fine"><b>照住做：</b>' + h(L.steps) + '</p>' +
      '<p class="fine"><b>新增硬件：</b>' + h(hwLine(L)) + '</p><p class="fine">建置 ' + $m(L.setup) + (hwCost(L) ? '（硬件 ' + $m(hwCost(L)) + '）' : '') + '・月費 ' + $m(L.fee) + '・' + L.weeks + ' 週</p><p class="fine eff2">' + h(FX_TEXT[d.id](lv)) + '</p>' +
      (lv > l ? '<button class="btn sm' + (can ? ' pri' : '') + '" data-act="aiDeploy" data-v="' + d.id + ':' + lv + '"' + (can ? '' : ' disabled title="' + h(why) + '"') + '>用 L' + lv + ' · ' + $m(cost) + ' · ' + wks + ' 週</button>' + (why && !can ? '<p class="fine warn">' + h(why) + '</p>' : '') : '') + '</div>';
  }).join('') + '</div>';
  var cx = CUST_FX[d.id];
  var eff = '<div class="card"><b>效果比較</b>' + [0, 1, 2, 3].map(function (i) { return '<div class="erow' + (i === l ? ' cur' : '') + '"><span>' + (i ? 'L' + i : '冇 AI') + '</span><span>' + h(FX_TEXT[d.id](i)) + (cx ? '<br><i>客人：' + h(cx[i]) + '</i>' : '') + '</span></div>'; }).join('') + beforeAfter(s, d) + '</div>';
  return head + cols + (d.id === 'kds' ? mergeHTML() : '') + eff;
}
/* 部署前 4 週 → 最近 4 週（實際）；唔可以全部歸因於 AI */
function beforeAfter(s, d) {
  var a = s.ai[d.id]; if (!a || a.lv === 0 || s.week - a.since < 4 || a.since < 4) return '<p class="fine">部署滿 4 週之後，會顯示「部署前 4 週 → 最近 4 週」嘅實際數字。</p>';
  var H = s.hist, bef = H.slice(Math.max(0, a.since - 4), a.since), aft = H.slice(-4);
  var av = function (A, f) { return A.reduce(function (x, y) { return x + f(y); }, 0) / Math.max(1, A.length); };
  var rows = [['每日客', function (x) { return x.cust / 7; }, 0], ['走客率 %', function (x) { return x.lost / x.demand * 100; }, 1], ['平均等位（分鐘）', function (x) { return x.wait; }, 1], ['體驗分', function (x) { return x.exp; }, 0], ['老闆每週工時', function (x) { return x.ownerH; }, 0]];
  return '<p class="fine"><b>部署前 4 週 → 最近 4 週（實際）</b></p>' + rows.map(function (r) { return '<div class="erow"><span>' + r[0] + '</span><span class="num">' + av(bef, r[1]).toFixed(r[2]) + ' → ' + av(aft, r[1]).toFixed(r[2]) + '</span></div>'; }).join('') + '<p class="fine">呢啲變化唔可以全部歸因於 AI：同期仲有季節、對手、員工變動。</p>';
}
ACT.aiOpen = function (b) { var d = DEPT[b.dataset.v]; PANEL.aiFocus = d.id; openPanel('ai', d.kind); };
ACT.aiOver = function (b) { PANEL.aiOver = b.dataset.v; renderPanel(true); };
ACT.aiFocus = function (b) { PANEL.aiFocus = b.dataset.v; renderPanel(true); };
ACT.aiReview = function (b) { var id = b.dataset.v; G.s.review[id] = !G.s.review[id]; logMsg('AI', DEPT[id].name + (G.s.review[id] ? ' 開咗人工審核' : ' 關咗人工審核（慳時間，但較易出錯）'), 'ai'); renderPanel(true); };
ACT.aiCancel = function (b) { cancelDeploy(G.s, b.dataset.v); logMsg('AI', '取消部署：' + DEPT[b.dataset.v].name + '（建置費唔退）', 'ai'); renderPanel(true); };
ACT.aiDeploy = function (b) {
  var v = b.dataset.v.split(':'), id = v[0], to = +v[1], s = G.s, from = lvOf(s, id);
  if (to > from) { aiConfirm(id, from, to); return; }
  doDeploy(id, to);
};
function doDeploy(id, to) {
  var s = G.s, from = lvOf(s, id), res = deployAI(s, id, to);
  if (!res.ok) { toast(res.why, 'bad'); sfx('err'); return; }
  if (to > from) { logMsg('AI', '開始部署 ' + DEPT[id].name + ' L' + to + '：建置費 ' + $m(res.cost) + '，' + res.weeks + ' 週後上線（頭 4 週係磨合期）', 'ai', true); sfx('cash'); s.aiNew = { id: id, lv: to, week: s.week + res.weeks }; }
  else { logMsg('AI', DEPT[id].name + (to === 0 ? ' 停用' : ' 降到 L' + to) + '：月費即刻減，效果幾週內退返；建置費唔退', 'ai', true); }
  staffReactAI(id, to, from);
  renderPanel(true); renderHUD();
}
/* 部署前提醒後果：錢、值唔值（試算）、員工、客人、風險、要人做咩 */
var AI_HIT = { ord: ['floor', 'cashier', 'captain'], kds: ['cook'], msg: ['cashier'], rota: ['captain'], svc: ['floor', 'captain'], own: ['cashier'], stock: [], train: [] };
var AI_RISK = {
  ord: '長者唔肯掃碼：要揀「後生客掃碼、長者照人手」；午市嘈，語音會聽錯，冇人覆錯得多過人手', kds: '已經落鑊嘅單唔可以再併。L2 靠師傅撳「開始」，唔記得撳就會估錯；L3 鏡頭有油煙蒸氣會認錯，要重炒。成本同出錯都高過 L2', rota: '排錯法定假日補假會被投訴；放假時間成日被 AI 搵返工，員工會反感',
  stock: 'L3 自動落貨冇人批，可能一次落多咗貨', acct: '帳目要會計師年結覆核', hyg: '感應器只係提醒，清潔同搬貨仍然要人做', msg: '負評回覆要人批，唔係會越回越嬲',
  own: '要有人宣傳先有單；冇付款嘅單要人覆', crm: '熟客資料要客人同意；有人會問「點解你有我電話」', soc: '餐牌圖價錢出錯要照價賣', svc: '推介太多客會嫌煩；長者唔好推',
  price: '減得太多熟客會等優惠先嚟；價錢改得密，客會覺得唔公道', corp: '大單交唔切會失信', waste: '預製量要師傅睇過；鏡頭會認錯撈埋一齊嘅廚餘', buy: '轉平價供應商要試貨', power: '雪櫃唔可以關；爐火一定要人開人熄', train: '有請新人先有用'
};
function aiTrial(id, from, to) {
  var s = G.s, base = cloneJ(s); base.cf = false; base.log = []; base.hist = base.hist.slice(-4);
  function run(st, n) { var x = cloneJ(st), p0 = 0; for (var i = 0; i < n; i++) p0 += shopStep(x).profit; return p0; }
  var t = cloneJ(base); t.cash = 1e9; deployAI(t, id, to); if (id === 'ord' && to >= 2 && t.qr === 'manual') t.qr = 'mixed';
  var setup = deployCost(id, from, to);
  return { d12: run(t, 12) - run(base, 12) - setup, d26: run(t, 26) - run(base, 26) - setup };
}
function aiConfirm(id, from, to) {
  var s = G.s, d = DEPT[id], Lv = d.levels[to - 1], cost = deployCost(id, from, to), wks = deployWeeks(id, from, to);
  var feeNow = from ? d.levels[from - 1].fee : 0, tr = aiTrial(id, from, to);
  var hit = (AI_HIT[id] || []), ppl = s.staff.filter(function (p) { return hit.indexOf(p.role) >= 0; });
  var worry = ppl.filter(function (p) { return p.trait && p.trait.indexOf('怕 AI') >= 0; }).map(function (p) { return p.name; });
  var like = ppl.filter(function (p) { return p.trait && /識 WhatsApp|大學生|想學嘢/.test(p.trait.join('')); }).map(function (p) { return p.name; });
  var old = ppl.filter(function (p) { return p.trait && /唔識電腦|想退休/.test(p.trait.join('')); }).map(function (p) { return p.name; });
  var err = FX.aiErr[id] ? FX.aiErr[id][to] : 0;
  var bad = tr.d26 < 0, hwNew = d.levels.slice(from, to), hwAll = hwNew.reduce(function (a, L) { return a + hwCost(L); }, 0);
  var html = '<p class="story">' + h(d.name) + ' L' + to + '：' + h(Lv.title) + '</p>' +
    '<div class="chs"><div class="ch"><b>錢</b><span>建置 ' + $m(cost) + (hwAll ? '（硬件 ' + $m(hwAll) + '）' : '') + '・月費 ' + $m(feeNow) + ' → ' + $m(Lv.fee) + '・' + wks + ' 週後上線；頭 4 週磨合期，效果由一半慢慢升</span></div>' +
    '<div class="ch' + (bad ? ' badc' : '') + '"><b>值唔值（用你間舖而家嘅狀態試算，已扣建置費）</b><span class="' + (tr.d12 < 0 ? 'con' : 'pro') + '">12 週：' + $m(tr.d12, true) + '</span><span class="' + (tr.d26 < 0 ? 'con' : 'pro') + '">26 週：' + $m(tr.d26, true) + '</span>' + (bad ? '<span class="con">按你而家嘅規模，呢級未必抵；可以先上低一級，或者等生意多啲先升。</span>' : '') + '</div>' +
    '<div class="ch"><b>要加嘅硬件</b><span>' + h(hwAll ? hwNew.filter(function (L) { return L.hw.length; }).map(hwLine).join('、') : '唔使加') + '</span></div>' +
    '<div class="ch"><b>員工</b><span>' + (ppl.length ? '受影響：' + h(ppl.map(function (p) { return p.name; }).join('、')) : '冇人工作直接被取代') + '</span>' + (worry.length ? '<span class="con">' + h(worry.join('、')) + ' 怕 AI：士氣會跌，可能問你「係咪要炒人」</span>' : '') + (old.length ? '<span class="con">' + h(old.join('、')) + ' 未必識用：要安排教</span>' : '') + (like.length ? '<span class="pro">' + h(like.join('、')) + ' 鍾意新嘢，可以教其他人</span>' : '') + '</div>' +
    '<div class="ch"><b>客人</b><span>' + h((CUST_FX[id] || [])[to] || d.effect) + '</span></div>' +
    '<div class="ch"><b>風險同要人做嘅嘢</b><span>' + h(AI_RISK[id] || '') + '</span><span>人工把關：' + h(Lv.guard) + '</span>' + (err ? '<span class="con">冇人工審核：每週約 ' + Math.round(err * 100) + '% 機會出錯（有審核約 ' + Math.round(err * 30) + '%），每次賠約 ' + $m(FX.aiErrCost[id]) + '</span>' : '') + '</div></div>';
  showModal({ title: '部署前睇清楚', html: html, auto: function () { doDeploy(id, to); },
    buttons: [{ label: '確定部署', primary: !bad, fn: function () { doDeploy(id, to); } }, { label: bad ? '唔部署住' : '再諗下', primary: bad }] });
}
/* 員工對 AI 嘅反應 */
function staffReactAI(id, to, from) {
  if (to <= from) return;
  var s = G.s, hit = AI_HIT[id];
  if (!hit) return;
  s.staff.forEach(function (p) {
    if (hit.indexOf(p.role) < 0) return;
    if (p.trait && p.trait.indexOf('怕 AI') >= 0) { p.morale = Math.max(0, p.morale - 12); logMsg('員工', p.name + '：「用咗 AI，係咪遲早唔使我哋？」（士氣跌）', 'staff', true); }
    else if (p.trait && (p.trait.indexOf('識 WhatsApp') >= 0 || p.trait.indexOf('大學生') >= 0 || p.trait.indexOf('想學嘢') >= 0)) { p.morale = Math.min(100, p.morale + 6); logMsg('員工', p.name + '：「呢個幾好用，我可以教其他人。」', 'staff'); }
  });
}
/* ── 顧問：每個崗位每一級試行 12 週同 26 週 ── */
var ADV = { week: -1, rows: null };
function advHTML() {
  var s = G.s;
  if (ADV.week !== s.week || !ADV.rows) return '<div class="card"><b>AI 試算</b><p class="fine">用你而家間舖嘅狀態，每個崗位每一級試行 12 週同 26 週（其他唔變），比較多賺定多蝕。要計大約一兩秒。</p><button class="btn pri" data-act="advRun">幫我計</button></div>';
  var best12 = null, best26 = null;
  ADV.rows.forEach(function (r) { if (!best12 || r.d12 > best12.d12) best12 = r; if (!best26 || r.d26 > best26.d26) best26 = r; });
  var top = '<div class="stats2"><div class="card hi"><b>短期最抵（12 週）</b><p>' + DEPT[best12.id].name + ' L' + best12.lv + '：<span class="' + (best12.d12 > 0 ? 'gainT' : best12.d12 < 0 ? 'neg' : '') + '">' + $m(best12.d12, true) + '</span></p><button class="btn sm pri" data-act="aiDeploy" data-v="' + best12.id + ':' + best12.lv + '">部署</button></div><div class="card hi"><b>長遠最抵（26 週）</b><p>' + DEPT[best26.id].name + ' L' + best26.lv + '：<span class="' + (best26.d26 > 0 ? 'gainT' : best26.d26 < 0 ? 'neg' : '') + '">' + $m(best26.d26, true) + '</span></p><button class="btn sm pri" data-act="aiDeploy" data-v="' + best26.id + ':' + best26.lv + '">部署</button></div></div>';
  return top + ['time', 'earn', 'cut'].map(function (k) {
    return '<div class="card"><b>' + KIND_NAME[k] + '</b>' + DEPTS.filter(function (d) { return d.kind === k; }).map(function (d) {
      var rs = ADV.rows.filter(function (r) { return r.id === d.id; });
      if (!rs.length) return '<div class="arow"><span>' + d.seal + ' ' + d.name + '</span><span class="fine">已到最高級</span></div>';
      return '<div class="arow"><span>' + d.seal + ' ' + d.name + '</span>' + rs.map(function (r) { return '<span class="ac"><b>L' + r.lv + '</b><i class="' + (r.d12 < 0 ? 'neg' : r.d12 > 0 ? 'gain' : '') + '">12 週 ' + kmoney(r.d12) + '</i><i class="' + (r.d26 < 0 ? 'neg' : r.d26 > 0 ? 'gain' : '') + '">26 週 ' + kmoney(r.d26) + '</i><i>省 ' + Math.round(r.h) + ' 鐘／週</i><button class="mini" data-act="aiDeploy" data-v="' + r.id + ':' + r.lv + '">部署</button></span>'; }).join('') + '</div>';
    }).join('') + '</div>';
  }).join('') + '<p class="fine">試行已計建置費、月費、磨合期同出錯；冇計員工對 AI 嘅反應。慳出嚟嘅鐘唔係現金，除非你用嚟多做生意或者減少加班。</p>';
}
ACT.advRun = function () {
  var s = G.s, base = cloneJ(s); base.cf = false; base.log = []; base.hist = base.hist.slice(-4);
  function run(st, n) { var x = cloneJ(st), p0 = 0; for (var i = 0; i < n; i++) { p0 += shopStep(x).profit; } for (var m in x.months) {} return { p: p0 + 0, x: x }; }
  function adminH(x) { var h = x.hist.slice(-4); return h.reduce(function (a, y) { return a + y.adminH + (y.needMin.F + y.needMin.K) / 60; }, 0) / Math.max(1, h.length); }
  var b12 = run(base, 12), b26 = run(base, 26), rows = [];
  DEPTS.forEach(function (d) {
    var l = lvOf(s, d.id); if (pendOf(s, d.id)) return;
    for (var lv = l + 1; lv <= 3; lv++) {
      var t = cloneJ(base); t.cash = 1e9; deployAI(t, d.id, lv); var setup = deployCost(d.id, l, lv);
      if (d.id === 'ord' && lv >= 2 && t.qr === 'manual') t.qr = 'mixed';
      var r12 = run(t, 12), r26 = run(t, 26);
      rows.push({ id: d.id, lv: lv, d12: r12.p - b12.p - setup, d26: r26.p - b26.p - setup, h: Math.max(0, adminH(b26.x) - adminH(r26.x)) });
    }
  });
  ADV.week = s.week; ADV.rows = rows; renderPanel(true);
};
/* ── AI 嘅一日：逐條列 AI 今日做咗乜（有時間） ── */
function aiDayHTML() {
  var s = G.s, rec = today(), L = {}; DEPTS.forEach(function (d) { L[d.id] = lvOf(s, d.id); });
  if (!rec.open) return '<p class="fine">今日冇開舖。</p>';
  var o = s.shop.open, items = [], R = function (n) { return makeRng(rec.day * 17 + n)(); };
  var bf = rec.slot.bf, lu = rec.slot.lu;
  if (L.stock >= 2) items.push([o.from * 60 - 50, '貨', 'L' + L.stock, '按天氣同日子預測今日用量（午市 ' + Math.round(lu ? lu.d : 0) + ' 位），出入貨單：凍檸茶檸檬 +' + Math.round(R(1) * 15 + 5) + '%', L.stock >= 3 ? '供應商已回覆；大單仍要老闆批' : '老闆改咗兩項先發出']);
  if (L.hyg >= 2) items.push([o.from * 60 - 20, '衛', 'L' + L.hyg, '開舖前檢查雪櫃溫度：全部正常（2–4°C）', '清潔仍然要人做']);
  if (L.rota >= 2) items.push([o.from * 60 - 10, '排', 'L' + L.rota, '今日返工 ' + rec.on.length + ' 人；' + (rec.on.length < s.staff.length ? (s.staff.length - rec.on.length) + ' 人休息或者補假，' : '') + '午市人手已按人流排好', '老闆批']);
  if (L.ord >= 2 && bf) items.push([o.from * 60 + 45, '落', 'L' + L.ord, '早餐 QR 落單 ' + Math.round(bf.s * 0.35) + ' 張；「同上次一樣」' + Math.round(R(2) * 3 + 1) + ' 張轉人覆', '長者照舊叫伙記落單']);
  if (L.msg >= 2) items.push([10.5 * 60, '覆', 'L' + L.msg, '覆咗 ' + Math.round(R(3) * 12 + 6) + ' 個訊息（訂位、營業時間、外賣）', '一個負評出咗草稿，等老闆批']);
  if (L.own >= 2 && lu) items.push([11.8 * 60, '外', 'L' + L.own, '自家 WhatsApp 外賣收咗 ' + Math.round(lu.own) + ' 單，全部已俾錢', '冇付款嗰張轉人手覆']);
  if (L.kds >= 2 && lu) items.push([12.6 * 60, '廚', 'L' + L.kds, '午市 ' + Math.round(lu.s) + ' 張單按爐頭排次序，未落鑊嘅同款併咗 ' + Math.round(lu.s * 0.06) + ' 次', L.kds >= 3 ? '鏡頭有 ' + Math.round(R(8) * 2 + 1) + ' 次睇唔清，問咗師傅' : '師傅拖咗兩張急單上前；已落鑊嘅單冇郁']);
  if (L.ord >= 3 && lu) items.push([12.9 * 60, '落', 'L3', '語音落單 ' + Math.round(lu.s * 0.4) + ' 張；有 ' + Math.round(R(4) * 2 + 1) + ' 張讀返確認時改咗', '樓面撳確認先出單']);
  if (L.price >= 2) items.push([14.6 * 60, '價', 'L' + L.price, '下午茶淡，推咗「凍飲 +$2」優惠', '老闆設咗最低價']);
  if (L.crm >= 2) items.push([15.2 * 60, '會', 'L' + L.crm, '有 ' + Math.round(R(5) * 4 + 1) + ' 位熟客兩星期冇嚟，亮咗黃燈', L.crm >= 3 ? '已自動送優惠（有上限）' : '老闆決定送唔送優惠']);
  if (L.soc >= 2) items.push([16 * 60, '影', 'L' + L.soc, '出咗明日餐牌圖同文案', '價錢要人覆，出錯要照價賣']);
  if (L.waste >= 2) items.push([o.to * 60 - 30, '損', 'L' + L.waste, '建議明日叉燒少備 ' + Math.round(R(6) * 2 + 1) + ' 斤', '師傅可以改']);
  if (L.acct >= 2) items.push([o.to * 60 + 20, '數', 'L' + L.acct, '日結：對咗平台結算、八達通同現金，差額 $' + Math.round(R(7) * 30), '異常老闆睇']);
  if (L.corp >= 1 && bf && bf.corp) items.push([7.5 * 60, '到', 'L' + L.corp, '寫字樓早餐到會 ' + bf.corp.toFixed(1) + ' 單', '大單老闆覆']);
  items.sort(function (a, b) { return a[0] - b[0]; });
  if (!items.length) return '<div class="card"><b>今日冇 AI 做嘢</b><p class="fine">未部署任何 L2 或以上嘅崗位。去「總覽」揀一個試吓。</p></div>';
  return '<p class="fine">' + h(isoOf(rec.day)) + '：AI 做咗 ' + items.length + ' 件事。右邊係人工把關。</p><ul class="aiday">' + items.map(function (x) { return '<li><span class="num at">' + hhmm(x[0]) + '</span><b class="seal">' + x[1] + '</b><span class="tx">' + h(x[3]) + '<i>' + x[2] + '・' + h(x[4]) + '</i></span></li>'; }).join('') + '</ul>';
}
/* ── AI 帳單（本週） ── */
function billHTML() {
  var l = G.wk && G.wk.led; if (!l) return '<p class="fine">未有帳單。</p>';
  var H = G.s.hist.filter(function (x) { return x.led; }).slice(-4), av = function (f) { return H.reduce(function (a, x) { return a + f(x.led); }, 0) / Math.max(1, H.length); };
  return '<p class="fine">每一組係「同一週、同一班客，冇咗呢組 AI 會點」嘅差別。</p>' +
    '<div class="card"><div class="row"><b>節省時間</b><b class="num">每週 ' + Math.round(l.timeH) + ' 個鐘</b></div><p class="fine">折合人工約 ' + $m(l.timeVal) + '（<b>慳出嚟嘅鐘唔係現金</b>）；變成現金嘅部分 ' + $m(l.timeCash, true) + '（做得切多咗客、少咗加班）。</p></div>' +
    '<div class="card"><div class="row"><b>增加收入</b><b class="num">' + $m(l.earn, true) + '</b></div><p class="fine">自家外賣、熟客會員、社交媒體、時段定價、到會；已扣食材。</p></div>' +
    '<div class="card"><div class="row"><b>慳成本</b><b class="num">' + $m(l.cut, true) + '</b></div><p class="fine">損耗、入貨格價、水電煤、新人上手。</p></div>' +
    '<div class="card">' + kv([['AI 月費', -l.fee], ['建置費攤分（一年）', -l.setup], ['AI 出錯損失', -l.err]]) + '<div class="row big"><b>淨效益（本週）</b><b class="num' + (l.net < 0 ? ' neg' : '') + '">' + $m(l.net, true) + '</b></div><div class="row"><span class="fine">近 4 週平均</span><b class="num">' + $m(av(function (x) { return x.net; }), true) + '</b></div></div>' +
    '<p class="fine">三組加埋唔一定等於淨效益（各組互相影響）。淨效益＝同一週冇任何 AI 嘅盈虧差，再減建置費攤分。</p>';
}
