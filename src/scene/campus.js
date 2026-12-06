// Assembles the building, lighting, and animated parts into one scene.

import * as THREE from "three";
import { createNightLighting } from "./night.js";
import { createComponents } from "./components.js";
import { buildFront } from "./front.js";
import { buildRight } from "./right.js";
import { buildService, buildDrainage } from "./service.js";
import { buildRear } from "./rear.js";
import { finishBuilding } from "./layout.js";

export const REQUIRED = [
  "building",
  "front",
  "right",
  "windows",
  "tower",
  "service",
  "drainage",
  "rear",
  "landscape",
];

export function createCampus(look) {
  const root = new THREE.Group();
  const assemblies = Object.fromEntries(
    REQUIRED.map((id) => {
      const group = new THREE.Group();
      group.name = id;
      root.add(group);
      return [id, group];
    }),
  );
  const colors = {
    wall: 0xc7c6bc,
    trim: 0xe9e9df,
    roof: 0xd9dedc,
    navy: 0x34465b,
    blue: 0x7f97b0,
    yellow: 0xead449,
    glass: 0x52737b,
    darkGlass: 0x344b53,
    metal: 0xb7c4c5,
    dark: 0x394343,
    concrete: 0xd5d0bb,
    cream: 0xe1d6a8,
    rail: 0x315657,
  };
  const m = Object.fromEntries(
    Object.entries(colors).map(([k, c]) => [
      k,
      look.toon(c, {
        stroke: ["trim", "metal"].includes(k) ? 0.0013 : 0.0022,
        outline: !["glass", "darkGlass"].includes(k),
      }),
    ]),
  );
  const fans = [];
  const fixtures = [],
    glazing = [];
  const fixedSize = new Set();
  const landmarks = {};
  const context = {
    root,
    assemblies,
    materials: m,
    fixtures,
    glazing,
    fixedSize,
    fans,
    landmarks,
    rightStairTop: 8.25,
    rearDepthExtension: 0.8,
    ...assemblies,
  };
  context.components = createComponents(context);
  const { mesh, box, shape, roof, wallLamp } = context.components;
  const {
    building,
    front,
    right,
    windows,
    tower,
    service,
    drainage,
    rear,
    landscape,
  } = assemblies;
  front.position.x = 1.7;
  tower.position.x = 1.7;
  tower.position.z = 0.55;
  right.position.x = 1.7;
  rear.position.x = 1.7;
  // +Z faces the entrance; +X is the window elevation; -X is the service side.
  landmarks.groundFloor = box(
    building,
    m.wall,
    0.6,
    2.08,
    -1.9,
    11.8,
    3.55,
    11.4,
    0.025,
  );
  box(building, m.wall, 1.0, 6.08, -1.9, 12.6, 4.45, 11.4, 0.025);
  const roofTilt = 0.18,
    roofY = 9.7175;
  landmarks.mainRoof = roof(building, 0.85, roofY, -1.15, 15.6, 19.1, roofTilt);
  function wallToRoof(x, z, w, d) {
    const geo = new THREE.BoxGeometry(w, 1, d),
      p = geo.attributes.position;
    for (let i = 0; i < p.count; i++)
      p.setY(
        i,
        p.getY(i) > 0
          ? roofY -
              Math.tan(roofTilt) * (p.getZ(i) + z + 1.15) -
              0.145 / Math.cos(roofTilt)
          : 8.2,
      );
    geo.computeVertexNormals();
    return mesh(building, geo, m.wall, x, 0, z);
  }
  wallToRoof(1, -1.8, 12.6, 11.6);
  wallToRoof(-2.675, 3.9, 5.85, 0.2);
  wallToRoof(-5.45, -1.9, 0.3, 11.4);
  Object.assign(context, { roofY, roofTilt, wallToRoof });

  buildFront(context);
  buildRight(context);
  buildService(context);
  buildDrainage(context);
  const rearParts = buildRear(context);
  const { balcony } = rearParts;
  const site = [
    [-9, -13.2 - context.rearDepthExtension],
    [9.7, -13.2 - context.rearDepthExtension],
    [9.7, 7],
    [-9, 7],
  ];
  shape(landscape, m.concrete, site, 0.3, 0.55);
  const frontLightHeight = 3.3;
  wallLamp(front, 4.6, frontLightHeight, 4.02);
  wallLamp(front, -4.8, frontLightHeight, 5.87);
  wallLamp(tower, -0.6, frontLightHeight, 5.35);
  wallLamp(tower, 0.29, frontLightHeight, 4.45, Math.PI / 2);
  landmarks.entranceLights = [
    wallLamp(tower, -1.49, frontLightHeight, 4.45, -Math.PI / 2),
    wallLamp(front, -3.14, frontLightHeight, 4.45, Math.PI / 2),
  ];
  landmarks.rightElevationLights = [
    wallLamp(right, 6.35, 3.35, 0.975, Math.PI, 0.28),
    ...context.rightLowerLightZ.map((z) =>
      wallLamp(right, 4.825, 3.35, z, Math.PI / 2, 0.28),
    ),
    wallLamp(rear, 3.75, 3.35, -9.335, Math.PI, 0.28),
    wallLamp(rear, 0.425, 3.35, -9.65, Math.PI / 2, 0.28),
  ];
  wallLamp(service, -5.625, 3.45, -3.95, -Math.PI / 2);
  wallLamp(service, -5.625, 3.45, -0.25, -Math.PI / 2);
  wallLamp(rear, -1.575, 3.35, -11.2 - context.rearDepthExtension, Math.PI / 2, 0.28);
  wallLamp(balcony, -3.845, 3.62, -10.9 - context.rearDepthExtension, -Math.PI / 2);
  wallLamp(balcony, -5.14, 3.15, -7.76, Math.PI);
  finishBuilding(context, rearParts);
  const nightLighting = createNightLighting({
    root,
    look,
    fixtures,
    glazing,
    materials: m,
    signage: [landmarks.sign, landmarks.signDivider, ...landmarks.signWords],
  });
  function evaluate(t) {
    fans.forEach((f, i) => {
      f.rotation.z = t * 2.6 + i * 0.6;
    });
    root.updateMatrixWorld(true);
  }
  return {
    root,
    assemblies,
    fans,
    landmarks,
    evaluate,
    nightLighting,
    required: REQUIRED,
  };
}
