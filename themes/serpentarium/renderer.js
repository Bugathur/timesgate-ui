times(16, (i) => {
  const x = (i * (w - r)) / 15,
    y = r * (0.25 + 0.25 * level) * sin(q - i * 0.49);
  oval(x, y, max(1, w / 36), r * (0.14 + i * 0.02), i % 4 ? color : W);
  if (i === 15) {
    oval(x, y, r * 0.68, r * 0.55, color);
    dot(x + 1, y - 1, r * 0.29, K);
    dot(x + 2, y - 2, 1, W);
  }
});
