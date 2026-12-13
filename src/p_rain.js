/* p_rain.js — v0.17 落雨畫面（skill 第 5 節「天氣」）：
   邊日落雨由引擎 rainOf 決定（逐日紀錄 rec.rain），畫面同錢一致；冇 rec.rain 就唔落。
   雨粉喺世界座標（唔貼鏡頭），水氹略高過地面（polygonOffset），夜晚有霓虹倒影；雨停 3 個鐘先乾。
   UI 唔用隨機數：雨點位置喺建世界時用 makeRng(種子) 預先定好，之後只係按時間同鏡頭位置循環。 */
var RAIN = { N: 1400, box: [44, 16, 16.6], /* 雨只落喺街（z 0–16.6）：舖頭冇天花（俯視剖面），唔好落入舖 */ drops: null, pud: [], wet: 0, amt: 0, t: 0 };
var PUD_COL = ['#ff4a5c', '#38e0a0', '#ffb43a', '#5ab4ff', '#ff6ad5'];
function rainBuild() {
  if (!W3.ready || typeof THREE === 'undefined') return;
  var R = makeRng(((G && G.s ? G.s.seed : 1) * 97 + 13) >>> 0), N = RAIN.N, B = RAIN.box;
  RAIN.base = new Float32Array(N * 3);
  for (var i = 0; i < N; i++) { RAIN.base[i * 3] = (R() - 0.5) * B[0]; RAIN.base[i * 3 + 1] = R() * B[1]; RAIN.base[i * 3 + 2] = (R() - 0.5) * B[2]; }
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
  var m = new THREE.LineBasicMaterial({ color: '#c3d2e2', transparent: true, opacity: 0, depthWrite: false });
  RAIN.drops = new THREE.LineSegments(g, m); RAIN.drops.frustumCulled = false; RAIN.drops.visible = false; RAIN.drops.renderOrder = 3;
  W3.scene.add(RAIN.drops);
  /* 水氹：行人路兩邊同馬路，每個唔同形狀；位置跟種子 */
  RAIN.pud = [];
  for (var k = 0; k < 18; k++) {
    var road = k % 3 === 2, far = k % 3 === 1;
    var x = (R() - 0.5) * 44, z = road ? 4.9 + R() * 6.2 : far ? 12.4 + R() * 3.2 : 0.5 + R() * 3.1;
    var y = road ? 0.032 : 0.128, sx = 0.5 + R() * 1.3, sz = 0.3 + R() * 0.6;
    var mat = new THREE.MeshPhongMaterial({ color: '#1a2330', specular: '#dfe8f5', shininess: 140, transparent: true, opacity: 0, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, emissive: new THREE.Color(PUD_COL[k % PUD_COL.length]), emissiveIntensity: 0 });
    var mesh = new THREE.Mesh(new THREE.CircleGeometry(1, 20), mat);
    mesh.rotation.x = -Math.PI / 2; mesh.rotation.z = R() * Math.PI; mesh.scale.set(sx, sz, 1); mesh.position.set(x, y, z); mesh.visible = false; mesh.renderOrder = 2;
    W3.scene.add(mesh); RAIN.pud.push(mesh);
  }
}
var _bwRain = buildWorld;
buildWorld = function (s) { _bwRain(s); rainBuild(); };

