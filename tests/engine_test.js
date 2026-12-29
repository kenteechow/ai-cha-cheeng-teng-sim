/* 引擎測試（v0.1.0）：對數、可重現、冇重複函數、冇具體 AI 牌子名、假期、扣分停牌。 */
require('./load.js');
var fs = require('fs'), path = require('path');
var fails = [];
function ok(c, msg) { if (!c) fails.push(msg); }

/* 1. 月帳對得上：開局現金 + Σ(經營盈虧 + 一次性) − 分紅 = 期尾現金 */
['A', 'B', 'C', 'D'].forEach(function (op) {
  var r = runSim(op, op === 'D' ? 'none' : 'smart', 5, 52);
  var s = r.s, base = OPENING[OPENING[op].base || op].cash, sum = 0, div = 0;
  for (var m in s.months) { sum += s.months[m].profit + s.months[m].oneOff; div += s.months[m].div; }
  ok(Math.abs(base + sum - div - s.cash) < 1, op + ' 月帳對唔上數：差 ' + (base + sum - div - s.cash));
  var wsum = s.hist.reduce(function (a, h) { return a + h.profit; }, 0), msum = 0; for (var m2 in s.months) msum += s.months[m2].profit;
  ok(Math.abs(wsum - msum) < 1, op + ' 週帳同月帳唔一致');
});
/* 2. 固定種子可以重現 */
var a = runSim('B', 'smart', 42, 30).s.cash, b = runSim('B', 'smart', 42, 30).s.cash;
ok(a === b, '同一種子結果唔同：' + a + ' vs ' + b);
/* 3. AI 帳單：counterfactual 唔可以改動真實狀態 */
var s1 = newShop('B', 9); s1.cf = true; var s2 = newShop('B', 9); s2.cf = false;
for (var w = 0; w < 10; w++) { stepWithLedger(s1); stepWithLedger(s2); }
ok(Math.abs(s1.cash - s2.cash) < 1e-6, '開咗 AI 帳單會改變結果');
/* 4. 頂層函數名冇重複 */
var seen = {}, src = path.join(__dirname, '..', 'src');
fs.readdirSync(src).filter(function (f) { return /\.js$/.test(f); }).forEach(function (f) {
  var t = fs.readFileSync(path.join(src, f), 'utf8'), re = /^function\s+([A-Za-z0-9_$]+)/gm, m;
  while ((m = re.exec(t))) { ok(!seen[m[1]], '頂層函數重複：' + m[1] + '（' + seen[m[1]] + ' 同 ' + f + '）'); seen[m[1]] = f; }
});
/* 5. 日誌同事件唔寫具體 AI 牌子名（AI 面板 tools 欄除外） */
var BRANDS = /ChatGPT|OpenAI|Claude|Gemini|Whisper|DeepSeek|Copilot|豆包|文心/;
['A', 'B', 'C'].forEach(function (op) { runSim(op, 'allL3', 3, 52).s.log.forEach(function (l) { ok(!BRANDS.test(l[1]), '日誌有 AI 牌子名：' + l[1]); }); });
/* 6. 假期：2027 年公眾假期 17 日，法定假日 15 日 */
var g27 = Object.keys(HOLIDAYS).filter(function (k) { return k.slice(0, 4) === '2027'; });
ok(g27.length === 17, '2027 公眾假期應該 17 日，而家 ' + g27.length);
ok(g27.filter(function (k) { return HOLIDAYS[k][1]; }).length === 15, '2027 法定假日應該 15 日');
ok(isoOf(0) === '2027-01-04' && dowOf(0) === 0, '開局日期錯');
/* 7. 扣分：12 個月內 15 分停牌 7 日 */
var s3 = newShop('B', 1); addDemerit(s3, 10, '測試'); ok(s3.suspendLeft === 0, '10 分唔應該停牌'); addDemerit(s3, 5, '測試'); ok(s3.suspendLeft === 7, '15 分應該停牌 7 日');
var r3 = shopStep(s3); ok(r3.closed >= 7 && r3.rev === 0, '停牌期間應該冇生意');
/* 8. 跳級部署：建置費＝中間幾級加埋，週數＝目標級＋每跳一級多一週 */
ok(deployCost('ord', 0, 3) === 8000 + 5000 + 12000, '跳級建置費錯');
ok(deployWeeks('ord', 0, 3) === 3 + 2, '跳級週數錯');
var s4 = newShop('B', 1), c0 = s4.cash; deployAI(s4, 'ord', 2); ok(c0 - s4.cash === 13000, '部署應該即刻扣建置費');
ok(lvOf(s4, 'ord') === 0, '部署期間未生效'); shopStep(s4); shopStep(s4); shopStep(s4); ok(lvOf(s4, 'ord') === 2, '部署到期應該生效');
deployAI(s4, 'ord', 1); ok(lvOf(s4, 'ord') === 1, '降級即刻生效（月費即減）');
/* 9. 現金唔夠唔可以部署，要講原因 */
var s5 = newShop('A', 1); s5.cash = 100; var d5 = deployAI(s5, 'ord', 3); ok(!d5.ok && /現金唔夠/.test(d5.why), '現金唔夠應該拒絕並講原因');
/* 10. 員工休息日：每人每週最少一日唔返（老闆除外可以 7 日，但開局冇） */
['A', 'B', 'C'].forEach(function (op) { newShop(op, 1).staff.forEach(function (p) { ok(p.days <= 6 && p.rest >= 0 && p.rest <= 6, op + ' ' + p.name + ' 冇休息日'); }); });
/* 11. 對照店唔用 AI */
var rc = runSim('B', 'allL3', 2, 20, { control: true }); ok(DEPTS.every(function (d) { return lvOf(rc.c, d.id) === 0; }), '對照店唔應該有 AI');
ok(rc.c.priceIdx === rc.s.priceIdx && rc.c.shop.open.to === rc.s.shop.open.to, '對照店要跟玩家嘅非 AI 決定');

