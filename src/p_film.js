/* p_film.js — v0.15 拍片工具（skill 0.3）：
   拍片模式（H：收埋介面、鏡頭慢轉）、錄 30 秒片（1280×720 webm，角落有冇 AI 標籤同字幕）、
   錄前後對比（先錄自己間，再錄冇 AI 嘅隔籬，同一條片）。
   錄影：每幀喺 render3D 之後即刻將 WebGL 畫面畫落 2D canvas（同一個 task 入面，唔使 preserveDrawingBuffer），再加標籤同字幕。 */
var FILM = { on: false, spin: true, rec: null, sub: '', dur: 30 };
function filmToggle(on) {
  FILM.on = on == null ? !FILM.on : !!on;
  document.body.classList.toggle('film', FILM.on);
  if (FILM.on) { toast('拍片模式：H 或者 Esc 返回；拖鏡頭照用得'); W3.camT.pitch = Math.max(W3.camT.pitch, 0.55); }
}
ACT.film = function () { nextModal(); filmToggle(true); };
KEYS_EXTRA.push(['H', '拍片模式（收埋介面、鏡頭慢轉）']);
window.addEventListener('keydown', function (e) { /* window 捕獲階段：先過其他鍵盤處理，Esc 唔會再開設定 */
  if (!G || G.title || e.ctrlKey || e.metaKey || e.altKey) return;
  var t = e.target; if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
  if (e.key === 'h' || e.key === 'H') { e.preventDefault(); filmToggle(); }
  else if (e.key === 'Escape' && FILM.on) { e.preventDefault(); e.stopImmediatePropagation(); filmToggle(false); }
}, true);

/* 鏡頭慢轉：拍片模式或者錄緊都轉（可以喺設定關） */
var _dfFilm = demoFrame;
demoFrame = function (dt) {
  _dfFilm(dt);
  if (!G || G.title || !W3.ready) return;
  if ((FILM.on || FILM.rec) && FILM.spin) W3.camT.yaw += dt * 0.07;
  if (FILM.rec) filmTick(dt);
};

/* ── 錄影 ── */
function filmCan() { return typeof MediaRecorder !== 'undefined' && !!document.createElement('canvas').captureStream; }
function filmMime() {
  var c = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  for (var i = 0; i < c.length; i++) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(c[i])) return c[i];
  return '';
}
function filmStart(mode, secs) {
  if (FILM.rec) return;
  if (!W3.ready) { toast('呢部機開唔到 3D，錄唔到片', 'bad'); return; }
  if (!filmCan()) { toast('呢個瀏覽器唔支援錄影（要 Chrome、Edge 或者 Firefox）', 'bad'); return; }
  var cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720;
  var mime = filmMime(), stream = cv.captureStream(30), chunks = [];
  var mr; try { mr = mime ? new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6e6 }) : new MediaRecorder(stream); } catch (e) { toast('開唔到錄影：' + e.message, 'bad'); return; }
  mr.ondataavailable = function (ev) { if (ev.data && ev.data.size) chunks.push(ev.data); };
  mr.onstop = function () { filmSave(new Blob(chunks, { type: 'video/webm' }), mode); };
  var total = secs || FILM.dur;
  FILM.rec = { cv: cv, c: cv.getContext('2d'), mr: mr, mode: mode, t: 0, total: total, half: mode === 'ba' ? total / 2 : 0, swapped: false, view0: G.view, marks: [] };
  if (mode === 'ba' && G.view !== 'me') { G.view = 'me'; liveSwap(); renderHUD(); }
  if (G.paused) G.paused = false;
  mr.start(500);
  filmToggle(true);
  filmBadge();
}
function filmTick(dt) {
  var R = FILM.rec; R.t += dt;
  if (R.mode === 'ba' && !R.swapped && R.t >= R.half) { R.swapped = true; G.view = 'ctl'; liveSwap(); renderHUD(); }
  filmBadge();
  if (R.t >= R.total) filmStop();
}
function filmStop() {
  var R = FILM.rec; if (!R) return; FILM.rec = null;
  try { R.mr.stop(); } catch (e) {}
  if (R.mode === 'ba' && G.view !== R.view0) { G.view = R.view0; liveSwap(); renderHUD(); }
  FILM.last = { mode: R.mode, marks: R.marks, secs: Math.round(R.t) };
  filmToggle(false); filmBadge();
}
ACT.filmStop = function () { filmStop(); };
function filmSave(blob, mode) {
  FILM.blob = blob;
  var a = document.createElement('a'), u = URL.createObjectURL(blob);
  a.href = u; a.download = (mode === 'ba' ? '前後對比-' : '茶記-') + G.s.name + '-' + isoOf(G.s.day) + '.webm';
  document.body.appendChild(a); a.click(); rm2(a); setTimeout(function () { URL.revokeObjectURL(u); }, 8000);
  toast('已下載片段（' + (blob.size / 1048576).toFixed(1) + ' MB，webm）');
}
function filmBadge() {
  var b = el('recBadge'), R = FILM.rec;
  if (!R) { if (b) b.hidden = true; return; }
  if (!b) { document.body.insertAdjacentHTML('beforeend', '<button id="recBadge" class="recb" data-act="filmStop" title="撳一下停">●</button>'); b = el('recBadge'); }
  b.hidden = false; b.textContent = '● 錄緊 ' + Math.ceil(Math.max(0, R.total - R.t)) + ' 秒 · 撳一下停';
}

