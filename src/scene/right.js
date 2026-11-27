export function buildRight(context) {
  const { right, materials: m, landmarks, components } = context;
  const { box, windowAt } = components;
  // Right side: five upper window groups above an inset lower floor.
  box(right, m.wall, 5.2, 2.08, 2.4, 0.82, 3.55, 2.8, 0.025);
  box(right, m.trim, 7.13, 7.7, 2.5, 0.1, 0.1, 3.0);
  box(right, m.trim, 6.33, 7.7, 1.0, 1.65, 0.1, 0.1);
  box(right, m.trim, 6.33, 7.7, 4.0, 1.65, 0.1, 0.1);
  landmarks.rightStairwell = windowAt(
    right,
    7.16,
    5.9,
    2.5,
    0.82,
    2.3,
    Math.PI / 2,
  );
  windowAt(right, 7.16, 1.9, 2.5, 0.82, 2.3, Math.PI / 2);
  for (const [i, z] of [-0.1, -1.8, -3.5, -5.2, -6.9].entries()) {
    if (i === 0 || i === 4)
      windowAt(right, 5.625, 6.18, z, 0.8, 2.4, Math.PI / 2);
    else {
      windowAt(right, 5.625, 6.18, z + 0.43, 0.3, 2.4, Math.PI / 2);
      windowAt(right, 5.625, 6.18, z - 0.19, 0.76, 2.4, Math.PI / 2);
    }
    windowAt(right, 4.825, 1.83, z, 0.68, 2.0, Math.PI / 2);
  }
  landmarks.rightWindowWall = right;
}
