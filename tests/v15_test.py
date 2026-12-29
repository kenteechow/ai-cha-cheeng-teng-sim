"""v0.15：拍片工具：H 拍片模式（收埋介面、鏡頭慢轉）、錄片（webm、有冇 AI 標籤、字幕）、前後對比（中途轉隔籬、完咗返自己間）、設定入口、快捷鍵表。"""
import sys, os, time, tempfile
sys.path.insert(0, os.path.dirname(__file__))
from game_smoke_lib import open_game, shot
from playwright.sync_api import sync_playwright
fails = []
def ok(c, m):
    if not c: fails.append(m)
TMP = tempfile.gettempdir()
with sync_playwright() as p:
    b, pg = open_game(p, 1440, 900, render_ms=0)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.evaluate('() => { startGame("B"); var k = 0; while (G.modal && k++ < 5) nextModal(); NOPOP = true; G.noRandEv = true; G.paused = true; G.s.ai.ord = { lv: 2, prev: 2, since: G.s.week - 10 }; }')
    time.sleep(0.5)
    # 拍片模式
    pg.keyboard.press('h'); time.sleep(0.3)
    ok(pg.evaluate("() => document.body.classList.contains('film') && getComputedStyle(document.getElementById('hud')).display === 'none'"), 'H 冇收埋介面')
    y0 = pg.evaluate('() => W3.camT.yaw'); time.sleep(3)
    ok(pg.evaluate('() => W3.camT.yaw') > y0 + 0.001, '拍片模式鏡頭冇轉')
    shot(pg, 'v015_film_mode')
    pg.keyboard.press('Escape'); time.sleep(0.3)
    ok(not pg.evaluate("() => document.body.classList.contains('film')"), 'Esc 冇返回')
    ok(pg.evaluate("() => el('modalWrap').hidden"), 'Esc 喺拍片模式開咗設定')
    # 快捷鍵表有 H
    pg.keyboard.press('?'); time.sleep(0.3)
    ok('拍片模式' in pg.locator('#modalWrap').inner_text(), '快捷鍵表冇 H')
    pg.evaluate('() => nextModal()')
    # 設定入口
    pg.evaluate('() => openSettings()'); time.sleep(0.3)
    ok(pg.locator('#modalWrap [data-act=filmRec]').count() == 1 and pg.locator('#modalWrap [data-act=filmBA]').count() == 1, '設定冇錄片掣')
    ok(pg.locator('#modalWrap [data-act=filmRec][disabled]').count() == 0, '錄片掣灰咗：%s' % pg.evaluate('() => [filmCan(), W3.ready]'))
    pg.fill('#filmSub', '午市：AI 落單'); shot(pg, 'v015_settings')
    pg.evaluate('() => nextModal()')
    # 錄 3 秒
    pg.evaluate('() => { filmStart("one", 3); }'); time.sleep(0.5)
    ok(pg.locator('#recBadge').is_visible(), '錄緊冇紅掣')
    shot(pg, 'v015_recording')
    with pg.expect_download(timeout=180000) as dl:
        pass
    fp = os.path.join(TMP, 'cct_film.webm'); dl.value.save_as(fp); data = open(fp, 'rb').read()
    ok(data[:4] == b'\x1a\x45\xdf\xa3' and len(data) > 3000, '片唔係 webm 或者太細 %d' % len(data))
    last = pg.evaluate('() => FILM.last')
    ok(last and last['marks'] and last['marks'][0].startswith('有 AI'), '錄片冇寫有 AI %s' % last)
    ok(not pg.evaluate("() => document.body.classList.contains('film')"), '錄完冇返回介面')
    # 錄落嘅畫面真係有字幕（由 2D canvas 抽）
    pix = pg.evaluate('''() => { var cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; var c = cv.getContext('2d');
        FILM.rec = { c: c, marks: [] }; render3D(); var d = c.getImageData(30, 30, 1, 1).data; var s = c.getImageData(640, 650, 1, 1).data; FILM.rec = null; return [d[0], d[1], d[2], s[0] + s[1] + s[2]]; }''')
    ok(pix[3] > 0, '錄片冇畫面 %s' % pix)
    # 前後對比
    pg.evaluate('() => { filmStart("ba", 4); }')
    pg.wait_for_function('() => G.view === "ctl"', timeout=120000)
    shot(pg, 'v015_ba_ctl')
    with pg.expect_download(timeout=180000) as dl2:
        pass
    last = pg.evaluate('() => FILM.last')
    ok(last['mode'] == 'ba' and any(m.startswith('有 AI') for m in last['marks']) and any('隔籬' in m for m in last['marks']), '前後對比標籤唔齊 %s' % last)
    ok(pg.evaluate('() => G.view') == 'me', '前後對比完冇返自己間')
    ok(not errs, '頁面錯誤 %s' % errs[:3])
    pg.close(); b.close()
print('fails', fails)
sys.exit(1 if fails else 0)
