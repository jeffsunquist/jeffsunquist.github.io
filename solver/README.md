# Physics FRQ Problem Solver — prototype

An animated, click-through walkthrough for forces (`FOR`) and kinematics
(`KIN`) free-response questions, styled after the Slidev worked-example slides:
a clean sheet, inline overset/underline annotations, plain line-art free-body
diagrams and motion graphs, boxed answers in the math itself, and one speech
bubble that moves from the problem statement into the workspace.

**Universal content rules for every walkthrough live in [`RULES.md`](./RULES.md).**
Read that before authoring a new FRQ; it mirrors the shared course standards in
`physics/standards/` and records every solver-specific rule (annotation style,
question parts, net-force path choice, rearrange-before-substitute, square FBD
objects with attached arrows, bubble behavior, side questions, grade-neutral
visual rules, and the validator coverage table).

This prototype ships **14 walkthroughs** in reverse chronological order
(newest first): six middle-school kinematics FRQs followed by eight forces FRQs:

| Problem | Topic | Source FRQ | Beats | Side questions |
|---|---|---|---:|---:|
| Velocity-Time Graph | KIN | `KIN-R01_q6_velocity_time_graph` | 10 | 1 |
| Position-Time Graph | KIN | `KIN-R01_q5_position_time_graph` | 9 | 1 |
| Reaction Time & Braking Distance | KIN | `KIN-R01_q4_reaction_braking` | 10 | 1 |
| Free-Fall Drop | KIN | `KIN-R01_q3_free_fall_drop` | 8 | 0 |
| Go-Kart Slowing Down | KIN | `KIN-R01_q2_gokart_motion` | 8 | 1 |
| Three Intervals Cyclist Trip | KIN | `KIN-R01_q1_three_leg_cyclist` | 14 | 1 |
| Moments Balance | FOR | `FOR-T03_q3_moments_balance` | 12 | 1 |
| Universal Gravitation | FOR | `FOR-07_solve_mass_then_distance` | 11 | 1 |
| Friction Coefficients | FOR | `FOR-T01-G7_q2_friction_coefficients` | 18 | 1 |
| Elevator Scale | FOR | `FOR-R02-G7_q3_elevator_scale` | 11 | 1 |
| Hanging Sign | FOR | `FOR-T04-G6_q1_three_cable_sign` | 15 | 1 |
| Mass, Weight & Inertia | FOR | `FOR-R03-G6_q2_mass_weight` | 9 | 1 |
| Friction from Net Force | FOR | `FOR-25_friction_from_net_force_g6` | 13 | 1 |
| Lifted Crate | FOR | `FOR-R03-G6_q1_lifted_crate` | 15 | 2 |

Walkthroughs are **grade-neutral**: the library has no Grade 6/7 badges, chips,
or filters, so every problem is available to every student. Problem-card icons
are plain object/scene line art with **no arrows or arrowheads** — arrows are
reserved for force diagrams, never decoration. The same rule applies to graph
axes and thumbnails: plain axis/line art only, no arrowheads or `<polygon>`
markers. Source IDs stay in metadata only for validation. The Hanging Sign
source FRQ calls the supports “cables”; the walkthrough says “ropes” throughout
for the same scenario.

The six KIN source fragments live under
`handouts_builder/content/questions/frq/KIN/` (new `KIN-R01` series, modeled on
the approved old KIN test/retake FRQs) in the builder format with approved
flags, valid KIN LOs, and matching points/keys. #1–#3 adapt
`KIN-05_06_11_15_26_29_three_intervals_car_retake`,
`KIN-20_44_48_g7_motion`, and `KIN-39_47_free_fall_ground_velocity`; #4–#6 are
modeled on `KIN-39_stopping_distance`,
`KIN-49_50_51_xt_graph_read_intervals`, and
`KIN-56_57_vt_graph_area_displacement` (nonnegative velocity-time segments
only). All six stay at the middle-school level.

## How a walkthrough works

- **Opens unannotated.** Step 1 is *Read the problem*: clean statement, no
  underlines, and every question-part heading visible in the work area with an
  empty body. Annotations appear only on later annotate beats.
