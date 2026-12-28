/* Muscle map: front and back body diagrams with the worked muscles highlighted,
   plus which muscles each exercise trains and where you should feel it.
   window.MUSCLE.html(animKey) returns the panel's HTML ("" if there's no entry). */
(function () {
  const NAME = {
    neck_f: "Front of neck", neck_b: "Back of neck", traps: "Traps", chest: "Chest",
    front_delt: "Front shoulders", side_delt: "Side shoulders", rear_delt: "Rear shoulders",
    biceps: "Biceps", triceps: "Triceps", forearms: "Forearms and grip", abs: "Abs",
    obliques: "Obliques (sides of stomach)", lower_back: "Lower back", lats: "Lats (sides of back)",
    upper_back: "Upper back", glutes: "Glutes", hip_flexors: "Hip flexors", adductors: "Inner thighs",
    quads: "Quads (front of thighs)", hamstrings: "Hamstrings (back of thighs)", calves: "Calves", shins: "Shins"
  };

  // Right half of the body, in a figure about 215 tall centred on x = 0. Mirrored for the left half.
  const FRONT = [
    ["neck_f", "M3,24 L8,25 L11,34 L5,34 Z"],
    ["traps", "M8,26 L24,34 L11,34 Z"],
    ["chest", "M2,38 L24,36 L27,47 L27,56 L20,62 L2,62 Z"],
    ["front_delt", "M24,35 L31,37 L33,47 L28,54 L25,46 Z"],
    ["side_delt", "M31,37 L37,42 L39,52 L34,51 L33,47 Z"],
    ["biceps", "M29,57 L36,56 L38,72 L35,84 L31,82 L29,70 Z"],
    ["forearms", "M35,87 L41,86 L45,124 L40,126 L36,104 Z"],
    ["abs", "M2,65 L12,64 L13,104 L8,112 L2,113 Z"],
    ["obliques", "M14,63 L24,66 L23,94 L15,104 Z"],
    ["hip_flexors", "M13,108 L23,99 L25,109 L17,117 Z"],
    ["adductors", "M2,124 L14,120 L14,150 L10,153 L6,136 Z"],
    ["quads", "M16,121 L26,112 L28,138 L25,160 L16,160 L14,136 Z"],
    ["shins", "M16,168 L21,168 L21,200 L18,200 Z"],
    ["calves", "M22,168 L26,172 L24,196 L22,190 Z"]
  ];
  const BACK = [
    ["neck_b", "M2,24 L7,25 L8,33 L2,33 Z"],
    ["traps", "M1,26 L7,27 L24,34 L17,44 L8,50 L1,64 Z"],
    ["rear_delt", "M24,35 L33,37 L36,47 L29,52 L25,44 Z"],
    ["side_delt", "M33,37 L38,42 L39,52 L35,50 Z"],
    ["upper_back", "M9,49 L18,45 L27,50 L22,58 L10,57 Z"],
    ["lats", "M4,64 L22,60 L27,58 L24,84 L12,96 L5,90 Z"],
    ["lower_back", "M1,70 L6,68 L9,100 L1,104 Z"],
    ["triceps", "M29,56 L36,56 L38,80 L34,86 L30,72 Z"],
    ["forearms", "M35,87 L41,86 L45,124 L40,126 L36,104 Z"],
    ["glutes", "M2,106 L22,100 L28,114 L25,128 L4,130 Z"],
    ["adductors", "M2,131 L6,132 L9,154 L5,150 Z"],
    ["hamstrings", "M7,134 L25,132 L26,156 L17,162 L10,158 Z"],
    ["calves", "M14,168 L26,168 L27,184 L21,200 L16,188 Z"]
  ];
  const OUT = [[6, 24], [7, 31], [24, 34], [33, 37], [38, 44], [40, 60], [41, 82], [44, 100], [46, 128], [47, 140], [44, 146], [40, 146], [39, 132],
    [36, 104], [33, 86], [31, 66], [27, 60], [25, 78], [23, 96], [26, 110], [28, 124], [28, 150], [25, 166], [26, 182], [23, 204], [24, 212],
    [14, 214], [13, 206], [13, 182], [14, 164], [12, 150], [6, 126], [0, 122]];
  const outline = "M" + OUT.map(p => p.join(",")).join(" L") + " " + OUT.slice().reverse().map(p => (-p[0]) + "," + p[1]).join(" L") + " Z";

  // [main muscles, also-working muscles, where to feel it, kind: "" lift, "s" stretch, "r" foam roll]
  const M = {
    squat: ["quads glutes", "adductors lower_back abs", "Front of your thighs and your glutes. Not in your knees or lower back."],
    goblet: ["quads glutes", "adductors abs upper_back", "Front of your thighs and your glutes. Your upper back works to hold the dumbbell up."],
    deadlift: ["glutes hamstrings lower_back", "quads traps forearms lats", "Glutes, back of your thighs and along your spine. If it's mostly your lower back, the weight is too heavy."],
    rdl: ["hamstrings glutes", "lower_back forearms", "A strong stretch in the back of your thighs on the way down, glutes as you stand up."],
    db_rdl: ["hamstrings glutes", "lower_back forearms", "A strong stretch in the back of your thighs on the way down, glutes as you stand up."],
    bench: ["chest", "front_delt triceps", "Across your chest, a little in the front of your shoulders and triceps."],
    chest_m: ["chest", "front_delt triceps", "Across your chest, especially as you squeeze your arms forward."],
    incline: ["chest front_delt", "triceps", "Upper chest, just below your collarbones, and the front of your shoulders."],
    press_db: ["front_delt side_delt", "triceps traps", "The top and front of your shoulders, and the back of your arms at the top."],
    press_m: ["front_delt side_delt", "triceps traps", "The top and front of your shoulders, and the back of your arms at the top."],
    lat_raise: ["side_delt", "traps", "The outside of your shoulders. If you feel it in your neck, go lighter."],
    rear_delt: ["rear_delt", "upper_back", "The back of your shoulders and between your shoulder blades."],
    concentration: ["biceps", "forearms", "The front of the upper arm."],
    single_db_curl: ["biceps", "forearms", "The front of the upper arm."],
    single_hammer: ["biceps forearms", "", "The elbow flexors and forearm muscles."],
    single_incline: ["biceps", "forearms", "The front of the upper arm."],
    ez_curl: ["biceps", "forearms", "The front of your upper arms."],
    hammer: ["biceps forearms", "", "The front of your upper arm and the top of your forearm."],
    incline_curl: ["biceps", "forearms", "A deep stretch in your biceps at the bottom, a squeeze at the top."],
    pushdown: ["triceps", "", "The back of your upper arms."],
    oh_ext: ["triceps", "", "The back of your upper arms, with a stretch when the weight is behind your head."],
    dips: ["chest triceps", "front_delt", "Lower chest and the back of your arms. Not a pinch in the front of your shoulders."],
    neg_dip: ["chest triceps", "front_delt", "Lower chest and the back of your arms, working hard as you lower."],
    fly: ["chest", "front_delt", "A stretch across your chest as your arms open, a squeeze in the middle."],
    pushup: ["chest triceps", "front_delt abs", "Your chest and the back of your arms. Your stomach stays tight."],
    neg_push: ["chest triceps", "front_delt abs", "Your chest and the back of your arms, working hard as you lower."],
    pulldown: ["lats", "biceps upper_back rear_delt", "The sides of your back, under your armpits. Your arms are just hooks."],
    pullup: ["lats", "biceps upper_back forearms", "The sides of your back and your biceps."],
    neg_pull: ["lats", "biceps upper_back forearms", "The sides of your back and your biceps, working hard as you lower."],
    row: ["upper_back lats", "rear_delt biceps lower_back", "The middle of your back, between your shoulder blades."],
    cable_row: ["upper_back lats", "rear_delt biceps", "The middle of your back as you squeeze your shoulder blades together."],
    db_row: ["lats upper_back", "rear_delt biceps", "The side of your back, from your armpit down to your waist."],
    face_pull: ["rear_delt upper_back", "traps", "The back of your shoulders and your upper back."],
    shrug: ["traps", "forearms", "The top of your shoulders, on both sides of your neck."],
    leg_press: ["quads glutes", "adductors", "The front of your thighs and your glutes."],
    leg_ext: ["quads", "", "The front of your thighs, just above your knees."],
    leg_curl: ["hamstrings", "calves", "The back of your thighs."],
    seated_curl: ["hamstrings", "calves", "The back of your thighs."],
    nordic: ["hamstrings", "glutes calves", "The back of your thighs, working very hard as you lower."],
    hip_thrust: ["glutes", "hamstrings quads", "Your glutes, squeezing hard at the top."],
    back_ext: ["glutes hamstrings", "lower_back", "Glutes squeezing at the top, back of your thighs stretching at the bottom. Only a little in your lower back."],
    bulgarian: ["quads glutes", "adductors hamstrings", "The front thigh and glute of your front leg."],
    stepup: ["quads glutes", "hip_flexors calves", "The front thigh and glute of the leg on the box."],
    lat_lunge: ["adductors glutes quads", "", "The glute and thigh of the bent leg, and a stretch on the inside of the straight leg."],
    calf: ["calves", "", "Your calves, mostly the big muscle at the top."],
    seated_calf: ["calves", "", "The lower, deeper part of your calf (soleus)."],
    bent_calf: ["calves", "", "The lower, deeper part of your calf (soleus) and your Achilles."],
    slow_calf: ["calves", "", "Your whole calf and Achilles, especially as you lower."],
    calf_hold: ["calves", "", "Your lower calf and Achilles, burning steadily."],
    crunch: ["abs", "obliques", "Your stomach, curling down. Not your arms or hips."],
    leg_raise: ["abs", "hip_flexors", "Your lower stomach, below your belly button, plus the front of your hips."],
    rev_crunch: ["abs", "hip_flexors", "Your lower stomach, below your belly button."],
    knee_raise: ["abs hip_flexors", "forearms", "Your lower stomach. Your grip and forearms hold you up."],
    deadbug: ["abs", "hip_flexors obliques", "Deep in your lower stomach, with your lower back pressed down."],
    ab_wheel: ["abs", "lats front_delt obliques hip_flexors", "Your whole stomach working hard to stop your back sagging. Not in your lower back."],
    woodchop: ["obliques", "abs front_delt", "The sides of your stomach as you turn."],
    pallof: ["obliques abs", "front_delt", "The sides of your stomach, fighting the twist."],
    rot_throw: ["obliques abs", "glutes front_delt", "The sides of your stomach and your hips turning."],
    slam: ["abs lats", "triceps front_delt glutes", "Your stomach and back as you crunch down hard."],
    copen: ["adductors obliques", "abs", "The inside of your top leg's thigh and the side of your stomach."],
    farmer: ["forearms traps", "abs obliques calves", "Your grip, the top of your shoulders, and your stomach staying tight."],
    neck_curl: ["neck_f", "", "The front and sides of your neck."],
    neck_ext: ["neck_b", "traps", "The back of your neck."],
    hip_cable: ["hip_flexors", "abs quads", "The front of the hip of the moving leg."],
    chest_pass: ["chest triceps", "front_delt abs", "Your chest and the back of your arms, snapping the ball out."],
    pogo: ["calves", "shins", "Your calves and Achilles, like springs."],
    sq_jump: ["quads glutes calves", "hamstrings", "Your thighs and glutes driving you up, and your calves on the landing."],
    box: ["quads glutes calves", "hamstrings", "Your thighs and glutes driving you up."],
    bound: ["glutes quads adductors", "calves obliques", "The glute and thigh of the leg you push off and land on."],
    broad: ["glutes quads hamstrings", "calves", "Your glutes and thighs."],
    vert: ["quads glutes calves", "hamstrings", "Your thighs, glutes and calves exploding up."],
    hop: ["quads glutes calves", "", "The thigh, glute and calf of the hopping leg."],
    layup: ["quads glutes calves", "hip_flexors", "The thigh, glute and calf of the take-off leg."],
    wall: ["hip_flexors abs", "calves glutes", "The front of your hips, driving your knees up."],
    fall: ["glutes hamstrings calves", "quads hip_flexors", "Your glutes and the back of your legs pushing you forward."],
    sprint: ["hamstrings glutes hip_flexors", "calves quads", "Your hamstrings and glutes. Stop if you feel a sharp pull in the back of your thigh."],
    shuffle: ["glutes quads adductors", "calves", "The outside of your hips and your thighs."],
    footwork: ["glutes quads", "calves adductors", "The outside of your hips and your thighs, staying low."],
    slide: ["glutes quads adductors", "calves", "The outside of your hips and your thighs, burning."],
    cut: ["quads glutes adductors", "calves hamstrings", "Your thighs and glutes as you plant and push off."],
    catch: ["forearms", "chest triceps", "Your hands and forearms soaking up the ball."],
    scoop: ["hamstrings lower_back", "forearms", "The back of your legs as you get down to the ball."],
    dive: ["obliques glutes adductors", "front_delt", "Your hips and side pushing you across."],
    react: ["quads glutes", "calves", "Your legs staying springy and ready."],
    high: ["quads glutes calves", "hip_flexors abs", "Your take-off leg, and your hips driving the knee up."],
    throw: ["front_delt chest triceps", "obliques lats", "Your shoulder and chest, with your stomach turning."],
    hipflex: ["hip_flexors quads", "", "The front of the hip of the back leg.", "s"],
    ham: ["hamstrings", "calves", "The back of the thigh of the leg on the bench.", "s"],
    sidelunge: ["adductors", "", "The inside of the straight leg's thigh.", "s"],
    ninety: ["glutes hip_flexors", "adductors", "The outside and front of your hips.", "s"],
    calfwall: ["calves", "", "The calf of the back leg.", "s"],
    openbook: ["upper_back chest", "", "Your upper back turning and the front of your chest opening.", "s"],
    door: ["chest front_delt", "", "Across your chest and the front of your shoulder.", "s"],
    quad_str: ["quads hip_flexors", "", "The front of the thigh of the leg you're holding.", "s"],
    fig4: ["glutes", "", "The glute of the crossed leg.", "s"],
    child: ["lats lower_back", "", "The sides of your back and your lower back.", "s"],
    walk: ["quads glutes calves", "hamstrings", "Easy, relaxed work in your legs. Your sore muscles should feel looser afterwards."],
    cable_rot: ["obliques abs", "glutes front_delt", "The sides of your stomach and your hips turning."],
    db_swing: ["glutes hamstrings", "lower_back forearms abs", "Your glutes and the back of your thighs snapping forward. Not your arms or lower back."],
    adductor: ["adductors", "", "The inside of your thighs, squeezing."],
    roll_quad: ["quads", "", "The front of your thighs. Pause on tight spots.", "r"],
    roll_back: ["upper_back", "", "Between and around your shoulder blades.", "r"],
    roll_calf: ["calves", "", "Your calves, from ankle to just below the knee.", "r"]
  };

  function figure(list, x, P, S) {
    const cls = id => P.has(id) ? "mu-p" : S.has(id) ? "mu-s" : "mu-m";
    let s = `<g transform="translate(${x},14)"><path class="mu-b" d="${outline}"/><circle class="mu-b" cx="0" cy="12" r="11"/>`;
    for (const [id, d] of list) s += `<path class="${cls(id)}" d="${d}"/><path class="${cls(id)}" d="${d}" transform="scale(-1,1)"/>`;
    if (list === FRONT) s += `<path class="mu-l" d="M0,65 V112 M-12,78 H12 M-12,90 H12 M-12,101 H12"/>`;
    else s += `<path class="mu-l" d="M0,26 V104"/>`;
    return s + "</g>";
  }

  let styled = false;
  function addStyle() {
    if (styled) return; styled = true;
    const st = document.createElement("style");
    st.textContent = `.mus{margin-top:8px;background:var(--card);border-radius:10px;padding:10px 12px;font-size:15px}
.mus svg{display:block;width:100%;max-width:340px;height:auto;margin:0 auto}
.mu-b{fill:light-dark(#e3e4e8,#2a2c31)}.mu-m{fill:light-dark(#c6c9d0,#41444c);stroke:var(--card);stroke-width:1.1}
.mu-p{fill:#d62828;stroke:var(--card);stroke-width:1.1}.mu-s{fill:#f5a35c;stroke:var(--card);stroke-width:1.1}
.mu-l{fill:none;stroke:var(--card);stroke-width:1.1}.mus .lab{font:600 12px Barlow,system-ui,sans-serif;fill:var(--mute)}
.mus p{margin:6px 0 0}.mus .sw{display:inline-block;width:11px;height:11px;border-radius:3px;margin:0 4px -1px 0}`;
    document.head.appendChild(st);
  }

  window.MUSCLE = {
    has: key => !!M[key],
    main: key => { const m = M[key]; return m ? m[0].split(" ").filter(Boolean).map(id => NAME[id]).join(", ") : ""; },
    html(key) {
      const m = M[key]; if (!m) return "";
      addStyle();
      const P = new Set(m[0].split(" ").filter(Boolean)), S = new Set(m[1].split(" ").filter(Boolean)), kind = m[3] || "";
      const names = set => [...set].map(id => NAME[id]).join(", ");
      const main = kind === "s" ? "Stretches" : kind === "r" ? "Rolls" : "Main";
      const feel = kind === "s" ? "Feel the stretch" : kind === "r" ? "Feel it" : "Feel it";
      const svg = `<svg viewBox="0 0 300 250" role="img" aria-label="Muscles worked: ${names(P)}${S.size ? "; also " + names(S) : ""}">`
        + figure(FRONT, 75, P, S) + figure(BACK, 225, P, S)
        + `<text class="lab" x="75" y="246" text-anchor="middle">Front</text><text class="lab" x="225" y="246" text-anchor="middle">Back</text></svg>`;
      return `<div class="mus">${svg}<p><span class="sw" style="background:#d62828"></span><b>${main}:</b> ${names(P)}</p>`
        + (S.size ? `<p><span class="sw" style="background:#f5a35c"></span><b>Also works:</b> ${names(S)}</p>` : "")
        + `<p><b>${feel}:</b> ${m[2]}</p></div>`;
    }
  };
})();
