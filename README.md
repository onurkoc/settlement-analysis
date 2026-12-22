# Settlement Analysis

Browser app for the settlement trough above one or two tunnels and the
damage category of a building next to or above them.

**Open the app: <https://settlement.onurkoc.net/>**

No installation, no account. Everything is calculated in the browser;
no data is uploaded.

![Settlement Analysis, one tunnel, building over the axis](docs/screenshots/web/desktop_1tunnel.png)

> For preliminary studies. The app does not replace a project-specific
> assessment. An independent check by the author with other programs is
> still pending, see [Validation](#validation).

## What it does

- **Settlement trough** for one or two tunnels, each with its own axis
  depth, diameter, volume loss and trough width factor: settlement,
  horizontal displacement, slope, horizontal strain, inflection points.
- **Building damage** after Boscardin & Cording (1989) and Cording et
  al. (2010): tilt, angular distortion, lateral strain, principal
  extension strain, damage category 0 to 5 with typical crack width.
- **First-stage screening** with the limits of Rankin (1988).
- **Export**: CSV (inputs, results, curves), plots as PNG, and a link
  that contains all inputs.

| Two tunnels | Fields b = 5 m | Phone | Dark mode |
| --- | --- | --- | --- |
| ![Two tunnels 13.5 m apart](docs/screenshots/web/desktop_2tunnels.png) | ![Fields of 5 m width](docs/screenshots/web/desktop_fields_b5.png) | ![Phone layout](docs/screenshots/web/phone_1tunnel.png) | ![Dark mode](docs/screenshots/web/desktop_dark.png) |

## How to use it

1. Enter the building: width and position, by its centre or its edges.
2. Choose one or two tunnels. For two tunnels enter the spacing c.
3. Enter for each tunnel the axis depth H, the equivalent diameter D,
   the volume loss VL and the trough width factor K. The tab
   «Information» lists guide values of VL and K.
4. Choose how the building is divided: pointwise, or in fields
   (structural bays) of width b. If the floors are tied to the walls or
   there is a grade beam, tick the option; the lateral strain is then
   set to zero.
5. Read the damage category and the governing field. Export the CSV file
   to check the calculation or to use it in a report.

## Limits

- Greenfield movements: the building follows the trough, its stiffness
  is not considered.
- Two tunnels: the troughs are added; the interaction of closely spaced
  tunnels is not considered.
- Settlement at the ground surface only, not at foundation level; no
  longitudinal trough; no deflection ratio method.
- Crown cover H − D/2 at least 1.0 m, tunnel spacing at least
  (D1 + D2)/2.
- Only extension counts; compressive lateral strain is set to zero.
- The tilt is the slope of the chord over the whole building (Cording et
  al. 2010, Fig. 5b). If the distortion concentrates in one bay and the
  rest of the building only tilts (Fig. 5a), β is underestimated;
  Cording et al. report β between 2Δ/L (Fig. 5b) and 4Δ/L (Fig. 5a).
- One field over the whole building (b = L) gives β = 0; a smaller field
  width is needed.
- The x range of the plots is fixed (−50 … 50 m). The y axes of the
  settlement trough (settlement −149 … 30 mm, depth −40 … 8 m) grow only
  if a deep tunnel or a large settlement would leave the frame. The plots cannot be moved or zoomed: only the inputs
  change them, values are read by hovering.

## Method

The same formulas are shown in the tab «Information» of the app.

### Settlement trough (`app/core/trough.js`)

Gaussian trough above each tunnel j (Peck 1969; O'Reilly & New 1982),
the troughs of two tunnels superposed. Greenfield, at the ground
surface; settlement S positive downwards. x is measured from the tunnel
axis (1 tunnel) or from the midpoint between the axes (2 tunnels),
positive to the right: x_1 = 0, or x_1,2 = ∓c/2.

```text
i_j      = K_j · H_j
Smax_j   = VL_j · π·D_j²/4 / (√(2π) · i_j)
S_j(x)   = Smax_j · exp(−(x − x_j)² / (2·i_j²))        S = Σ S_j
S'(x)    = −Σ S_j · (x − x_j) / i_j²                   (analytic)
Sh(x)    = −Σ S_j · (x − x_j) / H_j                    towards each axis, +x positive
eh(x)    = dSh/dx = Σ S_j/H_j · ((x − x_j)²/i_j² − 1)   extension positive
```

The horizontal displacement points to the tunnel axis (O'Reilly & New
1982). Grid step Δx = 0.1 m (adjustable), range ±(max|x_j| + 3·max i_j),
widened to include the building, and at least ±50 m (the fixed x range
of the plots).

### Building and damage (`app/core/building.js`, `app/core/damage.js`)

Building from xL to xR, width L, divided into n = ceil(L/b) fields of
width b_eff = L/n with edges a_k = xL + k·b_eff. «Pointwise»: b = Δx
(the limit b → 0). The building has its own grid from xL to xR, both
edges included.

```text
Ω         = (S(xR) − S(xL)) / L                         tilt
β_k       = |(S(a_k+1) − S(a_k)) / b_eff − Ω|           angular distortion
εL_k      = (Sh(a_k+1) − Sh(a_k)) / b_eff               lateral strain, extension +
εL,eff_k  = f_L · max(0, εL_k)                         compression does not count
εp_k      = εL,eff_k/2 + √((εL,eff_k/2)² + (β_k/2)²)    principal extension strain
```

εp is the maximum over θ of β·sinθ·cosθ + εL·cos²θ, with
tan 2θ = β/εL (Cording et al. 2010, Fig. 3); the derivation is in the
comment of `principalStrain()`. The field with the largest εp governs
(on a tie, the first from the left). β and εL are defined after
Franzius (2003), §2.4.1.

Damage categories (limiting tensile strain εp after Franzius 2003,
Tab. 2.3, after Boscardin & Cording 1989 and Burland 1995; crack widths
after Franzius 2003, Tab. 2.2, and Cording et al. 2010, Fig. 2):

| Category | Degree of severity | εp | Typical crack width |
| --- | --- | --- | --- |
| 0 | Negligible | 0 – 0.05 % | < 0.1 mm |
| 1 | Very slight | 0.05 – 0.075 % | < 1 mm |
| 2 | Slight | 0.075 – 0.15 % | 1–5 mm |
| 3 | Moderate | 0.15 – 0.3 % | 5–15 mm |
| 4–5 | Severe to very severe | ≥ 0.3 % | > 15 mm |

A strain equal to a limit belongs to the higher category. The limit
curves drawn in Cording et al. (2010), Fig. 2 deviate slightly from
these values at the upper two boundaries; the table values are used on
purpose. The crack widths are additional information only: the category
is defined by the ease of repair.

Screening: stage 1 of the three-stage assessment after Mair et al.
(1996) (preliminary assessment, second stage assessment, detailed
evaluation), with the limits of Rankin (1988), both as given by
Franzius (2003), §2.4.2: maximum slope θ < 1/500 and maximum
settlement S_v,max < 10 mm at the building ⇒ negligible risk of
damage; otherwise a second stage assessment is required.

The limit parabolas of the earlier apps (Boscardin & Cording 1989) can
be shown for comparison («Show legacy curves»); they are not used for
the category.

## Validation

Done:

- An independent numpy implementation of the formulas
  (`tests/reference/make_reference.py`) gives the reference values for
  8 cases with one and two tunnels. The app matches them with a relative
  tolerance of 1e-9.
- Automated tests of the theory: trough volume equals the volume loss,
  derivatives against finite differences, symmetry, principal strain
  against a numerical maximum, convergence of the fields to the
  pointwise values.
- Browser check in Microsoft Edge: results on the page against the
  calculation core, phone layout, dark mode, export.

Open:

- Independent check by the author with other programs.

The app replaces two earlier versions. The errors corrected since then
are documented in [docs/LEGACY_NOTES.md](docs/LEGACY_NOTES.md) (in
German).

## Development

Static app in `app/`: vanilla JavaScript (ES modules), no build step, no
framework, no server. The calculation core is in `app/core/` and does not
use the DOM. BokehJS and KaTeX are included in `app/vendor/`.

```sh
python serve.py                  # local server, http://localhost:8000/
npm test                         # unit tests (Node 20 or newer)
node tests/browser/check.mjs     # browser check, writes the screenshots
```

`python tests/reference/make_reference.py` writes the reference values
again (needs numpy). Hosting on Cloudflare Pages:
[DEPLOY.md](DEPLOY.md) (in German).

## Sources

- Boscardin, M.D., Cording, E.J. (1989): Building response to
  excavation-induced settlement. Journal of Geotechnical Engineering,
  ASCE, 115(1), 1–21.
- Burland, J.B. (1995): Assessment of risk of damage to buildings due to
  tunnelling and excavation. Invited special lecture. 1st Int. Conf. on
  Earthquake Geotechnical Engineering, IS-Tokyo '95.
- Cording, E.J., Long, J.L., Son, M., Laefer, D., Ghahreman, B. (2010):
  Assessment of excavation-induced building damage. In: Arduino, P.,
  Hashash, Y., Finno, R. (eds.), Earth Retention Conference 3,
  Proceedings of the 2010 Earth Retention Conference, Bellevue,
  Washington. ASCE. doi:10.1061/41128(384)7.
- Fillibeck, J. (2012): Oberflächensetzungen beim Tunnelvortrieb im
  Lockergestein – Prognose, Messung und Beeinflussung. In: Vogt, N.
  (ed.), Beiträge zum 11. Geotechnik-Tag in München, Schriftenreihe
  Heft 52, 51–64. Zentrum Geotechnik, Technische Universität München.
- Franzius, J.N. (2003): Behaviour of buildings due to tunnel induced
  subsidence. PhD thesis, University of London (Imperial College of
  Science, Technology and Medicine).
- Mair, R.J., Taylor, R.N., Burland, J.B. (1996): Prediction of ground
  movements and assessment of risk of building damage due to bored
  tunnelling. Proc. of the International Symposium on Geotechnical
  Aspects of Underground Construction in Soft Ground, 713–718. Balkema,
  Rotterdam.
- O'Reilly, M.P., New, B.M. (1982): Settlements above tunnels in the
  United Kingdom – their magnitude and prediction. Tunnelling '82, The
  Institution of Mining and Metallurgy, London.
- Peck, R.B. (1969): Deep excavations and tunneling in soft ground.
  Proc. of the 7th Int. Conference on Soil Mechanics and Foundation
  Engineering, State of the art volume, 225–290. Sociedad Mexicana de
  Mecánica de Suelos.
- Rankin, W.J. (1988): Ground movements resulting from urban tunnelling:
  predictions and effects. Engineering geology of underground movements,
  79–92. The Geological Society, London.

Typical values of K in the tab «Information» as listed in the GEO5
online help (Fine Ltd., «Shape of subsidence trough») and after
Fillibeck (2012), Tab. 2; guide values of VL after Fillibeck (2012),
Tab. 1 and Fig. 9.

## Feedback

Errors and suggestions: [open an issue](https://github.com/onurkoc/settlement-analysis/issues).

## Author

Onur Koç, tunnel engineer – [more apps](https://apps.onurkoc.net),
[CV](https://cv.onurkoc.net),
[LinkedIn](https://www.linkedin.com/in/onur-koc-2ba17020/)

## License

MIT, see [LICENSE](LICENSE). Third-party libraries in `app/vendor/`
keep their own licenses (BokehJS: BSD-3-Clause, KaTeX: MIT).
