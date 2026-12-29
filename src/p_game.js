/* p_game.js — 遊戲主循環：週引擎出結果，遊戲一日一日播。
   1× 一日 120 秒（每秒 12 分鐘），時鐘逐分鐘行；現金只喺收工時更新。 */
var SPEEDS = [0, 1, 3, 10, 30];
var G = null;
var SAVE_KEY = 'cct-save-v2';

function newGame(op, opts) {
  opts = opts || {};
  var seed = opts.seed || (Date.now() % 100000) + 7;
  var s = newShop(op, seed, opts.dig); s.cf = true; s.rainOn = true; /* v0.17 遊戲會落雨 */
  G = {
    v: 2, s: s, ctl: newControl(s), wk: null, cwk: null, d: 0, t: 0, speed: 1, paused: false,
    title: !!opts.title, view: 'me', log: [], unread: 0, evQ: [], modal: null, done: [], goalShown: false,
    started: Date.now(), stats: { lostToday: 0 }, ev: { cd: {}, fired: {} }, ach: {}, newFeat: {}
  };
  G.ctl.rainOn = true; G.ctl.wSeed = s.seed; /* 隔籬同一條街，同一個天氣 */
  logMsg('開舖', OPENING[op].shopName + ' 開始營業：' + OPENING[op].place, 'sys');
  if (s.dig) logMsg('開舖', '間舖已經數位化：' + digNames() + '（每月月費 ' + $m(digFee()) + '）', 'sys');
  beginWeek();
  return G;
}
function beginWeek() {
  var s = G.s;
  if (typeof weeklyDecisions === 'function') weeklyDecisions();
  var res = stepWithLedger(s);
  G.wk = res.r;
  if (G.ctl) { syncControl(G.ctl, s); G.cwk = shopStep(G.ctl); controlPolicy(G.ctl); }
  G.d = 0; G.done = [];
  G.dayP = dayProfits(G.wk);
  G.cdayP = G.cwk ? dayProfits(G.cwk) : null;
  G.t = Math.max(0, Math.round((s.shop.open.from - 1.5) * 60));
  G.wk.notes.forEach(function (n) {
    if (/^辭職:/.test(n)) logMsg('員工', n.replace('辭職:', '') + ' 遞信辭職，兩星期後走', 'staff', true);
    else if (n === '八號風球') logMsg('天氣', '天文台預告本週可能要掛八號風球，到時全日停業', 'event', true);
    else if (/^雪櫃故障/.test(n)) logMsg('事件', n, 'event');
    else if (n === '平價貨被揭發') logMsg('事件', '平價凍肉來歷不明，被傳媒揭發：口碑大跌，記違例分', 'event', true);
    else if (/^新關係:/.test(n)) { var q = n.split(':'); logMsg('員工', q[3] === 'feud' ? q[1] + ' 同 ' + q[2] + ' 開始唔夾，同更會影響效率' : q[1] + ' 同 ' + q[2] + ' 做咗好朋友，同更做得順啲', 'staff', q[3] === 'feud'); }
    else if (/^朋友走:/.test(n)) { var q2 = n.split(':'); logMsg('員工', q2[2] + ' 走咗，佢好朋友 ' + q2[1] + ' 好唔開心（士氣 −20，之後六週較易辭職）', 'staff', true); }
    else if (/^師傅走:/.test(n)) { var q3 = n.split(':'); logMsg('員工', '師傅 ' + q3[2] + ' 走咗，徒弟 ' + q3[1] + ' 冇人教（士氣 −12）', 'staff', true); }
    else if (/^AI出錯:/.test(n)) logMsg('AI', 'AI 出錯：' + DEPT[n.split(':')[1]].name + '（冇人工審核較易出事），要包底', 'ai', true);
  });
  if (G.wk.inspected) logMsg('衛生', '食環署本週嚟巡查', 'event');
  if (s.twoDish && typeof openTwoDish === 'function' && W3.ready) openTwoDish();
  safeCall('onWeekStart', function () { if (typeof onWeekStart === 'function') onWeekStart(); });
}
/* 每日盈虧：固定開支平均攤 7 日；浮動開支按營業額攤 */
function dayProfits(r) {
  var fixed = r.wage + r.mpf + r.rent + r.util + r.misc + r.aifee + (r.interest || 0);
  var vari = r.food + r.plat + r.pack + r.aierr + (r.crmCost || 0);
  var rv = Math.max(1, r.rev), out = [];
  for (var i = 0; i < 7; i++) { var d = r.days[i] || { rev: 0 }; out.push(d.rev - vari * d.rev / rv - fixed / 7); }
  return out;
}
/* 顯示現金：引擎已經計晒成週，未收工嘅日子要減返 */
function cashNow(which) {
  var s = which === 'ctl' ? G.ctl : G.s, P = which === 'ctl' ? G.cdayP : G.dayP; if (!P) return s.cash;
  var pend = 0; for (var i = G.d; i < 7; i++) pend += P[i];
  return s.cash - pend;
}
function today() { return G.wk.days[G.d]; }
/* 介面嘅鈎出錯唔可以令時間停咗：記低，照行 */
function safeCall(name, f) { try { f(); } catch (e) { if (window.console) console.warn('[' + name + ']', e); G.errs = (G.errs || 0) + 1; } }
function todayC() { return G.cwk ? G.cwk.days[G.d] : null; }
function nowSlot(rec, t) {
  if (!rec || !rec.open) return null;
  var h = t / 60;
  for (var i = 0; i < SLOTS.length; i++) { var sl = rec.slot[SLOTS[i].id]; if (sl && h >= sl.from && h < sl.to) return { def: SLOTS[i], v: sl }; }
  return null;
}
/* 今日到而家：做咗幾多客、幾多錢（按時段已過比例） */
/* 時段入面嘅人流：中間最旺、頭尾淡啲（累積比例；示範估算） */
function slotCdf(x) { return x <= 0 ? 0 : x >= 1 ? 1 : x - 0.4 * Math.sin(2 * Math.PI * x) / (2 * Math.PI); }
function todaySoFar(rec, t) {
  var out = { cust: 0, rev: 0, lost: 0, dine: 0 }; if (!rec || !rec.open) return out;
  var h = t / 60, tot = 0, done = 0, hasRev = true;
  SLOTS.forEach(function (S) { var sl = rec.slot[S.id]; if (sl && sl.rev == null) hasRev = false; });
  SLOTS.forEach(function (S) { var sl = rec.slot[S.id]; if (!sl) return; var f = slotCdf(clamp((h - sl.from) / (sl.to - sl.from), 0, 1)); out.cust += (sl.s + sl.plat + sl.own) * f; out.dine += sl.s * f; if (hasRev) out.rev += sl.rev * f; out.lost += (sl.d - sl.s) * f; tot += sl.s + sl.plat + sl.own; done += (sl.s + sl.plat + sl.own) * f; });
  if (!hasRev) out.rev = tot > 0 ? rec.rev * done / tot : 0; /* 舊存檔冇逐時段營收 */
  return out;
}
function isOpenNow(rec, t) { var o = G.s.shop.open, h = t / 60; return rec && rec.open && h >= o.from && h < o.to; }

