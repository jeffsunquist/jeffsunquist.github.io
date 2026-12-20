# Physics FRQ Problem Solver — Universal Rules

These rules govern **every** walkthrough in `solver/`, including any new forces
(`FOR`) or kinematics (`KIN`) FRQs added later. They come from the walkthrough
reviews and are written to agree with the existing course standards in `physics/standards/`
(`notation.yaml`, `formulas.yaml`, `conventions.yaml`, `rules/slides.yaml`,
`rules/handouts.yaml`).

**Authority:** where a rule below overlaps `physics/standards/`, the standard
wins. If a new FRQ seems to need an exception, fix the walkthrough or raise the
conflict — do not silently diverge from the slides/handouts standards.

Machine-checked rules are enforced by `solver/tools/validate.mjs` and
`solver/tools/smoke.mjs`; the remaining visual/judgment rules are checked in
review. Section 7 maps the rules to the layer that enforces them.

---

## 1. Problem statement and annotation

- **ANN-01 — Begin unannotated.** Every problem opens on a clean, completely
  unannotated statement with an empty work area. The first beat is a
  *read the problem* annotate beat that marks nothing. Annotations appear only
  after the reader advances.
- **ANN-02 — Slidev annotation form only.** Annotations use the same KaTeX form
  as the slides: `\overset{label}{\underline{quantity}}` (e.g.
  `\overset{m}{\underline{12\ \mathrm{kg}}}`). Before marking, the quantity is
  plain inline math. Authors write only `raw` + `label` (+ optional `plain`
  text when the unannotated wording should not be raw math, e.g. “at rest” or
  “ropes”); the renderer generates the overset/underline.
- **ANN-03 — No highlight, pills, or boxes around symbols.** No yellow
  highlighter, no colored background, no pill/badge, no drawn bubble or ring
  around a quantity or its underline.
- **ANN-04 — Annotate only givens, stated constraints, and the unknown.**
  - Label a given quantity with its symbol (e.g. `12 kg → m`).
  - Keep named symbols in the prose: write “Use \(g=9.8\,\frac{\mathrm{m}}{\mathrm{s^2}}\)”
    (not “Use 9.8…”), and annotate the whole `g=9.8...` with label \(g\),
    matching the slide example `\overset{g}{\underline{g=1.6...}}`.
  - Annotate stated conditions and named supports where helpful (e.g. “at
    rest” with \(a=0\), rope(s) with \(F_T\)).
  - Annotate the unknown where it appears — in the stem or in a question-part
    prompt (e.g. `Find the \overset{F_f}{\underline{\text{friction force}}}...`,
    “normal force” with \(F_N\), “moment” with \(\tau_{net}\)).
  - Do not annotate quantities that are not stated, and do not annotate
    concepts or extra labels as decoration.
- **ANN-05 — Annotating is a pre-solving routine, not a question part.**
  Annotate beats use `part: null`, add no work, and keep the bubble at the
  problem statement. Annotating never creates a work section or a question
  part; the Steps outline lists annotate beats under *Annotate*.
- **STMT-01 — Statement states every condition later reasoning uses.** If a
  bubble relies on a condition (e.g. “level floor”, “slides to the right”,
  “uniform sign”, “identical ropes at equal spacing”, “in free fall (air
  resistance is negligible)”, “constant velocity”), that condition must be in
  the statement or the relevant question prompt. Do not introduce new physical
  conditions inside later bubbles.
- **STMT-02 — Do not give away reasoning the walkthrough is meant to teach.**
  Keep only what the source problem states. For example, the friction FRQ does
  not say “Friction acts to the left”; students deduce that direction in the
  *Which way does friction point?* side question from the 55 N push vs. the
  20 N net force (and friction opposing sliding).

## 2. Question parts

- **PART-01 — Question parts ask things.** Every entry in `parts[]` is an
  actual question or task, starting with a task verb or question word
  (`Draw`, `Find`, `Calculate`, `Explain`, `Determine`, …). Problem-solving
  phases are **not** question parts: never use “Annotate the problem.”,
  “Equation, plug in, solve, and check.”, “Plug in…”, or “Check…” as a part.
