/* p_main.js — 啟動、主循環（只可以開一個）、建世界、開局、返主選單、點人物。 */
var LOOP = { id: 0, last: 0, hud: 0, pan: 0, save: 0 };
function buildWorld(s) {
  if (!W3.ready) return;
  var keep = [W3.hemi, W3.sun, W3.sun.target, W3.amb];
  W3.scene.children.slice().forEach(function (c) { if (keep.indexOf(c) < 0) W3.scene.remove(c); });
  W3.signs = []; W3.lamps = []; W3.pickables = []; W3.flames = []; W3.shopLights = []; W3.winLit = [];
  STREET.cars = []; STREET.walkers = []; STREET.twoDishDone = false;
  var L = buildShop(s);
  W3.laySig = JSON.stringify(s.shop.layout);
  buildStreet(L.w);
  spawnCars(); spawnWalkers(16);
  liveInit(L);
  if (s.twoDish) openTwoDish();
  applyUpper(SET.upper);
}
function startLoop() {
  if (LOOP.id) cancelAnimationFrame(LOOP.id);
  LOOP.last = performance.now();
  var frame = function (now) {
    LOOP.id = requestAnimationFrame(frame);
    var dt = Math.min(0.1, (now - LOOP.last) / 1000); LOOP.last = now;
    if (!G) return;
    var sp = tick(dt);
    if (W3.ready) {
      var rec = recNow();
      updateLight(G.t, isOpenNow(rec, G.t) || (rec.open && G.t / 60 > G.s.shop.open.from - 0.6 && G.t / 60 < G.s.shop.open.to + 0.4));
      updateTraffic(dt); liveUpdate(dt, sp || 0); updateCam(dt);
      if (SET.upper === 'auto') applyUpper('auto');
      render3D();
    }
    if (typeof demoFrame === 'function') demoFrame(dt);
    if (!G.title && LOOP.min !== Math.floor(G.t)) { LOOP.min = Math.floor(G.t); var ck = el('hClock'); if (ck) ck.textContent = hhmm(G.t); } /* 時鐘每分鐘即刻更新 */
    if (now - LOOP.hud > 250 && !G.title) { LOOP.hud = now; renderHUD(); }
    if (now - LOOP.pan > 1000 && PANEL.id && !G.title) { LOOP.pan = now; renderPanel(); }
    if (now - LOOP.save > 30000 && !G.title) { LOOP.save = now; saveGame(); }
  };
  LOOP.id = requestAnimationFrame(frame);
}
function startGame(op, opts) {
  var slot = TITLE.slot || (typeof pickSlot === 'function' ? pickSlot() : 1);
  clearSave(slot);
  el('title').hidden = true; el('sbWrap').hidden = true;
  newGame(op, opts); G.slot = slot;
  G.speed = 1;
  enterGame();
  showStory(op);
}
function resumeGame(saved) {
  G = saved; G.title = false; G.modal = null; G.view = 'me';
  if (G.s) ensureShop(G.s);
  if (G.s && G.s.rainOn == null) { G.s.rainOn = true; if (G.ctl) { G.ctl.rainOn = true; G.ctl.wSeed = G.s.seed; } } /* v0.17：舊存檔下星期起會落雨 */
  if (!G.wk.days[G.d]) { safeCall('weekEnd', weekEnd); if (!G.wk.days[G.d]) { G.d = 0; G.t = 0; } } /* 舊存檔卡咗喺週尾：先行完個週尾 */
  el('title').hidden = true;
  enterGame();
  toast('繼續上次：' + G.s.name);
}
function enterGame() {
  buildWorld(G.s); camReset();
  el('hud').hidden = false; buildHUD(); renderHUD();
  PANEL.id = null; el('panel').hidden = true;
  if (typeof soundStart === 'function') soundStart();
  if (typeof i18nApply === 'function') i18nApply();
}
function showStory(op) {
  var o = OPENING[op];
  showModal({ title: o.shopName + '：開局背景', html: '<p class="story">' + h(o.story) + '</p><div class="stats">' + stat('本錢', $m((o.base ? OPENING[o.base] : o).cash)) + stat('月租', $m((o.base ? OPENING[o.base] : o).rent)) + stat('難度', G.s.dig ? o.diff + '（較易）' : o.diff) + '</div>' + (o.aiStart ? '' : '<p><b>數位化：</b>' + (G.s.dig ? '已經有 ' + START_L1.length + ' 個崗位用緊 L1（' + digNames() + '），每月月費 ' + $m(digFee()) + '。' : '未有，全部靠紙筆同把口。想要 L1 就去「AI 部署」逐個買。') + '</p>') + '<p><b>目標：</b>' + h(goalText(o.goal, G.s.dig)) + '</p><p class="fine">操作：拖動移動鏡頭、右鍵轉、滾輪縮放、WASD；空白鍵暫停、1–4 調速度；Esc 開設定。撳舖入面嘅人睇佢諗緊乜。</p>', buttons: [{ label: '開舖', primary: true }] });
}
function toTitle() {
  PANEL.id = null; el('panel').hidden = true; el('hud').hidden = true; el('modalWrap').hidden = true; MQ.length = 0;
  newGame('B', { title: true, seed: 11 }); G.speed = 3; G.t = 8.5 * 60;
  buildWorld(G.s);
  W3.camT = { x: 2.5, z: -3, yaw: -0.55, pitch: 0.62, dist: 17 };
  TITLE.sel = null; renderTitle();
}
/* 點人物：睇佢諗乜 */
function onPick(p, e) {
  if (!G || G.title) return;
  if (p.type === 'staff') { openPanel('staff', 'list'); PANEL.focus = p.id; renderPanel(true); return; }
  var txt = '';
  if (p.type === 'cust') {
    var c = LV.cust.filter(function (x) { return x.id === p.id; })[0]; if (!c) return;
    txt = thoughtOf(c);
  } else if (p.type === 'queue') txt = '「排咗好耐，再唔得就去隔籬。」';
  else if (p.type === 'table') { var n = LV.L.seats.filter(function (x) { return x.tbl === p.t && x.who; }).length; txt = '呢張枱坐咗 ' + n + ' 位' + (n > 0 && n < 4 ? '（可以搭枱）' : ''); }
  bubble(txt, e.clientX, e.clientY);
}
function thoughtOf(c) {
  var s = stShop(), slot = nowSlot(recNow(), G.t), u = slot ? slot.v.u : 0, L = lvOf(s, 'ord');
  var seg = SEGS.filter(function (g) { return g.id === c.seg; })[0], pool = [];
  if (u > 1.05) pool.push('「等咗好耐先有位，下次早啲嚟。」', '「伙記忙到冇人理，叫咗兩次先嚟落單。」');
  else pool.push('「今日唔使等，幾好。」');
  if (c.seg === 'eld') { if (s.qr === 'forced' && L >= 2) pool.push('「又要掃碼？我唔識㗎喎……」', '「以前叫一聲就得，而家要用手機。」'); else pool.push('「老樣，凍奶茶少甜。佢哋記得。」', '「睇吓報紙，飲杯茶。」'); if (L >= 3) pool.push('「我講一句，部機就識寫張單，都幾方便。」'); }
  if (c.seg === 'off') { pool.push('「一個鐘食飯，最緊要快。」'); if (L >= 2) pool.push('「掃碼落單快過等伙記。」'); }
  if (c.seg === 'stu') pool.push('「下午茶餐抵食。」', '「隔籬兩餸飯平啲，不過呢度有凍檸茶。」');
  if (c.seg === 'wrk') pool.push('「開工前食個餐蛋麵。」', '「份量夠，價錢 OK。」');
  if (c.seg === 'fam') pool.push('「一家人唔想搭枱。」', '「週末出嚟食餐好嘅。」');
  if (c.seg === 'tour') { var sv = lvOf(s, 'svc'); if (sv >= 1) pool.push('「餐牌有圖解，原來鴛鴦係咖啡撈奶茶。」', '「小紅書講呢度菠蘿油好出名。」'); else pool.push('「走冰係乜嘢？唔敢亂叫……」', '「小紅書講呢度好出名，排咗二十分鐘。」'); if (sv >= 2) pool.push('「取咗號去行一圈，WhatsApp 叫我先返嚟。」'); }
  if (c.seg === 'eld' && (s.tourShare || 0) > 0.08) pool.push('「成日咁多遊客，我哋街坊冇位坐。」');
  if (c.seg !== 'tour' && lvOf(s, 'svc') >= 3) pool.push('「伙記問我加唔加蛋，都好，平時都會加。」');
  if (s.priceIdx > 1.04) pool.push('「又加價……」');
  if (s.rep < 45) pool.push('「網上啲人話呢度差咗。」');
  return '<b>' + seg.name + '</b><br>' + pool[(c.id * 7 + Math.floor(G.t / 37)) % pool.length];
}
function bubble(html, x, y) {
  var b = el('bubble'); b.innerHTML = html; b.hidden = false;
  b.style.left = Math.min(innerWidth - 280, x + 12) + 'px'; b.style.top = Math.max(10, y - 60) + 'px';
  clearTimeout(b._t); b._t = setTimeout(function () { b.hidden = true; }, 3500);
}
function onBankrupt() {
  showModal({ title: '撐唔落去', force: true, html: '<p>現金跌穿 −$200,000，銀行唔再借錢。' + h(G.s.name) + ' 要執笠。</p><p class="fine">可以去「報告」睇你同隔籬嘅比較，或者返主選單再試。</p>', buttons: [{ label: '返主選單', primary: true, fn: function () { clearSave(); toTitle(); } }] });
}
function sfx(k, force) { if (typeof sfxPlay === 'function') sfxPlay(k, force); }

function boot() {
  var host = el('view');
  if (!init3D(host)) { el('fail').hidden = false; el('fail').textContent = (W3.fail || '3D 開唔到') + '。沙盒模擬器照用得。'; }
  toTitle();
  startLoop();
  if (typeof i18nApply === 'function' && SET.lang !== 'yue') i18nApply();
}
