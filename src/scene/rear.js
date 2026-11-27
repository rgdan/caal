// Builds the rear structures, balcony, doors, and rooftop equipment.

import * as THREE from "three";

export function buildRear(context) {
  const {
    rear,
    materials: m,
    landmarks,
    glazing,
    fixedSize,
    components,
    roofY,
    roofTilt,
  } = context;
  const { box, beam, shape, mesh, windowAt, door, ac } = components;
  landmarks.rearTallBlock = box(
    rear,
    m.wall,
    -3.55,
    3.98,
    -10.05,
    3.9,
    7.35,
    4.9,
    0.025,
  );
  landmarks.rearTallCap = box(
    rear,
    m.trim,
    -3.55,
    7.7,
    -10.05,
    4.05,
    0.12,
    5.05,
    0.025,
  );
  landmarks.rearUpperBay = box(
    rear,
    m.wall,
    0.4,
    5.475,
    -8.55,
    4.0,
    3.65,
    1.9,
    0.025,
  );
  box(rear, m.trim, 0.4, 7.37, -8.55, 4.15, 0.12, 2.05, 0.025);
  landmarks.rearUpperWindows = [-0.7, 1.4].map((x) =>
    windowAt(rear, x, 5.575, -9.525, 0.72, 2.2, Math.PI),
  );
  landmarks.rearLowerPier = box(
    rear,
    m.wall,
    -0.6,
    1.95,
    -8.85,
    2.0,
    3.3,
    2.5,
    0.025,
  );
  box(rear, m.trim, -0.6, 3.66, -8.85, 2.15, 0.12, 2.65, 0.025);
  landmarks.rearLowerWindow = windowAt(
    rear,
    -0.6,
    1.95,
    -10.125,
    0.72,
    2.2,
    Math.PI,
  );
  landmarks.rearDoor = door(rear, 0.93, 1.75, -7.76, Math.PI);
  landmarks.rearDoor.scale.y = 1.15;
  glazing.push({
    parent: landmarks.rearDoor,
    width: 0.87,
    height: 2.42,
    depth: 0.125,
  });
  for (const [y, h] of [
    [0.77, 0.55],
    [-0.74, 0.65],
  ])
    box(landmarks.rearDoor, m.darkGlass, 0, y, 0.09, 0.77, h, 0.025);
  for (const y of [0.45, -0.37])
    box(landmarks.rearDoor, m.metal, 0, y, 0.105, 0.87, 0.045, 0.025);
  box(landmarks.rearDoor, m.trim, 0, 0.17, 0.09, 0.25, 0.1, 0.015);
  landmarks.rearRoofACs = [
    [1.75, 7.75, -9.1, Math.PI],
    [0.15, 7.75, -9.1, Math.PI],
    [-1.1, 7.75, -9.1, Math.PI],
    [-2.45, 8.08, -12.05, Math.PI],
    [-4.8, 8.08, -12.05, Math.PI],
    [-2.0, 8.08, -10.7, Math.PI / 2],
    [-2.0, 8.08, -8.95, Math.PI / 2],
  ].map(([x, y, z, angle]) => ac(rear, x, y, z, 0.65, angle));
  box(rear, m.concrete, 2.3, 0.34, -8.1, 3.8, 0.06, 1.0);

  const balcony = new THREE.Group();
  balcony.position.x = -1.7;
  rear.add(balcony);
  landmarks.rearBalcony = balcony;
  const rearWallOutline = new THREE.Shape();
  rearWallOutline.moveTo(-6.35, 0.3);
  rearWallOutline.lineTo(6.5, 0.3);
  rearWallOutline.lineTo(6.5, 3.855);
  rearWallOutline.lineTo(7.3, 3.855);
  rearWallOutline.lineTo(7.3, 10);
  rearWallOutline.lineTo(-6.35, 10);
  rearWallOutline.closePath();
  const rearWallGeo = new THREE.ExtrudeGeometry(rearWallOutline, {
      depth: 0.16,
      bevelEnabled: false,
    }),
    rearWallPoints = rearWallGeo.attributes.position;
  for (let i = 0; i < rearWallPoints.count; i++)
    if (rearWallPoints.getY(i) > 9.99)
      rearWallPoints.setY(
        i,
        roofY -
          Math.tan(roofTilt) * (rearWallPoints.getZ(i) - 7.7 + 1.15) -
          0.145 / Math.cos(roofTilt),
      );
  rearWallGeo.translate(0, 0, -7.7);
  rearWallGeo.computeVertexNormals();
  landmarks.rearServiceWall = mesh(balcony, rearWallGeo, m.wall, 0, 0, 0);
  landmarks.rearBalconySlab = box(
    balcony,
    m.concrete,
    -5.075,
    3.57,
    -8.375,
    2.55,
    0.36,
    1.55,
  );
  for (const [a, b] of [
    [
      [-3.89, -9.06],
      [-6.26, -9.06],
    ],
    [
      [-6.26, -9.06],
      [-6.26, -7.68],
    ],
  ]) {
    for (const y of [3.98, 4.22, 4.46, 4.72])
      beam(balcony, m.metal, [a[0], y, a[1]], [b[0], y, b[1]], 0.019);
    const count = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5);
    for (let i = 0; i <= count; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / count,
        z = a[1] + ((b[1] - a[1]) * i) / count;
      beam(balcony, m.metal, [x, 3.75, z], [x, 4.75, z], 0.024);
    }
  }
  function maintenanceDoor(x, y, z, width, leaves, angle) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = angle;
    balcony.add(g);
    for (let i = 0; i < leaves; i++) {
      const w = width / leaves,
        cx = -width / 2 + (i + 0.5) * w;
      box(g, m.dark, cx, 0, 0, w - 0.035, 2.56, 0.045);
      for (const edge of [-1, 1])
        box(
          g,
          m.trim,
          cx + edge * (w / 2 - 0.027),
          0,
          0.045,
          0.055,
          2.59,
          0.075,
        );
      for (const yy of [-1.27, 1.27])
        box(g, m.trim, cx, yy, 0.045, w, 0.055, 0.075);
      for (let j = 0; j < 29; j++)
        box(
          g,
          m.trim,
          cx,
          -1.2 + j * 0.085,
          0.055,
          w - 0.11,
          0.069,
          0.045,
        ).rotation.x = -0.28;
      box(
        g,
        m.dark,
        cx + (i === 0 ? 1 : -1) * (w / 2 - 0.13),
        -0.03,
        0.115,
        0.028,
        0.24,
        0.035,
      );
    }
    return g;
  }
  landmarks.maintenanceDoors = [];
  for (const floor of [0.31, 3.75]) {
    landmarks.maintenanceDoors.push(
      maintenanceDoor(-5.14, floor + 1.28, -7.76, 2.04, 2, Math.PI),
    );
    const sideDoor = door(balcony, -3.825, floor + 1.21, -8.27, -Math.PI / 2);
    if (floor > 1)
      sideDoor.remove(sideDoor.children.find((o) => o.material === m.concrete));
    landmarks.maintenanceDoors.push(sideDoor);
  }
  landmarks.rearServiceWindows = [];
  for (const [y, h, split] of [
    [2.2, 2.7, 0.08],
    [5.425, 2.95, 0.14],
  ]) {
    const g = new THREE.Group();
    g.position.set(-3.825, y, -11.6);
    g.rotation.y = -Math.PI / 2;
    balcony.add(g);
    fixedSize.add(g);
    glazing.push({ parent: g, width: 0.64, height: h, depth: 0.11 });
    box(g, m.dark, 0, 0, 0, 0.64, h + 0.06, 0.04);
    for (const [bottom, top] of [
      [-h / 2 + 0.045, h * split - 0.04],
      [h * split + 0.04, h / 2 - 0.045],
    ]) {
      box(
        g,
        m.darkGlass,
        0,
        (bottom + top) / 2,
        0.025,
        0.51,
        top - bottom,
        0.018,
      );
      for (const x of [-0.265, 0.265])
        box(
          g,
          m.metal,
          x,
          (bottom + top) / 2,
          0.035,
          0.018,
          top - bottom,
          0.03,
        );
      for (const yy of [bottom, top])
        box(g, m.metal, 0, yy, 0.035, 0.548, 0.018, 0.03);
    }
    for (const x of [-0.3, 0.3])
      box(g, m.metal, x, 0, 0.065, 0.045, h + 0.07, 0.075);
    for (const yy of [-h / 2, h * split, h / 2])
      box(g, m.metal, 0, yy, 0.065, 0.64, 0.055, 0.075);
    landmarks.rearServiceWindows.push(g);
  }
  landmarks.rearServiceBeam = shape(
    balcony,
    m.wall,
    [
      [-3.8, -9.27],
      [-6.47, -9.27],
      [-6.47, -7.5],
      [-6.23, -7.5],
      [-6.23, -9.03],
      [-3.8, -9.03],
    ],
    7.62,
    0.24,
  );
  landmarks.rearServiceBeam.position.x = 0.12;
  const catwalk = new THREE.Group();
  catwalk.position.x = -1.7;
  rear.add(catwalk);
  landmarks.rearCatwalk = catwalk;
  const catwalkFloor = new THREE.Group();
  catwalk.add(catwalkFloor);
  landmarks.rearCatwalkFloor = catwalkFloor;
  for (const x of [-5.15, -3.8])
    box(catwalkFloor, m.navy, x, 7.715, -8.8, 0.055, 0.09, 2.4);
  for (const z of [-10, -7.6])
    box(catwalkFloor, m.navy, -4.475, 7.715, z, 1.35, 0.09, 0.055);
  for (let x = -5.1; x < -3.85; x += 0.1)
    box(catwalkFloor, m.metal, x, 7.744, -8.8, 0.018, 0.016, 2.32);
  for (let z = -9.95; z < -7.6; z += 0.11)
    box(catwalkFloor, m.metal, -4.475, 7.752, z, 1.29, 0.016, 0.014);
  for (const [a, b] of [
    [
      [-3.8, -10.0],
      [-5.15, -10.0],
    ],
    [
      [-5.15, -10.0],
      [-5.15, -7.6],
    ],
  ]) {
    for (const y of [7.94, 8.16, 8.38, 8.6, 8.82])
      beam(catwalk, m.blue, [a[0], y, a[1]], [b[0], y, b[1]], 0.018);
    const count = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5);
    for (let i = 0; i <= count; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / count,
        z = a[1] + ((b[1] - a[1]) * i) / count;
      beam(catwalk, m.blue, [x, 7.76, z], [x, 8.85, z], 0.023);
    }
  }
  return { balcony, catwalk, catwalkFloor };
}