- **PART-02 — Prompts live in the work area only.** Part prompts appear only as
  section headings above their work sections, never duplicated under the
  problem statement and never replaced by generic labels like
  “Part (a) Free-body diagram”.
- **PART-03 — All part headings are visible from step 1, with empty bodies.**
  This is what lets the pre-solving annotation step mark an unknown quantity
  inside a question prompt (and keeps the full question visible like a
  worksheet). Bodies fill in only when solving reaches that part.
- **PART-04 — Keep source points and wording faithful.** Use the approved
  source FRQ’s solving tasks, wording, and point values. If the source awards
  points for annotating, record them as `annotationPoints` (not a question
  part) so `sum(part points) + annotationPoints = problem.points` and the
  problem’s total matches the source FRQ.
- **PART-05 — Same scenario and givens across parts** (handout FRQ standard).
  A later part must not change the stated values or switch objects without
  saying so in the prompt. When the approved source introduces a new object or
  further given in a later part (e.g. the two dropped balls in Mass, Weight &
  Inertia or the added material in Friction Coefficients), keep that scenario
  change explicit in the prompt.

## 3. Student work area

- **WORK-01 — Only what a student would write.** The work area contains only:
  - the free-body diagram being built;
  - equation lines and `\boxed{…}` final calculation answers;
  - concise written answers for explain/describe/compare/why parts — plain
    student prose with inline math, written directly on the sheet (no card,
    callout, pill, or note box), answering the prompt rather than narrating
    the solution;
  - a written check line only when the FRQ asks for a check.

  Never list the givens again, never write “Goal:”, direction clues, concept
  summaries, checklists, callouts, or note boxes. Full explanation, sign
  conventions, and unit/direction checks belong in the speech bubble; for a
  conceptual part, only the concise final answer goes on the sheet.
- **WORK-02 — Free-body diagrams: object first, arrows attached.** Plain
  Slidev-style line art centered on the sheet (no card/box around it). Start
  with a small **square object** (not a detached dot) on the first beat, with
  no arrows yet. Every force arrow must start **on the object itself** — never
  floating beside it. Add arrows one at a time, except the matched vertical
  pair \(F_N\)/\(F_g\) when one balance step introduces them together. Repeated
  forces such as several identical rope tensions are still added arrow by
  arrow; all three rope tensions are vertical and attach at distinct points
  along the object’s top edge. Arrow lengths reflect known relative magnitudes
  schematically (e.g. friction shorter than the push; weight arrow about three
  times one of three equal tension arrows; tension slightly longer than weight
  when the crate accelerates upward).
- **WORK-03 — Rearrange before substituting.** Start from the governing
  equation. If the unknown is not isolated, add a separate symbolic
  rearrangement step isolating it **before** any numbers appear. Only when the
  equation is already solved for the unknown may values be substituted on the
  next line. One algebraic move per work line; show cancellation/result steps
  on their own line (e.g. \(ma=mg\), then \(a=g\) separately, then the
  numerical answer).
- **WORK-04 — Substitution, parentheses, and signs.**
  - State the positive direction before using signs (right/up/counterclockwise
    positive by default; left/down/clockwise negative).
  - Do **not** write a leading `+` on positive values: write \(55\ \mathrm{N}\),
    \(20\ \mathrm{N}\), \(24\ \mathrm{N}\), not \(+55\ \mathrm{N}\).
    Negative values keep their minus sign: \(-35\ \mathrm{N}\), \(-118\ \mathrm{N}\),
    \(-1.0\ \mathrm{N\cdot m}\).
  - Wrap substituted numbers in parentheses when plugging into an equation,
    especially negative values: \(F_T=(24\ \mathrm{N})-(-118\ \mathrm{N})\),
    \(F_f=(20\ \mathrm{N})-(55\ \mathrm{N})=-35\ \mathrm{N}\),
    \(\tau_{net}=(3.0\ \mathrm{N\cdot m})+(-1.0\ \mathrm{N\cdot m})\),
    check \((55\ \mathrm{N})+(-35\ \mathrm{N})\).
  - Interpret the sign at the end: magnitude + direction
    (`\boxed{35\ \mathrm{N}\ \text{to the left}}`,
    `\boxed{2.0\ \mathrm{N\cdot m}\ \text{counterclockwise}}`).
