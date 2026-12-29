/* p_demo.js — 示範模式（13 步，v0.12 改成：保本 → 顧問 → 回本比較 → AI → 熟客 → 員工）：快進到關鍵時刻（快進期間暫停隨機事件），字幕唔寫具體 AI 牌子名。
   示範卡放喺左下工時面板右邊、dock 上面；速度掣同鍵盤照用得。 */
var DEMO = { on: false, i: 0, auto: false, t: 0 };
function demoGo(t) { var d = t - G.t; if (d < 0) d += 1440; NOPOP = true; advance(d); NOPOP = false; }
function demoWeeks(n) { NOPOP = true; var w = G.s.week + n; var k = 0; while (G.s.week < w && k++ < 60) { if (G.modal) nextModal(); advance(1440); } NOPOP = false; if (G.modal) nextModal(); }
var DEMO_STEPS = [
  { cap: '呢間係屋邨商場嘅好時光茶餐廳，11 個人。左上角「本週保本」：舖租、水電、人工、食材加埋，過咗呢條線先係老闆利潤。', run: function () { demoGo(7 * 60); camReset(); } },
  { cap: '午市 12:30：門口排隊，樓面落單同傳菜做唔切，做唔切嘅客會走。櫃檯每個鐘彈一次：嗰個鐘收幾多、人均幾錢、翻枱幾多次。', run: function () { demoGo(12.5 * 60); camFocus(0, -4, 17); } },
  { cap: '「生意 › 今日」逐個鐘睇：午市翻枱最快，但走客都最多。問題唔係冇客，係接唔切。', run: function () { openPanel('biz', 'today'); } },
  { cap: '做完一個星期，左上角顧問用一句話講：邊個時段、邊個崗位做唔切，走咗幾多客，大約幾多錢。', run: function () { closePanel(); demoWeeks(1); demoGo(12.5 * 60); camReset(); } },
  { cap: '「報告 › 回本比較」：同一個開局，每個做法各自試 12 個星期，計建置費、每週多賺、幾耐回本。加人同請替更唔一定抵。', run: function () { openPanel('report', 'pay'); } },
  { cap: '揀回本最快嗰個：「落單」L2，後生客掃碼，長者照舊叫伙記；再加「出單排序」L2 排次序，未落鑊嘅同款單先一齊炒。', run: function () { var s = G.s; deployAI(s, 'ord', 2); deployAI(s, 'kds', 2); s.qr = 'mixed'; openPanel('ai', 'over'); } },
  { cap: '快進四週：AI 要兩三週部署，上線頭四週係磨合期，效率由一半慢慢升到足額。', run: function () { closePanel(); demoWeeks(5); demoGo(12.5 * 60); } },
  { cap: '午市再睇：排隊少咗、走客少咗。慳出嚟嘅時間變成「做得切」，先至係錢。', run: function () { openPanel('biz', 'today'); } },
  { cap: '對面開咗兩餸飯，$35 起。「生意 › 熟客」：每個名代表一班街坊。熟客通常畀兩三次機會，之後慢慢少咗嚟，唔會講點解。', run: function () { var s = G.s; s.twoDishWeek = s.week; s.twoDish = true; if (W3.ready && typeof openTwoDish === 'function') openTwoDish(); closePanel(); demoWeeks(2); openPanel('biz', 'regs'); } },
  { cap: '部署「熟客會員」L2，三個星期後上線：見到邊個少咗嚟、大概因為乜；走咗嘅可以打電話問候。決定送唔送優惠嘅，仍然係老闆。', run: function () { var s = G.s; deployAI(s, 'crm', 2); s.loyalty = true; closePanel(); demoWeeks(3); demoGo(15 * 60); openPanel('biz', 'regs'); } },
  { cap: '人都會走。「員工」名單會標辭職風險：士氣低、做太長、同人唔夾、怕 AI。及早傾，好過臨時搵人。', run: function () { openPanel('staff', 'list'); } },
  { cap: 'AI 做唔到嘅：撞茶手勢、焗茶火候、睇住客人飲第一啖嘅反應。呢啲要人做。', run: function () { closePanel(); W3.camT = { x: 2.4, z: -3.6, yaw: -0.35, pitch: 0.85, dist: 12 }; } },
  { cap: '總結：先睇保本，再搵邊度走客，用回本比較揀做法。AI 接手落單、排程、記熟客；人負責手藝同人情。數字係示範估算，沙盒可以自己試。', run: function () { demoWeeks(1); camReset(); openPanel('report', 'pay'); } }
];
function startDemo() {
  el('title').hidden = true; el('sbWrap').hidden = true;
  newGame('B', { seed: 21 }); G.demo = true; /* v0.13：示範唔再清走玩家存檔（示範唔存檔） */ G.autoEv = 1; G.noRandEv = true; G.speed = 1;
  enterGame(); DEMO.on = true; DEMO.i = 0; DEMO.auto = false; demoShow();
}
function demoShow() {
  var st = DEMO_STEPS[DEMO.i]; st.run(); DEMO.t = 0; G.paused = true; /* 停喺關鍵時刻，方便邊講邊拍；撳速度掣繼續 */
  var c = el('demoCard'); if (!c) { c = document.createElement('div'); c.id = 'demoCard'; c.className = 'democard glass'; document.body.appendChild(c); }
  c.hidden = false;
  c.innerHTML = '<div class="row"><b>示範 ' + (DEMO.i + 1) + '／' + DEMO_STEPS.length + '</b><button class="mini" data-act="demoEnd">結束示範</button></div><p>' + h(st.cap) + '</p><div class="row"><button class="mini" data-act="demoPrev"' + (DEMO.i ? '' : ' disabled') + '>上一步</button><label class="fine"><input type="checkbox" data-act="demoAuto"' + (DEMO.auto ? ' checked' : '') + '> 自動播</label><button class="btn sm pri" data-act="demoNext">' + (DEMO.i < DEMO_STEPS.length - 1 ? '下一步' : '完') + '</button></div>';
}
function demoFrame(dt) {
  if (!DEMO.on) return;
  if (DEMO.auto && !G.modal) { DEMO.t += dt; if (DEMO.t > 10) ACT.demoNext(); }
}
ACT.demo = function () { startDemo(); };
ACT.demoNext = function () { if (DEMO.i < DEMO_STEPS.length - 1) { DEMO.i++; demoShow(); } else ACT.demoEnd(); };
ACT.demoPrev = function () { if (DEMO.i > 0) { DEMO.i--; var c = el('demoCard'); if (c) c.querySelector('p').textContent = DEMO_STEPS[DEMO.i].cap; demoShow(); } };
ACT.demoAuto = function (b) { DEMO.auto = b.checked; DEMO.t = 0; };
ACT.demoEnd = function () { DEMO.on = false; var c = el('demoCard'); if (c) c.hidden = true; G.noRandEv = false; G.autoEv = 0; toTitle(); };
