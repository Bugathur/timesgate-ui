const l = min(r, w * 0.25);
times(2, j => {
  const s = j * 2 - 1;
  poly(
    color,
    w / 2,
    0,
    w / 2 + s * w * 0.49,
    r * (0.75 * sin(q) * (0.2 + 0.8 * level) - 0.1),
    w / 2 + s * l * 0.8,
    l * 0.55,
  );
});
translate(w / 2, 0);
poly(color, -l, -l, 0, -l * 0.5, l, -l, l * 0.76, l * 0.48, 0, l, -l * 0.76, l * 0.48);
times(2, j => {
  const s = j * 2 - 1;
  oval(s * l * 0.43, -l * 0.1, l * 0.42, l * 0.48, W);
  oval(s * l * 0.43, -l * 0.1, l * 0.21, l * (sleep ? 0.06 : 0.29), K);
});
poly(gold, -l * 0.23, l * 0.3, l * 0.23, l * 0.3, 0, l * 0.72);