- **NET-01 — Choose the net-force path from the givens.** Before writing a
  net-force equation, choose the path the problem’s given values allow, and
  state that choice in the speech bubble:
  1. **Direct path — Newton’s second law.** When the problem asks for the net
     force and gives mass and acceleration (including \(a=0\) when the
     statement says at rest, constant velocity, or no vertical acceleration),
     use \(F_{net}=ma\).
  2. **Indirect path — vector sum of individual forces.** When the net force
     (or an unknown individual force) cannot be computed directly from \(ma\),
     add the individual forces from the FBD with signs:
     \(F_{net}=\sum F_i\), such as \(F_{net}=F_{push}+F_f\),
     \(F_{net}=F_T+F_g\), or \(F_{net}=F_N+F_g\).
  3. **Net force already given.** Do not recalculate it with \(ma\). Use the
     individual-force vector sum when an individual force is unknown.

  If acceleration is the unknown and the individual forces are known, take
  the indirect path to get \(F_{net}\), then solve \(F_{net}=ma\) for \(a\).
  Never mix the paths in one unexplained equation. Universal gravitation and
  moments are not net-force calculations and do not use this path choice; use
  their own governing equations (\(|F_G|=G\frac{m_1m_2}{r^2}\),
  \(\tau=Fd\), net moment \(=0\) for balance).

  - *Lifted Crate* part (c): mass and acceleration are given → direct path
    \(F_{net}=ma\). Part (d) reuses that net force with the FBD vector sum
    \(F_{net}=F_T+F_g\) to isolate tension.
  - *Friction from Net Force* part (b): net force and push are given, with no
    mass or acceleration → indirect path \(F_{net}=F_{push}+F_f\), then solve
    for friction.
  - *Hanging Sign* part (c): at rest (\(a=0\)) with known mass → direct path
    gives \(F_{net}=ma=0\ \mathrm{N}\); then the FBD vector sum
    \(F_{net}=3F_T+F_g\) gives one rope’s tension.
  - *Mass, Weight & Inertia* part (c): acceleration is the unknown and weight
    is the only force → indirect path \(F_{net}=F_g\); then Newton’s second law
    on the left and weight on the right give \(ma=mg\), so \(a=g\).
  - *Elevator Scale* part (b): mass and upward acceleration are given → direct
    path \(F_{net}=ma=84\ \mathrm{N}\) upward. Part (c) uses
    \(F_{net}=F_N+F_g\) to isolate the normal force, then Newton’s third law
    gives the force on the floor.
  - *Friction Coefficients* part (b): the crate stays on the level floor, so
    the normal force balances the weight. Find the signed weight first,
    \(F_g=-mg=-490\ \mathrm{N}\), then set \(F_N=-F_g\) and substitute to get
    \(\boxed{490\ \mathrm{N}\ \text{upward}}\). Never write \(F_N=mg\) and do
    not introduce \(F_{net,y}\). Part (e) repeats the same weight-then-balance
    route for 75 kg (\(F_g=-735\ \mathrm{N}\), \(F_N=-F_g=735\ \mathrm{N}\)),
    then finds the new friction forces directly; it is not a net-force problem.
- **WORK-05 — Signed vector sums.** Whenever NET-01 selects the indirect path,
  begin from the signed sum of the individual forces
  (\(F_{net}=F_{push}+F_f\), \(F_{net}=F_T+F_g\),
  \(F_{net}=3F_T+F_g\), \(F_{net}=F_N+F_g\), …). Never start with a
  magnitude-only subtraction. State the positive direction first, rearrange
  symbolically for the unknown, then substitute signed values. Check by
  recombining the signed forces when a check line is written.
- **WORK-06 — Written answers and checks.** Final calculation answers use
  KaTeX `\boxed{…}` with units and, for vectors, direction inside the boxed
  math. Conceptual answers use concise written lines (`type: 'text'`) with no
  box. Checks (units, direction, plausibility, substitution back into the
  original equation) are spoken in the bubble unless the FRQ asks for a
  written check; a written check uses signed values with parentheses.