/* 每幀畫一次：3D 畫面 → 1280×720（cover 裁切）→ 標籤、字幕 */
var _r3Film = render3D;
render3D = function () {
  _r3Film();
  var R = FILM.rec; if (!R || !W3.ready) return;
  var src = W3.r.domElement, c = R.c, W = 1280, H = 720, sw = src.width, sh = src.height;
  if (!sw || !sh) return;
  var k = Math.max(W / sw, H / sh), dw = sw * k, dh = sh * k;
  c.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
  filmOverlay(c, W, H);
};
function filmLabel() {
  var ctl = G.view === 'ctl', s = ctl ? G.ctl : G.s, n = ctl ? 0 : aiCount(s);
  return { ai: n > 0, txt: ctl ? '冇 AI · 隔籬傳統茶記' : n ? '有 AI · ' + n + ' 個崗位' : '冇 AI · 你間舖', name: s.name };
}
function filmSubAuto() {
  var rec = recNow(), so = todaySoFar(rec, G.t), s = stShop();
  return hhmm(G.t) + ' · 今日客 ' + Math.round(so.cust) + ' 位 · 人手 ' + s.staff.filter(function (p) { return !p.quit; }).length + ' 人';
}
function filmOverlay(c, W, H) {
  var L = filmLabel(), F = '"Noto Sans HK","PingFang HK","Microsoft JhengHei",sans-serif', R = FILM.rec;
  if (!R.marks.length || R.marks[R.marks.length - 1] !== L.txt) R.marks.push(L.txt);
  /* 左上：有冇 AI */
  c.font = '700 26px ' + F; var tw = c.measureText(L.txt).width;
  c.fillStyle = 'rgba(0,0,0,.62)'; c.fillRect(24, 24, tw + 58, 48);
  c.fillStyle = L.ai ? '#2fcf78' : '#ff8a3d'; c.beginPath(); c.arc(46, 48, 8, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff'; c.fillText(L.txt, 64, 57);
  c.font = '500 20px ' + F; c.fillStyle = 'rgba(255,255,255,.85)'; c.fillText(L.name, 26, 98);
  /* 字幕：自己打嘅優先，冇就自動寫時間、客、人手 */
  var sub = FILM.sub || filmSubAuto();
  c.font = '700 30px ' + F; var sw2 = c.measureText(sub).width;
  c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect((W - sw2) / 2 - 18, H - 92, sw2 + 36, 50);
  c.fillStyle = '#fff'; c.fillText(sub, (W - sw2) / 2, H - 56);
  c.font = '400 16px ' + F; c.fillStyle = 'rgba(255,255,255,.7)'; c.fillText('模擬 · AI 重構茶餐廳 · hoslab', W - 250, H - 18);
}

/* ── 設定入口：一行拍片 ── */
var _osFilm = openSettings;
openSettings = function () {
  _osFilm();
  var set = document.querySelector('#modalWrap .set');
  if (!set || !G || G.title) return;
  var ok = filmCan() && W3.ready, why = !W3.ready ? '呢部機開唔到 3D' : '呢個瀏覽器唔支援錄影';
  set.insertAdjacentHTML('beforeend', '<div class="set-row film-row"><span class="lab">拍片</span>' +
    '<button class="btn" data-act="film">拍片模式（H）</button>' +
    '<button class="btn" data-act="filmRec"' + (ok ? '' : ' disabled title="' + why + '"') + '>錄 30 秒</button>' +
    '<button class="btn" data-act="filmBA"' + (ok ? '' : ' disabled title="' + why + '"') + '>錄前後對比</button></div>' +
    '<div class="set-row"><span class="lab">字幕</span><input id="filmSub" class="filmsub" maxlength="28" placeholder="留空＝自動寫時間、客數、人手" value="' + h(FILM.sub) + '">' +
    '<label class="chk"><input type="checkbox" id="filmSpin"' + (FILM.spin ? ' checked' : '') + '> 鏡頭慢轉</label></div>' +
    '<p class="fine">片係 1280×720 webm，左上角寫有冇 AI；前後對比先錄 15 秒你間舖，再錄 15 秒隔籬（冇 AI），之後返自己間。錄嘅時候唔使開介面，撳紅掣可以早啲停。</p>');
  el('filmSub').addEventListener('input', function (e) { FILM.sub = e.target.value.trim(); });
  el('filmSpin').addEventListener('change', function (e) { FILM.spin = e.target.checked; });
};
ACT.filmRec = function () { nextModal(); filmStart('one'); };
ACT.filmBA = function () { nextModal(); filmStart('ba'); };
var _ttFilm = toTitle;
toTitle = function () { if (FILM.rec) filmStop(); filmToggle(false); _ttFilm(); };
