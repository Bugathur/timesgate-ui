const step = round(w * (0.78 + 0.22 * sin(q))) / 6;
times(6, (i) => {
  const x = i * step,
    h = r * (0.6 + 0.4 * sin(i * 0.5)) * (0.65 + 0.35 * level);
  poly(color, x, -h * 0.5, x + step * 0.7, -h, x + step, h * 0.5, x + step * 0.3, h);
  poly('#0006', x + step * 0.7, -h, x + step, h * 0.5, x + step * 0.3, h);
});
