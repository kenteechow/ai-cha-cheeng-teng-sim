/* p_voxel.js — 3D 共用：材質快取、方塊、招牌字貼圖。全部共用 geometry 同 material。 */
var VX = { geo: {}, mat: {}, tex: {} };
function vxGeo(w, h, d) {
  var k = w.toFixed(3) + '_' + h.toFixed(3) + '_' + d.toFixed(3);
  return VX.geo[k] || (VX.geo[k] = new THREE.BoxGeometry(w, h, d));
}
function vxMat(color, opts) {
  opts = opts || {};
  var ph = !!(opts.phong || VX.phong);
  var k = color + '|' + (opts.em || '') + '|' + (opts.op || '') + '|' + (opts.rough || '') + (ph ? '|p' : '');
  if (VX.mat[k]) return VX.mat[k];
  /* r128 嘅 Lambert 係逐頂點計光：大塊地面（得四個角）照唔到路燈光池；地面用 Phong 逐像素計 */
  var m = ph ? new THREE.MeshPhongMaterial({ color: color, specular: '#111111', shininess: 6 }) : new THREE.MeshLambertMaterial({ color: color });
  if (opts.em) { m.emissive = new THREE.Color(opts.em); m.emissiveIntensity = opts.ei || 1; }
  if (opts.op) { m.transparent = true; m.opacity = opts.op; m.depthWrite = opts.op > 0.9; }
  return (VX.mat[k] = m);
}
/* 方塊：(父, 闊, 高, 深, 顏色, x, y底, z, 選項)。y 係底部高度，唔係中心 */
function vxBox(parent, w, h, d, color, x, y, z, opts) {
  var m = new THREE.Mesh(vxGeo(w, h, d), opts && opts.mat ? opts.mat : vxMat(color, opts));
  m.position.set(x, y + h / 2, z);
  if (opts && opts.ry) m.rotation.y = opts.ry;
  if (opts && opts.shadow !== false) { m.castShadow = !!(opts && opts.cast); m.receiveShadow = !!(opts && opts.recv); }
  if (parent) parent.add(m);
  return m;
}
function vxGroup(parent, x, y, z, ry) {
  var g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); if (ry) g.rotation.y = ry;
  if (parent) parent.add(g); return g;
}
/* 招牌字貼圖：canvas 畫字（只放正面同背面，側面用純色） */
function vxSignTex(text, opts) {
  opts = opts || {};
  var k = text + '|' + JSON.stringify(opts);
  if (VX.tex[k]) return VX.tex[k];
  var W = opts.w || 512, H = opts.h || 128, c = document.createElement('canvas'); c.width = W; c.height = H;
  var g = c.getContext('2d');
  g.fillStyle = opts.bg || '#b3261e'; g.fillRect(0, 0, W, H);
  if (opts.border) { g.strokeStyle = opts.border; g.lineWidth = H * 0.06; g.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H - H * 0.1); }
  g.fillStyle = opts.fg || '#ffe9a8';
  var lines = String(text).split('\n'), fs = opts.fs || Math.floor(H * (lines.length > 1 ? 0.36 : 0.62));
  g.font = (opts.weight || '900') + ' ' + fs + 'px "Noto Sans HK","PingFang HK","Microsoft JhengHei",sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (opts.vertical) {
    var chars = text.replace(/\n/g, '').split(''), step = H / (chars.length + 0.6);
    g.font = '900 ' + Math.floor(Math.min(W * 0.72, step * 0.9)) + 'px "Noto Sans HK",sans-serif';
    chars.forEach(function (ch, i) { g.fillText(ch, W / 2, step * (i + 0.8)); });
  } else {
    lines.forEach(function (ln, i) {
      var y = H / 2 + (i - (lines.length - 1) / 2) * fs * 1.15;
      var mw = W * 0.92, tw = g.measureText(ln).width;
      if (tw > mw) { g.save(); g.translate(W / 2, y); g.scale(mw / tw, 1); g.fillText(ln, 0, 0); g.restore(); }
      else g.fillText(ln, W / 2, y);
    });
  }
  var t = new THREE.CanvasTexture(c); t.anisotropy = 4;
  return (VX.tex[k] = t);
}
/* 招牌：前後面有字，側面純色 */
function vxSign(parent, text, w, h, d, x, y, z, opts) {
  opts = opts || {};
  var tex = vxSignTex(text, opts);
  var face = new THREE.MeshLambertMaterial({ map: tex, emissive: new THREE.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: 0 });
  var side = vxMat(opts.bg || '#b3261e');
  var m = new THREE.Mesh(vxGeo(w, h, d), [side, side, side, side, face, face]);
  m.position.set(x, y + h / 2, z); if (opts.ry) m.rotation.y = opts.ry;
  m.userData.signMat = face; if (parent) parent.add(m);
  (W3.signs || (W3.signs = [])).push(face);
  return m;
}
/* 平面貼圖（貼牆嘢；離牆最少 3cm） */
function vxPlane(parent, tex, w, h, x, y, z, ry) {
  var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex, transparent: true }));
  m.position.set(x, y, z); if (ry) m.rotation.y = ry; if (parent) parent.add(m); return m;
}
function vxCanvasTex(W, H, draw) {
  var c = document.createElement('canvas'); c.width = W; c.height = H; draw(c.getContext('2d'), W, H);
  var t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
