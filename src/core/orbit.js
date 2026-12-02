/*!
MIT License

Copyright (c) 2026 Nehal Kanak / Sloemo01

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
// Start with a deterministic hero view; the app controls optional auto orbit.
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export function createDioramaOrbit(
  camera,
  canvas,
  {
    target,
    minDistance = 1,
    maxDistance = 100,
    minPolarAngle = 0.08,
    maxPolarAngle = Math.PI - 0.08,
    clickSlop = 5,
    onSelect = () => {},
    onChange = () => {},
  } = {},
) {
  const controls = new OrbitControls(camera, canvas);
  if (target) controls.target.copy(target);
  controls.enablePan = true;
  controls.screenSpacePanning = true;
  controls.autoRotate = false;
  // No damping tail: a drag must not move the camera after QA resets it.
  controls.enableDamping = false;
  Object.assign(controls, {
    minDistance,
    maxDistance,
    minPolarAngle,
    maxPolarAngle,
  });
  controls.update();
  const heroPosition = camera.position.clone(),
    heroTarget = controls.target.clone();
  const heroZoom = camera.zoom;
  const pointers = new Map();
  let gesture = false;
  function down(e) {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: false });
    if (pointers.size > 1) {
      gesture = true;
      for (const p of pointers.values()) p.moved = true;
    }
  }
  function move(e) {
    const p = pointers.get(e.pointerId);
    if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > clickSlop)
      p.moved = true;
  }
  function up(e) {
    const p = pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > clickSlop)
      p.moved = true;
    if (
      p &&
      !p.moved &&
      !gesture &&
      (e.button === 0 || e.pointerType === "touch")
    )
      onSelect(e);
    if (!pointers.size) gesture = false;
  }
  function cancel(e) {
    pointers.delete(e.pointerId);
    if (!pointers.size) gesture = false;
  }
  function reset() {
    pointers.clear();
    gesture = false;
    camera.position.copy(heroPosition);
    camera.zoom = heroZoom;
    controls.target.copy(heroTarget);
    camera.updateProjectionMatrix();
    controls.update();
    onChange();
  }
  const listeners = [
    ["pointerdown", down],
    ["pointermove", move],
    ["pointerup", up],
    ["pointercancel", cancel],
  ];
  // Capture movement before OrbitControls or app bubbling handlers consume it.
  for (const [name, fn] of listeners) canvas.addEventListener(name, fn, true);
  controls.addEventListener("change", onChange);
  return {
    controls,
    reset,
    heroPosition,
    heroTarget,
    dispose() {
      for (const [name, fn] of listeners)
        canvas.removeEventListener(name, fn, true);
      controls.removeEventListener("change", onChange);
      controls.dispose();
      pointers.clear();
    },
  };
}