/* ── 推時間 ── */
function tick(dtReal) {
  if (!G || G.modal) return 0;
  if (!today()) { safeCall('weekEnd', weekEnd); if (!today()) { G.d = 0; G.t = 0; } return 0; } /* 救返：週尾卡住 */
  var sp = G.paused ? 0 : SPEEDS[G.speed] || 0;
  var rec = today(), h = G.t / 60, o = G.s.shop.open;
  var closedNow = !rec.open || h < o.from - 0.75 || h > o.to + 0.5;
  if (closedNow && SET.skip && sp > 0) sp = Math.max(sp, 60); /* 非營業時間快啲過（光影照樣漸變） */
  if (sp <= 0) return 0;
  /* 時間逐分鐘跳：真實時間先累積，夠一整分鐘先推，時鐘每分鐘都見到（1× = 每秒 12 分鐘） */
  G.tAcc = (G.tAcc || 0) + dtReal * sp * 12;
  var whole = Math.floor(G.tAcc);
  if (whole > 0) { G.tAcc -= whole; advanceMin(whole); }
  return sp;
}
function advanceMin(m) {
  if (G.modal) return; /* 彈窗期間時間唔郁 */
  while (m > 0) {
    var rec = today(), o = G.s.shop.open;
    var closeT = rec.open ? Math.round(o.to * 60) : -1;
    var step = Math.min(m, 1440 - G.t);
    if (closeT > G.t && G.t + step >= closeT && !G.done[G.d]) step = closeT - G.t; /* 收工：入數 */
    var tBefore = G.t;
    G.t += step; m -= step;
    if (rec.open) safeCall('hourTill', function () { hourTill(rec, tBefore); });
    if (rec.open && !G.done[G.d] && G.t >= closeT) closeDay();
    if (G.t >= 1440 - 1e-6) { if (!G.done[G.d]) closeDay(); nextDay(); }
    if (G.evAt && G.evAt.d === G.d && G.t >= G.evAt.t && typeof fireQueuedEvent === 'function') { fireQueuedEvent(); if (G.modal) return; }
  }
}
function closeDay() {
  var rec = today(); G.done[G.d] = true;
  if (!rec.open) { logMsg('休息', isoOf(rec.day) + ' ' + (rec.why || '休息') + '，冇開舖', 'day'); return; }
  var p = G.dayP[G.d];
  logMsg('日結', '營業額 $' + Math.round(rec.rev).toLocaleString() + '，堂食 ' + Math.round(rec.dine) + ' 位、外賣 ' + Math.round(rec.take) + ' 單、走客 ' + Math.round(rec.lost) + ' 位；今日' + (p >= 0 ? '賺' : '蝕') + ' $' + Math.abs(Math.round(p)).toLocaleString(), 'day');
  safeCall('onDayClose', function () { if (typeof onDayClose === 'function') onDayClose(rec, p); });
}
/* 每個鐘：收銀位彈嗰個鐘嘅客人結賬總額（= HUD「今日」喺嗰個鐘嘅增幅，一日加埋 = 收工營業額） */
function hourTill(rec, tBefore) {
  var o = G.s.shop.open, openT = Math.round(o.from * 60), closeT = Math.round(o.to * 60);
  if (G.hrMark == null || G.hrMark < openT) G.hrMark = Math.max(openT, Math.floor(tBefore / 60) * 60);
  var end = G.t >= closeT ? closeT : Math.floor(G.t / 60) * 60;
  if (end <= G.hrMark) return;
  var a = todaySoFar(rec, G.hrMark), b = todaySoFar(rec, end), from = G.hrMark;
  G.hrMark = end;
  /* 翻枱率 = 嗰段時間堂食客 ÷ 座位，再換算做每個鐘 */
  var x = { f: from, t: end, rev: b.rev - a.rev, cust: b.cust - a.cust, dine: b.dine - a.dine, seats: G.s.shop.seats };
  x.turn = x.dine / Math.max(1, x.seats) / Math.max(1 / 60, (end - from) / 60);
  (G.hrLog = G.hrLog || []).push(x);
  if (typeof popHour === 'function') popHour(x);
}
function nextDay() {
  G.t = 0; G.d++; G.hrMark = null; G.hrLog = [];
  if (G.d >= 7) { weekEnd(); return; }
  var rec = today();
  G.t = rec.open ? Math.max(0, Math.round((G.s.shop.open.from - 1.5) * 60)) : 0;
  if (rec.hol) logMsg('假期', isoOf(rec.day) + ' ' + rec.hol, 'day');
}
function weekEnd() {
  var r = G.wk, s = G.s;
  logMsg('週結', '本週營業額 $' + Math.round(r.rev).toLocaleString() + '，盈虧 ' + (r.profit >= 0 ? '+' : '−') + '$' + Math.abs(Math.round(r.profit)).toLocaleString() + '，體驗分 ' + r.exp.toFixed(0) + '，口碑 ' + r.rep.toFixed(0), 'week');
  safeCall('onWeekEnd', function () { if (typeof onWeekEnd === 'function') onWeekEnd(r); });
  var lastM = r.month, curM = monthOf(s.day + 3); /* s.day 已經係下一週開頭 */
  if (curM !== lastM) safeCall('onMonthEnd', function () { if (typeof onMonthEnd === 'function') onMonthEnd(lastM); });
  if (s.bankrupt) { if (typeof onBankrupt === 'function') onBankrupt(); return; }
  beginWeek();
  saveGame();
}

