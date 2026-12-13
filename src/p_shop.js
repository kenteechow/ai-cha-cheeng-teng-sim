/* p_shop.js — 茶記內部。舖面 x∈[−w/2, w/2]，門口 z=0，向內 −z。
   回傳 layout：座位、工作位、門口、後門、外賣等候位。 */
/* SHOP_DIM 搬咗去 p_layout.js */
var MENU_ITEMS = ['火腿通粉', '餐蛋麵', '西多士', '菠蘿油', '奶茶', '檸茶', '鴛鴦', '乾炒牛河', '焗豬扒飯', '星洲炒米', '叉燒煎蛋飯', '咖喱牛腩飯', '公司三文治', '凍檸茶'];

function buildShop(s) {
  var op = OPENING[s.op].base || s.op, dim = SHOP_DIM[s.op] || SHOP_DIM.B, w = dim[0], d = dim[1];
  var root = vxGroup(W3.scene, 0, 0.12, 0); W3.shopRoot = root;
  var L = { w: w, d: d, seats: [], st: { cook: [], bar: [], cashier: [], dish: [], floor: [], owner: [] }, root: root, obs: [] };
  function O(x, z, ow, od) { L.obs.push([x, z, ow, od]); } /* 行路障礙（中心、闊、深） */
  var KZ = -d + 2.6; L.kz = KZ;
  /* 地：乾淨米白地磚（每塊約 60 cm，淺灰隙），唔要紅點同雜色；開舖少少自發光 */
  var ftex = vxCanvasTex(256, 256, function (g, W, H) {
    g.fillStyle = '#b9b1a3'; g.fillRect(0, 0, W, H);
    var tone = ['#e2ddd2', '#dfdacf', '#e1dcd1', '#dedace'];
    for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) { g.fillStyle = tone[i * 2 + j]; g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); }
  });
  ftex.wrapS = ftex.wrapT = THREE.RepeatWrapping; ftex.repeat.set(w / 1.2, d / 1.2);
  W3.floorMat = new THREE.MeshLambertMaterial({ map: ftex, emissive: new THREE.Color('#ffffff'), emissiveMap: ftex, emissiveIntensity: 0 });
  var fl = new THREE.Mesh(vxGeo(w, 0.04, d), W3.floorMat); fl.position.set(0, 0.02, -d / 2); fl.receiveShadow = true; root.add(fl);
  /* 牆：下半綠色瓷磚、上半米色；後牆同兩邊牆 */
  [[-w / 2 + 0.06, 0.12], [w / 2 - 0.06, 0.12]].forEach(function (p) { vxBox(root, p[1], 1.3, d, '#5f9e8a', p[0], 0, -d / 2); vxBox(root, p[1], 2.5, d, '#efe6d2', p[0], 1.3, -d / 2); });
  vxBox(root, w, 3.8, 0.15, '#e4dccb', 0, 0, -d);
  /* 廚房牆同出餐窗：實牆／透明玻璃／半開放式（s.shop.kit.view） */
  ensureSpace(s);
  var kit = s.shop.kit, eq = s.shop.eq || {}, view = kit.view || 'wall';
  var wallL = [-w / 4 - 0.55, w / 2 - 1.1], wallR = [w / 4 + 0.95, w / 2 - 1.9];
  if (view === 'wall') {
    vxBox(root, wallL[1], 3.0, 0.14, '#e4dccb', wallL[0], 0, KZ); vxBox(root, wallR[1], 3.0, 0.14, '#e4dccb', wallR[0], 0, KZ);
    vxBox(root, 2.2, 1.0, 0.14, '#e4dccb', 0, 0, KZ); vxBox(root, 2.2, 1.0, 0.14, '#e4dccb', 0, 2.0, KZ);
  } else {
    /* 矮牆（綠瓷磚）＋上面玻璃或者開放 */
    [wallL, wallR, [0, 2.2]].forEach(function (q) { vxBox(root, q[1], 1.0, 0.14, '#5f9e8a', q[0], 0, KZ); });
    if (view === 'glass') {
      W3.glassMat = W3.glassMat || new THREE.MeshLambertMaterial({ color: '#cfe8ef', transparent: true, opacity: 0.22, depthWrite: false });
      [wallL, wallR].forEach(function (q) { vxBox(root, q[1], 1.9, 0.04, '#cfe8ef', q[0], 1.0, KZ, { mat: W3.glassMat }); vxBox(root, q[1], 0.08, 0.1, '#8a8f93', q[0], 2.9, KZ); });
      vxBox(root, 2.2, 1.0, 0.14, '#e4dccb', 0, 2.0, KZ);
    } else {
      [wallL, wallR].forEach(function (q) { vxBox(root, q[1], 0.06, 0.45, '#c9c9c9', q[0], 1.0, KZ + 0.12); }); /* 半開放：矮牆上面係出餐枱 */
      vxBox(root, w - 0.3, 0.5, 0.14, '#e4dccb', 0, 2.5, KZ);
    }
  }
  O(wallL[0], KZ, wallL[1], 0.14); O(wallR[0], KZ, wallR[1], 0.14); O(0, KZ, 2.2, 0.14); /* 廚房門喺 x 1.1–1.9 */
  vxBox(root, 2.3, 0.06, 0.5, '#c9c9c9', 0, 1.0, KZ + 0.1); /* 出餐窗枱 */
  vxBox(root, 0.8, 0.5, 0.04, '#f6f6f6', 0.6, 1.3, KZ + 0.25); /* 單夾 */
  /* 廚房設備：按 kitPlace（同引擎、平面圖共用） */
  var KP = kitPlace(s.op, kit);
  KP.items.forEach(function (it) {
    var x = it.x, z = it.z, fz = it.row === 'back' ? z + 0.7 : z - 0.55;
    if (it.t === 'stove') {
      vxBox(root, 1.1, 0.85, 0.75, '#3a3d40', x, 0, z);
      var fm = new THREE.MeshLambertMaterial({ color: '#331', emissive: new THREE.Color('#ff7a1a'), emissiveIntensity: 0.0 });
      var fla = new THREE.Mesh(vxGeo(0.4, 0.05, 0.4), fm); fla.position.set(x, 0.9, z); root.add(fla); (W3.flames || (W3.flames = [])).push(fm);
      vxBox(root, 0.5, 0.15, 0.5, '#1d1d1d', x, 0.92, z); /* 鑊 */
      if (eq.hood) vxBox(root, 1.2, 0.5, 0.85, '#9aa3a8', x, 2.4, z); /* 抽油煙罩 */
      L.st.cook.push([x, fz]);
    } else if (it.t === 'prep') {
      vxBox(root, 1.4, 0.9, it.dep, '#b9bec2', x, 0, z); vxBox(root, 0.5, 0.05, 0.35, '#e8d7b5', x - 0.25, 0.9, z); /* 砧板 */
      L.st.cook.push([x, fz]);
    } else if (it.t === 'wash') {
      vxBox(root, 1.3, 0.9, it.dep, '#aeb7bf', x, 0, z); vxBox(root, 1.0, 0.1, it.dep * 0.75, '#6f8494', x, 0.9, z);
      L.st.dish.push([x, fz]);
    } else if (it.t === 'fridge') {
      vxBox(root, 1.0, 1.9, it.dep, '#d7dadc', x, 0, z); vxBox(root, 0.04, 0.6, 0.04, '#8a8f93', x + 0.35, 1.0, z + it.dep / 2 * (it.row === 'back' ? 1 : -1));
    } else if (it.t === 'roast') {
      vxBox(root, 1.2, 0.9, it.dep, '#8a5a3c', x, 0, z); vxBox(root, 1.2, 0.05, 0.05, '#c0c0c0', x, 2.0, z); /* 斬枱同掛鈎 */
      ['#7a2a14', '#a3471e', '#c8743a', '#7a2a14'].forEach(function (c, k) { vxBox(root, 0.16, 0.42, 0.1, c, x - 0.42 + k * 0.28, 1.55, z); });
      L.st.cook.push([x, fz]);
    }
    O(x, z, it.w, it.dep);
  });
  if (eq.kac) { vxBox(root, 1.0, 0.32, 0.22, '#f4f4f2', -w / 2 + 1.0, 2.5, -d + 0.2); } /* 廚房冷氣 */
  if (eq.tv) { vxBox(root, 1.3, 0.75, 0.08, '#151515', -w / 2 + 0.12, 2.4, -d * 0.45, { ry: Math.PI / 2 }); vxBox(root, 1.2, 0.66, 0.02, '#2d4f6b', -w / 2 + 0.17, 2.43, -d * 0.45, { ry: Math.PI / 2 }); }
  if (eq.sound) { [-w / 2 + 0.3, w / 2 - 1.9].forEach(function (sx) { vxBox(root, 0.25, 0.35, 0.2, '#222', sx, 3.1, -0.4); }); }
  L.back = [w / 2 - 0.6, -d + 1.6]; L.kitchenDoor = [1.5, KZ + 0.5]; L.kitchenIn = [1.5, KZ - 0.5];
  /* 收銀（門口右邊）同八達通 */
  vxBox(root, 1.5, 1.05, 0.6, '#8a5a3c', w / 2 - 1.0, 0, -0.75); O(w / 2 - 1.0, -0.75, 1.5, 0.6); vxBox(root, 0.4, 0.25, 0.3, '#2b2b2b', w / 2 - 1.2, 1.05, -0.75); vxBox(root, 0.14, 0.05, 0.1, '#f2c230', w / 2 - 0.6, 1.05, -0.55);
  L.st.cashier.push([w / 2 - 1.0, -1.35]);
  L.cashPt = [w / 2 - 1.0, -0.15];
  /* 水吧（收銀後面，沿右牆） */
  var bz0 = -1.6, bl = Math.min(2.8, -KZ - 2.4);
  vxBox(root, 0.7, 1.05, bl, '#7a4b33', w / 2 - 1.15, 0, bz0 - bl / 2); O(w / 2 - 1.15, bz0 - bl / 2, 0.7, bl); vxBox(root, 0.75, 0.05, bl, '#d8cfc2', w / 2 - 1.15, 1.05, bz0 - bl / 2);
  vxBox(root, 0.3, 0.45, 0.3, '#c27a3a', w / 2 - 0.35, 0.95, bz0 - 0.4); vxBox(root, 0.3, 0.45, 0.3, '#c27a3a', w / 2 - 0.35, 0.95, bz0 - 0.9); /* 銅煲 */
  vxBox(root, 0.12, 0.35, 0.12, '#b38a4a', w / 2 - 0.36, 1.4, bz0 - 0.65); /* 茶袋 */
  vxBox(root, 0.5, 1.6, 0.3, '#e0e0e0', w / 2 - 0.25, 1.35, bz0 - 1.8); /* 杯架 */
  for (var c = 0; c < 5; c++) vxBox(root, 0.08, 0.12, 0.08, '#f5f5f5', w / 2 - 1.15, 1.1, bz0 - 0.4 - c * 0.3);
  L.st.bar.push([w / 2 - 0.45, bz0 - bl / 2]);
  L.barPt = [w / 2 - 1.75, bz0 - bl / 2];
  /* 正面：玻璃、門、招牌（燈箱）、直立招牌 */
  var doorX = -w / 2 + 1.4; L.door = [doorX, 0.4]; L.doorIn = [doorX, -0.6];
  O((-w / 2 + doorX - 0.6) / 2, -0.02, (doorX - 0.6) - (-w / 2), 0.12); O((w / 2 + doorX + 0.6) / 2, -0.02, w / 2 - (doorX + 0.6), 0.12); /* 玻璃門面，淨係門口過到 */
  vxBox(root, (doorX - 0.6) - (-w / 2), 0.5, 0.1, '#8a8f93', (-w / 2 + doorX - 0.6) / 2, 0, -0.02);
  vxBox(root, (doorX - 0.6) - (-w / 2), 2.4, 0.05, '#bfd6e2', (-w / 2 + doorX - 0.6) / 2, 0.5, -0.02, { op: 0.28 });
  vxBox(root, w / 2 - (doorX + 0.6), 0.5, 0.1, '#8a8f93', (w / 2 + doorX + 0.6) / 2, 0, -0.02);
  vxBox(root, w / 2 - (doorX + 0.6), 2.4, 0.05, '#bfd6e2', (w / 2 + doorX + 0.6) / 2, 0.5, -0.02, { op: 0.28 });
  W3.ownFront = [vxBox(root, w, 0.9, 0.12, '#8a8f93', 0, 2.9, -0.02)];
  W3.ownSign = vxSign(root, s.name, w - 0.3, 0.95, 0.35, 0, 2.85, 0.25, { bg: '#b3261e', fg: '#ffe08a', border: '#ffe08a', w: 768, h: 160 });
  /* 直招牌：寫晒成個舖名（剔走括號），高度跟字數 */
  var vName = s.name.replace(/[（(].*$/, '').slice(0, 8), vH = Math.max(1.6, Math.min(3.4, 0.42 * vName.length + 0.3));
  W3.ownVSign = vxSign(root, vName, 0.6, vH, 0.22, w / 2 - 0.4, 3.6, 1.0, { bg: '#b3261e', fg: '#ffe08a', vertical: true, w: 96, h: Math.round(96 * vH / 0.6), ry: Math.PI / 2 });
  /* 門口 A 字牌（今日推介） */
  var ab = vxCanvasTex(128, 180, function (g, W, H) { g.fillStyle = '#1e3b2d'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = '900 20px "Noto Sans HK",sans-serif'; g.textAlign = 'center'; g.fillText('今日推介', W / 2, 30); g.font = '700 17px "Noto Sans HK",sans-serif'; ['焗豬扒飯', '星洲炒米', '凍檸茶 +$3'].forEach(function (t, i) { g.fillText(t, W / 2, 70 + i * 34); }); });
  var abm = vxPlane(root, ab, 0.55, 0.78, doorX + 1.2, 0.45, 0.75); abm.rotation.x = -0.12;
  vxBox(root, 0.58, 0.02, 0.3, '#4a3a2a', doorX + 1.2, 0.0, 0.62); O(doorX + 1.2, 0.62, 0.58, 0.3);
  /* 牆上價目牌：紅底黃字，貼牆離 3cm */
  var items = MENU_ITEMS.slice(0, s.op === 'A' ? 8 : 14);
  var mt = vxCanvasTex(512, 160, function (g, W, H) { g.fillStyle = '#9e1b1b'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffd84d'; g.font = '900 26px "Noto Sans HK",sans-serif'; items.slice(0, 8).forEach(function (t, i) { var col = i % 4, row = Math.floor(i / 4); g.fillText(t, 14 + col * 126, 50 + row * 62); g.font = '700 20px "Noto Sans HK",sans-serif'; g.fillText('$' + (items === MENU_ITEMS ? '' : '') + (30 + (i * 7) % 30), 14 + col * 126, 74 + row * 62); g.font = '900 26px "Noto Sans HK",sans-serif'; }); });
  var mp = vxPlane(root, mt, Math.min(3.2, d * 0.45), 1.0, -w / 2 + 0.16, 2.3, -d * 0.4, Math.PI / 2);
  vxPlane(root, mt, Math.min(3.0, w * 0.4), 0.94, -w / 4 - 0.5, 2.25, KZ + 0.1, 0);
  /* 牆上掛鐘（唔好俾價目牌遮） */
  var clk = vxCanvasTex(64, 64, function (g) { g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.strokeStyle = '#333'; g.lineWidth = 3; g.stroke(); g.beginPath(); g.moveTo(32, 32); g.lineTo(32, 12); g.moveTo(32, 32); g.lineTo(46, 36); g.stroke(); });
  vxPlane(root, clk, 0.45, 0.45, w / 2 - 0.16, 2.6, -d * 0.55, -Math.PI / 2);
  /* 光管 */
  W3.tubeMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: new THREE.Color('#fff4dc'), emissiveIntensity: 0.9 });
  for (var lx = -w / 2 + 1.5; lx < w / 2 - 1; lx += 3) for (var lz = -1.8; lz > KZ + 0.5; lz -= 2.6) vxBox(root, 1.2, 0.05, 0.08, '#fff', lx, 3.6, lz, { mat: W3.tubeMat });
  /* 店內燈（固定 2–3 盞） */
  W3.shopLights = [];
  var nl = s.op === 'A' ? 1 : 2;
  for (var li = 0; li < nl; li++) { var pl = new THREE.PointLight('#ffe7bf', 0.3, Math.max(w, d) * 1.4, 1.2); pl.position.set(-w / 4 + li * w / 2, 3.3, -d * 0.45); root.add(pl); W3.shopLights.push(pl); }
  /* 夜晚門口透出嚟嘅暖光，照住行人路 */
  W3.shopSpill = new THREE.PointLight('#ffd590', 0, 9, 1.6); W3.shopSpill.position.set(0, 2.4, 1.4); root.add(W3.shopSpill);
  /* 座位 */
  buildSeats(root, L, s);
  L.st.floor = [[0, KZ + 0.7], [-w / 4, -d * 0.45], [w / 6, -1.6]];
  L.st.owner = s.op === 'A' ? [[w / 2 - 0.45, bz0 - 0.6], L.st.cashier[0], L.st.cook[0]] : [L.st.cashier[0], [0, KZ + 0.7]];
  L.takeWait = [[w / 2 - 1.6, 0.6], [w / 2 - 2.2, 0.8], [w / 2 - 2.8, 0.7], [w / 2 - 1.3, 1.2]];
  L.queue = []; for (var q = 0; q < 8; q++) L.queue.push([doorX - 0.9 - q * 0.6, 0.9 + (q % 2) * 0.15]);
  /* 舖頭內部唔可以穿窿：天花喺樓上收起時唔顯示，樓上顯示時有天花 */
  W3.ceiling = vxBox(root, w, 0.12, d, '#efece4', 0, 3.7, -d / 2);
  if (typeof navBuild === 'function') navBuild(L);
  W3.pickables = W3.pickables || [];
  return L;
}
/* 座位：按 s.shop.layout（卡位、方枱、二人枱、窗邊高櫈、通道）擺，幾何同引擎共用 p_layout.js */
function buildSeats(root, L, s) {
  ensureLayout(s);
  var lay = s.shop.layout, g = layoutGeom(s.op, lay.aisle, lay.booth > 0, lay.bar > 0);
  var id = 0, tno = 0, wood = '#7b4a2e', top = '#d9c9a8', bench = '#8f2f2a', stool = '#c0392b';
  function addSeat(x, z, ry, tbl, kind) { L.seats.push({ id: id++, x: x, z: z, ry: ry, tbl: tbl, kind: kind, who: null }); }
  /* 卡位（沿左牆）：枱垂直牆，兩邊長凳 */
  for (var b = 0; b < lay.booth && b < g.booth.length; b++) {
    var tx = g.booth[b][0], tz = g.booth[b][1], t = tno++;
    vxBox(root, 1.0, 0.04, 0.68, top, tx, 0.74, tz); vxBox(root, 0.1, 0.74, 0.1, wood, tx, 0, tz);
    vxBox(root, 1.1, 0.45, 0.45, bench, tx, 0, tz + 0.62); vxBox(root, 1.1, 0.6, 0.12, bench, tx, 0.45, tz + 0.82);
    vxBox(root, 1.1, 0.45, 0.45, bench, tx, 0, tz - 0.62); vxBox(root, 1.1, 0.6, 0.12, bench, tx, 0.45, tz - 0.82);
    addSeat(tx - 0.25, tz + 0.6, Math.PI, t, 'booth'); addSeat(tx + 0.25, tz + 0.6, Math.PI, t, 'booth'); addSeat(tx - 0.25, tz - 0.6, 0, t, 'booth'); addSeat(tx + 0.25, tz - 0.6, 0, t, 'booth');
    tableHit(root, tx, tz, 1.0, 0.68, t); L.obs.push([tx, tz, 1.0, 0.68], [tx, tz + 0.7, 1.1, 0.6], [tx, tz - 0.7, 1.1, 0.6]);
  }
  /* 中間格：打包位（近收銀）、方枱（四張櫈）、二人枱（一格一張）；分配同平面圖共用 layoutCells */
  layoutCells(g, lay).forEach(function (c) {
    var cx = c.x, cz = c.z;
    if (c.t === 'sq') {
      var tt = tno++;
      vxBox(root, 0.78, 0.04, 0.78, top, cx, 0.74, cz); vxBox(root, 0.1, 0.74, 0.1, wood, cx, 0, cz);
      [[0, 0.62, Math.PI], [0, -0.62, 0], [0.62, 0, -Math.PI / 2], [-0.62, 0, Math.PI / 2]].forEach(function (o) {
        vxBox(root, 0.34, 0.45, 0.34, stool, cx + o[0], 0, cz + o[1]); addSeat(cx + o[0], cz + o[1], o[2], tt, 'sq');
      });
      tableHit(root, cx, cz, 0.78, 0.78, tt); L.obs.push([cx, cz, 0.78, 0.78]);
    } else if (c.t === 'two') {
      var t2 = tno++;
      vxBox(root, 0.56, 0.04, 0.56, top, cx, 0.74, cz); vxBox(root, 0.08, 0.74, 0.08, wood, cx, 0, cz);
      vxBox(root, 0.32, 0.45, 0.32, stool, cx, 0, cz + 0.5); addSeat(cx, cz + 0.5, Math.PI, t2, 'two');
      vxBox(root, 0.32, 0.45, 0.32, stool, cx, 0, cz - 0.5); addSeat(cx, cz - 0.5, 0, t2, 'two');
      tableHit(root, cx, cz, 0.56, 0.56, t2); L.obs.push([cx, cz, 0.56, 0.56]);
    } else if (c.t === 'pack') {
      vxBox(root, 1.2, 0.95, 0.6, '#9a6a45', cx, 0, cz); vxBox(root, 1.2, 0.04, 0.62, '#d8cfc2', cx, 0.95, cz);
      ['#f2efe6', '#e6dcc6', '#f2efe6'].forEach(function (cc, k) { vxBox(root, 0.26, 0.3, 0.2, cc, cx - 0.35 + k * 0.35, 0.99, cz); }); /* 外賣袋 */
      L.obs.push([cx, cz, 1.2, 0.6]); L.packPt = [cx, cz + 0.55];
    }
  });
  /* 窗邊長枱高櫈（對住玻璃） */
  if (lay.bar > 0 && g.bar.length) {
    var n = Math.min(lay.bar, g.bar.length), bx0 = g.bar[0][0] - 0.3, bx1 = g.bar[n - 1][0] + 0.3;
    vxBox(root, bx1 - bx0, 0.04, 0.4, top, (bx0 + bx1) / 2, 1.0, -0.45); L.obs.push([(bx0 + bx1) / 2, -0.45, bx1 - bx0, 0.4]);
    for (var bi = 0; bi < n; bi++) { vxBox(root, 0.3, 0.7, 0.3, stool, g.bar[bi][0], 0, -0.95); addSeat(g.bar[bi][0], -0.95, 0, -1, 'bar'); }
  }
  L.aisles = g.aisles.slice();
  L.seatCount = L.seats.length;
}
function tableHit(root, x, z, w, d, t) {
  var m = new THREE.Mesh(vxGeo(w, 0.06, d), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, 0.78, z); root.add(m);
  m.userData.pick = { type: 'table', t: t }; (W3.pickables || (W3.pickables = [])).push(m);
}
/* 樓上顯示：顯示／自動／半透明／收起（只管自己樓上） */
function applyUpper(mode) {
  if (!W3.ownUpper) return;
  var dist = W3.camC ? W3.camC.dist : 20, show = mode === 'show' || (mode === 'auto' && dist > 40), half = mode === 'half';
  /* 剖面：拉近睇舖頭時，招牌同前面嗰段牆收起；拉遠或者「顯示」就開返 */
  var front = show || (mode === 'auto' && dist > 30);
  if (W3.ownSign) W3.ownSign.visible = front;
  (W3.ownFront || []).forEach(function (m) { m.visible = front; });
  W3.ownUpper.visible = show || half;
  W3.ownUpper.traverse(function (o) { if (o.isMesh) { if (half) { if (!o.userData.hm) { o.userData.hm = o.material; o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.25; o.material.depthWrite = false; } } else if (o.userData.hm) { o.material = o.userData.hm; o.userData.hm = null; } } });
  if (W3.ceiling) W3.ceiling.visible = show;
}
