/* p_people.js — Q 版人物（大頭約佔四成、手連手臂、鞋連腳）同行路代理。
   行路用固定真實步速（快進只快少少），永遠面向行緊嘅方向，腳步跟實際行咗幾遠擺。 */
var SKIN = ['#f2d0b1', '#e8bf9b', '#d9a77f', '#f5dcc3', '#c98f68'];
var HAIR = ['#1b1b1b', '#2b1d14', '#3b2a20', '#5a4a3a', '#8a8a8a', '#c9c9c9'];
var SHIRT = ['#3f6fb0', '#c94f4f', '#4f9a68', '#e3b341', '#7d5ba6', '#e7e7e7', '#2e2e2e', '#d97a3a', '#5fa3b8', '#a3a3a3'];
var PANTS = ['#2b3442', '#3a3a3a', '#55606e', '#6b5a44', '#1f2a36'];
var FACE_TEX = [];
function faceTex(v) {
  if (FACE_TEX[v]) return FACE_TEX[v];
  return (FACE_TEX[v] = vxCanvasTex(64, 64, function (g) {
    g.fillStyle = SKIN[v % SKIN.length]; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#1d1d1d'; var ey = 30, sp = v % 3 === 2 ? 13 : 11;
    g.beginPath(); g.ellipse(32 - sp, ey, 4.5, 6, 0, 0, 7); g.ellipse(32 + sp, ey, 4.5, 6, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(32 - sp + 1.5, ey - 2.5, 1.6, 0, 7); g.arc(32 + sp + 1.5, ey - 2.5, 1.6, 0, 7); g.fill();
    g.fillStyle = 'rgba(232,110,110,.35)'; g.beginPath(); g.arc(32 - sp - 5, 41, 4, 0, 7); g.arc(32 + sp + 5, 41, 4, 0, 7); g.fill();
    g.strokeStyle = '#6b3b2b'; g.lineWidth = 2; g.beginPath();
    if (v % 4 === 1) { g.moveTo(28, 45); g.lineTo(36, 45); } else g.arc(32, 42, 4.5, 0.2, Math.PI - 0.2);
    g.stroke();
  }));
}
var ROLE_LOOK = {
  cook: { shirt: '#f4f4f4', pants: '#2b2b2b', hat: 'chef' }, bar: { shirt: '#f4f4f4', pants: '#2b2b2b', apron: '#7a1f1f' },
  floor: { shirt: '#f4f4f4', pants: '#1f1f1f', vest: '#1f1f1f' }, captain: { shirt: '#f4f4f4', pants: '#1f1f1f', vest: '#7a1f1f' },
  cashier: { shirt: '#f4f4f4', pants: '#1f1f1f', vest: '#3a4f7a' }, dish: { shirt: '#9fb7c9', pants: '#2b2b2b', apron: '#3d6b8a' },
  owner: { shirt: '#e7e2d6', pants: '#3a3a3a' }, pt: { shirt: '#f4f4f4', pants: '#1f1f1f', apron: '#c94f4f' }
};
function makePerson(o) {
  o = o || {}; var sd = o.seed || 1, R = function (n) { return makeRng(sd * 31 + n)(); };
  var look = ROLE_LOOK[o.role] || {};
  var skin = SKIN[Math.floor(R(1) * SKIN.length)], fv = Math.floor(R(2) * 8);
  var shirt = look.shirt || o.shirt || SHIRT[Math.floor(R(3) * SHIRT.length)], pants = look.pants || PANTS[Math.floor(R(4) * PANTS.length)];
  var hair = o.old ? HAIR[4 + Math.floor(R(5) * 2)] : HAIR[Math.floor(R(5) * 4)];
  var g = new THREE.Group(), U = {};
  var body = vxGroup(g, 0, 0, 0); U.body = body;
  /* 腳（髖位做轉軸，鞋係腳嘅一部分） */
  U.legs = [-1, 1].map(function (s) {
    var leg = vxGroup(body, s * 0.1, 0.42, 0);
    vxBox(leg, 0.15, 0.36, 0.16, pants, 0, -0.38, 0);
    vxBox(leg, 0.17, 0.08, 0.24, '#1d1d1d', 0, -0.42, 0.04);
    return leg;
  });
  vxBox(body, 0.4, 0.44, 0.26, shirt, 0, 0.42, 0, { cast: true });
  if (look.vest) vxBox(body, 0.42, 0.3, 0.28, look.vest, 0, 0.5, 0);
  if (look.apron) vxBox(body, 0.36, 0.42, 0.02, look.apron, 0, 0.3, 0.14);
  /* 手臂（膊頭做轉軸，手掌連住） */
  U.arms = [-1, 1].map(function (s) {
    var arm = vxGroup(body, s * 0.26, 0.82, 0);
    vxBox(arm, 0.11, 0.34, 0.13, shirt, 0, -0.34, 0);
    vxBox(arm, 0.11, 0.09, 0.12, skin, 0, -0.43, 0);
    return arm;
  });
  /* 頭：前面貼臉，其餘膚色；頭髮削面 */
  var head = vxGroup(body, 0, 0.86, 0); U.head = head;
  var sideM = vxMat(skin), faceM = new THREE.MeshLambertMaterial({ map: faceTex(fv) });
  var hm = new THREE.Mesh(vxGeo(0.5, 0.48, 0.46), [sideM, sideM, sideM, sideM, faceM, sideM]); hm.position.y = 0.24; hm.castShadow = true; head.add(hm);
  if (look.hat === 'chef') { vxBox(head, 0.46, 0.08, 0.42, '#ffffff', 0, 0.47, 0); vxBox(head, 0.38, 0.26, 0.36, '#ffffff', 0, 0.55, 0); }
  else {
    vxBox(head, 0.53, 0.1, 0.49, hair, 0, 0.45, -0.005);
    vxBox(head, 0.53, 0.34, 0.08, hair, 0, 0.16, -0.22);
    if (R(6) < 0.45 && !o.old) vxBox(head, 0.53, 0.3, 0.06, hair, 0, 0.18, -0.255); /* 長髮 */
    if (R(7) < 0.5) vxBox(head, 0.36, 0.08, 0.05, hair, -0.05, 0.4, 0.23); /* 陰 */
  }
  if (o.old && R(8) < 0.5) vxBox(head, 0.36, 0.06, 0.02, '#333', 0, 0.28, 0.235); /* 老花鏡 */
  if (o.tour) { vxBox(body, 0.34, 0.38, 0.14, ['#e05a47', '#3b6fb6', '#2b2b2b'][sd % 3], 0, 0.44, -0.2); vxBox(head, 0.55, 0.06, 0.6, '#f2e6c9', 0, 0.5, 0.04); } /* 遊客：背囊、太陽帽 */
  if (o.kind === 'rider') { vxBox(head, 0.56, 0.3, 0.52, '#3a7d7a', 0, 0.36, 0); vxBox(body, 0.44, 0.46, 0.3, '#3a7d7a', 0, 0.41, 0); }
  g.userData.U = U; g.userData.phase = 0; g.userData.yaw = 0;
  var sc = o.small ? 0.85 : 1; g.scale.set(sc, sc, sc);
  return g;
}
function animWalk(p, dist) {
  var U = p.userData.U; if (!U) return;
  p.userData.phase += dist * 6.5; var a = Math.sin(p.userData.phase) * 0.6;
  U.legs[0].rotation.x = a; U.legs[1].rotation.x = -a; U.arms[0].rotation.x = -a * 0.8; U.arms[1].rotation.x = a * 0.8;
  U.body.position.y = Math.abs(Math.cos(p.userData.phase)) * 0.025;
}
function animIdle(p, dt) {
  var U = p.userData.U; if (!U) return;
  ['legs', 'arms'].forEach(function (k) { U[k].forEach(function (l) { l.rotation.x *= 0.8; }); });
  U.body.position.y *= 0.8;
}
function setSit(p, on) {
  var U = p.userData.U; if (!U) return; p.userData.sit = on;
  U.legs.forEach(function (l) { l.rotation.x = on ? -1.45 : 0; });
  U.arms.forEach(function (a) { a.rotation.x = on ? -0.7 : 0; });
  U.body.position.y = on ? 0.03 : 0;
}
/* 轉身要順滑 */
function faceTo(p, dx, dz, dt) {
  if (Math.abs(dx) + Math.abs(dz) < 1e-5) return;
  var want = Math.atan2(dx, dz), cur = p.rotation.y, d = want - cur;
  while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  p.rotation.y = cur + d * Math.min(1, dt * 10);
}
/* 代理：跟住一串點行；speed 係真實 m/s */
function Agent(p, x, z) { this.p = p; this.x = x; this.z = z; this.path = []; this.v = 1.25; p.position.set(x, 0.12, z); }
Agent.prototype.go = function (pts, cb) { this.path = pts.slice(); this.cb = cb; if (this.p.userData.sit) setSit(this.p, false); };
Agent.prototype.step = function (dt, mult) {
  if (!this.path.length) { animIdle(this.p, dt); return false; }
  var t = this.path[0], dx = t[0] - this.x, dz = t[1] - this.z, d = Math.hypot(dx, dz), st = this.v * Math.min(mult || 1, 1.8) * dt;
  if (d <= st) { this.x = t[0]; this.z = t[1]; this.path.shift(); if (!this.path.length && this.cb) { var cb = this.cb; this.cb = null; cb(this); } }
  else { this.x += dx / d * st; this.z += dz / d * st; faceTo(this.p, dx, dz, dt); }
  this.p.position.x = this.x; this.p.position.z = this.z; animWalk(this.p, Math.min(st, d));
  return true;
};
