import * as THREE from "three";
import { createStrokedToon } from "../core/stroked-toon.js";
import { createCampus } from "../scene/campus.js";
import { createCameraRig } from "./camera.js";

export function createViewer(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  const look = createStrokedToon(renderer, {
    ink: 0x454a41,
    thickness: 0.0022,
    maxDpr: 1.75,
  });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 250);
  const hemisphere = new THREE.HemisphereLight(0xe8f1fa, 0xa2aa80, 2.0);
  scene.add(hemisphere);
  const sun = new THREE.DirectionalLight(0xfff2d9, 2.5);
  sun.position.set(-12, 24, 15);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -22,
    right: 22,
    top: 22,
    bottom: -22,
    near: 1,
    far: 65,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.025;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xd6e9f7, 0.65);
  fill.position.set(15, 10, -10);
  scene.add(fill);
  const campus = createCampus(look);
  scene.add(campus.root);

  let night = false,
    time = 0,
    frozen = false,
    last = 0,
    autoOrbit = false,
    transparentBackground = false;
  let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const backgrounds = { day: "#f5f4ee", night: "#111c2a" };
  const listeners = new Set();
  const notify = () => {
    for (const listener of listeners) listener();
  };
  function render() {
    campus.evaluate(time);
    look.render(scene, camera);
  }
  const { orbit, fit } = createCameraRig({
    camera,
    canvas,
    renderer,
    root: campus.root,
    render,
  });
  orbit.controls.autoRotateSpeed = 0.6;

  function setNight(enabled) {
    night = enabled;
    campus.nightLighting.setNight(night);
    hemisphere.intensity = night ? 0.28 : 2;
    sun.intensity = night ? 0.08 : 2.5;
    sun.color.setHex(night ? 0xb7cdff : 0xfff2d9);
    fill.intensity = night ? 0.18 : 0.65;
    notify();
    render();
  }
  function setBackground(color) {
    if (!/^#[0-9a-f]{6}$/i.test(color)) return;
    backgrounds[night ? "night" : "day"] = color;
    transparentBackground = false;
    notify();
  }
  function setTransparentBackground(enabled) {
    transparentBackground = Boolean(enabled);
    notify();
  }
  function captureScreenshot({ transparent = transparentBackground } = {}) {
    render();
    const image = document.createElement("canvas");
    image.width = canvas.width;
    image.height = canvas.height;
    const context = image.getContext("2d");
    if (!context) throw new Error("PNG export is unavailable");
    if (!transparent) {
      context.fillStyle = backgrounds[night ? "night" : "day"];
      context.fillRect(0, 0, image.width, image.height);
    }
    // Copy immediately after rendering: WebGL clears its drawing buffer between frames.
    context.drawImage(canvas, 0, 0);
    return new Promise((resolve, reject) => {
      image.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("PNG export failed"));
      }, "image/png");
    });
  }
  function setAutoOrbit(enabled) {
    autoOrbit = enabled;
    notify();
  }
  function toggleAutoOrbit() {
    setAutoOrbit(!autoOrbit);
    if (autoOrbit) {
      playing = true;
      frozen = false;
      notify();
    }
  }
  function toggleMotion() {
    playing = !playing;
    frozen = false;
    notify();
  }
  function freeze(seconds) {
    if (!Number.isFinite(seconds))
      throw new Error("Freeze requires a finite time");
    frozen = true;
    time = seconds;
    render();
  }
  function view(position, target) {
    camera.position.fromArray(position);
    orbit.controls.target.fromArray(target);
    orbit.controls.update();
    render();
  }
  function reset() {
    setAutoOrbit(false);
    orbit.reset();
  }
  orbit.controls.addEventListener("start", () => setAutoOrbit(false));

  function start() {
    window.addEventListener("resize", fit);
    fit();
    if (new URLSearchParams(location.search).get("view") === "rear-service") {
      const focus = new THREE.Vector3(-4.6, 4.9, -8.4);
      const offset = new THREE.Vector3(-9, -3, -23).normalize();
      camera.position
        .copy(focus)
        .addScaledVector(offset, Math.max(24, 16 / camera.aspect));
      orbit.controls.target.copy(focus);
      orbit.controls.update();
      render();
    }
    const initial = new URLSearchParams(location.search).get("t");
    if (initial !== null && Number.isFinite(Number(initial)))
      freeze(Number(initial));
    renderer.setAnimationLoop((ms) => {
      const delta = last ? Math.min((ms - last) / 1000, 0.05) : 0;
      last = ms;
      if (playing && !frozen) {
        time += delta;
        if (autoOrbit) {
          orbit.controls.autoRotate = true;
          orbit.controls.update(delta);
          orbit.controls.autoRotate = false;
        }
        render();
      }
    });
  }
  return {
    THREE,
    scene,
    camera,
    renderer,
    ...campus,
    orbit,
    freeze,
    setNight,
    view,
    start,
    setBackground,
    setTransparentBackground,
    captureScreenshot,
    toggleAutoOrbit,
    toggleMotion,
    reset,
    subscribe(listener) {
      listeners.add(listener);
    },
    audit: { loop: 12, movers: [], emitters: [] },
    get autoOrbit() {
      return autoOrbit;
    },
    get time() {
      return time;
    },
    get playing() {
      return playing;
    },
    get night() {
      return night;
    },
    get transparentBackground() {
      return transparentBackground;
    },
    get background() {
      return backgrounds[night ? "night" : "day"];
    },
  };
}
