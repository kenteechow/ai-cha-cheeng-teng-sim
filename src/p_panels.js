/* p_panels.js — 生意、員工、財務、日誌、報告面板。窄面板唔用三欄表：用頂部數字格加卡片。 */
function stat(k, v, d, cls) { return '<div class="st ' + (cls || '') + '"><span class="k">' + k + '</span><span class="v num">' + v + '</span>' + (d ? '<span class="d">' + d + '</span>' : '') + '</div>'; }
function bar(p, cls) { return '<span class="mbar"><b class="' + (cls || '') + '" style="width:' + clamp(p * 100, 0, 100) + '%"></b></span>'; }
function uCls(u) { return u >= 1 ? 'r' : u >= 0.8 ? 'y' : 'g'; }

/* 今日每個鐘：結賬、客數、人均、翻枱率（同收銀位每個鐘彈嗰個一樣） */
function hourTable() {
  var H = G.view === 'ctl' ? [] : (G.hrLog || []); if (!H.length) return '<div class="card"><b>每個鐘</b><p class="fine">開舖滿一個鐘先有：結賬、客數、人均消費、翻枱率。</p></div>';
  var T = { rev: 0, cust: 0, dine: 0, hrs: 0 };
  var rows = H.map(function (x) { T.rev += x.rev; T.cust += x.cust; T.dine += x.dine; T.hrs += (x.t - x.f) / 60;
    return '<tr><td>' + hhmm(x.f) + '–' + hhmm(x.t) + '</td><td>$' + Math.round(x.rev).toLocaleString() + '</td><td>' + Math.round(x.cust) + '</td><td>$' + (x.cust > 0.5 ? Math.round(x.rev / x.cust) : 0) + '</td><td>' + x.turn.toFixed(1) + '</td></tr>'; }).reverse().join('');
  var seats = G.s.shop.seats, tAll = T.dine / Math.max(1, seats) / Math.max(1 / 60, T.hrs);
  return '<div class="card"><b>每個鐘（座位 ' + seats + ' 個）</b><table class="t"><thead><tr><th>時間</th><th>結賬</th><th>客</th><th>人均</th><th>翻枱</th></tr></thead><tbody>' + rows +
    '<tr class="sum"><td>今日到而家</td><td>$' + Math.round(T.rev).toLocaleString() + '</td><td>' + Math.round(T.cust) + '</td><td>$' + (T.cust > 0.5 ? Math.round(T.rev / T.cust) : 0) + '</td><td>' + tAll.toFixed(1) + '</td></tr></tbody></table>' +
    '<p class="fine">人均＝結賬 ÷ 客（包外賣）；翻枱＝堂食客 ÷ 座位，每個鐘計。座位同擺位去「空間 › 座位同擺位」改。</p></div>';
}

/* 回本比較：用你間舖而家嘅狀態試行 12 週（每週計一次） */
var PB = { week: -1, rows: null };
function payHTML() {
  var s = G.s;
  if (PB.week !== s.week || PB.op !== s.op || !PB.rows) { PB.rows = paybackRun(s, 12); PB.week = s.week; PB.op = s.op; }
  var go = { AI: 'ai', '裝修': 'space', '人手': 'staff', '設備': 'space' }, sub = { AI: 'over', '裝修': 'kitchen', '人手': 'hire', '設備': 'smart' };
  var mx = Math.max.apply(null, PB.rows.map(function (x) { return Math.abs(x.net); }).concat([1]));
  var rows = PB.rows.map(function (x) {
    var w = Math.min(50, Math.abs(x.net) / mx * 50);
    return '<div class="pbr"><div><span class="pbn"><b>' + h(x.name) + '</b><em class="pbg">' + x.grp + '</em></span><span class="fine">' + h(x.note) + '；' + (x.cost ? '建置 ' + $m(x.cost) : '冇建置費') + '，每週 ' + $m(x.gain, true) + (Math.abs(x.lostDiff) >= 1 ? '，走客每週 ' + (x.lostDiff > 0 ? '+' : '−') + Math.abs(Math.round(x.lostDiff)) + ' 位' : '') + '</span></div>' +
      '<div class="pbv"><b class="' + (x.payback == null ? 'bad' : '') + '">' + (x.payback == null ? '唔回本' : x.cost ? Math.ceil(x.payback) + ' 週回本' : '每週 ' + $m(x.gain, true)) + '</b>' +
      '<span class="pbbar"><i class="' + (x.net < 0 ? 'neg' : 'pos') + '" style="' + (x.net < 0 ? 'right:50%' : 'left:50%') + ';width:' + w.toFixed(1) + '%"></i></span><span class="fine">12 週淨 ' + $m(x.net, true) + '</span></div>' +
      '<button class="btn sm" data-act="pbGo" data-v="' + go[x.grp] + ':' + sub[x.grp] + '">去做</button></div>';
  }).join('');
  return '<p class="fine">用你間舖而家嘅狀態，逐個做法試行 12 週（同一組客流），同「乜都唔做」比較。已扣月費、人工、電費；AI 要幾週上線同磨合，所以頭幾週效果細。按 12 週淨賺排；數字係示範估算。</p>' +
    '<div class="card">' + rows + '</div><p class="fine">每個星期一重新計。邊樣最抵要睇間舖卡喺邊度：生意多但做唔切，人手同 AI 落單有用；人流唔夠，裝修同宣傳先有用。</p>';
}
ACT.pbGo = function (b) { var v = b.dataset.v.split(':'); openPanel(v[0], v[1]); };

