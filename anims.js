/* Stick-figure exercise animations. Side view faces right; "front" view faces the viewer.
   Angles are degrees from straight down: 0 down, 90 forward (right), 180 up, -90 back (left). */
(function () {
  const L = { t: 44, n: 20, ua: 26, fa: 24, th: 34, sh: 32, ft: 11 };
  const FLOOR = 146;
  const v = (a, l) => { const r = a * Math.PI / 180; return [Math.sin(r) * l, Math.cos(r) * l]; };
  const add = (p, q) => [p[0] + q[0], p[1] + q[1]];
  const DEF = { t: 180, a1: 0, f1: 0, l1: 0, s1: 0, k1: 1, rot: 0, dx: 0, dy: 0 };

  function fill(f) {
    const p = Object.assign({}, DEF, f);
    if (p.h == null) p.h = p.t;
    for (const k of ["a", "f", "l", "s", "k"]) if (f[k + "2"] == null) p[k + "2"] = p[k + "1"];
    if (p.ft1 == null) p.ft1 = p.s1 + 90;
    if (f.ft2 == null) p.ft2 = f.s2 != null ? p.s2 + 90 : p.ft1;
    return p;
  }

  function fk(p, front) {
    const J = { hip: [0, 0] };
    J.neck = add(J.hip, front ? [0, -L.t] : v(p.t, L.t));
    J.head = add(J.neck, front ? [0, -L.n] : v(p.h, L.n));
    const sh1 = front ? add(J.neck, [11, 5]) : J.neck, sh2 = front ? add(J.neck, [-11, 5]) : J.neck;
    const hp1 = front ? [7, 0] : J.hip, hp2 = front ? [-7, 0] : J.hip;
    const m = q => front ? [-q[0], q[1]] : q;
    J.elbow1 = add(sh1, v(p.a1, L.ua * p.k1)); J.hand1 = add(J.elbow1, v(p.f1, L.fa * p.k1));
    J.elbow2 = add(sh2, m(v(p.a2, L.ua * p.k2))); J.hand2 = add(J.elbow2, m(v(p.f2, L.fa * p.k2)));
    J.knee1 = add(hp1, v(p.l1, L.th)); J.ankle1 = add(J.knee1, v(p.s1, L.sh));
    J.knee2 = add(hp2, m(v(p.l2, L.th))); J.ankle2 = add(J.knee2, m(v(p.s2, L.sh)));
    J.toe1 = add(J.ankle1, front ? [6, 0] : v(p.ft1, L.ft));
    J.toe2 = add(J.ankle2, front ? [-6, 0] : v(p.ft2, L.ft));
    J.sh1 = sh1; J.sh2 = sh2; J.hp1 = hp1; J.hp2 = hp2;
    if (p.rot) {
      const r = p.rot * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
      for (const k in J) { const [x, y] = J[k]; J[k] = [x * c - y * s, x * s + y * c]; }
    }
    return J;
  }

  function place(ex, p, J) {
    let ox, oy;
    if (ex.anc === "floor") {
      let low = -1e9; for (const k in J) if (k !== "head") low = Math.max(low, J[k][1]);
      low = Math.max(low, J.head[1] + 8);
      ox = ex.at[0]; oy = FLOOR - low;
    } else { const a = J[ex.anc]; ox = ex.at[0] - a[0]; oy = ex.at[1] - a[1]; }
    ox += p.dx; oy += p.dy;
    const out = {}; for (const k in J) out[k] = [J[k][0] + ox, J[k][1] + oy];
    return out;
  }

  function ballPos(f, J) {
    if (f.ball) return f.ball;
    if (f.ballJ) { const [j, o] = f.ballJ; return add(J[j], o || [0, 0]); }
    return null;
  }

  const ln = (a, b, w, c, o) => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${o ? ` opacity="${o}"` : ""}/>`;
  const circ = (p, r, fillc, stroke, w) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r}" fill="${fillc}"${stroke ? ` stroke="${stroke}" stroke-width="${w || 2}"` : ""}/>`;
  const INK = "var(--ink)", FAR = "var(--mute)", PROP = "var(--bar)", RED = "var(--red)";

  function prop(pr, J, ball) {
    switch (pr.k) {
      case "rect": return `<rect x="${pr.x}" y="${pr.y}" width="${pr.w}" height="${pr.h}" rx="2" fill="${pr.c || PROP}"${pr.o ? ` opacity="${pr.o}"` : ""}/>`;
      case "line": return ln([pr.p[0], pr.p[1]], [pr.p[2], pr.p[3]], pr.w || 5, pr.c || PROP);
      case "rectJ": { const p = add(J[pr.j], [pr.x, pr.y]); return `<rect x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}" width="${pr.w}" height="${pr.h}" rx="2" fill="${PROP}"/>`; }
      case "plate": { const p = add(J[pr.j], pr.off || [0, 0]); return circ(p, pr.r, RED, null) + circ(p, Math.max(2, pr.r * 0.3), "var(--bg)", null); }
      case "db": return (pr.j || ["hand1"]).map(j => { const p = J[j]; const a = pr.v ? [p[0], p[1] - 7] : [p[0] - 7, p[1]], b = pr.v ? [p[0], p[1] + 7] : [p[0] + 7, p[1]]; return ln(a, b, 3, INK) + circ(a, 4, RED) + circ(b, 4, RED); }).join("");
      case "bar": return ln(add(J[pr.a], [-8, 0]), add(J[pr.b], [8, 0]), 3, INK);
      case "cable": return ln(J[pr.j], pr.to, 1.5, FAR) + circ(pr.to, 4, PROP);
      case "pad": return circ(add(J[pr.j], pr.off || [0, 0]), pr.r || 5, PROP);
      case "plat": { const p = J[pr.j]; return ln(add(p, v(pr.ang, pr.f || 16)), add(p, v(pr.ang + 180, pr.b || 6)), 5, PROP); }
      case "ball": return ball ? circ(ball, pr.r || 6, "var(--bg)", INK, 2) : "";
      case "handle": return (pr.j || ["hand1"]).map(j => circ(J[j], 4, PROP)).join("");
    }
    return "";
  }

  function figure(J, front, near, k1, k2) {
    let s = "";
    const limb = (a, b, c, w) => { s += ln(a, b, w || 7, c); };
    const far = front ? INK : FAR;
    // far side first
    limb(J.hp2, J.knee2, far); limb(J.knee2, J.ankle2, far); limb(J.ankle2, J.toe2, far, 5);
    if (k2 > 0.05) { limb(J.sh2, J.elbow2, far, 6); limb(J.elbow2, J.hand2, far, 6); }
    // body
    if (front) { s += ln(J.hp1, J.hp2, 8, INK) + ln(J.sh1, J.sh2, 7, INK); }
    limb(J.hip, J.neck, INK, 9);
    s += circ(J.head, 9, INK);
    // near side
    limb(J.hp1, J.knee1, INK); limb(J.knee1, J.ankle1, INK); limb(J.ankle1, J.toe1, INK, 5);
    if (k1 > 0.05) { limb(J.sh1, J.elbow1, INK, 6); limb(J.elbow1, J.hand1, INK, 6); }
    return s;
  }

  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);

  function frameAt(ex, time) {
    const F = ex._f, n = F.length, seg = ex.d || 1.1, hold = ex.hold == null ? 0.3 : ex.hold, step = seg + hold;
    let i, t;
    if (ex.mode === "loop") {
      const total = n * step, u = time % total; i = Math.floor(u / step); t = Math.max(0, (u - i * step - hold) / seg);
      if (i === n - 1) return { p: F[i], J: ex._J[i], ball: ex._B[i] };       // hold last pose, then restart
      return mix(ex, i, i + 1, ease(Math.min(1, t)));
    }
    const total = 2 * (n - 1) * step, u = time % total; const k = Math.floor(u / step); t = ease(Math.min(1, Math.max(0, (u - k * step - hold) / seg)));
    if (k < n - 1) return mix(ex, k, k + 1, t);
    const kk = k - (n - 1); return mix(ex, n - 1 - kk, n - 2 - kk, t);
  }

  function mix(ex, i, j, t) {
    const A = ex._f[i], B = ex._f[j], p = {};
    for (const k in A) p[k] = lerp(A[k], B[k], t);
    const J = place(ex, p, fk(p, ex.front));
    const ba = ex._B[i], bb = ex._B[j];
    const ball = ba && bb ? [lerp(ba[0], bb[0], t), lerp(ba[1], bb[1], t)] : (ba || bb);
    return { p, J, ball };
  }

  function prep(ex) {
    if (ex._f) return ex;
    ex._f = ex.f.map(fill);
    ex._J = ex._f.map(p => place(ex, p, fk(p, ex.front)));
    ex._B = ex.f.map((f, i) => ballPos(f, ex._J[i]));
    return ex;
  }

  function draw(svg, key, time) {
    const ex = prep(EX[key]); const { p, J, ball } = frameAt(ex, time);
    let s = ex.noFloor ? "" : ln([8, 150], [212, 150], 2, "var(--line)");
    const back = (ex.props || []).filter(q => q.k === "rect" || q.k === "line" || q.k === "cable");
    const front = (ex.props || []).filter(q => !(q.k === "rect" || q.k === "line" || q.k === "cable"));
    s += back.map(q => prop(q, J, ball)).join("");
    s += figure(J, ex.front, true, p.k1, p.k2);
    s += front.map(q => prop(q, J, ball)).join("");
    svg.innerHTML = s;
  }

  /* ---------------- the exercises ---------------- */
  const BENCH = (x, y, w) => [{ k: "rect", x, y, w, h: 6 }, { k: "rect", x: x + 6, y: y + 6, w: 4, h: 150 - y - 6 }, { k: "rect", x: x + w - 10, y: y + 6, w: 4, h: 150 - y - 6 }];
  const EX = {
    squat: { anc: "ankle1", at: [100, 146], f: [{ a1: -30, f1: 160 }, { t: 140, a1: -70, f1: 120, l1: 75, s1: -25 }], props: [{ k: "plate", j: "hand1", r: 16 }],
      c: "Bar on your upper back. Sit down between your heels, chest up, knees follow your toes, then drive up." },
    deadlift: { anc: "ankle1", at: [100, 146], f: [{ t: 145, l1: 80, s1: -25 }, {}], props: [{ k: "plate", j: "hand1", r: 22 }],
      c: "Bar over the middle of your foot, back flat. Push the floor away and stand tall with the bar close to your legs." },
    rdl: { anc: "ankle1", at: [100, 146], f: [{}, { t: 120, a1: -20, f1: -20, l1: 30, s1: -8 }], props: [{ k: "plate", j: "hand1", r: 15 }],
      c: "Soft knees. Push your hips back and slide the bar down your thighs until you feel your hamstrings stretch. Back stays flat." },
    bench: { anc: "hip", at: [140, 98], f: [{ t: -90, a1: 172, f1: 176, l1: 60 }, { t: -90, a1: 80, f1: 180, l1: 60 }], props: [...BENCH(66, 104, 84), { k: "plate", j: "hand1", r: 15 }],
      c: "Shoulder blades squeezed, feet flat. Lower the bar to your lower chest, then press up and slightly back." },
    incline: { anc: "hip", at: [125, 112], f: [{ t: -145, a1: 178, f1: 178, l1: 90 }, { t: -145, a1: 70, f1: 175, l1: 90 }],
      props: [{ k: "line", p: [126, 120, 92, 72], w: 6 }, ...BENCH(108, 117, 34), { k: "db" }],
      c: "Bench at about 30 degrees. Lower the dumbbells to the sides of your upper chest, then press them up over your shoulders." },
    press_db: { anc: "hip", at: [110, 112], f: [{ l1: 90, a1: 40, f1: 170 }, { l1: 90, a1: 176, f1: 178 }], props: [{ k: "line", p: [103, 116, 103, 64], w: 5 }, ...BENCH(92, 116, 34), { k: "db" }],
      c: "Sit tall with your back on the pad. Press the dumbbells from shoulder height to straight overhead. Don't arch your lower back." },
    press_m: { anc: "hip", at: [110, 112], f: [{ l1: 90, a1: 40, f1: 170 }, { l1: 90, a1: 176, f1: 178 }], props: [{ k: "line", p: [103, 116, 103, 64], w: 5 }, ...BENCH(92, 116, 34), { k: "handle" }],
      c: "Set the seat so the handles start at shoulder height. Press up until your arms are straight, lower slowly." },
    lat_raise: { front: true, anc: "hip", at: [110, 80], f: [{ a1: 8, f1: 8 }, { a1: 85, f1: 90 }], props: [{ k: "db", j: ["hand1", "hand2"], v: true }],
      c: "Slight bend in your elbows. Raise the dumbbells out to the sides up to shoulder height, lower slowly. No swinging." },
    rear_delt: { front: true, anc: "hip", at: [110, 80], f: [{ a1: 4, f1: 4, h: 180 }, { a1: 80, f1: 88 }], props: [{ k: "db", j: ["hand1", "hand2"], v: true }],
      c: "Bend forward at the hips with a flat back. Raise the dumbbells out to the sides, squeezing your upper back. Light weight." },
    ez_curl: { anc: "ankle1", at: [100, 146], f: [{ a1: 5, f1: 5 }, { a1: 10, f1: 150 }], props: [{ k: "plate", j: "hand1", r: 8 }],
      c: "Elbows pinned at your sides. Curl the bar up, squeeze, lower slowly. Don't swing your body." },
    hammer: { anc: "ankle1", at: [100, 146], f: [{ a1: 5, f1: 5 }, { a1: 10, f1: 150 }], props: [{ k: "db", v: true }],
      c: "Palms facing each other. Elbows at your sides, curl up and lower slowly." },
    incline_curl: { anc: "hip", at: [118, 112], f: [{ t: -155, l1: 90, a1: 0, f1: 0 }, { t: -155, l1: 90, a1: 0, f1: 140 }],
      props: [{ k: "line", p: [118, 120, 94, 66], w: 6 }, ...BENCH(100, 117, 36), { k: "db", v: true }],
      c: "Lean back on an incline bench, arms hanging straight down. Curl up without moving your elbows forward." },
    pushdown: { anc: "ankle1", at: [100, 146], f: [{ t: 172, a1: 5, f1: 120 }, { t: 172, a1: 5, f1: 2 }], props: [{ k: "cable", j: "hand1", to: [128, -14] }, { k: "handle" }],
      c: "Elbows tucked at your sides. Push down until your arms are straight, then let it come up to about 90 degrees." },
    oh_ext: { anc: "ankle1", at: [100, 146], f: [{ a1: 170, f1: -15 }, { a1: 172, f1: 176 }], props: [{ k: "db", v: true }],
      c: "Elbows pointing up and close to your head. Lower the weight behind your head, then straighten your arms." },
    dips: { anc: "hand1", at: [112, 92], f: [{ t: 172, a1: 2, f1: 2, l1: 5, s1: -50 }, { t: 160, a1: -80, f1: 0, l1: 15, s1: -60 }],
      props: [{ k: "line", p: [98, 94, 130, 94], w: 5 }, { k: "line", p: [124, 94, 124, 150], w: 4 }],
      c: "Lower until your upper arms are about level with the floor, chest slightly forward, then push back up." },
    fly: { front: true, anc: "hip", at: [110, 80], f: [{ a1: 85, f1: 95 }, { a1: 40, f1: -112 }],
      props: [{ k: "cable", j: "hand1", to: [196, 30] }, { k: "cable", j: "hand2", to: [24, 30] }, { k: "handle", j: ["hand1", "hand2"] }],
      c: "Slight bend in your elbows. Bring your hands together in front of your chest like hugging a big tree, then open slowly." },
    pulldown: { anc: "hip", at: [100, 112], f: [{ t: 178, l1: 90, a1: 178, f1: 178 }, { t: 172, l1: 90, a1: -15, f1: 165 }],
      props: [...BENCH(84, 116, 30), { k: "rectJ", j: "knee1", x: -10, y: -12, w: 14, h: 6 }, { k: "cable", j: "hand1", to: [104, -20] }, { k: "handle" }],
      c: "Chest up, lean back slightly. Pull the bar to your upper chest, elbows down and back. Control it up." },
    pullup: { front: true, anc: "hand1", at: [134, -8], f: [{ a1: 160, f1: 175 }, { a1: 25, f1: 180 }], props: [{ k: "line", p: [70, -8, 152, -8], w: 4 }],
      c: "Hang with straight arms. Pull your chest up until your chin is over the bar, lower all the way down." },
    knee_raise: { anc: "hand1", at: [112, -6], f: [{ a1: 178, f1: 178 }, { a1: 178, f1: 178, l1: 100, s1: 5 }], props: [{ k: "line", p: [88, -6, 140, -6], w: 4 }],
      c: "Hang still, no swinging. Lift your knees up to hip height or higher, lower slowly." },
    row: { anc: "ankle1", at: [96, 146], f: [{ t: 130, l1: 25, s1: -10, a1: 0, f1: 0 }, { t: 130, l1: 25, s1: -10, a1: -115, f1: 0 }], props: [{ k: "plate", j: "hand1", r: 14 }],
      c: "Hinge forward with a flat back. Pull the bar to your belly button, squeeze your shoulder blades, lower with control." },
    cable_row: { anc: "hip", at: [70, 126], f: [{ t: 158, l1: 80, s1: 70, a1: 95, f1: 95 }, { t: 178, l1: 80, s1: 70, a1: -40, f1: 88 }],
      props: [...BENCH(52, 130, 36), { k: "rect", x: 142, y: 128, w: 5, h: 22 }, { k: "cable", j: "hand1", to: [176, 134] }, { k: "handle" }],
      c: "Sit tall. Pull the handle to your belly, elbows close and back, then reach forward slowly." },
    db_row: { anc: "floor", at: [86], f: [{ t: 100, l1: 10, l2: -12, a1: 0, f1: 0, a2: 0, f2: 0 }, { t: 100, l1: 10, l2: -12, a1: -130, f1: 0, a2: 0, f2: 0 }],
      props: [...BENCH(118, 140, 50), { k: "db", v: true }],
      c: "Free hand on the bench, back flat. Pull the dumbbell up to your hip, elbow close to your side, lower slowly." },
    leg_press: { anc: "hip", at: [92, 120], f: [{ t: -135, h: -150, a1: 10, f1: 60, l1: 175, s1: 85 }, { t: -135, h: -150, a1: 10, f1: 60, l1: 135, s1: 135 }],
      props: [{ k: "line", p: [100, 128, 58, 86], w: 6 }, { k: "rect", x: 86, y: 128, w: 6, h: 22 }, { k: "plat", j: "ankle1", ang: 225, f: 18, b: 6 }],
      c: "Feet flat, shoulder-width. Lower until your knees are near your chest without your lower back lifting, then push. Don't lock your knees." },
    leg_curl: { anc: "hip", at: [120, 98], f: [{ t: -90, a1: -30, f1: -10, l1: 90, s1: 90 }, { t: -90, a1: -30, f1: -10, l1: 90, s1: 175 }],
      props: [...BENCH(56, 103, 116), { k: "pad", j: "ankle1", r: 5, off: [2, 0] }],
      c: "Hips pressed into the pad. Curl your heels towards your bum, lower slowly." },
    leg_ext: { anc: "hip", at: [100, 110], f: [{ l1: 90, s1: 5, a1: 10, f1: 30 }, { l1: 90, s1: 85, a1: 10, f1: 30 }],
      props: [{ k: "line", p: [92, 114, 92, 64], w: 5 }, ...BENCH(86, 114, 52), { k: "pad", j: "ankle1", r: 5, off: [4, 2] }],
      c: "Pad on your lower shins. Straighten your legs, squeeze your thighs for a second, lower slowly." },
    seated_curl: { anc: "hip", at: [100, 110], f: [{ l1: 90, s1: 80, a1: 10, f1: 30 }, { l1: 90, s1: -15, a1: 10, f1: 30 }],
      props: [{ k: "line", p: [92, 114, 92, 64], w: 5 }, ...BENCH(86, 114, 52), { k: "pad", j: "ankle1", r: 5, off: [0, -6] }],
      c: "Pad just above your heels. Pull your heels down and under, lower slowly." },
    calf: { anc: "toe1", at: [112, 146], f: [{ ft1: 90 }, { ft1: 45 }], props: [],
      c: "Rise up onto your toes as high as you can, pause, lower your heels slowly." },
    seated_calf: { anc: "toe1", at: [146, 146], f: [{ l1: 90, ft1: 90, a1: 30, f1: 60 }, { l1: 90, ft1: 45, a1: 30, f1: 60 }],
      props: [{ k: "rectJ", j: "hip", x: -16, y: 4, w: 36, h: 6 }, { k: "rectJ", j: "knee1", x: -10, y: -10, w: 16, h: 6 }],
      c: "Pad on your knees. Push up onto your toes, pause, lower your heels slowly." },
    crunch: { anc: "knee1", at: [110, 146], f: [{ t: 175, a1: 135, f1: -110, l1: 0, s1: -90 }, { t: 105, a1: 65, f1: 180, l1: 0, s1: -90 }],
      props: [{ k: "cable", j: "hand1", to: [78, -14] }],
      c: "Kneel, rope by your head. Curl your chest down towards your knees using your abs, not your arms." },
    hip_thrust: { anc: "neck", at: [70, 110], f: [{ t: -130, l1: 125, s1: 30 }, { t: -92, l1: 80, s1: 0 }],
      props: [{ k: "rect", x: 30, y: 113, w: 44, h: 7 }, { k: "rect", x: 36, y: 120, w: 5, h: 30 }, { k: "rect", x: 64, y: 120, w: 5, h: 30 }, { k: "plate", j: "hip", r: 13, off: [0, -14] }],
      c: "Upper back on the bench. Drive your hips up until your body is flat from shoulders to knees, squeeze your glutes." },
    bulgarian: { anc: "ankle1", at: [120, 146], f: [{ t: 175, l1: 15, s1: -5, l2: -40, s2: -80 }, { t: 165, l1: 75, s1: -20, l2: -35, s2: -140 }],
      props: [{ k: "rect", x: 34, y: 117, w: 36, h: 6 }, { k: "rect", x: 40, y: 123, w: 5, h: 27 }, { k: "db", v: true }],
      c: "Back foot on the bench. Drop your back knee straight down, front knee over your foot, push up through your front heel." },
    pogo: { anc: "toe1", at: [112, 146], f: [{ a1: -15, f1: 60, ft1: 60 }, { dy: -14, a1: -15, f1: 60, ft1: 40 }], d: 0.22, hold: 0.05,
      c: "Small, quick bounces off the balls of your feet. Stiff ankles, barely bend your knees, spend as little time on the ground as possible." },
    box: { anc: "ankle1", at: [56, 146], mode: "loop", d: 0.5, hold: 0.25, f: [{}, { t: 135, a1: -60, f1: -50, l1: 60, s1: -30 }, { dx: 45, dy: -44, t: 165, a1: 150, f1: 160, l1: 95, s1: -10 }, { dx: 92, dy: -40, t: 150, a1: 60, f1: 80, l1: 45, s1: -20 }, { dx: 92, dy: -40 }],
      props: [{ k: "rect", x: 130, y: 107, w: 54, h: 43 }],
      c: "Swing your arms, jump up and land softly on the box in a half squat. Stand up, then step down. Never jump down." },
    sq_jump: { anc: "ankle1", at: [100, 146], mode: "loop", d: 0.45, hold: 0.3, f: [{}, { t: 135, a1: -60, f1: -50, l1: 60, s1: -30 }, { dy: -42, t: 178, a1: 160, f1: 170, l1: 4, s1: -4 }, { t: 145, a1: 40, f1: 60, l1: 45, s1: -22 }, { t: 145, a1: 40, f1: 60, l1: 45, s1: -22 }, {}],
      c: "Dip into a quarter squat and swing your arms back, then jump straight up as high as you can. Land softly in a half squat and freeze for 2 seconds before the next rep." },
    bound: { front: true, anc: "floor", at: [60], mode: "pp", d: 0.5, f: [{ rot: -8, l2: 5, s2: -5, l1: 50, s1: -20, a1: -30, f1: -10, a2: 40, f2: 50 }, { dx: 50, dy: -24, l1: 30, s1: 10, l2: 30, s2: 10, a1: 60, a2: 60, f1: 70, f2: 70 }, { dx: 100, rot: 8, l1: 5, s1: -5, l2: 50, s2: -20, a1: 40, f1: 50, a2: -30, f2: -10 }],
      c: "Push off one leg sideways, land on the other leg and hold still for 2 seconds before bounding back." },
    broad: { anc: "floor", at: [42], mode: "loop", d: 0.45, f: [{}, { t: 135, a1: -70, f1: -60, l1: 60, s1: -30 }, { dx: 55, dy: -34, t: 160, a1: 150, f1: 160, l1: 40, s1: -40 }, { dx: 110, t: 140, a1: 70, f1: 80, l1: 65, s1: -25 }, { dx: 110, t: 140, a1: 70, f1: 80, l1: 65, s1: -25 }],
      c: "Swing your arms back, then jump forward as far as you can. Land on both feet, knees soft, and hold the landing." },
    vert: { anc: "floor", at: [105], d: 0.45, f: [{ t: 140, a1: -60, f1: -50, l1: 60, s1: -30 }, { dy: -40, a1: 178, f1: 178, ft1: 30 }],
      c: "Quick dip with your arms back, then explode up, reaching as high as you can. Land quietly with soft knees." },
    hop: { anc: "floor", at: [50], mode: "loop", d: 0.45, f: [{ t: 172, l2: -10, s2: -80, a1: -20 }, { t: 140, l1: 50, s1: -25, l2: 20, s2: -60, a1: -50, f1: -40 }, { dx: 40, dy: -20, t: 160, l1: 20, s1: -30, l2: 10, s2: -70, a1: 100, f1: 110 }, { dx: 76, t: 140, l1: 50, s1: -25, l2: 20, s2: -60, a1: 60, f1: 70 }, { dx: 76, t: 140, l1: 50, s1: -25, l2: 20, s2: -60, a1: 60, f1: 70 }],
      c: "On one leg, hop forward and land on the same leg. Hold the landing for 2 seconds, knee over your toes." },
    wall: { anc: "hand1", at: [170, 48], d: 0.25, hold: 0.1, f: [{ t: 130, a1: 125, f1: 125, l1: 80, s1: -5, l2: -50, s2: -50 }, { t: 130, a1: 125, f1: 125, l1: -50, s1: -50, l2: 80, s2: -5 }],
      props: [{ k: "line", p: [177, 0, 177, 150], w: 6 }],
      c: "Lean into a wall with your body straight. Drive one knee up fast, switch legs. Stay on the balls of your feet." },
    fall: { anc: "floor", at: [44], mode: "loop", d: 0.4, f: [{}, { rot: 18 }, { dx: 22, rot: 30, l1: 75, s1: -10, l2: -30, s2: -40, a1: -50, f1: -20, a2: 60, f2: 100 }, { dx: 56, rot: 25, l1: -30, s1: -40, l2: 75, s2: -10, a1: 60, f1: 100, a2: -50, f2: -20 }, { dx: 92, rot: 22, l1: 75, s1: -10, l2: -30, s2: -40, a1: -50, f1: -20, a2: 60, f2: 100 }],
      c: "Stand tall and lean forward like a falling tree. When you have to step, sprint hard for 10 m." },
    sprint: { anc: "floor", at: [104], d: 0.28, hold: 0.04, f: [{ t: 168, l1: 75, s1: -30, l2: -30, s2: -60, a1: -60, f1: 30, a2: 60, f2: 130 }, { t: 168, l1: -30, s1: -60, l2: 75, s2: -30, a1: 60, f1: 130, a2: -60, f2: 30 }],
      c: "Tall body, drive your knees forward, pump your arms from hip to chin. Full speed, walk back to recover." },
    shuffle: { front: true, anc: "floor", at: [56], mode: "loop", d: 0.25, hold: 0.06, f: [{ l1: 20, s1: -12, l2: 20, s2: -12, a1: 35, f1: 80 }, { dx: 18, l1: 32, s1: -6, l2: 8, s2: -16, a1: 35, f1: 80 }, { dx: 36, l1: 20, s1: -12, l2: 20, s2: -12, a1: 35, f1: 80 }, { dx: 54, l1: 32, s1: -6, l2: 8, s2: -16, a1: 35, f1: 80 }, { dx: 72, l1: 20, s1: -12, l2: 20, s2: -12, a1: 35, f1: 80 }, { dx: 72, l1: 20, s1: -12, l2: 20, s2: -12, a1: 35, f1: 80 }],
      c: "From your set position, shuffle 3 quick side steps without crossing your feet, then turn and sprint 10 m." },
    footwork: { front: true, anc: "floor", at: [60], d: 0.9, f: [{ l1: 20, s1: -12, l2: 20, s2: -12, a1: 35, f1: 80 }, { dx: 50, l1: 30, s1: -8, l2: 12, s2: -16, a1: 35, f1: 80 }, { dx: 100, l1: 20, s1: -12, l2: 20, s2: -12, a1: 35, f1: 80 }],
      c: "Set position: knees bent, weight on the balls of your feet, hands ready. Shuffle sideways, feet never cross or touch." },
    catch: { anc: "floor", at: [74], d: 0.55, f: [{ t: 172, l1: 15, s1: -15, a1: 60, f1: 120, ballJ: ["hand1", [7, -2]] }, { t: 172, l1: 15, s1: -15, a1: 85, f1: 95, ball: [168, 66] }],
      props: [{ k: "line", p: [178, 0, 178, 150], w: 6 }, { k: "ball" }],
      c: "Hands in a W shape behind the ball, thumbs nearly touching. Catch it in front of your face, bring it into your chest." },
    scoop: { anc: "floor", at: [74], d: 0.7, f: [{ t: 170, l1: 15, s1: -15, a1: 20, f1: 60, ball: [190, 143] }, { t: 115, l1: 70, s1: -30, a1: 0, f1: 10, ballJ: ["hand1", [5, 0]] }],
      props: [{ k: "ball" }],
      c: "Get your body behind the ball, hands down with little fingers close, scoop it up into your chest." },
    dive: { front: true, anc: "floor", at: [70], mode: "loop", d: 0.45, f: [{ l1: 20, s1: -12, l2: 20, s2: -12, a1: 35, f1: 80, ball: [204, 92] }, { dx: 6, rot: 6, l1: 10, s1: -6, l2: 35, s2: -25, a1: 60, f1: 100, ball: [196, 100] }, { dx: 44, dy: -24, rot: 72, l1: 0, s1: 0, l2: 12, s2: 10, a1: 165, f1: 172, a2: 160, f2: 170, ballJ: ["hand1", [0, -6]] }, { dx: 62, rot: 86, l1: 0, s1: 0, l2: 15, s2: 15, a1: 165, f1: 172, a2: 160, f2: 170, ballJ: ["hand1", [0, -6]] }, { dx: 62, rot: 86, l1: 0, s1: 0, l2: 15, s2: 15, a1: 165, f1: 172, a2: 160, f2: 170, ballJ: ["hand1", [0, -6]] }],
      props: [{ k: "ball" }],
      c: "Step towards the ball, push off the near leg, hands lead. Land on your side: hip, then side, then shoulder." },
    react: { front: true, anc: "floor", at: [96], d: 0.4, f: [{ l1: 20, s1: -12, l2: 20, s2: -12, a1: 35, f1: 80, ball: [200, 40] }, { dx: 14, l1: 35, s1: -20, l2: 10, s2: -6, a1: 110, f1: 120, a2: 60, f2: 80, ballJ: ["hand1", [6, -4]] }],
      props: [{ k: "ball" }],
      c: "Stay on the balls of your feet. React to the ball, step across and get your hands to it." },
    high: { anc: "floor", at: [100], d: 0.5, f: [{ t: 172, l1: 15, s1: -15, a1: 20, f1: 60, ball: [40, 16] }, { dy: -32, t: 178, l1: 85, s1: -5, a1: 172, f1: 175, ballJ: ["hand1", [3, -8]] }],
      props: [{ k: "ball" }],
      c: "Take off from one leg, drive the other knee up to protect yourself, catch the ball at your highest point." },
    throw: { anc: "floor", at: [80], mode: "loop", d: 0.4, f: [{ t: 175, a1: -150, f1: -170, a2: 60, f2: 80, l1: 30, s1: -5, l2: -25, s2: -15, ballJ: ["hand1", [0, -6]] }, { t: 150, a1: 130, f1: 120, a2: -20, f2: -10, l1: 30, s1: -10, l2: -25, s2: -15, ball: [140, 52] }, { t: 150, a1: 100, f1: 100, a2: -20, f2: -10, l1: 30, s1: -10, l2: -25, s2: -15, ball: [204, 70] }],
      props: [{ k: "ball" }],
      c: "Overarm throw: step towards your target, arm comes over the top like a bowler, follow through." },
    lat_lunge: { front: true, anc: "floor", at: [110], d: 1.0, hold: 0.3, f: [{ l1: 22, s1: 22, l2: 22, s2: 22, a1: 30, f1: -60 }, { dx: 18, l1: 66, s1: -14, l2: 46, s2: 46, a1: 30, f1: -60 }],
      props: [{ k: "db", j: ["hand1"], v: true }],
      c: "Hold a dumbbell at your chest. Step wide to one side, sit back into that hip with the other leg straight, then push back to the middle." },
    rot_throw: { front: true, anc: "floor", at: [96], mode: "loop", d: 0.35, hold: 0.3, f: [{ rot: -6, l1: 18, s1: -10, l2: 22, s2: -14, a1: -55, f1: -70, a2: 40, f2: 55, ballJ: ["hand2", [-2, 4]] }, { rot: 6, l1: 22, s1: -14, l2: 18, s2: -10, a1: 100, f1: 105, a2: -65, f2: -75, ballJ: ["hand1", [6, -2]] }, { rot: 6, l1: 22, s1: -14, l2: 18, s2: -10, a1: 100, f1: 105, a2: -65, f2: -75, ball: [198, 70] }],
      props: [{ k: "line", p: [208, 0, 208, 150], w: 6 }, { k: "ball", r: 8 }],
      c: "Stand side-on to a wall. Turn away with the ball at your hip, then rotate hard through your hips and throw it into the wall. Catch and repeat." },
    slam: { anc: "floor", at: [96], d: 0.4, hold: 0.25, f: [{ a1: 178, f1: 178, ft1: 60, ballJ: ["hand1", [0, -9]] }, { t: 125, l1: 45, s1: -18, a1: 15, f1: 20, ball: [140, 142] }],
      props: [{ k: "ball", r: 8 }],
      c: "Lift the ball overhead on your toes, then slam it into the floor as hard as you can, bending at the hips. Pick it up and repeat." },
    pallof: { anc: "floor", at: [96], d: 0.9, hold: 0.5, f: [{ l1: 18, s1: -12, l2: 18, s2: -12, a1: 40, f1: -150 }, { l1: 18, s1: -12, l2: 18, s2: -12, a1: 90, f1: 90 }],
      props: [{ k: "handle" }],
      c: "Stand side-on to a cable at chest height. Press the handle straight out in front and hold 2 seconds. Don't let the cable twist you." },
    face_pull: { anc: "floor", at: [86], d: 0.8, hold: 0.3, f: [{ t: 182, l1: 15, l2: -10, a1: 88, f1: 90 }, { t: 182, l1: 15, l2: -10, a1: -90, f1: 115 }],
      props: [{ k: "cable", j: "hand1", to: [196, 50] }, { k: "handle" }],
      c: "Rope at face height. Pull it towards your face, elbows high, hands finishing beside your ears. Squeeze your upper back." },
    farmer: { anc: "floor", at: [104], d: 0.42, hold: 0.02, f: [{ l1: 25, s1: -5, l2: -20, s2: -25 }, { l1: -20, s1: -25, l2: 25, s2: -5 }],
      props: [{ k: "db", v: true }],
      c: "Pick up heavy dumbbells and walk tall: shoulders back, stomach tight, short quick steps. Don't let the weights swing." },
    copen: { front: true, anc: "ankle2", at: [40, 125], d: 1.2, hold: 0.8, f: [{ rot: 66, a1: 90, f1: 0, a2: 20, f2: -60 }, { rot: 74, a1: 90, f1: 0, a2: 20, f2: -60 }],
      props: [{ k: "rect", x: 14, y: 130, w: 44, h: 6 }, { k: "rect", x: 20, y: 136, w: 5, h: 14 }, { k: "rect", x: 47, y: 136, w: 5, h: 14 }],
      c: "Side plank with your top leg on a bench and your forearm on the floor. Lift your hips so your body is straight and hold." },
    bent_calf: { anc: "toe1", at: [124, 124], d: 1.3, hold: 0.3, f: [{ l1: 22, s1: -22, l2: -10, s2: -80, ft1: 115 }, { l1: 22, s1: -22, l2: -10, s2: -80, ft1: 52 }],
      props: [{ k: "rect", x: 104, y: 127, w: 40, h: 23 }, { k: "db", v: true }],
      c: "Stand on one foot on the edge of a step, knee bent. Rise as high as you can, then lower slowly until your heel is below the step." },
    slow_calf: { anc: "toe1", at: [124, 124], d: 1.4, hold: 0.3, f: [{ l2: -10, s2: -80, ft1: 52, a1: 120, f1: 110 }, { l2: -10, s2: -80, ft1: 118, a1: 120, f1: 110 }],
      props: [{ k: "rect", x: 104, y: 127, w: 40, h: 23 }, { k: "line", p: [168, 0, 168, 150], w: 6 }],
      c: "One foot on the edge of a step, knee straight, hand on a wall. Rise up, then take 3 full seconds to lower your heel below the step." },
    calf_hold: { anc: "toe1", at: [124, 124], d: 1.4, hold: 1.2, f: [{ l1: 22, s1: -22, l2: -10, s2: -80, ft1: 72, a1: 110, f1: 100 }, { l1: 22, s1: -22, l2: -10, s2: -80, ft1: 66, a1: 110, f1: 100 }],
      props: [{ k: "rect", x: 104, y: 127, w: 40, h: 23 }, { k: "line", p: [166, 0, 166, 150], w: 6 }],
      c: "One foot on a step, knee bent, heel lifted a little. Hold still and push hard into the step. Hand on a wall for balance." },
    pushup: { anc: "hand1", at: [150, 123], d: 1.1, hold: 0.25, f: [{ t: 122, l1: -58, s1: -58, a1: 20, f1: 20 }, { t: 114, l1: -66, s1: -66, a1: -45, f1: 30 }],
      props: [{ k: "rect", x: 132, y: 125, w: 46, h: 6 }, { k: "rect", x: 138, y: 131, w: 5, h: 15 }, { k: "rect", x: 166, y: 131, w: 5, h: 15 }],
      c: "Hands on a bench, just wider than your shoulders. Body straight from head to heels. Lower your chest to the bench, then push back up." },
    neg_pull: { front: true, anc: "hand1", at: [134, -8], mode: "loop", d: 2.6, hold: 0.5, f: [{ a1: 25, f1: 180 }, { a1: 160, f1: 175 }],
      props: [{ k: "line", p: [70, -8, 152, -8], w: 4 }],
      c: "Jump or step up so your chin is over the bar. Lower yourself as slowly as you can, about 5 seconds, until your arms are straight." },
    goblet: { anc: "ankle1", at: [100, 146], f: [{ a1: 20, f1: 165 }, { t: 150, a1: 40, f1: 175, l1: 75, s1: -25 }], props: [{ k: "db", v: true }],
      c: "Hold a dumbbell upright at your chest, elbows down. Sit down between your heels, chest up, knees out over your toes, then stand up." },
    chest_m: { anc: "hip", at: [100, 112], d: 1.1, f: [{ l1: 90, a1: -75, f1: 92 }, { l1: 90, a1: 88, f1: 90 }],
      props: [{ k: "line", p: [92, 116, 92, 62], w: 5 }, ...BENCH(82, 116, 34), { k: "handle" }],
      c: "Set the seat so the handles are level with the middle of your chest. Press forward until your arms are straight, then let them come back slowly." },
    db_rdl: { anc: "ankle1", at: [100, 146], f: [{}, { t: 120, a1: -20, f1: -20, l1: 30, s1: -8 }], props: [{ k: "db", v: true }],
      c: "Dumbbells in front of your thighs, knees soft. Push your hips back and slide them down to your shins until you feel your hamstrings stretch, back flat. Squeeze your glutes to stand up." },
    deadbug: { anc: "hip", at: [112, 138], d: 1.4, hold: 0.4, f: [{ t: -90, h: -90, a1: 180, f1: 180, a2: 180, f2: 180, l1: 180, s1: 90, l2: 180, s2: 90 }, { t: -90, h: -90, a1: 180, f1: 180, a2: -105, f2: -100, l1: 95, s1: 93, l2: 180, s2: 90 }],
      c: "Lie on your back, arms up, knees bent over your hips. Press your lower back into the floor and slowly lower one arm and the opposite leg, then switch." },
    cut: { front: true, anc: "floor", at: [56], d: 0.4, hold: 0.15, f: [{ l1: 20, s1: -12, l2: 20, s2: -12, a1: 35, f1: 80 }, { dx: 50, rot: 10, l1: 35, s1: -25, l2: 5, s2: 15, a1: 60, f1: 100, a2: -20, f2: 10 }, { dx: 100, rot: -14, l1: 50, s1: 18, l2: 15, s2: -15, a1: 20, f1: 60, a2: 60, f2: 100 }],
      props: [{ k: "line", p: [20, 148, 20, 152], w: 4 }, { k: "line", p: [200, 148, 200, 152], w: 4 }],
      c: "Two lines 10 m apart. Start in the middle, sprint 5 m, plant your outside foot and touch the line, sprint 10 m to the other line, touch it, and sprint back through the middle." },
    stepup: { anc: "ankle1", at: [120, 122], d: 0.8, hold: 0.3, f: [{ t: 170, l1: 70, s1: -10, l2: -8, s2: -8, a1: -20, f1: 10, a2: 20, f2: 30 }, { t: 178, l1: 0, s1: 0, l2: 95, s2: 0, a1: 60, f1: 100, a2: -40, f2: -20 }],
      props: [{ k: "rect", x: 98, y: 126, w: 52, h: 24 }],
      c: "One foot fully on a box about knee height. Push through that heel to stand up and drive your other knee up high, like a sprint stride. Step down slowly." },
    nordic: { anc: "knee1", at: [80, 144], mode: "loop", d: 2.4, hold: 0.5, f: [{ t: 180, l1: 0, s1: -90, a1: 30, f1: 120 }, { t: 125, l1: -55, s1: -90, a1: 90, f1: 110 }],
      props: [{ k: "rect", x: 60, y: 146, w: 32, h: 4 }, { k: "pad", j: "ankle1", r: 5, off: [0, -8] }],
      c: "Kneel with your ankles held under a pad or by a partner. Keep your body straight from knees to head and lower forward as slowly as you can. Catch yourself with your hands, push back up." },
    hip_cable: { anc: "ankle2", at: [104, 146], d: 0.9, hold: 0.3, f: [{ t: 180, l1: -18, s1: -18, l2: 0, s2: 0, a1: 30, f1: 60 }, { t: 180, l1: 75, s1: 5, l2: 0, s2: 0, a1: 30, f1: 60 }],
      props: [{ k: "cable", j: "ankle1", to: [26, 140] }],
      c: "Strap round your ankle, facing away from a low cable. Stand tall on the other leg and drive your knee forward and up, like a sprint stride. Lower slowly." },
    chest_pass: { anc: "floor", at: [84], mode: "loop", d: 0.3, hold: 0.35, f: [{ l1: 25, s1: -5, l2: -20, s2: -20, a1: -50, f1: 110, a2: -50, f2: 110, ballJ: ["hand1", [7, -2]] }, { t: 172, l1: 25, s1: -5, l2: -20, s2: -20, a1: 88, f1: 90, a2: 88, f2: 90, ballJ: ["hand1", [7, -2]] }, { t: 172, l1: 25, s1: -5, l2: -20, s2: -20, a1: 88, f1: 90, a2: 88, f2: 90, ball: [194, 66] }],
      props: [{ k: "line", p: [206, 0, 206, 150], w: 6 }, { k: "ball", r: 8 }],
      c: "Face a wall with the ball at your chest. Step in and push it into the wall as hard as you can, arms finishing straight. Catch it and go again." },
    layup: { anc: "floor", at: [96], d: 0.5, f: [{ t: 172, l1: 15, s1: -15, a1: 20, f1: 120, ballJ: ["hand1", [6, -4]] }, { dy: -32, t: 178, l1: 85, s1: -5, a1: 165, f1: 170, ballJ: ["hand1", [3, -8]] }],
      props: [{ k: "line", p: [170, -36, 170, 2], w: 4 }, { k: "line", p: [150, -6, 170, -6], w: 3 }, { k: "ball" }],
      c: "Take 2–3 steps, jump off one foot and drive the other knee up, reaching the ball up as high as you can like you're laying it in." },
    slide: { front: true, anc: "floor", at: [60], d: 0.9, f: [{ l1: 26, s1: -16, l2: 26, s2: -16, a1: 70, f1: 120, a2: 70, f2: 120 }, { dx: 50, l1: 36, s1: -10, l2: 16, s2: -20, a1: 70, f1: 120, a2: 70, f2: 120 }, { dx: 100, l1: 26, s1: -16, l2: 26, s2: -16, a1: 70, f1: 120, a2: 70, f2: 120 }],
      c: "Low defensive stance, hands up and wide. Slide sideways 5 m and back, pushing off the trailing foot. Feet never cross or touch." },
    neg_push: { anc: "hand1", at: [152, 144], mode: "loop", d: 2.6, hold: 0.5, f: [{ t: 117, l1: -63, s1: -63, a1: 0, f1: 0 }, { t: 104, l1: -76, s1: -76, a1: -80, f1: 30 }],
      c: "Hands on the floor just wider than your shoulders, body straight from head to heels. Lower your chest to the floor as slowly as you can, about 5 seconds. Drop your knees to get back up." },
    neg_dip: { anc: "hand1", at: [112, 92], mode: "loop", d: 2.6, hold: 0.5, f: [{ t: 172, a1: 2, f1: 2, l1: 5, s1: -50 }, { t: 160, a1: -80, f1: 0, l1: 15, s1: -60 }],
      props: [{ k: "line", p: [98, 94, 130, 94], w: 5 }, { k: "line", p: [124, 94, 124, 150], w: 4 }],
      c: "Jump or step up to the top of the bars with straight arms. Lower yourself as slowly as you can, about 5 seconds, until your upper arms are level with the floor. Step down and repeat." },
    back_ext: { anc: "ankle1", at: [40, 118], d: 1.2, hold: 0.4, f: [{ t: 135, h: 135, l1: -45, s1: -45, ft1: 45, a1: 40, f1: 170 }, { t: 12, h: 8, l1: -45, s1: -45, ft1: 45, a1: 165, f1: 40 }],
      props: [{ k: "line", p: [96, 80, 74, 102], w: 7 }, { k: "line", p: [86, 92, 86, 150], w: 5 }, { k: "line", p: [36, 126, 36, 150], w: 4 }, { k: "line", p: [36, 150, 86, 150], w: 5 }, { k: "pad", j: "ankle1", r: 5, off: [5, -6] }],
      c: "Pad just below your hip bones, feet locked in. Round your upper back slightly and lower your chest towards the floor, then squeeze your glutes to lift back up until your body is a straight line." },
    neck_curl: { anc: "hip", at: [150, 98], d: 1.2, hold: 0.4, f: [{ t: -90, h: -40, l1: 60, a1: 100, f1: 70 }, { t: -90, h: -150, l1: 60, a1: 100, f1: 70 }],
      props: [...BENCH(104, 104, 80), { k: "plate", j: "head", r: 8, off: [0, -11] }],
      c: "Lie face up with your head and neck off the end of a bench. Hold a light plate on a folded towel on your forehead. Lower your head back slowly, then bring your chin to your chest." },
    neck_ext: { anc: "hip", at: [150, 98], d: 1.2, hold: 0.4, f: [{ t: -90, h: -20, l1: 90, s1: 90, a1: 30, f1: 10 }, { t: -90, h: -115, l1: 90, s1: 90, a1: 30, f1: 10 }],
      props: [...BENCH(104, 104, 90), { k: "plate", j: "head", r: 8, off: [-2, -11] }],
      c: "Lie face down with your head off the end of a bench. Hold a light plate on a folded towel on the back of your head. Lower your chin towards your chest, then lift your head until it's in line with your body." },
    shrug: { front: true, anc: "floor", at: [110], d: 0.8, hold: 0.5, f: [{ a1: 4, f1: 4, a2: 4, f2: 4 }, { a1: 4, f1: 4, a2: 4, f2: 4, k1: 0.8, k2: 0.8 }],
      props: [{ k: "db", j: ["hand1", "hand2"], v: true }],
      c: "Stand tall holding heavy dumbbells at your sides. Lift your shoulders straight up towards your ears, hold for a second, then lower them slowly." },
    ab_wheel: { anc: "knee1", at: [62, 146], d: 1.4, hold: 0.4, f: [{ t: 125, l1: 20, s1: -90, a1: 30, f1: 30, ft1: -90 }, { t: 98, l1: -60, s1: -90, a1: 96, f1: 96, ft1: -90 }],
      props: [{ k: "pad", j: "hand1", r: 8, off: [0, 4] }],
      c: "Kneel with your hands on the wheel under your shoulders. Brace your stomach and roll forward slowly as far as you can without your lower back sagging, then pull back." },
    woodchop: { front: true, anc: "floor", at: [110], d: 0.8, hold: 0.3, f: [{ rot: -8, l1: 18, s1: -8, l2: 12, s2: -12, a1: -150, f1: -150, a2: 150, f2: 160 }, { rot: 8, l1: 22, s1: -14, l2: 18, s2: -8, a1: 40, f1: 30, a2: -30, f2: -40 }],
      props: [{ k: "cable", j: "hand1", to: [20, -24] }, { k: "handle" }],
      c: "Cable set high, stand side-on. Hold the handle with both hands and pull it down and across your body to your opposite hip, turning through your hips and stomach. Control it back up." },
    rev_crunch: { anc: "hip", at: [120, 98], d: 1.0, hold: 0.4, f: [{ t: -90, a1: -140, f1: -100, l1: 150, s1: 85 }, { t: -90, a1: -140, f1: -100, l1: -150, s1: 120, rot: 8 }],
      props: [...BENCH(46, 104, 96)],
      c: "Lie on a bench holding the end behind your head, knees bent. Curl your knees towards your chest until your hips lift off the bench, then lower slowly." },
    quad_str: { anc: "ankle2", at: [96, 146], d: 1.6, hold: 0.8, f: [{ l2: 0, s2: 0, l1: -2, s1: -168, ft1: -100, a1: -22, f1: -10, a2: 90, f2: 90 }, { l2: 0, s2: 0, l1: -14, s1: -172, ft1: -100, a1: -30, f1: -16, a2: 90, f2: 90 }],
      props: [{ k: "line", p: [150, 30, 150, 150], w: 6 }],
      c: "Hand on a wall. Hold one foot behind you and pull your heel towards your bum, knees together. Push your hip forward a little until you feel the front of your thigh stretch." },
    fig4: { anc: "hip", at: [128, 138], d: 1.6, hold: 0.8, f: [{ t: -90, h: -90, a1: 150, f1: 150, l2: 170, s2: 100, l1: 150, s1: -95 }, { t: -90, h: -90, a1: 160, f1: 120, l2: -165, s2: 120, l1: 175, s1: -80 }],
      c: "Lie on your back, cross one ankle over the other knee. Pull the bottom thigh towards your chest until you feel the stretch in the glute of the crossed leg." },
    child: { anc: "knee1", at: [96, 146], d: 1.6, hold: 0.8, f: [{ t: 82, h: 82, l1: 54, s1: -90, ft1: -90, a1: 95, f1: 92 }, { t: 85, h: 85, l1: 58, s1: -90, ft1: -90, a1: 99, f1: 95 }],
      c: "Kneel and sit back towards your heels. Reach your arms forward along the floor, then walk both hands to one side to stretch the side of your back. Breathe slowly." },
    roll_quad: { anc: "hand1", at: [176, 146], d: 1.3, hold: 0.2, f: [{ t: 90, h: 90, a1: 0, f1: 90, l1: -90, s1: -90, ft1: 0, ball: [112, 136] }, { dx: -26, t: 90, h: 90, a1: 0, f1: 90, l1: -90, s1: -90, ft1: 0, ball: [112, 136] }],
      props: [{ k: "ball", r: 10 }],
      c: "Lie face down on your forearms with the foam roller under your thighs. Roll slowly from just above your knees to your hips. Pause on any tight spot for a few breaths." },
    roll_back: { anc: "ankle1", at: [168, 146], d: 1.3, hold: 0.2, f: [{ t: -98, h: -110, l1: 120, s1: 15, a1: -150, f1: 40, ball: [92, 124] }, { dx: 14, t: -98, h: -110, l1: 120, s1: 15, a1: -150, f1: 40, ball: [92, 124] }],
      props: [{ k: "ball", r: 10 }],
      c: "Lie with the foam roller under your upper back, hands behind your head, hips lifted. Roll slowly from the bottom of your shoulder blades to the top. Keep it off your lower back and neck." },
    roll_calf: { anc: "hand1", at: [52, 146], d: 1.3, hold: 0.2, f: [{ t: -150, a1: -15, f1: -15, l1: 92, s1: 92, ft1: 180, ball: [146, 134] }, { dx: 22, t: -150, a1: -15, f1: -15, l1: 92, s1: 92, ft1: 180, ball: [146, 134] }],
      props: [{ k: "ball", r: 10 }],
      c: "Sit with the foam roller under your calves and your hands behind you. Lift your hips and roll slowly from your ankles to just below your knees. Cross one leg on top for more pressure." },
    walk: { anc: "floor", at: [104], d: 0.5, hold: 0.02, f: [{ l1: 25, s1: -5, l2: -20, s2: -25, a1: -25, f1: -10, a2: 25, f2: 40 }, { l1: -20, s1: -25, l2: 25, s2: -5, a1: 25, f1: 40, a2: -25, f2: -10 }],
      c: "An easy walk, or an easy ride on the bike. Relaxed pace, you should be able to chat the whole time." },
    cable_rot: { front: true, anc: "floor", at: [110], d: 0.45, hold: 0.35, f: [{ rot: -5, l1: 16, s1: -8, l2: 12, s2: -12, a1: -82, f1: -82, a2: 98, f2: 98 }, { rot: 5, l1: 12, s1: -12, l2: 16, s2: -8, a1: 98, f1: 98, a2: -82, f2: -82 }],
      props: [{ k: "cable", j: "hand1", to: [14, 64] }, { k: "handle" }],
      c: "Cable at chest height, stand side-on with feet wide. Arms straight in front of your chest. Turn away from the machine fast, driving with your hips, then come back slowly." },
    db_swing: { anc: "ankle1", at: [100, 146], d: 0.45, hold: 0.2, f: [{ t: 122, l1: 30, s1: -12, a1: -25, f1: -25 }, { t: 180, l1: 0, s1: 0, a1: 88, f1: 90 }],
      props: [{ k: "db", v: true }],
      c: "Hold one dumbbell by the end with both hands. Push your hips back so it swings between your legs, then snap your hips forward to swing it up to chest height. Your arms just hold on." },
    adductor: { front: true, anc: "hip", at: [110, 104], d: 1.0, hold: 0.4, f: [{ l1: 58, s1: 8, a1: 22, f1: 10 }, { l1: 9, s1: 0, a1: 22, f1: 10 }],
      props: [{ k: "rect", x: 84, y: 106, w: 52, h: 6 }, { k: "rect", x: 106, y: 112, w: 8, h: 38 }, { k: "line", p: [110, 104, 110, 52], w: 6 }, { k: "pad", j: "knee1", r: 6, off: [7, 0] }, { k: "pad", j: "knee2", r: 6, off: [-7, 0] }],
      c: "Sit with the pads on the inside of your knees, legs apart. Squeeze your legs together, pause for a second, then let them open slowly." },
    hipflex: { anc: "knee2", at: [84, 146], d: 1.6, hold: 0.8, f: [{ t: 178, l1: 82, s1: 5, l2: -5, s2: -90, a1: -30, f1: 40 }, { t: 178, l1: 94, s1: -10, l2: -25, s2: -90, a1: -30, f1: 40 }],
      c: "Back knee on the floor. Squeeze your glute on that side and shift your hips forward until you feel the front of the hip stretch." },
    ham: { anc: "ankle2", at: [70, 146], d: 1.6, hold: 0.8, f: [{ l1: 70, s1: 70, l2: 0, s2: 0, a1: 20, f1: 20 }, { t: 130, l1: 70, s1: 70, l2: 0, s2: 0, a1: 45, f1: 55 }],
      props: [{ k: "rect", x: 118, y: 106, w: 46, h: 6 }, { k: "rect", x: 124, y: 112, w: 5, h: 38 }, { k: "rect", x: 152, y: 112, w: 5, h: 38 }],
      c: "Heel on a bench, leg straight. Keep your back flat and lean forward from your hips until you feel the back of your thigh." },
    sidelunge: { front: true, anc: "floor", at: [110], d: 1.6, hold: 0.8, f: [{ l1: 25, s1: 25, l2: 25, s2: 25, a1: 30, f1: -60 }, { dx: 16, l1: 62, s1: -12, l2: 44, s2: 44, a1: 30, f1: -60 }],
      c: "Wide stance, toes forward. Bend one knee and sit back over it, other leg straight, until you feel the inner thigh stretch." },
    ninety: { anc: "hip", at: [92, 141], d: 1.4, hold: 0.6, f: [{ t: 172, a1: -35, f1: -35, l1: 140, s1: 35 }, { t: 172, a1: -35, f1: -35, l1: 95, s1: 95 }],
      c: "Sit with both knees bent at 90 degrees. Let both knees fall to one side, then lift them and let them fall to the other side. Sit tall." },
    calfwall: { anc: "floor", at: [96], d: 1.6, hold: 0.8, f: [{ t: 150, a1: 120, f1: 110, l1: 40, s1: -15, l2: -30, s2: -30 }, { t: 140, a1: 120, f1: 110, l1: 52, s1: -25, l2: -38, s2: -38 }],
      props: [{ k: "line", p: [168, 0, 168, 150], w: 6 }],
      c: "Hands on the wall, back leg straight with the heel pressed down. Lean in until you feel your calf stretch." },
    openbook: { anc: "hip", at: [140, 92], noFloor: true, d: 1.2, hold: 0.6, f: [{ t: -90, a1: 0, f1: 0, a2: 0, f2: 0, l1: 0, s1: 90 }, { t: -90, a1: 90, f1: 90, k1: 0.2, a2: 0, f2: 0, l1: 0, s1: 90 }, { t: -90, a1: 180, f1: 180, a2: 0, f2: 0, l1: 0, s1: 90 }],
      c: "Lie on your side, knees bent, arms together in front. Open the top arm over to the other side, following it with your eyes." },
    door: { anc: "floor", at: [96], d: 1.6, hold: 0.8, f: [{ a1: -90, f1: 180, l1: 10, s1: 0, l2: -8, s2: 0 }, { t: 170, a1: -110, f1: 172, l1: 22, s1: -6, l2: -14, s2: -6 }],
      props: [{ k: "line", p: [70, 30, 70, 150], w: 6 }],
      c: "Forearm on the door frame at shoulder height. Step through slowly until you feel the stretch across your chest." }
  };

  const NAMES = {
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
    "Ab wheel rollout (from your knees)": "ab_wheel", "Cable woodchopper (each side)": "woodchop", "Reverse crunch on a bench": "rev_crunch",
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
    drawFrame(svg, key, i) { const ex = prep(EX[key]); const { p, J, ball } = mix(ex, i, i, 0); let s = ex.noFloor ? "" : ln([8, 150], [212, 150], 2, "var(--line)"); const pr = ex.props || []; s += pr.filter(q => ["rect","line","cable"].includes(q.k)).map(q => prop(q, J, ball)).join(""); s += figure(J, ex.front, true, p.k1, p.k2); s += pr.filter(q => !["rect","line","cable"].includes(q.k)).map(q => prop(q, J, ball)).join(""); svg.innerHTML = s; },
    play(svg, key) {
      if (!EX[key] || players.has(svg)) return;
      players.set(svg, { key, t0: performance.now() });
      draw(svg, key, 0);
      if (!raf) raf = requestAnimationFrame(loop);
    },
    stop(svg) { players.delete(svg); }
  };
})();
