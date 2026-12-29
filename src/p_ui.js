/* p_ui.js — HUD、dock、側邊面板框架、彈窗、提示、設定、主選單。
   點擊統一一個 document handler，用 data-act 分派（ACT 表）。面板每秒重畫，但內容冇變就唔重砌。 */
var SET = { lang: 'yue', music: true, sfx: true, musicVol: 0.45, sfxVol: 0.7, labels: true, skip: true, upper: 'auto', tut: true };
try { var _st = JSON.parse(localStorage.getItem('cct-set') || 'null'); if (_st) for (var _k in _st) SET[_k] = _st[_k]; } catch (e) {}
function saveSet() { try { localStorage.setItem('cct-set', JSON.stringify(SET)); } catch (e) {} }
var ACT = {};
var PANEL = { id: null, sub: null, html: '', defs: {} };
function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function $m(n, sign) { var a = Math.abs(Math.round(n)), s = '$' + a.toLocaleString('en-US'); return n < 0 ? '−' + s : (sign && n > 0 ? '+' + s : s); }
function el(id) { return document.getElementById(id); }
/* 內容冇變就唔重砌（唔係掣會不停被拆走，撳唔到） */
function setHTML(node, html) { if (node && node._h !== html) { node._h = html; node.innerHTML = html; } }

