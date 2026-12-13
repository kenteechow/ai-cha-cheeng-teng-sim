"""v0.4 測試：示範模式 13 步、三語切換還原、冇 AI 牌子名；v0.9.2 起落手做已刪（檢查冇殘留）。"""
import sys, os, time
sys.path.insert(0, os.path.dirname(__file__))
from game_smoke_lib import open_game, shot, errs
from playwright.sync_api import sync_playwright
fails = []
def ok(c, m):
    if not c: fails.append(m)
with sync_playwright() as p:
    b, pg = open_game(p, 1440, 900)
    # 事件、示範字幕唔寫具體 AI 牌子名
    brands = pg.evaluate('''() => { var re=/ChatGPT|OpenAI|Claude|Gemini|Whisper|DeepSeek|Copilot|豆包/; var txt=JSON.stringify(EVENTS.map(e=>[e.vars,e.ai,e.choices.map(c=>[c.label,c.pro,c.con])]))+DEMO_STEPS.map(d=>d.cap).join(''); return re.test(txt); }''')
    ok(not brands, '事件或者示範字幕有 AI 牌子名')
    pg.click('[data-act=pickOp][data-v=A]'); pg.click('[data-act=startOp][data-v=A]'); pg.click('[data-act=modalBtn]')
    pg.evaluate('() => { NOPOP=true; advance(10*60 - G.t); NOPOP=false; }')
    ok(pg.locator('[data-act=handsStart]').count() == 0 and pg.evaluate('() => typeof HANDS === "undefined" && typeof handsStart === "undefined" && !document.getElementById("hands")'), '落手做仲有殘留')
    # 三語
    pg.evaluate('() => { SET.lang="en"; i18nApply(); }'); time.sleep(0.5); shot(pg, 'v040_lang_en')
    ok('Cash' in pg.inner_text('#hKpi'), '英文冇轉到 KPI')
    pg.evaluate('() => { SET.lang="zh"; i18nApply(); openPanel("biz","today"); }'); time.sleep(0.5); shot(pg, 'v040_lang_zh')
    pg.evaluate('() => { SET.lang="yue"; i18nApply(); }'); time.sleep(0.3)
    ok('現金' in pg.inner_text('#hKpi') and '而家' in pg.inner_text('body'), '切返粵語冇還原')
    pg.evaluate('() => closePanel()')
    # 示範模式
    pg.evaluate('() => toTitle()'); time.sleep(0.5); pg.click('[data-act=demo]'); time.sleep(0.5)
    for i in range(13):
        if i in (1, 3, 5, 6, 8, 10, 11): time.sleep(1.2); shot(pg, 'v040_demo_%02d' % (i + 1))
        if i < 12:
            pg.keyboard.press('3') if i == 2 else None
            pg.click('[data-act=demoNext]'); time.sleep(0.4)
    ok(pg.evaluate('() => DEMO.i') == 12, '示範冇行到最後一步')
    ok(pg.evaluate('() => G.speed') == 3, '示範期間鍵盤調速冇效')
    pg.click('[data-act=demoNext]'); time.sleep(0.5); ok(pg.evaluate('() => !DEMO.on && !document.getElementById("title").hidden'), '示範完應該返主選單')
    b.close()
print('fails', fails); print('errs', errs[:10])
sys.exit(1 if fails or errs else 0)