/* ── 生意 ── */
defPanel('biz', {
  title: '生意', subs: [['today', '今日'], ['week', '本週'], ['seg', '客群'], ['regs', '熟客'], ['take', '外賣'], ['flow', '收入線']],
  render: function (sub) {
    if (sub === 'regs') return regsHTML();
    var s = stShop(), r = G.view === 'ctl' ? G.cwk : G.wk, rec = recNow();
    if (sub === 'today') {
      if (!rec.open) return '<div class="card"><b>今日冇開舖</b><p class="fine">' + h(rec.why || '休息日') + '</p></div>';
      var so = todaySoFar(rec, G.t);
      return '<div class="stats">' + stat('今日客（到而家）', Math.round(so.cust)) + stat('走客', Math.round(so.lost), '', so.lost > 5 ? 'warn' : '') + stat('今日預計營業額', $m(rec.rev)) + '</div>' +
        hourTable() +
        SLOTS.map(function (S) {
          var sl = rec.slot[S.id]; if (!sl) return '';
          var now = G.t / 60 >= sl.from && G.t / 60 < sl.to;
          return '<div class="card' + (now ? ' hi' : '') + '"><div class="row"><b>' + S.name + '</b><span class="fine">' + hhmm(sl.from * 60) + '–' + hhmm(sl.to * 60) + (now ? '　而家' : '') + '</span></div>' +
            '<div class="row3"><span>想嚟 <b class="num">' + Math.round(sl.d) + '</b></span><span>坐低 <b class="num">' + Math.round(sl.s) + '</b></span><span>走咗 <b class="num">' + Math.round(sl.d - sl.s) + '</b></span><span>外賣 <b class="num">' + Math.round(sl.plat + sl.own) + '</b></span></div>' +
            '<div class="row"><span class="fine">繁忙度</span>' + bar(sl.u / 1.4, uCls(sl.u)) + '<span class="num">' + Math.round(sl.u * 100) + '%</span></div>' +
            (sl.u >= 0.9 ? '<p class="fine">最塞：<b>' + TASK_NAME[sl.bt] + '</b>' + bottleTip(sl.bt) + '</p>' : '') + '</div>';
        }).join('');
    }
    if (sub === 'week') {
      return '<div class="stats">' + stat('本週營業額', $m(r.rev)) + stat('本週盈虧', $m(r.profit, true), '', r.profit < 0 ? 'bad' : '') + stat('客人', Math.round(r.cust)) + '</div>' +
        '<div class="card"><b>本週收支</b>' + kv([['營業額', r.rev], ['食材（含損耗）', -r.food], ['人工', -r.wage], ['強積金', -r.mpf], ['舖租', -r.rent], ['水電煤', -r.util], ['雜項', -r.misc], ['平台佣金', -r.plat], ['外賣包裝', -r.pack], ['AI 月費', -r.aifee], ['AI 出錯', -r.aierr]]) + '</div>' +
        '<div class="card"><b>體驗同口碑</b><div class="row"><span>體驗分</span>' + bar(r.exp / 100, r.exp < 55 ? 'r' : r.exp < 65 ? 'y' : 'g') + '<span class="num">' + r.exp.toFixed(0) + '</span></div><div class="row"><span>平均等位</span><b class="num">' + r.wait.toFixed(1) + ' 分鐘</b></div><div class="row"><span>落錯單</span><b class="num">' + Math.round(r.errs) + ' 張</b></div><p class="fine">等候、走客、落錯單、出品、衛生、AI 答錯都會扣分；體驗分影響口碑同熟客會唔會走。</p></div>';
    }
    if (sub === 'seg') {
      var tot0 = 0, tot1 = 0; for (var k in s.regs0) { tot0 += s.regs0[k]; tot1 += s.regs[k]; }
      return '<div class="stats">' + stat('熟客', Math.round(tot1) + ' 位') + stat('開局', Math.round(tot0) + ' 位') + stat('留存', Math.round(tot1 / tot0 * 100) + '%', '', tot1 / tot0 < goalKeep(OPENING[G.s.op].goal, G.s.dig) ? 'warn' : '') + '</div>' +
        segCards(s, r) +
        '<p class="fine">熟客係模擬名單，唔係某段時間實際到店人數。「消費意欲」＝嚟嘅次數同每位使幾多，受宣傳、優惠、AI 同遊客人數影響（下星期生效）。</p>';
    }
    if (sub === 'take') {
      return '<div class="stats">' + stat('平台單', Math.round(r.platOrders)) + stat('自家單', Math.round(r.ownOrders)) + stat('平台佣金', $m(r.plat)) + '</div>' +
        '<div class="card"><b>三條外賣渠道</b><ul class="ul"><li>外賣平台送餐：多單，但每單抽約 28%（報道指 25–30%）。</li><li>平台自取：有報道指部分平台自取都抽到 2–3 成。</li><li>自家 WhatsApp／電話：唔使抽佣，但要有人覆訊息同宣傳（AI「外」「覆」可以幫）。</li></ul></div>';
    }
    if (sub === 'flow') return flowHTML(r);
    return '';
  }
});
function bottleTip(t) { return { K: '（廚房做唔切：加廚師、出單排序 AI）', B: '（水吧做唔切：加水吧或者兼職）', F: '（樓面落單同傳菜做唔切：QR／語音落單可以幫）', D: '（冇碗用：加洗碗）', S: '（坐滿：搭枱或者加位）' }[t] || ''; }
function kv(rows) { return '<div class="kv">' + rows.map(function (x) { return '<span>' + x[0] + '</span><b class="num' + (x[1] < 0 ? ' neg' : '') + '">' + $m(x[1]) + '</b>'; }).join('') + '</div>'; }
/* 每條收入線流程：綠人手、藍 AI 協助、紅卡住、灰未開始；最耗時嗰格有框 */
function flowHTML(r) {
  var s = stShop(), L = {}; DEPTS.forEach(function (d) { L[d.id] = lvOf(s, d.id); });
  var dine = r.dine, slotMax = 0; for (var k in r.slot) slotMax = Math.max(slotMax, r.slot[k].n ? r.slot[k].u / r.slot[k].n : 0);
  /* 每個鐘人工成本：本週人工＋強積金 ÷ 全店返工鐘數 */
  var hrs = s.staff.reduce(function (a, p) { return a + weekHours(p, 7 - (r.closed || 0)); }, 0) || 1;
  var perH = (r.wage + r.mpf) / hrs, fr = r.foodRate || (r.rev ? r.food / r.rev : 0.33);
  var tk = r.platOrders + r.ownOrders, platShare = tk ? r.platOrders / tk : 0;
  var revPlat = r.revTake * platShare, revOwn = r.revTake - revPlat;
  var lines = [
    { name: '堂食', rev: r.revDine, extra: 0, extraName: '', steps: [['入門搭枱', dine, '樓面', null, 0.3], ['落單', dine, '樓面', 'ord', 1.0], ['廚房出餐', dine, '廚房', 'kds', 1.4], ['水吧', dine, '水吧', null, 0.7], ['收銀', dine, '收銀', null, 0.3]] },
    { name: '外賣（平台）', rev: revPlat, extra: r.plat + r.pack * platShare, extraName: '平台佣金＋包裝', steps: [['平台收單', r.platOrders, '收銀', null, 0.2], ['廚房出餐', r.platOrders, '廚房', 'kds', 1.4], ['包裝交車手', r.platOrders, '樓面', null, 1.0]] },
    { name: '外賣（自家）', rev: revOwn, extra: r.pack * (1 - platShare), extraName: '包裝', steps: [['覆訊息收單', r.ownOrders, '收銀', 'own', 2.5], ['廚房出餐', r.ownOrders, '廚房', 'kds', 1.4], ['客人自取', r.ownOrders, '收銀', null, 1.0]] },
    { name: '寫字樓到會', rev: r.revCorp, extra: 0, extraName: '', steps: [['報價確認', r.corpOrders, '老闆', 'corp', 30], ['早餐出貨', r.corpOrders, '廚房', null, 70]] }
  ];
  var fixed = r.rent + r.util + r.misc + r.aifee + r.aierr + (r.crmCost || 0);
  var head = '<div class="stats s4">' + stat('本週營業額', $m(r.rev)) + stat('入貨成本', $m(r.food), Math.round(r.food / Math.max(1, r.rev) * 100) + '% 營業額') + stat('人工', $m(r.wage + r.mpf), '約 ' + $m(perH) + '／個鐘') + stat('本週盈虧', $m(r.profit, true), '利潤率 ' + Math.round(r.profit / Math.max(1, r.rev) * 100) + '%', r.profit < 0 ? 'bad' : '') + '</div>' +
    '<p class="fine"><span class="lgd g"></span>人手做　<span class="lgd b"></span>AI 協助　<span class="lgd r"></span>卡住（寫原因）　<span class="lgd n"></span>未開始；<b>粗框</b>嗰格最耗時。人工按鐘數攤分（示範估算）；租金、水電、雜項、AI 月費共 ' + $m(fixed) + '／週，冇攤落每條線。</p>';
  return head + lines.map(function (ln) {
    var mx = 0, labor = 0; ln.steps.forEach(function (st) { mx = Math.max(mx, st[1] * st[4]); labor += st[1] * st[4] / 60 * perH; });
    var food = ln.rev * fr, gp = ln.rev - food - labor - ln.extra;
    var sum = ln.rev > 0 ? '<p class="flsum">營業額 <b>' + $m(ln.rev) + '</b>・入貨 <b>' + $m(food) + '</b>・人工 <b>' + $m(labor) + '</b>' + (ln.extra ? '・' + ln.extraName + ' <b>' + $m(ln.extra) + '</b>' : '') + '・扣完 <b class="' + (gp < 0 ? 'neg' : '') + '">' + $m(gp, true) + '</b>（' + Math.round(gp / ln.rev * 100) + '%）</p>' : '<p class="flsum">本週冇單</p>';
    return '<div class="card"><b>' + ln.name + '</b>' + sum + '<div class="flow">' + ln.steps.map(function (st) {
      var n = Math.round(st[1]), ai = st[3] && L[st[3]] >= 1, cls = n <= 0 ? 'grey' : ai ? 'blue' : 'green';
      var stuck = n > 0 && st[2] === '樓面' && slotMax > 1.05 && !ai; if (stuck) cls = 'red';
      var h1 = st[1] * st[4] / 60;
      return '<div class="fs ' + cls + (n > 0 && st[1] * st[4] === mx ? ' hot' : '') + '"><b>' + st[0] + '</b><span>' + n + ' 單／週</span><span>' + Math.round(h1) + ' 個鐘 · ' + st[2] + '</span><span>人工約 ' + $m(h1 * perH) + '</span>' + (ai ? '<span class="ai">AI：' + DEPT[st[3]].name + ' L' + L[st[3]] + '</span>' : '') + (stuck ? '<span class="why">繁忙時段做唔切</span>' : '') + '</div>';
    }).join('<i>›</i>') + '</div></div>';
  }).join('');
}