function buildHUD() {
  var o = OPENING[G.s.op];
  el('hud').innerHTML =
    '<div class="hud-tl glass"><div class="tl-name"><b id="hShop"></b><span class="tag" style="background:' + o.color + '">' + h(o.id + ' ' + o.name) + '</span></div>' +
    '<div class="tl-date" id="hDate"></div><div class="tl-row"><div class="clock num" id="hClock"></div>' +
    '<div class="speeds">' + ['暫停', '1×', '3×', '10×', '30×'].map(function (l, i) { return '<button class="sp" data-act="speed" data-v="' + i + '" title="' + (i === 0 ? '空白鍵' : '數字鍵 ' + i) + '">' + l + '</button>'; }).join('') + '</div></div></div>' +
    '<div class="goalbar glass" id="goalBar"></div>' +
    '<div class="deadline glass" id="deadline" hidden></div>' +
    '<div class="hud-tr" id="hKpi"></div>' +
    '<div class="hud-bl glass" id="labor"></div>' +
    '<div class="dock glass" id="dock"></div>' +
    '<div class="hud-br"><button class="pill" data-act="upper" title="自己樓上顯示">樓上：<span id="hUpper"></span></button><button class="pill" data-act="camOut">建築外觀</button><button class="pill" data-act="camReset">重設視角</button></div>' +
    '<div class="visit glass" id="visitBar" hidden></div>';
  buildDock();
}
var DOCK = [['biz', '生意', 'B'], ['menu', '菜牌', 'N'], ['ai', 'AI 部署', 'I'], ['staff', '員工', 'U'], ['fin', '財務', 'M'], ['space', '空間', 'K'], ['plan', '經營策略', 'P'], ['log', '日誌', 'L'], ['report', '報告', 'O']];
function buildDock() {
  el('dock').innerHTML = DOCK.filter(function (d) { return PANEL.defs[d[0]]; }).map(function (d) {
    return '<button class="dk' + (PANEL.id === d[0] ? ' on' : '') + (G.newFeat && G.newFeat[d[0]] ? ' new' : '') + '" data-act="panel" data-v="' + d[0] + '">' + d[1] + '<span class="bd" id="bd_' + d[0] + '"></span></button>';
  }).join('') + '<button class="dk" data-act="settings">設定</button>';
}
/* HUD 座位格：上個鐘翻枱率；有改擺位就寫下星期幾多位 */
function seatSub(s, vis) {
  if (s.shop.layoutNext) return '下星期 ' + layoutSeats(s.shop.layoutNext) + ' 個';
  var L = !vis && G.hrLog && G.hrLog.length ? G.hrLog[G.hrLog.length - 1] : null;
  return L ? '上個鐘翻枱 ' + L.turn.toFixed(1) + ' 次' : '翻枱率每個鐘更新';
}
function renderHUD() {
  if (!G || !el('hShop')) return;
  var s = stShop(), rec = recNow(), vis = G.view === 'ctl';
  el('hShop').textContent = s.name;
  var hol = rec && rec.hol ? '　<span class="hol">' + h(rec.hol) + '</span>' : '';
  setHTML(el('hDate'), h(isoOf(rec.day).replace(/-/g, '/')) + '　星期' + WEEKDAY_ZH[rec.dow] + hol + (rec.open ? '' : '　<span class="hol">' + h(rec.why || '休息') + '</span>'));
  el('hClock').textContent = hhmm(G.t);
  document.querySelectorAll('.sp').forEach(function (b) { b.classList.toggle('on', (G.paused ? 0 : G.speed) === +b.dataset.v); });
  var so = todaySoFar(rec, G.t), cash = cashNow(vis ? 'ctl' : 'me');
  var wk = vis ? G.cwk : G.wk, m = monthEstimate(vis ? G.ctl : G.s, wk);
  var staffOn = Object.keys(LV.staff).length;
  var dl = typeof kpiDelta === 'function' ? kpiDelta(s, cash, m, vis) : {};
  setHTML(el('hKpi'),
    kpi('現金', $m(cash), '今日 ' + $m(so.rev, true) + '（收工入帳）', cash < 0 ? 'bad' : '', 'fin:cash', dl.cash, '手上現金（未計小金庫）。今日嘅錢收工先入帳；箭咀同上週尾比。撳去現金流。') +
    kpi('今日客人', Math.round(so.cust) + ' 位', '走客 ' + Math.round(so.lost) + ' 位', so.lost > so.cust * 0.1 ? 'warn' : '', 'biz:today', dl.cust, '今日到而家做咗幾多位客（堂食＋外賣）。走客＝想嚟但等唔到或者冇位走咗。箭咀同上星期同一日同一個鐘比。撳去每個鐘。') +
    kpi('座位', s.shop.seats + ' 個', seatSub(s, vis), '', 'space:seat', null, '而家座位數；改擺位下星期生效。撳去座位同擺位。') +
    kpi('口碑', Math.round(s.rep) + ' 分', '體驗 ' + Math.round(s.exp) + ' 分', s.rep < 45 ? 'bad' : s.rep < 52 ? 'warn' : '', 'biz:week', dl.rep, '口碑 0–100，跟每週體驗分慢慢變；箭咀同上週比。撳去本週。') +
    kpi('人手', staffOn + '／' + s.staff.length + ' 人', '而家返緊工', s.staff.some(function (p) { return p.quit; }) ? 'warn' : '', 'staff:list', null, '而家喺舖頭返緊工嘅人／全部員工。撳去員工名單。') +
    kpi('本月盈虧（預計）', $m(m), '按本月已過週數推算', m < 0 ? 'bad' : '', 'fin:month', dl.month, '本月已過幾週嘅盈虧按比例推成一個月；箭咀同上個月比。撳去每月經營。'));
  renderLabor(); renderGoal(); if (typeof renderTask === 'function') renderTask();
  el('hUpper').textContent = { auto: '自動', show: '顯示', half: '半透明', hide: '收起' }[SET.upper];
  var lb = el('bd_log'); if (lb) lb.textContent = G.unread ? (G.unread > 99 ? '99+' : G.unread) : '';
  DOCK.forEach(function (d) { var b = el('bd_' + d[0]), def = PANEL.defs[d[0]]; if (b && def && def.badge && d[0] !== 'log') b.textContent = def.badge() || ''; });
  var vb = el('visitBar'); vb.hidden = !vis;
  if (vis) setHTML(vb, '你而家參觀緊隔籬（傳統對照店，唔用 AI）。<button class="pill on" data-act="visitBack">返自己間舖</button>');
}
/* v0.13：右上每個數撳得（去相關頁）、同上週比升跌、滑鼠提示講點計 */
function kpi(k, v, d, cls, go, dlt, tip) {
  var dd = dlt != null && isFinite(dlt) && Math.abs(dlt) >= 0.5 ? '<i class="kd ' + (dlt > 0 ? 'up' : 'dn') + '">' + (dlt > 0 ? '▲' : '▼') + Math.abs(Math.round(dlt)) + '%</i>' : '';
  return '<div class="kpi glass ' + (cls || '') + (go ? ' go' : '') + '"' + (go ? ' data-act="pgo" data-v="' + go + '"' : '') + (tip ? ' title="' + h(tip) + '"' : '') + '><div class="k">' + k + (tip ? '<span class="q">?</span>' : '') + '</div><div class="v num">' + v + dd + '</div><div class="d">' + d + '</div></div>';
}
function monthEstimate(s, wk) {
  if (!wk) return 0; var M = s.months[wk.month]; if (!M) return 0;
  var w = M.weeks || 1; return M.profit / w * (52 / 12) + M.oneOff; /* v0.16：一次性收支照計一次，唔好按週數放大 */
}
/* 左下工時：行政攤入老闆同部長；每人本週已排／可做時數 */
function renderLabor() {
  var s = stShop(), r = G.view === 'ctl' ? G.cwk : G.wk; if (!r) return;
  var avail = { K: 0, B: 0, F: 0, D: 0 };
  s.staff.forEach(function (p) { var hw = weekHours(p, 7 - r.closed), cd = canOf(p); cd.forEach(function (t, i) { avail[t] += hw / cd.length; }); });
  var rows = s.staff.map(function (p) {
    var hw = weekHours(p, 7 - r.closed), load;
    if (p.role === 'owner') { hw = r.ownerH; load = r.ownerH / 72; }
    else { var ts = canOf(p), u = 0; ts.forEach(function (t) { u = Math.max(u, avail[t] ? r.needMin[t] / 60 / avail[t] * 1.15 : 0); }); load = u; }
    var cls = load >= 0.95 ? 'r' : load >= 0.75 ? 'y' : 'g', tags = [];
    if (p.hourly) tags.push('兼職'); if (p.quit) tags.push('離職中'); if (p.weeksIn < 6) tags.push('新人'); if (p.master) tags.push('老師傅');
    var on = LV.staff[p.id] ? '' : ' off';
    return '<div class="lb-row' + on + '" data-act="staffCard" data-v="' + p.id + '"><span class="nm">' + h(p.name) + '<i>' + ROLES[p.role].name + (tags.length ? '·' + tags.join('·') : '') + '</i></span><span class="bar"><b class="' + cls + '" style="width:' + Math.min(100, load * 100) + '%"></b></span><span class="hr num">' + Math.round(hw) + 'h</span></div>';
  }).join('');
  var adm = r.adminH;
  setHTML(el('labor'), '<div class="lb-h">本週工時<span>行政 ' + adm.toFixed(0) + ' 個鐘（老闆同部長做）</span></div>' + rows);
}
/* 每週保本：舖租＋水電＋人工（連強積金）＋食材 = 基礎成本；營業額超出嘅部分 = 老闆利潤 */
function weekBase(r, full) {
  r = r || G.wk; if (!r || !r.days) return null;
  var rev = 0;
  if (full) rev = r.rev;
  else {
    for (var i = 0; i < G.d && i < r.days.length; i++) { var d = r.days[i]; if (d && d.open) rev += d.rev; }
    var rec = r.days[G.d]; if (rec && rec.open) rev += G.done[G.d] ? rec.rev : todaySoFar(rec, G.t).rev;
  }
  var fr = r.rev > 0 ? r.food / r.rev : (r.foodRate || 0.33), wage = r.wage + r.mpf, fixed = r.rent + r.util + wage;
  return { rev: rev, rent: r.rent, util: r.util, wage: wage, fr: fr, food: rev * fr, fixed: fixed, need: fixed / Math.max(0.3, 1 - fr), profit: rev * (1 - fr) - fixed };
}
function renderGoal() {
  var s = G.s, o = OPENING[s.op], gb = el('goalBar'), html = '';
  if (typeof chalHTML === 'function') html += chalHTML();
  if (o.goal.weeks && !G.goalDone) html += '<div><span><b>目標</b>　' + h(goalText(o.goal, s.dig)) + '</span><span class="gl">剩 ' + Math.max(0, o.goal.weeks - s.week + 1) + ' 週</span></div>';
  var b = G.view === 'ctl' ? null : weekBase();
  if (b) {
    var pct = Math.min(100, b.rev / Math.max(1, b.need) * 100), ok = b.rev >= b.need;
    html += '<div class="gbase' + (html ? ' sep' : '') + '"><div><span><b>本週保本</b>　$' + Math.round(b.rev).toLocaleString() + '／$' + Math.round(b.need).toLocaleString() + '</span>' +
      (ok ? '<span class="gl pos">已保本，老闆利潤 +$' + Math.round(b.profit).toLocaleString() + '</span>' : '<span class="gl">仲差 $' + Math.round(b.need - b.rev).toLocaleString() + '</span>') + '</div>' +
      '<div class="gbar' + (ok ? ' ok' : '') + '"><i style="width:' + pct.toFixed(1) + '%"></i></div>' +
      '<div class="fine">基礎成本：舖租 $' + Math.round(b.rent).toLocaleString() + '、水電 $' + Math.round(b.util).toLocaleString() + '、人工 $' + Math.round(b.wage).toLocaleString() + '、食材約 ' + Math.round(b.fr * 100) + '%（跟營業額）；超出係老闆利潤</div></div>';
  }
  if (typeof adviceHTML === 'function') html += adviceHTML();
  if (typeof tutHTML === 'function') html += tutHTML();
  gb.hidden = !html; setHTML(gb, html);
  var dl = el('deadline'); if (dl) dl.style.top = (gb.hidden ? 126 : gb.offsetTop + gb.offsetHeight + 8) + 'px';
}

