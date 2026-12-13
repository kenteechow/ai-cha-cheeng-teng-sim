/* p_space.js — 「空間」面板：座位同擺位、廚房、設備升級。改動全部下星期一生效（裝修費即刻扣）。
   計數喺 p_layout.js（引擎、3D 共用）；呢度只係介面。 */
defPanel('space', {
  title: '空間', subs: [['seat', '座位同擺位'], ['kitchen', '廚房'], ['equip', '設備升級']],
  render: function (sub) {
    var s = G.s; ensureSpace(s);
    if (sub === 'kitchen') return kitHTML(s);
    if (sub === 'equip') return eqHTML(s);
    return seatHTML(s);
  }
});
function nextNote(s) {
  var p = [];
  if (s.shop.layoutNext) p.push('座位 ' + layoutSeats(s.shop.layoutNext) + ' 個');
  if (s.shop.kitNext) p.push('廚房');
  if (s.shop.eqNext) p.push('設備');
  return p.length ? '<p class="fine nextnote">下星期一生效：' + p.join('、') + '</p>' : '';
}

/* ── 廚房 ── */
var KITD = null;
function kitPlanSVG(op, kit) {
  var P = kitPlace(op, kit), w = P.w, d = P.d, kd = 2.6, Pp = [], y = function (z) { return (z + d).toFixed(2); };
  function R(x, z, ww, dd, cls, label) {
    Pp.push('<rect class="' + cls + '" x="' + (x - ww / 2 + w / 2).toFixed(2) + '" y="' + (z + d - dd / 2).toFixed(2) + '" width="' + ww + '" height="' + dd + '" rx="0.05"/>');
    if (label) Pp.push('<text x="' + (x + w / 2).toFixed(2) + '" y="' + y(z) + '">' + label + '</text>');
  }
  Pp.push('<rect class="fl" x="0" y="0" width="' + w + '" height="' + kd + '"/>');
  var V = kit.view || 'wall';
  Pp.push('<rect class="kw ' + V + '" x="0" y="' + (kd - 0.12) + '" width="' + w + '" height="0.14"/>');
  Pp.push('<rect class="door" x="' + (1.1 + w / 2) + '" y="' + (kd - 0.14) + '" width="0.8" height="0.18"/>');
  Pp.push('<text class="s" x="' + (1.5 + w / 2) + '" y="' + (kd + 0.4) + '">廚房門</text><text class="s" x="' + (w / 2) + '" y="' + (kd + 0.4) + '">出餐窗</text>');
  var lab = { stove: '爐', prep: '備菜', wash: '洗碗', fridge: '雪櫃', roast: '燒味' };
  P.items.forEach(function (it) { R(it.x, it.z, it.w, it.dep, 'k-' + it.t, lab[it.t]); });
  return '<svg class="plan2d kplan" viewBox="-0.2 -0.2 ' + (w + 0.4) + ' ' + (kd + 0.75) + '" role="img" aria-label="廚房平面圖">' + Pp.join('') + '</svg>';
}
function kitHTML(s) {
  var cur = s.shop.kitNext || s.shop.kit;
  if (!KITD || KITD._op !== s.op) { KITD = cloneJ(cur); KITD._op = s.op; }
  var k = KITD, err = kitValid(s.op, k), P = kitPlace(s.op, k), k0 = s.shop.kit0;
  var fxNow = spaceFx(s, s.shop.kit), fxNew = spaceFx(s, k, (s.shop.eqNext || s.shop.eq));
  var cost = kitCost(cur, k), same = KIT_ORDER.every(function (t) { return (k[t] || 0) === (cur[t] || 0); }) && k.view === cur.view;
  var rows = KIT_ORDER.map(function (t) {
    var K = KIT[t], up = cloneJ(k); up[t] = (up[t] || 0) + 1; var canUp = !kitPlace(s.op, up).err;
    var minv = t === 'stove' || t === 'wash' || t === 'fridge' ? 1 : 0;
    return '<div class="lrow"><div><b>' + K.name + '</b><span class="fine">闊 ' + K.w + ' 米，每個 $' + K.cost.toLocaleString() + (K.power ? '，電費每月 +$' + K.power : '') + '　' + h(K.note) + (k0[t] != null ? '　開局 ' + k0[t] + ' 個' : '') + '</span></div>' +
      '<span class="lstep"><button class="mini" data-act="kitN" data-v="' + t + ':-1"' + ((k[t] || 0) <= minv ? ' disabled' : '') + ' aria-label="' + K.name + '減一個">−</button><b class="num">' + (k[t] || 0) + '</b><button class="mini" data-act="kitN" data-v="' + t + ':1"' + (canUp ? '' : ' disabled title="冇位擺"') + ' aria-label="' + K.name + '加一個">＋</button></span></div>';
  }).join('');
  var views = '<div class="chips">' + Object.keys(KVIEW).map(function (v) { return '<button class="chip' + (k.view === v ? ' on' : '') + '" data-act="kitView" data-v="' + v + '">' + KVIEW[v].name + '</button>'; }).join('') + '</div><p class="fine">' + h(KVIEW[k.view].note) + '（裝修費 $' + KVIEW[k.view].cost.toLocaleString() + '）</p>';
  var pc = function (v) { var x = Math.round((v - 1) * 100); return (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x) + '%'; };
  var walkAvg = function (fx) { var t = 0; SEGS.forEach(function (g) { t += fx.walk[g.id] || 1; }); return t / SEGS.length; };
  var fx = '<div class="kv">' +
    '<span>出餐速度（對開局）</span><b>' + pc(fxNow.k) + ' → ' + pc(fxNew.k) + '</b>' +
    '<span>洗碗速度</span><b>' + pc(fxNow.d) + ' → ' + pc(fxNew.d) + '</b>' +
    '<span>食材損耗</span><b>' + pc(fxNow.food) + ' → ' + pc(fxNew.food) + '</b>' +
    '<span>信心值</span><b>' + Math.round(fxNow.trust) + ' → ' + Math.round(fxNew.trust) + '</b>' +
    '<span>過路客（平均）</span><b>' + pc(walkAvg(fxNow)) + ' → ' + pc(walkAvg(fxNew)) + '</b>' +
    '<span>電費每月</span><b>+$' + Math.round(fxNow.power) + ' → +$' + Math.round(fxNew.power) + '</b>' +
    '<span>裝修費</span><b>$' + cost.toLocaleString() + '</b></div>';
  var btn = err ? '<p class="fine bad">' + h(err) + '</p>' : same ? '<p class="fine">同' + (s.shop.kitNext ? '已排定嘅新廚房' : '而家') + '一樣。</p>' :
    '<div class="row"><button class="btn pri" data-act="kitApply">改廚房（$' + cost.toLocaleString() + '，下星期生效）</button><button class="btn" data-act="kitReset">還原</button></div>';
  return '<p class="fine">爐頭只可以擺後牆（要抽煙）；其他擺後牆或者前排（出餐窗兩邊）。廚房闊度決定擺得幾多件。效果、裝修費係示範估算，以開局為準。</p>' + nextNote(s) +
    '<div class="stats">' + stat('後牆', P.used.back.toFixed(1) + '／' + P.cap.back.toFixed(1) + ' 米') + stat('前排', P.used.front.toFixed(1) + '／' + P.cap.front.toFixed(1) + ' 米') + stat('信心值', Math.round(fxNow.trust), '睇到廚房、廚房乾淨就高') + '</div>' +
    '<div class="card plancard">' + kitPlanSVG(s.op, k) + '</div>' +
    '<div class="card"><b>設備</b>' + rows + '</div>' +
    '<div class="card"><b>廚房牆</b>' + views + '<p class="fine">信心值＝客對間舖嘅放心程度：50 分起，透明玻璃 +12、半開放 +20；睇得到廚房嘅話，衛生分高低會放大（衛生而家 ' + Math.round(s.hyg) + ' 分）。信心值每高 4 分，過路客多大約 1%，遊客再多一倍。</p></div>' +
    '<div class="card"><b>改完會點</b>' + fx + btn + '</div>';
}
ACT.kitN = function (b) { var v = b.dataset.v.split(':'); KITD[v[0]] = Math.max(0, (KITD[v[0]] || 0) + +v[1]); renderPanel(true); };
ACT.kitView = function (b) { KITD.view = b.dataset.v; renderPanel(true); };
ACT.kitReset = function () { KITD = null; renderPanel(true); };
ACT.kitApply = function () {
  var s = G.s, cur = s.shop.kitNext || s.shop.kit, k = {}; KIT_ORDER.forEach(function (t) { k[t] = KITD[t] || 0; }); k.view = KITD.view;
  if (kitValid(s.op, k)) return;
  var cost = kitCost(cur, k); if (cost > 0) oneOff(s, -cost, '廚房改裝', 'other');
  s.shop.kitNext = k; KITD = null;
  logMsg('策略', '廚房改為：爐頭 ' + k.stove + '、備菜枱 ' + k.prep + '、洗碗盆 ' + k.wash + '、雪櫃 ' + k.fridge + '、燒味架 ' + k.roast + '，廚房牆' + KVIEW[k.view].name + '；裝修費 $' + cost.toLocaleString() + '，下星期生效', 'sys');
  sfx('click'); renderPanel(true); renderHUD();
};

