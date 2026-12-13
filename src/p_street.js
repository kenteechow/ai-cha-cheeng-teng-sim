/* p_street.js — 香港街景：唐樓、鄰舖、靠左行嘅馬路、雙黃線、斑馬線、交通燈、街燈、的士、小巴、路人。
   座標：舖頭門口喺 z=0，舖內向 −z；行人路 z 0–4；馬路 z 4–12；對面行人路 z 12–16；對面舖 z 16 起。 */
var STREET = { cars: [], walkers: [], light: { t: 0, phase: 'g' } };
var NEIGHBORS = [
  { name: '大眾藥房', bg: '#1f6f43', fg: '#ffffff', inside: 'shelf', col: '#e9efe6' },
  { name: '合興五金', bg: '#f2c230', fg: '#2b2b2b', inside: 'hardware', col: '#d8d2c4' },
  { name: '恒昌找換', bg: '#163e7a', fg: '#ffd84d', inside: 'counter', col: '#cfd8e6' },
  { name: '和記士多', bg: '#c0392b', fg: '#fff3c4', inside: 'shelf', col: '#efe4cf' },
  { name: '回春涼茶', bg: '#3b2a1e', fg: '#f5d48a', inside: 'counter', col: '#e2cfa8' },
  { name: '旺記車仔麵', bg: '#e8731c', fg: '#ffffff', inside: 'noodle', col: '#f0dcc0' },
  { name: '新光電器', bg: '#2a6db0', fg: '#ffffff', inside: 'shelf', col: '#dfe5ec' },
  { name: '潔白洗衣', bg: '#7aa7c7', fg: '#10304a', inside: 'counter', col: '#eef3f6' }
];
var FACADE = ['#cfc6b4', '#d8cdb8', '#bfc7c2', '#d6c2a8', '#c9c0c8', '#c6cfc3', '#d9d0bd'];

