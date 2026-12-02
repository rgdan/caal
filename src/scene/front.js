// Builds the front facade, entrance, sign, and tower.

import * as THREE from "three";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";
import signTypeface from "three/examples/fonts/gentilis_regular.typeface.json";

export function buildFront(context) {
  const {
    front,
    tower,
    windows,
    materials: m,
    landmarks,
    glazing,
    fixedSize,
    components,
    rightStairTop,
  } = context;
  const { shape, box, mesh, awningWindow, door } = components;
  // One closed facade removes the internal outline between overlapping wall boxes.
  landmarks.signWall = shape(
    front,
    m.wall,
    [
      [0.25, 4],
      [5.6, 4],
      [5.6, 3.76],
      [0.25, 3.76],
    ],
    8.6,
    8.3,
  );
  landmarks.rightStairBlock = shape(
    front,
    m.wall,
    [
      [5.53, 4],
      [7.13, 4],
      [7.13, 1.0],
      [5.53, 1.0],
    ],
    rightStairTop,
    rightStairTop - 0.3,
  );
  landmarks.leftBlock = box(front, m.wall, -5.225, 4.25, 4.55, 4.15, 7.9, 1.5);
  landmarks.leftBlock.position.z += 0.55;
  // The continuous service wall supplies the -X face; the -Z face is internal.
  const leftBlockGeometry = landmarks.leftBlock.geometry.clone(),
    leftBlockIndices = leftBlockGeometry.index.array;
  leftBlockGeometry.setIndex([
    ...leftBlockIndices.slice(0, 6),
    ...leftBlockIndices.slice(12, 30),
  ]);
  leftBlockGeometry.clearGroups();
  landmarks.leftBlock.geometry = leftBlockGeometry;
  box(front, m.trim, -5.225, 8.26, 4.825, 4.3, 0.12, 2.2, 0.015);
  landmarks.entryBackWall = box(front, m.wall, -2.3, 4.25, 3.9, 1.7, 7.9, 0.2);
  const entryReturnMaterial = m.wall.clone();
  entryReturnMaterial.userData.outlineParameters = { visible: false };
  box(front, entryReturnMaterial, -3.15, 4.25, 4.92, 0.01, 7.9, 1.85);
  awningWindow(front, -1.79, 5.5, 4.035);
  awningWindow(front, -3.135, 5.5, 4.85, 0.64, 2.12, Math.PI / 2);
  landmarks.frontWindows = [
    awningWindow(front, 0.7, 5.5, 4.025),
    awningWindow(front, 0.7, 1.9, 4.025),
  ];
  landmarks.frontDoor = new THREE.Group();
  fixedSize.add(landmarks.frontDoor);
  landmarks.frontDoor.position.set(-2.3, 1.67, 4.045);
  front.add(landmarks.frontDoor);
  const doubleDoor = landmarks.frontDoor;
  glazing.push({ parent: doubleDoor, width: 1.58, height: 2.62, depth: 0.115 });
  for (const x of [-0.76, 0, 0.76])
    box(doubleDoor, m.metal, x, 0, 0.035, 0.055, 2.68, 0.1);
  for (const y of [-1.31, 0.97, 1.31])
    box(doubleDoor, m.metal, 0, y, 0.035, 1.58, 0.065, 0.1);
  landmarks.frontDoorGlass = [];
  for (const x of [-0.38, 0.38]) {
    landmarks.frontDoorGlass.push(
      box(doubleDoor, m.glass, x, -0.15, 0.055, 0.69, 2.12, 0.035),
    );
    box(doubleDoor, m.darkGlass, x, 1.14, 0.055, 0.69, 0.25, 0.035);
    box(doubleDoor, m.metal, x, -1.19, 0.08, 0.69, 0.17, 0.035);
    box(
      doubleDoor,
      m.metal,
      x < 0 ? -0.09 : 0.09,
      -0.08,
      0.11,
      0.028,
      0.32,
      0.055,
    );
  }
  box(doubleDoor, m.concrete, 0, -1.35, 0.2, 1.7, 0.08, 0.6);
  landmarks.frontDoor.name = "recessed-main-entrance";
  landmarks.serviceDoor = door(front, 1.65, 1.54, 4.045);
  box(front, m.trim, -2.3, 3.79, 4.92, 1.7, 0.15, 1.85);
  box(front, m.concrete, -2.3, 0.33, 4.65, 1.7, 0.06, 1.3);
  const font = new FontLoader().parse(signTypeface);
  function lettering(text, x, y, z, size) {
    const geo = new TextGeometry(text, {
      font,
      size,
      depth: 0.035,
      curveSegments: 4,
      bevelEnabled: false,
    });
    return mesh(front, geo, m.navy, x, y, z);
  }
  landmarks.sign = lettering("TEC", 1.45, 6.2, 4.035, 0.78);
  landmarks.sign.geometry.computeBoundingBox();
  const letters = landmarks.sign.geometry.boundingBox;
  const dividerX = landmarks.sign.position.x + letters.max.x + 0.15;
  const signBottom = landmarks.sign.position.y + letters.min.y,
    signTop = landmarks.sign.position.y + letters.max.y;
  landmarks.signDivider = box(
    front,
    m.navy,
    dividerX,
    (signBottom + signTop + 0.1) / 2,
    4.065,
    0.027,
    signTop - signBottom + 0.22,
    0.055,
  );
  landmarks.signWords = [
    lettering("Tecnológico", dividerX + 0.16, signTop - 0.22, 4.035, 0.29),
    lettering(
      "de Costa Rica",
      dividerX + 0.16,
      signBottom + 0.015,
      4.035,
      0.27,
    ),
  ];
  box(front, m.trim, 2.8825, 8.64, 4.0, 5.295, 0.06, 0.16);

  landmarks.chimneyBody = box(
    tower,
    m.yellow,
    -0.6,
    5.63,
    3.9,
    1.7,
    10.65,
    2.75,
    0.02,
  );
  landmarks.towerBlue = box(
    tower,
    m.blue,
    -0.6,
    5.63,
    5.295,
    1.73,
    10.65,
    0.07,
  );
  for (const x of [-1.47, 0.27])
    box(tower, m.navy, x, 5.63, 5.18, 0.035, 10.65, 0.23);
  box(tower, m.trim, -0.6, 10.99, 3.9, 1.85, 0.1, 2.88);
  const towerCabinet = new THREE.Group();
  towerCabinet.position.set(-0.6, 1.45, 5.64);
  tower.add(towerCabinet);
  fixedSize.add(towerCabinet);
  box(towerCabinet, m.blue, -0.225, 0, -0.04, 1.53, 2.3, 0.78, 0.025);
  for (const x of [-0.9375, 0.4875])
    box(towerCabinet, m.blue, x, 0, 0.39, 0.105, 2.3, 0.08);
  for (const y of [-1.095, 1.095])
    box(towerCabinet, m.blue, -0.225, y, 0.39, 1.32, 0.11, 0.08);
  box(towerCabinet, m.navy, -0.225, 0.01, 0.365, 1.32, 2.08, 0.03);
  for (let y = 0.5; y < 2.45; y += 0.1)
    box(towerCabinet, m.blue, -0.225, y - 1.45, 0.39, 1.26, 0.026, 0.025);
}
