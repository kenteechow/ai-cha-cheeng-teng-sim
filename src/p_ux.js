/* p_ux.js — v0.13 跳轉同易用（skill 4.8）：
   待處理（dock 第一）、員工名同熟客名變連結、搵功能（/）、快捷鍵表（?）、[ ] 轉分頁、Shift＋數字開 dock、Backspace 返回、
   右上同上週比升跌、「新」字只出兩週。返回同「相關」掣喺 p_ui.js 嘅 renderPanel。 */

/* ── 右上升跌（%）：現金比上週尾、今日客比上星期同日同一個鐘、口碑比上週、本月比上月 ── */
function kpiDelta(s, cash, m, vis) {
  var out = {}; if (vis || !s.hist) return out;
  var H = s.hist, prev = H.length >= 2 ? H[H.length - 2] : null; /* hist 最尾一個係今週（引擎預先計好） */
  function pct(a, b) { return Math.abs(b) > 1 ? (a - b) / Math.abs(b) * 100 : null; }
  if (prev) { out.cash = pct(cash, prev.cash); out.rep = pct(s.rep, prev.rep); }
  var pd = G.pwk && G.pwk[G.d], rec = recNow();
  if (pd && pd.open && rec && rec.open) { var a = todaySoFar(rec, G.t).cust, b = todaySoFar(pd, G.t).cust; if (b >= 5) out.cust = pct(a, b); }
  if (G.wk) { var pm = s.months[G.wk.month - 1]; if (pm && pm.weeks >= 4) { var pp = pm.profit + pm.oneOff; if (Math.abs(pp) > 2000) out.month = pct(m, pp); } }
  return out;
}
/* 記低上星期逐日（每個鐘比較用） */
var _bwUx = beginWeek;
beginWeek = function () {
  if (G && G.wk && G.wk.days) G.pwk = G.wk.days.map(function (d) { return { open: d.open, rev: d.rev, slot: d.slot }; });
  _bwUx();
};

