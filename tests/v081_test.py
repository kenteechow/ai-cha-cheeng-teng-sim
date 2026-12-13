"""v0.8.1：人唔穿牆、唔行入櫃檯；夜晚燈光夠明顯。"""
import sys, os, time
sys.path.insert(0, os.path.dirname(__file__))
from game_smoke_lib import open_game, shot, errs
from playwright.sync_api import sync_playwright
fails = []
def ok(c, m):
    if not c: fails.append(m)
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
with sync_playwright() as p:
    for op in (sys.argv[1:] or ['A', 'B', 'C']):
        b, pg = open_game(p, 1440, 900)
        pg.click('[data-act=pickOp][data-v=%s]' % op); pg.click('[data-act=startOp][data-v=%s]' % op); pg.click('[data-act=modalBtn]')
        pg.evaluate('() => { NOPOP=true; G.noRandEv=true; advance(G.s.shop.open.from*60 + 20 - G.t); G.speed = 2; G.paused = false; }')
        bad = []; t0 = time.time()
        while time.time() - t0 < 25:
            bad += pg.evaluate(CHECK); time.sleep(0.15)
        print(op, 'samples bad', len(bad), bad[:4])
        ok(len(bad) == 0, '%s：有人行入障礙：%s' % (op, bad[:3]))
        # 員工工作位唔可以喺障礙入面
        st = pg.evaluate('() => G.s.staff.map(p => { var q = stationOf(p), c = navCell(q[0], q[1]); return navBlocked(c[0], c[1]) ? p.name : null; }).filter(Boolean)')
        ok(not st, '%s：工作位喺障礙入面：%s' % (op, st))
        if op == 'B':
            pg.evaluate('() => { G.paused = true; }'); shot(pg, 'v081_day_B')
            pg.evaluate('() => { advance(20.5*60 - G.t); G.paused = true; }'); time.sleep(2.5); shot(pg, 'v081_night_B')
            pg.evaluate('() => ACT.camOut()'); time.sleep(3); shot(pg, 'v081_night_B_far')
        b.close()
ok(not errs, '錯誤：%s' % errs[:3])
print('FAIL' if fails else 'OK v081', fails)