/* ── 員工 ── */
defPanel('staff', {
  title: '員工', subs: [['list', '名單'], ['rec', '建議聘請'], ['hire', '請人'], ['rota', '排班']],
  badge: function () { var q = G.s.staff.filter(function (p) { return p.quit; }).length; return q ? q + ' 人離職中' : ''; },
  render: function (sub) {
    var s = stShop(), r = G.view === 'ctl' ? G.cwk : G.wk;
    if (sub === 'list') return '<div class="stats">' + stat('人數', s.staff.filter(function (p) { return !p.temp; }).length + (s.staff.some(function (p) { return p.temp; }) ? '＋替更' : '')) + stat('每月人工', $m(s.staff.reduce(function (a, p) { return a + (p.wage || (p.hourly * weekHours(p) * 52 / 12)); }, 0))) + stat('平均士氣', Math.round(s.staff.filter(function (p) { return p.role !== 'owner'; }).reduce(function (a, p, i, A) { return a + p.morale / A.length; }, 0))) + '</div>' + (function () {
        if (typeof quitRisk !== 'function') return '';
        var risk = s.staff.filter(function (p) { return p.role !== 'owner' && !p.temp && quitRisk(s, p).lv >= 2; });
        return '<p class="fine">辭職風險：' + (risk.length ? risk.map(function (p) { return h(p.name); }).join('、') + '（排咗喺最頂，卡上面寫咗原因）' : '暫時冇人高風險') + '</p>';
      })() +
      s.staff.slice().sort(function (a, b) { var qa = typeof quitRisk === 'function' && a.role !== 'owner' && !a.temp ? quitRisk(s, a).lv >= 2 : false, qb = typeof quitRisk === 'function' && b.role !== 'owner' && !b.temp ? quitRisk(s, b).lv >= 2 : false; return (qb ? 1 : 0) - (qa ? 1 : 0); }).map(function (p) { return staffCard(p, r); }).join('');
    if (sub === 'rec') return typeof recHTML === 'function' ? recHTML() : '';
    if (sub === 'hire') return typeof hireHTML === 'function' ? hireHTML() : '';
    if (sub === 'rota') return typeof rotaHTML === 'function' ? rotaHTML() : '';
    return '';
  }
});
function traitsKnown(p) { return p.weeksIn >= (p.reveal || 0); }
function staffCard(p, r) {
  if (p.temp) { var d = p.sched.findIndex(function (x) { return x; }), x = p.sched[d];
    return '<div class="card"><div class="row"><b>' + h(p.name) + '</b><span class="tag2">' + ROLES[p.role].name + '（替更）</span><span>$' + p.hourly + '／小時</span></div><p class="fine">今星期' + '一二三四五六日'[d] + ' ' + hhmm(x[0] * 60) + '–' + hhmm(x[1] * 60) + '；唔熟間舖（技術 0.8），做完就走。</p></div>'; }
  var pay = p.wage ? $m(p.wage) + '／月' : $m(p.hourly) + '／小時';
  var why = [];
  if (r && r.otH / Math.max(1, G.s.staff.length) > 1) why.push('加班多');
  if (p.trait && p.trait.indexOf('怕 AI') >= 0 && (lvOf(G.s, 'ord') >= 2 || lvOf(G.s, 'kds') >= 2)) why.push('擔心 AI 搶工');
  if (p.raise) why.push('最近加咗人工');
  var tr = traitsKnown(p) ? (p.trait || []).join('、') : '未知性格（做多幾週先知）';
  var qr = p.role !== 'owner' ? quitRisk(G.s, p) : { lv: 0 }, qrTxt = qr.lv >= 2 ? '<p class="fine qrisk lv' + qr.lv + '">辭職風險' + (qr.lv >= 3 ? '好高' : '高') + '：' + h(qr.why) + '</p>' : '';
  return '<div class="card staff' + (PANEL.focus === p.id ? ' hi' : '') + '"><div class="row"><b>' + h(p.name) + '</b><span class="tag2">' + ROLES[p.role].name + '</span>' + (p.master ? '<span class="tag2 gold">老師傅</span>' : '') + (p.quit ? '<span class="tag2 red">離職中</span>' : '') + '</div>' +
    '<div class="row3"><span>更 <b class="num">' + shiftText(p) + '</b></span><span>每週 <b>' + Math.round(weekHours(p)) + ' 個鐘</b></span><span>' + pay + '</span></div>' + '<p class="fine">技術 ' + p.skill.toFixed(2) + (p.extra && p.extra.length ? '・跨崗：' + p.extra.map(function (a) { return AREA_NAME[a] + ' ' + Math.round(((p.extraEff || {})[a] || 0) * 100) + '%'; }).join('、') : '') + '</p>' + relHTML(p) +
    (p.role === 'owner' ? '<p class="fine">老闆本週工時 ' + Math.round(r ? r.ownerH : 0) + ' 個鐘（包括入貨、做數等行政）</p>' :
      '<div class="row"><span class="fine">士氣</span>' + bar(p.morale / 100, p.morale < 45 ? 'r' : p.morale < 60 ? 'y' : 'g') + '<span class="num">' + Math.round(p.morale) + '</span></div>' +
      '<p class="fine">特質：' + h(tr) + (why.length ? '；士氣受影響：' + why.join('、') : '') + '；返咗 ' + (p.weeksIn >= 60 ? '一年以上' : p.weeksIn + ' 週') + '</p>' + qrTxt +
      (typeof staffActs === 'function' ? staffActs(p) : '')) + '</div>';
}

