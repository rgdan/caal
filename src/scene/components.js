// Creates reusable geometry and building parts such as windows, doors, and AC units.

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function createComponents(context) {
  const { materials: m, fixtures, glazing, fixedSize, fans } = context;
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  function mesh(parent, geo, mat, x, y, z) {
    const item = new THREE.Mesh(geo, mat);
    item.position.set(x, y, z);
    item.castShadow = true;
    item.receiveShadow = true;
    parent.add(item);
    return item;
  }
  function box(parent, mat, x, y, z, w, h, d, bevel = 0) {
    const geo = bevel ? new RoundedBoxGeometry(w, h, d, 1, bevel) : boxGeo;
    const item = mesh(parent, geo, mat, x, y, z);
    if (!bevel) item.scale.set(w, h, d);
    return item;
  }
  function beam(parent, mat, a, b, radius = 0.035, segments = 8) {
    const start = new THREE.Vector3(...a),
      end = new THREE.Vector3(...b),
      delta = end.clone().sub(start);
    const item = mesh(
      parent,
      new THREE.CylinderGeometry(radius, radius, delta.length(), segments),
      mat,
      ...start.clone().add(end).multiplyScalar(0.5).toArray(),
    );
    item.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      delta.normalize(),
    );
    return item;
  }
  function shape(parent, mat, points, y, depth = 0.1) {
    const path = new THREE.Shape();
    path.moveTo(...points[0]);
    points.slice(1).forEach((p) => path.lineTo(...p));
    path.closePath();
    const geo = new THREE.ExtrudeGeometry(path, {
      depth,
      bevelEnabled: false,
      curveSegments: 32,
    });
    geo.rotateX(Math.PI / 2);
    geo.translate(0, y, 0);
    return mesh(parent, geo, mat, 0, 0, 0);
  }
  function windowAt(parent, x, y, z, w = 0.83, h = 2.15, angle = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = angle;
    parent.add(g);
    fixedSize.add(g);
    glazing.push({ parent: g, width: w, height: h, depth: 0.095 });
    box(g, m.darkGlass, 0, 0, -0.014, w, h, 0.055);
    box(g, m.glass, 0, h * 0.12, 0.018, w - 0.11, h * 0.69, 0.022);
    for (const sx of [-1, 1])
      box(g, m.trim, sx * (w / 2 - 0.025), 0, 0.045, 0.05, h + 0.06, 0.085);
    for (const sy of [-h / 2, -h * 0.31, h * 0.06, h / 2])
      box(g, m.trim, 0, sy, 0.045, w, 0.055, 0.085);
    box(g, m.metal, 0, -h / 2 - 0.055, 0.06, w + 0.13, 0.07, 0.19);
    return g;
  }
  function awningWindow(parent, x, y, z, w = 0.64, h = 2.12, angle = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = angle;
    parent.add(g);
    fixedSize.add(g);
    glazing.push({ parent: g, width: w, height: h, depth: 0.1 });
    box(g, m.darkGlass, 0, 0, 0, w, h, 0.055);
    for (const x of [-w / 2, w / 2])
      box(g, m.trim, x, 0, 0.055, 0.047, h + 0.05, 0.085);
    for (const yy of [-h / 2, -h * 0.365, h * 0.055, h / 2])
      box(g, m.trim, 0, yy, 0.055, w, 0.045, 0.085);
    box(g, m.glass, 0, h * 0.28, 0.04, w - 0.09, h * 0.4, 0.025);
    box(g, m.glass, 0, -h * 0.44, 0.04, w - 0.09, h * 0.08, 0.025);
    const sash = new THREE.Group();
    sash.position.set(0, h * 0.055, 0.07);
    sash.rotation.x = -0.28;
    g.add(sash);
    box(sash, m.glass, 0, -h * 0.21, 0, w - 0.08, h * 0.4, 0.027);
    for (const x of [-w / 2 + 0.035, w / 2 - 0.035])
      box(sash, m.trim, x, -h * 0.21, 0.025, 0.045, h * 0.42, 0.055);
    for (const yy of [0, -h * 0.42])
      box(sash, m.trim, 0, yy, 0.025, w - 0.025, 0.045, 0.055);
    box(g, m.metal, 0, -h / 2 - 0.04, 0.07, w + 0.12, 0.065, 0.18);
    return { group: g, sash };
  }
  function roof(parent, x, y, z, w, d, tilt) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.x = tilt;
    parent.add(g);
    const left = 0.2 - x,
      right = 2.0 - x,
      back = (3.075 - z + Math.sin(tilt) * 0.09) / Math.cos(tilt),
      frontRight = (4.7 - z + Math.sin(tilt) * 0.09) / Math.cos(tilt);
    const outline = (width, depth) => [
      [-width / 2, -depth / 2],
      [width / 2, -depth / 2],
      [width / 2, frontRight],
      [right, frontRight],
      [right, back],
      [left, back],
      [left, frontRight],
      [-width / 2, frontRight],
    ];
    const fascia = shape(g, m.navy, outline(w, d), -0.005, 0.14);
    const undersideIndices = [],
      fasciaIndices = [],
      normals = fascia.geometry.attributes.normal;
    // Reuse the bottom face so the white soffit stays inside the blue fascia.
    for (let i = 0; i < normals.count; i += 3) {
      const indices = normals.getY(i) < -0.99 ? undersideIndices : fasciaIndices;
      indices.push(i, i + 1, i + 2);
    }
    const underside = fascia.geometry.clone();
    underside.clearGroups();
    underside.setIndex(undersideIndices);
    fascia.geometry.clearGroups();
    fascia.geometry.setIndex(fasciaIndices);
    const soffitMaterial = m.trim.clone();
    // Neutralize the green ground bounce on the downward-facing white soffit.
    soffitMaterial.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <lights_pars_begin>",
        THREE.ShaderChunk.lights_pars_begin.replace(
          "hemiLight.groundColor",
          "vec3(dot(hemiLight.groundColor, vec3(0.2126, 0.7152, 0.0722)))",
        ),
      );
    };
    soffitMaterial.customProgramCacheKey = () => "neutral-roof-soffit";
    mesh(g, underside, soffitMaterial, 0, 0, 0);
    const surface = shape(g, m.roof, outline(w + 0.07, d + 0.07), 0.09, 0.1);
    box(g, m.trim, 0, 0.08, -d / 2, w + 0.1, 0.16, 0.065);
    for (const [a, b, end] of [
      [-w / 2, left, frontRight],
      [right, w / 2, frontRight],
    ])
      box(g, m.trim, (a + b) / 2, 0.08, end, b - a, 0.16, 0.065);
    for (let i = -w / 2 + 0.7; i < w / 2; i += 0.7) {
      const end = i > left && i < right ? back : frontRight;
      box(g, m.metal, i, 0.098, (end - d / 2) / 2, 0.018, 0.014, end + d / 2);
    }
    return surface;
  }
  function door(parent, x, y, z, angle = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = angle;
    parent.add(g);
    fixedSize.add(g);
    box(g, m.metal, 0, 0, 0, 1.02, 2.42, 0.09);
    box(g, m.navy, 0, 0, 0.055, 0.89, 2.29, 0.04);
    box(g, m.metal, 0.32, 0, 0.09, 0.035, 0.22, 0.055);
    box(g, m.concrete, 0, -1.23, 0.18, 1.22, 0.09, 0.5);
    return g;
  }
  function ac(parent, x, y, z, size = 0.8, angle = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = angle;
    parent.add(g);
    fixedSize.add(g);
    box(g, m.trim, 0, 0, 0, size, size * 0.77, size * 0.39, 0.045);
    const hub = mesh(
      g,
      new THREE.CylinderGeometry(size * 0.29, size * 0.29, 0.018, 24),
      m.metal,
      -0.06,
      0,
      size * 0.21,
    );
    hub.rotation.x = Math.PI / 2;
    const rotor = new THREE.Group();
    rotor.position.set(-0.06, 0, size * 0.229);
    g.add(rotor);
    for (let j = 0; j < 4; j++) {
      const blade = box(rotor, m.dark, 0, 0, 0, size * 0.43, 0.045, 0.015);
      blade.rotation.z = (j * Math.PI) / 4;
    }
    fans.push(rotor);
    for (let k = -2; k <= 2; k++)
      box(
        g,
        m.trim,
        k * size * 0.09 - 0.06,
        0,
        size * 0.25,
        0.012,
        size * 0.53,
        0.012,
      );
    box(
      g,
      m.blue,
      size * 0.32,
      size * 0.22,
      size * 0.21,
      size * 0.11,
      0.04,
      0.015,
    );
    for (const foot of [-1, 1])
      box(
        g,
        m.metal,
        foot * size * 0.32,
        -size * 0.44,
        0,
        0.055,
        size * 0.1,
        size * 0.53,
      );
    return g;
  }
  function wallLamp(parent, x, y, z, angle = 0, tilt = 0.28) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = angle;
    parent.add(g);
    fixedSize.add(g);
    const fixture = new THREE.Group();
    fixture.rotation.x = tilt;
    g.add(fixture);
    fixtures.push({ parent: g, tilt });
    box(fixture, m.dark, 0, 0, 0.06, 0.35, 0.2, 0.18, 0.035);
    box(fixture, m.cream, 0, -0.025, 0.16, 0.26, 0.1, 0.015);
    return g;
  }
  return {
    mesh,
    box,
    beam,
    shape,
    windowAt,
    awningWindow,
    roof,
    door,
    ac,
    wallLamp,
  };
}
