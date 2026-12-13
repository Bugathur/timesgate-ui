const d = r * (0.55 - level + sin(q) * 0.36);
poly(E, w * 0.34, r, w * 0.5, -r * 0.4, w * 0.66, r);
path(gold, 2, 2, d, w - 2, -d);
dot(w / 2, 0, 2, W);
times(2, j => {
  const s = j * 2 - 1;
  const x = w * (0.5 + s * 0.36);
  poly(
    s < 0 ? color : blue,
    x - w * 0.14,
    -s * d,
    x + w * 0.14,
    -s * d,
    x + w * 0.08,
    -s * d + r * 0.48,
    x - w * 0.08,
    -s * d + r * 0.48,
  );
});