- **WORK-07 — Fit on phones.** Split long equations — including scientific
  notation substitutions, products, and radicals — across lines so the work
  area never clips horizontally at 360 px. Smoke tests check every
  `.work-line` for overflow.

## 4. Speech bubble and side questions

- **BUB-01 — One bubble, moving from statement to work.** A single speech
  bubble sits below the problem statement (and any statement figure) during
  annotation. When solving begins it glides into the work area after the
  newest work item and follows each new work line/arrow. No margin notes, no
  sticky notes, no secondary note panel.
- **BUB-02 — Bubble explains one beat at a time.** Short, student-facing
  narration in the course voice. It supplies the reasoning, including the
  NET-01 path choice, sign conventions, and checks that are deliberately
  absent from the work area.
- **BUB-03 — Do not repeat the work on the sheet.** Speech bubbles offer
  helpful information: why an equation or path is chosen, how to read a graph,
  what a sign or unit means, or how to judge plausibility. They never re-display
  a full worked equation, a substituted numerical chain, or a boxed result
  already shown in the work area. Short symbolic relations are fine only when
  they explain a choice (for example NET-01 \(F_{net}=ma\) vs. the individual
  force sum, the average-velocity relation, or the inverse-square relation).
- **SIDE-01 — Side questions are bubble-only clarifications.** Labeled *Side
  question* / Clarify, they add no work, create no section, and never become a
  question part. Use them only for genuine sticking points or reasoning the
  problem requires — e.g. *Which forces belong on the diagram?*, *Does tension
  equal weight?*, *Which way does friction point?*, *Why are the three
  tensions equal?*, *Doesn’t the heavier ball fall faster?*.
- **SIDE-02 — No taxonomy detours.** Do not add contact vs. non-contact
  classifications, “balanced or unbalanced?” lessons, or other concept asides
  unrelated to the immediate decision.
- **SIDE-03 — Side questions stay inside their own part.** A side question for
  a part must follow at least one work beat in that same part, so its bubble
  appears inside that part’s work section — never inside the previous part.
  If a part starts with a side question, move it after the part’s first work
  beat. The validator checks the bubble anchor stays in the current part, and
  smoke checks the rendered bubble’s enclosing section.

## 5. Visual design and interaction

- **UI-01 — Slidev-like clean sheet.** One centered white sheet on the light
  canvas, Patrick Hand prose and KaTeX math, generous whitespace, restrained
  accent color. No dotted-paper background, equation cards, colored answer
  boxes, check-row bullets, note boxes, pills, or sticky notes. Statement
  figures (e.g. the Moments beam) are plain line art inside the statement, not
  cards.
- **UI-02 — Steps outline stays out of the way.** The step rail is a closed
  drawer opened by the top-bar **Steps** button at every viewport width. It
  lists Annotate, each solving part, sub-steps, and side questions.
- **UI-03 — Navigation stays consistent.** Previous/Next (and Finish on the
  last beat), keyboard ←/→ and Space, clickable outline jumps, hash deep
  links, finish dialog with focus trap, saved completion, `prefers-reduced-
  motion`, and responsive layouts down to 360 px. **Forward navigation scrolls
  smoothly** (one eased 420 ms controller aligned with the bubble FLIP) to keep
  the active bubble and newest work visible, and **never moves the scroll
  position backwards** — even when a shorter bubble replaces a long one or Next
  is clicked rapidly. Previous, outline jumps, replay, and deep-link loads still
  restore their view immediately. Manual wheel/touch input cancels programmatic
  scrolling. Nothing overflows horizontally.
- **UI-04 — Grade-neutral library.** Cards show topic, points, step count,
  side question count, and saved solved state. Walkthroughs are not labeled
  Grade 6 or Grade 7 and there are no grade badges, chips, or grade filters:
  every problem is available to every student. **Problem icons contain no
  arrows or arrowheads** — in physics, arrows represent vectors (force
  diagrams), never decoration. Use clean object/scene line art instead. The
  landing page and deploy wiring stay separate from content rules.

