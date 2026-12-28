# Écho seul 1.1.0 · Research note

**Do nine reflecting discs help a single sensor locate a pulse?** Both tanks scored 24 out of 24. A denser test exposed misses between the points.

## Repeat one miss

Open [the map](https://pliquartz.github.io/echo-seul/#en-blind) or open `index.html` locally and choose **English**, then **Map**. At **(13, 51)** select **Replay with discs**, then **Empty**. Each tank records its own trace. Keep **Reverse** and **480**.

| Tank | Estimated peak | Field at peak | Field at source | Error in cells |
|---|---|---:|---:|---:|
| 9 discs | (20, 48) | −0.016477 | +0.016095 | √58 ≈ 7.6 |
| Empty | (13, 50) | +0.079728 | +0.079024 | 1 |

**A hit allows up to three cells of error.** With discs a slightly deeper trough beats the crest at the source in absolute value. Negating the trace flips both signs without moving the peak. A negative sign alone cannot diagnose a miss.

## Prediction and controls

The prediction required all three at 480 samples with discs. Reverse replay had to score ≥16 hits and beat the empty tank by ≥4. Forward replay had to score ≤3. The 24 sources pair each X in {12, 23, 34, 45} with each Y in {12, 24, 36, 48, 60, 72}.

| Hits out of 24 | Reverse | Forward |
|---|---:|---:|
| Empty | 24 | 0 |
| 9 discs | 24 | 1 |

The zero gap refuted the prediction. The forward control passed once at (23, 48), peaking at (22, 48).

The reverse follow-up at 480 samples **includes those 24**. Empty scored 2,747/2,747 and discs 2,730/2,747. All 17 misses lie in columns 13–15, skipped initially.

## Does every hit survive a longer recording?

[Try (45, 48)](https://pliquartz.github.io/echo-seul/#en-longer) with nine discs in reverse. Change only **Samples**.

<details>
<summary>Compare the same sources at 240 and 300 samples</summary>

Hits rise from 12 to 17. Nine persist, eight appear, three disappear (cases 16, 18 and 23) and four sources still miss. This comparison was chosen after seeing the data.

| Samples | Peak for (45, 48) | Field at peak | Error in cells |
|---:|---|---:|---:|
| 240 | (45, 48) | +0.004144 | 0 |
| 300 | (28, 73) | −0.007875 | √914 ≈ 30.2 |
| 360 | (45, 48) | +0.010679 | 0 |

At 300 the field at the source grew to +0.004268 and lost to a deeper trough. Run `node tests/pairs.cjs` to match the [verdicts](donnees/verdicts.csv) by coordinates.

</details>

## Rebuild the measurement

Use a 121 × 85 grid from (0, 0) at top left. X increases rightwards and Y downwards. For the second tank remove points on or inside these discs (X, Y, radius).

```text
(59,14,6)  (61,41,7)  (56,68,5)
(77,25,7)  (75,54,6)  (81,75,4)
(94,10,4)  (96,39,6)  (97,65,6)
```

Start with two zero fields. Use horizontal and vertical water neighbours j only. No flux crosses a wall or disc.

```text
p[i,t+1] = 2 p[i,t] − p[i,t−1] + 0.62² Σⱼ (p[j,t] − p[i,t]) + input[i,t]
```

1. Inject `(1 − 2q) exp(−q)` with `q = (π × 0.08 × (t − 16))²` at the source for steps 0–32, then zero. Record at (111, 34) before each update for steps 0–479.
2. Keep the first N samples and zero the tail. Reset the field. Inject all 480 values at the sensor in reverse or forward order.
3. At step **479 − 16 = 463**, before injection, maximise the **absolute** field over X = 9…49, Y = 9…75. Break exact ties by row then column. An all-zero field gives no estimate. Measure Euclidean distance in double precision before rounding. The last 17 playback samples remain in the CSV.

In **Mirror**, moving the sensor to (111, 42) gives [identical traces](donnees/miroir.csv) for (23, 24) and (23, 60) in the empty tank. Symmetry makes the peaks tie. The upper row wins both times.

One sensor records. Estimation also requires the simulated return field throughout the search area. Timing and geometry are known. Both passes use the same noiseless 2D grid. These counts cannot predict physical performance or separate path delays from changes in energy.

## Read the data

**Save CSV** keeps 480 rows, decimal points and the original headers in both languages. The verdict repeats on each row.

| Column | Meaning |
|---|---|
| `x,y` · `cuve` · `lecture` | Source, tank (`vide` empty or `disques` discs), replay (`inverse` reverse or `normal` forward) |
| `echantillons` · `t` | Samples kept, time index 0–479 |
| `enregistrement` · `conserve` · `rejoue` | Recording, zero-padded recording, playback |
| `pic_x,pic_y` · `erreur_cases` · `reussite` | Estimate, error in cells, hit 1 or miss 0 |

The [recordings](donnees/traces.csv) use `cas` for case number and `pression` for field value. The [verdicts](donnees/verdicts.csv) use `amplitude_absolue` for peak magnitude.

[All positions](donnees/zone.csv) · [Traces for (13, 51)](donnees/limite.csv) · [Signed fields](donnees/champs.csv) · [Run the checks](README.md#reproduce-the-calculations) · [Full French protocol](PROTOCOLE.md)

Background reading includes [Draeger and Fink on single-channel time reversal](https://journals.aps.org/prl/abstract/10.1103/PhysRevLett.79.407) and [the k-Wave circular sensor example](https://www.k-wave.org/documentation/example_pr_2D_tr_circular_sensor.php). All measurements here are synthetic.
