#!/usr/bin/env python3
"""合併 src/ 成單一 HTML。輸出：
   dist/sandbox.html            —— 沙盒（Artifact 用，冇 doctype 都得）
   dist/sandbox_standalone.html —— 瀏覽器、GitHub Pages 用
   之後 3D 遊戲會用同一套模組輸出 dist/index.html。"""
import os, re
ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src'); DIST = os.path.join(ROOT, 'dist')
CORE = ['p_consts', 'p_depts', 'p_open', 'p_segs', 'p_layout', 'p_menu', 'p_smart', 'p_engine', 'p_sim']
SANDBOX = CORE + ['p_sandbox']
GAME = SANDBOX + ['p_voxel', 'p_3d', 'p_people', 'p_street', 'p_shop', 'p_nav', 'p_live', 'p_game', 'p_ui', 'p_panels', 'p_ai', 'p_events', 'p_plan', 'p_space', 'p_advice', 'p_regs', 'p_demo', 'p_i18n', 'p_sound', 'p_main', 'p_ux', 'p_save', 'p_qr', 'p_hos', 'p_film', 'p_real', 'p_rain', 'p_smartui', 'p_hirerec', 'p_advisor', 'p_gfx']
THREE = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
GAME_BODY = ('<div id="view"></div><div id="hud" hidden></div><div id="panel" class="glass" hidden></div><div id="toasts"></div>'
             '<div id="title" hidden></div><div id="sbWrap" hidden><div class="sbback"><button class="pill" data-act="sbBack">返主選單</button></div><div class="sb" id="sb"></div></div>'
             '<div id="pops"></div><div id="bubble" hidden></div><div id="fail" hidden></div><div id="modalWrap" hidden></div>')
CSS = ['p_base', 'p_new']

def read(n, ext):
    with open(os.path.join(SRC, n + '.' + ext), encoding='utf-8') as f: return f.read()

def check_comments(js, name):
    # 壓縮一行嘅 code 中間唔可以插 // 註解：簡單檢查 ; 之後同一行有 //
    for i, line in enumerate(js.split('\n')):
        if re.search(r';\s*//(?!/)', line) and 'http' not in line:
            raise SystemExit('%s 第 %d 行：一行 code 中間有 // 註解，請改用 /* */' % (name, i + 1))

# Artifact 搜尋描述（claude:search）：講頁面係乜、玩家做乜、樣子
SEARCH = {
    'game': '香港茶餐廳 3D 經營模擬遊戲：排班、定價、部署 AI 崗位，同一間唔用 AI 嘅傳統茶記比較盈虧。方塊風人物、唐樓街景、深色玻璃介面，有示範模式、崗位診斷同落雨天氣。類似經營模擬、餐廳大亨類遊戲。',
    'sandbox': '茶餐廳 AI 經營沙盒模擬器：唔使玩遊戲，直接試 12 個月現金、敏感度、蒙地卡羅同回本比較。深色圖表介面，屬試算表式商業模擬工具。',
}

def build(mods, title, boot, body='<div class="sb" id="sb"></div>', head='', bodycls=''):
    css = '\n'.join(read(c, 'css') for c in CSS)
    parts = []
    for m in mods:
        if not os.path.exists(os.path.join(SRC, m + '.js')): continue
        js = read(m, 'js'); check_comments(js, m); parts.append('/* ==== %s ==== */\n%s' % (m, js))
    js = '\n'.join(parts)
    desc = SEARCH.get(bodycls or 'sandbox', '')
    html = ('<html lang="zh-HK"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            '<title>%s</title><meta name="claude:search" content="%s"><style>%s</style>%s</head><body class="%s">%s<script>%s\n%s</script></body></html>') % (title, desc, css, head, bodycls, body, js, boot)
    return html

def main():
    os.makedirs(DIST, exist_ok=True)
    h = build(SANDBOX, 'AI 重構茶餐廳 · 沙盒模擬器', 'sbBoot();')
    open(os.path.join(DIST, 'sandbox.html'), 'w', encoding='utf-8').write(h)
    open(os.path.join(DIST, 'sandbox_standalone.html'), 'w', encoding='utf-8').write('<!DOCTYPE html>' + h)
    g = build(GAME, 'AI 重構茶餐廳', 'boot();', GAME_BODY, THREE, 'game')
    open(os.path.join(DIST, 'index.html'), 'w', encoding='utf-8').write(g)
    open(os.path.join(DIST, 'standalone.html'), 'w', encoding='utf-8').write('<!DOCTYPE html>' + g)
    print('built sandbox', len(h), 'game', len(g), 'bytes')

if __name__ == '__main__': main()