## 6. Shared course standards (authoritative: `physics/standards/`)

These come from the existing standards and apply unchanged to every
walkthrough:

- **Notation.** Weight is \(F_g=mg\) (never \(W=mg\)). Tension is \(F_T\)
  (never bare \(T\)). Push/applied forces are \(F_{push}\) / \(F_{app}\) (bare
  subscripts). Net force is \(F_{net}\). Friction forces are \(F_k\) (kinetic),
  \(F_s\)/\(F_{s,\max}\) (static), and \(F_f\) for a signed friction force;
  coefficients are \(\mu_k,\mu_s\). Moments use \(\tau=Fd\),
  \(\tau_{CCW}\), \(\tau_{CW}\), and \(\tau_{net}\), with
  \(\mathrm{N\cdot m}\). Variable subscripts stay bare (no
  `\text{}`/`\mathrm{}` subscripts). On a level floor with no other vertical
  forces, state that the normal force balances the weight, find the signed
  weight \(F_g=-mg\), then set \(F_N=-F_g\); do not write \(F_N=mg\), and no
  \(F_{net,y}\) line is needed. Weight is signed when signed components are
  used; use \(|F_g|\) or magnitude wording only when a magnitude is requested. Universal gravitation uses \(F_G\) / \(|F_G|\),
  masses \(m_1,m_2\), and lowercase \(r\); for the inverse-square comparison
  use subscripts 1 and 2 (\(F_1,r_1,F_2,r_2\)) rather than prime marks. Keep
  \(G\) symbolic in stems (never restate its numeric value) — substitute its
  value only in worked solution lines with its unit
  \(\mathrm{N}\cdot\frac{\mathrm{m^2}}{\mathrm{kg^2}}\).
- **Kinematics notation and equations.** Position is \(x\), initial position
  \(x_0\), displacement \(\Delta x=x-x_0\), distance \(d\), elapsed time \(t\)
  (never \(\Delta t\) or \(t_0\)), speed \(s\), velocity \(v\), initial
  velocity \(v_0\), change in velocity \(\Delta v=v-v_0\), average velocity
  \(\bar v=\frac{\Delta x}{t}\), and acceleration \(a=\frac{\Delta v}{t}\).
  Use the canonical equations \(s=\frac{d}{t}\),
  \(\Delta x=v_0t+\frac{1}{2}at^2\), \(v=v_0+at\), and
  \(v^2=v_0^2+2a\Delta x\). State the positive direction before using signed
  velocities, accelerations, or displacements; interpret a negative result at
  the end as magnitude + opposite direction. In free fall, choose downward or
  upward positive explicitly and use \(g=9.8\ \frac{\mathrm{m}}{\mathrm{s^2}}\).
- **Kinematics graphs.** Use \(x\)-axis “Time (s)” and \(y\)-axis “Position (m)”
  or “Velocity (\(\frac{\mathrm{m}}{\mathrm{s}}\))”. Graph axes, ticks, and grid
  lines are plain lines: **no arrowheads** (arrows are reserved for force
  diagrams). On a position-time graph, slope is velocity and steepness is
  speed; on a velocity-time graph, slope is acceleration and signed area is
  displacement. KIN graph walkthroughs use nonnegative velocity-time segments
  only, so area adds directly as eastward displacement. Graph answers for
  conceptual intervals are concise written lines; calculated distance or
  displacement uses equation lines with a boxed final answer.
- **Signs and direction.** State the positive direction before using signs.
  Scalars are described by **magnitude** only (say magnitude, never “size”);
  vector answers give **magnitude and direction** using the allowed direction
  words (up, down, left, right, North, South, East, West). Moments use
  counterclockwise/clockwise, with counterclockwise positive and clockwise
  negative.
- **Units.** Upright roman units, thin space between number and unit, every
  fraction written with `\frac` (no slash units such as `m/s` or `N/kg`),
  acceleration as \(\frac{\mathrm{m}}{\mathrm{s^2}}\), mixed units with the
  whole unit outside the fraction
  (\(\mathrm{N}\cdot\frac{\mathrm{m^2}}{\mathrm{kg^2}}\)). Coefficients of
  friction are dimensionless.
