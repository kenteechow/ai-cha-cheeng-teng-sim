"""v0.8.1 同 v0.9 共用：抽樣檢查行緊嘅人有冇入咗障礙或者牆。"""
CHECK = '''() => {
  var L = LV.L, bad = [], walls = [];
  function inside(x, z) {
    for (var o of L.obs) if (Math.abs(x - o[0]) < o[2] / 2 - 0.02 && Math.abs(z - o[1]) < o[3] / 2 - 0.02) return o;
    if (z < -0.08 && z > -L.d && Math.abs(x) > L.w / 2 - 0.1 && Math.abs(x) < L.w / 2 + 0.3) return 'side';
    return null;
  }
  function chk(a, who, seat) {
    if (!a.path.length) return;
    var o = inside(a.x, a.z);
    if (o && !(seat && Math.hypot(a.x - seat.x, a.z - seat.z) < 0.9)) bad.push(who + '@' + a.x.toFixed(2) + ',' + a.z.toFixed(2) + ' in ' + JSON.stringify(o));
  }
  LV.cust.forEach(c => chk(c.a, 'cust', c.seat));
  for (var k in LV.staff) chk(LV.staff[k].a, LV.staff[k].role);
  LV.riders.forEach(r => chk(r.a, 'rider'));
  return bad;
}'''