/* ── 待處理 ── */
var TODO = { at: 0, items: [] };
function todoItems(force) {
  if (!G || !G.s || G.title) return [];
  if (!force && Date.now() - TODO.at < 3000) return TODO.items; /* 最多每三秒重計 */
  var s = G.s, out = [];
  function add(lv, text, btn, go, act) { out.push({ lv: lv, text: text, btn: btn, go: go, act: act }); }
  var cash = cashNow('me');
  if (cash < 0) add('r', '現金係負數（' + $m(cash) + '）；跌穿 −$200,000 銀行唔再借，要執笠', '去貸款', 'fin:loan');
  else if (cash < s.shop.rent) add('y', '現金得 ' + $m(cash) + '，唔夠交一個月租（' + $m(s.shop.rent) + '）', '去現金流', 'fin:cash');
  var T = G.task; if (T && !T.done && !T.bought) add('r', '限期任務「' + T.name + '」未入貨，' + isoOf(T.due) + ' 08:00 交', '一撳落單 ' + $m(T.cost), null, 'taskBuy');
  var quit = s.staff.filter(function (p) { return p.quit; });
  if (quit.length) add('r', quit.map(function (p) { return p.name; }).join('、') + ' 離職中，要請人頂', '去請人', 'staff:hire');
  if (s.hyg < 60) add('r', '衛生分得 ' + Math.round(s.hyg) + '：食環署巡查會扣分，累積 15 分停牌', '去設備', 'space:equip');
  if (typeof rotaGaps === 'function' && G.wk) {
    var gaps = 0, first = ''; for (var d = G.d; d < 7; d++) { var day = G.wk.days[d]; if (!day) continue; var g = rotaGaps(s, day.dow).filter(function (x) { return !x.covered; }); gaps += g.length; if (g.length && !first) first = '星期' + WEEKDAY_ZH[day.dow] + SLOT_NAME[g[0].slot] + AREA_NAME[g[0].area]; }
    if (gaps) add('y', '今個星期仲有 ' + gaps + ' 個時段唔夠人（例如' + first + '），會走客同加班', '去排班', 'staff:rota');
  }
  var low = s.staff.filter(function (p) { return p.role !== 'owner' && !p.temp && !p.quit && p.morale < 45; });
  if (low.length) add('y', low.map(function (p) { return p.name; }).slice(0, 3).join('、') + ' 士氣低（45 以下），容易辭職', '去員工', 'staff:list');
  if (typeof quitRisk === 'function') {
    var risk = s.staff.filter(function (p) { return p.role !== 'owner' && !p.temp && !p.quit && p.morale >= 45 && quitRisk(s, p).lv >= 2; });
    if (risk.length) add('y', risk.map(function (p) { return p.name; }).slice(0, 3).join('、') + ' 辭職風險高：' + quitRisk(s, risk[0]).why, '去員工', 'staff:list');
  }
  if (G.named && G.named.op === s.op) {
    var rr = G.named.list.filter(function (c) { return c.st === 'risk'; });
    if (rr.length) add('y', '熟客 ' + rr.map(function (c) { return c.name; }).slice(0, 3).join('、') + ' 就快唔嚟', '去熟客', 'biz:regs');
  }
  var seen = {}; out.forEach(function (x) { seen[x.go] = 1; });
  if (G.advice && G.advice.list) G.advice.list.slice(0, 3).forEach(function (x) { var go = x.go[0] + ':' + x.go[1]; if (x.k === 'staff' || x.k === 'hyg' || seen[go]) return; seen[go] = 1; add('y', '顧問：' + x.text, x.btn, go); });
  /* 下星期一先生效 */
  if (s.shop.layoutNext) add('i', '下星期一起座位改做 ' + layoutSeats(s.shop.layoutNext) + ' 個（新擺位）', '去座位', 'space:seat');
  if (s.shop.kitNext) add('i', '下星期一起用新廚房擺位', '去廚房', 'space:kitchen');
  if (s.shop.eqNext) add('i', '下星期一起裝好新設備', '去設備', 'space:equip');
  if (s.tempsNext && s.tempsNext.length) add('i', '下星期有 ' + s.tempsNext.length + ' 更替更', '去請人', 'staff:hire');
  (s.pending || []).forEach(function (p) { add('i', 'AI「' + DEPT[p.id].name + '」L' + p.to + ' 部署緊，大約 ' + Math.max(1, p.ready - s.week + 1) + ' 週後上線（頭四週磨合）', '去 AI', 'ai:over'); });
  var nw = s.staff.filter(function (p) { return !p.temp && p.weeksIn < 2 && p.role !== 'owner'; });
  if (nw.length) add('i', '新人 ' + nw.map(function (p) { return p.name; }).join('、') + ' 啱返工，做多幾週先知性格', '去員工', 'staff:list');
  TODO.at = Date.now(); TODO.items = out;
  return out;
}
function todoRow(x) {
  return '<div class="todo lv-' + x.lv + '"><span class="tdot" aria-hidden="true"></span><span class="tt">' + h(x.text) + '</span>' +
    (x.act ? '<button class="btn sm" data-act="' + x.act + '">' + h(x.btn) + '</button>' : x.go ? '<button class="btn sm" data-act="pgo" data-v="' + x.go + '">' + h(x.btn) + '</button>' : '') + '</div>';
}
defPanel('todo', {
  title: '待處理',
  badge: function () { var n = todoItems().filter(function (x) { return x.lv !== 'i'; }).length; return n || ''; },
  render: function () {
    var L = todoItems(true), now = L.filter(function (x) { return x.lv !== 'i'; }), nx = L.filter(function (x) { return x.lv === 'i'; });
    return '<div class="card"><b>要處理（' + now.length + '）</b>' + (now.length ? now.map(todoRow).join('') : '<p class="fine">暫時冇要即刻處理嘅嘢。</p>') + '</div>' +
      '<div class="card"><b>已經安排、下星期一先生效（' + nx.length + '）</b>' + (nx.length ? nx.map(todoRow).join('') : '<p class="fine">冇。改排班、擺位、請替更、部署 AI 都係下星期一先計入引擎。</p>') + '</div>' +
      (typeof tutPanelHTML === 'function' ? tutPanelHTML() : '') +
      '<p class="fine">紅色要即刻處理；黃色會慢慢蝕錢或者走人；灰色係你已經做咗、等緊生效。dock 上面個數只計紅同黃。快捷鍵：T。</p>';
  }
});
DOCK.unshift(['todo', '待處理', 'T']);

