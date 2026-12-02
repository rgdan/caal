// Builds the right elevation and its windows.

export function buildRight(context) {
  const { right, materials: m, landmarks, components, rightStairTop } = context;
  const { box, windowAt } = components;
  const stairWindowScale = (rightStairTop - 0.3) / 7.35;
  box(right, m.wall, 5.2, 2.08, 2.4, 0.82, 3.55, 2.8, 0.025);
  box(right, m.trim, 7.13, rightStairTop + 0.05, 2.5, 0.1, 0.1, 3.0);
  box(right, m.trim, 6.33, rightStairTop + 0.05, 1.0, 1.65, 0.1, 0.1);
  box(right, m.trim, 6.33, rightStairTop + 0.05, 4.0, 1.65, 0.1, 0.1);
  landmarks.rightStairwell = windowAt(
    right,
    7.16,
    0.3 + 5.6 * stairWindowScale,
    2.5,
    0.82,
    2.3 * stairWindowScale,
    Math.PI / 2,
  );
  windowAt(
    right,
    7.16,
    0.3 + 1.6 * stairWindowScale,
    2.5,
    0.82,
    2.3 * stairWindowScale,
    Math.PI / 2,
  );
  const upperWindowOffsets = [0.7, 0.6, 0.2, 0.15, -0.3];
  for (const [i, z] of [-0.1, -1.8, -3.5, -5.2, -6.9].entries()) {
    const upperZ = z + upperWindowOffsets[i];
    if (i === 0 || i === 4)
      windowAt(right, 5.625, 6.18, upperZ, 0.8, 2.4, Math.PI / 2);
    else {
      windowAt(right, 5.625, 6.18, upperZ + 0.43, 0.3, 2.4, Math.PI / 2);
      windowAt(right, 5.625, 6.18, upperZ - 0.19, 0.76, 2.4, Math.PI / 2);
    }
    windowAt(right, 4.825, 1.83, z, 0.68, 2.0, Math.PI / 2);
  }
  landmarks.rightWindowWall = right;
}
