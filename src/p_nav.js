/* p_nav.js — 舖頭行路：用格仔（0.2 米）記低牆、櫃檯、枱、爐頭；人行路用 A* 搵路，再拉直，唔會穿牆或者行入櫃檯。
   NAV.obs 由 buildShop 填（中心 x、z、闊、深）。 */
var NAV = { res: 0.2, r: 0.18 };
function navBuild(L) {
  var res = NAV.res, x0 = -L.w / 2 - 13, x1 = L.w / 2 + 13, z0 = -L.d - 0.4, z1 = 4;
  var nx = Math.ceil((x1 - x0) / res), nz = Math.ceil((z1 - z0) / res), g = new Uint8Array(nx * nz);
  NAV.x0 = x0; NAV.z0 = z0; NAV.nx = nx; NAV.nz = nz; NAV.g = g; NAV.L = L;
  for (var j = 0; j < nz; j++) for (var i = 0; i < nx; i++) {
    var x = x0 + (i + 0.5) * res, z = z0 + (j + 0.5) * res;
    if (z < -0.05 && Math.abs(x) > L.w / 2 - 0.14) g[j * nx + i] = 1; /* 隔籬舖同兩邊牆 */
    if (z < -L.d + 0.12) g[j * nx + i] = 1; /* 後牆 */
  }
  (L.obs || []).forEach(function (o) {
    var r = NAV.r, ax = o[0] - o[2] / 2 - r, bx = o[0] + o[2] / 2 + r, az = o[1] - o[3] / 2 - r, bz = o[1] + o[3] / 2 + r;
    for (var j2 = Math.max(0, Math.floor((az - z0) / res)); j2 <= Math.min(nz - 1, Math.floor((bz - z0) / res)); j2++)
      for (var i2 = Math.max(0, Math.floor((ax - x0) / res)); i2 <= Math.min(nx - 1, Math.floor((bx - x0) / res)); i2++) g[j2 * nx + i2] = 1;
  });
}
function navCell(x, z) { return [clamp(Math.floor((x - NAV.x0) / NAV.res), 0, NAV.nx - 1), clamp(Math.floor((z - NAV.z0) / NAV.res), 0, NAV.nz - 1)]; }
function navPos(i, j) { return [NAV.x0 + (i + 0.5) * NAV.res, NAV.z0 + (j + 0.5) * NAV.res]; }
function navBlocked(i, j) { return i < 0 || j < 0 || i >= NAV.nx || j >= NAV.nz || NAV.g[j * NAV.nx + i] === 1; }
/* 最近一格行得到嘅位 */
function navFree(p) {
  if (!NAV.g) return p;
  var c = navCell(p[0], p[1]); if (!navBlocked(c[0], c[1])) return p;
  for (var rad = 1; rad < 14; rad++) {
    var best = null, bd = 1e9;
    for (var dj = -rad; dj <= rad; dj++) for (var di = -rad; di <= rad; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== rad || navBlocked(c[0] + di, c[1] + dj)) continue;
      var q = navPos(c[0] + di, c[1] + dj), dd = Math.hypot(q[0] - p[0], q[1] - p[1]); if (dd < bd) { bd = dd; best = q; }
    }
    if (best) return best;
  }
  return p;
}
function navLOS(a, b) {
  var d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / (NAV.res * 0.5));
  for (var k = 1; k < n; k++) { var c = navCell(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); if (navBlocked(c[0], c[1])) return false; }
  return true;
}
/* A*（8 方向）；起點或者終點喺障礙入面（例如坐喺卡位）就由附近空位行 */
function navPath(a, b) {
  if (!NAV.g) return [b];
  var sa = navFree(a), sb = navFree(b);
  if (navLOS(sa, sb)) return finish([sb]);
  var nx = NAV.nx, s = navCell(sa[0], sa[1]), t = navCell(sb[0], sb[1]), si = s[1] * nx + s[0], ti = t[1] * nx + t[0];
  var gS = new Float32Array(nx * NAV.nz).fill(1e9), from = new Int32Array(nx * NAV.nz).fill(-1), closed = new Uint8Array(nx * NAV.nz), heap = [];
  function hcost(i) { var dx = Math.abs(i % nx - t[0]), dz = Math.abs(Math.floor(i / nx) - t[1]); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); }
  function push(i, f) { heap.push([f, i]); var k = heap.length - 1; while (k > 0) { var p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; var tmp = heap[p]; heap[p] = heap[k]; heap[k] = tmp; k = p; } }
  function pop() { var top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; var k = 0; for (;;) { var l = 2 * k + 1, r = l + 1, m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; var tmp = heap[m]; heap[m] = heap[k]; heap[k] = tmp; k = m; } } return top; }
  gS[si] = 0; push(si, hcost(si));
  var found = false, guard = 0;
  while (heap.length && guard++ < 40000) {
    var cur = pop()[1]; if (closed[cur]) continue; closed[cur] = 1;
    if (cur === ti) { found = true; break; }
    var ci = cur % nx, cj = Math.floor(cur / nx);
    for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      var ni = ci + di, nj = cj + dj; if (navBlocked(ni, nj)) continue;
      if (di && dj && (navBlocked(ci + di, cj) || navBlocked(ci, cj + dj))) continue; /* 唔好斜斜咁切牆角 */
      var nIdx = nj * nx + ni, ng = gS[cur] + (di && dj ? 1.414 : 1);
      if (ng < gS[nIdx]) { gS[nIdx] = ng; from[nIdx] = cur; push(nIdx, ng + hcost(nIdx)); }
    }
  }
  if (!found) return finish([sb]);
  var cells = []; for (var k = ti; k !== -1 && k !== si; k = from[k]) cells.push(navPos(k % nx, Math.floor(k / nx))); cells.reverse();
  /* 拉直：可以直行就跳過中間格 */
  var out = [], anchor = sa, idx = 0;
  while (idx < cells.length) {
    var far = idx; for (var q = cells.length - 1; q > idx; q--) if (navLOS(anchor, cells[q])) { far = q; break; }
    out.push(cells[far]); anchor = cells[far]; idx = far + 1;
  }
  out[out.length - 1] = sb;
  return finish(out);
  function finish(pts) { if (sb[0] !== b[0] || sb[1] !== b[1]) pts.push(b); if (sa[0] !== a[0] || sa[1] !== a[1]) pts.unshift(sa); return pts; }
}
/* 經過幾個位：逐段搵路 */
function route(a, pts) {
  var out = [], cur = [a.x, a.z];
  pts.forEach(function (p) { out = out.concat(navPath(cur, p)); cur = p; });
  return out;
}