/* ── 員工名、熟客名喺任何頁都係連結（掣、更表、輸入框入面唔加） ── */
function reEsc(x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function linkNames(root) {
  if (!root || !G || !G.s || G.title) return;
  var s = stShop(), list = [], key = PANEL.id + ':' + PANEL.sub;
  if (key !== 'staff:list') (s.staff || []).forEach(function (p) { if (p.name && p.name.length >= 2) list.push([p.name, 'goStaff', p.id]); });
  if (key !== 'biz:regs' && G.view !== 'ctl' && G.named && G.named.op === s.op) G.named.list.forEach(function (c, i) { if (c.name && c.name.length >= 2) list.push([c.name, 'goReg', i]); });
  if (!list.length) return;
  list.sort(function (a, b) { return b[0].length - a[0].length; });
  var map = {}; list.forEach(function (x) { if (!map[x[0]]) map[x[0]] = x; });
  var re = new RegExp(list.map(function (x) { return reEsc(x[0]); }).join('|'), 'g');
  var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), nodes = [], n;
  while ((n = tw.nextNode())) { var pe = n.parentNode; if (pe && pe.closest && !pe.closest('button,a,input,select,textarea,label,option,[data-act],.rota,.nolink,svg,canvas,summary')) { re.lastIndex = 0; if (re.test(n.nodeValue)) nodes.push(n); } }
  nodes.forEach(function (t) {
    var txt = t.nodeValue, fr = document.createDocumentFragment(), last = 0, m; re.lastIndex = 0;
    while ((m = re.exec(txt))) {
      if (m.index > last) fr.appendChild(document.createTextNode(txt.slice(last, m.index)));
      var x = map[m[0]], sp = document.createElement('span'); sp.className = 'nlink'; sp.dataset.act = x[1]; sp.dataset.v = x[2]; sp.textContent = m[0]; sp.title = x[1] === 'goStaff' ? '去員工名單' : '去熟客名單';
      fr.appendChild(sp); last = m.index + m[0].length;
    }
    if (last < txt.length) fr.appendChild(document.createTextNode(txt.slice(last)));
    t.parentNode.replaceChild(fr, t);
  });
}
function flashCard(sel, idx) {
  setTimeout(function () {
    var c = idx != null ? el('panel').querySelectorAll(sel)[idx] : el('panel').querySelector(sel); if (!c) return;
    c.scrollIntoView({ block: 'center' }); c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash');
    setTimeout(function () { c.classList.remove('flash'); }, 1700);
  }, 40);
}
ACT.goStaff = function (b) { openPanel('staff', 'list'); PANEL.focus = +b.dataset.v; renderPanel(true); flashCard('.card.staff.hi'); };
ACT.goReg = function (b) { openPanel('biz', 'regs'); renderPanel(true); flashCard('.regc', +b.dataset.v); };