/* ── 側邊面板 ── */
function defPanel(id, def) { PANEL.defs[id] = def; }
/* v0.13：返回記錄（記住捲動位置） */
PANEL.back = [];
function panelMark() { var pb = el('panel') && el('panel').querySelector('.pbody'); return { id: PANEL.id, sub: PANEL.sub, sc: pb ? pb.scrollTop : 0 }; }
function openPanel(id, sub, noHist) {
  if (PANEL.id === id && !sub) { closePanel(); return; }
  var def = PANEL.defs[id]; if (!def) return;
  if (PANEL.id && !noHist && !(PANEL.id === id && PANEL.sub === sub)) { PANEL.back.push(panelMark()); if (PANEL.back.length > 20) PANEL.back.shift(); }
  PANEL.id = id; PANEL.sub = sub || (def.subs ? def.subs[0][0] : null);
  if (G.newFeat) delete G.newFeat[id];
  if (id === 'log') G.unread = 0;
  PANEL.html = ''; el('panel').hidden = false; el('panel').classList.toggle('wide', !!def.wide); renderPanel(true); buildDock(); sfx('open');
}
function closePanel() { PANEL.id = null; PANEL.back = []; el('panel').hidden = true; buildDock(); sfx('close'); }
function panelBack() {
  var m = PANEL.back.pop(); if (!m) { if (PANEL.id) closePanel(); return; }
  var def = PANEL.defs[m.id]; if (!def) return;
  PANEL.id = m.id; PANEL.sub = m.sub; PANEL.wantScroll = m.sc; PANEL.html = '';
  el('panel').hidden = false; el('panel').classList.toggle('wide', !!def.wide); renderPanel(true); buildDock(); sfx('click');
}
/* 每頁「相關」：最常一齊用嘅幾頁（id:sub, 名） */
var PANEL_REL = {
  'biz:today': [['staff:rota', '排班'], ['space:seat', '座位'], ['ai:over', 'AI 部署']], 'biz:week': [['fin:month', '每月經營'], ['report:pay', '回本比較']],
  'biz:seg': [['plan:promo', '宣傳同優惠'], ['biz:regs', '熟客']], 'biz:regs': [['ai:earn', 'AI 熟客會員'], ['plan:price', '價錢']], 'biz:take': [['plan:take', '外賣設定']], 'biz:flow': [['report:pay', '回本比較'], ['ai:over', 'AI 部署']],
  'staff:list': [['staff:rec', '建議聘請'], ['staff:rota', '排班'], ['staff:hire', '請人']], 'staff:rec': [['staff:rota', '排班'], ['staff:hire', '請人'], ['report:pay', '回本比較']], 'staff:hire': [['staff:rec', '建議聘請'], ['staff:rota', '排班'], ['report:pay', '回本比較']], 'staff:rota': [['staff:hire', '請人'], ['biz:today', '每個鐘']],
  'fin:month': [['biz:week', '本週收支'], ['report:vs', '你同隔籬']], 'fin:cash': [['fin:loan', '貸款']], 'fin:loan': [['fin:cash', '現金流']],
  'ai:over': [['report:pay', '回本比較'], ['ai:bill', 'AI 帳單']], 'ai:adv': [['report:pay', '回本比較']], 'ai:bill': [['fin:month', '每月經營']],
  'plan:price': [['menu:card', '菜牌'], ['biz:seg', '客群']], 'plan:promo': [['biz:seg', '客群']], 'plan:supply': [['menu:sales', '銷售表']], 'plan:hours': [['staff:rota', '排班']],
  'space:seat': [['biz:today', '翻枱率']], 'space:kitchen': [['menu:card', '菜牌']], 'menu:card': [['plan:price', '價錢'], ['menu:sales', '銷售表']], 'menu:sales': [['plan:supply', '入貨']],
  'report:vs': [['fin:month', '每月經營']], 'report:pay': [['ai:over', 'AI 部署'], ['staff:hire', '請人'], ['space:kitchen', '廚房']]
};
function subName(id, sub) { var d = PANEL.defs[id]; if (!d) return ''; var x = (d.subs || []).filter(function (s) { return s[0] === sub; })[0]; return d.title + (x ? ' › ' + x[1] : ''); }
function renderPanel(force) {
  var def = PANEL.defs[PANEL.id]; if (!def || !G) return;
  var p = el('panel'), cur = (def.subs || []).filter(function (s) { return s[0] === PANEL.sub; })[0];
  var rel = PANEL_REL[PANEL.id + ':' + PANEL.sub] || [];
  var head = '<div class="ph">' + (PANEL.back.length ? '<button class="pback" data-act="pback" title="返上一頁（Backspace）">‹ 返回</button>' : '') + '<h2>' + h(def.title) + (cur ? '<span class="crumb"> › ' + h(cur[1]) + '</span>' : '') + '</h2><button class="x" data-act="closePanel" aria-label="關閉">×</button></div>' +
    (def.subs ? '<div class="subs">' + def.subs.map(function (s) { var b = s[2] ? s[2]() : ''; return '<button class="sub' + (PANEL.sub === s[0] ? ' on' : '') + '" data-act="sub" data-v="' + s[0] + '">' + s[1] + (b ? '<em>' + h(b) + '</em>' : '') + '</button>'; }).join('') + '</div>' : '') +
    (rel.length ? '<div class="prel"><span>相關</span>' + rel.map(function (x) { return '<button class="mini" data-act="pgo" data-v="' + x[0] + '">' + h(x[1]) + '</button>'; }).join('') + '</div>' : '');
  var body = def.render(PANEL.sub);
  var html = head + '<div class="pbody">' + body + '</div>';
  if (!force && html === PANEL.html) return;
  /* 冇變就唔重砌；滑鼠喺面板入面撳緊嘢就遲啲先砌 */
  if (!force && PANEL.hover && Date.now() - PANEL.hover < 1200 && PANEL.lastBody === body) return;
  var pb = p.querySelector('.pbody'), sc = pb ? pb.scrollTop : 0, keepSub = pb && PANEL.lastSub === PANEL.sub;
  PANEL.html = html; PANEL.lastBody = body; PANEL.lastSub = PANEL.sub;
  p.innerHTML = html;
  if (typeof linkNames === 'function') safeCall('linkNames', function () { linkNames(p.querySelector('.pbody')); });
  if (def.after) def.after(PANEL.sub);
  /* 捲動位置喺最後先還原（圖表畫完先夠高） */
  var nb = p.querySelector('.pbody');
  if (PANEL.wantScroll != null) { nb.scrollTop = PANEL.wantScroll; PANEL.wantScroll = null; } else if (keepSub) nb.scrollTop = sc;
}

