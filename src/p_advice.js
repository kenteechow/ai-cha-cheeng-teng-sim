/* p_advice.js — 每週顧問：週尾搵出「今週最大問題」，一句話＋連去相關面板。
   每個問題按每週大約損失幾多錢排（示範估算），揀最大嗰個；第二個做補充。 */
var AREA_FIX = {
  F: { who: '樓面', go: ['staff', 'rota'], btn: '去排班／請替更', alt: 'AI 落單可以慳樓面時間（睇「報告 › 回本比較」）' },
  K: { who: '廚房', go: ['space', 'kitchen'], btn: '去廚房', alt: '加爐、加備菜枱，或者排多個師傅' },
  B: { who: '水吧', go: ['staff', 'rota'], btn: '去排班', alt: '樓面可以培訓兼做水吧' },
  D: { who: '洗碗', go: ['staff', 'hire'], btn: '去請人', alt: '多個洗碗盆或者請兼職洗碗' },
  S: { who: '座位', go: ['space', 'seat'], btn: '去改擺位', alt: '逼啲通道、改二人枱，或者推外賣' }
};
function weeklyAdvice(s, r) {
  if (!r || !r.slot) return [];
  var out = [], dine = Math.max(1, r.dine), per = r.revDine / dine;
  /* 1. 走客：邊個時段走得最多、卡喺邊 */
  var worst = null;
  SLOTS.forEach(function (S) { var so = r.slot[S.id]; if (!so) return; var lost = so.d - so.s; if (!worst || lost > worst.lost) worst = { id: S.id, name: S.name, lost: lost }; });
  if (worst && worst.lost > 20) {
    var bt = {}; (r.days || []).forEach(function (d) { var x = d.slot && d.slot[worst.id]; if (x && x.bt) bt[x.bt] = (bt[x.bt] || 0) + Math.max(0, x.d - x.s); });
    var area = Object.keys(bt).sort(function (a, b) { return bt[b] - bt[a]; })[0] || 'F', A = AREA_FIX[area] || AREA_FIX.F;
    out.push({ k: 'lost', score: worst.lost * per, text: worst.name + (area === 'S' ? '坐滿' : A.who + '做唔切') + '，成個星期走咗 ' + Math.round(worst.lost) + ' 位客（約 $' + Math.round(worst.lost * per).toLocaleString() + '）', hint: A.alt, go: A.go, btn: A.btn });
  }
  /* 2. 未保本 */
  var wb = typeof weekBase === 'function' ? weekBase(r, true) : null;
  if (wb && wb.profit < 0) out.push({ k: 'base', score: -wb.profit * 1.2, text: '未保本：營業額仲差 $' + Math.round(wb.need - wb.rev).toLocaleString() + '，老闆要貼 $' + Math.round(-wb.profit).toLocaleString(), hint: (r.lost / Math.max(1, r.demand)) < 0.05 ? '客唔夠多：試時段優惠或者宣傳' : '有客走咗：先解決做唔切', go: (r.lost / Math.max(1, r.demand)) < 0.05 ? ['plan', 'promo'] : ['report', 'pay'], btn: (r.lost / Math.max(1, r.demand)) < 0.05 ? '去宣傳同優惠' : '去回本比較' });
  /* 3. 伙記想走 */
  var risky = (s.staff || []).filter(function (p) { return !p.temp && p.role !== 'owner' && !p.quit && quitRisk(s, p).lv >= 2; });
  if (risky.length) out.push({ k: 'staff', score: 2500 * risky.length, text: risky.map(function (p) { return p.name; }).slice(0, 2).join('、') + (risky.length > 2 ? ' 等 ' + risky.length + ' 人' : '') + '好大機會辭工（' + quitRisk(s, risky[0]).why + '）', hint: '加人工、調更或者畀佢放假；請人要等一個星期', go: ['staff', 'list'], btn: '去睇員工' });
  /* 4. 熟客流失 */
  var lostReg = r.regsLost || 0;
  if (lostReg > 3) out.push({ k: 'regs', score: lostReg * per * 3, text: '今個星期少咗 ' + Math.round(lostReg) + ' 個熟客（佢哋平均一星期嚟幾次）', hint: '睇邊個熟客開始少嚟，同佢哋覺得乜唔滿意', go: ['biz', 'regs'], btn: '去睇熟客' });
  /* 5. 食材成本率 */
  var fr = r.food / Math.max(1, r.rev);
  if (fr > 0.355) out.push({ k: 'food', score: (fr - 0.33) * r.rev, text: '食材成本率 ' + Math.round(fr * 100) + '%，比一般（約 32%）高', hint: '換入貨渠道、AI 入貨格價或者損耗追蹤', go: ['plan', 'supply'], btn: '去入貨' });
  /* 6. 衛生 */
  if (s.hyg < 60) out.push({ k: 'hyg', score: 1500 + (60 - s.hyg) * 100, text: '衛生分得 ' + Math.round(s.hyg) + '，巡查扣分會停牌', hint: '強力抽油煙機、AI 衛生紀錄或者排多個人執', go: ['space', 'equip'], btn: '去設備' });
  return out.sort(function (a, b) { return b.score - a.score; });
}
/* 員工辭職風險：同引擎計法一致嘅因素（士氣、工時、唔夾、好朋友走咗、性格） */
function quitRisk(s, p) {
  var why = [], sc = 0;
  if (p.morale < 35) { sc += 2; why.push('士氣好低'); } else if (p.morale < 50) { sc += 1; why.push('士氣低'); }
  var wh = p._h || 0; if (wh > 60) { sc += 1; why.push('一星期做 ' + Math.round(wh) + ' 個鐘'); }
  if ((s.rel || []).some(function (x) { return x.t === 'feud' && (x.a === p.id || x.b === p.id) && x.days >= 3; })) { sc += 1; why.push('同人唔夾'); }
  if (p.friendLeft && p.friendLeft > s.week) { sc += 1; why.push('好朋友走咗'); }
  if (p.trait && /想轉行|想退休/.test(p.trait.join('')) && traitsKnown(p)) { sc += 1; why.push('本身想轉行'); }
  if (p.trait && p.trait.indexOf('怕 AI') >= 0 && (lvOf(s, 'ord') >= 2 || lvOf(s, 'kds') >= 2)) { sc += 1; why.push('擔心 AI 搶工'); }
  return { lv: sc >= 3 ? 3 : sc >= 2 ? 2 : sc >= 1 ? 1 : 0, why: why.join('、') || '冇特別' };
}
function adviceHTML() {
  var a = G.advice; if (!a || !a.list || !a.list.length || G.view === 'ctl') return '';
  var x = a.list[0], y = a.list[1];
  return '<div class="gadv"><div><b>顧問</b>　' + h(x.text) + '</div><div class="fine">' + h(x.hint) + (y ? '；另外：' + h(y.text) : '') + '</div>' +
    '<button class="btn sm" data-act="advGo" data-v="' + x.go[0] + ':' + x.go[1] + '">' + h(x.btn) + '</button></div>';
}
ACT.advGo = function (b) { var v = b.dataset.v.split(':'); openPanel(v[0], v[1]); };