/* 而家幾大雨（0–1）同幾濕（0–1）：今日雨 → 落緊；停咗 3 個鐘內慢慢乾；琴晚落到夜都計 */
function rainNow() {
  if (!G || !G.wk) return { amt: 0, wet: 0, rn: null };
  var rec = recNow(), t = G.t / 60, rn = rec && rec.rain, amt = 0, wet = 0;
  if (rn && t >= rn.from && t < rn.to) { amt = rn.heavy ? 1 : 0.6; wet = 1; }
  else if (rn && t >= rn.to) wet = Math.max(0, 1 - (t - rn.to) / 3);
  else { var prev = G.d > 0 ? (G.view === 'ctl' ? G.cwk : G.wk).days[G.d - 1] : null, pr = prev && prev.rain; if (pr && pr.to > 21) wet = Math.max(0, 1 - (t + 24 - pr.to) / 3); }
  return { amt: amt, wet: wet, rn: rn };
}
function rainFrame(dt) {
  if (!RAIN.drops || !W3.ready) return;
  var N = rainNow(), st = dt * 2; /* 線性追目標，約半秒內轉晒（慢機都唔會拖） */
  RAIN.amt += clamp(N.amt - RAIN.amt, -st, st); RAIN.wet += clamp(N.wet - RAIN.wet, -st, st);
  var on = RAIN.amt > 0.02; RAIN.drops.visible = on;
  if (on) {
    RAIN.t += dt;
    var p = RAIN.drops.geometry.attributes.position.array, b = RAIN.base, B = RAIN.box, cx = W3.camT.x, cz = 8.3, fall = RAIN.t * 17, len = 0.45 + 0.25 * RAIN.amt;
    var n = Math.floor(RAIN.N * Math.min(1, RAIN.amt + 0.15));
    for (var i = 0; i < RAIN.N; i++) {
      var o = i * 6;
      if (i >= n) { p[o] = p[o + 3] = 0; p[o + 1] = p[o + 4] = -50; p[o + 2] = p[o + 5] = 0; continue; }
      var x = cx + wrapC(b[i * 3] - cx, B[0]), z = cz + wrapC(b[i * 3 + 2] - cz, B[2]), y = ((b[i * 3 + 1] - fall) % B[1] + B[1]) % B[1];
      p[o] = x; p[o + 1] = y + len; p[o + 2] = z; p[o + 3] = x + 0.06; p[o + 4] = y; p[o + 5] = z + 0.02;
    }
    RAIN.drops.geometry.attributes.position.needsUpdate = true;
    RAIN.drops.material.opacity = 0.35 + 0.3 * RAIN.amt;
  }
  var night = W3.night || 0, wv = RAIN.wet > 0.01;
  RAIN.pud.forEach(function (m, i) { m.visible = wv; if (!wv) return; m.material.opacity = 0.62 * RAIN.wet; m.material.emissiveIntensity = night * 0.42 * RAIN.wet * (0.7 + 0.3 * Math.sin(RAIN.t * 2 + i)); });
}
function wrapC(v, L) { return ((v + L / 2) % L + L) % L - L / 2; }

/* 天色：落雨暗啲、灰啲、霧近啲 */
var RAIN_SKY = null;
var _ulRain = updateLight;
updateLight = function (min, shopOpen) {
  _ulRain(min, shopOpen);
  if (!W3.ready) return;
  var a = RAIN.amt;
  if (!RAIN_SKY) RAIN_SKY = new THREE.Color('#6f7a84');
  W3.scene.fog.near = 42 - 18 * a; W3.scene.fog.far = 128 - 46 * a;
  if (a > 0.01) {
    W3.sun.intensity *= 1 - 0.55 * a; W3.hemi.intensity *= 1 - 0.2 * a;
    var g = RAIN_SKY.clone().multiplyScalar(0.35 + 0.65 * (1 - (W3.night || 0)));
    W3.scene.background.lerp(g, 0.6 * a); W3.scene.fog.color.lerp(g, 0.6 * a);
  }
};
var _dfRain = demoFrame;
demoFrame = function (dt) { _dfRain(dt); if (G) rainFrame(dt); };

/* HUD：今日有雨就喺店名嗰行寫（獨立一粒，唔郁 hDate，HUD 唔使重砌） */
var _rhRain = renderHUD;
renderHUD = function () {
  _rhRain();
  var d = document.querySelector('#hud .tl-name'); if (!d || !G || G.title || !G.wk) return;
  var rn = recNow().rain, w = el('hRain');
  if (!rn) { if (w) w.remove(); return; }
  var t = G.t / 60, txt = t < rn.from ? (rn.heavy ? '大雨 ' : '雨 ') + hhmm(rn.from * 60) + ' 起' : t < rn.to ? (rn.heavy ? '落緊大雨' : '落緊雨') + '（' + hhmm(rn.to * 60) + ' 停）' : '雨停咗';
  if (!w) { d.insertAdjacentHTML('beforeend', '<span class="rainc" id="hRain"></span>'); w = el('hRain'); }
  if (w.textContent !== txt) { w.textContent = txt; w.title = '落雨嗰段：散客少約 18%、熟客少約 6%，外賣平台多約 22%、自家外賣多約 15%（大雨再多四成；示範估算）。地下濕到雨停之後 3 個鐘。'; }
};
