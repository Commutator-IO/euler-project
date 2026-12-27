# E120: computations behind the article

Run with Python 3 and mpmath, e.g. `uv run --no-project --with mpmath python chain.py`.

- `chain.py`: Euler's chain on p. 69 recomputed from his printed numbers: the denominator
  (1 − 2m)² − m² = −0.12403, R″ = −12.6298, and the term in sin(2ω − p): +413.4″ (n = 1/1067) or
  +414.2″ (n = 0.000939); with the printed +12.63013, about −559″, so −243″ follows from neither.
- `chain2.py`: Euler's corrected formulas with exact Fourier coefficients in place of his rounded
  ones: +420.19″ in his variables.
- `firstorder.py`: an independent first-order computation (Saturn on a circle, Jupiter on a Kepler
  ellipse, mass 1/1067, linearised equations solved harmonic by harmonic on a 96 × 96 grid), using
  none of Euler's formulas: +417.2″ in mean angles, +420.2″ in Euler's variables, and −1.26″ for
  sin p (Euler +3″; the corrected M′ of p. 62 gives about −1.3″).

Outputs checked on 2026-12-27.
