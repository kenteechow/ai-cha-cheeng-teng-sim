"""生成 hoslab 聯絡 QR（Telegram），寫入 src/p_qr.js（SVG 字串），再用 OpenCV 掃一次確認讀到。
用法：python tools/make_qr.py   （要 pip install qrcode pillow opencv-python-headless）"""
import os, sys, io
import qrcode
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'https://t.me/hoslabworkshop_ken'
qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=2, box_size=10)
qr.add_data(URL); qr.make(fit=True)
m = qr.get_matrix(); n = len(m)
path = ''.join('M%d %dh1v1h-1z' % (x, y) for y, row in enumerate(m) for x, v in enumerate(row) if v)
svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" shape-rendering="crispEdges"><rect width="%d" height="%d" fill="#fff"/><path d="%s" fill="#000"/></svg>' % (n, n, n, n, path)
# 掃一次：用 PIL 畫出嚟，OpenCV 解碼
try:
    import cv2, numpy as np
    img = qr.make_image(fill_color='black', back_color='white').convert('RGB')
    arr = cv2.cvtColor(np.array(img), cv2.COLOR_RGB2BGR)
    got, _, _ = cv2.QRCodeDetector().detectAndDecode(arr)
    if got != URL: sys.exit('QR 掃唔到或者唔啱：%r' % got)
    print('QR 掃到：' + got)
except ImportError:
    sys.exit('冇 opencv：pip install opencv-python-headless')
out = os.path.join(ROOT, 'src', 'p_qr.js')
with open(out, 'w', encoding='utf-8', newline='\n') as f:
    f.write('/* p_qr.js — 由 tools/make_qr.py 生成，唔好手改。hoslab Telegram 聯絡 QR（%s），已用 OpenCV 掃過確認讀到。 */\n' % URL)
    f.write('var HOS_QR_URL = %r;\nvar HOS_QR_SVG = %r;\n' % (URL, svg))
print('寫咗', out, len(svg), 'bytes')
