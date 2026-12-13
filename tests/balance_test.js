/* 平衡測試：每個開局跑一年，none 同 smart（再加 allL2／allL3／lean），多個種子。
   所有開局都要有得救，認真玩唔可以必死。 */
require('./load.js');
var SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
var ops = ['A', 'B', 'C', 'D'], strats = ['none', 'smart', 'allL2', 'allL3', 'lean'];
var fails = [];
function fmt(n) { return (n < 0 ? '-' : '') + '$' + Math.abs(Math.round(n / 1000)) + 'k'; }
ops.forEach(function (op) {
  strats.forEach(function (st) {
    if (op === 'D' && st !== 'none') return;
    var prof = [], cash = [], goals = 0, bk = 0, owner = [], regs = [], exp = [];
    SEEDS.forEach(function (seed) {
      var res = runSim(op, st, seed, 52);
      var rows = monthRows(res.s);
      prof.push(rows.reduce(function (a, r) { return a + r.profit; }, 0));
      cash.push(res.s.cash);
      if (res.goal.ok) goals++;
      if (res.s.bankrupt) bk++;
      var h = res.s.hist.slice(-8);
      owner.push(h.reduce(function (a, x) { return a + x.ownerH; }, 0) / h.length);
      exp.push(h.reduce(function (a, x) { return a + x.exp; }, 0) / h.length);
      var r0 = 0, r1 = 0; for (var k in res.s.regs0) { r0 += res.s.regs0[k]; r1 += res.s.regs[k]; } regs.push(r1 / r0);
    });
    var avg = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; };
    console.log(op, st.padEnd(6), '全年盈虧', fmt(avg(prof)).padStart(7), '(', fmt(Math.min.apply(0, prof)), '~', fmt(Math.max.apply(0, prof)), ')',
      '現金', fmt(avg(cash)).padStart(6), '目標', goals + '/' + SEEDS.length, '破產', bk, '老闆鐘', avg(owner).toFixed(0), '熟客', Math.round(avg(regs) * 100) + '%', '體驗', avg(exp).toFixed(0));
    if (st === 'smart' && goals === 0) fails.push(op + ' smart 冇一次達標');
    if (st === 'smart' && bk > 0) fails.push(op + ' smart 會破產');
  });
});
console.log(fails.length ? 'FAIL ' + JSON.stringify(fails) : 'OK 所有開局認真玩都有得救');
