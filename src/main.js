import * as THREE from 'three';
import { createStrokedToon } from './core/stroked-toon.js';
import { createDioramaOrbit } from './core/orbit.js';
import { createCampus } from './scene/campus.js';

const canvas = document.querySelector('canvas');
try {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const look = createStrokedToon(renderer, { ink: 0x454a41, thickness: .0022, maxDpr: 1.75 });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, .1, 250);
  scene.add(new THREE.HemisphereLight(0xe8f1fa, 0xa2aa80, 2.0));
  const sun = new THREE.DirectionalLight(0xfff2d9, 2.5);
  sun.position.set(-12, 24, 15); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 65 });
  sun.shadow.camera.updateProjectionMatrix(); sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -.0003; sun.shadow.normalBias = .025; scene.add(sun);
  const fill = new THREE.DirectionalLight(0xd6e9f7, .65); fill.position.set(15, 10, -10); scene.add(fill);
  const campus = createCampus(look); scene.add(campus.root);
  const target = new THREE.Vector3(0, 3.8, -1);
  const direction = new THREE.Vector3(-.7, .7, 1.8).normalize();
  const corners = [];
  campus.root.updateMatrixWorld(true);
  campus.root.traverse(object=>{
    if(!object.isMesh)return;
    const positions=object.geometry.attributes.position;
    for(let i=0;i<positions.count;i++)corners.push(new THREE.Vector3().fromBufferAttribute(positions,i).applyMatrix4(object.matrixWorld));
  });
  camera.position.copy(target).addScaledVector(direction, 70); camera.lookAt(target);
  const orbit = createDioramaOrbit(camera, canvas, { target, minDistance: 20, maxDistance: 150, maxPolarAngle: Math.PI / 2 - .035, onChange: render });
  let time = 0, frozen = false, last = 0;
  let autoOrbit = false;
  orbit.controls.autoRotateSpeed = .6;
  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pause = document.querySelector('#pause');
  const autoOrbitButton = document.querySelector('#auto-orbit');
  function setAutoOrbit(enabled) {
    autoOrbit=enabled;
    autoOrbitButton.textContent=enabled ? 'Stop orbit' : 'Auto orbit';
    autoOrbitButton.setAttribute('aria-pressed',String(enabled));
  }
  function syncPause() { pause.textContent = playing ? 'Pause motion' : 'Play motion'; pause.setAttribute('aria-pressed', String(!playing)); }
  function render() { campus.evaluate(time); look.render(scene,camera); }
  function fit() {
    const { width, height } = canvas.getBoundingClientRect(); if(width < 2 || height < 2) return;
    renderer.setSize(width,height,false); camera.aspect=width/height; camera.updateProjectionMatrix();
    let lo=10,hi=180;
    for(let i=0;i<45;i++) {
      const d=(lo+hi)/2; camera.position.copy(target).addScaledVector(direction,d);camera.lookAt(target);camera.updateMatrixWorld(true);
      const fits=corners.every(v=>{const p=v.clone().project(camera);return Math.abs(p.x)<.90 && Math.abs(p.y)<.80;});
      if(fits)hi=d;else lo=d;
    }
    camera.position.copy(target).addScaledVector(direction,hi);camera.lookAt(target);
    camera.userData.fitDistance=hi;camera.userData.subjectScale=1;camera.userData.distance=hi;
    orbit.heroPosition.copy(camera.position);orbit.heroTarget.copy(target);orbit.controls.target.copy(target);
    orbit.controls.maxDistance=Math.max(150,hi*1.5);orbit.controls.update();render();
  }
  function freeze(t) {
    if(!Number.isFinite(t)) throw new Error('Freeze requires a finite time');
    frozen=true;time=t;render();
  }
  pause.addEventListener('click',()=>{ playing=!playing;frozen=false;syncPause(); });
  autoOrbitButton.addEventListener('click',()=>{
    setAutoOrbit(!autoOrbit);
    if(autoOrbit){playing=true;frozen=false;syncPause();}
  });
  orbit.controls.addEventListener('start',()=>setAutoOrbit(false));
  canvas.addEventListener('keydown',e=>{if(e.key.startsWith('Arrow')||e.key.toLowerCase()==='r')setAutoOrbit(false);});
  document.querySelector('#reset').addEventListener('click',()=>{setAutoOrbit(false);orbit.reset();});
  const fullscreenButton=document.querySelector('#fullscreen');
  fullscreenButton.hidden=!document.fullscreenEnabled;
  fullscreenButton.addEventListener('click',async()=>{
    try {
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.querySelector('main').requestFullscreen();
    } catch { fullscreenButton.textContent='Fullscreen unavailable'; }
  });
  document.addEventListener('fullscreenchange',()=>{
    const active=Boolean(document.fullscreenElement);
    fullscreenButton.textContent=active?'Exit fullscreen':'Fullscreen';
    fullscreenButton.setAttribute('aria-pressed',String(active));
  });
  window.addEventListener('resize',fit);
  syncPause();fit();
  if(new URLSearchParams(location.search).get('view')==='rear-service') {
    const focus=new THREE.Vector3(-4.6,4.9,-8.4),offset=new THREE.Vector3(-9,-3,-23).normalize();
    camera.position.copy(focus).addScaledVector(offset,Math.max(24,16/camera.aspect));
    orbit.controls.target.copy(focus);orbit.controls.update();render();
  }
  const initial = new URLSearchParams(location.search).get('t');
  if(initial !== null && Number.isFinite(Number(initial)))freeze(Number(initial));
  renderer.setAnimationLoop(ms=>{
    const delta=last?Math.min((ms-last)/1000,.05):0;last=ms;
    if(playing&&!frozen){
      time+=delta;
      if(autoOrbit){orbit.controls.autoRotate=true;orbit.controls.update(delta);orbit.controls.autoRotate=false;}
      render();
    }
  });
  window.__diorama={ THREE, scene, camera, renderer, ...campus, orbit, freeze,
    view(pos,tgt){camera.position.fromArray(pos);orbit.controls.target.fromArray(tgt);orbit.controls.update();render();},
    audit:{loop:12,movers:[],emitters:[]},
    get autoOrbit(){return autoOrbit;},get time(){return time;},get playing(){return playing;},
  };
  window.__dioramaReady=true;
  document.querySelector('#loading').hidden=true;
} catch(error) {
  const status=document.querySelector('#loading');status.hidden=false;
  status.textContent='The scene could not load. Please use a browser with WebGL 2 enabled.';
  console.error(error);
}