/* ── 日誌 ── */
function logMsg(tag, text, cat, important) {
  if (!G) return;
  var stamp = G.wk ? isoOf(G.wk.days[G.d] ? G.wk.days[G.d].day : G.s.day) + ' ' + hhmm(G.t) : '';
  G.log.unshift({ tag: tag, text: text, cat: cat || 'sys', at: stamp, w: G.s.week, imp: important ? 1 : 0 });
  if (G.log.length > 400) G.log.length = 400;
  if (important) G.unread++; /* v0.13：日誌數字只計重要消息 */
  if (important && typeof toast === 'function' && !G.title) toast(tag + '：' + text);
}
function hhmm(t) { t = Math.floor(t); var h = Math.floor(t / 60) % 24, m = t % 60; return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; }

/* ── 存檔（v0.13：三個存檔位；位 1 沿用舊 key，舊存檔照讀到） ── */
var SAVE_SLOTS = 3;
function slotKey(n) { return n > 1 ? SAVE_KEY + '-s' + n : SAVE_KEY; }
function saveGame() {
  if (!G || G.title || G.demo || G.chal3) return; /* 示範同三分鐘挑戰唔存檔，唔會蓋咗玩家存檔 */
  try { localStorage.setItem(slotKey(G.slot || 1), JSON.stringify({ v: 2, G: G, at: Date.now() })); } catch (e) {}
}
function loadSlot(n) {
  try { var j = localStorage.getItem(slotKey(n)); if (!j) return null; var o = JSON.parse(j); return o && o.v === 2 && o.G && o.G.s ? o : null; } catch (e) { return null; }
}
/* 冇講邊個位：讀最近存嗰個 */
function loadSave(n) {
  if (n) return loadSlot(n);
  var best = null; for (var i = 1; i <= SAVE_SLOTS; i++) { var o = loadSlot(i); if (o && (!best || (o.at || 0) > (best.at || 0))) { best = o; best.slot = i; } }
  if (best) best.G.slot = best.slot;
  return best;
}
function clearSave(n) { try { localStorage.removeItem(slotKey(n || (G && G.slot) || 1)); } catch (e) {} }


/* ── 測試用：推 n 分鐘（唔畫 3D） ── */
function advance(min) { var n = 0; while (min > 0 && n++ < 100000) { var st = Math.min(min, 30); advanceMin(st); min -= st; if (G.modal) break; } }