/* ── 搵功能（/）：面板分頁、員工、熟客、設定 ── */
var FIND = { sel: 0, list: [] };
function findAll() {
  var out = [];
  DOCK.forEach(function (d) { var def = PANEL.defs[d[0]]; if (!def) return; if (!def.subs) out.push({ t: def.title, v: 'p:' + d[0] + ':' }); (def.subs || []).forEach(function (s) { out.push({ t: def.title + ' › ' + s[1], v: 'p:' + d[0] + ':' + s[0] }); }); });
  var s = stShop(); s.staff.forEach(function (p) { out.push({ t: '員工：' + p.name + '（' + ROLES[p.role].name + '）', v: 's:' + p.id }); });
  if (G.named && G.named.op === s.op) G.named.list.forEach(function (c, i) { out.push({ t: '熟客：' + c.name + '（' + c.habit + '）', v: 'r:' + i }); });
  [['設定', 'x:settings'], ['參觀隔籬（傳統對照店）', 'x:visit'], ['快捷鍵', 'x:keys'], ['存檔', 'x:save']].forEach(function (x) { out.push({ t: x[0], v: x[1] }); });
  return out;
}
function findRender(q) {
  q = (q || '').trim().toLowerCase();
  var all = findAll(), words = q.split(/\s+/).filter(Boolean);
  FIND.list = all.filter(function (x) { var t = x.t.toLowerCase(); return words.every(function (w) { return t.indexOf(w) >= 0; }); }).slice(0, 14);
  FIND.sel = Math.min(FIND.sel, Math.max(0, FIND.list.length - 1));
  var L = el('findList'); if (!L) return;
  L.innerHTML = FIND.list.length ? FIND.list.map(function (x, i) { return '<button class="findi' + (i === FIND.sel ? ' on' : '') + '" data-act="findGo" data-v="' + h(x.v) + '">' + h(x.t) + '</button>'; }).join('') : '<p class="fine">搵唔到。試吓「排班」「回本」「熟客」或者員工名。</p>';
}
function openFind() {
  if (!G || G.title || G.modal) return;
  FIND.sel = 0;
  showModal({ title: '搵功能', force: true, html: '<input id="findQ" class="findq" type="text" placeholder="打字搵：例如 排班、回本、阿珍" autocomplete="off"><div id="findList" class="findl"></div><p class="fine">↑↓ 揀、Enter 去、Esc 關。搵到面板分頁、員工同熟客。</p>' });
  setTimeout(function () { var i = el('findQ'); if (i) { i.focus(); findRender(''); } }, 0);
}
function findGo(v) {
  nextModal();
  var p = v.split(':');
  if (p[0] === 'p') openPanel(p[1], p[2] || null);
  else if (p[0] === 's') ACT.goStaff({ dataset: { v: p[1] } });
  else if (p[0] === 'r') ACT.goReg({ dataset: { v: p[1] } });
  else if (p[1] === 'settings') openSettings();
  else if (p[1] === 'visit') ACT.visitCtl();
  else if (p[1] === 'keys') openKeys();
  else if (p[1] === 'save') { saveGame(); toast('已經存咗喺存檔位 ' + (G.slot || 1)); }
}
ACT.findGo = function (b) { findGo(b.dataset.v); };
document.addEventListener('input', function (e) { if (e.target && e.target.id === 'findQ') { FIND.sel = 0; findRender(e.target.value); } });
document.addEventListener('keydown', function (e) {
  if (!e.target || e.target.id !== 'findQ') return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); FIND.sel = clamp(FIND.sel + (e.key === 'ArrowDown' ? 1 : -1), 0, Math.max(0, FIND.list.length - 1)); findRender(e.target.value); }
  else if (e.key === 'Enter') { e.preventDefault(); var x = FIND.list[FIND.sel]; if (x) findGo(x.v); }
  else if (e.key === 'Escape') { e.preventDefault(); ACT.modalClose(); }
});