/* 12. v0.18 智能設備：冇裝＝舊行為；裝咗對得上數；鏡頭會估錯；估錯做錯有代價 */
(function () {
  function yr(op, sd, f, w) { var s = newShop(op, sd), p = 0; s.cash = 1e6; if (f) f(s); for (var i = 0; i < (w || 26); i++) { var r = shopStep(s), t = 0; p += r.profit; for (var k in r.items) t += r.items[k].food; ok(Math.abs(t - r.food * (r.revDine + r.revTake) / Math.max(1, r.rev)) < r.food * 0.02 + 1, '逐款食材同總食材對唔上'); } return p; }
  ok(yr('B', 5) === yr('B', 5, function (s) { s.sm = { eq: {}, act: {}, own: {} }; }), '冇裝設備但結果變咗');
  var s = newShop('B', 5), c0 = smBuy(s, 'pass', true); ok(c0 === SMART.pass.hw && smBuy(s, 'pass', false) === -c0, '未裝好取消應該全數退');
  smBuy(s, 'pass', true); shopStep(s); ok(smBuy(s, 'pass', false) === 0 && smBuy(s, 'pass', true) === 0, '裝好咗拆走唔退錢、裝返唔使再俾');
  var s1 = newShop('B', 9); smBuy(s1, 'pass', true); smPlateSet(s1, 'diy'); s1.cf = false; var s2 = cloneJ(s1); s1.cf = true;
  for (var i = 0; i < 6; i++) { stepWithLedger(s1); stepWithLedger(s2); } ok(Math.abs(s1.cash - s2.cash) < 1e-6, '計智能設備淨影響改咗真實狀態');
  function acc(t, ask) { var y = 0, n = 0; for (var sd = 1; sd <= 80; sd++) { var x = newShop('B', sd); x.sm = { eq: {}, act: {}, own: {}, ask: ask, plate: { t: t, at: 0, since: 0 } }; MENU.forEach(function (m) { if (m.kind !== 'set' || m.req) return; var T = plateTruth(x, m.id); if (T.c === 'ok') return; n++; if (plateRead(x, m.id, 3).guess === T.c) y++; }); } return y / n; }
  var a1 = acc('cctv', false), a2 = acc('diy', false), a3 = acc('pro', false), a4 = acc('diy', true);
  ok(a1 < a2 && a2 < a3 && a3 < 0.95, '鏡頭準確度次序唔啱或者太準：' + [a1, a2, a3]); ok(a4 > a2 + 0.08, '問客冇令判斷準啲：' + a2 + ' → ' + a4);
  var FIT = { big: 'less', taste: 'fix', eld: 'opt', rush: 'box' };
  function plan(all) { return function (x) { smPlateSet(x, 'diy'); MENU.forEach(function (m) { var c = plateTruth(x, m.id).c; if (m.kind === 'set' && c !== 'ok') plateSetAct(x, m.id, all || FIT[c]); }); }; }
  var g = 0, b = 0, z = 0; [5, 6].forEach(function (sd) { g += yr('B', sd, plan()); b += yr('B', sd, plan('less')); z += yr('B', sd); });
  ok(g > z && b < z, '做啱應該賺、全部亂減份量應該蝕：' + [g - z, b - z].map(Math.round));
})();
/* 13. 玩家請嘅人下星期一開工，唔會遲一個星期；自動補人照舊週尾入職 */
var hs = newShop('B', 11); shopStep(hs);
hs.hireQ = [{ role: 'floor', wage: 17000, from: 10, to: 20, days: 6, at: hs.week, cv: { name: '新人甲', skill: 0.9, trait: ['穩陣'] } }, { role: 'floor', wage: 17000, from: 10, to: 20, days: 6, at: hs.week }];
var hn = hs.staff.length, hr = shopStep(hs), hp = hs.staff.filter(function (p) { return p.name === '新人甲'; })[0];
ok(hp && hr.days.filter(function (d) { return d.on.indexOf(hp.id) >= 0; }).length >= 4, '請咗嘅人下星期冇返工');
ok(hs.staff.length === hn + 2 && !hr.days.some(function (d) { return d.on.indexOf(hs.staff[hs.staff.length - 1].id) >= 0; }) && !hs.hireQ.length, '自動補人時間變咗');