- **Slidev-style annotations.** Quantities use
  `\overset{label}{\underline{quantity}}` (same KaTeX form as the slides), with
  no highlighting, pills, or boxes. Unknowns can sit in a question part:
  Friction marks “friction force” with \(F_f\), Elevator Scale marks “normal
  force” with \(F_N\), and Moments marks “moment” with \(\tau_{net}\). Stated
  conditions are annotated where useful: Hanging Sign marks “at rest” with
  \(a=0\) and “ropes” with \(F_T\); Universal Gravitation marks the unknown
  mass with \(m_2\), the initial force with \(F_G\), and the new force in
  part (b) with \(F_2\). KIN walkthroughs annotate initial/final velocities,
  times, distance, speed, displacement, and graph-reading unknowns such as
  “at rest” (\(v=0\)), “constant velocity” (\(a=0\)), acceleration, and
  displacement — for example `at rest → v=0` and `constant velocity → a=0`
  in the position-time and velocity-time graph prompts.
- **Annotating is never a question part.** Annotate beats use `part: null`, add
  no work, and keep the bubble at the problem statement. All question-part
  headings stay visible from the start (bodies empty until solving starts).
- **Question parts ask things.** Friction’s solving parts are
  `(a) Draw a free-body diagram of the box.` (1 pt) and
  `(b) Find the friction force on the box. Give its magnitude and direction.`
  (3 pts). Problem-solving phases such as “Equation, plug in, solve, and check”
  are never prompt text. The source’s 1 annotation point is recorded as
  `annotationPoints: 1` so the problem still totals 5 pts. Mass, Weight &
  Inertia keeps the source’s four real parts (`Calculate`, `Explain`,
  `Compare`, `Why`), with part (c) clarified as free fall with negligible air
  resistance. Friction Coefficients has five 1-pt parts after review: (a)
  static vs. kinetic friction, (b) normal force (“Calculate the normal force
  on the crate. The normal force balances the weight.”), (c) \(\mu_k\), (d)
  \(\mu_s\), and (e) “What would the maximum static friction and kinetic
  friction be if 25 kg of material were added to the crate?” The added
  normal-force part and simplified part (e) are solver adaptations that keep
  the source total at 5 pts.
- **Work area = student work only.** Object-first, arrow-by-arrow FBDs;
  equation lines; `\boxed{…}` final calculation answers; concise written answer
  lines for `Explain`/`Compare`/`Why`/`Describe` parts; a written check line
  only when the source FRQ asks for one. No repeated givens, narration, notes,
  or checklists.
- **Free-body diagrams.** Every FBD starts with a small centered **square
  object**, and every force arrow begins on the object itself—no floating
  arrows. Lifted Crate attaches \(F_T\) to the top edge and \(F_g\) to the
  bottom edge. Friction from Net Force attaches \(F_{push}\) right, \(F_f\)
  left, \(F_N\) top, and \(F_g\) bottom. Hanging Sign adds its three equal
  \(F_T\) arrows one at a time, all vertical and attached at distinct points
  along the top edge of the sign; \(F_g\) attaches at the bottom center and is
  about three times as long as one tension arrow. Smoke tests verify every
  arrow’s start point lies on the object boundary and that rope tensions are
  vertical.
