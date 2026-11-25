import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import signTypeface from 'three/examples/fonts/gentilis_regular.typeface.json';
import { createNightLighting } from './night.js';

export const REQUIRED = ['building', 'front', 'right', 'windows', 'tower', 'service', 'drainage', 'rear', 'landscape'];

export function createCampus(look) {
  const root = new THREE.Group();
  const assemblies = Object.fromEntries(REQUIRED.map(id => {
    const group = new THREE.Group(); group.name = id; root.add(group); return [id, group];
  }));
  const colors = { wall: 0xc7c6bc, trim: 0xe9e9df, roof: 0xd9dedc, navy: 0x34465b, blue: 0x7f97b0,
    yellow: 0xead449, glass: 0x52737b, darkGlass: 0x344b53, metal: 0xb7c4c5, dark: 0x394343,
    concrete: 0xd5d0bb, cream: 0xe1d6a8, rail: 0x315657 };
  const m = Object.fromEntries(Object.entries(colors).map(([k, c]) => [k, look.toon(c, {
    stroke: ['trim', 'metal'].includes(k) ? .0013 : .0022,
    outline: !['glass', 'darkGlass'].includes(k),
  })]));
  const fans = [];
  const fixtures=[],glazing=[];
  const fixedSize = new Set();
  const landmarks = {};
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  function mesh(parent, geo, mat, x, y, z) {
    const item = new THREE.Mesh(geo, mat); item.position.set(x, y, z);
    item.castShadow = true; item.receiveShadow = true; parent.add(item); return item;
  }
  function box(parent, mat, x, y, z, w, h, d, bevel = 0) {
    const geo = bevel ? new RoundedBoxGeometry(w, h, d, 1, bevel) : boxGeo;
    const item = mesh(parent, geo, mat, x, y, z); if (!bevel) item.scale.set(w, h, d); return item;
  }
  function beam(parent, mat, a, b, radius = .035, segments = 8) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), delta = end.clone().sub(start);
    const item = mesh(parent, new THREE.CylinderGeometry(radius, radius, delta.length(), segments), mat, ...start.clone().add(end).multiplyScalar(.5).toArray());
    item.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize()); return item;
  }
  function shape(parent, mat, points, y, depth = .1) {
    const path = new THREE.Shape(); path.moveTo(...points[0]); points.slice(1).forEach(p => path.lineTo(...p)); path.closePath();
    const geo = new THREE.ExtrudeGeometry(path, { depth, bevelEnabled: false, curveSegments: 32 });
    geo.rotateX(Math.PI / 2); geo.translate(0, y, 0); return mesh(parent, geo, mat, 0, 0, 0);
  }
  function windowAt(parent, x, y, z, w = .83, h = 2.15, angle = 0) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = angle; parent.add(g);
    fixedSize.add(g);
    glazing.push({parent:g,width:w,height:h,depth:.095});
    box(g, m.darkGlass, 0, 0, -.014, w, h, .055);
    box(g, m.glass, 0, h * .12, .018, w - .11, h * .69, .022);
    for (const sx of [-1, 1]) box(g, m.trim, sx * (w / 2 - .025), 0, .045, .05, h + .06, .085);
    for (const sy of [-h / 2, -h * .31, h * .06, h / 2]) box(g, m.trim, 0, sy, .045, w, .055, .085);
    box(g, m.metal, 0, -h / 2 - .055, .06, w + .13, .07, .19);
    return g;
  }
  function awningWindow(parent,x,y,z,w=.64,h=2.12,angle=0) {
    const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=angle;parent.add(g);
    fixedSize.add(g);
    glazing.push({parent:g,width:w,height:h,depth:.10});
    box(g,m.darkGlass,0,0,0,w,h,.055);
    for(const x of [-w/2,w/2])box(g,m.trim,x,0,.055,.047,h+.05,.085);
    for(const yy of [-h/2,-h*.365,h*.055,h/2])box(g,m.trim,0,yy,.055,w,.045,.085);
    box(g,m.glass,0,h*.28,.04,w-.09,h*.40,.025);
    box(g,m.glass,0,-h*.44,.04,w-.09,h*.08,.025);
    const sash=new THREE.Group();sash.position.set(0,h*.055,.07);sash.rotation.x=-.28;g.add(sash);
    box(sash,m.glass,0,-h*.21,0,w-.08,h*.40,.027);
    for(const x of [-w/2+.035,w/2-.035])box(sash,m.trim,x,-h*.21,.025,.045,h*.42,.055);
    for(const yy of [0,-h*.42])box(sash,m.trim,0,yy,.025,w-.025,.045,.055);
    box(g,m.metal,0,-h/2-.04,.07,w+.12,.065,.18);
    return {group:g,sash};
  }
  function roof(parent, x, y, z, w, d, tilt) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.x = tilt; parent.add(g);
    const left=.20-x,right=2.0-x,back=(2.5-z+Math.sin(tilt)*.09)/Math.cos(tilt),frontRight=(4.15-z+Math.sin(tilt)*.09)/Math.cos(tilt);
    const outline=(width,depth)=>[[-width/2,-depth/2],[width/2,-depth/2],[width/2,frontRight],[right,frontRight],[right,back],[left,back],[left,frontRight],[-width/2,frontRight]];
    shape(g,m.navy,outline(w,d),-.005,.14);
    const surface=shape(g,m.roof,outline(w+.07,d+.07),.09,.10);
    box(g,m.trim,0,.08,-d/2,w+.1,.16,.065);
    for(const [a,b,end] of [[-w/2,left,frontRight],[right,w/2,frontRight]])box(g,m.trim,(a+b)/2,.08,end,b-a,.16,.065);
    for(let i=-w/2+.7;i<w/2;i+=.7) {
      const end=i>left&&i<right?back:frontRight;
      box(g,m.metal,i,.098,(end-d/2)/2,.018,.014,end+d/2);
    }
    return surface;
  }
  const { building, front, right, windows, tower, service, drainage, rear, landscape } = assemblies;
  front.position.x=1.7; tower.position.x=1.7; right.position.x=1.7; rear.position.x=1.7;
  // +Z is the sign/entrance front; +X is photo 2; the service elevation is -X.
  landmarks.groundFloor=box(building, m.wall, .6, 2.08, -1.9, 11.8, 3.55, 11.4, .025);
  box(building, m.wall, 1.0, 6.08, -1.9, 12.6, 4.45, 11.4, .025);
  const roofTilt=.18,roofY=9.7175;
  landmarks.mainRoof=roof(building,.85,roofY,-1.15,15.6,18.4,roofTilt);
  function wallToRoof(x,z,w,d) {
    const geo=new THREE.BoxGeometry(w,1,d),p=geo.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)>0?roofY-Math.tan(roofTilt)*(p.getZ(i)+z+1.15)-.145/Math.cos(roofTilt):8.2);
    geo.computeVertexNormals();return mesh(building,geo,m.wall,x,0,z);
  }
  wallToRoof(1,-1.9,12.6,11.4);
  wallToRoof(-2.675,3.9,5.85,.2);
  wallToRoof(-5.45,-.7,.30,9.0);

  // The annotated plan defines two forward masses and two genuinely recessed bays.
  // One closed facade removes the internal outline between overlapping wall boxes.
  landmarks.signWall=shape(front,m.wall,[[.25,4],[7.13,4],[7.13,1.745],[5.53,1.745],[5.53,3.76],[.25,3.76]],8.6,8.3);
  landmarks.leftBlock=box(front,m.wall,-5.225,4.25,4.55,4.15,7.9,1.5);
  box(front,m.trim,-5.225,8.26,4.55,4.3,.12,1.65,.015);
  landmarks.entryBackWall=box(front,m.wall,-2.3,4.25,3.9,1.7,7.9,.2);
  awningWindow(front,-2.05,5.5,4.035);
  landmarks.frontWindows=[awningWindow(front,.7,5.5,4.025),awningWindow(front,.7,1.9,4.025)];
  function door(parent,x,y,z,angle=0) {
    const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=angle;parent.add(g);
    fixedSize.add(g);
    box(g,m.metal,0,0,0,1.02,2.42,.09);
    box(g,m.navy,0,0,.055,.89,2.29,.04);
    box(g,m.metal,.32,0,.09,.035,.22,.055);
    box(g,m.concrete,0,-1.23,.18,1.22,.09,.5);
    return g;
  }
  landmarks.frontDoor=new THREE.Group();
  fixedSize.add(landmarks.frontDoor);
  landmarks.frontDoor.position.set(-2.3,1.67,4.045);front.add(landmarks.frontDoor);
  const doubleDoor=landmarks.frontDoor;
  glazing.push({parent:doubleDoor,width:1.58,height:2.62,depth:.115});
  for(const x of [-.76,0,.76])box(doubleDoor,m.metal,x,0,.035,.055,2.68,.10);
  for(const y of [-1.31,.97,1.31])box(doubleDoor,m.metal,0,y,.035,1.58,.065,.10);
  landmarks.frontDoorGlass=[];
  for(const x of [-.38,.38]) {
    landmarks.frontDoorGlass.push(box(doubleDoor,m.glass,x,-.15,.055,.69,2.12,.035));
    box(doubleDoor,m.darkGlass,x,1.14,.055,.69,.25,.035);
    box(doubleDoor,m.metal,x,-1.19,.08,.69,.17,.035);
    box(doubleDoor,m.metal,x<0?-.09:.09,-.08,.11,.028,.32,.055);
  }
  box(doubleDoor,m.concrete,0,-1.35,.20,1.7,.08,.6);
  landmarks.frontDoor.name='recessed-main-entrance';
  landmarks.serviceDoor=door(front,1.55,1.54,4.045);
  box(front,m.trim,-2.3,3.79,4.64,1.7,.15,1.3);
  box(front,m.concrete,-2.3,.33,4.65,1.7,.06,1.3);
  const font=new FontLoader().parse(signTypeface);
  function lettering(text,x,y,z,size) {
    const geo=new TextGeometry(text,{font,size,depth:.035,curveSegments:4,bevelEnabled:false});
    return mesh(front,geo,m.navy,x,y,z);
  }
  landmarks.sign=lettering('TEC',1.45,6.2,4.035,.78);
  landmarks.sign.geometry.computeBoundingBox();
  const letters=landmarks.sign.geometry.boundingBox;
  const dividerX=landmarks.sign.position.x+letters.max.x+.15;
  const signBottom=landmarks.sign.position.y+letters.min.y,signTop=landmarks.sign.position.y+letters.max.y;
  landmarks.signDivider=box(front,m.navy,dividerX,(signBottom+signTop+.1)/2,4.065,.027,signTop-signBottom+.22,.055);
  landmarks.signWords=[lettering('Tecnológico',dividerX+.16,signTop-.22,4.035,.29),lettering('de Costa Rica',dividerX+.16,signBottom+.015,4.035,.27)];
  box(front,m.trim,3.69,8.64,4.0,6.91,.06,.16);

  landmarks.chimneyBody=box(tower,m.yellow,-.6,5.63,3.9,1.7,10.65,2.75,.02);
  landmarks.towerBlue=box(tower,m.blue,-.6,5.63,5.295,1.73,10.65,.07);
  for(const x of [-1.47,.27])box(tower,m.navy,x,5.63,5.18,.035,10.65,.23);
  box(tower,m.trim,-.6,10.99,3.9,1.85,.10,2.88);
  const towerCabinet=new THREE.Group();towerCabinet.position.set(-.6,1.45,5.49);tower.add(towerCabinet);fixedSize.add(towerCabinet);
  box(towerCabinet,m.blue,0,0,0,1.08,2.3,.56,.025);
  box(towerCabinet,m.navy,0,.01,.30,.88,2.08,.035);
  for(let y=.5;y<2.45;y+=.10)box(towerCabinet,m.blue,0,y-1.45,.33,.82,.026,.025);

  // Right side: five upper window groups above an inset lower floor.
  box(right,m.wall,5.2,2.08,2.77,.82,3.55,2.06,.025);
  landmarks.rightStairBlock=landmarks.signWall;
  box(right,m.trim,7.13,8.64,2.87,.10,.06,2.25);
  box(right,m.trim,6.33,8.64,1.745,1.65,.06,.10);
  landmarks.rightStairwell=windowAt(right,7.16,5.6,3.0,.82,4.05,Math.PI/2);
  windowAt(right,7.16,1.73,3.0,.82,2.45,Math.PI/2);
  for(const [i,z] of [1.0,-.85,-2.75,-4.65,-6.55].entries()) {
    if(i===0||i===4)windowAt(right,5.625,6.18,z,.8,2.4,Math.PI/2);
    else {
      windowAt(right,5.625,6.18,z+.43,.30,2.4,Math.PI/2);
      windowAt(right,5.625,6.18,z-.19,.76,2.4,Math.PI/2);
    }
    windowAt(right,4.825,1.83,z,.68,2.0,Math.PI/2);
  }
  for(const z of [-.7,-2.7,-4.7]) {
    box(right,m.metal,5.65,8.0,z,.018,.42,.25);
    for(const yy of [7.87,8.03,8.16])for(const zz of [-.065,.065])box(right,m.dark,5.667,yy,z+zz,.01,.022,.022);
  }
  landmarks.rightWindowWall=right;

  // The red side outline alternates projecting piers with narrower inset bays.
  box(service,m.wall,-5.44,4.25,3.2,.32,7.9,1.2);
  box(service,m.wall,-5.45,5.95,-1.3,.30,4.7,7.8);
  landmarks.leftRearWing=box(service,m.wall,-5.825,4.25,-6.4,1.05,7.9,2.4);
  landmarks.leftRearRise=wallToRoof(-5.825,-6.4,1.05,2.4);
  landmarks.leftWindowPier=box(service,m.wall,-5.82,1.95,-3.525,1.06,3.3,1.95,.025);
  landmarks.leftFrontPier=box(service,m.wall,-5.82,1.95,-.55,1.06,3.3,1.95,.025);
  box(service,m.wall,-5.45,1.95,-2.0375,.3,3.3,1.025);
  box(service,m.wall,-5.45,1.95,1.5125,.3,3.3,2.175);
  box(service,m.wall,-5.45,1.95,-4.85,.3,3.3,.7);
  for(const z of [-3.525,-.55])box(service,m.trim,-5.82,3.66,z,1.18,.12,2.1,.015);
  landmarks.leftRearWindows=[awningWindow(windows,-6.38,5.9,-7.0,.43,1.95,-Math.PI/2),awningWindow(windows,-6.38,5.9,-5.7,.43,1.95,-Math.PI/2)];
  landmarks.leftUpperWindows=[];
  for(const [i,z] of [-4.8,-3.35,-1.9,-.45,1.0].entries()) {
    const group=new THREE.Group();group.position.set(-5.625,6.05,z);windows.add(group);
    if(i===0||i===4)windowAt(group,0,0,0,i===0?.35:.72,2.45,-Math.PI/2);
    else {
      windowAt(group,0,0,-.40,.29,2.45,-Math.PI/2);
      windowAt(group,0,0,.18,.70,2.45,-Math.PI/2);
    }
    landmarks.leftUpperWindows.push(group);
  }
  landmarks.leftLowerWindows=[windowAt(windows,-6.38,1.87,-7.0,.45,1.95,-Math.PI/2),windowAt(windows,-6.38,1.87,-5.7,.45,1.95,-Math.PI/2),windowAt(windows,-6.38,1.87,-3.525,.52,1.95,-Math.PI/2)];
  const glazedDoor=new THREE.Group();glazedDoor.position.set(-5.635,1.67,1.45);glazedDoor.rotation.y=-Math.PI/2;service.add(glazedDoor);landmarks.leftDoor=glazedDoor;
  fixedSize.add(glazedDoor);
  glazing.push({parent:glazedDoor,width:1.02,height:2.68,depth:.115});
  glazedDoor.position.y=1.89;glazedDoor.scale.y=1.17;
  for(const x of [-.48,.48])box(glazedDoor,m.metal,x,0,.035,.065,2.68,.10);
  for(const y of [-1.31,.97,1.31])box(glazedDoor,m.metal,0,y,.035,1.02,.065,.10);
  landmarks.leftDoorGlass=box(glazedDoor,m.glass,0,-.15,.055,.86,2.12,.035);
  box(glazedDoor,m.darkGlass,0,1.14,.055,.87,.25,.035);
  box(glazedDoor,m.metal,0,-1.19,.08,.88,.17,.035);
  box(glazedDoor,m.metal,.34,-.08,.11,.028,.32,.055);
  box(glazedDoor,m.concrete,0,-1.35,.20,1.25,.08,.6);
  function ac(parent, x, y, z, size = .8, angle = 0) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = angle; parent.add(g);
    fixedSize.add(g);
    box(g, m.trim, 0, 0, 0, size, size * .77, size * .39, .045);
    const hub = mesh(g, new THREE.CylinderGeometry(size * .29, size * .29, .018, 24), m.metal, -.06, 0, size * .21); hub.rotation.x = Math.PI / 2;
    const rotor = new THREE.Group(); rotor.position.set(-.06, 0, size * .229); g.add(rotor);
    for (let j = 0; j < 4; j++) {
      const blade = box(rotor, m.dark, 0, 0, 0, size * .43, .045, .015); blade.rotation.z = j * Math.PI / 4;
    }
    fans.push(rotor);
    for (let k = -2; k <= 2; k++) box(g, m.trim, k * size * .09 - .06, 0, size * .25, .012, size * .53, .012);
    box(g, m.blue, size * .32, size * .22, size * .21, size * .11, .04, .015);
    for (const foot of [-1, 1]) box(g, m.metal, foot * size * .32, -size * .44, 0, .055, size * .1, size * .53);
    return g;
  }
  for(let i=0;i<3;i++)ac(service,-6.48,1.05+i*.96,-1.0,.84,-Math.PI/2);
  box(service,m.concrete,-7.05,.38,-4.1,1.1,.17,6.3,.025);
  for(let i=0;i<7;i++)ac(service,-7.05,.9,-6.75+i*.83,.74,-Math.PI/2);
  for(const x of [-6.5,-6.65])beam(service,m.rail,[x,.74,-6.9],[x,.74,-1.1],.035);
  for(const z of [-6.5,-4,-1.5])beam(service,m.rail,[-6.57,.38,z],[-6.57,.74,z],.035);
  landmarks.leftSunshades=[];
  for(let i=0;i<5;i++) {
    const shade=new THREE.Group();shade.position.set(-6.18,7.8,-4.275+i*1.45);service.add(shade);
    for(const x of [-.55,.55])box(shade,m.blue,x,0,0,.045,.07,1.45);
    for(const z of [-.725,.725])box(shade,m.blue,0,0,z,1.12,.07,.045);
    for(let x=-.47;x<.5;x+=.11)box(shade,m.metal,x,0,0,.014,.016,1.38);
    for(let z=-.64;z<.7;z+=.1)box(shade,m.metal,0,0,z,1.05,.016,.014);
    for(const z of [-.7,.7]) {
      box(shade,m.blue,.50,.13,z,.055,.26,.065);
      beam(shade,m.metal,[.5,.25,z],[-.5,.04,z],.02,6);
      box(shade,m.metal,.56,.21,z,.04,.18,.13);
    }
    landmarks.leftSunshades.push(shade);
  }

  for(const z of [2.0,2.21,2.42]) {
    beam(drainage,m.trim,[8.9,.35,z],[8.9,8.32,z],.06,10);
    beam(drainage,m.trim,[8.9,8.32,z],[8.73,8.48,z],.06,10);
    for(const y of [1.4,4.1,6.7])box(drainage,m.metal,8.9,y,z,.17,.05,.16);
  }
  for(const z of [2.65,2.85])beam(drainage,m.trim,[-5.64,.32,z],[-5.64,8.25,z],.06,10);
  for(const x of [-3.68,-3.5]) {
    beam(drainage,m.trim,[x,.45,-12.54],[x,7.45,-12.54],.06,10);
    beam(drainage,m.trim,[x,7.45,-12.54],[x,7.57,-12.42],.06,10);
    beam(drainage,m.trim,[x,.45,-12.54],[x,.32,-12.66],.06,10);
  }
  for(const y of [1.4,3.4,5.7,6.65])box(drainage,m.trim,-3.59,y,-12.59,.42,.065,.12);

  // Photo 4 looks along the right elevation toward its projecting rear volumes.
  landmarks.rearTallBlock=box(rear,m.wall,-3.55,3.98,-10.05,3.9,7.35,4.9,.025);
  landmarks.rearTallCap=box(rear,m.trim,-3.55,7.70,-10.05,4.05,.12,5.05,.025);
  landmarks.rearUpperBay=box(rear,m.wall,.4,5.475,-8.55,4.0,3.65,1.9,.025);
  box(rear,m.trim,.4,7.37,-8.55,4.15,.12,2.05,.025);
  landmarks.rearUpperWindows=[-.7,1.4].map(x=>windowAt(rear,x,5.575,-9.525,.72,2.20,Math.PI));
  landmarks.rearLowerPier=box(rear,m.wall,-.6,1.95,-8.85,2.0,3.3,2.5,.025);
  box(rear,m.trim,-.6,3.66,-8.85,2.15,.12,2.65,.025);
  landmarks.rearLowerWindow=windowAt(rear,-.6,1.95,-10.125,.72,2.20,Math.PI);
  landmarks.rearDoor=door(rear,.93,1.75,-7.76,Math.PI);
  landmarks.rearDoor.scale.y=1.15;
  glazing.push({parent:landmarks.rearDoor,width:.87,height:2.42,depth:.125});
  for(const [y,h] of [[.77,.55],[-.74,.65]])box(landmarks.rearDoor,m.darkGlass,0,y,.09,.77,h,.025);
  for(const y of [.45,-.37])box(landmarks.rearDoor,m.metal,0,y,.105,.87,.045,.025);
  box(landmarks.rearDoor,m.trim,0,.17,.09,.25,.10,.015);
  landmarks.rearRoofACs=[
    [1.75,7.75,-9.1,Math.PI],[.15,7.75,-9.1,Math.PI],[-1.1,7.75,-9.1,Math.PI],
    [-2.45,8.08,-12.05,Math.PI],[-4.8,8.08,-12.05,Math.PI],
    [-2.0,8.08,-10.7,Math.PI/2],[-2.0,8.08,-8.95,Math.PI/2],
  ].map(([x,y,z,angle])=>ac(rear,x,y,z,.65,angle));
  box(rear,m.concrete,2.3,.34,-8.1,3.8,.06,1.0);

  const balcony=new THREE.Group();balcony.position.x=-1.7;rear.add(balcony);landmarks.rearBalcony=balcony;
  const rearWallOutline=new THREE.Shape();
  rearWallOutline.moveTo(-6.35,.30);rearWallOutline.lineTo(6.5,.30);rearWallOutline.lineTo(6.5,3.855);
  rearWallOutline.lineTo(7.3,3.855);rearWallOutline.lineTo(7.3,10);rearWallOutline.lineTo(-6.35,10);rearWallOutline.closePath();
  const rearWallGeo=new THREE.ExtrudeGeometry(rearWallOutline,{depth:.16,bevelEnabled:false}),rearWallPoints=rearWallGeo.attributes.position;
  for(let i=0;i<rearWallPoints.count;i++)if(rearWallPoints.getY(i)>9.99)rearWallPoints.setY(i,roofY-Math.tan(roofTilt)*(rearWallPoints.getZ(i)-7.7+1.15)-.145/Math.cos(roofTilt));
  rearWallGeo.translate(0,0,-7.7);rearWallGeo.computeVertexNormals();
  landmarks.rearServiceWall=mesh(balcony,rearWallGeo,m.wall,0,0,0);
  landmarks.rearBalconySlab=box(balcony,m.concrete,-5.075,3.57,-8.375,2.55,.36,1.55);
  for(const [a,b] of [[[-3.8,-9.15],[-6.35,-9.15]],[[-6.35,-9.15],[-6.35,-7.6]]]) {
    for(const y of [3.98,4.22,4.46,4.72])beam(balcony,m.metal,[a[0],y,a[1]],[b[0],y,b[1]],.019);
    const count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.5);
    for(let i=0;i<=count;i++) {
      const x=a[0]+(b[0]-a[0])*i/count,z=a[1]+(b[1]-a[1])*i/count;
      beam(balcony,m.metal,[x,3.75,z],[x,4.75,z],.024);
    }
  }
  function maintenanceDoor(x,y,z,width,leaves,angle) {
    const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=angle;balcony.add(g);
    for(let i=0;i<leaves;i++) {
      const w=width/leaves,cx=-width/2+(i+.5)*w;
      box(g,m.dark,cx,0,0,w-.035,2.56,.045);
      for(const edge of [-1,1])box(g,m.trim,cx+edge*(w/2-.027),0,.045,.055,2.59,.075);
      for(const yy of [-1.27,1.27])box(g,m.trim,cx,yy,.045,w,.055,.075);
      for(let j=0;j<29;j++)box(g,m.trim,cx,-1.20+j*.085,.055,w-.11,.069,.045).rotation.x=-.28;
      box(g,m.dark,cx+(i===0?1:-1)*(w/2-.13),-.03,.115,.028,.24,.035);
    }
    return g;
  }
  landmarks.maintenanceDoors=[];
  for(const floor of [.31,3.75]) {
    landmarks.maintenanceDoors.push(maintenanceDoor(-5.14,floor+1.28,-7.76,2.04,2,Math.PI));
    const sideDoor=door(balcony,-3.825,floor+1.21,-8.27,-Math.PI/2);
    sideDoor.remove(sideDoor.children.find(o=>o.material===m.concrete));
    landmarks.maintenanceDoors.push(sideDoor);
  }
  landmarks.rearServiceWindows=[];
  for(const [y,h,split] of [[2.20,2.70,.08],[5.425,2.95,.14]]) {
    const g=new THREE.Group();g.position.set(-3.825,y,-11.60);g.rotation.y=-Math.PI/2;balcony.add(g);
    glazing.push({parent:g,width:.64,height:h,depth:.11});
    box(g,m.dark,0,0,0,.64,h+.06,.04);
    for(const [bottom,top] of [[-h/2+.045,h*split-.04],[h*split+.04,h/2-.045]]) {
      box(g,m.darkGlass,0,(bottom+top)/2,.025,.51,top-bottom,.018);
      for(const x of [-.265,.265])box(g,m.metal,x,(bottom+top)/2,.035,.018,top-bottom,.03);
      for(const yy of [bottom,top])box(g,m.metal,0,yy,.035,.548,.018,.03);
    }
    for(const x of [-.30,.30])box(g,m.metal,x,0,.065,.045,h+.07,.075);
    for(const yy of [-h/2,h*split,h/2])box(g,m.metal,0,yy,.065,.64,.055,.075);
    landmarks.rearServiceWindows.push(g);
  }
  landmarks.rearServiceBeam=shape(balcony,m.wall,[[-3.8,-9.27],[-6.47,-9.27],[-6.47,-7.5],[-6.23,-7.5],[-6.23,-9.03],[-3.8,-9.03]],7.62,.24);
  landmarks.rearServiceBeam.position.x=.12;
  const catwalk=new THREE.Group();catwalk.position.x=-1.7;rear.add(catwalk);landmarks.rearCatwalk=catwalk;
  const catwalkFloor=new THREE.Group();catwalk.add(catwalkFloor);landmarks.rearCatwalkFloor=catwalkFloor;
  for(const x of [-5.15,-3.8])box(catwalkFloor,m.navy,x,7.715,-8.80,.055,.09,2.4);
  for(const z of [-10,-7.6])box(catwalkFloor,m.navy,-4.475,7.715,z,1.35,.09,.055);
  for(let x=-5.10;x< -3.85;x+=.10)box(catwalkFloor,m.metal,x,7.744,-8.80,.018,.016,2.32);
  for(let z=-9.95;z< -7.6;z+=.11)box(catwalkFloor,m.metal,-4.475,7.752,z,1.29,.016,.014);
  for(const [a,b] of [[[-3.8,-10.0],[-5.15,-10.0]],[[-5.15,-10.0],[-5.15,-7.6]]]) {
    for(const y of [7.94,8.16,8.38,8.60,8.82])beam(catwalk,m.blue,[a[0],y,a[1]],[b[0],y,b[1]],.018);
    const count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.5);
    for(let i=0;i<=count;i++) {
      const x=a[0]+(b[0]-a[0])*i/count,z=a[1]+(b[1]-a[1])*i/count;
      beam(catwalk,m.blue,[x,7.76,z],[x,8.85,z],.023);
    }
  }

  const site = [[-9,-13.2],[9.7,-13.2],[9.7,7],[-9,7]];
  shape(landscape,m.concrete,site,.30,.55);
  function wallLamp(parent,x,y,z,angle=0,tilt=0) {
    const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=angle;parent.add(g);
    fixedSize.add(g);
    const fixture=new THREE.Group();fixture.rotation.x=tilt;g.add(fixture);
    fixtures.push({parent:g,tilt});
    box(fixture,m.dark,0,0,.06,.35,.2,.18,.035);box(fixture,m.cream,0,-.025,.16,.26,.1,.015);
    return g;
  }
  wallLamp(front,4.6,2.7,4.02);wallLamp(front,-4.8,2.7,5.32);wallLamp(tower,-.6,2.9,5.35);
  wallLamp(tower,.29,2.9,4.45,Math.PI/2);wallLamp(tower,-1.49,2.9,4.45,-Math.PI/2);
  landmarks.rightElevationLights=[
    wallLamp(right,6.35,3.35,1.72,Math.PI,.28),
    ...[.075,-3.7,-7.12].map(z=>wallLamp(right,4.825,3.35,z,Math.PI/2,.28)),
    wallLamp(rear,3.75,3.35,-7.735,Math.PI,.28),
    wallLamp(rear,.425,3.35,-8.55,Math.PI/2,.28),
  ];
  wallLamp(service,-5.61,3.2,3.5,-Math.PI/2);wallLamp(service,-6.39,3.2,-3.525,-Math.PI/2);
  wallLamp(rear,-1.575,3.35,-11.2,Math.PI/2,.28);
  wallLamp(balcony,-3.845,3.62,-10.9,-Math.PI/2);
  wallLamp(balcony,-5.14,3.15,-7.76,Math.PI);

  // Add width through the chimney and office strip while keeping openings and fittings their original size.
  const expandedX=x=>x>=1.95?x:x-.5*Math.min(1,(1.95-x)/1.85);
  root.updateMatrixWorld(true);
  function expandWidth(object) {
    if(fixedSize.has(object)) {
      const point=object.getWorldPosition(new THREE.Vector3());point.x=expandedX(point.x);
      object.position.copy(object.parent.worldToLocal(point));return;
    }
    if(object.isMesh) {
      const geo=object.geometry.clone(),positions=geo.attributes.position,inverse=object.matrixWorld.clone().invert(),point=new THREE.Vector3();
      for(let i=0;i<positions.count;i++) {
        point.fromBufferAttribute(positions,i).applyMatrix4(object.matrixWorld);point.x=expandedX(point.x);point.applyMatrix4(inverse);
        positions.setXYZ(i,point.x,point.y,point.z);
      }
      geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();object.geometry=geo;
    }
    for(const child of object.children)expandWidth(child);
  }
  expandWidth(root);root.updateMatrixWorld(true);
  // Center the office windows against the finished, widened wall faces.
  for(const [face,window,fraction] of [[landmarks.rearUpperBay,landmarks.rearUpperWindows[0],.25],[landmarks.rearUpperBay,landmarks.rearUpperWindows[1],.75],[landmarks.rearLowerPier,landmarks.rearLowerWindow,.5]]) {
    const bounds=new THREE.Box3().setFromObject(face),center=new THREE.Box3().setFromObject(window).getCenter(new THREE.Vector3());
    window.position.x+=bounds.min.x+(bounds.max.x-bounds.min.x)*fraction-center.x;
    window.position.y+=(bounds.min.y+bounds.max.y)/2-center.y;
  }
  // Keep the plan-defining meshes separate so QA measures the built footprint.
  const preserved=new Set([landmarks.sign,landmarks.signDivider,...landmarks.signWords,landmarks.mainRoof,landmarks.towerBlue,landmarks.leftBlock,landmarks.entryBackWall,landmarks.signWall,landmarks.groundFloor,landmarks.chimneyBody,landmarks.rightStairBlock,landmarks.leftRearWing,landmarks.leftRearRise,landmarks.leftWindowPier,landmarks.leftFrontPier,landmarks.rearTallBlock,landmarks.rearTallCap,landmarks.rearUpperBay,landmarks.rearLowerPier,landmarks.rearBalconySlab,landmarks.rearServiceBeam,landmarks.rearServiceWall]);
  const moving = new Set([...fans,landmarks.rearBalcony,landmarks.rearCatwalk,catwalkFloor,...landmarks.maintenanceDoors,...landmarks.rearServiceWindows,...landmarks.rearUpperWindows,landmarks.rearLowerWindow,landmarks.frontDoor,landmarks.rearDoor,landmarks.leftDoor,...landmarks.frontWindows.map(w=>w.group),...landmarks.leftRearWindows.map(w=>w.group),...landmarks.leftUpperWindows,...landmarks.leftLowerWindows,...landmarks.leftSunshades]);
  for(const assembly of [...Object.values(assemblies),...landmarks.leftUpperWindows,...landmarks.leftLowerWindows,...landmarks.leftSunshades,balcony,catwalk,catwalkFloor,...landmarks.maintenanceDoors,...landmarks.rearServiceWindows,...landmarks.rearUpperWindows,landmarks.rearLowerWindow]) {
    assembly.updateMatrixWorld(true);
    const inverse = assembly.matrixWorld.clone().invert();
    const batches=new Map(), remove=[];
    assembly.traverse(obj=>{
      if(!obj.isMesh) return;
      if(preserved.has(obj))return;
      for(let p=obj.parent;p&&p!==assembly;p=p.parent) if(moving.has(p)) return;
      const geo=obj.geometry.clone().applyMatrix4(inverse.clone().multiply(obj.matrixWorld));
      if(!geo.getAttribute('uv')) geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));
      const list=batches.get(obj.material)||[];list.push(geo);batches.set(obj.material,list);remove.push(obj);
    });
    for(const obj of remove) obj.removeFromParent();
    for(const [mat,geos] of batches) {
      const merged=mergeGeometries(geos.map(g=>g.index?g.toNonIndexed():g));
      mesh(assembly,merged,mat,0,0,0); geos.forEach(g=>g.dispose());
    }
  }
  const nightLighting=createNightLighting({root,look,fixtures,glazing,materials:m,signage:[landmarks.sign,landmarks.signDivider,...landmarks.signWords]});
  function evaluate(t) {
    fans.forEach((f,i)=>{f.rotation.z=t*2.6+i*.6;});
    root.updateMatrixWorld(true);
  }
  return { root, assemblies, fans, landmarks, evaluate, nightLighting, required: REQUIRED };
}