/* 14. v0.20：每級寫明硬件（或者點解唔使），硬件錢包喺建置費入面；L3 出錯同成本高過 L2 */
DEPTS.forEach(function (d) { ok(d.levels.length === 3, d.id + ' 要三級'); d.levels.forEach(function (L, i) { ok(L.hw && (L.hw.length || L.hwNote), d.id + ' L' + (i + 1) + ' 冇寫硬件'); ok(hwCost(L) <= L.setup, d.id + ' L' + (i + 1) + ' 硬件貴過建置費'); }); ok(d.levels[2].fee > d.levels[1].fee, d.id + ' L3 月費應該高過 L2'); });
for (var ek in FX.aiErr) ok(FX.aiErr[ek][3] > FX.aiErr[ek][2], ek + ' L3 出錯應該高過 L2');
/* 15. v0.22 開局已經數位化：START_L1 去到 L1、唔使建置費、要俾月費；其他崗位未用；唔揀＝同以前一樣；對照店照舊冇 AI */
['A', 'B', 'C'].forEach(function (op) {
  var z = newShop(op, 3), d = newShop(op, 3, 1);
  ok(!z.dig && aiCount(z) === 0, op + ' 唔揀就應該冇 L1'); ok(d.dig === 1 && aiCount(d) === START_L1.length, op + ' 已經數位化嘅崗位數唔啱');
  START_L1.forEach(function (id) { ok(lvOf(d, id) === 1 && fxv(d, id, [0, 1, 2, 3]) === 1, op + ' ' + id + ' 應該即刻足額 L1'); });
  ok(d.cash === z.cash, op + ' 唔應該扣建置費'); ok(aiFeeWeek(d) > 0 && aiFeeWeek(z) === 0, op + ' 月費唔啱');
  d.aiMaint = 'none'; ok(START_L1.every(function (id) { return aiDrift(d, id) === 0; }), op + ' 一開波就當冇人維護');
  ok(aiCount(newControl(d)) === 0, op + ' 對照店唔應該有 L1');
});
var gB = OPENING.B.goal; ok(goalText(gB, 1).indexOf('90%') > 0 && goalText(gB, 0) === gB.text, 'B 已經數位化嘅目標字唔啱');
[[0.87, true, false], [0.91, true, true]].forEach(function (x) { [0, 1].forEach(function (dg) { var s = newShop('B', 3, dg); for (var k in s.regs) s.regs[k] = s.regs0[k] * x[0]; ok(checkGoal(s).ok === x[1 + dg], 'B 留存 ' + x[0] + '、數位化 ' + dg + ' 達標判斷唔啱'); }); });
ok(goalKeep(OPENING.A.goal, 1) === 0.85 && goalText(OPENING.C.goal, 1) === OPENING.C.goal.text, '其他開局目標唔應該變');
var dd = newShop('D', 3, 1); ok(!dd.dig && lvOf(dd, 'ord') === 3, '全 AI 示範唔應該受影響');
console.log(fails.length ? 'FAIL\n' + fails.join('\n') : 'OK engine_test v0.1.0（15 組）');
process.exit(fails.length ? 1 : 0);
