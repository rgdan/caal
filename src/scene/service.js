// Builds the service elevation, sunshades, equipment, and drainage pipes.

import * as THREE from "three";

export function buildService(context) {
  const {
    service,
    windows,
    materials: m,
    landmarks,
    glazing,
    fixedSize,
    components,
    wallToRoof,
  } = context;
  const { box, beam, windowAt, ac } = components;
  // A continuous wall prevents seams between piers and recessed bays.
  box(service, m.wall, -5.46, 4.3, -0.875, 0.3, 8.0, 13.45);
  landmarks.leftRearWing = box(
    service,
    m.wall,
    -5.825,
    4.25,
    -6.125,
    1.05,
    7.9,
    2.95,
  );
  landmarks.leftRearRise = wallToRoof(-5.825, -6.125, 1.05, 2.95);
  landmarks.leftWindowPier = box(
    service,
    m.wall,
    -5.975,
    2.15,
    -2.25,
    1.35,
    3.7,
    2.1,
    0.025,
  );
  landmarks.leftFrontPier = box(
    service,
    m.wall,
    -5.975,
    2.15,
    1.625,
    1.35,
    3.7,
    2.1,
    0.025,
  );
  for (const [z, width] of [
    [-2.25, 2.25],
    [1.625, 2.25],
  ])
    box(service, m.trim, -5.975, 4.06, z, 1.47, 0.12, width, 0.015);
  landmarks.leftRearWindows = [
    windowAt(windows, -6.38, 5.7, -7.0, 0.35, 2.45, -Math.PI / 2),
    windowAt(windows, -6.38, 5.7, -5.25, 0.35, 2.45, -Math.PI / 2),
  ];
  landmarks.leftUpperWindows = [];
  for (const [i, z] of [-4.25, -2.55, -0.4, 1.75, 3.55].entries()) {
    const group = new THREE.Group();
    group.position.set(-5.635, 5.7, z);
    windows.add(group);
    if (i === 0 || i === 4)
      windowAt(group, 0, 0, 0, i === 0 ? 0.35 : 0.72, 2.45, -Math.PI / 2);
    else {
      const narrowOnRight = i === 1 || i === 3;
      windowAt(group, 0, 0, narrowOnRight ? 0.35 : -0.4, 0.29, 2.45, -Math.PI / 2);
      windowAt(group, 0, 0, narrowOnRight ? -0.23 : 0.18, 0.7, 2.45, -Math.PI / 2);
    }
    landmarks.leftUpperWindows.push(group);
  }
  landmarks.leftLowerWindows = [
    windowAt(windows, -6.38, 1.87, -7.0, 0.45, 1.95, -Math.PI / 2),
    windowAt(windows, -6.38, 1.92, -5.25, 0.72, 2.15, -Math.PI / 2),
    windowAt(windows, -5.635, 1.92, -3.95, 0.72, 2.15, -Math.PI / 2),
    windowAt(windows, -6.68, 1.92, -2.25, 0.72, 2.15, -Math.PI / 2),
    windowAt(windows, -5.635, 1.92, -0.25, 0.8, 2.15, -Math.PI / 2),
  ];
  const glazedDoor = new THREE.Group();
  glazedDoor.position.set(-5.635, 1.67, 3.25);
  glazedDoor.rotation.y = -Math.PI / 2;
  service.add(glazedDoor);
  landmarks.leftDoor = glazedDoor;
  fixedSize.add(glazedDoor);
  glazing.push({ parent: glazedDoor, width: 1.02, height: 2.68, depth: 0.115 });
  glazedDoor.position.y = 1.89;
  glazedDoor.scale.y = 1.17;
  for (const x of [-0.48, 0.48])
    box(glazedDoor, m.metal, x, 0, 0.035, 0.065, 2.68, 0.1);
  for (const y of [-1.31, 0.97, 1.31])
    box(glazedDoor, m.metal, 0, y, 0.035, 1.02, 0.065, 0.1);
  landmarks.leftDoorGlass = box(
    glazedDoor,
    m.glass,
    0,
    -0.15,
    0.055,
    0.86,
    2.12,
    0.035,
  );
  box(glazedDoor, m.darkGlass, 0, 1.14, 0.055, 0.87, 0.25, 0.035);
  box(glazedDoor, m.metal, 0, -1.19, 0.08, 0.88, 0.17, 0.035);
  box(glazedDoor, m.metal, 0.34, -0.08, 0.11, 0.028, 0.32, 0.055);
  box(glazedDoor, m.concrete, 0, -1.35, 0.2, 1.25, 0.08, 0.6);
  for (let i = 0; i < 3; i++)
    ac(service, -6.78, 1.05 + i * 0.96, 1.625, 0.74, -Math.PI / 2);
  landmarks.leftSunshades = [];
  for (const [i, length] of [1.65, 1.65, 1.65, 1.65, 1.6].entries()) {
    const shade = new THREE.Group();
    shade.position.set(-6.48, 7.8, i < 4 ? -4.25 + (i + 0.5) * length : 3.55);
    service.add(shade);
    for (const x of [-0.85, 0.85])
      box(shade, m.blue, x, 0, 0, 0.045, 0.07, length);
    for (const z of [-length / 2, length / 2])
      box(shade, m.blue, 0, 0, z, 1.72, 0.07, 0.045);
    for (let x = -0.77; x < 0.8; x += 0.11)
      box(shade, m.metal, x, 0, 0, 0.014, 0.016, length - 0.07);
    for (let z = -length / 2 + 0.085; z < length / 2; z += 0.1)
      box(shade, m.metal, 0, 0, z, 1.65, 0.016, 0.014);
    const supports =
      i === 4
        ? [-length / 2 + 0.025, length / 2 - 0.025]
        : [[-4.225], [-1.75], [], [0.8, 2.325]][i].map(
            (z) => z - shade.position.z,
          );
    for (const z of supports) {
      box(shade, m.blue, 0.8, 0.13, z, 0.055, 0.26, 0.065);
      beam(shade, m.metal, [0.8, 0.25, z], [-0.8, 0.04, z], 0.02, 6);
      box(shade, m.metal, 0.86, 0.21, z, 0.04, 0.18, 0.13);
    }
    landmarks.leftSunshades.push(shade);
  }
}

