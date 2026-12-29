/* p_gfx.js — v0.18 畫質：自動／高／中／低。自動模式量住每秒幾多幀，慢就逐級減，唔會自己跳返上去（避免一時高一時低）。
   只改像素比、陰影同真燈數目；遊戲計數、招牌燈光（自發光）同天氣唔受影響。 */
var GFX = {
  lv: 2, n: 0, sum: 0, last: 0, fps: 0, name: ['低', '中', '高'],
  set: [{ pr: 0.85, shadow: 0, lamps: 2, every: 0 }, { pr: 1.25, shadow: 1024, lamps: 5, every: 3 }, { pr: 2, shadow: 2048, lamps: 99, every: 1 }]
};
if (SET.gfx == null) SET.gfx = 'auto';
function gfxLevel() { return SET.gfx === 'hi' ? 2 : SET.gfx === 'mid' ? 1 : SET.gfx === 'lo' ? 0 : SET.gfxAuto == null ? 2 : SET.gfxAuto; }
function gfxApply() {
  if (!W3.ready) return;
  var lv = GFX.lv = gfxLevel(), q = GFX.set[lv], pr = Math.min(q.pr, window.devicePixelRatio || 1);
  if (lv === 0) pr = Math.min(0.85, pr);
  if (Math.abs(W3.r.getPixelRatio() - pr) > 0.001) { W3.r.setPixelRatio(pr); resize3D(); }
  W3.sun.castShadow = q.shadow > 0;
  if (q.shadow && W3.sun.shadow.mapSize.x !== q.shadow) { W3.sun.shadow.mapSize.set(q.shadow, q.shadow); if (W3.sun.shadow.map) { W3.sun.shadow.map.dispose(); W3.sun.shadow.map = null; } }
  W3.r.shadowMap.autoUpdate = q.every === 1; W3.r.shadowMap.needsUpdate = true;
  gfxLamps();
}
/* 真街燈：按離舖頭遠近固定揀（唔跟鏡頭，左右擺唔會變）；中、低畫質日頭熄咗嘅燈直接唔計 */
function gfxLamps() {
  var q = GFX.set[GFX.lv], L = (W3.lamps || []).filter(function (x) { return x.light && x.light.isLight; });
  if (!W3.lampOrd || W3.lampOrd.src !== W3.lamps) { W3.lampOrd = L.slice().sort(function (a, b) { return gfxDist(a) - gfxDist(b); }); W3.lampOrd.src = W3.lamps; }
  W3.lampOrd.forEach(function (x, i) { var v = i < q.lamps && (GFX.lv === 2 || x.light.intensity > 0); if (x.light.visible !== v) x.light.visible = v; });
}
function gfxDist(x) { var p = x.light.parent.position; return p.x * p.x + (p.z - 2) * (p.z - 2); }
function gfxMeasure(now) {
  var d = now - GFX.last; GFX.last = now;
  if (document.hidden || d <= 0 || d > 4000) { GFX.n = GFX.sum = 0; return; }
  GFX.n++; GFX.sum += d;
  if (GFX.sum < 4000 || GFX.n < 4) return;
  GFX.fps = GFX.n * 1000 / GFX.sum; GFX.n = GFX.sum = 0;
  var o = el('gfxNow'); if (o) o.textContent = gfxText();
  if (SET.gfx === 'auto' && GFX.fps < 26 && GFX.lv > 0) { SET.gfxAuto = GFX.lv - 1; saveSet(); gfxApply(); }
}
function gfxText() { return '而家：' + GFX.name[GFX.lv] + (GFX.fps ? '，每秒約 ' + (GFX.fps < 10 ? GFX.fps.toFixed(1) : Math.round(GFX.fps)) + ' 幀' : ''); }
var _r3Gfx = render3D;
render3D = function () {
  if (W3.ready) { if (GFX.lv < 2) gfxLamps(); if (GFX.lv === 1 && (GFX.f = (GFX.f || 0) + 1) % 3 === 0) W3.r.shadowMap.needsUpdate = true; }
  _r3Gfx(); gfxMeasure(performance.now());
};
var _bwGfx = buildWorld;
buildWorld = function (s) { _bwGfx(s); gfxApply(); GFX.n = GFX.sum = 0; GFX.last = performance.now(); };
var _osGfx = openSettings;
openSettings = function () {
  _osGfx();
  var b = document.querySelector('#modalWrap .set'); if (!b) return;
  var f = b.querySelector(':scope > .fine:last-child'), t = '<div class="set-row" id="gfxRow"><span class="lab">畫質</span>' + [['auto', '自動'], ['hi', '高'], ['mid', '中'], ['lo', '低（慢機）']].map(function (x) { return '<button class="pill' + (SET.gfx === x[0] ? ' on' : '') + '" data-act="gfx" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '<span class="fine" id="gfxNow">' + gfxText() + '</span></div>';
  if (f) f.insertAdjacentHTML('beforebegin', t); else b.insertAdjacentHTML('beforeend', t);
};
ACT.gfx = function (b) {
  SET.gfx = b.dataset.v; if (SET.gfx === 'auto') delete SET.gfxAuto; /* 重新由高開始量 */
  saveSet(); GFX.n = GFX.sum = 0; gfxApply();
  document.querySelectorAll('[data-act=gfx]').forEach(function (x) { x.classList.toggle('on', x.dataset.v === SET.gfx); });
  var o = el('gfxNow'); if (o) o.textContent = gfxText(); sfx('click');
};