/* ── 提示同彈窗（排隊逐個出，彈住時間暫停） ── */
function toast(msg, kind) {
  var t = el('toasts'); if (!t) return;
  var d = document.createElement('div'); d.className = 'toast ' + (kind || ''); d.textContent = msg; t.appendChild(d);
  setTimeout(function () { d.classList.add('out'); setTimeout(function () { rm2(d); }, 400); }, 4200);
  while (t.children.length > 4) rm2(t.firstChild);
}
function rm2(n) { if (n && n.parentNode) n.parentNode.removeChild(n); }
var MQ = [];
function showModal(m) {
  if (window.NOPOP && !m.force) { if (m.auto) m.auto(); return; }
  MQ.push(m); if (!G || !G.modal) nextModal();
}
function nextModal() {
  var m = MQ.shift(), w = el('modalWrap');
  if (!m) { if (G) G.modal = null; w.hidden = true; w.innerHTML = ''; return; }
  if (G) G.modal = m.title;
  w.hidden = false;
  w.innerHTML = '<div class="modal glass' + (m.wide ? ' wide' : '') + '"><div class="mh"><h2>' + h(m.title) + '</h2>' + (m.noClose ? '' : '<button class="x" data-act="modalClose">×</button>') + '</div><div class="mb">' + m.html + '</div>' +
    (m.buttons && !m.noFoot ? '<div class="mf">' + m.buttons.map(function (b, i) { return '<button class="btn' + (b.primary ? ' pri' : '') + '"' + (b.disabled ? ' disabled title="' + h(b.why || '') + '"' : '') + ' data-act="modalBtn" data-v="' + i + '">' + h(b.label) + '</button>'; }).join('') + '</div>' : '') + '</div>';
  w._m = m; sfx('open');
}
ACT.modalBtn = function (b) { var m = el('modalWrap')._m, bt = m.buttons[+b.dataset.v]; if (bt.fn) bt.fn(); if (!bt.keep) nextModal(); };
ACT.modalClose = function () { var m = el('modalWrap')._m; if (m && m.onClose) m.onClose(); nextModal(); };