/* ── 快捷鍵表（?）；之後嘅模組可以加入 KEYS_EXTRA ── */
var KEYS_EXTRA = [];
function openKeys() {
  if (!G || G.title) return;
  var dk = DOCK.filter(function (d) { return PANEL.defs[d[0]]; });
  var rows = [['空白鍵', '暫停／繼續'], ['1–4', '速度 1×、3×、10×、30×'], ['/', '搵功能（面板、員工、熟客）'], ['?', '呢個快捷鍵表'], ['Esc', '關彈窗、關面板、開設定'], ['Backspace', '面板返上一頁'], ['[ ]', '面板轉上／下一個分頁'],
    ['Shift＋1–' + Math.min(9, dk.length), '開 dock 第幾個面板'], ['WASD／QE／RF', '移動、轉、縮放鏡頭']].concat(KEYS_EXTRA);
  dk.forEach(function (d) { rows.push([d[2], '開「' + PANEL.defs[d[0]].title + '」']); });
  showModal({ title: '快捷鍵', force: true, html: '<div class="keys">' + rows.map(function (r) { return '<kbd>' + h(r[0]) + '</kbd><span>' + h(r[1]) + '</span>'; }).join('') + '</div>', buttons: [{ label: '知道', primary: true }] });
}
document.addEventListener('keydown', function (e) {
  if (!G || G.title || e.ctrlKey || e.metaKey || e.altKey) return;
  var tg = e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return;
  if (!el('modalWrap').hidden) return;
  if (e.key === '/') { e.preventDefault(); openFind(); }
  else if (e.key === '?') { e.preventDefault(); openKeys(); }
  else if (e.key === 'Backspace') { if (PANEL.id) { e.preventDefault(); panelBack(); } }
  else if ((e.key === '[' || e.key === ']') && PANEL.id) {
    var subs = PANEL.defs[PANEL.id].subs; if (!subs) return;
    var i = subs.map(function (s) { return s[0]; }).indexOf(PANEL.sub), j = (i + (e.key === ']' ? 1 : -1) + subs.length) % subs.length;
    ACT.sub({ dataset: { v: subs[j][0] } });
  }
  else if (e.shiftKey && /^Digit[1-9]$/.test(e.code)) { var d = DOCK.filter(function (x) { return PANEL.defs[x[0]]; })[+e.code.slice(5) - 1]; if (d) { e.preventDefault(); e.stopPropagation(); if (PANEL.id !== d[0]) openPanel(d[0]); } }
}, true);
ACT.openFind = function () { openFind(); };
ACT.openKeys = function () { openKeys(); };

/* ── 「新」字只喺頭兩週出 ── */
var _owsUx = onWeekStart;
onWeekStart = function () {
  _owsUx();
  if (!G || !G.newFeat || !G.s) return;
  for (var k in G.newFeat) { var v = G.newFeat[k]; if (v === true) G.newFeat[k] = G.s.week; else if (typeof v === 'number' && G.s.week - v >= 2) delete G.newFeat[k]; }
};

/* ── 日誌：每次顯示 60 條，可以再顯示 ── */
var LOGN = 60;
PANEL.defs.log.render = function (sub) {
  var L = G.log.filter(function (x) { return sub === 'all' || x.cat === sub || (sub === 'day' && (x.cat === 'week' || x.cat === 'month')); });
  if (!L.length) return '<p class="fine">未有紀錄。</p>';
  return '<ul class="log">' + L.slice(0, LOGN).map(function (x) { return '<li class="c-' + x.cat + (x.imp ? ' imp' : '') + '"><span class="at num">' + h(x.at) + '</span><b>' + h(x.tag) + '</b>' + h(x.text) + '</li>'; }).join('') + '</ul>' +
    (L.length > LOGN ? '<div class="row"><span class="fine">顯示緊 ' + LOGN + '／' + L.length + ' 條</span><button class="btn sm" data-act="logMore">再顯示 60 條</button><button class="btn sm" data-act="logAll">全部顯示</button></div>' : '');
};
ACT.logMore = function () { LOGN += 60; renderPanel(true); };
ACT.logAll = function () { LOGN = 9999; renderPanel(true); };