- **Earth gravity.** \(g=9.8\,\frac{\mathrm{m}}{\mathrm{s^2}}\), never 10 or
  9.81. Other bodies use their local value only when the body is named.
- **Rounding.** Follow `conventions.yaml` / `handouts.yaml`: round once at the
  end to the allowed significant figures, never pad trailing zeros; keep
  whole numbers below \(10^7\) exact; use scientific notation for exponent
  \(\ge 7\) or \(< -3\); use magnitude plus direction for negative vector
  values. Check against the approved source FRQ key (e.g. 367.5 N rounds once
  to 368 N; the asteroid mass is 300000 kg and the new separation 250 m).
- **Language.** American English only (center, meter, labeled, traveled,
  modeled, color, tire, aluminum). Say kinetic friction (not dynamic
  friction), constant velocity (not uniform motion), net force (not resultant
  force).
- **FRQ quality.** Every question is answerable, unambiguous, and
  grade-appropriate; each part asks one direct question; all parts share the
  scenario and givens; every worked answer is checked against the approved
  source FRQ key. Walkthroughs are grounded in approved FRQ fragments in
  `handouts_builder/content/questions/frq/FOR/` or
  `handouts_builder/content/questions/frq/KIN/`; the validator resolves the
  path from the source code prefix and checks source existence, approval, point
  total, and annotation not altering source facts. KIN questions stay
  middle-school appropriate: no hard negative-velocity graph segments and no
  overly algebraic invented scenarios.

## 7. How the rules are enforced

| Layer | Enforces |
|---|---|
| `solver/tools/validate.mjs` | ANN-01/02/04/05 (keys, raw/label/plain, no authored colors/underline, `part: null`), PART-01/03/04, PLACEHOLDER uniqueness across stem + prompts, WORK-01 (only math, concise written answers, or FBD), WORK-02 (FBD `object: true` first, arrows in later beats), WORK-04 (no leading `+`), SIDE-03 (side question must follow work in its own part and the bubble anchor must stay in the current part), STMT/source grounding (FOR/ or KIN/ resolved by source-code prefix), statement-figure alt/svg, no `grade` metadata, no arrows/arrowheads/polygons in problem icons (UI-04), shared notation/unit/spelling checks including \(\Delta t\), \(t_0\), \(\Delta d\), and \(v_{avg}\) bans, engine state invariants. |
| `solver/tools/smoke.mjs` | Every beat of all 14 walkthroughs on desktop and mobile: clean unannotated start, correct annotation locations (including constraints, unknowns, rope tension, the new force \(F_2\), at-rest condition, and graph unknowns), all headings visible, square FBD objects with every arrow attached and axis-aligned (all three rope tensions vertical on the object’s top edge), exact expected work-line sequence (path choice → rearrange → substitute → solve/answer → check), statement figures for the Moments beam and the two KIN graphs, bubbles sitting inside the correct part, bubble statement→work glides, smooth forward scroll sampled every frame to assert it never jumps backwards (including rapid Next and reduced motion), no overflow/clipping at 360 px and tablet widths, keyboard/drawer/finish/replay, no grade labels or grade filters, reduced motion. Also verifies NET-01 direct/indirect path reasoning and the simplified friction/gravitation/moments and six kinematics flows. |
| Review (human/agent) | STMT-01/02 content fidelity, reasoning quality, exact wording of prompts against source FRQs, visual cleanliness (UI-01), whether a side question earns its place, and whether arrow lengths reflect relative magnitudes. |

## 8. Current walkthroughs