/* ── 動作 ── */
ACT.speed = function (b) { var v = +b.dataset.v; if (v === 0) G.paused = !G.paused; else { G.speed = v; G.paused = false; } renderHUD(); sfx('click'); };
ACT.panel = function (b) { openPanel(b.dataset.v); };
ACT.closePanel = closePanel;
ACT.sub = function (b) { if (PANEL.sub !== b.dataset.v) { PANEL.back.push(panelMark()); if (PANEL.back.length > 20) PANEL.back.shift(); } PANEL.sub = b.dataset.v; renderPanel(true); sfx('click'); };
ACT.pback = function () { panelBack(); };
ACT.pgo = function (b) { var v = b.dataset.v.split(':'); openPanel(v[0], v[1]); };
ACT.upper = function () { var o = ['auto', 'show', 'half', 'hide']; SET.upper = o[(o.indexOf(SET.upper) + 1) % 4]; saveSet(); applyUpper(SET.upper); renderHUD(); };
ACT.camOut = function () { W3.camT = { x: 0, z: 0, yaw: 0.35, pitch: 0.62, dist: 36 }; SET.upper = 'show'; applyUpper('show'); };
ACT.camReset = function () { camReset(); };
ACT.settings = function () { openSettings(); };
ACT.visitBack = function () { G.view = 'me'; liveSwap(); renderHUD(); toast('返咗自己間舖'); };
ACT.staffCard = function (b) { openPanel('staff', 'list'); PANEL.focus = +b.dataset.v; renderPanel(true); };

