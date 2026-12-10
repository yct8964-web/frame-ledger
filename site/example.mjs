export const sample = { pattern: "gate_####.png", start: 1001, end: 1024 };

// A deterministic metadata fixture representing an interrupted render.
export const sampleFiles = Array.from({ length: 24 }, (_, index) => {
  const frame = 1001 + index;
  return { name: "gate_" + frame + ".png", size: frame === 1018 ? 0 : 64000 + index };
}).filter((_, index) => index < 9 || index > 11);
