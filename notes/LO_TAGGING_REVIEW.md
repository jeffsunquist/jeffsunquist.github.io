# LO tagging review — 2026-10-18

Review notes for tomorrow. All changes are in the slide frontmatter (and three
new slides); no slide body content was changed except the three new acceleration
slides. Each new slide is its own fragment file (one slide per file). The
working tree is uncommitted.

## New slides to review

1. **`slides/kin/constant-acceleration.md`** — LO **KIN-47**
   - Defines constant acceleration as “velocity changes by the same amount each
     second.”
   - States free fall near Earth: *a* = *g* ≈ 9.8 m/s² downward, and that a
     falling object gains ≈ 9.8 m/s of speed each second.
   - Imported into KIN-03 G6/G7 after `what-is-acceleration.md`.

2. **`slides/kin/example-acceleration.md`** — LOs **KIN-44, KIN-45**
   - 5 m/s → 25 m/s in 4 s ⇒ *a* = 5 m/s² (given *v₀*, *v*, *t*).
   - Your `zoom: 0.94` and mark edits are preserved.

3. **`slides/kin/example-acceleration-from-rest.md`** — LOs **KIN-44, KIN-45**
   - From rest → 6 m/s in 3 s ⇒ *a* = 2 m/s².
   - Your `zoom: 0.90` and mark edits are preserved.
   - Imported into KIN-03 G6/G7 after `example-acceleration.md`.

Preview:
```bash
npx slidev KIN-L03_Acceleration_G6.md
```

## Tags added to existing slides

**KIN-01**
- `scalars-vectors.md`: +KIN-03, KIN-04, KIN-05
- `frames-of-reference.md`: +KIN-08
- `frame-of-reference-example.md`: +KIN-08
- `vector-addition.md`: +KIN-07

**KIN-02**
- `speed-velocity-equations.md`: +KIN-14, KIN-31, KIN-35
- `example-displacement.md`: +KIN-14, KIN-20
- `example-speed.md`: +KIN-34
- `example-velocity.md`: +KIN-14, KIN-34

**KIN-03**
- `speeding-up-slowing-down.md`: +KIN-46, KIN-48
- `what-is-acceleration.md`: +KIN-42, KIN-43 (tags only — the equation and units
  were already on the slide)

**SCI-01**
- `scientific-statement.md`: +SCI-14
- `scientific-examples.md`: +SCI-14
- `practice-scientific-statements.md`: +SCI-14

## Verification

- Lesson map rebuilt: **215 rows / 35 lessons**, `tools/lesson_map.py --check`
  clean.
- **KIN-03 now has 18 LOs.** SCI/KIN missing from slides:
  - G6: **KIN-12 only** (meters as SI unit — left as reference)
  - G7: **none**
- 24 unit tests pass.
- Slidev builds pass for both `KIN-L03_Acceleration_G6.md` and
  `KIN-L03_Acceleration_G7.md`.
- Student lesson report (`lesson_report_*.pdf`) no longer prints the Other LOs
  row; Overall is the mean of the lesson rows. The teacher Mastery tab still
  shows Other LOs for gap tracking.
- The lengthy per-LO 2-page PDF generator was removed; only the one-page lesson
  report is generated now. The lesson report bolds the student's three lowest
  lesson scores.

## Please check

- [ ] Numbers and wording in the two new acceleration slides.
- [ ] Whether KIN-47 should stay its own slide or fold into
      `what-is-acceleration.md`.
- [ ] Whether KIN-12 (meters) stays reference-only, or gets tagged on
      `distance.md` / `displacement.md` (both already state “unit is m”).
- [ ] KIN-07 is G7-only but sits on a shared slide, so it appears in the G6
      KIN-01 lesson under the “SCI/KIN use the full deck LO set” rule.
- [ ] The `acceleration-equation-units.md` reference slide is still unimported;
      KIN-42/43 are now covered by `what-is-acceleration.md`, so it can stay out
      of the decks.

## Notes

- The slides' `LO:` lists now drive the handouts app's lesson-level mastery map
  (`physics/shared/lessons/lesson_lo_map.csv`); regenerate with
  `cd /mnt/d/code/physics/handouts && venv/bin/python tools/lesson_map.py`.
- Reference facts (units/equation lists) stay on the formula sheet; calculation
  LOs belong on worked-example slides — documented in the slides repo's
  `AGENTS.md`.
