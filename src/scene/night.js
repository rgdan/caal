import * as THREE from 'three';

export function createNightLighting({root,look,fixtures,glazing,materials}) {
  const effects=new THREE.Group();effects.name='night-lighting';effects.visible=false;root.add(effects);
  const pixels=new Uint8Array(32*32*4);
  for(let y=0;y<32;y++)for(let x=0;x<32;x++) {
    const u=(x-15.5)/15.5,v=(y-15.5)/15.5,i=(y*32+x)*4;
    pixels.set([255,255,255,Math.round(255*(1-u*u)**2*(1-v*v)**2)],i);
  }
  const texture=new THREE.DataTexture(pixels,32,32,THREE.RGBAFormat);
  texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;
  const glowMaterial=look.flat(0xffd59a,{map:texture,transparent:true,opacity:.18,depthWrite:false,blending:THREE.AdditiveBlending});
  const lights=[],glows=[];
  root.updateMatrixWorld(true);
  const inverse=root.matrixWorld.clone().invert();
  function glow(parent,width,height,depth,tilt=0) {
    const frame=inverse.clone().multiply(parent.matrixWorld).multiply(new THREE.Matrix4().makeRotationX(tilt));
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(width,height),glowMaterial);
    plane.raycast=()=>{}; // Light halos must not intercept facade hit tests.
    plane.position.z=depth;plane.updateMatrix();plane.applyMatrix4(frame);
    effects.add(plane);glows.push(plane);
    return frame;
  }
  for(const {parent,width,height,depth} of glazing)glow(parent,width+.26,height+.26,depth);
  for(const {parent,tilt} of fixtures) {
    const frame=glow(parent,.66,.45,.19,tilt);
    const light=new THREE.SpotLight(0xffd59a,16,4.5,Math.PI/3,.75,1.8);
    light.position.set(0,-.04,.25).applyMatrix4(frame);
    light.target.position.set(0,-1.65,-.05).applyMatrix4(frame);
    effects.add(light,light.target);lights.push(light);
  }
  function setNight(enabled) {
    effects.visible=enabled;
    for(const material of [materials.glass,materials.darkGlass]) {
      material.emissive.setHex(0xffcb82);material.emissiveIntensity=enabled?.42:0;
    }
    materials.cream.emissive.setHex(0xffd59a);materials.cream.emissiveIntensity=enabled?1.5:0;
  }
  return {setNight,lights,glows,effects};
}
