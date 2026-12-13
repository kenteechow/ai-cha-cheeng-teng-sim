"""全套測試同時跑（三條線）。用法：python tests/run_all.py [只跑名包含呢啲字嘅測試…]
每個測試寫入 tests/logs/<名>.log；最後列邊個失敗。偶然失敗會自動重跑一次。"""
import os, sys, subprocess, time, glob
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = os.path.join(ROOT, 'tests'); LOG = os.path.join(T, 'logs'); os.makedirs(LOG, exist_ok=True)
NODE = os.environ.get('NODE', 'node'); PY = sys.executable
jobs = [('engine_test', [NODE, os.path.join(T, 'engine_test.js')]), ('balance_test', [NODE, os.path.join(T, 'balance_test.js')])]
for f in sorted(glob.glob(os.path.join(T, '*_test.py'))) + [os.path.join(T, 'game_smoke.py'), os.path.join(T, 'sandbox_smoke.py')]:
    n = os.path.basename(f)[:-3]
    if n == 'v081_test_check': continue
    jobs.append((n, [PY, f]))
want = sys.argv[1:]
if want: jobs = [j for j in jobs if any(w in j[0] for w in want)]
env = dict(os.environ, PYTHONIOENCODING='utf-8', VER=os.environ.get('VER', 'run'))
def run(job):
    n, cmd = job
    for attempt in (1, 2):
        t0 = time.time()
        with open(os.path.join(LOG, n + '.log'), 'w', encoding='utf-8') as f:
            try: rc = subprocess.run(cmd, cwd=ROOT, stdout=f, stderr=subprocess.STDOUT, env=env, timeout=900).returncode
            except subprocess.TimeoutExpired: rc = 'timeout'
        if rc == 0: return n, 0, time.time() - t0, attempt
    return n, rc, time.time() - t0, attempt
t0 = time.time()
with ThreadPoolExecutor(int(os.environ.get('JOBS', '3'))) as ex:
    res = list(ex.map(run, jobs))
for n, rc, dt, att in res: print('%-18s %s %5.0fs%s' % (n, 'OK  ' if rc == 0 else 'FAIL', dt, '（重跑先過）' if rc == 0 and att == 2 else ''))
bad = [r[0] for r in res if r[1] != 0]
print('總共 %.0f 秒；失敗：%s' % (time.time() - t0, bad or '冇'))
sys.exit(1 if bad else 0)