/* ── 財務 ── */
defPanel('fin', {
  title: '財務', subs: [['month', '每月經營'], ['cash', '現金流'], ['loan', '貸款']],
  render: function (sub) {
    var s = stShop();
    if (sub === 'month') {
      var rows = monthRows(s).reverse();
      var cur = rows[0];
      return (cur ? '<div class="card hi"><b>' + cur.label + '：' + monthLine(cur) + '</b></div>' + finSummary(cur) : '') +
        '<div class="chart" id="pFinMon"></div>' +
        rows.map(function (x) { var M = x.M; return '<details class="card"><summary><b>' + x.label + '</b><span class="num' + (x.profit < 0 ? ' neg' : '') + '">' + $m(x.profit, true) + '<em class="pm">利潤率 ' + (M.rev ? Math.round(x.profit / M.rev * 100) : 0) + '%</em></span></summary>' + kv([['營業額', M.rev], ['入貨成本（食材）', -M.food], ['人工＋強積金', -(M.wage + M.mpf)], ['舖租', -M.rent], ['水電煤', -M.util], ['雜項', -(M.misc + M.other)], ['平台佣＋包裝', -(M.plat + M.pack)], ['AI 月費', -M.aifee], ['AI 出錯', -M.aierr], ['一次性（建置費等）', M.oneOff]]) + (M.div ? '<p class="fine">分紅入老闆小金庫 ' + $m(M.div) + '（唔計入盈虧）</p>' : '') + itemList(M) + '</details>'; }).join('') +
        '<p class="fine">盈虧唔計老闆注資同分紅（只係舖頭同小金庫之間轉錢）。小金庫：' + $m(s.purse) + '</p>';
    }
    if (sub === 'cash') return '<div class="stats">' + stat('現金', $m(cashNow(G.view === 'ctl' ? 'ctl' : 'me'))) + stat('小金庫', $m(s.purse)) + stat('貸款', $m(s.loan || 0)) + '</div><div class="chart" id="pFinCash"></div><p class="fine">每週現金（週尾）。</p>';
    if (sub === 'loan') return typeof loanHTML === 'function' ? loanHTML() : '';
    return '';
  },
  after: function (sub) {
    var s = stShop();
    if (sub === 'cash' && el('pFinCash') && s.hist.length) lineChart(el('pFinCash'), { labels: s.hist.map(function (x) { return isoOf(x.day0).slice(5); }), fmt: kmoney, height: 220, zero: true, series: [{ name: '現金', color: 'var(--series-1)', values: s.hist.map(function (x) { return x.cash; }) }] });
    if (sub === 'month' && el('pFinMon')) { var rows = monthRows(s); if (rows.length) barChart(el('pFinMon'), { height: 170, items: rows.map(function (x) { return { label: (x.m % 12 + 1) + '月', value: x.profit, tip: x.label + ' ' + $m(x.profit) }; }), fmt: kmoney, polarity: true }); }
  }
});
/* 財務：本月利潤率同成本結構 */
function costRows(M) {
  var rows = [['入貨成本（食材）', M.food], ['人工＋強積金', M.wage + M.mpf], ['舖租', M.rent], ['水電煤', M.util], ['平台佣金＋包裝', M.plat + M.pack], ['AI 月費＋出錯', M.aifee + M.aierr], ['雜項', M.misc + M.other], ['一次性（建置費等）', Math.max(0, -M.oneOff)]];
  return rows.filter(function (x) { return x[1] > 0.5; }).sort(function (a, b) { return b[1] - a[1]; });
}
function finSummary(x) {
  var M = x.M, rows = costRows(M), cost = rows.reduce(function (a, r) { return a + r[1]; }, 0), pm = M.rev ? x.profit / M.rev : 0, mx = rows.length ? rows[0][1] : 1;
  return '<div class="stats">' + stat('本月營業額', $m(M.rev), x.weeks + ' 週') + stat('本月成本', $m(cost), Math.round(cost / Math.max(1, M.rev) * 100) + '% 營業額') + stat('利潤率', Math.round(pm * 100) + '%', '盈虧 ' + $m(x.profit, true), pm < 0 ? 'bad' : '') + '</div>' +
    '<div class="card"><b>成本結構（' + x.label + '）</b><div class="cbars">' + rows.map(function (r) {
      return '<span class="cl">' + r[0] + '</span><span class="cb"><b style="width:' + Math.max(1, r[1] / mx * 100) + '%"></b></span><span class="cv num">' + $m(r[1]) + '</span><span class="cp num">' + Math.round(r[1] / Math.max(1, M.rev) * 100) + '%</span>';
    }).join('') + '</div><p class="fine">百分比＝佔營業額。入貨成本已計損耗同落錯單重做。</p></div>';
}
function monthLine(x) { var p = x.profit; return p >= 0 ? '賺緊錢（' + $m(p, true) + '）' : '蝕緊錢（' + $m(p) + '），最大開支係' + biggest(x.M); }
function biggest(M) { var a = [['人工', M.wage + M.mpf], ['入貨成本', M.food], ['舖租', M.rent]]; a.sort(function (x, y) { return y[1] - x[1]; }); return a[0][0]; }
function itemList(M) { if (!M.items.length) return ''; return '<ul class="ul">' + M.items.slice(-8).map(function (i) { return '<li>' + h(i[0]) + '：' + $m(i[1]) + '</li>'; }).join('') + '</ul>'; }

