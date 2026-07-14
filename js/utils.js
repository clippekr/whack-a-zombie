const Utils = {
  // RNG with weights
  randomWeighted(weights) {
    const entries = Object.entries(weights);
    const total = entries.reduce((sum, [_, w]) => sum + w, 0);
    let pick = Math.random() * total;
    for (const [key, w] of entries) {
      pick -= w;
      if (pick <= 0) return key;
    }
    return entries[entries.length - 1][0];
  },

  clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  },

  lerp(a, b, t) {
    return a + (b - a) * t;
  },

  // Circle-to-circle hit test
  circleHit(x1, y1, r1, x2, y2, r2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.sqrt(dx * dx + dy * dy);
    return dist < r1 + r2;
  },

  // Circle-to-rect hit test
  circleRectHit(cx, cy, cr, rx, ry, rw, rh) {
    const closest = {
      x: Utils.clamp(cx, rx, rx + rw),
      y: Utils.clamp(cy, ry, ry + rh),
    };
    return Utils.circleHit(cx, cy, cr, closest.x, closest.y, 0);
  },

  // Rect-to-rect hit test
  rectHit(x1, y1, w1, h1, x2, y2, w2, h2) {
    return x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2;
  },
};
