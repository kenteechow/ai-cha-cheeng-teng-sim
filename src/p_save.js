/* p_save.js — v0.13 存檔位（三個）、匯出匯入、新手任務。
   存檔 key 喺 p_game.js（位 1 沿用舊 key）。示範同三分鐘挑戰唔存檔。 */

/* ── 揀位：未揀就用第一個空位；冇空位就用最耐冇郁嗰個（開局前會講明會蓋咗邊個） ── */
function pickSlot() {
  var old = 1, oldAt = Infinity;
  for (var i = 1; i <= SAVE_SLOTS; i++) { var o = loadSlot(i); if (!o) return i; if ((o.at || 0) < oldAt) { oldAt = o.at || 0; old = i; } }
  return old;
}
function slotInfo(o) {
  if (!o) return '空';
  var g = o.G, day = g.wk && g.wk.days && g.wk.days[g.d] ? g.wk.days[g.d].day : g.s.day;
  return g.s.name + ' · 第 ' + Math.max(1, g.s.week) + ' 週（' + isoOf(day) + '）· 現金 ' + $m(g.s.cash);
}
function slotsHTML() {
  if (!TITLE.slot) TITLE.slot = pickSlot();
  var rows = '';
  for (var i = 1; i <= SAVE_SLOTS; i++) {
    var o = loadSlot(i);
    rows += '<div class="slot' + (TITLE.slot === i ? ' on' : '') + '"><button class="pill' + (TITLE.slot === i ? ' on' : '') + '" data-act="slotPick" data-v="' + i + '" title="新開局會存喺呢個位">位 ' + i + '</button><span class="si">' + h(slotInfo(o)) + '</span>' +
      (o ? '<button class="mini" data-act="slotLoad" data-v="' + i + '">讀取</button><button class="mini" data-act="slotExport" data-v="' + i + '">匯出</button><button class="mini' + (TITLE.del === i ? ' warnb' : '') + '" data-act="slotDel" data-v="' + i + '">' + (TITLE.del === i ? '再撳確認刪除' : '刪除') + '</button>' : '') + '</div>';
  }
  var cur = loadSlot(TITLE.slot);
  return '<details class="slots"' + (TITLE.slotsOpen ? ' open' : '') + '><summary><b>存檔位</b><span class="fine">新開局存入：位 ' + TITLE.slot + (cur ? '（會蓋咗「' + h(cur.G.s.name) + '」）' : '（空）') + '</span></summary>' + rows +
    '<div class="row"><button class="mini" data-act="slotImport">匯入存檔（.json）</button><input type="file" id="slotFile" accept=".json,application/json" hidden><span class="fine">匯入會放入揀咗嗰個位（要係空位）。</span></div></details>';
}
ACT.slotPick = function (b) { TITLE.slot = +b.dataset.v; TITLE.del = 0; TITLE.slotsOpen = true; renderTitle(); sfx('click'); };
ACT.slotLoad = function (b) { var n = +b.dataset.v, o = loadSlot(n); if (!o) return; o.G.slot = n; resumeGame(o.G); };
ACT.slotDel = function (b) {
  var n = +b.dataset.v; TITLE.slotsOpen = true;
  if (TITLE.del !== n) { TITLE.del = n; renderTitle(); return; } /* 刪除要撳兩次 */
  clearSave(n); TITLE.del = 0; TITLE.slot = n; renderTitle(); toast('已刪除存檔位 ' + n + '（刪咗就救唔返）');
};
function downloadText(name, text, type) {
  var a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type: type || 'application/json' }));
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); rm2(a); setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
}
function saveFileName(g) { return 'cct-' + (g.s.name || 'save').replace(/[\\/:*?"<>|\s]/g, '') + '-w' + g.s.week + '.json'; }
ACT.slotExport = function (b) { var o = loadSlot(+b.dataset.v); if (!o) return; downloadText(saveFileName(o.G), JSON.stringify(o)); toast('已匯出：' + saveFileName(o.G)); };
ACT.slotImport = function () { TITLE.slotsOpen = true; var f = el('slotFile'); if (f) f.click(); };
document.addEventListener('change', function (e) {
  var t = e.target; if (!t || t.id !== 'slotFile' || !t.files || !t.files[0]) return;
  var n = TITLE.slot || pickSlot();
  if (loadSlot(n)) { toast('位 ' + n + ' 有存檔：先揀一個空位，或者刪除一個'); t.value = ''; return; }
  var rd = new FileReader();
  rd.onload = function () {
    try {
      var o = JSON.parse(rd.result); if (o && o.G && !o.v) o = { v: 2, G: o, at: Date.now() };
      if (!o || o.v !== 2 || !o.G || !o.G.s || !o.G.wk) throw new Error('格式唔啱');
      o.at = Date.now(); localStorage.setItem(slotKey(n), JSON.stringify(o));
      toast('已匯入去位 ' + n + '：' + o.G.s.name); renderTitle();
    } catch (err) { toast('匯入唔到：唔係呢個遊戲嘅存檔（' + err.message + '）'); }
    t.value = '';
  };
  rd.readAsText(t.files[0]);
});
/* 遊戲入面：設定可以即刻存、匯出 */
ACT.saveNow = function () { saveGame(); toast('已經存咗喺存檔位 ' + (G.slot || 1)); };
ACT.exportNow = function () { saveGame(); var o = { v: 2, G: G, at: Date.now() }; downloadText(saveFileName(G), JSON.stringify(o)); toast('已匯出：' + saveFileName(G)); };

/* ── 新手任務：六步，做咗自動剔；同顧問一齊出嗰陣只佔一行 ── */
var TUT = [
  { id: 'speed', text: '撳「3×」快進到午市，睇排隊同櫃檯每個鐘彈嘅數', ok: function () { return G.d > 0 || G.t >= 12 * 60; } },
  { id: 'today', text: '打開「生意 › 今日」：每個鐘收幾多、走幾多客', go: 'biz:today' },
  { id: 'rota', text: '打開「員工 › 排班」：紅字係唔夠人嘅時段', go: 'staff:rota' },
  { id: 'pay', text: '打開「報告 › 回本比較」：邊個做法最快回本', go: 'report:pay' },
  { id: 'ai', text: '打開「AI 部署」：每個崗位 L1／L2／L3 嘅分別同價錢', go: 'ai:over', any: 'ai' },
  { id: 'week', text: '捱到第一個週尾：日誌會寫本週有冇保本', ok: function () { return G.s.week >= 2; } }
];
function tutTick() {
  var T = G && G.tut; if (!T || T.done || T.off || G.title) return;
  var key = PANEL.id ? PANEL.id + ':' + PANEL.sub : '';
  TUT.forEach(function (x) {
    if (T.ok[x.id]) return;
    if ((x.ok && x.ok()) || (x.go && key === x.go) || (x.any && PANEL.id === x.any)) { T.ok[x.id] = 1; if (!G.demo) toast('新手任務：' + x.text.split('：')[0] + '（完成）'); }
  });
  if (TUT.every(function (x) { return T.ok[x.id]; })) { T.done = true; logMsg('新手', '新手任務全部完成。之後有乜要處理，睇 dock 第一個「待處理」。', 'sys', true); }
}
function tutNext() { var T = G.tut; return TUT.filter(function (x) { return !T.ok[x.id]; })[0]; }
function tutHTML() {
  var T = G && G.tut; if (!T || T.done || T.off || G.title || G.demo || G.chal3 || G.view === 'ctl' || SET.tut === false) return '';
  var x = tutNext(); if (!x) return '';
  var n = TUT.filter(function (y) { return T.ok[y.id]; }).length;
  return '<div class="gtut"><b>新手 ' + (n + 1) + '／' + TUT.length + '</b><span class="tt">' + h(x.text) + '</span>' + (x.go ? '<button class="mini" data-act="pgo" data-v="' + x.go + '">去</button>' : '') + '<button class="mini" data-act="tutOff" title="可以喺設定再開">收埋</button></div>';
}
function tutPanelHTML() {
  var T = G && G.tut; if (!T || T.done) return '';
  return '<div class="card"><b>新手任務</b>' + TUT.map(function (x, i) { return '<div class="todo lv-' + (T.ok[x.id] ? 'ok' : 'i') + '"><span class="tdot" aria-hidden="true"></span><span class="tt">' + (i + 1) + '. ' + h(x.text) + (T.ok[x.id] ? '（完成）' : '') + '</span>' + (x.go && !T.ok[x.id] ? '<button class="btn sm" data-act="pgo" data-v="' + x.go + '">去</button>' : '') + '</div>'; }).join('') +
    (T.off ? '<button class="btn sm" data-act="tutOn">喺左上角再顯示</button>' : '') + '</div>';
}
ACT.tutOff = function () { if (G.tut) G.tut.off = true; toast('新手任務收埋咗；「待處理」面板入面仲睇到'); };
ACT.tutOn = function () { if (G.tut) G.tut.off = false; SET.tut = true; saveSet(); };
var _ngSave = newGame;
newGame = function (op, opts) {
  var g = _ngSave(op, opts);
  if (!(opts && opts.title)) { g.tut = { ok: {}, done: false, off: false }; g.newFeat.todo = true; }
  return g;
};
var _rpSave = renderPanel;
renderPanel = function (force) { _rpSave(force); if (G && !G.title) tutTick(); };
var _rhSave = renderHUD;
renderHUD = function () { _rhSave(); if (G && !G.title) tutTick(); };