/* ── 日誌 ── */
var LOGF = 'all';
defPanel('log', {
  title: '日誌', subs: [['all', '全部'], ['day', '日結'], ['staff', '員工'], ['event', '事件'], ['ai', 'AI']],
  render: function (sub) {
    var L = G.log.filter(function (x) { return sub === 'all' || x.cat === sub || (sub === 'day' && (x.cat === 'week' || x.cat === 'month')); }).slice(0, 120);
    return L.length ? '<ul class="log">' + L.map(function (x) { return '<li class="c-' + x.cat + '"><span class="at num">' + h(x.at) + '</span><b>' + h(x.tag) + '</b>' + h(x.text) + '</li>'; }).join('') + '</ul>' : '<p class="fine">未有紀錄。</p>';
  }
});

/* ── 報告：你同隔籬（同一個口徑） ── */
defPanel('report', {
  title: '報告', wide: true, subs: [['vs', '你同隔籬'], ['pay', '回本比較'], ['aiday', 'AI 嘅一日'], ['year', '年結']],
  render: function (sub) {
    if (sub === 'vs') return vsHTML();
    if (sub === 'pay') return payHTML();
    if (sub === 'aiday') return typeof aiDayHTML === 'function' ? aiDayHTML() : '';
    if (sub === 'year') return typeof yearHTML === 'function' ? yearHTML() : '<p class="fine">做滿一年先有年結。</p>';
    return '';
  }
});
function vsHTML() {
  var a = G.s, b = G.ctl, ra = monthRows(a), rb = monthRows(b);
  var pa = ra.reduce(function (x, r) { return x + r.profit; }, 0), pb = rb.reduce(function (x, r) { return x + r.profit; }, 0);
  var ha = a.hist.slice(-4), hb = b.hist.slice(-4), av = function (H, f) { return H.length ? H.reduce(function (x, y) { return x + f(y); }, 0) / H.length : 0; };
  var r0 = 0, r1 = 0, r2 = 0; for (var k in a.regs0) { r0 += a.regs0[k]; r1 += a.regs[k]; r2 += b.regs[k]; }
  var rows = [['累計盈虧', $m(pa), $m(pb)], ['現金', $m(cashNow('me')), $m(cashNow('ctl'))], ['人手', a.staff.length + ' 人', b.staff.length + ' 人'], ['每日客（近 4 週）', Math.round(av(ha, function (x) { return x.cust / 7; })), Math.round(av(hb, function (x) { return x.cust / 7; }))], ['走客率', Math.round(av(ha, function (x) { return x.lost / x.demand * 100; })) + '%', Math.round(av(hb, function (x) { return x.lost / x.demand * 100; })) + '%'], ['體驗分', Math.round(av(ha, function (x) { return x.exp; })), Math.round(av(hb, function (x) { return x.exp; }))], ['老闆每週工時', Math.round(av(ha, function (x) { return x.ownerH; })), Math.round(av(hb, function (x) { return x.ownerH; }))], ['熟客留存', Math.round(r1 / r0 * 100) + '%', Math.round(r2 / r0 * 100) + '%'], ['每月人工（近 4 週）', $m(av(ha, function (x) { return x.wage + x.mpf; }) * 52 / 12), $m(av(hb, function (x) { return x.wage + x.mpf; }) * 52 / 12)]];
  return '<p class="fine">隔籬係同規模、唔用 AI 嘅傳統對照店：跟足你嘅收費、營業時間、外賣平台、入貨渠道同新年安排；唔跟你嘅 AI、人手同口碑；做唔切先會請人（最多兩個，要計過划唔划算）。冇計：你嘅事件選擇、經營策略彈窗。</p>' +
    rows.map(function (x) { return '<div class="vs"><span>' + x[0] + '</span><b class="num">' + x[1] + '</b><b class="num ctl">' + x[2] + '</b></div>'; }).join('') +
    '<div class="vs head"><span></span><b>你</b><b class="ctl">隔籬</b></div><button class="btn" data-act="visitCtl2">參觀隔籬（3D）</button>';
}
ACT.visitCtl2 = function () { closePanel(); G.view = 'ctl'; liveSwap(); renderHUD(); };

