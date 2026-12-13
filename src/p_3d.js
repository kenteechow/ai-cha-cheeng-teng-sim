/* p_3d.js — 渲染器、鏡頭（城市建造遊戲式，有緩衝同範圍）、燈光、日夜。 */
var W3 = { ready: false, signs: [], lamps: [], dyn: [] };

function init3D(host) {
  if (typeof THREE === 'undefined') { W3.fail = '3D 庫載入唔到'; return false; }
  var r;
  try { r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { W3.fail = '呢部機開唔到 WebGL'; return false; }
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  r.setSize(host.clientWidth, host.clientHeight);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(r.domElement);
  W3.r = r; W3.host = host;
  var gl = r.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
  W3.gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '（瀏覽器冇提供）';
  W3.scene = new THREE.Scene();
  W3.scene.background = new THREE.Color('#9cc3e0');
  W3.scene.fog = new THREE.Fog('#9cc3e0', 42, 128);
  W3.cam = new THREE.PerspectiveCamera(42, host.clientWidth / host.clientHeight, 0.1, 400);
  /* 燈光：中性日光，唔用暖色濾鏡；陰影只計舖頭附近 */
  W3.hemi = new THREE.HemisphereLight('#ffffff', '#8a8f96', 0.45); W3.scene.add(W3.hemi);
  W3.sun = new THREE.DirectionalLight('#ffffff', 0.85);
  W3.sun.castShadow = true; W3.sun.shadow.mapSize.set(2048, 2048);
  var sc = W3.sun.shadow.camera; sc.left = -18; sc.right = 18; sc.top = 18; sc.bottom = -18; sc.near = 1; sc.far = 80;
  W3.sun.shadow.bias = -0.0005;
  W3.scene.add(W3.sun); W3.scene.add(W3.sun.target);
  W3.amb = new THREE.AmbientLight('#ffffff', 0.12); W3.scene.add(W3.amb);
  /* 鏡頭：輸入只改目標，畫面慢慢追 */
  W3.camT = { x: 0, z: -3, yaw: 0.3, pitch: 0.95, dist: 20 };
  W3.camC = { x: 0, z: -2, yaw: 0.35, pitch: 0.82, dist: 22 };
  W3.bounds = { x0: -30, x1: 30, z0: -16, z1: 22 };
  bindCam(r.domElement);
  window.addEventListener('resize', resize3D);
  W3.ready = true;
  return true;
}
function resize3D() {
  if (!W3.r) return;
  var w = W3.host.clientWidth, h = W3.host.clientHeight;
  W3.r.setSize(w, h); W3.cam.aspect = w / h; W3.cam.updateProjectionMatrix();
}
function camReset() { W3.camT = { x: 0, z: -3, yaw: 0.3, pitch: 0.95, dist: 20 }; }
function camFocus(x, z, dist) { W3.camT.x = x; W3.camT.z = z; if (dist) W3.camT.dist = dist; }

function bindCam(el) {
  var drag = null, moved = 0, keys = {};
  el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  el.addEventListener('pointerdown', function (e) { drag = { b: e.button, x: e.clientX, y: e.clientY }; moved = 0; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', function (e) {
    if (!drag) { hover3D(e); return; }
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    var T = W3.camT;
    if (drag.b === 2 || e.shiftKey) { T.yaw -= dx * 0.006; T.pitch = clamp(T.pitch + dy * 0.004, pitchMin(T.dist), 1.38); }
    else {
      var s = T.dist * 0.0022, c = Math.cos(T.yaw), sn = Math.sin(T.yaw);
      T.x -= (dx * c + dy * sn) * s; T.z -= (-dx * sn + dy * c) * s; clampCam();
    }
  });
  el.addEventListener('pointerup', function (e) {
    if (drag && moved < 6 && drag.b === 0) click3D(e);
    drag = null;
  });
  el.addEventListener('wheel', function (e) {
    e.preventDefault();
    var T = W3.camT, f = Math.exp(e.deltaY * 0.0012), nd = clamp(T.dist * f, 6, 60);
    /* 向游標縮放：目標向游標方向移少少 */
    var p = groundAt(e.clientX, e.clientY);
    if (p && nd < T.dist) { var k = 1 - nd / T.dist; T.x += (p.x - T.x) * k * 0.8; T.z += (p.z - T.z) * k * 0.8; }
    T.dist = nd; T.pitch = Math.max(T.pitch, pitchMin(nd)); clampCam();
  }, { passive: false });
  window.addEventListener('keydown', function (e) { if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return; keys[e.key.toLowerCase()] = 1; });
  window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = 0; });
  W3.keys = keys;
  /* 手機雙指：縮放 */
  var pts = {};
  el.addEventListener('touchmove', function (e) {
    if (e.touches.length === 2) {
      var d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      if (pts.d) { W3.camT.dist = clamp(W3.camT.dist * pts.d / d, 6, 60); }
      pts.d = d; e.preventDefault();
    }
  }, { passive: false });
  el.addEventListener('touchend', function () { pts = {}; });
}
function pitchMin(dist) { return dist > 35 ? 0.62 : dist > 18 ? 0.5 : 0.36; } /* 拉遠唔可以太平，唔係見到地圖外面 */
function clampCam() { var T = W3.camT, B = W3.bounds; T.x = clamp(T.x, B.x0, B.x1); T.z = clamp(T.z, B.z0, B.z1); }
function camKeys(dt) {
  var k = W3.keys || {}, T = W3.camT, sp = T.dist * 0.9 * dt, c = Math.cos(T.yaw), s = Math.sin(T.yaw);
  if (k.w) { T.x -= s * sp; T.z -= c * sp; } if (k.s) { T.x += s * sp; T.z += c * sp; }
  if (k.a) { T.x -= c * sp; T.z += s * sp; } if (k.d) { T.x += c * sp; T.z -= s * sp; }
  if (k.q) T.yaw += dt * 1.2; if (k.e) T.yaw -= dt * 1.2;
  if (k.r) T.dist = clamp(T.dist * (1 - dt), 6, 60); if (k.f) T.dist = clamp(T.dist * (1 + dt), 6, 60);
  if (k.w || k.a || k.s || k.d) clampCam();
}
function updateCam(dt) {
  camKeys(dt);
  var T = W3.camT, C = W3.camC, a = 1 - Math.exp(-dt * 7);
  ['x', 'z', 'yaw', 'pitch', 'dist'].forEach(function (k) { C[k] += (T[k] - C[k]) * a; });
  var cp = Math.cos(C.pitch), sp = Math.sin(C.pitch);
  W3.cam.position.set(C.x + Math.sin(C.yaw) * cp * C.dist, sp * C.dist + 0.5, C.z + Math.cos(C.yaw) * cp * C.dist);
  W3.cam.lookAt(C.x, 0.8, C.z);
  /* 鏡頭退到對面樓後面：隱藏擋住視線嗰排樓（剖面睇法） */
  var cz = W3.cam.position.z;
  if (typeof STREET !== 'undefined' && STREET.oppG) { STREET.oppG.visible = cz < 16.5; if (STREET.oppUp) STREET.oppUp.visible = cz < 16.5; STREET.farG.visible = cz < 31; } /* 鏡頭走到對面後面：成排對面樓收起（剖面），唔遮住自己間舖 */
}
var _ray;
function groundAt(cx, cy) {
  if (!W3.r) return null;
  var rc = W3.r.domElement.getBoundingClientRect(), v = new THREE.Vector2((cx - rc.left) / rc.width * 2 - 1, -(cy - rc.top) / rc.height * 2 + 1);
  _ray = _ray || new THREE.Raycaster(); _ray.setFromCamera(v, W3.cam);
  var o = _ray.ray.origin, d = _ray.ray.direction; if (Math.abs(d.y) < 1e-4) return null;
  var t = -o.y / d.y; if (t < 0) return null; return { x: o.x + d.x * t, z: o.z + d.z * t };
}
function pickAt(cx, cy) {
  var rc = W3.r.domElement.getBoundingClientRect(), v = new THREE.Vector2((cx - rc.left) / rc.width * 2 - 1, -(cy - rc.top) / rc.height * 2 + 1);
  _ray = _ray || new THREE.Raycaster(); _ray.setFromCamera(v, W3.cam);
  var hits = _ray.intersectObjects(W3.pickables || [], true);
  for (var i = 0; i < hits.length; i++) { var o = hits[i].object; while (o && !o.userData.pick) o = o.parent; if (o) return o.userData.pick; }
  return null;
}
function click3D(e) { var p = pickAt(e.clientX, e.clientY); if (p && typeof onPick === 'function') onPick(p, e); }
function hover3D(e) {
  if (!W3.pickables || (W3._hv && performance.now() - W3._hv < 80)) return; W3._hv = performance.now();
  var p = pickAt(e.clientX, e.clientY); W3.r.domElement.style.cursor = p ? 'pointer' : '';
}