document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  var f = ACT[b.dataset.act]; if (f) { f(b, e); }
});
document.addEventListener('pointerover', function (e) { if (e.target.closest && e.target.closest('#panel')) PANEL.hover = Date.now(); });
document.addEventListener('keydown', function (e) {
  if (!G || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
  if (e.key === ' ') { e.preventDefault(); G.paused = !G.paused; renderHUD(); }
  else if (e.key >= '1' && e.key <= '4') { G.speed = +e.key; G.paused = false; renderHUD(); }
  else if (e.key === 'Escape') { if (!el('modalWrap').hidden) ACT.modalClose(); else if (PANEL.id) closePanel(); else openSettings(); }
  else { var d = DOCK.filter(function (x) { return x[2].toLowerCase() === e.key.toLowerCase(); })[0]; if (d && PANEL.defs[d[0]] && !e.ctrlKey && !e.metaKey && 'wasdqerf'.indexOf(e.key.toLowerCase()) < 0) openPanel(d[0]); }
}, true);

/* ── 設定（Esc） ── */
function openSettings() {
  var inGame = G && !G.title;
  showModal({
    title: '設定', force: true,
    html: '<div class="set">' +
      (inGame ? '<div class="set-row"><button class="btn pri" data-act="modalClose">繼續</button><button class="btn" data-act="visitCtl">參觀隔籬（傳統對照店）</button><button class="btn" data-act="toMenu">返主選單（會存檔）</button></div>' +
        (G.demo || G.chal3 ? '' : '<div class="set-row"><span class="lab">存檔</span><button class="btn" data-act="saveNow">即刻存（位 ' + (G.slot || 1) + '）</button><button class="btn" data-act="exportNow">匯出存檔</button><button class="btn" data-act="openKeys">快捷鍵（?）</button><button class="btn" data-act="openFind">搵功能（/）</button></div>') : '') +
      setLang() + setSound() +
      '<div class="set-row"><label><input type="checkbox" data-set="skip"' + (SET.skip ? ' checked' : '') + '> 非營業時間快啲過</label><label><input type="checkbox" data-set="labels"' + (SET.labels ? ' checked' : '') + '> 顯示標籤</label><label><input type="checkbox" data-set="tut"' + (SET.tut !== false ? ' checked' : '') + '> 新手任務</label></div>' +
      '<div class="set-row"><button class="btn" data-act="camReset">重設視角</button></div>' +
      '<p class="fine">顯示卡：' + h(W3.gpu || '未知') + '。如果用緊內置顯示卡：Windows 設定 › 系統 › 顯示器 › 圖形 › 揀瀏覽器 › 高效能。</p></div>'
  });
}
function setLang() { return '<div class="set-row"><span class="lab">語言</span>' + [['yue', '粵語'], ['zh', '繁體中文'], ['en', 'English']].map(function (l) { return '<button class="pill' + (SET.lang === l[0] ? ' on' : '') + '" data-act="lang" data-v="' + l[0] + '">' + l[1] + '</button>'; }).join('') + '</div>'; }
function setSound() {
  return '<div class="set-row"><span class="lab">背景音樂</span><label><input type="checkbox" data-set="music"' + (SET.music ? ' checked' : '') + '> 開</label><input type="range" min="0" max="100" value="' + Math.round(SET.musicVol * 100) + '" data-vol="musicVol"><output class="num">' + Math.round(SET.musicVol * 100) + '%</output></div>' +
    '<div class="set-row"><span class="lab">音效</span><label><input type="checkbox" data-set="sfx"' + (SET.sfx ? ' checked' : '') + '> 開</label><input type="range" min="0" max="100" value="' + Math.round(SET.sfxVol * 100) + '" data-vol="sfxVol"><output class="num">' + Math.round(SET.sfxVol * 100) + '%</output></div>';
}
ACT.lang = function (b) { SET.lang = b.dataset.v; saveSet(); if (typeof i18nApply === 'function') i18nApply(); document.querySelectorAll('[data-act=lang]').forEach(function (x) { x.classList.toggle('on', x.dataset.v === SET.lang); }); };
ACT.visitCtl = function () { nextModal(); G.view = 'ctl'; liveSwap(); renderHUD(); toast('參觀緊隔籬：佢同你一樣嘅收費同營業時間，但唔用 AI，做唔切先請人'); };
ACT.toMenu = function () { saveGame(); nextModal(); toTitle(); };
/* 拉條：唔用 data-act（撳掣會重砌），用 input／change */
document.addEventListener('input', function (e) { var t = e.target; if (t.dataset && t.dataset.vol) { SET[t.dataset.vol] = t.value / 100; if (t.nextElementSibling) t.nextElementSibling.textContent = t.value + '%'; if (typeof soundApply === 'function') soundApply(); } });
document.addEventListener('change', function (e) {
  var t = e.target;
  if (t.dataset && t.dataset.vol) { saveSet(); if (t.dataset.vol === 'sfxVol') sfx('click', true); }
  if (t.dataset && t.dataset.set) { SET[t.dataset.set] = t.checked; saveSet(); if (typeof soundApply === 'function') soundApply(); }
});

/* ── 主選單：左邊面板、右邊見到舖頭（背景係一局真係運行緊嘅遊戲） ── */
var TITLE = { sel: null, dig: 0 };
function renderTitle() {
  var sv = loadSave(), t = el('title');
  t.hidden = false;
  var o = TITLE.sel ? OPENING[TITLE.sel] : null;
  t.innerHTML = '<div class="tp glass">' +
    '<div class="tp-top"><div><div class="brand">hoslab · ' + VERSION + '</div><h1>AI 重構茶餐廳</h1><p class="lead">睇清楚 AI 可以接手茶記邊啲工作、要幾錢、邊度一定要人把關。</p></div><button class="pill" data-act="settings">設定</button></div>' +
    (sv ? '<button class="cont" data-act="continue"><b>繼續上次</b><span>位 ' + sv.slot + ' · ' + h(sv.G.s.name) + ' · ' + h(isoOf(sv.G.wk.days[sv.G.d] ? sv.G.wk.days[sv.G.d].day : sv.G.s.day)) + ' · 現金 ' + $m(sv.G.s.cash) + '</span></button>' : '') +
    (typeof slotsHTML === 'function' ? slotsHTML() : '') +
    '<div class="ops">' + OPENINGS.map(function (x) {
      var b = x.base ? OPENING[x.base] : x, n = x.keepStaff ? x.keepStaff.length - 1 : b.staff.length - 1;
      return '<button class="op' + (TITLE.sel === x.id ? ' on' : '') + '" data-act="pickOp" data-v="' + x.id + '"><i style="background:' + x.color + '"></i><span class="on1"><b>' + h(x.name) + '</b><em>' + h(x.place) + '</em></span><span class="on2">難度 ' + x.diff + '<br>' + (n + 1) + ' 人 · ' + $m(b.cash) + '</span></button>';
    }).join('') + '</div>' +
    (o ? '<div class="opd"><p>' + h(o.story) + '</p><p><b>主要客群：</b>' + h(openMix(o)) + '</p><p><b>目標：</b>' + h(goalText(o.goal, !o.aiStart && TITLE.dig)) + '</p>' + (o.aiStart ? '' : digHTML()) + '<button class="btn pri big" data-act="startOp" data-v="' + o.id + '">開始</button></div>' : '<p class="fine">揀一個開局睇詳情。</p>') +
    '<div class="tp-bot"><button class="btn" data-act="demo">示範模式</button><button class="btn" data-act="sandbox">沙盒模擬器</button></div>' +
    '<p class="fine">數字係示範估算或者有來源（見「沙盒模擬器 › 數據來源同假設」）。非牟利，用嚟拍片。</p></div>';
}
ACT.pickOp = function (b) { TITLE.sel = b.dataset.v; renderTitle(); sfx('click'); };
ACT.startOp = function (b) { startGame(b.dataset.v, { dig: OPENING[b.dataset.v].aiStart ? 0 : TITLE.dig }); };
/* v0.22 開局揀有冇數位化（L1） */
function digFee() { return START_L1.reduce(function (a, id) { return a + DEPT[id].levels[0].fee; }, 0); }
function digNames() { return START_L1.map(function (id) { return DEPT[id].levels[0].title; }).join('、'); }
function digHTML() {
  var on = TITLE.dig ? 1 : 0;
  return '<div class="digsel"><b>開局有冇數位化（L1）</b><div class="chips" role="group" aria-label="開局有冇數位化">' + ['未數位化', '已經數位化'].map(function (n, i) { return '<button class="chip' + (on === i ? ' on' : '') + '" aria-pressed="' + (on === i) + '" data-act="pickDig" data-v="' + i + '">' + n + '</button>'; }).join('') + '</div><p class="fine">' +
    (on ? '較易。已經有：' + digNames() + '。唔使再俾建置費，每月月費 ' + $m(digFee()) + '。邊幾樣算已經有係示範估算。' + (OPENING[TITLE.sel].goal.keepDig ? '熟客留存目標提高到 ' + Math.round(OPENING[TITLE.sel].goal.keepDig * 100) + '%。' : '') : '原本難度。好似好多大排檔咁，全部靠紙筆同把口；想要 L1 就入去之後逐個買。') + '</p></div>';
}
ACT.pickDig = function (b) { var q = document.querySelector('#title .tp'), y = q ? q.scrollTop : 0; TITLE.dig = +b.dataset.v; renderTitle(); q = document.querySelector('#title .tp'); if (q) q.scrollTop = y; sfx('click'); }; /* 重畫唔好跳返上頂 */
ACT.continue = function () { var sv = loadSave(); if (sv) resumeGame(sv.G); };
ACT.sandbox = function () { el('title').hidden = true; el('sbWrap').hidden = false; el('sb').innerHTML = ''; sbRender(); };
ACT.sbBack = function () { el('sbWrap').hidden = true; renderTitle(); };

/* 開局主要客群（熟客到店＋過路客，按每週人次） */
function openMix(o) {
  var b = o.base ? OPENING[o.base] : o, v = [], tot = 0;
  SEGS.forEach(function (g) { var x = (b.regs[g.id] || 0) * g.visits + (b.walk[g.id] || 0) * 7; v.push([g.name, x]); tot += x; });
  v.sort(function (a, c) { return c[1] - a[1]; });
  var pull = o.tourPull != null ? o.tourPull : b.tourPull;
  return v.filter(function (x) { return x[1] / tot >= 0.03; }).map(function (x) { return x[0] + ' ' + Math.round(x[1] / tot * 100) + '%'; }).join('、') + (pull >= 0.8 ? '；附近多遊客' : pull <= 0.15 ? '；附近冇乜遊客' : '');
}
