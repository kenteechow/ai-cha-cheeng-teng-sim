"""v0.4.1：時間逐分鐘跳、時鐘每分鐘更新；乾淨地板截圖。"""
import sys, os, time
sys.path.insert(0, os.path.dirname(__file__))
from game_smoke_lib import open_game, shot, errs
from playwright.sync_api import sync_playwright
fails = []
def ok(c, m):
    if not c: fails.append(m)
with sync_playwright() as p:
    b, pg = open_game(p, 1440, 900)
    pg.click('[data-act=pickOp][data-v=B]'); pg.click('[data-act=startOp][data-v=B]'); pg.click('[data-act=modalBtn]')
    pg.evaluate('() => { NOPOP=true; G.noRandEv=true; advance(12*60 - G.t); NOPOP=false; G.speed=1; G.paused=false; }')
    # 用 60fps 嘅 dt 手動推（無頭瀏覽器 fps 好低，唔可以靠真實幀數）
    seen = pg.evaluate('''() => { var out=[], ts=[]; for (var i=0;i<90;i++){ tick(1/60); out.push(hhmm(G.t)); ts.push(G.t); } return {out, ts}; }''')
    ok(all(abs(t - round(t)) < 1e-9 for t in seen['ts']), 'G.t 唔係整數分鐘：%s' % seen['ts'][:5])
    mins = [int(x[:2]) * 60 + int(x[3:]) for x in seen['out']]
    steps = [b2 - a for a, b2 in zip(mins, mins[1:]) if b2 != a]
    ok(steps and max(steps) == 1, '1× 時鐘應該每次跳 1 分鐘，而家：%s' % steps[:20])
    ok(len(set(mins)) >= 17, '1.5 秒（1×）應該行大約 18 分鐘，而家 %d' % len(set(mins)))
    time.sleep(0.5); ok(pg.evaluate("() => document.getElementById('hClock').textContent === hhmm(G.t)"), 'HUD 時鐘同 G.t 唔一致')
    pg.evaluate('() => { G.paused=true; }'); time.sleep(0.5); shot(pg, 'v041_floor_1440')
    pg.evaluate('() => { W3.camT.dist=9; W3.camT.pitch=1.15; }'); time.sleep(1.2); shot(pg, 'v041_floor_close')
    b.close()
ok(not errs, '錯誤：%s' % errs[:3])
print('FAIL' if fails else 'OK v041', fails)