/* 客群卡：熟客、消費意欲（來店、每位消費）同原因 */
function segCards(s, r) {
  var M = segMods(s), mix = segMixOf(s), sh = {}; mix.forEach(function (m) { sh[m.id] = m.share; });
  function pct(x) { var p = Math.round((x - 1) * 100); return (p > 0 ? '+' : '') + p + '%'; }
  return SEGS.map(function (g) {
    var a = s.regs0[g.id] || 0, b = s.regs[g.id] || 0, m = M[g.id], perHead = r && r.segRev && r.segServed[g.id] ? r.segRev[g.id] / r.segServed[g.id] : 0;
    if (!g.visits && !(s.walk[g.id] || m.add) && !(sh[g.id] > 0)) return '';
    var why = m.why.filter(function (x, i) { return m.why.indexOf(x) === i; });
    var sw = 0, ssp = 0; SLOTS.forEach(function (sl) { var w = g.mix[sl.id] || 0, z = (M.slot[sl.id] || {})[g.id] || SLOT_ONE; sw += w * z.walk * z.freq; ssp += w * z.spend; });
    m = { freq: m.freq * sw, walk: m.walk, spend: m.spend * ssp, pat: m.pat, churn: m.churn, add: m.add };
    var top = g.visits ? '<div class="row"><b>' + g.name + '</b><span class="num">熟客 ' + Math.round(b) + '／' + Math.round(a) + '</span></div>' + bar(a ? b / a / 1.2 : 0, b < a * 0.85 ? 'r' : 'g')
      : '<div class="row"><b>' + g.name + '</b><span class="num">本週約 ' + Math.round(r && r.segServed ? r.segServed[g.id] : 0) + ' 位</span></div><p class="fine">過路客，唔會變熟客；靠網上推介同口碑。</p>';
    return '<div class="card">' + top +
      '<p class="segline">佔堂食 <b>' + Math.round((sh[g.id] || 0) * 100) + '%</b>・每位 <b>' + (perHead ? $m(perHead) : '—') + '</b>・嚟嘅意欲 <b>' + pct(m.freq * m.walk) + (m.add ? '（+' + Math.round(m.add) + ' 位／日）' : '') + '</b>・每位使 <b>' + pct(m.spend) + '</b>' +
      (m.pat !== 1 ? '・肯等 <b>' + pct(m.pat) + '</b>' : '') + (m.churn > 0 ? '・<b class="bad">流失加快</b>' : '') + '</p>' +
      '<p class="fine">' + (why.length ? '影響：' + h(why.join('、')) + '。' : '而家冇宣傳或者優惠針對佢哋。') + '願意掃碼約 ' + Math.round(g.qr * 100) + '%；對價錢' + (g.elast > 1.2 ? '好敏感' : g.elast > 0.85 ? '一般' : '唔太敏感') + (g.visits ? '；平均每週嚟 ' + g.visits + ' 次' : '') + '</p></div>';
  }).join('');
}

