import * as THREE from "three";
import { createDioramaOrbit } from "../core/orbit.js";

export function createCameraRig({ camera, canvas, renderer, root, render }) {
  const target = new THREE.Vector3(0, 3.8, -1);
  const direction = new THREE.Vector3(-0.7, 0.7, 1.8).normalize();
  const vertices = [];
  root.updateMatrixWorld(true);
  root.traverse((object) => {
    if (!object.isMesh) return;
    const positions = object.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      vertices.push(
        new THREE.Vector3()
          .fromBufferAttribute(positions, i)
          .applyMatrix4(object.matrixWorld),
      );
    }
  });

  camera.position.copy(target).addScaledVector(direction, 70);
  camera.lookAt(target);
  const orbit = createDioramaOrbit(camera, canvas, {
    target,
    minDistance: 20,
    maxDistance: 150,
    maxPolarAngle: Math.PI / 2 - 0.035,
    onChange: render,
  });

  function fit() {
    const { width, height } = canvas.getBoundingClientRect();
    if (width < 2 || height < 2) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    let lower = 10,
      upper = 180;
    for (let i = 0; i < 45; i++) {
      const distance = (lower + upper) / 2;
      camera.position.copy(target).addScaledVector(direction, distance);
      camera.lookAt(target);
      camera.updateMatrixWorld(true);
      const fits = vertices.every((vertex) => {
        const projected = vertex.clone().project(camera);
        return Math.abs(projected.x) < 0.9 && Math.abs(projected.y) < 0.8;
      });
      if (fits) upper = distance;
      else lower = distance;
    }
    camera.position.copy(target).addScaledVector(direction, upper);
    camera.lookAt(target);
    camera.userData.fitDistance = upper;
    camera.userData.subjectScale = 1;
    camera.userData.distance = upper;
    orbit.heroPosition.copy(camera.position);
    orbit.heroTarget.copy(target);
    orbit.controls.target.copy(target);
    orbit.controls.maxDistance = Math.max(150, upper * 1.5);
    orbit.controls.update();
    render();
  }
  return { orbit, fit };
}