/* ── 日夜：分鐘（0–1440）→ 天色、太陽、街燈、招牌 ── */
var SKY = [[0, '#0d1626', 0.0], [300, '#1c2740', 0.05], [360, '#e3a77a', 0.35], [420, '#a9cbe6', 0.75], [720, '#9cc3e0', 1.0], [1020, '#a6c4dc', 0.85], [1110, '#e0956b', 0.4], [1170, '#2a3150', 0.1], [1260, '#111a2c', 0.0], [1440, '#0d1626', 0.0]];
function skyAt(min) {
  for (var i = 1; i < SKY.length; i++) if (min <= SKY[i][0]) {
    var a = SKY[i - 1], b = SKY[i], k = (min - a[0]) / (b[0] - a[0]);
    return { col: new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k), day: a[2] + (b[2] - a[2]) * k };
  }
  return { col: new THREE.Color(SKY[0][1]), day: 0 };
}
function updateLight(min, shopOpen) {
  var s = skyAt(min), day = s.day, night = 1 - day;
  W3.scene.background.copy(s.col); W3.scene.fog.color.copy(s.col);
  /* 夜晚：環境光壓低、偏藍；店內、招牌、街燈、窗反而光 */
  W3.sun.intensity = 0.03 + 0.67 * day; W3.hemi.intensity = 0.07 + 0.43 * day; W3.amb.intensity = 0.05 + 0.07 * day;
  W3.sun.color.setRGB(1 - 0.45 * night, 1 - 0.3 * night, 1);
  W3.hemi.color.setRGB(1 - 0.55 * night, 1 - 0.45 * night, 1 - 0.1 * night);
  var ang = (min - 360) / 720 * Math.PI;
  W3.sun.position.set(Math.cos(ang) * 30, Math.max(6, Math.sin(ang) * 40), 18);
  W3.sun.target.position.set(0, 0, -3);
  var lampOn = night > 0.35 ? Math.min(1, (night - 0.35) * 3) : 0;
  W3.lamps.forEach(function (L) { L.light.intensity = lampOn * (L.max || 0.9); if (L.bulb) L.bulb.emissiveIntensity = 0.2 + lampOn; });
  W3.signs.forEach(function (m) { m.emissiveIntensity = 0.12 + lampOn * 1.25; });
  (W3.winLit || []).forEach(function (m, i) { m.emissiveIntensity = lampOn * (0.75 + 0.15 * i); });
  /* 店內：開舖先著燈；夜晚暖黃、明顯，好似街上望入去嘅茶記 */
  var inside = shopOpen ? 0.2 + 0.8 * night : 0.04;  /* v0.8.2：夜晚唔好爆光，靠街暗嚟襯 */
  (W3.shopLights || []).forEach(function (l) { l.intensity += (inside - l.intensity) * 0.08; });
  if (W3.shopSpill) W3.shopSpill.intensity += ((shopOpen ? 0.9 * lampOn : 0) - W3.shopSpill.intensity) * 0.08;
  if (W3.floorMat) W3.floorMat.emissiveIntensity = shopOpen ? 0.1 * night : 0;
  if (W3.tubeMat) W3.tubeMat.emissiveIntensity = shopOpen ? 0.85 + 0.3 * night : 0.1;
  W3.night = night;
}
function render3D() { if (W3.ready) W3.r.render(W3.scene, W3.cam); }