| Problem | Source FRQ | Beats | Solving parts | Side questions |
|---|---|---|---:|---:|
| Velocity-Time Graph | `KIN-R01_q6_velocity_time_graph` | 10 | (a) speeding up · (b) slowing down · (c) constant velocity · (d) acceleration from slope · (e) displacement from area | 1 |
| Position-Time Graph | `KIN-R01_q5_position_time_graph` | 9 | (a) at rest · (b) greatest speed · (c) turnaround · (d) total distance · (e) total displacement | 1 |
| Reaction Time & Braking Distance | `KIN-R01_q4_reaction_braking` | 10 | (a) reaction displacement · (b) braking displacement · (c) total displacement | 1 |
| Free-Fall Drop | `KIN-R01_q3_free_fall_drop` | 8 | (a) ground velocity · (b) drop height for a target velocity | 0 |
| Go-Kart Slowing Down | `KIN-R01_q2_gokart_motion` | 8 | (a) signed acceleration · (b) speeding up or slowing down · (c) distance with direction | 1 |
| Three Intervals Cyclist Trip | `KIN-R01_q1_three_leg_cyclist` | 14 | (a) distance · (b) average speed · (c) displacement · (d) average velocity · (e) scalars vs. vectors | 1 |
| Moments Balance | `FOR-T03_q3_moments_balance` | 12 | (a) net moment · (b) new \(d_2\) for balance | 1 |
| Universal Gravitation | `FOR-07_solve_mass_then_distance` | 11 | (a) smaller asteroid mass · (b) new separation by the inverse-square law | 1 |
| Friction Coefficients | `FOR-T01-G7_q2_friction_coefficients` | 18 | (a) static vs. kinetic · (b) normal force · (c) \(\mu_k\) · (d) \(\mu_s\) · (e) new maximum static and kinetic friction after 25 kg is added | 1 |
| Elevator Scale | `FOR-R02-G7_q3_elevator_scale` | 11 | (a) weight · (b) net force · (c) normal force on the elevator floor | 1 |
| Hanging Sign | `FOR-T04-G6_q1_three_cable_sign` | 15 | (a) FBD · (b) weight · (c) tension in each rope | 1 |
| Mass, Weight & Inertia | `FOR-R03-G6_q2_mass_weight` | 9 | (a) weight · (b) mass vs. weight · (c) compare free-fall accelerations · (d) explain the bus passenger | 1 |
| Friction from Net Force | `FOR-25_friction_from_net_force_g6` | 13 | (a) FBD · (b) find friction force (magnitude & direction) | 1 |
| Lifted Crate | `FOR-R03-G6_q1_lifted_crate` | 15 | (a) FBD · (b) weight · (c) net force · (d) tension | 2 |

All 14 run through read → annotate → solve. Lifted Crate picks the direct
path \(F_{net}=ma\) in part (c) and then uses the individual forces
\(F_{net}=F_T+F_g\) to isolate tension in part (d). Friction from Net Force
picks the indirect vector sum \(F_{net}=F_{push}+F_f\) and rearranges for
friction. Hanging Sign uses the direct path at rest for \(F_{net}=0\), then
\(F_{net}=3F_T+F_g\) to solve for one rope’s tension; its FBD adds the three
equal tension arrows one at a time, all vertical and attached to the sign’s
square. Mass, Weight & Inertia computes weight with \(F_g=mg\); for the falling
balls it takes the indirect path \(F_{net}=F_g\), then writes \(ma=mg\), so
\(a=g\) on its own line. Elevator Scale uses the direct path for net force and
the individual forces plus Newton’s third law for the normal force. Friction
Coefficients adds a dedicated normal-force part (b): find the signed weight
\(F_g=-mg=-490\ \mathrm{N}\), set \(F_N=-F_g\), and get
\(\boxed{490\ \mathrm{N}\ \text{upward}}\) (no \(F_N=mg\), no \(F_{net,y}\)).
It then computes \(\mu_k=0.50\), \(\mu_s=0.60\), and for part (e) repeats the
signed-weight/balance route for 75 kg (\(F_g=-735\ \mathrm{N}\),
\(F_N=-F_g=735\ \mathrm{N}\)) to get \(F_k\approx368\ \mathrm{N}\) and
\(F_{s,\max}=441\ \mathrm{N}\). (The added normal-force part and simplified
part (e) are solver adaptations per review; all five parts are 1 pt so the
total remains the source FRQ’s 5 pts.)
Universal Gravitation rearranges before substituting and keeps \(G\) symbolic
in the stem; part (b) uses the inverse-square relation
\(F_1r_1^2=F_2r_2^2\) with the new force labeled \(F_2\), giving
\(r_2\approx\boxed{250\ \mathrm{m}}\). Moments Balance uses the statement beam
figure (“A beam…”, not “A light beam”), signed moments
\(\tau_{net}=\tau_{CCW}+\tau_{CW}\) with counterclockwise positive and
\(\tau_{CW}=-1.0\ \mathrm{N\cdot m}\), and sets the net moment to zero for
balance.

