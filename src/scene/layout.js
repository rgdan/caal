import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function finishBuilding(context, rearParts) {
  const { root, assemblies, landmarks, fixedSize, fans, components } = context;
  const { balcony, catwalk, catwalkFloor } = rearParts;
  const { mesh } = components;
  // Widen the front and lengthen the side while keeping openings and fittings their original size.
  const expandedX = (x) =>
    x >= 1.95 ? x : x - 0.5 * Math.min(1, (1.95 - x) / 1.85);
  const extendedZ = (z) => (z < 4 ? 4 + (z - 4) * 1.2 : z);
  root.updateMatrixWorld(true);
  function expandBuilding(object) {
    if (fixedSize.has(object)) {
      const point = object.getWorldPosition(new THREE.Vector3());
      point.x = expandedX(point.x);
      point.z = extendedZ(point.z);
      object.position.copy(object.parent.worldToLocal(point));
      return;
    }
    if (object.isMesh) {
      const geo = object.geometry.clone(),
        positions = geo.attributes.position,
        inverse = object.matrixWorld.clone().invert(),
        point = new THREE.Vector3();
      for (let i = 0; i < positions.count; i++) {
        point
          .fromBufferAttribute(positions, i)
          .applyMatrix4(object.matrixWorld);
        point.x = expandedX(point.x);
        point.z = extendedZ(point.z);
        point.applyMatrix4(inverse);
        positions.setXYZ(i, point.x, point.y, point.z);
      }
      geo.computeVertexNormals();
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
      object.geometry = geo;
    }
    for (const child of object.children) expandBuilding(child);
  }
  expandBuilding(root);
  root.updateMatrixWorld(true);
  // Center the office windows against the finished, widened wall faces.
  for (const [face, window, fraction] of [
    [landmarks.rearUpperBay, landmarks.rearUpperWindows[0], 0.25],
    [landmarks.rearUpperBay, landmarks.rearUpperWindows[1], 0.75],
    [landmarks.rearLowerPier, landmarks.rearLowerWindow, 0.5],
  ]) {
    const bounds = new THREE.Box3().setFromObject(face),
      center = new THREE.Box3()
        .setFromObject(window)
        .getCenter(new THREE.Vector3());
    window.position.x +=
      bounds.min.x + (bounds.max.x - bounds.min.x) * fraction - center.x;
    window.position.y += (bounds.min.y + bounds.max.y) / 2 - center.y;
  }
  // Keep the plan-defining meshes separate so QA measures the built footprint.
  const preserved = new Set([
    landmarks.sign,
    landmarks.signDivider,
    ...landmarks.signWords,
    landmarks.mainRoof,
    landmarks.towerBlue,
    landmarks.leftBlock,
    landmarks.entryBackWall,
    landmarks.signWall,
    landmarks.groundFloor,
    landmarks.chimneyBody,
    landmarks.rightStairBlock,
    landmarks.leftRearWing,
    landmarks.leftRearRise,
    landmarks.leftWindowPier,
    landmarks.leftFrontPier,
    landmarks.rearTallBlock,
    landmarks.rearTallCap,
    landmarks.rearUpperBay,
    landmarks.rearLowerPier,
    landmarks.rearBalconySlab,
    landmarks.rearServiceBeam,
    landmarks.rearServiceWall,
  ]);
  const moving = new Set([
    ...fans,
    landmarks.rearBalcony,
    landmarks.rearCatwalk,
    catwalkFloor,
    ...landmarks.maintenanceDoors,
    ...landmarks.rearServiceWindows,
    ...landmarks.rearUpperWindows,
    landmarks.rearLowerWindow,
    landmarks.frontDoor,
    landmarks.rearDoor,
    landmarks.leftDoor,
    ...landmarks.frontWindows.map((w) => w.group),
    ...landmarks.leftRearWindows,
    ...landmarks.leftUpperWindows,
    ...landmarks.leftLowerWindows,
    ...landmarks.leftSunshades,
  ]);
  for (const assembly of [
    ...Object.values(assemblies),
    ...landmarks.leftUpperWindows,
    ...landmarks.leftLowerWindows,
    ...landmarks.leftSunshades,
    balcony,
    catwalk,
    catwalkFloor,
    ...landmarks.maintenanceDoors,
    ...landmarks.rearServiceWindows,
    ...landmarks.rearUpperWindows,
    landmarks.rearLowerWindow,
  ]) {
    assembly.updateMatrixWorld(true);
    const inverse = assembly.matrixWorld.clone().invert();
    const batches = new Map(),
      remove = [];
    assembly.traverse((obj) => {
      if (!obj.isMesh) return;
      if (preserved.has(obj)) return;
      for (let p = obj.parent; p && p !== assembly; p = p.parent)
        if (moving.has(p)) return;
      const geo = obj.geometry
        .clone()
        .applyMatrix4(inverse.clone().multiply(obj.matrixWorld));
      if (!geo.getAttribute("uv"))
        geo.setAttribute(
          "uv",
          new THREE.Float32BufferAttribute(
            new Float32Array(geo.attributes.position.count * 2),
            2,
          ),
        );
      const list = batches.get(obj.material) || [];
      list.push(geo);
      batches.set(obj.material, list);
      remove.push(obj);
    });
    for (const obj of remove) obj.removeFromParent();
    for (const [mat, geos] of batches) {
      const merged = mergeGeometries(
        geos.map((g) => (g.index ? g.toNonIndexed() : g)),
      );
      mesh(assembly, merged, mat, 0, 0, 0);
      geos.forEach((g) => g.dispose());
    }
  }
}