- **Net-force path is chosen from the givens (NET-01).**
  - **Direct path:** mass and acceleration are given, so use \(F_{net}=ma\).
  - **Indirect path:** add the individual forces from the FBD as signed
    vectors, e.g. \(F_{net}=F_{push}+F_f\) or \(F_{net}=F_T+F_g\).
  - **Already given:** do not recompute \(F_{net}\); use the vector sum to find
    an unknown force.
  - Lifted Crate part (c) takes the direct path \(F_{net}=ma\) because mass and
    acceleration are given; part (d) reuses that net force with
    \(F_{net}=F_T+F_g\) to isolate tension.
  - Friction from Net Force part (b) takes the indirect path because no mass
    or acceleration is given (and the net force is already given):
    \(F_{net}=F_{push}+F_f\) → \(F_f=F_{net}-F_{push}\).
  - Hanging Sign part (c) takes the direct path at rest
    (\(F_{net}=ma=0\ \mathrm{N}\)), then uses
    \(F_{net}=3F_T+F_g\) to solve for one rope’s tension.
  - Mass, Weight & Inertia part (c) takes the indirect path because
    acceleration is unknown and gravity is the only force:
    \(F_{net}=F_g\), then \(ma=mg\) (Newton’s second law on the left, weight on
    the right), a separate line \(a=g\), and the boxed value.
  - Elevator Scale part (b) uses the direct path \(F_{net}=ma=84\ \mathrm{N}\)
    upward; part (c) uses \(F_{net}=F_N+F_g\) to find the normal force, then
    Newton’s third law gives the force on the elevator floor.
  - Friction Coefficients uses the level-floor balance without \(F_{net,y}\):
    find the signed weight \(F_g=-mg=-490\ \mathrm{N}\), then set
    \(F_N=-F_g\) and substitute to get \(490\ \mathrm{N}\) upward (never
    \(F_N=mg\)). It computes \(\mu_k=0.50\) and \(\mu_s=0.60\); part (e)
    repeats the weight-then-balance route for 75 kg
    (\(F_g=-735\ \mathrm{N}\), \(F_N=-F_g=735\ \mathrm{N}\)) and finds the new
    friction forces directly.
  - Universal Gravitation and Moments Balance are not net-force problems and do
    not use NET-01; they use their own governing equations below.