export function buildDrainage(context) {
  const { drainage, materials: m, components, landmarks, fixedSize, rightStairTop, rearDepthExtension } = context;
  const { box, beam, mesh } = components;
  function roofDrain(position, direction, angle = 0) {
    const group = new THREE.Group();
    group.position.set(...position);
    group.rotation.y = angle;
    drainage.add(group);
    fixedSize.add(group);
    const start = new THREE.Vector3(0, 0, 0),
      elbowStart = new THREE.Vector3(0, -0.18, 0),
      corner = new THREE.Vector3(0, -0.43, 0),
      elbowEnd = new THREE.Vector3(0, -0.43, direction * 0.25),
      end = new THREE.Vector3(0, -0.43, direction * 0.6);
    const path = new THREE.CurvePath();
    path.add(new THREE.LineCurve3(start, elbowStart));
    path.add(new THREE.QuadraticBezierCurve3(elbowStart, corner, elbowEnd));
    path.add(new THREE.LineCurve3(elbowEnd, end));
    mesh(group, new THREE.TubeGeometry(path, 24, 0.075, 10, false), m.trim, 0, 0, 0);
    beam(group, m.trim, [0, -0.02, 0], [0, -0.08, 0], 0.088, 12);
    beam(group, m.trim, [0, -0.43, direction * 0.48], end.toArray(), 0.083, 12);
    return group;
  }
  landmarks.roofDrains = [
    roofDrain([-5.95, 8.69, 3.65], 1, Math.PI / 2),
    roofDrain([7.45, 8.55, 4.61], -1),
    roofDrain([7.65, 8.55, 4.61], -1),
  ];
  for (const z of [1.3, 1.5, 1.7]) {
    beam(drainage, m.trim, [8.9, 0.35, z], [8.9, rightStairTop - 0.16, z], 0.06, 10);
    beam(drainage, m.trim, [8.9, rightStairTop - 0.16, z], [8.73, rightStairTop - 0.03, z], 0.06, 10);
    for (const y of [1.4, 4.1, rightStairTop - 0.95])
      box(drainage, m.metal, 8.9, y, z, 0.17, 0.05, 0.16);
  }
  for (const x of [-5.39, -5.18]) {
    beam(drainage, m.trim, [x, 0.32, 6.04], [x, 7.82, 6.04], 0.06, 10);
    const elbow = new THREE.CurvePath();
    elbow.add(new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x, 7.82, 6.04),
      new THREE.Vector3(x, 8.0, 6.04),
      new THREE.Vector3(x, 8.0, 5.86),
    ));
    elbow.add(new THREE.LineCurve3(
      new THREE.Vector3(x, 8.0, 5.86),
      new THREE.Vector3(x, 8.0, 5.73),
    ));
    mesh(drainage, new THREE.TubeGeometry(elbow, 16, 0.06, 10, false), m.trim, 0, 0, 0);
  }
  for (const y of [1.4, 4.1, 6.7])
    box(drainage, m.metal, -5.285, y, 6.08, 0.4, 0.05, 0.14);
  for (const x of [-3.68, -3.5]) {
    beam(drainage, m.trim, [x, 0.45, -12.54 - rearDepthExtension], [x, 7.45, -12.54 - rearDepthExtension], 0.06, 10);
    beam(drainage, m.trim, [x, 7.45, -12.54 - rearDepthExtension], [x, 7.57, -12.42 - rearDepthExtension], 0.06, 10);
    beam(drainage, m.trim, [x, 0.45, -12.54 - rearDepthExtension], [x, 0.32, -12.66 - rearDepthExtension], 0.06, 10);
  }
  for (const y of [1.4, 3.4, 5.7, 6.65])
    box(drainage, m.trim, -3.59, y, -12.59 - rearDepthExtension, 0.42, 0.065, 0.12);
}
