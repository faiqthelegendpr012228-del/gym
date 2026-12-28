/* Stick-figure exercise animations, posed in 3D and drawn twice: from the side and from the front.
   World: x = the way the person faces in the side view (right), y = down, z = sideways (limb 1 is +z, nearer in the side view).
   Sagittal angles (t torso, h head, a upper arm, f forearm, l thigh, s shin, ft foot) are degrees from straight down:
   0 down, 90 forward, 180 up, -90 back. Capitals (T, H, A, F, L, S) tip the same segment out to the side: 90 = straight out.
   Optional hand targets h1/h2 ([x,y,z] from the hips) pose an arm by IK, e1/e2 point its elbow.
   Whole body: rot (tips forward/back), roll (tips sideways), tw (shoulders twist), up (shoulder shrug), dx dy dz (move). */
(function () {
  const L = { t: 44, n: 20, ua: 26, fa: 24, th: 34, sh: 32, ft: 11 };
  const FLOOR = 146, SHW = 11, HPW = 7, RAD = Math.PI / 180;
  const add = (p, q) => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
  const mul = (p, k) => [p[0] * k, p[1] * k, p[2] * k];
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const crs = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const len = p => Math.hypot(p[0], p[1], p[2]);
  const nrm = p => mul(p, 1 / (len(p) || 1));
  const P3 = q => [q[0], q[1], q[2] || 0];
  const dir = (th, ph, sd) => { const a = th * RAD, b = (ph || 0) * RAD; return [Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), sd * Math.sin(b)]; };
  const spin = (v, k, deg) => { const a = deg * RAD, c = Math.cos(a), s = Math.sin(a); return add(add(mul(v, c), mul(crs(k, v), s)), mul(k, dot(k, v) * (1 - c))); };
  const ANG = new Set(["t", "h", "T", "H", "a1", "f1", "l1", "s1", "a2", "f2", "l2", "s2", "A1", "F1", "L1", "S1", "A2", "F2", "L2", "S2", "ft1", "ft2", "rot", "roll", "tw", "yaw"]);
  const DEF = { t: 180, T: 0, a1: 0, f1: 0, l1: 0, s1: 0, A1: 0, F1: 0, L1: 0, S1: 0, k1: 1, rot: 0, roll: 0, tw: 0, yaw: 0, up: 0, dx: 0, dy: 0, dz: 0 };

  function fill(f) {
    const p = Object.assign({}, DEF, f);
    if (p.h == null) p.h = p.t;
    if (p.H == null) p.H = p.T;
    for (const k of ["a", "f", "l", "s", "k", "A", "F", "L", "S"]) if (f[k + "2"] == null) p[k + "2"] = p[k + "1"];
    if (p.ft1 == null) p.ft1 = p.s1 + 90;
    if (f.ft2 == null) p.ft2 = f.s2 != null ? p.s2 + 90 : p.ft1;
    for (const i of [1, 2]) if (p["h" + i]) { p["h" + i] = P3(p["h" + i]); if (p["e" + i]) p["e" + i] = P3(p["e" + i]); }
    if (p.h1 && !f.h2 && f.h2 !== null) { p.h2 = [p.h1[0], p.h1[1], -p.h1[2]]; if (p.e1 && !f.e2) p.e2 = [p.e1[0], p.e1[1], -p.e1[2]]; }
    return p;
  }

  // two-bone IK: shoulder S, target T, elbow pointed towards pole
  function ik(S, T, a, b, pole) {
    const d = sub(T, S); let D = len(d); const u = nrm(d);
    D = Math.min(a + b - 0.01, Math.max(Math.abs(a - b) + 0.01, D));
    const x = (a * a - b * b + D * D) / (2 * D), h = Math.sqrt(Math.max(0, a * a - x * x));
    let pv = sub(pole, mul(u, dot(pole, u))); if (len(pv) < 1e-3) pv = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    pv = nrm(sub(pv, mul(u, dot(pv, u))));
    return [add(add(S, mul(u, x)), mul(pv, h)), add(S, mul(u, D))];
  }

  function fk(p) {
    const J = { hip: [0, 0, 0] };
    const u = dir(p.t, p.T, 1);
    J.neck = mul(u, L.t);
    J.head = add(J.neck, mul(dir(p.h, p.H, 1), L.n));
    let lat = sub([0, 0, 1], mul(u, u[2])); if (len(lat) < 0.2) lat = [1, 0, 0];
    lat = nrm(lat); if (p.tw) lat = spin(lat, u, p.tw);
    const top = add(J.neck, mul(u, -3 + p.up));
    J.sh1 = add(top, mul(lat, SHW)); J.sh2 = add(top, mul(lat, -SHW));
    J.hp1 = [0, 0, HPW]; J.hp2 = [0, 0, -HPW];
    for (const i of [1, 2]) {
      const sd = i === 1 ? 1 : -1, k = p["k" + i];
      if (p["h" + i]) {
        const pole = p["e" + i] || [0, 1, sd * 0.7];
        [J["elbow" + i], J["hand" + i]] = ik(J["sh" + i], p["h" + i], L.ua * k, L.fa * k, pole);
      } else {
        J["elbow" + i] = add(J["sh" + i], mul(dir(p["a" + i], p["A" + i], sd), L.ua * k));
        J["hand" + i] = add(J["elbow" + i], mul(dir(p["f" + i], p["F" + i], sd), L.fa * k));
      }
      J["knee" + i] = add(J["hp" + i], mul(dir(p["l" + i], p["L" + i], sd), L.th));
      J["ankle" + i] = add(J["knee" + i], mul(dir(p["s" + i], p["S" + i], sd), L.sh));
      J["toe" + i] = add(J["ankle" + i], mul(dir(p["ft" + i], 0, sd), L.ft));
    }
    if (p.roll) { const r = p.roll * RAD, c = Math.cos(r), s = Math.sin(r); for (const k in J) { const [x, y, z] = J[k]; J[k] = [x, z * s + y * c, z * c - y * s]; } }
    if (p.rot) { const r = p.rot * RAD, c = Math.cos(r), s = Math.sin(r); for (const k in J) { const [x, y, z] = J[k]; J[k] = [x * c - y * s, x * s + y * c, z]; } }
    if (p.yaw) { const r = p.yaw * RAD, c = Math.cos(r), s = Math.sin(r); for (const k in J) { const [x, y, z] = J[k]; J[k] = [x * c - z * s, y, x * s + z * c]; } }
    return J;
  }

  function place(ex, p, J) {
    let ox, oy;
    if (ex.anc === "floor") {
      let low = -1e9; for (const k in J) if (k !== "head") low = Math.max(low, J[k][1]);
      low = Math.max(low, J.head[1] + 8);
      ox = ex.at[0]; oy = FLOOR - low;
    } else { const a = J[ex.anc]; ox = ex.at[0] - a[0]; oy = ex.at[1] - a[1]; }
    const o = [ox + p.dx, oy + p.dy, p.dz];
    const out = {}; for (const k in J) out[k] = add(J[k], o);
    return out;
  }

  function ballPos(f, J) {
    if (f.ball) return P3(f.ball);
    if (f.ballJ) { const [j, o] = f.ballJ; return add(J[j], P3(o || [0, 0, 0])); }
    return null;
  }

  /* ---------- cameras ---------- */
  const VIEWS = { side: { az: 0, el: 0 }, front: { az: 72, el: 15 } };
  const camera = v => { const a = v.az * RAD, b = v.el * RAD; return Object.assign({}, v, { ca: Math.cos(a), sa: Math.sin(a), cb: Math.cos(b), sb: Math.sin(b) }); };
  for (const k in VIEWS) VIEWS[k] = camera(VIEWS[k]);
  function pj(P, V) {
    const x = P[0] - 110, y = P[1], z = P[2];
    const dep = x * V.sa + z * V.ca;
    return [x * V.ca - z * V.sa + 110, y * V.cb + dep * V.sb, dep * V.cb - y * V.sb];
  }
  const axis = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };

  /* ---------- svg helpers ---------- */
  const F = n => n.toFixed(1);
  const ln = (a, b, w, c, o) => (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.4)
    ? `<circle cx="${F(a[0])}" cy="${F(a[1])}" r="${w / 2}" fill="${c}"${o ? ` opacity="${o}"` : ""}/>`
    : `<line x1="${F(a[0])}" y1="${F(a[1])}" x2="${F(b[0])}" y2="${F(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${o ? ` opacity="${o}"` : ""}/>`;
  const circ = (p, r, fillc, stroke, w) => `<circle cx="${F(p[0])}" cy="${F(p[1])}" r="${r}" fill="${fillc}"${stroke ? ` stroke="${stroke}" stroke-width="${w || 2}"` : ""}/>`;
  function hull(pts) {
    const P = pts.map(p => [p[0], p[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (P.length < 3) return P;
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], P[i]) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  const poly = (pts, fillc, extra) => `<polygon points="${pts.map(p => F(p[0]) + "," + F(p[1])).join(" ")}" fill="${fillc}" stroke-linejoin="round"${extra || ""}/>`;
  const avgz = pts => pts.reduce((s, p) => s + p[2], 0) / pts.length;
  const INK = "var(--ink)", FAR = "var(--mute)", PROP = "var(--bar)", RED = "var(--red)";
  const BACK = new Set(["rect", "line", "cable", "zbar"]);

  function box(x0, x1, y0, y1, z0, z1, V) { const q = []; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) q.push(pj([x, y, z], V)); return q; }
  function disk(c, r, V, ax1, ax2) { const q = []; for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * Math.PI; q.push(pj(add(c, add(mul(ax1, r * Math.cos(a)), mul(ax2, r * Math.sin(a)))), V)); } return q; }
  const mid = (a, b) => mul(add(a, b), 0.5);

  // each prop becomes one or more {z, s} items; z is the depth used to sort
  function propItems(pr, J, ball, V, side) {
    const out = [], put = (z, s) => out.push({ z, s });
    const front = !side;
    switch (pr.k) {
      case "rect": {
        const zw = pr.zw == null ? 12 : pr.zw, zc = pr.z || 0, q = box(pr.x, pr.x + pr.w, pr.y, pr.y + pr.h, zc - zw, zc + zw, V);
        put(avgz(q), poly(hull(q), pr.c || PROP, pr.o ? ` opacity="${pr.o}"` : "")); break;
      }
      case "rectJ": {
        const b = J[pr.j], zw = pr.zw == null ? 12 : pr.zw, q = box(b[0] + pr.x, b[0] + pr.x + pr.w, b[1] + pr.y, b[1] + pr.y + pr.h, -zw, zw, V);
        put(avgz(q), poly(hull(q), PROP)); break;
      }
      case "line": {
        const [x1, y1, x2, y2] = pr.p, zc = pr.z || 0, zw = pr.zw || 0, w = pr.w || 5;
        if (pr.wall) {
          if (side) { const a = pj([x1, y1, 0], V), b = pj([x2, y2, 0], V); put(-1e4, ln(a, b, w, PROP)); }
          else { const q = [[x1, y1, -60], [x1, y1, 60], [x2, y2, 60], [x2, y2, -60]].map(p => pj(p, V)); put(avgz(q), poly(hull(q), PROP, ` fill-opacity="0.16" stroke="${PROP}" stroke-opacity="0.5" stroke-width="2"`)); }
          break;
        }
        if (!zw) { const a = pj([x1, y1, zc], V), b = pj([x2, y2, zc], V); put((a[2] + b[2]) / 2, ln(a, b, w, pr.c || PROP)); break; }
        const q = [[x1, y1, zc - zw], [x1, y1, zc + zw], [x2, y2, zc + zw], [x2, y2, zc - zw]].map(p => pj(p, V));
        const hq = hull(q);
        put(avgz(q), hq.length >= 3 ? poly(hq, pr.c || PROP, ` stroke="${pr.c || PROP}" stroke-width="${w}"`) : ln(q[0], q[2], w, pr.c || PROP)); break;
      }
      case "zbar": { // a bar running sideways (pull-up bar, hand rail)
        const zw = pr.zw || 40, zc = pr.z || 0, a = pj([pr.x, pr.y, zc - zw], V), b = pj([pr.x, pr.y, zc + zw], V);
        put((a[2] + b[2]) / 2, side ? circ(a, 4, pr.c || PROP) : ln(a, b, pr.w || 4, pr.c || PROP)); break;
      }
      case "plate": {
        let c;
        if (pr.j === "hand1" || pr.j === "hand2") c = mid(J.hand1, J.hand2); else c = [J[pr.j][0], J[pr.j][1], 0];
        c = add(c, P3(pr.off || [0, 0]));
        if (pr.single) { const p = pj(c, V); put(p[2] + 2, circ(p, pr.r, RED) + circ(p, Math.max(2, pr.r * 0.3), "var(--bg)")); break; }
        const half = pr.bar || (pr.r < 10 ? 24 : 50), at = pr.r < 10 ? half - 4 : 42;
        const a = pj(add(c, [0, 0, -half]), V), b = pj(add(c, [0, 0, half]), V);
        put((a[2] + b[2]) / 2 + 1, ln(a, b, 3, INK));
        for (const s of [-1, 1]) {
          const pc = add(c, [0, 0, s * at]), q = disk(pc, pr.r, V, axis.x, axis.y), hq = disk(pc, Math.max(2, pr.r * 0.3), V, axis.x, axis.y);
          put(avgz(q) + 1.5, poly(q, RED) + poly(hq, "var(--bg)"));
        }
        break;
      }
      case "db": {
        let pts = (pr.j || ["hand1"]).map(j => J[j]);
        if (pr.mid) pts = [mid(J.hand1, J.hand2)];
        const ax = axis[pr.ax || (pr.v ? "y" : "x")];
        for (const c0 of pts) {
          const c = add(c0, P3(pr.off || [0, 0, 0])), a = pj(add(c, mul(ax, -7)), V), b = pj(add(c, mul(ax, 7)), V);
          put((a[2] + b[2]) / 2 + 3, ln(a, b, 3, INK) + circ(a, 4, RED) + circ(b, 4, RED));
        }
        break;
      }
      case "bar": { const a = pj(J[pr.a], V), b = pj(J[pr.b], V); put((a[2] + b[2]) / 2 + 2, ln(a, b, 3, INK)); break; }
      case "cable": {
        const from = pr.mid ? mid(J.hand1, J.hand2) : J[pr.j || "hand1"], a = pj(from, V), b = pj(P3(pr.to), V);
        put(side ? -1e4 : Math.min(a[2], b[2]), ln(a, b, 1.5, FAR) + circ(b, 4, PROP)); break;
      }
      case "pad": {
        const b = J[pr.j], o = P3(pr.off || [0, 0, 0]), zc = pr.zj ? b[2] + (pr.zo || 0) : (pr.zc || 0), zw = pr.zw == null ? 14 : pr.zw;
        const c = [b[0] + o[0], b[1] + o[1], zc], ax = axis[pr.ax || "z"];
        const a = pj(add(c, mul(ax, -zw)), V), e = pj(add(c, mul(ax, zw)), V);
        put(side ? 1e4 : (a[2] + e[2]) / 2 + 2, ln(a, e, 2 * (pr.r || 5), PROP)); break;
      }
      case "plat": {
        const b = J[pr.j], c = [b[0], b[1], 0], d = [Math.sin(pr.ang * RAD), Math.cos(pr.ang * RAD), 0], zw = pr.zw || 16;
        const p1 = add(c, mul(d, pr.f || 16)), p2 = add(c, mul(d, -(pr.b || 6)));
        const q = [add(p1, [0, 0, -zw]), add(p1, [0, 0, zw]), add(p2, [0, 0, zw]), add(p2, [0, 0, -zw])].map(p => pj(p, V)), hq = hull(q);
        put(side ? 1e4 : avgz(q) - 3, hq.length >= 3 ? poly(hq, PROP, ` stroke="${PROP}" stroke-width="5"`) : ln(q[0], q[2], 5, PROP)); break;
      }
      case "roller": { if (ball) { const a = pj(add(ball, [0, 0, -(pr.zw || 18)]), V), b = pj(add(ball, [0, 0, pr.zw || 18]), V); put((a[2] + b[2]) / 2 + 2, ln(a, b, 2 * (pr.r || 10), PROP) + (side ? circ(a, (pr.r || 10) * 0.45, "var(--bg)") : "")); } break; }
      case "zwall": { const q = [[pr.x0, pr.y0, pr.z], [pr.x1, pr.y0, pr.z], [pr.x1, pr.y1, pr.z], [pr.x0, pr.y1, pr.z]].map(p => pj(p, V)); out.push({ z: -2e4, s: poly(hull(q), PROP, ` fill-opacity="${side ? 0.09 : 0.16}" stroke="${PROP}" stroke-opacity="0.45" stroke-width="2"`) }); return out; }
      case "ball": { if (ball) { const p = pj(ball, V); put(p[2] + 2, circ(p, pr.r || 6, "var(--bg)", INK, 2)); } break; }
      case "handle": { for (const j of (pr.j || ["hand1"])) { const p = pj(J[j], V); put(p[2] + 2, circ(p, 4, PROP)); } break; }
    }
    if (!side && (pr.back || (pr.k === "line" && pr.zw && !pr.wall && pr.back !== false))) for (const it of out) it.z = -1e4;
    if (side) for (const it of out) if (BACK.has(pr.k) && it.z > -1e3 && it.z < 1e3) it.z = -1e4; else if (!BACK.has(pr.k) && it.z < 1e3 && it.z > -1e3) it.z = 1e4;
    return out;
  }

  const SEGS = [["hp1", "knee1", 7, 1], ["knee1", "ankle1", 7, 1], ["ankle1", "toe1", 5, 1], ["hp2", "knee2", 7, 2], ["knee2", "ankle2", 7, 2], ["ankle2", "toe2", 5, 2],
    ["sh1", "elbow1", 6, 1, "k1"], ["elbow1", "hand1", 6, 1, "k1"], ["sh2", "elbow2", 6, 2, "k2"], ["elbow2", "hand2", 6, 2, "k2"],
    ["hip", "neck", 9, 0], ["hp1", "hp2", 8, 0], ["sh1", "sh2", 7, 0]];

  function figureItems(J, p, V, side) {
    const Q = {}; for (const k in J) Q[k] = pj(J[k], V);
    const out = [];
    for (const [a, b, w, s, kk] of SEGS) {
      if (kk && p[kk] <= 0.05) continue;
      const z = (Q[a][2] + Q[b][2]) / 2 + (s === 0 ? 0.5 : 0);
      out.push({ z: side ? (s === 2 ? -100 : s === 0 ? 0 : 100) + z * 0.01 : z, s: ln(Q[a], Q[b], w, s === 2 ? FAR : INK) });
    }
    out.push({ z: side ? 50 : Q.head[2] + 1, s: circ(Q.head, 9, INK) });
    return out;
  }

  const lerp = (a, b, t) => a + (b - a) * t;
  const lerpA = (a, b, t) => a + ((((b - a) % 360) + 540) % 360 - 180) * t;
  const ease = t => t * t * (3 - 2 * t);

  function frameAt(ex, time) {
    const Fr = ex._f, n = Fr.length, seg = ex.d || 1.1, hold = ex.hold == null ? 0.3 : ex.hold, step = seg + hold;
    let i, t;
    if (ex.mode === "loop") {
      const total = n * step, u = time % total; i = Math.floor(u / step); t = Math.max(0, (u - i * step - hold) / seg);
      if (i === n - 1) return mix(ex, i, i, 0);
      return mix(ex, i, i + 1, ease(Math.min(1, t)));
    }
    const total = 2 * (n - 1) * step, u = time % total; const k = Math.floor(u / step); t = ease(Math.min(1, Math.max(0, (u - k * step - hold) / seg)));
    if (k < n - 1) return mix(ex, k, k + 1, t);
    const kk = k - (n - 1); return mix(ex, n - 1 - kk, n - 2 - kk, t);
  }

  function mix(ex, i, j, t) {
    const A = ex._f[i], B = ex._f[j], p = {};
    for (const k in A) {
      const a = A[k], b = B[k];
      if (Array.isArray(a)) p[k] = Array.isArray(b) ? a.map((v, n) => lerp(v, b[n], t)) : a;
      else p[k] = ANG.has(k) && ex.wrap !== false ? lerpA(a, b, t) : lerp(a, b, t);
    }
    const J = place(ex, p, fk(p));
    const ba = ex._B[i], bb = ex._B[j];
    const ball = ba && bb ? ba.map((v, n) => lerp(v, bb[n], t)) : (ba || bb);
    return { p, J, ball };
  }

  function prep(ex) {
    if (ex._f) return ex;
    ex._f = ex.f.map(fill);
    const Js = ex._f.map(p => place(ex, p, fk(p)));
    ex._B = ex.f.map((f, i) => ballPos(f, Js[i]));
    // fit the front view: frame the figure (and nearby props) in a 220 x 200 box
    ex._V = ex.fv ? camera(Object.assign({}, VIEWS.front, ex.fv)) : VIEWS.front;
    const V = ex._V; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, fx0 = 1e9, fx1 = -1e9;
    const grow = q => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); };
    Js.forEach((J, i) => { for (const k in J) { grow(pj(J[k], V)); fx0 = Math.min(fx0, J[k][0]); fx1 = Math.max(fx1, J[k][0]); } if (ex._B[i]) grow(pj(ex._B[i], V)); });
    for (const pr of ex.props || []) {
      if (pr.k === "rect" && !pr.nofit) for (const q of box(pr.x, pr.x + pr.w, pr.y, pr.y + pr.h, -(pr.zw == null ? 12 : pr.zw), pr.zw == null ? 12 : pr.zw, V)) grow(q);
      if (pr.k === "cable" && !pr.nofit) grow(pj(P3(pr.to), V));
    }
    if (!ex.noFloor) { grow(pj([fx0, 150, 0], V)); grow(pj([fx1, 150, 0], V)); }
    let w = Math.max(220, x1 - x0 + 36), h = Math.max(200, y1 - y0 + 36);
    if (w / h > 1.1) h = w / 1.1; else w = h * 1.1;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    ex._vb = `${F(cx - w / 2)} ${F(cy - h / 2)} ${F(w)} ${F(h)}`;
    ex._fl = [fx0 - 30, fx1 + 30];
    return ex;
  }

  function panel(ex, st, view) {
    const V = view === "side" ? VIEWS.side : ex._V, side = view === "side", { p, J, ball } = st;
    let s = "";
    if (!ex.noFloor) {
      if (side) s += ln([8, 150], [212, 150], 2, "var(--line)");
      else { const [a, b] = ex._fl, q = [[a, 150, -55], [b, 150, -55], [b, 150, 55], [a, 150, 55]].map(q => pj(q, V)); s += poly(q, "var(--line)", ' opacity="0.55"'); }
    }
    let items = figureItems(J, p, V, side);
    for (const pr of ex.props || []) items = items.concat(propItems(pr, J, ball, V, side));
    items.sort((a, b) => a.z - b.z);
    return s + items.map(i => i.s).join("");
  }

  function compose(ex, st) {
    const lab = (x, t) => `<text x="${x}" y="11" text-anchor="middle" font-size="11" font-family="system-ui,sans-serif" fill="var(--mute)">${t}</text>`;
    return lab(110, "Side") + lab(334, "Front") + `<line x1="222" y1="4" x2="222" y2="210" stroke="var(--line)" stroke-width="1"/>` +
      `<svg x="0" y="14" width="220" height="200" viewBox="0 -40 220 200">${panel(ex, st, "side")}</svg>` +
      `<svg x="224" y="14" width="220" height="200" viewBox="${ex._vb}">${panel(ex, st, "front")}</svg>`;
  }
  function setup(svg) {
    if (svg.dataset.v3) return;
    svg.dataset.v3 = 1; svg.setAttribute("viewBox", "0 0 444 214");
    svg.style.maxWidth = "100%"; svg.style.aspectRatio = "444/214";
  }
  function draw(svg, key, time) { const ex = prep(EX[key]); setup(svg); svg.innerHTML = compose(ex, frameAt(ex, time)); }

  /* ---------------- the exercises ---------------- */
  // a flat bench: padded top and four thin legs
  const BENCH = (x, y, w) => [{ k: "rect", x, y, w, h: 6, zw: 12 }, ...[x + 6, x + w - 10].flatMap(lx => [-8, 8].map(z => ({ k: "rect", x: lx, y: y + 6, w: 4, h: 150 - y - 6, z, zw: 2 })))];
  // a seat with a back pad (x = front edge of the back pad)
  const SEAT = (x, y, w, top) => [{ k: "line", p: [x, y, x, top], w: 5, zw: 12 }, ...BENCH(x - 6, y, w)];
  // goalkeeper / defender ready stance
  const SET = { t: 162, l1: 42, s1: -22, L1: 14, S1: -4, a1: 40, f1: 95, A1: 28, F1: 8 };
  const st = o => Object.assign({}, SET, o);
  const EX = {
    squat: { anc: "ankle1", at: [100, 146], f: [{ a1: -30, f1: 160, A1: 40, L1: 8 }, { t: 140, a1: -70, f1: 120, A1: 40, l1: 75, s1: -25, L1: 18 }], props: [{ k: "plate", j: "hand1", r: 16 }],
      c: "Bar on your upper back. Sit down between your heels, chest up, knees follow your toes, then drive up." },
    deadlift: { anc: "ankle1", at: [100, 146], f: [{ t: 145, l1: 80, s1: -25, A1: 4, L1: 6 }, { A1: 4, L1: 6 }], props: [{ k: "plate", j: "hand1", r: 22 }],
      c: "Bar over the middle of your foot, back flat. Push the floor away and stand tall with the bar close to your legs." },
    rdl: { anc: "ankle1", at: [100, 146], f: [{ A1: 4, L1: 6 }, { t: 120, a1: -20, f1: -20, A1: 4, l1: 30, s1: -8, L1: 6 }], props: [{ k: "plate", j: "hand1", r: 15 }],
      c: "Soft knees. Push your hips back and slide the bar down your thighs until you feel your hamstrings stretch. Back stays flat." },
    bench: { anc: "hip", at: [140, 98], f: [{ t: -90, a1: 172, f1: 176, A1: 14, F1: 6, l1: 60, L1: 20 }, { t: -90, a1: 80, f1: 180, A1: 52, F1: 4, l1: 60, L1: 20 }], props: [...BENCH(66, 104, 84), { k: "plate", j: "hand1", r: 15 }],
      c: "Shoulder blades squeezed, feet flat. Lower the bar to your lower chest, then press up and slightly back." },
    incline: { anc: "hip", at: [125, 112], f: [{ t: -145, a1: 178, f1: 178, A1: 12, l1: 90, L1: 18 }, { t: -145, a1: 70, f1: 175, A1: 60, l1: 90, L1: 18 }],
      props: [{ k: "line", p: [126, 120, 92, 72], w: 6, zw: 12 }, ...BENCH(108, 117, 34), { k: "db", j: ["hand1", "hand2"], ax: "z" }],
      c: "Bench at about 30 degrees. Lower the dumbbells to the sides of your upper chest, then press them up over your shoulders." },
    press_db: { anc: "hip", at: [110, 112], f: [{ l1: 90, L1: 14, a1: 180, A1: 100, f1: 180 }, { l1: 90, L1: 14, a1: 180, A1: 14, f1: 180, F1: -6 }], props: [...SEAT(103, 116, 34, 64), { k: "db", j: ["hand1", "hand2"], ax: "z" }],
      c: "Sit tall with your back on the pad. Press the dumbbells from shoulder height to straight overhead. Don't arch your lower back." },
    press_m: { anc: "hip", at: [110, 112], f: [{ l1: 90, L1: 14, a1: 180, A1: 100, f1: 180 }, { l1: 90, L1: 14, a1: 180, A1: 14, f1: 180, F1: -6 }], props: [...SEAT(103, 116, 34, 64), { k: "handle", j: ["hand1", "hand2"] }],
      c: "Set the seat so the handles start at shoulder height. Press up until your arms are straight, lower slowly." },
    lat_raise: { anc: "ankle1", at: [100, 146], f: [{ A1: 8, F1: 10, L1: 5 }, { A1: 84, F1: 88, L1: 5 }], props: [{ k: "db", j: ["hand1", "hand2"], ax: "x" }],
      c: "Slight bend in your elbows. Raise the dumbbells out to the sides up to shoulder height, lower slowly. No swinging." },
    rear_delt: { anc: "ankle1", at: [96, 146], f: [{ t: 112, h: 120, l1: 25, s1: -10, L1: 6, A1: 6, F1: 6 }, { t: 112, h: 120, l1: 25, s1: -10, L1: 6, A1: 80, F1: 84 }], props: [{ k: "db", j: ["hand1", "hand2"], ax: "x" }],
      c: "Bend forward at the hips with a flat back. Raise the dumbbells out to the sides, squeezing your upper back. Light weight." },
    ez_curl: { anc: "ankle1", at: [100, 146], f: [{ a1: 5, f1: 5, L1: 5 }, { a1: 10, f1: 150, L1: 5 }], props: [{ k: "plate", j: "hand1", r: 8 }],
      c: "Elbows pinned at your sides. Curl the bar up, squeeze, lower slowly. Don't swing your body." },
    hammer: { anc: "ankle1", at: [100, 146], f: [{ a1: 5, f1: 5, A1: 6, L1: 5 }, { a1: 10, f1: 150, A1: 6, L1: 5 }], props: [{ k: "db", j: ["hand1", "hand2"], v: true }],
      c: "Palms facing each other. Elbows at your sides, curl up and lower slowly." },
    incline_curl: { anc: "hip", at: [118, 112], f: [{ t: -155, l1: 90, L1: 14, a1: 0, f1: 0, A1: 8 }, { t: -155, l1: 90, L1: 14, a1: 0, f1: 140, A1: 8 }],
      props: [{ k: "line", p: [118, 120, 94, 66], w: 6, zw: 12 }, ...BENCH(100, 117, 36), { k: "db", j: ["hand1", "hand2"], v: true }],
      c: "Lean back on an incline bench, arms hanging straight down. Curl up without moving your elbows forward." },
    single_db_curl: { anc:"ankle1",at:[100,146],d:1.3,f:[{a1:4,f1:4,A1:5,L1:5,a2:0,f2:0},{a1:4,f1:151,A1:5,L1:5,a2:0,f2:0}],props:[{k:"db",j:["hand1"],ax:"z"}],
      c:"Stand tall, palm facing up, and curl one dumbbell with your elbow still. Lower slowly and repeat with the other arm." },
    concentration: { anc:"hip",at:[100,112],d:1.3,f:[{t:145,l1:90,L1:35,l2:90,L2:32,s1:0,s2:0,A1:13,a1:4,f1:5,A2:16,a2:5,f2:35},{t:145,l1:90,L1:35,l2:90,L2:32,s1:0,s2:0,A1:13,a1:4,f1:145,A2:16,a2:5,f2:35}],props:[...BENCH(79,117,38),{k:"db",j:["hand1"],ax:"z"}],
      c:"Sit with feet apart. Brace the back of the working upper arm against the inner thigh; curl without swinging, then lower slowly." },
    single_hammer: { anc:"ankle1",at:[100,146],d:1.3,f:[{a1:4,f1:4,A1:6,L1:5,a2:0,f2:0},{a1:4,f1:150,A1:6,L1:5,a2:0,f2:0}],props:[{k:"db",j:["hand1"],v:true}],
      c:"Hold the dumbbell with your thumb facing up and palm towards your body. Keep the upper arm still; curl and lower under control." },
    single_incline: { anc:"hip",at:[118,112],d:1.3,f:[{t:-155,l1:90,L1:14,a1:0,f1:0,A1:8,a2:0,f2:0},{t:-155,l1:90,L1:14,a1:0,f1:140,A1:8,a2:0,f2:0}],props:[{k:"line",p:[118,120,94,66],w:6,zw:12},...BENCH(100,117,36),{k:"db",j:["hand1"],ax:"z"}],
      c:"Lean back against the incline bench. Keep the working upper arm hanging naturally; bend the elbow and lower gently." },
    pushdown: { anc: "ankle1", at: [100, 146], f: [{ t: 172, a1: 5, f1: 120, F1: -12, L1: 5 }, { t: 172, a1: 5, f1: 2, F1: -4, L1: 5 }], props: [{ k: "cable", mid: true, to: [126, -14] }, { k: "handle", j: ["hand1", "hand2"] }],
      c: "Elbows tucked at your sides. Push down until your arms are straight, then let it come up to about 90 degrees." },
    oh_ext: { anc: "ankle1", at: [100, 146], f: [{ a1: 170, f1: -15, F1: -18, L1: 5 }, { a1: 172, f1: 176, F1: -16, L1: 5 }], props: [{ k: "db", mid: true, v: true }],
      c: "Elbows pointing up and close to your head. Lower the weight behind your head, then straighten your arms." },
    dips: { anc: "hand1", at: [112, 92], f: [{ t: 172, a1: 2, f1: 2, l1: 5, s1: -50 }, { t: 160, a1: -80, f1: 0, l1: 15, s1: -60 }],
      props: [{ k: "line", p: [92, 94, 132, 94], w: 5, z: 13 }, { k: "line", p: [92, 94, 132, 94], w: 5, z: -13 }, { k: "line", p: [126, 94, 126, 150], w: 4, z: 13 }, { k: "line", p: [126, 94, 126, 150], w: 4, z: -13 }],
      c: "Lower until your upper arms are about level with the floor, chest slightly forward, then push back up." },
    fly: { anc: "ankle1", at: [100, 146], f: [{ L1: 8, a1: 90, A1: 72, f1: 90, F1: 82 }, { L1: 8, a1: 90, A1: 24, f1: 90, F1: -38 }],
      props: [{ k: "cable", j: "hand1", to: [94, 16, 78] }, { k: "cable", j: "hand2", to: [94, 16, -78] }, { k: "handle", j: ["hand1", "hand2"] }],
      c: "Slight bend in your elbows. Bring your hands together in front of your chest like hugging a big tree, then open slowly." },
    pulldown: { anc: "hip", at: [100, 112], f: [{ t: 178, l1: 90, L1: 12, a1: 180, A1: 22, f1: 180, F1: 16 }, { t: 170, l1: 90, L1: 12, a1: 180, A1: 128, f1: 180, F1: -4 }],
      props: [...BENCH(84, 116, 30), { k: "rectJ", j: "knee1", x: -10, y: -12, w: 14, h: 6, zw: 14 }, { k: "cable", mid: true, to: [100, -36] }, { k: "bar", a: "hand1", b: "hand2" }],
      c: "Chest up, lean back slightly. Pull the bar to your upper chest, elbows down and back. Control it up." },
    pullup: { anc: "hand1", at: [110, -8], f: [{ A1: 160, F1: 166, l1: 8, s1: -30 }, { A1: 44, F1: 178, l1: 10, s1: -40 }], props: [{ k: "zbar", x: 110, y: -8, zw: 46 }],
      c: "Hang with straight arms. Pull your chest up until your chin is over the bar, lower all the way down." },
    knee_raise: { anc: "hand1", at: [112, -6], f: [{ a1: 180, A1: 16, f1: 180, F1: 10 }, { a1: 180, A1: 16, f1: 180, F1: 10, l1: 100, s1: 5 }], props: [{ k: "zbar", x: 112, y: -6, zw: 46 }],
      c: "Hang still, no swinging. Lift your knees up to hip height or higher, lower slowly." },
    row: { anc: "ankle1", at: [96, 146], f: [{ t: 130, l1: 25, s1: -10, L1: 6, a1: 0, f1: 0, A1: 6 }, { t: 130, l1: 25, s1: -10, L1: 6, a1: -115, f1: 0, A1: 22 }], props: [{ k: "plate", j: "hand1", r: 14 }],
      c: "Hinge forward with a flat back. Pull the bar to your belly button, squeeze your shoulder blades, lower with control." },
    cable_row: { anc: "hip", at: [70, 126], f: [{ t: 158, l1: 80, s1: 70, L1: 8, a1: 95, f1: 95, F1: -10 }, { t: 178, l1: 80, s1: 70, L1: 8, a1: -40, f1: 88, F1: -10 }],
      props: [...BENCH(52, 130, 36), { k: "rect", x: 142, y: 128, w: 5, h: 22, zw: 14 }, { k: "cable", mid: true, to: [176, 134] }, { k: "handle", j: ["hand1", "hand2"] }],
      c: "Sit tall. Pull the handle to your belly, elbows close and back, then reach forward slowly." },
    db_row: { anc: "floor", at: [86], f: [{ t: 100, l1: 10, l2: -12, a1: 0, f1: 0, a2: 0, f2: 0, L1: 6 }, { t: 100, l1: 10, l2: -12, a1: -130, f1: 0, a2: 0, f2: 0, L1: 6 }],
      props: [...BENCH(118, 140, 50).map(r => Object.assign({}, r, { z: (r.z || 0) - 10 })), { k: "db", v: true }],
      c: "Free hand on the bench, back flat. Pull the dumbbell up to your hip, elbow close to your side, lower slowly." },
    leg_press: { anc: "hip", at: [92, 120], f: [{ t: -135, h: -150, a1: 10, f1: 60, l1: 175, s1: 85, L1: 10, S1: -4 }, { t: -135, h: -150, a1: 10, f1: 60, l1: 135, s1: 135, L1: 14, S1: -4 }],
      props: [{ k: "line", p: [100, 128, 58, 86], w: 6, zw: 14 }, { k: "rect", x: 86, y: 128, w: 6, h: 22, zw: 6 }, { k: "plat", j: "ankle1", ang: 225, f: 18, b: 6, zw: 20 }],
      c: "Feet flat, shoulder-width. Lower until your knees are near your chest without your lower back lifting, then push. Don't lock your knees." },
    leg_curl: { anc: "hip", at: [120, 98], f: [{ t: -90, a1: -30, f1: -10, A1: 30, l1: 90, s1: 90 }, { t: -90, a1: -30, f1: -10, A1: 30, l1: 90, s1: 175 }],
      props: [...BENCH(56, 103, 116), { k: "pad", j: "ankle1", r: 5, off: [2, 0] }],
      c: "Hips pressed into the pad. Curl your heels towards your bum, lower slowly." },
    leg_ext: { anc: "hip", at: [100, 110], f: [{ l1: 90, s1: 5, a1: 10, f1: 30, A1: 14 }, { l1: 90, s1: 85, a1: 10, f1: 30, A1: 14 }],
      props: [...SEAT(92, 114, 52, 64), { k: "pad", j: "ankle1", r: 5, off: [4, 2] }],
      c: "Pad on your lower shins. Straighten your legs, squeeze your thighs for a second, lower slowly." },
    seated_curl: { anc: "hip", at: [100, 110], f: [{ l1: 90, s1: 80, a1: 10, f1: 30, A1: 14 }, { l1: 90, s1: -15, a1: 10, f1: 30, A1: 14 }],
      props: [...SEAT(92, 114, 52, 64), { k: "pad", j: "ankle1", r: 5, off: [0, -6] }],
      c: "Pad just above your heels. Pull your heels down and under, lower slowly." },
    calf: { anc: "toe1", at: [112, 146], f: [{ ft1: 90, A1: 6 }, { ft1: 45, A1: 6 }],
      c: "Rise up onto your toes as high as you can, pause, lower your heels slowly." },
    seated_calf: { anc: "toe1", at: [146, 146], f: [{ l1: 90, ft1: 90, a1: 30, f1: 60, L1: 6 }, { l1: 90, ft1: 45, a1: 30, f1: 60, L1: 6 }],
      props: [{ k: "rectJ", j: "hip", x: -16, y: 4, w: 36, h: 6, zw: 14 }, { k: "rectJ", j: "knee1", x: -10, y: -10, w: 16, h: 6, zw: 14 }],
      c: "Pad on your knees. Push up onto your toes, pause, lower your heels slowly." },
    crunch: { anc: "knee1", at: [110, 146], f: [{ t: 175, a1: 150, f1: -150, F1: -30, l1: 0, s1: -90, L1: 8 }, { t: 105, a1: 65, f1: 175, F1: -30, l1: 0, s1: -90, L1: 8 }],
      props: [{ k: "cable", mid: true, to: [80, -14] }],
      c: "Kneel, rope by your head. Curl your chest down towards your knees using your abs, not your arms." },
    hip_thrust: { anc: "neck", at: [70, 110], f: [{ t: -130, l1: 125, s1: 30, L1: 14, a1: -40, A1: 40 }, { t: -92, l1: 80, s1: 0, L1: 14, a1: -40, A1: 40 }],
      props: [{ k: "rect", x: 30, y: 113, w: 44, h: 7, zw: 20 }, { k: "rect", x: 36, y: 120, w: 5, h: 30, zw: 16 }, { k: "rect", x: 64, y: 120, w: 5, h: 30, zw: 16 }, { k: "plate", j: "hip", r: 13, off: [0, -14] }],
      c: "Upper back on the bench. Drive your hips up until your body is flat from shoulders to knees, squeeze your glutes." },
    bulgarian: { anc: "ankle1", at: [120, 146], f: [{ t: 175, l1: 15, s1: -5, l2: -40, s2: -80, A1: 6 }, { t: 165, l1: 75, s1: -20, l2: -35, s2: -140, A1: 6 }],
      props: [{ k: "rect", x: 34, y: 117, w: 36, h: 6, zw: 12 }, { k: "rect", x: 40, y: 123, w: 5, h: 27, zw: 10 }, { k: "db", j: ["hand1", "hand2"], v: true }],
      c: "Back foot on the bench. Drop your back knee straight down, front knee over your foot, push up through your front heel." },
    pogo: { anc: "toe1", at: [112, 146], f: [{ a1: -15, f1: 60, A1: 10, ft1: 60 }, { dy: -14, a1: -15, f1: 60, A1: 10, ft1: 40 }], d: 0.22, hold: 0.05,
      c: "Small, quick bounces off the balls of your feet. Stiff ankles, barely bend your knees, spend as little time on the ground as possible." },
    box: { wrap: false, anc: "ankle1", at: [56, 146], mode: "loop", d: 0.5, hold: 0.25, f: [{}, { t: 135, a1: -60, f1: -50, l1: 60, s1: -30 }, { dx: 45, dy: -44, t: 165, a1: 150, f1: 160, l1: 95, s1: -10 }, { dx: 92, dy: -40, t: 150, a1: 60, f1: 80, l1: 45, s1: -20 }, { dx: 92, dy: -40 }],
      props: [{ k: "rect", x: 130, y: 107, w: 54, h: 43, zw: 22 }],
      c: "Swing your arms, jump up and land softly on the box in a half squat. Stand up, then step down. Never jump down." },
    sq_jump: { wrap: false, anc: "ankle1", at: [100, 146], mode: "loop", d: 0.45, hold: 0.3, f: [{ L1: 6 }, { t: 135, a1: -60, f1: -50, l1: 60, s1: -30, L1: 10 }, { dy: -42, t: 178, a1: 160, f1: 170, A1: 10, l1: 4, s1: -4, L1: 6 }, { t: 145, a1: 40, f1: 60, A1: 10, l1: 45, s1: -22, L1: 10 }, { t: 145, a1: 40, f1: 60, A1: 10, l1: 45, s1: -22, L1: 10 }, { L1: 6 }],
      c: "Dip into a quarter squat and swing your arms back, then jump straight up as high as you can. Land softly in a half squat and freeze for 2 seconds before the next rep." },
    bound: { anc: "floor", at: [110], mode: "pp", d: 0.5, f: [{ roll: -10, t: 165, l1: 40, s1: -20, L1: 44, S1: -14, l2: 10, L2: 4, a1: 30, A1: 40, f1: 40, F1: 30, a2: -30, A2: 10 }, { dz: 40, dy: -26, t: 165, l1: 30, s1: -30, L1: 24, l2: 30, s2: -30, L2: 24, A1: 60, A2: 60 }, { dz: 80, roll: 10, t: 165, l2: 40, s2: -20, L2: 44, S2: -14, l1: 10, L1: 4, a2: 30, A2: 40, f2: 40, F2: 30, a1: -30, A1: 10 }],
      c: "Push off one leg sideways, land on the other leg and hold still for 2 seconds before bounding back." },
    broad: { wrap: false, anc: "floor", at: [42], mode: "loop", d: 0.45, f: [{ L1: 6 }, { t: 135, a1: -70, f1: -60, l1: 60, s1: -30, L1: 8 }, { dx: 55, dy: -34, t: 160, a1: 150, f1: 160, A1: 10, l1: 40, s1: -40, L1: 8 }, { dx: 110, t: 140, a1: 70, f1: 80, A1: 10, l1: 65, s1: -25, L1: 10 }, { dx: 110, t: 140, a1: 70, f1: 80, A1: 10, l1: 65, s1: -25, L1: 10 }],
      c: "Swing your arms back, then jump forward as far as you can. Land on both feet, knees soft, and hold the landing." },
    vert: { wrap: false, anc: "floor", at: [105], d: 0.45, f: [{ t: 140, a1: -60, f1: -50, l1: 60, s1: -30, L1: 8 }, { dy: -40, a1: 178, f1: 178, A1: 12, ft1: 30, L1: 6 }],
      c: "Quick dip with your arms back, then explode up, reaching as high as you can. Land quietly with soft knees." },
    hop: { anc: "floor", at: [50], mode: "loop", d: 0.45, f: [{ t: 172, l2: -10, s2: -80, a1: -20, A1: 8 }, { t: 140, l1: 50, s1: -25, l2: 20, s2: -60, a1: -50, f1: -40, A1: 8 }, { dx: 40, dy: -20, t: 160, l1: 20, s1: -30, l2: 10, s2: -70, a1: 100, f1: 110, A1: 14 }, { dx: 76, t: 140, l1: 50, s1: -25, l2: 20, s2: -60, a1: 60, f1: 70, A1: 20 }, { dx: 76, t: 140, l1: 50, s1: -25, l2: 20, s2: -60, a1: 60, f1: 70, A1: 20 }],
      c: "On one leg, hop forward and land on the same leg. Hold the landing for 2 seconds, knee over your toes." },
    wall: { anc: "hand1", at: [170, 48], d: 0.25, hold: 0.1, f: [{ t: 130, a1: 125, f1: 125, l1: 80, s1: -5, l2: -50, s2: -50 }, { t: 130, a1: 125, f1: 125, l1: -50, s1: -50, l2: 80, s2: -5 }],
      props: [{ k: "line", p: [177, 0, 177, 150], w: 6, wall: true }],
      c: "Lean into a wall with your body straight. Drive one knee up fast, switch legs. Stay on the balls of your feet." },
    fall: { anc: "floor", at: [44], mode: "loop", d: 0.4, f: [{}, { rot: 18 }, { dx: 22, rot: 30, l1: 75, s1: -10, l2: -30, s2: -40, a1: -50, f1: -20, a2: 60, f2: 100 }, { dx: 56, rot: 25, l1: -30, s1: -40, l2: 75, s2: -10, a1: 60, f1: 100, a2: -50, f2: -20 }, { dx: 92, rot: 22, l1: 75, s1: -10, l2: -30, s2: -40, a1: -50, f1: -20, a2: 60, f2: 100 }],
      c: "Stand tall and lean forward like a falling tree. When you have to step, sprint hard for 10 m." },
    sprint: { anc: "floor", at: [104], d: 0.28, hold: 0.04, f: [{ t: 168, l1: 75, s1: -30, l2: -30, s2: -60, a1: -60, f1: 30, a2: 60, f2: 130 }, { t: 168, l1: -30, s1: -60, l2: 75, s2: -30, a1: 60, f1: 130, a2: -60, f2: 30 }],
      c: "Tall body, drive your knees forward, pump your arms from hip to chin. Full speed, walk back to recover." },
    shuffle: { anc: "floor", at: [100], mode: "loop", d: 0.25, hold: 0.06, f: [st({}), st({ dz: 14, L1: 26, L2: 4 }), st({ dz: 28 }), st({ dz: 42, L1: 26, L2: 4 }), st({ dz: 56 }), st({ dz: 56 })],
      c: "From your set position, shuffle 3 quick side steps without crossing your feet, then turn and sprint 10 m." },
    footwork: { anc: "floor", at: [100], d: 0.9, f: [st({ dz: -40 }), st({ dz: 0, L1: 26, L2: 6 }), st({ dz: 40 })],
      c: "Set position: knees bent, weight on the balls of your feet, hands ready. Shuffle sideways, feet never cross or touch." },
    catch: { anc: "floor", at: [74], d: 0.55, f: [{ t: 172, l1: 15, s1: -15, a1: 60, f1: 120, A1: 22, F1: -26, ballJ: ["hand1", [7, -2, -10]] }, { t: 172, l1: 15, s1: -15, a1: 85, f1: 95, A1: 22, F1: -26, ball: [168, 66, 0] }],
      props: [{ k: "line", p: [178, 0, 178, 150], w: 6, wall: true }, { k: "ball" }],
      c: "Hands in a W shape behind the ball, thumbs nearly touching. Catch it in front of your face, bring it into your chest." },
    scoop: { anc: "floor", at: [74], d: 0.7, f: [{ t: 170, l1: 15, s1: -15, a1: 20, f1: 60, A1: 8, F1: -10, ball: [190, 143, 0] }, { t: 115, l1: 70, s1: -30, L1: 10, a1: 0, f1: 10, A1: 8, F1: -10, ballJ: ["hand1", [5, 0, -9]] }],
      props: [{ k: "ball" }],
      c: "Get your body behind the ball, hands down with little fingers close, scoop it up into your chest." },
    dive: { anc: "floor", at: [110], mode: "loop", d: 0.45, f: [st({ ball: [130, 70, 110] }), st({ dz: 6, roll: 6, L1: 6, L2: 34, S2: -20, A1: 60, F1: 70, ball: [130, 76, 96] }), { dz: 46, dy: -26, roll: 72, t: 180, L1: 0, L2: 12, A1: 165, F1: 172, A2: 160, F2: 170, ballJ: ["hand1", [0, -6, 0]] }, { dz: 66, roll: 86, t: 180, L1: 0, L2: 15, A1: 165, F1: 172, A2: 160, F2: 170, ballJ: ["hand1", [0, -6, 0]] }, { dz: 66, roll: 86, t: 180, L1: 0, L2: 15, A1: 165, F1: 172, A2: 160, F2: 170, ballJ: ["hand1", [0, -6, 0]] }],
      props: [{ k: "ball" }],
      c: "Step towards the ball, push off the near leg, hands lead. Land on your side: hip, then side, then shoulder." },
    react: { anc: "floor", at: [100], d: 0.4, f: [st({ ball: [130, 20, 80] }), st({ dz: 14, roll: 8, L1: 36, S1: -16, L2: 8, A1: 120, F1: 130, a1: 20, f1: 20, A2: 50, F2: 70, ballJ: ["hand1", [4, -4, 4]] })],
      props: [{ k: "ball" }],
      c: "Stay on the balls of your feet. React to the ball, step across and get your hands to it." },
    high: { anc: "floor", at: [100], d: 0.5, f: [{ t: 172, l1: 15, s1: -15, a1: 20, f1: 60, A1: 10, ball: [40, 16, 0] }, { dy: -32, t: 178, l1: 85, s1: -5, a1: 172, f1: 175, A1: 12, F1: -10, ballJ: ["hand1", [3, -8, -8]] }],
      props: [{ k: "ball" }],
      c: "Take off from one leg, drive the other knee up to protect yourself, catch the ball at your highest point." },
    throw: { anc: "floor", at: [80], mode: "loop", d: 0.4, f: [{ t: 175, a1: -150, f1: -170, A1: 14, a2: 60, f2: 80, l1: 30, s1: -5, l2: -25, s2: -15, ballJ: ["hand1", [0, -6]] }, { t: 150, a1: 130, f1: 120, A1: 8, a2: -20, f2: -10, l1: 30, s1: -10, l2: -25, s2: -15, ball: [140, 52, 18] }, { t: 150, a1: 100, f1: 100, A1: 4, a2: -20, f2: -10, l1: 30, s1: -10, l2: -25, s2: -15, ball: [204, 70, 18] }],
      props: [{ k: "ball" }],
      c: "Overarm throw: step towards your target, arm comes over the top like a bowler, follow through." },
    lat_lunge: { anc: "floor", at: [100], d: 1.0, hold: 0.3, f: [{ L1: 22, L2: 22, h1: [18, -28, 4], h2: [18, -28, -4] }, { dz: 22, t: 150, l1: 50, s1: -16, L1: 50, S1: -12, L2: 44, S2: 44, h1: [26, -22, 4], h2: [26, -22, -4] }],
      props: [{ k: "db", mid: true, v: true }],
      c: "Hold a dumbbell at your chest. Step wide to one side, sit back into that hip with the other leg straight, then push back to the middle." },
    rot_throw: { anc: "floor", at: [100], mode: "loop", d: 0.35, hold: 0.3, f: [{ L1: 16, tw: 50, l1: 14, s1: -8, h1: [6, 4, 30], h2: [4, 2, 22], ballJ: ["hand1", [0, -3, -4]] }, { L1: 16, tw: -50, l1: 14, s1: -8, h1: [30, -34, -30], h2: [26, -34, -36], ballJ: ["hand1", [0, -3, -4]] }, { L1: 16, tw: -50, l1: 14, s1: -8, h1: [30, -34, -30], h2: [26, -34, -36], ball: [110, 50, -70] }],
      props: [{ k: "zwall", z: -78, x0: 40, x1: 180, y0: 0, y1: 150 }, { k: "ball", r: 8 }],
      c: "Stand side-on to a wall. Turn away with the ball at your hip, then rotate hard through your hips and throw it into the wall. Catch and repeat." },
    slam: { anc: "floor", at: [96], d: 0.4, hold: 0.25, f: [{ a1: 178, f1: 178, A1: 10, F1: -10, ft1: 60, L1: 8, ballJ: ["hand1", [0, -9, -11]] }, { t: 125, l1: 45, s1: -18, L1: 12, a1: 15, f1: 20, A1: 10, F1: -10, ball: [140, 142, 0] }],
      props: [{ k: "ball", r: 8 }],
      c: "Lift the ball overhead on your toes, then slam it into the floor as hard as you can, bending at the hips. Pick it up and repeat." },
    pallof: { anc: "floor", at: [100], d: 0.9, hold: 0.5, f: [{ l1: 18, s1: -12, L1: 14, h1: [14, -34, 3], h2: [14, -34, -3] }, { l1: 18, s1: -12, L1: 14, h1: [46, -34, 3], h2: [46, -34, -3] }],
      props: [{ k: "cable", mid: true, to: [112, 46, 90] }, { k: "handle", j: ["hand1", "hand2"] }],
      c: "Stand side-on to a cable at chest height. Press the handle straight out in front and hold 2 seconds. Don't let the cable twist you." },
    face_pull: { anc: "floor", at: [86], d: 0.8, hold: 0.3, f: [{ l1: 15, l2: -10, h1: [48, -46, 5], h2: [48, -46, -5], e1: [0, 1, 1] }, { l1: 15, l2: -10, h1: [8, -56, 20], h2: [8, -56, -20], e1: [0, 0.2, 1], e2: [0, 0.2, -1] }],
      props: [{ k: "cable", mid: true, to: [196, 34] }, { k: "handle", j: ["hand1", "hand2"] }],
      c: "Rope at face height. Pull it towards your face, elbows high and out to the sides, hands finishing beside your ears. Squeeze your upper back." },
    farmer: { anc: "floor", at: [104], d: 0.42, hold: 0.02, f: [{ l1: 25, s1: -5, l2: -20, s2: -25, A1: 8 }, { l1: -20, s1: -25, l2: 25, s2: -5, A1: 8 }],
      props: [{ k: "db", j: ["hand1", "hand2"], v: true }],
      c: "Pick up heavy dumbbells and walk tall: shoulders back, stomach tight, short quick steps. Don't let the weights swing." },
    copen: { anc: "ankle1", at: [40, 126], d: 1.2, hold: 0.8, f: [{ yaw: 90, roll: -82, L1: 14, L2: 14, A1: 8, A2: 90, f2: 90 }, { yaw: 90, roll: -88, A1: 8, A2: 90, f2: 90 }],
      props: [{ k: "rect", x: 14, y: 130, w: 44, h: 6, zw: 14 }, { k: "rect", x: 20, y: 136, w: 5, h: 14, zw: 10 }, { k: "rect", x: 47, y: 136, w: 5, h: 14, zw: 10 }],
      c: "Side plank with your top leg on a bench and your forearm on the floor. Lift your hips so your body is straight and hold." },
    bent_calf: { anc: "toe1", at: [124, 124], d: 1.3, hold: 0.3, f: [{ l1: 22, s1: -22, l2: -10, s2: -80, ft1: 115 }, { l1: 22, s1: -22, l2: -10, s2: -80, ft1: 52 }],
      props: [{ k: "rect", x: 104, y: 127, w: 40, h: 23, zw: 18 }, { k: "db", v: true }],
      c: "Stand on one foot on the edge of a step, knee bent. Rise as high as you can, then lower slowly until your heel is below the step." },
    slow_calf: { anc: "toe1", at: [124, 124], d: 1.4, hold: 0.3, f: [{ l2: -10, s2: -80, ft1: 52, a1: 120, f1: 110 }, { l2: -10, s2: -80, ft1: 118, a1: 120, f1: 110 }],
      props: [{ k: "rect", x: 104, y: 127, w: 40, h: 23, zw: 18 }, { k: "line", p: [168, 0, 168, 150], w: 6, wall: true }],
      c: "One foot on the edge of a step, knee straight, hand on a wall. Rise up, then take 3 full seconds to lower your heel below the step." },
    calf_hold: { anc: "toe1", at: [124, 124], d: 1.4, hold: 1.2, f: [{ l1: 22, s1: -22, l2: -10, s2: -80, ft1: 72, a1: 110, f1: 100 }, { l1: 22, s1: -22, l2: -10, s2: -80, ft1: 66, a1: 110, f1: 100 }],
      props: [{ k: "rect", x: 104, y: 127, w: 40, h: 23, zw: 18 }, { k: "line", p: [166, 0, 166, 150], w: 6, wall: true }],
      c: "One foot on a step, knee bent, heel lifted a little. Hold still and push hard into the step. Hand on a wall for balance." },
    pushup: { anc: "hand1", at: [150, 123], d: 1.1, hold: 0.25, f: [{ t: 122, l1: -58, s1: -58, L1: 4, a1: 20, f1: 20, A1: 14, F1: 4 }, { t: 114, l1: -66, s1: -66, L1: 4, a1: -45, f1: 30, A1: 40, F1: 4 }],
      props: [{ k: "rect", x: 132, y: 125, w: 46, h: 6, zw: 26 }, { k: "rect", x: 138, y: 131, w: 5, h: 15, zw: 22 }, { k: "rect", x: 166, y: 131, w: 5, h: 15, zw: 22 }],
      c: "Hands on a bench, just wider than your shoulders. Body straight from head to heels. Lower your chest to the bench, then push back up." },
    neg_pull: { anc: "hand1", at: [110, -8], mode: "loop", d: 2.6, hold: 0.5, f: [{ A1: 44, F1: 178, l1: 10, s1: -40 }, { A1: 160, F1: 166, l1: 8, s1: -30 }], props: [{ k: "zbar", x: 110, y: -8, zw: 46 }],
      c: "Jump or step up so your chin is over the bar. Lower yourself as slowly as you can, about 5 seconds, until your arms are straight." },
    goblet: { anc: "ankle1", at: [100, 146], f: [{ L1: 10, h1: [18, -32, 4], h2: [18, -32, -4], e1: [0, 1, 0.2] }, { t: 150, l1: 75, s1: -25, L1: 22, h1: [22, -30, 4], h2: [22, -30, -4], e1: [0, 1, 0.2] }], props: [{ k: "db", mid: true, v: true }],
      c: "Hold a dumbbell upright at your chest, elbows down. Sit down between your heels, chest up, knees out over your toes, then stand up." },
    chest_m: { anc: "hip", at: [100, 112], d: 1.1, f: [{ l1: 90, L1: 12, a1: -75, f1: 92, A1: 50 }, { l1: 90, L1: 12, a1: 88, f1: 90, A1: 8 }],
      props: [...SEAT(92, 116, 34, 62), { k: "handle", j: ["hand1", "hand2"] }],
      c: "Set the seat so the handles are level with the middle of your chest. Press forward until your arms are straight, then let them come back slowly." },
    db_rdl: { anc: "ankle1", at: [100, 146], f: [{ L1: 6 }, { t: 120, a1: -20, f1: -20, l1: 30, s1: -8, L1: 6 }], props: [{ k: "db", j: ["hand1", "hand2"], ax: "z" }],
      c: "Dumbbells in front of your thighs, knees soft. Push your hips back and slide them down to your shins until you feel your hamstrings stretch, back flat. Squeeze your glutes to stand up." },
    deadbug: { anc: "hip", fv: { el: 32 }, at: [112, 138], d: 1.4, hold: 0.4, f: [{ t: -90, h: -90, a1: 180, f1: 180, l1: 180, s1: 90 }, { t: -90, h: -90, a1: 180, f1: 180, a2: -105, f2: -100, l1: 95, s1: 93, l2: 180, s2: 90 }],
      c: "Lie on your back, arms up, knees bent over your hips. Press your lower back into the floor and slowly lower one arm and the opposite leg, then switch." },
    cut: { anc: "floor", at: [50], mode: "loop", d: 0.4, hold: 0.12, f: [st({}), { dx: 40, t: 160, l1: 75, s1: -30, l2: -30, s2: -60, a1: -60, f1: 30, a2: 60, f2: 130 }, { dx: 84, t: 120, l1: 70, s1: -30, L1: 20, l2: -10, s2: -30, a1: 60, f1: 50, A1: 6 }, { dx: 84, yaw: 179, t: 150, l1: 40, s1: -20, l2: -20, s2: -50, a1: 40, f1: 60 }, { dx: 40, yaw: 180, t: 160, l1: 75, s1: -30, l2: -30, s2: -60, a1: -60, f1: 30, a2: 60, f2: 130 }, st({ yaw: 180 })],
      props: [{ k: "line", p: [36, 150, 36, 150], w: 4, zw: 30, c: "var(--red)" }, { k: "line", p: [150, 150, 150, 150], w: 4, zw: 30, c: "var(--red)" }],
      c: "Two lines 10 m apart. Start in the middle, sprint 5 m, plant your outside foot and touch the line, sprint 10 m to the other line, touch it, and sprint back through the middle." },
    stepup: { anc: "ankle1", at: [120, 122], d: 0.8, hold: 0.3, f: [{ t: 170, l1: 70, s1: -10, l2: -8, s2: -8, a1: -20, f1: 10, a2: 20, f2: 30 }, { t: 178, l1: 0, s1: 0, l2: 95, s2: 0, a1: 60, f1: 100, a2: -40, f2: -20 }],
      props: [{ k: "rect", x: 98, y: 126, w: 52, h: 24, zw: 20 }],
      c: "One foot fully on a box about knee height. Push through that heel to stand up and drive your other knee up high, like a sprint stride. Step down slowly." },
    nordic: { anc: "knee1", at: [80, 144], mode: "loop", d: 2.4, hold: 0.5, f: [{ t: 180, l1: 0, s1: -90, L1: 6, a1: 30, f1: 120, A1: 14 }, { t: 125, l1: -55, s1: -90, L1: 6, a1: 90, f1: 110, A1: 14 }],
      props: [{ k: "rect", x: 60, y: 146, w: 32, h: 4, zw: 16 }, { k: "pad", j: "ankle1", r: 5, off: [0, -8] }],
      c: "Kneel with your ankles held under a pad or by a partner. Keep your body straight from knees to head and lower forward as slowly as you can. Catch yourself with your hands, push back up." },
    hip_cable: { anc: "ankle2", at: [104, 146], d: 0.9, hold: 0.3, f: [{ t: 180, l1: -18, s1: -18, l2: 0, s2: 0, a1: 30, f1: 60 }, { t: 180, l1: 75, s1: 5, l2: 0, s2: 0, a1: 30, f1: 60 }],
      props: [{ k: "cable", j: "ankle1", to: [26, 140, 7] }],
      c: "Strap round your ankle, facing away from a low cable. Stand tall on the other leg and drive your knee forward and up, like a sprint stride. Lower slowly." },
    chest_pass: { anc: "floor", at: [84], mode: "loop", d: 0.3, hold: 0.35, f: [{ l1: 25, s1: -5, l2: -20, s2: -20, h1: [16, -36, 9], h2: [16, -36, -9], ballJ: ["hand1", [6, -2, -9]] }, { t: 172, l1: 25, s1: -5, l2: -20, s2: -20, h1: [50, -38, 9], h2: [50, -38, -9], ballJ: ["hand1", [6, -2, -9]] }, { t: 172, l1: 25, s1: -5, l2: -20, s2: -20, h1: [50, -38, 9], h2: [50, -38, -9], ball: [194, 66, 0] }],
      props: [{ k: "line", p: [206, 0, 206, 150], w: 6, wall: true }, { k: "ball", r: 8 }],
      c: "Face a wall with the ball at your chest. Step in and push it into the wall as hard as you can, arms finishing straight. Catch it and go again." },
    layup: { anc: "floor", at: [96], d: 0.5, f: [{ t: 172, l1: 15, s1: -15, a1: 20, f1: 120, ballJ: ["hand1", [6, -4]] }, { dy: -32, t: 178, l1: 85, s1: -5, a1: 165, f1: 170, ballJ: ["hand1", [3, -8]] }],
      props: [{ k: "line", p: [170, -36, 170, 2], w: 4, zw: 14 }, { k: "line", p: [150, -6, 170, -6], w: 3, z: 11 }, { k: "ball" }],
      c: "Take 2–3 steps, jump off one foot and drive the other knee up, reaching the ball up as high as you can like you're laying it in." },
    slide: { anc: "floor", at: [100], d: 0.9, f: [st({ dz: -40, t: 158, l1: 50, s1: -26, L1: 22, A1: 60, F1: 70, a1: 40, f1: 60 }), st({ dz: 0, t: 158, l1: 50, s1: -26, L1: 34, L2: 10, A1: 60, F1: 70, a1: 40, f1: 60 }), st({ dz: 40, t: 158, l1: 50, s1: -26, L1: 22, A1: 60, F1: 70, a1: 40, f1: 60 })],
      c: "Low defensive stance, hands up and wide. Slide sideways 5 m and back, pushing off the trailing foot. Feet never cross or touch." },
    neg_push: { anc: "hand1", at: [152, 144], mode: "loop", d: 2.6, hold: 0.5, f: [{ t: 117, l1: -63, s1: -63, L1: 4, a1: 0, f1: 0, A1: 14 }, { t: 104, l1: -76, s1: -76, L1: 4, a1: -80, f1: 30, A1: 40 }],
      c: "Hands on the floor just wider than your shoulders, body straight from head to heels. Lower your chest to the floor as slowly as you can, about 5 seconds. Drop your knees to get back up." },
    neg_dip: { anc: "hand1", at: [112, 92], mode: "loop", d: 2.6, hold: 0.5, f: [{ t: 172, a1: 2, f1: 2, l1: 5, s1: -50 }, { t: 160, a1: -80, f1: 0, l1: 15, s1: -60 }],
      props: [{ k: "line", p: [92, 94, 132, 94], w: 5, z: 13 }, { k: "line", p: [92, 94, 132, 94], w: 5, z: -13 }, { k: "line", p: [126, 94, 126, 150], w: 4, z: 13 }, { k: "line", p: [126, 94, 126, 150], w: 4, z: -13 }],
      c: "Jump or step up to the top of the bars with straight arms. Lower yourself as slowly as you can, about 5 seconds, until your upper arms are level with the floor. Step down and repeat." },
    back_ext: { anc: "ankle1", at: [40, 118], d: 1.2, hold: 0.4, f: [{ t: 135, h: 135, l1: -45, s1: -45, ft1: 45, a1: 40, f1: 170, F1: -40 }, { t: 12, h: 8, l1: -45, s1: -45, ft1: 45, a1: 165, f1: 40, F1: -40 }],
      props: [{ k: "line", p: [96, 80, 74, 102], w: 7, zw: 14, back: false }, { k: "line", p: [86, 92, 86, 150], w: 5 }, { k: "line", p: [36, 126, 36, 150], w: 4 }, { k: "line", p: [36, 150, 86, 150], w: 5 }, { k: "pad", j: "ankle1", r: 5, off: [5, -6] }],
      c: "Pad just below your hip bones, feet locked in. Round your upper back slightly and lower your chest towards the floor, then squeeze your glutes to lift back up until your body is a straight line." },
    neck_curl: { anc: "hip", at: [150, 98], d: 1.2, hold: 0.4, f: [{ t: -90, h: -40, l1: 60, L1: 18, a1: 100, f1: 70, h1: [-50, -12, 7], h2: [-50, -12, -7] }, { t: -90, h: -150, l1: 60, L1: 18, h1: [-58, -14, 7], h2: [-58, -14, -7] }],
      props: [...BENCH(104, 104, 80), { k: "plate", j: "head", r: 8, off: [0, -11], single: true }],
      c: "Lie face up with your head and neck off the end of a bench. Hold a light plate on a folded towel on your forehead. Lower your head back slowly, then bring your chin to your chest." },
    neck_ext: { anc: "hip", at: [150, 98], d: 1.2, hold: 0.4, f: [{ t: -90, h: -20, l1: 90, s1: 90, a1: 30, f1: 10, A1: 30 }, { t: -90, h: -115, l1: 90, s1: 90, a1: 30, f1: 10, A1: 30 }],
      props: [...BENCH(104, 104, 90), { k: "plate", j: "head", r: 8, off: [-2, -11], single: true }],
      c: "Lie face down with your head off the end of a bench. Hold a light plate on a folded towel on the back of your head. Lower your chin towards your chest, then lift your head until it's in line with your body." },
    shrug: { anc: "floor", at: [104], d: 0.8, hold: 0.5, f: [{ A1: 6, L1: 6 }, { A1: 6, L1: 6, up: 11 }],
      props: [{ k: "db", j: ["hand1", "hand2"], ax: "x" }],
      c: "Stand tall holding heavy dumbbells at your sides. Lift your shoulders straight up towards your ears, hold for a second, then lower them slowly." },
    ab_wheel: { anc: "knee1", at: [62, 146], d: 1.4, hold: 0.4, f: [{ t: 125, l1: 20, s1: -90, L1: 6, a1: 30, f1: 30, F1: -14, ft1: -90 }, { t: 98, l1: -60, s1: -90, L1: 6, a1: 96, f1: 96, F1: -14, ft1: -90 }],
      props: [{ k: "pad", j: "hand1", r: 8, off: [0, 4], zw: 7 }],
      c: "Kneel with your hands on the wheel under your shoulders. Brace your stomach and roll forward slowly as far as you can without your lower back sagging, then pull back." },
    woodchop: { anc: "floor", at: [104], d: 0.8, hold: 0.3, f: [{ L1: 16, tw: 40, h1: [10, -78, 34], h2: [8, -76, 28] }, { L1: 16, l1: 20, s1: -12, tw: -40, h1: [20, 4, -24], h2: [18, 6, -30] }],
      props: [{ k: "cable", mid: true, to: [110, -14, 84] }, { k: "handle" }],
      c: "Cable set high, stand side-on. Hold the handle with both hands and pull it down and across your body to your opposite hip, turning through your hips and stomach. Control it back up." },
    leg_raise: { anc: "hip", at: [120, 98], d: 1.2, hold: 0.4, f: [{ t: -90, a1: -140, f1: -100, A1: 30, l1: 106, s1: 80 }, { t: -90, a1: -140, f1: -100, A1: 30, l1: -165, s1: 22, rot: 10 }],
      props: [...BENCH(46, 104, 96)],
      c: "Lie on a bench holding the end behind your head, legs nearly straight. Raise your legs until they point at the ceiling, lift your hips off the bench, then lower slowly until your heels are just above the bench." },
    rev_crunch: { anc: "hip", at: [120, 98], d: 1.0, hold: 0.4, f: [{ t: -90, a1: -140, f1: -100, A1: 30, l1: 150, s1: 85 }, { t: -90, a1: -140, f1: -100, A1: 30, l1: -150, s1: 120, rot: 8 }],
      props: [...BENCH(46, 104, 96)],
      c: "Lie on a bench holding the end behind your head, knees bent. Curl your knees towards your chest until your hips lift off the bench, then lower slowly." },
    quad_str: { anc: "ankle2", at: [96, 146], d: 1.6, hold: 0.8, f: [{ l2: 0, s2: 0, l1: -2, s1: -168, ft1: -100, a1: -22, f1: -10, a2: 0, A2: 90, f2: 0, F2: 90 }, { l2: 0, s2: 0, l1: -14, s1: -172, ft1: -100, a1: -30, f1: -16, a2: 0, A2: 90, f2: 0, F2: 90 }],
      props: [{ k: "zwall", z: -60, x0: 50, x1: 150, y0: 10, y1: 150 }],
      c: "Hand on a wall. Hold one foot behind you and pull your heel towards your bum, knees together. Push your hip forward a little until you feel the front of your thigh stretch." },
    fig4: { anc: "hip", fv: { el: 32 }, at: [128, 138], d: 1.6, hold: 0.8, f: [{ t: -90, h: -90, l1: 150, L1: 45, s1: 156, S1: -64, l2: 150, s2: 30, h1: [-10, -2, 16], h2: [-10, -2, -16], e1: [0, -0.3, 1] }, { t: -90, h: -90, l1: 170, L1: 45, s1: 171, S1: -70, l2: -170, s2: 90, h1: [-2, -28, -1], h2: [-2, -28, -13] }],
      c: "Lie on your back, cross one ankle over the other knee. Pull the bottom thigh towards your chest until you feel the stretch in the glute of the crossed leg." },
    child: { anc: "knee1", at: [96, 146], d: 1.6, hold: 0.8, f: [{ t: 82, h: 82, l1: 54, s1: -90, L1: 10, ft1: -90, a1: 95, f1: 92, A1: 8 }, { t: 85, h: 85, l1: 58, s1: -90, L1: 10, ft1: -90, a1: 99, f1: 95, A1: 8, tw: 0, T: 10, H: 10, F1: -30, F2: 30 }],
      c: "Kneel and sit back towards your heels. Reach your arms forward along the floor, then walk both hands to one side to stretch the side of your back. Breathe slowly." },
    roll_quad: { anc: "hand1", at: [176, 146], d: 1.3, hold: 0.2, f: [{ t: 90, h: 90, a1: 0, f1: 90, A1: 10, l1: -90, s1: -90, ft1: 0, ball: [112, 136, 0] }, { dx: -26, t: 90, h: 90, a1: 0, f1: 90, A1: 10, l1: -90, s1: -90, ft1: 0, ball: [112, 136, 0] }],
      props: [{ k: "roller", r: 10 }],
      c: "Lie face down on your forearms with the foam roller under your thighs. Roll slowly from just above your knees to your hips. Pause on any tight spot for a few breaths." },
    roll_back: { anc: "ankle1", at: [168, 146], d: 1.3, hold: 0.2, f: [{ t: -98, h: -110, l1: 120, s1: 15, L1: 10, a1: -150, f1: 40, A1: 60, ball: [92, 124, 0] }, { dx: 14, t: -98, h: -110, l1: 120, s1: 15, L1: 10, a1: -150, f1: 40, A1: 60, ball: [92, 124, 0] }],
      props: [{ k: "roller", r: 10 }],
      c: "Lie with the foam roller under your upper back, hands behind your head, hips lifted. Roll slowly from the bottom of your shoulder blades to the top. Keep it off your lower back and neck." },
    roll_calf: { anc: "hand1", at: [52, 146], d: 1.3, hold: 0.2, f: [{ t: -150, a1: -15, f1: -15, A1: 12, l1: 92, s1: 92, ft1: 180, ball: [146, 134, 0] }, { dx: 22, t: -150, a1: -15, f1: -15, A1: 12, l1: 92, s1: 92, ft1: 180, ball: [146, 134, 0] }],
      props: [{ k: "roller", r: 10 }],
      c: "Sit with the foam roller under your calves and your hands behind you. Lift your hips and roll slowly from your ankles to just below your knees. Cross one leg on top for more pressure." },
    walk: { anc: "floor", at: [104], d: 0.5, hold: 0.02, f: [{ l1: 25, s1: -5, l2: -20, s2: -25, a1: -25, f1: -10, a2: 25, f2: 40 }, { l1: -20, s1: -25, l2: 25, s2: -5, a1: 25, f1: 40, a2: -25, f2: -10 }],
      c: "An easy walk, or an easy ride on the bike. Relaxed pace, you should be able to chat the whole time." },
    cable_rot: { anc: "floor", at: [104], d: 0.45, hold: 0.35, f: [{ L1: 16, l1: 12, s1: -8, tw: 45, h1: [30, -36, 33], h2: [30, -36, 27] }, { L1: 16, l1: 12, s1: -8, tw: -45, h1: [30, -36, -27], h2: [30, -36, -33] }],
      props: [{ k: "cable", mid: true, to: [118, 44, 90] }, { k: "handle" }],
      c: "Cable at chest height, stand side-on with feet wide. Arms straight in front of your chest. Turn away from the machine fast, driving with your hips, then come back slowly." },
    db_swing: { anc: "ankle1", at: [100, 146], d: 0.45, hold: 0.2, f: [{ t: 122, l1: 30, s1: -12, L1: 14, a1: -25, f1: -25, F1: -12 }, { t: 180, l1: 0, s1: 0, L1: 14, a1: 88, f1: 90, F1: -12 }],
      props: [{ k: "db", mid: true, v: true }],
      c: "Hold one dumbbell by the end with both hands. Push your hips back so it swings between your legs, then snap your hips forward to swing it up to chest height. Your arms just hold on." },
    adductor: { anc: "hip", at: [100, 110], d: 1.0, hold: 0.4, f: [{ l1: 90, L1: 44, s1: 0, S1: -10, a1: 10, f1: 40, A1: 12 }, { l1: 90, L1: 4, s1: 0, a1: 10, f1: 40, A1: 12 }],
      props: [...SEAT(92, 114, 40, 62), { k: "pad", j: "knee1", r: 4, ax: "y", zj: true, zo: -6, zw: 8 }, { k: "pad", j: "knee2", r: 4, ax: "y", zj: true, zo: 6, zw: 8 }],
      c: "Sit with the pads on the inside of your knees, legs apart. Squeeze your legs together, pause for a second, then let them open slowly." },
    hipflex: { anc: "knee2", at: [84, 146], d: 1.6, hold: 0.8, f: [{ t: 178, l1: 82, s1: 5, l2: -5, s2: -90, a1: -30, f1: 40, L1: 6 }, { t: 178, l1: 94, s1: -10, l2: -25, s2: -90, a1: -30, f1: 40, L1: 6 }],
      c: "Back knee on the floor. Squeeze your glute on that side and shift your hips forward until you feel the front of the hip stretch." },
    ham: { anc: "ankle2", at: [70, 146], d: 1.6, hold: 0.8, f: [{ l1: 70, s1: 70, l2: 0, s2: 0, a1: 20, f1: 20 }, { t: 130, l1: 70, s1: 70, l2: 0, s2: 0, a1: 45, f1: 55 }],
      props: [{ k: "rect", x: 118, y: 106, w: 46, h: 6, zw: 12 }, ...[124, 152].flatMap(x => [-8, 8].map(z => ({ k: "rect", x, y: 112, w: 5, h: 38, z, zw: 2 })))],
      c: "Heel on a bench, leg straight. Keep your back flat and lean forward from your hips until you feel the back of your thigh." },
    sidelunge: { anc: "floor", at: [100], d: 1.6, hold: 0.8, f: [{ L1: 25, L2: 25, h1: [16, -10, 10], h2: [16, -10, -10] }, { dz: 18, t: 150, l1: 48, s1: -14, L1: 52, S1: -12, L2: 44, S2: 44, h1: [24, -6, 12], h2: [24, -6, -12] }],
      c: "Wide stance, toes forward. Bend one knee and sit back over it, other leg straight, until you feel the inner thigh stretch." },
    ninety: { anc: "hip", at: [100, 141], d: 1.4, hold: 0.6, f: [{ t: 165, a1: -40, f1: -40, A1: 20, l1: 90, L1: 45, s1: 90, S1: -45, l2: 90, L2: 75, s2: -90, ft1: 90, ft2: -90 }, { t: 172, a1: -40, f1: -40, A1: 20, l1: 150, L1: 20, s1: 10, l2: 150, L2: 20, s2: 10 }, { t: 165, a1: -40, f1: -40, A1: 20, l2: 90, L2: 45, s2: 90, S2: -45, l1: 90, L1: 75, s1: -90, ft2: 90, ft1: -90 }],
      c: "Sit with both knees bent at 90 degrees. Let both knees fall to one side, then lift them and let them fall to the other side. Sit tall." },
    calfwall: { anc: "floor", at: [96], d: 1.6, hold: 0.8, f: [{ t: 150, a1: 120, f1: 110, A1: 10, l1: 40, s1: -15, l2: -30, s2: -30 }, { t: 140, a1: 120, f1: 110, A1: 10, l1: 52, s1: -25, l2: -38, s2: -38 }],
      props: [{ k: "line", p: [168, 0, 168, 150], w: 6, wall: true }],
      c: "Hands on the wall, back leg straight with the heel pressed down. Lean in until you feel your calf stretch." },
    openbook: { anc: "floor", at: [104], fv: { el: 32 }, d: 1.2, hold: 0.6, f: [{ t: -90, h: -90, roll: 90, l1: 180, s1: 90, a1: 180, f1: 180, a2: 180, f2: 180 }, { t: -90, h: -90, roll: 90, l1: 180, s1: 90, a1: 180, f1: 180, a2: 180, A2: 90, f2: 180, F2: 90 }, { t: -90, h: -60, H: -40, roll: 90, l1: 180, s1: 90, a1: 180, f1: 180, a2: 180, A2: 180, f2: 180, F2: 180 }],
      c: "Lie on your side, knees bent, arms together in front. Open the top arm over to the other side, following it with your eyes." },
    door: { anc: "floor", at: [90], d: 1.6, hold: 0.8, f: [{ l1: 10, l2: -8, a1: -90, A1: 88, f1: 180 }, { dx: 8, t: 172, l1: 22, s1: -6, l2: -14, s2: -6, a1: -90, A1: 62, f1: 180 }],
      props: [{ k: "line", p: [84, 20, 84, 150], w: 6, z: 40, zw: 3 }],
      c: "Forearm on the door frame at shoulder height. Step through slowly until you feel the stretch across your chest." }
  };

  const NAMES = {
    "Single-arm dumbbell curl":"single_db_curl", "Concentration curl":"concentration", "Single-arm hammer curl":"single_hammer", "Single-arm incline dumbbell curl":"single_incline",
    "Barbell bench press": "bench", "Barbell row": "row", "Lat pulldown": "pulldown", "Seated dumbbell shoulder press": "press_db", "Lateral raise": "lat_raise", "EZ-bar curl": "ez_curl", "Triceps pushdown": "pushdown",
    "Back squat": "squat", "Romanian deadlift": "rdl", "Leg press": "leg_press", "Lying leg curl": "leg_curl", "Standing calf raise": "calf", "Cable crunch": "crunch",
    "Incline dumbbell press": "incline", "Machine shoulder press": "press_m", "Cable fly or pec deck": "fly", "Overhead triceps extension": "oh_ext", "Assisted dips": "dips",
    "Pull-ups (assisted if needed)": "pullup", "Assisted pull-ups (machine or band)": "pullup", "Negative pull-ups (lower in 5 s)": "neg_pull", "Push-ups, hands on a bench": "pushup", "Seated cable row": "cable_row", "Single-arm dumbbell row": "db_row", "Rear delt fly": "rear_delt", "Incline dumbbell curl": "incline_curl", "Hammer curl": "hammer",
    "Deadlift": "deadlift", "Bulgarian split squat (each leg)": "bulgarian", "Hip thrust": "hip_thrust", "45° back extension (glute focus)": "back_ext", "Leg extension": "leg_ext", "Seated leg curl": "seated_curl", "Seated calf raise": "seated_calf", "Hanging knee raise": "knee_raise",
    "Pogo hops (quick bounces, stiff ankles)": "pogo", "Box jump, step down": "box", "Squat jump, land and stick": "sq_jump", "Lateral bound and stick": "bound", "Broad jump and stick": "broad", "Vertical jump with arm swing": "vert", "Single-leg hop and stick": "hop",
    "Wall drill (lean on a wall, drive knees fast)": "wall", "Falling start sprint": "fall", "Sprint": "sprint", "Shuffle 3 steps, then sprint": "shuffle",
    "Wall catches: W-grip at chest and above head": "catch", "Low scoops (ground balls)": "scoop", "Footwork: shuffle 5 m and back in set position": "footwork", "Diving saves": "dive",
    "Reaction saves: partner throws or kicks from 8–10 m": "react", "High balls: jump off one leg, knee up, catch at the highest point": "high", "Distribution: goal kicks, throws and rolls": "throw",
    "Goblet lateral lunge (each side)": "lat_lunge", "Med ball rotational throw (each side)": "rot_throw", "Med ball slam": "slam", "Pallof press (each side)": "pallof", "Face pull": "face_pull", "Farmer's carry": "farmer", "Copenhagen plank, top leg on a bench": "copen",
    "Single-leg bent-knee calf raise (each leg)": "bent_calf", "Slow single-leg calf raise off a step (each leg)": "slow_calf", "Calf hold on a step, knee bent": "calf_hold",
    "Goblet squat": "goblet", "Machine chest press": "chest_m", "Dumbbell Romanian deadlift": "db_rdl", "Dead bug (each side)": "deadbug",
    "5-10-5 shuttle (touch the line at each turn)": "cut", "Step-up with knee drive (each leg)": "stepup", "Nordic hamstring curl (lower slowly)": "nordic", "Cable knee drive (each leg)": "hip_cable",
    "Med ball chest pass against a wall": "chest_pass", "Layup jump off one foot (each leg)": "layup", "Defensive slide 5 m and back": "slide", "Two-step approach jump, reach high": "vert",
    "Negative push-ups from the floor (lower in 5 s)": "neg_push", "Negative dips (lower in 5 s)": "neg_dip", "Assisted dips (machine or band)": "dips",
    "Push-up from the floor": "neg_push", "Pull-up": "pullup", "Dip": "dips",
    "Lying neck curl (plate on forehead)": "neck_curl", "Lying neck extension (plate on back of head)": "neck_ext", "Dumbbell shrug": "shrug",
    "Ab wheel rollout (from your knees)": "ab_wheel", "Cable woodchopper (each side)": "woodchop", "Reverse crunch on a bench": "rev_crunch", "Lying leg raise on a bench, hips up": "leg_raise", "Seated dumbbell shoulder press, palms facing in": "press_db",
    "Standing quad stretch": "quad_str", "Figure-4 glute stretch, lying down": "fig4", "Child's pose with a side reach": "child",
    "Easy walk or bike, 10–15 min": "walk", "Foam roll your thighs": "roll_quad", "Foam roll your upper back": "roll_back", "Foam roll your calves": "roll_calf",
    "Explosive cable rotation (each side)": "cable_rot", "Dumbbell swing": "db_swing", "Hip adduction machine (squeeze your legs together)": "adductor",
    "Kneeling hip flexor stretch": "hipflex", "Hamstring stretch, heel on a bench": "ham", "Side lunge hold (inner thigh)": "sidelunge", "90-90 hip switches": "ninety",
    "Calf and ankle stretch at a wall": "calfwall", "Open book (upper back rotation)": "openbook", "Doorway chest and shoulder stretch": "door"
  };

  const players = new Map();
  let raf = 0;
  function loop(now) {
    raf = 0;
    for (const [svg, pl] of players) {
      if (!svg.isConnected) { players.delete(svg); continue; }
      draw(svg, pl.key, (now - pl.t0) / 1000);
    }
    if (players.size) raf = requestAnimationFrame(loop);
  }
  window.ANIM = {
    keyFor: name => NAMES[name] || null,
    cue: key => (EX[key] && EX[key].c) || "",
    keys: () => Object.keys(EX),
    frameCount: key => EX[key].f.length,
    drawStatic: (svg, key, time) => draw(svg, key, time),
    drawFrame(svg, key, i) { const ex = prep(EX[key]); setup(svg); svg.innerHTML = compose(ex, mix(ex, i, i, 0)); },
    play(svg, key) {
      if (!EX[key] || players.has(svg)) return;
      players.set(svg, { key, t0: performance.now() });
      draw(svg, key, 0);
      if (!raf) raf = requestAnimationFrame(loop);
    },
    stop(svg) { players.delete(svg); }
  };
})();
