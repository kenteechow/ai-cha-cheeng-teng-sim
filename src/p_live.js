/* p_live.js — 3D 人物同引擎數字掛鈎。
   座位人數＝今個時段每分鐘入座人數 × 坐幾耐（Little 定律）；做唔切門口有人排隊；外賣有車手同自取；
   員工只喺返工時間（排班、病假、補假）先喺舖頭。 */
var LV = { cust: [], staff: {}, queue: [], riders: [], nid: 1, L: null, roam: 0 };
var SEG_LOOK = {
  eld: function (sd) { return { seed: sd, old: true }; },
  off: function (sd) { return { seed: sd, shirt: ['#dfe9f5', '#ffffff', '#c9d6e8', '#2e3f5c'][sd % 4] }; },
  stu: function (sd) { return { seed: sd, shirt: '#ffffff', small: true }; },
  wrk: function (sd) { return { seed: sd, shirt: ['#e8731c', '#2f5c8a', '#6b6b6b'][sd % 3] }; },
  fam: function (sd) { return { seed: sd, small: sd % 3 === 0 }; },
  tour: function (sd) { return { seed: sd, tour: true, shirt: ['#f6f1e7', '#ffd9c2', '#cfe6ff', '#e9e1ff'][sd % 4] }; }
};
function liveInit(L) {
  LV.L = L; LV.cust.forEach(function (c) { rm(c.a.p); }); LV.cust = []; for (var k in LV.staff) rm(LV.staff[k].a.p); LV.staff = {};
  LV.queue.forEach(function (q) { rm(q); }); LV.queue = []; LV.riders.forEach(function (r) { rm(r.a.p); }); LV.riders = [];
  L.seats.forEach(function (s) { s.who = null; });
}
function rm(o) { if (o && o.parent) o.parent.remove(o); }
function stShop() { return G.view === 'ctl' ? G.ctl : G.s; }
function recNow() { return G.view === 'ctl' ? todayC() : today(); }