/* ── 設備升級 ── */
function eqHTML(s) {
  var cur = s.shop.eqNext || s.shop.eq;
  var rows = EQUIP_ORDER.map(function (key) {
    var E = EQUIP[key], on = !!cur[key], inst = !!s.shop.eq[key];
    return '<div class="lrow"><div><b>' + E.name + '<span class="fine">　' + E.area + (on ? (inst ? '　已裝' : '　下星期裝好') : '') + '</span></b><span class="fine">' + h(E.note) + '；$' + E.cost.toLocaleString() + '，電費每月 +$' + E.power + '</span></div>' +
      '<button class="btn' + (on ? '' : ' pri') + ' eqb" data-act="eqToggle" data-v="' + key + '">' + (on ? (inst ? '拆走' : '取消') : '買') + '</button></div>';
  }).join('');
  return '<p class="fine">設備一次過買，下星期一裝好；未裝好可以取消退錢，裝好之後拆走唔退錢。效果係示範估算。</p>' + nextNote(s) + '<div class="card">' + rows + '</div>' +
    '<p class="fine">外賣打包位喺「座位同擺位」加（佔樓面一格）。</p>';
}
ACT.eqToggle = function (b) {
  var s = G.s, key = b.dataset.v, cur = cloneJ(s.shop.eqNext || s.shop.eq), E = EQUIP[key];
  if (cur[key]) { delete cur[key]; if (!s.shop.eq[key]) { oneOff(s, E.cost, '取消買' + E.name, 'other'); logMsg('策略', '取消買' + E.name + '，退返 $' + E.cost.toLocaleString(), 'sys'); } else logMsg('策略', '拆走' + E.name + '（下星期）', 'sys'); }
  else { cur[key] = 1; if (!(s.shop.eq[key])) oneOff(s, -E.cost, '買' + E.name, 'other'); logMsg('策略', '買咗' + E.name + '，$' + E.cost.toLocaleString() + '，下星期裝好', 'sys'); }
  s.shop.eqNext = cur; sfx('click'); renderPanel(true); renderHUD();
};