/* 排班文字：全週一樣就寫一個更；唔同就寫「按日排」 */
function shiftText(p) {
  if (!p.sched) return hhmm(p.from * 60) + '–' + hhmm(p.to * 60) + '・星期' + WEEKDAY_ZH[p.rest] + '休';
  var on = p.sched.map(function (x, i) { return x ? i : -1; }).filter(function (i) { return i >= 0; });
  var same = on.every(function (i) { return p.sched[i][0] === p.sched[on[0]][0] && p.sched[i][1] === p.sched[on[0]][1]; });
  var off = [0, 1, 2, 3, 4, 5, 6].filter(function (i) { return !p.sched[i]; }).map(function (i) { return WEEKDAY_ZH[i]; }).join('、');
  return (same && on.length ? hhmm(p.sched[on[0]][0] * 60) + '–' + hhmm(p.sched[on[0]][1] * 60) : '按日排') + (off ? '・星期' + off + '休' : '・冇休息日');
}
var REL_NAME = { friend: '好朋友', feud: '唔夾', mentor: '師徒' };
function relHTML(p) {
  var s = stShop(), out = (s.rel || []).filter(function (x) { return x.a === p.id || x.b === p.id; }).map(function (x) {
    var o = s.staff.filter(function (q) { return q.id === (x.a === p.id ? x.b : x.a); })[0]; if (!o) return '';
    var role = x.t === 'mentor' ? (x.a === p.id ? '師傅，徒弟係 ' : '徒弟，師傅係 ') : REL_NAME[x.t] + '：';
    var eff = x.t === 'friend' ? '同更效率 +4%、士氣升；一個走另一個都想走' : x.t === 'feud' ? '同更效率 −6%、士氣跌、可能嗌交' : (x.a === p.id ? '同更徒弟技術升得快' : '同更技術升得快；師傅走佢會唔開心');
    return '<span class="rel ' + x.t + '">' + role + h(o.name) + '（' + eff + '）</span>';
  }).join('');
  return out ? '<div class="rels">' + out + '</div>' : '';
}