function liveUpdate(dt, sp) {
  var L = LV.L; if (!L || !G) return;
  var s = stShop(), rec = recNow(), open = isOpenNow(rec, G.t), slot = nowSlot(rec, G.t);
  var mult = sp >= 10 ? 1.8 : sp >= 3 ? 1.35 : 1;
  /* 目標座位人數 */
  var target = 0;
  if (open && slot) {
    var mins = (slot.v.to - slot.v.from) * 60, k = (G.t / 60 - slot.v.from) / (slot.v.to - slot.v.from);
    var shape = (0.6 + 0.8 * Math.sin(Math.PI * clamp(k, 0, 1))) / 1.109;
    target = Math.min(L.seats.length, Math.round(slot.v.s / mins * slot.def.dwell * shape));
  }
  var seated = LV.cust.filter(function (c) { return c.st === 'in' || c.st === 'seat'; }).length;
  var walking = LV.cust.filter(function (c) { return c.st === 'in' || c.st === 'out'; }).length;
  var budget = sp >= 30 ? 6 : sp >= 10 ? 3 : 1;
  while (seated < target && budget-- > 0) { if (!seatNew(slot, walking < 14 && sp <= 10)) break; seated++; walking++; }
  var over = seated - target;
  if (over > 0) {
    var cands = LV.cust.filter(function (c) { return c.st === 'seat' && G.t - c.since > 4; });
    for (var i = 0; i < Math.min(over, budget + 1) && cands.length; i++) { var c = cands.splice(Math.floor(Math.random() * cands.length), 1)[0]; leave(c, walking < 14 && sp <= 10); walking++; }
  }
  /* 排隊：做唔切先有 */
  var qn = open && slot && slot.v.u > 1.05 ? Math.min(L.queue.length, Math.round((slot.v.u - 1) * 14)) : 0;
  while (LV.queue.length < qn) { var qi = LV.queue.length, q = makePerson(SEG_LOOK.off(900 + LV.nid++)); q.position.set(L.queue[qi][0], 0.12, L.queue[qi][1]); q.rotation.y = Math.PI / 2; q.userData.pick = { type: 'queue' }; W3.scene.add(q); W3.pickables.push(q); LV.queue.push(q); }
  while (LV.queue.length > qn) rm(LV.queue.pop());
  /* 外賣：平台車手同自取 */
  if (open && slot) {
    var perMin = (slot.v.plat + slot.v.own) / ((slot.v.to - slot.v.from) * 60);
    LV.takeAcc = (LV.takeAcc || 0) + perMin * dt * Math.max(sp, 0.0001) * 12;
    if (LV.takeAcc >= 1 && LV.riders.length < 3 && sp <= 10) { LV.takeAcc = 0; spawnTake(Math.random() < slot.v.plat / Math.max(0.01, slot.v.plat + slot.v.own)); }
    if (LV.takeAcc > 3) LV.takeAcc = 0;
  }
  /* 員工 */
  var onIds = rec && rec.open ? rec.on : [], h = G.t / 60;
  s.staff.forEach(function (p) {
    var sh = rec && rec.sh && rec.sh[p.id] ? rec.sh[p.id] : [p.from, p.to];
    var on = onIds.indexOf(p.id) >= 0 && h >= sh[0] - 0.25 && h < sh[1] && (!p.quit || p.quit > rec.day);
    var ag = LV.staff[p.id];
    if (on && !ag) spawnStaff(p, mult);
    if (!on && ag && ag.st !== 'out') { ag.st = 'out'; ag.a.go(route(ag.a, staffPath(p, ag.a, true)), function (a) { rm(a.p); delete LV.staff[p.id]; }); }
  });
  for (var id in LV.staff) if (!s.staff.some(function (p) { return p.id == id; })) { rm(LV.staff[id].a.p); delete LV.staff[id]; }
  /* 樓面周圍行 */
  LV.roam -= dt;
  if (LV.roam <= 0) {
    LV.roam = 1.5 + Math.random() * 2;
    var fl = Object.keys(LV.staff).map(function (k) { return LV.staff[k]; }).filter(function (a) { return a.st === 'work' && (a.role === 'floor' || a.role === 'captain' || a.role === 'pt') && !a.a.path.length; });
    if (fl.length) {
      var a = fl[Math.floor(Math.random() * fl.length)], occ = L.seats.filter(function (x) { return x.who; });
      var dst = occ.length && Math.random() < 0.7 ? occ[Math.floor(Math.random() * occ.length)] : null;
      var pt = navFree(dst ? [dst.x + (dst.x > 0 ? -0.5 : 0.5), dst.z + 0.35] : L.st.floor[Math.floor(Math.random() * L.st.floor.length)]);
      a.a.go(route(a.a, [pt]));
    }
  }
  /* 行路 */
  LV.cust.forEach(function (c) { c.a.step(dt, mult); });
  for (var k2 in LV.staff) { var ag2 = LV.staff[k2]; if (!ag2.a.step(dt, mult) && ag2.st === 'work') faceStation(ag2, dt); }
  LV.riders = LV.riders.filter(function (r) { if (r.wait > 0 && !r.a.path.length) { r.wait -= dt * mult; if (r.wait <= 0) r.a.go(route(r.a, [[r.a.x, 1.8], [r.exitX, 1.8]]), function (a) { rm(a.p); r.dead = true; }); } r.a.step(dt, mult); return !r.dead; });
  LV.cust = LV.cust.filter(function (c) { return !c.dead; });
  /* 爐火 */
  var cooking = open && Object.keys(LV.staff).some(function (k) { return LV.staff[k].role === 'cook' || (LV.staff[k].role === 'owner' && G.s.op === 'A'); });
  (W3.flames || []).forEach(function (m, i) { m.emissiveIntensity = cooking ? 0.6 + 0.4 * Math.abs(Math.sin(performance.now() / 180 + i)) : 0; });
}
function aisleX(x) { var A = LV.L.aisles || [LV.L.w / 2 - 1.75]; var best = A[0]; A.forEach(function (a) { if (Math.abs(a - x) < Math.abs(best - x)) best = a; }); return best; }
function pickSeg(slotDef) {
  var s = stShop(), w = [], tot = 0;
  SEGS.forEach(function (g) { var v = (s.regs[g.id] * g.visits / 7 + s.walk[g.id]) * (g.mix[slotDef.id] || 0); w.push(v); tot += v; });
  var r = Math.random() * tot; for (var i = 0; i < SEGS.length; i++) { r -= w[i]; if (r <= 0) return SEGS[i]; } return SEGS[0];
}
function seatNew(slot, walk) {
  var L = LV.L, free = L.seats.filter(function (x) { return !x.who; }); if (!free.length) return false;
  /* 搭枱：先坐有人嘅枱（長者同工人肯搭，家庭唔肯） */
  var seg = pickSeg(slot.def), part = free.filter(function (x) { return L.seats.some(function (y) { return y.who && y.tbl === x.tbl; }); });
  var seat = (seg.id !== 'fam' && part.length && Math.random() < 0.6 ? part : free)[Math.floor(Math.random() * (seg.id !== 'fam' && part.length ? part.length : free.length))] || free[0];
  var sd = LV.nid++, p = makePerson(SEG_LOOK[seg.id](sd)), c = { id: sd, seg: seg.id, seat: seat, since: G.t, st: 'in' };
  p.userData.pick = { type: 'cust', id: sd }; W3.scene.add(p); W3.pickables.push(p);
  seat.who = sd;
  var side = Math.random() < 0.5 ? -1 : 1, sx = side * (L.w / 2 + 7 + Math.random() * 5);
  c.a = new Agent(p, walk ? sx : seat.x, walk ? 1.4 + Math.random() * 1.6 : seat.z);
  if (walk) c.a.go(route(c.a, [L.door, L.doorIn, [seat.x, seat.z]]), function () { sitDown(c); });
  else sitDown(c);
  LV.cust.push(c);
  return true;
}
function sitDown(c) { c.st = 'seat'; c.since = G.t; c.a.p.position.set(c.seat.x, 0.12, c.seat.z); c.a.x = c.seat.x; c.a.z = c.seat.z; c.a.p.rotation.y = c.seat.ry; setSit(c.a.p, true); }
function leave(c, walk) {
  var L = LV.L; c.seat.who = null; c.st = 'out';
  if (!walk) { rm(c.a.p); c.dead = true; return; }
  setSit(c.a.p, false);
  var ex = (Math.random() < 0.5 ? -1 : 1) * (L.w / 2 + 9);
  c.a.go(route(c.a, [L.doorIn, L.door, [L.door[0], 1.6], [ex, 1.6]]), function (a) { rm(a.p); c.dead = true; });
}
function spawnTake(plat) {
  var L = LV.L, sd = LV.nid++, p = makePerson(plat ? { seed: sd, kind: 'rider' } : SEG_LOOK.off(sd));
  W3.scene.add(p); var side = Math.random() < 0.5 ? -1 : 1, a = new Agent(p, side * (L.w / 2 + 8), 2.6);
  var spot = L.takeWait[LV.riders.length % L.takeWait.length];
  var r = { a: a, wait: 1.2 + Math.random() * 1.5, exitX: -side * (L.w / 2 + 9), plat: plat };
  a.go(route(a, [[spot[0], 1.9], spot])); LV.riders.push(r);
}
function staffPath(p, a, out) {
  var L = LV.L, st = stationOf(p), kitchen = p.role === 'cook' || p.role === 'dish';
  if (out) return kitchen ? [L.back] : [L.kitchenDoor, L.kitchenIn, L.back];
  return kitchen ? [st] : [L.kitchenIn, L.kitchenDoor, st];
}
function stationOf(p) {
  var L = LV.L, list = L.st[p.role === 'captain' || p.role === 'pt' ? 'floor' : p.role] || L.st.floor;
  var b = list[(p.id * 7) % list.length];
  /* 同一個工作位有幾個人：每人錯開少少，唔好疊埋 */
  return navFree([b[0] + (((p.id * 37) % 5) - 2) * 0.38, b[1] + (((p.id * 53) % 3) - 1) * 0.32]); /* 錯開之後唔可以企入櫃檯或者枱 */
}
function spawnStaff(p, mult) {
  var L = LV.L, fig = makePerson({ seed: p.id * 13 + 3, role: p.role, old: /伯|叔|德|祥/.test(p.name) });
  fig.userData.pick = { type: 'staff', id: p.id }; W3.scene.add(fig); W3.pickables.push(fig);
  var a = new Agent(fig, L.back[0], L.back[1]), ag = { a: a, role: p.role, st: 'in', p: p };
  a.go(route(a, staffPath(p, a, false)), function () { ag.st = 'work'; });
  LV.staff[p.id] = ag;
}
function faceStation(ag, dt) {
  var L = LV.L;
  if (ag.role === 'cook') faceTo(ag.a.p, 0, -1, dt);
  else if (ag.role === 'bar') faceTo(ag.a.p, -1, 0, dt);
  else if (ag.role === 'cashier') faceTo(ag.a.p, 0, 1, dt);
  else if (ag.role === 'dish') faceTo(ag.a.p, 0, 1, dt);
}
/* 參觀隔籬：換返對照店嘅人 */
function liveSwap() { if (LV.L) liveInit(LV.L); }