- **Equation workflow.** Start from the governing equation, **rearrange for the
  unknown before substituting any numbers**, then substitute with parentheses
  around plugged-in values (especially negatives). No leading `+` on positive
  values. One algebraic move per work line. See `RULES.md` §3.
  - Friction: \(F_{net}=F_{push}+F_f\) → \(F_f=F_{net}-F_{push}\) →
    \(F_f=(20\ \mathrm{N})-(55\ \mathrm{N})=-35\ \mathrm{N}\) →
    \(\boxed{35\ \mathrm{N}\ \text{to the left}}\) → signed check.
  - Lifted part (d): \(F_{net}=F_T+F_g\) → \(F_T=F_{net}-F_g\) →
    \(F_T=(24\ \mathrm{N})-(-118\ \mathrm{N})\) →
    \(F_T=24\ \mathrm{N}+118\ \mathrm{N}\) →
    \(\boxed{142\ \mathrm{N}\ \text{upward}}\) → signed check.
  - Lifted part (d) and Elevator part (c) both keep the negative weight in
    parentheses when subtracting.
  - Hanging Sign part (c): \(F_{net}=ma=0\ \mathrm{N}\) →
    \(F_{net}=3F_T+F_g\) → \(3F_T=F_{net}-F_g\) →
    \(F_T=\frac{F_{net}-F_g}{3}\) →
    \(F_T=\frac{(0\ \mathrm{N})-(-294\ \mathrm{N})}{3}\) →
    \(\boxed{98\ \mathrm{N}\ \text{upward}}\) → check.
  - Mass, Weight & Inertia part (c): \(F_{net}=F_g\) → \(ma=mg\) →
    \(a=g\) → \(a=\boxed{9.8\ \frac{\mathrm{m}}{\mathrm{s^2}}\ \text{downward for both}}\).
  - Friction Coefficients part (b):
    \(F_g=-(50\ \mathrm{kg})(9.8\ \mathrm{m/s^2})=-490\ \mathrm{N}\) →
    \(F_N=-F_g\) → \(F_N=-(-490\ \mathrm{N})=\boxed{490\ \mathrm{N}\ \text{upward}}\).
    Then \(\mu_k=\frac{245\ \mathrm{N}}{490\ \mathrm{N}}=0.50\) and
    \(\mu_s=\frac{294\ \mathrm{N}}{490\ \mathrm{N}}=0.60\). Part (e):
    \(F_g=-(75\ \mathrm{kg})(9.8\ \mathrm{m/s^2})=-735\ \mathrm{N}\) →
    \(F_N=-F_g=-(-735\ \mathrm{N})=735\ \mathrm{N}\) →
    \(F_k=(0.50)(735\ \mathrm{N})=367.5\ \mathrm{N}\approx\boxed{368\ \mathrm{N}}\)
    and
    \(F_{s,\max}=(0.60)(735\ \mathrm{N})=\boxed{441\ \mathrm{N}}\). No
    \(F_N=mg\) or \(F_{net,y}\) appears anywhere.
  - Universal Gravitation: \(|F_G|=G\frac{m_1m_2}{r^2}\) →
    \(m_2=\frac{|F_G|r^2}{Gm_1}\) → substitute \(G\) with units →
    \(\boxed{300000\ \mathrm{kg}}\). Part (b) uses the inverse-square law:
    \(F_1r_1^2=F_2r_2^2\) →
    \(r_2=r_1\sqrt{\frac{F_1}{F_2}}\) →
    \(r_2=(4.0\times10^2\ \mathrm{m})\sqrt{\frac{1.0\times10^{-3}\ \mathrm{N}}{2.5\times10^{-3}\ \mathrm{N}}}\)
    → \(r_2\approx\boxed{250\ \mathrm{m}}\). \(G\) stays symbolic in the stem,
    and no prime-mark variables are used.
  - Moments Balance: \(\tau=Fd\) →
    \(\tau_{CCW}=F_1d_1=3.0\ \mathrm{N\cdot m}\),
    \(\tau_{CW}=-(5\ \mathrm{N})(0.20\ \mathrm{m})=-1.0\ \mathrm{N\cdot m}\) →
    \(\tau_{net}=\tau_{CCW}+\tau_{CW}\) →
    \((3.0\ \mathrm{N\cdot m})+(-1.0\ \mathrm{N\cdot m})=2.0\ \mathrm{N\cdot m}\)
    → \(\boxed{2.0\ \mathrm{N\cdot m}\ \text{counterclockwise}}\); then for
    balance \(\tau_{net}=\tau_{CCW}+\tau_{CW}=0\), \(F_1d_1=F_2d_2'\) →
    \(d_2'=\frac{F_1d_1}{F_2}\) → \(d_2'=\frac{(10\ \mathrm{N})(0.30\ \mathrm{m})}{5\ \mathrm{N}}\)
    → \(\boxed{0.60\ \mathrm{m}}\).
- **Statement figures.** Moments Balance renders a clean line-art beam/pivot
  diagram inside the problem statement (with accessible alt text), outside the
  student work area. Position-Time Graph and Velocity-Time Graph render
  plain-axis, grid-backed SVG graphs with labeled ticks and no arrowheads;
  their alt text describes each segment, and the graph line is drawn in the
  teal accent while the axes and ticks stay neutral.
- **Kinematics workflow (KIN-01).** Every KIN problem keeps the same
  read → annotate → solve flow and adds canonical middle-school kinematics:
  - Notation: \(x,x_0,\Delta x,d,t,v,v_0,s,a,\bar v\); elapsed time is always
    \(t\) (never \(\Delta t\) or \(t_0\)); displacement is \(\Delta x\) (never
    \(\Delta d\)); average velocity is \(\bar v\) (never \(v_{avg}\)). Scalars
    are described by **magnitude** only (never “size”); vectors by
    **magnitude and direction**.
  - Equations: \(s=\frac{d}{t}\), \(\bar v=\frac{\Delta x}{t}\),
    \(\Delta x=x-x_0\), \(a=\frac{\Delta v}{t}=\frac{v-v_0}{t}\),
    \(\Delta x=v_0t+\frac{1}{2}at^2\), \(v=v_0+at\), and
    \(v^2=v_0^2+2a\Delta x\). State the positive direction before signed values;
    rearrange symbolically before substituting; wrap substituted values in
    parentheses; interpret signs at the end.
  - Three Intervals Cyclist Trip: \(d=120+75+45=240\ \mathrm{m}\) and
    \(s=\frac{240}{60}=4.0\ \frac{\mathrm{m}}{\mathrm{s}}\) for scalars;
    \(\Delta x=(120)+(-75)+(45)=90\ \mathrm{m}\) east and
    \(\bar v=\frac{90}{60}=1.5\ \frac{\mathrm{m}}{\mathrm{s}}\) east for
    vectors; part (c) substitutes the signed displacements directly into the
    sum instead of listing each \(\Delta x\) on its own line, and part (e)
    writes concise scalar-vs-vector explanation lines.
  - Go-Kart Slowing Down: starts from
    \(a=\frac{\Delta v}{t}=\frac{v-v_0}{t}\) and substitutes \(v\), \(v_0\),
    and \(t\) directly on the next line to get
    \(a=-2.0\ \frac{\mathrm{m}}{\mathrm{s^2}}\), boxed as
    \(2.0\ \frac{\mathrm{m}}{\mathrm{s^2}}\) west (no separate \(\Delta v\)
    work lines); part (b) writes slowing down because acceleration is opposite
    velocity, and its side question omits a leading “No.”; part (c) uses the
    average-velocity form \(\Delta x=\frac{v+v_0}{2}t\), substituting both
    velocities and time to get \(28\ \mathrm{m}\) east.
  - Free-Fall Drop: downward negative; \(v_0=0\),
    \(a=-9.8\ \frac{\mathrm{m}}{\mathrm{s^2}}\), and \(\Delta x=-40\ \mathrm{m}\)
    give \(v=-\sqrt{v_0^2+2a\Delta x}=-28\ \frac{\mathrm{m}}{\mathrm{s}}\),
    boxed as \(28\ \frac{\mathrm{m}}{\mathrm{s}}\) downward. Part (b) takes
    signed \(v=-40\ \frac{\mathrm{m}}{\mathrm{s}}\), rearranges
    \(\Delta x=\frac{v^2-v_0^2}{2a}\approx-81.6\ \mathrm{m}\), and boxes the
    height as \(81.6\ \mathrm{m}\); its former mass side question is removed.
  - Reaction Time & Braking Distance: reaction displacement
    \(\Delta x_1=v_0t=20\ \mathrm{m}\) east; braking displacement
    \(\Delta x_2=\frac{v^2-v_0^2}{2a}=62.5\ \mathrm{m}\) east with
    \(a=-5.0\ \frac{\mathrm{m}}{\mathrm{s^2}}\); total displacement
    \(82.5\ \mathrm{m}\) east.
  - Position-Time Graph: rest 0–2 s, greatest speed 6–9 s, turnaround at
    6.0 s; distance \(0+4.0+6.0=10\ \mathrm{m}\); displacement
    \(0-2.0=-2.0\ \mathrm{m}\), boxed as 2.0 m west.
  - Velocity-Time Graph: speeding up 0–2 s, slowing down 5–7 s, constant
    velocity 2–5 s; slope
    \(a=\frac{4.0-0}{2.0}=2.0\ \frac{\mathrm{m}}{\mathrm{s^2}}\) east;
    trapezoid area from 0 s to 7 s,
    \(\Delta x=\frac{1}{2}(7.0+3.0)(4.0)=20\ \mathrm{m}\) east, with the rest
    segment adding zero area.
- **One moving speech bubble.** Sits below the statement (and statement
  figure) during annotation, glides into the work area after the newest work
  item once solving begins, and follows each new line/arrow. No margin or
  sticky notes. **Bubbles explain, not repeat:** they give reasoning, graph
  reading, sign/unit meaning, and plausibility checks rather than re-displaying
  the full worked equation or boxed result already on the sheet (RULES.md
  BUB-03).
- **Side questions are bubble-only and stay in their own part.** Short
  clarifications add no work and always follow at least one work beat in their
  own part, so the bubble appears inside that part rather than the previous
  one: *Which forces belong on the diagram?*, *Does tension equal weight?*,
  *Which way does friction point?*, *Why are the three tensions equal?*,
  *Doesn’t the heavier ball fall faster?*, *Why does the scale read more than
  the student’s weight?*, *Why don’t the coefficients of friction change?*,
  *Why does moving the asteroids closer increase the force?*, *Which way does
  each force turn the beam?*, *Why can distance be larger than displacement?*,
  *Does negative acceleration always mean slowing down?*, *Why can’t the
  reaction-time equation be used while braking?*, *How can displacement be
  smaller than distance?*, and *Why does the area under a velocity-time graph
  give displacement?*.
- **Steps drawer and scrolling.** Closed by default; **Steps** opens the
  outline (Annotate, parts, sub-steps, side questions). Previous/Next, keyboard
  arrows/Space, and deep links such as `#/lifted-crate/9` work. Forward
  navigation uses one eased 420 ms scroll controller and never scrolls upwards
  on Next—even with rapid clicks or when a shorter bubble replaces a long one;
  wheel/touch input cancels programmatic scrolling. Solved problems are stored
  in `localStorage` under `solver:completed:v1`.

## Preview locally

From the repository root (`physics/jeffsunquist.github.io`):

```bash
node solver/tools/serve.mjs          # http://localhost:8080/solver/
# or: python -m http.server 8080    # then open http://localhost:8080/solver/
```

The page must be served over HTTP (not opened as a `file://` URL) because it uses
native ES modules. KaTeX is loaded from the site's existing
`sims/vendor/katex/` folder, so no install or build step is needed.

## Check the prototype

```bash
node solver/tools/validate.mjs   # RULES.md checks: annotations, prompts, points, notation, written answers, figures, no grade metadata, source grounding
node solver/tools/smoke.mjs      # Playwright: every beat of all 14 problems on desktop + mobile + 360, FBD geometry, graph figures, FLIP bubble, screenshots
```

`smoke.mjs` serves the site root on an ephemeral port, checks there are no
runtime / KaTeX / overflow errors, verifies incremental FBD and work-line state
at every beat (including object-boundary arrow attachment, vertical rope
tensions, direct/indirect path choice, and rearrange-before-substitute order),
confirms the bubble glides from statement to work, verifies both KIN statement
graphs and every KIN work line/answer, samples forward scrolling on every
animation frame to verify smooth, non-backward motion (including rapid Next
clicks and reduced motion), asserts the library has no grade labels or grade
filters, and writes screenshots to `SOLVER_SHOTS` or `<tmp>/solver-shots`.

## How it is put together

```
solver/
  index.html              page shell + KaTeX assets
  solver.css              Slidev-like sheet, annotations, square FBD, figure, bubble, drawer, responsive rules
  engine.js               pure state derivation: buildView(problem, index)
  render.js               HTML + KaTeX rendering (statement, figure, prompts, FBD, work lines, written answers, bubble, drawer, modal)
  app.js                  hash router, step controller, bubble FLIP, scrolling, keyboard, finish dialog
  RULES.md                universal content + visual rules for all walkthroughs
  problems/
    index.js               ordered registry (also drives Next problem)
    lifted-crate.js        content for FOR-R03-G6_q1_lifted_crate
    friction-net-force.js  content for FOR-25_friction_from_net_force_g6
    mass-weight-inertia.js content for FOR-R03-G6_q2_mass_weight
    hanging-sign.js        content for FOR-T04-G6_q1_three_cable_sign
    elevator-scale.js      content for FOR-R02-G7_q3_elevator_scale
    friction-coefficients.js content for FOR-T01-G7_q2_friction_coefficients
    universal-gravitation.js content for FOR-07_solve_mass_then_distance
    moments-balance.js     content for FOR-T03_q3_moments_balance
    three-leg-cyclist.js   content for KIN-R01_q1_three_leg_cyclist
    gokart-motion.js       content for KIN-R01_q2_gokart_motion
    free-fall-drop.js      content for KIN-R01_q3_free_fall_drop
    reaction-braking.js    content for KIN-R01_q4_reaction_braking
    position-time-graph.js content for KIN-R01_q5_position_time_graph
    velocity-time-graph.js content for KIN-R01_q6_velocity_time_graph
  assets/
    PatrickHand-Regular.ttf
  tools/
    validate.mjs           content + structure validator
    smoke.mjs              browser walkthrough checks + screenshots
    serve.mjs              zero-dependency local preview server
```

Everything visible at step `N` is derived from beats `0…N`. Moving forward one
step animates only what is new and glides the bubble to its new home. Previous,
replays, and jumps from the Steps drawer restore state immediately without
replaying animations.

## Adding another FRQ walkthrough

Read [`RULES.md`](./RULES.md) first, then:

1. Create `problems/<id>.js` exporting one problem object (copy an existing one).
   Do **not** add a `grade` field; walkthroughs are grade-neutral.
2. Define `annotations` (`key: { raw, label, plain? }`) and put `[[key]]`
   placeholders once each across `stem` and `parts[].prompt`. The renderer swaps
   `raw` → `\overset{label}{\underline{raw}}` when an annotate beat marks that
   key (and uses `plain` while unannotated if provided). Inline `\( … \)` math in
   the stem or a prompt is also supported. Do not author
   `\overset`/`\underline`, colors, or boxes yourself.
3. List **only actual solving tasks** in `parts[]` with
   `{ id, label, points, prompt }`. Prompts start with a task verb/question word
   and appear as work-section headings from step 1. If the source FRQ awards
   points for annotating, record them as `annotationPoints` instead of adding
   an annotation part; part points plus `annotationPoints` must equal
   `problem.points`.
4. Optional statement figure: add
   `figure: { svg: '<svg …>…</svg>', alt: 'accessible description' }`. It
   renders inside the statement, never in the work area. For KIN graphs use
   plain axes, ticks, and labels with no arrowheads (see `position-time-graph.js`
   and `velocity-time-graph.js`).
5. Write `steps[]` in order. Every beat has `id`, `kind`, `part`, `phase`
   (`annotate`, `diagram`, `equation`, `solve`, `check`, `explain`), `title`,
   and `say` (speech-bubble text with `\( … \)` inline math):
   - `kind: 'annotate'` introduces/marks the statement, adds no work, and keeps
     the bubble at the statement. `part` must be `null`. Annotate beats come
     first, and the first beat must mark nothing so every problem opens on an
     unannotated statement.
   - `kind: 'step'` and `kind: 'sub'` add student work via `work[]`. A `sub`
     must follow a top-level `step` in the same part. Before the first
     net-force line, state the NET-01 path choice in `say` (direct
     \(F_{net}=ma\) when mass and acceleration are given; indirect signed
     vector sum when individual forces are known or \(F_{net}\) is already
     given). KIN calculation steps state the positive direction before signed
     values, start from the canonical equation, and rearrange symbolically for
     an unknown before numbers are substituted; substitute with parentheses;
     show cancellation lines separately; box the final calculation answer; add
     a check when the part asks for it. KIN graph-reading answers for
     intervals and turnaround use concise `type: 'text'` lines, while
     calculated distance or displacement uses equation lines with a boxed
     answer.
   - `kind: 'side'` is a bubble-only side question; it must not add work,
     never opens a new part, and must come after at least one work beat in its
     own part so its bubble never appears inside the previous part.
6. `work[]` items are deliberately limited to expected student work:
   - `{ type: 'math', tex: '…' }` — one display-math line; final calculation
     answers use `\boxed{…}` with units and direction, and a written check line
     only when the FRQ asks for one.
   - `{ type: 'text', html: '…' }` — one concise written-answer line for an
     explain/describe/compare/why part: plain prose + inline math, no HTML
     markup, no box.
   - `{ type: 'fbd', id, object: true }` for the first call on a diagram, then
     `{ type: 'fbd', id, add: [{ dir: 'up'|'down'|'left'|'right', label: 'F_T',
     slot?, length? }] }` in later beats. The first call draws the square
     object only; every arrow starts on the object boundary. Add arrows one at
     a time (except the matched vertical pair \(F_N\)/\(F_g\) when one balance
     step introduces them together). `slot` spaces parallel arrows (e.g. −1,
     0, 1 for three vertical rope tensions); `length` scales arrow length
     relative to the default.
7. Register the problem in `problems/index.js` and run the validator + smoke
   test; review the new screenshots against `RULES.md` (including 360 px
   overflow checks).

## Deployment

`scripts/deploy.sh` copies the runtime Solver files (`index.html`,
`solver.css`, `app.js`, `engine.js`, `render.js`, `problems/`, and `assets/`)
into `dist/solver/` for both full and `SKIP_DECKS=1` builds; dev docs and
`tools/` are not published. The landing page’s Problem Solving & Free-Body
Diagrams band links to `/solver/` from a large card in the lower-left corner.
