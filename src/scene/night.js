// Creates the nighttime lights, beams, and window and sign glow.

import * as THREE from "three";

export function createNightLighting({
  root,
  look,
  fixtures,
  glazing,
  materials,
  signage,
}) {
  const effects = new THREE.Group();
  effects.name = "night-lighting";
  effects.visible = false;
  root.add(effects);
  const pixels = new Uint8Array(32 * 32 * 4);
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 32; x++) {
      const u = (x - 15.5) / 15.5,
        v = (y - 15.5) / 15.5,
        i = (y * 32 + x) * 4;
      pixels.set(
        [255, 255, 255, Math.round(255 * (1 - u * u) ** 2 * (1 - v * v) ** 2)],
        i,
      );
    }
  const texture = new THREE.DataTexture(pixels, 32, 32, THREE.RGBAFormat);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  const glowMaterial = look.flat(0xffd59a, {
    map: texture,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const lights = [],
    glows = [],
    beams = [];
  const beamGeometry = new THREE.CylinderGeometry(
    0.015,
    0.65,
    1.55,
    24,
    1,
    true,
  );
  const beamMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; varying vec3 vNormal; varying vec3 vView;
      void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.0);vNormal=normalize(normalMatrix*normal);vView=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec2 vUv; varying vec3 vNormal; varying vec3 vView;
      void main(){float edge=pow(1.0-abs(dot(normalize(vNormal),normalize(vView))),1.5);float fade=smoothstep(0.0,.25,vUv.y);gl_FragColor=vec4(1.0,.78,.49,.11*fade*(.35+.65*edge));}`,
  });
  beamMaterial.userData.outlineParameters = { visible: false };
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  function glow(parent, width, height, depth, tilt = 0) {
    const frame = inverse
      .clone()
      .multiply(parent.matrixWorld)
      .multiply(new THREE.Matrix4().makeRotationX(tilt));
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      glowMaterial,
    );
    plane.raycast = () => {}; // Light halos must not intercept facade hit tests.
    plane.position.z = depth;
    plane.updateMatrix();
    plane.applyMatrix4(frame);
    effects.add(plane);
    glows.push(plane);
    return frame;
  }
  for (const { parent, width, height, depth } of glazing)
    glow(parent, width + 0.26, height + 0.26, depth);
  for (const { parent, tilt } of fixtures) {
    const frame = glow(parent, 0.66, 0.45, 0.19, tilt);
    const light = new THREE.SpotLight(
      0xffd59a,
      16,
      4.5,
      Math.PI / 3,
      0.75,
      1.8,
    );
    light.position.set(0, -0.04, 0.25).applyMatrix4(frame);
    light.target.position.set(0, -1.65, -0.05).applyMatrix4(frame);
    const beam = new THREE.Mesh(beamGeometry, beamMaterial);
    beam.position.set(0, -0.025, 0.16).applyMatrix4(frame);
    beam.position.y -= 0.775;
    beam.raycast = () => {};
    effects.add(beam);
    beams.push(beam);
    effects.add(light, light.target);
    lights.push(light);
  }
  const signBounds = new THREE.Box3();
  for (const part of signage)
    signBounds.union(new THREE.Box3().setFromObject(part));
  const signSize = signBounds.getSize(new THREE.Vector3()),
    signCenter = signBounds.getCenter(new THREE.Vector3());
  const glowWidth = signSize.x + 0.4,
    glowHeight = signSize.y + 0.4,
    scale = 180;
  const mask = document.createElement("canvas");
  mask.width = Math.ceil(glowWidth * scale);
  mask.height = Math.ceil(glowHeight * scale);
  const context = mask.getContext("2d");
  context.fillStyle = "#fff";
  for (const part of signage) {
    const geometry = part.geometry,
      positions = geometry.attributes.position,
      index = geometry.index;
    const count = index ? index.count : positions.count,
      point = new THREE.Vector3();
    for (let i = 0; i < count; i += 3) {
      context.beginPath();
      for (let j = 0; j < 3; j++) {
        point
          .fromBufferAttribute(positions, index ? index.getX(i + j) : i + j)
          .applyMatrix4(part.matrixWorld);
        const x = (point.x - signCenter.x + glowWidth / 2) * scale,
          y = (signCenter.y + glowHeight / 2 - point.y) * scale;
        if (j === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.closePath();
      context.fill();
    }
  }
  const halo = document.createElement("canvas");
  halo.width = mask.width;
  halo.height = mask.height;
  const haloContext = halo.getContext("2d");
  haloContext.filter = "blur(10px)";
  haloContext.drawImage(mask, 0, 0);
  haloContext.filter = "blur(3px)";
  haloContext.globalAlpha = 0.5;
  haloContext.drawImage(mask, 0, 0);
  const signTexture = new THREE.CanvasTexture(halo);
  const signGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(glowWidth, glowHeight),
    look.flat(0xffffff, {
      map: signTexture,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  signGlow.position
    .set(signCenter.x, signCenter.y, signBounds.min.z - 0.01)
    .applyMatrix4(inverse);
  signGlow.raycast = () => {};
  const signLight = new THREE.SpotLight(
    0xffffff,
    0.15,
    4,
    Math.PI / 2.6,
    0.9,
    2,
  );
  signLight.position
    .set(signCenter.x, signBounds.min.y - 0.22, signBounds.max.z + 1)
    .applyMatrix4(inverse);
  signLight.target.position
    .set(signCenter.x, signCenter.y + 0.1, signBounds.min.z - 0.02)
    .applyMatrix4(inverse);
  effects.add(signGlow, signLight, signLight.target);
  function setNight(enabled) {
    effects.visible = enabled;
    for (const material of [materials.glass, materials.darkGlass]) {
      material.emissive.setHex(0xffcb82);
      material.emissiveIntensity = enabled ? 0.42 : 0;
    }
    materials.cream.emissive.setHex(0xffd59a);
    materials.cream.emissiveIntensity = enabled ? 1.5 : 0;
  }
  return { setNight, lights, glows, beams, effects, signGlow, signLight };
}