function buildStreet(shopW) {
  var root = vxGroup(W3.scene); STREET.root = root;
  VX.phong = true; /* 地面、路面、線：逐像素計光，路燈同車燈照到地 */
  /* 地面、行人路（米色階磚）、石壆、馬路 */
  vxBox(root, 260, 0.02, 80, '#5a5f63', 0, -0.03, 4, { recv: true });
  vxBox(root, 260, 0.12, 4, '#cdbfa6', 0, 0, 2, { recv: true });               /* 我哋呢邊行人路 */
  vxBox(root, 260, 0.12, 4, '#cdbfa6', 0, 0, 14, { recv: true });              /* 對面行人路 */
  vxBox(root, 260, 0.16, 0.2, '#9b9b96', 0, 0, 4.0);                           /* 石壆 */
  vxBox(root, 260, 0.16, 0.2, '#9b9b96', 0, 0, 12.0);
  vxBox(root, 260, 0.02, 7.8, '#3d4144', 0, 0, 8, { recv: true });             /* 馬路 */
  /* 階磚紋 */
  for (var x = -69; x < 70; x += 1.2) { vxBox(root, 0.03, 0.005, 3.9, '#bcae95', x, 0.121, 2); vxBox(root, 0.03, 0.005, 3.9, '#bcae95', x, 0.121, 14); }
  /* 雙黃線（路邊）同中間白線 */
  [4.35, 4.5, 11.5, 11.65].forEach(function (z) { vxBox(root, 260, 0.004, 0.1, '#f2c230', 0, 0.021, z); });
  for (var x2 = -128; x2 < 128; x2 += 4) vxBox(root, 2.2, 0.004, 0.14, '#f0f0f0', x2, 0.021, 8);
  /* 斑馬線同停車線、「望右 LOOK RIGHT」 */
  var CX = 15; STREET.cross = CX;
  for (var z = 4.6; z < 11.6; z += 0.9) vxBox(root, 3.2, 0.004, 0.5, '#f0f0f0', CX, 0.022, z + 0.25);
  vxBox(root, 0.25, 0.004, 3.6, '#f0f0f0', CX - 2.6, 0.022, 6.1);   /* 向 +x 車嘅停車線 */
  vxBox(root, 0.25, 0.004, 3.6, '#f0f0f0', CX + 2.6, 0.022, 9.9);
  VX.phong = false;
  var look = vxCanvasTex(256, 64, function (g, W, H) { g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, W, H); g.fillStyle = '#f0f0f0'; g.font = '900 30px "Noto Sans HK",sans-serif'; g.textAlign = 'center'; g.fillText('望右 LOOK RIGHT', W / 2, 42); });
  var lp = vxPlane(root, look, 2.6, 0.65, CX, 0.025, 4.95); lp.rotation.x = -Math.PI / 2;
  var lp2 = vxPlane(root, look, 2.6, 0.65, CX, 0.025, 11.05); lp2.rotation.x = -Math.PI / 2; lp2.rotation.z = Math.PI;
  /* 路邊鐵欄 */
  for (var x3 = -40; x3 < 40; x3 += 2.2) { if (Math.abs(x3 - CX) < 3) continue; vxBox(root, 2.0, 0.05, 0.05, '#c8cbce', x3, 0.95, 3.82); vxBox(root, 0.05, 0.95, 0.05, '#c8cbce', x3 - 1, 0, 3.82); }
  /* 交通燈（車）同行人燈 */
  STREET.tl = [trafficLight(root, CX - 2.9, 3.6, 0), trafficLight(root, CX + 2.9, 12.4, Math.PI)];
  STREET.pl = [pedLight(root, CX + 1.7, 3.7, Math.PI), pedLight(root, CX - 1.7, 12.3, 0)];
  /* 街燈（只有最近舖頭嘅幾盞有真燈光；位置固定，唔跟鏡頭變） */
  [-18, -6, 6, 18, 30, -30].forEach(function (x) { streetLamp(root, x, 3.6, true); });
  [-12, 0, 12, 24].forEach(function (x) { streetLamp(root, x, 12.4, true, true); });
  for (var lx = 42; lx <= 114; lx += 12) { streetLamp(root, lx, 3.6, false); streetLamp(root, -lx, 3.6, false); streetLamp(root, lx, 12.4, false, true); streetLamp(root, -lx - 12, 12.4, false, true); }
  /* 巴士站 */
  var bs = vxGroup(root, -22, 0.12, 13.2);
  vxBox(bs, 4, 0.08, 1.2, '#7c8a96', 0, 2.5, 0); vxBox(bs, 0.08, 2.5, 0.08, '#7c8a96', -1.9, 0, -0.5); vxBox(bs, 0.08, 2.5, 0.08, '#7c8a96', 1.9, 0, -0.5);
  vxSign(bs, '巴士站', 1.0, 0.4, 0.05, 2.3, 2.3, -0.4, { bg: '#c0392b', fg: '#fff' });
  /* 港鐵出口 */
  var mtr = vxGroup(root, 34, 0.12, 14.5);
  vxBox(mtr, 4, 3, 2.4, '#dcdfe2', 0, 0, 0); vxBox(mtr, 3.2, 2.4, 0.1, '#30363b', 0, 0, -1.22);
  vxSign(mtr, '港鐵 B 出口', 2.6, 0.45, 0.08, 0, 2.6, -1.25, { bg: '#b3261e', fg: '#fff' });

  /* 我哋呢邊嘅樓：舖頭兩邊各三間鄰舖 */
  var x0 = shopW / 2, w = 6;
  STREET.blocks = [];
  for (var i = 0; i < 4; i++) {
    neighborShop(root, x0 + 0.15 + w / 2 + i * (w + 0.15), 0, NEIGHBORS[i], w, false, i);
    neighborShop(root, -x0 - 0.15 - w / 2 - i * (w + 0.15), 0, NEIGHBORS[4 + i], w, false, 4 + i);
  }
  /* 唐樓樓上：每間舖頂都有樓 */
  for (var j = -4; j <= 4; j++) {
    var bx = j === 0 ? 0 : (j > 0 ? x0 + 0.15 + w / 2 + (j - 1) * (w + 0.15) : -x0 - 0.15 - w / 2 - (-j - 1) * (w + 0.15));
    var bw = j === 0 ? shopW : w, g = tongLau(root, bx, 0, bw, 10, 5 + ((j * 7 + 9) % 3), FACADE[(j + 9) % FACADE.length]);
    if (j === 0) W3.ownUpper = g;
  }
  /* 對面街：一排舖同樓（向 −z），兩餸飯會喺第 2 間開 */
  STREET.opp = [];
  var oppG = STREET.oppG = vxGroup(root), oppUp = STREET.oppUp = vxGroup(root), farG = STREET.farG = vxGroup(root);  /* 鏡頭走到佢哋後面時會隱藏，唔會遮住自己間舖 */
  for (var k = -5; k <= 5; k++) {
    var ox = k * 6.3, nb = NEIGHBORS[(k + 13) % NEIGHBORS.length];
    var sh = neighborShop(oppG, ox, 16.2, k === 1 ? { name: '吉舖招租', bg: '#9a9a9a', fg: '#ffffff', inside: 'empty', col: '#bdbdbd' } : k === -2 ? { name: '大快活冰室', bg: '#c4452b', fg: '#fff5d6', inside: 'noodle', col: '#f3e2c8', chain: true } : nb, 6, true, 20 + k);
    STREET.opp.push(sh);
    tongLau(oppUp, ox, 16.2, 6, 10, 6 + ((k * 5 + 11) % 4), FACADE[(k + 12) % FACADE.length], true);
  }
  /* 街兩頭延長：用平價樓（一個盒加窗貼圖），一直去到霧入面；唔再喺路尾擺牆擋住條路 */
  var xr = x0 + 0.15 + 4 * (w + 0.15);
  for (var fx = xr, n = 0; fx < 126; n++) { var bw2 = 6 + (n * 5 % 3); cheapBlock(root, fx + bw2 / 2, 0, bw2, 5 + (n * 7 % 4), FACADE[(n + 3) % FACADE.length], false, n); cheapBlock(root, -fx - bw2 / 2, 0, bw2, 5 + (n * 5 % 4), FACADE[(n + 5) % FACADE.length], false, n + 40); fx += bw2 + 0.15; }
  for (var ox2 = 5.5 * 6.3 + 3.15, m = 0; ox2 < 126; m++) { var bw3 = 6.3; cheapBlock(oppG, ox2 + bw3 / 2, 16.2, bw3, 6 + (m * 3 % 4), FACADE[(m + 1) % FACADE.length], true, m + 80); cheapBlock(oppG, -ox2 - bw3 / 2, 16.2, bw3, 6 + (m * 5 % 3), FACADE[(m + 6) % FACADE.length], true, m + 120); ox2 += bw3; }
  /* 後面一排高樓（遠景） */
  for (var f = -126; f <= 126; f += 9) {
    vxBox(root, 8.5, 22 + ((f * 13) % 17 + 17) % 17, 8, FACADE[(((f / 9) | 0) % 7 + 7) % 7] || '#c9c0b4', f, 0, -16);
    vxBox(farG, 8.5, 26 + ((f * 7) % 19 + 19) % 19, 8, '#b9b4aa', f, 0, 35);
  }
}
/* 平價唐樓：地舖（閘或者燈箱）＋ 一個盒，臨街嗰面貼窗圖；夜晚窗燈用 emissiveMap 開 */
var FARTEX = {};
function farWinTex(floors, nw, lit) {
  var k = floors + '_' + nw + '_' + (lit ? 1 : 0);
  if (FARTEX[k]) return FARTEX[k];
  var W = nw * 32, H = floors * 40;
  var t = vxCanvasTex(W, H, function (g) {
    g.fillStyle = lit ? '#000' : '#fff'; g.fillRect(0, 0, W, H);
    for (var f = 0; f < floors; f++) for (var i = 0; i < nw; i++) {
      var on = (i * 7 + f * 3 + nw) % 5 < 2;
      if (lit) { if (on) { g.fillStyle = ['#ffd9a0', '#fff1d0', '#cfe2ff'][(i + f) % 3]; g.fillRect(i * 32 + 6, f * 40 + 12, 20, 18); } }
      else { g.fillStyle = '#5f7f99'; g.fillRect(i * 32 + 6, f * 40 + 12, 20, 18); g.fillStyle = '#e6e2da'; g.fillRect(i * 32 + 5, f * 40 + 30, 22, 3); if ((i + f) % 3 === 0) { g.fillStyle = '#e9e9e6'; g.fillRect(i * 32 + 18, f * 40 + 24, 10, 7); } }
    }
    if (!lit) { g.fillStyle = 'rgba(0,0,0,0.12)'; for (var f2 = 1; f2 < floors; f2++) g.fillRect(0, f2 * 40 - 2, W, 3); }
  });
  return (FARTEX[k] = t);
}
var FARMATS = [];
function cheapBlock(parent, x, z, w, floors, col, opp, seed) {
  var g = vxGroup(parent, x, 0, z), dz = opp ? 1 : -1, d = 10, H = floors * 3;
  /* 地舖：閘（灰）或者燈箱 */
  var shut = seed % 3 !== 0;
  vxBox(g, w - 0.2, 3.6, d, shut ? '#8d9196' : '#e9e4d8', 0, 0.12, dz * d / 2);
  vxBox(g, w - 0.4, 3.0, 0.05, shut ? '#a4a8ad' : '#3c4146', 0, 0.12, opp ? -0.02 : 0.02);
  if (!shut) vxBox(g, w * 0.7, 0.7, 0.2, ['#c0392b', '#1f6fb2', '#d6a21e', '#2e7d4f'][seed % 4], 0, 3.0, opp ? -0.12 : 0.12);
  else for (var i = 0; i < 6; i++) vxBox(g, w - 0.42, 0.02, 0.06, '#7f8388', 0, 0.5 + i * 0.45, opp ? -0.04 : 0.04);
  /* 樓上 */
  var nw = Math.max(2, Math.round(w / 2.2));
  var mat = new THREE.MeshLambertMaterial({ color: col, map: farWinTex(floors, nw, false), emissive: new THREE.Color('#ffffff'), emissiveMap: farWinTex(floors, nw, true), emissiveIntensity: 0 });
  var plain = vxMat(col);
  var mats = opp ? [plain, plain, plain, plain, plain, mat] : [plain, plain, plain, plain, mat, plain];
  var up = opp && STREET.oppUp ? vxGroup(STREET.oppUp, x, 0, z) : g; /* 對面嘅樓上：鏡頭走到後面會收起，只留地舖（剖面） */
  var m = new THREE.Mesh(vxGeo(w, H, d), mats); m.position.set(0, 3.8 + H / 2, dz * d / 2); m.receiveShadow = true; up.add(m);
  vxBox(up, w, 0.9, 0.15, '#8f8f8f', 0, 3.8 + H, opp ? 0.07 : -0.07);
  FARMATS.push(mat);
  return g;
}
/* ── 夜晚光效：柔邊光暈貼圖（加法混色），路燈光池、燈罩光暈、光柱、車頭燈光 ── */
var GLOW = {};
function glowTex(kind) {
  if (GLOW[kind]) return GLOW[kind];
  var t;
  if (kind === 'radial') t = vxCanvasTex(128, 128, function (g) { var r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  else if (kind === 'cone') t = vxCanvasTex(8, 64, function (g) { var r = g.createLinearGradient(0, 0, 0, 64); r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(0.5, 'rgba(255,255,255,0.3)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 8, 64); });
  else t = vxCanvasTex(64, 128, function (g) { /* 車頭燈光：近車頭窄而光，向前散開變淡 */
    var im = g.createImageData(64, 128);
    for (var y = 0; y < 128; y++) { var f = y / 127, half = 10 + f * 22, a = Math.pow(1 - f, 1.6);
      for (var x = 0; x < 64; x++) { var dx = Math.abs(x - 31.5), e = dx < half ? 1 - Math.pow(dx / half, 2) : 0, v = Math.round(255 * a * e), o = (y * 64 + x) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = 255; im.data[o + 3] = v; } }
    g.putImageData(im, 0, 0); });
  return (GLOW[kind] = t);
}
function glowMat(kind, color) {
  return new THREE.MeshBasicMaterial({ map: glowTex(kind), color: color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: true });
}
var NIGHTFX = null;
function nightFx() {
  if (NIGHTFX) return NIGHTFX;
  NIGHTFX = {
    pool: glowMat('radial', '#ffc77a'), cone: glowMat('cone', '#ffd9a0'),
    halo: new THREE.SpriteMaterial({ map: glowTex('radial'), color: '#ffdca0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
    beam: glowMat('beam', '#fff0cc'),
    head: new THREE.SpriteMaterial({ map: glowTex('radial'), color: '#fff6dc', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
  };
  NIGHTFX.poolGeo = new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2);
  NIGHTFX.coneGeo = new THREE.CylinderGeometry(0.28, 2.4, 5.5, 20, 1, true);
  NIGHTFX.beamGeo = new THREE.PlaneGeometry(1, 1).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2); /* 貼圖頂（近車頭）向 −x，向前 +x 散開 */
  return NIGHTFX;
}
function updateNightFx() {
  var nf = nightFx(), night = W3.night || 0, on = night > 0.35 ? Math.min(1, (night - 0.35) * 3) : 0;
  nf.pool.opacity = 0.3 * on; nf.cone.opacity = 0.1 * on; nf.halo.opacity = 0.85 * on; nf.beam.opacity = 0.5 * on; nf.head.opacity = 0.9 * on;
  for (var i = 0; i < FARMATS.length; i++) FARMATS[i].emissiveIntensity = 0.95 * on;
}
function tongLau(parent, x, z, w, d, floors, col, opp) {
  var g = vxGroup(parent, x, 3.8, z + (opp ? 0 : 0)), dz = opp ? 1 : -1, fz = opp ? 0 : 0;
  var H = floors * 3;
  var cz = opp ? d / 2 : -d / 2;
  vxBox(g, w, H, d, col, 0, 0, cz, { recv: true });
  /* 每層色帶、窗、冷氣機、花槽（全部貼住外牆，凸出最少 2cm） */
  var face = opp ? 0.02 : -0.02, side = opp ? -1 : 1;
  for (var f = 0; f < floors; f++) {
    var y = f * 3;
    vxBox(g, w + 0.06, 0.18, 0.1, '#9f9584', 0, y + 2.85, (opp ? 0 : 0) + side * 0.04 * 0 + (opp ? -0.04 : 0.04));
    var nw = Math.max(1, Math.round(w / 2.2));
    for (var i = 0; i < nw; i++) {
      var wx = -w / 2 + (i + 0.5) * w / nw;
      var lit = (i * 7 + f * 3 + Math.round(x * 3)) % 5 < 2; /* 夜晚約四成窗有燈 */
      vxBox(g, w / nw * 0.62, 1.4, 0.06, '#5f7f99', wx, y + 0.9, opp ? -0.03 : 0.03, lit ? { mat: winLitMat((i + f) % 3) } : { op: 0.92 });
      vxBox(g, w / nw * 0.7, 0.08, 0.12, '#e6e2da', wx, y + 0.82, opp ? -0.05 : 0.05);
      if ((i + f + Math.round(x)) % 3 === 0) vxBox(g, 0.7, 0.45, 0.45, '#e9e9e6', wx + 0.35, y + 0.35, opp ? -0.27 : 0.27);  /* 冷氣機（有托架，唔浮） */
      if ((i * 3 + f + Math.round(x)) % 5 === 1) vxBox(g, 0.9, 0.25, 0.3, '#7a5d43', wx, y + 0.5, opp ? -0.18 : 0.18);
    }
  }
  /* 天台：純灰；水缸同樓梯屋 */
  vxBox(g, w, 0.9, 0.15, '#8f8f8f', 0, H, opp ? 0.07 : -0.07);
  vxBox(g, 1.6, 1.4, 1.6, '#9da3a8', w * 0.25, H, cz); vxBox(g, 1.8, 2.2, 2.2, '#a7a7a2', -w * 0.25, H, cz);
  return g;
}
function neighborShop(parent, x, z, nb, w, opp, seed) {
  var g = vxGroup(parent, x, 0.12, z, opp ? Math.PI : 0), d = 9;
  /* 舖內（封好：地、後牆、兩邊牆、天花） */
  vxBox(g, w, 0.04, d, '#cfc7b8', 0, 0, -d / 2, { recv: true });
  vxBox(g, w, 3.7, 0.2, nb.col, 0, 0, -d);
  vxBox(g, 0.15, 3.7, d, nb.col, -w / 2 + 0.07, 0, -d / 2); vxBox(g, 0.15, 3.7, d, nb.col, w / 2 - 0.07, 0, -d / 2);
  vxBox(g, w, 0.12, d, '#e8e4dc', 0, 3.6, -d / 2);
  /* 內部擺設（每間唔同） */
  if (nb.inside === 'shelf') { for (var i = 0; i < 3; i++) { vxBox(g, w - 1.2, 0.05, 0.5, '#8d8d8d', 0, 0.5 + i * 0.6, -d + 0.5); for (var j = 0; j < 6; j++) vxBox(g, 0.35, 0.3, 0.3, ['#d94c4c', '#4c8cd9', '#f2c230', '#5fb36b'][(j + i + seed) % 4], -w / 2 + 1 + j * (w - 2) / 6, 0.55 + i * 0.6, -d + 0.5); } vxBox(g, 1.8, 1.0, 0.6, '#b9a78a', w / 2 - 1.4, 0, -1.6); }
  else if (nb.inside === 'hardware') { vxBox(g, w - 0.8, 2.4, 0.1, '#7a6a52', 0, 0.6, -d + 0.2); for (var h = 0; h < 10; h++) vxBox(g, 0.25, 0.25, 0.15, '#4a4a4a', -w / 2 + 0.8 + (h % 5) * 1.0, 1.0 + Math.floor(h / 5) * 0.8, -d + 0.32); vxBox(g, 1.2, 0.6, 0.6, '#9a7b4f', -w / 2 + 1.2, 0, -0.6); vxBox(g, 0.8, 0.8, 0.8, '#6b5a3c', -w / 2 + 2.6, 0, -0.6); }
  else if (nb.inside === 'counter') { vxBox(g, w - 1.4, 1.05, 0.6, '#a08560', 0, 0, -d / 2); vxBox(g, w - 1.4, 0.9, 0.04, '#c7dce6', 0, 1.05, -d / 2 + 0.3, { op: 0.5 }); }
  else if (nb.inside === 'noodle') { vxBox(g, 2.4, 1.0, 0.8, '#c4c4c4', -w / 2 + 1.5, 0, -1.0); for (var n = 0; n < 4; n++) vxBox(g, 0.35, 0.25, 0.35, '#9b9b9b', -w / 2 + 0.7 + n * 0.55, 1.0, -1.0); vxBox(g, 0.8, 0.75, 0.8, '#d6b98b', 1, 0, -4); vxBox(g, 0.8, 0.75, 0.8, '#d6b98b', 1, 0, -6); }
  /* 門面：捲閘箱、燈箱招牌、直立招牌 */
  vxBox(g, w, 0.35, 0.35, '#8b8f93', 0, 3.3, -0.1);
  vxSign(g, nb.name, w - 0.4, 0.9, 0.3, 0, 3.75, 0.1, { bg: nb.bg, fg: nb.fg, w: 512, h: 128 });
  if (seed % 2 === 0) vxSign(g, nb.name.slice(0, 4), 0.55, 1.9, 0.2, w / 2 - 0.5, 4.8, 0.9, { bg: nb.bg, fg: nb.fg, vertical: true, w: 96, h: 384, ry: Math.PI / 2 });
  if (nb.inside !== 'empty') { vxBox(g, 0.6, 0.85, 0.06, '#f2f2f2', -w / 2 + 0.8, 0, 0.9, { ry: 0 }); vxBox(g, 0.6, 0.85, 0.06, '#f2f2f2', -w / 2 + 0.8, 0, 1.15); } /* A 字牌（企正） */
  else { vxBox(g, w - 0.3, 3.3, 0.08, '#9ea3a7', 0, 0, -0.05); for (var r = 0; r < 18; r++) vxBox(g, w - 0.3, 0.02, 0.1, '#7f8488', 0, 0.15 + r * 0.18, -0.02); } /* 落咗閘 */
  var lt = new THREE.PointLight('#fff4e0', 0, 7); lt.position.set(0, 3.2, -3); g.add(lt); (W3.shopFill || (W3.shopFill = [])).push(lt);
  g.userData.nb = nb; g.userData.w = w;
  return g;
}
/* 對面吉舖變兩餸飯 */
function openTwoDish() {
  if (STREET.twoDishDone || !STREET.opp) return; STREET.twoDishDone = true;
  var old = STREET.opp[6]; var x = old.position.x, z = old.position.z; old.parent.remove(old);
  STREET.opp[6] = neighborShop(old.parent || STREET.root, x, z - 0.12 + 0.12, { name: '兩餸飯 $35 起', bg: '#ffd400', fg: '#c0141b', inside: 'noodle', col: '#f6e7b4' }, 6, true, 99);
  STREET.opp[6].position.y = 0.12;
}
function streetLamp(parent, x, z, real, opp) {
  /* 燈臂一定伸向馬路：我哋呢邊（z 3.6）向 +z，對面（z 12.4）向 −z；燈頭掛喺燈臂尾 */
  var g = vxGroup(parent, x, 0.12, z), dir = opp ? -1 : 1;
  vxBox(g, 0.22, 0.3, 0.22, '#4a5157', 0, 0, 0);            /* 燈柱底座 */
  vxBox(g, 0.14, 6, 0.14, '#5b6369', 0, 0, 0);
  vxBox(g, 0.1, 0.1, 1.7, '#5b6369', 0, 5.9, dir * 0.85);    /* 燈臂：由燈柱伸出 1.7 米 */
  vxBox(g, 0.08, 0.35, 0.08, '#5b6369', 0, 5.6, dir * 0.25); /* 斜撐 */
  vxBox(g, 0.55, 0.12, 0.42, '#3f464c', 0, 5.86, dir * 1.5); /* 燈罩 */
  var bulb = new THREE.MeshLambertMaterial({ color: '#fff1cf', emissive: new THREE.Color('#ffd98a'), emissiveIntensity: 0.2 });
  var b = new THREE.Mesh(vxGeo(0.45, 0.06, 0.32), bulb); b.position.set(0, 5.83, dir * 1.5); g.add(b);
  var nf = nightFx();
  var pool = new THREE.Mesh(nf.poolGeo, nf.pool); pool.position.set(0, 0.03, dir * 1.6); pool.renderOrder = 2; g.add(pool);   /* 地面光池（柔邊） */
  var cone = new THREE.Mesh(nf.coneGeo, nf.cone); cone.position.set(0, 5.78 - 2.75, dir * 1.5); cone.renderOrder = 3; g.add(cone); /* 光柱 */
  var halo = new THREE.Sprite(nf.halo); halo.scale.set(1.6, 1.6, 1); halo.position.set(0, 5.72, dir * 1.5); g.add(halo);          /* 燈罩光暈 */
  var L = { bulb: bulb, light: { intensity: 0 } };
  if (real) { var pl = new THREE.PointLight('#ffcf8a', 0, 12, 2); pl.position.set(0, 5.2, dir * 1.5); g.add(pl); L.light = pl; L.max = 1.5; }
  W3.lamps.push(L);
}
function trafficLight(parent, x, z, ry) {
  var g = vxGroup(parent, x, 0.12, z, ry);
  vxBox(g, 0.12, 2.6, 0.12, '#30363a', 0, 0, 0); vxBox(g, 0.34, 0.9, 0.26, '#22272a', 0, 2.6, 0.06);
  var cols = { r: '#ff3b30', a: '#ffb000', g: '#2bd45a' }, m = {};
  ['r', 'a', 'g'].forEach(function (k, i) { var mt = new THREE.MeshLambertMaterial({ color: '#333', emissive: new THREE.Color(cols[k]), emissiveIntensity: 0 }); var b = new THREE.Mesh(vxGeo(0.18, 0.18, 0.04), mt); b.position.set(0, 3.33 - i * 0.26, 0.2); g.add(b); m[k] = mt; });
  return m;
}
function pedLight(parent, x, z, ry) {
  var g = vxGroup(parent, x, 0.12, z, ry);
  vxBox(g, 0.1, 2.2, 0.1, '#30363a', 0, 0, 0); vxBox(g, 0.3, 0.6, 0.2, '#22272a', 0, 2.2, 0.05);
  var red = new THREE.MeshLambertMaterial({ color: '#222', emissive: new THREE.Color('#ff3b30'), emissiveIntensity: 0 });
  var grn = new THREE.MeshLambertMaterial({ color: '#222', emissive: new THREE.Color('#2bd45a'), emissiveIntensity: 0 });
  /* 紅企公仔、綠行公仔（簡化做兩格人形） */
  var r = new THREE.Mesh(vxGeo(0.12, 0.22, 0.03), red); r.position.set(0, 2.66, 0.16); g.add(r);
  var gg = new THREE.Mesh(vxGeo(0.16, 0.2, 0.03), grn); gg.position.set(0, 2.38, 0.16); g.add(gg);
  return { r: red, g: grn };
}
/* 交通燈週期（真實秒）：車綠 18 → 黃 3 → 紅（行人綠 12、行人綠閃 3）→ 紅黃 2 */
function updateTraffic(dt) {
  var L = STREET.light; L.t += dt;
  var seq = [['g', 18], ['a', 3], ['r', 15], ['ra', 2]], tot = 38, t = L.t % tot, acc = 0;
  for (var i = 0; i < seq.length; i++) { acc += seq[i][1]; if (t < acc) { L.phase = seq[i][0]; break; } }
  var pedGo = L.phase === 'r' && (t - 21) < 12, blink = L.phase === 'r' && !pedGo && Math.floor(t * 4) % 2;
  (STREET.tl || []).forEach(function (m) { m.r.emissiveIntensity = (L.phase === 'r' || L.phase === 'ra') ? 1.4 : 0.05; m.a.emissiveIntensity = (L.phase === 'a' || L.phase === 'ra') ? 1.4 : 0.05; m.g.emissiveIntensity = L.phase === 'g' ? 1.4 : 0.05; });
  (STREET.pl || []).forEach(function (m) { m.g.emissiveIntensity = pedGo || blink ? 1.4 : 0.05; m.r.emissiveIntensity = pedGo || blink ? 0.05 : 1.4; });
  STREET.pedGo = pedGo;
  updateCars(dt); updateWalkers(dt);
}
/* ── 車（v0.12.2 重做）：側面輪廓擠出成車身，再加玻璃、輪、燈、車牌。
   車頭向 +x；香港靠左行，左手邊（落客）係 −z。車牌前白後黃。
   款式：的士（紅身銀頂）、綠色小巴、雙層巴士（停巴士站）、私家車（房車、七人車）、貨 Van。 ── */
var CARGEO = {};
function carProf(key, pts, depth) {
  var k = key + '|' + depth.toFixed(3);
  if (CARGEO[k]) return CARGEO[k];
  var sh = new THREE.Shape();
  pts.forEach(function (p, i) { if (i) sh.lineTo(p[0], p[1]); else sh.moveTo(p[0], p[1]); });
  var geo = new THREE.ExtrudeGeometry(sh, { depth: depth, bevelEnabled: false });
  geo.translate(0, 0, -depth / 2);
  return (CARGEO[k] = geo);
}
/* 擠出一塊側面形狀（pts 係 [x, y]），闊 depth，中心喺 z */
function carPart(g, key, pts, depth, color, z, opts) {
  var m = new THREE.Mesh(carProf(key, pts, depth), opts && opts.mat ? opts.mat : vxMat(color, opts));
  m.position.z = z || 0; g.add(m); return m;
}
/* 兩邊車窗：pts 係側面窗形，貼喺車身兩邊 */
function carWin(g, key, pts, halfW, col) {
  [-1, 1].forEach(function (s) { carPart(g, key, pts, 0.03, col || '#22313b', s * halfW); });
}
/* 輪拱：喺車身底邊（pts[0] → pts[1]，由左去右）挖半圓，轆唔再穿入車身；拱入面加黑色輪弧內襯 */
function arched(pts, xs, r) {
  var y0 = pts[0][1], R = r + 0.08, out = [pts[0]];
  xs.slice().sort(function (a, b) { return a - b; }).forEach(function (x) {
    for (var i = 0; i <= 10; i++) { var a = Math.PI - Math.PI * i / 10; out.push([x + R * Math.cos(a), y0 + R * Math.sin(a)]); }
  });
  return out.concat(pts.slice(1));
}
function wheelWells(g, xs, r, y0, W) { var R = r + 0.08; xs.forEach(function (x) { vxBox(g, R * 1.9, R * 0.98, W - 0.56, '#0d0d0d', x, y0, 0); }); }
function carWheel(g, x, r, wdt, z) {
  var k = 'w' + r + '_' + wdt;
  var tyre = CARGEO[k] || (CARGEO[k] = new THREE.CylinderGeometry(r, r, wdt, 18).rotateX(Math.PI / 2));
  var hk = 'h' + r + '_' + wdt;
  var hub = CARGEO[hk] || (CARGEO[hk] = new THREE.CylinderGeometry(r * 0.55, r * 0.55, wdt + 0.02, 10).rotateX(Math.PI / 2));
  var w = new THREE.Group(); w.position.set(x, r, z);
  w.add(new THREE.Mesh(tyre, vxMat('#141414')));
  var hm = new THREE.Mesh(hub, vxMat('#9aa1a7')); w.add(hm);
  vxBox(w, r * 0.9, 0.06, wdt + 0.04, '#5d6368', 0, -0.03, 0); /* 輻條：轉嗰陣睇得出 */
  g.add(w); return w;
}
function carLights(g, L, W, yH, yT, ud, opt) {
  opt = opt || {};
  var head = new THREE.MeshLambertMaterial({ color: '#f4f1e6', emissive: new THREE.Color('#fff6d8'), emissiveIntensity: 0 });
  var tail = new THREE.MeshLambertMaterial({ color: '#7a1414', emissive: new THREE.Color('#ff2a1a'), emissiveIntensity: 0.15 });
  var hw = opt.hw || 0.34, hh = opt.hh || 0.14;
  [-1, 1].forEach(function (s) {
    var h = new THREE.Mesh(vxGeo(0.06, hh, hw), head); h.position.set(L / 2 + 0.005, yH, s * (W / 2 - hw / 2 - 0.06)); g.add(h);
    var t = new THREE.Mesh(vxGeo(0.06, opt.th || 0.2, 0.26), tail); t.position.set(-L / 2 - 0.005, yT, s * (W / 2 - 0.19)); g.add(t);
    vxBox(g, 0.05, 0.08, 0.1, '#f39a1e', L / 2 + 0.004, yH - hh / 2 - 0.1, s * (W / 2 - 0.1)); /* 前面指揮燈 */
  });
  ud.head = head; ud.tail = tail;
  /* 夜晚：車頭燈光暈、路面光、車尾紅光（柔邊，加法混色） */
  var nf = nightFx();
  var beam = new THREE.Mesh(nf.beamGeo, nf.beam); beam.scale.set(11, 1, W * 1.9); beam.position.set(L / 2 + 5.6, 0.035, 0); beam.renderOrder = 2; g.add(beam);
  ud.tailGlow = new THREE.SpriteMaterial({ map: glowTex('radial'), color: '#ff3a24', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  [-1, 1].forEach(function (s) {
    var hs = new THREE.Sprite(nf.head); hs.scale.set(0.9, 0.9, 1); hs.position.set(L / 2 + 0.08, yH, s * (W / 2 - hw / 2 - 0.06)); g.add(hs);
    var ts = new THREE.Sprite(ud.tailGlow); ts.scale.set(0.7, 0.7, 1); ts.position.set(-L / 2 - 0.08, yT, s * (W / 2 - 0.19)); g.add(ts);
  });
}
function carPlates(g, L, yF, yR) {
  vxBox(g, 0.03, 0.12, 0.52, '#f7f7f7', L / 2 + 0.02, yF, 0);
  vxBox(g, 0.03, 0.12, 0.52, '#f2c230', -L / 2 - 0.02, yR, 0);
  vxBox(g, 0.035, 0.03, 0.4, '#202020', L / 2 + 0.025, yF + 0.045, 0);
  vxBox(g, 0.035, 0.03, 0.4, '#202020', -L / 2 - 0.025, yR + 0.045, 0);
}
function carShadow(g, L, W) { vxBox(g, L * 1.02, 0.01, W * 1.05, '#000000', 0, 0.005, 0, { op: 0.28 }); }
function carMirrors(g, x, y, W, col) { [-1, 1].forEach(function (s) { vxBox(g, 0.1, 0.1, 0.16, col, x, y, s * (W / 2 + 0.08)); }); }

/* 三廂房車（的士都係呢個形）：L 4.6、闊 1.75 */
function carSedan(g, body, top, ud) {
  var L = 4.6, W = 1.75, r = 0.32;
  carShadow(g, L, W);
  /* 下半車身 */
  carPart(g, 'sedLowA', arched([[-2.3, 0.3], [2.3, 0.3], [2.32, 0.52], [2.24, 0.8], [1.05, 0.93], [-1.55, 0.97], [-2.26, 0.92], [-2.32, 0.62]], [-1.4, 1.45], r), W, body);
  wheelWells(g, [-1.4, 1.45], r, 0.3, W);
  /* 車廂（窗框同車頂） */
  carPart(g, 'sedCab', [[1.05, 0.92], [0.35, 1.44], [-0.95, 1.46], [-1.6, 0.96]], W * 0.9, top);
  /* 擋風玻璃、後窗：貼喺斜面 */
  carPart(g, 'sedWs', [[1.02, 0.95], [1.08, 0.96], [0.4, 1.47], [0.34, 1.45]], W * 0.8, '#22313b');
  carPart(g, 'sedRw', [[-1.55, 0.99], [-1.62, 0.99], [-0.98, 1.48], [-0.92, 1.46]], W * 0.8, '#22313b');
  /* 側窗：前後兩格，中間係 B 柱 */
  carWin(g, 'sedSwF', [[0.92, 0.99], [0.33, 1.38], [-0.22, 1.38], [-0.22, 0.99]], W * 0.45);
  carWin(g, 'sedSwR', [[-0.32, 0.99], [-0.32, 1.38], [-0.9, 1.38], [-1.42, 0.99]], W * 0.45);
  /* 保險槓、裙腳、門縫、門柄 */
  vxBox(g, 0.12, 0.2, W * 1.0, '#2b2f33', L / 2 - 0.02, 0.3, 0); vxBox(g, 0.12, 0.2, W * 1.0, '#2b2f33', -L / 2 + 0.02, 0.3, 0);
  vxBox(g, 2.85 - 2 * (r + 0.1), 0.08, W * 1.005, '#2b2f33', 0.025, 0.3, 0); /* 裙腳只喺兩個輪拱中間 */
  [-1, 1].forEach(function (s) { vxBox(g, 0.02, 0.5, 0.01, '#1c1c1c', -0.27, 0.42, s * (W / 2 + 0.002)); vxBox(g, 0.16, 0.04, 0.02, '#bfc4c8', 0.1, 0.8, s * (W / 2 + 0.005)); vxBox(g, 0.16, 0.04, 0.02, '#bfc4c8', -0.65, 0.8, s * (W / 2 + 0.005)); });
  vxBox(g, 0.04, 0.12, 0.7, '#1c1f22', L / 2 + 0.01, 0.58, 0); /* 水箱罩 */
  carMirrors(g, 0.95, 0.95, W * 0.9, top);
  [[1.45, 1], [1.45, -1], [-1.4, 1], [-1.4, -1]].forEach(function (p) { ud.wheels.push(carWheel(g, p[0], r, 0.22, p[1] * (W / 2 - 0.13))); });
  carLights(g, L, W, 0.72, 0.78, ud);
  carPlates(g, L, 0.42, 0.62);
  ud.L = L; ud.r = r;
}
/* 七人車（高身、方頭）：L 4.95、闊 1.85 */
function carMPV(g, body, ud) {
  var L = 4.95, W = 1.85, r = 0.34;
  carShadow(g, L, W);
  carPart(g, 'mpvLowA', arched([[-2.47, 0.3], [2.47, 0.3], [2.48, 0.6], [2.3, 0.95], [1.4, 1.05], [-2.47, 1.05]], [-1.5, 1.6], r), W, body);
  wheelWells(g, [-1.5, 1.6], r, 0.3, W);
  carPart(g, 'mpvCab', [[1.4, 1.04], [0.75, 1.82], [-2.4, 1.86], [-2.47, 1.04]], W * 0.94, body);
  carPart(g, 'mpvWs', [[1.38, 1.08], [1.44, 1.09], [0.79, 1.84], [0.73, 1.82]], W * 0.86, '#1d2a33');
  carWin(g, 'mpvSw', [[1.25, 1.12], [0.72, 1.72], [-2.25, 1.72], [-2.25, 1.12]], W * 0.47, '#1d2a33');
  [-1, 1].forEach(function (s) { [-0.05, -1.25].forEach(function (x) { vxBox(g, 0.08, 0.62, 0.035, body, x, 1.11, s * W * 0.47); }); vxBox(g, 0.9, 0.03, 0.02, '#202020', -0.7, 1.0, s * (W / 2 + 0.003)); });
  vxBox(g, 0.05, 0.62, W * 0.9, '#1d2a33', -L / 2 - 0.005, 1.12, 0); /* 尾窗 */
  vxBox(g, 0.12, 0.22, W, '#2b2f33', L / 2 - 0.03, 0.3, 0); vxBox(g, 0.12, 0.22, W, '#2b2f33', -L / 2 + 0.03, 0.3, 0);
  vxBox(g, 0.05, 0.3, 1.0, '#9aa1a7', L / 2 + 0.01, 0.55, 0); /* 大水箱罩 */
  carMirrors(g, 1.2, 1.1, W, body);
  [[1.6, 1], [1.6, -1], [-1.5, 1], [-1.5, -1]].forEach(function (p) { ud.wheels.push(carWheel(g, p[0], r, 0.24, p[1] * (W / 2 - 0.13))); });
  carLights(g, L, W, 0.85, 1.0, ud, { th: 0.5 });
  carPlates(g, L, 0.42, 0.62);
  ud.L = L; ud.r = r;
}
/* 貨 Van（平頭）：L 4.8、闊 1.88、高 2.0 */
function carVan(g, body, ud) {
  var L = 4.8, W = 1.88, r = 0.33;
  carShadow(g, L, W);
  carPart(g, 'vanBodyA', arched([[-2.4, 0.3], [2.4, 0.3], [2.42, 0.85], [2.2, 1.95], [-2.4, 2.0]], [-1.45, 1.55], r), W, body);
  wheelWells(g, [-1.45, 1.55], r, 0.3, W);
  carPart(g, 'vanWs', [[2.36, 1.12], [2.42, 1.13], [2.24, 1.9], [2.18, 1.88]], W * 0.9, '#22313b');
  carWin(g, 'vanSw', [[2.15, 1.15], [2.02, 1.82], [1.2, 1.82], [1.2, 1.15]], W * 0.5);
  [-1, 1].forEach(function (s) { vxBox(g, 0.02, 1.4, 0.01, '#9aa0a5', 1.1, 0.45, s * (W / 2 + 0.002)); vxBox(g, 0.02, 1.4, 0.01, '#9aa0a5', -0.4, 0.45, s * (W / 2 + 0.002)); vxBox(g, 1.6, 0.05, 0.02, '#9aa0a5', 0.35, 1.84, s * (W / 2 + 0.003)); });
  vxBox(g, 0.12, 0.22, W, '#3a3f44', L / 2 - 0.03, 0.3, 0); vxBox(g, 0.12, 0.22, W, '#3a3f44', -L / 2 + 0.03, 0.3, 0);
  vxBox(g, 1.4, 0.06, W * 0.92, '#3a3f44', -0.5, 2.0, 0); vxBox(g, 0.06, 0.12, W * 0.92, '#3a3f44', 0.2, 2.0, 0); vxBox(g, 0.06, 0.12, W * 0.92, '#3a3f44', -1.2, 2.0, 0); /* 車頂架 */
  carMirrors(g, 2.2, 1.2, W, '#2b2f33');
  [[1.55, 1], [1.55, -1], [-1.45, 1], [-1.45, -1]].forEach(function (p) { ud.wheels.push(carWheel(g, p[0], r, 0.22, p[1] * (W / 2 - 0.13))); });
  carLights(g, L, W, 0.78, 0.7, ud, { th: 0.36 });
  carPlates(g, L, 0.45, 0.45);
  ud.L = L; ud.r = r;
}
/* 綠色小巴：忌廉色車身、綠頂綠腰線、車頭路線牌；L 7.0、闊 2.0、高 2.7 */
function carMini(g, ud, route) {
  var L = 7.0, W = 2.0, r = 0.4, top = '#2e7d4f', cream = '#efe7d2';
  carShadow(g, L, W);
  carPart(g, 'miniBodyA', arched([[-3.5, 0.38], [3.5, 0.38], [3.52, 0.95], [3.35, 1.25], [3.25, 2.55], [3.05, 2.72], [-3.45, 2.72], [-3.5, 2.55]], [-2.2, 2.45], r), W, cream);
  wheelWells(g, [-2.2, 2.45], r, 0.38, W);
  carPart(g, 'miniRoof', [[3.27, 2.32], [3.05, 2.74], [-3.47, 2.74], [-3.52, 2.32]], W * 1.006, top);
  carPart(g, 'miniWs', [[3.36, 1.3], [3.42, 1.31], [3.31, 2.3], [3.25, 2.3]], W * 0.9, '#22313b');
  carWin(g, 'miniSw', [[3.15, 1.4], [3.15, 2.2], [-3.3, 2.2], [-3.3, 1.4]], W * 0.5);
  [-1, 1].forEach(function (s) {
    vxBox(g, 6.95, 0.12, 0.02, top, -0.02, 1.2, s * (W / 2 + 0.006));                                  /* 綠腰線 */
    [2.2, 1.2, 0.2, -0.8, -1.8, -2.8].forEach(function (x) { vxBox(g, 0.07, 0.82, 0.035, cream, x, 1.39, s * W * 0.5); }); /* 窗柱 */
  });
  vxBox(g, 0.55, 1.6, 0.02, '#1f2a31', 1.6, 0.55, -W / 2 - 0.006); /* 左邊車門（落客，喺前轆後面） */
  vxBox(g, 0.14, 0.26, W, '#3a3f44', L / 2 - 0.04, 0.38, 0); vxBox(g, 0.14, 0.26, W, '#3a3f44', -L / 2 + 0.04, 0.38, 0);
  vxBox(g, 0.05, 1.1, W * 0.88, '#22313b', -L / 2 - 0.005, 1.35, 0); /* 尾窗 */
  vxSign(g, route, W * 0.62, 0.26, 0.03, L / 2 - 0.12, 2.45, 0, { bg: '#111', fg: '#ffb020', w: 192, h: 64, ry: Math.PI / 2 });
  vxBox(g, 0.06, 0.18, 0.3, '#111', L / 2 + 0.01, 2.0, -0.55); /* 車速顯示 */
  carMirrors(g, 3.3, 1.6, W, '#2b2f33');
  [[2.45, 1], [2.45, -1], [-2.2, 1], [-2.2, -1]].forEach(function (p) { ud.wheels.push(carWheel(g, p[0], r, 0.26, p[1] * (W / 2 - 0.16))); });
  carLights(g, L, W, 0.85, 0.9, ud, { th: 0.32 });
  carPlates(g, L, 0.55, 0.65);
  ud.L = L; ud.r = r;
}
/* 雙層巴士：紅身、忌廉色腰線同車頂、兩層窗、車頭路線同目的地；三條軸；L 12、闊 2.5、高 4.4 */
function carBus(g, ud, route, dest) {
  var L = 12, W = 2.5, r = 0.5, red = '#b51f24', cream = '#efe3c2';
  carShadow(g, L, W);
  carPart(g, 'busBodyA', arched([[-6, 0.3], [6, 0.3], [6.02, 1.0], [5.95, 4.2], [5.75, 4.42], [-5.85, 4.42], [-6, 4.25]], [-3.9, -2.6, 3.5], r), W, red);
  wheelWells(g, [-3.9, -2.6, 3.5], r, 0.3, W);
  carPart(g, 'busBand', [[6.0, 2.15], [6.0, 2.45], [-6.02, 2.45], [-6.02, 2.15]], W * 1.008, cream);
  carPart(g, 'busRoof', [[5.95, 4.15], [5.75, 4.44], [-5.85, 4.44], [-6.02, 4.15]], W * 1.006, cream);
  carPart(g, 'busWs1', [[6.0, 1.05], [6.05, 1.05], [6.05, 2.1], [6.0, 2.1]], W * 0.88, '#22313b');
  carPart(g, 'busWs2', [[5.98, 2.6], [6.02, 2.6], [5.97, 3.9], [5.93, 3.9]], W * 0.9, '#22313b');
  carWin(g, 'busSw1', [[5.6, 1.15], [5.6, 2.05], [-5.7, 2.05], [-5.7, 1.15]], W * 0.5);
  carWin(g, 'busSw2', [[5.85, 2.6], [5.85, 3.95], [-5.8, 3.95], [-5.8, 2.6]], W * 0.5);
  [-1, 1].forEach(function (s) {
    [4.3, 2.6, 0.9, -0.8, -2.5, -4.2].forEach(function (x) { vxBox(g, 0.1, 0.92, 0.04, red, x, 1.14, s * W * 0.5); vxBox(g, 0.1, 1.37, 0.04, red, x, 2.59, s * W * 0.5); });
    [[-2.6 + 0.6, 3.5 - 0.6], [3.5 + 0.6, 5.95], [-5.95, -3.9 - 0.6]].forEach(function (seg) { vxBox(g, seg[1] - seg[0], 0.1, 0.02, '#2b2b2b', (seg[0] + seg[1]) / 2, 0.55, s * (W / 2 + 0.006)); }); /* 裙腳：避開輪拱 */
  });
  vxBox(g, 0.9, 1.9, 0.02, '#1f2a31', 4.85, 0.32, -W / 2 - 0.008);  /* 前門（左，喺前轆前面） */
  vxBox(g, 1.0, 1.9, 0.02, '#1f2a31', -0.2, 0.32, -W / 2 - 0.008); /* 中門 */
  vxBox(g, 0.06, 0.8, W * 0.8, '#2b2b2b', -L / 2 - 0.005, 0.5, 0);  /* 車尾引擎格 */
  vxBox(g, 0.05, 1.1, W * 0.8, '#22313b', -L / 2 - 0.005, 2.75, 0); /* 上層尾窗 */
  vxBox(g, 0.16, 0.3, W, '#2b2b2b', L / 2 - 0.05, 0.3, 0); vxBox(g, 0.16, 0.3, W, '#2b2b2b', -L / 2 + 0.05, 0.3, 0);
  vxSign(g, route + '  ' + dest, W * 0.84, 0.36, 0.03, L / 2 - 0.02, 3.95, 0, { bg: '#111', fg: '#ffb020', w: 384, h: 64, ry: Math.PI / 2 });
  carMirrors(g, 5.9, 2.0, W, '#2b2b2b');
  [[3.5, 1], [3.5, -1], [-2.6, 1], [-2.6, -1], [-3.9, 1], [-3.9, -1]].forEach(function (p) { ud.wheels.push(carWheel(g, p[0], r, 0.3, p[1] * (W / 2 - 0.2))); });
  carLights(g, L, W, 0.75, 0.9, ud, { hw: 0.3, th: 0.4 });
  carPlates(g, L, 0.62, 0.95);
  ud.L = L; ud.r = r;
}
function makeCar(kind, i) {
  var g = new THREE.Group(), ud = { wheels: [], kind: kind };
  if (kind === 'taxi') {
    carSedan(g, '#c8201e', '#c9ccd0', ud);
    var lamp = new THREE.MeshLambertMaterial({ color: '#f5f5f5', emissive: new THREE.Color('#fff2c4'), emissiveIntensity: 0 });
    var tl = new THREE.Mesh(vxGeo(0.34, 0.16, 0.5), lamp); tl.position.set(-0.25, 1.54, 0); g.add(tl); ud.roof = lamp;
    vxSign(g, '的士', 0.4, 0.12, 0.03, 0, 1.48, 0, { bg: '#f5f5f5', fg: '#c8201e', w: 128, h: 48, ry: Math.PI / 2 });
    g.children[g.children.length - 1].position.x = -0.07;
  } else if (kind === 'mini') carMini(g, ud, ['旺角', '觀塘', '荃灣'][i % 3]);
  else if (kind === 'bus') carBus(g, ud, ['1A', '2', '6C'][i % 3], ['尖沙咀', '深水埗', '九龍城'][i % 3]);
  else if (kind === 'van') carVan(g, '#eceeef', ud);
  else if (kind === 'mpv') carMPV(g, ['#141414', '#f2f2f2', '#2f3d4c'][i % 3], ud);
  else { var c = ['#2f3d4c', '#d9d9d9', '#7d1d1d', '#1f1f1f', '#4a6a8a', '#8a8f94'][i % 6]; carSedan(g, c, c, ud); }
  g.userData = ud;
  return g;
}
function spawnCars() {
  var kinds = ['taxi', 'bus', 'mini', 'car', 'taxi', 'mpv', 'van', 'taxi', 'car', 'mini', 'taxi', 'bus', 'car', 'taxi', 'mpv', 'van'];
  kinds.forEach(function (k, i) {
    var dir = i % 2 ? -1 : 1, car = makeCar(k, i);
    car.rotation.y = dir > 0 ? 0 : Math.PI;
    var c = { m: car, dir: dir, x: -110 + i * 14, z: dir > 0 ? 6.0 : 10.0, v: 7, vmax: k === 'bus' ? 6 : k === 'mini' ? 9 : 7 + (i % 3) * 1.5, wait: 0 };
    car.position.set(c.x, 0, c.z); W3.scene.add(car); STREET.cars.push(c);
  });
}
var BUS_STOP_X = -22; /* 巴士站喺對面（z 13.2），即係向 −x 行嗰條線 */
function updateCars(dt) {
  updateNightFx();
  var stop = STREET.light.phase !== 'g', X = STREET.cross, night = (W3.night || 0) > 0.4;
  STREET.cars.forEach(function (c) {
    var ud = c.m.userData;
    var line = X - c.dir * 2.6 - c.dir * (ud.L / 2 + 0.3);
    var ahead = 1e9;
    STREET.cars.forEach(function (o) { if (o !== c && o.dir === c.dir) { var d = (o.x - c.x) * c.dir; if (d > 0 && d < ahead) ahead = d - (o.m.userData.L + ud.L) / 2; } });
    var dl = (line - c.x) * c.dir;
    var target = c.vmax;
    if (ahead < 9) target = Math.min(target, Math.max(0, (ahead - 2.5) * 1.2));               /* 跟車距離 */
    if (stop && dl > -0.2 && dl < 14) target = Math.min(target, Math.max(0, (dl - 0.3) * 0.9)); /* 紅燈停喺停車線前 */
    if (ud.kind === 'bus' && c.dir < 0) {                                                      /* 巴士埋站停幾秒 */
      var ds2 = (BUS_STOP_X - c.x) * c.dir;
      if (c.wait > 0) { c.wait -= dt; target = 0; if (c.wait <= 0) c.left = true; }
      else if (!c.left && ds2 > -0.2 && ds2 < 12) { target = Math.min(target, Math.max(0, ds2 * 0.8)); if (ds2 < 0.4 && c.v < 0.3) c.wait = 5; }
      if (c.left && ds2 < -20) c.left = false;
    }
    var prev = c.v;
    c.v += clamp(target - c.v, -9 * dt, 3 * dt);
    c.x += c.v * c.dir * dt;
    if (c.dir > 0 && c.x > 115) c.x = -115; if (c.dir < 0 && c.x < -115) c.x = 115;
    c.m.position.x = c.x;
    var rot = c.v * dt / ud.r;
    ud.wheels.forEach(function (w) { w.rotation.z -= rot; });
    var brake = c.v < prev - 0.01 || c.v < 0.3;
    ud.head.emissiveIntensity = night ? 1.2 : 0;
    ud.tail.emissiveIntensity = brake ? 1.6 : night ? 0.7 : 0.12;
    ud.tailGlow.opacity = (brake ? (night ? 0.55 : 0.25) : 0) + (night ? 0.45 : 0);
    if (ud.roof) ud.roof.emissiveIntensity = night ? 1.0 : 0;
  });
}
/* ── 路人（背景） ── */
function spawnWalkers(n) {
  for (var i = 0; i < n; i++) {
    var p = makePerson({ seed: 500 + i, kind: 'walker' });
    var side = i % 2, w = { p: p, x: -40 + Math.random() * 80, z: side ? 14 + (Math.random() - 0.5) * 2 : 1.6 + (Math.random() - 0.3) * 1.6, dir: Math.random() < 0.5 ? 1 : -1, v: 1.2 + Math.random() * 0.3, cross: Math.random() < 0.25, wait: 0 };
    p.position.set(w.x, 0.12, w.z); W3.scene.add(p); STREET.walkers.push(w);
  }
}
function updateWalkers(dt) {
  var X = STREET.cross;
  STREET.walkers.forEach(function (w) {
    if (w.crossing) {
      if (!STREET.pedGo && !w.started) { animIdle(w.p, dt); return; }
      w.started = true;
      var tz = w.crossTo, dz = tz - w.z, st = Math.sign(dz) * Math.min(Math.abs(dz), w.v * dt);
      w.z += st; w.p.position.z = w.z; faceTo(w.p, 0, Math.sign(dz), dt); animWalk(w.p, Math.abs(st));
      if (Math.abs(tz - w.z) < 0.05) { w.crossing = false; w.started = false; }
      return;
    }
    var nx = w.x + w.dir * w.v * dt;
    if (w.cross && Math.abs(nx - X) < 0.3 && Math.abs(w.x - X) >= 0.3 - 1e-6) { w.crossing = true; w.crossTo = w.z < 8 ? 13.6 + Math.random() : 2.0 + Math.random(); w.x = X + (Math.random() - 0.5) * 2.4; w.p.position.x = w.x; return; }
    w.x = nx; if (w.x > 45) w.x = -45; if (w.x < -45) w.x = 45;
    w.p.position.x = w.x; faceTo(w.p, w.dir, 0, dt); animWalk(w.p, w.v * dt);
  });
}

/* 夜晚有燈嘅窗：三種暖色，唔好全部一樣 */
function winLitMat(k) {
  W3.winLit = W3.winLit || [];
  if (!W3.winLit[k]) W3.winLit[k] = new THREE.MeshLambertMaterial({ color: '#5f7f99', emissive: new THREE.Color(['#ffc46b', '#ffe0a8', '#bfe0ff'][k]), emissiveIntensity: 0 });
  return W3.winLit[k];
}