The six KIN walkthroughs adapt the approved old middle-school KIN test/retake
FRQs into new grounded `KIN-R01` source fragments and stay at the same level:
Three Intervals Cyclist Trip adds scalar distance and speed
(\(120+75+45=240\ \mathrm{m}\), \(s=\frac{240}{60}=4.0\ \frac{\mathrm{m}}{\mathrm{s}}\))
alongside signed vector displacement and average velocity
(\((120)+(-75)+45=90\ \mathrm{m}\) east,
\(\bar v=\frac{90}{60}=1.5\ \frac{\mathrm{m}}{\mathrm{s}}\) east); it
substitutes the signed displacements directly into the sum rather than listing
each \(\Delta x\) separately.
Go-Kart Slowing Down starts from
\(a=\frac{\Delta v}{t}=\frac{v-v_0}{t}\) and substitutes \(v\), \(v_0\), and
\(t\) directly on the next line for
\(a=-2.0\ \frac{\mathrm{m}}{\mathrm{s^2}}\) (2.0 \(\frac{\mathrm{m}}{\mathrm{s^2}}\)
west), decides slowing because acceleration opposes velocity, and uses the
average-velocity form \(\Delta x=\frac{v+v_0}{2}t\) to get
\(28\ \mathrm{m}\) east. Free-Fall Drop takes downward as negative:
\(v_0=0\), \(a=-9.8\ \frac{\mathrm{m}}{\mathrm{s^2}}\), and
\(\Delta x=-40\ \mathrm{m}\) give
\(v=-\sqrt{v_0^2+2a\Delta x}=-28\ \frac{\mathrm{m}}{\mathrm{s}}\), boxed as
\(28\ \frac{\mathrm{m}}{\mathrm{s}}\) downward. Part (b) takes signed
\(v=-40\ \frac{\mathrm{m}}{\mathrm{s}}\), rearranges
\(\Delta x=\frac{v^2-v_0^2}{2a}\approx-81.6\ \mathrm{m}\), and boxes the
height as \(81.6\ \mathrm{m}\); the former mass side question is removed.
Reaction Time & Braking Distance asks for reaction displacement
(\(\Delta x_1=v_0t=20\ \mathrm{m}\) east during the 0.80 s reaction time),
braking displacement
(\(\Delta x_2=\frac{v^2-v_0^2}{2a}=62.5\ \mathrm{m}\) east with
\(a=-5.0\ \frac{\mathrm{m}}{\mathrm{s^2}}\)), and total displacement
(\(82.5\ \mathrm{m}\) east).
Position-Time Graph reads rest (0–2 s), steepest slope (6–9 s), and turnaround
(6.0 s) from the statement graph, then adds segment distances for 10 m and
computes \(\Delta x=0-2.0=-2.0\ \mathrm{m}\), boxed as 2.0 m west.
Velocity-Time Graph reads speeding up (0–2 s), slowing down (5–7 s), and
constant velocity (2–5 s), finds slope
\(a=\frac{4.0-0}{2.0}=2.0\ \frac{\mathrm{m}}{\mathrm{s^2}}\) east, and uses the
trapezoid area from 0 s to 7 s,
\(\Delta x=\frac{1}{2}(7.0+3.0)(4.0)=20\ \mathrm{m}\) east, with the rest
segment adding zero area. Both graph walkthroughs
render plain-axis, arrow-free SVG figures in the statement and annotate the
graph unknowns in the prompts. Side questions always sit inside their own part
after work begins. The library is grade-neutral; no walkthrough is labeled
Grade 6 or Grade 7.