/* ── 菜牌同菜品銷售 ── */
var MS = { per: 'week', sort: 'gp', dir: -1, kind: 'all' };
defPanel('menu', {
  title: '菜牌', wide: true, subs: [['card', '菜牌'], ['sales', '銷售表']],
  render: function (sub) {
    var s = stShop();
    if (sub === 'card') {
      var cats = ['早餐', '午市', '下午茶', '晚市', '小食', '飲品'];
      var iced = addonPrice(s, 'bf', 'iced');
      return '<p class="fine">全部係單點價；跟飲品或者例湯按時段加錢，凍飲再加 $' + iced + '（2026 年有茶記已經加到 $4）。價錢跟呢間舖嘅時段平均價同「經營策略 › 價錢」；跟餐價同食材成本率係示範估算。</p><div class="menuGrid">' + cats.map(function (c) {
        var its = MENU.filter(function (m) { return m.cat === c; });
        var sl = SLOTS.filter(function (x) { return SLOT_NAME[x.id] === c; })[0];
        var hrs = c === '飲品' ? '全日，淨飲' : c === '小食' ? '唔跟餐' : sl ? hhmm(Math.max(sl.from, s.shop.open.from) * 60) + '–' + hhmm(Math.min(sl.to, s.shop.open.to) * 60) : '';
        var add = sl && ADDON[sl.id] ? '<div class="madd">' + ADDON[sl.id].map(function (x) { return x[1] + ' <b class="num">+$' + addonPrice(s, sl.id, x[0]) + '</b>'; }).join('<span class="sep">｜</span>') + '<span class="sep">｜</span>凍飲再 <b class="num">+$' + iced + '</b></div>' : '';
        return '<div class="card menuCat"><div class="row"><b>' + c + '</b><span class="fine">' + hrs + '</span></div>' + add + its.map(function (m) {
          var deal = (m.deal || []).filter(function (d) { return s.deals && s.deals[d]; }).map(function (d) { return DEAL[d] ? DEAL[d].name.split('（')[0] : ''; });
          var fav = Object.keys(m.fav || {}).filter(function (k) { return m.fav[k] >= 1.3; }).map(function (k) { return SEGS.filter(function (g) { return g.id === k; })[0].name; });
          var noReq = m.req && !(s.shop.kit && s.shop.kit[m.req]);
          var note = [];
          if (fav.length) note.push(fav.join('、') + '鍾意');
          if (m.side && m.side.length) note.push('多數客' + m.side.map(function (k) { return (ADDON[m.slot].filter(function (x) { return x[0] === k; })[0] || ['', ''])[1]; }).join('＋') + '，共 $' + menuPrice(s, m));
          if (m.iced) note.push('凍飲 +$' + iced);
          return '<div class="mi' + (noReq ? ' off' : '') + '"><span class="mn">' + h(m.name) + (deal.length ? ' <em class="airec">優惠中</em>' : '') + (noReq ? ' <em class="req">要燒味架（空間 › 廚房）</em>' : '') + '<i>' + h(note.join('；')) + '</i></span><span class="mp num">$' + menuBase(s, m) + '</span><span class="mc num">成本 ' + Math.round(m.cost * 100) + '%</span></div>';
        }).join('') + '</div>';
      }).join('') + '</div>';
    }
    if (sub === 'sales') return salesHTML(s);
    return '';
  }
});
function salesData(s, per) {
  var H = s.hist, src = [];
  if (per === 'week') src = G.wk ? [G.wk] : [];
  else if (per === 'last') src = H.slice(-2, -1);
  else if (per === '4w') src = H.slice(-5, -1);
  var rows = {};
  if (per === 'all') { for (var k in (s.itemTot || {})) rows[k] = { q: s.itemTot[k].q, rev: s.itemTot[k].rev, food: s.itemTot[k].food, take: 0 }; }
  else src.forEach(function (r) { for (var k in (r.items || {})) { var o = rows[k] || (rows[k] = { q: 0, rev: 0, food: 0, take: 0 }), x = r.items[k]; o.q += x.q; o.rev += x.rev; o.food += x.food || 0; o.take += x.take || 0; } });
  var prev = {}; var pr = per === 'week' ? H[H.length - 2] : per === 'last' ? H[H.length - 3] : null; /* hist 最尾一個就係今週 */
  if (pr && pr.items) for (var k2 in pr.items) prev[k2] = pr.items[k2].q;
  var tot = 0; for (var k3 in rows) tot += rows[k3].rev;
  return MENU.map(function (m) { var o = rows[m.id] || { q: 0, rev: 0, food: 0, take: 0 }; return { m: m, price: menuPrice(s, m), q: o.q, rev: o.rev, food: o.food, gp: o.rev - o.food, gm: o.rev ? (o.rev - o.food) / o.rev : 0, share: tot ? o.rev / tot : 0, take: o.q ? o.take / o.q : 0, d: prev[m.id] ? o.q / prev[m.id] - 1 : null }; });
}
function salesHTML(s) {
  var rows = salesData(s, MS.per).filter(function (r) { return MS.kind === 'all' || r.m.kind === MS.kind; });
  rows.sort(function (a, b) { var x = MS.sort === 'name' ? a.m.name.localeCompare(b.m.name) : MS.sort === 'slot' ? a.m.cat.localeCompare(b.m.cat) : (a[MS.sort] == null ? -9 : a[MS.sort]) - (b[MS.sort] == null ? -9 : b[MS.sort]); return x * MS.dir; });
  var t = rows.reduce(function (a, r) { a.q += r.q; a.rev += r.rev; a.food += r.food; return a; }, { q: 0, rev: 0, food: 0 });
  var live = rows.filter(function (r) { return r.q > 0; });
  var best = live.slice().sort(function (a, b) { return b.q - a.q; })[0], earn = live.slice().sort(function (a, b) { return b.gp - a.gp; })[0], low = live.slice().sort(function (a, b) { return a.gm - b.gm; })[0];
  var cols = [['name', '菜品'], ['slot', '時段'], ['price', '每份（連跟餐）'], ['q', '份數'], ['rev', '營業額'], ['food', '食材成本'], ['gp', '毛利'], ['gm', '毛利率'], ['share', '佔營業額'], ['take', '外賣佔'], ['d', '對上週']];
  function th(c) { var on = MS.sort === c[0]; return '<th' + (c[0] === 'name' || c[0] === 'slot' ? ' class="l"' : '') + '><button class="thb' + (on ? ' on' : '') + '" data-act="msSort" data-v="' + c[0] + '">' + c[1] + (on ? (MS.dir < 0 ? ' ↓' : ' ↑') : '') + '</button></th>'; }
  var kinds = '<div class="chips">' + [['all', '全部'], ['set', '主食'], ['single', '小食'], ['drink', '飲品']].map(function (k) { return '<button class="chip' + (MS.kind === k[0] ? ' on' : '') + '" data-act="msKind" data-v="' + k[0] + '">' + k[1] + '</button>'; }).join('') + '</div>';
  return kinds + '<div class="chips">' + [['week', '本週（預計）'], ['last', '上週'], ['4w', '近 4 週'], ['all', '開舖至今']].map(function (p) { return '<button class="chip' + (MS.per === p[0] ? ' on' : '') + '" data-act="msPer" data-v="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div>' +
    (live.length ? '<p class="fine">最好賣：<b>' + h(best.m.name.split('：')[0]) + '</b>（' + Math.round(best.q) + ' 份）・最賺錢：<b>' + h(earn.m.name.split('：')[0]) + '</b>（毛利 ' + $m(earn.gp) + '）・毛利率最低：<b>' + h(low.m.name.split('：')[0]) + '</b>（' + Math.round(low.gm * 100) + '%）</p>' : '<p class="fine">未有銷售紀錄。</p>') +
    '<div class="tw"><table class="t sales"><thead><tr>' + cols.map(th).join('') + '</tr></thead><tbody>' + rows.map(function (r) {
      return '<tr><td class="l">' + h(r.m.name) + '</td><td class="l">' + (r.m.kind === 'set' ? r.m.cat : KIND_LABEL[r.m.kind]) + '</td><td>$' + menuPrice(s, r.m) + '</td><td>' + Math.round(r.q).toLocaleString() + '</td><td>' + $m(r.rev) + '</td><td>' + $m(r.food) + '</td><td>' + $m(r.gp) + '</td><td>' + Math.round(r.gm * 100) + '%</td><td>' + (r.share * 100).toFixed(1) + '%</td><td>' + Math.round(r.take * 100) + '%</td><td class="' + (r.d == null ? '' : r.d < -0.05 ? 'neg' : r.d > 0.05 ? 'pos' : '') + '">' + (r.d == null ? '—' : (r.d > 0 ? '+' : '') + Math.round(r.d * 100) + '%') + '</td></tr>';
    }).join('') + '<tr class="sum"><td class="l">合計（' + (MS.kind === 'all' ? '全部' : KIND_LABEL[MS.kind]) + '）</td><td></td><td></td><td>' + Math.round(t.q).toLocaleString() + '</td><td>' + $m(t.rev) + '</td><td>' + $m(t.food) + '</td><td>' + $m(t.rev - t.food) + '</td><td>' + (t.rev ? Math.round((t.rev - t.food) / t.rev * 100) : 0) + '%</td><td>100%</td><td></td><td></td></tr></tbody></table></div>' +
    '<p class="fine">堂食同外賣（唔包到會）。「毛利」＝營業額減食材，未扣人工、租金。份數係模擬：按每個時段嘅客同佢哋鍾意食乜分落每款，開咗時段優惠嗰款會多人叫。撳表頭排序。</p>';
}
ACT.msKind = function (b) { MS.kind = b.dataset.v; renderPanel(true); };
ACT.msPer = function (b) { MS.per = b.dataset.v; renderPanel(true); };
ACT.msSort = function (b) { var k = b.dataset.v; if (MS.sort === k) MS.dir = -MS.dir; else { MS.sort = k; MS.dir = (k === 'name' || k === 'slot') ? 1 : -1; } renderPanel(true); };
